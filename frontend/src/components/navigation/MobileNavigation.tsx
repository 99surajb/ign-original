import { BrandLogo } from './BrandLogo';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNavigation({ isOpen, onClose }: MobileNavigationProps) {
  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Discover', to: '/discover' },
    { label: 'Gaming', to: '/gaming' },
    { label: 'Anime', to: '/anime' },
    { label: 'Esports', to: '/esports' },
    { label: 'Tech', to: '/tech' },
    { label: 'Reviews', to: '/reviews' },
    { label: 'Videos', to: '/videos' },
  ];

  return (
    <div
      className="mobile-navigation"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-primary)',
        zIndex: 'var(--z-mobile-nav)',
        transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform var(--transition-slow) ease-in-out',
        width: '280px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ padding: 'var(--space-6)', borderBottom: '1px solid var(--border-primary)' }}>
        <BrandLogo className="mobile-logo" />
      </div>
      <nav style={{ padding: 'var(--space-6)', flex: 1, overflowY: 'auto' }}>
        {navItems.map((item) => (
          <a
            key={item.to}
            href={item.to}
            onClick={onClose}
            style={{
              display: 'block',
              padding: 'var(--space-4)',
              fontSize: 'var(--text-lg)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--space-2)',
              transition: 'background-color var(--transition-fast)',
            }}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

MobileNavigation.displayName = 'MobileNavigation';
