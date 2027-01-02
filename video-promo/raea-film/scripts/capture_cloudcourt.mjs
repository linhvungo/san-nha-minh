import { chromium } from 'playwright';
import path from 'node:path';

const APP_URL =
  'https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/raea-film/assets/captures');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitLoaded(frame) {
  for (let i = 0; i < 40; i++) {
    const busy = await frame.evaluate(() => {
      const text = document.body?.innerText || '';
      return text.includes('Đang tải dữ liệu') || text.includes('Đang đồng bộ dữ liệu') || text.includes('Đang cập nhật');
    }).catch(() => false);
    if (!busy) break;
    await sleep(500);
  }
  await sleep(900);
}

async function openAndLogin(browser, username, viewport, isMobile = false) {
  const ctx = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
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
  await frame.waitForFunction(() => !!document.querySelector('aside nav') || !!document.querySelector('header'), { timeout: 45000 });
  await waitLoaded(frame);
  return { ctx, page, frame };
}

async function closeAnyModal(frame) {
  for (let i = 0; i < 4; i++) {
    const modals = frame.locator('.fixed.inset-0');
    if ((await modals.count()) === 0) break;
    const top = modals.last();
    const dong = top.locator('button').filter({ hasText: /^Đóng$/ }).last();
    if (await dong.isVisible({ timeout: 500 }).catch(() => false)) await dong.click().catch(() => {});
    else await top.locator('button').first().click().catch(() => {});
    await sleep(400);
  }
}

async function nav(frame, text) {
  await closeAnyModal(frame);
  await frame.locator('aside nav button').filter({ hasText: text }).first().click({ timeout: 10000 });
  await sleep(900);
  await waitLoaded(frame);
}

async function snap(page, name) {
  await page.screenshot({ path: path.join(OUT_DIR, name), type: 'png' });
  console.log('[SNAP]', name);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox'],
  });

  // 1) Admin Desktop (1536x864) — ALL screens branded "Sân Trên Mây"!
  {
    const { ctx, page, frame } = await openAndLogin(browser, 'admin', { width: 1536, height: 864 });
    await snap(page, '02_court_map.png');

    // Settings tabs
    await nav(frame, 'Cài đặt');
    await snap(page, '03_settings_info.png');
    const bankBtn = frame.locator('button').filter({ hasText: /HDBank|Vietcombank|MBBank|Chọn ngân hàng/i }).first();
    if (await bankBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await bankBtn.click();
      await sleep(500);
      await snap(page, '04_settings_banks.png');
      await frame.locator('h1, h2').first().click().catch(() => {});
      await sleep(250);
    }
    await frame.locator('button').filter({ hasText: 'Danh sách sân' }).first().click();
    await sleep(600);
    await snap(page, '05_settings_courts.png');
    await frame.locator('button').filter({ hasText: 'Bảng giá' }).first().click();
    await sleep(600);
    await snap(page, '06_settings_pricing.png');
    await frame.locator('button').filter({ hasText: 'Người dùng' }).first().click();
    await sleep(700);
    await waitLoaded(frame);
    await snap(page, '21_settings_users.png');

    // Booking modals (top split-price, match option, QR, QR zoom, fixed weekly)
    await nav(frame, 'Sơ đồ sân');
    await frame.locator('header button').filter({ hasText: /Đặt sân/i }).first().click();
    await sleep(800);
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
    await frame.evaluate(() => document.querySelectorAll('.overflow-y-auto').forEach(el => { if (el.closest('.fixed')) el.scrollTop = 0; }));
    await sleep(300);
    await snap(page, '07a_booking_top.png');

    const matchCb = frame.locator('.fixed.inset-0 input[type="checkbox"]').first();
    if (await matchCb.isVisible({ timeout: 2000 }).catch(() => false)) {
      await matchCb.check();
      await sleep(350);
      await frame.evaluate(() => document.querySelectorAll('.overflow-y-auto').forEach(el => { if (el.closest('.fixed')) el.scrollTop = el.scrollHeight * 0.35; }));
      await sleep(350);
      await snap(page, '07c_booking_match_opt.png');
      await matchCb.uncheck();
      await sleep(250);
    }

    const modalBox = frame.locator('.fixed.inset-0').last();
    await modalBox.locator('input[type="number"]').first().fill('100000').catch(() => {});
    await modalBox.locator('button').filter({ hasText: /^Chuyển khoản$/ }).first().click().catch(() => {});
    await sleep(1700);
    await frame.evaluate(() => document.querySelectorAll('.overflow-y-auto').forEach(el => { if (el.closest('.fixed')) el.scrollTop = el.scrollHeight * 0.55; }));
    await sleep(600);
    await snap(page, '07_booking_modal.png');

    const qrImg = frame.locator('img[src*="vietqr.io"]').first();
    if (await qrImg.isVisible({ timeout: 2500 }).catch(() => false)) {
      await qrImg.click();
      await sleep(900);
      await snap(page, '08_booking_qr_zoom.png');
      await frame.locator('.fixed.inset-0 button').filter({ hasText: /^Đóng$/ }).last().click().catch(() => {});
      await sleep(400);
    }

    await frame.evaluate(() => document.querySelectorAll('.overflow-y-auto').forEach(el => { if (el.closest('.fixed')) el.scrollTop = 0; }));
    await sleep(250);
    await frame.locator('.fixed.inset-0 button', { hasText: 'Cố định hàng tuần' }).click().catch(() => {});
    await sleep(500);
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T3\s*$/ }).click().catch(() => {});
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T5\s*$/ }).click().catch(() => {});
    await sleep(500);
    await snap(page, '13_fixed_booking.png');
    await closeAnyModal(frame);

    // Session POS & Checkout Split 4 + Change
    await frame.locator('text=Cầu lông 1').first().click();
    await sleep(800);
    await snap(page, '09_session_pos.png');
    await frame.locator('.fixed.inset-0 button', { hasText: 'Thu tiền' }).first().click().catch(() => {});
    await sleep(700);
    const plusBtn = frame.locator('.fixed.inset-0 button').filter({ hasText: /^\+$/ }).first();
    if (await plusBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await plusBtn.click(); await sleep(120);
      await plusBtn.click(); await sleep(120);
      await plusBtn.click(); await sleep(120);
    }
    const nIn = frame.locator('.fixed.inset-0 input[type="number"]');
    if ((await nIn.count()) >= 2) await nIn.nth(1).fill('200000').catch(() => {});
    await sleep(600);
    await snap(page, '10_checkout_split.png');
    await closeAnyModal(frame);

    // Schedule Day & Week
    await nav(frame, 'Lịch đặt sân');
    await frame.evaluate(() => { const l = document.querySelector('.timeline-now-line'); if (l) l.scrollIntoView({ block: 'center' }); });
    await sleep(500);
    await snap(page, '11_schedule_day.png');
    await frame.locator('button').filter({ hasText: /^Tuần$/ }).first().click();
    await sleep(800);
    await snap(page, '12_schedule_week.png');

    // Matchmaking, POS/Inventory, Customers + Drawer, Cashbook, Reports + Heatmap
    await nav(frame, 'Ghép kèo');
    await snap(page, '14_matchmaking.png');

    await nav(frame, 'Nước, thuê đồ');
    await snap(page, '15_pos_inventory.png');

    await nav(frame, 'Khách hàng');
    await snap(page, '16_customers_list.png');
    await frame.locator('table tbody tr').filter({ hasText: 'Chị Lan Anh' }).first().click().catch(() => {});
    await sleep(700);
    await snap(page, '17_customer_drawer.png');
    await closeAnyModal(frame);

    await nav(frame, 'Thu chi');
    await snap(page, '18_cashbook.png');

    await nav(frame, 'Báo cáo');
    await sleep(1400);
    await snap(page, '19_reports_top.png');
    await frame.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(800);
    await snap(page, '20_reports_heatmap.png');
    await frame.evaluate(() => window.scrollTo(0, 0));

    // Ctrl+K
    await nav(frame, 'Sơ đồ sân');
    await frame.locator('header button').filter({ hasText: /Ctrl K/i }).first().click();
    await sleep(500);
    await frame.locator('.fixed.inset-0 input').first().fill('Hoàng Nam').catch(() => {});
    await sleep(450);
    await snap(page, '23_ctrl_k.png');
    await ctx.close();
  }

  // 2) Staff clean Desktop
  {
    const { ctx, page } = await openAndLogin(browser, 'staff', { width: 1536, height: 864 });
    await snap(page, '22_staff_view.png');
    await ctx.close();
  }

  // 3) Mobile 390x844
  {
    const { ctx, page, frame } = await openAndLogin(browser, 'admin', { width: 390, height: 844 }, true);
    await snap(page, '24_mobile_court_map.png');
    const fab = frame.locator('button[aria-label*="Đặt sân"], button.fixed.rounded-full').last();
    if (await fab.isVisible({ timeout: 2500 }).catch(() => false)) {
      await fab.click();
      await sleep(800);
      await snap(page, '25_mobile_booking.png');
    }
    await ctx.close();
  }

  await browser.close();
  console.log('=== ALL CLOUDCOURT SCREENSHOTS CAPTURED ===');
})();
