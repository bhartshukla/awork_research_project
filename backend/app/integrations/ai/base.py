from abc import ABC, abstractmethod
from typing import Dict, List, Tuple


class AIProvider(ABC):
    """Independent AI provider interface."""

    @abstractmethod
    async def check_status(self) -> Tuple[bool, str]:
        """Return (available, details_message)."""
        raise NotImplementedError

    @abstractmethod
    async def chat(self, messages: List[Dict[str, str]]) -> str:
        raise NotImplementedError

