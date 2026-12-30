import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  region?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Unhandled application error', error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.region) return <section className="operation-error" role="alert">
        <p>{this.props.region} could not be displayed. Try loading it again.</p>
        <button type="button" className="btn-secondary" onClick={() => this.setState({ hasError: false })}>Retry</button>
      </section>;
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
          <div className="panel max-w-lg p-6">
            <p className="eyebrow">Unexpected error</p>
            <h1 className="mt-2 text-2xl font-bold text-ink">
              This screen could not be displayed
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              Your saved research sessions remain in browser storage. Reload the
              application or return to the home page to continue.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-primary"
                onClick={() => window.location.reload()}
              >
                Reload application
              </button>
              <a href="/" className="btn-secondary">
                Return home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
