"""Shared Ollama call for the report agents (summary, diagnosis, health plan).

These agents raise LLMError instead of returning an error message as if it were a report,
so a failed call is never saved to the database as a summary or a plan.
"""
import requests

from app.utils import OLLAMA_URL, MODEL_NAME


class LLMError(RuntimeError):
    """The model could not produce a reply (Ollama down, timed out, or returned nothing)."""


def generate(prompt: str, timeout: int = 120) -> str:
    try:
        r = requests.post(f"{OLLAMA_URL}/api/generate",
                          json={"model": MODEL_NAME, "prompt": prompt, "stream": False}, timeout=timeout)
        r.raise_for_status()
        text = (r.json().get("response") or "").strip()
    except (requests.RequestException, ValueError) as e:
        raise LLMError(f"Ollama request failed: {type(e).__name__}") from e
    if not text:
        raise LLMError("The model returned an empty reply.")
    return text


def transcript(conversation: list) -> str:
    """[{"role": "patient" | "doctor", "message": ...}] -> "Patient: ...\\nDoctor: ..." """
    return "\n".join(f"{m.get('role', 'unknown').capitalize()}: {m.get('message', '')}" for m in conversation)
