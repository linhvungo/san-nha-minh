/**
 * DbHelper.gs - Data Access Layer cho Google Sheets theo Header Mapping
 * Quy tắc bắt buộc:
 * 1. KHÔNG đọc/ghi theo chỉ số cột cứng (row[0], row[1]). Luôn ánh xạ dòng 1.
 * 2. Bọc LockService.getScriptLock().waitLock(10000) cho mọi thao tác Ghi nhạy cảm.
 * 3. Tích hợp CacheService cho dữ liệu ít thay đổi (Settings, Courts, Pricing).
 */

var APP_TZ = 'Asia/Ho_Chi_Minh';
var LOCK_TIMEOUT_MS = 10000;

var SHEET_NAMES = {
  SETTINGS: 'Settings',
  USERS: 'Users',
  COURTS: 'Courts',
  PRICING: 'Pricing',
  BOOKINGS: 'Bookings',
  MATCHMAKING: 'Matchmaking',
  INVENTORY: 'Inventory',
  ORDER_ITEMS: 'OrderItems',
  CUSTOMERS: 'Customers',
  TRANSACTIONS: 'Transactions'
};

var SHEET_SCHEMAS = {
  Settings: ['setting_key', 'setting_value', 'description'],
  Users: ['user_id', 'full_name', 'username', 'password_hash', 'phone', 'role', 'is_active', 'created_at'],
  Courts: ['court_id', 'court_name', 'sport_type', 'sort_order', 'is_active', 'note'],
  Pricing: ['rule_id', 'sport_type', 'day_type', 'start_time', 'end_time', 'price_per_hour', 'is_peak', 'color_hex'],
  Bookings: [
    'booking_id', 'series_id', 'court_id', 'play_date', 'start_time', 'end_time',
    'duration_hours', 'customer_id', 'customer_name', 'customer_phone', 'booking_type',
    'court_fee', 'items_fee', 'discount_amount', 'custom_price', 'deposit_amount',
    'deposit_method', 'paid_amount', 'debt_amount', 'status', 'payment_status',
    'created_by', 'created_at', 'note'
  ],
  Matchmaking: [
    'match_id', 'booking_id', 'court_id', 'play_date', 'start_time', 'end_time',
    'skill_level', 'needed_players', 'fee_per_player', 'participants_json', 'status', 'created_by'
  ],
  Inventory: [
    'item_id', 'item_name', 'category', 'image_url', 'sell_price',
    'cost_price', 'stock_qty', 'min_stock_alert', 'is_active'
  ],
  OrderItems: [
    'order_item_id', 'booking_id', 'item_id', 'item_name', 'qty',
    'unit_price', 'unit_cost', 'subtotal', 'created_at', 'created_by'
  ],
  Customers: [
    'customer_id', 'customer_name', 'phone', 'customer_group', 'total_sessions',
    'total_spent', 'total_debt', 'note', 'created_at'
  ],
  Transactions: [
    'tx_id', 'tx_datetime', 'tx_date', 'tx_type', 'category', 'ref_id',
    'court_name', 'customer_name', 'amount', 'payment_method', 'description',
    'collector_username', 'collector_name'
  ]
};

var DATE_ONLY_FIELDS = { play_date: true, tx_date: true };
var TIME_ONLY_FIELDS = { start_time: true, end_time: true, setting_value_time: true };
var DATETIME_FIELDS = { created_at: true, tx_datetime: true };
var BOOL_FIELDS = { is_active: true, is_peak: true };
var NUM_FIELDS = {
  sort_order: true, price_per_hour: true, duration_hours: true,
  court_fee: true, items_fee: true, discount_amount: true, deposit_amount: true,
  paid_amount: true, debt_amount: true, needed_players: true, fee_per_player: true,
  sell_price: true, cost_price: true, stock_qty: true, min_stock_alert: true,
  qty: true, unit_price: true, unit_cost: true, subtotal: true,
  total_sessions: true, total_spent: true, total_debt: true, amount: true
};

var CACHE_KEYS = {
  DB_READY: 'snm_db_ready_v2',
  DATA_VERSION: 'snm_data_ver_v1',
  SETTINGS: 'snm_settings_v1',
  COURTS: 'snm_courts_v1',
  PRICING: 'snm_pricing_v1',
  USERS: 'snm_users_v1'
};

function generateVersionStamp_() {
  return 'v' + new Date().getTime() + '_' + Utilities.getUuid().replace(/-/g, '').substring(0, 6);
}

function getDataVersion_() {
  var cache = CacheService.getScriptCache();
  try {
    var ver = cache.get(CACHE_KEYS.DATA_VERSION);
    if (ver) return String(ver);
  } catch (e) {}
  var fresh = generateVersionStamp_();
  try {
    cache.put(CACHE_KEYS.DATA_VERSION, fresh, 21600);
  } catch (e2) {}
  return fresh;
}

function bumpDataVersion_() {
  var nextVer = generateVersionStamp_();
  try {
    CacheService.getScriptCache().put(CACHE_KEYS.DATA_VERSION, nextVer, 21600);
  } catch (e) {}
  return nextVer;
}

// Memoization nội bộ trong 1 lượt chạy API (được reset đầu mỗi apiDispatcher)
var _execMemo = null;

function resetExecutionMemo_() {
  _execMemo = {
    ss: null,
    sheets: {},
    headers: {},
    rows: {},
    settings: null,
    courts: null,
    pricing: null,
    usersMap: null
  };
}

function getExecMemo_() {
  if (!_execMemo) {
    resetExecutionMemo_();
  }
  return _execMemo;
}

function invalidateSheetMemo_(sheetName) {
  var m = getExecMemo_();
  delete m.rows[sheetName];
  if (sheetName === SHEET_NAMES.SETTINGS) m.settings = null;
  if (sheetName === SHEET_NAMES.COURTS) m.courts = null;
  if (sheetName === SHEET_NAMES.PRICING) m.pricing = null;
  if (sheetName === SHEET_NAMES.USERS) m.usersMap = null;
  bumpDataVersion_();
}

function getSpreadsheet_() {
  var m = getExecMemo_();
  if (!m.ss) {
    m.ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  return m.ss;
}

function getSheet_(sheetName) {
  var m = getExecMemo_();
  if (m.sheets[sheetName]) {
    return m.sheets[sheetName];
  }
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error('Không tìm thấy trang tính: ' + sheetName + '. Vui lòng chạy setupDatabase().');
  }
  m.sheets[sheetName] = sheet;
  return sheet;
}

/**
 * Đọc dòng Header (dòng 1) và trả về đối tượng { headerName: colIndex (0-based) }
 */
function getHeaderMap_(sheet) {
  var m = getExecMemo_();
  var sheetName = typeof sheet.getName === 'function' ? sheet.getName() : '';
  if (sheetName && m.headers[sheetName]) {
    return m.headers[sheetName];
  }
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) {
    return { map: {}, headers: [], lastCol: 0 };
  }
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    var key = String(headers[i] || '').trim();
    if (key) {
      map[key] = i;
    }
  }
  var info = { map: map, headers: headers, lastCol: lastCol };
  if (sheetName) {
    m.headers[sheetName] = info;
  }
  return info;
}

/**
 * Đảm bảo trang tính tồn tại đầy đủ header chuẩn (nếu thiếu cột nào sẽ thêm vào cuối)
 */
function ensureSheetHeaders_(sheetName) {
  var ss = getSpreadsheet_();
  var requiredHeaders = SHEET_SCHEMAS[sheetName];
  if (!requiredHeaders) {
    throw new Error('Schema không hợp lệ: ' + sheetName);
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    styleHeaderRow_(sheet, requiredHeaders.length);
    delete getExecMemo_().headers[sheetName];
    getExecMemo_().sheets[sheetName] = sheet;
    return sheet;
  }
  delete getExecMemo_().headers[sheetName];
  var headerInfo = getHeaderMap_(sheet);
  var missing = [];
  for (var i = 0; i < requiredHeaders.length; i++) {
    if (headerInfo.map[requiredHeaders[i]] === undefined) {
      missing.push(requiredHeaders[i]);
    }
  }
  if (missing.length > 0) {
    var startCol = headerInfo.lastCol + 1;
    sheet.getRange(1, startCol, 1, missing.length).setValues([missing]);
    styleHeaderRow_(sheet, headerInfo.lastCol + missing.length);
    delete getExecMemo_().headers[sheetName];
  }
  getExecMemo_().sheets[sheetName] = sheet;
  return sheet;
}

function styleHeaderRow_(sheet, colCount) {
  if (colCount < 1) return;
  var headerRange = sheet.getRange(1, 1, 1, colCount);
  headerRange
    .setBackground('#15803d')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setFontSize(10)
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 30);
}

/**
 * Chuẩn hóa giá trị đọc ra từ ô Google Sheets (tránh lỗi Date/Time tự ép kiểu)
 */
function normalizeCellValue_(fieldName, rawValue, rowObj) {
  if (rawValue === null || rawValue === undefined) {
    return NUM_FIELDS[fieldName] ? 0 : (BOOL_FIELDS[fieldName] ? false : '');
  }
  if (rawValue instanceof Date) {
    if (DATE_ONLY_FIELDS[fieldName]) {
      return formatDate_(rawValue, 'yyyy-MM-dd');
    }
    if (TIME_ONLY_FIELDS[fieldName]) {
      return formatDate_(rawValue, 'HH:mm');
    }
    if (DATETIME_FIELDS[fieldName]) {
      return formatDate_(rawValue, 'yyyy-MM-dd HH:mm:ss');
    }
    // Trường setting_value có thể chứa giờ mở/đóng cửa bị Sheets tự chuyển sang Date
    if (fieldName === 'setting_value' && rowObj &&
        (rowObj.setting_key === 'open_time' || rowObj.setting_key === 'close_time')) {
      return formatDate_(rawValue, 'HH:mm');
    }
    return formatDate_(rawValue, 'yyyy-MM-dd HH:mm:ss');
  }
  if (BOOL_FIELDS[fieldName]) {
    return toBool_(rawValue);
  }
  if (NUM_FIELDS[fieldName]) {
    if (rawValue === '') return 0;
    var n = Number(String(rawValue).replace(/,/g, ''));
    return isNaN(n) ? 0 : n;
  }
  var str = String(rawValue);
  if (TIME_ONLY_FIELDS[fieldName] && str.length > 5) {
    var m = str.match(/(\d{1,2}):(\d{2})/);
    if (m) return pad2_(Number(m[1])) + ':' + m[2];
  }
  if (DATE_ONLY_FIELDS[fieldName] && str.length > 10) {
    var dm = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (dm) return dm[0];
  }
  if (fieldName === 'phone' || fieldName === 'customer_phone') {
    return str.trim() ? normalizePhone_(str) : '';
  }
  return str;
}

function serializeCellValue_(fieldName, value) {
  if (value === null || value === undefined) return '';
  if (BOOL_FIELDS[fieldName]) return toBool_(value) ? 'TRUE' : 'FALSE';
  if (NUM_FIELDS[fieldName]) {
    var n = Number(value);
    return isNaN(n) ? 0 : n;
  }
  // Tránh Google Sheets tự xóa số 0 đầu của SĐT hoặc tự chuyển HH:mm / YYYY-MM-DD
  if (fieldName === 'phone' || fieldName === 'customer_phone' || fieldName === 'bank_account_no') {
    var s = String(value).trim();
    return s ? "'" + s : '';
  }
  if (fieldName === 'setting_value') {
    var sv = String(value);
    if (/^\d{2}:\d{2}$/.test(sv) || /^0\d+$/.test(sv)) {
      return "'" + sv;
    }
    return sv;
  }
  if (TIME_ONLY_FIELDS[fieldName] && /^\d{1,2}:\d{2}$/.test(String(value).trim())) {
    var parts = String(value).trim().split(':');
    return "'" + pad2_(Number(parts[0])) + ':' + parts[1];
  }
  if (DATE_ONLY_FIELDS[fieldName] && /^\d{4}-\d{2}-\d{2}$/.test(String(value).trim())) {
    return "'" + String(value).trim();
  }
  return value;
}

/**
 * Đọc toàn bộ các dòng của Sheet thành mảng Object theo Header Mapping
 */
function readAllRows_(sheetName) {
  var m = getExecMemo_();
  if (m.rows[sheetName]) {
    return m.rows[sheetName];
  }
  var sheet = getSheet_(sheetName);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    m.rows[sheetName] = [];
    return m.rows[sheetName];
  }
  var headerInfo = getHeaderMap_(sheet);
  if (headerInfo.lastCol < 1) {
    m.rows[sheetName] = [];
    return m.rows[sheetName];
  }

  var values = sheet.getRange(2, 1, lastRow - 1, headerInfo.lastCol).getValues();
  var headerNames = [];
  for (var c = 0; c < headerInfo.lastCol; c++) {
    headerNames.push(String(headerInfo.headers[c] || '').trim());
  }

  var result = [];
  for (var r = 0; r < values.length; r++) {
    var row = values[r];
    var isEmpty = true;
    for (var k = 0; k < row.length; k++) {
      if (row[k] !== '' && row[k] !== null && row[k] !== undefined) {
        isEmpty = false;
        break;
      }
    }
    if (isEmpty) continue;

    var obj = { _rowIndex: r + 2 };
    // Gán key trước cho Settings để biết cách chuẩn hóa setting_value kiểu giờ
    if (headerInfo.map.setting_key !== undefined) {
      obj.setting_key = String(row[headerInfo.map.setting_key] || '').trim();
    }
    for (var col = 0; col < headerNames.length; col++) {
      var h = headerNames[col];
      if (!h) continue;
      obj[h] = normalizeCellValue_(h, row[col], obj);
    }
    result.push(obj);
  }
  m.rows[sheetName] = result;
  return result;
}

/**
 * Tìm một dòng duy nhất theo khóa
 */
function findRowByKey_(sheetName, keyCol, keyValue) {
  var rows = readAllRows_(sheetName);
  var target = String(keyValue);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][keyCol]) === target) {
      return rows[i];
    }
  }
  return null;
}

/**
 * Thêm 1 dòng mới theo Header Mapping (bỏ qua an toàn các cột tùy chỉnh của chủ sân)
 */
function appendRowObject_(sheetName, obj) {
  var sheet = getSheet_(sheetName);
  var headerInfo = getHeaderMap_(sheet);
  var newRow = new Array(headerInfo.lastCol);
  for (var i = 0; i < headerInfo.lastCol; i++) {
    newRow[i] = '';
  }
  var keys = Object.keys(obj);
  for (var k = 0; k < keys.length; k++) {
    var field = keys[k];
    if (field === '_rowIndex') continue;
    var colIdx = headerInfo.map[field];
    if (colIdx !== undefined) {
      newRow[colIdx] = serializeCellValue_(field, obj[field]);
    }
  }
  sheet.appendRow(newRow);
  invalidateSheetMemo_(sheetName);
  return obj;
}

/**
 * Thêm hàng loạt dòng trong 1 lần gọi setValues (tối ưu cho đặt lịch cố định & khởi tạo)
 */
function appendRowsBatch_(sheetName, objectsArray) {
  if (!objectsArray || objectsArray.length === 0) return [];
  var sheet = getSheet_(sheetName);
  var headerInfo = getHeaderMap_(sheet);
  var matrix = [];
  for (var r = 0; r < objectsArray.length; r++) {
    var obj = objectsArray[r];
    var row = new Array(headerInfo.lastCol);
    for (var i = 0; i < headerInfo.lastCol; i++) row[i] = '';
    var keys = Object.keys(obj);
    for (var k = 0; k < keys.length; k++) {
      var field = keys[k];
      if (field === '_rowIndex') continue;
      var colIdx = headerInfo.map[field];
      if (colIdx !== undefined) {
        row[colIdx] = serializeCellValue_(field, obj[field]);
      }
    }
    matrix.push(row);
  }
  var startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, matrix.length, headerInfo.lastCol).setValues(matrix);
  invalidateSheetMemo_(sheetName);
  return objectsArray;
}

/**
 * Cập nhật 1 dòng theo khóa chính, GIỮ NGUYÊN mọi cột tùy chỉnh chủ sân đã chèn thêm
 */
function updateRowByKey_(sheetName, keyCol, keyValue, patchObj) {
  var sheet = getSheet_(sheetName);
  var headerInfo = getHeaderMap_(sheet);
  var keyIdx = headerInfo.map[keyCol];
  if (keyIdx === undefined) {
    throw new Error('Không tìm thấy cột khóa ' + keyCol + ' trong bảng ' + sheetName);
  }
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  var allValues = sheet.getRange(2, 1, lastRow - 1, headerInfo.lastCol).getValues();
  var target = String(keyValue);
  for (var r = 0; r < allValues.length; r++) {
    var cellKey = allValues[r][keyIdx];
    if (String(cellKey) === target) {
      var currentRow = allValues[r];
      var rowNumber = r + 2;
      var keys = Object.keys(patchObj);
      for (var k = 0; k < keys.length; k++) {
        var field = keys[k];
        if (field === '_rowIndex') continue;
        var colIdx = headerInfo.map[field];
        if (colIdx !== undefined) {
          currentRow[colIdx] = serializeCellValue_(field, patchObj[field]);
        }
      }
      sheet.getRange(rowNumber, 1, 1, headerInfo.lastCol).setValues([currentRow]);
      invalidateSheetMemo_(sheetName);
      var updated = { _rowIndex: rowNumber };
      for (var c = 0; c < headerInfo.lastCol; c++) {
        var hName = String(headerInfo.headers[c] || '').trim();
        if (hName) {
          updated[hName] = normalizeCellValue_(hName, currentRow[c], updated);
        }
      }
      return updated;
    }
  }
  return null;
}

/**
 * Xóa 1 dòng theo khóa chính
 */
function deleteRowByKey_(sheetName, keyCol, keyValue) {
  var sheet = getSheet_(sheetName);
  var headerInfo = getHeaderMap_(sheet);
  var keyIdx = headerInfo.map[keyCol];
  if (keyIdx === undefined) return false;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var keyValues = sheet.getRange(2, keyIdx + 1, lastRow - 1, 1).getValues();
  var target = String(keyValue);
  for (var r = 0; r < keyValues.length; r++) {
    if (String(keyValues[r][0]) === target) {
      sheet.deleteRow(r + 2);
      invalidateSheetMemo_(sheetName);
      return true;
    }
  }
  return false;
}

/**
 * Thực thi hàm bên trong ScriptLock (chống đặt trùng & race condition)
 */
function withScriptLock_(fn, timeoutMs) {
  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(timeoutMs || LOCK_TIMEOUT_MS);
    if (!acquired) {
      throw new Error('Hệ thống đang xử lý giao dịch khác, vui lòng thử lại sau vài giây.');
    }
    return fn();
  } finally {
    if (acquired) {
      try {
        lock.releaseLock();
      } catch (e) {
        // Bỏ qua lỗi giải phóng khóa
      }
    }
  }
}

/**
 * CacheService helper an toàn (bỏ qua nếu vượt ngưỡng 95KB của GAS)
 */
function getCachedData_(cacheKey, ttlSeconds, loaderFn) {
  var cache = CacheService.getScriptCache();
  try {
    var cached = cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (e) {
    // Cache lỗi thì đọc thẳng từ Sheet
  }
  var data = loaderFn();
  try {
    var json = JSON.stringify(data);
    if (json.length < 95000) {
      cache.put(cacheKey, json, ttlSeconds || 300);
    }
  } catch (e) {
    // Không chặn luồng chính nếu lưu cache thất bại
  }
  return data;
}

function invalidateCache_(keys) {
  var m = getExecMemo_();
  var cache = CacheService.getScriptCache();
  try {
    if (Array.isArray(keys)) {
      cache.removeAll(keys);
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] === CACHE_KEYS.SETTINGS) m.settings = null;
        if (keys[i] === CACHE_KEYS.COURTS) m.courts = null;
        if (keys[i] === CACHE_KEYS.PRICING) m.pricing = null;
        if (keys[i] === CACHE_KEYS.USERS) m.usersMap = null;
      }
    } else if (keys) {
      cache.remove(keys);
      if (keys === CACHE_KEYS.SETTINGS) m.settings = null;
      if (keys === CACHE_KEYS.COURTS) m.courts = null;
      if (keys === CACHE_KEYS.PRICING) m.pricing = null;
      if (keys === CACHE_KEYS.USERS) m.usersMap = null;
    }
  } catch (e) {
    // Bỏ qua
  }
  bumpDataVersion_();
}

/* ==================== CÁC HÀM TIỆN ÍCH CHUNG ==================== */

function formatDate_(dateObj, pattern) {
  return Utilities.formatDate(dateObj, APP_TZ, pattern);
}

function todayDateStr_() {
  return formatDate_(new Date(), 'yyyy-MM-dd');
}

function nowDatetimeStr_() {
  return formatDate_(new Date(), 'yyyy-MM-dd HH:mm:ss');
}

function nowTimeStr_() {
  return formatDate_(new Date(), 'HH:mm');
}

function pad2_(n) {
  return n < 10 ? '0' + n : String(n);
}

function parseDateStr_(dateStr) {
  var parts = String(dateStr).trim().split('-');
  if (parts.length !== 3) {
    throw new Error('Định dạng ngày không hợp lệ (cần YYYY-MM-DD): ' + dateStr);
  }
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
}

function addDaysStr_(dateStr, days) {
  var d = parseDateStr_(dateStr);
  d.setDate(d.getDate() + Number(days));
  return d.getFullYear() + '-' + pad2_(d.getMonth() + 1) + '-' + pad2_(d.getDate());
}

/**
 * Lấy thứ trong tuần theo quy ước JS (0=CN, 1=T2, 2=T3, ..., 6=T7)
 */
function getDayOfWeek_(dateStr) {
  return parseDateStr_(dateStr).getDay();
}

function isWeekend_(dateStr) {
  var dow = getDayOfWeek_(dateStr);
  return dow === 0 || dow === 6;
}

function timeToMinutes_(timeStr) {
  var s = String(timeStr || '').trim();
  var m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) {
    throw new Error('Định dạng giờ không hợp lệ (cần HH:mm): ' + timeStr);
  }
  var hh = Number(m[1]);
  var mm = Number(m[2]);
  if (hh < 0 || hh > 24 || mm < 0 || mm > 59 || (hh === 24 && mm > 0)) {
    throw new Error('Giá trị giờ vượt ngoài phạm vi: ' + timeStr);
  }
  return hh * 60 + mm;
}

function minutesToTime_(mins) {
  var clamped = Math.max(0, Math.min(24 * 60, Math.round(mins)));
  var hh = Math.floor(clamped / 60);
  var mm = clamped % 60;
  return pad2_(hh) + ':' + pad2_(mm);
}

function isTimeOverlap_(startA, endA, startB, endB) {
  var a1 = typeof startA === 'number' ? startA : timeToMinutes_(startA);
  var a2 = typeof endA === 'number' ? endA : timeToMinutes_(endA);
  var b1 = typeof startB === 'number' ? startB : timeToMinutes_(startB);
  var b2 = typeof endB === 'number' ? endB : timeToMinutes_(endB);
  return a1 < b2 && b1 < a2;
}

function roundToThousand_(amount) {
  return Math.round(Number(amount || 0) / 1000) * 1000;
}

function toBool_(val) {
  if (val === true) return true;
  if (val === false || val === null || val === undefined) return false;
  var s = String(val).trim().toUpperCase();
  return s === 'TRUE' || s === '1' || s === 'YES';
}

function toNum_(val, fallback) {
  var n = Number(val);
  return isNaN(n) ? (fallback || 0) : n;
}

function generateId_(prefix) {
  var stamp = formatDate_(new Date(), 'yyMMddHHmmss');
  var rand = Utilities.getUuid().replace(/-/g, '').substring(0, 8).toUpperCase();
  return prefix + '_' + stamp + '_' + rand;
}

function normalizePhone_(phone) {
  var digits = String(phone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.indexOf('+84') === 0) {
    digits = '0' + digits.substring(3);
  } else if (digits.indexOf('84') === 0 && digits.length >= 11) {
    digits = '0' + digits.substring(2);
  }
  digits = digits.replace(/\D/g, '');
  if (digits.length === 9 && digits.charAt(0) !== '0') {
    digits = '0' + digits;
  }
  return digits;
}

function getSettingsMap_() {
  var m = getExecMemo_();
  if (m.settings) return m.settings;
  m.settings = getCachedData_(CACHE_KEYS.SETTINGS, 300, function () {
    var rows = readAllRows_(SHEET_NAMES.SETTINGS);
    var map = {};
    for (var i = 0; i < rows.length; i++) {
      map[rows[i].setting_key] = rows[i].setting_value;
    }
    return map;
  });
  return m.settings;
}

function getCourtsList_() {
  var m = getExecMemo_();
  if (m.courts) return m.courts;
  m.courts = getCachedData_(CACHE_KEYS.COURTS, 300, function () {
    var rows = readAllRows_(SHEET_NAMES.COURTS);
    rows.sort(function (a, b) {
      return toNum_(a.sort_order) - toNum_(b.sort_order);
    });
    return rows;
  });
  return m.courts;
}

function getPricingList_() {
  var m = getExecMemo_();
  if (m.pricing) return m.pricing;
  m.pricing = getCachedData_(CACHE_KEYS.PRICING, 300, function () {
    return readAllRows_(SHEET_NAMES.PRICING);
  });
  return m.pricing;
}

function getCourtById_(courtId) {
  var courts = getCourtsList_();
  for (var i = 0; i < courts.length; i++) {
    if (String(courts[i].court_id) === String(courtId)) return courts[i];
  }
  return null;
}

function buildVietQrUrl_(settings, amount, note) {
  var bin = String(settings.bank_bin || '970436').trim();
  var acc = String(settings.bank_account_no || '').trim();
  var accName = String(settings.bank_account_name || '').trim();
  if (!bin || !acc) return '';
  var amt = Math.max(0, Math.round(toNum_(amount)));
  return 'https://img.vietqr.io/image/' +
    encodeURIComponent(bin) + '-' + encodeURIComponent(acc) +
    '-compact2.png?amount=' + amt +
    '&addInfo=' + encodeURIComponent(String(note || 'Thanh toan san')) +
    '&accountName=' + encodeURIComponent(accName);
}

/**
 * Loại bỏ các thuộc tính nội bộ trước khi trả dữ liệu về client
 */
function stripInternalFields_(rowObj) {
  if (!rowObj) return null;
  var clean = {};
  var keys = Object.keys(rowObj);
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].charAt(0) === '_') continue;
    clean[keys[i]] = rowObj[keys[i]];
  }
  return clean;
}

function stripInternalList_(rows) {
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    out.push(stripInternalFields_(rows[i]));
  }
  return out;
}
