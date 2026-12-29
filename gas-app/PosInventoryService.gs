/**
 * PosInventoryService.gs - Gọi nước/thuê đồ tại sân, bán lẻ tại quầy,
 * trừ kho tự động, cảnh báo sắp hết hàng & nhập kho tự ghi phiếu chi.
 */

function sanitizeImageUrl_(url) {
  var u = String(url || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  return '';
}

function getInventoryList_(user) {
  var rows = readAllRows_(SHEET_NAMES.INVENTORY);
  var isOwner = user && user.role === 'OWNER';
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    var clean = stripInternalFields_(rows[i]);
    clean.image_url = sanitizeImageUrl_(clean.image_url);
    clean.is_low_stock = clean.is_active && toNum_(clean.stock_qty) <= toNum_(clean.min_stock_alert);
    // Strict RBAC: tuyệt đối ẩn giá vốn với STAFF ngay từ backend
    if (!isOwner) {
      delete clean.cost_price;
    }
    out.push(clean);
  }
  out.sort(function (a, b) {
    if (a.category !== b.category) return a.category === 'SALE' ? -1 : 1;
    return String(a.item_name).localeCompare(String(b.item_name));
  });
  return out;
}

function getCostPriceMap_() {
  var rows = readAllRows_(SHEET_NAMES.INVENTORY);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    map[rows[i].item_id] = toNum_(rows[i].cost_price);
  }
  return map;
}

/**
 * Thêm nước / thuê đồ vào hóa đơn của một lượt đặt sân (trừ kho hàng SALE)
 */
function addOrderItemsToBooking_(bookingId, items, user) {
  return withScriptLock_(function () {
    if (!bookingId) throw new Error('Thiếu mã đặt sân.');
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Chưa chọn món nào.');
    }

    var booking = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
    if (!booking) throw new Error('Không tìm thấy lượt đặt sân.');
    if (String(booking.status).toUpperCase() === 'CANCELLED') {
      throw new Error('Không thể gọi món cho đơn đã hủy.');
    }

    var invRows = readAllRows_(SHEET_NAMES.INVENTORY);
    var invMap = {};
    for (var i = 0; i < invRows.length; i++) {
      invMap[invRows[i].item_id] = invRows[i];
    }

    var addedSubtotal = 0;
    var orderBatch = [];
    var nowStr = nowDatetimeStr_();
    var stockUpdates = [];

    for (var j = 0; j < items.length; j++) {
      var req = items[j];
      var qty = Math.round(toNum_(req.qty));
      if (qty <= 0) continue;
      var inv = invMap[req.item_id];
      if (!inv || !toBool_(inv.is_active)) {
        throw new Error('Sản phẩm không tồn tại hoặc đã ngưng kinh doanh.');
      }
      if (String(inv.category).toUpperCase() === 'SALE') {
        var remain = toNum_(inv.stock_qty) - qty;
        if (remain < 0) {
          throw new Error('Mặt hàng "' + inv.item_name + '" không đủ tồn kho (còn ' + inv.stock_qty + ').');
        }
        inv.stock_qty = remain;
        stockUpdates.push({ item_id: inv.item_id, stock_qty: remain });
      }
      var unitPrice = toNum_(inv.sell_price);
      var unitCost = toNum_(inv.cost_price);
      var subtotal = unitPrice * qty;
      addedSubtotal += subtotal;
      orderBatch.push({
        order_item_id: generateId_('OI'),
        booking_id: bookingId,
        item_id: inv.item_id,
        item_name: inv.item_name,
        qty: qty,
        unit_price: unitPrice,
        unit_cost: unitCost,
        subtotal: subtotal,
        created_at: nowStr,
        created_by: user.username
      });
    }

    if (orderBatch.length === 0) {
      throw new Error('Số lượng món phải lớn hơn 0.');
    }

    for (var s = 0; s < stockUpdates.length; s++) {
      updateRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', stockUpdates[s].item_id, {
        stock_qty: stockUpdates[s].stock_qty
      });
    }
    appendRowsBatch_(SHEET_NAMES.ORDER_ITEMS, orderBatch);

    var newItemsFee = toNum_(booking.items_fee) + addedSubtotal;
    var totalDue = Math.max(0, toNum_(booking.court_fee) + newItemsFee - toNum_(booking.discount_amount));
    var newDebt = Math.max(0, totalDue - toNum_(booking.paid_amount));
    var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, {
      items_fee: newItemsFee,
      debt_amount: newDebt,
      payment_status: computePaymentStatus_(totalDue, booking.paid_amount)
    });
    recalcCustomerStats_(booking.customer_id);

    return {
      booking: stripInternalFields_(updatedBooking),
      added_subtotal: addedSubtotal,
      items_added: orderBatch.length
    };
  });
}

/**
 * Bán lẻ trực tiếp tại quầy POS (tự trừ kho & ghi phiếu Thu RETAIL_POS)
 */
function createRetailOrder_(items, paymentMethod, customerName, user) {
  return withScriptLock_(function () {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Giỏ hàng đang trống.');
    }
    var method = String(paymentMethod || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';
    var invRows = readAllRows_(SHEET_NAMES.INVENTORY);
    var invMap = {};
    for (var i = 0; i < invRows.length; i++) {
      invMap[invRows[i].item_id] = invRows[i];
    }

    var retailId = generateId_('RETAIL');
    var nowStr = nowDatetimeStr_();
    var total = 0;
    var orderBatch = [];
    var stockUpdates = [];
    var descParts = [];

    for (var j = 0; j < items.length; j++) {
      var req = items[j];
      var qty = Math.round(toNum_(req.qty));
      if (qty <= 0) continue;
      var inv = invMap[req.item_id];
      if (!inv || !toBool_(inv.is_active)) {
        throw new Error('Sản phẩm không hợp lệ.');
      }
      if (String(inv.category).toUpperCase() === 'SALE') {
        var remain = toNum_(inv.stock_qty) - qty;
        if (remain < 0) {
          throw new Error('Mặt hàng "' + inv.item_name + '" không đủ tồn kho (còn ' + inv.stock_qty + ').');
        }
        inv.stock_qty = remain;
        stockUpdates.push({ item_id: inv.item_id, stock_qty: remain });
      }
      var unitPrice = toNum_(inv.sell_price);
      var subtotal = unitPrice * qty;
      total += subtotal;
      descParts.push(qty + 'x ' + inv.item_name);
      orderBatch.push({
        order_item_id: generateId_('OI'),
        booking_id: retailId,
        item_id: inv.item_id,
        item_name: inv.item_name,
        qty: qty,
        unit_price: unitPrice,
        unit_cost: toNum_(inv.cost_price),
        subtotal: subtotal,
        created_at: nowStr,
        created_by: user.username
      });
    }

    if (orderBatch.length === 0) throw new Error('Giỏ hàng chưa có sản phẩm hợp lệ.');

    for (var s = 0; s < stockUpdates.length; s++) {
      updateRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', stockUpdates[s].item_id, {
        stock_qty: stockUpdates[s].stock_qty
      });
    }
    appendRowsBatch_(SHEET_NAMES.ORDER_ITEMS, orderBatch);

    var tx = {
      tx_id: generateId_('TX'),
      tx_datetime: nowStr,
      tx_date: todayDateStr_(),
      tx_type: 'INCOME',
      category: 'RETAIL_POS',
      ref_id: retailId,
      court_name: 'Quầy bán lẻ',
      customer_name: String(customerName || '').trim() || 'Khách lẻ',
      amount: total,
      payment_method: method,
      description: 'Bán lẻ: ' + descParts.join(', '),
      collector_username: user.username,
      collector_name: user.full_name
    };
    appendRowObject_(SHEET_NAMES.TRANSACTIONS, tx);

    var settings = getSettingsMap_();
    return {
      retail_id: retailId,
      total: total,
      payment_method: method,
      tx_id: tx.tx_id,
      vietqr_url: method === 'TRANSFER' ? buildVietQrUrl_(settings, total, 'POS ' + retailId) : ''
    };
  });
}

function saveInventoryItem_(payload, user) {
  return withScriptLock_(function () {
    var name = String(payload.item_name || '').trim();
    if (!name) throw new Error('Vui lòng nhập tên sản phẩm.');
    var category = String(payload.category || 'SALE').toUpperCase() === 'RENTAL' ? 'RENTAL' : 'SALE';
    var sellPrice = Math.max(0, roundToThousand_(toNum_(payload.sell_price)));
    var costPrice = Math.max(0, Math.round(toNum_(payload.cost_price)));
    var minAlert = Math.max(0, Math.round(toNum_(payload.min_stock_alert, 5)));
    var imageUrl = sanitizeImageUrl_(payload.image_url);
    var isActive = payload.is_active !== false;

    if (payload.item_id) {
      var patch = {
        item_name: name,
        category: category,
        image_url: imageUrl,
        sell_price: sellPrice,
        cost_price: costPrice,
        min_stock_alert: minAlert,
        is_active: isActive
      };
      if (payload.stock_qty !== undefined && payload.stock_qty !== '') {
        patch.stock_qty = Math.max(0, Math.round(toNum_(payload.stock_qty)));
      }
      var updated = updateRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', payload.item_id, patch);
      if (!updated) throw new Error('Không tìm thấy sản phẩm.');
      return stripInternalFields_(updated);
    }

    var newItem = {
      item_id: generateId_('I'),
      item_name: name,
      category: category,
      image_url: imageUrl,
      sell_price: sellPrice,
      cost_price: costPrice,
      stock_qty: Math.max(0, Math.round(toNum_(payload.stock_qty, 0))),
      min_stock_alert: minAlert,
      is_active: isActive
    };
    appendRowObject_(SHEET_NAMES.INVENTORY, newItem);
    return newItem;
  });
}

/**
 * Nhập thêm hàng vào kho và (mặc định) tự động ghi phiếu Chi STOCK_IMPORT
 */
function importStock_(payload, user) {
  return withScriptLock_(function () {
    var itemId = String(payload.item_id || '').trim();
    var qty = Math.round(toNum_(payload.qty));
    if (!itemId) throw new Error('Thiếu mã sản phẩm.');
    if (qty <= 0) throw new Error('Số lượng nhập phải lớn hơn 0.');

    var item = findRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', itemId);
    if (!item) throw new Error('Không tìm thấy sản phẩm trong kho.');

    var importPrice = (payload.unit_cost !== undefined && payload.unit_cost !== '' && !isNaN(Number(payload.unit_cost)))
      ? Math.max(0, Math.round(Number(payload.unit_cost)))
      : toNum_(item.cost_price);

    var newStock = toNum_(item.stock_qty) + qty;
    var patch = { stock_qty: newStock };
    if (user.role === 'OWNER' && payload.unit_cost !== undefined && payload.unit_cost !== '') {
      patch.cost_price = importPrice;
    }
    var updated = updateRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', itemId, patch);

    var expenseAmount = qty * importPrice;
    var recordedExpense = false;
    if (payload.record_expense !== false && expenseAmount > 0) {
      var method = String(payload.payment_method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';
      appendRowObject_(SHEET_NAMES.TRANSACTIONS, {
        tx_id: generateId_('TX'),
        tx_datetime: nowDatetimeStr_(),
        tx_date: todayDateStr_(),
        tx_type: 'EXPENSE',
        category: 'STOCK_IMPORT',
        ref_id: itemId,
        court_name: 'Kho quầy',
        customer_name: String(payload.supplier || 'Nhà cung cấp').trim(),
        amount: expenseAmount,
        payment_method: method,
        description: 'Nhập kho ' + qty + 'x ' + item.item_name + (payload.note ? ' (' + payload.note + ')' : ''),
        collector_username: user.username,
        collector_name: user.full_name
      });
      recordedExpense = true;
    }

    var out = stripInternalFields_(updated);
    if (user.role !== 'OWNER') {
      delete out.cost_price;
    }
    return {
      item: out,
      imported_qty: qty,
      expense_amount: recordedExpense ? expenseAmount : 0,
      recorded_expense: recordedExpense
    };
  });
}

function deleteInventoryItem_(itemId) {
  return withScriptLock_(function () {
    if (!itemId) throw new Error('Thiếu mã sản phẩm.');
    var deleted = deleteRowByKey_(SHEET_NAMES.INVENTORY, 'item_id', itemId);
    if (!deleted) throw new Error('Không tìm thấy mặt hàng.');
    return { deleted: true, item_id: itemId };
  });
}
