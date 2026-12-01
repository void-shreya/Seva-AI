import io
import re
import time
from typing import Any, Optional
from pypdf import PdfReader
from services.database_service import db_service
from services.source_verification import sanitize_untrusted_text

CATEGORY_LABELS = {
    "identity_proof": "Identity Proof (Aadhaar / Voter ID / PAN)",
    "income_certificate": "Income Certificate",
    "domicile_certificate": "Domicile / Residence Certificate",
    "caste_certificate": "Caste / Category Certificate",
    "academic_marksheet": "Academic Marksheet",
    "bonafide_certificate": "College Bonafide / Admission Letter",
    "bank_passbook": "Bank Passbook (DBT Linked)",
    "land_record": "Land Record / Khatauni",
    "bpl_card": "BPL / Ration Card",
    "disability_certificate": "Disability (UDID) Certificate",
    "other": "Other Supporting Document",
}


def _extract_reviewable_fields(text: str) -> dict[str, dict[str, Any]]:
    """Extract a small set of labeled values locally; never treat these as verified facts."""
    suggestions: dict[str, dict[str, Any]] = {}
    patterns = {
        "fullName": r"(?:applicant\s+name|name\s+of\s+applicant|candidate\s+name|name)\s*[:\-]\s*([a-z][a-z .]{1,78}?)(?=\s+(?:father|mother|husband|date|dob|gender|address|district|state|village|category|caste|income)\b|$)",
        "district": r"district\s*[:\-]\s*([a-z][a-z .]{1,48}?)(?=\s+(?:state|pin|pincode|village|tehsil|block|address)\b|$)",
        "state": r"state\s*[:\-]\s*([a-z][a-z .]{1,48}?)(?=\s+(?:district|pin|pincode|village|tehsil|block|address)\b|$)",
    }
    for field, pattern in patterns.items():
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            value = re.sub(r"\s+", " ", match.group(1)).strip(" .:-")
            if value and len(value) >= 2:
                suggestions[field] = {"value": value.title(), "needs_review": True}

    income = re.search(
        r"(?:annual\s+family\s+income|family\s+income|annual\s+income|total\s+income)\s*[:\-]?\s*(?:inr|rs\.?|₹)?\s*([\d,]{3,})",
        text,
        flags=re.IGNORECASE,
    )
    if income:
        amount = income.group(1).replace(",", "")
        if amount.isdigit():
            suggestions["annualFamilyIncome"] = {"value": int(amount), "needs_review": True}

    gender = re.search(r"gender\s*[:\-]?\s*(male|female|transgender)\b", text, flags=re.IGNORECASE)
    if gender:
        suggestions["gender"] = {"value": gender.group(1).title(), "needs_review": True}

    category = re.search(r"(?:social\s+)?category\s*[:\-]?\s*(general|obc|sc|st|ews)\b", text, flags=re.IGNORECASE)
    if category:
        suggestions["socialCategory"] = {"value": category.group(1).upper() if category.group(1).lower() in {"obc", "sc", "st", "ews"} else "General", "needs_review": True}
    return suggestions


def extract_pdf_bytes_summary(pdf_bytes: bytes, max_pages: int = 5) -> dict[str, Any]:
    """
    Parses real PDF bytes using pypdf and extracts safe metadata + snippet.
    Designed so an OCR backend can be plugged in when text layer is empty.
    """
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        page_count = len(reader.pages)
        extracted_chunks: list[str] = []
        for idx, page in enumerate(reader.pages[:max_pages]):
            text = page.extract_text() or ""
            if text.strip():
                extracted_chunks.append(text.strip())

        combined = sanitize_untrusted_text(" ".join(extracted_chunks), max_len=5000)
        has_text = len(combined) > 0

        return {
            "readable": True,
            "page_count": page_count,
            "has_extractable_text": has_text,
            "ocr_recommended": not has_text,
            "text_length": len(combined),
            "preview": combined[:1500] if has_text else "",
            "suggested_fields": _extract_reviewable_fields(combined) if has_text else {},
            "authenticity_disclaimer": (
                "PDF parsed for document readiness only. File upload does not verify official authenticity."
            ),
        }
    except Exception as exc:
        return {
            "readable": False,
            "page_count": 0,
            "has_extractable_text": False,
            "error": f"Unable to parse PDF: {str(exc)}",
        }


def analyze_documents(
    user_id: str,
    required_categories: Optional[list[str]] = None,
    provided_documents: Optional[list[dict[str, Any]]] = None,
) -> dict[str, Any]:
    """
    Tool: analyze_documents
    Retrieves authorized user documents, parses PDFs when bytes/storage are available,
    and builds a document-readiness checklist against scheme requirements.
    """
    started = time.perf_counter()
    docs = list(provided_documents or [])

    if not docs and user_id and db_service.is_configured():
        try:
            docs = db_service.get_user_documents(user_id)
        except Exception:
            docs = []

    analyzed_docs: list[dict[str, Any]] = []
    available_by_category: dict[str, list[dict[str, Any]]] = {}

    for doc in docs:
        cat = doc.get("document_category", "other")
        storage_path = doc.get("storage_path")
        meta = dict(doc.get("extracted_metadata") or {})

        # Parse live PDF bytes from private storage if metadata hasn't been extracted yet
        if not meta.get("checked") and storage_path and db_service.is_configured():
            try:
                pdf_bytes = db_service.download_private_document(storage_path)
                meta = extract_pdf_bytes_summary(pdf_bytes)
                meta["checked"] = True
            except Exception as exc:
                meta = {"readable": False, "error": str(exc)}

        entry = {
            "id": doc.get("id"),
            "file_name": doc.get("file_name"),
            "document_category": cat,
            "processing_status": doc.get("processing_status", "uploaded"),
            "metadata": meta,
        }
        analyzed_docs.append(entry)
        available_by_category.setdefault(cat, []).append(entry)

    req_cats = list(dict.fromkeys(required_categories or []))
    checklist: list[dict[str, Any]] = []
    missing: list[str] = []

    for cat in req_cats:
        label = CATEGORY_LABELS.get(cat, cat.replace("_", " ").title())
        matching = available_by_category.get(cat, [])
        if matching:
            readable_document = next(
                (
                    document
                    for document in matching
                    if bool(document.get("metadata", {}).get("readable", True))
                    and bool(document.get("metadata", {}).get("has_extractable_text", True))
                ),
                None,
            )
            if readable_document:
                checklist.append(
                    {
                        "category": cat,
                        "label": label,
                        "status": "available",
                        "document_id": readable_document.get("id"),
                        "notes": f"Uploaded file '{readable_document.get('file_name')}' available for application.",
                    }
                )
            else:
                first = matching[0]
                metadata = first.get("metadata", {})
                checklist.append(
                    {
                        "category": cat,
                        "label": label,
                        "status": "unreadable",
                        "document_id": first.get("id"),
                        "notes": metadata.get("error")
                        or "No text could be extracted. OCR may be needed before this document can be checked automatically.",
                    }
                )
        else:
            missing.append(cat)
            checklist.append(
                {
                    "category": cat,
                    "label": label,
                    "status": "missing",
                    "notes": "Not yet uploaded to Document Center.",
                }
            )

    duration_ms = int((time.perf_counter() - started) * 1000)
    return {
        "tool": "analyze_documents",
        "uploaded_count": len(analyzed_docs),
        "analyzed_documents": analyzed_docs,
        "checklist": checklist,
        "missing_categories": missing,
        "duration_ms": duration_ms,
        "disclaimer": (
            "Readiness check confirms PDF readability and category presence; it does not certify "
            "government authenticity or official validity."
        ),
    }
