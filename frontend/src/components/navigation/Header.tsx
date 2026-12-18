import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { PrimaryNavigation } from './PrimaryNavigation';
import { MobileNavigation } from './MobileNavigation';
import { SearchPanel } from './SearchPanel';
import { UserMenu } from './UserMenu';
import { IconButton } from '../ui/IconButton';
import { Button } from '../ui/Button';
import { useAuth } from '@/context/AuthContext';

const menuSvg = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

interface HeaderProps {
  sidebarOpen: boolean;
  onToggle: () => void;
}

export function Header({ sidebarOpen, onToggle }: HeaderProps) {
  const { user, logout, isAdminOrEditor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const isLoggedIn = !!user;

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchClick = () => {
    setIsSearchOpen(true);
  };

  return (
    <>
    <header
      className="header"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 'var(--z-sticky)',
        backgroundColor: 'rgba(10, 10, 15, 0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-primary)',
      }}
    >
      <div className="header-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-4) var(--space-8)', gap: 'var(--space-2)', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div className="header-left" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', minWidth: 0, flexShrink: 1 }}>
          <IconButton
            icon={menuSvg}
            label={window.innerWidth < 1100 ? (isMobileOpen ? 'Close menu' : 'Open menu') : (sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar')}
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.innerWidth < 1100) {
                setIsMobileOpen(!isMobileOpen);
              } else {
                onToggle();
              }
            }}
            style={{ display: 'flex', alignItems: 'center' }}
          />
          <BrandLogo />
        </div>

        <PrimaryNavigation />

        <div className="header-right-actions" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSearchClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--font-weight-medium)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: '14px' }}>🔍</span>
            <span className="header-search-label">Search</span>
            <span className="header-search-shortcut" style={{ fontSize: '12px', opacity: 0.7 }}>Ctrl+K</span>
          </Button>

          {isLoggedIn ? (
            <UserMenu
              isAuthenticated={true}
              onLogin={() => {}}
              onLogout={() => {
                logout();
              }}
              onProfile={() => {}}
            />
          ) : (
            <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          )}

          {isAdminOrEditor && (
            <Link
              to="/admin"
              style={{
                marginLeft: 'var(--space-3)',
                padding: 'var(--space-2) var(--space-4)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-primary)',
                textDecoration: 'none',
                border: '1px solid var(--color-primary)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              Admin
            </Link>
          )}
        </div>
      </div>

      {/* Compact Mobile Quick-Nav Strip (< 1100px) */}
      <nav className="tr-mobile-quicknav" aria-label="Quick Mobile Navigation">
        {[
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
        ].map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: active ? 800 : 600,
                color: active ? '#fff' : 'var(--text-secondary)',
                background: active ? 'var(--color-primary)' : 'rgba(255,255,255,0.05)',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>

      {/* Sticky Mobile Bottom Thumb Bar (< 768px) */}
      <nav className="tr-mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
        {[
          { label: 'Home', icon: '🏠', to: '/' },
          { label: 'Discover', icon: '🔥', to: '/discover' },
          { label: 'Gaming', icon: '🎮', to: '/gaming' },
          { label: 'Videos', icon: '▶', to: '/videos' },
        ].map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                textDecoration: 'none',
                color: active ? 'var(--color-primary)' : 'var(--text-secondary)',
                fontSize: '10px',
                fontWeight: active ? 800 : 600,
                padding: '4px 0',
              }}
            >
              <span style={{ fontSize: '15px', lineHeight: 1 }}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '2px',
            background: 'none',
            border: 'none',
            color: isMobileOpen ? 'var(--color-primary)' : 'var(--text-secondary)',
            fontSize: '10px',
            fontWeight: 600,
            padding: '4px 0',
            cursor: 'pointer',
          }}
        >
          <span style={{ fontSize: '15px', lineHeight: 1 }}>☰</span>
          <span>Menu</span>
        </button>
      </nav>

      {isMobileOpen && <MobileNavigation isOpen={isMobileOpen} onClose={() => setIsMobileOpen(false)} />}
      {isSearchOpen && (
        <SearchPanel
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onSearch={(query) => {
            setIsSearchOpen(false);
            navigate(`/search?q=${encodeURIComponent(query)}`);
          }}
        />
      )}
    </>
  );
}

Header.displayName = 'Header';
