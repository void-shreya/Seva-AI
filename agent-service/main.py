import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel
from middleware.authentication import verify_internal_secret
from schemas.agent_schemas import AgentSessionExecuteRequest
from schemas.execution_schemas import AgentExecutionResponse
from services.database_service import db_service
from services.gemini_service import is_gemini_configured
from tools.document_analyzer import extract_pdf_bytes_summary
from workflows.application_readiness_workflow import execute_readiness_workflow
from workflows.discovery_workflow import generate_coordinator_plan, run_profile_analysis_with_adk
from workflows.grounded_chat import ChatRequest, ChatResponse, run_grounded_chat

# Load this service's env file regardless of the process working directory.
load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env", override=False)

app = FastAPI(
    title="SEVA AI Google ADK Agent Service",
    version="1.0.0",
    description="Multi-agent Google ADK service for Indian citizen benefit discovery and application readiness.",
)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "seva-ai-agent-service",
        "geminiConfigured": is_gemini_configured(),
        "supabaseConfigured": db_service.is_configured(),
    }


@app.post("/agents/plan", dependencies=[Depends(verify_internal_secret)])
async def plan_session(req: AgentSessionExecuteRequest):
    profile, clarification, traces, _ = await run_profile_analysis_with_adk(req)
    plan = generate_coordinator_plan(req, profile)
    return {
        "session_id": req.session_id,
        "plan": plan.model_dump(),
        "clarification": clarification.model_dump(),
        "updated_profile": profile.model_dump(),
        "trace_events": [t.model_dump() for t in traces],
    }


@app.post(
    "/agents/execute",
    response_model=AgentExecutionResponse,
    dependencies=[Depends(verify_internal_secret)],
)
async def execute_session(req: AgentSessionExecuteRequest):
    return await execute_readiness_workflow(req)


@app.post(
    "/agents/chat",
    response_model=ChatResponse,
    dependencies=[Depends(verify_internal_secret)],
)
async def grounded_citizen_chat(req: ChatRequest):
    return await run_grounded_chat(req)


@app.post("/tools/parse-pdf", dependencies=[Depends(verify_internal_secret)])
async def parse_uploaded_pdf(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    raw = await file.read()
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF exceeds 10 MB limit.")
    summary = extract_pdf_bytes_summary(raw)
    return {"file_name": file.filename, "analysis": summary}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)
