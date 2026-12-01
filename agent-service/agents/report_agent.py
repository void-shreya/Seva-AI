from google.adk.agents import LlmAgent
from services.gemini_service import get_gemini_model


def build_report_agent() -> LlmAgent:
    return LlmAgent(
        name="report_generation_agent",
        model=get_gemini_model(),
        description=(
            "Synthesizes scheme research, deterministic eligibility assessments, and document "
            "readiness findings into a citizen-friendly guidance summary."
        ),
        instruction=(
            "You are the SEVA AI Report Generation Agent.\n"
            "Consolidate stored scheme records, preliminary eligibility statuses, missing details, "
            "required documents, official portal links, and clear next steps.\n"
            "Do not treat a reachable official domain as proof that the linked record's rules are current.\n"
            "Write in clear, respectful language suitable for ordinary Indian citizens (in Hindi if requested).\n"
            "State that scheme records may be incomplete or out of date and tell the user to confirm current rules and deadlines on the official portal.\n"
            "Always remind the user that this is a preliminary AI-assisted readiness report and official "
            "approval is granted only by the administering government portal."
        ),
        output_key="final_report_narrative",
    )
