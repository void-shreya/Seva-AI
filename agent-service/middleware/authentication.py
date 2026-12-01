import hmac
import os
from fastapi import Header, HTTPException, status


def verify_internal_secret(x_agent_secret: str | None = Header(default=None)):
    """Ensures only the authenticated Node.js Express backend can invoke the ADK service."""
    expected = os.getenv("AGENT_SERVICE_SECRET", "")
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AGENT_SERVICE_SECRET is not configured on agent service",
        )
    if not x_agent_secret or not hmac.compare_digest(x_agent_secret, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized internal agent request",
        )
