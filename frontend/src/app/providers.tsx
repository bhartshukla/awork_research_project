import type { ReactNode } from 'react';
import { ErrorBoundary } from '../components/feedback/States';

export function AppProviders({ children }: { children: ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
