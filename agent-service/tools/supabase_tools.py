from typing import Any, Optional
from services.database_service import db_service


def fetch_schemes_from_db(
    query: Optional[str] = None,
    state: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 15,
) -> dict[str, Any]:
    """Tool helper to retrieve stored scheme records and criteria from Supabase."""
    if not db_service.is_configured():
        return {
            "source": "supabase",
            "available": False,
            "error": "Supabase credentials are not configured.",
            "schemes": [],
        }

    try:
        rows = db_service.query_schemes(
            query=query, state=state, category=category, limit=limit
        )
        return {
            "source": "supabase",
            "available": True,
            "count": len(rows),
            "schemes": rows,
        }
    except Exception as exc:
        return {
            "source": "supabase",
            "available": False,
            "error": str(exc),
            "schemes": [],
        }
