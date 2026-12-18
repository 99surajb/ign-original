import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

interface AnimeItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  posterUrl?: string | null;
  bannerUrl?: string | null;
  releaseDate?: string;
  score?: number | null;
  genres?: string[];
  malId?: number;
  studio?: string;
  trailerId?: string | null;
  episode?: number;
  airingAt?: number;
  chapters?: number | null;
}

type ModeTab = 'airing' | 'all' | 'jikan' | 'upcoming' | 'movies' | 'manga';

const MODE_TABS: { label: string; value: ModeTab }[] = [
  { label: 'Airing Now', value: 'airing' },
  { label: 'Popular & Trending', value: 'all' },
  { label: 'Top MAL Charts', value: 'jikan' },
  { label: 'Upcoming Season', value: 'upcoming' },
  { label: 'Anime Movies', value: 'movies' },
  { label: 'Manga', value: 'manga' },
];

const FALLBACK_ANIME_BANNER =
  'https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFCOcDmneX.jpg';

function formatCountdown(airingAt?: number): string {
  if (!airingAt) return 'Airing Today';
  const diffSec = airingAt - Math.floor(Date.now() / 1000);
  if (diffSec <= 0) return 'Aired Today';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  return hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
}

function formatAiringTime(airingAt?: number): string {
  if (!airingAt) return 'TODAY';
  const d = new Date(airingAt * 1000);
  return `TODAY ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function AnimePage() {
  const [items, setItems] = useState<AnimeItem[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{
    airingToday: AnimeItem[];
    trending: AnimeItem[];
    upcoming: AnimeItem[];
    movies: AnimeItem[];
    manga: AnimeItem[];
    trailers: any[];
    reddit: any[];
  }>({
    airingToday: [],
    trending: [],
    upcoming: [],
    movies: [],
    manga: [],
    trailers: [],
    reddit: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [modeTab, setModeTab] = useState<ModeTab>('all');
  const [search, setSearch] = useState('');
  const [activeGenre, setActiveGenre] = useState('All');
  const [speaking, setSpeaking] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const loadAnime = async (targetPage: number, append: boolean, tab = modeTab, q = search) => {
    if (tab === 'airing' || tab === 'upcoming' || tab === 'movies' || tab === 'manga') {
      setLoading(false);
      setHasMore(false);
      return;
    }

    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const url =
        tab === 'jikan'
          ? `/api/v1/feeds/anime?page=${targetPage}${q ? `&q=${encodeURIComponent(q)}` : ''}`
          : `/api/v1/anime?page=${targetPage}&limit=20${q ? `&search=${encodeURIComponent(q)}` : ''}`;

      const res = await fetch(url);
      const json = await res.json();
      const raw: any[] = Array.isArray(json?.data) ? json.data : [];

      const mapped: AnimeItem[] = raw.map((a: any, idx: number) => ({
        id: a.id || `mal-${a.malId || idx}`,
        slug:
          a.slug ||
          String(a.title || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
        title: a.title || 'Untitled',
        description: a.description || '',
        posterUrl: a.posterUrl || a.imageUrl || a.coverUrl || null,
        bannerUrl: a.bannerUrl || a.posterUrl || a.imageUrl || null,
        releaseDate: a.releaseDate || '',
        score: a.score ?? null,
        genres: Array.isArray(a.genres) ? a.genres.filter(Boolean) : [],
      }));

      setItems((prev) => (append ? [...prev, ...mapped] : mapped));
      setPage(targetPage);
      setHasMore(tab === 'jikan' ? Boolean(json?.hasNextPage) : mapped.length >= 16);
    } catch {
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadPulseAndNews = async (forceRefresh = false) => {
    const refreshParam = forceRefresh ? '?refresh=1' : '';
    const discoverRefresh = forceRefresh ? '&refresh=1' : '';
    const [pRes, nRes] = await Promise.allSettled([
      fetch(`/api/v1/anime/pulse${refreshParam}`).then((r) => r.json()),
      fetch(`/api/v1/discover?category=anime&limit=6${discoverRefresh}`).then((r) => r.json()),
    ]);

    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        airingToday: Array.isArray(pRes.value.airingToday) ? pRes.value.airingToday : [],
        trending: Array.isArray(pRes.value.trending) ? pRes.value.trending : [],
        upcoming: Array.isArray(pRes.value.upcoming) ? pRes.value.upcoming : [],
        movies: Array.isArray(pRes.value.movies) ? pRes.value.movies : [],
        manga: Array.isArray(pRes.value.manga) ? pRes.value.manga : [],
        trailers: Array.isArray(pRes.value.trailers) ? pRes.value.trailers : [],
        reddit: Array.isArray(pRes.value.reddit) ? pRes.value.reddit : [],
      });
    }

    if (nRes.status === 'fulfilled' && Array.isArray(nRes.value?.items)) {
      setNews(nRes.value.items);
    }
  };

  useEffect(() => {
    void loadPulseAndNews(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    void loadAnime(1, false, modeTab, search);
  }, [modeTab]);

  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadPulseAndNews(true),
        loadAnime(1, false, modeTab, search),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const activeCatalogItems: AnimeItem[] = useMemo(() => {
    if (modeTab === 'airing') return pulse.airingToday;
    if (modeTab === 'upcoming') return pulse.upcoming;
    if (modeTab === 'movies') return pulse.movies;
    if (modeTab === 'manga') return pulse.manga;
    return items;
  }, [modeTab, pulse, items]);

  const genres = useMemo(
    () => ['All', ...Array.from(new Set(activeCatalogItems.flatMap((i) => i.genres || []))).slice(0, 8)],
    [activeCatalogItems],
  );

  const filtered = useMemo(
    () =>
      activeGenre === 'All'
        ? activeCatalogItems
        : activeCatalogItems.filter((i) => (i.genres || []).includes(activeGenre)),
    [activeCatalogItems, activeGenre],
  );

  const hero: AnimeItem | undefined = pulse.airingToday[0] || pulse.trending[0] || filtered[0];

  const topAiring = pulse.airingToday[0] || null;
  const topTrending = pulse.trending[0] || null;
  const topManga = pulse.manga[0] || null;
  const topReddit = pulse.reddit[0] || null;

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (topAiring?.title) {
      pts.push(
        `Airing Today: ${topAiring.title}${topAiring.episode ? ` Episode ${topAiring.episode}` : ''} airs ${formatCountdown(topAiring.airingAt)} (${topAiring.studio || 'Anime Studio'}).`,
      );
    }
    if (topTrending?.title) {
      pts.push(
        `AniList Trending #1: ${topTrending.title}${topTrending.score ? ` holds a ${topTrending.score}% score` : ''}.`,
      );
    }
    if (topReddit?.title) {
      pts.push(
        `Community Buzz (r/anime): ${topReddit.title} (${topReddit.ups.toLocaleString()} upvotes).`,
      );
    } else if (news[0]?.title) {
      pts.push(`Latest Anime News: ${news[0].title}.`);
    }
    if (pts.length === 0) {
      pts.push('Syncing live AniList airing schedules, seasonal charts, and anime news...');
    }
    return pts;
  }, [topAiring, topTrending, topReddit, news]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Anime Briefing. ${briefingPoints.join(' ')}`,
    );
    utterance.rate = 1.02;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-5) var(--space-4)' }}>
        {/* 1. 4-Card Live Anime Pulse Strip */}
        <section
          aria-label="Live Anime Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Airing Today */}
          <Link
            to={topAiring?.slug ? `/anime/${topAiring.slug}` : '/anime'}
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(225, 29, 72, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(225, 29, 72, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#fb7185', letterSpacing: '0.06em' }}>
                  📡 AIRING TODAY
                </span>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>AniList Live</span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topAiring ? topAiring.title : 'Checking schedule...'}
              </div>
              <div style={{ fontSize: '11px', color: '#fb7185', fontWeight: 700, marginTop: '2px' }}>
                {topAiring ? `Ep ${topAiring.episode || '?'} • ${formatCountdown(topAiring.airingAt)}` : 'Seasonal Feed'}
              </div>
            </div>
            {topAiring?.posterUrl && (
              <img
                src={topAiring.posterUrl}
                alt={topAiring.title}
                style={{ width: '44px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </Link>

          {/* Card 2: AniList Trending #1 */}
          <Link
            to={topTrending?.slug ? `/anime/${topTrending.slug}` : '/anime'}
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(16, 185, 129, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#34d399', letterSpacing: '0.06em' }}>
                  🔥 ANILIST TRENDING #1
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topTrending ? topTrending.title : 'Loading charts...'}
              </div>
              <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, marginTop: '2px' }}>
                {topTrending ? `Score ${topTrending.score || 85}% • ${topTrending.studio || 'Trending'}` : 'Top Series'}
              </div>
            </div>
            {topTrending?.posterUrl && (
              <img
                src={topTrending.posterUrl}
                alt={topTrending.title}
                style={{ width: '44px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </Link>

          {/* Card 3: Top Manga Pulse */}
          <button
            type="button"
            onClick={() => setModeTab('manga')}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(168, 85, 247, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#c084fc', letterSpacing: '0.06em' }}>
                  📖 TOP MANGA PULSE
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topManga ? topManga.title : 'Trending Manga'}
              </div>
              <div style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 700, marginTop: '2px' }}>
                {topManga ? `Score ${topManga.score || 84}% • View Manga Tab →` : 'Explore Manga'}
              </div>
            </div>
            {topManga?.posterUrl && (
              <img
                src={topManga.posterUrl}
                alt={topManga.title}
                style={{ width: '44px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </button>

          {/* Card 4: Reddit r/anime */}
          <a
            href={topReddit?.url || 'https://www.reddit.com/r/anime'}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(249, 115, 22, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#fb923c', letterSpacing: '0.06em' }}>
                  💬 REDDIT r/anime
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topReddit ? topReddit.title : 'r/anime Hot Discussions'}
              </div>
              <div style={{ fontSize: '11px', color: '#fdba74', fontWeight: 700, marginTop: '2px' }}>
                {topReddit ? `▲ ${topReddit.ups.toLocaleString()} upvotes • ${topReddit.comments} comments` : 'Community Pulse'}
              </div>
            </div>
          </a>
        </section>

        {/* 2. Header + Refresh Feed + Search */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING ANIME
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Live seasonal airing schedules, AniList &amp; MAL charts, trailers, manga &amp; AI briefings
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: '1px solid var(--color-primary)',
                background: 'var(--color-primary)',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 800,
                cursor: refreshing ? 'wait' : 'pointer',
                opacity: refreshing ? 0.75 : 1,
              }}
            >
              {refreshing ? '↻ Refreshing...' : '↻ Refresh Feed'}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (modeTab !== 'all' && modeTab !== 'jikan') setModeTab('all');
                void loadAnime(1, false, modeTab === 'jikan' ? 'jikan' : 'all', search);
              }}
              style={{ display: 'flex', gap: '6px' }}
            >
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search anime..."
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  minWidth: '180px',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Search
              </button>
            </form>
          </div>
        </div>

        {/* 3. Mode & Genre Filter Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: 'var(--space-5)' }}>
          {MODE_TABS.map((t) => {
            const active = modeTab === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setActiveGenre('All');
                  setModeTab(t.value);
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: active ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: active ? '#fff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            );
          })}
          <span style={{ width: '1px', height: '18px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setActiveGenre(g)}
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: activeGenre === g ? 'var(--bg-tertiary)' : 'transparent',
                color: activeGenre === g ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {/* 4. ✦ AI Anime Briefing Card */}
        <section
          aria-label="AI Anime Briefing"
          style={{
            marginBottom: 'var(--space-6)',
            padding: '16px 20px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, rgba(225, 29, 72, 0.08), rgba(15, 18, 26, 0.96))',
            border: '1px solid rgba(225, 29, 72, 0.3)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <div style={{ fontSize: '12px', fontWeight: 900, color: '#fb7185', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              ✦ AI Anime Briefing
            </div>
            <button
              type="button"
              onClick={handleSpeakBriefing}
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: speaking ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: speaking ? '#fff' : 'var(--text-primary)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {speaking ? '⏹ Stop Audio' : '🔊 Listen to Briefing'}
            </button>
          </div>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px' }}>
            {briefingPoints.map((pt, idx) => (
              <li key={idx} style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {pt}
              </li>
            ))}
          </ul>
        </section>

        {/* 5. 65/35 Asymmetric Featured Airing Hero + Official Anime Trailers */}
        {(hero || pulse.trailers.length > 0) && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: 'var(--space-8)',
              alignItems: 'stretch',
            }}
          >
            {hero && (
              <div
                style={{
                  gridColumn: pulse.trailers.length > 0 ? 'span 2' : 'span 1',
                  position: 'relative',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1px solid var(--border-primary)',
                  background: '#0f121a',
                  minHeight: '320px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                }}
              >
                <img
                  src={hero.bannerUrl || hero.posterUrl || FALLBACK_ANIME_BANNER}
                  alt={hero.title}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: 0.48,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(9,11,16,0.97) 18%, rgba(9,11,16,0.4) 65%, transparent 100%)',
                  }}
                />
                <div style={{ position: 'relative', padding: '22px', zIndex: 1 }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '6px',
                        background: 'var(--color-primary)',
                        color: '#fff',
                        fontSize: '10px',
                        fontWeight: 900,
                        letterSpacing: '0.06em',
                      }}
                    >
                      {hero.episode ? `AIRING NOW • EP ${hero.episode}` : '★ FEATURED ANIME'}
                    </span>
                    {hero.studio && (
                      <span style={{ padding: '3px 10px', borderRadius: '999px', background: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: '11px', fontWeight: 700 }}>
                        {hero.studio}
                      </span>
                    )}
                    {hero.score && (
                      <span style={{ padding: '3px 10px', borderRadius: '999px', background: 'rgba(34,197,94,0.2)', color: '#4ade80', fontSize: '11px', fontWeight: 800 }}>
                        ★ {hero.score}%
                      </span>
                    )}
                  </div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.35rem, 2.3vw, 1.9rem)',
                      fontWeight: 900,
                      color: '#fff',
                      margin: '0 0 8px 0',
                      lineHeight: 1.2,
                    }}
                  >
                    {hero.title}
                  </h2>
                  {hero.description && (
                    <p
                      style={{
                        fontSize: '13px',
                        color: 'rgba(255,255,255,0.8)',
                        margin: '0 0 14px 0',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {hero.description.replace(/<[^>]+>/g, '')}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {hero.trailerId && (
                      <button
                        type="button"
                        onClick={() => setActiveVideo({ videoId: hero.trailerId!, title: `${hero.title} — Trailer` })}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '999px',
                          border: 'none',
                          background: 'var(--color-primary)',
                          color: '#fff',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ▶ Watch Trailer
                      </button>
                    )}
                    <Link
                      to={`/anime/${hero.slug}`}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '999px',
                        border: '1px solid rgba(255,255,255,0.25)',
                        background: 'rgba(255,255,255,0.08)',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Explore Series →
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {pulse.trailers.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '14px',
                  padding: '14px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    🎬 Latest Anime Trailers &amp; PVs
                  </h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'space-between' }}>
                  {pulse.trailers.slice(0, 3).map((v: any, idx: number) => (
                    <button
                      key={`${v.videoId}-${idx}`}
                      type="button"
                      onClick={() => setActiveVideo({ videoId: v.videoId, title: v.title })}
                      style={{
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        padding: '6px',
                        borderRadius: '10px',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border-primary)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ position: 'relative', width: '112px', aspectRatio: '16/9', borderRadius: '6px', overflow: 'hidden', flexShrink: 0, background: '#111' }}>
                        <img src={v.posterImageUrl} alt={v.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span style={{ position: 'absolute', bottom: '4px', right: '4px', background: 'rgba(0,0,0,0.85)', color: '#fff', fontSize: '9px', fontWeight: 800, padding: '2px 5px', borderRadius: '4px' }}>
                          ▶ WATCH
                        </span>
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {v.title}
                        </div>
                        {v.studio && (
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>{v.studio}</div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 6. 📅 Today's Airing Schedule (4-Card Strip) */}
        {pulse.airingToday.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-3)' }}>
              📅 Today&apos;s Airing Schedule
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
              {pulse.airingToday.slice(0, 4).map((a) => (
                <Link
                  key={`${a.id}-${a.episode}`}
                  to={`/anime/${a.slug}`}
                  style={{
                    textDecoration: 'none',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                    <img
                      src={a.bannerUrl || a.posterUrl || FALLBACK_ANIME_BANNER}
                      alt={a.title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        background: 'var(--color-primary)',
                        color: '#fff',
                        fontSize: '10px',
                        fontWeight: 900,
                        padding: '3px 8px',
                        borderRadius: '6px',
                      }}
                    >
                      {formatAiringTime(a.airingAt)}
                    </span>
                    {a.episode && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: 'rgba(0,0,0,0.82)',
                          color: '#fff',
                          fontSize: '10px',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        EP {a.episode}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '12px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                      {a.studio || 'Anime Studio'} • {formatCountdown(a.airingAt)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 7. Seasonal & Top Rated Poster Grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading anime catalog..." />
          </div>
        ) : (
          <>
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                🔥 {MODE_TABS.find((t) => t.value === modeTab)?.label || 'Seasonal & Top Rated Anime'}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '18px', marginBottom: 'var(--space-6)' }}>
                {filtered.map((a) => (
                  <Link
                    key={a.id}
                    to={modeTab === 'manga' ? `/comics` : `/anime/${a.slug}`}
                    style={{
                      textDecoration: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: '10px',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'relative', aspectRatio: '2/3', background: '#111' }}>
                      <img
                        src={a.posterUrl || FALLBACK_ANIME_BANNER}
                        alt={a.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      {a.score && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '8px',
                            left: '8px',
                            background: 'rgba(10,10,15,0.9)',
                            border: '2px solid #22c55e',
                            color: '#fff',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: '999px',
                          }}
                        >
                          {a.score}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: '10px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {a.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {(a.genres || []).slice(0, 2).join(' • ') || (a.releaseDate ? a.releaseDate.slice(0, 4) : 'Anime')}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {hasMore && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => void loadAnime(page + 1, true)}
                    disabled={loadingMore}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '999px',
                      border: '1px solid var(--border-primary)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {loadingMore ? 'Loading...' : 'Load More Anime'}
                  </button>
                </div>
              )}
            </section>

            {/* 8. Latest Anime News (3-Column Magazine Grid with Zero Broken Images) */}
            {news.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  📰 Latest Anime News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {news.map((n: any, idx: number) => {
                    const fallbackImg =
                      pulse.trending[idx % Math.max(1, pulse.trending.length)]?.bannerUrl ||
                      FALLBACK_ANIME_BANNER;
                    return (
                      <Link
                        key={`${n.slug || idx}-${idx}`}
                        to={`/articles/${n.slug}`}
                        style={{
                          textDecoration: 'none',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-primary)',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                        }}
                      >
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img
                            src={n.imageUrl || fallbackImg}
                            alt={n.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (target.src !== fallbackImg) {
                                target.src = fallbackImg;
                              }
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>
                        <div style={{ padding: '14px' }}>
                          <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                            {n.sourceName || 'Anime'}
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                            {n.title}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
                  <button
                    type="button"
                    onClick={() => void handleRefreshAll()}
                    disabled={refreshing}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '999px',
                      border: '1px solid var(--border-primary)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {refreshing ? '↻ Refreshing...' : '↻ Refresh Feed'}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '999px',
                      border: '1px solid var(--border-primary)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Back to Top ↑
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {activeVideo && (
        <VideoModal
          isOpen={Boolean(activeVideo)}
          onClose={() => setActiveVideo(null)}
          videoId={activeVideo.videoId}
          title={activeVideo.title}
        />
      )}
    </AppShell>
  );
}
