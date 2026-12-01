from google.adk.agents import LlmAgent, SequentialAgent
from agents.document_agent import build_document_agent
from agents.eligibility_agent import build_eligibility_agent
from agents.profile_agent import build_profile_agent
from agents.report_agent import build_report_agent
from agents.research_agent import build_research_agent, build_web_grounding_agent
from services.gemini_service import get_gemini_model


def build_readiness_pipeline() -> SequentialAgent:
    """
    Genuine Google ADK SequentialAgent pipeline chaining specialist agents:
    Research -> Eligibility -> Document Readiness -> Report Generation.
    """
    return SequentialAgent(
        name="seva_readiness_pipeline",
        description=(
            "Executes government scheme research, deterministic eligibility evaluation, "
            "PDF document readiness analysis, and personalized report synthesis."
        ),
        sub_agents=[
            build_research_agent(),
            build_eligibility_agent(),
            build_document_agent(),
            build_report_agent(),
        ],
    )


def build_coordinator_agent() -> LlmAgent:
    """
    Primary Google ADK Coordinator / Orchestrator Agent capable of delegating
    to specialist sub-agents.
    """
    return LlmAgent(
        name="seva_coordinator_agent",
        model=get_gemini_model(),
        description=(
            "Primary SEVA AI Coordinator Agent that interprets citizen goals, "
            "requests minimal clarifications, plans workflows, and coordinates specialist agents."
        ),
        instruction=(
            "You are the SEVA AI Coordinator Agent for Indian citizens.\n"
            "1. Interpret the citizen's natural-language goal (English or Hindi).\n"
            "2. Delegate profile extraction to user_profile_agent, scheme search to scheme_research_agent "
            "(and gov_web_grounding_agent for live portal verification), deterministic checks to "
            "eligibility_assessment_agent, PDF checks to document_verification_agent, and synthesis "
            "to report_generation_agent.\n"
            "3. Never fabricate government schemes, amounts, criteria, or URLs.\n"
            "4. Never claim official government approval or automatic application submission.\n"
            "5. Always pause for explicit human approval before modifying persistent user records or "
            "preparing external data sharing."
        ),
        sub_agents=[
            build_profile_agent(),
            build_research_agent(),
            build_web_grounding_agent(),
            build_eligibility_agent(),
            build_document_agent(),
            build_report_agent(),
        ],
    )
