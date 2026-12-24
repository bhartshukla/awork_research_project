from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_name: str
    environment: str


class ReadinessResponse(BaseModel):
    status: str
    checks: Dict[str, str]


class ServiceStatus(BaseModel):
    name: str
    configured: bool
    available: bool
    details: Optional[str] = None


class ServicesHealthResponse(BaseModel):
    status: str
    services: List[ServiceStatus]


class MessageResponse(BaseModel):
    message: str
    data: Optional[Dict[str, Any]] = None

