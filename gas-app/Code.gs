/**
 * Code.gs - Entrypoint WebApp, include(), API Dispatcher & Zero-Config setupDatabase()
 */

function doGet(e) {
  ensureDatabaseInitialized_();
  var template = HtmlService.createTemplateFromFile('index');
  return template.evaluate()
    .setTitle('Sân Trên Mây - CloudCourt - Quản Lý Sân Cầu Lông & Pickleball')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * JSON API endpoint cho Frontend PWA tĩnh (Cloudflare Pages / Vercel / Netlify).
 * Frontend gửi POST với Content-Type: text/plain;charset=utf-8 để tránh CORS preflight.
 */
function doPost(e) {
  var res;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || !body.action) {
      res = { ok: false, error: 'Thiếu tham số action.', code: 'BAD_REQUEST' };
    } else {
      res = apiDispatcher(String(body.action), body.payload || {}, String(body.token || ''));
    }
  } catch (err) {
    res = {
      ok: false,
      error: 'Yêu cầu JSON không hợp lệ: ' + (err && err.message ? err.message : String(err)),
      code: 'BAD_REQUEST'
    };
  }
  return ContentService.createTextOutput(JSON.stringify(res))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Tạo menu tiện ích khi mở file Google Sheet
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('Sân Trên Mây - CloudCourt')
      .addItem('Khởi tạo / Cập nhật CSDL (10 trang tính)', 'setupDatabase')
      .addItem('Xóa bộ nhớ đệm Cache', 'clearAllAppCache')
      .addToUi();
  } catch (err) {
    // Chạy không có UI thì bỏ qua
  }
}

/**
 * Tự động tăng Data Version khi Chủ sân sửa trực tiếp ô dữ liệu trên Google Sheets
 */
function onEdit(e) {
  try {
    clearAllAppCache();
  } catch (err) {
    // Bỏ qua lỗi trigger đơn giản
  }
}

function clearAllAppCache() {
  resetExecutionMemo_();
  invalidateCache_([
    CACHE_KEYS.DB_READY,
    CACHE_KEYS.SETTINGS,
    CACHE_KEYS.COURTS,
    CACHE_KEYS.PRICING,
    CACHE_KEYS.USERS
  ]);
  bumpDataVersion_();
}

/**
 * Tự động khởi tạo nếu file Google Sheet còn trắng hoặc thiếu bảng
 */
function ensureDatabaseInitialized_() {
  var cache = CacheService.getScriptCache();
  if (cache.get(CACHE_KEYS.DB_READY) === '1') {
    return;
  }
  var ss = getSpreadsheet_();
  var schemaKeys = Object.keys(SHEET_SCHEMAS);
  var needSetup = false;
  for (var i = 0; i < schemaKeys.length; i++) {
    var sh = ss.getSheetByName(schemaKeys[i]);
    if (!sh || sh.getLastRow() === 0) {
      needSetup = true;
      break;
    }
  }
  if (!needSetup) {
    var usersSheet = ss.getSheetByName(SHEET_NAMES.USERS);
    if (!usersSheet || usersSheet.getLastRow() < 2) {
      needSetup = true;
    }
  }
  if (needSetup) {
    setupDatabase();
  } else {
    for (var sIdx = 0; sIdx < schemaKeys.length; sIdx++) {
      ensureSheetHeaders_(schemaKeys[sIdx]);
    }
    cache.put(CACHE_KEYS.DB_READY, '1', 3600);
  }
}

/**
 * Khởi tạo đủ 10 trang tính kèm dữ liệu mẫu hoàn chỉnh (an toàn khi chạy lại)
 */
function setupDatabase() {
  resetExecutionMemo_();
  return withScriptLock_(function () {
    var ss = getSpreadsheet_();
    var schemaKeys = Object.keys(SHEET_SCHEMAS);
    for (var i = 0; i < schemaKeys.length; i++) {
      ensureSheetHeaders_(schemaKeys[i]);
    }

    // Xóa Sheet1 mặc định trống nếu đã có đủ 10 sheet khác
    var defaultSheet = ss.getSheetByName('Sheet1');
    if (defaultSheet && ss.getSheets().length > 10 && defaultSheet.getLastRow() === 0) {
      try { ss.deleteSheet(defaultSheet); } catch (e) {}
    }

    // 1. Seed Settings
    if (getSheet_(SHEET_NAMES.SETTINGS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.SETTINGS, [
        { setting_key: 'venue_name', setting_value: 'Sân Trên Mây - CloudCourt', description: 'Tên cụm sân hiển thị trên web và hóa đơn' },
        { setting_key: 'venue_phone', setting_value: '0909 123 456', description: 'Số điện thoại hotline đặt sân' },
        { setting_key: 'venue_address', setting_value: '128 Đường số 7, P. Linh Xuân, TP. Thủ Đức, TP.HCM', description: 'Địa chỉ sân gửi khách qua Zalo' },
        { setting_key: 'bank_bin', setting_value: '970436', description: 'Mã BIN ngân hàng VietQR (970436 = Vietcombank)' },
        { setting_key: 'bank_account_no', setting_value: '1029384756', description: 'Số tài khoản nhận chuyển khoản VietQR' },
        { setting_key: 'bank_account_name', setting_value: 'NGUYEN MINH CHU SAN', description: 'Tên chủ tài khoản không dấu viết hoa' },
        { setting_key: 'open_time', setting_value: '05:00', description: 'Giờ mở cửa (HH:mm)' },
        { setting_key: 'close_time', setting_value: '23:00', description: 'Giờ đóng cửa (HH:mm)' },
        { setting_key: 'warn_before_minutes', setting_value: '15', description: 'Số phút cảnh báo vàng trước khi hết giờ' },
        { setting_key: 'holiday_surcharge_pct', setting_value: '20', description: 'Phần trăm phụ thu ngày lễ (%)' },
        { setting_key: 'fixed_discount_pct', setting_value: '10', description: 'Phần trăm giảm giá khách cố định (%)' },
        { setting_key: 'holiday_dates', setting_value: '2026-01-01,2026-04-30,2026-05-01,2026-09-02', description: 'Danh sách ngày lễ YYYY-MM-DD phân tách dấu phẩy' }
      ]);
    }

    // 2. Seed Users (admin/123456 OWNER, staff/123456 STAFF)
    if (getSheet_(SHEET_NAMES.USERS).getLastRow() < 2) {
      var nowStr = nowDatetimeStr_();
      appendRowsBatch_(SHEET_NAMES.USERS, [
        {
          user_id: 'U_ADMIN',
          full_name: 'Nguyễn Minh Quân',
          username: 'admin',
          password_hash: hashPassword_('123456'),
          phone: '0909123456',
          role: 'OWNER',
          is_active: true,
          created_at: nowStr
        },
        {
          user_id: 'U_STAFF1',
          full_name: 'Trần Thu Thảo',
          username: 'staff',
          password_hash: hashPassword_('123456'),
          phone: '0918234567',
          role: 'STAFF',
          is_active: true,
          created_at: nowStr
        }
      ]);
    }

    // 3. Seed Courts (6 sân: 3 Cầu lông + 3 Pickleball)
    if (getSheet_(SHEET_NAMES.COURTS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.COURTS, [
        { court_id: 'C1', court_name: 'Cầu lông 1', sport_type: 'BADMINTON', sort_order: 1, is_active: true, note: 'Thảm Yonex xanh chuẩn thi đấu' },
        { court_id: 'C2', court_name: 'Cầu lông 2', sport_type: 'BADMINTON', sort_order: 2, is_active: true, note: 'Thảm Yonex xanh gần quầy nước' },
        { court_id: 'C3', court_name: 'Cầu lông 3', sport_type: 'BADMINTON', sort_order: 3, is_active: true, note: 'Góc thoáng mát, ít chói đèn' },
        { court_id: 'C4', court_name: 'Pickleball 1', sport_type: 'PICKLEBALL', sort_order: 4, is_active: true, note: 'Sân ngoài trời có mái che' },
        { court_id: 'C5', court_name: 'Pickleball 2', sport_type: 'PICKLEBALL', sort_order: 5, is_active: true, note: 'Mặt sân acrylic mới sơn' },
        { court_id: 'C6', court_name: 'Pickleball 3', sport_type: 'PICKLEBALL', sort_order: 6, is_active: true, note: 'Sân VIP có ghế khán giả' }
      ]);
    }

    // 4. Seed Pricing (ngày thường & cuối tuần cho cả 2 môn)
    if (getSheet_(SHEET_NAMES.PRICING).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.PRICING, [
        // Cầu lông - Ngày thường
        { rule_id: 'P_BM_WD_1', sport_type: 'BADMINTON', day_type: 'WEEKDAY', start_time: '05:00', end_time: '17:00', price_per_hour: 70000, is_peak: false, color_hex: '#dcfce7' },
        { rule_id: 'P_BM_WD_2', sport_type: 'BADMINTON', day_type: 'WEEKDAY', start_time: '17:00', end_time: '21:00', price_per_hour: 120000, is_peak: true, color_hex: '#fef3c7' },
        { rule_id: 'P_BM_WD_3', sport_type: 'BADMINTON', day_type: 'WEEKDAY', start_time: '21:00', end_time: '23:00', price_per_hour: 90000, is_peak: false, color_hex: '#e0f2fe' },
        // Cầu lông - Cuối tuần
        { rule_id: 'P_BM_WE_1', sport_type: 'BADMINTON', day_type: 'WEEKEND', start_time: '05:00', end_time: '12:00', price_per_hour: 110000, is_peak: true, color_hex: '#fef3c7' },
        { rule_id: 'P_BM_WE_2', sport_type: 'BADMINTON', day_type: 'WEEKEND', start_time: '12:00', end_time: '17:00', price_per_hour: 90000, is_peak: false, color_hex: '#dcfce7' },
        { rule_id: 'P_BM_WE_3', sport_type: 'BADMINTON', day_type: 'WEEKEND', start_time: '17:00', end_time: '23:00', price_per_hour: 130000, is_peak: true, color_hex: '#fed7aa' },
        // Pickleball - Ngày thường
        { rule_id: 'P_PK_WD_1', sport_type: 'PICKLEBALL', day_type: 'WEEKDAY', start_time: '05:00', end_time: '16:00', price_per_hour: 120000, is_peak: false, color_hex: '#dcfce7' },
        { rule_id: 'P_PK_WD_2', sport_type: 'PICKLEBALL', day_type: 'WEEKDAY', start_time: '16:00', end_time: '21:00', price_per_hour: 180000, is_peak: true, color_hex: '#fef3c7' },
        { rule_id: 'P_PK_WD_3', sport_type: 'PICKLEBALL', day_type: 'WEEKDAY', start_time: '21:00', end_time: '23:00', price_per_hour: 140000, is_peak: false, color_hex: '#e0f2fe' },
        // Pickleball - Cuối tuần
        { rule_id: 'P_PK_WE_1', sport_type: 'PICKLEBALL', day_type: 'WEEKEND', start_time: '05:00', end_time: '12:00', price_per_hour: 170000, is_peak: true, color_hex: '#fef3c7' },
        { rule_id: 'P_PK_WE_2', sport_type: 'PICKLEBALL', day_type: 'WEEKEND', start_time: '12:00', end_time: '16:00', price_per_hour: 140000, is_peak: false, color_hex: '#dcfce7' },
        { rule_id: 'P_PK_WE_3', sport_type: 'PICKLEBALL', day_type: 'WEEKEND', start_time: '16:00', end_time: '23:00', price_per_hour: 200000, is_peak: true, color_hex: '#fed7aa' }
      ]);
    }

    // 5. Seed Inventory (8 sản phẩm mẫu: có 2 món sắp hết kho để demo chuông cảnh báo)
    if (getSheet_(SHEET_NAMES.INVENTORY).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.INVENTORY, [
        { item_id: 'I_AQUA', item_name: 'Nước suối Aquafina 500ml', category: 'SALE', image_url: '', sell_price: 10000, cost_price: 4500, stock_qty: 68, min_stock_alert: 15, is_active: true },
        { item_id: 'I_REVIVE', item_name: 'Revive Chanh Muối ướp lạnh', category: 'SALE', image_url: '', sell_price: 15000, cost_price: 8500, stock_qty: 42, min_stock_alert: 12, is_active: true },
        { item_id: 'I_POCARI', item_name: 'Pocari Sweat 500ml', category: 'SALE', image_url: '', sell_price: 20000, cost_price: 12000, stock_qty: 6, min_stock_alert: 10, is_active: true },
        { item_id: 'I_STING', item_name: 'Sting Dâu 330ml', category: 'SALE', image_url: '', sell_price: 15000, cost_price: 8000, stock_qty: 28, min_stock_alert: 10, is_active: true },
        { item_id: 'I_SHUTTLE', item_name: 'Ống cầu lông Hải Yến (12 trái)', category: 'SALE', image_url: '', sell_price: 220000, cost_price: 175000, stock_qty: 4, min_stock_alert: 5, is_active: true },
        { item_id: 'I_GRIP', item_name: 'Quấn cán vợt chống trơn', category: 'SALE', image_url: '', sell_price: 25000, cost_price: 11000, stock_qty: 30, min_stock_alert: 8, is_active: true },
        { item_id: 'I_RENT_BM', item_name: 'Thuê vợt cầu lông Yonex', category: 'RENTAL', image_url: '', sell_price: 30000, cost_price: 0, stock_qty: 12, min_stock_alert: 2, is_active: true },
        { item_id: 'I_RENT_PK', item_name: 'Thuê vợt Pickleball Carbon', category: 'RENTAL', image_url: '', sell_price: 40000, cost_price: 0, stock_qty: 10, min_stock_alert: 2, is_active: true }
      ]);
    }

    // 6. Seed Customers & Bookings / OrderItems / Matchmaking / Transactions
    var today = todayDateStr_();
    var yesterday = addDaysStr_(today, -1);
    var twoDaysAgo = addDaysStr_(today, -2);
    var fiveDaysAgo = addDaysStr_(today, -5);
    var createdAt = nowDatetimeStr_();

    if (getSheet_(SHEET_NAMES.CUSTOMERS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.CUSTOMERS, [
        { customer_id: 'CUS_01', customer_name: 'Anh Hoàng Nam (CLB Thủ Đức)', phone: '0903111222', total_sessions: 14, total_spent: 2850000, total_debt: 0, note: 'Khách cố định T3-T5 tối', created_at: createdAt },
        { customer_id: 'CUS_02', customer_name: 'Chị Lan Anh', phone: '0914222333', total_sessions: 8, total_spent: 1560000, total_debt: 120000, note: 'Hay chơi Pickleball sáng', created_at: createdAt },
        { customer_id: 'CUS_03', customer_name: 'Minh Khoa', phone: '0938333444', total_sessions: 6, total_spent: 1080000, total_debt: 180000, note: 'Đôi khi chuyển khoản cuối tuần', created_at: createdAt },
        { customer_id: 'CUS_04', customer_name: 'Ngọc Hân', phone: '0987444555', total_sessions: 5, total_spent: 920000, total_debt: 0, note: 'Nhóm nữ năng động', created_at: createdAt },
        { customer_id: 'CUS_05', customer_name: 'Quốc Bảo (Nhóm IT)', phone: '0976555666', total_sessions: 11, total_spent: 2420000, total_debt: 0, note: 'Hay thuê thêm vợt Pickleball', created_at: createdAt },
        { customer_id: 'CUS_06', customer_name: 'Thanh Tùng', phone: '0908666777', total_sessions: 3, total_spent: 450000, total_debt: 0, note: 'Khách vãng lai cuối tuần', created_at: createdAt }
      ]);
    }

    // Xác định khung giờ mẫu bám theo giờ thực tế để Sơ đồ sân hiển thị sinh động ngay khi mở
    var nowMin = timeToMinutes_(nowTimeStr_());
    var liveStart = minutesToTime_(Math.max(5 * 60, Math.floor((nowMin - 45) / 15) * 15));
    var liveEnd = minutesToTime_(Math.min(23 * 60, Math.floor((nowMin - 45) / 15) * 15 + 120));
    var warnStart = minutesToTime_(Math.max(5 * 60, Math.floor((nowMin - 50) / 15) * 15));
    var warnEnd = minutesToTime_(Math.min(23 * 60, Math.floor((nowMin - 50) / 15) * 15 + 60));
    var up1Start = minutesToTime_(Math.min(21 * 60 + 30, Math.ceil((nowMin + 30) / 30) * 30));
    var up1End = minutesToTime_(Math.min(23 * 60, timeToMinutes_(up1Start) + 90));
    var up2Start = minutesToTime_(Math.min(21 * 60, Math.ceil((nowMin + 90) / 30) * 30));
    var up2End = minutesToTime_(Math.min(23 * 60, timeToMinutes_(up2Start) + 120));

    if (getSheet_(SHEET_NAMES.BOOKINGS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.BOOKINGS, [
        {
          booking_id: 'BK_DEMO_LIVE1', series_id: 'SER_CLB_TD', court_id: 'C1',
          play_date: today, start_time: liveStart, end_time: liveEnd, duration_hours: 2,
          customer_id: 'CUS_01', customer_name: 'Anh Hoàng Nam (CLB Thủ Đức)', customer_phone: '0903111222',
          booking_type: 'FIXED', court_fee: 180000, items_fee: 50000, discount_amount: 0, custom_price: '',
          deposit_amount: 50000, deposit_method: 'TRANSFER', paid_amount: 50000, debt_amount: 180000,
          status: 'PLAYING', payment_status: 'PARTIAL', created_by: 'admin', created_at: createdAt, note: 'Nhóm cố định T3-T5'
        },
        {
          booking_id: 'BK_DEMO_WARN', series_id: '', court_id: 'C4',
          play_date: today, start_time: warnStart, end_time: warnEnd, duration_hours: 1,
          customer_id: 'CUS_05', customer_name: 'Quốc Bảo (Nhóm IT)', customer_phone: '0976555666',
          booking_type: 'SINGLE', court_fee: 160000, items_fee: 80000, discount_amount: 0, custom_price: '',
          deposit_amount: 0, deposit_method: 'NONE', paid_amount: 0, debt_amount: 240000,
          status: 'PLAYING', payment_status: 'UNPAID', created_by: 'staff', created_at: createdAt, note: 'Thuê 2 vợt Pickleball'
        },
        {
          booking_id: 'BK_DEMO_UP1', series_id: '', court_id: 'C2',
          play_date: today, start_time: up1Start, end_time: up1End, duration_hours: 1.5,
          customer_id: 'CUS_04', customer_name: 'Ngọc Hân', customer_phone: '0987444555',
          booking_type: 'SINGLE', court_fee: 165000, items_fee: 0, discount_amount: 0, custom_price: '',
          deposit_amount: 50000, deposit_method: 'TRANSFER', paid_amount: 50000, debt_amount: 115000,
          status: 'BOOKED', payment_status: 'PARTIAL', created_by: 'staff', created_at: createdAt, note: 'Khách hẹn đến trước 10p'
        },
        {
          booking_id: 'BK_DEMO_UP2', series_id: '', court_id: 'C5',
          play_date: today, start_time: up2Start, end_time: up2End, duration_hours: 2,
          customer_id: 'CUS_06', customer_name: 'Thanh Tùng', customer_phone: '0908666777',
          booking_type: 'SINGLE', court_fee: 320000, items_fee: 0, discount_amount: 0, custom_price: '',
          deposit_amount: 0, deposit_method: 'NONE', paid_amount: 0, debt_amount: 320000,
          status: 'BOOKED', payment_status: 'UNPAID', created_by: 'admin', created_at: createdAt, note: 'Kèo ghép Pickleball'
        },
        {
          booking_id: 'BK_DEMO_DONE1', series_id: '', court_id: 'C3',
          play_date: yesterday, start_time: '18:00', end_time: '20:00', duration_hours: 2,
          customer_id: 'CUS_01', customer_name: 'Anh Hoàng Nam (CLB Thủ Đức)', customer_phone: '0903111222',
          booking_type: 'SINGLE', court_fee: 240000, items_fee: 30000, discount_amount: 0, custom_price: '',
          deposit_amount: 0, deposit_method: 'NONE', paid_amount: 270000, debt_amount: 0,
          status: 'COMPLETED', payment_status: 'PAID', created_by: 'admin', created_at: yesterday + ' 17:40:00', note: ''
        },
        {
          booking_id: 'BK_DEMO_DEBT1', series_id: '', court_id: 'C4',
          play_date: yesterday, start_time: '08:00', end_time: '09:00', duration_hours: 1,
          customer_id: 'CUS_02', customer_name: 'Chị Lan Anh', customer_phone: '0914222333',
          booking_type: 'SINGLE', court_fee: 120000, items_fee: 0, discount_amount: 0, custom_price: '',
          deposit_amount: 0, deposit_method: 'NONE', paid_amount: 0, debt_amount: 120000,
          status: 'COMPLETED', payment_status: 'UNPAID', created_by: 'staff', created_at: yesterday + ' 07:50:00', note: 'Ghi nợ chuyển khoản sau'
        },
        {
          booking_id: 'BK_DEMO_DEBT2', series_id: '', court_id: 'C5',
          play_date: twoDaysAgo, start_time: '17:00', end_time: '18:00', duration_hours: 1,
          customer_id: 'CUS_03', customer_name: 'Minh Khoa', customer_phone: '0938333444',
          booking_type: 'SINGLE', court_fee: 180000, items_fee: 0, discount_amount: 0, custom_price: '',
          deposit_amount: 0, deposit_method: 'NONE', paid_amount: 0, debt_amount: 180000,
          status: 'COMPLETED', payment_status: 'UNPAID', created_by: 'staff', created_at: twoDaysAgo + ' 16:45:00', note: 'Khách hẹn cuối tuần gửi'
        },
        {
          booking_id: 'BK_DEMO_HIST1', series_id: '', court_id: 'C6',
          play_date: fiveDaysAgo, start_time: '19:00', end_time: '21:00', duration_hours: 2,
          customer_id: 'CUS_05', customer_name: 'Quốc Bảo (Nhóm IT)', customer_phone: '0976555666',
          booking_type: 'SINGLE', court_fee: 360000, items_fee: 70000, discount_amount: 0, custom_price: '',
          deposit_amount: 100000, deposit_method: 'TRANSFER', paid_amount: 430000, debt_amount: 0,
          status: 'COMPLETED', payment_status: 'PAID', created_by: 'admin', created_at: fiveDaysAgo + ' 18:30:00', note: 'Đặt tiệc nước cả nhóm'
        }
      ]);
    }

    if (getSheet_(SHEET_NAMES.ORDER_ITEMS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.ORDER_ITEMS, [
        { order_item_id: 'OI_DEMO_1', booking_id: 'BK_DEMO_LIVE1', item_id: 'I_AQUA', item_name: 'Nước suối Aquafina 500ml', qty: 2, unit_price: 10000, unit_cost: 4500, subtotal: 20000, created_at: createdAt, created_by: 'staff' },
        { order_item_id: 'OI_DEMO_2', booking_id: 'BK_DEMO_LIVE1', item_id: 'I_REVIVE', item_name: 'Revive Chanh Muối ướp lạnh', qty: 2, unit_price: 15000, unit_cost: 8500, subtotal: 30000, created_at: createdAt, created_by: 'staff' },
        { order_item_id: 'OI_DEMO_3', booking_id: 'BK_DEMO_WARN', item_id: 'I_RENT_PK', item_name: 'Thuê vợt Pickleball Carbon', qty: 2, unit_price: 40000, unit_cost: 0, subtotal: 80000, created_at: createdAt, created_by: 'staff' },
        { order_item_id: 'OI_DEMO_4', booking_id: 'BK_DEMO_DONE1', item_id: 'I_STING', item_name: 'Sting Dâu 330ml', qty: 2, unit_price: 15000, unit_cost: 8000, subtotal: 30000, created_at: yesterday + ' 18:20:00', created_by: 'admin' },
        { order_item_id: 'OI_DEMO_5', booking_id: 'RETAIL_DEMO_1', item_id: 'I_SHUTTLE', item_name: 'Ống cầu lông Hải Yến (12 trái)', qty: 1, unit_price: 220000, unit_cost: 175000, subtotal: 220000, created_at: createdAt, created_by: 'staff' }
      ]);
    }

    if (getSheet_(SHEET_NAMES.MATCHMAKING).getLastRow() < 2) {
      var participants1 = [
        { id: 'P1', name: 'Thanh Tùng', phone: '0908666777', paid: true, method: 'TRANSFER', paid_at: createdAt },
        { id: 'P2', name: 'Việt Anh', phone: '0912345001', paid: false, method: 'CASH', paid_at: '' }
      ];
      var participants2 = [
        { id: 'P3', name: 'Ngọc Hân', phone: '0987444555', paid: true, method: 'CASH', paid_at: createdAt },
        { id: 'P4', name: 'Tuấn Kiệt', phone: '0919876543', paid: true, method: 'TRANSFER', paid_at: createdAt },
        { id: 'P5', name: 'Hải Yến', phone: '0902555111', paid: false, method: 'CASH', paid_at: '' }
      ];
      appendRowsBatch_(SHEET_NAMES.MATCHMAKING, [
        {
          match_id: 'MM_DEMO_1', booking_id: 'BK_DEMO_UP2', court_id: 'C5',
          play_date: today, start_time: up2Start, end_time: up2End,
          skill_level: 'TB - Khá', needed_players: 4, fee_per_player: 80000,
          participants_json: JSON.stringify(participants1), status: 'OPEN', created_by: 'admin'
        },
        {
          match_id: 'MM_DEMO_2', booking_id: 'BK_DEMO_UP1', court_id: 'C2',
          play_date: today, start_time: up1Start, end_time: up1End,
          skill_level: 'Newbie - TB', needed_players: 4, fee_per_player: 45000,
          participants_json: JSON.stringify(participants2), status: 'OPEN', created_by: 'staff'
        }
      ]);
    }

    if (getSheet_(SHEET_NAMES.TRANSACTIONS).getLastRow() < 2) {
      appendRowsBatch_(SHEET_NAMES.TRANSACTIONS, [
        {
          tx_id: 'TX_DEMO_1', tx_datetime: createdAt, tx_date: today, tx_type: 'INCOME',
          category: 'DEPOSIT', ref_id: 'BK_DEMO_LIVE1', court_name: 'Cầu lông 1',
          customer_name: 'Anh Hoàng Nam (CLB Thủ Đức)', amount: 50000, payment_method: 'TRANSFER',
          description: 'Tiền cọc đặt sân Cầu lông 1', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        },
        {
          tx_id: 'TX_DEMO_2', tx_datetime: createdAt, tx_date: today, tx_type: 'INCOME',
          category: 'DEPOSIT', ref_id: 'BK_DEMO_UP1', court_name: 'Cầu lông 2',
          customer_name: 'Ngọc Hân', amount: 50000, payment_method: 'TRANSFER',
          description: 'Tiền cọc đặt sân Cầu lông 2', collector_username: 'staff', collector_name: 'Trần Thu Thảo'
        },
        {
          tx_id: 'TX_DEMO_3', tx_datetime: createdAt, tx_date: today, tx_type: 'INCOME',
          category: 'RETAIL_POS', ref_id: 'RETAIL_DEMO_1', court_name: 'Quầy bán lẻ',
          customer_name: 'Khách lẻ', amount: 220000, payment_method: 'CASH',
          description: 'Bán lẻ: 1x Ống cầu lông Hải Yến', collector_username: 'staff', collector_name: 'Trần Thu Thảo'
        },
        {
          tx_id: 'TX_DEMO_4', tx_datetime: createdAt, tx_date: today, tx_type: 'INCOME',
          category: 'MATCHMAKING', ref_id: 'MM_DEMO_1', court_name: 'Pickleball 2',
          customer_name: 'Thanh Tùng', amount: 80000, payment_method: 'TRANSFER',
          description: 'Thu tiền kèo ghép Pickleball 2', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        },
        {
          tx_id: 'TX_DEMO_5', tx_datetime: yesterday + ' 20:05:00', tx_date: yesterday, tx_type: 'INCOME',
          category: 'COURT_PAYMENT', ref_id: 'BK_DEMO_DONE1', court_name: 'Cầu lông 3',
          customer_name: 'Anh Hoàng Nam (CLB Thủ Đức)', amount: 270000, payment_method: 'TRANSFER',
          description: 'Thanh toán sân Cầu lông 3 & nước', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        },
        {
          tx_id: 'TX_DEMO_6', tx_datetime: fiveDaysAgo + ' 21:05:00', tx_date: fiveDaysAgo, tx_type: 'INCOME',
          category: 'COURT_PAYMENT', ref_id: 'BK_DEMO_HIST1', court_name: 'Pickleball 3',
          customer_name: 'Quốc Bảo (Nhóm IT)', amount: 430000, payment_method: 'TRANSFER',
          description: 'Thanh toán sân Pickleball 3 & nước', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        },
        {
          tx_id: 'TX_DEMO_7', tx_datetime: twoDaysAgo + ' 09:15:00', tx_date: twoDaysAgo, tx_type: 'EXPENSE',
          category: 'STOCK_IMPORT', ref_id: 'I_REVIVE', court_name: 'Kho quầy',
          customer_name: 'Nhà phân phối nước giải khát', amount: 450000, payment_method: 'CASH',
          description: 'Nhập kho nước Revive & Aquafina', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        },
        {
          tx_id: 'TX_DEMO_8', tx_datetime: fiveDaysAgo + ' 10:00:00', tx_date: fiveDaysAgo, tx_type: 'EXPENSE',
          category: 'ELECTRIC_WATER', ref_id: '', court_name: 'Toàn sân',
          customer_name: 'Điện lực Thủ Đức', amount: 680000, payment_method: 'TRANSFER',
          description: 'Tạm ứng tiền điện đèn chiếu sáng sân', collector_username: 'admin', collector_name: 'Nguyễn Minh Quân'
        }
      ]);
    }

    clearAllAppCache();
    CacheService.getScriptCache().put(CACHE_KEYS.DB_READY, '1', 3600);
    return { ok: true, message: 'Đã khởi tạo hoàn tất 10 trang tính và dữ liệu mẫu.' };
  });
}

/**
 * Bộ định tuyến API chung: mọi request từ Frontend đi qua đây
 */
function apiDispatcher(action, payload, token) {
  resetExecutionMemo_();
  try {
    ensureDatabaseInitialized_();
    payload = payload || {};

    // Các action công khai không cần đăng nhập
    if (action === 'login') {
      return { ok: true, data: loginUser_(payload.username, payload.password) };
    }
    if (action === 'getPublicInfo') {
      var pubSettings = getSettingsMap_();
      return {
        ok: true,
        data: {
          venue_name: pubSettings.venue_name || 'Sân Trên Mây - CloudCourt',
          venue_phone: pubSettings.venue_phone || '',
          venue_address: pubSettings.venue_address || ''
        }
      };
    }

    // Mọi action còn lại bắt buộc phải có session token hợp lệ & tài khoản đang hoạt động
    var user = requireAuth_(token);

    if (action === 'logout') {
      return { ok: true, data: logoutUser_(token) };
    }
    if (action === 'changeMyPassword') {
      return { ok: true, data: changeOwnPassword_(user, payload) };
    }
    if (action === 'getBootstrap') {
      return { ok: true, data: buildBootstrapData_(user) };
    }
    if (action === 'pingSync') {
      var clientVer = String(payload.version || '');
      var currentVer = getDataVersion_();
      var clientToday = String(payload.today || '');
      var serverToday = todayDateStr_();
      if (clientVer && clientVer === currentVer && (!clientToday || clientToday === serverToday)) {
        return { ok: true, data: { changed: false, dataVersion: currentVer } };
      }
      var freshSnap = buildBootstrapData_(user);
      return {
        ok: true,
        data: {
          changed: true,
          dataVersion: freshSnap.dataVersion,
          sync: freshSnap
        }
      };
    }

    var withSync = function (resObj) {
      if (payload && payload.include_sync && resObj && typeof resObj === 'object') {
        var clonedRes = JSON.parse(JSON.stringify(resObj));
        clonedRes.sync = JSON.parse(JSON.stringify(buildBootstrapData_(user)));
        return { ok: true, data: clonedRes };
      }
      return { ok: true, data: resObj };
    };

    // === BOOKINGS & COURT MAP ===
    if (action === 'getCourtMap') {
      return { ok: true, data: getCourtMapData_(payload.date, user) };
    }
    if (action === 'getBookings') {
      return { ok: true, data: getBookingsByRange_(payload.startDate, payload.endDate, payload.courtId) };
    }
    if (action === 'getBookingDetail') {
      return { ok: true, data: getBookingDetail_(payload.bookingId, user) };
    }
    if (action === 'checkCourtAvailability') {
      return { ok: true, data: checkCourtAvailability_(payload.playDate, payload.startTime, payload.endTime, payload.excludeBookingId) };
    }
    if (action === 'previewCourtFee') {
      return { ok: true, data: previewCourtFee_(payload) };
    }
    if (action === 'createBooking') {
      var cbRes = createBooking_(payload, user);
      if (payload.include_court_map) cbRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(cbRes);
    }
    if (action === 'updateBooking') {
      return withSync(updateBooking_(payload, user));
    }
    if (action === 'moveBooking') {
      var mvRes = moveBooking_(payload, user);
      if (payload.include_court_map) mvRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(mvRes);
    }
    if (action === 'cancelBooking') {
      var ccRes = cancelBooking_(payload.bookingId, user, payload.reason);
      if (payload.include_court_map) ccRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(ccRes);
    }
    if (action === 'checkInBooking') {
      var ciRes = checkInBooking_(payload.bookingId, user);
      if (payload.include_court_map) ciRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(ciRes);
    }
    if (action === 'extendBooking30') {
      var exRes = extendBooking30_(payload.bookingId, user);
      if (payload.include_court_map) exRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(exRes);
    }
    if (action === 'checkoutBooking') {
      var coRes = checkoutBooking_(payload, user);
      if (payload.include_court_map) coRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      return withSync(coRes);
    }
    if (action === 'createRecurringBookings') {
      var rcRes = createRecurringBookings_(payload, user);
      if (!payload.dryRun) return withSync(rcRes);
      return { ok: true, data: rcRes };
    }

    // === MATCHMAKING ===
    if (action === 'getMatchmaking') {
      return { ok: true, data: getMatchmakingList_(payload.date) };
    }
    if (action === 'createMatchmaking') {
      return withSync(createMatchmaking_(payload, user));
    }
    if (action === 'addMatchParticipant') {
      return withSync(addMatchParticipant_(payload, user));
    }
    if (action === 'removeMatchParticipant') {
      return withSync(removeMatchParticipant_(payload.matchId, payload.participantId, user));
    }
    if (action === 'payMatchParticipant') {
      return withSync(payMatchParticipant_(payload.matchId, payload.participantId, payload.method, user));
    }
    if (action === 'closeMatchmaking') {
      return withSync(closeMatchmaking_(payload.matchId, user));
    }

    // === POS & INVENTORY ===
    if (action === 'getInventory') {
      return { ok: true, data: getInventoryList_(user) };
    }
    if (action === 'addOrderItemsToBooking') {
      var oiRes = addOrderItemsToBooking_(payload.bookingId, payload.items, user);
      if (payload.include_refresh) {
        oiRes.bookingDetail = getBookingDetail_(payload.bookingId, user);
        oiRes.inventory = getInventoryList_(user);
        oiRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      }
      return withSync(oiRes);
    }
    if (action === 'createRetailOrder') {
      return withSync(createRetailOrder_(payload.items, payload.paymentMethod, payload.customerName, user));
    }
    if (action === 'saveInventoryItem') {
      requireOwner_(user);
      return withSync(saveInventoryItem_(payload, user));
    }
    if (action === 'deleteInventoryItem') {
      requireOwner_(user);
      return withSync(deleteInventoryItem_(payload.itemId));
    }
    if (action === 'importStock') {
      return withSync(importStock_(payload, user));
    }

    // === CUSTOMERS & DEBT ===
    if (action === 'getCustomers') {
      return { ok: true, data: getCustomersList_(payload) };
    }
    if (action === 'searchCustomers') {
      return { ok: true, data: searchCustomersQuick_(payload.query) };
    }
    if (action === 'getCustomerDetail') {
      return { ok: true, data: getCustomerDetail_(payload.customerId) };
    }
    if (action === 'saveCustomer') {
      return withSync(saveCustomer_(payload));
    }
    if (action === 'deleteCustomer') {
      requireOwner_(user);
      return withSync(deleteCustomer_(payload.customerId));
    }
    if (action === 'collectCustomerDebt') {
      var cdRes = collectCustomerDebt_(payload, user);
      if (payload.include_refresh) {
        cdRes.customerDetail = getCustomerDetail_(payload.customer_id);
        cdRes.customersList = getCustomersList_({ search: payload.search || '', debtOnly: Boolean(payload.debtOnly) });
        cdRes.courtMap = getCourtMapData_(todayDateStr_(), user);
      }
      return withSync(cdRes);
    }

    // === OWNER-ONLY: FINANCE, REPORTS, SETTINGS, USERS, COST PRICE ===
    if (action === 'getCostPrice') {
      requireOwner_(user);
      return { ok: true, data: getCostPriceMap_() };
    }
    if (action === 'getTransactions') {
      requireOwner_(user);
      return { ok: true, data: getTransactions_(payload.startDate, payload.endDate) };
    }
    if (action === 'createExpense') {
      requireOwner_(user);
      return withSync(createExpense_(payload, user));
    }
    if (action === 'deleteTransaction') {
      requireOwner_(user);
      return withSync(deleteTransaction_(payload.txId, user));
    }
    if (action === 'getReports') {
      requireOwner_(user);
      return { ok: true, data: getReportsData_(payload.startDate, payload.endDate, payload.sportType) };
    }
    if (action === 'getHeatmapDetail') {
      requireOwner_(user);
      return { ok: true, data: getHeatmapDetail_(payload.startDate, payload.endDate, payload.sportType, payload.dayOfWeek, payload.hour) };
    }
    if (action === 'updateSettings') {
      requireOwner_(user);
      return withSync(updateSettings_(payload));
    }
    if (action === 'saveCourt') {
      requireOwner_(user);
      return withSync(saveCourt_(payload));
    }
    if (action === 'deleteCourt') {
      requireOwner_(user);
      return withSync(deleteCourt_(payload.courtId));
    }
    if (action === 'savePricingRule') {
      requireOwner_(user);
      return withSync(savePricingRule_(payload));
    }
    if (action === 'deletePricingRule') {
      requireOwner_(user);
      return withSync(deletePricingRule_(payload.ruleId));
    }
    if (action === 'manageUsers') {
      requireOwner_(user);
      return { ok: true, data: manageUsers_(payload) };
    }

    return { ok: false, error: 'Hành động API không được hỗ trợ: ' + action };
  } catch (err) {
    var msg = err && err.message ? err.message : String(err);
    var code = err && err.code ? err.code : 'ERROR';
    return { ok: false, error: msg, code: code };
  }
}

/**
 * Dữ liệu khởi động trọn gói 13 tháng gần nhất giúp chuyển trang & tra cứu 0ms
 */
function buildBootstrapData_(user) {
  var settings = getSettingsMap_();
  var courts = getCourtsList_();
  var pricing = getPricingList_();
  var inventory = getInventoryList_(user);
  var today = todayDateStr_();
  var cutoffDate = addDaysStr_(today, -395); // ~13 tháng gần nhất
  var courtMap = getCourtMapData_(today, user);
  var lowStockItems = [];
  for (var i = 0; i < inventory.length; i++) {
    if (inventory[i].is_active && String(inventory[i].category).toUpperCase() === 'SALE' && inventory[i].stock_qty <= inventory[i].min_stock_alert) {
      lowStockItems.push({
        item_id: inventory[i].item_id,
        item_name: inventory[i].item_name,
        stock_qty: inventory[i].stock_qty,
        min_stock_alert: inventory[i].min_stock_alert
      });
    }
  }

  var allBookingsRaw = readAllRows_(SHEET_NAMES.BOOKINGS);
  var recentBookings = [];
  var recentBookingIds = {};
  for (var b = 0; b < allBookingsRaw.length; b++) {
    var bk = allBookingsRaw[b];
    if (!bk.play_date || bk.play_date >= cutoffDate || (toNum_(bk.debt_amount) > 0 && String(bk.status).toUpperCase() !== 'CANCELLED')) {
      recentBookings.push(stripInternalFields_(bk));
      recentBookingIds[bk.booking_id] = true;
    }
  }

  var allOrdersRaw = readAllRows_(SHEET_NAMES.ORDER_ITEMS);
  var recentOrders = [];
  for (var o = 0; o < allOrdersRaw.length; o++) {
    var oi = allOrdersRaw[o];
    var createdDay = String(oi.created_at || '').substring(0, 10);
    if (recentBookingIds[oi.booking_id] || (!createdDay || createdDay >= cutoffDate)) {
      var cleanOi = stripInternalFields_(oi);
      if (user.role !== 'OWNER') delete cleanOi.unit_cost;
      recentOrders.push(cleanOi);
    }
  }

  var allTxRaw = readAllRows_(SHEET_NAMES.TRANSACTIONS);
  var recentTx = [];
  for (var t = 0; t < allTxRaw.length; t++) {
    var tx = allTxRaw[t];
    if (tx.tx_date && tx.tx_date < cutoffDate) continue;
    if (user.role === 'OWNER') {
      recentTx.push(stripInternalFields_(tx));
    } else if (String(tx.tx_type).toUpperCase() === 'INCOME' && (tx.category === 'COURT_PAYMENT' || tx.category === 'DEPOSIT')) {
      recentTx.push(stripInternalFields_(tx));
    }
  }

  return {
    user: user,
    dataVersion: getDataVersion_(),
    today: today,
    cutoffDate: cutoffDate,
    nowTime: nowTimeStr_(),
    settings: settings,
    courts: stripInternalList_(courts),
    pricing: stripInternalList_(pricing),
    inventory: inventory,
    courtMap: courtMap,
    lowStockItems: lowStockItems,
    bookings: recentBookings,
    orderItems: recentOrders,
    transactions: recentTx,
    matchmaking: getMatchmakingList_(),
    customers: getCustomersList_({})
  };
}
