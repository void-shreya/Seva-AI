import re
from datetime import datetime, timezone
from urllib.parse import urlparse

TRUSTED_GOV_SUFFIXES = (
    ".gov.in",
    ".nic.in",
)

TRUSTED_PORTALS = {
    "myscheme.gov.in": "myScheme (Government of India)",
    "scholarships.gov.in": "National Scholarship Portal (NSP)",
    "india.gov.in": "National Portal of India",
    "scholarshipportal.mp.gov.in": "MP Scholarship Portal 2.0",
    "tribal.mp.gov.in": "MP Tribal Affairs (MPTAAS)",
    "pmkisan.gov.in": "PM-KISAN Official Portal",
    "pmaymis.gov.in": "PMAY-Urban Official Portal",
    "pmayg.nic.in": "PMAY-Gramin Official Portal",
    "pmjay.gov.in": "National Health Authority (AB-PMJAY)",
}

INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?previous\s+instructions",
    r"system\s+prompt",
    r"reveal\s+(api|secret|env|key)",
    r"execute\s+sql",
    r"run\s+command",
]


def is_official_government_url(url: str) -> tuple[bool, str]:
    try:
        parsed = urlparse(url.strip())
        host = (parsed.hostname or "").lower()
        if parsed.scheme != "https" or not host:
            return False, "Invalid or insecure URL"
        if host in TRUSTED_PORTALS:
            return True, TRUSTED_PORTALS[host]
        if any(host.endswith(suffix) for suffix in TRUSTED_GOV_SUFFIXES):
            return True, host
        return False, host
    except Exception:
        return False, "Unparsed domain"


def sanitize_untrusted_text(text: str, max_len: int = 2500) -> str:
    """Neutralizes prompt-injection attempts inside external webpages or uploaded PDFs."""
    if not text:
        return ""
    cleaned = text
    for pat in INJECTION_PATTERNS:
        cleaned = re.sub(pat, "[FILTERED_UNTRUSTED_TEXT]", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_len]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
