import json
from pathlib import Path

root = Path(r"e:\@GSHEETS\san-nha-minh\video-promo")
m = json.loads((root / "public" / "audio" / "audio_manifest.json").read_text(encoding="utf-8"))
fps = 30
audio_off = round(0.2 * fps)
cursor = 0
lines = []
for i, sc in enumerate(m["scenes"]):
    af = int(-(-sc["duration_sec"] * fps // 1))
    pad = 28 if i == 0 else (52 if i == len(m["scenes"]) - 1 else 20)
    sec = int(cursor // fps)
    lines.append(f"{sec//60:02d}:{sec%60:02d} {sc['step_badge']} — {sc['title']}")
    cursor += audio_off + af + pad
tot = cursor / fps
lines.append("")
lines.append(f"Tổng thời lượng: {int(tot//60):02d}:{int(tot%60):02d} ({cursor} frames @ {fps}fps)")
lines.append("Engine: shinyobjectz/raea 0.3.1 (D3D12 GPU Solid + Three.js)")
lines.append("Giọng đọc: vi-vn-training-6 (gemini-4-live)")
out = root / "raea-film" / "out" / "youtube_chapters.txt"
out.write_text("\n".join(lines), encoding="utf-8")
print("\n".join(lines))
