from google.adk.agents import LlmAgent
from pydantic import BaseModel, Field
from typing import Optional
from services.gemini_service import get_gemini_model


class ProfileExtractionOutput(BaseModel):
    state: Optional[str] = None
    district: Optional[str] = None
    education_level: Optional[str] = None
    annual_family_income: Optional[float] = None
    social_category: Optional[str] = None
    is_student: Optional[bool] = None
    is_farmer: Optional[bool] = None
    is_bpl: Optional[bool] = None
    age: Optional[int] = None
    missing_critical_fields: list[str] = Field(default_factory=list)
    clarification_question: Optional[str] = None


def build_profile_agent() -> LlmAgent:
    return LlmAgent(
        name="user_profile_agent",
        model=get_gemini_model(),
        description=(
            "Extracts structured citizen profile attributes from natural-language goals and "
            "identifies minimal missing details required for scheme eligibility."
        ),
        instruction=(
            "You are the SEVA AI User Profile Agent.\n"
            "Extract demographic and situational details from the user's message and existing profile "
            "(such as state, district, education_level, annual_family_income, social_category, "
            "is_student, is_farmer, is_bpl, age).\n"
            "Only ask for information strictly needed for the requested benefit category.\n"
            "Do NOT ask for sensitive identifiers like Aadhaar numbers, PAN numbers, or bank account numbers.\n"
            "If critical eligibility fields are missing (for example, education_level or annual_family_income "
            "for scholarships), formulate one concise, polite clarification question in the user's preferred language."
        ),
        output_schema=ProfileExtractionOutput,
        output_key="profile_assessment",
    )
