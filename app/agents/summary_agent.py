# summary_agent.py
from app.agents.llm import generate, transcript


def generate_summary(conversation, language="English"):
    """
    Takes a list of messages (dicts) and returns a short, structured medical summary.
    Raises LLMError if the model cannot be reached.
    """
    prompt = f"""
        Summarize the following doctor-patient conversation clearly and concisely.

        Focus on:
        - Patient's key symptoms
        - Possible causes or differential diagnosis
        - Recommended next steps

        Conversation:
        {transcript(conversation)}

        Write the summary in {language}.

        Summary:
        """
    return generate(prompt)
