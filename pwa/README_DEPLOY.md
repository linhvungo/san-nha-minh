# Hướng dẫn triển khai PWA "Sân Trên Mây - CloudCourt" lên Cloudflare Pages

Thư mục này là bản **Frontend PWA tĩnh** kết nối về Backend **Google Apps Script + Google Sheets** qua hàm `doPost(e)`.
Sau khi triển khai:
- **Không còn thanh cảnh báo** *"Ứng dụng này do một người dùng Google Apps Script tạo"*.
- **Bấm được nút "Cài đặt" trên Chrome Android** (chạy toàn màn hình, không thanh địa chỉ, icon riêng của **Sân Trên Mây - CloudCourt**).
- **Không cần đẩy code lên GitHub** nếu dùng cách kéo thả (Direct Upload).

## Danh sách file
- `index.html`, `styles.css`, `app.js` — Giao diện SPA (đã tự động gỡ nút tài khoản mẫu `123456`).
- `config.js` — Chứa URL WebApp Google Apps Script (`/exec`) làm Backend API.
- `manifest.webmanifest`, `sw.js`, `icons/` — Cấu hình PWA & Service Worker chuẩn Chrome Android / iOS.
- `_headers` — Cấu hình header HTTP & cache cho Cloudflare Pages.

---

## Cách 1: Kéo thả trực tiếp (Direct Upload — Nhanh nhất, không cần GitHub)
1. Đăng nhập https://dash.cloudflare.com/ → chọn **Workers & Pages** → **Create**.
2. Chọn tab **Pages** → bấm **Upload assets** (Direct Upload).
3. Đặt tên dự án (ví dụ: `san-tren-may-cloudcourt`) → **Create project**.
4. Kéo thả toàn bộ **nội dung bên trong thư mục `pwa/`** (hoặc chọn thư mục `pwa`) vào ô tải lên → bấm **Deploy site**.
5. Mở link `https://<ten-du-an>.pages.dev` trên **Chrome Android** → menu `⋮` → **Thêm vào màn hình chính** → bấm **Cài đặt**.

*(Mẹo: Bạn có thể gắn thêm tên miền riêng miễn phí ở mục **Custom domains** trong dự án Pages.)*

## Cách 2: Kết nối Repo GitHub Private (Tự động cập nhật)
1. Đẩy thư mục `pwa/` vào một repo GitHub ở chế độ **Private**.
2. Trên Cloudflare Pages chọn **Connect to Git** → chọn repo đó.
3. Cấu hình build:
   - Framework preset: **None**
   - Build command: *(để trống)*
   - Build output directory: `pwa` (hoặc `/` nếu thư mục gốc của repo chứa thẳng `index.html`).

---

## Cập nhật lại sau khi sửa code trong `gas-app/`
Mỗi khi chỉnh giao diện trong `gas-app/`, chạy lệnh sau ở thư mục gốc dự án để sinh lại `pwa/`:
```bash
python scripts/build-pwa.py
```
Sau đó tải lại thư mục `pwa/` lên Cloudflare Pages (hoặc `git push` nếu dùng Cách 2).

## Bảo mật bắt buộc trước khi dùng thực tế
- Vào **Cài đặt → Người dùng** trên app để **đổi mật khẩu mạnh** cho cả `admin` và `staff` (không để `123456`).
- URL API hiện cấu hình sẵn trong `config.js`:
  `https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec`
