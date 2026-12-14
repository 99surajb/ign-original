import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Gaming', to: '/gaming' },
  { label: 'Anime', to: '/anime' },
  { label: 'Esports', to: '/esports' },
  { label: 'Tech', to: '/tech' },
  { label: 'Reviews', to: '/reviews' },
  { label: 'Videos', to: '/videos' },
];

interface HeaderProps {
  sidebarOpen: boolean;
  onToggle: () => void;
}

export default function Header({ sidebarOpen, onToggle }: HeaderProps) {
  const location = useLocation();
  const [theme, setTheme] = React.useState<'light' | 'dark'>('dark');

  React.useEffect(() => {
    const stored = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (stored) {
      setTheme(stored);
      document.documentElement.setAttribute('data-theme', stored);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <header className="header">
      <div className="header-container" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', width: '100%', maxWidth: 'var(--container-xl)', margin: '0 auto', padding: '0 var(--space-4)' }}>
        <button
          className="hamburger"
          onClick={onToggle}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-primary)',
            fontSize: 'var(--text-xl)',
            cursor: 'pointer',
            padding: 'var(--space-1)',
          }}
        >
          ≡
        </button>
        <Link to="/" className="logo" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, whiteSpace: 'nowrap' }}>
          IGN<span className="logo-accent">India</span> Original
        </Link>
        <nav className="nav" style={{ flex: 1 }}>
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${location.pathname === item.to ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <button className="search-button" aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </button>
          <button className="auth-button">Login</button>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-lg)',
              cursor: 'pointer',
              marginLeft: 'var(--space-2)',
            }}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    </header>
  );
}
