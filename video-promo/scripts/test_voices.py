import asyncio
import os
import wave
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv(r"e:\@GSHEETS\san-nha-minh\.env")

TEST_LINE = (
    "Chào bà con và anh chị chủ sân! Hôm nay mình giới thiệu bộ web quản lý sân cầu lông, "
    "pickleball Sân Nhà Mình, chạy thẳng trên Google Sheets, đặt sân thu tiền gọn ơ, không sót một đồng."
)

SYSTEM_PROMPT = """Bạn là phát thanh viên nam người Cần Thơ (miền Tây Nam Bộ), giọng ấm áp, rõ ràng, tự nhiên, thân thiện như đang hướng dẫn trực tiếp cho anh chị chủ sân.
NHIỆM VỤ BẮT BUỘC:
- Chỉ đọc NGUYÊN VĂN 100% đoạn lời thoại nằm trong thẻ <script>...</script> bằng giọng nam miền Tây (Cần Thơ) tự nhiên.
- Tuyệt đối KHÔNG chào hỏi thêm, KHÔNG bình luận, KHÔNG thêm bớt từ, KHÔNG đọc tên thẻ <script>.
- Ngắt nghỉ tự nhiên theo dấu câu, phát âm chuẩn các thuật ngữ: Google Sheets, Pickleball, VietQR, Timeline, Heatmap, Zalo."""


async def synth_sample(client, voice_name: str, out_wav: Path):
    config = types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],
        output_audio_transcription=types.AudioTranscriptionConfig(),
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_name)
            )
        ),
        system_instruction=SYSTEM_PROMPT,
    )
    pcm_chunks = []
    transcripts = []
    leading = True
    async with client.aio.live.connect(model="gemini-4-live", config=config) as session:
        await session.send_realtime_input(text=f"<script>{TEST_LINE}</script>")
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
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm_data)
    dur = len(pcm_data) / (24000 * 2)
    print(f"[{voice_name}] {dur:.2f}s | bytes={len(pcm_data)} | transcript={''.join(transcripts)}")


async def main():
    client = genai.Client(http_options={"api_version": "v1beta"})
    out_dir = Path(r"e:\@GSHEETS\san-nha-minh\video-promo\public\audio\voice_tests")
    for v in ["vi-vn-training-8", "vi-vn-training-6", "vi-vn-training-2"]:
        try:
            await synth_sample(client, v, out_dir / f"{v}.wav")
        except Exception as e:
            print(f"[{v}] ERROR: {e}")


if __name__ == "__main__":
    asyncio.run(main())
