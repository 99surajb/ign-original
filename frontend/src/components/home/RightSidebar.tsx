import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { ScoreHexagon } from '@/components/ui/ScoreHexagon';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface RightSidebarProps {}

export function RightSidebar(_props: RightSidebarProps) {
  const [popularStories, setPopularStories] = useState<any[]>([]);
  const [upcomingGames, setUpcomingGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        const [storiesRes, gamesRes] = await Promise.all([
          api.getPopularStories(),
          api.getUpcomingGames(),
        ]);
        if (mounted) {
          setPopularStories(storiesRes.data);
          setUpcomingGames(gamesRes.data);
        }
      } catch {
        // Silently fail — sidebar is non-critical
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <aside
        className="right-sidebar"
        style={{
          width: '300px',
          flexShrink: 0,
          position: 'sticky',
          top: 'var(--space-4)',
          maxHeight: 'calc(100vh - var(--space-8))',
          overflowY: 'auto',
        }}
      >
        <div className="sidebar-skeleton" style={{ height: '400px' }} />
      </aside>
    );
  }

  return (
    <aside
      className="right-sidebar"
      style={{
        width: '300px',
        flexShrink: 0,
        position: 'sticky',
        top: 'var(--space-4)',
        maxHeight: 'calc(100vh - var(--space-8))',
        overflowY: 'auto',
      }}
    >
      <div className="sidebar-section" style={{ marginBottom: 'var(--space-8)' }}>
        <h3
          className="sidebar-section-title"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-extrabold)',
            color: 'var(--color-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            marginBottom: 'var(--space-4)',
          }}
        >
          Popular Stories
        </h3>
        <div
          className="popular-stories-list"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
        >
          {popularStories.slice(0, 5).map((story, index) => (
            <div
              key={`popular-story-${index}`}
              className="popular-story-item"
              style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}
            >
              <span
                className="popular-rank"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-lg)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--text-muted)',
                  minWidth: '2rem',
                }}
              >
                0{index + 1}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--color-primary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: 'var(--space-1)',
                  }}
                >
                  {story.type?.toUpperCase() || 'FEATURED'}
                </div>
                <Link
                  to={`/articles/${story.slug}`}
                  style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    marginBottom: 'var(--space-1)',
                    lineHeight: 'var(--text-sm-line-height)',
                  }}
                >
                  {story.title}
                </Link>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {new Date(story.publishedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-section">
        <h3
          className="sidebar-section-title"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-extrabold)',
            color: 'var(--color-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            marginBottom: 'var(--space-4)',
          }}
        >
          Upcoming Games
        </h3>
        <div
          className="upcoming-games-list"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
        >
          {upcomingGames.slice(0, 5).map((game, index) => (
            <div
              key={`upcoming-game-${game.slug || index}`}
              className="upcoming-game-item"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '140px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  marginBottom: 'var(--space-2)',
                }}
              >
                {game.coverImageUrl ? (
                  <img
                    src={game.coverImageUrl}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                    }}
                  />
                ) : (
                  <img
                    src={FALLBACK_IMAGE}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                  />
                )}
                {game.rating && (
                  <div
                    className="sidebar-score-badge"
                    style={{
                      position: 'absolute',
                      bottom: 'var(--space-1)',
                      right: 'var(--space-1)',
                      zIndex: 10,
                    }}
                  >
                    <ScoreHexagon score={Math.round(game.rating)} size="sm" />
                  </div>
                )}
              </div>
              <Link
                to={`/games/${game.slug}`}
                style={{
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                  lineHeight: 'var(--text-sm-line-height)',
                  marginBottom: 'var(--space-1)',
                }}
              >
                {game.title}
              </Link>
              <div
                style={{
                  display: 'flex',
                  gap: 'var(--space-2)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-muted)',
                  alignItems: 'center',
                }}
              >
                {game.releaseDate ? (
                  <>
                    <span>
                      {new Date(game.releaseDate).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span>•</span>
                  </>
                ) : null}
                {game.platforms?.slice(0, 2).join(', ') || 'TBA'}
              </div>
            </div>
          ))}
          {upcomingGames.length === 0 && (
            <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
              No upcoming games scheduled.
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

RightSidebar.displayName = 'RightSidebar';
