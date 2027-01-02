import { chromium } from 'playwright';
import path from 'node:path';

const APP_URL =
  'https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/public/captures');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getAppFrame(page) {
  for (let i = 0; i < 60; i++) {
    for (const f of page.frames()) {
      try { if (await f.evaluate(() => !!document.querySelector('#app'))) return f; } catch {}
    }
    await sleep(400);
  }
  throw new Error('no #app');
}

async function hideGasBanner(page) {
  await page.evaluate(() => {
    const warn = document.querySelector('#warning');
    if (warn) { const tr = warn.closest('tr'); if (tr) tr.style.display = 'none'; else warn.style.display = 'none'; }
    const sandbox = document.querySelector('#sandboxFrame');
    if (sandbox) sandbox.style.height = '100vh';
  });
}

async function closeAnyModal(frame, page) {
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

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await ctx.newPage();
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2500);
  await hideGasBanner(page);
  const frame = await getAppFrame(page);
  await frame.waitForFunction(() => !!document.querySelector('#login-user') || !!document.querySelector('aside nav'), { timeout: 30000 });
  if (await frame.locator('#login-user').isVisible().catch(() => false)) {
    await frame.locator('#login-user').fill('admin');
    await frame.locator('#login-pass').fill('123456');
    await frame.locator('button[type="submit"]').click();
  }
  await frame.waitForFunction(() => !!document.querySelector('aside nav'), { timeout: 45000 });
  await hideGasBanner(page);
  await sleep(2000);

  // 1) Fix 13_fixed_booking.png: click Đặt sân -> Cố định hàng tuần -> T3 & T5 -> show 24 buổi!
  await frame.locator('header button').filter({ hasText: /Đặt sân/i }).first().click();
  await sleep(700);
  await frame.locator('.fixed.inset-0 button', { hasText: 'Cố định hàng tuần' }).click();
  await sleep(500);
  await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T3\s*$/ }).click();
  await frame.locator('.fixed.inset-0 button').filter({ hasText: /^\s*T5\s*$/ }).click();
  await sleep(700);
  await page.screenshot({ path: path.join(OUT_DIR, '13_fixed_booking.png') });
  console.log('[FIX SNAP] 13_fixed_booking.png');
  await closeAnyModal(frame, page);

  // 2) Fix 10_checkout_split.png: Cầu lông 1 -> Thu tiền -> Chia 4 + Khách đưa 200000 -> shows Tiền thối lại!
  await frame.locator('text=Cầu lông 1').first().click();
  await sleep(700);
  await frame.locator('.fixed.inset-0 button', { hasText: 'Thu tiền' }).first().click();
  await sleep(800);
  // Click "+" beside Chia cho (default 1 -> click 3 times => 4!)
  const plusBtn = frame.locator('.fixed.inset-0 button').filter({ hasText: /^\+$/ }).first();
  if (await plusBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await plusBtn.click(); await sleep(150);
    await plusBtn.click(); await sleep(150);
    await plusBtn.click(); await sleep(150);
  }
  // Fill Khách đưa (2nd numeric input) = 200000
  const numInputs = frame.locator('.fixed.inset-0 input[type="number"]');
  if ((await numInputs.count()) >= 2) {
    await numInputs.nth(1).fill('200000');
  }
  await sleep(600);
  await page.screenshot({ path: path.join(OUT_DIR, '10_checkout_split.png') });
  console.log('[FIX SNAP] 10_checkout_split.png');
  await closeAnyModal(frame, page);

  // 3) Capture 17_customer_drawer.png: Khách hàng -> click row "Chị Lan Anh"
  await frame.locator('aside nav button').filter({ hasText: 'Khách hàng' }).first().click();
  await sleep(900);
  await frame.locator('text=Chị Lan Anh').first().click();
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '17_customer_drawer.png') });
  console.log('[FIX SNAP] 17_customer_drawer.png');

  await browser.close();
})();
