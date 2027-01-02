import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo\raea-film")
OUT_SEG = ROOT / "out" / "segments"
OUT_SEG.mkdir(parents=True, exist_ok=True)
ENV_PATH_BIN = r"C:\Users\linhn\.raea\bin"

# Parse scene IDs from timings_data.ts via JSON manifest
MANIFEST = json.loads((ROOT.parent / "public" / "audio" / "audio_manifest.json").read_text(encoding="utf-8"))
SCENES = MANIFEST["scenes"]
FPS = 30
AUDIO_OFF_F = round(0.2 * FPS)

# Compute total frames matching src/film.tsx exactly
TOTAL_FRAMES = 0
SEG_INFO = []
for i, sc in enumerate(SCENES):
    af = int(-(-sc["duration_sec"] * FPS // 1))
    pad = 28 if i == 0 else (52 if i == len(SCENES) - 1 else 20)
    dur_f = AUDIO_OFF_F + af + pad
    SEG_INFO.append((i, sc["id"], TOTAL_FRAMES, dur_f))
    TOTAL_FRAMES += dur_f

TEMPLATE = (ROOT / "src" / "film.tsx").read_text(encoding="utf-8")


def write_scene_entry(idx: int, sid: str, gstart: int, dur_f: int) -> Path:
    # Wrap GlobalFilm slice so each raea process ONLY renders ONE scene (tiny VRAM, ~2.5s/150f!)
    entry = TEMPLATE.replace(
        "frames: TOTAL_FRAMES,",
        f"frames: {dur_f},",
    ).replace(
        "const TIMELINE = SCENES.map((sc, idx) => {",
        f"const _GLOBAL_TOTAL = {TOTAL_FRAMES};\nconst _GLOBAL_OFFSET = {gstart};\nconst TIMELINE = [SCENES[{idx}]].map((sc, idx) => {{",
    ).replace(
        "const from = cursor;",
        "const from = 0;",
    ).replace(
        "const globalPct = () => (rootFrame() + 1) / TOTAL_FRAMES;",
        "const globalPct = () => (_GLOBAL_OFFSET + rootFrame() + 1) / _GLOBAL_TOTAL;",
    ).replace(
        "<music src={bgm} loop volume={0.14} />",
        "{/* BGM mixed continuously across full video in FFmpeg pass */}",
    ).replace(
        "<Show when={idx() > 0}>",
        f"<Show when={{{str(idx > 0).lower()}}}>",
    )
    out = ROOT / "src" / f"_seg_{idx:02d}.tsx"
    out.write_text(entry, encoding="utf-8")
    return out


def main():
    import os
    env = os.environ.copy()
    env["PATH"] = ENV_PATH_BIN + os.pathsep + env.get("PATH", "")
    raea_exe = str(Path(ENV_PATH_BIN) / "raea.exe")
    if not Path(raea_exe).exists():
        raea_exe = "raea"

    only_idx = set(int(x) for x in sys.argv[1:]) if len(sys.argv) > 1 else None
    t_all = time.time()
    seg_files = []

    for i, sid, gstart, dur_f in SEG_INFO:
        mp4 = OUT_SEG / f"seg_{i:02d}_{sid}.mp4"
        seg_files.append(mp4)
        if only_idx is not None and i not in only_idx:
            continue
        if mp4.exists() and mp4.stat().st_size > 100_000 and only_idx is None:
            print(f"[CACHE] seg_{i:02d}_{sid}.mp4 ({dur_f}f)", flush=True)
            continue

        entry = write_scene_entry(i, sid, gstart, dur_f)
        t0 = time.time()
        print(f"[RENDER] seg_{i:02d}_{sid} ({dur_f}f / {dur_f/FPS:.1f}s)...", flush=True)
        res = subprocess.run(
            [raea_exe, "render", str(entry.relative_to(ROOT)), str(mp4.relative_to(ROOT))],
            cwd=str(ROOT),
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        if res.returncode != 0:
            print(f"[FAIL] seg_{i:02d}: {res.stdout}\n{res.stderr}", flush=True)
            sys.exit(res.returncode)
        # Print last non-empty summary line
        last = [l for l in res.stdout.splitlines() if l.strip()][-1] if res.stdout.strip() else "OK"
        print(f"  -> DONE in {time.time()-t0:.1f}s | {last}", flush=True)
        entry.unlink(missing_ok=True)

    # Concatenate all 13 segments + overlay continuous looped BGM with sidechain ducking + -14 LUFS master!
    concat_txt = OUT_SEG / "concat.txt"
    concat_txt.write_text("\n".join(f"file '{p.name}'" for p in seg_files), encoding="utf-8")

    raw_concat = ROOT / "out" / "_concat_raw.mp4"
    print("\n[FFMPEG] Concatenating 13 rendered segments...", flush=True)
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-c", "copy", str(raw_concat)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    final_mp4 = ROOT / "out" / "san-nha-minh-raea-1080p.mp4"
    bgm = ROOT / "assets" / "audio" / "bgm.mp3"
    print("[FFMPEG] Mixing continuous BGM (sidechain auto-duck) & mastering -14 LUFS...", flush=True)
    cmd = [
        "ffmpeg", "-y",
        "-i", str(raw_concat),
        "-stream_loop", "-1", "-i", str(bgm),
        "-filter_complex",
        "[0:a]asplit=2[vo][sc];"
        "[1:a]volume=0.14,atrim=0:" + f"{TOTAL_FRAMES/FPS:.2f}" + ",afade=t=in:st=0:d=1.5,afade=t=out:st=" + f"{TOTAL_FRAMES/FPS - 2.5:.2f}" + ":d=2.5[bgm_raw];"
        "[bgm_raw][sc]sidechaincompress=threshold=0.02:ratio=6:attack=80:release=450[bgm_duck];"
        "[vo][bgm_duck]amix=inputs=2:duration=first:dropout_transition=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]",
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest",
        str(final_mp4),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    raw_concat.unlink(missing_ok=True)
    print(f"\n=== ALL DONE in {time.time()-t_all:.1f}s -> {final_mp4} ===", flush=True)


if __name__ == "__main__":
    main()
