/**
 * CustomerFinanceService.gs - Khách hàng, Gạch công nợ FIFO, Sổ Thu Chi,
 * Báo cáo KPI/Chart/Heatmap & Cài đặt hệ thống (OWNER only).
 */

/* ==================== KHÁCH HÀNG & CÔNG NỢ FIFO ==================== */

function inferCustomerGroup_(c) {
  var raw = String(c.customer_group || '').trim().toUpperCase();
  if (raw === 'CLUB' || raw === 'REGULAR' || raw === 'WALK_IN') return raw;
  var nm = String(c.customer_name || '').trim();
  if (/^(clb|nhóm|nhom|club)\b/i.test(nm) || /\(clb/i.test(nm)) return 'CLUB';
  if (toNum_(c.total_sessions) >= 5) return 'REGULAR';
  return 'WALK_IN';
}

function getCustomersList_(payload) {
  var search = String((payload && payload.search) || '').trim().toLowerCase();
  var debtOnly = Boolean(payload && payload.debtOnly);
  var groupFilter = String((payload && payload.group) || '').trim().toUpperCase();
  var today = todayDateStr_();

  var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);

  // Tìm buổi hẹn sắp tới gần nhất & lần chơi cuối của từng khách
  var nextMap = {};
  var lastMap = {};
  for (var b = 0; b < bookings.length; b++) {
    var bk = bookings[b];
    var st = String(bk.status).toUpperCase();
    if (st === 'CANCELLED') continue;
    var cid = bk.customer_id;
    if (st === 'BOOKED' && bk.play_date >= today) {
      var key = bk.play_date + ' ' + bk.start_time;
      if (!nextMap[cid] || key < nextMap[cid]) {
        nextMap[cid] = key;
      }
    }
    if (bk.play_date <= today && (st === 'COMPLETED' || st === 'PLAYING')) {
      if (!lastMap[cid] || bk.play_date > lastMap[cid]) {
        lastMap[cid] = bk.play_date;
      }
    }
  }

  var out = [];
  for (var i = 0; i < customers.length; i++) {
    var c = stripInternalFields_(customers[i]);
    c.customer_group = inferCustomerGroup_(c);
    if (debtOnly && toNum_(c.total_debt) <= 0) continue;
    if (groupFilter && groupFilter !== 'ALL' && c.customer_group !== groupFilter) continue;
    if (search) {
      var hay = (String(c.customer_name) + ' ' + String(c.phone)).toLowerCase();
      if (hay.indexOf(search) === -1) continue;
    }
    c.next_booking = nextMap[c.customer_id] || '';
    c.last_booking = lastMap[c.customer_id] || '';
    out.push(c);
  }
  out.sort(function (a, b) {
    if (toNum_(b.total_debt) !== toNum_(a.total_debt)) return toNum_(b.total_debt) - toNum_(a.total_debt);
    return toNum_(b.total_spent) - toNum_(a.total_spent);
  });
  return out;
}

function searchCustomersQuick_(query) {
  var q = String(query || '').trim().toLowerCase();
  var qDigits = normalizePhone_(q);
  var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);
  var out = [];
  for (var i = 0; i < customers.length; i++) {
    var c = customers[i];
    if (!q ||
        String(c.customer_name || '').toLowerCase().indexOf(q) !== -1 ||
        String(c.phone || '').indexOf(q) !== -1 ||
        (qDigits && normalizePhone_(c.phone).indexOf(qDigits) !== -1)) {
      out.push({
        customer_id: c.customer_id,
        customer_name: c.customer_name,
        phone: c.phone,
        total_sessions: c.total_sessions,
        total_spent: c.total_spent,
        total_debt: c.total_debt
      });
      if (out.length >= 15) break;
    }
  }
  return out;
}

function getCustomerDetail_(customerId) {
  var customer = findRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', customerId);
  if (!customer) throw new Error('Không tìm thấy khách hàng.');
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var history = [];
  for (var i = 0; i < bookings.length; i++) {
    var bk = bookings[i];
    if (String(bk.customer_id) !== String(customerId)) continue;
    var clean = stripInternalFields_(bk);
    var court = getCourtById_(bk.court_id);
    clean.court_name = court ? court.court_name : bk.court_id;
    history.push(clean);
  }
  history.sort(function (a, b) {
    if (a.play_date !== b.play_date) return a.play_date > b.play_date ? -1 : 1;
    return timeToMinutes_(b.start_time) - timeToMinutes_(a.start_time);
  });
  var settings = getSettingsMap_();
  return {
    customer: stripInternalFields_(customer),
    history: history,
    vietqr_url: toNum_(customer.total_debt) > 0
      ? buildVietQrUrl_(settings, customer.total_debt, 'Tra no ' + customer.customer_name)
      : ''
  };
}

function saveCustomer_(payload) {
  return withScriptLock_(function () {
    var name = String(payload.customer_name || '').trim();
    var phone = normalizePhone_(payload.phone || '');
    if (!name) throw new Error('Vui lòng nhập tên khách hàng.');
    var rawGrp = String(payload.customer_group || '').trim().toUpperCase();
    var grp = (rawGrp === 'CLUB' || rawGrp === 'REGULAR' || rawGrp === 'WALK_IN')
      ? rawGrp
      : (/^(clb|nhóm|nhom|club)\b/i.test(name) ? 'CLUB' : 'WALK_IN');

    if (phone) {
      var all = readAllRows_(SHEET_NAMES.CUSTOMERS);
      for (var i = 0; i < all.length; i++) {
        if (normalizePhone_(all[i].phone) === phone && String(all[i].customer_id) !== String(payload.customer_id || '')) {
          throw new Error('Số điện thoại ' + phone + ' đã thuộc về khách "' + all[i].customer_name + '".');
        }
      }
    }

    if (payload.customer_id) {
      var patch = {
        customer_name: name,
        phone: phone,
        note: String(payload.note || '').trim()
      };
      if (rawGrp) patch.customer_group = grp;
      var updated = updateRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', payload.customer_id, patch);
      if (!updated) throw new Error('Không tìm thấy khách hàng.');
      var cl = stripInternalFields_(updated);
      cl.customer_group = inferCustomerGroup_(cl);
      return cl;
    }

    var newCus = {
      customer_id: generateId_('CUS'),
      customer_name: name,
      phone: phone,
      customer_group: grp,
      total_sessions: 0,
      total_spent: 0,
      total_debt: 0,
      note: String(payload.note || '').trim(),
      created_at: nowDatetimeStr_()
    };
    appendRowObject_(SHEET_NAMES.CUSTOMERS, newCus);
    return newCus;
  });
}

function deleteCustomer_(customerId) {
  return withScriptLock_(function () {
    if (!customerId) throw new Error('Thiếu mã khách hàng.');
    var cus = findRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', customerId);
    if (!cus) throw new Error('Không tìm thấy khách hàng.');
    if (toNum_(cus.total_debt) > 0) {
      throw new Error('Khách hàng đang còn công nợ, không thể xóa.');
    }
    deleteRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', customerId);
    return { deleted: true, customer_id: customerId };
  });
}

/**
 * Thuật toán thu nợ tự động FIFO (ưu tiên buổi nợ cũ nhất trước)
 */
function collectCustomerDebt_(payload, user) {
  return withScriptLock_(function () {
    var customerId = String(payload.customer_id || '').trim();
    var payAmount = Math.round(toNum_(payload.pay_amount));
    var method = String(payload.payment_method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';

    if (!customerId) throw new Error('Thiếu mã khách hàng.');
    if (payAmount <= 0) throw new Error('Số tiền thu nợ phải lớn hơn 0.');

    var customer = findRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', customerId);
    if (!customer) throw new Error('Không tìm thấy khách hàng.');

    var allBookings = readAllRows_(SHEET_NAMES.BOOKINGS);
    var debtBookings = [];
    var totalDebtBefore = 0;
    for (var i = 0; i < allBookings.length; i++) {
      var b = allBookings[i];
      if (String(b.customer_id) !== customerId) continue;
      if (String(b.status).toUpperCase() === 'CANCELLED') continue;
      var debt = toNum_(b.debt_amount);
      if (debt > 0) {
        debtBookings.push(b);
        totalDebtBefore += debt;
      }
    }

    if (totalDebtBefore <= 0) {
      throw new Error('Khách hàng hiện không có công nợ.');
    }

    // Sắp xếp FIFO: play_date ASC, start_time ASC
    debtBookings.sort(function (a, b) {
      if (a.play_date !== b.play_date) return a.play_date < b.play_date ? -1 : 1;
      return timeToMinutes_(a.start_time) - timeToMinutes_(b.start_time);
    });

    var actualPay = Math.min(payAmount, totalDebtBefore);
    var remaining = actualPay;
    var settled = [];

    for (var j = 0; j < debtBookings.length && remaining > 0; j++) {
      var bk = debtBookings[j];
      var bkDebt = toNum_(bk.debt_amount);
      var deduct = Math.min(remaining, bkDebt);
      var newPaid = toNum_(bk.paid_amount) + deduct;
      var newDebt = Math.max(0, bkDebt - deduct);
      var newStatus = newDebt === 0 ? 'PAID' : 'PARTIAL';

      updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bk.booking_id, {
        paid_amount: newPaid,
        debt_amount: newDebt,
        payment_status: newStatus
      });

      settled.push({
        booking_id: bk.booking_id,
        play_date: bk.play_date,
        start_time: bk.start_time,
        deducted: deduct,
        remaining_debt: newDebt,
        payment_status: newStatus
      });
      remaining -= deduct;
    }

    recalcCustomerStats_(customerId);

    appendRowObject_(SHEET_NAMES.TRANSACTIONS, {
      tx_id: generateId_('TX'),
      tx_datetime: nowDatetimeStr_(),
      tx_date: todayDateStr_(),
      tx_type: 'INCOME',
      category: 'DEBT_COLLECTION',
      ref_id: customerId,
      court_name: 'Thu công nợ',
      customer_name: customer.customer_name,
      amount: actualPay,
      payment_method: method,
      description: 'Thu nợ FIFO (' + settled.length + ' buổi) - ' + customer.customer_name + (payload.note ? ' · ' + payload.note : ''),
      collector_username: user.username,
      collector_name: user.full_name
    });

    return {
      customer_id: customerId,
      collected: actualPay,
      remaining_debt: Math.max(0, totalDebtBefore - actualPay),
      settled_bookings: settled
    };
  });
}

/* ==================== SỔ THU CHI (OWNER ONLY) ==================== */

function getTransactions_(startDate, endDate) {
  var start = startDate || addDaysStr_(todayDateStr_(), -30);
  var end = endDate || todayDateStr_();
  var rows = readAllRows_(SHEET_NAMES.TRANSACTIONS);

  var incomes = [];
  var expenses = [];
  var totalIncome = 0;
  var totalExpense = 0;
  var transferIncome = 0;
  var cashIncome = 0;

  for (var i = 0; i < rows.length; i++) {
    var tx = stripInternalFields_(rows[i]);
    if (tx.tx_date < start || tx.tx_date > end) continue;
    var amt = toNum_(tx.amount);
    if (String(tx.tx_type).toUpperCase() === 'INCOME') {
      totalIncome += amt;
      if (String(tx.payment_method).toUpperCase() === 'TRANSFER') {
        transferIncome += amt;
      } else {
        cashIncome += amt;
      }
      incomes.push(tx);
    } else {
      totalExpense += amt;
      expenses.push(tx);
    }
  }

  var sortDesc = function (a, b) {
    return a.tx_datetime > b.tx_datetime ? -1 : (a.tx_datetime < b.tx_datetime ? 1 : 0);
  };
  incomes.sort(sortDesc);
  expenses.sort(sortDesc);

  return {
    startDate: start,
    endDate: end,
    summary: {
      total_income: Math.round(totalIncome),
      total_expense: Math.round(totalExpense),
      net_balance: Math.round(totalIncome - totalExpense),
      transfer_income: Math.round(transferIncome),
      cash_income: Math.round(cashIncome)
    },
    incomes: incomes,
    expenses: expenses
  };
}

function createExpense_(payload, user) {
  return withScriptLock_(function () {
    var amount = Math.round(toNum_(payload.amount));
    if (amount <= 0) throw new Error('Số tiền chi phải lớn hơn 0.');
    var allowedCats = { STOCK_IMPORT: true, ELECTRIC_WATER: true, MAINTENANCE: true, SALARY: true, OTHER: true };
    var cat = String(payload.category || 'OTHER').toUpperCase();
    if (!allowedCats[cat]) cat = 'OTHER';
    var method = String(payload.payment_method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';
    var desc = String(payload.description || '').trim();
    if (!desc) throw new Error('Vui lòng nhập nội dung khoản chi.');

    var tx = {
      tx_id: generateId_('TX'),
      tx_datetime: nowDatetimeStr_(),
      tx_date: payload.tx_date || todayDateStr_(),
      tx_type: 'EXPENSE',
      category: cat,
      ref_id: '',
      court_name: String(payload.court_name || 'Toàn sân').trim(),
      customer_name: String(payload.recipient || '').trim(),
      amount: amount,
      payment_method: method,
      description: desc,
      collector_username: user.username,
      collector_name: user.full_name
    };
    appendRowObject_(SHEET_NAMES.TRANSACTIONS, tx);
    return tx;
  });
}

/**
 * Xóa lần thu/chi (OWNER only) và hoàn tác trạng thái thanh toán của booking nếu liên quan
 */
function deleteTransaction_(txId, user) {
  return withScriptLock_(function () {
    var tx = findRowByKey_(SHEET_NAMES.TRANSACTIONS, 'tx_id', txId);
    if (!tx) throw new Error('Không tìm thấy giao dịch.');

    var revertedBookingId = '';
    if (String(tx.tx_type).toUpperCase() === 'INCOME' &&
        (tx.category === 'COURT_PAYMENT' || tx.category === 'DEPOSIT') &&
        tx.ref_id) {
      var bk = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', tx.ref_id);
      if (bk) {
        var totalDue = Math.max(0, toNum_(bk.court_fee) + toNum_(bk.items_fee) - toNum_(bk.discount_amount));
        var newPaid = Math.max(0, toNum_(bk.paid_amount) - toNum_(tx.amount));
        var newDebt = Math.max(0, totalDue - newPaid);
        var patch = {
          paid_amount: newPaid,
          debt_amount: newDebt,
          payment_status: computePaymentStatus_(totalDue, newPaid)
        };
        if (tx.category === 'DEPOSIT') {
          var newDep = Math.max(0, toNum_(bk.deposit_amount) - toNum_(tx.amount));
          patch.deposit_amount = newDep;
          if (newDep === 0) patch.deposit_method = 'NONE';
        }
        updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bk.booking_id, patch);
        recalcCustomerStats_(bk.customer_id);
        revertedBookingId = bk.booking_id;
      }
    }

    deleteRowByKey_(SHEET_NAMES.TRANSACTIONS, 'tx_id', txId);
    return {
      deleted: true,
      tx_id: txId,
      reverted_booking_id: revertedBookingId
    };
  });
}

/* ==================== BÁO CÁO KPI, CHART & HEATMAP (OWNER ONLY) ==================== */

function getReportsData_(startDate, endDate, sportType) {
  var start = startDate || todayDateStr_().substring(0, 7) + '-01';
  var end = endDate || todayDateStr_();
  var sportFilter = String(sportType || 'ALL').toUpperCase();

  var settings = getSettingsMap_();
  var courtsAll = getCourtsList_();
  var courts = [];
  var courtMap = {};
  for (var c = 0; c < courtsAll.length; c++) {
    if (!toBool_(courtsAll[c].is_active)) continue;
    courtMap[courtsAll[c].court_id] = courtsAll[c];
    if (sportFilter === 'ALL' || String(courtsAll[c].sport_type).toUpperCase() === sportFilter) {
      courts.push(courtsAll[c]);
    }
  }

  var openMin = timeToMinutes_(settings.open_time || '05:00');
  var closeMin = timeToMinutes_(settings.close_time || '23:00');
  var openHour = Math.floor(openMin / 60);
  var closeHour = Math.ceil(closeMin / 60);
  var openHoursPerDay = Math.max(1, (closeMin - openMin) / 60);
  var numDays = Math.max(1, Math.round((parseDateStr_(end).getTime() - parseDateStr_(start).getTime()) / 86400000) + 1);

  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var txs = readAllRows_(SHEET_NAMES.TRANSACTIONS);
  var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);

  var courtRevenue = 0;
  var itemsRevenue = 0;
  var bookedHours = 0;
  var cancelledCount = 0;
  var perCourtMap = {};
  var weeklyMap = {};
  var cusSpendMap = {};
  var hoursList = [];
  for (var h = openHour; h < closeHour; h++) {
    hoursList.push(h);
  }
  // Ma trận Heatmap 7 thứ (T2=1..T7=6, CN=0) x hoursList
  var heatmapCounts = {};
  var dayOrder = [1, 2, 3, 4, 5, 6, 0];
  for (var di = 0; di < dayOrder.length; di++) {
    for (var hi = 0; hi < hoursList.length; hi++) {
      heatmapCounts[dayOrder[di] + '_' + hoursList[hi]] = 0;
    }
  }

  for (var i = 0; i < courts.length; i++) {
    perCourtMap[courts[i].court_id] = {
      court_id: courts[i].court_id,
      court_name: courts[i].court_name,
      amount: 0,
      sessions: 0,
      hours: 0
    };
  }

  for (var b = 0; b < bookings.length; b++) {
    var bk = bookings[b];
    if (bk.play_date < start || bk.play_date > end) continue;
    var ct = courtMap[bk.court_id];
    if (!ct) continue;
    if (sportFilter !== 'ALL' && String(ct.sport_type).toUpperCase() !== sportFilter) continue;
    if (String(bk.status).toUpperCase() === 'CANCELLED') {
      cancelledCount += 1;
      continue;
    }

    var cFee = Math.max(0, toNum_(bk.court_fee) - toNum_(bk.discount_amount));
    var iFee = toNum_(bk.items_fee);
    var totalBk = cFee + iFee;
    var dur = toNum_(bk.duration_hours);

    courtRevenue += cFee;
    itemsRevenue += iFee;
    bookedHours += dur;

    if (perCourtMap[bk.court_id]) {
      perCourtMap[bk.court_id].amount += totalBk;
      perCourtMap[bk.court_id].sessions += 1;
      perCourtMap[bk.court_id].hours = Math.round((perCourtMap[bk.court_id].hours + dur) * 100) / 100;
    }

    // Nhóm tuần theo ngày đầu tuần (T2) hoặc bước 7 ngày từ startDate
    var dayDiff = Math.max(0, Math.floor((parseDateStr_(bk.play_date).getTime() - parseDateStr_(start).getTime()) / 86400000));
    var weekIdx = Math.floor(dayDiff / 7);
    var weekStartStr = addDaysStr_(start, weekIdx * 7);
    var wp = weekStartStr.split('-');
    var wLabel = wp[2] + '/' + wp[1];
    if (!weeklyMap[weekIdx]) {
      weeklyMap[weekIdx] = { idx: weekIdx, label: wLabel, amount: 0, court_amount: 0, items_amount: 0 };
    }
    weeklyMap[weekIdx].amount += totalBk;
    weeklyMap[weekIdx].court_amount += cFee;
    weeklyMap[weekIdx].items_amount += iFee;

    // Top khách chi tiêu
    var cusKey = bk.customer_id || bk.customer_name;
    if (!cusSpendMap[cusKey]) {
      cusSpendMap[cusKey] = { customer_name: bk.customer_name, phone: bk.customer_phone, sessions: 0, amount: 0 };
    }
    cusSpendMap[cusKey].sessions += 1;
    cusSpendMap[cusKey].amount += totalBk;

    // Đếm heatmap theo từng giờ giao nhau
    var dow = getDayOfWeek_(bk.play_date);
    var bStartM = timeToMinutes_(bk.start_time);
    var bEndM = timeToMinutes_(bk.end_time);
    for (var hh = openHour; hh < closeHour; hh++) {
      if (isTimeOverlap_(bStartM, bEndM, hh * 60, (hh + 1) * 60)) {
        heatmapCounts[dow + '_' + hh] = (heatmapCounts[dow + '_' + hh] || 0) + 1;
      }
    }
  }

  // Tính doanh thu bán lẻ & Thu/Chi thực tế từ Transactions
  var retailRevenue = 0;
  var totalIncome = 0;
  var totalExpense = 0;
  for (var t = 0; t < txs.length; t++) {
    var tx = txs[t];
    if (tx.tx_date < start || tx.tx_date > end) continue;
    var amt = toNum_(tx.amount);
    if (String(tx.tx_type).toUpperCase() === 'INCOME') {
      totalIncome += amt;
      if (tx.category === 'RETAIL_POS') {
        retailRevenue += amt;
        itemsRevenue += amt;
        var rDiff = Math.max(0, Math.floor((parseDateStr_(tx.tx_date).getTime() - parseDateStr_(start).getTime()) / 86400000));
        var rIdx = Math.floor(rDiff / 7);
        var rStartStr = addDaysStr_(start, rIdx * 7);
        var rp = rStartStr.split('-');
        if (!weeklyMap[rIdx]) {
          weeklyMap[rIdx] = { idx: rIdx, label: rp[2] + '/' + rp[1], amount: 0, court_amount: 0, items_amount: 0 };
        }
        weeklyMap[rIdx].amount += amt;
        weeklyMap[rIdx].items_amount += amt;
      }
    } else {
      totalExpense += amt;
    }
  }

  var totalDebt = 0;
  for (var cu = 0; cu < customers.length; cu++) {
    totalDebt += toNum_(customers[cu].total_debt);
  }

  var capacityHours = Math.max(1, courts.length * openHoursPerDay * numDays);
  var occupancyPct = Math.min(100, Math.round((bookedHours / capacityHours) * 1000) / 10);

  var weeklyArr = Object.keys(weeklyMap).map(function (k) {
    var w = weeklyMap[k];
    return {
      idx: w.idx,
      label: w.label,
      amount: Math.round(w.amount),
      court_amount: Math.round(w.court_amount),
      items_amount: Math.round(w.items_amount)
    };
  });
  weeklyArr.sort(function (a, b) { return a.idx - b.idx; });

  var courtArr = Object.keys(perCourtMap).map(function (k) {
    return perCourtMap[k];
  });

  var topCustomers = Object.keys(cusSpendMap).map(function (k) {
    return cusSpendMap[k];
  });
  topCustomers.sort(function (a, b) { return b.amount - a.amount; });
  topCustomers = topCustomers.slice(0, 10);

  var maxHeat = 0;
  var heatKeys = Object.keys(heatmapCounts);
  for (var hk = 0; hk < heatKeys.length; hk++) {
    if (heatmapCounts[heatKeys[hk]] > maxHeat) maxHeat = heatmapCounts[heatKeys[hk]];
  }

  return {
    startDate: start,
    endDate: end,
    sportType: sportFilter,
    kpis: {
      total_revenue: Math.round(courtRevenue + itemsRevenue),
      court_revenue: Math.round(courtRevenue),
      items_revenue: Math.round(itemsRevenue),
      retail_revenue: Math.round(retailRevenue),
      booked_hours: Math.round(bookedHours * 100) / 100,
      capacity_hours: Math.round(capacityHours * 100) / 100,
      occupancy_pct: occupancyPct,
      total_income: Math.round(totalIncome),
      total_expense: Math.round(totalExpense),
      net_profit: Math.round(totalIncome - totalExpense),
      total_debt: Math.round(totalDebt),
      cancelled_count: cancelledCount
    },
    weekly_revenue: weeklyArr,
    court_revenue: courtArr,
    heatmap: {
      days: [
        { dow: 1, label: 'T2' }, { dow: 2, label: 'T3' }, { dow: 3, label: 'T4' },
        { dow: 4, label: 'T5' }, { dow: 5, label: 'T6' }, { dow: 6, label: 'T7' }, { dow: 0, label: 'CN' }
      ],
      hours: hoursList,
      counts: heatmapCounts,
      maxCount: maxHeat
    },
    top_customers: topCustomers
  };
}

function getHeatmapDetail_(startDate, endDate, sportType, dayOfWeek, hour) {
  var start = startDate || todayDateStr_().substring(0, 7) + '-01';
  var end = endDate || todayDateStr_();
  var sportFilter = String(sportType || 'ALL').toUpperCase();
  var targetDow = Number(dayOfWeek);
  var targetHour = Number(hour);
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var out = [];

  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (String(b.status).toUpperCase() === 'CANCELLED') continue;
    if (b.play_date < start || b.play_date > end) continue;
    if (getDayOfWeek_(b.play_date) !== targetDow) continue;
    var ct = getCourtById_(b.court_id);
    if (sportFilter !== 'ALL' && (!ct || String(ct.sport_type).toUpperCase() !== sportFilter)) continue;
    if (isTimeOverlap_(timeToMinutes_(b.start_time), timeToMinutes_(b.end_time), targetHour * 60, (targetHour + 1) * 60)) {
      var clean = stripInternalFields_(b);
      clean.court_name = ct ? ct.court_name : b.court_id;
      out.push(clean);
    }
  }
  out.sort(function (a, b) {
    if (a.play_date !== b.play_date) return a.play_date > b.play_date ? -1 : 1;
    return timeToMinutes_(a.start_time) - timeToMinutes_(b.start_time);
  });
  return out;
}

/* ==================== CÀI ĐẶT HỆ THỐNG, SÂN & BẢNG GIÁ (OWNER ONLY) ==================== */

function updateSettings_(payload) {
  return withScriptLock_(function () {
    var allowedKeys = [
      'venue_name', 'venue_phone', 'venue_address', 'bank_bin', 'bank_account_no',
      'bank_account_name', 'open_time', 'close_time', 'warn_before_minutes',
      'holiday_surcharge_pct', 'fixed_discount_pct', 'holiday_dates'
    ];
    var updates = (payload && payload.settings) ? payload.settings : (payload || {});
    if (updates.venue_name !== undefined && !String(updates.venue_name).trim()) {
      throw new Error('Tên cụm sân không được để trống.');
    }

    var sheet = getSheet_(SHEET_NAMES.SETTINGS);
    var headerInfo = getHeaderMap_(sheet);
    var keyIdx = headerInfo.map.setting_key;
    var valIdx = headerInfo.map.setting_value;
    var lastRow = sheet.getLastRow();
    var allValues = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, headerInfo.lastCol).getValues() : [];
    var rowIdxByKey = {};
    for (var r = 0; r < allValues.length; r++) {
      var kName = String(allValues[r][keyIdx] || '').trim();
      if (kName) rowIdxByKey[kName] = r;
    }

    var dirtyMatrix = false;
    var toAppend = [];
    for (var k = 0; k < allowedKeys.length; k++) {
      var key = allowedKeys[k];
      if (updates[key] === undefined) continue;
      var val = String(updates[key] === null ? '' : updates[key]).trim();
      if ((key === 'open_time' || key === 'close_time') && !/^\d{2}:\d{2}$/.test(val)) {
        throw new Error('Giờ mở/đóng cửa phải theo định dạng HH:mm.');
      }
      if (rowIdxByKey[key] !== undefined) {
        allValues[rowIdxByKey[key]][valIdx] = serializeCellValue_('setting_value', val);
        dirtyMatrix = true;
      } else {
        toAppend.push({ setting_key: key, setting_value: val, description: '' });
      }
    }

    if (dirtyMatrix && allValues.length > 0) {
      sheet.getRange(2, 1, allValues.length, headerInfo.lastCol).setValues(allValues);
      invalidateSheetMemo_(SHEET_NAMES.SETTINGS);
    }
    if (toAppend.length > 0) {
      appendRowsBatch_(SHEET_NAMES.SETTINGS, toAppend);
    }
    invalidateCache_([CACHE_KEYS.SETTINGS]);
    return JSON.parse(JSON.stringify(getSettingsMap_()));
  });
}

function saveCourt_(payload) {
  return withScriptLock_(function () {
    var name = String(payload.court_name || '').trim();
    if (!name) throw new Error('Vui lòng nhập tên sân.');
    var sport = String(payload.sport_type || 'BADMINTON').toUpperCase() === 'PICKLEBALL' ? 'PICKLEBALL' : 'BADMINTON';
    var sortOrder = Math.round(toNum_(payload.sort_order, 1));
    var isActive = payload.is_active !== false;
    var note = String(payload.note || '').trim();

    if (payload.court_id) {
      var updated = updateRowByKey_(SHEET_NAMES.COURTS, 'court_id', payload.court_id, {
        court_name: name,
        sport_type: sport,
        sort_order: sortOrder,
        is_active: isActive,
        note: note
      });
      if (!updated) throw new Error('Không tìm thấy sân.');
      invalidateCache_([CACHE_KEYS.COURTS]);
      return stripInternalFields_(updated);
    }

    var newCourt = {
      court_id: generateId_('C'),
      court_name: name,
      sport_type: sport,
      sort_order: sortOrder,
      is_active: isActive,
      note: note
    };
    appendRowObject_(SHEET_NAMES.COURTS, newCourt);
    invalidateCache_([CACHE_KEYS.COURTS]);
    return newCourt;
  });
}

function deleteCourt_(courtId) {
  return withScriptLock_(function () {
    if (!courtId) throw new Error('Thiếu mã sân.');
    var deleted = deleteRowByKey_(SHEET_NAMES.COURTS, 'court_id', courtId);
    if (!deleted) throw new Error('Không tìm thấy sân.');
    invalidateCache_([CACHE_KEYS.COURTS]);
    return { deleted: true, court_id: courtId };
  });
}

function savePricingRule_(payload) {
  return withScriptLock_(function () {
    var sport = String(payload.sport_type || 'BADMINTON').toUpperCase() === 'PICKLEBALL' ? 'PICKLEBALL' : 'BADMINTON';
    var dayType = String(payload.day_type || 'WEEKDAY').toUpperCase() === 'WEEKEND' ? 'WEEKEND' : 'WEEKDAY';
    var startTime = String(payload.start_time || '').trim();
    var endTime = String(payload.end_time || '').trim();
    if (timeToMinutes_(endTime) <= timeToMinutes_(startTime)) {
      throw new Error('Giờ kết thúc khung giá phải lớn hơn giờ bắt đầu.');
    }
    var price = Math.max(0, roundToThousand_(toNum_(payload.price_per_hour)));
    var isPeak = toBool_(payload.is_peak);
    var colorHex = /^#[0-9a-fA-F]{6}$/.test(String(payload.color_hex || ''))
      ? String(payload.color_hex)
      : (isPeak ? '#fef3c7' : '#dcfce7');

    if (payload.rule_id) {
      var updated = updateRowByKey_(SHEET_NAMES.PRICING, 'rule_id', payload.rule_id, {
        sport_type: sport,
        day_type: dayType,
        start_time: startTime,
        end_time: endTime,
        price_per_hour: price,
        is_peak: isPeak,
        color_hex: colorHex
      });
      if (!updated) throw new Error('Không tìm thấy khung giá.');
      invalidateCache_([CACHE_KEYS.PRICING]);
      return stripInternalFields_(updated);
    }

    var newRule = {
      rule_id: generateId_('PR'),
      sport_type: sport,
      day_type: dayType,
      start_time: startTime,
      end_time: endTime,
      price_per_hour: price,
      is_peak: isPeak,
      color_hex: colorHex
    };
    appendRowObject_(SHEET_NAMES.PRICING, newRule);
    invalidateCache_([CACHE_KEYS.PRICING]);
    return newRule;
  });
}

function deletePricingRule_(ruleId) {
  return withScriptLock_(function () {
    var deleted = deleteRowByKey_(SHEET_NAMES.PRICING, 'rule_id', ruleId);
    invalidateCache_([CACHE_KEYS.PRICING]);
    return { deleted: deleted };
  });
}
