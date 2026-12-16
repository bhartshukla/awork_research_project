from typing import Optional
import httpx
from app.core.config import get_settings


class UnpaywallClient:
    """Optional DOI-based open-access PDF lookup via Unpaywall API."""

    base_url = "https://api.unpaywall.org/v2"

    async def lookup_oa_pdf(self, doi: str) -> Optional[str]:
        settings = get_settings()
        if not settings.UNPAYWALL_EMAIL or not doi:
            return None
        clean_doi = doi.replace("https://doi.org/", "").strip()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{self.base_url}/{clean_doi}",
                params={"email": settings.UNPAYWALL_EMAIL},
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            best = data.get("best_oa_location") or {}
            return best.get("url_for_pdf") or best.get("url")

