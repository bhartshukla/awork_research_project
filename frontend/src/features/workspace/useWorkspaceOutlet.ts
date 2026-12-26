import { useOutletContext } from 'react-router-dom';
import type { WorkspaceOutletContext } from './workspaceOutlet';

export function useWorkspaceOutlet(): WorkspaceOutletContext {
  return useOutletContext<WorkspaceOutletContext>();
}
