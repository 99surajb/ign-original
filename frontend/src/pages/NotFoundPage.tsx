import { Link } from 'react-router-dom';
import { Button } from '@/components';

export default function NotFoundPage() {
  return (
    <div className="not-found-page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center' }}>
      <h1 className="not-found-title" style={{ fontSize: 'var(--text-6xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--color-primary)', lineHeight: 'var(--text-6xl-line-height)', margin: 0 }}>
        404
      </h1>
      <p className="not-found-message" style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', margin: 'var(--space-2) 0 var(--space-4)' }}>
        Page not found
      </p>
      <p className="not-found-description" style={{ fontSize: 'var(--text-base)', color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto var(--space-6)' }}>
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Button variant="primary" asChild>
        <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-inverse)' }}>
          Go to Homepage
        </Link>
      </Button>
    </div>
  );
}
