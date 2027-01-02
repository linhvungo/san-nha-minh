import json
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

SPREADSHEET_ID = "13waICHI8jEz-ehAikQElweYVigWOnHJnBmQsrgvA1cs"
ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo")
BACKUP_PATH = ROOT / "backup" / "exact_backup.json"
BATCH_FILE = ROOT / "backup" / "_batch_ops.json"


def run_batch(ops):
    BATCH_FILE.write_text(json.dumps(ops, ensure_ascii=False, indent=2), encoding="utf-8")
    res = subprocess.run(
        ["gsheets", "mutate", "batch", SPREADSHEET_ID, "-f", str(BATCH_FILE)],
        capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    print(res.stdout)
    if res.returncode != 0:
        print(res.stderr, file=sys.stderr)
        sys.exit(res.returncode)


def fmt_time(dt: datetime) -> str:
    return dt.strftime("%H:%M")


def round_to_5(dt: datetime) -> datetime:
    m = (dt.minute // 5) * 5
    return dt.replace(minute=m, second=0, microsecond=0)


def build_demo_data():
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    d = lambda offset: (now + timedelta(days=offset)).strftime("%Y-%m-%d")
    now_str = now.strftime("%Y-%m-%d %H:%M:%S")

    # Dynamic times anchored to current clock so all 4 court states show LIVE!
    # C1: PLAYING comfortable (~45m in, ~75m left)
    c1_start = round_to_5(now - timedelta(minutes=45))
    c1_end = c1_start + timedelta(minutes=120)
    # C4: WARNING (ending in ~10 minutes -> amber border!)
    c4_end = round_to_5(now + timedelta(minutes=12))
    c4_start = c4_end - timedelta(minutes=60)
    # C5: OVERDUE (ended ~10 minutes ago -> pulsing red + bell!)
    c5_end = round_to_5(now - timedelta(minutes=8))
    c5_start = c5_end - timedelta(minutes=90)
    # C2: UPCOMING (starts in ~45 minutes -> blue soon badge!)
    c2_start = round_to_5(now + timedelta(minutes=45))
    c2_end = c2_start + timedelta(minutes=90)

    settings = [
        ["setting_key", "setting_value", "description"],
        ["venue_name", "Sân Trên Mây", "Tên cụm sân hiển thị trên web và hóa đơn"],
        ["venue_phone", "0900 123 456", "Số điện thoại hotline đặt sân"],
        ["venue_address", "128 Đường 30 Tháng 4, Quận Ninh Kiều, Cần Thơ", "Địa chỉ sân gửi khách qua Zalo"],
        ["bank_bin", "970437", "Mã BIN ngân hàng VietQR (970437 = HDBank)"],
        ["bank_account_no", "0123456789", "Số tài khoản nhận chuyển khoản VietQR (Demo)"],
        ["bank_account_name", "SAN TREN MAY DEMO", "Tên chủ tài khoản không dấu viết hoa"],
        ["open_time", "05:00", "Giờ mở cửa (HH:mm)"],
        ["close_time", "23:00", "Giờ đóng cửa (HH:mm)"],
        ["warn_before_minutes", "15", "Số phút cảnh báo vàng trước khi hết giờ"],
        ["holiday_surcharge_pct", "20", "Phần trăm phụ thu ngày lễ (%)"],
        ["fixed_discount_pct", "10", "Phần trăm giảm giá khách cố định (%)"],
        ["holiday_dates", "2026-01-01,2026-04-30,2026-05-01,2026-09-02", "Danh sách ngày lễ YYYY-MM-DD phân tách dấu phẩy"],
    ]

    inventory = [
        ["item_id", "item_name", "category", "image_url", "sell_price", "cost_price", "stock_qty", "min_stock_alert", "is_active"],
        ["I_AQUA", "Nước suối Aquafina 500ml", "SALE", "", 10000, 4500, 68, 15, True],
        ["I_REVIVE", "Revive Chanh Muối ướp lạnh", "SALE", "", 15000, 8500, 42, 12, True],
        ["I_POCARI", "Pocari Sweat 500ml", "SALE", "", 20000, 12000, 5, 10, True],
        ["I_STING", "Sting Dâu 330ml", "SALE", "", 15000, 8000, 28, 10, True],
        ["I_SHUTTLE", "Ống cầu lông Hải Yến (12 trái)", "SALE", "", 220000, 175000, 3, 5, True],
        ["I_GRIP", "Quấn cán vợt chống trơn", "SALE", "", 25000, 11000, 30, 8, True],
        ["I_RENT_BM", "Thuê vợt cầu lông Yonex", "RENTAL", "", 30000, 0, 12, 2, True],
        ["I_RENT_PK", "Thuê vợt Pickleball Carbon", "RENTAL", "", 40000, 0, 10, 2, True],
    ]

    customers = [
        ["customer_id", "customer_name", "phone", "total_sessions", "total_spent", "total_debt", "note", "created_at", "customer_group"],
        ["CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", 16, 3250000, 0, "Khách cố định T3-T5 tối", now_str, "CLUB"],
        ["CUS_02", "Chị Lan Anh", "'0914222333", 9, 1680000, 180000, "Hay chơi Pickleball sáng", now_str, "REGULAR"],
        ["CUS_03", "Minh Khoa", "'0938333444", 7, 1240000, 240000, "Đôi khi thanh toán cuối tuần", now_str, "REGULAR"],
        ["CUS_04", "Ngọc Hân", "'0987444555", 6, 980000, 0, "Nhóm nữ năng động", now_str, "REGULAR"],
        ["CUS_05", "Quốc Bảo (Nhóm IT)", "'0976555666", 12, 2650000, 0, "Hay thuê thêm vợt Pickleball", now_str, "CLUB"],
        ["CUS_06", "Thanh Tùng", "'0908666777", 4, 560000, 0, "Khách vãng lai cuối tuần", now_str, "WALK_IN"],
        ["CUS_07", "Chú Tư Hiền (CLB Cái Răng)", "'0919888999", 18, 3800000, 0, "Nhóm cố định buổi sáng", now_str, "CLUB"],
    ]

    bookings = [
        ["booking_id", "series_id", "court_id", "play_date", "start_time", "end_time", "duration_hours", "customer_id", "customer_name", "customer_phone", "booking_type", "court_fee", "items_fee", "discount_amount", "custom_price", "deposit_amount", "deposit_method", "paid_amount", "debt_amount", "status", "payment_status", "created_by", "created_at", "note"],
        # LIVE NOW: 4 states
        ["BK_LIVE_1", "SER_CLB_NK", "C1", today, fmt_time(c1_start), fmt_time(c1_end), 2, "CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", "FIXED", 140000, 50000, 14000, "", 50000, "TRANSFER", 50000, 126000, "PLAYING", "PARTIAL", "admin", now_str, "Nhóm cố định T3-T5"],
        ["BK_LIVE_WARN", "", "C4", today, fmt_time(c4_start), fmt_time(c4_end), 1, "CUS_05", "Quốc Bảo (Nhóm IT)", "'0976555666", "SINGLE", 120000, 80000, 0, "", 0, "NONE", 0, 200000, "PLAYING", "UNPAID", "staff", now_str, "Thuê 2 vợt Pickleball"],
        ["BK_LIVE_OVER", "", "C5", today, fmt_time(c5_start), fmt_time(c5_end), 1.5, "CUS_03", "Minh Khoa", "'0938333444", "SINGLE", 180000, 30000, 0, "", 0, "NONE", 0, 210000, "PLAYING", "UNPAID", "staff", now_str, "Chơi lố giờ chờ đối thủ"],
        ["BK_UP_1", "", "C2", today, fmt_time(c2_start), fmt_time(c2_end), 1.5, "CUS_04", "Ngọc Hân", "'0987444555", "SINGLE", 105000, 0, 0, "", 50000, "TRANSFER", 50000, 55000, "BOOKED", "PARTIAL", "staff", now_str, "Khách hẹn đến trước 10p"],
        # Evening peak today (for Timeline & Upcoming)
        ["BK_EVE_1", "SER_CLB_NK", "C1", today, "17:30", "19:30", 2, "CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", "FIXED", 216000, 0, 24000, "", 100000, "TRANSFER", 100000, 116000, "BOOKED", "PARTIAL", "admin", now_str, "Ca tối cố định"],
        ["BK_EVE_2", "", "C5", today, "18:00", "20:00", 2, "CUS_06", "Thanh Tùng", "'0908666777", "SINGLE", 360000, 0, 0, "", 100000, "TRANSFER", 100000, 260000, "BOOKED", "PARTIAL", "admin", now_str, "Mở ghép kèo 4 người"],
        ["BK_EVE_3", "", "C2", today, "19:00", "21:00", 2, "CUS_07", "Chú Tư Hiền (CLB Cái Răng)", "'0919888999", "FIXED", 216000, 0, 24000, "", 0, "NONE", 0, 216000, "BOOKED", "UNPAID", "staff", now_str, "Nhóm đánh giao lưu"],
        # Morning completed today (so Today Revenue KPI looks rich!)
        ["BK_DONE_T0", "", "C3", today, "06:00", "08:00", 2, "CUS_07", "Chú Tư Hiền (CLB Cái Răng)", "'0919888999", "FIXED", 140000, 40000, 14000, "", 0, "NONE", 166000, 0, "COMPLETED", "PAID", "staff", now_str, "Đánh sáng sớm"],
        # Completed with DEBT (for FIFO Debt Demo!)
        ["BK_DEBT_1", "", "C4", d(-3), "08:00", "09:30", 1.5, "CUS_02", "Chị Lan Anh", "'0914222333", "SINGLE", 180000, 0, 0, "", 0, "NONE", 0, 180000, "COMPLETED", "DEBT", "staff", now_str, "Hẹn buổi sau chuyển khoản"],
        ["BK_DEBT_2", "", "C1", d(-2), "17:00", "19:00", 2, "CUS_03", "Minh Khoa", "'0938333444", "SINGLE", 240000, 0, 0, "", 0, "NONE", 0, 240000, "COMPLETED", "DEBT", "admin", now_str, "Ghi nợ ca tối"],
        # Past 6 days rich data for Weekly Bar Chart, Doughnut & Heatmap
        ["BK_H1", "", "C1", d(-1), "17:00", "19:00", 2, "CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", "FIXED", 240000, 65000, 24000, "", 0, "NONE", 281000, 0, "COMPLETED", "PAID", "admin", now_str, ""],
        ["BK_H2", "", "C4", d(-1), "18:00", "20:00", 2, "CUS_05", "Quốc Bảo (Nhóm IT)", "'0976555666", "SINGLE", 360000, 110000, 0, "", 0, "NONE", 470000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H3", "", "C2", d(-1), "07:00", "09:00", 2, "CUS_04", "Ngọc Hân", "'0987444555", "SINGLE", 140000, 45000, 0, "", 0, "NONE", 185000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H4", "", "C5", d(-2), "19:00", "21:00", 2, "CUS_06", "Thanh Tùng", "'0908666777", "SINGLE", 360000, 80000, 0, "", 0, "NONE", 440000, 0, "COMPLETED", "PAID", "admin", now_str, ""],
        ["BK_H5", "", "C3", d(-2), "17:00", "19:00", 2, "CUS_07", "Chú Tư Hiền (CLB Cái Răng)", "'0919888999", "FIXED", 240000, 220000, 24000, "", 0, "NONE", 436000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H6", "", "C1", d(-3), "18:00", "20:00", 2, "CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", "FIXED", 240000, 50000, 24000, "", 0, "NONE", 266000, 0, "COMPLETED", "PAID", "admin", now_str, ""],
        ["BK_H7", "", "C6", d(-3), "17:00", "19:00", 2, "CUS_05", "Quốc Bảo (Nhóm IT)", "'0976555666", "SINGLE", 360000, 95000, 0, "", 0, "NONE", 455000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H8", "", "C2", d(-4), "08:00", "10:00", 2, "CUS_04", "Ngọc Hân", "'0987444555", "SINGLE", 220000, 60000, 0, "", 0, "NONE", 280000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H9", "", "C4", d(-4), "17:00", "20:00", 3, "CUS_06", "Thanh Tùng", "'0908666777", "SINGLE", 600000, 140000, 0, "", 0, "NONE", 740000, 0, "COMPLETED", "PAID", "admin", now_str, ""],
        ["BK_H10", "", "C1", d(-5), "07:00", "09:00", 2, "CUS_07", "Chú Tư Hiền (CLB Cái Răng)", "'0919888999", "FIXED", 220000, 250000, 22000, "", 0, "NONE", 448000, 0, "COMPLETED", "PAID", "admin", now_str, ""],
        ["BK_H11", "", "C5", d(-5), "18:00", "20:00", 2, "CUS_05", "Quốc Bảo (Nhóm IT)", "'0976555666", "SINGLE", 400000, 120000, 0, "", 0, "NONE", 520000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
        ["BK_H12", "", "C3", d(-6), "17:00", "19:00", 2, "CUS_01", "Anh Hoàng Nam (CLB Ninh Kiều)", "'0903111222", "FIXED", 240000, 75000, 24000, "", 0, "NONE", 291000, 0, "COMPLETED", "PAID", "staff", now_str, ""],
    ]

    order_items = [
        ["order_item_id", "booking_id", "item_id", "item_name", "qty", "unit_price", "unit_cost", "subtotal", "created_at", "created_by"],
        ["OI_1", "BK_LIVE_1", "I_AQUA", "Nước suối Aquafina 500ml", 2, 10000, 4500, 20000, now_str, "staff"],
        ["OI_2", "BK_LIVE_1", "I_REVIVE", "Revive Chanh Muối ướp lạnh", 2, 15000, 8500, 30000, now_str, "staff"],
        ["OI_3", "BK_LIVE_WARN", "I_RENT_PK", "Thuê vợt Pickleball Carbon", 2, 40000, 0, 80000, now_str, "staff"],
        ["OI_4", "BK_LIVE_OVER", "I_REVIVE", "Revive Chanh Muối ướp lạnh", 2, 15000, 8500, 30000, now_str, "staff"],
        ["OI_5", "BK_DONE_T0", "I_POCARI", "Pocari Sweat 500ml", 2, 20000, 12000, 40000, now_str, "staff"],
    ]

    matchmaking = [
        ["match_id", "booking_id", "court_id", "play_date", "start_time", "end_time", "skill_level", "needed_players", "fee_per_player", "participants_json", "status", "created_by"],
        ["MM_DEMO_1", "BK_EVE_2", "C5", today, "18:00", "20:00", "TB - Khá", 4, 90000, json.dumps([
            {"id": "P1", "name": "Thanh Tùng", "phone": "0908666777", "paid": True, "method": "TRANSFER", "paid_at": now_str},
            {"id": "P2", "name": "Việt Anh", "phone": "0912345001", "paid": True, "method": "CASH", "paid_at": now_str}
        ], ensure_ascii=False), "OPEN", "admin"],
        ["MM_DEMO_2", "BK_UP_1", "C2", today, fmt_time(c2_start), fmt_time(c2_end), "Newbie - TB", 4, 45000, json.dumps([
            {"id": "P3", "name": "Ngọc Hân", "phone": "0987444555", "paid": True, "method": "CASH", "paid_at": now_str},
            {"id": "P4", "name": "Tuấn Kiệt", "phone": "0919876543", "paid": True, "method": "TRANSFER", "paid_at": now_str},
            {"id": "P5", "name": "Hải Yến", "phone": "0902555111", "paid": False, "method": "CASH", "paid_at": ""}
        ], ensure_ascii=False), "OPEN", "staff"],
    ]

    transactions = [
        ["tx_id", "tx_datetime", "tx_date", "tx_type", "category", "ref_id", "court_name", "customer_name", "amount", "payment_method", "description", "collector_username", "collector_name"],
        ["TX_1", now_str, today, "INCOME", "COURT_PAYMENT", "BK_DONE_T0", "Cầu lông 3", "Chú Tư Hiền (CLB Cái Răng)", 166000, "CASH", "Thanh toán sân Cầu lông 3 & nước", "staff", "Trần Thu Thảo"],
        ["TX_2", now_str, today, "INCOME", "DEPOSIT", "BK_LIVE_1", "Cầu lông 1", "Anh Hoàng Nam (CLB Ninh Kiều)", 50000, "TRANSFER", "Tiền cọc đặt sân Cầu lông 1", "admin", "Nguyễn Minh Quân"],
        ["TX_3", now_str, today, "INCOME", "DEPOSIT", "BK_UP_1", "Cầu lông 2", "Ngọc Hân", 50000, "TRANSFER", "Tiền cọc đặt sân Cầu lông 2", "staff", "Trần Thu Thảo"],
        ["TX_4", now_str, today, "INCOME", "DEPOSIT", "BK_EVE_1", "Cầu lông 1", "Anh Hoàng Nam (CLB Ninh Kiều)", 100000, "TRANSFER", "Tiền cọc ca tối Cầu lông 1", "admin", "Nguyễn Minh Quân"],
        ["TX_5", now_str, today, "INCOME", "DEPOSIT", "BK_EVE_2", "Pickleball 2", "Thanh Tùng", 100000, "TRANSFER", "Tiền cọc kèo Pickleball 2", "admin", "Nguyễn Minh Quân"],
        ["TX_6", now_str, today, "INCOME", "RETAIL_POS", "POS_1", "Quầy bán lẻ", "Khách lẻ", 220000, "CASH", "Bán lẻ: 1x Ống cầu lông Hải Yến", "staff", "Trần Thu Thảo"],
        ["TX_7", now_str, today, "INCOME", "MATCHMAKING", "MM_DEMO_1", "Pickleball 2", "Việt Anh", 90000, "CASH", "Thu tiền ghép kèo Pickleball 2", "staff", "Trần Thu Thảo"],
        ["TX_8", f"{d(-1)} 20:15:00", d(-1), "INCOME", "COURT_PAYMENT", "BK_H1", "Cầu lông 1", "Anh Hoàng Nam (CLB Ninh Kiều)", 281000, "TRANSFER", "Thanh toán sân Cầu lông 1 & nước", "admin", "Nguyễn Minh Quân"],
        ["TX_9", f"{d(-1)} 20:30:00", d(-1), "INCOME", "COURT_PAYMENT", "BK_H2", "Pickleball 1", "Quốc Bảo (Nhóm IT)", 470000, "TRANSFER", "Thanh toán sân Pickleball 1 & thuê vợt", "staff", "Trần Thu Thảo"],
        ["TX_10", f"{d(-1)} 09:10:00", d(-1), "INCOME", "COURT_PAYMENT", "BK_H3", "Cầu lông 2", "Ngọc Hân", 185000, "CASH", "Thanh toán sân Cầu lông 2", "staff", "Trần Thu Thảo"],
        ["TX_11", f"{d(-1)} 16:00:00", d(-1), "EXPENSE", "RESTOCK", "I_REVIVE", "Kho hàng", "Nhà cung cấp nước", 340000, "CASH", "Nhập kho: 40x Revive Chanh Muối", "admin", "Nguyễn Minh Quân"],
        ["TX_12", f"{d(-2)} 21:05:00", d(-2), "INCOME", "COURT_PAYMENT", "BK_H4", "Pickleball 2", "Thanh Tùng", 440000, "TRANSFER", "Thanh toán sân Pickleball 2", "admin", "Nguyễn Minh Quân"],
        ["TX_13", f"{d(-2)} 19:15:00", d(-2), "INCOME", "COURT_PAYMENT", "BK_H5", "Cầu lông 3", "Chú Tư Hiền (CLB Cái Răng)", 436000, "CASH", "Thanh toán sân & ống cầu", "staff", "Trần Thu Thảo"],
        ["TX_14", f"{d(-3)} 20:10:00", d(-3), "INCOME", "COURT_PAYMENT", "BK_H6", "Cầu lông 1", "Anh Hoàng Nam (CLB Ninh Kiều)", 266000, "TRANSFER", "Thanh toán sân Cầu lông 1", "admin", "Nguyễn Minh Quân"],
        ["TX_15", f"{d(-3)} 19:10:00", d(-3), "INCOME", "COURT_PAYMENT", "BK_H7", "Pickleball 3", "Quốc Bảo (Nhóm IT)", 455000, "TRANSFER", "Thanh toán sân Pickleball 3", "staff", "Trần Thu Thảo"],
        ["TX_16", f"{d(-3)} 14:00:00", d(-3), "EXPENSE", "UTILITY", "", "Cụm sân", "Điện lực", 650000, "TRANSFER", "Tiền điện đèn sân tuần 4", "admin", "Nguyễn Minh Quân"],
        ["TX_17", f"{d(-4)} 20:15:00", d(-4), "INCOME", "COURT_PAYMENT", "BK_H9", "Pickleball 1", "Thanh Tùng", 740000, "TRANSFER", "Thanh toán sân cuối tuần", "admin", "Nguyễn Minh Quân"],
        ["TX_18", f"{d(-4)} 10:15:00", d(-4), "INCOME", "COURT_PAYMENT", "BK_H8", "Cầu lông 2", "Ngọc Hân", 280000, "CASH", "Thanh toán sân sáng cuối tuần", "staff", "Trần Thu Thảo"],
        ["TX_19", f"{d(-5)} 20:15:00", d(-5), "INCOME", "COURT_PAYMENT", "BK_H11", "Pickleball 2", "Quốc Bảo (Nhóm IT)", 520000, "TRANSFER", "Thanh toán sân Pickleball 2", "staff", "Trần Thu Thảo"],
        ["TX_20", f"{d(-5)} 09:15:00", d(-5), "INCOME", "COURT_PAYMENT", "BK_H10", "Cầu lông 1", "Chú Tư Hiền (CLB Cái Răng)", 448000, "CASH", "Thanh toán sân & ống cầu", "admin", "Nguyễn Minh Quân"],
        ["TX_21", f"{d(-6)} 19:15:00", d(-6), "INCOME", "COURT_PAYMENT", "BK_H12", "Cầu lông 3", "Anh Hoàng Nam (CLB Ninh Kiều)", 291000, "TRANSFER", "Thanh toán sân Cầu lông 3", "staff", "Trần Thu Thảo"],
    ]

    return {
        "Settings": settings,
        "Inventory": inventory,
        "Customers": customers,
        "Bookings": bookings,
        "OrderItems": order_items,
        "Matchmaking": matchmaking,
        "Transactions": transactions,
    }


def apply_demo():
    assert BACKUP_PATH.exists(), "Refusing to overwrite without exact_backup.json!"
    demo = build_demo_data()
    ops = []
    for tab, rows in demo.items():
        ops.append({"op": "clear", "range": f"{tab}!A1:Z200"})
        ops.append({"op": "write", "range": f"{tab}!A1", "data": rows})
    print(f"Applying anonymous demo data across {len(demo)} tabs...")
    run_batch(ops)
    print("Demo data applied successfully!")


def restore_backup():
    assert BACKUP_PATH.exists(), "exact_backup.json not found!"
    raw = json.loads(BACKUP_PATH.read_text(encoding="utf-8-sig"))
    ops = []
    tabs = ["Settings", "Inventory", "Customers", "Bookings", "OrderItems", "Matchmaking", "Transactions"]
    for tab in tabs:
        rows = raw[tab]["value"]
        # Prefix phone numbers starting with 0 with single quote so Sheets keeps leading 0
        fixed_rows = []
        for ri, row in enumerate(rows):
            if ri == 0:
                fixed_rows.append(row)
                continue
            new_row = []
            for v in row:
                if isinstance(v, str) and len(v) >= 9 and v.startswith("0") and v.isdigit():
                    new_row.append("'" + v)
                else:
                    new_row.append(v)
            fixed_rows.append(new_row)
        ops.append({"op": "clear", "range": f"{tab}!A1:Z200"})
        ops.append({"op": "write", "range": f"{tab}!A1", "data": fixed_rows})
    print(f"Restoring original backup across {len(tabs)} tabs...")
    run_batch(ops)
    print("Original data restored 100%!")


def build_restore_file():
    assert BACKUP_PATH.exists(), "exact_backup.json not found!"
    raw = json.loads(BACKUP_PATH.read_text(encoding="utf-8-sig"))
    ops = []
    tabs = ["Settings", "Inventory", "Customers", "Bookings", "OrderItems", "Matchmaking", "Transactions"]
    for tab in tabs:
        rows = raw[tab]["value"]
        fixed_rows = []
        for ri, row in enumerate(rows):
            if ri == 0:
                fixed_rows.append(row)
                continue
            new_row = []
            for v in row:
                if isinstance(v, str) and len(v) >= 9 and v.startswith("0") and v.isdigit():
                    new_row.append("'" + v)
                else:
                    new_row.append(v)
            fixed_rows.append(new_row)
        ops.append({"op": "clear", "range": f"{tab}!A1:Z200"})
        ops.append({"op": "write", "range": f"{tab}!A1", "data": fixed_rows})
    out = ROOT / "backup" / "_restore_ops.json"
    out.write_text(json.dumps(ops, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {out} ({len(ops)} ops)")


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else ""
    if action == "apply-demo":
        apply_demo()
    elif action == "build-restore":
        build_restore_file()
    elif action == "restore":
        restore_backup()
    else:
        print("Usage: python manage_demo_sheet.py [apply-demo|build-restore|restore]")
        sys.exit(1)
