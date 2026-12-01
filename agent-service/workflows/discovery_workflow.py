import json
import re
import time
import uuid
from typing import Any
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types
from agents.profile_agent import build_profile_agent
from schemas.agent_schemas import (
    AgentSessionExecuteRequest,
    CitizenProfile,
    ClarificationRequest,
    ExecutionPlan,
    PlanStep,
    TraceEvent,
)
from services.gemini_service import is_gemini_configured, retry_with_backoff
from services.source_verification import utc_now_iso

APP_NAME = "seva_ai_adk"
_adk_session_service = InMemorySessionService()


def _extract_profile_heuristics(text: str, current: CitizenProfile) -> CitizenProfile:
    """Lightweight deterministic extraction to complement ADK Profile Agent."""
    data = current.model_dump()
    lower = text.lower()

    states = [
        "Andhra Pradesh",
        "Arunachal Pradesh",
        "Assam",
        "Bihar",
        "Chhattisgarh",
        "Goa",
        "Gujarat",
        "Haryana",
        "Himachal Pradesh",
        "Jharkhand",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Manipur",
        "Meghalaya",
        "Mizoram",
        "Nagaland",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Sikkim",
        "Tamil Nadu",
        "Telangana",
        "Tripura",
        "Uttar Pradesh",
        "Uttarakhand",
        "West Bengal",
        "Andaman and Nicobar Islands",
        "Chandigarh",
        "Dadra and Nagar Haveli and Daman and Diu",
        "Delhi",
        "Jammu and Kashmir",
        "Ladakh",
        "Lakshadweep",
        "Puducherry",
    ]
    if re.search(r"\bMP\b", text, re.IGNORECASE):
        data["state"] = "Madhya Pradesh"
    for st in states:
        if st.lower() in lower or ("मध्य प्रदेश" in text and st == "Madhya Pradesh"):
            data["state"] = st
            break

    if any(k in lower for k in ["scholarship", "student", "college", "university", "undergraduate", "postgraduate", "छात्रवृत्ति", "शिक्षा"]):
        data["is_student"] = True
    if any(k in lower for k in ["farmer", "kisan", "agriculture", "farming", "किसान"]):
        data["is_farmer"] = True
    if any(k in lower for k in ["bpl", "ration card", "below poverty"]):
        data["is_bpl"] = True

    if "undergraduate" in lower or "btech" in lower or "b.tech" in lower or "bsc" in lower or "ba " in lower or "ug" in lower:
        data["education_level"] = "undergraduate"
    elif "postgraduate" in lower or "mtech" in lower or "msc" in lower or "pg" in lower:
        data["education_level"] = "postgraduate"
    elif "diploma" in lower or "iti" in lower:
        data["education_level"] = "diploma"
    elif "12th" in lower or "class 12" in lower or "higher secondary" in lower:
        data["education_level"] = "higher_secondary_passed"

    for cat in ["SC", "ST", "OBC", "EWS", "General"]:
        if re.search(rf"\b{cat.lower()}\b", lower):
            data["social_category"] = cat
            break

    lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)", lower)
    if lakh_match:
        data["annual_family_income"] = float(lakh_match.group(1)) * 100000
    else:
        num_match = re.search(r"(?:income|rs\.?|inr|₹)\s*(\d{4,7})", lower)
        if num_match:
            data["annual_family_income"] = float(num_match.group(1))

    district_match = re.search(r"\b(?:district|live in|from)\s+([a-zA-Z]{3,25})\b", text, re.IGNORECASE)
    if district_match and district_match.group(1).lower() not in ("madhya", "uttar", "india", "college", "school"):
        if not data.get("district"):
            data["district"] = district_match.group(1).title()

    age_match = re.search(r"\b(?:age|aged|i am)\s*(\d{2})\b", lower)
    if age_match:
        val = int(age_match.group(1))
        if 5 <= val <= 100:
            data["age"] = val

    return CitizenProfile(**data)


async def run_profile_analysis_with_adk(
    req: AgentSessionExecuteRequest,
) -> tuple[CitizenProfile, ClarificationRequest, list[TraceEvent], int]:
    """
    Runs the Google ADK User Profile Agent to structure citizen info and determine
    whether essential clarification questions are needed.
    """
    traces: list[TraceEvent] = []
    started = time.perf_counter()
    combined_text = req.goal + (f"\nCitizen reply: {req.user_reply}" if req.user_reply else "")
    merged_profile = _extract_profile_heuristics(combined_text, req.profile)
    clarification = ClarificationRequest(needed=False)
    retry_count = 0

    if is_gemini_configured():
        try:
            profile_agent = build_profile_agent()
            adk_session_id = f"{req.session_id}-profile-{uuid.uuid4().hex[:6]}"
            await _adk_session_service.create_session(
                app_name=APP_NAME,
                user_id=req.user_id,
                session_id=adk_session_id,
            )
            runner = Runner(
                app_name=APP_NAME,
                agent=profile_agent,
                session_service=_adk_session_service,
            )

            prompt = (
                f"Citizen Goal: {req.goal}\n"
                f"Latest User Reply: {req.user_reply or 'None'}\n"
                f"Preferred Language: {req.language}\n"
                f"Existing Profile JSON: {json.dumps(merged_profile.model_dump())}\n"
                "Extract structured profile attributes and decide if critical info is missing."
            )
            content = types.Content(role="user", parts=[types.Part(text=prompt)])

            def _invoke():
                final_text = ""
                for ev in runner.run(
                    user_id=req.user_id,
                    session_id=adk_session_id,
                    new_message=content,
                ):
                    if ev.is_final_response() and ev.content and ev.content.parts:
                        final_text = ev.content.parts[0].text or ""
                return final_text

            raw_output, retry_count = await retry_with_backoff(_invoke, max_retries=1)
            parsed = json.loads(raw_output)
            for k in [
                "state",
                "district",
                "education_level",
                "annual_family_income",
                "social_category",
                "is_student",
                "is_farmer",
                "is_bpl",
                "age",
            ]:
                if parsed.get(k) is not None and getattr(merged_profile, k) is None:
                    setattr(merged_profile, k, parsed[k])

            if parsed.get("clarification_question") and parsed.get("missing_critical_fields"):
                clarification = ClarificationRequest(
                    needed=True,
                    question=parsed["clarification_question"],
                    missing_fields=parsed["missing_critical_fields"],
                )

            traces.append(
                TraceEvent(
                    session_id=req.session_id,
                    step_index=1,
                    event_type="agent_completed",
                    agent_name="User Profile Agent",
                    step_name="Analyze citizen goal and profile completeness",
                    status="completed",
                    input_summary=f"Goal & profile fields inspected (language={req.language})",
                    observation="Google ADK User Profile Agent extracted structured demographic attributes.",
                    retry_count=retry_count,
                    duration_ms=int((time.perf_counter() - started) * 1000),
                    metadata={"execution_mode": "google_adk_gemini"},
                    timestamp=utc_now_iso(),
                )
            )
            return merged_profile, clarification, traces, retry_count
        except Exception as exc:
            traces.append(
                TraceEvent(
                    session_id=req.session_id,
                    step_index=1,
                    event_type="agent_fallback",
                    agent_name="User Profile Agent",
                    step_name="ADK profile analysis fallback",
                    status="completed",
                    observation=f"Used deterministic profile extractor after ADK error: {str(exc)[:140]}",
                    error_details=str(exc),
                    retry_count=retry_count,
                    duration_ms=int((time.perf_counter() - started) * 1000),
                    metadata={"execution_mode": "deterministic_fallback"},
                    timestamp=utc_now_iso(),
                )
            )

    # Deterministic completeness check when ADK LLM wasn't used or fell back
    missing: list[str] = []
    if merged_profile.is_student:
        if not merged_profile.education_level:
            missing.append("education_level")
        if merged_profile.annual_family_income is None:
            missing.append("annual_family_income")
        if not merged_profile.social_category:
            missing.append("social_category")
    elif not merged_profile.state:
        missing.append("state")

    if missing and not req.user_reply and req.mode == "plan_or_run":
        if req.language == "hi":
            q = (
                "पात्रता जांचने के लिए कृपया बताएं: "
                + ", ".join(missing)
                + " (उदाहरण: ग्रेजुएशन, वार्षिक पारिवारिक आय ₹2.5 लाख, श्रेणी OBC/SC/ST/General)?"
            )
        else:
            q = (
                "To check scheme eligibility accurately, could you share your "
                + ", ".join(m.replace("_", " ") for m in missing)
                + " (for example: Undergraduate, ₹2.5 lakh annual family income, category General/OBC/SC/ST)?"
            )
        clarification = ClarificationRequest(needed=True, question=q, missing_fields=missing)

    if not traces:
        traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=1,
                event_type="agent_completed",
                agent_name="User Profile Agent",
                step_name="Collect and structure citizen profile",
                status="completed",
                input_summary=f"Extracted profile attributes from goal (state={merged_profile.state})",
                observation=(
                    f"Clarification requested for: {', '.join(missing)}"
                    if clarification.needed
                    else "Sufficient profile context captured to proceed."
                ),
                duration_ms=int((time.perf_counter() - started) * 1000),
                metadata={"execution_mode": "deterministic_offline" if not is_gemini_configured() else "hybrid"},
                timestamp=utc_now_iso(),
            )
        )

    return merged_profile, clarification, traces, retry_count


def generate_coordinator_plan(req: AgentSessionExecuteRequest, profile: CitizenProfile) -> ExecutionPlan:
    """Generates a structured, user-editable execution plan for the citizen goal."""
    state_label = profile.state or "your state and Central"
    return ExecutionPlan(
        summary=(
            f"Coordinator plan to discover official schemes for '{req.goal}', evaluate deterministic "
            f"criteria for {state_label} schemes, inspect document readiness, and build your report."
        ),
        steps=[
            PlanStep(
                id="step-profile",
                title="Collect & verify citizen profile details",
                agent="User Profile Agent",
                description="Confirm state, education/occupation category, and income bracket.",
                status="completed" if not (profile.is_student and profile.annual_family_income is None) else "pending",
            ),
            PlanStep(
                id="step-research",
                title="Search official government scheme portals",
                agent="Scheme Research Agent",
                description="Run search_government_schemes prioritizing .gov.in and official portals.",
                status="pending",
            ),
            PlanStep(
                id="step-eligibility",
                title="Evaluate deterministic eligibility criteria",
                agent="Eligibility Assessment Agent",
                description="Compare retrieved scheme rules against your profile via check_eligibility.",
                status="pending",
            ),
            PlanStep(
                id="step-documents",
                title="Analyze uploaded PDF document readiness",
                agent="Document Verification Agent",
                description="Inspect uploaded PDFs via analyze_documents and flag missing items.",
                status="pending",
            ),
            PlanStep(
                id="step-report",
                title="Generate personalized readiness report",
                agent="Report Generation Agent",
                description="Compile verified findings, official portal links, and next steps.",
                status="pending",
            ),
        ],
    )
