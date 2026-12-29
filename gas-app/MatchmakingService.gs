/**
 * MatchmakingService.gs - Ghép kèo người chơi, chia tiền tự động, thu lẻ từng người & xuất mẫu Zalo
 */

function parseParticipants_(jsonStr) {
  if (!jsonStr) return [];
  if (Array.isArray(jsonStr)) return jsonStr;
  try {
    var parsed = JSON.parse(String(jsonStr));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function enrichMatch_(row) {
  var court = getCourtById_(row.court_id);
  var participants = parseParticipants_(row.participants_json);
  var paidCount = 0;
  var collectedAmount = 0;
  var fee = toNum_(row.fee_per_player);
  for (var i = 0; i < participants.length; i++) {
    if (participants[i].paid) {
      paidCount++;
      collectedAmount += fee;
    }
  }
  var needed = toNum_(row.needed_players, 4);
  return {
    match_id: row.match_id,
    booking_id: row.booking_id,
    court_id: row.court_id,
    court_name: court ? court.court_name : row.court_id,
    sport_type: court ? court.sport_type : 'BADMINTON',
    play_date: row.play_date,
    start_time: row.start_time,
    end_time: row.end_time,
    skill_level: row.skill_level,
    needed_players: needed,
    fee_per_player: fee,
    participants: participants,
    joined_count: participants.length,
    remaining_slots: Math.max(0, needed - participants.length),
    paid_count: paidCount,
    collected_amount: collectedAmount,
    status: String(row.status || 'OPEN').toUpperCase(),
    created_by: row.created_by
  };
}

function getMatchmakingList_(dateFilter) {
  var rows = readAllRows_(SHEET_NAMES.MATCHMAKING);
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    if (dateFilter && rows[i].play_date !== dateFilter) continue;
    out.push(enrichMatch_(rows[i]));
  }
  out.sort(function (a, b) {
    if (a.status === 'CLOSED' && b.status !== 'CLOSED') return 1;
    if (a.status !== 'CLOSED' && b.status === 'CLOSED') return -1;
    if (a.play_date !== b.play_date) return a.play_date < b.play_date ? -1 : 1;
    return timeToMinutes_(a.start_time) - timeToMinutes_(b.start_time);
  });
  return out;
}

function createMatchmaking_(payload, user) {
  return withScriptLock_(function () {
    var courtId = String(payload.court_id || '').trim();
    var playDate = String(payload.play_date || todayDateStr_()).trim();
    var startTime = String(payload.start_time || '').trim();
    var endTime = String(payload.end_time || '').trim();
    var bookingId = String(payload.booking_id || '').trim();

    if (bookingId) {
      var bk = findRowByKey_(SHEET_NAMES.BOOKINGS, 'booking_id', bookingId);
      if (bk) {
        courtId = bk.court_id;
        playDate = bk.play_date;
        startTime = bk.start_time;
        endTime = bk.end_time;
      }
    }

    var court = getCourtById_(courtId);
    if (!court) throw new Error('Vui lòng chọn sân hợp lệ.');
    if (!startTime || !endTime || timeToMinutes_(endTime) <= timeToMinutes_(startTime)) {
      throw new Error('Khung giờ ghép kèo không hợp lệ.');
    }

    var needed = Math.max(2, Math.min(20, Math.round(toNum_(payload.needed_players, 4))));
    var feePerPlayer = roundToThousand_(toNum_(payload.fee_per_player, 0));
    if (feePerPlayer <= 0) {
      var feeInfo = calculateCourtFee_(court.sport_type, playDate, startTime, endTime, 'SINGLE', '');
      feePerPlayer = roundToThousand_(feeInfo.court_fee / needed);
    }

    var row = {
      match_id: generateId_('MM'),
      booking_id: bookingId,
      court_id: courtId,
      play_date: playDate,
      start_time: startTime,
      end_time: endTime,
      skill_level: String(payload.skill_level || 'TB').trim(),
      needed_players: needed,
      fee_per_player: feePerPlayer,
      participants_json: '[]',
      status: 'OPEN',
      created_by: user.username
    };
    appendRowObject_(SHEET_NAMES.MATCHMAKING, row);
    return enrichMatch_(row);
  });
}

function addMatchParticipant_(payload, user) {
  return withScriptLock_(function () {
    var matchId = String(payload.match_id || '').trim();
    var name = String(payload.name || '').trim();
    var phone = normalizePhone_(payload.phone || '');
    if (!matchId) throw new Error('Thiếu mã kèo.');
    if (!name) throw new Error('Vui lòng nhập tên người chơi.');

    var row = findRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId);
    if (!row) throw new Error('Không tìm thấy kèo ghép.');
    if (String(row.status).toUpperCase() === 'CLOSED') {
      throw new Error('Kèo này đã đóng.');
    }

    var participants = parseParticipants_(row.participants_json);
    var needed = toNum_(row.needed_players, 4);
    if (participants.length >= needed) {
      throw new Error('Kèo đã đủ số người chơi.');
    }

    participants.push({
      id: 'P_' + Utilities.getUuid().substring(0, 6).toUpperCase(),
      name: name,
      phone: phone,
      paid: false,
      method: 'CASH',
      paid_at: ''
    });

    var newStatus = participants.length >= needed ? 'FULL' : 'OPEN';
    var updated = updateRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId, {
      participants_json: JSON.stringify(participants),
      status: newStatus
    });
    return enrichMatch_(updated);
  });
}

function removeMatchParticipant_(matchId, participantId, user) {
  return withScriptLock_(function () {
    var row = findRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId);
    if (!row) throw new Error('Không tìm thấy kèo ghép.');
    var participants = parseParticipants_(row.participants_json);
    var filtered = [];
    for (var i = 0; i < participants.length; i++) {
      var p = participants[i];
      if (String(p.id) === String(participantId)) {
        if (p.paid && user.role !== 'OWNER') {
          throw new Error('Người chơi này đã đóng tiền. Chỉ Chủ sân mới được xóa.');
        }
        continue;
      }
      filtered.push(p);
    }
    var newStatus = String(row.status).toUpperCase() === 'CLOSED'
      ? 'CLOSED'
      : (filtered.length >= toNum_(row.needed_players, 4) ? 'FULL' : 'OPEN');
    var updated = updateRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId, {
      participants_json: JSON.stringify(filtered),
      status: newStatus
    });
    return enrichMatch_(updated);
  });
}

function payMatchParticipant_(matchId, participantId, method, user) {
  return withScriptLock_(function () {
    var row = findRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId);
    if (!row) throw new Error('Không tìm thấy kèo ghép.');
    var participants = parseParticipants_(row.participants_json);
    var payMethod = String(method || 'CASH').toUpperCase() === 'TRANSFER' ? 'TRANSFER' : 'CASH';
    var target = null;

    for (var i = 0; i < participants.length; i++) {
      if (String(participants[i].id) === String(participantId)) {
        target = participants[i];
        break;
      }
    }
    if (!target) throw new Error('Không tìm thấy người chơi trong kèo.');
    if (target.paid) {
      throw new Error(target.name + ' đã thanh toán rồi.');
    }

    target.paid = true;
    target.method = payMethod;
    target.paid_at = nowDatetimeStr_();

    var updated = updateRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId, {
      participants_json: JSON.stringify(participants)
    });

    var court = getCourtById_(row.court_id);
    var fee = toNum_(row.fee_per_player);
    if (fee > 0) {
      appendRowObject_(SHEET_NAMES.TRANSACTIONS, {
        tx_id: generateId_('TX'),
        tx_datetime: nowDatetimeStr_(),
        tx_date: todayDateStr_(),
        tx_type: 'INCOME',
        category: 'MATCHMAKING',
        ref_id: matchId,
        court_name: court ? court.court_name : row.court_id,
        customer_name: target.name,
        amount: fee,
        payment_method: payMethod,
        description: 'Thu tiền kèo ghép ' + (court ? court.court_name : row.court_id) + ' (' + row.play_date + ' ' + row.start_time + ')',
        collector_username: user.username,
        collector_name: user.full_name
      });
    }

    return enrichMatch_(updated);
  });
}

function closeMatchmaking_(matchId, user) {
  return withScriptLock_(function () {
    var updated = updateRowByKey_(SHEET_NAMES.MATCHMAKING, 'match_id', matchId, {
      status: 'CLOSED'
    });
    if (!updated) throw new Error('Không tìm thấy kèo ghép.');
    return enrichMatch_(updated);
  });
}
