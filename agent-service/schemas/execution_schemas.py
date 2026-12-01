from typing import Any, Literal, Optional
from pydantic import BaseModel, Field
from schemas.agent_schemas import (
    ApprovalProposal,
    CitizenProfile,
    ClarificationRequest,
    ExecutionPlan,
    TraceEvent,
)
from schemas.scheme_schemas import EligibilityAssessment, FinalReportPayload


class AgentExecutionResponse(BaseModel):
    session_id: str
    status: Literal[
        "pending",
        "running",
        "completed",
        "failed",
        "waiting_for_input",
        "awaiting_approval",
    ]
    current_agent: str
    current_step: str
    plan: Optional[ExecutionPlan] = None
    clarification: ClarificationRequest = Field(default_factory=ClarificationRequest)
    approval: ApprovalProposal = Field(default_factory=ApprovalProposal)
    updated_profile: CitizenProfile = Field(default_factory=CitizenProfile)
    discovered_schemes: list[dict[str, Any]] = Field(default_factory=list)
    eligibility_results: list[EligibilityAssessment] = Field(default_factory=list)
    document_results: dict[str, Any] = Field(default_factory=dict)
    report: Optional[FinalReportPayload] = None
    assistant_message: str
    trace_events: list[TraceEvent] = Field(default_factory=list)
    retry_count: int = 0
    error_message: Optional[str] = None
