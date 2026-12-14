/**
 * Simple ErrorBoundary — catches React errors in child sections so one
 * broken component never blanks the whole page.
 */
import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div
            style={{
              padding: 'var(--space-8)',
              border: '2px solid var(--color-primary)',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--color-primary)',
              fontFamily: 'var(--font-display)',
              fontWeight: 'var(--font-weight-bold)',
              textAlign: 'center',
              marginBottom: 'var(--space-8)',
            }}
          >
            Section temporarily unavailable.
          </div>
        )
      );
    }
    return this.props.children;
  }
}
