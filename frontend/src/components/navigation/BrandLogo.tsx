import { Link } from 'react-router-dom';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <Link
      to="/"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        textDecoration: 'none',
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-weight-extrabold)',
        color: 'var(--text-primary)',
        letterSpacing: '-0.025em',
      }}
    >
      <img
        src="/assets/torn-ring-logo.png"
        alt="TORN RING"
        width="40"
        height="40"
        style={{ width: '2.5rem', height: '2.5rem', objectFit: 'contain' }}
        loading="eager"
      />
      <span
        className="brand-wordmark"
        style={{
          whiteSpace: 'nowrap',
          background: 'linear-gradient(90deg, var(--text-primary) 0%, var(--color-primary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        TORN RING
      </span>
    </Link>
  );
}

BrandLogo.displayName = 'BrandLogo';
