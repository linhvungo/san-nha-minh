import asyncio
import json
import re
import subprocess
import wave
from difflib import SequenceMatcher
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types

ROOT = Path(r"e:\@GSHEETS\san-nha-minh\video-promo")
OUT_AUDIO = ROOT / "raea-film" / "assets" / "audio"
RAW_DIR = ROOT / "raea-film" / "data" / "cloudcourt_raw"
TMP_MP3 = ROOT / "raea-film" / "data" / "_tmp_cc_mp3"
TIMINGS_PATH = ROOT / "raea-film" / "data" / "cloudcourt_timings.json"

OUT_AUDIO.mkdir(parents=True, exist_ok=True)
RAW_DIR.mkdir(parents=True, exist_ok=True)
TMP_MP3.mkdir(parents=True, exist_ok=True)

load_dotenv(r"e:\@GSHEETS\san-nha-minh\.env")

VOICE_NAME = "vi-vn-training-6"
MODEL_NAME = "gemini-4-live"

SYSTEM_PROMPT = """Bạn là phát thanh viên nam người Cần Thơ (miền Tây Nam Bộ), giọng ấm áp, rõ ràng, tự tin, năng lượng và thân thiện như đang hướng dẫn trực tiếp cho anh chị chủ sân thể thao.
QUY TẮC BẮT BUỘC:
1. Chỉ đọc NGUYÊN VĂN 100% đoạn lời thoại nằm trong thẻ <script>...</script> bằng giọng nam miền Tây (Cần Thơ) rõ chữ.
2. Tuyệt đối KHÔNG chào hỏi thêm, KHÔNG bình luận, KHÔNG lặp lại bất kỳ câu nào, KHÔNG thêm bớt từ, KHÔNG đọc tên thẻ <script>.
3. Ngắt nghỉ tự nhiên theo dấu câu.
4. Phát âm tự nhiên các thuật ngữ:
   - "Sân Trên Mây — CloudCourt" đọc tự nhiên: Sân Trên Mây, Cloud Court (cờ-lao-cót).
   - "Google Sheets": Gu-gồ Sít.
   - "Google Drive": Gu-gồ Đrai.
   - "Pickleball": Píc-cồ-bôn.
   - "Ctrl K": Cần-trô Ca."""

ITEMS = [
    {
        "id": "hook_01",
        "title": "Hook 1 — Đối chiếu thẳng 3 tầng chi phí",
        "text": (
            "Phần mềm quản lý sân bây giờ: khởi tạo tốn tiền triệu, mỗi tháng đóng thêm tiền thuê bao, "
            "mở thêm sân hay thêm nhân viên lại đội giá, tính ra một năm bay đứt cả chục triệu đồng! "
            "Còn với Sân Trên Mây — CloudCourt: không đồng thuê server, không đồng phí tháng, "
            "không đồng phí nâng cấp theo số sân, vì toàn bộ hệ thống chạy thẳng trên chính file Google Sheets của bạn. "
            "Mua một lần, dữ liệu của mình, dùng hoài không lo khóa app!"
        ),
    },
    {
        "id": "hook_02",
        "title": "Hook 2 — Tâm lý chủ sân",
        "text": (
            "Mở sân cầu lông, pickleball vốn đầu tư mặt bằng với đèn thảm đã nặng rồi, "
            "đừng để mỗi tháng phải gồng thêm tiền thuê phần mềm quản lý nữa. "
            "Sân Trên Mây — CloudCourt bỏ hẳn cả ba khoản nặng đầu: không tốn phí cài server ban đầu, "
            "không tốn phí duy trì hàng tháng, không giới hạn số sân hay số nhân viên trực quầy. "
            "Cứ có tài khoản Google miễn phí là chạy phà phà trên máy tính lẫn điện thoại!"
        ),
    },
    {
        "id": "hook_03",
        "title": "Hook 3 — Nỗi sợ khóa app & mất dữ liệu",
        "text": (
            "Ngưng trả tiền thuê phần mềm một tháng là khóa sổ, mất luôn lịch khách quen? "
            "Với Sân Trên Mây — CloudCourt, chi phí khởi tạo gọn ơ, chi phí máy chủ bằng không, "
            "duy trì hàng tháng bằng không. Dữ liệu nằm gọn trong Google Drive của chính bạn, "
            "thêm sân, thêm tài khoản lễ tân hoàn toàn miễn phí, không sót một đồng tiền sân lẫn tiền nước."
        ),
    },
    {
        "id": "hook_04",
        "title": "Hook 4 — Intro nhanh cực gắt (8–11s)",
        "text": (
            "Thuê phần mềm quản lý sân tốn tiền triệu mỗi năm? Quên đi! "
            "Sân Trên Mây — CloudCourt: không đồng server, không đồng phí tháng, "
            "không giới hạn sân và nhân viên, chạy trọn gói trên chính Google Sheets của bạn!"
        ),
    },
    {
        "id": "scene_12_roles_mobile_sync_cc",
        "title": "Phân quyền, Mobile, Đồng bộ & Ctrl+K (CloudCourt)",
        "text": (
            "Ngoài chín bước vận hành chính, Sân Trên Mây — CloudCourt còn giải quyết trọn vẹn ba nỗi lo lớn của chủ sân. "
            "Thứ nhất là phân quyền nhân viên: trong Cài đặt, bạn tạo tài khoản cho lễ tân và có thể khóa bất cứ lúc nào. "
            "Khi nhân viên đăng nhập, toàn bộ mục Thu chi, Báo cáo, Cài đặt và giá vốn đều tự động ẩn đi. "
            "Mọi khoản tiền nhân viên thu đều lưu rõ tên người thu trên sổ, và chỉ duy nhất tài khoản Chủ sân mới có quyền xóa sửa dữ liệu. "
            "Thứ hai là giao diện tối ưu sẵn cho điện thoại, không cần tải app từ kho ứng dụng, mở trình duyệt là có ngay thanh điều hướng phía dưới và nút dấu cộng đặt sân nhanh. "
            "Thứ ba là cơ chế đồng bộ phiên bản dữ liệu thông minh giữa máy tính tại quầy và điện thoại chủ sân, kết hợp khóa chống trùng lịch an toàn khi hai người đặt cùng lúc, "
            "cùng phím tắt Ctrl K giúp tìm khách và lịch hẹn trong chớp mắt."
        ),
    },
    {
        "id": "scene_13_outro_cc",
        "title": "Tổng kết (CloudCourt)",
        "text": (
            "Vừa rồi là trọn bộ chín bước cùng các tính năng nổi bật giúp bạn quản lý sân cầu lông và pickleball "
            "bài bản ngay trên Google Sheets với Sân Trên Mây — CloudCourt. "
            "Dữ liệu nằm hoàn toàn trong tài khoản Google của bạn, giao diện thao tác nhanh, rõ ràng từ máy tính cho tới điện thoại. "
            "Cảm ơn anh chị chủ sân đã theo dõi, chúc sân lúc nào cũng đông khách và vận hành thật nhàn tay!"
        ),
    },
    {
        "id": "teaser_body_cc",
        "title": "Thân bài Teaser Short 9:16",
        "text": (
            "Nhìn sơ đồ sân thấy ngay sân đang chơi, sắp hết giờ, quá giờ kèm chuông báo. "
            "Đặt sân tự tách khung giờ tính tiền, chọn sẵn năm mươi ngân hàng VietQR phóng to quét cực lẹ. "
            "Quản lý nước uống, thu nợ tự động, biểu đồ báo cáo giờ vàng rõ từng đồng. "
            "Nhắn ngay để trải nghiệm Sân Trên Mây — CloudCourt hôm nay!"
        ),
    },
]


def norm(s: str) -> str:
    s = s.lower()
    s = re.sub(r"[^\w\sàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def sim(a: str, b: str) -> float:
    return SequenceMatcher(None, norm(a), norm(b)).ratio()


def probe_dur(p: Path) -> float:
    return float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
            text=True,
        ).strip()
    )


def postprocess(raw: Path, out: Path):
    cmd = [
        "ffmpeg", "-y", "-i", str(raw),
        "-af", "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.14:start_threshold=-45dB,areverse,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(out),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


async def synth_one(client, text: str, out_raw: Path):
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
    chunks, trans, leading = [], [], True
    async with client.aio.live.connect(model=MODEL_NAME, config=config) as session:
        await session.send_realtime_input(text=f"<script>{text}</script>")
        async for resp in session.receive():
            sc = resp.server_content
            if not sc:
                continue
            if sc.model_turn:
                for part in sc.model_turn.parts:
                    if part.inline_data and part.inline_data.data:
                        c = part.inline_data.data
                        if leading and len(c) <= 4 and all(b == 0 for b in c):
                            continue
                        leading = False
                        chunks.append(c)
            if sc.output_transcription and sc.output_transcription.text:
                trans.append(sc.output_transcription.text)
            if sc.turn_complete:
                break
    pcm = b"".join(chunks)
    with wave.open(str(out_raw), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm)
    return "".join(trans).strip(), len(pcm) / 48000.0


def align_cues(sync_client, wav_path: Path, dur: float, script: str, item_id: str):
    mp3 = TMP_MP3 / f"{item_id}.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(wav_path), "-ar", "16000", "-ac", "1", "-b:a", "48k", str(mp3)],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    prompt = f"""You are a precise audio timestamp aligner.
Listen carefully to the attached Vietnamese voiceover audio (total duration: {dur:.2f} seconds).
Exact spoken script:
"{script}"

Break into short natural phrases (5 to 12 words each, following punctuation/pauses).
Return ONLY a valid JSON array of objects: [{{"text": "...", "start": 0.1, "end": 2.4}}, ...]
Strictly increasing, between 0.0 and {dur:.2f}, covering 100% of the script. No markdown."""
    resp = sync_client.models.generate_content(
        model="gemini-3.8-flash",
        contents=[types.Part.from_bytes(data=mp3.read_bytes(), mime_type="audio/mp3"), prompt],
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.0),
    )
    return json.loads(resp.text.strip())


async def main():
    live_client = genai.Client(http_options={"api_version": "v1beta"})
    sync_client = genai.Client()
    timings = json.loads(TIMINGS_PATH.read_text(encoding="utf-8")) if TIMINGS_PATH.exists() else {}

    for item in ITEMS:
        iid = item["id"]
        clean_wav = OUT_AUDIO / f"{iid}.wav"
        if iid in timings and clean_wav.exists():
            print(f"[CACHE] {iid}: {timings[iid]['duration_sec']:.2f}s", flush=True)
            continue

        best_score, best_raw, best_dur, best_tx = -1.0, None, 0.0, ""
        # Estimate expected duration roughly (~0.24s per word) to catch repeated sentences!
        est_max = max(14.0, len(item["text"].split()) * 0.42)
        for attempt in range(1, 5):
            try:
                tmp = RAW_DIR / f"{iid}_try{attempt}.wav"
                tx, raw_dur = await synth_one(live_client, item["text"], tmp)
                sc = sim(item["text"], tx)
                # Penalize huge duration overrun (symptom of repetition)
                ok_dur = raw_dur >= 5.0 and raw_dur <= est_max
                print(f"[{iid}] try {attempt}: {raw_dur:.2f}s (max {est_max:.1f}s) | sim={sc:.3f}", flush=True)
                if ok_dur and sc > best_score:
                    best_score, best_raw, best_dur, best_tx = sc, tmp, raw_dur, tx
                elif best_raw is None and raw_dur >= 5.0:
                    best_score, best_raw, best_dur, best_tx = sc, tmp, raw_dur, tx
                if ok_dur and (sc >= 0.88 or sc == 0.0):
                    break
            except Exception as e:
                print(f"[{iid}] try {attempt} ERR: {e}", flush=True)
                await asyncio.sleep(2)

        assert best_raw is not None, f"Failed {iid}"
        postprocess(best_raw, clean_wav)
        final_dur = probe_dur(clean_wav)
        cues = align_cues(sync_client, clean_wav, final_dur, item["text"], iid)
        timings[iid] = {
            "title": item["title"],
            "duration_sec": round(final_dur, 3),
            "similarity": round(best_score, 3),
            "text": item["text"],
            "cues": cues,
        }
        TIMINGS_PATH.write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"  -> OK {iid}: {final_dur:.2f}s | {len(cues)} cues | sim={best_score:.3f}", flush=True)
        await asyncio.sleep(0.5)

    print("\nALL 7 CLOUDCOURT AUDIO FILES READY ->", TIMINGS_PATH, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
