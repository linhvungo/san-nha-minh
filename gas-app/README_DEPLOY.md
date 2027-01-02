# Hướng dẫn triển khai WebApp "Sân Trên Mây - CloudCourt" v1.0 lên Google Sheets

Bộ mã nguồn trong thư mục này đã sẵn sàng triển khai thực tế (`clasp`-ready), không chứa placeholder.

## Danh sách file trong bộ mã nguồn
- `appsscript.json` — Khai báo múi giờ `Asia/Ho_Chi_Minh`, runtime V8 và quyền chạy WebApp.
- `DbHelper.gs` — Lớp đọc/ghi Google Sheets theo **Header Mapping** (chống gãy khi chèn cột), `LockService` và `CacheService`.
- `Code.gs` — Entrypoint `doGet()`, `include()`, bộ định tuyến `apiDispatcher()` và `setupDatabase()` tự tạo đủ 10 trang tính + dữ liệu mẫu.
- `AuthService.gs` — Đăng nhập, băm mật khẩu SHA-256 có salt, Session Token TTL và phân quyền `OWNER` / `STAFF`.
- `BookingService.gs` — Tính tiền cắt khung 15 phút, kiểm tra trùng lịch, đặt cố định hàng tuần (`dryRun` + bỏ qua ngày trùng), kéo-thả lịch, gia hạn +30p, thu tiền & trả sân.
- `MatchmakingService.gs` — Ghép kèo, thêm/xóa người chơi, thu lẻ từng người, mẫu tin tuyển Zalo.
- `PosInventoryService.gs` — Bán lẻ POS, gọi món theo sân, tự trừ kho, ẩn giá vốn với `STAFF`, nhập kho tự ghi phiếu chi.
- `CustomerFinanceService.gs` — Quản lý khách hàng, gạch công nợ tự động FIFO, Sổ Thu Chi, Báo cáo KPI/Chart/Heatmap và Cài đặt hệ thống.
- `styles.html` — Giao diện sáng thoáng xanh lá `#16a34a`, hiệu ứng nháy đỏ quá giờ, heatmap và mẫu in hóa đơn nhiệt K80.
- `index.html` — Khung giao diện SPA responsive Desktop Sidebar & Mobile Bottom Nav.
- `scripts.html` — Quản lý trạng thái Vue 3, đồng hồ thời gian thực mỗi giây, âm báo Web Audio, VietQR, Chart.js, xuất Excel SheetJS và phím tắt `Ctrl+K`.

## Cách 1: Dán trực tiếp trên Google Sheets (Nhanh nhất)
1. Tạo một file **Google Sheets** mới (trắng hoàn toàn).
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Trong mục **Cài đặt dự án (Project Settings)**, bật *"Hiển thị tệp kê khai appsscript.json trong trình chỉnh sửa"*, rồi dán nội dung `appsscript.json`.
4. Tạo lần lượt các file script (`.gs`): `DbHelper`, `Code`, `AuthService`, `BookingService`, `MatchmakingService`, `PosInventoryService`, `CustomerFinanceService` và dán đúng nội dung tương ứng.
5. Tạo lần lượt 3 file HTML (`.html`): `styles`, `index`, `scripts` và dán đúng nội dung tương ứng.
6. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**:
   - Loại: **Ứng dụng web (Web app)**
   - Thực thi dưới dạng: **Tôi (Me)**
   - Ai có quyền truy cập: **Bất kỳ ai (Anyone)**
7. Mở URL WebApp vừa cấp. Lần mở đầu tiên hệ thống tự chạy `setupDatabase()` tạo đủ 10 trang tính kèm dữ liệu mẫu.

## Cách 2: Đẩy bằng `clasp`
```bash
npm install -g @google/clasp
clasp login
clasp create --type sheets --title "Sân Trên Mây - CloudCourt"
clasp push --force
clasp deploy --description "San Tren May - CloudCourt v1.0"
```

## Tài khoản đăng nhập mẫu
- **Chủ sân (`OWNER`):** `admin` / `123456`
- **Nhân viên (`STAFF`):** `staff` / `123456`

*(Sau khi đăng nhập bằng `admin`, hãy vào **Cài đặt → Người dùng** để đổi mật khẩu và **Cài đặt → Thông tin sân & QR** để cập nhật số tài khoản VietQR thực tế.)*
