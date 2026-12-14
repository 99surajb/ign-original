import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { api } from '@/lib/api';
import { LoadingSpinner, EmptyState, ErrorState } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface HomePageData {
  featured: any | null;
  latestNews: any[];
  reviews: any[];
  trailers: any[];
  popularStories: any[];
  topStories: any[];
  upcomingGames: any[];
}

export default function HomePage({ sidebarOpen }: { sidebarOpen?: boolean }) {
  // All hooks must be declared at the top, before any early returns
  const [data, setData] = useState<HomePageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const [homepageRes] = await Promise.allSettled([api.getHomepage()]);

        let homepageData: HomePageData = {
          featured: null,
          latestNews: [],
          reviews: [],
          trailers: [],
          popularStories: [],
          topStories: [],
          upcomingGames: [],
        };

        if (homepageRes.status === 'fulfilled') {
          homepageData = {
            ...(homepageRes.value as HomePageData),
          };
        }

        if (!Array.isArray(homepageData.latestNews)) homepageData.latestNews = [];
        if (!Array.isArray(homepageData.reviews)) homepageData.reviews = [];
        if (!Array.isArray(homepageData.trailers)) homepageData.trailers = [];
        if (!Array.isArray(homepageData.popularStories)) homepageData.popularStories = [];
        if (!Array.isArray(homepageData.topStories)) homepageData.topStories = [];
        if (!Array.isArray(homepageData.upcomingGames)) homepageData.upcomingGames = [];
        if (!Array.isArray(homepageData.featured)) homepageData.featured = null;

        if (mounted) {
          setData(homepageData);
          setError(null);
          // Initialize active video with first trailer
          const trailersList = Array.isArray(homepageData.trailers) ? homepageData.trailers : [];
          if (trailersList.length > 0) {
            const firstTrailer = trailersList[0];
            setActiveVideo({
              videoId: firstTrailer.videoId || firstTrailer.slug?.replace('youtube-', '') || '',
              title: firstTrailer.title,
            });
          }
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Failed to load homepage');
          setData(null);
        }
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
      <AppShell sidebarOpen={sidebarOpen !== false}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell sidebarOpen={sidebarOpen !== false}>
        <ErrorState title="Error loading homepage" description={error} />
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell sidebarOpen={sidebarOpen !== false}>
        <EmptyState title="No content" description="Nothing to display." />
      </AppShell>
    );
  }

  const { featured, latestNews, reviews, trailers, topStories, upcomingGames } = data;

  // Defensive fallbacks so no section ever renders empty
  const featuredItem = Array.isArray(featured) && featured.length > 0 ? featured[0] : null;
  const topStoriesList = Array.isArray(topStories) && topStories.length > 0 ? topStories : (Array.isArray(data.popularStories) ? data.popularStories : []);
  const reviewsList = Array.isArray(reviews) ? reviews : [];
  const upcomingGamesList = Array.isArray(upcomingGames) ? upcomingGames : [];
  const latestNewsList = Array.isArray(latestNews) ? latestNews : [];
  const trailersList = Array.isArray(trailers) ? trailers : [];

  return (
    <AppShell sidebarOpen={sidebarOpen !== false}>
      {/* Section 1: Featured Hero Banner (.tr-hero-banner, 380px) */}
      {featuredItem && (
        <div
          className="tr-hero-banner"
          style={{ width: '100%', height: 380, maxHeight: 380, borderRadius: 10, overflow: 'hidden', marginBottom: 18 }}
        >
          {featuredItem.imageUrl ? (
            <img
              src={featuredItem.imageUrl}
              alt={featuredItem.title}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
            />
          ) : (
            <img
              src={FALLBACK_IMAGE}
              alt={featuredItem.title}
              loading="eager"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="hero-overlay">
            {featuredItem.category && (
              <span className="hero-category">{featuredItem.category}</span>
            )}
            <h1 className="hero-headline">{featuredItem.title || 'Featured Story'}</h1>
          </div>
        </div>
      )}

      {/* Section 2: 4-Card Hero Strip (.tr-grid-4, gap 16px) */}
      <div className="tr-grid-4">
        {Array.isArray(upcomingGamesList) && upcomingGamesList.slice(0, 4).map((game, i) => (
          <article key={`hero-game-${i}`} style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
              {game.coverImageUrl ? (
                <img
                  src={game.coverImageUrl}
                  alt={game.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                />
              ) : (
                <img
                  src={FALLBACK_IMAGE}
                  alt={game.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
            <div style={{ padding: '12px' }}>
              {game.genres?.slice(0, 1) && (
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                  {game.genres[0]}
                </span>
              )}
              <Link to={`/games/${game.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {game.title}
              </Link>
            </div>
          </article>
        ))}
        {Array.isArray(upcomingGamesList) && upcomingGamesList.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-6)' }}>No upcoming games.</div>}
      </div>

      {/* Section 3: Top Stories (.tr-grid-4) */}
      {topStoriesList.length > 0 && (
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 'var(--space-6)', textTransform: 'uppercase' }}>Top Stories</h2>
        <div className="tr-grid-4">
          {topStoriesList.slice(0, 4).map((item, i) => (
            <article key={`top-story-${i}`} style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                  />
                ) : (
                  <img
                    src={FALLBACK_IMAGE}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div style={{ padding: '12px' }}>
                {item.category && (
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                    {typeof item.category === 'string' ? item.category : item.category?.name}
                  </span>
                )}
                <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.title}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
      )}

      {/* Section 4: Reviews (.tr-grid-4) */}
      {reviewsList.length > 0 && (
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 'var(--space-6)', textTransform: 'uppercase' }}>Reviews</h2>
        <div className="tr-grid-4">
          {reviewsList.slice(0, 4).map((review, i) => (
            <article key={`review-${i}`} style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                {review.imageUrl ? (
                  <img
                    src={review.imageUrl}
                    alt={review.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                  />
                ) : (
                  <img
                    src={FALLBACK_IMAGE}
                    alt={review.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                )}
                {review.readingTimeMin && (
                  <div style={{ position: 'absolute', bottom: '8px', right: '8px', zIndex: 10 }}>
                    <span style={{ backgroundColor: 'var(--color-primary)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '4px 8px', borderRadius: '6px' }}>
                      {Math.min(review.readingTimeMin * 10, 100)} / 10
                    </span>
                  </div>
                )}
              </div>
              <div style={{ padding: '12px' }}>
                {review.category && (
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                    {typeof review.category === 'string' ? review.category : review.category?.name}
                  </span>
                )}
                <Link to={`/reviews/${review.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {review.title}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
      )}

      {/* Section 5: TRAILERS & IGN VIDEO */}
      {trailersList.length > 0 && (
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Trailers & IGN Video</h2>
        </div>

        {/* Featured Video / Podcast player strip */}
        {activeVideo !== null && (
          <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
            <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', backgroundColor: '#000000' }}>
              {activeVideo !== null ? (
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideo.videoId}?autoplay=1`}
                  title={activeVideo.title}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  No video available
                </div>
              )}
            </div>
            <div style={{ padding: 'var(--space-4)' }}>
              {activeVideo !== null && (
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-bold)' }}>
                  {activeVideo.title}
                </h3>
              )}
            </div>
          </div>
        )}

        {/* 4-column grid of clickable trailer cards */}
        <div className="tr-grid-4">
          {trailersList.slice(0, 4).map((video: any, i) => {
            const videoId = video.videoId || video.slug?.replace('youtube-', '') || '';
            return (
              <article
                key={`trailer-${i}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                }}
                onClick={() => {
                  setActiveVideo({ videoId, title: video.title });
                  setModalOpen(true);
                }}
              >
                <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                  {video.posterImageUrl ? (
                    <img
                      src={video.posterImageUrl}
                      alt={video.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                    />
                  ) : (
                    <img
                      src={FALLBACK_IMAGE}
                      alt={video.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div style={{ position: 'absolute', bottom: '8px', right: '8px', backgroundColor: 'rgba(10,10,15,0.85)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-primary)' }}>
                    {video.durationSec ? `${Math.floor(video.durationSec / 60)}:${(video.durationSec % 60).toString().padStart(2, '0')}` : ''}
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      left: '8px',
                      backgroundColor: 'var(--color-primary)',
                      color: '#ffffff',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 'var(--font-weight-bold)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    PLAY
                  </div>
                </div>
                <div style={{ padding: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {video.title}
                  </h4>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      )}

      {/* Section 6: Upcoming Games (.tr-grid-5, IGDB covers) */}
      {upcomingGamesList.length > 0 && (
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 'var(--space-6)', textTransform: 'uppercase' }}>Upcoming Games</h2>
        <div className="tr-grid-5">
          {upcomingGamesList.slice(0, 5).map((game, i) => (
            <article key={`upcoming-game-${i}`} style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '133.33%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                {game.coverImageUrl ? (
                  <img
                    src={game.coverImageUrl}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                  />
                ) : (
                  <img
                    src={FALLBACK_IMAGE}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                )}
                {game.releaseDate && (
                  <div style={{ position: 'absolute', top: '8px', right: '8px', backgroundColor: 'var(--color-primary)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                    {new Date(game.releaseDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </div>
                )}
                {game.rating && (
                  <div style={{ position: 'absolute', bottom: '8px', left: '8px', backgroundColor: 'rgba(10,10,15,0.85)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                    {Math.round(game.rating)} / 100
                  </div>
                )}
              </div>
              <div style={{ padding: '8px' }}>
                <Link to={`/games/${game.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {game.title}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
      )}

      {/* Section 7: LATEST NEWS (.tr-news-row horizontal rows) */}
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Latest News</h2>
          <button onClick={() => {}} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontFamily: 'var(--font-display)', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Load More
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.isArray(latestNewsList) && latestNewsList.slice(0, 8).map((item, i) => (
            <article key={`news-row-${i}`} className="tr-news-row" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', overflow: 'hidden', height: 'auto', maxHeight: '160px' }}>
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="tr-news-thumb"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                />
              ) : (
                <img
                  src={FALLBACK_IMAGE}
                  alt={item.title}
                  className="tr-news-thumb"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="tr-news-body" style={{ padding: 'var(--space-2)', display: 'flex', flexDirection: 'column' }}>
                {item.category && (
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                    {typeof item.category === 'string' ? item.category : item.category?.name}
                  </span>
                )}
                <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-base-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.title}
                </Link>
                <div style={{ display: 'flex', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
                  {item.author?.displayName && <span>{item.author.displayName}</span>}
                  {item.author?.displayName && <span>•</span>}
                  <span>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span>
                </div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 'var(--text-sm-line-height)', margin: 0, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.excerpt || ''}
                </p>
              </div>
            </article>
          ))}
          {Array.isArray(latestNewsList) && latestNewsList.slice(8).map((item, i) => (
            <article key={`news-row-remaining-${i}`} className="tr-news-row" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', overflow: 'hidden', height: 'auto', maxHeight: '160px' }}>
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="tr-news-thumb"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
                />
              ) : (
                <img
                  src={FALLBACK_IMAGE}
                  alt={item.title}
                  className="tr-news-thumb"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="tr-news-body" style={{ padding: 'var(--space-2)', display: 'flex', flexDirection: 'column' }}>
                {item.category && (
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                    {typeof item.category === 'string' ? item.category : item.category?.name}
                  </span>
                )}
                <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-base-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.title}
                </Link>
                <div style={{ display: 'flex', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
                  {item.author?.displayName && <span>{item.author.displayName}</span>}
                  {item.author?.displayName && <span>•</span>}
                  <span>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span>
                </div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 'var(--text-sm-line-height)', margin: 0, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.excerpt || ''}
                </p>
              </div>
            </article>
          ))}
          {Array.isArray(latestNewsList) && latestNewsList.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-6)' }}>No news.</div>}
        </div>
      </div>

      {modalOpen && activeVideo && (
        <VideoModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          videoId={activeVideo.videoId}
          title={activeVideo.title}
        />
      )}
    </AppShell>
  );
}
