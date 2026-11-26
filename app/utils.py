# utils.py
import os, json, time
from pathlib import Path
from dotenv import load_dotenv
load_dotenv()

PROJECT_ROOT = Path(__file__).resolve().parent.parent  # repo root; data/ and logs/ live here
LOG_DIR = PROJECT_ROOT / "logs"

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
MODEL_NAME = os.getenv("MODEL_NAME", "mistral:latest")
APP_PORT = int(os.getenv("APP_PORT", 8000))

LANGUAGES = {
    "en": "English", "hi": "Hindi", "te": "Telugu",
}

def language_name(code):
    """Map a UI language code (e.g. 'hi') to a language name for LLM prompts."""
    return LANGUAGES.get((code or "en").lower()[:2], "English")

# simple logger
def log_session(session_id, data):
    LOG_DIR.mkdir(exist_ok=True)
    ts = time.strftime("%Y%m%d-%H%M%S")
    filename = LOG_DIR / f"{session_id}-{ts}.json"
    with open(filename, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
