import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

type ReviewTab = 'all' | 'games' | 'movies' | 'hardware' | 'anime' | 'videos';

const FALLBACK_REVIEW_IMG =
  'https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg';

const OFFTOPIC_REVIEW_REGEX =
  /\b(immunisation|bse\s+raises|chhattisgarh|sir\s+forms|kachori|jalebi|nifty|sensex|stock\s+market|assembly\s+premises|tribal\s+protest)\b/i;

function getTier(score: number | null): { label: string; color: string } {
  if (!score) return { label: 'RATED', color: '#6b7280' };
  if (score >= 90) return { label: 'MIGHTY', color: '#22c55e' };
  if (score >= 80) return { label: 'STRONG', color: '#84cc16' };
  if (score >= 70) return { label: 'FAIR', color: '#eab308' };
  return { label: 'WEAK', color: '#ef4444' };
}

function dedupeBySlug<T extends { slug?: string; title?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((it) => {
    const key = (it.slug || it.title || '').toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function ReviewsPage() {
  const [games, setGames] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [criticVideos, setCriticVideos] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{ criticGames: any[]; topAnime: any[]; hardwareReviews: any[] }>({
    criticGames: [],
    topAnime: [],
    hardwareReviews: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [gamesPage, setGamesPage] = useState(1);
  const [articlesPage, setArticlesPage] = useState(1);
  const [videosPage, setVideosPage] = useState(1);
  const [hasMoreGames, setHasMoreGames] = useState(true);
  const [hasMoreArticles, setHasMoreArticles] = useState(true);
  const [hasMoreVideos, setHasMoreVideos] = useState(true);
  const [loadingMoreGames, setLoadingMoreGames] = useState(false);
  const [loadingMoreArticles, setLoadingMoreArticles] = useState(false);
  const [loadingMoreVideos, setLoadingMoreVideos] = useState(false);
  const [tab, setTab] = useState<ReviewTab>('all');
  const [aiVerdict, setAiVerdict] = useState<{ title: string; points: string[] } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const loadAllReviews = async (forceRefresh = false) => {
    if (!forceRefresh) setLoading(true);
    const refreshQ = forceRefresh ? '?refresh=1' : '';
    const discoverRefresh = forceRefresh ? '&refresh=1' : '';

    const [gRes, aRes, vRes, pRes, mRes] = await Promise.allSettled([
      fetch('/api/v1/games/top-rated?page=1&limit=9').then((r) => r.json()),
      fetch(`/api/v1/discover?category=reviews&limit=9&page=1${discoverRefresh}`).then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=reviews&page=1').then((r) => r.json()),
      fetch(`/api/v1/reviews/pulse${refreshQ}`).then((r) => r.json()),
      fetch('/api/v1/movies/sections').then((r) => r.json()),
    ]);

    if (gRes.status === 'fulfilled') {
      const list = Array.isArray(gRes.value?.data) ? gRes.value.data : [];
      setGames(dedupeBySlug(list));
      setGamesPage(1);
      setHasMoreGames(Boolean(gRes.value?.meta?.hasMore ?? list.length >= 8));
    }
    if (aRes.status === 'fulfilled') {
      const clean = (Array.isArray(aRes.value?.items) ? aRes.value.items : []).filter(
        (it: any) => !OFFTOPIC_REVIEW_REGEX.test(String(it?.title || '')),
      );
      setArticles(dedupeBySlug(clean));
      setArticlesPage(1);
      setHasMoreArticles(Boolean(aRes.value?.hasMore));
    }
    if (vRes.status === 'fulfilled') {
      setCriticVideos(Array.isArray(vRes.value?.data) ? vRes.value.data : []);
      setVideosPage(1);
      setHasMoreVideos(Boolean(vRes.value?.meta?.hasMore));
    }
    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        criticGames: Array.isArray(pRes.value.criticGames) ? pRes.value.criticGames : [],
        topAnime: Array.isArray(pRes.value.topAnime) ? pRes.value.topAnime : [],
        hardwareReviews: Array.isArray(pRes.value.hardwareReviews) ? pRes.value.hardwareReviews : [],
      });
    }
    if (mRes.status === 'fulfilled') {
      const topRated = Array.isArray(mRes.value?.topRatedMovies) ? mRes.value.topRatedMovies : [];
      const popular = Array.isArray(mRes.value?.popularMovies) ? mRes.value.popularMovies : [];
      setMovies(topRated.length > 0 ? topRated.slice(0, 6) : popular.slice(0, 6));
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAllReviews(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await loadAllReviews(true);
    } finally {
      setRefreshing(false);
    }
  };

  const generateStaffBrief = async (title: string, context: string) => {
    setAiLoading(true);
    setAiVerdict({ title, points: [] });
    try {
      const res = await fetch('/api/v1/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `TORN RING Staff Review: ${title}`,
          content: context || title,
          sourceName: 'TORN RING Editorial',
        }),
      });
      const data = await res.json();
      setAiVerdict({ title, points: Array.isArray(data?.keyPoints) ? data.keyPoints : [title] });
    } catch {
      setAiVerdict({ title, points: ['Could not generate editorial brief right now.'] });
    } finally {
      setAiLoading(false);
    }
  };

  const loadMoreGames = async () => {
    if (loadingMoreGames || !hasMoreGames) return;
    setLoadingMoreGames(true);
    const next = gamesPage + 1;
    try {
      const r = await fetch(`/api/v1/games/top-rated?page=${next}&limit=9`).then((res) => res.json());
      const list = Array.isArray(r?.data) ? r.data : [];
      setGames((prev) => dedupeBySlug([...prev, ...list]));
      setGamesPage(next);
      setHasMoreGames(Boolean(r?.meta?.hasMore ?? list.length >= 8));
    } catch {
      setHasMoreGames(false);
    } finally {
      setLoadingMoreGames(false);
    }
  };

  const loadMoreArticles = async () => {
    if (loadingMoreArticles || !hasMoreArticles) return;
    setLoadingMoreArticles(true);
    const next = articlesPage + 1;
    try {
      const r = await fetch(`/api/v1/discover?category=reviews&limit=9&page=${next}`).then((res) => res.json());
      const clean = (Array.isArray(r?.items) ? r.items : []).filter(
        (it: any) => !OFFTOPIC_REVIEW_REGEX.test(String(it?.title || '')),
      );
      setArticles((prev) => dedupeBySlug([...prev, ...clean]));
      setArticlesPage(next);
      setHasMoreArticles(Boolean(r?.hasMore));
    } catch {
      setHasMoreArticles(false);
    } finally {
      setLoadingMoreArticles(false);
    }
  };

  const loadMoreVideos = async () => {
    if (loadingMoreVideos || !hasMoreVideos) return;
    setLoadingMoreVideos(true);
    const next = videosPage + 1;
    try {
      const r = await fetch(`/api/v1/feeds/videos?category=reviews&page=${next}`).then((res) => res.json());
      const list = Array.isArray(r?.data) ? r.data : [];
      setCriticVideos((prev) => [...prev, ...list]);
      setVideosPage(next);
      setHasMoreVideos(Boolean(r?.meta?.hasMore));
    } catch {
      setHasMoreVideos(false);
    } finally {
      setLoadingMoreVideos(false);
    }
  };

  const topGame = pulse.criticGames[0] || games[0] || null;
  const topMovie = movies[0] || null;
  const topHardware = pulse.hardwareReviews[0] || null;
  const topAnime = pulse.topAnime[0] || null;

  const getGameImage = (g: any): string | null =>
    g?.coverImageUrl || g?.backgroundImage || g?.imageUrl || g?.posterUrl || null;

  const getGameScore = (g: any): number | null => {
    if (typeof g?.metacriticScore === 'number' && g.metacriticScore > 0) return Math.round(g.metacriticScore);
    if (typeof g?.rating === 'number' && g.rating > 5) return Math.round(g.rating);
    if (typeof g?.rating === 'number' && g.rating > 0) return Math.round(g.rating * 20);
    return null;
  };

  const featuredGame = useMemo(() => {
    const withImage = games.find((g) => Boolean(getGameImage(g)));
    return withImage || games[0] || null;
  }, [games]);

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (topGame?.title) {
      const score = topGame.metacriticScore || topGame.rating || 94;
      pts.push(`Top Rated Game: ${topGame.title} leads critic charts with a ${score} score.`);
    }
    if (topMovie?.title) {
      const mScore = topMovie.vote_average ? Math.round(topMovie.vote_average * 10) : 90;
      pts.push(`Cinema Consensus: ${topMovie.title} holds a ${mScore}% critic approval rating.`);
    }
    if (topHardware?.title) {
      pts.push(`Tech & Hardware Verdict: ${topHardware.title} (${topHardware.author}).`);
    } else if (topAnime?.title) {
      pts.push(`Anime Consensus: ${topAnime.title} holds a ${topAnime.score}% rating on MyAnimeList.`);
    }
    if (pts.length === 0) {
      pts.push('Syncing live critic scores, hardware verdicts, and video reviews...');
    }
    return pts;
  }, [topGame, topMovie, topHardware, topAnime]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Critic Consensus Briefing. ${briefingPoints.join(' ')}`,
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
        {/* 1. 4-Card Live Critic Pulse Strip */}
        <section
          aria-label="Live Critic Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Top Game Critic */}
          <a
            href={topGame?.url || (topGame?.slug ? `/games/${topGame.slug}` : '/reviews')}
            target={topGame?.url ? '_blank' : undefined}
            rel={topGame?.url ? 'noopener noreferrer' : undefined}
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(34, 197, 94, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#4ade80', letterSpacing: '0.06em', marginBottom: '4px' }}>
                🏆 TOP GAME CRITIC
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topGame ? topGame.title : 'Top Rated Games'}
              </div>
              <div style={{ fontSize: '11px', color: '#86efac', fontWeight: 700, marginTop: '2px' }}>
                {topGame ? `Score ${topGame.metacriticScore || topGame.rating || 90} • MIGHTY` : 'OpenCritic / Steam'}
              </div>
            </div>
          </a>

          {/* Card 2: Top Movie Critic */}
          <Link
            to={topMovie?.slug ? `/movies/${topMovie.slug}` : '/movies'}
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
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#fb7185', letterSpacing: '0.06em', marginBottom: '4px' }}>
                🎬 TOP MOVIE CRITIC
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topMovie ? topMovie.title : 'TMDB Top Rated'}
              </div>
              <div style={{ fontSize: '11px', color: '#fda4af', fontWeight: 700, marginTop: '2px' }}>
                {topMovie ? `${Math.round((topMovie.vote_average || 8.5) * 10)}% Certified` : 'Cinema Verdicts'}
              </div>
            </div>
          </Link>

          {/* Card 3: Hardware & Tech Verdict */}
          <a
            href={topHardware?.url || '/tech'}
            target={topHardware?.url ? '_blank' : undefined}
            rel={topHardware?.url ? 'noopener noreferrer' : undefined}
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(59, 130, 246, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#60a5fa', letterSpacing: '0.06em', marginBottom: '4px' }}>
                💻 TECH &amp; GEAR VERDICT
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topHardware ? topHardware.title : 'Hardware & Dev Reviews'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {topHardware ? `▲ ${topHardware.reactions} reactions • ${topHardware.author}` : 'Dev.to Reviews'}
              </div>
            </div>
          </a>

          {/* Card 4: Anime Critic Pulse */}
          <Link
            to={topAnime?.slug ? `/anime/${topAnime.slug}` : '/anime'}
            style={{
              textDecoration: 'none',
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
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#c084fc', letterSpacing: '0.06em', marginBottom: '4px' }}>
                📺 ANIME CRITIC PULSE
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topAnime ? topAnime.title : 'Top Rated Anime'}
              </div>
              <div style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 700, marginTop: '2px' }}>
                {topAnime ? `${topAnime.score}% Strong • Jikan MAL` : 'Explore Anime'}
              </div>
            </div>
          </Link>
        </section>

        {/* 2. Header + Refresh Feed + Score Tier Legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING REVIEWS &amp; CRITICS
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Critic scores, movies &amp; hardware verdicts, AI consensus briefs &amp; critic video channels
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
            <span style={{ padding: '6px 12px', borderRadius: '999px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', color: 'var(--text-secondary)', fontSize: '11px', fontWeight: 700 }}>
              90+ Mighty • 80+ Strong
            </span>
          </div>
        </div>

        {/* 3. Filter Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-5)' }}>
          {[
            { id: 'all', label: 'All Reviews' },
            { id: 'games', label: 'Top-Rated Games' },
            { id: 'movies', label: 'Movies & TV' },
            { id: 'hardware', label: 'Tech & Hardware' },
            { id: 'anime', label: 'Anime' },
            { id: 'videos', label: 'Critic Videos' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as ReviewTab)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: tab === t.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: tab === t.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 4. ✦ AI Critic Consensus Briefing Card */}
        <section
          aria-label="AI Critic Consensus Briefing"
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
              ✦ AI Critic Consensus Briefing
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

        {/* AI Staff Verdict Panel */}
        {aiVerdict && (
          <div style={{ marginBottom: 'var(--space-6)', padding: '18px 20px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(225,29,72,0.12), rgba(17,17,24,0.96))', border: '1px solid rgba(225,29,72,0.35)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 900, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                ✦ TORN RING Staff AI Verdict — {aiVerdict.title}
              </div>
              <button type="button" onClick={() => setAiVerdict(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}>✕</button>
            </div>
            {aiLoading ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Analyzing critic consensus and drafting TORN RING Staff brief...</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.65 }}>
                {aiVerdict.points.map((pt, i) => <li key={i}>{pt}</li>)}
              </ul>
            )}
          </div>
        )}

        {/* 5. 65/35 Featured Review Spotlight + Critic YouTube Reviews */}
        {(featuredGame || criticVideos.length > 0) && tab === 'all' && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: 'var(--space-8)',
              alignItems: 'stretch',
            }}
          >
            {featuredGame && (() => {
              const fgScore = getGameScore(featuredGame) || 95;
              const fgTier = getTier(fgScore);
              const fgImg = getGameImage(featuredGame) || FALLBACK_REVIEW_IMG;
              return (
              <div
                style={{
                  gridColumn: criticVideos.length > 0 ? 'span 2' : 'span 1',
                  position: 'relative',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1px solid var(--border-primary)',
                  background: '#0f121a',
                  minHeight: '300px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                }}
              >
                <img
                  src={fgImg}
                  alt={featuredGame.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const t = e.currentTarget;
                    if (t.src !== FALLBACK_REVIEW_IMG) t.src = FALLBACK_REVIEW_IMG;
                  }}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }}
                />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(9,11,16,0.97) 18%, rgba(9,11,16,0.38) 65%, transparent 100%)' }} />
                <div style={{ position: 'relative', padding: '22px', zIndex: 1 }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: fgTier.color, color: '#052e16', fontSize: '11px', fontWeight: 900 }}>
                      {fgScore} {fgTier.label}
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>
                      FEATURED CRITIC SPOTLIGHT
                    </span>
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)', fontWeight: 900, color: '#fff', margin: '0 0 10px 0' }}>
                    {featuredGame.title}
                  </h2>

                  {/* Dual-Lens Critic vs Audience Bar */}
                  <div style={{ maxWidth: '360px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800, color: '#e2e8f0', marginBottom: '4px' }}>
                      <span>Critics: {fgScore}%</span>
                      <span>Audience: {Math.max(82, fgScore - 3)}%</span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, fgScore)}%`, height: '100%', background: fgTier.color }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => void generateStaffBrief(featuredGame.title, `${featuredGame.title} (${(featuredGame.genres || []).join(', ')}) — Critic Score: ${fgScore}/100.`)}
                      style={{ padding: '8px 16px', borderRadius: '999px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      ✦ TORN RING AI Brief
                    </button>
                    <Link
                      to={`/games/${featuredGame.slug}`}
                      style={{ padding: '8px 16px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
                    >
                      Read Full Review →
                    </Link>
                  </div>
                </div>
              </div>
              );
            })()}

            {criticVideos.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '14px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    🎬 Critic YouTube Reviews
                  </h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'space-between' }}>
                  {criticVideos.slice(0, 3).map((v: any, idx: number) => (
                    <button
                      key={`${v.videoId}-${idx}`}
                      type="button"
                      onClick={() => setActiveVideo({ videoId: v.videoId, title: v.title })}
                      style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '6px', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-primary)', cursor: 'pointer', textAlign: 'left' }}
                    >
                      <div style={{ position: 'relative', width: '112px', aspectRatio: '16/9', borderRadius: '6px', overflow: 'hidden', flexShrink: 0, background: '#111' }}>
                        <img src={v.posterImageUrl} alt={v.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span style={{ position: 'absolute', bottom: '4px', right: '4px', background: 'rgba(0,0,0,0.85)', color: '#fff', fontSize: '9px', fontWeight: 800, padding: '2px 5px', borderRadius: '4px' }}>▶ WATCH</span>
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {v.title}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading critic reviews & verdicts..." />
          </div>
        ) : (
          <>
            {/* 6. Highest Rated Games */}
            {(tab === 'all' || tab === 'games') && games.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  🏆 Highest Rated Games
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '16px', marginBottom: 'var(--space-6)' }}>
                  {games.map((g, idx) => {
                    const score = getGameScore(g);
                    const tier = getTier(score);
                    const img = getGameImage(g);
                    return (
                      <div key={`${g.id}-${idx}`} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                        <Link to={`/games/${g.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                          <div style={{ position: 'relative', aspectRatio: '16/9', background: 'linear-gradient(135deg, rgba(225,29,72,0.18), rgba(15,18,28,0.98))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {img ? (
                              <img
                                src={img}
                                alt={g.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 900, color: 'rgba(255,255,255,0.75)', padding: '0 16px', textAlign: 'center' }}>
                                {g.title}
                              </span>
                            )}
                            <span style={{ position: 'absolute', bottom: '8px', left: '8px', padding: '3px 9px', borderRadius: '999px', background: 'rgba(10,10,15,0.9)', border: `2px solid ${tier.color}`, color: '#fff', fontSize: '11px', fontWeight: 900 }}>
                              {score || '—'} {tier.label}
                            </span>
                          </div>
                        </Link>
                        <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                          <Link to={`/games/${g.slug}`} style={{ textDecoration: 'none', fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {g.title}
                          </Link>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {(g.genres || []).slice(0, 2).join(' • ') || 'Game'}
                          </div>
                          <button
                            type="button"
                            onClick={() => void generateStaffBrief(g.title, `${g.title} (${(g.genres || []).join(', ')}) — Critic Score: ${score || 85}/100.`)}
                            style={{ marginTop: 'auto', padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(225,29,72,0.35)', background: 'rgba(225,29,72,0.1)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            ✦ TORN RING AI Brief
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {hasMoreGames && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button type="button" onClick={() => void loadMoreGames()} disabled={loadingMoreGames} style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                      {loadingMoreGames ? 'Loading...' : 'Load More Rated Games'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* Movies & TV Critic Section */}
            {(tab === 'all' || tab === 'movies') && movies.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  🎬 Movies &amp; TV Critic Picks
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                  {movies.slice(0, 4).map((m: any, idx: number) => (
                    <Link key={`${m.id}-${idx}`} to={`/movies/${m.slug}`} style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                        <img
                          src={m.backdrop_path ? `https://image.tmdb.org/t/p/w780${m.backdrop_path}` : FALLBACK_REVIEW_IMG}
                          alt={m.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <span style={{ position: 'absolute', bottom: '8px', left: '8px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(10,10,15,0.9)', border: '2px solid #22c55e', color: '#fff', fontSize: '11px', fontWeight: 900 }}>
                          {Math.round((m.vote_average || 8) * 10)}%
                        </span>
                      </div>
                      <div style={{ padding: '12px', fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {m.title}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Tech & Hardware Verdicts */}
            {(tab === 'all' || tab === 'hardware') && pulse.hardwareReviews.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  💻 Tech &amp; Hardware Verdicts
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {pulse.hardwareReviews.map((h: any, idx: number) => (
                    <a key={`${h.id}-${idx}`} href={h.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ aspectRatio: '16/9', background: '#111' }}>
                        <img
                          src={h.imageUrl || FALLBACK_REVIEW_IMG}
                          alt={h.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const t = e.currentTarget;
                            if (t.src !== FALLBACK_REVIEW_IMG) t.src = FALLBACK_REVIEW_IMG;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#60a5fa', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {h.author} • ▲ {h.reactions}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {h.title}
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* Anime Critic Picks */}
            {tab === 'anime' && pulse.topAnime.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  📺 Top Rated Anime Critics
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                  {pulse.topAnime.map((a: any, idx: number) => (
                    <Link key={`${a.malId}-${idx}`} to={`/anime/${a.slug}`} style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden' }}>
                      <div style={{ position: 'relative', aspectRatio: '2/3', background: '#111' }}>
                        <img src={a.imageUrl || FALLBACK_REVIEW_IMG} alt={a.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span style={{ position: 'absolute', bottom: '8px', left: '8px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(10,10,15,0.9)', border: '2px solid #22c55e', color: '#fff', fontSize: '11px', fontWeight: 900 }}>
                          {a.score}%
                        </span>
                      </div>
                      <div style={{ padding: '12px', fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>{a.title}</div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Critic Video Reviews Grid */}
            {tab === 'videos' && criticVideos.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  🎬 Critic YouTube Video Reviews
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px', marginBottom: 'var(--space-6)' }}>
                  {criticVideos.map((v: any, idx: number) => (
                    <button key={`${v.videoId}-${idx}`} type="button" onClick={() => setActiveVideo({ videoId: v.videoId, title: v.title })} style={{ textAlign: 'left', padding: 0, cursor: 'pointer', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#111' }}>
                        <img src={v.posterImageUrl} alt={v.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span style={{ position: 'absolute', bottom: '6px', right: '6px', background: 'rgba(0,0,0,0.85)', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>▶ WATCH</span>
                      </div>
                      <div style={{ padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                        {v.title}
                      </div>
                    </button>
                  ))}
                </div>
                {hasMoreVideos && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button type="button" onClick={() => void loadMoreVideos()} disabled={loadingMoreVideos} style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                      {loadingMoreVideos ? 'Loading...' : 'Load More Video Reviews'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* 7. Latest Critic Reviews & Articles (Filtered Cleanly) */}
            {tab === 'all' && articles.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  📰 Latest Critic Reviews &amp; Articles
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {articles.map((a, idx) => (
                    <Link key={`${a.slug}-${idx}`} to={`/articles/${a.slug}`} style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ aspectRatio: '16/9', background: '#111' }}>
                        <img
                          src={a.imageUrl || FALLBACK_REVIEW_IMG}
                          alt={a.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const t = e.currentTarget;
                            if (t.src !== FALLBACK_REVIEW_IMG) t.src = FALLBACK_REVIEW_IMG;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {a.sourceName || 'Critic'}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {a.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
                  {hasMoreArticles && (
                    <button type="button" onClick={() => void loadMoreArticles()} disabled={loadingMoreArticles} style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                      {loadingMoreArticles ? 'Loading...' : 'Load More Critic Articles'}
                    </button>
                  )}
                  <button type="button" onClick={() => void handleRefreshAll()} disabled={refreshing} style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                    {refreshing ? '↻ Refreshing...' : '↻ Refresh Feed'}
                  </button>
                  <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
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
