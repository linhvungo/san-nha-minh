(function () {
  'use strict';

  var STORAGE_TOKEN_KEY = 'snm_session_token_v1';
  var STORAGE_LANG_KEY = 'snm_lang_v1';
  var STORAGE_FONT_KEY = 'snm_font_scale_v1';

  var LOADING_LABELS = {
    getBootstrap: 'Đang tải dữ liệu 13 tháng gần nhất...',
    getCourtMap: 'Đang đồng bộ sơ đồ sân...',
    getBookings: 'Đang tải lịch đặt sân...',
    getBookingDetail: 'Đang mở chi tiết sân...',
    createBooking: 'Đang lưu lịch đặt sân...',
    updateBooking: 'Đang lưu thay đổi lượt đặt...',
    moveBooking: 'Đang chuyển giờ / đổi sân...',
    cancelBooking: 'Đang cập nhật hủy lượt đặt...',
    checkInBooking: 'Đang nhận sân...',
    extendBooking30: 'Đang gia hạn +30 phút...',
    checkoutBooking: 'Đang thanh toán & trả sân...',
    createRecurringBookings: 'Đang tạo chuỗi lịch cố định...',
    createMatchmaking: 'Đang tạo kèo ghép mới...',
    addMatchParticipant: 'Đang thêm người chơi vào kèo...',
    removeMatchParticipant: 'Đang cập nhật danh sách kèo...',
    payMatchParticipant: 'Đang ghi nhận thu tiền kèo...',
    closeMatchmaking: 'Đang đóng kèo...',
    addOrderItemsToBooking: 'Đang thêm món & trừ kho...',
    createRetailOrder: 'Đang thanh toán đơn bán lẻ...',
    saveInventoryItem: 'Đang lưu mặt hàng...',
    deleteInventoryItem: 'Đang xóa mặt hàng...',
    importStock: 'Đang nhập kho & ghi sổ...',
    saveCustomer: 'Đang lưu hồ sơ khách hàng...',
    deleteCustomer: 'Đang xóa khách hàng...',
    collectCustomerDebt: 'Đang gạch nợ FIFO & ghi phiếu thu...',
    getTransactions: 'Đang tải dữ liệu thu chi cũ...',
    createExpense: 'Đang ghi khoản chi...',
    deleteTransaction: 'Đang xóa giao dịch & hoàn tác...',
    getReports: 'Đang tổng hợp báo cáo...',
    updateSettings: 'Đang lưu cấu hình sân...',
    saveCourt: 'Đang lưu thông tin sân...',
    deleteCourt: 'Đang xóa sân...',
    savePricingRule: 'Đang lưu khung giá...',
    deletePricingRule: 'Đang xóa khung giá...',
    manageUsers: 'Đang cập nhật tài khoản...',
    changeMyPassword: 'Đang đổi mật khẩu...'
  };

  var I18N = {
    vi: {
      navMap: 'Sơ đồ sân',
      navSchedule: 'Lịch đặt sân',
      navMatchmaking: 'Ghép kèo',
      navPos: 'Nước, thuê đồ',
      navCustomers: 'Khách hàng',
      navFinance: 'Thu chi',
      navReports: 'Báo cáo',
      navSettings: 'Cài đặt',
      navGuide: 'Hướng dẫn',
      searchPlaceholder: 'Tìm khách, số điện thoại...',
      newBooking: 'Đặt sân',
      notifications: 'Thông báo',
      close: 'Đóng',
      logout: 'Đăng xuất',
      roleOwner: 'Chủ sân',
      roleStaff: 'Nhân viên',
      kpiPlaying: 'sân đang chơi',
      kpiEmpty: 'sân trống ngay',
      kpiSessionsToday: 'lượt hôm nay',
      kpiCollectedToday: 'đã thu hôm nay'
    },
    en: {
      navMap: 'Court Map',
      navSchedule: 'Schedule',
      navMatchmaking: 'Matchmaking',
      navPos: 'Drinks & Gear',
      navCustomers: 'Customers',
      navFinance: 'Cashflow',
      navReports: 'Reports',
      navSettings: 'Settings',
      navGuide: 'Guide',
      searchPlaceholder: 'Search customer, phone...',
      newBooking: 'Book court',
      notifications: 'Alerts',
      close: 'Close',
      logout: 'Sign out',
      roleOwner: 'Owner',
      roleStaff: 'Staff',
      kpiPlaying: 'active courts',
      kpiEmpty: 'available now',
      kpiSessionsToday: 'sessions today',
      kpiCollectedToday: 'collected today'
    }
  };

  var ICON_PATHS = {
    'trophy': '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    'log-in': '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
    'volume-2': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    'volume-x': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    'coffee': '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/>',
    'layout-grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    'calendar': '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    'wallet': '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    'bar-chart-3': '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'help-circle': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>',
    'edit': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    'copy': '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'printer': '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'truck': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    'key': '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    'eye': '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>'
  };

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function localTodayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDateMidday(dateStr) {
    var parts = String(dateStr || '').split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  }

  function addDays(dateStr, delta) {
    var d = parseDateMidday(dateStr);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function timeToMin(str) {
    if (!str) return 0;
    var p = String(str).split(':');
    return Number(p[0] || 0) * 60 + Number(p[1] || 0);
  }

  function minToTime(mins) {
    var m = Math.max(0, Math.min(24 * 60, Math.round(mins)));
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  }

  function isOverlap(s1, e1, s2, e2) {
    return timeToMin(s1) < timeToMin(e2) && timeToMin(s2) < timeToMin(e1);
  }

  function nextHalfHourStr() {
    var d = new Date();
    var m = d.getHours() * 60 + d.getMinutes();
    var rounded = Math.ceil(m / 30) * 30;
    if (rounded >= 22 * 60 + 30) rounded = 22 * 60;
    if (rounded < 5 * 60) rounded = 5 * 60;
    return minToTime(rounded);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      resolve();
    });
  }

  /* ==================== COMPONENT 1: APP ICON ==================== */
  var AppIcon = {
    props: { name: { type: String, required: true } },
    computed: {
      pathHtml: function () { return ICON_PATHS[this.name] || ICON_PATHS['layout-grid']; }
    },
    template: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="pathHtml"></svg>'
  };

  /* ==================== COMPONENT 2: COURT SVG GRAPHIC (CẦU LÔNG & PICKLEBALL) ==================== */
  var CourtGraphic = {
    props: {
      sport: { type: String, default: 'BADMINTON' },
      state: { type: String, default: 'empty' }, // playing | warning | overdue | soon | empty
      progress: { type: Number, default: 0 },
      mini: { type: Boolean, default: false }
    },
    computed: {
      isPickle: function () {
        return String(this.sport || '').toUpperCase() === 'PICKLEBALL';
      },
      isActive: function () {
        return this.state === 'playing' || this.state === 'warning' || this.state === 'overdue';
      },
      filledDots: function () {
        return Math.max(1, Math.min(6, Math.round((this.progress || 0) * 6)));
      }
    },
    template:
      '<div class="w-full overflow-hidden rounded-xl select-none">' +
        '<svg viewBox="0 0 240 126" class="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">' +
          // Nền mặt sân theo bộ môn
          '<rect x="0" y="0" width="240" height="126" rx="10" :fill="isPickle ? \'#1b5c8e\' : \'#177957\'"/>' +
          // Vùng Kitchen xanh ngọc của sân Pickleball
          '<rect v-if="isPickle" x="88" y="12" width="64" height="102" fill="#49a399" opacity="0.92"/>' +
          // Khung vạch biên ngoài
          '<rect x="14" y="12" width="212" height="102" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.88"/>' +
          // Vạch sân đôi & giao cầu của Cầu lông
          '<g v-if="!isPickle" stroke="#ffffff" stroke-width="1.2" opacity="0.72">' +
            '<line x1="14" y1="22" x2="226" y2="22"/>' +
            '<line x1="14" y1="104" x2="226" y2="104"/>' +
            '<line x1="28" y1="12" x2="28" y2="114"/>' +
            '<line x1="212" y1="12" x2="212" y2="114"/>' +
            '<line x1="86" y1="12" x2="86" y2="114"/>' +
            '<line x1="154" y1="12" x2="154" y2="114"/>' +
            '<line x1="14" y1="63" x2="86" y2="63"/>' +
            '<line x1="154" y1="63" x2="226" y2="63"/>' +
          '</g>' +
          // Vạch sân Pickleball
          '<g v-else stroke="#ffffff" stroke-width="1.4" opacity="0.84">' +
            '<line x1="88" y1="12" x2="88" y2="114"/>' +
            '<line x1="152" y1="12" x2="152" y2="114"/>' +
            '<line x1="14" y1="63" x2="88" y2="63"/>' +
            '<line x1="152" y1="63" x2="226" y2="63"/>' +
          '</g>' +
          // Lưới giữa sân + 2 cột lưới
          '<line x1="120" y1="8" x2="120" y2="118" stroke="#ffffff" stroke-width="2" stroke-dasharray="3 2.5"/>' +
          '<circle cx="120" cy="8" r="2.6" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/>' +
          '<circle cx="120" cy="118" r="2.6" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/>' +

          // Khi ĐANG CHƠI — Cầu lông: 4 cây vợt + quả cầu
          '<g v-if="!mini && isActive && !isPickle">' +
            '<g transform="translate(54,36) rotate(-32)"><ellipse cx="0" cy="-8" rx="8" ry="10" fill="#14b8a6" fill-opacity="0.3" stroke="#fcd34d" stroke-width="2"/><line x1="0" y1="2" x2="0" y2="15" stroke="#fde68a" stroke-width="2.4" stroke-linecap="round"/></g>' +
            '<g transform="translate(56,88) rotate(28)"><ellipse cx="0" cy="-8" rx="8" ry="10" fill="#14b8a6" fill-opacity="0.3" stroke="#fcd34d" stroke-width="2"/><line x1="0" y1="2" x2="0" y2="15" stroke="#fde68a" stroke-width="2.4" stroke-linecap="round"/></g>' +
            '<g transform="translate(184,36) rotate(32)"><ellipse cx="0" cy="-8" rx="8" ry="10" fill="#fb7185" fill-opacity="0.3" stroke="#fda4af" stroke-width="2"/><line x1="0" y1="2" x2="0" y2="15" stroke="#ffe4e6" stroke-width="2.4" stroke-linecap="round"/></g>' +
            '<g transform="translate(182,88) rotate(-28)"><ellipse cx="0" cy="-8" rx="8" ry="10" fill="#fb7185" fill-opacity="0.3" stroke="#fda4af" stroke-width="2"/><line x1="0" y1="2" x2="0" y2="15" stroke="#ffe4e6" stroke-width="2.4" stroke-linecap="round"/></g>' +
            // Quả cầu lông đang bay
            '<g transform="translate(106,52) rotate(68)"><polygon points="0,0 -6,11 6,11" fill="#ffffff"/><rect x="-3.5" y="-2" width="7" height="2.6" rx="1.2" fill="#ef4444"/><circle cx="0" cy="-3.2" r="2.8" fill="#ffffff"/></g>' +
          '</g>' +

          // Khi ĐANG CHƠI — Pickleball: 4 vợt đặc + bóng vàng có lỗ
          '<g v-if="!mini && isActive && isPickle">' +
            '<g transform="translate(52,37) rotate(-28)"><rect x="-7" y="-15" width="14" height="17" rx="5" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.6"/><rect x="-2" y="2" width="4" height="9" rx="1.5" fill="#1e293b"/></g>' +
            '<g transform="translate(52,88) rotate(28)"><rect x="-7" y="-15" width="14" height="17" rx="5" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.6"/><rect x="-2" y="2" width="4" height="9" rx="1.5" fill="#1e293b"/></g>' +
            '<g transform="translate(188,37) rotate(28)"><rect x="-7" y="-15" width="14" height="17" rx="5" fill="#ef4444" stroke="#fee2e2" stroke-width="1.6"/><rect x="-2" y="2" width="4" height="9" rx="1.5" fill="#1e293b"/></g>' +
            '<g transform="translate(188,88) rotate(-28)"><rect x="-7" y="-15" width="14" height="17" rx="5" fill="#ef4444" stroke="#fee2e2" stroke-width="1.6"/><rect x="-2" y="2" width="4" height="9" rx="1.5" fill="#1e293b"/></g>' +
            '<circle cx="136" cy="70" r="5.5" fill="#facc15" stroke="#fef08a" stroke-width="1"/>' +
            '<circle cx="134.5" cy="68.8" r="0.9" fill="#a16207"/><circle cx="137.5" cy="71" r="0.9" fill="#a16207"/>' +
          '</g>' +

          // Dãy 6 chấm tiến độ góc dưới trái khi đang chơi
          '<g v-if="!mini && isActive">' +
            '<circle v-for="n in 6" :key="n" :cx="18 + (n - 1) * 7" cy="120" r="2.1" :fill="n <= filledDots ? \'#fde047\' : \'#ffffff\'" :opacity="n <= filledDots ? 0.95 : 0.35"/>' +
          '</g>' +

          // Khi SẮP CÓ KHÁCH: Huy hiệu đồng hồ cam ở tâm sân
          '<g v-if="!mini && state === \'soon\'">' +
            '<circle cx="120" cy="63" r="16" fill="#fffbeb" stroke="#f59e0b" stroke-width="2.5"/>' +
            '<polyline points="120,54 120,63 126,67" fill="none" stroke="#d97706" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</g>' +

          // Khi SÂN TRỐNG: Nút tròn trắng dấu + ở tâm sân
          '<g v-if="!mini && state === \'empty\'">' +
            '<circle cx="120" cy="63" r="15" fill="#ffffff" opacity="0.96"/>' +
            '<line x1="114" y1="63" x2="126" y2="63" :stroke="isPickle ? \'#1b5c8e\' : \'#177957\'" stroke-width="2.6" stroke-linecap="round"/>' +
            '<line x1="120" y1="57" x2="120" y2="69" :stroke="isPickle ? \'#1b5c8e\' : \'#177957\'" stroke-width="2.6" stroke-linecap="round"/>' +
          '</g>' +
        '</svg>' +
      '</div>'
  };

  /* ==================== COMPONENT 3: ITEM GRAPHIC (ICON MÀU NƯỚC & ĐỒ THUÊ) ==================== */
  var ItemGraphic = {
    props: {
      item: { type: Object, required: true },
      size: { type: String, default: 'md' } // sm | md | lg
    },
    computed: {
      boxClass: function () {
        if (this.size === 'sm') return 'w-6 h-6';
        if (this.size === 'lg') return 'w-14 h-14';
        return 'w-10 h-10';
      },
      kind: function () {
        var n = String((this.item && this.item.item_name) || '').toLowerCase();
        if (n.indexOf('pickleball') !== -1 && (n.indexOf('vợt') !== -1 || n.indexOf('vot') !== -1)) return 'paddle';
        if (n.indexOf('vợt') !== -1 || n.indexOf('vot') !== -1) return 'racket';
        if (n.indexOf('bóng') !== -1 || n.indexOf('bong') !== -1) return 'pball';
        if (n.indexOf('cầu') !== -1 || n.indexOf('cau') !== -1) return 'shuttle';
        if (n.indexOf('quấn') !== -1 || n.indexOf('quan') !== -1) return 'grip';
        if (n.indexOf('giày') !== -1 || n.indexOf('giay') !== -1) return 'shoe';
        if (n.indexOf('khăn') !== -1 || n.indexOf('khan') !== -1) return 'towel';
        if (n.indexOf('trà') !== -1 || n.indexOf('tra') !== -1 || n.indexOf('chanh') !== -1) return 'tea';
        if (n.indexOf('revive') !== -1 || n.indexOf('sting') !== -1 || n.indexOf('tăng lực') !== -1 || n.indexOf('redbull') !== -1) return 'energy';
        return 'water';
      },
      svgMarkup: function () {
        var k = this.kind;
        if (k === 'water') {
          return '<rect x="14" y="5" width="8" height="3.5" rx="1" fill="#0284c7"/><rect x="11" y="9" width="14" height="23" rx="4" fill="#38bdf8"/><rect x="11" y="16" width="14" height="6" fill="#bae6fd"/>';
        }
        if (k === 'energy') {
          return '<rect x="13" y="5" width="10" height="3.5" rx="1" fill="#ea580c"/><rect x="11" y="9" width="14" height="23" rx="4" fill="#fb923c"/><polygon points="19,13 15,20 18,20 17,26 21,19 18,19" fill="#fef08a"/>';
        }
        if (k === 'tea') {
          return '<line x1="20" y1="4" x2="18" y2="11" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/><polygon points="10,11 26,11 24,31 12,31" fill="#fbbf24"/><rect x="9" y="9.5" width="18" height="3" rx="1.5" fill="#fef3c7"/>';
        }
        if (k === 'shuttle') {
          return '<polygon points="18,24 9,8 27,8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2"/><rect x="13" y="23" width="10" height="3" rx="1" fill="#ef4444"/><path d="M13 26 a5 5 0 0 0 10 0 Z" fill="#cbd5e1"/>';
        }
        if (k === 'pball') {
          return '<circle cx="18" cy="18" r="12" fill="#facc15"/><circle cx="14" cy="14" r="1.6" fill="#ca8a04"/><circle cx="22" cy="15" r="1.6" fill="#ca8a04"/><circle cx="18" cy="20" r="1.6" fill="#ca8a04"/><circle cx="14" cy="23" r="1.4" fill="#ca8a04"/><circle cx="22" cy="23" r="1.4" fill="#ca8a04"/>';
        }
        if (k === 'grip') {
          return '<circle cx="18" cy="18" r="11" fill="#38bdf8"/><circle cx="18" cy="18" r="5" fill="#ffffff"/><circle cx="18" cy="18" r="2" fill="#0284c7"/>';
        }
        if (k === 'racket') {
          return '<g transform="rotate(-30 18 18)"><ellipse cx="18" cy="12" rx="7.5" ry="9.5" fill="#ecfdf5" stroke="#ef4444" stroke-width="2.4"/><line x1="15" y1="7" x2="15" y2="17" stroke="#cbd5e1" stroke-width="0.9"/><line x1="21" y1="7" x2="21" y2="17" stroke="#cbd5e1" stroke-width="0.9"/><line x1="12" y1="12" x2="24" y2="12" stroke="#cbd5e1" stroke-width="0.9"/><rect x="16.6" y="21.5" width="2.8" height="11" rx="1.2" fill="#334155"/></g>';
        }
        if (k === 'paddle') {
          return '<rect x="10" y="5" width="16" height="19" rx="6" fill="#0284c7"/><path d="M13 15 Q18 19 23 15" fill="none" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/><rect x="16" y="24" width="4" height="8" rx="1.5" fill="#1e293b"/>';
        }
        if (k === 'shoe') {
          return '<path d="M6 24 L13 15 L19 19 L29 21 Q31 22 31 26 L6 26 Z" fill="#ef4444"/><rect x="6" y="25" width="25" height="3" rx="1.5" fill="#cbd5e1"/>';
        }
        return '<rect x="7" y="11" width="22" height="14" rx="3" fill="#bae6fd"/><line x1="10" y1="15" x2="26" y2="15" stroke="#38bdf8" stroke-width="1.6"/><line x1="10" y1="21" x2="22" y2="21" stroke="#38bdf8" stroke-width="1.6"/>';
      }
    },
    template:
      '<div :class="[\'inline-flex items-center justify-center shrink-0 overflow-hidden rounded-lg\', boxClass]">' +
        '<img v-if="item && item.image_url" :src="item.image_url" :alt="item.item_name" referrerpolicy="no-referrer" class="w-full h-full object-cover" @error="item.image_url = \'\'"/>' +
        '<svg v-else viewBox="0 0 36 36" class="w-full h-full" xmlns="http://www.w3.org/2000/svg" v-html="svgMarkup"></svg>' +
      '</div>'
  };

  /* ==================== CHART.JS PLUGINS (VALUE LABELS & CENTER TEXT) ==================== */
  var barValueLabelsPlugin = {
    id: 'snmBarLabels',
    afterDatasetsDraw: function (chart) {
      if (chart.config.type !== 'bar') return;
      var ctx = chart.ctx;
      ctx.save();
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      chart.data.datasets.forEach(function (dataset, di) {
        var meta = chart.getDatasetMeta(di);
        if (meta.hidden) return;
        meta.data.forEach(function (bar, index) {
          var val = Number(dataset.data[index] || 0);
          if (val <= 0) return;
          var label = val >= 1000000
            ? (Math.round((val / 1000000) * 10) / 10).toString().replace('.', ',') + ' tr'
            : (Math.round(val / 1000) + 'k');
          ctx.fillStyle = di === 0 ? '#0f6e56' : '#b45309';
          ctx.fillText(label, bar.x, bar.y - 4);
        });
      });
      ctx.restore();
    }
  };

  var doughnutCenterPlugin = {
    id: 'snmDoughnutCenter',
    beforeDraw: function (chart) {
      if (chart.config.type !== 'doughnut') return;
      var centerText = chart.options.plugins && chart.options.plugins.snmCenterText;
      if (!centerText) return;
      var ctx = chart.ctx;
      var area = chart.chartArea;
      if (!area) return;
      var cx = (area.left + area.right) / 2;
      var cy = (area.top + area.bottom) / 2;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#64748b';
      ctx.font = '500 11px "DM Sans", sans-serif';
      ctx.fillText('Tổng', cx, cy - 9);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(centerText, cx, cy + 9);
      ctx.restore();
    }
  };

  var weeklyChartInst = null;
  var courtChartInst = null;
  var audioCtx = null;
  var lastBellAtMap = {};

  var AVATAR_PALETTES = [
    'bg-emerald-100 text-emerald-800',
    'bg-sky-100 text-sky-800',
    'bg-amber-100 text-amber-800',
    'bg-violet-100 text-violet-800',
    'bg-rose-100 text-rose-800',
    'bg-teal-100 text-teal-800'
  ];

  // Danh mục 50 Ngân hàng & Ngân hàng số Việt Nam chuẩn VietQR Napas247
  var VIETQR_BANKS = [
    { bin: '970436', code: 'VCB', aliases: ['VIETCOMBANK'], shortName: 'Vietcombank', fullName: 'NH TMCP Ngoại Thương Việt Nam', popular: true },
    { bin: '970422', code: 'MB', aliases: ['MBBANK', 'QUANDOI'], shortName: 'MBBank', fullName: 'NH TMCP Quân Đội', popular: true },
    { bin: '970407', code: 'TCB', aliases: ['TECHCOMBANK'], shortName: 'Techcombank', fullName: 'NH TMCP Kỹ Thương Việt Nam', popular: true },
    { bin: '970415', code: 'ICB', aliases: ['CTG', 'VIETINBANK'], shortName: 'VietinBank', fullName: 'NH TMCP Công Thương Việt Nam', popular: true },
    { bin: '970418', code: 'BIDV', aliases: ['BID'], shortName: 'BIDV', fullName: 'NH TMCP Đầu Tư và Phát Triển VN', popular: true },
    { bin: '970405', code: 'VBA', aliases: ['AGRIBANK', 'AGRI'], shortName: 'Agribank', fullName: 'NH Nông Nghiệp và PTNT Việt Nam', popular: true },
    { bin: '970416', code: 'ACB', aliases: ['ACHAU'], shortName: 'ACB', fullName: 'NH TMCP Á Châu', popular: true },
    { bin: '970432', code: 'VPB', aliases: ['VPBANK'], shortName: 'VPBank', fullName: 'NH TMCP Việt Nam Thịnh Vượng', popular: true },
    { bin: '970423', code: 'TPB', aliases: ['TPBANK', 'TIENPHONG'], shortName: 'TPBank', fullName: 'NH TMCP Tiên Phong', popular: true },
    { bin: '970403', code: 'STB', aliases: ['SACOMBANK'], shortName: 'Sacombank', fullName: 'NH TMCP Sài Gòn Thương Tín', popular: true },
    { bin: '970437', code: 'HDB', aliases: ['HDBANK'], shortName: 'HDBank', fullName: 'NH TMCP Phát Triển TP.HCM', popular: true },
    { bin: '970441', code: 'VIB', aliases: ['QUOCTE'], shortName: 'VIB', fullName: 'NH TMCP Quốc Tế Việt Nam', popular: false },
    { bin: '970443', code: 'SHB', aliases: ['SAIGONHANOI'], shortName: 'SHB', fullName: 'NH TMCP Sài Gòn - Hà Nội', popular: false },
    { bin: '970426', code: 'MSB', aliases: ['MARITIME', 'HANGHAI'], shortName: 'MSB', fullName: 'NH TMCP Hàng Hải Việt Nam', popular: false },
    { bin: '970448', code: 'OCB', aliases: ['PHUONGDONG'], shortName: 'OCB', fullName: 'NH TMCP Phương Đông', popular: false },
    { bin: '970440', code: 'SEAB', aliases: ['SEABANK'], shortName: 'SeABank', fullName: 'NH TMCP Đông Nam Á', popular: false },
    { bin: '970431', code: 'EIB', aliases: ['EXIMBANK'], shortName: 'Eximbank', fullName: 'NH TMCP Xuất Nhập Khẩu Việt Nam', popular: false },
    { bin: '970449', code: 'LPB', aliases: ['LPBANK', 'LIENVIETPOSTBANK', 'LVB'], shortName: 'LPBank', fullName: 'NH TMCP Lộc Phát Việt Nam', popular: false },
    { bin: '970428', code: 'NAB', aliases: ['NAMABANK'], shortName: 'Nam A Bank', fullName: 'NH TMCP Nam Á', popular: false },
    { bin: '970409', code: 'BAB', aliases: ['BACABANK'], shortName: 'Bac A Bank', fullName: 'NH TMCP Bắc Á', popular: false },
    { bin: '970425', code: 'ABB', aliases: ['ABBANK', 'ANBINH'], shortName: 'ABBank', fullName: 'NH TMCP An Bình', popular: false },
    { bin: '970412', code: 'PVCB', aliases: ['PVCOMBANK'], shortName: 'PVcomBank', fullName: 'NH TMCP Đại Chúng Việt Nam', popular: false },
    { bin: '970433', code: 'VIETBANK', aliases: ['VB'], shortName: 'VietBank', fullName: 'NH TMCP Việt Nam Thương Tín', popular: false },
    { bin: '970454', code: 'VCCB', aliases: ['BVBANK', 'BANVIET', 'VIETCAPITAL'], shortName: 'BVBank (Bản Việt)', fullName: 'NH TMCP Bản Việt', popular: false },
    { bin: '970419', code: 'NCB', aliases: ['QUOCDAN'], shortName: 'NCB', fullName: 'NH TMCP Quốc Dân', popular: false },
    { bin: '970452', code: 'KLB', aliases: ['KIENLONGBANK'], shortName: 'KienlongBank', fullName: 'NH TMCP Kiên Long', popular: false },
    { bin: '970427', code: 'VAB', aliases: ['VIETABANK'], shortName: 'VietABank', fullName: 'NH TMCP Việt Á', popular: false },
    { bin: '970429', code: 'SCB', aliases: ['SAIGONBANKSCB'], shortName: 'SCB', fullName: 'NH TMCP Sài Gòn', popular: false },
    { bin: '970400', code: 'SGICB', aliases: ['SAIGONBANK', 'SGB'], shortName: 'SaigonBank', fullName: 'NH TMCP Sài Gòn Công Thương', popular: false },
    { bin: '970438', code: 'BVB', aliases: ['BAOVIETBANK'], shortName: 'BaoVietBank', fullName: 'NH TMCP Bảo Việt', popular: false },
    { bin: '970430', code: 'PGB', aliases: ['PGBANK'], shortName: 'PGBank', fullName: 'NH TMCP Thịnh Vượng và Phát Triển', popular: false },
    { bin: '970408', code: 'GPB', aliases: ['GPBANK'], shortName: 'GPBank', fullName: 'NH TM TNHH MTV Dầu Khí Toàn Cầu', popular: false },
    { bin: '970414', code: 'OJB', aliases: ['OCEANBANK', 'MBV'], shortName: 'MBV (OceanBank)', fullName: 'NH TNHH MTV Việt Nam Hiện Đại', popular: false },
    { bin: '970444', code: 'CBB', aliases: ['CBBANK', 'VCBNEO'], shortName: 'VCBNeo (CBBank)', fullName: 'NH TM TNHH MTV Ngoại Thương Công Nghệ Số', popular: false },
    { bin: '970406', code: 'DOB', aliases: ['DONGABANK', 'VIKKI'], shortName: 'Vikki Bank (Đông Á)', fullName: 'NH Số Vikki / Đông Á', popular: false },
    { bin: '970446', code: 'COOPBANK', aliases: ['COOP'], shortName: 'Co-opBank', fullName: 'NH Hợp Tác Xã Việt Nam', popular: false },
    { bin: '970434', code: 'IVB', aliases: ['INDOVINA'], shortName: 'Indovina Bank', fullName: 'NH TNHH Indovina', popular: false },
    { bin: '970421', code: 'VRB', aliases: ['VIETNGA'], shortName: 'VRB', fullName: 'NH Liên Doanh Việt - Nga', popular: false },
    { bin: '970424', code: 'SHBVN', aliases: ['SHINHAN'], shortName: 'Shinhan Bank', fullName: 'NH TNHH MTV Shinhan Việt Nam', popular: false },
    { bin: '970457', code: 'WVN', aliases: ['WOORI'], shortName: 'Woori Bank', fullName: 'NH TNHH MTV Woori Việt Nam', popular: false },
    { bin: '970439', code: 'PBVN', aliases: ['PUBLICBANK'], shortName: 'Public Bank', fullName: 'NH TNHH MTV Public Việt Nam', popular: false },
    { bin: '458761', code: 'HSBC', aliases: [], shortName: 'HSBC', fullName: 'NH TNHH MTV HSBC Việt Nam', popular: false },
    { bin: '970410', code: 'SCVN', aliases: ['STANDARDCHARTERED'], shortName: 'Standard Chartered', fullName: 'NH Standard Chartered Việt Nam', popular: false },
    { bin: '970458', code: 'UOB', aliases: [], shortName: 'UOB', fullName: 'NH United Overseas Việt Nam', popular: false },
    { bin: '422589', code: 'CIMB', aliases: [], shortName: 'CIMB', fullName: 'NH TNHH MTV CIMB Việt Nam', popular: false },
    { bin: '546034', code: 'CAKE', aliases: ['CAKEBYVPBANK'], shortName: 'CAKE by VPBank', fullName: 'Ngân hàng số CAKE by VPBank', popular: false },
    { bin: '546035', code: 'UBANK', aliases: ['UBANKBYVPBANK'], shortName: 'Ubank by VPBank', fullName: 'Ngân hàng số Ubank by VPBank', popular: false },
    { bin: '963388', code: 'TIMO', aliases: ['TIMOBYBVBANK'], shortName: 'Timo by BVBank', fullName: 'Ngân hàng số Timo', popular: false },
    { bin: '971005', code: 'VTLMONEY', aliases: ['VIETTELMONEY', 'VIETTELPAY'], shortName: 'ViettelMoney', fullName: 'Hệ sinh thái tài chính số Viettel', popular: false },
    { bin: '971011', code: 'VNPTMONEY', aliases: ['VNPTPAY'], shortName: 'VNPT Money', fullName: 'Dịch vụ tài chính số VNPT', popular: false }
  ];

  function matchBankEntry(rawVal) {
    var v = String(rawVal || '').trim().toUpperCase();
    if (!v) return null;
    for (var i = 0; i < VIETQR_BANKS.length; i++) {
      var b = VIETQR_BANKS[i];
      if (b.bin === v || b.code === v || b.shortName.toUpperCase() === v) return b;
      if (b.aliases && b.aliases.indexOf(v) !== -1) return b;
    }
    return null;
  }

  var app = Vue.createApp({
    components: {
      'app-icon': AppIcon,
      'court-graphic': CourtGraphic,
      'item-graphic': ItemGraphic
    },
    data: function () {
      var today = localTodayStr();
      var startOfMonth = today.substring(0, 7) + '-01';
      return {
        token: '',
        user: null,
        publicInfo: { venue_name: 'Sân Trên Mây - CloudCourt', venue_phone: '', venue_address: '' },
        lang: localStorage.getItem(STORAGE_LANG_KEY) || 'vi',
        fontScale: localStorage.getItem(STORAGE_FONT_KEY) || 'normal',
        showLoginPass: false,
        loginForm: { username: '', password: '' },
        loginError: '',
        loginLoading: false,
        globalLoading: false,
        loadingText: 'Đang đồng bộ...',
        showTopProgress: false,
        syncing: false,
        pinging: false,
        dataVersion: '',
        lastSyncClock: '',
        _lastPingMs: 0,
        busyAction: '',
        _activeRequests: 0,
        _silentRequests: 0,
        _progressTimer: null,

        currentView: 'map',
        showNotifications: false,
        showUserMenu: false,
        showMobileMore: false,
        todayStr: today,
        cutoffDate: addDays(today, -395),
        nowMs: Date.now(),
        currentClock: '',
        audioEnabled: true,
        mutedBookings: {},

        // Local 13-month In-Memory Store (Chuyển trang & tra cứu 0ms)
        settings: {},
        courtsList: [],
        pricingList: [],
        inventoryList: [],
        lowStockItems: [],
        usersList: [],
        allBookings: [],
        allOrderItems: [],
        allTransactions: [],
        matchList: [],
        allCustomers: [],

        courtMap: {
          date: today,
          kpis: { playing_count: 0, empty_count: 0, total_sessions_today: 0, collected_today: 0 },
          courts: [],
          upcoming: [],
          unpaid: []
        },

        // Schedule
        scheduleMode: 'day',
        scheduleDate: today,
        scheduleCourtFilter: '',
        draggedBooking: null,
        dragOffsetMin: 0,
        dragOverCourtId: '',
        dragOverStartMin: -1,
        dragOverWeekDate: '',
        dragOverKey: '',
        dowOptions: [
          { value: 1, label: 'T2' }, { value: 2, label: 'T3' }, { value: 3, label: 'T4' },
          { value: 4, label: 'T5' }, { value: 5, label: 'T6' }, { value: 6, label: 'T7' },
          { value: 0, label: 'CN' }
        ],
        quickDurations: [
          { hours: 1, label: '1 giờ' },
          { hours: 1.5, label: '1 giờ 30' },
          { hours: 2, label: '2 giờ' },
          { hours: 3, label: '3 giờ' }
        ],

        // Matchmaking
        selectedMatch: null,
        matchModal: {
          open: false,
          form: { court_id: '', play_date: today, start_time: '18:00', end_time: '20:00', skill_level: 'Mọi trình độ', needed_players: 4, fee_per_player: 0 }
        },
        participantModal: { match_id: '', name: '', phone: '' },

        // POS & Inventory
        posCart: [],
        posCustomerName: '',
        posPayMethod: 'CASH',
        importModal: { open: false, item_id: '', item_name: '', qty: 20, unit_cost: 0, record_expense: true, payment_method: 'CASH' },
        itemModal: { open: false, form: {} },

        // Customers & Slide-over Drawer
        customerSearch: '',
        customerGroupFilter: 'ALL',
        customerDebtOnly: false,
        customerPage: 1,
        customerModal: { open: false, data: null, debtPopup: false, payAmount: 0, payMethod: 'CASH' },
        customerEditModal: { open: false, form: { customer_id: '', customer_name: '', phone: '', customer_group: 'WALK_IN', note: '' } },

        // Finance (OWNER)
        financeTab: 'income',
        financePage: 1,
        financeFilter: { startDate: startOfMonth, endDate: today },
        remoteFinanceData: null,
        expenseModal: { open: false, form: { amount: 0, category: 'MAINTENANCE', payment_method: 'CASH', tx_date: today, recipient: '', description: '' } },

        // Reports (OWNER)
        reportFilter: { startDate: startOfMonth, endDate: today, sportType: 'ALL' },
        remoteReportData: null,
        chartColors: ['#0f6e56', '#1d6fa5', '#d97706', '#dc2626', '#7c3aed', '#0891b2'],
        heatmapModal: { open: false, title: '', items: [] },

        // Settings (OWNER)
        settingsTab: 'venue',
        settingsForm: {},
        bankCatalog: VIETQR_BANKS,
        bankPicker: { open: false, query: '' },
        courtModal: { open: false, form: {} },
        pricingModal: { open: false, form: {} },
        userModal: { open: false, form: {} },
        resetPwdModal: { open: false, user_id: '', username: '', new_password: '' },
        myPwdModal: { open: false, old_password: '', new_password: '' },

        // Unified Booking Modal & Detail Modal
        bookingModal: {
          open: false,
          mode: 'single', // single | recurring
          editBookingId: '',
          form: {
            play_date: today, start_time: nextHalfHourStr(), end_time: '', court_id: '',
            customer_name: '', customer_phone: '', deposit_amount: 0, deposit_method: 'CASH',
            discount_amount: 0, custom_price: '', note: '', check_in_now: false,
            open_matchmaking: false, match_skill_level: 'Mọi trình độ', match_needed_players: 4, match_fee_per_player: 0
          },
          recurring: {
            days_of_week: [2, 4],
            num_weeks: 12
          },
          suggestions: [],
          previewFee: 0,
          feeBreakdown: []
        },
        detailModal: {
          open: false,
          tab: 'summary', // summary | items | checkout
          data: null,
          addItems: {},
          splitCount: 4,
          payAmount: 0,
          method: 'CASH',
          cashGiven: 0,
          completeCourt: true
        },

        // Global utils
        qrZoomModal: { open: false, url: '', amount: 0, label: '' },
        cmdModal: { open: false, query: '' },
        confirmModal: { open: false, title: '', message: '', confirmText: 'Xác nhận', onConfirm: null },
        toasts: [],
        receiptData: null,

        activeGuideSection: 'quickstart',
        guideSections: [
          {
            id: 'quickstart',
            title: 'Bắt đầu nhanh & Sơ đồ sân',
            points: [
              '<strong>Sân trống:</strong> Chạm trực tiếp vào mặt sân có dấu <strong>+</strong> hoặc bấm <strong>+ Đặt sân</strong> để giữ sân tức thì.',
              '<strong>Sắp có khách:</strong> Khi khách sắp tới giờ chơi, thẻ sân tự hiện nút vàng <strong>Nhận sân</strong> ngay trên mặt sân để vào giờ 1 chạm.',
              '<strong>Đang chơi &amp; Quá giờ:</strong> Mặt sân hiển thị vợt cầu lông / pickleball, đếm ngược thời gian thực; chuyển vàng khi sắp hết giờ và nháy đỏ kèm chuông báo khi quá giờ.'
            ]
          },
          {
            id: 'booking',
            title: 'Đặt sân & Khách cố định',
            points: [
              'Cửa sổ <strong>Đặt sân</strong> gộp cả <strong>Một buổi</strong> và <strong>Cố định hàng tuần</strong>. Tích <em>Mở ghép kèo</em> nếu nhóm cần tuyển thêm người.',
              'Ở tab <strong>Cố định hàng tuần</strong>, chọn Thứ và số tuần (4 – 24 tuần): hệ thống tự giảm % khách cố định và <strong>tự bỏ qua các ngày đã có người đặt</strong> ngay trên màn hình.',
              'Trên <strong>Lịch đặt sân</strong>, chạm vào ô trống bất kỳ để đặt đúng khung giờ đó, hoặc <strong>kéo - thả thẻ</strong> để đổi giờ / đổi sân.'
            ]
          },
          {
            id: 'checkout',
            title: 'Thu tiền, Nước & Công nợ',
            points: [
              'Bấm <strong>Thu tiền</strong>: chọn tiền mặt hoặc chuyển khoản (tự tạo mã VietQR đúng số tiền). Dùng nút <strong>Chia cho − / +</strong> để báo nhanh số tiền mỗi người.',
              'Bấm <strong>Nước, thuê đồ</strong> trong chi tiết sân để cộng món vào hóa đơn sân, hoặc bán thẳng cho khách vãng lai ở menu <strong>Nước, thuê đồ</strong>. Hàng bán tự trừ kho ngay.',
              'Nếu khách trả thiếu, phần còn lại tự ghi vào công nợ khách hàng. Khi thu nợ trong mục <strong>Khách hàng</strong>, tiền tự động gạch từ buổi nợ cũ nhất trước (FIFO).'
            ]
          },
          {
            id: 'data',
            title: 'Tốc độ 13 tháng & Dữ liệu Sheets',
            points: [
              'App giữ sẵn lịch và giao dịch <strong>13 tháng gần nhất</strong> trên bộ nhớ màn hình nên chuyển trang, tìm <strong>Ctrl+K</strong> và lọc báo cáo mượt tức thì.',
              'Dữ liệu cũ hơn vẫn nằm an toàn vĩnh viễn trong Google Sheets. Chủ sân có thể chèn thêm cột ghi chú riêng vào Sheets mà không làm lỗi ứng dụng.'
            ]
          }
        ]
      };
    },
    computed: {
      venueNameParts: function () {
        var raw = String((this.settings && this.settings.venue_name) || 'Sân Trên Mây - CloudCourt').trim();
        var parts = raw.split(/\s+[-–—|]\s+/);
        if (parts.length >= 2) {
          return {
            primary: parts[0].trim(),
            secondary: parts.slice(1).join(' · ').trim()
          };
        }
        return { primary: raw, secondary: '' };
      },
      visibleNavItems: function () {
        var isOwner = this.user && this.user.role === 'OWNER';
        var all = [
          { id: 'map', labelKey: 'navMap', icon: 'layout-grid', badgeBg: 'bg-emerald-100 text-emerald-700', ownerOnly: false },
          { id: 'schedule', labelKey: 'navSchedule', icon: 'calendar', badgeBg: 'bg-sky-100 text-sky-700', ownerOnly: false },
          { id: 'matchmaking', labelKey: 'navMatchmaking', icon: 'users', badgeBg: 'bg-amber-100 text-amber-700', ownerOnly: false },
          { id: 'pos', labelKey: 'navPos', icon: 'coffee', badgeBg: 'bg-cyan-100 text-cyan-700', ownerOnly: false },
          { id: 'customers', labelKey: 'navCustomers', icon: 'user-check', badgeBg: 'bg-violet-100 text-violet-700', ownerOnly: false },
          { id: 'finance', labelKey: 'navFinance', icon: 'wallet', badgeBg: 'bg-amber-100 text-amber-700', ownerOnly: true },
          { id: 'reports', labelKey: 'navReports', icon: 'bar-chart-3', badgeBg: 'bg-rose-100 text-rose-700', ownerOnly: true },
          { id: 'settings', labelKey: 'navSettings', icon: 'settings', badgeBg: 'bg-slate-100 text-slate-700', ownerOnly: true },
          { id: 'guide', labelKey: 'navGuide', icon: 'help-circle', badgeBg: 'bg-pink-100 text-pink-700', ownerOnly: false }
        ];
        return all.filter(function (i) { return !i.ownerOnly || isOwner; });
      },
      activeCourts: function () {
        return this.courtsList.filter(function (c) { return c.is_active; });
      },
      popularBanks: function () {
        return this.bankCatalog.filter(function (b) { return b.popular; });
      },
      selectedBankInfo: function () {
        return matchBankEntry(this.settingsForm.bank_bin);
      },
      filteredBankCatalog: function () {
        var q = String(this.bankPicker.query || '').trim().toLowerCase();
        if (!q) return this.bankCatalog;
        return this.bankCatalog.filter(function (b) {
          var hay = (b.bin + ' ' + b.code + ' ' + b.shortName + ' ' + b.fullName + ' ' + (b.aliases || []).join(' ')).toLowerCase();
          return hay.indexOf(q) !== -1;
        });
      },
      activeInventory: function () {
        return this.inventoryList.filter(function (i) { return i.is_active; });
      },
      openMatchCount: function () {
        return this.matchList.filter(function (m) { return m.status === 'OPEN' && m.remaining_slots > 0; }).length;
      },
      overdueCourtsList: function () {
        var self = this;
        var out = [];
        for (var i = 0; i < this.courtMap.courts.length; i++) {
          var ct = this.courtMap.courts[i];
          if (ct.active_booking && self.isCourtOverdue(ct.active_booking)) {
            out.push({
              booking_id: ct.active_booking.booking_id,
              court_name: ct.court_name,
              customer_name: ct.active_booking.customer_name,
              end_time: ct.active_booking.end_time
            });
          }
        }
        return out;
      },
      totalAlertCount: function () {
        return this.overdueCourtsList.length + this.lowStockItems.length;
      },
      totalUnpaidAmount: function () {
        var s = 0;
        for (var i = 0; i < this.courtMap.unpaid.length; i++) {
          s += Number(this.courtMap.unpaid[i].debt_amount || 0);
        }
        return s;
      },
      todayDisplay: function () {
        var d = new Date(this.nowMs);
        var days = ['Chủ nhật', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
        var dayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
        return dayNames[d.getDay()] + ', ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
      },
      timelineSlots: function () {
        var startM = timeToMin(this.settings.open_time || '05:00');
        var endM = timeToMin(this.settings.close_time || '23:00');
        var slots = [];
        for (var m = startM; m < endM; m += 30) {
          slots.push(minToTime(m));
        }
        return slots;
      },
      timelineNowTopPx: function () {
        var startM = timeToMin(this.settings.open_time || '05:00');
        var endM = timeToMin(this.settings.close_time || '23:00');
        var d = new Date(this.nowMs);
        var nowM = d.getHours() * 60 + d.getMinutes();
        if (nowM < startM || nowM > endM) return null;
        return ((nowM - startM) / 30) * 40;
      },
      weekDaysList: function () {
        var labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        var d0 = parseDateMidday(this.scheduleDate);
        var dow0 = d0.getDay();
        var mondayOffset = dow0 === 0 ? -6 : (1 - dow0);
        var mondayStr = addDays(this.scheduleDate, mondayOffset);
        var list = [];
        for (var i = 0; i < 7; i++) {
          var dt = addDays(mondayStr, i);
          var dow = parseDateMidday(dt).getDay();
          list.push({ date: dt, label: labels[dow] });
        }
        return list;
      },
      posCartTotal: function () {
        var sum = 0;
        for (var i = 0; i < this.posCart.length; i++) {
          sum += this.posCart[i].sell_price * this.posCart[i].qty;
        }
        return sum;
      },
      currentModalDurationHours: function () {
        var diff = timeToMin(this.bookingModal.form.end_time) - timeToMin(this.bookingModal.form.start_time);
        return Math.round((diff / 60) * 100) / 100;
      },
      localModalAvailability: function () {
        var f = this.bookingModal.form;
        var excludeId = this.bookingModal.editBookingId || '';
        var self = this;
        return this.activeCourts.map(function (c) {
          var conflict = null;
          if (f.play_date && f.start_time && f.end_time && timeToMin(f.end_time) > timeToMin(f.start_time)) {
            conflict = self.findLocalConflict(c.court_id, f.play_date, f.start_time, f.end_time, excludeId);
          }
          return {
            court_id: c.court_id,
            court_name: c.court_name,
            sport_type: c.sport_type,
            available: !conflict,
            short_conflict: conflict ? ('Bận ' + conflict.start_time + '–' + conflict.end_time) : 'Trống'
          };
        });
      },
      liveRecurringPlan: function () {
        var f = this.bookingModal.form;
        var rec = this.bookingModal.recurring;
        var fixedPct = Number(this.settings.fixed_discount_pct || 10);
        var out = { validDates: [], skippedDates: [], totalFee: 0, fixedDiscountPct: fixedPct, skippedShortList: '' };
        if (this.bookingModal.mode !== 'recurring') return out;
        if (!f.court_id || !f.play_date || !f.start_time || !f.end_time || timeToMin(f.end_time) <= timeToMin(f.start_time)) return out;
        if (!rec.days_of_week || rec.days_of_week.length === 0) return out;

        var court = this.courtsList.find(function (c) { return c.court_id === f.court_id; });
        var sport = court ? court.sport_type : 'BADMINTON';
        var totalDays = Math.max(1, Number(rec.num_weeks || 4)) * 7;

        for (var offset = 0; offset < totalDays; offset++) {
          var cand = addDays(f.play_date, offset);
          var dow = parseDateMidday(cand).getDay();
          if (rec.days_of_week.indexOf(dow) === -1) continue;
          var conflict = this.findLocalConflict(f.court_id, cand, f.start_time, f.end_time, '');
          if (conflict) {
            out.skippedDates.push({ date: cand, customer: conflict.customer_name });
          } else {
            var feeInfo = this.computeLocalCourtFee(sport, cand, f.start_time, f.end_time, 'FIXED', f.custom_price);
            out.validDates.push({ date: cand, fee: feeInfo.court_fee });
            out.totalFee += feeInfo.court_fee;
          }
        }
        out.skippedShortList = out.skippedDates.slice(0, 5).map(function (s) {
          var p = s.date.split('-');
          return p[2] + '/' + p[1];
        }).join(', ') + (out.skippedDates.length > 5 ? '...' : '');
        return out;
      },
      detailDraftSubtotal: function () {
        var sum = 0;
        var map = this.detailModal.addItems || {};
        for (var i = 0; i < this.inventoryList.length; i++) {
          var it = this.inventoryList[i];
          var q = Number(map[it.item_id] || 0);
          if (q > 0) sum += q * Number(it.sell_price || 0);
        }
        return sum;
      },
      filteredCustomers: function () {
        var q = String(this.customerSearch || '').trim().toLowerCase();
        var grp = this.customerGroupFilter;
        var debtOnly = this.customerDebtOnly;
        return this.allCustomers.filter(function (c) {
          if (debtOnly && Number(c.total_debt || 0) <= 0) return false;
          if (grp && grp !== 'ALL' && c.customer_group !== grp) return false;
          if (q) {
            var hay = (String(c.customer_name || '') + ' ' + String(c.phone || '')).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });
      },
      totalCustomersDebt: function () {
        var sum = 0;
        for (var i = 0; i < this.allCustomers.length; i++) {
          sum += Number(this.allCustomers[i].total_debt || 0);
        }
        return sum;
      },
      customerTotalPages: function () {
        return Math.max(1, Math.ceil(this.filteredCustomers.length / 12));
      },
      paginatedCustomers: function () {
        var p = Math.min(this.customerPage, this.customerTotalPages);
        var start = (p - 1) * 12;
        return this.filteredCustomers.slice(start, start + 12);
      },
      customerUpcomingBookings: function () {
        if (!this.customerModal.data) return [];
        var today = this.todayStr;
        return (this.customerModal.data.history || []).filter(function (h) {
          return h.status === 'BOOKED' && h.play_date >= today;
        }).sort(function (a, b) {
          return a.play_date !== b.play_date ? (a.play_date < b.play_date ? -1 : 1) : (timeToMin(a.start_time) - timeToMin(b.start_time));
        });
      },
      customerPastBookings: function () {
        if (!this.customerModal.data) return [];
        var today = this.todayStr;
        return (this.customerModal.data.history || []).filter(function (h) {
          return !(h.status === 'BOOKED' && h.play_date >= today);
        });
      },
      computedFinance: function () {
        if (this.remoteFinanceData) return this.remoteFinanceData;
        var start = this.financeFilter.startDate || '0000-01-01';
        var end = this.financeFilter.endDate || '9999-12-31';
        var incomes = [];
        var expenses = [];
        var totalIn = 0, totalEx = 0, transIn = 0, cashIn = 0;
        for (var i = 0; i < this.allTransactions.length; i++) {
          var tx = this.allTransactions[i];
          if (tx.tx_date < start || tx.tx_date > end) continue;
          var amt = Number(tx.amount || 0);
          if (String(tx.tx_type).toUpperCase() === 'INCOME') {
            totalIn += amt;
            if (String(tx.payment_method).toUpperCase() === 'TRANSFER') transIn += amt;
            else cashIn += amt;
            incomes.push(tx);
          } else {
            totalEx += amt;
            expenses.push(tx);
          }
        }
        var sortDesc = function (a, b) {
          return a.tx_datetime > b.tx_datetime ? -1 : (a.tx_datetime < b.tx_datetime ? 1 : 0);
        };
        incomes.sort(sortDesc);
        expenses.sort(sortDesc);
        return {
          summary: {
            total_income: Math.round(totalIn),
            total_expense: Math.round(totalEx),
            net_balance: Math.round(totalIn - totalEx),
            transfer_income: Math.round(transIn),
            cash_income: Math.round(cashIn)
          },
          incomes: incomes,
          expenses: expenses
        };
      },
      financeTotalPages: function () {
        var list = this.financeTab === 'income' ? this.computedFinance.incomes : this.computedFinance.expenses;
        return Math.max(1, Math.ceil(list.length / 15));
      },
      paginatedFinanceRows: function () {
        var list = this.financeTab === 'income' ? this.computedFinance.incomes : this.computedFinance.expenses;
        var p = Math.min(this.financePage, this.financeTotalPages);
        return list.slice((p - 1) * 15, p * 15);
      },
      reportData: function () {
        if (this.remoteReportData) return this.remoteReportData;
        return this.computeLocalReports();
      },
      cmdResults: function () {
        var q = String(this.cmdModal.query || '').trim().toLowerCase();
        var customers = this.allCustomers.filter(function (c) {
          if (!q) return true;
          return (String(c.customer_name || '') + ' ' + String(c.phone || '')).toLowerCase().indexOf(q) !== -1;
        }).slice(0, 6);

        var today = this.todayStr;
        var self = this;
        var bookings = this.allBookings.filter(function (b) {
          if (b.status !== 'BOOKED' && b.status !== 'PLAYING') return false;
          if (b.play_date < today && b.status !== 'PLAYING') return false;
          if (!q) return b.play_date === today;
          var hay = (String(b.customer_name || '') + ' ' + String(b.customer_phone || '') + ' ' + self.getCourtName(b.court_id)).toLowerCase();
          return hay.indexOf(q) !== -1;
        }).sort(function (a, b) {
          if (a.play_date !== b.play_date) return a.play_date < b.play_date ? -1 : 1;
          return timeToMin(a.start_time) - timeToMin(b.start_time);
        }).slice(0, 8);

        return { customers: customers, bookings: bookings };
      }
    },
    mounted: function () {
      var self = this;
      this.applyFontScaleDom();
      this.updateClock();
      setInterval(function () {
        self.nowMs = Date.now();
        self.updateClock();
        self.checkOverdueBell();
      }, 1000);

      window.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
          if (self.user) {
            e.preventDefault();
            self.openCommandPalette();
          }
        } else if (e.key === 'Escape') {
          self.bankPicker.open = false;
          self.qrZoomModal.open = false;
          self.cmdModal.open = false;
          self.showNotifications = false;
          self.showUserMenu = false;
          self.showMobileMore = false;
        }
      });

      this.callGas('getPublicInfo', {}, true).then(function (info) {
        if (info) self.publicInfo = info;
      }).catch(function () {});

      var savedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
      if (savedToken) {
        this.token = savedToken;
        this.loadBootstrap();
      }

      // Cơ chế Data Version Heartbeat: kiểm tra phiên bản dữ liệu mỗi 12s (0 lượt đọc Sheets nếu chưa đổi)
      setInterval(function () {
        if (self.user && !document.hidden) {
          self.checkRemoteVersion(false);
        }
      }, 12000);

      // Đồng bộ tức thì ngay khi người dùng quay lại tab hoặc mở sáng màn hình điện thoại
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && self.user) {
          self.checkRemoteVersion(true);
        }
      });
      window.addEventListener('focus', function () {
        if (self.user) {
          self.checkRemoteVersion(false);
        }
      });
    },
    methods: {
      t: function (key) {
        var dict = I18N[this.lang] || I18N.vi;
        return dict[key] || I18N.vi[key] || key;
      },
      setLang: function (lg) {
        if (!this.user || this.user.role !== 'OWNER') return;
        this.lang = lg === 'en' ? 'en' : 'vi';
        localStorage.setItem(STORAGE_LANG_KEY, this.lang);
      },
      setFontScale: function (sc) {
        this.fontScale = sc;
        localStorage.setItem(STORAGE_FONT_KEY, sc);
        this.applyFontScaleDom();
      },
      applyFontScaleDom: function () {
        if (this.fontScale === 'normal') {
          document.documentElement.removeAttribute('data-font-scale');
        } else {
          document.documentElement.setAttribute('data-font-scale', this.fontScale);
        }
      },
      formatVnd: function (num) {
        var n = Math.round(Number(num || 0));
        return n.toLocaleString('vi-VN') + ' đ';
      },
      formatCompactVnd: function (num) {
        var n = Math.round(Number(num || 0));
        if (Math.abs(n) >= 1000000) {
          return (Math.round((n / 1000000) * 10) / 10).toString().replace('.', ',') + ' tr';
        }
        if (Math.abs(n) >= 1000) {
          return Math.round(n / 1000).toLocaleString('vi-VN') + 'k';
        }
        return n + ' đ';
      },
      formatShortDate: function (dateStr) {
        if (!dateStr) return '';
        var p = String(dateStr).split('-');
        return p.length === 3 ? (p[2] + '/' + p[1]) : dateStr;
      },
      formatMatchDateLabel: function (dateStr) {
        if (!dateStr) return '';
        if (dateStr === this.todayStr) return 'Hôm nay';
        var names = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
        var dow = parseDateMidday(dateStr).getDay();
        return names[dow] + ' ' + this.formatShortDate(dateStr);
      },
      formatCustomerGroup: function (grp) {
        if (grp === 'CLUB') return 'Câu lạc bộ';
        if (grp === 'REGULAR') return 'Khách quen';
        return 'Vãng lai';
      },
      isWeekendDate: function (dateStr) {
        var dow = parseDateMidday(dateStr).getDay();
        return dow === 0 || dow === 6;
      },
      getInitials: function (name) {
        var clean = String(name || '').replace(/\(.*?\)/g, '').trim();
        if (!clean) return 'KH';
        var words = clean.split(/\s+/).filter(Boolean);
        var skip = { 'anh': true, 'chị': true, 'chi': true, 'chú': true, 'cô': true, 'bác': true };
        var filtered = words.filter(function (w) { return !skip[w.toLowerCase()]; });
        var target = filtered.length > 0 ? filtered : words;
        if (target.length === 1) return target[0].substring(0, 2).toUpperCase();
        return (target[0].charAt(0) + target[target.length - 1].charAt(0)).toUpperCase();
      },
      getAvatarClass: function (name) {
        var s = String(name || 'A');
        var hash = 0;
        for (var i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
        return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
      },
      toast: function (text, type) {
        var id = Date.now() + Math.random();
        this.toasts.push({ id: id, text: text, type: type || 'success' });
        var self = this;
        setTimeout(function () {
          self.toasts = self.toasts.filter(function (x) { return x.id !== id; });
        }, 3200);
      },
      askConfirm: function (title, message, onConfirm, confirmText) {
        this.confirmModal = {
          open: true,
          title: title,
          message: message,
          confirmText: confirmText || 'Xác nhận',
          onConfirm: onConfirm
        };
      },
      runConfirmAction: function () {
        var fn = this.confirmModal.onConfirm;
        this.confirmModal.open = false;
        if (typeof fn === 'function') fn();
      },
      callGas: function (action, payload, silent) {
        var self = this;
        var isUltraSilent = silent === 'heartbeat';
        if (!silent) {
          this._activeRequests = (this._activeRequests || 0) + 1;
          this.loadingText = LOADING_LABELS[action] || 'Đang lưu...';
          this.globalLoading = true;
        } else if (!isUltraSilent) {
          this._silentRequests = (this._silentRequests || 0) + 1;
          if (!this._progressTimer && !this.showTopProgress) {
            this._progressTimer = setTimeout(function () {
              self._progressTimer = null;
              if (self._silentRequests > 0) self.showTopProgress = true;
            }, 180);
          }
        }
        var doneLoading = function () {
          if (!silent) {
            self._activeRequests = Math.max(0, (self._activeRequests || 0) - 1);
            if (self._activeRequests === 0) self.globalLoading = false;
          } else if (!isUltraSilent) {
            self._silentRequests = Math.max(0, (self._silentRequests || 0) - 1);
            if (self._silentRequests === 0) {
              self.showTopProgress = false;
              if (self._progressTimer) {
                clearTimeout(self._progressTimer);
                self._progressTimer = null;
              }
            }
          }
        };
        return new Promise(function (resolve, reject) {
          var handleSuccess = function (res) {
            doneLoading();
            if (res && res.ok) {
              if (res.data && res.data.sync) {
                self.applyBootstrapData(res.data.sync);
              }
              resolve(res.data);
            } else {
              var errMsg = (res && res.error) ? res.error : 'Có lỗi xảy ra.';
              if (res && res.code === 'UNAUTHORIZED') {
                self.clearSession();
                self.toast(errMsg, 'error');
              }
              reject(new Error(errMsg));
            }
          };
          var handleError = function (err) {
            doneLoading();
            reject(err instanceof Error ? err : new Error(String(err && err.message ? err.message : err)));
          };

          var remoteApiUrl = (typeof window !== 'undefined' && window.__CLOUDCOURT_API_URL__)
            ? String(window.__CLOUDCOURT_API_URL__).trim()
            : '';
          if (remoteApiUrl) {
            fetch(remoteApiUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action: action, payload: payload || {}, token: self.token || '' }),
              redirect: 'follow'
            })
              .then(function (resp) {
                if (!resp.ok) {
                  throw new Error('Máy chủ API phản hồi lỗi HTTP ' + resp.status + '.');
                }
                return resp.text();
              })
              .then(function (text) {
                var parsed;
                try {
                  parsed = JSON.parse(text);
                } catch (parseErr) {
                  throw new Error('Phản hồi từ Google Apps Script không phải JSON hợp lệ (kiểm tra lại URL /exec và quyền triển khai "Bất kỳ ai").');
                }
                handleSuccess(parsed);
              })
              .catch(function (err) {
                var msg = err && err.message ? err.message : String(err);
                if (msg === 'Failed to fetch') {
                  msg = 'Không kết nối được máy chủ Google Sheets. Vui lòng kiểm tra mạng hoặc URL API trong config.js.';
                }
                handleError(new Error(msg));
              });
            return;
          }

          if (typeof google === 'undefined' || !google.script || !google.script.run) {
            doneLoading();
            reject(new Error('Không tìm thấy môi trường google.script.run (hãy mở từ URL WebApp Google Apps Script hoặc cấu hình window.__CLOUDCOURT_API_URL__ trong config.js).'));
            return;
          }
          google.script.run
            .withSuccessHandler(handleSuccess)
            .withFailureHandler(handleError)
            .apiDispatcher(action, payload || {}, self.token);
        });
      },
      applyBootstrapData: function (data) {
        if (!data) return;
        this.user = data.user || this.user;
        if (data.dataVersion) this.dataVersion = data.dataVersion;
        var nowD = new Date();
        this.lastSyncClock = pad2(nowD.getHours()) + ':' + pad2(nowD.getMinutes()) + ':' + pad2(nowD.getSeconds());
        this.todayStr = data.today || this.todayStr;
        this.cutoffDate = data.cutoffDate || this.cutoffDate;
        if (data.settings && Object.keys(data.settings).length > 0) {
          this.settings = data.settings;
          this.settingsForm = Object.assign({}, this.settings);
        }
        this.courtsList = data.courts || [];
        this.pricingList = data.pricing || [];
        this.inventoryList = data.inventory || [];
        this.lowStockItems = data.lowStockItems || [];
        this.allBookings = data.bookings || [];
        this.allOrderItems = data.orderItems || [];
        this.allTransactions = data.transactions || [];
        this.matchList = data.matchmaking || [];
        this.allCustomers = data.customers || [];
        if (data.courtMap) {
          this.courtMap = data.courtMap;
        } else {
          this.rebuildLocalCourtMap();
        }
        // Tự động làm mới dữ liệu trong các popup đang mở nếu thiết bị khác vừa cập nhật
        var self = this;
        if (this.detailModal.open && this.detailModal.data && this.detailModal.data.booking) {
          var freshDetail = this.buildLocalBookingDetail(this.detailModal.data.booking.booking_id);
          if (freshDetail) {
            this.detailModal.data = freshDetail;
            if (this.detailModal.tab === 'summary') {
              this.detailModal.payAmount = freshDetail.remaining_amount;
            }
          }
        }
        if (this.selectedMatch) {
          var freshMatch = this.matchList.find(function (m) { return m.match_id === self.selectedMatch.match_id; });
          if (freshMatch) this.selectedMatch = freshMatch;
        }
        if (this.bookingModal.open && this.bookingModal.mode === 'single' && !this.bookingModal.editBookingId) {
          var curCourtId = this.bookingModal.form.court_id;
          if (curCourtId) {
            var av = this.localModalAvailability.find(function (x) { return x.court_id === curCourtId; });
            if (av && !av.available) {
              var freeOne = this.localModalAvailability.find(function (x) { return x.available; });
              this.bookingModal.form.court_id = freeOne ? freeOne.court_id : '';
              this.refreshModalFee();
              this.toast('Sân vừa được máy khác đặt, đã chuyển sang sân trống tiếp theo.', 'warning');
            }
          }
        }
        if (this.currentView === 'reports' && this.user && this.user.role === 'OWNER') {
          this.$nextTick(function () { self.renderReportCharts(); });
        }
      },
      checkRemoteVersion: function (bypassThrottle) {
        var self = this;
        if (!this.user || this.syncing || this.pinging || this.busyAction || this.globalLoading) return;
        var now = Date.now();
        if (!bypassThrottle && now - (this._lastPingMs || 0) < 3500) return;
        this._lastPingMs = now;
        this.pinging = true;
        this.callGas('pingSync', { version: this.dataVersion, today: this.todayStr }, 'heartbeat')
          .then(function (res) {
            self.pinging = false;
            var d = new Date();
            self.lastSyncClock = pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
            if (res && res.changed && res.sync) {
              self.applyBootstrapData(res.sync);
            } else if (res && res.dataVersion) {
              self.dataVersion = res.dataVersion;
            }
          })
          .catch(function () {
            self.pinging = false;
          });
      },
      rebuildLocalCourtMap: function () {
        var targetDate = this.todayStr;
        var d = new Date(this.nowMs);
        var nowMin = d.getHours() * 60 + d.getMinutes();
        var closeTimeStr = this.settings.close_time || '23:00';
        var activeByCourt = {};
        var upcoming = [];
        var unpaid = [];
        var totalToday = 0;
        var playingCount = 0;
        var self = this;

        for (var i = 0; i < this.allBookings.length; i++) {
          var b = this.allBookings[i];
          if (b.status === 'CANCELLED') continue;
          if (b.play_date === targetDate) {
            totalToday++;
            if (b.status === 'PLAYING') {
              activeByCourt[b.court_id] = b;
              playingCount++;
            } else if (b.status === 'BOOKED') {
              var uCopy = Object.assign({}, b, { court_name: self.getCourtName(b.court_id) });
              upcoming.push(uCopy);
            }
          }
          if ((b.status === 'PLAYING' || b.status === 'COMPLETED') && Number(b.debt_amount || 0) > 0) {
            unpaid.push(Object.assign({}, b, { court_name: self.getCourtName(b.court_id) }));
          }
        }
        upcoming.sort(function (a, b) { return timeToMin(a.start_time) - timeToMin(b.start_time); });
        unpaid.sort(function (a, b) {
          if (a.play_date !== b.play_date) return a.play_date > b.play_date ? -1 : 1;
          return timeToMin(b.start_time) - timeToMin(a.start_time);
        });

        var collectedToday = 0;
        for (var t = 0; t < this.allTransactions.length; t++) {
          var tx = this.allTransactions[t];
          if (tx.tx_date === targetDate && String(tx.tx_type).toUpperCase() === 'INCOME') {
            collectedToday += Number(tx.amount || 0);
          }
        }

        var cards = this.activeCourts.map(function (ct) {
          var activeBk = activeByCourt[ct.court_id] || null;
          var courtUps = upcoming.filter(function (u) { return u.court_id === ct.court_id; });
          var nextBk = null;
          for (var k = 0; k < courtUps.length; k++) {
            if (activeBk) {
              if (timeToMin(courtUps[k].start_time) >= timeToMin(activeBk.end_time)) { nextBk = courtUps[k]; break; }
            } else if (timeToMin(courtUps[k].end_time) > nowMin) {
              nextBk = courtUps[k]; break;
            }
          }
          var soonBk = null;
          var freeUntil = closeTimeStr;
          if (!activeBk && nextBk) {
            var diff = timeToMin(nextBk.start_time) - nowMin;
            if (diff <= 30 && diff >= -45) soonBk = nextBk;
            freeUntil = nextBk.start_time;
          }
          return {
            court_id: ct.court_id,
            court_name: ct.court_name,
            sport_type: ct.sport_type,
            note: ct.note,
            active_booking: activeBk,
            soon_booking: soonBk,
            next_start_time: nextBk ? nextBk.start_time : '',
            free_until: freeUntil
          };
        });

        this.courtMap = {
          date: targetDate,
          kpis: {
            playing_count: playingCount,
            empty_count: Math.max(0, this.activeCourts.length - playingCount),
            total_sessions_today: totalToday,
            collected_today: this.user && this.user.role === 'OWNER' ? Math.round(collectedToday) : this.courtMap.kpis.collected_today
          },
          courts: cards,
          upcoming: upcoming,
          unpaid: unpaid
        };
      },
      manualSync: function (silent) {
        var self = this;
        if (this.syncing) return;
        this.syncing = true;
        this.callGas('getBootstrap', {}, true).then(function (data) {
          self.syncing = false;
          self.applyBootstrapData(data);
          if (!silent) self.toast('Đã đồng bộ dữ liệu mới nhất.');
        }).catch(function (err) {
          self.syncing = false;
          if (!silent) self.toast(err.message, 'error');
        });
      },
      updateClock: function () {
        var d = new Date(this.nowMs);
        this.currentClock = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
        this.todayStr = localTodayStr();
      },
      openQrZoom: function (url, amount, label) {
        if (!url) return;
        this.qrZoomModal = { open: true, url: url, amount: Number(amount || 0), label: label || 'Quét mã VietQR' };
      },
      getBankShortLabel: function (binOrCode) {
        var matched = matchBankEntry(binOrCode);
        return matched ? matched.shortName : String(binOrCode || '');
      },
      toggleBankDropdown: function () {
        var self = this;
        this.bankPicker.open = !this.bankPicker.open;
        if (this.bankPicker.open) {
          this.bankPicker.query = '';
          this.$nextTick(function () {
            if (self.$refs.bankSearchInput) self.$refs.bankSearchInput.focus();
          });
        }
      },
      isBankSelected: function (bk) {
        var cur = matchBankEntry(this.settingsForm.bank_bin);
        return cur ? cur.bin === bk.bin : String(this.settingsForm.bank_bin || '').trim() === bk.bin;
      },
      selectBankOption: function (bk) {
        this.settingsForm.bank_bin = bk.bin;
        this.bankPicker.open = false;
        this.bankPicker.query = '';
      },
      buildQrUrl: function (amount, note) {
        var bin = String(this.settings.bank_bin || '970436').trim();
        var acc = String(this.settings.bank_account_no || '').trim();
        var accName = String(this.settings.bank_account_name || '').trim();
        if (!bin || !acc) return '';
        return 'https://img.vietqr.io/image/' +
          encodeURIComponent(bin) + '-' + encodeURIComponent(acc) +
          '-compact2.png?amount=' + Math.max(0, Math.round(Number(amount || 0))) +
          '&addInfo=' + encodeURIComponent(String(note || 'Thanh toan san')) +
          '&accountName=' + encodeURIComponent(accName);
      },
      buildPreviewSettingsQr: function () {
        var bin = String(this.settingsForm.bank_bin || '970436').trim();
        var acc = String(this.settingsForm.bank_account_no || '').trim();
        var accName = String(this.settingsForm.bank_account_name || '').trim();
        return 'https://img.vietqr.io/image/' + encodeURIComponent(bin) + '-' + encodeURIComponent(acc) +
          '-compact2.png?amount=100000&addInfo=Thu%20nghiem%20QR&accountName=' + encodeURIComponent(accName);
      },

      /* ==================== AUTH & NAVIGATION (CHUYỂN TAB 0MS) ==================== */
      fillDemoLogin: function (uname) {
        this.loginForm.username = uname;
        this.loginForm.password = '';
      },
      submitLogin: function () {
        var self = this;
        this.loginError = '';
        this.loginLoading = true;
        this.callGas('login', { username: this.loginForm.username, password: this.loginForm.password }, true)
          .then(function (data) {
            self.token = data.token;
            self.user = data.user;
            localStorage.setItem(STORAGE_TOKEN_KEY, data.token);
            if (data.user.role !== 'OWNER') self.lang = 'vi';
            self.loginLoading = false;
            return self.loadBootstrap();
          })
          .catch(function (err) {
            self.loginLoading = false;
            self.loginError = err.message;
          });
      },
      clearSession: function () {
        this.token = '';
        this.user = null;
        localStorage.removeItem(STORAGE_TOKEN_KEY);
      },
      confirmLogout: function () {
        var self = this;
        this.showUserMenu = false;
        this.askConfirm('Đăng xuất', 'Đăng xuất khỏi máy này?', function () {
          self.logout();
        }, 'Đăng xuất');
      },
      logout: function () {
        var self = this;
        this.callGas('logout', {}, true).finally(function () {
          self.clearSession();
          self.showMobileMore = false;
          self.loginForm = { username: '', password: '' };
        });
      },
      openChangeMyPwdModal: function () {
        this.showUserMenu = false;
        this.myPwdModal = { open: true, old_password: '', new_password: '' };
      },
      submitChangeMyPwd: function () {
        var self = this;
        if (this.busyAction === 'changeMyPwd') return;
        this.busyAction = 'changeMyPwd';
        this.callGas('changeMyPassword', {
          old_password: this.myPwdModal.old_password,
          new_password: this.myPwdModal.new_password
        }).then(function () {
          self.busyAction = '';
          self.myPwdModal.open = false;
          self.toast('Đã đổi mật khẩu thành công.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      loadBootstrap: function () {
        var self = this;
        return this.callGas('getBootstrap', {}).then(function (data) {
          self.applyBootstrapData(data);
        }).catch(function () {
          self.clearSession();
        });
      },
      navigateTo: function (viewId) {
        if ((viewId === 'finance' || viewId === 'reports' || viewId === 'settings') && (!this.user || this.user.role !== 'OWNER')) {
          this.toast('Chức năng chỉ dành cho Chủ sân.', 'error');
          return;
        }
        // Chuyển view TỨC THÌ 0ms nhờ bộ nhớ Local 13 tháng!
        this.currentView = viewId;
        this.showNotifications = false;
        this.showUserMenu = false;
        if (viewId === 'reports') {
          var self = this;
          this.$nextTick(function () { self.renderReportCharts(); });
        }
        if (viewId === 'settings') {
          this.settingsForm = Object.assign({}, this.settings);
          if (this.settingsTab === 'users' && this.usersList.length === 0) this.loadUsers();
        }
      },

      /* ==================== SƠ ĐỒ SÂN SVG & 4 TRẠNG THÁI ==================== */
      onCourtCardClick: function (court) {
        if (court.active_booking) {
          this.openBookingDetail(court.active_booking.booking_id, 'summary');
        } else if (court.soon_booking) {
          this.openBookingDetail(court.soon_booking.booking_id, 'summary');
        } else {
          this.openNewBookingModal({ court_id: court.court_id });
        }
      },
      getCourtName: function (courtId) {
        for (var i = 0; i < this.courtsList.length; i++) {
          if (this.courtsList[i].court_id === courtId) return this.courtsList[i].court_name;
        }
        return courtId;
      },
      getBookingTotal: function (bk) {
        return Math.max(0, Number(bk.court_fee || 0) + Number(bk.items_fee || 0) - Number(bk.discount_amount || 0));
      },
      getBookingRemainingMinutes: function (bk) {
        if (!bk || bk.play_date !== this.todayStr) return 9999;
        var d = new Date(this.nowMs);
        var nowSec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
        var endSec = timeToMin(bk.end_time) * 60;
        return (endSec - nowSec) / 60;
      },
      isCourtOverdue: function (bk) {
        return bk && bk.status === 'PLAYING' && this.getBookingRemainingMinutes(bk) <= 0;
      },
      isCourtWarning: function (bk) {
        var warnMin = Number(this.settings.warn_before_minutes || 15);
        var rem = this.getBookingRemainingMinutes(bk);
        return bk && bk.status === 'PLAYING' && rem > 0 && rem <= warnMin;
      },
      getCourtVisualState: function (court) {
        if (court.active_booking) {
          if (this.isCourtOverdue(court.active_booking)) return 'overdue';
          if (this.isCourtWarning(court.active_booking)) return 'warning';
          return 'playing';
        }
        if (court.soon_booking) return 'soon';
        return 'empty';
      },
      getCourtCardClass: function (court) {
        var st = this.getCourtVisualState(court);
        if (st === 'overdue') return 'court-overdue';
        if (st === 'warning') return 'court-warning';
        if (st === 'playing') return 'court-playing';
        if (st === 'soon') return 'court-soon';
        return '';
      },
      getCourtBadgeClass: function (court) {
        var st = this.getCourtVisualState(court);
        if (st === 'overdue') return 'bg-red-100 text-red-700';
        if (st === 'warning') return 'bg-amber-100 text-amber-800';
        if (st === 'playing') return 'bg-emerald-100 text-emerald-800';
        if (st === 'soon') return 'bg-sky-100 text-sky-800';
        return 'bg-emerald-50 text-emerald-700';
      },
      getCourtStateLabel: function (court) {
        var st = this.getCourtVisualState(court);
        if (st === 'overdue') return 'Quá giờ';
        if (st === 'warning') return 'Sắp hết giờ';
        if (st === 'playing') return 'Đang chơi';
        if (st === 'soon') return 'Sắp có khách';
        return 'Sân trống';
      },
      getRemainingLabelText: function (bk) {
        var d = new Date(this.nowMs);
        var nowSec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
        var endSec = timeToMin(bk.end_time) * 60;
        if (nowSec > endSec) {
          var ov = nowSec - endSec;
          return 'Quá ' + pad2(Math.floor(ov / 60)) + ':' + pad2(ov % 60);
        }
        var remMin = Math.max(1, Math.ceil((endSec - nowSec) / 60));
        if (remMin >= 60) {
          var h = Math.floor(remMin / 60);
          var m = remMin % 60;
          return 'Còn ' + h + ' giờ' + (m > 0 ? (' ' + pad2(m)) : '');
        }
        return 'Còn ' + remMin + ' phút';
      },
      getSoonStartText: function (bk) {
        var d = new Date(this.nowMs);
        var nowMin = d.getHours() * 60 + d.getMinutes();
        var diff = timeToMin(bk.start_time) - nowMin;
        if (diff > 60) return 'Sau ' + Math.round(diff / 60) + ' giờ';
        if (diff > 0) return 'Sau ' + diff + ' phút';
        if (diff === 0) return 'Đúng giờ nhận';
        return 'Trễ ' + Math.abs(diff) + ' phút';
      },
      getCourtProgress: function (bk) {
        var d = new Date(this.nowMs);
        var nowSec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
        var startSec = timeToMin(bk.start_time) * 60;
        var endSec = timeToMin(bk.end_time) * 60;
        var total = Math.max(60, endSec - startSec);
        return Math.max(0, Math.min(1, (nowSec - startSec) / total));
      },
      toggleMuteBooking: function (bookingId) {
        this.mutedBookings[bookingId] = !this.mutedBookings[bookingId];
      },
      checkOverdueBell: function () {
        if (!this.user || !this.audioEnabled) return;
        var now = Date.now();
        for (var i = 0; i < this.overdueCourtsList.length; i++) {
          var bid = this.overdueCourtsList[i].booking_id;
          if (this.mutedBookings[bid]) continue;
          if (!lastBellAtMap[bid] || now - lastBellAtMap[bid] >= 30000) {
            lastBellAtMap[bid] = now;
            this.playChime();
            break;
          }
        }
      },
      playChime: function () {
        try {
          var AudioCtor = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtor) return;
          if (!audioCtx) audioCtx = new AudioCtor();
          if (audioCtx.state === 'suspended') return;
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, audioCtx.currentTime);
          osc.frequency.setValueAtTime(1108, audioCtx.currentTime + 0.14);
          gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.55);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.6);
        } catch (e) {}
      },

      /* ==================== MODAL ĐẶT SÂN HỢP NHẤT (0MS CHECK TRÙNG & GIÁ) ==================== */
      findLocalConflict: function (courtId, playDate, startTime, endTime, excludeBookingId) {
        var cId = String(courtId);
        var pDate = String(playDate);
        var exId = excludeBookingId ? String(excludeBookingId) : '';
        for (var i = 0; i < this.allBookings.length; i++) {
          var b = this.allBookings[i];
          var st = String(b.status).toUpperCase();
          if (st === 'CANCELLED' || st === 'COMPLETED') continue;
          if (exId && String(b.booking_id) === exId) continue;
          if (String(b.court_id) !== cId || String(b.play_date) !== pDate) continue;
          if (isOverlap(startTime, endTime, b.start_time, b.end_time)) return b;
        }
        return null;
      },
      computeLocalCourtFee: function (sportType, playDate, startTime, endTime, bookingType, customPrice) {
        var startMin = timeToMin(startTime);
        var endMin = timeToMin(endTime);
        if (endMin <= startMin) return { court_fee: 0, breakdown: [] };
        var dow = parseDateMidday(playDate || this.todayStr).getDay();
        var dayType = (dow === 0 || dow === 6) ? 'WEEKEND' : 'WEEKDAY';
        var sport = String(sportType || 'BADMINTON').toUpperCase();
        var matchingRules = [];
        for (var i = 0; i < this.pricingList.length; i++) {
          var rule = this.pricingList[i];
          if (String(rule.sport_type).toUpperCase() === sport && String(rule.day_type).toUpperCase() === dayType) {
            matchingRules.push({
              start: timeToMin(rule.start_time),
              end: timeToMin(rule.end_time),
              price: Number(rule.price_per_hour || 0),
              is_peak: !!rule.is_peak,
              label: rule.start_time + ' – ' + rule.end_time
            });
          }
        }
        var fallbackRate = sport === 'PICKLEBALL' ? 140000 : 80000;
        var rawTotal = 0;
        var bucketMap = {};
        var cursor = startMin;
        while (cursor < endMin) {
          var nextStep = Math.min(endMin, cursor + 15);
          var sliceMins = nextStep - cursor;
          var sliceRate = fallbackRate;
          var sliceLabel = startTime + ' – ' + endTime;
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
        var breakdown = Object.keys(bucketMap).map(function (bKey) {
          var item = bucketMap[bKey];
          return {
            label: item.label,
            rate: item.rate,
            hours: Math.round((item.minutes / 60) * 100) / 100,
            subtotal: Math.round(item.subtotal / 1000) * 1000,
            is_peak: item.is_peak
          };
        });
        var holidayStr = String(this.settings.holiday_dates || '');
        var holidays = holidayStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var isHoliday = holidays.indexOf(String(playDate).trim()) !== -1;
        var holidayPct = isHoliday ? Number(this.settings.holiday_surcharge_pct || 0) : 0;
        var afterHoliday = rawTotal * (1 + holidayPct / 100);
        var hasCustom = customPrice !== '' && customPrice !== null && customPrice !== undefined && !isNaN(Number(customPrice)) && Number(customPrice) >= 0;
        var fixedPct = (String(bookingType).toUpperCase() === 'FIXED' && !hasCustom) ? Number(this.settings.fixed_discount_pct || 0) : 0;
        var fixedDisc = Math.round((afterHoliday * (fixedPct / 100)) / 1000) * 1000;
        var computed = Math.round(Math.max(0, afterHoliday - fixedDisc) / 1000) * 1000;
        return {
          court_fee: hasCustom ? Math.round(Number(customPrice) / 1000) * 1000 : computed,
          breakdown: breakdown
        };
      },
      openNewBookingModal: function (prefill) {
        prefill = prefill || {};
        var startT = prefill.start_time || nextHalfHourStr();
        var endT = minToTime(Math.min(23 * 60, timeToMin(startT) + 60));
        this.bookingModal.editBookingId = '';
        this.bookingModal.mode = prefill.tab === 'recurring' ? 'recurring' : 'single';
        this.bookingModal.form = {
          play_date: prefill.play_date || this.todayStr,
          start_time: startT,
          end_time: endT,
          court_id: prefill.court_id || '',
          customer_name: prefill.customer_name || '',
          customer_phone: prefill.customer_phone || '',
          deposit_amount: 0,
          deposit_method: 'CASH',
          discount_amount: 0,
          custom_price: '',
          note: '',
          check_in_now: false,
          open_matchmaking: false,
          match_skill_level: 'Mọi trình độ',
          match_needed_players: 4,
          match_fee_per_player: 0
        };
        this.bookingModal.suggestions = [];
        this.bookingModal.open = true;
        this.refreshModalAvailability();
        // Kiểm tra ngầm phiên bản mới nhất ngay khi mở form Đặt sân để tránh trùng với máy khác
        this.checkRemoteVersion(true);
      },
      openEditBookingFromDetail: function () {
        if (!this.detailModal.data) return;
        var bk = this.detailModal.data.booking;
        this.detailModal.open = false;
        this.bookingModal.editBookingId = bk.booking_id;
        this.bookingModal.mode = 'single';
        this.bookingModal.form = {
          play_date: bk.play_date,
          start_time: bk.start_time,
          end_time: bk.end_time,
          court_id: bk.court_id,
          customer_name: bk.customer_name,
          customer_phone: bk.customer_phone || '',
          deposit_amount: bk.deposit_amount || 0,
          deposit_method: bk.deposit_method === 'TRANSFER' ? 'TRANSFER' : 'CASH',
          discount_amount: bk.discount_amount || 0,
          custom_price: bk.custom_price !== '' && bk.custom_price !== null ? bk.custom_price : '',
          note: bk.note || '',
          check_in_now: false,
          open_matchmaking: false,
          match_skill_level: 'Mọi trình độ',
          match_needed_players: 4,
          match_fee_per_player: 0
        };
        this.bookingModal.suggestions = [];
        this.bookingModal.open = true;
        this.refreshModalFee();
      },
      onModalStartTimeChange: function () {
        var s = timeToMin(this.bookingModal.form.start_time);
        var e = timeToMin(this.bookingModal.form.end_time);
        if (e <= s) {
          this.bookingModal.form.end_time = minToTime(Math.min(23 * 60 + 30, s + 60));
        }
        this.refreshModalAvailability();
      },
      applyQuickDuration: function (hours) {
        var s = timeToMin(this.bookingModal.form.start_time);
        this.bookingModal.form.end_time = minToTime(Math.min(24 * 60, s + Math.round(hours * 60)));
        this.refreshModalAvailability();
      },
      selectModalCourt: function (av) {
        if (!av.available && this.bookingModal.mode === 'single') return;
        this.bookingModal.form.court_id = av.court_id;
        this.refreshModalFee();
      },
      toggleModalRecurringDow: function (dow) {
        var arr = this.bookingModal.recurring.days_of_week;
        var idx = arr.indexOf(dow);
        if (idx === -1) arr.push(dow);
        else arr.splice(idx, 1);
      },
      refreshModalAvailability: function () {
        var f = this.bookingModal.form;
        var list = this.localModalAvailability;
        if (this.bookingModal.mode === 'single') {
          var cur = list.find(function (x) { return x.court_id === f.court_id; });
          if (!cur || !cur.available) {
            var firstFree = list.find(function (x) { return x.available; });
            f.court_id = firstFree ? firstFree.court_id : '';
          }
        } else if (!f.court_id && list[0]) {
          f.court_id = list[0].court_id;
        }
        this.refreshModalFee();
      },
      refreshModalFee: function () {
        var f = this.bookingModal.form;
        if (!f.court_id || !f.play_date || !f.start_time || !f.end_time) {
          this.bookingModal.previewFee = 0;
          this.bookingModal.feeBreakdown = [];
          return;
        }
        if (timeToMin(f.end_time) <= timeToMin(f.start_time)) return;
        var court = this.courtsList.find(function (c) { return c.court_id === f.court_id; });
        var sport = court ? court.sport_type : 'BADMINTON';
        var res = this.computeLocalCourtFee(sport, f.play_date, f.start_time, f.end_time, 'SINGLE', f.custom_price);
        this.bookingModal.previewFee = res.court_fee;
        this.bookingModal.feeBreakdown = res.breakdown;
      },
      searchBookingCustomer: function () {
        var q = String(this.bookingModal.form.customer_phone || this.bookingModal.form.customer_name || '').trim().toLowerCase();
        if (q.length < 2) {
          this.bookingModal.suggestions = [];
          return;
        }
        this.bookingModal.suggestions = this.allCustomers.filter(function (c) {
          return (String(c.customer_name || '') + ' ' + String(c.phone || '')).toLowerCase().indexOf(q) !== -1;
        }).slice(0, 6);
      },
      pickCustomerSuggestion: function (sg) {
        this.bookingModal.form.customer_name = sg.customer_name;
        this.bookingModal.form.customer_phone = sg.phone;
        this.bookingModal.suggestions = [];
      },
      submitBookingModal: function () {
        var self = this;
        if (this.busyAction === 'saveBooking') return;
        var f = this.bookingModal.form;
        if (!f.court_id) {
          this.toast('Vui lòng chọn sân đang trống.', 'error');
          return;
        }

        // 1) Sửa lượt đặt hiện có
        if (this.bookingModal.editBookingId) {
          this.busyAction = 'saveBooking';
          this.callGas('updateBooking', {
            booking_id: this.bookingModal.editBookingId,
            court_id: f.court_id,
            play_date: f.play_date,
            start_time: f.start_time,
            end_time: f.end_time,
            customer_name: f.customer_name,
            customer_phone: f.customer_phone,
            discount_amount: f.discount_amount,
            custom_price: f.custom_price,
            note: f.note,
            include_sync: true
          }).then(function () {
            self.busyAction = '';
            self.bookingModal.open = false;
            self.toast('Đã cập nhật lượt đặt sân.');
          }).catch(function (err) {
            self.busyAction = '';
            self.toast(err.message, 'error');
          });
          return;
        }

        // 2) Đặt lịch cố định hàng tuần
        if (this.bookingModal.mode === 'recurring') {
          if (this.liveRecurringPlan.validDates.length === 0) {
            this.toast('Không có buổi hợp lệ nào để tạo.', 'error');
            return;
          }
          this.busyAction = 'saveBooking';
          this.callGas('createRecurringBookings', {
            court_id: f.court_id,
            start_date: f.play_date,
            start_time: f.start_time,
            end_time: f.end_time,
            days_of_week: this.bookingModal.recurring.days_of_week,
            num_weeks: this.bookingModal.recurring.num_weeks,
            customer_name: f.customer_name,
            customer_phone: f.customer_phone,
            custom_price: f.custom_price,
            note: f.note,
            dryRun: false,
            include_sync: true
          }).then(function (res) {
            self.busyAction = '';
            self.bookingModal.open = false;
            self.toast('Đã tạo ' + res.createdCount + ' buổi cố định' + (res.skippedCount > 0 ? (' (bỏ qua ' + res.skippedCount + ' buổi trùng)') : '') + '.');
          }).catch(function (err) {
            self.busyAction = '';
            self.toast(err.message, 'error');
          });
          return;
        }

        // 3) Đặt một buổi (kèm tùy chọn mở ghép kèo)
        this.busyAction = 'saveBooking';
        var payload = Object.assign({}, f, { include_sync: true });
        this.callGas('createBooking', payload).then(function (res) {
          self.busyAction = '';
          self.bookingModal.open = false;
          self.toast(res.created_match ? 'Đã đặt sân và mở kèo ghép người chơi.' : 'Đã lưu lịch đặt sân.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
          // Nếu bị từ chối do máy khác vừa đặt trước đó vài giây, tự kéo bản mới nhất ngay
          self.checkRemoteVersion(true);
        });
      },

      /* ==================== NHẬN SÂN, CHI TIẾT SÂN (0MS), GỌI NƯỚC & THU TIỀN ==================== */
      checkIn: function (bookingId, reopenDetail) {
        var self = this;
        var key = 'checkin_' + bookingId;
        if (this.busyAction === key) return;
        this.busyAction = key;
        this.callGas('checkInBooking', { bookingId: bookingId, include_sync: true }).then(function () {
          self.busyAction = '';
          self.toast('Đã nhận sân. Đồng hồ bắt đầu chạy.');
          if (reopenDetail) self.openBookingDetail(bookingId, 'summary');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      buildLocalBookingDetail: function (bookingId) {
        var bk = this.allBookings.find(function (b) { return b.booking_id === bookingId; });
        if (!bk) return null;
        var court = this.courtsList.find(function (c) { return c.court_id === bk.court_id; });
        var items = this.allOrderItems.filter(function (oi) { return oi.booking_id === bookingId; });
        var payments = this.allTransactions.filter(function (tx) {
          return tx.ref_id === bookingId && String(tx.tx_type).toUpperCase() === 'INCOME';
        });
        var totalDue = this.getBookingTotal(bk);
        var remaining = Math.max(0, totalDue - Number(bk.paid_amount || 0));
        return {
          booking: bk,
          court_name: court ? court.court_name : bk.court_id,
          sport_type: court ? court.sport_type : 'BADMINTON',
          items: items,
          payments: payments,
          total_due: totalDue,
          remaining_amount: remaining
        };
      },
      openBookingDetail: function (bookingId, initialTab) {
        var localData = this.buildLocalBookingDetail(bookingId);
        if (localData) {
          this.detailModal.data = localData;
          this.detailModal.addItems = {};
          this.detailModal.payAmount = localData.remaining_amount;
          this.detailModal.cashGiven = 0;
          this.detailModal.method = 'CASH';
          this.detailModal.completeCourt = true;
          this.detailModal.tab = initialTab || 'summary';
          this.detailModal.open = true;
          return;
        }
        // Dự phòng cho lượt đặt cũ hơn 13 tháng
        var self = this;
        this.callGas('getBookingDetail', { bookingId: bookingId }).then(function (data) {
          self.detailModal.data = data;
          self.detailModal.addItems = {};
          self.detailModal.payAmount = data.remaining_amount;
          self.detailModal.cashGiven = 0;
          self.detailModal.method = 'CASH';
          self.detailModal.completeCourt = true;
          self.detailModal.tab = initialTab || 'summary';
          self.detailModal.open = true;
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      extend30: function (bookingId) {
        var self = this;
        if (this.busyAction === 'extend30') return;
        this.busyAction = 'extend30';
        this.callGas('extendBooking30', { bookingId: bookingId, include_sync: true }).then(function (res) {
          self.busyAction = '';
          self.toast('Đã gia hạn +30 phút (+' + self.formatVnd(res.added_fee) + ').');
          self.openBookingDetail(bookingId, 'summary');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      bumpDetailItemQty: function (itemId, delta) {
        var cur = Number(this.detailModal.addItems[itemId] || 0);
        var next = Math.max(0, cur + delta);
        var copy = Object.assign({}, this.detailModal.addItems);
        if (next === 0) delete copy[itemId];
        else copy[itemId] = next;
        this.detailModal.addItems = copy;
      },
      saveDetailItems: function () {
        var self = this;
        if (this.busyAction === 'saveDetailItems') return;
        var items = [];
        Object.keys(this.detailModal.addItems).forEach(function (id) {
          if (self.detailModal.addItems[id] > 0) items.push({ item_id: id, qty: self.detailModal.addItems[id] });
        });
        if (items.length === 0) return;
        var bid = this.detailModal.data.booking.booking_id;
        this.busyAction = 'saveDetailItems';
        this.callGas('addOrderItemsToBooking', { bookingId: bid, items: items, include_sync: true }).then(function () {
          self.busyAction = '';
          self.toast('Đã thêm nước, thuê đồ vào hóa đơn.');
          self.openBookingDetail(bid, 'checkout');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      submitCheckout: function () {
        var self = this;
        if (this.busyAction === 'checkout') return;
        this.busyAction = 'checkout';
        var bid = this.detailModal.data.booking.booking_id;
        this.callGas('checkoutBooking', {
          booking_id: bid,
          pay_amount: this.detailModal.payAmount,
          payment_method: this.detailModal.method,
          complete_court: this.detailModal.completeCourt,
          include_sync: true
        }).then(function (res) {
          self.busyAction = '';
          self.detailModal.open = false;
          if (res.remaining_debt > 0) {
            self.toast('Đã thu ' + self.formatVnd(res.collected) + ' · Còn nợ ' + self.formatVnd(res.remaining_debt) + '.');
          } else {
            self.toast('Đã thanh toán đầy đủ và trả sân.');
          }
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      confirmCancelBooking: function (bk, reason) {
        var self = this;
        var isNoShow = reason === 'NO_SHOW';
        var title = isNoShow ? 'Khách không tới' : 'Hủy lượt đặt sân';
        var msg = isNoShow
          ? 'Đánh dấu khách ' + bk.customer_name + ' không tới? Sân sẽ được nhả trống ngay, tiền đã cọc (nếu có) vẫn được giữ trong doanh thu.'
          : (bk.series_id
              ? 'Lượt đặt này thuộc chuỗi cố định. Hệ thống chỉ hủy đúng buổi ngày ' + bk.play_date + ' (' + bk.start_time + '–' + bk.end_time + '), các buổi khác giữ nguyên.'
              : 'Xác nhận hủy lịch đặt sân của ' + bk.customer_name + '?');
        this.askConfirm(title, msg, function () {
          self.callGas('cancelBooking', { bookingId: bk.booking_id, reason: reason || '', include_sync: true }).then(function () {
            self.detailModal.open = false;
            self.toast(isNoShow ? 'Đã ghi nhận khách không tới và nhả sân.' : 'Đã hủy lượt đặt sân.');
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, isNoShow ? 'Xác nhận' : 'Hủy lượt này');
      },
      copyBookingZalo: function (detail) {
        var bk = detail.booking;
        var msg = 'XÁC NHẬN ĐẶT SÂN - ' + (this.settings.venue_name || 'Sân Trên Mây - CloudCourt') + '\n' +
          'Sân: ' + detail.court_name + '\n' +
          'Ngày: ' + bk.play_date + ' | ' + bk.start_time + ' - ' + bk.end_time + '\n' +
          'Khách: ' + bk.customer_name + '\n' +
          'Tổng tiền: ' + this.formatVnd(detail.total_due) +
          (bk.paid_amount > 0 ? '\nĐã thanh toán/cọc: ' + this.formatVnd(bk.paid_amount) : '') +
          (detail.remaining_amount > 0 ? '\nCòn lại: ' + this.formatVnd(detail.remaining_amount) : '') +
          '\nĐịa chỉ: ' + (this.settings.venue_address || '');
        var self = this;
        copyTextToClipboard(msg).then(function () {
          self.toast('Đã chép tin nhắn xác nhận vào bộ nhớ tạm.');
        });
      },
      printReceipt: function (detail) {
        this.receiptData = detail;
        this.$nextTick(function () {
          document.body.classList.add('printing-receipt');
          window.print();
          setTimeout(function () { document.body.classList.remove('printing-receipt'); }, 500);
        });
      },

      /* ==================== LỊCH TIMELINE 0MS & DRAG-DROP ==================== */
      shiftScheduleDate: function (dir) {
        var step = this.scheduleMode === 'week' ? dir * 7 : dir;
        this.scheduleDate = addDays(this.scheduleDate, step);
        this.onScheduleDateChange();
      },
      onScheduleDateChange: function () {
        if (this.scheduleDate < this.cutoffDate) {
          this.loadSchedule();
        }
      },
      loadSchedule: function () {
        var self = this;
        var start = this.scheduleDate;
        var end = this.scheduleMode === 'week' ? addDays(this.scheduleDate, 6) : this.scheduleDate;
        this.callGas('getBookings', { startDate: start, endDate: end }).then(function (list) {
          if (Array.isArray(list)) {
            var map = {};
            self.allBookings.forEach(function (b) { map[b.booking_id] = b; });
            list.forEach(function (b) { map[b.booking_id] = b; });
            self.allBookings = Object.keys(map).map(function (k) { return map[k]; });
          }
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      isPeakSlot: function (sportType, dateStr, slot) {
        var dayType = this.isWeekendDate(dateStr) ? 'WEEKEND' : 'WEEKDAY';
        var slotM = timeToMin(slot);
        for (var i = 0; i < this.pricingList.length; i++) {
          var r = this.pricingList[i];
          if (r.sport_type === sportType && r.day_type === dayType && r.is_peak) {
            if (slotM >= timeToMin(r.start_time) && slotM < timeToMin(r.end_time)) return true;
          }
        }
        return false;
      },
      getDayCourtBookings: function (courtId) {
        var dt = this.scheduleDate;
        return this.allBookings.filter(function (b) {
          return b.status !== 'CANCELLED' && b.court_id === courtId && b.play_date === dt;
        });
      },
      getWeekDayBookings: function (dateStr) {
        var cf = this.scheduleCourtFilter;
        return this.allBookings.filter(function (b) {
          if (b.status === 'CANCELLED' || b.play_date !== dateStr) return false;
          if (cf && b.court_id !== cf) return false;
          return true;
        }).sort(function (a, b) { return timeToMin(a.start_time) - timeToMin(b.start_time); });
      },
      getTimelineEventStyle: function (bk) {
        var openM = timeToMin(this.settings.open_time || '05:00');
        var sM = timeToMin(bk.start_time);
        var eM = timeToMin(bk.end_time);
        var top = ((sM - openM) / 30) * 40 + 2;
        var height = Math.max(28, ((eM - sM) / 30) * 40 - 4);
        return { top: top + 'px', height: height + 'px' };
      },
      getTimelineEventClass: function (bk) {
        if (bk.status === 'PLAYING') return 'bg-[#0f6e56] border-[#0b5844] text-white';
        if (bk.status === 'COMPLETED') return 'bg-slate-200 border-slate-300 text-slate-700';
        var hasMatch = this.matchList.some(function (m) { return m.booking_id === bk.booking_id && m.status !== 'CLOSED'; });
        if (hasMatch) return 'bg-amber-100 border-amber-300 text-amber-950';
        return 'bg-sky-100 border-sky-300 text-sky-950';
      },
      onDragStartBooking: function (bk, evt) {
        if (!bk || bk.status === 'COMPLETED') {
          if (evt && evt.preventDefault) evt.preventDefault();
          return;
        }
        this.draggedBooking = bk;
        // Tính vị trí tay cầm trên thẻ để khi kéo ngang sang sân khác không bị nhảy lệch khung giờ
        var offsetMin = 0;
        if (evt && evt.currentTarget && typeof evt.clientY === 'number') {
          var rect = evt.currentTarget.getBoundingClientRect();
          var relY = Math.max(0, evt.clientY - rect.top);
          var durMin = Math.max(30, timeToMin(bk.end_time) - timeToMin(bk.start_time));
          var maxOffset = Math.max(0, durMin - 30);
          offsetMin = Math.min(maxOffset, Math.floor(relY / 40) * 30);
        }
        this.dragOffsetMin = offsetMin;
        if (evt && evt.dataTransfer) {
          evt.dataTransfer.effectAllowed = 'move';
          evt.dataTransfer.setData('text/plain', bk.booking_id);
        }
      },
      onDragEndBooking: function () {
        this.draggedBooking = null;
        this.dragOffsetMin = 0;
        this.dragOverCourtId = '';
        this.dragOverStartMin = -1;
        this.dragOverWeekDate = '';
        this.dragOverKey = '';
      },
      computeClampedDropStartMin: function (rawSlotStr, bk) {
        var openM = timeToMin(this.settings.open_time || '05:00');
        var closeM = timeToMin(this.settings.close_time || '23:00');
        var durMin = Math.max(30, timeToMin(bk.end_time) - timeToMin(bk.start_time));
        var desiredStart = timeToMin(rawSlotStr) - (this.dragOffsetMin || 0);
        var snapped = Math.round(desiredStart / 30) * 30;
        return Math.max(openM, Math.min(Math.max(openM, closeM - durMin), snapped));
      },
      isSlotInDragPreview: function (courtId, slot) {
        if (!this.draggedBooking || this.dragOverCourtId !== courtId || this.dragOverStartMin < 0) return false;
        var durMin = Math.max(30, timeToMin(this.draggedBooking.end_time) - timeToMin(this.draggedBooking.start_time));
        var slotM = timeToMin(slot);
        return slotM >= this.dragOverStartMin && slotM < (this.dragOverStartMin + durMin);
      },
      onDragOverCell: function (courtId, slot) {
        if (!this.draggedBooking) return;
        this.dragOverCourtId = courtId;
        this.dragOverStartMin = this.computeClampedDropStartMin(slot, this.draggedBooking);
        this.dragOverKey = courtId + '_' + slot;
      },
      onDropCell: function (courtId, playDate, slot) {
        if (!this.draggedBooking) return;
        var bk = this.draggedBooking;
        var durMin = Math.max(30, timeToMin(bk.end_time) - timeToMin(bk.start_time));
        var newStartMin = this.computeClampedDropStartMin(slot, bk);
        var newStart = minToTime(newStartMin);
        var newEnd = minToTime(Math.min(24 * 60, newStartMin + durMin));
        this.onDragEndBooking();

        if (bk.court_id === courtId && bk.play_date === playDate && bk.start_time === newStart && bk.end_time === newEnd) {
          return;
        }
        var self = this;
        this.callGas('moveBooking', {
          booking_id: bk.booking_id,
          court_id: courtId,
          play_date: playDate,
          start_time: newStart,
          end_time: newEnd,
          include_sync: true
        }).then(function () {
          self.toast('Đã chuyển lịch sang ' + self.getCourtName(courtId) + ' (' + newStart + '–' + newEnd + ').');
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      onDropWeekDay: function (targetDate) {
        if (!this.draggedBooking) return;
        var bk = this.draggedBooking;
        var targetCourt = this.scheduleCourtFilter || bk.court_id;
        this.onDragEndBooking();
        if (bk.play_date === targetDate && bk.court_id === targetCourt) return;
        var self = this;
        this.callGas('moveBooking', {
          booking_id: bk.booking_id,
          court_id: targetCourt,
          play_date: targetDate,
          start_time: bk.start_time,
          end_time: bk.end_time,
          include_sync: true
        }).then(function () {
          self.toast('Đã dời lịch sang ngày ' + targetDate + ' · ' + self.getCourtName(targetCourt) + '.');
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },

      /* ==================== GHÉP KÈO ==================== */
      openCreateMatchModal: function () {
        this.matchModal.form = {
          court_id: this.activeCourts[0] ? this.activeCourts[0].court_id : '',
          play_date: this.todayStr,
          start_time: '18:00',
          end_time: '20:00',
          skill_level: 'Mọi trình độ',
          needed_players: 4,
          fee_per_player: 0
        };
        this.matchModal.open = true;
      },
      submitCreateMatch: function () {
        var self = this;
        if (this.busyAction === 'createMatch') return;
        this.busyAction = 'createMatch';
        this.callGas('createMatchmaking', Object.assign({}, this.matchModal.form, { include_sync: true })).then(function () {
          self.busyAction = '';
          self.matchModal.open = false;
          self.toast('Đã tạo kèo ghép mới.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      openMatchDetail: function (mm) {
        this.selectedMatch = mm;
        this.participantModal = { match_id: mm.match_id, name: '', phone: '' };
      },
      submitInlineParticipant: function () {
        var self = this;
        if (!this.selectedMatch || this.busyAction === 'addParticipant') return;
        this.busyAction = 'addParticipant';
        var mid = this.selectedMatch.match_id;
        this.callGas('addMatchParticipant', {
          match_id: mid,
          name: this.participantModal.name,
          phone: this.participantModal.phone,
          include_sync: true
        }).then(function () {
          self.busyAction = '';
          self.participantModal.name = '';
          self.participantModal.phone = '';
          self.selectedMatch = self.matchList.find(function (m) { return m.match_id === mid; }) || null;
          self.toast('Đã thêm người chơi vào kèo.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      payMatchPlayer: function (matchId, participantId, method) {
        var self = this;
        var key = 'payMatch_' + participantId;
        if (this.busyAction === key) return;
        this.busyAction = key;
        this.callGas('payMatchParticipant', {
          matchId: matchId,
          participantId: participantId,
          method: method,
          include_sync: true
        }).then(function () {
          self.busyAction = '';
          self.selectedMatch = self.matchList.find(function (m) { return m.match_id === matchId; }) || null;
          self.toast('Đã thu tiền người chơi & ghi sổ Thu Chi.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      removeMatchPlayer: function (matchId, participantId) {
        var self = this;
        this.callGas('removeMatchParticipant', {
          matchId: matchId,
          participantId: participantId,
          include_sync: true
        }).then(function () {
          self.selectedMatch = self.matchList.find(function (m) { return m.match_id === matchId; }) || null;
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      closeMatch: function (matchId) {
        var self = this;
        this.callGas('closeMatchmaking', { matchId: matchId, include_sync: true }).then(function () {
          self.selectedMatch = null;
          self.toast('Đã đóng kèo.');
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      copyMatchZalo: function (mm) {
        var msg = 'TUYỂN GIAO LƯU - ' + (this.settings.venue_name || 'Sân Trên Mây - CloudCourt') + '\n' +
          'Sân: ' + mm.court_name + '\n' +
          'Thời gian: ' + mm.play_date + ' | ' + mm.start_time + ' - ' + mm.end_time + '\n' +
          'Trình độ: ' + mm.skill_level + '\n' +
          'Đang thiếu: ' + mm.remaining_slots + ' người\n' +
          'Chi phí: ' + this.formatVnd(mm.fee_per_player) + '/người\n' +
          'Địa chỉ: ' + (this.settings.venue_address || '') +
          (this.settings.venue_phone ? ('\nLiên hệ: ' + this.settings.venue_phone) : '');
        var self = this;
        copyTextToClipboard(msg).then(function () {
          self.toast('Đã chép, dán vào Zalo hoặc tin nhắn.');
        });
      },

      /* ==================== NƯỚC, THUÊ ĐỒ & KHO 1 MÀN HÌNH ==================== */
      getPosCartQty: function (itemId) {
        var found = this.posCart.find(function (c) { return c.item_id === itemId; });
        return found ? found.qty : 0;
      },
      addToPosCart: function (item) {
        var found = this.posCart.find(function (c) { return c.item_id === item.item_id; });
        if (found) found.qty += 1;
        else this.posCart.push({ item_id: item.item_id, item_name: item.item_name, sell_price: item.sell_price, qty: 1 });
      },
      changePosCartQty: function (itemId, delta) {
        var idx = this.posCart.findIndex(function (c) { return c.item_id === itemId; });
        if (idx === -1) return;
        this.posCart[idx].qty += delta;
        if (this.posCart[idx].qty <= 0) this.posCart.splice(idx, 1);
      },
      submitRetailCheckout: function () {
        var self = this;
        if (this.busyAction === 'retailCheckout' || this.posCart.length === 0) return;
        this.busyAction = 'retailCheckout';
        var items = this.posCart.map(function (c) { return { item_id: c.item_id, qty: c.qty }; });
        this.callGas('createRetailOrder', {
          items: items,
          paymentMethod: this.posPayMethod,
          customerName: this.posCustomerName || 'Khách mua lẻ',
          include_sync: true
        }).then(function (res) {
          self.busyAction = '';
          self.posCart = [];
          self.posCustomerName = '';
          self.toast('Đã bán lẻ thành công ' + self.formatVnd(res.total) + '.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      openImportStockModal: function (item) {
        var full = this.inventoryList.find(function (x) { return x.item_id === item.item_id; }) || item;
        this.importModal = {
          open: true,
          item_id: full.item_id,
          item_name: full.item_name,
          qty: 20,
          unit_cost: full.cost_price || 0,
          record_expense: true,
          payment_method: 'CASH'
        };
      },
      submitImportStock: function () {
        var self = this;
        if (this.busyAction === 'importStock') return;
        this.busyAction = 'importStock';
        this.callGas('importStock', Object.assign({}, this.importModal, { include_sync: true })).then(function (res) {
          self.busyAction = '';
          self.importModal.open = false;
          self.toast('Đã nhập +' + res.imported_qty + (res.recorded_expense ? (' · Ghi chi ' + self.formatVnd(res.expense_amount)) : '') + '.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      openInventoryItemModal: function (item) {
        this.itemModal.form = item ? Object.assign({}, item) : {
          item_id: '', item_name: '', category: 'SALE', image_url: '', sell_price: 15000, cost_price: 8000, stock_qty: 20, min_stock_alert: 10, is_active: true
        };
        this.itemModal.open = true;
      },
      submitSaveInventoryItem: function () {
        var self = this;
        if (this.busyAction === 'saveItem') return;
        this.busyAction = 'saveItem';
        this.callGas('saveInventoryItem', Object.assign({}, this.itemModal.form, { include_sync: true })).then(function () {
          self.busyAction = '';
          self.itemModal.open = false;
          self.toast('Đã lưu mặt hàng.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      confirmDeleteInventoryItem: function (item) {
        var self = this;
        this.askConfirm('Xóa mặt hàng', 'Xóa "' + item.item_name + '" khỏi danh mục kho?', function () {
          self.callGas('deleteInventoryItem', { itemId: item.item_id, include_sync: true }).then(function () {
            self.toast('Đã xóa mặt hàng.');
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, 'Xóa');
      },

      /* ==================== KHÁCH HÀNG DRAWER (0MS) & THU NỢ FIFO ==================== */
      openCustomerDetail: function (customerId) {
        var cus = this.allCustomers.find(function (c) { return c.customer_id === customerId; });
        if (cus) {
          var self = this;
          var history = this.allBookings
            .filter(function (b) { return b.customer_id === customerId; })
            .map(function (b) { return Object.assign({}, b, { court_name: self.getCourtName(b.court_id) }); })
            .sort(function (a, b) {
              if (a.play_date !== b.play_date) return a.play_date > b.play_date ? -1 : 1;
              return timeToMin(b.start_time) - timeToMin(a.start_time);
            });
          this.customerModal.data = { customer: cus, history: history };
          this.customerModal.payAmount = cus.total_debt || 0;
          this.customerModal.payMethod = 'CASH';
          this.customerModal.debtPopup = false;
          this.customerModal.open = true;
          return;
        }
        var self2 = this;
        this.callGas('getCustomerDetail', { customerId: customerId }).then(function (data) {
          self2.customerModal.data = data;
          self2.customerModal.payAmount = data.customer.total_debt || 0;
          self2.customerModal.payMethod = 'CASH';
          self2.customerModal.debtPopup = false;
          self2.customerModal.open = true;
        }).catch(function (err) {
          self2.toast(err.message, 'error');
        });
      },
      bookForCustomer: function (cus) {
        this.customerModal.open = false;
        this.openNewBookingModal({ customer_name: cus.customer_name, customer_phone: cus.phone });
      },
      openEditCustomerModal: function (cus) {
        this.customerEditModal.form = cus
          ? { customer_id: cus.customer_id, customer_name: cus.customer_name, phone: cus.phone || '', customer_group: cus.customer_group || 'WALK_IN', note: cus.note || '' }
          : { customer_id: '', customer_name: '', phone: '', customer_group: 'WALK_IN', note: '' };
        this.customerEditModal.open = true;
      },
      submitSaveCustomer: function () {
        var self = this;
        if (this.busyAction === 'saveCustomer') return;
        this.busyAction = 'saveCustomer';
        var editingId = this.customerEditModal.form.customer_id;
        this.callGas('saveCustomer', Object.assign({}, this.customerEditModal.form, { include_sync: true })).then(function (res) {
          self.busyAction = '';
          self.customerEditModal.open = false;
          self.toast('Đã lưu thông tin khách hàng.');
          if (editingId && self.customerModal.open) {
            self.openCustomerDetail(editingId);
          } else if (res && res.customer_id && self.customerModal.open) {
            self.openCustomerDetail(res.customer_id);
          }
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      confirmDeleteCustomer: function (cus) {
        var self = this;
        this.askConfirm('Xóa khách hàng', 'Xác nhận xóa khách hàng "' + cus.customer_name + '"?', function () {
          self.callGas('deleteCustomer', { customerId: cus.customer_id, include_sync: true }).then(function () {
            self.customerEditModal.open = false;
            self.customerModal.open = false;
            self.toast('Đã xóa khách hàng.');
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, 'Xóa');
      },
      submitCollectDebt: function () {
        var self = this;
        if (this.busyAction === 'collectDebt') return;
        this.busyAction = 'collectDebt';
        var cid = this.customerModal.data.customer.customer_id;
        this.callGas('collectCustomerDebt', {
          customer_id: cid,
          pay_amount: this.customerModal.payAmount,
          payment_method: this.customerModal.payMethod,
          include_sync: true
        }).then(function (res) {
          self.busyAction = '';
          self.customerModal.debtPopup = false;
          self.openCustomerDetail(cid);
          self.toast('Đã thu nợ ' + self.formatVnd(res.collected) + ' (gạch ' + res.settled_bookings.length + ' buổi cũ trước).');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      exportCustomersExcel: function () {
        if (typeof XLSX === 'undefined') return;
        var self = this;
        var rows = this.filteredCustomers.map(function (c) {
          return {
            'Khách hàng': c.customer_name,
            'SĐT': c.phone,
            'Nhóm': self.formatCustomerGroup(c.customer_group),
            'Số buổi': c.total_sessions,
            'Đã chi': c.total_spent,
            'Còn nợ': c.total_debt,
            'Lần cuối': c.last_booking,
            'Buổi tới': c.next_booking
          };
        });
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'KhachHang');
        XLSX.writeFile(wb, 'KhachHang_CloudCourt_' + this.todayStr + '.xlsx');
      },

      /* ==================== THU CHI (OWNER) ==================== */
      onFinanceDateChange: function () {
        this.financePage = 1;
        if (this.financeFilter.startDate < this.cutoffDate) {
          var self = this;
          this.callGas('getTransactions', this.financeFilter).then(function (data) {
            self.remoteFinanceData = data;
          }).catch(function (err) { self.toast(err.message, 'error'); });
        } else {
          this.remoteFinanceData = null;
        }
      },
      openExpenseModal: function () {
        this.expenseModal.form = { amount: 0, category: 'MAINTENANCE', payment_method: 'CASH', tx_date: this.todayStr, recipient: '', description: '' };
        this.expenseModal.open = true;
      },
      submitCreateExpense: function () {
        var self = this;
        if (this.busyAction === 'createExpense') return;
        this.busyAction = 'createExpense';
        this.callGas('createExpense', Object.assign({}, this.expenseModal.form, { include_sync: true })).then(function () {
          self.busyAction = '';
          self.expenseModal.open = false;
          self.remoteFinanceData = null;
          self.financeTab = 'expense';
          self.toast('Đã ghi khoản chi.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      confirmDeleteTx: function (tx, fromBookingDetail) {
        var self = this;
        this.askConfirm(
          'Xóa giao dịch',
          'Xóa giao dịch ' + this.formatVnd(tx.amount) + ' (' + (tx.description || tx.customer_name) + ')? Nếu là tiền sân/cọc, công nợ lượt đặt sẽ tự hoàn tác.',
          function () {
            self.callGas('deleteTransaction', { txId: tx.tx_id, include_sync: true }).then(function (res) {
              self.remoteFinanceData = null;
              self.toast('Đã xóa giao dịch.');
              if (fromBookingDetail && res.reverted_booking_id) {
                self.openBookingDetail(res.reverted_booking_id, 'summary');
              }
            }).catch(function (err) {
              self.toast(err.message, 'error');
            });
          },
          'Xóa'
        );
      },
      exportFinanceExcel: function () {
        if (typeof XLSX === 'undefined') return;
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.computedFinance.incomes), 'TienThu');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.computedFinance.expenses), 'TienChi');
        XLSX.writeFile(wb, 'ThuChi_CloudCourt_' + this.financeFilter.startDate + '_' + this.financeFilter.endDate + '.xlsx');
      },

      /* ==================== BÁO CÁO 0MS & BIỂU ĐỒ CỘT ĐÔI / DOUGHNUT TÂM TỔNG ==================== */
      setReportPreset: function (preset) {
        var now = new Date(this.nowMs);
        if (preset === 'month') {
          this.reportFilter.startDate = this.todayStr.substring(0, 7) + '-01';
          this.reportFilter.endDate = this.todayStr;
        } else {
          var qStartMonth = Math.floor(now.getMonth() / 3) * 3;
          this.reportFilter.startDate = now.getFullYear() + '-' + pad2(qStartMonth + 1) + '-01';
          this.reportFilter.endDate = this.todayStr;
        }
        this.refreshReportsView();
      },
      refreshReportsView: function () {
        var self = this;
        if (this.reportFilter.startDate < this.cutoffDate) {
          this.callGas('getReports', this.reportFilter).then(function (data) {
            self.remoteReportData = data;
            self.$nextTick(function () { self.renderReportCharts(); });
          }).catch(function (err) { self.toast(err.message, 'error'); });
        } else {
          this.remoteReportData = null;
          this.$nextTick(function () { self.renderReportCharts(); });
        }
      },
      computeLocalReports: function () {
        var start = this.reportFilter.startDate || (this.todayStr.substring(0, 7) + '-01');
        var end = this.reportFilter.endDate || this.todayStr;
        var sportFilter = String(this.reportFilter.sportType || 'ALL').toUpperCase();

        var courts = [];
        var courtLookup = {};
        for (var c = 0; c < this.activeCourts.length; c++) {
          var ct = this.activeCourts[c];
          courtLookup[ct.court_id] = ct;
          if (sportFilter === 'ALL' || String(ct.sport_type).toUpperCase() === sportFilter) {
            courts.push(ct);
          }
        }

        var openMin = timeToMin(this.settings.open_time || '05:00');
        var closeMin = timeToMin(this.settings.close_time || '23:00');
        var openHour = Math.floor(openMin / 60);
        var closeHour = Math.ceil(closeMin / 60);
        var openHoursPerDay = Math.max(1, (closeMin - openMin) / 60);
        var numDays = Math.max(1, Math.round((parseDateMidday(end).getTime() - parseDateMidday(start).getTime()) / 86400000) + 1);

        var courtRev = 0, itemsRev = 0, bookedHours = 0, cancelledCount = 0;
        var perCourt = {};
        var weeklyMap = {};
        var cusSpend = {};
        var hoursList = [];
        for (var h = openHour; h < closeHour; h++) hoursList.push(h);

        var heatmapCounts = {};
        var dayOrder = [1, 2, 3, 4, 5, 6, 0];
        for (var di = 0; di < dayOrder.length; di++) {
          for (var hi = 0; hi < hoursList.length; hi++) heatmapCounts[dayOrder[di] + '_' + hoursList[hi]] = 0;
        }
        for (var ci = 0; ci < courts.length; ci++) {
          perCourt[courts[ci].court_id] = { court_id: courts[ci].court_id, court_name: courts[ci].court_name, amount: 0, sessions: 0, hours: 0 };
        }

        var totalWeeks = Math.min(16, Math.max(1, Math.ceil(numDays / 7)));
        for (var wi = 0; wi < totalWeeks; wi++) {
          var ws = addDays(start, wi * 7);
          weeklyMap[wi] = { idx: wi, label: this.formatShortDate(ws), amount: 0, court_amount: 0, items_amount: 0 };
        }

        for (var b = 0; b < this.allBookings.length; b++) {
          var bk = this.allBookings[b];
          if (bk.play_date < start || bk.play_date > end) continue;
          var courtObj = courtLookup[bk.court_id];
          if (!courtObj) continue;
          if (sportFilter !== 'ALL' && String(courtObj.sport_type).toUpperCase() !== sportFilter) continue;
          if (bk.status === 'CANCELLED') {
            cancelledCount++;
            continue;
          }
          var cFee = Math.max(0, Number(bk.court_fee || 0) - Number(bk.discount_amount || 0));
          var iFee = Number(bk.items_fee || 0);
          var tot = cFee + iFee;
          var dur = Number(bk.duration_hours || 0);
          courtRev += cFee;
          itemsRev += iFee;
          bookedHours += dur;

          if (perCourt[bk.court_id]) {
            perCourt[bk.court_id].amount += tot;
            perCourt[bk.court_id].sessions += 1;
            perCourt[bk.court_id].hours = Math.round((perCourt[bk.court_id].hours + dur) * 100) / 100;
          }

          var diffD = Math.max(0, Math.floor((parseDateMidday(bk.play_date).getTime() - parseDateMidday(start).getTime()) / 86400000));
          var wIdx = Math.floor(diffD / 7);
          if (!weeklyMap[wIdx]) {
            weeklyMap[wIdx] = { idx: wIdx, label: this.formatShortDate(addDays(start, wIdx * 7)), amount: 0, court_amount: 0, items_amount: 0 };
          }
          weeklyMap[wIdx].amount += tot;
          weeklyMap[wIdx].court_amount += cFee;
          weeklyMap[wIdx].items_amount += iFee;

          var ck = bk.customer_id || bk.customer_name;
          if (!cusSpend[ck]) cusSpend[ck] = { customer_name: bk.customer_name, phone: bk.customer_phone, sessions: 0, amount: 0 };
          cusSpend[ck].sessions += 1;
          cusSpend[ck].amount += tot;

          var dow = parseDateMidday(bk.play_date).getDay();
          var bsM = timeToMin(bk.start_time);
          var beM = timeToMin(bk.end_time);
          for (var hh = openHour; hh < closeHour; hh++) {
            if (bsM < (hh + 1) * 60 && hh * 60 < beM) {
              heatmapCounts[dow + '_' + hh] = (heatmapCounts[dow + '_' + hh] || 0) + 1;
            }
          }
        }

        var totalIn = 0, totalEx = 0;
        for (var t = 0; t < this.allTransactions.length; t++) {
          var tx = this.allTransactions[t];
          if (tx.tx_date < start || tx.tx_date > end) continue;
          var amt = Number(tx.amount || 0);
          if (String(tx.tx_type).toUpperCase() === 'INCOME') {
            totalIn += amt;
            if (tx.category === 'RETAIL_POS' && sportFilter === 'ALL') {
              itemsRev += amt;
              var rDiff = Math.max(0, Math.floor((parseDateMidday(tx.tx_date).getTime() - parseDateMidday(start).getTime()) / 86400000));
              var rIdx = Math.floor(rDiff / 7);
              if (!weeklyMap[rIdx]) {
                weeklyMap[rIdx] = { idx: rIdx, label: this.formatShortDate(addDays(start, rIdx * 7)), amount: 0, court_amount: 0, items_amount: 0 };
              }
              weeklyMap[rIdx].amount += amt;
              weeklyMap[rIdx].items_amount += amt;
            }
          } else {
            totalEx += amt;
          }
        }

        var capHours = Math.max(1, courts.length * openHoursPerDay * numDays);
        var occPct = Math.min(100, Math.round((bookedHours / capHours) * 1000) / 10);
        var weeklyArr = Object.keys(weeklyMap).map(function (k) { return weeklyMap[k]; }).sort(function (a, b) { return a.idx - b.idx; });
        var courtArr = Object.keys(perCourt).map(function (k) { return perCourt[k]; });
        var topCus = Object.keys(cusSpend).map(function (k) { return cusSpend[k]; }).sort(function (a, b) { return b.amount - a.amount; }).slice(0, 10);

        var maxHeat = 0;
        Object.keys(heatmapCounts).forEach(function (hk) { if (heatmapCounts[hk] > maxHeat) maxHeat = heatmapCounts[hk]; });

        return {
          kpis: {
            total_revenue: Math.round(courtRev + itemsRev),
            court_revenue: Math.round(courtRev),
            items_revenue: Math.round(itemsRev),
            booked_hours: Math.round(bookedHours * 10) / 10,
            capacity_hours: Math.round(capHours),
            occupancy_pct: occPct,
            total_expense: Math.round(totalEx),
            net_profit: Math.round(totalIn - totalEx),
            total_debt: Math.round(this.totalCustomersDebt),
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
          top_customers: topCus
        };
      },
      renderReportCharts: function () {
        if (typeof Chart === 'undefined' || !this.user || this.user.role !== 'OWNER') return;
        var weeklyCanvas = document.getElementById('chart-weekly-bar');
        var courtCanvas = document.getElementById('chart-court-doughnut');
        var wList = this.reportData.weekly_revenue || [];
        var cList = this.reportData.court_revenue || [];

        if (weeklyCanvas) {
          if (weeklyChartInst) weeklyChartInst.destroy();
          weeklyChartInst = new Chart(weeklyCanvas.getContext('2d'), {
            type: 'bar',
            plugins: [barValueLabelsPlugin],
            data: {
              labels: wList.map(function (w) { return w.label; }),
              datasets: [
                {
                  label: 'Tiền sân',
                  data: wList.map(function (w) { return w.court_amount !== undefined ? w.court_amount : w.amount; }),
                  backgroundColor: '#0f6e56',
                  borderRadius: 6,
                  maxBarThickness: 28
                },
                {
                  label: 'Nước, thuê đồ',
                  data: wList.map(function (w) { return w.items_amount || 0; }),
                  backgroundColor: '#e5a93b',
                  borderRadius: 6,
                  maxBarThickness: 28
                }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              layout: { padding: { top: 18 } },
              plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, usePointStyle: true } } },
              scales: {
                y: { display: false, beginAtZero: true },
                x: { grid: { display: false } }
              }
            }
          });
        }
        if (courtCanvas) {
          if (courtChartInst) courtChartInst.destroy();
          var totalCourtSum = cList.reduce(function (acc, x) { return acc + Number(x.amount || 0); }, 0);
          courtChartInst = new Chart(courtCanvas.getContext('2d'), {
            type: 'doughnut',
            plugins: [doughnutCenterPlugin],
            data: {
              labels: cList.map(function (c) { return c.court_name; }),
              datasets: [{
                data: cList.map(function (c) { return c.amount; }),
                backgroundColor: this.chartColors,
                borderWidth: 2,
                borderColor: '#ffffff'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '64%',
              plugins: {
                legend: { display: false },
                snmCenterText: this.formatCompactVnd(totalCourtSum)
              }
            }
          });
        }
      },
      getCourtSharePct: function (amt) {
        var sum = (this.reportData.court_revenue || []).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
        if (sum <= 0) return 0;
        return Math.round((Number(amt || 0) / sum) * 100);
      },
      getHeatClass: function (cnt) {
        if (!cnt) return 'heat-0';
        var max = this.reportData.heatmap.maxCount || 1;
        var ratio = cnt / max;
        if (ratio >= 0.85) return 'heat-5';
        if (ratio >= 0.65) return 'heat-4';
        if (ratio >= 0.45) return 'heat-3';
        if (ratio >= 0.25) return 'heat-2';
        return 'heat-1';
      },
      openHeatmapCell: function (day, hour) {
        var start = this.reportFilter.startDate;
        var end = this.reportFilter.endDate;
        var sf = this.reportFilter.sportType;
        var self = this;
        var items = this.allBookings.filter(function (b) {
          if (b.status === 'CANCELLED') return false;
          if (b.play_date < start || b.play_date > end) return false;
          if (parseDateMidday(b.play_date).getDay() !== day.dow) return false;
          var ct = self.courtsList.find(function (c) { return c.court_id === b.court_id; });
          if (sf !== 'ALL' && (!ct || ct.sport_type !== sf)) return false;
          return timeToMin(b.start_time) < (hour + 1) * 60 && hour * 60 < timeToMin(b.end_time);
        }).map(function (b) {
          return Object.assign({}, b, { court_name: self.getCourtName(b.court_id) });
        });
        this.heatmapModal = {
          open: true,
          title: day.label + ', ' + pad2(hour) + ':00 – ' + pad2(hour + 1) + ':00',
          items: items
        };
      },
      getTopCustomerPct: function (amount) {
        var max = this.reportData.top_customers[0] ? this.reportData.top_customers[0].amount : 1;
        return Math.max(5, Math.round((amount / Math.max(1, max)) * 100));
      },
      printReport: function () {
        document.body.classList.add('printing-report');
        window.print();
        setTimeout(function () { document.body.classList.remove('printing-report'); }, 500);
      },
      exportReportsExcel: function () {
        if (typeof XLSX === 'undefined') return;
        var wb = XLSX.utils.book_new();
        var kpiRows = [
          { 'Chỉ tiêu': 'Tổng doanh thu', 'Giá trị': this.reportData.kpis.total_revenue },
          { 'Chỉ tiêu': 'Tiền sân', 'Giá trị': this.reportData.kpis.court_revenue },
          { 'Chỉ tiêu': 'Tiền nước/thuê đồ', 'Giá trị': this.reportData.kpis.items_revenue },
          { 'Chỉ tiêu': 'Tỷ lệ lấp sân (%)', 'Giá trị': this.reportData.kpis.occupancy_pct },
          { 'Chỉ tiêu': 'Sau chi phí', 'Giá trị': this.reportData.kpis.net_profit },
          { 'Chỉ tiêu': 'Khách còn nợ', 'Giá trị': this.reportData.kpis.total_debt }
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiRows), 'TongHop');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.reportData.court_revenue), 'TheoSan');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.reportData.top_customers), 'TopKhach');
        XLSX.writeFile(wb, 'BaoCao_CloudCourt_' + this.reportFilter.startDate + '_' + this.reportFilter.endDate + '.xlsx');
      },

      /* ==================== CÀI ĐẶT & NGƯỜI DÙNG (OWNER) ==================== */
      saveVenueSettings: function () {
        var self = this;
        if (this.busyAction === 'saveSettings') return;
        this.bankPicker.open = false;
        var matched = matchBankEntry(this.settingsForm.bank_bin);
        if (matched) this.settingsForm.bank_bin = matched.bin;
        this.busyAction = 'saveSettings';
        this.callGas('updateSettings', { settings: this.settingsForm, include_sync: true }).then(function () {
          self.busyAction = '';
          self.toast('Đã lưu cấu hình sân.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      openCourtModal: function (ct) {
        this.courtModal.form = ct ? Object.assign({}, ct) : { court_id: '', court_name: '', sport_type: 'BADMINTON', sort_order: this.courtsList.length + 1, is_active: true, note: '' };
        this.courtModal.open = true;
      },
      submitSaveCourt: function () {
        var self = this;
        if (this.busyAction === 'saveCourt') return;
        this.busyAction = 'saveCourt';
        this.callGas('saveCourt', Object.assign({}, this.courtModal.form, { include_sync: true })).then(function () {
          self.busyAction = '';
          self.courtModal.open = false;
          self.toast('Đã lưu thông tin sân.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      confirmDeleteCourt: function (ct) {
        var self = this;
        this.askConfirm('Xóa sân', 'Xóa sân "' + ct.court_name + '" khỏi danh sách?', function () {
          self.callGas('deleteCourt', { courtId: ct.court_id, include_sync: true }).then(function () {
            self.toast('Đã xóa sân.');
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, 'Xóa');
      },
      getPricingBars: function (sport, dayType) {
        return this.pricingList
          .filter(function (r) { return r.sport_type === sport && r.day_type === dayType; })
          .map(function (r) {
            var s = timeToMin(r.start_time) / (24 * 60) * 100;
            var e = timeToMin(r.end_time) / (24 * 60) * 100;
            return {
              rule_id: r.rule_id,
              title: r.start_time + '–' + r.end_time + ': ' + Number(r.price_per_hour).toLocaleString('vi-VN') + 'đ/h',
              shortLabel: Math.round(r.price_per_hour / 1000) + 'k · ' + r.start_time,
              style: { left: s + '%', width: Math.max(2, e - s) + '%', backgroundColor: r.is_peak ? '#86efac' : (r.color_hex || '#bbf7d0') }
            };
          });
      },
      openPricingModal: function (pr) {
        this.pricingModal.form = pr ? Object.assign({}, pr) : { rule_id: '', sport_type: 'BADMINTON', day_type: 'WEEKDAY', start_time: '05:00', end_time: '17:00', price_per_hour: 80000, is_peak: false, color_hex: '#dcfce7' };
        this.pricingModal.open = true;
      },
      submitSavePricing: function () {
        var self = this;
        if (this.busyAction === 'savePricing') return;
        this.busyAction = 'savePricing';
        this.callGas('savePricingRule', Object.assign({}, this.pricingModal.form, { include_sync: true })).then(function () {
          self.busyAction = '';
          self.pricingModal.open = false;
          self.toast('Đã lưu khung giá.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      deletePricing: function (ruleId) {
        var self = this;
        this.askConfirm('Xóa khung giá', 'Xóa khung giá này?', function () {
          self.callGas('deletePricingRule', { ruleId: ruleId, include_sync: true }).then(function () {
            self.toast('Đã xóa khung giá.');
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, 'Xóa');
      },
      loadUsers: function () {
        var self = this;
        this.callGas('manageUsers', { subAction: 'list' }).then(function (res) {
          self.usersList = res.users || [];
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      openUserModal: function (u) {
        this.userModal.form = u ? Object.assign({}, u) : { user_id: '', full_name: '', username: '', password: '', phone: '', role: 'STAFF', is_active: true };
        this.userModal.open = true;
      },
      submitSaveUser: function () {
        var self = this;
        if (this.busyAction === 'saveUser') return;
        this.busyAction = 'saveUser';
        var payload = Object.assign({ subAction: this.userModal.form.user_id ? 'update' : 'create' }, this.userModal.form);
        this.callGas('manageUsers', payload).then(function () {
          self.busyAction = '';
          self.userModal.open = false;
          self.toast('Đã lưu người dùng.');
          self.loadUsers();
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },
      toggleUserActive: function (u) {
        var self = this;
        this.callGas('manageUsers', { subAction: 'update', user_id: u.user_id, is_active: !u.is_active }).then(function () {
          self.toast(!u.is_active ? 'Đã mở lại quyền đăng nhập.' : 'Đã khóa tài khoản nhân viên.');
          self.loadUsers();
        }).catch(function (err) {
          self.toast(err.message, 'error');
        });
      },
      confirmDeleteUser: function (u) {
        var self = this;
        this.askConfirm('Xóa người dùng', 'Xóa tài khoản "' + u.full_name + '" (' + u.username + ')?', function () {
          self.callGas('manageUsers', { subAction: 'delete', user_id: u.user_id }).then(function () {
            self.toast('Đã xóa người dùng.');
            self.loadUsers();
          }).catch(function (err) {
            self.toast(err.message, 'error');
          });
        }, 'Xóa');
      },
      openResetPwdModal: function (u) {
        this.resetPwdModal = { open: true, user_id: u.user_id, username: u.username, new_password: '' };
      },
      submitResetPwd: function () {
        var self = this;
        if (this.busyAction === 'resetPwd') return;
        this.busyAction = 'resetPwd';
        this.callGas('manageUsers', {
          subAction: 'resetPassword',
          user_id: this.resetPwdModal.user_id,
          new_password: this.resetPwdModal.new_password
        }).then(function () {
          self.busyAction = '';
          self.resetPwdModal.open = false;
          self.toast('Đã đặt lại mật khẩu thành công.');
        }).catch(function (err) {
          self.busyAction = '';
          self.toast(err.message, 'error');
        });
      },

      /* ==================== COMMAND PALETTE 0MS (Ctrl+K) ==================== */
      openCommandPalette: function () {
        var self = this;
        this.cmdModal.open = true;
        this.cmdModal.query = '';
        this.$nextTick(function () {
          if (self.$refs.cmdInput) self.$refs.cmdInput.focus();
        });
      }
    }
  });

  app.mount('#app');
})();
