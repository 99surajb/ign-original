import { Link, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

const MOBILE_GROUPS = [
  {
    heading: 'GAMING',
    items: [
      { label: 'Home', to: '/' },
      { label: 'Discover', to: '/discover' },
      { label: 'Gaming', to: '/gaming' },
      { label: 'Reviews', to: '/reviews' },
      { label: 'Guides', to: '/guides' },
      { label: 'Games Storefront', to: '/games' },
    ],
  },
  {
    heading: 'ENTERTAINMENT',
    items: [
      { label: 'Anime', to: '/anime' },
      { label: 'TV', to: '/tv' },
      { label: 'Movies', to: '/movies' },
      { label: 'Comics', to: '/comics' },
    ],
  },
  {
    heading: 'COMMUNITY',
    items: [
      { label: 'Esports', to: '/esports' },
      { label: 'Sports', to: '/sports' },
      { label: 'Tech, AI & Space', to: '/tech' },
      { label: 'Videos', to: '/videos' },
    ],
  },
];

export function MobileNavigation({ isOpen, onClose }: MobileNavigationProps) {
  const location = useLocation();
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Drawer */}
      <div
        className="mobile-navigation"
        role="dialog"
        aria-label="Mobile Navigation"
        style={{
          position: 'relative',
          zIndex: 1,
          width: 'min(290px, 84vw)',
          height: '100dvh',
          backgroundColor: '#0e1017',
          borderRight: '1px solid var(--border-primary)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '12px 0 32px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <BrandLogo className="mobile-logo" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--border-primary)',
              borderRadius: '8px',
              color: '#fff',
              width: '34px',
              height: '34px',
              fontSize: '16px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        <nav style={{ padding: '12px 14px 28px', flex: 1, overflowY: 'auto' }}>
          {MOBILE_GROUPS.map((group) => (
            <div key={group.heading} style={{ marginBottom: '18px' }}>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 900,
                  color: 'var(--color-primary)',
                  letterSpacing: '0.08em',
                  padding: '0 10px 6px',
                }}
              >
                {group.heading}
              </div>
              {group.items.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    style={{
                      display: 'block',
                      padding: '10px 12px',
                      fontSize: '14px',
                      fontWeight: active ? 800 : 600,
                      color: active ? '#fff' : 'var(--text-secondary)',
                      backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                      textDecoration: 'none',
                      borderRadius: '10px',
                      marginBottom: '4px',
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}

MobileNavigation.displayName = 'MobileNavigation';
