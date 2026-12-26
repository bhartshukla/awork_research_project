import { MessageCircleQuestion } from 'lucide-react';
import { ProjectScopePage } from '../components/ProjectScopePage';
import { QuestionsPanel } from '../components/QuestionsPanel';

export function QuestionsPage() {
  return (
    <ProjectScopePage
      eyebrow={<><MessageCircleQuestion className="h-3.5 w-3.5" aria-hidden="true" /> Evidence-linked questions</>}
      title="Research Question Builder"
      description="Review gap-analysis question suggestions against their evidence, record why you select one, and keep your approved questions with the project."
      workspaceTab="questions"
      render={(project) => <QuestionsPanel projectId={project.id} />}
    />
  );
}
