# TECHNICAL SPECIFICATION: WEBAPP QUẢN LÝ SÂN CẦU LÔNG & PICKLEBALL ("SÂN TRÊN MÂY - CLOUDCOURT" v1.0)

## 1. VAI TRÒ & MỤC TIÊU HỆ THỐNG
Bạn là Senior Full-Stack Engineer chuyên về Google Apps Script (GAS) và Single-Page Application (SPA). Nhiệm vụ của bạn là xây dựng trọn bộ mã nguồn hoàn chỉnh (production-ready, không dùng placeholder hay `// TODO`) cho phần mềm **Quản Lý Sân Cầu Lông & Pickleball** chạy hoàn toàn trên nền tảng **Google Apps Script + Google Sheets**.

- **Múi giờ hệ thống:** `Asia/Ho_Chi_Minh` (GMT+7).
- **Đơn vị tiền tệ:** `VNĐ` (định dạng phân tách hàng nghìn `120.000 đ`).
- **Đa ngôn ngữ:** Hỗ trợ chuyển đổi `VN` / `EN` trên giao diện (ẩn nút đổi ngôn ngữ đối với tài khoản Nhân viên).
- **Thiết bị hỗ trợ:** Responsive 100% cho Desktop (Sidebar trái) và Mobile đứng tại quầy (Bottom Navigation Bar).

---

## 2. KIẾN TRÚC KỸ THUẬT & CẤU TRÚC THƯ MỤC (CLASP-READY)

### 2.1. Tech Stack
- **Backend:** Google Apps Script (V8 Runtime), giao tiếp bất đồng bộ qua `google.script.run` (bọc Promise ở Frontend).
- **Database:** Google Sheets (`SpreadsheetApp.getActiveSpreadsheet()`).
- **Frontend:** HTML5 + Tailwind CSS (CDN) + Alpine.js hoặc Vue 3 (CDN) + Chart.js (CDN) + Lucide/Phosphor Icons (CDN). Toàn bộ CSS và JS tách thành file `.html` riêng và nhúng vào `index.html` qua hàm `include(filename)`.

### 2.2. Cấu trúc file dự án
- `appsscript.json`: Khai báo timezone `Asia/Ho_Chi_Minh`, `webapp` (`executeAs: "USER_DEPLOYING"`, `access: "ANYONE_ANONYMOUS"`).
- `Code.gs`: Entrypoint `doGet()`, hàm `include()`, bộ định tuyến API chung `apiDispatcher(action, payload, token)` và hàm khởi tạo CSDL mẫu `setupDatabase()`.
- `DbHelper.gs`: Lớp Data Access Layer đọc/ghi Google Sheets theo **Tên Cột (Header Mapping)**, tích hợp `LockService` và `CacheService`.
- `AuthService.gs`: Đăng nhập, băm mật khẩu SHA-256 (`Utilities.computeDigest`), cấp/xác thực Session Token, kiểm tra phân quyền RBAC (`OWNER` vs `STAFF`) và cờ khóa tài khoản.
- `BookingService.gs`: Thuật toán tính tiền cắt khung giờ, kiểm tra trùng lịch, đặt sân lẻ, kéo-thả đổi sân/giờ, tạo chuỗi lịch cố định hàng tuần, nhận sân, gia hạn +30 phút, thu tiền & trả sân.
- `MatchmakingService.gs`: Tạo kèo ghép người chơi, chia tiền tự động, thêm người chơi, thu tiền lẻ từng người, xuất mẫu tin tuyển Zalo.
- `PosInventoryService.gs`: Gọi nước/thuê đồ tại sân, bán lẻ tại quầy, tự động trừ kho, cảnh báo sắp hết hàng, nhập kho tự ghi phiếu chi.
- `CustomerFinanceService.gs`: Quản lý khách hàng, gạch công nợ theo FIFO, sổ Thu chi, báo cáo KPI/Chart/Heatmap, xuất Excel (`.xlsx` / `.csv` qua SheetJS CDN).
- `index.html`: Khung giao diện SPA (Login View, Desktop Sidebar, Mobile Bottom Nav, Topbar, Command Palette `Ctrl+K`, Modals, Print Bill Template).
- `styles.html`: Custom CSS (hiệu ứng nháy đỏ sân quá giờ, heatmap màu, giao diện in hóa đơn nhiệt K80 `@media print`).
- `scripts.html`: State management, gọi API, bộ đếm thời gian thực mỗi giây, âm báo chuông (Web Audio API), kéo-thả lịch và vẽ biểu đồ Chart.js.

---

## 3. 5 QUY TẮC KIẾN TRÚC BẮT BUỘC (NON-NEGOTIABLE RULES)

1. **Đọc/Ghi theo Header Mapping (Chống gãy khi chèn cột):**
   - TUYỆT ĐỐI KHÔNG đọc/ghi mảng theo chỉ số cột cứng (`row[0]`, `row[1]`).
   - Dòng 1 của mọi Sheet là dòng Header chuẩn. `DbHelper.gs` phải đọc dòng 1 để map `{ headerName: columnIndex }`. Khi chủ sân chèn thêm cột riêng vào bất kỳ vị trí nào trên Google Sheets, phần mềm vẫn đọc/ghi chính xác tuyệt đối.
2. **Chống đặt trùng lịch (Concurrency Lock):**
   - Mọi thao tác Ghi liên quan đến Đặt sân, Đổi giờ/sân, Nhập/Xuất kho và Thu tiền PHẢI bọc trong `LockService.getScriptLock()` với `lock.waitLock(10000)`.
   - Kiểm tra lại điều kiện trùng sân bên trong khối Lock trước khi append/update: ai lưu trước được trước, người lưu sau nhận thông báo lỗi rõ ràng `"Sân đã có người đặt trong khung giờ này"`.
3. **Bảo toàn giá lịch sử (Immutable Historical Pricing):**
   - Tiền sân sau khi tính theo bảng giá phải được lưu cứng (`court_fee`) vào bản ghi `Bookings`. Khi chủ sân thay đổi `Pricing` sau này, chỉ các lượt đặt mới áp dụng giá mới, tuyệt đối không làm thay đổi tiền của các đơn cũ.
4. **Bảo mật Phân quyền ở cả Backend & Frontend (Strict RBAC):**
   - Không chỉ ẩn menu trên giao diện: mọi API thuộc nhóm nhạy cảm (`getTransactions`, `deleteTransaction`, `getReports`, `updateSettings`, `manageUsers`, `getCostPrice`) phải xác thực `token` ở Backend. Nếu vai trò là `STAFF` hoặc `is_active === false`, từ chối truy cập ngay lập tức.
5. **Tự động khởi tạo (Zero-Config Bootstrap):**
   - Nếu mở Webapp lần đầu trên file Google Sheet trắng, tự động chạy `setupDatabase()` tạo đủ 10 trang tính, định dạng dòng tiêu đề, tạo tài khoản Chủ sân mặc định (`admin` / `123456`), 6 sân mẫu (`Cầu lông 1..3`, `Pickleball 1..3`), bảng giá mẫu và danh mục nước/vợt mẫu.

---

## 4. THIẾT KẾ CƠ SỞ DỮ LIỆU (10 GOOGLE SHEETS)

1. **`Settings` (Key-Value cấu hình):**
   - Cột: `setting_key`, `setting_value`, `description`
   - Các khóa bắt buộc: `venue_name` ("Sân Trên Mây - CloudCourt"), `venue_phone`, `venue_address`, `bank_bin` (VD: "970436"), `bank_account_no`, `bank_account_name`, `open_time` ("05:00"), `close_time` ("23:00"), `warn_before_minutes` ("15"), `holiday_surcharge_pct` ("20"), `fixed_discount_pct` ("10"), `holiday_dates` (danh sách `YYYY-MM-DD` phân tách dấu phẩy).

2. **`Users` (Tài khoản & Phân quyền):**
   - Cột: `user_id`, `full_name`, `username`, `password_hash`, `phone`, `role` (`OWNER` | `STAFF`), `is_active` (`TRUE` | `FALSE`), `created_at`

3. **`Courts` (Danh sách sân):**
   - Cột: `court_id`, `court_name`, `sport_type` (`BADMINTON` | `PICKLEBALL`), `sort_order`, `is_active` (`TRUE` | `FALSE`), `note`

4. **`Pricing` (Bảng giá theo khung giờ):**
   - Cột: `rule_id`, `sport_type` (`BADMINTON` | `PICKLEBALL`), `day_type` (`WEEKDAY` | `WEEKEND`), `start_time` (`HH:mm`), `end_time` (`HH:mm`), `price_per_hour` (Number), `is_peak` (`TRUE` | `FALSE`), `color_hex`

5. **`Bookings` (Lượt đặt sân):**
   - Cột: `booking_id`, `series_id` (rỗng nếu đặt lẻ, có mã nhóm nếu khách cố định), `court_id`, `play_date` (`YYYY-MM-DD`), `start_time` (`HH:mm`), `end_time` (`HH:mm`), `duration_hours`, `customer_id`, `customer_name`, `customer_phone`, `booking_type` (`SINGLE` | `FIXED`), `court_fee`, `items_fee`, `discount_amount`, `custom_price`, `deposit_amount`, `deposit_method` (`NONE` | `CASH` | `TRANSFER`), `paid_amount`, `debt_amount`, `status` (`BOOKED` | `PLAYING` | `COMPLETED` | `CANCELLED`), `payment_status` (`UNPAID` | `PARTIAL` | `PAID`), `created_by`, `created_at`, `note`

6. **`Matchmaking` (Ghép kèo):**
   - Cột: `match_id`, `booking_id`, `court_id`, `play_date`, `start_time`, `end_time`, `skill_level`, `needed_players`, `fee_per_player`, `participants_json` (JSON array: `[{id, name, phone, paid: boolean, method: "CASH"|"TRANSFER", paid_at}]`), `status` (`OPEN` | `FULL` | `CLOSED`), `created_by`

7. **`Inventory` (Kho nước & Đồ thuê):**
   - Cột: `item_id`, `item_name`, `category` (`SALE` | `RENTAL`), `image_url`, `sell_price`, `cost_price`, `stock_qty`, `min_stock_alert`, `is_active`

8. **`OrderItems` (Chi tiết gọi món theo sân hoặc đơn bán lẻ):**
   - Cột: `order_item_id`, `booking_id` (hoặc `RETAIL_xxx` nếu bán lẻ tại quầy), `item_id`, `item_name`, `qty`, `unit_price`, `unit_cost`, `subtotal`, `created_at`, `created_by`

9. **`Customers` (Khách hàng & Công nợ):**
   - Cột: `customer_id`, `customer_name`, `phone` (unique key chuẩn hóa số 0 đầu), `total_sessions`, `total_spent`, `total_debt`, `note`, `created_at`

10. **`Transactions` (Sổ Thu Chi):**
    - Cột: `tx_id`, `tx_datetime` (`YYYY-MM-DD HH:mm:ss`), `tx_date` (`YYYY-MM-DD`), `tx_type` (`INCOME` | `EXPENSE`), `category` (`COURT_PAYMENT` | `DEPOSIT` | `RETAIL_POS` | `MATCHMAKING` | `DEBT_COLLECTION` | `STOCK_IMPORT` | `ELECTRIC_WATER` | `MAINTENANCE` | `OTHER`), `ref_id` (`booking_id` / `customer_id` / `item_id`), `court_name`, `customer_name`, `amount`, `payment_method` (`CASH` | `TRANSFER`), `description`, `collector_username`, `collector_name`

---

## 5. THUẬT TOÁN NGHIỆP VỤ TRỌNG TÂM

### 5.1. Thuật toán tính tiền sân cắt lát khung giờ (`calculateCourtFee`)
- Chia khoảng thời gian `[start_time, end_time]` thành các bước nhỏ 15 phút (hoặc tính đoạn giao `[max(start, rule.start), min(end, rule.end)]`).
- Xác định `day_type`: Nếu `play_date` là Thứ 7 hoặc Chủ nhật -> dùng bảng giá `WEEKEND`, ngược lại dùng `WEEKDAY`.
- Tổng tiền gốc = Tổng `(số giờ trong từng khung * price_per_hour của khung đó)`.
- Nếu `play_date` nằm trong `holiday_dates`: Nhân thêm `(1 + holiday_surcharge_pct / 100)`.
- Nếu là đặt lịch cố định (`booking_type === 'FIXED'`): Giảm tự động `fixed_discount_pct %` (trừ khi nhân viên nhập `custom_price` ghi đè).
- Làm tròn đến hàng nghìn VNĐ.

### 5.2. Thuật toán đặt lịch cố định hàng tuần thông minh (`createRecurringBookings`)
- Đầu vào: `court_id`, `start_date`, `days_of_week` (mảng thứ lặp, VD `[2, 4]` cho Thứ 3 & Thứ 5), `num_weeks` (VD `12`), `start_time`, `duration`, thông tin khách/CLB.
- Duyệt qua tất cả các ngày khớp thứ trong `num_weeks` tuần:
  - Kiểm tra trùng lịch với các `Bookings` có `status` khác `CANCELLED` trên `court_id` đó.
  - Nếu **KHÔNG trùng**: Đưa vào danh sách tạo mới (`validDates`) kèm mã chung `series_id`, tự áp giảm giá khách cố định.
  - Nếu **BỊ TRÙNG**: Tự động bỏ qua ngày đó và đẩy vào mảng `skippedDates` (kèm lý do ai đã đặt).
- Hỗ trợ chế độ `dryRun: true` để hiển thị trước trên Modal: *"Tổng X buổi hợp lệ, tự giảm 10%. Có Y buổi bị trùng sẽ tự bỏ qua: [danh sách ngày]"*.
- Khi hủy 1 buổi lẻ trong chuỗi (`Hủy lượt này`), chỉ chuyển `status = 'CANCELLED'` cho đúng `booking_id` đó, giữ nguyên các buổi còn lại.

### 5.3. Thuật toán thu nợ tự động FIFO (`collectCustomerDebt`)
- Khi khách trả số tiền nợ `payAmount` (hình thức `CASH` hoặc `TRANSFER`):
  1. Lọc tất cả các dòng trong `Bookings` của `customer_id` có `debt_amount > 0`, sắp xếp theo `play_date ASC, start_time ASC` (buổi nợ cũ nhất lên đầu).
  2. Khởi tạo `remaining = payAmount`. Duyệt từng booking:
     - `deduct = Math.min(remaining, booking.debt_amount)`
     - `booking.paid_amount += deduct`
     - `booking.debt_amount -= deduct`
     - Cập nhật `booking.payment_status` (`PAID` nếu `debt_amount === 0`, ngược lại `PARTIAL`).
     - `remaining -= deduct` (dừng khi `remaining === 0`).
  3. Cập nhật lại `Customers.total_debt` và ghi 1 dòng `INCOME` (`category = 'DEBT_COLLECTION'`) vào `Transactions`.

### 5.4. Tạo mã VietQR động
- Khi khách chọn thanh toán hoặc đặt cọc bằng `TRANSFER`, sinh URL ảnh VietQR:
  `https://img.vietqr.io/image/${bank_bin}-${bank_account_no}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(bank_account_name)}`

---

## 6. ĐẶC TẢ CHI TIẾT GIAO DIỆN & 10 PHÂN HỆ CHỨC NĂNG

### 6.1. Màn hình Đăng nhập & Khung điều hướng
- **Đăng nhập:** Nhập Tài khoản + Mật khẩu. Lưu session vào `localStorage`.
- **Desktop Sidebar trái (9 mục theo thứ tự):**
  1. `Sơ đồ sân`
  2. `Lịch đặt sân`
  3. `Ghép kèo`
  4. `Nước, thuê đồ`
  5. `Khách hàng`
  6. `Thu chi` *(Chỉ `OWNER`)*
  7. `Báo cáo` *(Chỉ `OWNER`)*
  8. `Cài đặt` *(Chỉ `OWNER`)*
  9. `Hướng dẫn`
- **Topbar:** Ô tìm kiếm toàn cục `Tìm khách, số điện thoại... (Ctrl+K)`, nút `+ Đặt sân` nổi bật, Icon Chuông thông báo (số đỏ đếm món sắp hết kho + sân quá giờ), Nút đổi ngôn ngữ `VN/EN` *(ẩn với `STAFF`)*, Tên người dùng + Nút Đăng xuất.
- **Mobile Bottom Nav (< 768px):** Thanh cố định dưới đáy gồm 5 tab: `Sân`, `Lịch đặt`, `Ghép kèo`, `Nước/Đồ`, `Khác` (mở Bottom Sheet chứa các mục còn lại theo đúng quyền).

### 6.2. Phân hệ 1: Sơ đồ sân (`Court Map` - Màn hình mặc định)
- **4 thẻ KPI trên cùng:** `Sân đang chơi`, `Sân trống`, `Số lượt hôm nay`, `Tiền đã thu hôm nay`.
- **Lưới thẻ từng sân (Real-time mỗi giây):**
  - Sân trống: Viền xám/xanh nhạt, bấm vào mở ngay Modal Đặt sân chọn sẵn sân đó.
  - Sân đang chơi (`PLAYING`): Hiện tên khách, giờ vào - giờ ra, đồng hồ đếm thời gian đã chơi & thanh tiến trình (progress bar) dưới đáy thẻ.
  - **Cảnh báo sắp hết giờ:** Khi thời gian còn lại nhỏ hơn hoặc bằng `warn_before_minutes`, thẻ sân chuyển **nền/viền Vàng**.
  - **Cảnh báo quá giờ:** Khi giờ hiện tại vượt quá `end_time` mà chưa kết thúc trả sân, thẻ sân **nháy Đỏ** (CSS keyframe pulse) và phát **tiếng chuông báo** (có nút tắt tiếng tạm thời cho ca đó).
- **Cột bên phải:** Danh sách `Khách sắp tới trong ngày` (hiện giờ, sân, tên khách và nút `Nhận sân` 1 chạm).
- **Khu vực bên dưới:** Danh sách `Sân đang chơi / Đã chơi xong nhưng chưa thu tiền`.

### 6.3. Phân hệ 2: Đặt sân, Nhận sân & Thu tiền
- **Modal Đặt sân:**
  - Chọn Ngày (mặc định hôm nay), Giờ bắt đầu (mặc định mốc 30 phút kế tiếp), Nút chọn nhanh thời lượng (`1h`, `1.5h`, `2h`, `3h`) hoặc chọn Giờ kết thúc.
  - Danh sách chọn Sân hiển thị trạng thái trực tiếp theo khung giờ đang chọn: Sân trống ghi chữ xanh `Trống`; sân kẹt lịch ghi chữ đỏ `Bận (HH:mm - HH:mm)` và khóa chọn.
  - Ô nhập SĐT / Tên khách có gợi ý khách cũ; nếu SĐT mới -> tự động thêm vào `Customers` khi lưu.
  - Hiển thị tiền sân tự tính theo khung giờ. Có ô `Tiền cọc` (kèm chọn Tiền mặt/Chuyển khoản -> nếu có cọc tự ghi phiếu Thu tiền cọc), ô `Giảm giá` và ô `Giá riêng`.
  - Checkbox `Khách tới chơi luôn`: Tích vào sẽ đưa sân sang `PLAYING` ngay khi lưu.
- **Chi tiết sân đang chơi (Drawer/Modal):**
  - Nút `+ Thêm 30 phút` (kiểm tra sân có trống 30 phút tiếp theo không, cộng tiền sân tương ứng).
  - Nút `Nước / Thuê đồ`: Bảng chọn món chạm vào ảnh để tăng số lượng -> Lưu -> tự trừ kho (với hàng `SALE`) và cộng vào hóa đơn sân.
  - Nút `Chép tin nhắn` (copy tin xác nhận đặt sân gửi Zalo), `Sửa`, `In hóa đơn`.
  - Nút `Thu tiền`:
    - Bảng kê: Tiền sân + Chi tiết nước/thuê đồ - Giảm giá - Tiền cọc = **Tổng cần thu**.
    - Bộ tính phụ `Chia cho [ N ] người` -> hiện số tiền mỗi người phải đóng.
    - Hình thức thu: `Tiền mặt` (nhập tiền khách đưa -> báo ngay **Tiền thối**), `Chuyển khoản` (hiện mã **VietQR**), hoặc thu một phần / `Ghi nợ` phần thiếu vào công nợ khách.
    - Checkbox `Kết thúc & trả sân` (tích sẵn) -> Bấm `Đã nhận tiền` -> Lưu phiếu Thu vào `Transactions`, giải phóng sân về `Trống`.

### 6.4. Phân hệ 3: Lịch đặt sân & Khách cố định
- Giao diện lưới thời gian (Timeline Grid): Mỗi cột là 1 sân, mỗi dòng là mốc 30 phút từ `open_time` đến `close_time`.
- Vạch ngang màu đỏ chỉ thời gian thực hiện tại. Các ô thuộc khung giờ cao điểm (`is_peak = TRUE`) tô nền vàng nhạt.
- Cho phép xem theo Ngày hoặc xem theo Tuần (kèm lọc riêng 1 sân).
- **Kéo - thả thẻ đặt sân (Drag & Drop):** Kéo thẻ sang giờ khác hoặc sân khác -> tự kiểm tra trùng lịch và cập nhật lại tiền sân.
- **Tab/Chế độ Đặt cố định hàng tuần:** Chọn khung giờ, sân, tích các thứ trong tuần, số tuần lặp (VD: 12 tuần), tên CLB/Khách -> chạy thuật toán mục 5.2.

### 6.5. Phân hệ 4: Ghép kèo (`Matchmaking`)
- Giao diện dạng thẻ (Cards): Mỗi thẻ hiện Sân, Ngày giờ, Trình độ (VD: Newbie, TB, Khá), Số người còn thiếu, Tiền mỗi người (tự chia đều từ tiền sân hoặc nhập tay).
- Mở thẻ kèo: Thêm người tham gia (Tên + SĐT). Mỗi người có nút `Thu TM` / `Thu CK`; thu xong hiện nhãn xanh `Đã trả` và tự ghi phiếu Thu.
- Nút `Chép tin tuyển`: Copy đoạn mẫu tuyển người định dạng đẹp (gồm Giờ, Sân, Trình độ, Thiếu mấy slot, Tiền/người, Địa chỉ sân) để dán vào nhóm Zalo.

### 6.6. Phân hệ 5: Nước, thuê đồ & Kho (`POS & Inventory`)
- **Tab Bán lẻ tại quầy:** Giao diện POS chạm ảnh sản phẩm bên trái -> lên đơn bên phải -> chọn TM/CK -> bấm `Đã nhận tiền` (trừ kho + ghi phiếu Thu).
- **Tab Quản lý Kho & Giá:**
  - Hiển thị Tên món, Ảnh, Loại (`Bán` / `Cho thuê`), Giá bán, Giá vốn *(ẩn cột Giá vốn nếu là `STAFF`)*, Số tồn, Định mức cảnh báo.
  - Món có `stock_qty <= min_stock_alert` hiển thị số tồn màu đỏ đậm và đẩy cảnh báo lên Chuông thông báo trên Topbar.
  - Nút `Nhập thêm`: Điền số lượng nhập, giá nhập (lấy sẵn giá vốn), tích sẵn checkbox `Ghi luôn vào chi phí` -> bấm Lưu -> cộng tồn kho và tự tạo phiếu Chi trong `Transactions`.

### 6.7. Phân hệ 6: Khách hàng & Công nợ
- Bảng danh sách khách: Tên, SĐT, Số buổi đã chơi, Tổng chi tiêu, **Còn nợ**, Ngày buổi hẹn tới.
- Nút lọc nhanh `Đang còn nợ` và nút `Xuất Excel`.
- Bấm vào 1 khách: Hiện lịch sử từng buổi chơi. Nếu khách có nợ, bấm `Thu nợ` -> nhập số tiền trả, chọn TM/CK -> bấm `Đã nhận tiền` -> gạch nợ FIFO theo mục 5.3.

### 6.8. Phân hệ 7: Thu chi (`OWNER` only)
- Lọc theo Ngày / Khoảng ngày.
- 4 thẻ tổng hợp đầu trang: `Tổng đã thu`, `Tổng đã chi`, `Thực còn lại`, `Tiền chuyển khoản` (kèm tiền mặt).
- **Tab Tiền thu:** Hiện Giờ, Sân, Khách/Nội dung, Hình thức (TM/CK), Số tiền, **Người thu**. Chỉ `OWNER` mới có nút Xóa lần thu (có hộp thoại xác nhận và hoàn tác trạng thái thanh toán nếu cần).
- **Tab Tiền chi:** Hiển thị các khoản nhập kho tự động và nút `+ Thêm khoản chi` (nhập Số tiền, Nhóm chi: Tiền điện nước / Sửa sân / Nhập hàng / Lương / Khác, Hình thức, Nội dung).

### 6.9. Phân hệ 8: Báo cáo (`OWNER` only)
- Bộ lọc Kỳ (`Tháng này`, `Quý này`, `Khoảng ngày tùy chọn`) và lọc `Loại sân`. Góc phải có nút `In` và `Xuất Excel`.
- **4 thẻ KPI:**
  1. `Tổng doanh thu` (ghi chú nhỏ bên dưới tách riêng: Tiền sân vs Tiền nước/thuê đồ).
  2. `Tỷ lệ lấp sân (%)` = `(Tổng số giờ sân đã khai thác / (Số sân * Số giờ mở cửa mỗi ngày * Số ngày trong kỳ)) * 100`.
  3. `Lãi thật (Sau chi phí)` = `Tổng thu - Tổng chi`.
  4. `Khách còn nợ` (tổng dư nợ hiện tại).
- **2 Biểu đồ Chart.js:**
  - Biểu đồ cột (`Bar`): Doanh thu theo từng tuần trong kỳ.
  - Biểu đồ tròn khuyết (`Doughnut`): Tỷ trọng và số tiền doanh thu từng sân.
- **Bảng nhiệt (Heatmap) Giờ đông khách:** Ma trận Thứ trong tuần (T2..CN) x Khung giờ mở cửa; màu xanh càng đậm lượt đặt càng cao. **Bấm vào 1 ô bất kỳ** mở Modal liệt kê chi tiết những lượt đặt nằm trong ô giờ đó.
- **Bảng Top khách chi tiêu nhiều nhất:** Xếp hạng giảm dần kèm thanh tỷ lệ trực quan.

### 6.10. Phân hệ 9 & 10: Cài đặt, Tiện ích `Ctrl+K` & Hướng dẫn
- **Cài đặt (`OWNER` only):** 4 tab con gồm `Thông tin sân & QR`, `Danh sách sân`, `Bảng giá` (có thanh dải màu trực quan preview 24h cho Ngày thường vs Cuối tuần), và `Người dùng` (thêm/sửa nhân viên, đặt lại mật khẩu, bỏ tích `Được đăng nhập` để khóa tài khoản nhân viên nghỉ việc).
- **Tìm kiếm nhanh `Ctrl+K`:** Bắt sự kiện bàn phím `Ctrl+K` (hoặc `Cmd+K`) mở hộp tìm kiếm khách tức thì theo Tên hoặc SĐT ở bất kỳ màn hình nào.
- **Trang Hướng dẫn:** Tóm tắt trực quan 9 bước vận hành và giải đáp các câu hỏi thường gặp ngay trong ứng dụng.

---

## 7. QUY TRÌNH THỰC THI DÀNH CHO AGENT (EXECUTION PLAN)

Hãy triển khai tuần tự theo đúng 5 bước sau và xuất đầy đủ nội dung từng file:
1. **Bước 1:** Tạo `appsscript.json`, `DbHelper.gs` (Header Mapping + `LockService`) và `Code.gs` (kèm hàm `setupDatabase()` tạo đủ 10 Sheets + dữ liệu mẫu).
2. **Bước 2:** Tạo `AuthService.gs` và `BookingService.gs` (đảm bảo chính xác thuật toán cắt khung giờ, đặt cố định bỏ qua ngày trùng và kéo-thả lịch).
3. **Bước 3:** Tạo `MatchmakingService.gs`, `PosInventoryService.gs` và `CustomerFinanceService.gs` (trừ kho, gạch nợ FIFO, sổ thu chi, tổng hợp dữ liệu báo cáo & heatmap).
4. **Bước 4:** Tạo `styles.html` và `index.html` với giao diện sạch, hiện đại (tông màu Xanh lá thể thao chủ đạo `#16a34a`, bố cục rõ ràng, hỗ trợ in hóa đơn K80 và Mobile Bottom Nav).
5. **Bước 5:** Tạo `scripts.html` kết nối toàn bộ trạng thái SPA với `google.script.run`, xử lý đồng hồ đếm thời gian thực, âm báo quá giờ, VietQR, Chart.js, xuất Excel và phím tắt `Ctrl+K`.

**Tiêu chuẩn nghiệm thu (Definition of Done):** Không rút gọn code, không bỏ sót bất kỳ trường dữ liệu nào trong 10 Sheets, mọi nút bấm trên UI đều gắn hàm xử lý thật từ Frontend xuống Google Sheets.