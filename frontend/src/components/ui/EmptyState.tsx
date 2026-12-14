interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div
      className="empty-state"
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
      <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>{'📭'}</div>
      <h3 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
        {title}
      </h3>
      {description && (
        <p style={{ fontSize: 'var(--text-base)', marginBottom: 'var(--space-6)' }}>{description}</p>
      )}
      {action && (
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>{action}</div>
      )}
    </div>
  );
}

EmptyState.displayName = 'EmptyState';
