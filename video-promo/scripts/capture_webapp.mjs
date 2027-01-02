import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const APP_URL =
  'https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/public/captures');
const CLIPS_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/public/captures/clips');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(CLIPS_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getAppFrame(page) {
  for (let i = 0; i < 60; i++) {
    for (const f of page.frames()) {
      try {
        const hasApp = await f.evaluate(() => !!document.querySelector('#app'));
        if (hasApp) return f;
      } catch {}
    }
    await sleep(400);
  }
  throw new Error('Could not locate #app inside GAS iframe');
}

async function hideGasBanner(page) {
  await page.evaluate(() => {
    const warn = document.querySelector('#warning');
    if (warn) {
      const tr = warn.closest('tr');
      if (tr) tr.style.display = 'none';
      else warn.style.display = 'none';
    }
    const sandbox = document.querySelector('#sandboxFrame');
    if (sandbox) sandbox.style.height = '100vh';
  });
}

async function waitAppReady(frame) {
  await frame.waitForFunction(() => {
    const app = document.querySelector('#app');
    return app && !app.hasAttribute('v-cloak') && app.innerText.trim().length > 20;
  }, { timeout: 30000 });
}

async function loginAs(frame, username) {
  const loginInput = frame.locator('#login-user');
  if (await loginInput.isVisible({ timeout: 4000 }).catch(() => false)) {
    await loginInput.fill(username);
    await frame.locator('#login-pass').fill('123456');
    await frame.locator('button[type="submit"]').click();
  }
  await frame.waitForFunction(() => !!document.querySelector('aside nav') || !!document.querySelector('header'), { timeout: 45000 });
  await sleep(2500);
}

async function closeAnyModal(frame, page) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const modals = frame.locator('.fixed.inset-0');
    const count = await modals.count();
    if (count === 0) break;
    const topModal = modals.last();
    // Try explicit "Đóng" button first, otherwise first top-right close icon button
    const dongBtn = topModal.locator('button').filter({ hasText: /^Đóng$/ }).last();
    if (await dongBtn.isVisible({ timeout: 600 }).catch(() => false)) {
      await dongBtn.click({ timeout: 3000 }).catch(() => {});
    } else {
      // Find icon close button inside top modal header (usually first button with an svg/x icon)
      const xBtn = topModal.locator('button').first();
      if (await xBtn.isVisible({ timeout: 600 }).catch(() => false)) {
        await xBtn.click({ timeout: 3000 }).catch(() => {});
      } else {
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    await sleep(450);
  }
}

async function clickNav(frame, page, labelText) {
  await closeAnyModal(frame, page);
  const btn = frame.locator('aside nav button').filter({ hasText: labelText }).first();
  await btn.click({ timeout: 10000 });
  await sleep(900);
}

async function snap(page, filename) {
  const p = path.join(OUT_DIR, filename);
  await page.screenshot({ path: p, type: 'png' });
  console.log('[SNAP]', filename);
}

async function captureRemainingDesktop() {
  console.log('=== DESKTOP REMAINING CAPTURE (10..23 + 13_fixed) ===');
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'],
  });
  const context = await browser.newContext({
    viewport: { width: 1536, height: 864 },
    deviceScaleFactor: 1,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2500);
  await hideGasBanner(page);
  const frame = await getAppFrame(page);
  await waitAppReady(frame);
  await loginAs(frame, 'admin');
  await hideGasBanner(page);
  await sleep(1800);

  // 13. Fixed Weekly Booking Modal (Cố định hàng tuần)
  await frame.locator('header button').filter({ hasText: /Đặt sân/i }).first().click({ timeout: 5000 });
  await sleep(800);
  const fixedTab = frame.locator('.fixed.inset-0 button').filter({ hasText: /Cố định/i }).first();
  if (await fixedTab.isVisible({ timeout: 3000 }).catch(() => false)) {
    await fixedTab.click({ timeout: 3000 });
    await sleep(600);
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^T3$/ }).first().click({ timeout: 2000 }).catch(() => {});
    await frame.locator('.fixed.inset-0 button').filter({ hasText: /^T5$/ }).first().click({ timeout: 2000 }).catch(() => {});
    await sleep(700);
    await snap(page, '13_fixed_booking.png');
  }
  await closeAnyModal(frame, page);

  // 10. Checkout Split 4 Ways (Click Cầu lông 1 -> Thu tiền -> Split 4)
  await frame.locator('text=Cầu lông 1').first().click({ timeout: 5000 });
  await sleep(800);
  const thuBtn = frame.locator('.fixed.inset-0 button').filter({ hasText: /Thu tiền/i }).first();
  if (await thuBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await thuBtn.click({ timeout: 3000 });
    await sleep(1000);
    // Try clicking split 4 button or setting split input = 4
    const splitInput = frame.locator('.fixed.inset-0 input[type="number"]').nth(1);
    const splitBtn4 = frame.locator('.fixed.inset-0 button').filter({ hasText: /^4$/ }).first();
    if (await splitBtn4.isVisible({ timeout: 1000 }).catch(() => false)) {
      await splitBtn4.click().catch(() => {});
    } else if (await splitInput.isVisible({ timeout: 1000 }).catch(() => false)) {
      await splitInput.fill('4').catch(() => {});
    }
    await sleep(900);
    await snap(page, '10_checkout_split.png');
  }
  await closeAnyModal(frame, page);

  // 11. Lịch đặt sân (Ngày)
  await clickNav(frame, page, 'Lịch đặt sân');
  await sleep(1000);
  await frame.evaluate(() => {
    const line = document.querySelector('.timeline-now-line');
    if (line) line.scrollIntoView({ block: 'center' });
  });
  await sleep(500);
  await snap(page, '11_schedule_day.png');

  // 12. Lịch đặt sân (Tuần)
  await frame.locator('button').filter({ hasText: /^Tuần$/ }).first().click({ timeout: 5000 });
  await sleep(900);
  await snap(page, '12_schedule_week.png');

  // 14. Ghép kèo
  await clickNav(frame, page, 'Ghép kèo');
  await sleep(900);
  await snap(page, '14_matchmaking.png');

  // 15. Nước, thuê đồ & Kho
  await clickNav(frame, page, 'Nước, thuê đồ');
  await sleep(900);
  await snap(page, '15_pos_inventory.png');

  // 16. Khách hàng
  await clickNav(frame, page, 'Khách hàng');
  await sleep(900);
  await snap(page, '16_customers_list.png');

  // 17. Customer Slide-over Drawer (Chị Lan Anh - FIFO Debt)
  const debtBtn = frame.locator('tr').filter({ hasText: 'Chị Lan Anh' }).locator('button').first();
  if (await debtBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await debtBtn.click({ timeout: 4000 });
    await sleep(800);
    await snap(page, '17_customer_drawer.png');
  }
  await closeAnyModal(frame, page);

  // 18. Sổ Thu chi
  await clickNav(frame, page, 'Thu chi');
  await sleep(900);
  await snap(page, '18_cashbook.png');

  // 19. Báo cáo (Top: KPIs + Weekly Bar + Doughnut)
  await clickNav(frame, page, 'Báo cáo');
  await sleep(1600);
  await snap(page, '19_reports_top.png');

  // 20. Báo cáo (Heatmap)
  await frame.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sleep(800);
  await snap(page, '20_reports_heatmap.png');
  await frame.evaluate(() => window.scrollTo(0, 0));

  // 23. Ctrl+K Quick Search Palette
  await clickNav(frame, page, 'Sơ đồ sân');
  await sleep(500);
  await frame.locator('header button').filter({ hasText: /Ctrl K/i }).first().click({ timeout: 5000 });
  await sleep(600);
  const cmdInput = frame.locator('.fixed.inset-0 input').first();
  if (await cmdInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await cmdInput.fill('Hoàng Nam');
    await sleep(500);
  }
  await snap(page, '23_ctrl_k.png');
  await closeAnyModal(frame, page);

  // 22. Logout & Login as Staff
  const avatarBtn = frame.locator('header button').last();
  await avatarBtn.click({ timeout: 4000 });
  await sleep(400);
  await frame.locator('button').filter({ hasText: /Đăng xuất/i }).first().click({ timeout: 4000 });
  await sleep(1400);
  await loginAs(frame, 'staff');
  await hideGasBanner(page);
  await sleep(1600);
  await snap(page, '22_staff_view.png');

  await browser.close();
}

async function captureMobile() {
  console.log('=== MOBILE CAPTURE (390x844) ===');
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox'],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2500);
  await hideGasBanner(page);
  const frame = await getAppFrame(page);
  await waitAppReady(frame);
  await loginAs(frame, 'admin');
  await hideGasBanner(page);
  await sleep(2000);

  await snap(page, '24_mobile_court_map.png');

  // Mobile FAB
  const fab = frame.locator('button[aria-label*="Đặt sân"], button.fixed.rounded-full').last();
  if (await fab.isVisible({ timeout: 2500 }).catch(() => false)) {
    await fab.click({ timeout: 3000 });
    await sleep(900);
    await snap(page, '25_mobile_booking.png');
    await closeAnyModal(frame, page);
  }

  await browser.close();
}

async function captureLiveClip() {
  console.log('=== LIVE INTERACTION CLIP (clip_booking_qr.mp4) ===');
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1536, height: 864 },
    recordVideo: { dir: CLIPS_DIR, size: { width: 1536, height: 864 } },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  const page = await ctx.newPage();
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2500);
  await hideGasBanner(page);
  const frame = await getAppFrame(page);
  await waitAppReady(frame);
  await loginAs(frame, 'admin');
  await hideGasBanner(page);
  await sleep(1000);

  await frame.locator('header button').filter({ hasText: /Đặt sân/i }).first().click({ timeout: 5000 });
  await sleep(1200);
  await frame.locator('.fixed.inset-0 button').filter({ hasText: /^2 giờ$/ }).first().click({ timeout: 2000 }).catch(() => {});
  await sleep(800);
  await frame.locator('.fixed.inset-0 button').filter({ hasText: /Cầu lông 3/i }).first().click({ timeout: 2000 }).catch(() => {});
  await sleep(800);
  const modalBox = frame.locator('.fixed.inset-0').last();
  await modalBox.locator('input[type="number"]').first().fill('100000').catch(() => {});
  await sleep(600);
  await modalBox.locator('button').filter({ hasText: /^Chuyển khoản$/ }).first().click({ timeout: 2000 }).catch(() => {});
  await sleep(1500);
  await frame.evaluate(() => {
    document.querySelectorAll('.overflow-y-auto').forEach((el) => {
      if (el.closest('.fixed')) el.scrollTo({ top: el.scrollHeight * 0.5, behavior: 'smooth' });
    });
  });
  await sleep(1200);
  const qrImg = frame.locator('img[src*="vietqr.io"]').first();
  if (await qrImg.isVisible({ timeout: 3000 }).catch(() => false)) {
    await qrImg.click({ timeout: 3000 });
    await sleep(2400);
  }
  const videoPath = await page.video().path();
  await ctx.close();
  const outMp4 = path.join(CLIPS_DIR, 'clip_booking_qr.mp4');
  execSync(
    `ffmpeg -y -sseof -10.0 -i "${videoPath}" -vf "scale=1920:1080:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -r 30 -crf 16 -an "${outMp4}"`,
    { stdio: 'ignore' }
  );
  fs.unlinkSync(videoPath);
  console.log('[CLIP]', 'clip_booking_qr.mp4');
  await browser.close();
}

(async () => {
  try {
    await captureRemainingDesktop();
    await captureMobile();
    await captureLiveClip();
    console.log('=== ALL CAPTURES COMPLETE ===');
  } catch (err) {
    console.error('CAPTURE FAILED:', err);
    process.exit(1);
  }
})();
