import { ListChecks } from 'lucide-react';
import { ProjectScopePage } from '../components/ProjectScopePage';
import { PlanningPanel } from '../components/PlanningPanel';

export function PlanningPage() {
  return (
    <ProjectScopePage
      eyebrow={<><ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> Research planning</>}
      title="Research Planning"
      description="Plan tasks, milestones and deadlines, track dependencies and keep a transparent decision log. AI may suggest steps, but nothing is saved without your explicit approval."
      workspaceTab="plan"
      render={(project) => <PlanningPanel projectId={project.id} />}
    />
  );
}
