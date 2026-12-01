import time
from typing import Any
from pydantic import BaseModel, Field
from services.database_service import db_service


class EligibilityInput(BaseModel):
    profile: dict[str, Any] = Field(default_factory=dict)
    schemes: list[dict[str, Any]] = Field(default_factory=list)


def _normalize(val: Any) -> Any:
    if isinstance(val, str):
        return val.strip().lower()
    return val


def _evaluate_single_criterion(
    criterion: dict[str, Any], profile: dict[str, Any]
) -> tuple[str, str]:
    """
    Deterministically evaluates one stored criterion against citizen profile fields.
    Returns ('satisfied' | 'unsatisfied' | 'unknown', human_readable_label).
    """
    key = criterion.get("criterion_key", "")
    label = criterion.get("label", key)
    op = criterion.get("operator", "eq")
    expected = criterion.get("expected_value")

    actual = profile.get(key)
    if actual is None or actual == "":
        return "unknown", f"{label} (missing: {key.replace('_', ' ')})"

    try:
        if op == "boolean_true":
            return ("satisfied" if bool(actual) is True else "unsatisfied"), label
        if op == "boolean_false":
            return ("satisfied" if bool(actual) is False else "unsatisfied"), label
        if op == "eq":
            return (
                "satisfied" if _normalize(actual) == _normalize(expected) else "unsatisfied"
            ), label
        if op == "neq":
            return (
                "satisfied" if _normalize(actual) != _normalize(expected) else "unsatisfied"
            ), label
        if op == "lte":
            return ("satisfied" if float(actual) <= float(expected) else "unsatisfied"), label
        if op == "gte":
            return ("satisfied" if float(actual) >= float(expected) else "unsatisfied"), label
        if op == "lt":
            return ("satisfied" if float(actual) < float(expected) else "unsatisfied"), label
        if op == "gt":
            return ("satisfied" if float(actual) > float(expected) else "unsatisfied"), label
        if op == "in":
            exp_list = [_normalize(x) for x in (expected if isinstance(expected, list) else [expected])]
            return ("satisfied" if _normalize(actual) in exp_list else "unsatisfied"), label
        if op == "contains":
            return (
                "satisfied" if _normalize(expected) in str(_normalize(actual)) else "unsatisfied"
            ), label
    except (ValueError, TypeError):
        return "unknown", f"{label} (could not compare value for {key})"

    return "unknown", label


def check_eligibility(
    profile: dict[str, Any],
    schemes: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Tool: check_eligibility
    Evaluates official stored scheme criteria deterministically against citizen profile data.
    Never alters or invents official eligibility thresholds.
    """
    started = time.perf_counter()
    validated = EligibilityInput(profile=profile, schemes=schemes)
    assessments: list[dict[str, Any]] = []

    for scheme in validated.schemes:
        slug = scheme.get("slug") or scheme.get("id") or "unknown"
        name = scheme.get("name", "Government Scheme")
        criteria = scheme.get("scheme_criteria") or []

        # Fetch fresh criteria from Supabase if not embedded on scheme object
        if not criteria and db_service.is_configured() and slug != "unknown":
            try:
                db_scheme = db_service.get_scheme_with_criteria(slug)
                if db_scheme:
                    criteria = db_scheme.get("scheme_criteria") or []
            except Exception:
                criteria = []

        if not criteria:
            assessments.append(
                {
                    "schemeSlug": slug,
                    "schemeName": name,
                    "status": "Unable to verify",
                    "satisfied": [],
                    "unsatisfied": [],
                    "unknown": ["Structured official criteria not loaded in local database"],
                    "explanation": (
                        "Automated deterministic rules are unavailable for this scheme. "
                        "Please review the official portal guidelines directly."
                    ),
                    "sourceUrl": scheme.get("official_url"),
                }
            )
            continue

        satisfied: list[str] = []
        unsatisfied: list[str] = []
        unknown: list[str] = []

        for crit in criteria:
            bucket, text = _evaluate_single_criterion(crit, validated.profile)
            if bucket == "satisfied":
                satisfied.append(text)
            elif bucket == "unsatisfied":
                unsatisfied.append(text)
            else:
                unknown.append(text)

        if unsatisfied:
            status = "Potentially ineligible"
            explanation = (
                f"{len(unsatisfied)} official condition(s) appear unmet based on your provided details, "
                f"while {len(satisfied)} condition(s) matched."
            )
        elif unknown:
            status = "More information required"
            explanation = (
                f"{len(satisfied)} condition(s) matched, but {len(unknown)} condition(s) require "
                "additional profile details before preliminary eligibility can be assessed."
            )
        else:
            status = "Potentially eligible"
            explanation = (
                f"All {len(satisfied)} checked preliminary criteria match official guidelines. "
                "Official verification still takes place on the government portal."
            )

        assessments.append(
            {
                "schemeSlug": slug,
                "schemeName": name,
                "status": status,
                "satisfied": satisfied,
                "unsatisfied": unsatisfied,
                "unknown": unknown,
                "explanation": explanation,
                "sourceUrl": scheme.get("official_url"),
            }
        )

    duration_ms = int((time.perf_counter() - started) * 1000)
    return {
        "tool": "check_eligibility",
        "evaluated_count": len(assessments),
        "assessments": assessments,
        "duration_ms": duration_ms,
    }
