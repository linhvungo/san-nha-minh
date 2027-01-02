import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo\raea-film")
OUT_FINAL = ROOT / "out" / "cloudcourt"
OUT_SEG = ROOT / "out" / "cc_segments"
OUT_FINAL.mkdir(parents=True, exist_ok=True)
OUT_SEG.mkdir(parents=True, exist_ok=True)

ENV_PATH_BIN = r"C:\Users\linhn\.raea\bin"
RAEA_EXE = str(Path(ENV_PATH_BIN) / "raea.exe") if (Path(ENV_PATH_BIN) / "raea.exe").exists() else "raea"

FPS = 30
AUDIO_OFF_F = round(0.2 * FPS)

HOOKS = [
    ("hook_01", "Hook1CompareCosts", "cloudcourt-hook1-so-sanh-chi-phi"),
    ("hook_02", "Hook2OwnerEmpathy", "cloudcourt-hook2-tam-ly-chu-san"),
    ("hook_03", "Hook3DataOwnership", "cloudcourt-hook3-so-huu-du-lieu"),
    ("hook_04", "Hook4FastPunch", "cloudcourt-hook4-intro-nhanh"),
]

SHORT_HOOK_MAP = [
    ("hook_01", "cloudcourt-short-hook1-so-sanh-chi-phi"),
    ("hook_02", "cloudcourt-short-hook2-tam-ly-chu-san"),
    ("hook_03", "cloudcourt-short-hook3-so-huu-du-lieu"),
    ("hook_04", "cloudcourt-short-hook4-intro-nhanh"),
]


def load_env():
    env = os.environ.copy()
    env["PATH"] = ENV_PATH_BIN + os.pathsep + env.get("PATH", "")
    return env


def run_raea(entry: Path, out_mp4: Path, env: dict):
    t0 = time.time()
    print(f"[RAEA] {out_mp4.name}...", flush=True)
    res = subprocess.run(
        [RAEA_EXE, "render", str(entry.relative_to(ROOT)), str(out_mp4.relative_to(ROOT))],
        cwd=str(ROOT), env=env, capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    if res.returncode != 0:
        print(f"[FAIL] {out_mp4.name}:\n{res.stdout}\n{res.stderr}", flush=True)
        sys.exit(res.returncode)
    last = [l for l in res.stdout.splitlines() if l.strip()][-1] if res.stdout.strip() else "OK"
    print(f"  -> {time.time()-t0:.1f}s | {last}", flush=True)


def write_body_ts(cc_timings: dict):
    # Read original timings_data.ts metadata from audio_manifest.json + audio_timings.json
    base_t = json.loads((ROOT / "data" / "audio_timings.json").read_text(encoding="utf-8"))
    manifest = json.loads((ROOT.parent / "public" / "audio" / "audio_manifest.json").read_text(encoding="utf-8"))
    scenes = []
    for sc in manifest["scenes"]:
        sid = sc["id"]
        if sid == "scene_01_intro":
            continue
        if sid == "scene_12_roles_mobile_sync":
            info = cc_timings["scene_12_roles_mobile_sync_cc"]
            scenes.append({
                "id": sid,
                "stepBadge": sc["step_badge"],
                "title": sc["title"],
                "durationSec": info["duration_sec"],
                "cues": info["cues"],
            })
        elif sid == "scene_13_outro":
            info = cc_timings["scene_13_outro_cc"]
            scenes.append({
                "id": sid,
                "stepBadge": sc["step_badge"],
                "title": "Sân Trên Mây - CloudCourt — Vận hành gọn nhẹ trên Google Sheets",
                "durationSec": info["duration_sec"],
                "cues": info["cues"],
            })
        else:
            info = base_t[sid]
            scenes.append({
                "id": sid,
                "stepBadge": sc["step_badge"],
                "title": sc["title"],
                "durationSec": info["duration_sec"],
                "cues": info["cues"],
            })

    # Write clean src/cc_body_data.ts
    lines = [
        'import type { SceneMeta } from "./timings_data";',
        "export const CC_BODY_SCENES: SceneMeta[] = [",
    ]
    for s in scenes:
        lines.append("  " + json.dumps(s, ensure_ascii=False) + ",")
    lines.append("];")
    (ROOT / "src" / "cc_body_data.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return scenes


def write_hook_entry(hook_id: str, comp_name: str, dur_sec: float, cues: list, total_frames: int) -> Path:
    dur_f = AUDIO_OFF_F + int(-(-dur_sec * FPS // 1)) + 26
    cues_json = json.dumps(cues, ensure_ascii=False)
    code = f'''import {{ film, Part, useFrame }} from "raea";
import fRegular from "../fonts/BeVietnamPro-Regular.ttf";
import fMedium from "../fonts/BeVietnamPro-Medium.ttf";
import fSemiBold from "../fonts/BeVietnamPro-SemiBold.ttf";
import fBold from "../fonts/BeVietnamPro-Bold.ttf";
import fExtraBold from "../fonts/BeVietnamPro-ExtraBold.ttf";
import img02 from "../assets/captures/02_court_map.png";
import img24 from "../assets/captures/24_mobile_court_map.png";
import wavHook from "../assets/audio/{hook_id}.wav";
import sfxChime from "../assets/audio/chime.wav";
import {{ FPS, H, StadiumBackdrop3D, VoiceSubtitleBar, W }} from "./components";
import {{ {comp_name} }} from "./hooks";

const CUES = {cues_json};
const DUR_F = {dur_f};
const TOTAL_F = {total_frames};

function View() {{
  const f = useFrame();
  return (
    <>
      <StadiumBackdrop3D totalFrames={{DUR_F}} />
      <Part from={{{AUDIO_OFF_F}}} frames={{{dur_f - AUDIO_OFF_F}}}>
        <sound src={{wavHook}} voice volume={{1.0}} />
      </Part>
      <Part from={{10}} frames={{18}}>
        <sound src={{sfxChime}} volume={{0.22}} />
      </Part>
      <{comp_name} desktopSrc={{img02}} mobileSrc={{img24}} durationFrames={{DUR_F}} />
      <VoiceSubtitleBar cues={{CUES}} sceneOffsetSec={{0.2}} globalPct={{() => (f() + 1) / TOTAL_F}} />
    </>
  );
}}

export default film({{
  width: W,
  height: H,
  fps: FPS,
  frames: DUR_F,
  lufs: -14,
  fonts: [fRegular, fMedium, fSemiBold, fBold, fExtraBold],
  view: () => <View />,
}});
'''
    p = ROOT / "src" / f"_cc_{hook_id}.tsx"
    p.write_text(code, encoding="utf-8")
    return p, dur_f


def write_body_seg_entry(idx: int, sc: dict, gstart: int, total_f: int, base_tpl: str) -> tuple[Path, int]:
    dur_f = AUDIO_OFF_F + int(-(-sc["durationSec"] * FPS // 1)) + (52 if sc["id"] == "scene_13_outro" else 20)
    code = base_tpl
    # Swap body scene list & cloudcourt audio for scene 12 / 13
    code = code.replace('import { SCENES } from "./timings_data";', 'import { CC_BODY_SCENES as SCENES } from "./cc_body_data";')
    code = code.replace('import wav12 from "../assets/audio/scene_12_roles_mobile_sync.wav";', 'import wav12 from "../assets/audio/scene_12_roles_mobile_sync_cc.wav";')
    code = code.replace('import wav13 from "../assets/audio/scene_13_outro.wav";', 'import wav13 from "../assets/audio/scene_13_outro_cc.wav";')
    code = code.replace("frames: TOTAL_FRAMES,", f"frames: {dur_f},")
    code = code.replace(
        "const TIMELINE = SCENES.map((sc, idx) => {",
        f"const _GLOBAL_TOTAL = {total_f};\nconst _GLOBAL_OFFSET = {gstart};\nconst TIMELINE = [SCENES[{idx}]].map((sc, idx) => {{",
    )
    code = code.replace("const from = cursor;", "const from = 0;")
    code = code.replace("const globalPct = () => (rootFrame() + 1) / TOTAL_FRAMES;", "const globalPct = () => (_GLOBAL_OFFSET + rootFrame() + 1) / _GLOBAL_TOTAL;")
    code = code.replace("<music src={bgm} loop volume={0.14} />", "")
    code = code.replace("<Show when={idx() > 0}>", "<Show when={true}>")
    p = ROOT / "src" / f"_cc_body_{idx:02d}.tsx"
    p.write_text(code, encoding="utf-8")
    return p, dur_f


def write_short_entry(hook_id: str, cc_timings: dict) -> tuple[Path, int]:
    h_info = cc_timings[hook_id]
    b_info = cc_timings["teaser_body_cc"]
    hook_f = 6 + int(-(-h_info["duration_sec"] * FPS // 1)) + 10
    body_f = 6 + int(-(-b_info["duration_sec"] * FPS // 1)) + 24
    total_f = hook_f + body_f
    h_cues = json.dumps(h_info["cues"], ensure_ascii=False)
    b_cues = json.dumps(b_info["cues"], ensure_ascii=False)

    # Split teaser body into 4 crisp slides aligned to its 4 sentences!
    slide1 = int(body_f * 0.27)
    slide2 = int(body_f * 0.56)
    slide3 = int(body_f * 0.80)

    code = f'''import {{ film, Part }} from "raea";
import fRegular from "../fonts/BeVietnamPro-Regular.ttf";
import fMedium from "../fonts/BeVietnamPro-Medium.ttf";
import fSemiBold from "../fonts/BeVietnamPro-SemiBold.ttf";
import fBold from "../fonts/BeVietnamPro-Bold.ttf";
import fExtraBold from "../fonts/BeVietnamPro-ExtraBold.ttf";
import img02 from "../assets/captures/02_court_map.png";
import img07 from "../assets/captures/07_booking_modal.png";
import img19 from "../assets/captures/19_reports_top.png";
import img24 from "../assets/captures/24_mobile_court_map.png";
import wavHook from "../assets/audio/{hook_id}.wav";
import wavBody from "../assets/audio/teaser_body_cc.wav";
import bgm from "../assets/audio/bgm.mp3";
import sfxWhoosh from "../assets/audio/whoosh.wav";
import sfxChime from "../assets/audio/chime.wav";
import {{ SHORT_FPS, SHORT_H, SHORT_W, ShortBackdrop, ShortFeatureSlide, ShortHeader, ShortHookCard, ShortSubtitles }} from "./shorts";

const H_CUES = {h_cues};
const B_CUES = {b_cues};
const HOOK_F = {hook_f};
const BODY_F = {body_f};
const TOTAL_F = {total_f};

function ShortFilm() {{
  return (
    <>
      <ShortBackdrop />
      <music src={{bgm}} loop volume={{0.14}} />
      <ShortHeader />

      {{/* PART 1: Vertical Hook */}}
      <Part from={{0}} frames={{HOOK_F}}>
        <Part from={{6}} frames={{HOOK_F - 6}}>
          <sound src={{wavHook}} voice volume={{1.0}} />
        </Part>
        <ShortHookCard hookId="{hook_id}" mobileSrc={{img24}} durationFrames={{HOOK_F}} />
        <ShortSubtitles cues={{H_CUES}} offsetSec={{0.2}} />
      </Part>

      {{/* PART 2: Rapid 4-Slide Feature Showcase + CTA */}}
      <Part from={{HOOK_F}} frames={{BODY_F}}>
        <Part from={{0}} frames={{14}}><sound src={{sfxWhoosh}} volume={{0.3}} /></Part>
        <Part from={{6}} frames={{BODY_F - 6}}><sound src={{wavBody}} voice volume={{1.0}} /></Part>

        <Part from={{0}} frames={{{slide1}}}>
          <ShortFeatureSlide tag="SƠ ĐỒ SÂN TRỰC QUAN" headline="4 Trạng Thái Màu · Báo Quá Giờ" imgSrc={{img02}} durationFrames={{{slide1}}} />
        </Part>
        <Part from={{{slide1}}} frames={{{slide2 - slide1}}}>
          <ShortFeatureSlide tag="ĐẶT SÂN & 50 NH VIETQR" headline="Tự Tách Khung · QR Phóng To" imgSrc={{img07}} durationFrames={{{slide2 - slide1}}} />
        </Part>
        <Part from={{{slide2}}} frames={{{slide3 - slide2}}}>
          <ShortFeatureSlide tag="BÁO CÁO & THU NỢ" headline="Rõ Từng Đồng · Heatmap Giờ Vàng" imgSrc={{img19}} durationFrames={{{slide3 - slide2}}} />
        </Part>
        <Part from={{{slide3}}} frames={{{body_f - slide3}}}>
          <Part from={{4}} frames={{18}}><sound src={{sfxChime}} volume={{0.28}} /></Part>
          <ShortFeatureSlide tag="0 đ SERVER · 0 đ PHÍ THÁNG" headline="Sân Trên Mây · CloudCourt" imgSrc={{img02}} durationFrames={{{body_f - slide3}}} isCta={{true}} />
        </Part>

        <ShortSubtitles cues={{B_CUES}} offsetSec={{0.2}} />
      </Part>
    </>
  );
}}

export default film({{
  width: SHORT_W,
  height: SHORT_H,
  fps: SHORT_FPS,
  frames: TOTAL_F,
  lufs: -14,
  fonts: [fRegular, fMedium, fSemiBold, fBold, fExtraBold],
  view: () => <ShortFilm />,
}});
'''
    p = ROOT / "src" / f"_short_{hook_id}.tsx"
    p.write_text(code, encoding="utf-8")
    return p, total_f


def concat_and_mix(seg_paths: list[Path], out_mp4: Path, total_sec: float):
    ct = OUT_SEG / f"concat_{out_mp4.stem}.txt"
    ct.write_text("\n".join(f"file '{p.name}'" for p in seg_paths), encoding="utf-8")
    raw = OUT_SEG / f"_raw_{out_mp4.stem}.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(ct), "-c", "copy", str(raw)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    bgm = ROOT / "assets" / "audio" / "bgm.mp3"
    cmd = [
        "ffmpeg", "-y", "-i", str(raw), "-stream_loop", "-1", "-i", str(bgm),
        "-filter_complex",
        f"[0:a]asplit=2[vo][sc];"
        f"[1:a]volume=0.14,atrim=0:{total_sec:.2f},afade=t=in:st=0:d=1.5,afade=t=out:st={total_sec-2.5:.2f}:d=2.5[bgm_raw];"
        f"[bgm_raw][sc]sidechaincompress=threshold=0.02:ratio=6:attack=80:release=450[bgm_duck];"
        f"[vo][bgm_duck]amix=inputs=2:duration=first:dropout_transition=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]",
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest", str(out_mp4)
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    raw.unlink(missing_ok=True)
    ct.unlink(missing_ok=True)


def main():
    env = load_env()
    cc_timings = json.loads((ROOT / "data" / "cloudcourt_timings.json").read_text(encoding="utf-8"))
    body_scenes = write_body_ts(cc_timings)
    base_tpl = (ROOT / "src" / "film.tsx").read_text(encoding="utf-8")

    # Estimate body total frames
    body_frames = sum(AUDIO_OFF_F + int(-(-s["durationSec"] * FPS // 1)) + (52 if s["id"] == "scene_13_outro" else 20) for s in body_scenes)
    ref_hook_f = AUDIO_OFF_F + int(-(-cc_timings["hook_01"]["duration_sec"] * FPS // 1)) + 26

    t_all = time.time()

    # 1) Render 12 shared body segments ONCE (reused across all 4 full videos!)
    body_mp4s = []
    gcur = ref_hook_f
    for idx, sc in enumerate(body_scenes):
        mp4 = OUT_SEG / f"cc_body_{idx:02d}_{sc['id']}.mp4"
        body_mp4s.append(mp4)
        if mp4.exists() and mp4.stat().st_size > 100_000 and "--rebuild" not in sys.argv:
            print(f"[CACHE] {mp4.name}", flush=True)
            dur_f = AUDIO_OFF_F + int(-(-sc["durationSec"] * FPS // 1)) + (52 if sc["id"] == "scene_13_outro" else 20)
            gcur += dur_f
            continue
        entry, dur_f = write_body_seg_entry(idx, sc, gcur, ref_hook_f + body_frames, base_tpl)
        run_raea(entry, mp4, env)
        entry.unlink(missing_ok=True)
        gcur += dur_f

    # 2) Render 4 distinct 16:9 Hooks & stitch into 4 FULL 1080p MP4s + 4 Chapters files!
    for hook_id, comp_name, out_stem in HOOKS:
        h_info = cc_timings[hook_id]
        h_mp4 = OUT_SEG / f"cc_{hook_id}.mp4"
        hook_dur_f = AUDIO_OFF_F + int(-(-h_info["duration_sec"] * FPS // 1)) + 26
        total_f = hook_dur_f + body_frames
        if not (h_mp4.exists() and h_mp4.stat().st_size > 100_000 and "--rebuild" not in sys.argv):
            entry, _ = write_hook_entry(hook_id, comp_name, h_info["duration_sec"], h_info["cues"], total_f)
            run_raea(entry, h_mp4, env)
            entry.unlink(missing_ok=True)

        full_out = OUT_FINAL / f"{out_stem}.mp4"
        print(f"[CONCAT+MIX] {full_out.name} ({total_f/FPS:.1f}s)...", flush=True)
        concat_and_mix([h_mp4] + body_mp4s, full_out, total_f / FPS)

        # Write matching YouTube Chapters
        c_lines = [f"00:00 GIỚI THIỆU — {h_info['title']}"]
        cur = hook_dur_f
        for s in body_scenes:
            sec = int(cur // FPS)
            c_lines.append(f"{sec//60:02d}:{sec%60:02d} {s['stepBadge']} — {s['title']}")
            cur += AUDIO_OFF_F + int(-(-s["durationSec"] * FPS // 1)) + (52 if s["id"] == "scene_13_outro" else 20)
        c_lines.append(f"\nTổng thời lượng: {int((total_f/FPS)//60):02d}:{int((total_f/FPS)%60):02d}")
        c_lines.append("Thương hiệu: Sân Trên Mây - CloudCourt | Engine: raea 0.3.1 (D3D12 GPU) | Voice: vi-vn-training-6 (gemini-4-live)")
        (OUT_FINAL / f"{out_stem}_chapters.txt").write_text("\n".join(c_lines), encoding="utf-8")

    # 3) Render 4 native 9:16 Teaser Shorts (1080x1920)!
    if "--skip-shorts" not in sys.argv:
        for hook_id, out_stem in SHORT_HOOK_MAP:
            s_out = OUT_FINAL / f"{out_stem}.mp4"
            if s_out.exists() and s_out.stat().st_size > 100_000 and "--rebuild" not in sys.argv:
                print(f"[CACHE] {s_out.name}", flush=True)
                continue
            entry, total_f = write_short_entry(hook_id, cc_timings)
            run_raea(entry, s_out, env)
            entry.unlink(missing_ok=True)
    else:
        print("[SKIP] 4 Short 9:16 videos kept unchanged.", flush=True)

    print(f"\n=== ALL 8 CLOUDCOURT VIDEOS COMPLETE in {time.time()-t_all:.1f}s -> {OUT_FINAL} ===", flush=True)


if __name__ == "__main__":
    main()
