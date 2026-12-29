/**
 * AuthService.gs - Xác thực SHA-256 có salt, Session Token TTL & Phân quyền RBAC
 */

var SESSION_TTL_SECONDS = 21600; // 6 giờ (giới hạn tối đa CacheService GAS)

function computeSha256Hex_(input) {
  var rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(input),
    Utilities.Charset.UTF_8
  );
  var hex = '';
  for (var i = 0; i < rawBytes.length; i++) {
    var byteVal = rawBytes[i];
    if (byteVal < 0) byteVal += 256;
    var h = byteVal.toString(16);
    if (h.length === 1) h = '0' + h;
    hex += h;
  }
  return hex;
}

function hashPassword_(plainPassword, customSalt) {
  var salt = customSalt || Utilities.getUuid().replace(/-/g, '').substring(0, 16);
  return salt + '$' + computeSha256Hex_(salt + ':' + String(plainPassword));
}

function verifyPassword_(plainPassword, storedHash) {
  var stored = String(storedHash || '');
  if (!stored) return false;
  var sepIdx = stored.indexOf('$');
  if (sepIdx > 0) {
    var salt = stored.substring(0, sepIdx);
    var expected = stored.substring(sepIdx + 1);
    var actual = computeSha256Hex_(salt + ':' + String(plainPassword));
    return timingSafeEqualStr_(actual, expected);
  }
  // Hỗ trợ dự phòng nếu quản trị dán trực tiếp SHA-256 chưa salt
  return timingSafeEqualStr_(computeSha256Hex_(String(plainPassword)), stored);
}

function timingSafeEqualStr_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function sanitizeUser_(userRow) {
  if (!userRow) return null;
  return {
    user_id: userRow.user_id,
    full_name: userRow.full_name,
    username: userRow.username,
    phone: userRow.phone,
    role: String(userRow.role || 'STAFF').toUpperCase(),
    is_active: toBool_(userRow.is_active),
    created_at: userRow.created_at
  };
}

function sessionCacheKey_(token) {
  return 'snm_sess_' + String(token || '');
}

function loginUser_(username, password) {
  var uname = String(username || '').trim().toLowerCase();
  var pwd = String(password || '');
  if (!uname || !pwd) {
    throw new Error('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
  }

  var users = readAllRows_(SHEET_NAMES.USERS);
  var matched = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].username || '').trim().toLowerCase() === uname) {
      matched = users[i];
      break;
    }
  }
  if (!matched || !verifyPassword_(pwd, matched.password_hash)) {
    throw new Error('Sai tài khoản hoặc mật khẩu.');
  }
  if (!toBool_(matched.is_active)) {
    throw new Error('Tài khoản này đã bị khóa. Vui lòng liên hệ Chủ sân.');
  }

  var token = 'tk_' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').substring(0, 12);
  var sessionObj = {
    user_id: matched.user_id,
    username: matched.username,
    role: String(matched.role || 'STAFF').toUpperCase(),
    issued_at: nowDatetimeStr_()
  };
  CacheService.getScriptCache().put(sessionCacheKey_(token), JSON.stringify(sessionObj), SESSION_TTL_SECONDS);

  return {
    token: token,
    user: sanitizeUser_(matched)
  };
}

function logoutUser_(token) {
  if (token) {
    CacheService.getScriptCache().remove(sessionCacheKey_(token));
  }
  return { loggedOut: true };
}

function getUsersMapCached_() {
  var m = getExecMemo_();
  if (m.usersMap) return m.usersMap;
  m.usersMap = getCachedData_(CACHE_KEYS.USERS, 300, function () {
    var rows = readAllRows_(SHEET_NAMES.USERS);
    var map = {};
    for (var i = 0; i < rows.length; i++) {
      var u = sanitizeUser_(rows[i]);
      if (u && u.user_id) map[u.user_id] = u;
    }
    return map;
  });
  return m.usersMap;
}

/**
 * Xác thực token và đối chiếu is_active / role từ Cache Users (bị xóa tức thì khi Chủ sân cập nhật Users)
 */
function requireAuth_(token) {
  if (!token || typeof token !== 'string') {
    var e1 = new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
    e1.code = 'UNAUTHORIZED';
    throw e1;
  }
  var cached = CacheService.getScriptCache().get(sessionCacheKey_(token));
  if (!cached) {
    var e2 = new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    e2.code = 'UNAUTHORIZED';
    throw e2;
  }
  var sessionData;
  try {
    sessionData = JSON.parse(cached);
  } catch (err) {
    var e3 = new Error('Phiên đăng nhập bị lỗi. Vui lòng đăng nhập lại.');
    e3.code = 'UNAUTHORIZED';
    throw e3;
  }
  var usersMap = getUsersMapCached_();
  var userObj = usersMap[sessionData.user_id];
  if (!userObj) {
    CacheService.getScriptCache().remove(sessionCacheKey_(token));
    var e4 = new Error('Tài khoản không còn tồn tại.');
    e4.code = 'UNAUTHORIZED';
    throw e4;
  }
  if (!toBool_(userObj.is_active)) {
    CacheService.getScriptCache().remove(sessionCacheKey_(token));
    var e5 = new Error('Tài khoản đã bị khóa quyền truy cập.');
    e5.code = 'FORBIDDEN';
    throw e5;
  }
  return userObj;
}

function requireOwner_(user) {
  if (!user || user.role !== 'OWNER' || !user.is_active) {
    var err = new Error('Bạn không có quyền thực hiện thao tác dành cho Chủ sân.');
    err.code = 'FORBIDDEN';
    throw err;
  }
}

/**
 * Quản trị tài khoản người dùng (CHỈ OWNER)
 */
function manageUsers_(payload) {
  var subAction = String(payload.subAction || 'list');

  if (subAction === 'list') {
    var all = readAllRows_(SHEET_NAMES.USERS);
    var safe = [];
    for (var i = 0; i < all.length; i++) {
      safe.push(sanitizeUser_(all[i]));
    }
    return { users: safe };
  }

  return withScriptLock_(function () {
    if (subAction === 'create') {
      var uname = String(payload.username || '').trim().toLowerCase();
      var fullName = String(payload.full_name || '').trim();
      var pwd = String(payload.password || '');
      var role = String(payload.role || 'STAFF').toUpperCase() === 'OWNER' ? 'OWNER' : 'STAFF';
      var phone = normalizePhone_(payload.phone || '');

      if (!uname || !/^[a-z0-9._-]{3,32}$/.test(uname)) {
        throw new Error('Tài khoản phải dài 3-32 ký tự (chữ thường, số, dấu chấm hoặc gạch dưới).');
      }
      if (!fullName) throw new Error('Vui lòng nhập họ tên.');
      if (pwd.length < 4) throw new Error('Mật khẩu tối thiểu 4 ký tự.');

      var existing = readAllRows_(SHEET_NAMES.USERS);
      for (var j = 0; j < existing.length; j++) {
        if (String(existing[j].username || '').trim().toLowerCase() === uname) {
          throw new Error('Tên tài khoản "' + uname + '" đã tồn tại.');
        }
      }

      var newUser = {
        user_id: generateId_('U'),
        full_name: fullName,
        username: uname,
        password_hash: hashPassword_(pwd),
        phone: phone,
        role: role,
        is_active: payload.is_active !== false,
        created_at: nowDatetimeStr_()
      };
      appendRowObject_(SHEET_NAMES.USERS, newUser);
      invalidateCache_([CACHE_KEYS.USERS]);
      return { user: sanitizeUser_(newUser) };
    }

    if (subAction === 'update') {
      var userId = String(payload.user_id || '').trim();
      if (!userId) throw new Error('Thiếu mã tài khoản.');
      var target = findRowByKey_(SHEET_NAMES.USERS, 'user_id', userId);
      if (!target) throw new Error('Không tìm thấy tài khoản.');

      var patch = {};
      if (payload.full_name !== undefined) {
        var fn = String(payload.full_name).trim();
        if (!fn) throw new Error('Họ tên không được để trống.');
        patch.full_name = fn;
      }
      if (payload.phone !== undefined) patch.phone = normalizePhone_(payload.phone);
      if (payload.role !== undefined) {
        var newRole = String(payload.role).toUpperCase() === 'OWNER' ? 'OWNER' : 'STAFF';
        if (target.role === 'OWNER' && newRole !== 'OWNER' && countActiveOwners_() <= 1) {
          throw new Error('Không thể hạ quyền Chủ sân cuối cùng của hệ thống.');
        }
        patch.role = newRole;
      }
      if (payload.is_active !== undefined) {
        var active = toBool_(payload.is_active);
        if (!active && target.role === 'OWNER' && toBool_(target.is_active) && countActiveOwners_() <= 1) {
          throw new Error('Không thể khóa tài khoản Chủ sân cuối cùng.');
        }
        patch.is_active = active;
      }
      var updated = updateRowByKey_(SHEET_NAMES.USERS, 'user_id', userId, patch);
      invalidateCache_([CACHE_KEYS.USERS]);
      return { user: sanitizeUser_(updated) };
    }

    if (subAction === 'resetPassword') {
      var uid = String(payload.user_id || '').trim();
      var newPwd = String(payload.new_password || '');
      if (!uid) throw new Error('Thiếu mã tài khoản.');
      if (newPwd.length < 4) throw new Error('Mật khẩu mới tối thiểu 4 ký tự.');
      var updatedPwd = updateRowByKey_(SHEET_NAMES.USERS, 'user_id', uid, {
        password_hash: hashPassword_(newPwd)
      });
      if (!updatedPwd) throw new Error('Không tìm thấy tài khoản.');
      invalidateCache_([CACHE_KEYS.USERS]);
      return { user: sanitizeUser_(updatedPwd), message: 'Đã đặt lại mật khẩu thành công.' };
    }

    if (subAction === 'delete') {
      var delId = String(payload.user_id || '').trim();
      if (!delId) throw new Error('Thiếu mã tài khoản.');
      var delTarget = findRowByKey_(SHEET_NAMES.USERS, 'user_id', delId);
      if (!delTarget) throw new Error('Không tìm thấy tài khoản.');
      if (String(delTarget.role).toUpperCase() === 'OWNER' && toBool_(delTarget.is_active) && countActiveOwners_() <= 1) {
        throw new Error('Không thể xóa tài khoản Chủ sân cuối cùng.');
      }
      deleteRowByKey_(SHEET_NAMES.USERS, 'user_id', delId);
      invalidateCache_([CACHE_KEYS.USERS]);
      return { deleted: true, user_id: delId };
    }

    throw new Error('Thao tác người dùng không hợp lệ: ' + subAction);
  });
}

function changeOwnPassword_(user, payload) {
  return withScriptLock_(function () {
    var oldPwd = String((payload && payload.old_password) || '');
    var newPwd = String((payload && payload.new_password) || '');
    if (!oldPwd || !newPwd) throw new Error('Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.');
    if (newPwd.length < 4) throw new Error('Mật khẩu mới tối thiểu 4 ký tự.');
    var userRow = findRowByKey_(SHEET_NAMES.USERS, 'user_id', user.user_id);
    if (!userRow) throw new Error('Không tìm thấy tài khoản.');
    if (!verifyPassword_(oldPwd, userRow.password_hash)) {
      throw new Error('Mật khẩu hiện tại không đúng.');
    }
    updateRowByKey_(SHEET_NAMES.USERS, 'user_id', user.user_id, {
      password_hash: hashPassword_(newPwd)
    });
    invalidateCache_([CACHE_KEYS.USERS]);
    return { changed: true, message: 'Đã đổi mật khẩu thành công.' };
  });
}

function countActiveOwners_() {
  var rows = readAllRows_(SHEET_NAMES.USERS);
  var cnt = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].role).toUpperCase() === 'OWNER' && toBool_(rows[i].is_active)) {
      cnt++;
    }
  }
  return cnt;
}
