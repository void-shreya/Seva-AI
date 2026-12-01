import time
from typing import Any, Optional
import httpx
from bs4 import BeautifulSoup
from pydantic import BaseModel, Field
from services.database_service import db_service
from services.source_verification import (
    is_official_government_url,
    sanitize_untrusted_text,
    utc_now_iso,
)


class SchemeSearchInput(BaseModel):
    query: str = Field(..., min_length=2, description="Natural language or keyword search query")
    state: Optional[str] = Field(default=None, description="Citizen state/UT, e.g. Madhya Pradesh")
    category: Optional[str] = Field(default=None, description="Scheme category, e.g. Education & Scholarships")


OFFICIAL_PORTAL_PROBES = {
    "scholarships": "https://scholarships.gov.in/",
    "mp_scholarship": "https://scholarshipportal.mp.gov.in/",
    "pmkisan": "https://pmkisan.gov.in/",
    "pmay": "https://pmaymis.gov.in/",
    "myscheme": "https://www.myscheme.gov.in/",
}


def _probe_official_portal(url: str, timeout: float = 5.0) -> dict[str, Any]:
    """Fetches lightweight page title/metadata from an official government portal."""
    is_gov, portal_label = is_official_government_url(url)
    if not is_gov:
        return {"url": url, "reachable": False, "official_domain": False, "reason": "Domain is not on the official portal allowlist"}

    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.get(url, headers={"User-Agent": "SEVA-AI-Citizen-Assistant/1.0"})
            final_url = str(resp.url)
            final_is_official, final_portal_label = is_official_government_url(final_url)
            if not final_is_official:
                return {
                    "url": url,
                    "final_url": final_url,
                    "reachable": False,
                    "official_domain": False,
                    "reason": "Portal redirected to a domain outside the official allowlist",
                }
            if resp.status_code >= 400:
                return {
                    "url": url,
                    "reachable": False,
                    "official_domain": True,
                    "status_code": resp.status_code,
                    "portal": final_portal_label or portal_label,
                }
            soup = BeautifulSoup(resp.text[:30000], "html.parser")
            title = sanitize_untrusted_text(soup.title.string if soup.title and soup.title.string else portal_label, 160)
            return {
                "url": url,
                "final_url": final_url,
                "reachable": True,
                "official_domain": True,
                "portal": final_portal_label or portal_label,
                "page_title": title,
                "retrieved_at": utc_now_iso(),
            }
    except Exception as exc:
        return {
            "url": url,
            "reachable": False,
            "official_domain": True,
            "portal": portal_label,
            "error": str(exc),
        }


def search_government_schemes(
    query: str,
    state: Optional[str] = None,
    category: Optional[str] = None,
) -> dict[str, Any]:
    """
    Tool: search_government_schemes
    Searches the stored scheme directory and checks whether official-domain portals are
    reachable. Portal reachability does not verify current eligibility rules or benefits.
    """
    started = time.perf_counter()
    validated = SchemeSearchInput(query=query, state=state, category=category)
    retrieved_at = utc_now_iso()

    matched_schemes: list[dict[str, Any]] = []
    db_error: Optional[str] = None

    if db_service.is_configured():
        try:
            # First run targeted query; if too narrow, broaden by state/category
            rows = db_service.query_schemes(
                query=validated.query,
                state=validated.state,
                category=validated.category,
                limit=15,
            )
            if not rows and (validated.state or validated.category):
                rows = db_service.query_schemes(
                    query=None,
                    state=validated.state,
                    category=validated.category,
                    limit=15,
                )
            if not rows:
                # Keyword filter across all rows in registry
                all_rows = db_service.query_schemes(limit=50)
                q_words = [w.lower() for w in validated.query.split() if len(w) >= 3]
                for row in all_rows:
                    haystack = (
                        f"{row.get('name','')} {row.get('description','')} "
                        f"{row.get('category','')} {row.get('state_applicability','')} "
                        f"{row.get('target_beneficiaries','')}"
                    ).lower()
                    if any(w in haystack for w in q_words):
                        if validated.state and row.get("state_applicability", "All India") not in (
                            "All India",
                            validated.state,
                        ):
                            continue
                        rows.append(row)

            for r in rows:
                is_gov, portal_label = is_official_government_url(r.get("official_url", ""))
                matched_schemes.append(
                    {
                        "id": r.get("id"),
                        "slug": r.get("slug"),
                        "name": r.get("name"),
                        "name_hi": r.get("name_hi"),
                        "ministry_or_department": r.get("ministry_or_department"),
                        "level": r.get("level"),
                        "state_applicability": r.get("state_applicability"),
                        "category": r.get("category"),
                        "description": r.get("description"),
                        "target_beneficiaries": r.get("target_beneficiaries"),
                        "benefits_summary": r.get("benefits_summary"),
                        "application_process": r.get("application_process"),
                        "required_documents": r.get("required_documents", []),
                        "official_url": r.get("official_url"),
                        "source_portal": r.get("source_portal") or portal_label,
                        "is_verified_source": bool(r.get("is_verified_source")) and is_gov,
                        "last_retrieved_at": r.get("last_retrieved_at") or retrieved_at,
                        "scheme_criteria": r.get("scheme_criteria", []),
                    }
                )
        except Exception as exc:
            db_error = str(exc)
    else:
        db_error = "Supabase database is not configured; cannot query the stored scheme directory."

    # Verify reachability of official portals referenced (capped at 3 probes for latency)
    portal_checks = []
    seen_urls = set()
    for s in matched_schemes[:3]:
        u = s.get("official_url")
        if u and u not in seen_urls:
            seen_urls.add(u)
            portal_checks.append(_probe_official_portal(u, timeout=4.0))

    duration_ms = int((time.perf_counter() - started) * 1000)

    return {
        "tool": "search_government_schemes",
        "query": validated.query,
        "state_filter": validated.state,
        "category_filter": validated.category,
        "retrieved_at": retrieved_at,
        "count": len(matched_schemes),
        "schemes": matched_schemes,
        "portal_checks": portal_checks,
        "database_error": db_error,
        "duration_ms": duration_ms,
        "note": (
            "Scheme records returned from the directory; confirm current rules on the official portal."
            if matched_schemes
            else "No matching scheme records found. Check the official state or myScheme portal, or clarify the query."
        ),
    }
