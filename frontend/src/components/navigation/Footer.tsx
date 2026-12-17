import { useState } from 'react';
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
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setStatus('submitting');
    setFeedback('');
    try {
      const res = await fetch('/api/v1/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Subscription failed');
      localStorage.setItem('tr_newsletter_email', trimmed);
      setEmail('');
      setStatus('success');
      setFeedback(data?.message || 'Subscribed to TORN RING daily briefing!');
    } catch (err: any) {
      setStatus('error');
      setFeedback(err?.message || 'Could not subscribe. Please try again.');
    }
  };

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
        {/* Global Subscribe Banner on Every Route */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(229,9,20,0.12) 0%, var(--bg-surface) 100%)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-xl)',
            padding: 'var(--space-5)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
            marginBottom: 'var(--space-8)',
          }}
        >
          <div style={{ minWidth: '220px', flex: '1 1 260px' }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
              NEVER MISS A BEAT • JOIN THE TORN RING BRIEFING
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px' }}>
              Daily AI-curated gaming, movies, anime, tech, sports &amp; space dispatches.
            </div>
          </div>

          <form
            onSubmit={handleSubscribe}
            style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              style={{
                padding: '9px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-primary)',
                background: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-xs)',
                minWidth: '200px',
                flex: '1 1 200px',
              }}
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              style={{
                padding: '9px 18px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'var(--color-primary)',
                color: '#fff',
                fontSize: 'var(--text-xs)',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {status === 'submitting' ? 'Subscribing...' : 'Subscribe Now'}
            </button>
          </form>

          {feedback && (
            <div
              style={{
                width: '100%',
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: status === 'error' ? '#ef4444' : '#22c55e',
              }}
            >
              {feedback}
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-8)' }}>
          <div className="footer-brand" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <BrandLogo />
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Independent gaming, entertainment, tech &amp; global intelligence. Built with an original editorial voice.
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
              <li><Link to="/sports" style={linkStyle}>Sports</Link></li>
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
          © {currentYear} TORN RING Media. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

Footer.displayName = 'Footer';
