import fs from 'node:fs';
import path from 'node:path';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo');
const BUILD_DIR = path.join(ROOT, 'build');
const QA_DIR = path.join(ROOT, 'out/qa');
fs.mkdirSync(QA_DIR, { recursive: true });

const qaData = JSON.parse(fs.readFileSync(path.join(ROOT, 'out/qa_frames.json'), 'utf-8'));

// Pick 8 key representative frames across the whole 7m10s video
const targets = [
  { name: 'qa_01_intro.jpg', frame: 95 },
  { name: 'qa_02_setup_banks.jpg', frame: qaData.stillFrames[1].frame - 90 },
  { name: 'qa_03_court_map.jpg', frame: qaData.stillFrames[2].frame + 90 },
  { name: 'qa_04_qr_zoom.jpg', frame: qaData.stillFrames[3].frame + 260 },
  { name: 'qa_09_drawer.jpg', frame: qaData.stillFrames[8].frame + 120 },
  { name: 'qa_12a_roles.jpg', frame: qaData.stillFrames[11].frame - 180 },
  { name: 'qa_12b_mobile_split.jpg', frame: qaData.stillFrames[11].frame + 210 },
  { name: 'qa_13_outro.jpg', frame: qaData.stillFrames[12].frame },
];

(async () => {
  const browser = await openBrowser('chrome', {
    browserExecutable: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  });
  try {
    const comp = await selectComposition({
      serveUrl: BUILD_DIR,
      id: 'SanNhaMinhPromo',
      puppeteerInstance: browser,
    });
    for (const t of targets) {
      const clamped = Math.min(comp.durationInFrames - 1, Math.max(0, t.frame));
      const outPath = path.join(QA_DIR, t.name);
      await renderStill({
        composition: comp,
        serveUrl: BUILD_DIR,
        output: outPath,
        frame: clamped,
        imageFormat: 'jpeg',
        jpegQuality: 88,
        puppeteerInstance: browser,
      });
      console.log(`[QA STILL] ${t.name} (f=${clamped})`);
    }
  } finally {
    await browser.close({ silent: false });
  }
})();
