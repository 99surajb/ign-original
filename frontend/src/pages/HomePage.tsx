import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

import { AppShell } from '@/components/layout/AppShell';
import { TopTrendingBar } from '@/components/layout/TopTrendingBar';
import { api } from '@/lib/api';
import { LoadingSpinner, EmptyState, ErrorState } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';
import { DiscoverCard } from '@/components/discover/DiscoverCard';

const FALLBACK_IMAGES = [
  '/scraped-images/img_01.jpg',
  '/scraped-images/img_02.jpg',
  '/scraped-images/img_03.jpg',
  '/scraped-images/img_04.jpg',
  '/scraped-images/img_06.jpg',
  '/scraped-images/img_07.jpg',
  '/scraped-images/img_08.jpg',
  '/scraped-images/img_09.jpg',
];

function fallbackImage(index: number): string {
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
}

// Get the best available image URL from an item, checking all image keys
function getBestImage(item: any): string | undefined {
  return item?.imageUrl || item?.coverImageUrl || item?.thumbnail || undefined;
}

// Convert RAWG 5-point rating to 100-point scale for consistent display
function convertRating(rating: number | undefined): string | null {
  if (!rating) return null;
  const hundredPoint = Math.round((rating / 5) * 100);
  return `${hundredPoint}`;
}

interface HomePageData {
  featured: any | null;
  latestNews: any[];
  reviews: any[];
  trailers: any[];
  popularStories: any[];
  topStories: any[];
  upcomingGames: any[];
  popularGames: any[];
  mostAnticipated: any[];
  criticReviews: any[];
}

export default function HomePage({ sidebarOpen, onToggle }: { sidebarOpen?: boolean; onToggle?: () => void }) {
  // All hooks must be declared at the top, before any early returns
  const [data, setData] = useState<HomePageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);
  const [countdowns, setCountdowns] = useState<Map<string, string>>(new Map());
  const [visibleNewsCount, setVisibleNewsCount] = useState(8);
  const [newsFilter, setNewsFilter] = useState('All');
  const [carouselGames, setCarouselGames] = useState<any[]>([]);
  const [carouselMovies, setCarouselMovies] = useState<any[]>([]);
  const [carouselAnime, setCarouselAnime] = useState<any[]>([]);
  const [carouselEsports, setCarouselEsports] = useState<any[]>([]);
  const [carouselDeals, setCarouselDeals] = useState<any[]>([]);

  // Discover feed state
  const [discoverItems, setDiscoverItems] = useState<any[]>([]);
  const [discoverTrends, setDiscoverTrends] = useState<any[]>([]);
  const [discoverRegion, setDiscoverRegion] = useState('IN');
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverHasMore, setDiscoverHasMore] = useState(true);
  const [discoverPageLoading, setDiscoverPageLoading] = useState(false);

  // Compute countdowns immediately for mostAnticipated games
  const computeCountdowns = () => {
    const newCountdowns = new Map<string, string>();
    const anticipatedList = data?.mostAnticipated || [];
    anticipatedList.forEach((game: any) => {
      if (!game.releaseDate) return;
      const release = new Date(game.releaseDate).getTime();
      const now = Date.now();
      const diff = release - now;
      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        newCountdowns.set(game.slug || game.title, `${days}d ${hours}h ${minutes}m ${seconds}s`);
      } else {
        newCountdowns.set(game.slug || game.title, 'Out now');
      }
    });
    return newCountdowns;
  };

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
          popularGames: [],
          mostAnticipated: [],
          criticReviews: [],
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
        if (!Array.isArray(homepageData.popularGames)) homepageData.popularGames = [];
        if (!Array.isArray(homepageData.mostAnticipated)) homepageData.mostAnticipated = [];
        if (!Array.isArray(homepageData.criticReviews)) homepageData.criticReviews = [];
        if (!Array.isArray(homepageData.featured)) homepageData.featured = null;

        if (mounted) {
          setData(homepageData);
          setError(null);
          // Initialize active video with first trailer (no autoplay on initial load)
          const trailersList = Array.isArray(homepageData.trailers) ? homepageData.trailers : [];
          if (trailersList.length > 0) {
            const firstTrailer = trailersList[0];
            setActiveVideo({
              videoId: firstTrailer.videoId || firstTrailer.slug?.replace('youtube-', '') || '',
              title: firstTrailer.title,
            });
          }
          // Fetch carousel data in parallel (non-blocking)
          Promise.allSettled([
            api.getGames({ limit: 10 }),
            api.getMovies({ limit: '10' }),
            api.getAnime({ limit: 10 }),
            api.getEsports(),
            api.getDeals({ pageSize: 10 }),
          ]).then(([gamesRes, moviesRes, animeRes, esportsRes, dealsRes]) => {
            if (!mounted) return;
            if (gamesRes.status === 'fulfilled') setCarouselGames(gamesRes.value.data || []);
            if (moviesRes.status === 'fulfilled') setCarouselMovies(moviesRes.value.data || []);
            if (animeRes.status === 'fulfilled') setCarouselAnime(animeRes.value.data || []);
            if (esportsRes.status === 'fulfilled') setCarouselEsports(esportsRes.value.data || []);
            if (dealsRes.status === 'fulfilled') setCarouselDeals(dealsRes.value.data || []);

            // Fetch discover feed + trends (non-blocking)
            setDiscoverLoading(true);
            Promise.allSettled([
              api.getDiscover({ region: discoverRegion, page: 1, limit: 10 }),
              api.getTrends({ region: discoverRegion }),
            ]).then(([discRes, trendsRes]) => {
              if (!mounted) return;
              if (discRes.status === 'fulfilled') {
                setDiscoverItems(discRes.value.items || []);
                setDiscoverTrends(discRes.value.trends || []);
                setDiscoverPage(1);
                setDiscoverHasMore(!!discRes.value.hasMore);
              }
              if (trendsRes.status === 'fulfilled' && discRes.status !== 'fulfilled') {
                setDiscoverTrends(trendsRes.value.trends || []);
              }
              setDiscoverLoading(false);
            });

            // IntersectionObserver for discover infinite scroll
            const observer = new IntersectionObserver(
              (entries) => {
                if (entries[0].isIntersecting && discoverHasMore && !discoverPageLoading) {
                  setDiscoverPage((prev) => prev + 1);
                }
              },
              { threshold: 0.1 }
            );
            const sentinel = document.getElementById('discover-sentinel');
            if (sentinel) observer.observe(sentinel);
          });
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

  // Load more discover pages when user scrolls (IntersectionObserver updates discoverPage)
  useEffect(() => {
    if (discoverPage <= 1 || discoverPageLoading || !discoverHasMore) return;
    api.getDiscover({ region: discoverRegion, page: discoverPage, limit: 10 }).then((res) => {
      setDiscoverItems((prev) => [...prev, ...(res.value.items || [])]);
      setDiscoverHasMore(!!res.value.hasMore);
      setDiscoverPageLoading(false);
    }).catch(() => setDiscoverPageLoading(false));
  }, [discoverPage, discoverRegion, discoverHasMore, discoverPageLoading]);

  // Countdown ticker for mostAnticipated games
  useEffect(() => {
    setCountdowns(computeCountdowns());
    const interval = setInterval(() => {
      setCountdowns(computeCountdowns());
    }, 10000);
    return () => clearInterval(interval);
  }, [data?.mostAnticipated]);

  useEffect(() => {
    fetch('/api/v1/feeds/highlights')
      .then((r) => r.json())
      .then((d) => {
        const items = Array.isArray(d?.items) ? d.items : [];
        if (items.length > 0) {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  topStories: items.slice(0, 4),
                  latestNews: items.slice(4, 10).length ? items.slice(4, 10) : items.slice(0, 6),
                }
              : prev
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (discoverItems.length > 0) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              popularStories: discoverItems.slice(0, 5),
            }
          : prev
      );
    }
  }, [discoverItems]);

  useEffect(() => {
    const id = setInterval(() => {
      fetch(`/api/v1/discover?region=${discoverRegion}&limit=12`)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.items) && d.items.length > 0) {
            setDiscoverItems(d.items);
          }
        })
        .catch(() => {});
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [discoverRegion]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState title="Error" description={error} />;
  if (!data) return <EmptyState title="No data" description="No data available" />;

  const { featured, latestNews, reviews, trailers, popularStories, topStories, upcomingGames, popularGames, mostAnticipated } = data;
  const trailersList = Array.isArray(trailers) ? trailers : [];
  const reviewsList = Array.isArray(reviews) ? reviews : [];
  const topStoriesList = Array.isArray(topStories) ? topStories : [];
  const latestNewsList = Array.isArray(latestNews) ? latestNews : [];
  const upcomingGamesList = Array.isArray(upcomingGames) ? upcomingGames : [];
  const popularGamesList = Array.isArray(popularGames) ? popularGames : [];
  const mostAnticipatedList = Array.isArray(mostAnticipated) ? mostAnticipated : [];

  // Deduplicate: exclude featured articles from Top Stories and Latest News
  const featuredSlugs = new Set((featured || []).slice(0, 5).map((a: any) => a.slug));
  const dedupedTopStories = topStoriesList.filter((item: any) => !featuredSlugs.has(item.slug));
  const dedupedLatestNews = latestNewsList.filter((item: any) => !featuredSlugs.has(item.slug));

  // Filter latest news by category
  const filteredLatestNews = dedupedLatestNews.filter((item: any) => {
    if (newsFilter === 'All') return true;
    const cat = typeof item.category === 'string' ? item.category : item.category?.name || item.category?.title || '';
    return cat.toLowerCase() === newsFilter.toLowerCase();
  });

  // Helper for safe category rendering
  const renderCategory = (cat: any) => {
    if (typeof cat === 'string') return cat;
    return cat?.name || cat?.title || 'Gaming';
  };

  // Helper for review score display
  const renderReviewScore = (review: any) => {
    if (!review.score) return null;
    const isHundred = review.scoreScale === 100 || review.score > 10;
    const display = isHundred
      ? `${Math.round(review.score)} / 100`
      : `${Number(review.score).toFixed(1).replace(/\.0$/, '')} / 10`;
    return (
      <div style={{
        position: 'absolute',
        bottom: '8px',
        right: '8px',
        backgroundColor: 'var(--color-primary)',
        color: '#ffffff',
        fontSize: 'var(--text-xs)',
        fontWeight: 'var(--font-weight-bold)',
        padding: '4px 8px',
        borderRadius: '6px',
      }}>
        {display}
      </div>
    );
  };

  // Helper for review tier badge
  const renderReviewTier = (review: any) => {
    if (!review.tier) return null;
    return (
      <span style={{
        fontSize: 'var(--text-xs)',
        fontWeight: 'var(--font-weight-bold)',
        color: '#BF1313',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: 'var(--space-0.5)',
        display: 'block',
      }}>
        {review.tier}
      </span>
    );
  };

  const REGIONS = [
    { label: 'India', value: 'IN' },
    { label: 'Global', value: 'GLOBAL' },
    { label: 'US', value: 'US' },
    { label: 'UK', value: 'GB' },
  ];

  return (
    <AppShell sidebarOpen={sidebarOpen ?? true} onToggle={onToggle}>
      <main className="tr-main">
        <TopTrendingBar />
        {/* 1. Bento Hero: Featured Video/Podcast + Trending Now Top 3 + Games Hype Index */}
        <section
          className="tr-theater"
          style={{
            marginBottom: 'var(--space-8)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 'var(--space-5)',
            alignItems: 'stretch',
          }}
        >
          {/* Left: Featured Video / Podcast */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-2)' }}>
              🔥 Featured Video / Podcast • Exclusive First Look
            </div>
            <div style={{ backgroundColor: '#000000', borderRadius: '12px', overflow: 'hidden', position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', border: '1px solid var(--border-primary)' }}>
              {activeVideo !== null ? (
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideo.videoId}?autoplay=1&mute=1`}
                  title={activeVideo.title}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                  No video available
                </div>
              )}
            </div>
          </div>

          {/* Right: Top 3 Stories + Games Hype Index */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', padding: 'var(--space-4)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-3)' }}>
                📈 Trending Now • Top 3 Stories
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {(discoverItems.length > 0 ? discoverItems : latestNews).slice(0, 3).map((item: any, idx: number) => (
                  <Link
                    key={`hero-top3-${item.slug || idx}`}
                    to={`/articles/${item.slug || `item-${item.id}`}`}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', textDecoration: 'none', paddingBottom: idx < 2 ? '8px' : 0, borderBottom: idx < 2 ? '1px solid var(--border-primary)' : 'none' }}
                  >
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 800, color: 'var(--color-primary)', minWidth: '22px' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                      {item.title}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {carouselGames.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', padding: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-3)' }}>
                  🎮 Trending Games Hype Index
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-2)' }}>
                  {carouselGames.slice(0, 4).map((g: any, idx: number) => (
                    <Link
                      key={`hype-${g.slug || idx}`}
                      to={`/games/${g.slug}`}
                      style={{ display: 'block', textDecoration: 'none', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)' }}
                    >
                      <div style={{ aspectRatio: '16/9', background: '#111' }}>
                        {g.coverImageUrl && (
                          <img src={g.coverImageUrl} alt={g.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )}
                      </div>
                      <div style={{ padding: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {g.title}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Trailers strip below theater */}
        {trailersList.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
                🎬 Trending Trailers &amp; Exclusive Teasers
              </h2>
              <Link to="/videos" style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                View All →
              </Link>
            </div>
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
                      setTimeout(() => {
                        const theater = document.querySelector('.tr-theater');
                        if (theater) {
                          theater.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 50);
                    }}
                  >
                    <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                      <img
                        src={video.posterImageUrl || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : fallbackImage(i))}
                        alt={video.title}
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i); }}
                      />
                      <div style={{ position: 'absolute', bottom: '8px', right: '8px', backgroundColor: 'rgba(10,10,15,0.85)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-primary)' }}>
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
          </section>
        )}

        {/* Carousels: Trending Games, Movies, Anime, Esports, Deals */}
        <section style={{ marginBottom: 'var(--space-8)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Trending Now</h2>
          </div>
          {carouselGames.length > 0 && (
            <div style={{ position: 'relative', width: '100%', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
              <div className="tr-carousel-track" style={{ display: 'flex', gap: 'var(--space-4)', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', paddingBottom: 'var(--space-2)' }}>
                {carouselGames.map((game) => (
                  <article key={`carousel-game-${game.slug || game.id}`} style={{ width: '220px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '133.33%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                      {game.coverImageUrl ? (
                        <img
                          src={game.coverImageUrl}
                          alt={game.title}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(0); }}
                        />
                      ) : (
                        <img src={fallbackImage(0)} alt={game.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                      {game.rating && (
                        <div style={{ position: 'absolute', bottom: '8px', right: '8px', backgroundColor: 'rgba(191,19,19,0.95)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                          {convertRating(game.rating)}
                        </div>
                      )}
                    </div>
                    <Link to={`/games/${game.slug || slugify(game.title)}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginTop: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {game.title}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
          {carouselMovies.length > 0 && (
            <div style={{ position: 'relative', width: '100%', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
              <div className="tr-carousel-track" style={{ display: 'flex', gap: 'var(--space-4)', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', paddingBottom: 'var(--space-2)' }}>
                {carouselMovies.map((movie) => (
                  <article key={`carousel-movie-${movie.externalId || movie.id}`} style={{ width: '160px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '150%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                      {movie.posterUrl ? (
                        <img
                          src={movie.posterUrl}
                          alt={movie.title}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(1); }}
                        />
                      ) : (
                        <img src={fallbackImage(1)} alt={movie.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <Link to={`/movies/${movie.slug || slugify(movie.title)}`} style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginTop: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {movie.title}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
          {carouselAnime.length > 0 && (
            <div style={{ position: 'relative', width: '100%', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
              <div className="tr-carousel-track" style={{ display: 'flex', gap: 'var(--space-4)', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', paddingBottom: 'var(--space-2)' }}>
                {carouselAnime.map((anime) => (
                  <article key={`carousel-anime-${anime.externalId || anime.id}`} style={{ width: '160px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '150%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                      {anime.posterUrl || anime.coverUrl ? (
                        <img
                          src={anime.posterUrl || anime.coverUrl}
                          alt={anime.title}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(2); }}
                        />
                      ) : (
                        <img src={fallbackImage(2)} alt={anime.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                    </div>
                    <Link to={`/anime/${anime.slug || slugify(anime.title)}`} style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginTop: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {anime.title}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
          {carouselEsports.length > 0 && (
            <div style={{ position: 'relative', width: '100%', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
              <div className="tr-carousel-track" style={{ display: 'flex', gap: 'var(--space-4)', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', paddingBottom: 'var(--space-2)' }}>
                {carouselEsports.map((match) => (
                  <article key={`carousel-esports-${match.id}`} style={{ width: '200px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-2)', textAlign: 'center' }}>
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)' }}>{match.league}</div>
                      <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', marginBottom: 'var(--space-0.5)', lineHeight: '1.2' }}>{match.team1} vs {match.team2}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{match.status}</div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
          {carouselDeals.length > 0 && (
            <div style={{ position: 'relative', width: '100%', overflow: 'hidden', marginBottom: 'var(--space-6)' }}>
              <div className="tr-carousel-track" style={{ display: 'flex', gap: 'var(--space-4)', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', paddingBottom: 'var(--space-2)' }}>
                {carouselDeals.map((deal) => (
                  <article key={`carousel-deal-${deal.id}`} style={{ width: '180px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '133.33%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                      {deal.thumbnail ? (
                        <img
                          src={deal.thumbnail}
                          alt={deal.title}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(3); }}
                        />
                      ) : (
                        <img src={fallbackImage(3)} alt={deal.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )}
                      <div style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: '#10b981', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                        -{deal.discount}%
                      </div>
                    </div>
                    <a href={deal.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginTop: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {deal.title}
                    </a>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>${deal.price}</div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. Discover Feed */}
        <section style={{ marginBottom: 'var(--space-10)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Discover</h2>
              <Link to="/discover" style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-primary)', textDecoration: 'none', marginLeft: 'var(--space-2)' }}>
                Open Full Discover →
              </Link>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => { setDiscoverRegion(r.value); setDiscoverLoading(true); }}
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: discoverRegion === r.value ? '#ffffff' : 'var(--text-secondary)',
                    backgroundColor: discoverRegion === r.value ? 'var(--color-primary)' : 'transparent',
                    border: 'none',
                    padding: 'var(--space-0.5) var(--space-2)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {discoverLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}>
              <LoadingSpinner size="sm" label="Loading discover..." />
            </div>
          ) : discoverItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
              No discover content available for {discoverRegion}.
            </div>
          ) : (
            <>
              {/* Rising Trends Pills */}
              {discoverTrends.length > 0 && (
                <div style={{ marginBottom: 'var(--space-4)', overflowX: 'auto', paddingBottom: 'var(--space-2)' }}>
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 'var(--space-2)' }}>
                    Rising Trends
                  </span>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', animation: 'marquee 20s linear infinite' }}>
                    {discoverTrends.slice(0, 8).map((trend, i) => (
                      <button
                        key={`trend-${i}`}
                        onClick={() => {
                          setDiscoverLoading(true);
                          api.getDiscover({ region: discoverRegion, search: trend.query, limit: 10, page: 1 }).then((res) => {
                            setDiscoverItems(res.value.items || []);
                            setDiscoverHasMore(!!res.value.hasMore);
                            setDiscoverPage(1);
                            setDiscoverLoading(false);
                          }).catch(() => setDiscoverLoading(false));
                        }}
                        style={{
                          fontSize: 'var(--text-xs)',
                          fontWeight: 'var(--font-weight-medium)',
                          color: 'var(--text-primary)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-primary)',
                          borderRadius: 'var(--radius-lg)',
                          padding: 'var(--space-0.5) var(--space-2)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        #{trend.query}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {/* Discover Cards */}
              <div className="discover-grid">
                {discoverItems.map((item, i) => (
                  <DiscoverCard key={`discover-${item.id || item.slug || i}`} item={item} index={i} />
                ))}
              </div>
              <div id="discover-sentinel" style={{ height: '1px', width: '1px', opacity: 0 }} />
              {!discoverHasMore && (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
                  No more stories to discover.
                </div>
              )}
            </>
          )}
        </section>

        {featured && featured.length > 0 && (
          <section className="tr-hero-banner" style={{ marginBottom: 'var(--space-10)' }}>
            <Link to={`/articles/${featured[0].slug}`} style={{ display: 'block', textDecoration: 'none' }}>
              <img
                src={getBestImage(featured[0])}
                alt={featured[0].title}
                loading="eager"
                referrerPolicy="no-referrer"
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(0); }}
              />
              <div className="hero-overlay">
                <span className="hero-category">{typeof featured[0].category === 'string' ? featured[0].category : featured[0].category?.name}</span>
                <h1 className="hero-headline">{featured[0].title}</h1>
              </div>
            </Link>
          </section>
        )}

        {/* 3. 4-Card Featured Strip (.tr-grid-4) */}
        {featured && featured.slice(1, 5).length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <div className="tr-grid-4">
              {featured.slice(1, 5).map((item: any, i: number) => (
                <article key={`featured-strip-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {item.imageUrl ? (
                      <img
                        src={getBestImage(item)}
                        alt={item.title}
                        className="tr-thumb-16x9"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 1); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 1)} alt={item.title} className="tr-thumb-16x9" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                  </div>
                  <div style={{ padding: '12px' }}>
                    {item.category && (
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                        {renderCategory(item.category)}
                      </span>
                    )}
                    <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 4. Popular Right Now (.tr-grid-5) */}
        {popularGamesList.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Popular Right Now</h2>
            </div>
            <div className="tr-grid-5">
              {popularGamesList.slice(0, 5).map((game, i) => (
                <article key={`popular-game-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '133.33%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {game.coverImageUrl ? (
                      <img
                        src={game.coverImageUrl}
                        alt={game.title}
                        className="tr-thumb-3x4"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 2); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 2)} alt={game.title} className="tr-thumb-3x4" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                    {game.rating && (
                      <div style={{ position: 'absolute', bottom: '8px', right: '8px', backgroundColor: 'rgba(191,19,19,0.95)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                        {Math.round(game.rating)} ★
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '8px' }}>
                    <Link to={`/games/${game.slug || slugify(game.title)}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {game.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 5. Top Stories (.tr-grid-4) */}
        {dedupedTopStories.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 'var(--space-6)', textTransform: 'uppercase' }}>Top Stories</h2>
            <div className="tr-grid-4">
              {dedupedTopStories.slice(0, 4).map((item: any, i: number) => (
                <article key={`top-story-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {item.imageUrl ? (
                      <img
                        src={getBestImage(item)}
                        alt={item.title}
                        className="tr-thumb-16x9"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 3); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 3)} alt={item.title} className="tr-thumb-16x9" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                  </div>
                  <div style={{ padding: '12px' }}>
                    {item.category && (
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                        {renderCategory(item.category)}
                      </span>
                    )}
                    <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 6. Latest Reviews (.tr-grid-4) */}
        {reviewsList.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Latest Reviews</h2>
            </div>
            <div className="tr-grid-4">
              {reviewsList.slice(0, 4).map((review, i) => (
                <article key={`review-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {review.imageUrl ? (
                      <img
                        src={getBestImage(review)}
                        alt={review.title}
                        className="tr-thumb-16x9"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 4); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 4)} alt={review.title} className="tr-thumb-16x9" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                    {renderReviewScore(review)}
                  </div>
                  <div style={{ padding: '12px' }}>
                    {renderReviewTier(review)}
                    {review.category && (
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                        {renderCategory(review.category)}
                      </span>
                    )}
                    <Link to={`/reviews/${review.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {review.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 7. Most Anticipated Countdowns — IGDB (.tr-grid-2) */}
        {mostAnticipatedList.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Most Anticipated</h2>
            </div>
            <div className="tr-grid-2">
              {mostAnticipatedList.slice(0, 4).map((game, i) => (
                <article key={`anticipated-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '56.25%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {game.backdropImageUrl || game.coverImageUrl ? (
                      <img
                        src={game.backdropImageUrl || game.coverImageUrl}
                        alt={game.title}
                        className="tr-thumb-16x9"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 5); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 5)} alt={game.title} className="tr-thumb-16x9" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.92), transparent)', padding: '16px' }}>
                      <div style={{ display: 'inline-block', backgroundColor: '#BF1313', color: '#ffffff', padding: '2px 8px', borderRadius: '4px', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                        {game.releaseDate ? new Date(game.releaseDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBA'}
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-extrabold)', color: '#ffffff', letterSpacing: '-0.02em' }}>
                        {countdowns.get(game.slug || game.title) || ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ padding: '8px' }}>
                    <Link to={`/games/${game.slug || slugify(game.title)}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {game.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 8. Upcoming Games (.tr-grid-5) */}
        {upcomingGamesList.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Upcoming Games</h2>
            </div>
            <div className="tr-grid-5">
              {upcomingGamesList.slice(0, 5).map((game, i) => (
                <article key={`upcoming-game-${i}`} className="tr-card">
                  <div style={{ position: 'relative', width: '100%', height: 0, paddingBottom: '133.33%', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                    {game.coverImageUrl ? (
                      <img
                        src={game.coverImageUrl}
                        alt={game.title}
                        className="tr-thumb-3x4"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 6); }}
                      />
                    ) : (
                      <img src={fallbackImage(i + 6)} alt={game.title} className="tr-thumb-3x4" loading="lazy" referrerPolicy="no-referrer" />
                    )}
                    {game.releaseDate && (
                      <div style={{ position: 'absolute', top: '8px', right: '8px', backgroundColor: '#BF1313', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '2px 6px', borderRadius: '4px' }}>
                        {new Date(game.releaseDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '8px' }}>
                    <Link to={`/games/${game.slug || slugify(game.title)}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-0.5)', lineHeight: 'var(--text-sm-line-height)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {game.title}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 9. Latest News + Sticky Right Rail (.tr-latest-split) */}
        {filteredLatestNews.length > 0 && (
          <section className="tr-latest-split">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>Latest News</h2>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  {['All', 'Gaming', 'Reviews', 'Movies', 'Tech'].map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setNewsFilter(filter)}
                      style={{
                        fontSize: 'var(--text-xs)',
                        fontWeight: 'var(--font-weight-medium)',
                        color: newsFilter === filter ? '#ffffff' : 'var(--text-secondary)',
                        backgroundColor: newsFilter === filter ? 'var(--color-primary)' : 'transparent',
                        border: 'none',
                        padding: 'var(--space-0.5) var(--space-2)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
              {filteredLatestNews.slice(0, visibleNewsCount).map((item: any, i: number) => (
                <article key={`news-row-${i}`} className="tr-news-row" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', overflow: 'hidden', height: 'auto', maxHeight: 'none', display: 'flex', flexDirection: 'row' }}>
                  {item.imageUrl ? (
                    <img
                      src={getBestImage(item)}
                      alt={item.title}
                      className="tr-news-thumb"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      style={{ width: '230px', height: '130px', flexShrink: 0, objectFit: 'cover', borderRadius: '6px' }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage(i + 7); }}
                    />
                  ) : (
                    <img src={fallbackImage(i + 7)} alt={item.title} className="tr-news-thumb" loading="lazy" referrerPolicy="no-referrer" style={{ width: '230px', height: '130px', flexShrink: 0, objectFit: 'cover', borderRadius: '6px' }} />
                  )}
                  <div className="tr-news-body" style={{ padding: 'var(--space-2)', display: 'flex', flexDirection: 'column' }}>
                    {item.category && (
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)', display: 'block' }}>
                        {renderCategory(item.category)}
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
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 'var(--text-sm-line-height)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.excerpt || 'No excerpt available.'}
                    </p>
                  </div>
                </article>
              ))}
              {visibleNewsCount < filteredLatestNews.length && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                  <button
                    onClick={() => setVisibleNewsCount((prev) => prev + 8)}
                    style={{ backgroundColor: 'var(--color-primary)', color: '#ffffff', border: 'none', padding: 'var(--space-3) var(--space-6)', borderRadius: 'var(--radius-lg)', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', cursor: 'pointer' }}
                  >
                    Load More
                  </button>
                </div>
              )}
            </div>

            {/* Right rail: Popular Stories widget */}
            <aside style={{ position: 'sticky', top: 'var(--space-6)' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>Popular Stories</h3>
              {popularStories.slice(0, 5).map((item: any, i: number) => (
                <article key={`popular-story-${i}`} style={{ marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                    <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', color: '#BF1313', width: '20px', textAlign: 'center' }}>{i + 1}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link to={`/articles/${item.slug}`} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', lineHeight: '1.2', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {item.title}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </aside>
          </section>
        )}
      </main>

      <VideoModal isOpen={modalOpen} onClose={() => setModalOpen(false)} videoId={activeVideo?.videoId || ""} title={activeVideo?.title || ""} />
    </AppShell>
  );
}