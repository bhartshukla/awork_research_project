import { History } from 'lucide-react';
import { ProjectScopePage } from '../components/ProjectScopePage';
import { CopilotPanel } from '../components/CopilotPanel';

export function CopilotPage() {
  return (
    <ProjectScopePage
      eyebrow={<><History className="h-3.5 w-3.5" aria-hidden="true" /> Project-aware decision support</>}
      title="AI Research Copilot"
      description="Optional local-AI decision support grounded only in your saved project evidence. Every output is labelled an AI suggestion, never evidence, and never changes your project without explicit action."
      workspaceTab="copilot"
      render={(project) => <CopilotPanel projectId={project.id} />}
    />
  );
}
