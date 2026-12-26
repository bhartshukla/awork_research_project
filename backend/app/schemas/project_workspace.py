"""Per-project workspace data: methodology, datasets, plan, decisions, and copilot threads.

Stored in the user-scoped repository layer so ownership isolation is identical to
projects, papers and notes. Missing workspaces return a safe empty default rather
than creating a record until the user saves something.
"""

from datetime import datetime, timezone
from typing import List, Optional

from pydantic import BaseModel, Field


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class MethodologyPlan(BaseModel):
    approach: str = ""  # qualitative | quantitative | mixed | undecided
    design: str = ""
    variables: str = ""
    population: str = ""
    sampling: str = ""
    data_collection: str = ""
    analysis: str = ""
    feasibility_notes: str = ""


class DatasetCandidate(BaseModel):
    id: str
    title: str = Field(..., min_length=1, max_length=300)
    source: str = ""
    url: str = ""
    description: str = ""
    availability: str = ""
    access_requirements: str = ""
    license: str = ""
    population: str = ""
    variables: str = ""
    suitability: str = ""
    status: str = "candidate"  # candidate | verified | rejected
    notes: str = ""
    origin: str = "manual"  # manual | analysis_facet | ai_suggestion
    created_at: str = Field(default_factory=_now_iso)


class WorkspaceTask(BaseModel):
    id: str
    title: str = Field(..., min_length=1, max_length=300)
    description: str = ""
    stage: str = "Literature discovery"
    priority: str = "medium"  # low | medium | high
    status: str = "todo"  # todo | in_progress | done
    due_date: Optional[str] = None
    notes: str = ""
    depends_on: List[str] = Field(default_factory=list)
    milestone_id: Optional[str] = None
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class WorkspaceMilestone(BaseModel):
    id: str
    title: str = Field(..., min_length=1, max_length=300)
    due_date: Optional[str] = None
    status: str = "open"  # open | done
    description: str = ""
    created_at: str = Field(default_factory=_now_iso)


class DecisionRecord(BaseModel):
    id: str
    recommendation: str = Field(..., min_length=1, max_length=2000)
    evidence: List[str] = Field(default_factory=list)
    reasoning: str = ""
    alternatives: str = ""
    benefits: str = ""
    limitations: str = ""
    confidence_explanation: str = ""
    unverified: str = ""
    suggested_next_action: str = ""
    status: str = "saved"  # saved | accepted | rejected | suggested
    source: str = "user"  # ai_copilot | user | gap_analysis
    related_gap_id: Optional[str] = None
    related_question_id: Optional[str] = None
    created_at: str = Field(default_factory=_now_iso)


class SelectedQuestion(BaseModel):
    id: str
    question: str = Field(..., min_length=1, max_length=2000)
    rationale: str = ""
    gap_id: Optional[str] = None
    gap_title: str = ""
    reason_for_selection: str = ""
    evidence_ids: List[str] = Field(default_factory=list)
    paper_ids: List[str] = Field(default_factory=list)
    ai_assisted: bool = False
    created_at: str = Field(default_factory=_now_iso)


class CopilotMessage(BaseModel):
    role: str = "user"  # user | assistant
    content: str = ""
    created_at: str = Field(default_factory=_now_iso)


class CopilotThread(BaseModel):
    id: str
    title: str = "Research conversation"
    mode: str = "topic_evaluation"
    messages: List[CopilotMessage] = Field(default_factory=list)
    created_at: str = Field(default_factory=_now_iso)
    updated_at: str = Field(default_factory=_now_iso)


class ProjectWorkspaceData(BaseModel):
    methodology: MethodologyPlan = Field(default_factory=MethodologyPlan)
    datasets: List[DatasetCandidate] = Field(default_factory=list)
    tasks: List[WorkspaceTask] = Field(default_factory=list)
    milestones: List[WorkspaceMilestone] = Field(default_factory=list)
    decisions: List[DecisionRecord] = Field(default_factory=list)
    selected_questions: List[SelectedQuestion] = Field(default_factory=list)
    copilot_threads: List[CopilotThread] = Field(default_factory=list)


class ProjectWorkspaceUpdate(ProjectWorkspaceData):
    pass


class ProjectWorkspaceResponse(ProjectWorkspaceData):
    id: str = ""
    project_id: str
    userId: str = ""
    createdAt: str = ""
    updatedAt: str = ""
