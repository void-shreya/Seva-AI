from google.adk.agents import LlmAgent
from google.adk.tools import FunctionTool
from services.gemini_service import get_gemini_model
from tools.eligibility_checker import check_eligibility


def build_eligibility_agent() -> LlmAgent:
    return LlmAgent(
        name="eligibility_assessment_agent",
        model=get_gemini_model(),
        description=(
            "Evaluates retrieved government scheme criteria against citizen profile attributes "
            "using deterministic checks via check_eligibility."
        ),
        instruction=(
            "You are the SEVA AI Eligibility Assessment Agent.\n"
            "Always invoke `check_eligibility` with the user's structured profile and discovered schemes.\n"
            "Never alter, relax, or invent official eligibility rules.\n"
            "Clearly distinguish 'Potentially eligible', 'Potentially ineligible', "
            "'More information required', and 'Unable to verify'.\n"
            "Never claim the citizen is officially approved or guaranteed benefits."
        ),
        tools=[FunctionTool(check_eligibility)],
        output_key="eligibility_assessment",
    )
