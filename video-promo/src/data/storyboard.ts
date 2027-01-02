import { BeatSpec } from '../components/TutorialScene';
import { THEME } from '../theme';

export const SCENE_BEATS: Record<string, BeatSpec[]> = {
  // Scene 02: Cài đặt ban đầu & 50 ngân hàng VietQR + Danh sách sân + Bảng giá 24h
  scene_02_setup: [
    {
      startPct: 0.0,
      endPct: 0.24,
      kind: 'page',
      src: 'captures/03_settings_info.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.5, cx: 880, cy: 480, zoom: 1.15 },
        { pct: 1, cx: 880, cy: 480, zoom: 1.18 },
      ],
      spotlights: [
        { x: 300, y: 225, w: 960, h: 255, startPct: 0.15, endPct: 0.92, label: 'Thông tin cụm sân & Giờ mở cửa' },
      ],
      callout: {
        title: 'Thiết lập 1 lần dùng mãi',
        detail: 'Điền tên sân, hotline, địa chỉ gửi Zalo & giờ hoạt động',
      },
    },
    {
      startPct: 0.24,
      endPct: 0.56,
      kind: 'page',
      src: 'captures/04_settings_banks.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.08 },
        { pct: 0.45, cx: 740, cy: 610, zoom: 1.38 },
        { pct: 1, cx: 760, cy: 620, zoom: 1.4 },
      ],
      spotlights: [
        { x: 320, y: 425, w: 590, h: 525, startPct: 0.12, endPct: 0.92, label: '50 Ngân hàng VietQR + Tìm kiếm tức thì', color: THEME.brandBright },
      ],
      callout: {
        title: 'Chọn sẵn 50 Ngân hàng VietQR',
        detail: 'Có ô tìm nhanh & nhóm phổ biến (VCB, MB, HDBank, TCB...)',
      },
    },
    {
      startPct: 0.56,
      endPct: 0.76,
      kind: 'page',
      src: 'captures/05_settings_courts.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.04 },
        { pct: 1, cx: 960, cy: 520, zoom: 1.14 },
      ],
      callout: {
        title: 'Khai báo danh sách sân',
        detail: 'Hỗ trợ cả sân Cầu lông & Pickleball linh hoạt theo cụm',
      },
    },
    {
      startPct: 0.76,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/06_settings_pricing.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.6, cx: 960, cy: 520, zoom: 1.15 },
        { pct: 1, cx: 960, cy: 520, zoom: 1.18 },
      ],
      callout: {
        title: 'Bảng giá 24h & Lịch sử bất biến',
        detail: 'Ngày thường / Cuối tuần, lễ +20%, cố định -10%',
        accent: THEME.amber,
      },
    },
  ],

  // Scene 03: Bước 1 — Sơ đồ sân trực quan (4 KPI + 4 trạng thái màu + Cột phải)
  scene_03_court_map: [
    {
      startPct: 0.0,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/02_court_map.png',
      cam: [
        { pct: 0.0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.14, cx: 1080, cy: 230, zoom: 1.24 }, // KPI row
        { pct: 0.34, cx: 650, cy: 480, zoom: 1.26 },  // Đang chơi (Cầu lông 1)
        { pct: 0.56, cx: 660, cy: 820, zoom: 1.32 },  // Sắp hết giờ (vàng) & Quá giờ (đỏ + chuông)
        { pct: 0.78, cx: 1560, cy: 620, zoom: 1.24 }, // Cột phải: Sắp tới & Đang chơi chưa thu
        { pct: 0.94, cx: 960, cy: 540, zoom: 1.0 },   // Pull back overview
        { pct: 1.0, cx: 960, cy: 540, zoom: 1.0 },
      ],
      spotlights: [
        { x: 295, y: 175, w: 1580, h: 102, startPct: 0.12, endPct: 0.30, label: '4 KPI vận hành theo thời gian thực' },
        { x: 298, y: 658, w: 360, h: 356, startPct: 0.48, endPct: 0.70, label: 'Sắp hết giờ (Vàng)', color: THEME.amber },
        { x: 668, y: 658, w: 360, h: 356, startPct: 0.54, endPct: 0.74, label: 'Quá giờ (Nháy đỏ + Chuông)', color: THEME.red },
        { x: 1408, y: 294, w: 468, h: 722, startPct: 0.74, endPct: 0.92, label: 'Sắp tới & Đang chơi chưa thu', color: THEME.sky },
      ],
    },
  ],

  // Scene 04: Bước 2 — Đặt sân siêu tốc & Mã VietQR phóng to 384px
  scene_04_booking: [
    {
      startPct: 0.0,
      endPct: 0.32,
      kind: 'clip',
      src: 'captures/clips/clip_booking_qr.mp4',
      callout: {
        title: 'Thao tác đặt sân thực tế',
        detail: 'Chọn thời lượng nhanh 1h / 1h30 / 2h / 3h · Cắt khung giá tự động',
      },
    },
    {
      startPct: 0.32,
      endPct: 0.68,
      kind: 'page',
      src: 'captures/07_booking_modal.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.5, cx: 960, cy: 580, zoom: 1.25 },
        { pct: 1, cx: 960, cy: 610, zoom: 1.28 },
      ],
      spotlights: [
        { x: 620, y: 390, w: 680, h: 400, startPct: 0.25, endPct: 0.92, label: 'Cọc chuyển khoản tự sinh VietQR cỡ lớn' },
      ],
      callout: {
        title: 'Tự tách khung giờ & Lưu khách mới',
        detail: 'Tích "Khách vào sân chơi luôn" để mở sân ngay lập tức',
      },
    },
    {
      startPct: 0.68,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/08_booking_qr_zoom.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.5, cx: 960, cy: 540, zoom: 1.18 },
        { pct: 1, cx: 960, cy: 540, zoom: 1.2 },
      ],
      callout: {
        title: 'Bấm phóng to VietQR toàn màn hình',
        detail: 'Khách đứng xa quầy vẫn quét chuyển khoản cực nhanh',
        accent: THEME.brandBright,
      },
    },
  ],

  // Scene 05: Bước 3 — Nhận sân, Gọi nước & Thu tiền chia đều N người
  scene_05_checkin_pos: [
    {
      startPct: 0.0,
      endPct: 0.48,
      kind: 'page',
      src: 'captures/09_session_pos.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.55, cx: 960, cy: 560, zoom: 1.2 },
        { pct: 1, cx: 960, cy: 560, zoom: 1.22 },
      ],
      callout: {
        title: 'Gọi nước & Thuê vợt ngay trên phiếu sân',
        detail: 'Tự cộng vào hóa đơn và trừ tồn kho tức thì',
      },
    },
    {
      startPct: 0.48,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/10_checkout_split.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.5, cx: 960, cy: 550, zoom: 1.22 },
        { pct: 1, cx: 960, cy: 560, zoom: 1.24 },
      ],
      callout: {
        title: 'Thu tiền chia đều N người & Tính tiền thối',
        detail: 'Xác nhận thu tiền là giải phóng sân ngay lập tức',
        accent: THEME.brandBright,
      },
    },
  ],

  // Scene 06: Bước 4 — Lịch đặt sân Timeline (Ngày & Tuần) + Cố định hàng tuần
  scene_06_schedule_fixed: [
    {
      startPct: 0.0,
      endPct: 0.42,
      kind: 'page',
      src: 'captures/11_schedule_day.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.5, cx: 1020, cy: 540, zoom: 1.22 },
        { pct: 1, cx: 1060, cy: 580, zoom: 1.24 },
      ],
      callout: {
        title: 'Timeline Ngày & Kéo-thả đổi giờ/sân',
        detail: 'Vạch đỏ giờ hiện tại · Vùng vàng giờ cao điểm · Chống trùng lịch',
        accent: THEME.amber,
      },
    },
    {
      startPct: 0.42,
      endPct: 0.64,
      kind: 'page',
      src: 'captures/12_schedule_week.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 1, cx: 960, cy: 540, zoom: 1.12 },
      ],
      callout: {
        title: 'Chế độ xem Tuần toàn cảnh',
        detail: 'Nắm trọn mật độ đặt sân suốt 7 ngày, hỗ trợ kéo-thả trực tiếp',
      },
    },
    {
      startPct: 0.64,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/13_fixed_booking.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.55, cx: 960, cy: 540, zoom: 1.24 },
        { pct: 1, cx: 960, cy: 560, zoom: 1.26 },
      ],
      callout: {
        title: 'Đặt cố định T3 & T5 × 12 tuần',
        detail: 'Tự giảm 10%, quét trùng lịch 0ms & tự bỏ qua ngày kẹt sân',
        accent: THEME.brandBright,
      },
    },
  ],

  // Scene 07: Bước 5 — Ghép kèo
  scene_07_matchmaking: [
    {
      startPct: 0.0,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/14_matchmaking.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.45, cx: 880, cy: 480, zoom: 1.24 },
        { pct: 0.8, cx: 1080, cy: 520, zoom: 1.24 },
        { pct: 1, cx: 960, cy: 540, zoom: 1.04 },
      ],
      callout: {
        title: 'Ghép kèo & Chép tin tuyển Zalo 1 chạm',
        detail: 'Theo dõi trình độ, slot còn thiếu và thu lẻ từng người chơi',
      },
    },
  ],

  // Scene 08: Bước 6 — Nước, thuê đồ & Kho trên cùng 1 trang
  scene_08_inventory: [
    {
      startPct: 0.0,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/15_pos_inventory.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.35, cx: 980, cy: 330, zoom: 1.26 }, // Quầy POS nửa trên
        { pct: 0.72, cx: 1020, cy: 790, zoom: 1.26 }, // Bảng kho & cảnh báo đỏ nửa dưới
        { pct: 1.0, cx: 960, cy: 540, zoom: 1.02 },
      ],
      callout: {
        title: 'Bán lẻ 1 chạm & Quản lý Kho cùng 1 trang',
        detail: 'Cảnh báo tồn thấp màu đỏ · Nhập kho tự ghi chi phí vào sổ',
        accent: THEME.red,
      },
    },
  ],

  // Scene 09: Bước 7 — Khách hàng, Công nợ & Thu nợ FIFO
  scene_09_customers_debt: [
    {
      startPct: 0.0,
      endPct: 0.45,
      kind: 'page',
      src: 'captures/16_customers_list.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 1, cx: 1060, cy: 460, zoom: 1.18 },
      ],
      callout: {
        title: 'Phân nhóm khách & Lọc đang còn nợ',
        detail: 'Lưu tự động số buổi, tổng chi tiêu & xuất Excel 1 chạm',
      },
    },
    {
      startPct: 0.45,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/17_customer_drawer.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.5, cx: 1090, cy: 510, zoom: 1.14 },
        { pct: 1, cx: 1100, cy: 510, zoom: 1.15 },
      ],
      callout: {
        title: 'Ngăn kéo lịch sử & Thu nợ FIFO',
        detail: 'Tự động gạch nợ từ buổi cũ nhất trước, minh bạch tuyệt đối',
        accent: THEME.red,
      },
    },
  ],

  // Scene 10: Bước 8 — Sổ Thu chi minh bạch
  scene_10_cashbook: [
    {
      startPct: 0.0,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/18_cashbook.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.35, cx: 1060, cy: 250, zoom: 1.24 }, // 4 KPI Thu / Chi / Ròng / TM vs CK
        { pct: 0.78, cx: 1060, cy: 620, zoom: 1.18 }, // Bảng giao dịch có tên người thu
        { pct: 1.0, cx: 960, cy: 540, zoom: 1.02 },
      ],
      callout: {
        title: 'Đối soát Tiền mặt & Chuyển khoản cuối ca',
        detail: 'Ghi nhận tự động mọi giao dịch và các khoản chi điện, nước, sửa sân',
      },
    },
  ],

  // Scene 11: Bước 9 — Báo cáo doanh thu & Heatmap khung giờ vàng
  scene_11_reports: [
    {
      startPct: 0.0,
      endPct: 0.52,
      kind: 'page',
      src: 'captures/19_reports_top.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
        { pct: 0.4, cx: 1060, cy: 290, zoom: 1.2 },
        { pct: 0.85, cx: 1060, cy: 690, zoom: 1.2 },
        { pct: 1, cx: 1060, cy: 690, zoom: 1.2 },
      ],
      callout: {
        title: 'Tách doanh thu Sân vs Nước · Lãi ròng thực tế',
        detail: 'Biểu đồ cột đôi tuần & biểu đồ tròn tâm tổng trực quan',
      },
    },
    {
      startPct: 0.52,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/20_reports_heatmap.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.02 },
        { pct: 0.55, cx: 1060, cy: 560, zoom: 1.24 },
        { pct: 1, cx: 1060, cy: 560, zoom: 1.26 },
      ],
      callout: {
        title: 'Heatmap khung giờ đông / vắng',
        detail: 'Nhìn một phát biết giờ nào kín sân, giờ nào cần khuyến mãi',
        accent: THEME.amber,
      },
    },
  ],

  // Scene 12: Phân quyền Nhân viên, Mobile & Đồng bộ Data Version + Ctrl+K
  scene_12_roles_mobile_sync: [
    {
      startPct: 0.0,
      endPct: 0.46,
      kind: 'role_compare',
      src: 'captures/18_cashbook.png',
      callout: {
        title: 'Phân quyền Chủ sân & Nhân viên',
        detail: 'Lưu rõ tên người thu tiền · Chỉ Chủ sân mới xóa sửa được',
        accent: THEME.sky,
      },
    },
    {
      startPct: 0.46,
      endPct: 0.80,
      kind: 'mobile_split',
      src: 'captures/02_court_map.png',
      mobileSrc: 'captures/24_mobile_court_map.png',
      mobileLabel: 'Đồng bộ đa thiết bị Data Version',
      callout: {
        title: 'Mượt trên Điện thoại · Không cần tải App',
        detail: 'Thanh điều hướng dưới + Nút (+) nổi · Tự đồng bộ máy tính & điện thoại',
        accent: THEME.brandBright,
      },
    },
    {
      startPct: 0.80,
      endPct: 1.0,
      kind: 'page',
      src: 'captures/23_ctrl_k.png',
      cam: [
        { pct: 0, cx: 960, cy: 540, zoom: 1.04 },
        { pct: 1, cx: 960, cy: 460, zoom: 1.24 },
      ],
      callout: {
        title: 'Phím tắt Ctrl + K tìm nhanh toàn app',
        detail: 'Tìm khách quen, số điện thoại & lịch hẹn sắp tới trong chớp mắt',
      },
    },
  ],
};
