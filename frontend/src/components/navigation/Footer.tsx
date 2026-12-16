import { BrandLogo } from './BrandLogo';
import { Link } from 'react-router-dom';

interface FooterProps {
  className?: string;
}

const linkStyle: React.CSSProperties = {
  color: 'var(--text-muted)',
  textDecoration: 'none',
  fontSize: 'var(--text-xs)',
};

const headingStyle: React.CSSProperties = {
  fontSize: 'var(--text-xs)',
  fontWeight: 700,
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  marginBottom: 'var(--space-3)',
};

export function Footer({ className }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={`footer ${className || ''}`}
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-primary)',
        marginTop: 'auto',
      }}
    >
      <div className="footer-container" style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-8) var(--space-4)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 'var(--space-8)' }}>
          <div className="footer-brand" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <BrandLogo />
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Independent gaming news, reviews, and guides. Built with an original editorial voice.
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
              <a href="https://discord.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>Discord</a>
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>X</a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>YouTube</a>
              <a href="https://twitch.tv" target="_blank" rel="noopener noreferrer" style={linkStyle}>Twitch</a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>Instagram</a>
              <a href="/rss.xml" target="_blank" rel="noopener noreferrer" style={linkStyle}>RSS</a>
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" style={linkStyle}>Sitemap</a>
            </div>
          </div>

          <div>
            <h4 style={headingStyle}>Sections</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><Link to="/" style={linkStyle}>Home</Link></li>
              <li><Link to="/discover" style={linkStyle}>Discover</Link></li>
              <li><Link to="/gaming" style={linkStyle}>Gaming</Link></li>
              <li><Link to="/anime" style={linkStyle}>Anime</Link></li>
              <li><Link to="/esports" style={linkStyle}>Esports</Link></li>
              <li><Link to="/tech" style={linkStyle}>Tech</Link></li>
              <li><Link to="/reviews" style={linkStyle}>Reviews</Link></li>
              <li><Link to="/videos" style={linkStyle}>Videos</Link></li>
              <li><Link to="/games" style={linkStyle}>Games</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={headingStyle}>Entertainment</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><Link to="/movies" style={linkStyle}>Movies</Link></li>
              <li><Link to="/tv" style={linkStyle}>TV</Link></li>
              <li><Link to="/comics" style={linkStyle}>Comics</Link></li>
              <li><Link to="/guides" style={linkStyle}>Guides</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={headingStyle}>Community</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><Link to="/community" style={linkStyle}>Forums</Link></li>
              <li><Link to="/esports" style={linkStyle}>Live Scores</Link></li>
              <li><a href="/rss.xml" target="_blank" rel="noopener noreferrer" style={linkStyle}>RSS Feed</a></li>
              <li><a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" style={linkStyle}>Site Map</a></li>
            </ul>
          </div>
        </div>

        <div style={{ marginTop: 'var(--space-8)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border-primary)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textAlign: 'center' }}>
          © {currentYear} TORN RING Gaming Media. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

Footer.displayName = 'Footer';
