from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(description="Service health state.")
    service: str
    version: str
    environment: str
    timestamp: str


class ServiceInfoResponse(BaseModel):
    name: str
    version: str
    documentation: str | None = None
    phase: str = "phase-2-literature-retrieval"
