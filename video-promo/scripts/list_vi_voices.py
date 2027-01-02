import os
import json
import urllib.request
import urllib.parse
from pathlib import Path


def load_api_key() -> str:
    env_path = Path(r"e:\@GSHEETS\san-nha-minh\.env")
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                if k.strip() == "GEMINI_API_KEY":
                    return v.strip().strip('"').strip("'")
    return os.environ.get("GEMINI_API_KEY", "")


def main():
    key = load_api_key()
    voices = []
    page_token = None
    for _ in range(20):
        params = {"type": "prebuilt", "language_code": "vi-VN", "page_size": 200}
        if page_token:
            params["page_token"] = page_token
        url = f"https://generativelanguage.googleapis.com/v1beta/voices?{urllib.parse.urlencode(params)}"
        req = urllib.request.Request(url, headers={"x-goog-api-key": key})
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        voices.extend(data.get("voices", []))
        page_token = data.get("next_page_token")
        if not page_token:
            break

    out_path = Path(r"e:\@GSHEETS\san-nha-minh\video-promo\scripts\vi_voices.json")
    out_path.write_text(json.dumps(voices, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Total vi-VN voices: {len(voices)}")
    print("\n=== ALL vi-vn-training-* VOICES ===")
    for v in voices:
        if "training" in v.get("id", "").lower():
            print(f"  {v['id']} | {v.get('gender')} | {v.get('pitch')} | {v.get('display_name')} | {v.get('description')}")
    print("\n=== ALL MALE vi-VN VOICES ===")
    for v in voices:
        if v.get("gender") == "male":
            print(f"  {v['id']} | {v.get('pitch')} | {v.get('display_name')} | {v.get('description')}")


if __name__ == "__main__":
    main()
