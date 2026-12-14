interface CategoryHeaderProps {
  name: string;
  description?: string;
  itemCount?: number;
}

export function CategoryHeader({ name, description, itemCount }: CategoryHeaderProps) {
  return (
    <div
      className="category-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-8)',
      }}
    >
      <div>
        <h1
          style={{
            fontSize: 'var(--text-4xl)',
            fontWeight: 'var(--font-weight-extrabold)',
            color: 'var(--text-primary)',
            margin: 0,
            letterSpacing: '-0.02em',
          }}
        >
          {name}
        </h1>
        {description && (
          <p style={{ fontSize: 'var(--text-lg)', color: 'var(--text-secondary)', marginTop: 'var(--space-3)' }}>
            {description}
          </p>
        )}
      </div>
      {itemCount !== undefined && (
        <div
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            padding: 'var(--space-2) var(--space-4)',
            borderRadius: 'var(--radius-full)',
          }}
        >
          {itemCount} articles
        </div>
      )}
    </div>
  );
}

CategoryHeader.displayName = 'CategoryHeader';
