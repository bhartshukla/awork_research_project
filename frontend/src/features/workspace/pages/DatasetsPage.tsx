import { Database } from 'lucide-react';
import { ProjectScopePage } from '../components/ProjectScopePage';
import { DatasetsPanel } from '../components/DatasetsPanel';

export function DatasetsPage() {
  return (
    <ProjectScopePage
      eyebrow={<><Database className="h-3.5 w-3.5" aria-hidden="true" /> Dataset discovery</>}
      title="Dataset Discovery"
      description="Track dataset candidates with access requirements, licensing and suitability alongside dataset names observed in your project's retrieved corpus. Nothing about availability is assumed without your verification."
      workspaceTab="datasets"
      render={(project) => <DatasetsPanel projectId={project.id} />}
    />
  );
}
