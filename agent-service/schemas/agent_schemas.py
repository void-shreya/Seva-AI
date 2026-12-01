from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class CitizenProfile(BaseModel):
    state: Optional[str] = None
    district: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    education_level: Optional[str] = None
    employment_category: Optional[str] = None
    annual_family_income: Optional[float] = None
    social_category: Optional[str] = None
    is_student: Optional[bool] = None
    is_farmer: Optional[bool] = None
    is_bpl: Optional[bool] = None
    has_disability: Optional[bool] = None
    family_size: Optional[int] = None
    additional_attributes: dict[str, Any] = Field(default_factory=dict)


class PlanStep(BaseModel):
    id: str
    title: str
    agent: str
    description: str
    status: Literal["pending", "running", "completed", "failed", "skipped"] = "pending"
    enabled: bool = True


class ExecutionPlan(BaseModel):
    summary: str
    steps: list[PlanStep]


class ClarificationRequest(BaseModel):
    needed: bool = False
    question: Optional[str] = None
    missing_fields: list[str] = Field(default_factory=list)


class ApprovalProposal(BaseModel):
    needed: bool = False
    action_type: Optional[str] = None
    proposed_action: Optional[str] = None
    reason: Optional[str] = None
    data_involved: dict[str, Any] = Field(default_factory=dict)
    consequences: Optional[str] = None


class AgentSessionExecuteRequest(BaseModel):
    session_id: str
    user_id: str
    goal: str
    language: Literal["en", "hi"] = "en"
    mode: Literal["plan_or_run", "execute_plan", "continue_clarification", "resume_approval"] = "plan_or_run"
    user_reply: Optional[str] = None
    approve_plan: bool = False
    plan_steps: Optional[list[PlanStep]] = None
    approval_decision: Optional[Literal["approved", "rejected"]] = None
    profile: CitizenProfile = Field(default_factory=CitizenProfile)
    uploaded_documents: list[dict[str, Any]] = Field(default_factory=list)
    conversation_history: list[dict[str, Any]] = Field(default_factory=list)


class TraceEvent(BaseModel):
    session_id: str
    step_index: int = 0
    event_type: str
    agent_name: str
    step_name: str
    tool_name: Optional[str] = None
    status: Literal["pending", "running", "completed", "failed", "waiting_for_input", "awaiting_approval"]
    input_summary: Optional[str] = None
    observation: Optional[str] = None
    error_details: Optional[str] = None
    retry_count: int = 0
    duration_ms: Optional[int] = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")
