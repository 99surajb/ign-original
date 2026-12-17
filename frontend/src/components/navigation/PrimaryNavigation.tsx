import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  label: string;
  to: string;
}

interface PrimaryNavigationProps {
  items?: NavItem[];
}

export function PrimaryNavigation({ items }: PrimaryNavigationProps) {
  const location = useLocation();
  const navItems = items || [
    { label: 'Home', to: '/' },
    { label: 'Discover', to: '/discover' },
    { label: 'Gaming', to: '/gaming' },
    { label: 'Anime', to: '/anime' },
    { label: 'Esports', to: '/esports' },
    { label: 'Sports', to: '/sports' },
    { label: 'Tech', to: '/tech' },
    { label: 'Reviews', to: '/reviews' },
    { label: 'Videos', to: '/videos' },
    { label: 'Games', to: '/games' },
  ];

  return (
    <nav
      className="primary-navigation"
      aria-label="Main navigation"
      style={{
        display: 'flex',
        gap: 'var(--space-4)',
      }}
    >
      {navItems.map((item) => {
        const isActive = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
        return (
          <Link
            key={item.to}
            to={item.to}
            className="nav-link"
            aria-current={isActive ? 'page' : undefined}
            style={{
              fontSize: 'var(--text-base)',
              fontWeight: 'var(--font-weight-medium)',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              textDecoration: 'none',
              padding: 'var(--space-2) 0',
              borderBottom: isActive ? '2px solid var(--color-primary)' : 'transparent',
              transition: 'color var(--transition-fast), border-color var(--transition-fast)',
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

PrimaryNavigation.displayName = 'PrimaryNavigation';
