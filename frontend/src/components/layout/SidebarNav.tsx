import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  label: string;
  to: string;
  icon?: string;
}

const NAV_SECTIONS: Record<string, NavItem[]> = {
  Gaming: [
    { label: 'Home', to: '/', icon: 'H' },
    { label: 'Gaming', to: '/gaming', icon: 'G' },
    { label: 'Reviews', to: '/reviews', icon: 'R' },
    { label: 'Guides', to: '/guides', icon: 'G' },
    { label: 'Games', to: '/games', icon: 'G' },
  ],
  Entertainment: [
    { label: 'Anime', to: '/anime', icon: 'A' },
    { label: 'TV', to: '/tv', icon: 'T' },
    { label: 'Movies', to: '/movies', icon: 'M' },
    { label: 'Comics', to: '/comics', icon: 'C' },
  ],
  Community: [
    { label: 'Esports', to: '/esports', icon: 'E' },
    { label: 'Tech', to: '/tech', icon: 'T' },
    { label: 'Videos', to: '/videos', icon: 'V' },
  ],
};

interface SidebarNavProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export function SidebarNav({ isCollapsed = false, onToggle }: SidebarNavProps) {
  const location = useLocation();

  const railWidth = isCollapsed ? 68 : 220;

  return (
    <nav
      className="sidebar-nav"
      aria-label="Main navigation"
      style={{
        width: railWidth,
        flexShrink: 0,
        height: 'calc(100vh - var(--space-8))',
        position: 'sticky',
        top: '72px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-2xl)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s ease',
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
                      title={isCollapsed ? item.label : undefined}
                    >
                      {isCollapsed ? (
                        <span
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '10px',
                            fontWeight: 'var(--font-weight-bold)',
                          }}
                        >
                          {item.icon || item.label.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <>
                          <span
                            style={{
                              width: '20px',
                              flexShrink: 0,
                              fontWeight: 'var(--font-weight-bold)',
                              color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                            }}
                          >
                            {item.icon || item.label.charAt(0).toUpperCase()}
                          </span>
                          {item.label}
                        </>
                      )}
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
                title={isCollapsed ? 'Sign In' : undefined}
              >
                {isCollapsed ? (
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-primary)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '10px',
                      fontWeight: 'var(--font-weight-bold)',
                    }}
                  >
                    S
                  </span>
                ) : (
                  'Sign In'
                )}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

SidebarNav.displayName = 'SidebarNav';
