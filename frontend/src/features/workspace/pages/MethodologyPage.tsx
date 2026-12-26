import { FlaskConical } from 'lucide-react';
import { ProjectScopePage } from '../components/ProjectScopePage';
import { MethodologyPanel } from '../components/MethodologyPanel';

export function MethodologyPage() {
  return (
    <ProjectScopePage
      eyebrow={<><FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Methodology design</>}
      title="Methodology Assistant"
      description="Design a feasible methodology that fits your question and saved evidence. Plans are persisted in the project workspace; optional AI advice never edits or saves your plan."
      workspaceTab="methodology"
      render={(project) => <MethodologyPanel projectId={project.id} />}
    />
  );
}
