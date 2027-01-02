import { chromium } from 'playwright';
import path from 'node:path';

const APP_URL =
  'https://script.google.com/macros/s/AKfycbzTTZmKwOg4alHnFZhywAV1J9LTuPvlNZiJdcJUsyPsQJHBrfJPl-IJDUPQotP1A6vdOg/exec';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo/public/captures');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openAndLogin(browser, username) {
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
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
  await sleep(2200);
  return { ctx, page, frame };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });

  // 1) Admin -> Khách hàng -> click Chị Lan Anh -> 17_customer_drawer.png
  {
    const { ctx, page, frame } = await openAndLogin(browser, 'admin');
    await frame.locator('aside nav button').filter({ hasText: 'Khách hàng' }).first().click();
    await sleep(900);
    await frame.locator('table tbody tr').filter({ hasText: 'Chị Lan Anh' }).first().click();
    await sleep(900);
    await page.screenshot({ path: path.join(OUT_DIR, '17_customer_drawer.png') });
    console.log('[SNAP] 17_customer_drawer.png OK');
    await ctx.close();
  }

  // 2) Staff -> 22_staff_view.png (fresh session!)
  {
    const { ctx, page } = await openAndLogin(browser, 'staff');
    await page.screenshot({ path: path.join(OUT_DIR, '22_staff_view.png') });
    console.log('[SNAP] 22_staff_view.png OK');
    await ctx.close();
  }

  await browser.close();
})();
