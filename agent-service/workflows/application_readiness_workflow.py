import json
import time
import uuid
from typing import Any
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types
from agents.report_agent import build_report_agent
from schemas.agent_schemas import (
    AgentSessionExecuteRequest,
    ApprovalProposal,
    CitizenProfile,
    ClarificationRequest,
    ExecutionPlan,
    TraceEvent,
)
from schemas.execution_schemas import AgentExecutionResponse
from schemas.scheme_schemas import (
    DocumentReadinessItem,
    EligibilityAssessment,
    FinalReportPayload,
)
from services.gemini_service import is_gemini_configured, retry_with_backoff
from services.source_verification import utc_now_iso
from tools.document_analyzer import analyze_documents
from tools.eligibility_checker import check_eligibility
from tools.scheme_search import search_government_schemes
from workflows.discovery_workflow import (
    APP_NAME,
    generate_coordinator_plan,
    run_profile_analysis_with_adk,
)

_report_session_service = InMemorySessionService()


def _detect_sensitive_action_intent(req: AgentSessionExecuteRequest) -> ApprovalProposal:
    """
    Detects actions requiring explicit human approval (Section 5.E):
    external submission, sharing documents, or modifying persistent records.
    """
    text = f"{req.goal} {req.user_reply or ''}".lower()
    if any(k in text for k in ["submit application", "apply for me", "send to portal", "share document", "auto apply"]):
        return ApprovalProposal(
            needed=True,
            action_type="external_portal_handoff",
            proposed_action="Prepare and export citizen readiness packet for external government portal review",
            reason=(
                "You requested submission or external sharing. SEVA AI never submits government "
                "applications automatically without your explicit approval."
            ),
            data_involved={
                "profile_summary": req.profile.model_dump(exclude_none=True),
                "document_count": len(req.uploaded_documents),
            },
            consequences=(
                "SEVA AI will generate an official application-readiness summary for you to review "
                "and submit manually on the official government portal."
            ),
        )
    return ApprovalProposal(needed=False)


def _derive_search_params(req: AgentSessionExecuteRequest, profile: CitizenProfile) -> tuple[str, str | None, str | None]:
    lower = req.goal.lower()
    category = None
    if profile.is_student or any(k in lower for k in ["scholarship", "education", "student", "छात्रवृत्ति"]):
        category = "Education & Scholarships"
    elif profile.is_farmer or any(k in lower for k in ["farmer", "kisan", "agriculture"]):
        category = "Agriculture & Farmers"
    elif any(k in lower for k in ["housing", "awas", "house", "home"]):
        category = "Housing & Shelter"
    elif any(k in lower for k in ["health", "hospital", "medical", "ayushman"]):
        category = "Healthcare & Insurance"
    return req.goal, profile.state, category


async def _synthesize_report_narrative(
    req: AgentSessionExecuteRequest,
    schemes: list[dict[str, Any]],
    assessments: list[dict[str, Any]],
    doc_result: dict[str, Any],
) -> tuple[str, list[TraceEvent], int]:
    started = time.perf_counter()
    traces: list[TraceEvent] = []
    retry_count = 0

    if is_gemini_configured():
        try:
            report_agent = build_report_agent()
            sid = f"{req.session_id}-report-{uuid.uuid4().hex[:6]}"
            await _report_session_service.create_session(
                app_name=APP_NAME, user_id=req.user_id, session_id=sid
            )
            runner = Runner(
                app_name=APP_NAME,
                agent=report_agent,
                session_service=_report_session_service,
            )
            prompt = (
                f"Citizen Goal: {req.goal}\n"
                f"Language: {req.language}\n"
                f"Discovered Schemes: {json.dumps([{'name': s.get('name'), 'url': s.get('official_url'), 'benefits': s.get('benefits_summary')} for s in schemes])}\n"
                f"Eligibility Assessments: {json.dumps(assessments)}\n"
                f"Document Checklist: {json.dumps(doc_result.get('checklist', []))}\n"
                "Write a concise, clear, citizen-friendly readiness summary and next steps."
            )
            content = types.Content(role="user", parts=[types.Part(text=prompt)])

            def _invoke():
                text = ""
                for ev in runner.run(user_id=req.user_id, session_id=sid, new_message=content):
                    if ev.is_final_response() and ev.content and ev.content.parts:
                        text = ev.content.parts[0].text or ""
                return text

            narrative, retry_count = await retry_with_backoff(_invoke, max_retries=1)
            traces.append(
                TraceEvent(
                    session_id=req.session_id,
                    step_index=5,
                    event_type="agent_completed",
                    agent_name="Report Generation Agent",
                    step_name="Synthesize citizen readiness report",
                    status="completed",
                    input_summary=f"Compiled {len(schemes)} scheme(s) and {len(assessments)} eligibility result(s)",
                    observation="Google ADK Report Generation Agent produced personalized citizen report.",
                    retry_count=retry_count,
                    duration_ms=int((time.perf_counter() - started) * 1000),
                    metadata={"execution_mode": "google_adk_gemini"},
                    timestamp=utc_now_iso(),
                )
            )
            return narrative, traces, retry_count
        except Exception as exc:
            traces.append(
                TraceEvent(
                    session_id=req.session_id,
                    step_index=5,
                    event_type="agent_fallback",
                    agent_name="Report Generation Agent",
                    step_name="Report synthesis fallback",
                    status="completed",
                    observation=f"Generated structured deterministic summary after ADK error: {str(exc)[:120]}",
                    error_details=str(exc),
                    retry_count=retry_count,
                    duration_ms=int((time.perf_counter() - started) * 1000),
                    timestamp=utc_now_iso(),
                )
            )

    eligible_names = [a["schemeName"] for a in assessments if a.get("status") == "Potentially eligible"]
    more_info_names = [a["schemeName"] for a in assessments if a.get("status") == "More information required"]
    missing_docs = doc_result.get("missing_categories", [])

    if req.language == "hi":
        summary = (
            f"आपके लक्ष्य के आधार पर {len(schemes)} सरकारी योजनाएँ मिली हैं। "
            f"प्रारंभिक पात्रता जांच के अनुसार {len(eligible_names)} योजना(ओं) में सभी प्रमुख शर्तें मेल खाती हैं"
            + (f" और {len(missing_docs)} आवश्यक दस्तावेज़ अपलोड करने शेष हैं।" if missing_docs else "।")
            + " अंतिम पात्रता और स्वीकृति केवल संबंधित आधिकारिक सरकारी पोर्टल द्वारा तय की जाती है।"
        )
    else:
        summary = (
            f"Found {len(schemes)} government scheme(s) matching your goal. "
            f"Preliminary deterministic checks show {len(eligible_names)} potentially eligible scheme(s)"
            + (f" and {len(more_info_names)} needing additional details" if more_info_names else "")
            + (f". {len(missing_docs)} required document category(s) are still missing from your Document Center." if missing_docs else ".")
            + " Final eligibility and approval are determined solely by the official government portal."
        )

    if not traces:
        traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=5,
                event_type="agent_completed",
                agent_name="Report Generation Agent",
                step_name="Generate structured readiness report",
                status="completed",
                input_summary=f"Consolidated {len(schemes)} scheme(s) and document checklist",
                observation="Generated structured application-readiness report with official portal citations.",
                duration_ms=int((time.perf_counter() - started) * 1000),
                metadata={"execution_mode": "deterministic_offline" if not is_gemini_configured() else "hybrid"},
                timestamp=utc_now_iso(),
            )
        )
    return summary, traces, retry_count


async def execute_readiness_workflow(req: AgentSessionExecuteRequest) -> AgentExecutionResponse:
    """
    Coordinator orchestration entry point executing plan generation, clarification pauses,
    approval checkpoints, and specialist tools in bounded steps.
    """
    all_traces: list[TraceEvent] = []
    total_retries = 0

    # Check human-in-the-loop approval requirement first (unless already approved/rejected)
    if req.approval_decision == "rejected":
        all_traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=0,
                event_type="approval_rejected",
                agent_name="Coordinator Agent",
                step_name="Approval checkpoint rejected by user",
                status="completed",
                observation="Action cancelled safely as requested by the citizen.",
                timestamp=utc_now_iso(),
            )
        )
        return AgentExecutionResponse(
            session_id=req.session_id,
            status="completed",
            current_agent="Coordinator Agent",
            current_step="Cancelled sensitive action",
            updated_profile=req.profile,
            assistant_message="Understood — I have cancelled the proposed external action. No data was shared or modified.",
            trace_events=all_traces,
        )

    if req.approval_decision is None:
        approval_proposal = _detect_sensitive_action_intent(req)
        if approval_proposal.needed:
            all_traces.append(
                TraceEvent(
                    session_id=req.session_id,
                    step_index=0,
                    event_type="awaiting_approval",
                    agent_name="Coordinator Agent",
                    step_name="Pause for human approval",
                    status="awaiting_approval",
                    observation=approval_proposal.proposed_action,
                    timestamp=utc_now_iso(),
                )
            )
            return AgentExecutionResponse(
                session_id=req.session_id,
                status="awaiting_approval",
                current_agent="Coordinator Agent",
                current_step="Awaiting user approval",
                approval=approval_proposal,
                updated_profile=req.profile,
                assistant_message=(
                    "Before proceeding, please review and approve or reject the proposed action below. "
                    "SEVA AI never submits government applications automatically."
                ),
                trace_events=all_traces,
            )

    # Step 1: User Profile Agent
    merged_profile, clarification, profile_traces, p_retries = await run_profile_analysis_with_adk(req)
    all_traces.extend(profile_traces)
    total_retries += p_retries

    plan: ExecutionPlan = generate_coordinator_plan(req, merged_profile)
    if req.plan_steps:
        plan.steps = req.plan_steps

    # Pause for clarification if needed and plan isn't forced yet
    if clarification.needed and not req.approve_plan and req.mode != "execute_plan":
        all_traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=1,
                event_type="clarification_requested",
                agent_name="User Profile Agent",
                step_name="Request missing profile details",
                status="waiting_for_input",
                observation=clarification.question,
                timestamp=utc_now_iso(),
            )
        )
        return AgentExecutionResponse(
            session_id=req.session_id,
            status="waiting_for_input",
            current_agent="User Profile Agent",
            current_step="Waiting for citizen clarification",
            plan=plan,
            clarification=clarification,
            updated_profile=merged_profile,
            assistant_message=clarification.question or "Please share additional profile details.",
            trace_events=all_traces,
            retry_count=total_retries,
        )

    # Step 2: Scheme Research Agent (Real tool: search_government_schemes)
    search_step_enabled = next((s.enabled for s in plan.steps if s.id == "step-research"), True)
    discovered_schemes: list[dict[str, Any]] = []
    if search_step_enabled:
        query, state_filter, category_filter = _derive_search_params(req, merged_profile)
        search_res, s_retries = await retry_with_backoff(
            lambda: search_government_schemes(query=query, state=state_filter, category=category_filter),
            max_retries=1,
        )
        total_retries += s_retries
        discovered_schemes = search_res.get("schemes", [])

        all_traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=2,
                event_type="tool_completed" if not search_res.get("database_error") else "tool_failed",
                agent_name="Scheme Research Agent",
                step_name="Search official government schemes",
                tool_name="search_government_schemes",
                status="completed" if not search_res.get("database_error") else "failed",
                input_summary=f"query='{query[:80]}', state={state_filter}, category={category_filter}",
                observation=(
                    f"Retrieved {len(discovered_schemes)} official scheme(s) with source citations."
                    if discovered_schemes
                    else search_res.get("database_error") or search_res.get("note")
                ),
                error_details=search_res.get("database_error"),
                retry_count=s_retries,
                duration_ms=search_res.get("duration_ms"),
                metadata={"portal_checks": search_res.get("portal_checks", [])},
                timestamp=utc_now_iso(),
            )
        )
        for s in plan.steps:
            if s.id == "step-research":
                s.status = "completed"

    # Step 3: Eligibility Assessment Agent (Real tool: check_eligibility)
    elig_step_enabled = next((s.enabled for s in plan.steps if s.id == "step-eligibility"), True)
    eligibility_assessments: list[dict[str, Any]] = []
    if elig_step_enabled and discovered_schemes:
        elig_res = check_eligibility(
            profile=merged_profile.model_dump(),
            schemes=discovered_schemes,
        )
        eligibility_assessments = elig_res.get("assessments", [])
        all_traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=3,
                event_type="tool_completed",
                agent_name="Eligibility Assessment Agent",
                step_name="Evaluate deterministic eligibility criteria",
                tool_name="check_eligibility",
                status="completed",
                input_summary=f"Evaluated {len(discovered_schemes)} scheme(s) against citizen profile",
                observation=f"Completed deterministic criteria checks for {len(eligibility_assessments)} scheme(s).",
                duration_ms=elig_res.get("duration_ms"),
                timestamp=utc_now_iso(),
            )
        )
        for s in plan.steps:
            if s.id == "step-eligibility":
                s.status = "completed"

    # Step 4: Document Verification Agent (Real tool: analyze_documents)
    doc_step_enabled = next((s.enabled for s in plan.steps if s.id == "step-documents"), True)
    required_docs = []
    for sc in discovered_schemes:
        required_docs.extend(sc.get("required_documents") or [])

    doc_res: dict[str, Any] = {"checklist": [], "missing_categories": [], "uploaded_count": 0}
    if doc_step_enabled:
        doc_res = analyze_documents(
            user_id=req.user_id,
            required_categories=required_docs,
            provided_documents=req.uploaded_documents,
        )
        all_traces.append(
            TraceEvent(
                session_id=req.session_id,
                step_index=4,
                event_type="tool_completed",
                agent_name="Document Verification Agent",
                step_name="Analyze document readiness",
                tool_name="analyze_documents",
                status="completed",
                input_summary=f"Checked {doc_res.get('uploaded_count', 0)} uploaded PDF(s) against {len(set(required_docs))} required document categories",
                observation=(
                    f"Checklist ready: {len(doc_res.get('checklist', []))} item(s), "
                    f"{len(doc_res.get('missing_categories', []))} missing."
                ),
                duration_ms=doc_res.get("duration_ms"),
                timestamp=utc_now_iso(),
            )
        )
        for s in plan.steps:
            if s.id == "step-documents":
                s.status = "completed"

    # Step 5: Report Generation Agent
    narrative, report_traces, r_retries = await _synthesize_report_narrative(
        req, discovered_schemes, eligibility_assessments, doc_res
    )
    all_traces.extend(report_traces)
    total_retries += r_retries
    for s in plan.steps:
        if s.id in ("step-profile", "step-report"):
            s.status = "completed"

    missing_info_items: list[str] = []
    for a in eligibility_assessments:
        for unk in a.get("unknown", []):
            if unk not in missing_info_items:
                missing_info_items.append(unk)

    official_links = [
        {
            "label": s.get("name", "Official Portal"),
            "url": s.get("official_url", ""),
            "slug": s.get("slug", ""),
        }
        for s in discovered_schemes
        if s.get("official_url")
    ]
    source_citations = [
        {
            "portal": s.get("source_portal", "Official Portal"),
            "url": s.get("official_url", ""),
            "slug": s.get("slug", ""),
            "retrievedAt": s.get("last_retrieved_at") or utc_now_iso(),
            "verified": bool(s.get("is_verified_source", False)),
        }
        for s in discovered_schemes
        if s.get("official_url")
    ]
    next_steps = [
        "Review each scheme's preliminary eligibility breakdown and confirm any missing profile details.",
        "Upload missing PDF documents in the Document Center to complete your readiness checklist.",
        "Visit the official government portal link listed above to verify current deadlines and submit your application directly.",
    ]

    report_payload = FinalReportPayload(
        title=f"Application Readiness Report: {req.goal[:70]}",
        summary=narrative,
        discovered_schemes=[
            {
                "slug": s.get("slug"),
                "name": s.get("name"),
                "state_applicability": s.get("state_applicability"),
                "benefits_summary": s.get("benefits_summary"),
                "official_url": s.get("official_url"),
            }
            for s in discovered_schemes
        ],
        eligibility_assessments=[EligibilityAssessment(**a) for a in eligibility_assessments],
        document_checklist=[DocumentReadinessItem(**c) for c in doc_res.get("checklist", [])],
        missing_information=missing_info_items,
        official_links=official_links,
        source_citations=source_citations,
        next_steps=next_steps,
    )

    return AgentExecutionResponse(
        session_id=req.session_id,
        status="completed",
        current_agent="Report Generation Agent",
        current_step="Completed application-readiness report",
        plan=plan,
        clarification=ClarificationRequest(needed=False),
        updated_profile=merged_profile,
        discovered_schemes=discovered_schemes,
        eligibility_results=[EligibilityAssessment(**a) for a in eligibility_assessments],
        document_results=doc_res,
        report=report_payload,
        assistant_message=narrative,
        trace_events=all_traces,
        retry_count=total_retries,
    )
