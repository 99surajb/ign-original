import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

interface CardItem {
  id: number;
  mediaType?: 'movie' | 'tv';
  slug: string;
  title: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  releaseDate?: string;
  rating?: number | null;
}

function RatingRing({ score }: { score?: number | null }) {
  if (!score) return null;
  const pct = Math.min(100, Math.max(0, Math.round(score * 10)));
  const color = score >= 7 ? '#22c55e' : score >= 5 ? '#f59e0b' : '#ef4444';
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '-14px',
        left: '10px',
        width: '36px',
        height: '36px',
        borderRadius: '50%',
        background: `conic-gradient(${color} ${pct * 3.6}deg, #1f2937 0deg)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3px',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          background: '#0b0d12',
          color: '#fff',
          fontSize: '11px',
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {score.toFixed(1)}
      </div>
    </div>
  );
}

function CarouselRow({
  id,
  title,
  items,
  toggleLeft,
  toggleRight,
  activeToggle,
  onToggle,
}: {
  id: string;
  title: string;
  items: CardItem[];
  toggleLeft: string;
  toggleRight: string;
  activeToggle: 'left' | 'right';
  onToggle: (val: 'left' | 'right') => void;
}) {
  return (
    <section style={{ marginBottom: 'var(--space-10)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: 'var(--space-4)' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
          {title}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'inline-flex', padding: '3px', borderRadius: '999px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <button
              type="button"
              onClick={() => onToggle('left')}
              style={{
                padding: '4px 12px',
                borderRadius: '999px',
                border: 'none',
                background: activeToggle === 'left' ? 'var(--color-primary)' : 'transparent',
                color: activeToggle === 'left' ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {toggleLeft}
            </button>
            <button
              type="button"
              onClick={() => onToggle('right')}
              style={{
                padding: '4px 12px',
                borderRadius: '999px',
                border: 'none',
                background: activeToggle === 'right' ? 'var(--color-primary)' : 'transparent',
                color: activeToggle === 'right' ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {toggleRight}
            </button>
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              onClick={() => document.getElementById(id)?.scrollBy({ left: -480, behavior: 'smooth' })}
              style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => document.getElementById(id)?.scrollBy({ left: 480, behavior: 'smooth' })}
              style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div id={id} style={{ display: 'flex', gap: '16px', overflowX: 'auto', scrollBehavior: 'smooth', paddingBottom: '8px' }}>
        {items.map((item, idx) => (
          <Link
            key={`${id}-${item.id}-${idx}`}
            to={`/${item.mediaType === 'tv' ? 'tv' : 'movies'}/${item.slug}`}
            style={{ width: '165px', flex: '0 0 165px', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}
          >
            <div style={{ position: 'relative', width: '165px', height: '245px', borderRadius: '10px', overflow: 'visible', background: '#111', marginBottom: '20px' }}>
              {item.posterUrl && (
                <img
                  src={item.posterUrl}
                  alt={item.title}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border-primary)' }}
                />
              )}
              <RatingRing score={item.rating} />
            </div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.title}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {item.releaseDate ? item.releaseDate.slice(0, 10) : ''}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function MoviesPage() {
  const { pathname } = useLocation();
  const isTV = pathname.startsWith('/tv');

  const [sections, setSections] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [trendingTab, setTrendingTab] = useState<'left' | 'right'>('left');
  const [popularTab, setPopularTab] = useState<'left' | 'right'>(isTV ? 'right' : 'left');
  const [topRatedTab, setTopRatedTab] = useState<'left' | 'right'>(isTV ? 'right' : 'left');

  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<CardItem[] | null>(null);

  useEffect(() => {
    setPopularTab(isTV ? 'right' : 'left');
    setTopRatedTab(isTV ? 'right' : 'left');
  }, [isTV]);

  useEffect(() => {
    setLoading(true);
    fetch('/api/v1/movies/sections')
      .then((r) => r.json())
      .then((j) => setSections(j?.data || null))
      .catch(() => setSections(null))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) {
      setSearchResults(null);
      return;
    }
    const r = await fetch(`/api/v1/movies/list?q=${encodeURIComponent(search.trim())}&page=1`);
    const j = await r.json();
    setSearchResults(Array.isArray(j?.data) ? j.data : []);
  };

  const heroBackdrop = sections?.trendingDay?.[0]?.backdropUrl || sections?.popularMovies?.[0]?.backdropUrl;

  return (
    <AppShell>
      {/* IMDB-style Hero Search Banner */}
      <section
        style={{
          position: 'relative',
          minHeight: '280px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 'var(--space-8) var(--space-4)',
          marginBottom: 'var(--space-8)',
          overflow: 'hidden',
          borderBottom: '1px solid var(--border-primary)',
          background: '#0b0d12',
        }}
      >
        {heroBackdrop && (
          <img
            src={heroBackdrop}
            alt="TORN RING Movies"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35 }}
          />
        )}
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: '680px', width: '100%' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-4xl)', fontWeight: 900, color: '#fff', letterSpacing: '0.02em', margin: '0 0 8px 0' }}>
            {isTV ? 'TORN RING TV' : 'TORN RING MOVIES'}
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'rgba(255,255,255,0.85)', margin: '0 0 20px 0' }}>
            Millions of movies, TV shows, cast &amp; trailers to discover.
          </p>
          <form onSubmit={handleSearch} style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for a movie or TV show..."
              style={{ flex: 1, padding: '12px 20px', border: 'none', background: 'transparent', color: 'var(--text-primary)', fontSize: 'var(--text-sm)', outline: 'none' }}
            />
            <button
              type="submit"
              style={{ padding: '12px 28px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: 'var(--text-sm)', fontWeight: 700, cursor: 'pointer' }}
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: '0 var(--space-4) var(--space-10)' }}>
        {searchResults !== null ? (
          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Search Results for "{search}"
              </h2>
              <button
                type="button"
                onClick={() => { setSearch(''); setSearchResults(null); }}
                style={{ padding: '6px 14px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px', cursor: 'pointer' }}
              >
                Clear Search
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: '20px' }}>
              {searchResults.map((item, idx) => (
                <Link
                  key={`sr-${item.id}-${idx}`}
                  to={`/${item.mediaType === 'tv' ? 'tv' : 'movies'}/${item.slug}`}
                  style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' }}
                >
                  <div style={{ position: 'relative', aspectRatio: '2/3', borderRadius: '10px', background: '#111', marginBottom: '20px' }}>
                    {item.posterUrl && (
                      <img src={item.posterUrl} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border-primary)' }} />
                    )}
                    <RatingRing score={item.rating} />
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                </Link>
              ))}
            </div>
          </section>
        ) : loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-10)' }}>
            <LoadingSpinner size="base" label="Loading TORN RING Movies & TV..." />
          </div>
        ) : sections ? (
          <>
            <CarouselRow
              id="row-trending"
              title="Trending"
              items={trendingTab === 'left' ? (sections.trendingDay || []) : (sections.trendingWeek || [])}
              toggleLeft="Day"
              toggleRight="Week"
              activeToggle={trendingTab}
              onToggle={setTrendingTab}
            />
            <CarouselRow
              id="row-popular"
              title="Popular"
              items={popularTab === 'left' ? (sections.popularMovies || []) : (sections.popularTv || [])}
              toggleLeft="Movies"
              toggleRight="TV Shows"
              activeToggle={popularTab}
              onToggle={setPopularTab}
            />
            <CarouselRow
              id="row-top-rated"
              title="Top Rated"
              items={topRatedTab === 'left' ? (sections.topRatedMovies || []) : (sections.topRatedTv || [])}
              toggleLeft="Movies"
              toggleRight="TV Shows"
              activeToggle={topRatedTab}
              onToggle={setTopRatedTab}
            />
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
