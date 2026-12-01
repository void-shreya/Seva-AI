import asyncio
import os
from typing import Callable, TypeVar

T = TypeVar("T")


def is_gemini_configured() -> bool:
    key = os.getenv("GOOGLE_API_KEY", "")
    return bool(
        key
        and not key.startswith("replace-with-")
        and "your-google-gemini" not in key
        and len(key) > 10
    )


def get_gemini_model() -> str:
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash")


async def retry_with_backoff(
    fn: Callable[[], T],
    max_retries: int = 2,
    base_delay: float = 0.8,
):
    """Executes an async or sync callable with bounded exponential backoff retries."""
    attempt = 0
    last_error = None
    while attempt <= max_retries:
        try:
            result = fn()
            if asyncio.iscoroutine(result):
                return await result, attempt
            return result, attempt
        except Exception as exc:
            last_error = exc
            if attempt == max_retries:
                raise
            await asyncio.sleep(base_delay * (2**attempt))
            attempt += 1
    raise last_error
