import asyncio
from typing import Dict, List, Optional, Tuple
import httpx
from app.core.config import get_settings
from app.core.exceptions import ServiceUnavailableException
from app.integrations.ai.base import AIProvider


class OllamaProvider(AIProvider):
    """Ollama local HTTP API adapter optimized for 8 GB RAM CPU-only machines."""

    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.model = settings.OLLAMA_MODEL
        self.timeout = float(settings.AI_TIMEOUT_SECONDS)
        self._semaphore = asyncio.Semaphore(max(1, settings.AI_MAX_CONCURRENT_REQUESTS))

    async def check_status(self) -> Tuple[bool, str]:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                if resp.status_code != 200:
                    return False, f"Ollama returned HTTP {resp.status_code}"
                data = resp.json()
                models = [m.get("name", "") for m in data.get("models", [])]
                if not any(self.model in m for m in models):
                    return False, f"Ollama is running, but model '{self.model}' is not installed. Run: ollama pull {self.model}"
                return True, f"Ollama ready with model '{self.model}'"
        except httpx.ConnectError:
            return False, f"Ollama is not reachable at {self.base_url}"
        except Exception as exc:
            return False, f"Ollama status check failed: {exc}"

    async def chat(
        self,
        messages: List[Dict[str, str]],
        num_ctx: Optional[int] = 2048,
    ) -> str:
        available, details = await self.check_status()
        if not available:
            raise ServiceUnavailableException("Ollama AI", details)

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "options": {
                "num_ctx": num_ctx,
                "temperature": 0.2,
            },
        }

        async with self._semaphore:
            try:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    resp = await client.post(f"{self.base_url}/api/chat", json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    content = (data.get("message") or {}).get("content", "").strip()
                    if not content:
                        raise ServiceUnavailableException("Ollama AI", "Empty response from local model")
                    return content
            except httpx.ReadTimeout:
                raise ServiceUnavailableException(
                    "Ollama AI",
                    "Local AI request timed out. Try a shorter prompt or smaller document excerpt.",
                )
            except ServiceUnavailableException:
                raise
            except Exception as exc:
                raise ServiceUnavailableException("Ollama AI", f"Local AI inference failed: {exc}")

