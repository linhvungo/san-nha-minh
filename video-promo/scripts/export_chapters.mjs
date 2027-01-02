import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('e:/@GSHEETS/san-nha-minh/video-promo');
const manifestPath = path.join(ROOT, 'public/audio/audio_manifest.json');
const outDir = path.join(ROOT, 'out');
fs.mkdirSync(outDir, { recursive: true });

const FPS = 30;
const PAD = 22;

function fmtTS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const data = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
let cursorFrames = 0;
const lines = [];
const stillFrames = [];

data.scenes.forEach((sc, idx) => {
  const audioFrames = Math.ceil(sc.duration_sec * FPS);
  const pad = idx === 0 ? 30 : idx === data.scenes.length - 1 ? 45 : PAD;
  const dur = audioFrames + pad;
  lines.push(`${fmtTS(cursorFrames / FPS)} ${sc.step_badge} — ${sc.title}`);
  // Pick mid-scene QA still frame
  stillFrames.push({
    id: sc.id,
    frame: cursorFrames + Math.round(dur * 0.48),
  });
  cursorFrames += dur;
});

const totalSec = cursorFrames / FPS;
lines.push('');
lines.push(`Tổng thời lượng: ${fmtTS(totalSec)} (${cursorFrames} frames @ ${FPS}fps)`);
lines.push(`Giọng đọc: ${data.voice} (${data.model})`);

const outTxt = path.join(outDir, 'youtube_chapters.txt');
fs.writeFileSync(outTxt, lines.join('\n'), 'utf-8');
fs.writeFileSync(path.join(outDir, 'qa_frames.json'), JSON.stringify({ totalFrames: cursorFrames, totalSec, stillFrames }, null, 2), 'utf-8');
console.log(lines.join('\n'));
