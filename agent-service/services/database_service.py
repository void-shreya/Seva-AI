import os
from typing import Any, Optional
from supabase import Client, create_client


class DatabaseService:
    """Supabase PostgreSQL & Private Storage gateway for Python ADK tools."""

    def __init__(self):
        self._client: Optional[Client] = None

    def is_configured(self) -> bool:
        url = os.getenv("SUPABASE_URL", "")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        return bool(
            url
            and key
            and "your-project-id" not in url
            and not key.startswith("replace-with-")
            and "your-supabase" not in key
        )

    def get_client(self) -> Client:
        if not self.is_configured():
            raise RuntimeError(
                "Supabase credentials are not configured in agent-service/.env"
            )
        if self._client is None:
            self._client = create_client(
                os.getenv("SUPABASE_URL", ""),
                os.getenv("SUPABASE_SERVICE_ROLE_KEY", ""),
            )
        return self._client

    def query_schemes(
        self,
        query: Optional[str] = None,
        state: Optional[str] = None,
        category: Optional[str] = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        client = self.get_client()
        req = client.table("schemes").select("*, scheme_criteria(*)").limit(limit)

        if category:
            req = req.ilike("category", f"%{category}%")
        if state and state.lower() != "all india":
            req = req.or_(
                f"state_applicability.ilike.%{state}%,state_applicability.eq.All India"
            )
        if query:
            tokens = [t.strip() for t in query.split() if len(t.strip()) >= 3][:3]
            if tokens:
                or_clauses = ",".join(
                    f"name.ilike.%{t}%,description.ilike.%{t}%,category.ilike.%{t}%"
                    for t in tokens
                )
                req = req.or_(or_clauses)

        res = req.execute()
        return res.data or []

    def get_scheme_with_criteria(self, slug_or_id: str) -> Optional[dict[str, Any]]:
        client = self.get_client()
        res = (
            client.table("schemes")
            .select("*, scheme_criteria(*)")
            .or_(f"slug.eq.{slug_or_id},id.eq.{slug_or_id}")
            .limit(1)
            .execute()
        )
        rows = res.data or []
        return rows[0] if rows else None

    def get_user_documents(self, user_id: str) -> list[dict[str, Any]]:
        client = self.get_client()
        res = (
            client.table("documents")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return res.data or []

    def download_private_document(self, storage_path: str) -> bytes:
        client = self.get_client()
        return client.storage.from_("seva-documents").download(storage_path)


db_service = DatabaseService()
