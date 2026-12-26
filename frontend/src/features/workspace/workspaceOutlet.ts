import type { ReactNode } from 'react';

export interface WorkspaceOutletContext {
  setRightPanel: (node: ReactNode | null) => void;
}
