/**
 * BookingService.gs - Tính tiền cắt khung giờ, chống trùng sân, kéo-thả,
 * lịch cố định thông minh (dryRun + bỏ qua ngày trùng), nhận sân, gia hạn +30p & thu tiền.
 */

/**
 * Thuật toán tính tiền sân cắt lát khung giờ theo bước 15 phút
 */
function calculateCourtFee_(sportType, playDate, startTime, endTime, bookingType, customPrice, settings, pricingRules) {
  settings = settings || getSettingsMap_();
  pricingRules = pricingRules || getPricingList_();

  var startMin = timeToMinutes_(startTime);
  var endMin = timeToMinutes_(endTime);
  if (endMin <= startMin) {
    throw new Error('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
  }

  var dayType = isWeekend_(playDate) ? 'WEEKEND' : 'WEEKDAY';
  var sport = String(sportType || 'BADMINTON').toUpperCase();
  var matchingRules = [];
  for (var i = 0; i < pricingRules.length; i++) {
    var rule = pricingRules[i];
    if (String(rule.sport_type).toUpperCase() === sport && String(rule.day_type).toUpperCase() === dayType) {
      matchingRules.push({
        rule_id: rule.rule_id,
        start: timeToMinutes_(rule.start_time),
        end: timeToMinutes_(rule.end_time),
        price: toNum_(rule.price_per_hour),
        is_peak: toBool_(rule.is_peak),
        label: rule.start_time + ' - ' + rule.end_time
      });
    }
  }

  // Fallback nếu chủ sân chưa cấu hình giá đủ cho loại sân đó
  var fallbackRate = sport === 'PICKLEBALL' ? 140000 : 80000;
  var rawTotal = 0;
  var bucketMap = {};
  var cursor = startMin;
  while (cursor < endMin) {
    var nextStep = Math.min(endMin, cursor + 15);
    var sliceMins = nextStep - cursor;
    var sliceRate = fallbackRate;
    var sliceLabel = 'Giá mặc định';
    var isPeak = false;
    for (var r = 0; r < matchingRules.length; r++) {
      var mr = matchingRules[r];
      if (cursor >= mr.start && cursor < mr.end) {
        sliceRate = mr.price;
        sliceLabel = mr.label;
        isPeak = mr.is_peak;
        break;
      }
    }
    rawTotal += (sliceMins / 60) * sliceRate;
    var bKey = sliceLabel + '|' + sliceRate;
    if (!bucketMap[bKey]) {
      bucketMap[bKey] = { label: sliceLabel, rate: sliceRate, minutes: 0, subtotal: 0, is_peak: isPeak };
    }
    bucketMap[bKey].minutes += sliceMins;
    bucketMap[bKey].subtotal += (sliceMins / 60) * sliceRate;
    cursor = nextStep;
  }

  var breakdown = [];
  var bKeys = Object.keys(bucketMap);
  for (var b = 0; b < bKeys.length; b++) {
    var item = bucketMap[bKeys[b]];
    breakdown.push({
      label: item.label,
      rate: item.rate,
      hours: Math.round((item.minutes / 60) * 100) / 100,
      subtotal: roundToThousand_(item.subtotal),
      is_peak: item.is_peak
    });
  }

  // Kiểm tra ngày lễ
  var holidayStr = String(settings.holiday_dates || '');
  var holidays = holidayStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var isHoliday = holidays.indexOf(String(playDate).trim()) !== -1;
  var holidayPct = isHoliday ? toNum_(settings.holiday_surcharge_pct, 0) : 0;
  var afterHoliday = rawTotal * (1 + holidayPct / 100);
  var holidaySurcharge = roundToThousand_(afterHoliday - rawTotal);

  var hasCustomPrice = customPrice !== '' && customPrice !== null && customPrice !== undefined && !isNaN(Number(customPrice)) && Number(customPrice) >= 0;
  var fixedDiscountPct = (String(bookingType).toUpperCase() === 'FIXED' && !hasCustomPrice)
    ? toNum_(settings.fixed_discount_pct, 0)
    : 0;
  var fixedDiscount = roundToThousand_(afterHoliday * (fixedDiscountPct / 100));
  var computedFee = roundToThousand_(Math.max(0, afterHoliday - fixedDiscount));
  var finalFee = hasCustomPrice ? roundToThousand_(Number(customPrice)) : computedFee;

  return {
    day_type: dayType,
    duration_hours: Math.round(((endMin - startMin) / 60) * 100) / 100,
    raw_fee: roundToThousand_(rawTotal),
    is_holiday: isHoliday,
    holiday_surcharge_pct: holidayPct,
    holiday_surcharge: holidaySurcharge,
    fixed_discount_pct: fixedDiscountPct,
    fixed_discount: fixedDiscount,
    computed_fee: computedFee,
    custom_price_applied: hasCustomPrice,
    court_fee: finalFee,
    breakdown: breakdown
  };
}

function previewCourtFee_(payload) {
  var court = getCourtById_(payload.courtId);
  if (!court) throw new Error('Không tìm thấy sân.');
  return calculateCourtFee_(
    court.sport_type,
    payload.playDate || todayDateStr_(),
    payload.startTime,
    payload.endTime,
    payload.bookingType || 'SINGLE',
    payload.customPrice
  );
}

/**
 * Tìm booking gây trùng lịch trên cùng sân, cùng ngày (bỏ qua CANCELLED và COMPLETED đã trả sân)
 */
function findBookingConflict_(bookings, courtId, playDate, startTime, endTime, excludeBookingId) {
  var targetCourt = String(courtId);
  var targetDate = String(playDate);
  var excludeId = excludeBookingId ? String(excludeBookingId) : '';
  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    var st = String(b.status).toUpperCase();
    if (st === 'CANCELLED' || st === 'COMPLETED') continue;
    if (excludeId && String(b.booking_id) === excludeId) continue;
    if (String(b.court_id) !== targetCourt) continue;
    if (String(b.play_date) !== targetDate) continue;
    if (isTimeOverlap_(startTime, endTime, b.start_time, b.end_time)) {
      return b;
    }
  }
  return null;
}

function checkCourtAvailability_(playDate, startTime, endTime, excludeBookingId) {
  var courts = getCourtsList_();
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var settings = getSettingsMap_();
  var pricing = getPricingList_();
  var dateStr = playDate || todayDateStr_();
  var out = [];

  for (var i = 0; i < courts.length; i++) {
    var c = courts[i];
    if (!toBool_(c.is_active)) continue;
    var conflict = findBookingConflict_(bookings, c.court_id, dateStr, startTime, endTime, excludeBookingId);
    var feeInfo = null;
    if (startTime && endTime && timeToMinutes_(endTime) > timeToMinutes_(startTime)) {
      feeInfo = calculateCourtFee_(c.sport_type, dateStr, startTime, endTime, 'SINGLE', '', settings, pricing);
    }
    out.push({
      court_id: c.court_id,
      court_name: c.court_name,
      sport_type: c.sport_type,
      available: !conflict,
      conflict_text: conflict ? ('Bận (' + conflict.start_time + ' - ' + conflict.end_time + ')') : 'Trống',
      conflict_customer: conflict ? conflict.customer_name : '',
      estimated_fee: feeInfo ? feeInfo.court_fee : 0
    });
  }
  return out;
}

function ensureCustomerRecord_(name, phone, note) {
  var cleanPhone = normalizePhone_(phone || '');
  var cleanName = String(name || '').trim() || 'Khách lẻ';
  var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);

  if (cleanPhone) {
    for (var i = 0; i < customers.length; i++) {
      if (normalizePhone_(customers[i].phone) === cleanPhone) {
        return customers[i];
      }
    }
  }
  var newCus = {
    customer_id: generateId_('CUS'),
    customer_name: cleanName,
    phone: cleanPhone,
    customer_group: /^(clb|nhóm|nhom|club)\b/i.test(cleanName) ? 'CLUB' : 'WALK_IN',
    total_sessions: 0,
    total_spent: 0,
    total_debt: 0,
    note: String(note || '').trim(),
    created_at: nowDatetimeStr_()
  };
  appendRowObject_(SHEET_NAMES.CUSTOMERS, newCus);
  return newCus;
}

function recalcCustomerStats_(customerId, bookingsOpt) {
  if (!customerId) return;
  var bookings = bookingsOpt || readAllRows_(SHEET_NAMES.BOOKINGS);
  var sessions = 0;
  var spent = 0;
  var debt = 0;
  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (String(b.customer_id) !== String(customerId)) continue;
    if (String(b.status).toUpperCase() === 'CANCELLED') continue;
    sessions++;
    spent += toNum_(b.paid_amount);
    debt += toNum_(b.debt_amount);
  }
  updateRowByKey_(SHEET_NAMES.CUSTOMERS, 'customer_id', customerId, {
    total_sessions: sessions,
    total_spent: Math.round(spent),
    total_debt: Math.round(debt)
  });
}

function computePaymentStatus_(totalDue, paidAmount) {
  var debt = Math.max(0, Math.round(toNum_(totalDue) - toNum_(paidAmount)));
  if (debt === 0) return 'PAID';
  if (toNum_(paidAmount) > 0) return 'PARTIAL';
  return 'UNPAID';
}

function createBooking_(payload, user) {
  return withScriptLock_(function () {
    var courtId = String(payload.court_id || '').trim();
    var playDate = String(payload.play_date || todayDateStr_()).trim();
    var startTime = String(payload.start_time || '').trim();
    var endTime = String(payload.end_time || '').trim();
    var bookingType = String(payload.booking_type || 'SINGLE').toUpperCase() === 'FIXED' ? 'FIXED' : 'SINGLE';

    var court = getCourtById_(courtId);
    if (!court || !toBool_(court.is_active)) {
      throw new Error('Sân không tồn tại hoặc đã tạm ngưng.');
    }
    var startMin = timeToMinutes_(startTime);
    var endMin = timeToMinutes_(endTime);
    if (endMin <= startMin) {
      throw new Error('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
    }

    // Kiểm tra trùng lịch NGAY BÊN TRONG LOCK
    var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
    var conflict = findBookingConflict_(bookings, courtId, playDate, startTime, endTime, '');
    if (conflict) {
      throw new Error('Sân đã có người đặt trong khung giờ này (' + conflict.start_time + ' - ' + conflict.end_time + ', ' + conflict.customer_name + ').');
    }

    var customerName = String(payload.customer_name || '').trim();
    var customerPhone = normalizePhone_(payload.customer_phone || '');
    if (!customerName) {
      throw new Error('Vui lòng nhập tên khách hàng.');
    }
    var customer = ensureCustomerRecord_(customerName, customerPhone, '');

    var settings = getSettingsMap_();
    var pricing = getPricingList_();
    var customPriceRaw = payload.custom_price;
    var hasCustomPrice = customPriceRaw !== '' && customPriceRaw !== null && customPriceRaw !== undefined && !isNaN(Number(customPriceRaw)) && Number(customPriceRaw) >= 0;
    var feeRes = calculateCourtFee_(
      court.sport_type, playDate, startTime, endTime, bookingType,
      hasCustomPrice ? Number(customPriceRaw) : '', settings, pricing
    );

    var courtFee = feeRes.court_fee;
    var discountAmount = Math.max(0, roundToThousand_(toNum_(payload.discount_amount)));
    var depositAmount = Math.max(0, roundToThousand_(toNum_(payload.deposit_amount)));
    var depositMethod = depositAmount > 0
      ? (String(payload.deposit_method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH')
      : 'NONE';

    var totalDue = Math.max(0, courtFee - discountAmount);
    var paidAmount = depositAmount;
    var debtAmount = Math.max(0, totalDue - paidAmount);
    var status = payload.check_in_now ? 'PLAYING' : 'BOOKED';
    var paymentStatus = computePaymentStatus_(totalDue, paidAmount);

    var booking = {
      booking_id: generateId_('BK'),
      series_id: String(payload.series_id || ''),
      court_id: courtId,
      play_date: playDate,
      start_time: minutesToTime_(startMin),
      end_time: minutesToTime_(endMin),
      duration_hours: feeRes.duration_hours,
      customer_id: customer.customer_id,
      customer_name: customerName,
      customer_phone: customerPhone,
      booking_type: bookingType,
      court_fee: courtFee,
      items_fee: 0,
      discount_amount: discountAmount,
      custom_price: hasCustomPrice ? roundToThousand_(Number(customPriceRaw)) : '',
      deposit_amount: depositAmount,
      deposit_method: depositMethod,
      paid_amount: paidAmount,
      debt_amount: debtAmount,
      status: status,
      payment_status: paymentStatus,
      created_by: user.username,
      created_at: nowDatetimeStr_(),
      note: String(payload.note || '').trim()
    };

    appendRowObject_(SHEET_NAMES.BOOKINGS, booking);
    var bookingsAfter = bookings.concat([booking]);

    if (depositAmount > 0) {
      appendRowObject_(SHEET_NAMES.TRANSACTIONS, {
        tx_id: generateId_('TX'),
        tx_datetime: nowDatetimeStr_(),
        tx_date: todayDateStr_(),
        tx_type: 'INCOME',
        category: 'DEPOSIT',
        ref_id: booking.booking_id,
        court_name: court.court_name,
        customer_name: booking.customer_name,
        amount: depositAmount,
        payment_method: depositMethod,
        description: 'Tiền cọc đặt sân ' + court.court_name + ' (' + playDate + ' ' + booking.start_time + '-' + booking.end_time + ')',
        collector_username: user.username,
        collector_name: user.full_name
      });
    }

    recalcCustomerStats_(customer.customer_id, bookingsAfter);

    var createdMatch = null;
    if (payload.open_matchmaking) {
      var mmNeeded = Math.max(2, Math.min(20, Math.round(toNum_(payload.match_needed_players, 4))));
      var mmFee = roundToThousand_(toNum_(payload.match_fee_per_player, 0));
      if (mmFee <= 0) {
        mmFee = roundToThousand_(courtFee / mmNeeded);
      }
      var initParticipants = [{
        id: 'P_' + Utilities.getUuid().substring(0, 6).toUpperCase(),
        name: customerName,
        phone: customerPhone,
        paid: depositAmount >= mmFee && mmFee > 0,
        method: depositMethod === 'TRANSFER' ? 'TRANSFER' : 'CASH',
        paid_at: depositAmount >= mmFee && mmFee > 0 ? nowDatetimeStr_() : ''
      }];
      var mmRow = {
        match_id: generateId_('MM'),
        booking_id: booking.booking_id,
        court_id: courtId,
        play_date: playDate,
        start_time: booking.start_time,
        end_time: booking.end_time,
        skill_level: String(payload.match_skill_level || 'Mọi trình độ').trim(),
        needed_players: mmNeeded,
        fee_per_player: mmFee,
        participants_json: JSON.stringify(initParticipants),
        status: initParticipants.length >= mmNeeded ? 'FULL' : 'OPEN',
        created_by: user.username
      };
      appendRowObject_(SHEET_NAMES.MATCHMAKING, mmRow);
      createdMatch = enrichMatch_(mmRow);
    }

    return {
      booking: booking,
      created_match: createdMatch,
      fee_breakdown: feeRes,
      vietqr_url: depositMethod === 'TRANSFER' && depositAmount > 0
        ? buildVietQrUrl_(settings, depositAmount, 'Coc ' + court.court_name + ' ' + booking.booking_id)
        : ''
    };
  });
}

function updateBooking_(payload, user) {
  return withScriptLock_(function () {
    var bookingId = String(payload.booking_id || '').trim();
    if (!bookingId) throw new Error('Thiếu mã đặt sân.');
    var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
    var existing = null;
    for (var i = 0; i < bookings.length; i++) {
      if (String(bookings[i].booking_id) === bookingId) {
        existing = bookings[i];
        break;
      }
    }
    if (!existing) throw new Error('Không tìm thấy lượt đặt sân.');

    var courtId = String(payload.court_id || existing.court_id);
    var playDate = String(payload.play_date || existing.play_date);
    var startTime = String(payload.start_time || existing.start_time);
    var endTime = String(payload.end_time || existing.end_time);
    var court = getCourtById_(courtId);
    if (!court) throw new Error('Sân không tồn tại.');

    var timeChanged = (
      courtId !== String(existing.court_id) ||
      playDate !== String(existing.play_date) ||
      startTime !== String(existing.start_time) ||
      endTime !== String(existing.end_time)
    );

    if (timeChanged) {
      if (timeToMinutes_(endTime) <= timeToMinutes_(startTime)) {
        throw new Error('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
      }
      var conflict = findBookingConflict_(bookings, courtId, playDate, startTime, endTime, bookingId);
      if (conflict) {
        throw new Error('Sân đã có người đặt trong khung giờ này (' + conflict.start_time + ' - ' + conflict.end_time + ').');
      }
    }

    var patch = {
      court_id: courtId,
      play_date: playDate,
      start_time: startTime,
      end_time: endTime,
      duration_hours: Math.round(((timeToMinutes_(endTime) - timeToMinutes_(startTime)) / 60) * 100) / 100,
      customer_name: payload.customer_name !== undefined ? String(payload.customer_name).trim() : existing.customer_name,
      customer_phone: payload.customer_phone !== undefined ? normalizePhone_(payload.customer_phone) : existing.customer_phone,
      note: payload.note !== undefined ? String(payload.note).trim() : existing.note
    };

    var hasCustomPrice = payload.custom_price !== undefined
      ? (payload.custom_price !== '' && payload.custom_price !== null && !isNaN(Number(payload.custom_price)))
      : (existing.custom_price !== '' && existing.custom_price !== null);
    var customPriceVal = payload.custom_price !== undefined
      ? (hasCustomPrice ? roundToThousand_(Number(payload.custom_price)) : '')
      : existing.custom_price;

    // Bảo toàn giá lịch sử: chỉ tính lại court_fee khi thay đổi sân/giờ hoặc ghi đè giá riêng
    if (timeChanged || payload.custom_price !== undefined || payload.booking_type !== undefined) {
      var bType = payload.booking_type || existing.booking_type;
      var feeInfo = calculateCourtFee_(court.sport_type, playDate, startTime, endTime, bType, customPriceVal);
      patch.court_fee = feeInfo.court_fee;
      patch.custom_price = customPriceVal;
      patch.booking_type = bType;
    }

    var newCourtFee = patch.court_fee !== undefined ? patch.court_fee : toNum_(existing.court_fee);
    var newDiscount = payload.discount_amount !== undefined ? Math.max(0, roundToThousand_(toNum_(payload.discount_amount))) : toNum_(existing.discount_amount);
    patch.discount_amount = newDiscount;
    var totalDue = Math.max(0, newCourtFee + toNum_(existing.items_fee) - newDiscount);
    var paid = toNum_(existing.paid_amount);
    patch.debt_amount = Math.max(0, totalDue - paid);
    patch.payment_status = computePaymentStatus_(totalDue, paid);

    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, patch);
    if (timeChanged) {
      var mmRows = readAllRows_(SHEET_NAMES.MATCHMAKING);
      for (var m = 0; m < mmRows.length; m++) {
        if (String(mmRows[m].booking_id) === bookingId) {
          updateRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', mmRows[m].match_id, {
            court_id: courtId,
            play_date: playDate,
            start_time: startTime,
            end_time: endTime
          });
        }
      }
    }
    var bookingsAfter = bookings.map(function (b) { return String(b.booking_id) === bookingId ? updated : b; });
    recalcCustomerStats_(existing.customer_id, bookingsAfter);
    return { booking: stripInternalFields_(updated) };
  });
}

/**
 * Kéo-thả đổi sân/giờ trên Lịch Timeline
 */
function moveBooking_(payload, user) {
  return updateBooking_({
    booking_id: payload.booking_id,
    court_id: payload.court_id,
    play_date: payload.play_date,
    start_time: payload.start_time,
    end_time: payload.end_time
  }, user);
}

/**
 * Hủy đúng 1 lượt đặt (kể cả khi nằm trong chuỗi cố định series_id) hoặc đánh dấu Khách không tới
 */
function cancelBooking_(bookingId, user, reason) {
  return withScriptLock_(function () {
    var existing = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
    if (!existing) throw new Error('Không tìm thấy lượt đặt sân.');
    if (String(existing.status).toUpperCase() === 'COMPLETED') {
      throw new Error('Không thể hủy lượt đã hoàn tất và trả sân.');
    }
    var patch = {
      status: 'CANCELLED',
      debt_amount: 0
    };
    if (String(reason || '').toUpperCase() === 'NO_SHOW') {
      var oldNote = String(existing.note || '').trim();
      patch.note = oldNote ? (oldNote + ' · Khách không tới') : 'Khách không tới';
    }
    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, patch);
    recalcCustomerStats_(existing.customer_id);
    return { booking: stripInternalFields_(updated) };
  });
}

function checkInBooking_(bookingId, user) {
  return withScriptLock_(function () {
    var existing = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
    if (!existing) throw new Error('Không tìm thấy lượt đặt sân.');
    if (String(existing.status).toUpperCase() === 'CANCELLED') {
      throw new Error('Lượt đặt này đã bị hủy.');
    }
    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, {
      status: 'PLAYING'
    });
    return { booking: stripInternalFields_(updated) };
  });
}

/**
 * Gia hạn +30 phút (kiểm tra trùng 30 phút kế tiếp bên trong Lock)
 */
function extendBooking30_(bookingId, user) {
  return withScriptLock_(function () {
    var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
    var existing = null;
    for (var i = 0; i < bookings.length; i++) {
      if (String(bookings[i].booking_id) === String(bookingId)) {
        existing = bookings[i];
        break;
      }
    }
    if (!existing) throw new Error('Không tìm thấy lượt đặt sân.');
    if (String(existing.status).toUpperCase() === 'CANCELLED') {
      throw new Error('Lượt đặt đã bị hủy.');
    }

    var settings = getSettingsMap_();
    var closeMin = timeToMinutes_(settings.close_time || '23:00');
    var oldEndMin = timeToMinutes_(existing.end_time);
    var newEndMin = oldEndMin + 30;
    if (newEndMin > closeMin) {
      throw new Error('Không thể gia hạn quá giờ đóng cửa (' + (settings.close_time || '23:00') + ').');
    }

    var newEndStr = minutesToTime_(newEndMin);
    var conflict = findBookingConflict_(bookings, existing.court_id, existing.play_date, existing.end_time, newEndStr, bookingId);
    if (conflict) {
      throw new Error('Sân đã có người đặt trong khung giờ này (' + conflict.start_time + ' - ' + conflict.end_time + ', ' + conflict.customer_name + ').');
    }

    var court = getCourtById_(existing.court_id);
    // Giữ nguyên giá lịch sử của phần đã đặt, chỉ cộng tiền của 30 phút gia hạn mới
    var extraFeeInfo = calculateCourtFee_(court.sport_type, existing.play_date, existing.end_time, newEndStr, existing.booking_type, '', settings);
    var newCourtFee = toNum_(existing.court_fee) + extraFeeInfo.court_fee;
    var newDuration = Math.round(((newEndMin - timeToMinutes_(existing.start_time)) / 60) * 100) / 100;
    var totalDue = Math.max(0, newCourtFee + toNum_(existing.items_fee) - toNum_(existing.discount_amount));
    var newDebt = Math.max(0, totalDue - toNum_(existing.paid_amount));

    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, {
      end_time: newEndStr,
      duration_hours: newDuration,
      court_fee: newCourtFee,
      debt_amount: newDebt,
      payment_status: computePaymentStatus_(totalDue, existing.paid_amount)
    });
    var bookingsAfter = bookings.map(function (b) { return String(b.booking_id) === String(bookingId) ? updated : b; });
    recalcCustomerStats_(existing.customer_id, bookingsAfter);
    return {
      booking: stripInternalFields_(updated),
      added_fee: extraFeeInfo.court_fee
    };
  });
}

/**
 * Thu tiền, ghi nợ phần thiếu và (tùy chọn) kết thúc trả sân
 */
function checkoutBooking_(payload, user) {
  return withScriptLock_(function () {
    var bookingId = String(payload.booking_id || '').trim();
    var existing = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
    if (!existing) throw new Error('Không tìm thấy lượt đặt sân.');
    if (String(existing.status).toUpperCase() === 'CANCELLED') {
      throw new Error('Không thể thu tiền đơn đã hủy.');
    }

    var discount = payload.discount_amount !== undefined
      ? Math.max(0, roundToThousand_(toNum_(payload.discount_amount)))
      : toNum_(existing.discount_amount);
    var totalDue = Math.max(0, toNum_(existing.court_fee) + toNum_(existing.items_fee) - discount);
    var currentPaid = toNum_(existing.paid_amount);
    var remainingBefore = Math.max(0, totalDue - currentPaid);

    var payAmount = Math.max(0, Math.round(toNum_(payload.pay_amount)));
    if (payAmount > remainingBefore && payload.allow_overpay !== true) {
      payAmount = remainingBefore;
    }
    var method = String(payload.payment_method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';
    var completeCourt = payload.complete_court !== false;

    var newPaid = currentPaid + payAmount;
    var newDebt = Math.max(0, totalDue - newPaid);
    var newPaymentStatus = computePaymentStatus_(totalDue, newPaid);
    var newStatus = completeCourt ? 'COMPLETED' : existing.status;

    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId, {
      discount_amount: discount,
      paid_amount: newPaid,
      debt_amount: newDebt,
      payment_status: newPaymentStatus,
      status: newStatus
    });

    if (payAmount > 0) {
      var court = getCourtById_(existing.court_id);
      appendRowObject_(SHEET_NAMES.TRANSACTIONS, {
        tx_id: generateId_('TX'),
        tx_datetime: nowDatetimeStr_(),
        tx_date: todayDateStr_(),
        tx_type: 'INCOME',
        category: 'COURT_PAYMENT',
        ref_id: bookingId,
        court_name: court ? court.court_name : existing.court_id,
        customer_name: existing.customer_name,
        amount: payAmount,
        payment_method: method,
        description: (newDebt > 0 ? 'Thu một phần sân ' : 'Thu tiền sân ') + (court ? court.court_name : existing.court_id) +
          ' (' + existing.play_date + ' ' + existing.start_time + '-' + existing.end_time + ')',
        collector_username: user.username,
        collector_name: user.full_name
      });
    }

    recalcCustomerStats_(existing.customer_id);
    return {
      booking: stripInternalFields_(updated),
      collected: payAmount,
      remaining_debt: newDebt
    };
  });
}

/**
 * Thuật toán đặt lịch cố định hàng tuần thông minh (hỗ trợ dryRun preview)
 */
function createRecurringBookings_(payload, user) {
  var courtId = String(payload.court_id || '').trim();
  var startDate = String(payload.start_date || todayDateStr_()).trim();
  var daysOfWeekRaw = Array.isArray(payload.days_of_week) ? payload.days_of_week : [];
  var daysOfWeek = daysOfWeekRaw.map(function (d) { return Number(d); }).filter(function (d) { return d >= 0 && d <= 6; });
  var numWeeks = Math.max(1, Math.min(52, Math.round(toNum_(payload.num_weeks, 4))));
  var startTime = String(payload.start_time || '').trim();
  var endTime = payload.end_time ? String(payload.end_time).trim() : minutesToTime_(timeToMinutes_(startTime) + Math.round(toNum_(payload.duration_hours, 2) * 60));
  var dryRun = Boolean(payload.dryRun);

  if (!courtId) throw new Error('Vui lòng chọn sân.');
  if (daysOfWeek.length === 0) throw new Error('Vui lòng chọn ít nhất 1 thứ trong tuần.');
  if (timeToMinutes_(endTime) <= timeToMinutes_(startTime)) {
    throw new Error('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
  }

  var court = getCourtById_(courtId);
  if (!court) throw new Error('Không tìm thấy sân.');

  var settings = getSettingsMap_();
  var pricing = getPricingList_();
  var hasCustomPrice = payload.custom_price !== '' && payload.custom_price !== null && payload.custom_price !== undefined && !isNaN(Number(payload.custom_price)) && Number(payload.custom_price) >= 0;

  var computePlan = function (existingBookings) {
    var totalDays = numWeeks * 7;
    var validDates = [];
    var skippedDates = [];
    var totalFee = 0;

    for (var offset = 0; offset < totalDays; offset++) {
      var candidate = addDaysStr_(startDate, offset);
      var dow = getDayOfWeek_(candidate);
      if (daysOfWeek.indexOf(dow) === -1) continue;

      var conflict = findBookingConflict_(existingBookings, courtId, candidate, startTime, endTime, '');
      if (conflict) {
        skippedDates.push({
          date: candidate,
          reason: 'Trùng lịch với ' + conflict.customer_name + ' (' + conflict.start_time + ' - ' + conflict.end_time + ')',
          conflict_customer: conflict.customer_name,
          conflict_time: conflict.start_time + ' - ' + conflict.end_time
        });
      } else {
        var feeRes = calculateCourtFee_(
          court.sport_type, candidate, startTime, endTime, 'FIXED',
          hasCustomPrice ? Number(payload.custom_price) : '', settings, pricing
        );
        validDates.push({
          date: candidate,
          day_of_week: dow,
          court_fee: feeRes.court_fee,
          duration_hours: feeRes.duration_hours,
          fixed_discount_pct: feeRes.fixed_discount_pct
        });
        totalFee += feeRes.court_fee;
      }
    }

    return {
      court_name: court.court_name,
      fixed_discount_pct: toNum_(settings.fixed_discount_pct, 10),
      validDates: validDates,
      skippedDates: skippedDates,
      totalFee: totalFee
    };
  };

  if (dryRun) {
    var plan = computePlan(readAllRows_(SHEET_NAMES.BOOKINGS));
    return {
      dryRun: true,
      court_name: plan.court_name,
      fixed_discount_pct: plan.fixed_discount_pct,
      validCount: plan.validDates.length,
      skippedCount: plan.skippedDates.length,
      validDates: plan.validDates,
      skippedDates: plan.skippedDates,
      totalFee: plan.totalFee
    };
  }

  return withScriptLock_(function () {
    var customerName = String(payload.customer_name || '').trim();
    if (!customerName) throw new Error('Vui lòng nhập tên CLB / Khách cố định.');
    var customerPhone = normalizePhone_(payload.customer_phone || '');
    var customer = ensureCustomerRecord_(customerName, customerPhone, 'Khách cố định');

    var freshPlan = computePlan(readAllRows_(SHEET_NAMES.BOOKINGS));
    if (freshPlan.validDates.length === 0) {
      throw new Error('Tất cả các buổi trong chuỗi đều bị trùng lịch.');
    }

    var seriesId = generateId_('SER');
    var nowStr = nowDatetimeStr_();
    var batch = [];
    for (var i = 0; i < freshPlan.validDates.length; i++) {
      var vd = freshPlan.validDates[i];
      batch.push({
        booking_id: 'BK_' + formatDate_(new Date(), 'yyMMddHHmmss') + '_' + pad2_(i + 1) + Utilities.getUuid().substring(0, 3).toUpperCase(),
        series_id: seriesId,
        court_id: courtId,
        play_date: vd.date,
        start_time: startTime,
        end_time: endTime,
        duration_hours: vd.duration_hours,
        customer_id: customer.customer_id,
        customer_name: customerName,
        customer_phone: customerPhone,
        booking_type: 'FIXED',
        court_fee: vd.court_fee,
        items_fee: 0,
        discount_amount: 0,
        custom_price: hasCustomPrice ? roundToThousand_(Number(payload.custom_price)) : '',
        deposit_amount: 0,
        deposit_method: 'NONE',
        paid_amount: 0,
        debt_amount: vd.court_fee,
        status: 'BOOKED',
        payment_status: 'UNPAID',
        created_by: user.username,
        created_at: nowStr,
        note: String(payload.note || ('Lịch cố định ' + seriesId)).trim()
      });
    }

    appendRowsBatch_(SHEET_NAMES.BOOKINGS, batch);
    recalcCustomerStats_(customer.customer_id);

    return {
      dryRun: false,
      series_id: seriesId,
      createdCount: batch.length,
      skippedCount: freshPlan.skippedDates.length,
      skippedDates: freshPlan.skippedDates,
      totalFee: freshPlan.totalFee
    };
  });
}

function getBookingsByRange_(startDate, endDate, courtId) {
  var start = startDate || todayDateStr_();
  var end = endDate || start;
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var out = [];
  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (String(b.status).toUpperCase() === 'CANCELLED') continue;
    if (b.play_date < start || b.play_date > end) continue;
    if (courtId && String(b.court_id) !== String(courtId)) continue;
    out.push(stripInternalFields_(b));
  }
  out.sort(function (a, b) {
    if (a.play_date !== b.play_date) return a.play_date < b.play_date ? -1 : 1;
    return timeToMinutes_(a.start_time) - timeToMinutes_(b.start_time);
  });
  return out;
}

function getCourtMapData_(dateStr, user) {
  var targetDate = dateStr || todayDateStr_();
  var courts = getCourtsList_();
  var allBookings = readAllRows_(SHEET_NAMES.BOOKINGS);
  var allTx = readAllRows_(SHEET_NAMES.TRANSACTIONS);

  var activeByCourt = {};
  var upcoming = [];
  var unpaidList = [];
  var totalSessionsToday = 0;
  var playingCount = 0;

  for (var i = 0; i < allBookings.length; i++) {
    var b = allBookings[i];
    var status = String(b.status).toUpperCase();
    if (status === 'CANCELLED') continue;

    if (b.play_date === targetDate) {
      totalSessionsToday++;
      if (status === 'PLAYING') {
        activeByCourt[b.court_id] = stripInternalFields_(b);
        playingCount++;
      } else if (status === 'BOOKED') {
        upcoming.push(stripInternalFields_(b));
      }
    }

    if ((status === 'PLAYING' || status === 'COMPLETED') && toNum_(b.debt_amount) > 0) {
      var courtRef = getCourtById_(b.court_id);
      var rowClean = stripInternalFields_(b);
      rowClean.court_name = courtRef ? courtRef.court_name : b.court_id;
      unpaidList.push(rowClean);
    }
  }

  upcoming.sort(function (a, b) {
    return timeToMinutes_(a.start_time) - timeToMinutes_(b.start_time);
  });
  unpaidList.sort(function (a, b) {
    if (a.play_date !== b.play_date) return a.play_date > b.play_date ? -1 : 1;
    return timeToMinutes_(b.start_time) - timeToMinutes_(a.start_time);
  });

  var collectedToday = 0;
  for (var t = 0; t < allTx.length; t++) {
    var tx = allTx[t];
    if (tx.tx_date === targetDate && String(tx.tx_type).toUpperCase() === 'INCOME') {
      collectedToday += toNum_(tx.amount);
    }
  }

  var settings = getSettingsMap_();
  var closeTimeStr = settings.close_time || '23:00';
  var nowMin = timeToMinutes_(nowTimeStr_());
  var isToday = targetDate === todayDateStr_();

  var upcomingByCourt = {};
  for (var uIdx = 0; uIdx < upcoming.length; uIdx++) {
    var ub = upcoming[uIdx];
    if (!upcomingByCourt[ub.court_id]) upcomingByCourt[ub.court_id] = [];
    upcomingByCourt[ub.court_id].push(ub);
  }

  var courtCards = [];
  var activeCourtsCount = 0;
  for (var c = 0; c < courts.length; c++) {
    var ct = courts[c];
    if (!toBool_(ct.is_active)) continue;
    activeCourtsCount++;
    var activeBk = activeByCourt[ct.court_id] || null;
    var courtUpList = upcomingByCourt[ct.court_id] || [];
    var nextBk = null;
    for (var k = 0; k < courtUpList.length; k++) {
      var cand = courtUpList[k];
      if (activeBk) {
        if (timeToMinutes_(cand.start_time) >= timeToMinutes_(activeBk.end_time)) {
          nextBk = cand;
          break;
        }
      } else if (!isToday || timeToMinutes_(cand.end_time) > nowMin) {
        nextBk = cand;
        break;
      }
    }
    var soonBooking = null;
    var freeUntil = closeTimeStr;
    if (!activeBk && nextBk) {
      var diffMin = timeToMinutes_(nextBk.start_time) - nowMin;
      if (isToday && diffMin <= 30 && diffMin >= -45) {
        soonBooking = nextBk;
      }
      freeUntil = nextBk.start_time;
    }
    courtCards.push({
      court_id: ct.court_id,
      court_name: ct.court_name,
      sport_type: ct.sport_type,
      note: ct.note,
      active_booking: activeBk,
      soon_booking: soonBooking,
      next_start_time: nextBk ? nextBk.start_time : '',
      free_until: freeUntil
    });
  }

  return {
    date: targetDate,
    kpis: {
      playing_count: playingCount,
      empty_count: Math.max(0, activeCourtsCount - playingCount),
      total_sessions_today: totalSessionsToday,
      collected_today: Math.round(collectedToday)
    },
    courts: courtCards,
    upcoming: upcoming.map(function (u) {
      var cr = getCourtById_(u.court_id);
      u.court_name = cr ? cr.court_name : u.court_id;
      return u;
    }),
    unpaid: unpaidList
  };
}

function getBookingDetail_(bookingId, user) {
  var booking = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
  if (!booking) throw new Error('Không tìm thấy lượt đặt sân.');
  var court = getCourtById_(booking.court_id);
  var settings = getSettingsMap_();
  var orderRows = readAllRows_(SHEET_NAMES.ORDER_ITEMS);
  var items = [];
  for (var i = 0; i < orderRows.length; i++) {
    if (String(orderRows[i].booking_id) === String(bookingId)) {
      var cleanItem = stripInternalFields_(orderRows[i]);
      if (user.role !== 'OWNER') {
        delete cleanItem.unit_cost;
      }
      items.push(cleanItem);
    }
  }

  var txRows = readAllRows_(SHEET_NAMES.TRANSACTIONS);
  var payments = [];
  for (var t = 0; t < txRows.length; t++) {
    if (String(txRows[t].ref_id) === String(bookingId) && String(txRows[t].tx_type).toUpperCase() === 'INCOME') {
      payments.push(stripInternalFields_(txRows[t]));
    }
  }

  var totalDue = Math.max(0, toNum_(booking.court_fee) + toNum_(booking.items_fee) - toNum_(booking.discount_amount));
  var remaining = Math.max(0, totalDue - toNum_(booking.paid_amount));
  return {
    booking: stripInternalFields_(booking),
    court_name: court ? court.court_name : booking.court_id,
    sport_type: court ? court.sport_type : 'BADMINTON',
    items: items,
    payments: payments,
    total_due: totalDue,
    remaining_amount: remaining,
    vietqr_url: buildVietQrUrl_(
      settings,
      remaining > 0 ? remaining : totalDue,
      (court ? court.court_name : booking.court_id) + ' ' + booking.customer_name
    )
  };
}
