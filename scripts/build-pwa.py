#!/usr/bin/env python3
"""
build-pwa.py - Đóng gói Frontend PWA tĩnh cho Cloudflare Pages từ gas-app/.
Tự động:
- Xuất pwa/index.html (kèm meta PWA, manifest, icons, service worker, ẩn gợi ý tài khoản mẫu 123456)
- Xuất pwa/styles.css & pwa/app.js (tách khỏi thẻ <style>/<script> và gỡ mật khẩu mẫu)
- Xuất pwa/config.js (chỉ ghi mặc định nếu chưa tồn tại hoặc truyền --api-url)
- Xuất pwa/manifest.webmanifest, pwa/sw.js, pwa/_headers
- Vẽ bộ icon sắc nét (supersample 4x) bằng Pillow: 192, 512, maskable-512, apple-touch-icon-180
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
GAS_DIR = ROOT / "gas-app"
PWA_DIR = ROOT / "pwa"
ICONS_DIR = PWA_DIR / "icons"

DEFAULT_API_URL = (
    "https://script.google.com/macros/s/"
    "AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec"
)


def make_emerald_gradient(size: int) -> Image.Image:
    """Nền gradient xanh ngọc -> xanh lá tươi của thương hiệu Sân Trên Mây - CloudCourt."""
    img = Image.new("RGBA", (size, size))
    px = img.load()
    c1 = (11, 74, 58)    # #0b4a3a
    c2 = (15, 118, 110)  # #0f766e
    c3 = (22, 163, 74)   # #16a34a
    denom = float(max(1, (size - 1) * 2))
    for y in range(size):
        for x in range(size):
            t = (x + y) / denom
            if t < 0.55:
                k = t / 0.55
                r = int(c1[0] + (c2[0] - c1[0]) * k)
                g = int(c1[1] + (c2[1] - c1[1]) * k)
                b = int(c1[2] + (c2[2] - c1[2]) * k)
            else:
                k = (t - 0.55) / 0.45
                r = int(c2[0] + (c3[0] - c2[0]) * k)
                g = int(c2[1] + (c3[1] - c2[1]) * k)
                b = int(c2[2] + (c3[2] - c2[2]) * k)
            px[x, y] = (r, g, b, 255)
    return img


def draw_emblem_canvas(size: int, maskable: bool = False) -> Image.Image:
    """Vẽ biểu tượng CloudCourt (nền emerald mượt + mây trắng + mặt sân cầu lông/pickleball sắc nét)."""
    bg = make_emerald_gradient(size)

    # Ánh sáng chuyển mềm (blur) ở góc trên trái thay vì ellipse biên cứng
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [int(size * -0.18), int(size * -0.22), int(size * 0.72), int(size * 0.68)],
        fill=(110, 231, 183, 72),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(size * 0.14)))
    bg = Image.alpha_composite(bg, glow)

    # Bo góc chỉ áp dụng cho icon `any` (không áp dụng cho maskable / iOS touch icon full-bleed)
    if not maskable:
        mask = Image.new("L", (size, size), 0)
        md = ImageDraw.Draw(mask)
        radius = int(size * 0.22)
        md.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.paste(bg, (0, 0), mask)
    else:
        canvas = bg

    d = ImageDraw.Draw(canvas)
    # Tỉ lệ an toàn: maskable thu gọn vào vùng trung tâm để Android không cắt mất chi tiết
    scale = 0.66 if maskable else 0.78
    cx, cy = size * 0.5, size * 0.52

    def pt(nx: float, ny: float) -> tuple[int, int]:
        return (int(cx + nx * size * scale), int(cy + ny * size * scale))

    # 1. Đám mây trắng mềm phía sau (Sân Trên Mây) kèm bóng đổ dịu
    cloud_shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(cloud_shadow)
    c_circles = [
        (-0.22, -0.02, 0.155),
        (-0.06, -0.145, 0.19),
        (0.135, -0.11, 0.165),
        (0.255, 0.0, 0.135),
    ]
    for nx, ny, nr in c_circles:
        r = nr * size * scale
        x, y = pt(nx, ny + 0.028)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=(4, 47, 36, 90))
    sx0, sy0 = pt(-0.22, -0.02 + 0.028)
    sx1, sy1 = pt(0.255, 0.135 + 0.028)
    sd.rectangle([sx0, sy0, sx1, sy1], fill=(4, 47, 36, 90))
    cloud_shadow = cloud_shadow.filter(ImageFilter.GaussianBlur(radius=int(size * 0.025)))
    canvas = Image.alpha_composite(canvas, cloud_shadow)
    d = ImageDraw.Draw(canvas)

    cloud_color = (255, 255, 255, 252)
    for nx, ny, nr in c_circles:
        r = nr * size * scale
        x, y = pt(nx, ny)
        d.ellipse([x - r, y - r, x + r, y + r], fill=cloud_color)
    x0, y0 = pt(-0.22, -0.02)
    x1, y1 = pt(0.255, 0.135)
    d.rectangle([x0, y0, x1, y1], fill=cloud_color)

    # 2. Mặt sân xanh đôi (trái emerald, phải xanh pickleball) nổi bật gọn gàng trong mây
    court_tl = pt(-0.285, 0.055)
    court_br = pt(0.285, 0.305)
    court_rad = int(size * scale * 0.045)
    border_w = max(2, int(size * scale * 0.024))
    mid_x = (court_tl[0] + court_br[0]) // 2
    mid_y = (court_tl[1] + court_br[1]) // 2

    # Bóng đổ mặt sân
    sh_off = int(size * scale * 0.02)
    d.rounded_rectangle(
        [court_tl[0], court_tl[1] + sh_off, court_br[0], court_br[1] + sh_off],
        radius=court_rad,
        fill=(6, 48, 38, 105),
    )
    # Nền sân chính
    d.rounded_rectangle(
        [court_tl[0], court_tl[1], court_br[0], court_br[1]],
        radius=court_rad,
        fill=(15, 118, 110, 255),
    )
    # Hai nửa mặt sân (trái teal #0f766e, phải xanh lá #16a34a) tạo chiều sâu thể thao sắc nét
    inner_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ild = ImageDraw.Draw(inner_layer)
    ild.rectangle([court_tl[0], court_tl[1], mid_x, court_br[1]], fill=(13, 108, 92, 255))
    ild.rectangle([mid_x, court_tl[1], court_br[0], court_br[1]], fill=(22, 163, 74, 255))
    court_mask = Image.new("L", (size, size), 0)
    cmd = ImageDraw.Draw(court_mask)
    cmd.rounded_rectangle(
        [court_tl[0], court_tl[1], court_br[0], court_br[1]],
        radius=court_rad,
        fill=255,
    )
    canvas.paste(inner_layer, (0, 0), court_mask)
    d = ImageDraw.Draw(canvas)

    # Viền trắng ngoài sân
    d.rounded_rectangle(
        [court_tl[0], court_tl[1], court_br[0], court_br[1]],
        radius=court_rad,
        outline=(255, 255, 255, 255),
        width=border_w,
    )

    # Vạch sân trong
    line_w = max(2, int(size * scale * 0.015))
    pad_x = int((court_br[0] - court_tl[0]) * 0.12)
    pad_y = int((court_br[1] - court_tl[1]) * 0.16)
    d.rectangle(
        [court_tl[0] + pad_x, court_tl[1] + pad_y, court_br[0] - pad_x, court_br[1] - pad_y],
        outline=(236, 253, 245, 235),
        width=line_w,
    )
    # Đường giao bóng ngang
    d.line([court_tl[0] + pad_x, mid_y, mid_x - line_w * 2, mid_y], fill=(236, 253, 245, 225), width=line_w)
    d.line([mid_x + line_w * 2, mid_y, court_br[0] - pad_x, mid_y], fill=(236, 253, 245, 225), width=line_w)

    # Lưới giữa sân nằm gọn bên trong viền trắng
    net_w = max(2, int(size * scale * 0.02))
    dash_top = court_tl[1] + border_w
    dash_bot = court_br[1] - border_w
    step = max(6, int((dash_bot - dash_top) / 7))
    for yy in range(dash_top, dash_bot, step):
        seg_end = min(dash_bot, yy + int(step * 0.56))
        if seg_end > yy:
            d.line([mid_x, yy, mid_x, seg_end], fill=(255, 255, 255, 255), width=net_w)

    # 3. Quả cầu lông / điểm nhấn mặt trời vàng sạch sẽ phía trên lưới
    shuttle_center = pt(0.0, -0.055)
    # Quả cầu trắng xanh tinh tế có đế đỏ/vàng thể thao
    wing = [
        pt(0.0, -0.045),
        pt(-0.078, -0.175),
        pt(0.078, -0.175),
    ]
    d.polygon(wing, fill=(15, 118, 110, 235))
    # Đường lông cầu mảnh
    d.line([pt(0.0, -0.055), pt(-0.042, -0.175)], fill=(209, 250, 229, 210), width=max(2, int(size * scale * 0.008)))
    d.line([pt(0.0, -0.055), pt(0.042, -0.175)], fill=(209, 250, 229, 210), width=max(2, int(size * scale * 0.008)))
    d.line([pt(-0.052, -0.13), pt(0.052, -0.13)], fill=(255, 255, 255, 225), width=max(2, int(size * scale * 0.01)))
    # Đế cầu vàng cam
    cr = int(size * scale * 0.036)
    cx_b, cy_b = shuttle_center
    d.ellipse([cx_b - cr, cy_b - cr, cx_b + cr, cy_b + cr], fill=(245, 158, 11, 255))
    d.arc(
        [cx_b - cr, cy_b - cr, cx_b + cr, cy_b + cr],
        start=180,
        end=360,
        fill=(254, 243, 199, 255),
        width=max(2, int(size * scale * 0.01)),
    )

    return canvas


def generate_icons() -> None:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    master_any = draw_emblem_canvas(1024, maskable=False)
    master_maskable = draw_emblem_canvas(1024, maskable=True)

    master_any.resize((512, 512), Image.Resampling.LANCZOS).save(ICONS_DIR / "icon-512.png", "PNG", optimize=True)
    master_any.resize((192, 192), Image.Resampling.LANCZOS).save(ICONS_DIR / "icon-192.png", "PNG", optimize=True)
    master_maskable.resize((512, 512), Image.Resampling.LANCZOS).save(
        ICONS_DIR / "icon-maskable-512.png", "PNG", optimize=True
    )
    # Apple Touch Icon luôn là ảnh nền đặc không trong suốt
    apple = master_maskable.resize((180, 180), Image.Resampling.LANCZOS).convert("RGB")
    apple.save(ICONS_DIR / "apple-touch-icon.png", "PNG", optimize=True)


def extract_tag_inner(html: str, tag: str) -> str:
    pattern = rf"^\s*<{tag}[^>]*>(.*)</{tag}>\s*$"
    m = re.search(pattern, html, flags=re.DOTALL | re.IGNORECASE)
    if not m:
        raise ValueError(f"Không tìm thấy thẻ <{tag}>...</{tag}> hợp lệ.")
    return m.group(1).strip()


def build_pwa(api_url: str | None, force_config: bool) -> None:
    PWA_DIR.mkdir(parents=True, exist_ok=True)

    # 1. styles.css
    styles_raw = (GAS_DIR / "styles.html").read_text(encoding="utf-8")
    styles_css = extract_tag_inner(styles_raw, "style")
    (PWA_DIR / "styles.css").write_text(styles_css + "\n", encoding="utf-8")

    # 2. app.js (gỡ mật khẩu mặc định ở hàm fillDemoLogin để không lộ gợi ý trên bản public)
    scripts_raw = (GAS_DIR / "scripts.html").read_text(encoding="utf-8")
    app_js = extract_tag_inner(scripts_raw, "script")
    app_js = re.sub(
        r"this\.loginForm\.password\s*=\s*'123456'\s*;",
        "this.loginForm.password = '';",
        app_js,
    )
    (PWA_DIR / "app.js").write_text(app_js + "\n", encoding="utf-8")

    # 3. index.html (standalone PWA)
    index_html = (GAS_DIR / "index.html").read_text(encoding="utf-8")
    # Xóa <base target="_top" /> chỉ dành cho iframe GAS
    index_html = re.sub(r'\s*<base\s+target="_top"\s*/?>', "", index_html, flags=re.IGNORECASE)
    # Xóa khối nút điền nhanh tài khoản mẫu admin/staff 123456 ở màn hình đăng nhập
    demo_block_pattern = (
        r'\s*<div class="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-2">'
        r'.*?fillDemoLogin\(\'staff\'\).*?</button>\s*</div>\s*</div>'
    )
    new_html, demo_removed = re.subn(demo_block_pattern, "", index_html, count=1, flags=re.DOTALL)
    if demo_removed != 1:
        raise RuntimeError("Không tìm thấy hoặc không tách được khối tài khoản mẫu trong gas-app/index.html.")
    index_html = new_html

    pwa_head_tags = """  <meta name="description" content="Ứng dụng quản lý sân Cầu lông &amp; Pickleball — Sân Trên Mây - CloudCourt." />
  <meta name="theme-color" content="#0f6e56" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="CloudCourt" />
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png" />"""

    index_html = index_html.replace(
        "  <?!= include('styles'); ?>",
        pwa_head_tags + "\n  <link rel=\"stylesheet\" href=\"./styles.css\" />",
    )

    sw_register_snippet = """  <script src="./config.js"></script>
  <script src="./app.js"></script>
  <script>
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  </script>"""
    index_html = index_html.replace("  <?!= include('scripts'); ?>", sw_register_snippet)

    if "<?" in index_html:
        raise RuntimeError("Còn sót thẻ template Google Apps Script (<? ... ?>) trong pwa/index.html!")

    (PWA_DIR / "index.html").write_text(index_html, encoding="utf-8")

    # 4. config.js
    config_path = PWA_DIR / "config.js"
    if force_config or api_url or not config_path.exists():
        chosen_url = (api_url or DEFAULT_API_URL).strip()
        config_js = (
            "// Cấu hình URL Google Apps Script WebApp (/exec) làm Backend API cho bản PWA\n"
            f"window.__CLOUDCOURT_API_URL__ = {json.dumps(chosen_url)};\n"
        )
        config_path.write_text(config_js, encoding="utf-8")

    # 5. manifest.webmanifest
    manifest = {
        "id": "./",
        "name": "Sân Trên Mây - CloudCourt",
        "short_name": "CloudCourt",
        "description": "Quản lý sân Cầu lông & Pickleball chạy trên Google Sheets.",
        "lang": "vi",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "orientation": "portrait-primary",
        "background_color": "#eef3f0",
        "theme_color": "#0f6e56",
        "icons": [
            {
                "src": "./icons/icon-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "any",
            },
            {
                "src": "./icons/icon-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any",
            },
            {
                "src": "./icons/icon-maskable-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "maskable",
            },
        ],
    }
    (PWA_DIR / "manifest.webmanifest").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 6. sw.js (Network-first cho app shell, Cache-first cho icon, bỏ qua mọi request cross-origin & POST API)
    cache_ver = datetime.now().strftime("%Y%m%d-%H%M%S")
    sw_js = f"""/* Service Worker - Sân Trên Mây - CloudCourt PWA */
const CACHE_NAME = 'cloudcourt-shell-{cache_ver}';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './config.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
}});

self.addEventListener('activate', (event) => {{
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('cloudcourt-shell-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener('fetch', (event) => {{
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Chỉ cache tài nguyên cùng domain (không bao giờ đụng API script.google.com, VietQR hay CDN)
  if (url.origin !== self.location.origin) return;

  // Icon ít thay đổi -> Cache-First
  if (url.pathname.includes('/icons/')) {{
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((resp) => {{
        const copy = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        return resp;
      }}))
    );
    return;
  }}

  // App shell (HTML / CSS / JS / config / manifest) -> Network-First để luôn nhận bản mới nhất
  event.respondWith(
    fetch(req)
      .then((resp) => {{
        if (resp && resp.status === 200) {{
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }}
        return resp;
      }})
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
}});
"""
    (PWA_DIR / "sw.js").write_text(sw_js, encoding="utf-8")

    # 7. _headers cho Cloudflare Pages
    headers_txt = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN

/index.html
  Cache-Control: no-cache

/config.js
  Cache-Control: no-cache

/sw.js
  Cache-Control: no-cache

/manifest.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
  Cache-Control: no-cache

/icons/*
  Cache-Control: public, max-age=604800
"""
    (PWA_DIR / "_headers").write_text(headers_txt, encoding="utf-8")

    # 8. Icons
    generate_icons()

    # 9. README_DEPLOY.md
    readme = f"""# Hướng dẫn triển khai PWA "Sân Trên Mây - CloudCourt" lên Cloudflare Pages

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
  `{DEFAULT_API_URL}`
"""
    (PWA_DIR / "README_DEPLOY.md").write_text(readme, encoding="utf-8")

    print(f"Built PWA successfully at {PWA_DIR} (cache: {cache_ver})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build static PWA bundle for Cloudflare Pages.")
    parser.add_argument("--api-url", help="Override GAS WebApp /exec URL in pwa/config.js")
    parser.add_argument("--force-config", action="store_true", help="Overwrite existing pwa/config.js")
    args = parser.parse_args()
    build_pwa(api_url=args.api_url, force_config=args.force_config)


if __name__ == "__main__":
    main()
