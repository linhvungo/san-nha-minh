import json
import os
import subprocess
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types

ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo")
load_dotenv(r"e:\@GSHEETS\san-nha-minh\.env")

MANIFEST = json.loads((ROOT / "public" / "audio" / "audio_manifest.json").read_text(encoding="utf-8"))
OUT_PATH = ROOT / "raea-film" / "data" / "audio_timings.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

client = genai.Client()

PROMPT_TEMPLATE = """You are a precise audio timestamp aligner.
Listen carefully to the attached Vietnamese voiceover audio (total duration: {dur:.2f} seconds).
Here is the exact spoken script:
"{script}"

Break this script into short natural phrases/clauses (about 6 to 14 words each, following sentence/comma boundaries so every visual cue and subtitle matches the exact second it is spoken).
Return ONLY a valid JSON array of objects, each with:
- "text": exact Vietnamese substring from the script
- "start": start time in seconds (float, e.g. 0.15)
- "end": end time in seconds (float, e.g. 3.40)

Rules:
- Timestamps must be strictly increasing, non-overlapping, between 0.0 and {dur:.2f}.
- The very first phrase starts when speech actually begins.
- Cover 100% of the script in order.
- Output raw JSON only, no markdown fences."""


def to_mp3_small(wav_path: Path, mp3_path: Path):
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    if not mp3_path.exists():
        subprocess.run([
            "ffmpeg", "-y", "-i", str(wav_path),
            "-ar", "16000", "-ac", "1", "-b:a", "48k", str(mp3_path)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    tmp_dir = ROOT / "raea-film" / "data" / "_tmp_mp3"
    results = {}
    if OUT_PATH.exists():
        results = json.loads(OUT_PATH.read_text(encoding="utf-8"))

    for sc in MANIFEST["scenes"]:
        sid = sc["id"]
        if sid in results and results[sid].get("cues"):
            print(f"[CACHE] {sid}: {len(results[sid]['cues'])} cues", flush=True)
            continue

        wav = ROOT / "public" / sc["audio_file"]
        mp3 = tmp_dir / f"{sid}.mp3"
        to_mp3_small(wav, mp3)
        dur = sc["duration_sec"]
        audio_bytes = mp3.read_bytes()

        prompt = PROMPT_TEMPLATE.format(dur=dur, script=sc["voice_text"])
        try:
            resp = client.models.generate_content(
                model="gemini-3.8-flash",
                contents=[
                    types.Part.from_bytes(data=audio_bytes, mime_type="audio/mp3"),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.0,
                ),
            )
            cues = json.loads(resp.text.strip())
            results[sid] = {
                "duration_sec": dur,
                "cues": cues,
            }
            print(f"[OK] {sid}: {dur:.2f}s -> {len(cues)} cues (last end={cues[-1]['end'] if cues else 0})", flush=True)
        except Exception as e:
            print(f"[ERR] {sid}: {e}", flush=True)
            raise

        OUT_PATH.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\nALL 13 SCENE TIMINGS EXTRACTED ->", OUT_PATH, flush=True)


if __name__ == "__main__":
    main()
