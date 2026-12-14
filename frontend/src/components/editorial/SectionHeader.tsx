interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  linkText?: string;
  linkTo?: string;
}

export function SectionHeader({ title, subtitle, linkText, linkTo }: SectionHeaderProps) {
  return (
    <div
      className="section-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-6)',
      }}
    >
      <div>
        <h2
          style={{
            fontSize: 'var(--text-2xl)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            margin: 0,
          }}
        >
          {title}
        </h2>
        {subtitle && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {linkText && linkTo && (
        <a
          href={linkTo}
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-primary)',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1)',
          }}
        >
          {linkText}
          <span style={{ fontSize: 'var(--text-xs)' }}>{'→'}</span>
        </a>
      )}
    </div>
  );
}

SectionHeader.displayName = 'SectionHeader';
