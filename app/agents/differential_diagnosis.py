from app.agents.llm import generate, transcript


def generate_differential_diagnosis(conversation, language="English"):
    """
    Takes a list of conversation messages (role + message)
    and returns the top 5 possible diagnoses using Ollama.
    Raises LLMError if the model cannot be reached.
    """
    prompt = f"""
You are a highly accurate clinical AI assistant.

Analyze the following doctor-patient conversation and generate the **Top 5 differential diagnoses**
that best explain the patient's symptoms and discussion context.

Conversation:
{transcript(conversation)}

Instructions:
- Output only a numbered list (1–5)
- Each line: "Disease name in English — 1-line reasoning written in {language}"
- Keep it concise and professional.
- Do NOT include disclaimers.
"""
    return generate(prompt)
