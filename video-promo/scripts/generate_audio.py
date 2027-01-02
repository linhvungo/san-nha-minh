import asyncio
import json
import os
import re
import subprocess
import wave
from pathlib import Path
from difflib import SequenceMatcher
from dotenv import load_dotenv
from google import genai
from google.genai import types

ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo")
load_dotenv(r"e:\@GSHEETS\san-nha-minh\.env")

VOICE_NAME = "vi-vn-training-6"
MODEL_NAME = "gemini-4-live"

SYSTEM_PROMPT = """Bạn là phát thanh viên nam người Cần Thơ (miền Tây Nam Bộ), giọng ấm áp, rõ ràng, tự nhiên, tự tin và thân thiện như đang hướng dẫn trực tiếp cho anh chị chủ sân thể thao.
QUY TẮC BẮT BUỘC:
1. Chỉ đọc NGUYÊN VĂN 100% đoạn lời thoại nằm trong thẻ <script>...</script> bằng giọng nam miền Tây (Cần Thơ) rõ chữ, nhịp vừa phải, truyền cảm.
2. Tuyệt đối KHÔNG chào hỏi thêm, KHÔNG bình luận, KHÔNG tự thêm câu dẫn, KHÔNG bỏ sót chữ, KHÔNG đọc tên thẻ <script>.
3. Ngắt nghỉ tự nhiên ở dấu phẩy và dấu chấm.
4. Phát âm tự nhiên các thuật ngữ: Google Sheets (Gu-gồ Sít), Pickleball (Píc-cồ-bôn), VietQR (Việt Qui-A), Timeline (Tham-lai), Heatmap (Hít-máp), Zalo (Da-lô), Excel (Ích-seo), Ctrl K (Cần-trô Ca)."""


def normalize_vn(text: str) -> str:
    t = text.lower()
    t = re.sub(r"[^\w\sàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, normalize_vn(a), normalize_vn(b)).ratio()


def probe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(out)


def postprocess_wav(raw_wav: Path, clean_wav: Path):
    # Trim leading/trailing dead silence gently, resample to 48kHz stereo, normalize to -14 LUFS
    cmd = [
        "ffmpeg", "-y", "-i", str(raw_wav),
        "-af", "silenceremove=start_periods=1:start_silence=0.1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.15:start_threshold=-45dB,areverse,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(clean_wav)
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


async def synth_scene(client, scene_id: str, text: str, raw_wav: Path):
    config = types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],
        output_audio_transcription=types.AudioTranscriptionConfig(),
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=VOICE_NAME)
            )
        ),
        system_instruction=SYSTEM_PROMPT,
    )
    pcm_chunks = []
    transcripts = []
    leading = True
    async with client.aio.live.connect(model=MODEL_NAME, config=config) as session:
        await session.send_realtime_input(text=f"<script>{text}</script>")
        async for response in session.receive():
            sc = response.server_content
            if not sc:
                continue
            if sc.model_turn:
                for part in sc.model_turn.parts:
                    if part.inline_data and part.inline_data.data:
                        chunk = part.inline_data.data
                        if leading and len(chunk) <= 4 and all(b == 0 for b in chunk):
                            continue
                        leading = False
                        pcm_chunks.append(chunk)
            if sc.output_transcription and sc.output_transcription.text:
                transcripts.append(sc.output_transcription.text)
            if sc.turn_complete:
                break

    pcm_data = b"".join(pcm_chunks)
    raw_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(raw_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm_data)
    return "".join(transcripts).strip(), len(pcm_data) / (24000 * 2)


async def main():
    scenes = json.loads((ROOT / "scripts" / "script_scenes.json").read_text(encoding="utf-8"))
    raw_dir = ROOT / "public" / "audio" / "raw"
    clean_dir = ROOT / "public" / "audio" / "scenes"
    clean_dir.mkdir(parents=True, exist_ok=True)

    client = genai.Client(http_options={"api_version": "v1beta"})
    manifest = []

    only_ids = set(os.environ.get("ONLY_SCENES", "").split(",")) - {""}

    for sc in scenes:
        sid = sc["id"]
        clean_wav = clean_dir / f"{sid}.wav"
        raw_wav = raw_dir / f"{sid}.wav"

        if only_ids and sid not in only_ids and clean_wav.exists():
            dur = probe_duration(clean_wav)
            manifest.append({
                "id": sid,
                "audio_file": f"audio/scenes/{sid}.wav",
                "duration_sec": round(dur, 3),
                "skipped_cached": True,
            })
            print(f"[CACHE] {sid}: {dur:.2f}s", flush=True)
            continue

        best_score = -1.0
        best_transcript = ""
        best_raw = None

        for attempt in range(1, 4):
            try:
                tmp_wav = raw_dir / f"{sid}_try{attempt}.wav"
                transcript, raw_dur = await synth_scene(client, sid, sc["voice_text"], tmp_wav)
                score = similarity(sc["voice_text"], transcript)
                print(f"[{sid}] try {attempt}: {raw_dur:.2f}s | sim={score:.3f}", flush=True)
                if score > best_score and raw_dur >= 5.0:
                    best_score = score
                    best_transcript = transcript
                    best_raw = tmp_wav
                if score >= 0.88 and raw_dur >= 5.0:
                    break
            except Exception as e:
                print(f"[{sid}] try {attempt} ERROR: {e}", flush=True)
                await asyncio.sleep(2)

        assert best_raw is not None, f"Failed to synthesize {sid}"
        raw_wav.write_bytes(best_raw.read_bytes())
        postprocess_wav(raw_wav, clean_wav)
        final_dur = probe_duration(clean_wav)
        print(f"  -> OK {sid}: final={final_dur:.2f}s (sim={best_score:.3f})", flush=True)

        manifest.append({
            "id": sid,
            "step_badge": sc["step_badge"],
            "title": sc["title"],
            "subtitle_headline": sc["subtitle_headline"],
            "voice_text": sc["voice_text"],
            "transcript": best_transcript,
            "similarity": round(best_score, 3),
            "audio_file": f"audio/scenes/{sid}.wav",
            "duration_sec": round(final_dur, 3),
        })
        await asyncio.sleep(0.5)

    total_sec = sum(m["duration_sec"] for m in manifest)
    out_manifest = {
        "model": MODEL_NAME,
        "voice": VOICE_NAME,
        "total_audio_sec": round(total_sec, 3),
        "scenes": manifest,
    }
    (ROOT / "public" / "audio" / "audio_manifest.json").write_text(
        json.dumps(out_manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"\n=== ALL DONE! Total voiceover duration: {total_sec:.2f}s ({total_sec/60:.2f} min) ===", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
