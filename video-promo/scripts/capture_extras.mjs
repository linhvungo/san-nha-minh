import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const APP_URL =
  'https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/public/captures');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitLoaded(frame) {
  // Wait for any "Đang tải..." / "Đang đồng bộ..." overlay to vanish
  for (let i = 0; i < 40; i++) {
    const busy = await frame.evaluate(() => {
      const text = document.body?.innerText || '';
      return text.includes('Đang tải dữ liệu') || text.includes('Đang đồng bộ dữ liệu') || text.includes('Đang cập nhật');
    }).catch(() => false);
    if (!busy) break;
    await sleep(600);
  }
  await sleep(900);
}

async function openAndLogin(browser, username) {
  const ctx = await browser.newContext({
    viewport: { width: 1536, height: 864 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  const page = await ctx.newPage();
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2500);
  await page.evaluate(() => {
    const w = document.querySelector('#warning');
    if (w) { const tr = w.closest('tr'); if (tr) tr.style.display = 'none'; }
    const s = document.querySelector('#sandboxFrame');
    if (s) s.style.height = '100vh';
  });
  let frame = null;
  for (let i = 0; i < 60; i++) {
    for (const f of page.frames()) {
      try { if (await f.evaluate(() => !!document.querySelector('#login-user'))) { frame = f; break; } } catch {}
    }
    if (frame) break;
    await sleep(400);
  }
  await frame.locator('#login-user').fill(username);
  await frame.locator('#login-pass').fill('123456');
  await frame.locator('button[type="submit"]').click();
  await frame.waitForFunction(() => !!document.querySelector('aside nav'), { timeout: 45000 });
  await waitLoaded(frame);
  return { ctx, page, frame };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox'],
  });

  // 1) Admin captures
  {
    const { ctx, page, frame } = await openAndLogin(browser, 'admin');
    await waitLoaded(frame);

    // 21_settings_users_clean.png
    await frame.locator('aside nav button').filter({ hasText: 'Cài đặt' }).first().click();
    await sleep(700);
    await waitLoaded(frame);
    await frame.locator('button').filter({ hasText: 'Người dùng' }).first().click();
    await sleep(900);
    await waitLoaded(frame);
    await page.screenshot({ path: path.join(OUT_DIR, '21_settings_users.png') });
    console.log('[SNAP] 21_settings_users.png (clean)');

    // 07a_booking_top.png (split-hour pricing 16:30 -> 18:30, 2h, Cầu lông 3!)
    await frame.locator('aside nav button').filter({ hasText: 'Sơ đồ sân' }).first().click();
    await sleep(700);
    await frame.locator('header button').filter({ hasText: /Đặt sân/i }).first().click();
    await sleep(800);
    // Set start time 16:30 -> end time 18:30
    const timeInputs = frame.locator('.fixed.inset-0 input[type="time"]');
    if ((await timeInputs.count()) >= 2) {
      await timeInputs.nth(0).fill('16:30');
      await sleep(200);
      await timeInputs.nth(1).fill('18:30');
      await sleep(400);
    }
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^2 giờ$/ }).first().click().catch(() => {});
    await sleep(300);
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /Cầu lông 3/i }).first().click().catch(() => {});
    await sleep(400);
    // Scroll modal top = 0
    await frame.evaluate(() => {
      document.querySelectorAll('.overflow-y-auto').forEach((el) => {
        if (el.closest('.fixed')) el.scrollTop = 0;
      });
    });
    await sleep(400);
    await page.screenshot({ path: path.join(OUT_DIR, '07a_booking_top.png') });
    console.log('[SNAP] 07a_booking_top.png');

    // Measure exact VietQR bounding box inside 07_booking_modal.png later + capture 07c_booking_match_opt.png
    const matchCb = frame.locator('.fixed.inset-0 input[type="checkbox"]').first();
    if (await matchCb.isVisible({ timeout: 2000 }).catch(() => false)) {
      await matchCb.check();
      await sleep(400);
      await frame.evaluate(() => {
        document.querySelectorAll('.overflow-y-auto').forEach((el) => {
          if (el.closest('.fixed')) el.scrollTop = el.scrollHeight * 0.35;
        });
      });
      await sleep(400);
      await page.screenshot({ path: path.join(OUT_DIR, '07c_booking_match_opt.png') });
      console.log('[SNAP] 07c_booking_match_opt.png');
      await matchCb.uncheck();
      await sleep(300);
    }

    // 13_fixed_booking_24.png (T3 & T5, 12 tuần, scroll to show preview!)
    await frame.evaluate(() => {
      document.querySelectorAll('.overflow-y-auto').forEach((el) => {
        if (el.closest('.fixed')) el.scrollTop = 0;
      });
    });
    await sleep(200);
    await frame.locator('.fixed.inset-0 button', { hasText: 'Cố định hàng tuần' }).click();
    await sleep(500);
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T3\s*$/ }).click();
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T5\s*$/ }).click();
    await sleep(500);
    await page.screenshot({ path: path.join(OUT_DIR, '13_fixed_booking.png') });
    console.log('[SNAP] 13_fixed_booking.png (updated)');

    // Record exact bounding boxes of key elements on Sơ đồ sân (1536x864)
    const closeBtn = frame.locator('.fixed.inset-0 button').filter({ hasText: /^Đóng$/ }).last();
    await closeBtn.click().catch(() => {});
    await sleep(400);

    const boxes = await frame.evaluate(() => {
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const out = {};
      out.headerNewBooking = rect(Array.from(document.querySelectorAll('header button')).find(b => b.innerText.includes('Đặt sân')));
      out.headerSearch = rect(Array.from(document.querySelectorAll('header button')).find(b => b.innerText.includes('Ctrl K')));
      out.courtWarning = rect(document.querySelector('.court-warning'));
      out.courtOverdue = rect(document.querySelector('.court-overdue'));
      out.courtPlaying = rect(document.querySelector('.court-playing'));
      return out;
    });
    fs.writeFileSync(path.join(OUT_DIR, 'dom_boxes.json'), JSON.stringify(boxes, null, 2));
    console.log('[BOXES]', JSON.stringify(boxes));

    await ctx.close();
  }

  // 2) Staff clean capture
  {
    const { ctx, page, frame } = await openAndLogin(browser, 'staff');
    await waitLoaded(frame);
    await sleep(1200);
    await page.screenshot({ path: path.join(OUT_DIR, '22_staff_view.png') });
    console.log('[SNAP] 22_staff_view.png (clean)');
    await ctx.close();
  }

  await browser.close();
})();
