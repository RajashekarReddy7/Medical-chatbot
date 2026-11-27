from app.agents.llm import generate, transcript


def generate_health_plan(conversation, language="English", triage_level=None):
    """
    Takes a list of conversation messages (role + message) and returns a short personal health plan.
    Raises LLMError if the model cannot be reached.
    """
    urgency = ""
    if triage_level == "Emergency":
        urgency = ("The triage level for this patient is EMERGENCY. Begin by telling the patient to call their local "
                   "emergency number or go to the nearest emergency department now. Do not suggest home care in place of that.\n")
    elif triage_level == "Urgent":
        urgency = ("The triage level for this patient is URGENT. Begin by telling the patient to see a clinician "
                   "within 24 hours. Home care is only for the time until then.\n")

    prompt = f"""
You are a careful general physician writing a short personal health plan for a patient.

{urgency}
Conversation:
{transcript(conversation)}

Instructions:
- Base the plan only on what the patient said in the conversation.
- Use these four headings, in bold: Self-care, Daily habits, What to watch for, When to see a doctor.
- Give 2–3 short, practical points under each heading.
- Do NOT name prescription medicines or give doses.
- Do NOT state a diagnosis.
- Write the whole plan in {language}.

Health plan:
"""
    return generate(prompt)
