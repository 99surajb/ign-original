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
    { label: 'Sports', to: '/sports', icon: 'star' },
    { label: 'Tech', to: '/tech', icon: 'cpu' },
    { label: 'Videos', to: '/videos', icon: 'play' },
  ],
};

interface SidebarNavProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

const ICON_MAP: Record<string, string> = {
  home: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  game: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"/><line x1="7" y1="12" x2="11" y2="12"/><line x1="9" y1="10" x2="9" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>',
  star: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  book: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  grid: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
  anime: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M9 15c1 1 5 1 6 0"/></svg>',
  tv: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="13" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>',
  film: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>',
  comic: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  controller: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  cpu: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="20" y1="9" x2="23" y2="9"/></svg>',
  play: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
  user: '<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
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
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    />
  );
}

export function SidebarNav({ isCollapsed = false }: SidebarNavProps) {
  const location = useLocation();

  const railWidth = isCollapsed ? 68 : 220;

  return (
    <nav
      className="sidebar-nav"
      aria-label="Main navigation"
      style={{
        width: railWidth,
        flexShrink: 0,
        height: 'calc(100vh - 88px)',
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
      <div style={{ padding: isCollapsed ? '12px 8px' : 'var(--space-4)', overflowY: 'auto', flex: 1, scrollbarWidth: 'none' }}>
        {Object.entries(NAV_SECTIONS).map(([sectionName, items]) => (
          <div key={sectionName} style={{ marginBottom: isCollapsed ? '12px' : 'var(--space-6)' }}>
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
                        padding: isCollapsed ? '4px 0' : 'var(--space-2) var(--space-3)',
                        fontFamily: 'var(--font-display)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 'var(--font-weight-medium)',
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                        textDecoration: 'none',
                        borderLeft: !isCollapsed && isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
                        backgroundColor: !isCollapsed && isActive ? 'var(--bg-tertiary)' : 'transparent',
                        borderRadius: 'var(--radius-md)',
                        transition: 'all var(--transition-fast)',
                        justifyContent: isCollapsed ? 'center' : 'flex-start',
                        gap: isCollapsed ? 0 : 'var(--space-2)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive && !isCollapsed) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive && !isCollapsed) {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                        }
                      }}
                      title={isCollapsed ? item.label : undefined}
                    >
                      {isCollapsed ? (
                        <span
                          style={{
                            width: '40px',
                            height: '40px',
                            flexShrink: 0,
                            borderRadius: '10px',
                            backgroundColor: isActive ? 'rgba(191, 19, 19, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                            border: isActive ? '1px solid rgba(229, 9, 20, 0.7)' : '1px solid rgba(255, 255, 255, 0.08)',
                            color: isActive ? '#ff4d4d' : '#b4b4c4',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {renderIcon(item.icon, 20)}
                        </span>
                      ) : (
                        <>
                          <span
                            style={{
                              width: '20px',
                              flexShrink: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                            }}
                          >
                            {renderIcon(item.icon, 16)}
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
                      width: '40px',
                      height: '40px',
                      flexShrink: 0,
                      borderRadius: '10px',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#b4b4c4',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {renderIcon('user', 20)}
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
