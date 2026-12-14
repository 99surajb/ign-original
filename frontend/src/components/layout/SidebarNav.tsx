import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  label: string;
  to: string;
  icon?: string;
}

const NAV_SECTIONS: Record<string, NavItem[]> = {
  Gaming: [
    { label: 'Home', to: '/', icon: 'home' },
    { label: 'Gaming', to: '/gaming', icon: 'game' },
    { label: 'Reviews', to: '/reviews', icon: 'star' },
    { label: 'Guides', to: '/guides', icon: 'book' },
    { label: 'Games', to: '/games', icon: 'grid' },
  ],
  Entertainment: [
    { label: 'Anime', to: '/anime', icon: 'anime' },
    { label: 'TV', to: '/tv', icon: 'tv' },
    { label: 'Movies', to: '/movies', icon: 'film' },
    { label: 'Comics', to: '/comics', icon: 'comic' },
  ],
  Community: [
    { label: 'Esports', to: '/esports', icon: 'controller' },
    { label: 'Tech', to: '/tech', icon: 'cpu' },
    { label: 'Videos', to: '/videos', icon: 'play' },
  ],
};

interface SidebarNavProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

const ICON_MAP: Record<string, string> = {
  home: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  game: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="5" width="16" height="14" rx="2" ry="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4"/></svg>',
  star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 16L12 13l-2.18 3L6 16l5-4.87L9.1 9.27z"/></svg>',
  book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/></svg>',
  grid: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1" ry="1"/><rect x="14" y="3" width="7" height="7" rx="1" ry="1"/><rect x="14" y="14" width="7" height="7" rx="1" ry="1"/><rect x="3" y="14" width="7" height="7" rx="1" ry="1"/></svg>',
  anime: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"/><path d="M8.21 13.82A7 7 0 0 1 20 13c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-1.6.49-3.07 1.21-4.18z"/></svg>',
  tv: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="13" rx="2" ry="2"/><line x1="12" y1="17" x2="12.01" y2="17"/><polyline points="2 22 12 17 22 22"/></svg>',
  film: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>',
  comic: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/></svg>',
  controller: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2a4 4 0 0 1 4 4v1c0 3-3 3-3 3H9c0-3-3-3-3-3V5c0-2 2-4 4-4z"/><path d="M8 13a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><circle cx="17" cy="9" r="2"/><circle cx="17" cy="16" r="2"/></svg>',
  cpu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6" rx="1" ry="1"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="1" y1="15" x2="4" y2="15"/><line x1="20" y1="15" x2="23" y2="15"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
};

function renderIcon(iconKey: string | undefined, size: number): React.ReactNode {
  if (!iconKey) return null;
  const svg = ICON_MAP[iconKey];
  if (!svg) return null;
  return (
    <span
      dangerouslySetInnerHTML={{ __html: svg }}
      style={{
        width: size,
        height: size,
        display: 'inline-block',
      }}
    />
  );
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
                          {renderIcon(item.icon, 10)}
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
                            {renderIcon(item.icon, 12)}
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
