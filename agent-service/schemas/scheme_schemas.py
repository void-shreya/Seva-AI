from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class SchemeRecord(BaseModel):
    id: Optional[str] = None
    slug: str
    name: str
    name_hi: Optional[str] = None
    ministry_or_department: str = ""
    level: Literal["central", "state"] = "central"
    state_applicability: str = "All India"
    category: str = ""
    description: str = ""
    target_beneficiaries: str = ""
    benefits_summary: str = ""
    application_process: str = ""
    required_documents: list[str] = Field(default_factory=list)
    official_url: str
    source_portal: str
    is_verified_source: bool = False
    last_retrieved_at: str = ""


class EligibilityAssessment(BaseModel):
    schemeSlug: str
    schemeName: str
    status: Literal[
        "Potentially eligible",
        "Potentially ineligible",
        "More information required",
        "Unable to verify",
    ]
    satisfied: list[str] = Field(default_factory=list)
    unsatisfied: list[str] = Field(default_factory=list)
    unknown: list[str] = Field(default_factory=list)
    explanation: str
    sourceUrl: Optional[str] = None


class DocumentReadinessItem(BaseModel):
    category: str
    label: str
    status: Literal["available", "missing", "unreadable"]
    notes: Optional[str] = None
    document_id: Optional[str] = None


class FinalReportPayload(BaseModel):
    title: str
    summary: str
    discovered_schemes: list[dict[str, Any]] = Field(default_factory=list)
    eligibility_assessments: list[EligibilityAssessment] = Field(default_factory=list)
    document_checklist: list[DocumentReadinessItem] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    official_links: list[dict[str, str]] = Field(default_factory=list)
    source_citations: list[dict[str, Any]] = Field(default_factory=list)
    next_steps: list[str] = Field(default_factory=list)
    disclaimer: str = (
        "Preliminary AI-assisted readiness report. Official eligibility and approval are "
        "determined solely by the respective government authority."
    )
