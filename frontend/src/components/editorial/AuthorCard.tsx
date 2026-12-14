interface AuthorCardProps {
  name: string;
  role: string;
  avatarUrl?: string;
  bio?: string;
}

export function AuthorCard({ name, role, avatarUrl, bio }: AuthorCardProps) {
  return (
    <div
      className="author-card"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-4)',
      }}
    >
      <div
        className="author-avatar"
        style={{
          width: '56px',
          height: '56px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-primary)',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
            {'👤'}
          </div>
        )}
      </div>
      <div>
        <h4
          style={{
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--text-primary)',
            margin: 0,
          }}
        >
          {name}
        </h4>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: 'var(--space-1) 0' }}>
          {role}
        </p>
        {bio && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', lineHeight: 'var(--text-sm-line-height)' }}>
            {bio}
          </p>
        )}
      </div>
    </div>
  );
}

AuthorCard.displayName = 'AuthorCard';
