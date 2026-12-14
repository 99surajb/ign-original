import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  label: string;
  to: string;
}

const NAV_SECTIONS: Record<string, NavItem[]> = {
  Gaming: [
    { label: 'Home', to: '/' },
    { label: 'Gaming', to: '/gaming' },
    { label: 'Reviews', to: '/reviews' },
    { label: 'Guides', to: '/guides' },
  ],
  Entertainment: [
    { label: 'Anime', to: '/anime' },
    { label: 'TV', to: '/tv' },
    { label: 'Movies', to: '/movies' },
    { label: 'Comics', to: '/comics' },
  ],
  Community: [
    { label: 'Esports', to: '/esports' },
    { label: 'Tech', to: '/tech' },
    { label: 'Videos', to: '/videos' },
  ],
};

interface SidebarNavProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export function SidebarNav({ isCollapsed = false, onToggle }: SidebarNavProps) {
  const location = useLocation();

  return (
    <nav
      className="sidebar-nav"
      aria-label="Main navigation"
      style={{
        width: isCollapsed ? '72px' : '260px',
        flexShrink: 0,
        height: 'calc(100vh - var(--space-8))',
        position: 'sticky',
        top: 'var(--space-4)',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-2xl)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width var(--transition-base)',
      }}
    >
      {isCollapsed && (
        <button
          className="sidebar-hamburger"
          onClick={onToggle}
          style={{
            width: '40px',
            height: '40px',
            margin: 'var(--space-3) auto',
            background: 'transparent',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-md)',
            cursor: 'pointer',
            color: 'var(--text-primary)',
            fontSize: 'var(--text-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ≡
        </button>
      )}

      {!isCollapsed && (
        <div
          className="sidebar-brand"
          style={{
            padding: 'var(--space-6)',
            borderBottom: '1px solid var(--border-primary)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-xl)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
              }}
            >
              TORN RING
            </span>
          </Link>
        </div>
      )}

      <div style={{ padding: 'var(--space-4)', overflowY: 'auto', flex: 1, scrollbarWidth: 'none' }}>
        {Object.entries(NAV_SECTIONS).map(([sectionName, items]) => (
          <div key={sectionName} style={{ marginBottom: 'var(--space-6)' }}>
            {!isCollapsed && (
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  marginBottom: 'var(--space-3)',
                  paddingLeft: 'var(--space-3)',
                }}
              >
                {sectionName}
              </h3>
            )}
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {items.map((item) => {
                const isActive =
                  location.pathname === item.to ||
                  (item.to !== '/' && location.pathname.startsWith(item.to));
                return (
                  <li key={item.to} style={{ marginBottom: 'var(--space-1)' }}>
                    <Link
                      to={item.to}
                      className="sidebar-nav-item"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        width: '100%',
                        padding: `var(--space-2) var(--space-3)`,
                        fontFamily: 'var(--font-display)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 'var(--font-weight-medium)',
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                        textDecoration: 'none',
                        borderLeft: isActive ? '3px solid var(--color-primary)' : 'transparent',
                        backgroundColor: isActive ? 'var(--bg-tertiary)' : 'transparent',
                        borderRadius: 'var(--radius-md)',
                        transition: 'all var(--transition-fast)',
                        justifyContent: isCollapsed ? 'center' : 'flex-start',
                        gap: isCollapsed ? 0 : 'var(--space-2)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                        }
                      }}
                    >
                      {!isCollapsed && item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div style={{ marginTop: 'var(--space-8)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border-primary)' }}>
          {!isCollapsed && (
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: 'var(--color-primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                marginBottom: 'var(--space-3)',
                paddingLeft: 'var(--space-3)',
              }}
            >
              Account
            </h3>
          )}
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            <li style={{ marginBottom: 'var(--space-1)' }}>
              <Link
                to="/login"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  width: '100%',
                  padding: `var(--space-2) var(--space-3)`,
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all var(--transition-fast)',
                  justifyContent: isCollapsed ? 'center' : 'flex-start',
                  gap: isCollapsed ? 0 : 'var(--space-2)',
                }}
              >
                {!isCollapsed && 'Sign In'}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

SidebarNav.displayName = 'SidebarNav';
