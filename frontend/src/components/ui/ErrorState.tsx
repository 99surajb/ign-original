interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <div
      className="error-state"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-16) var(--space-8)',
        textAlign: 'center',
        color: 'var(--text-muted)',
      }}
    >
      <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>{'⚠️'}</div>
      <h3 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
        {title}
      </h3>
      {description && (
        <p style={{ fontSize: 'var(--text-base)', marginBottom: 'var(--space-6)' }}>{description}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn btn-primary"
          style={{ padding: 'var(--space-3) var(--space-8)' }}
        >
          Try Again
        </button>
      )}
    </div>
  );
}

ErrorState.displayName = 'ErrorState';
