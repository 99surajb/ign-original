import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

interface MatchItem {
  id: string;
  slug: string;
  league: string;
  leagueLogo?: string | null;
  team1: string;
  team2: string;
  team1Logo?: string | null;
  team2Logo?: string | null;
  score1: number | null;
  score2: number | null;
  status: string;
  startTime: string;
  game: string;
  streamUrl?: string | null;
}

const FALLBACK_ESPORTS_IMG =
  'https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg';

function TeamBadge({ name, logo, size = 32 }: { name: string; logo?: string | null; size?: number }) {
  const label = (name || 'TBD').trim() || 'TBD';
  const initials = label === 'TBD' ? '?' : label.slice(0, 2).toUpperCase();
  if (logo) {
    return (
      <img
        src={logo}
        alt={label}
        loading="lazy"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '8px',
          objectFit: 'contain',
          background: 'rgba(255,255,255,0.06)',
          padding: '3px',
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '8px',
        background: 'linear-gradient(135deg, rgba(225,29,72,0.22), rgba(30,36,50,0.95))',
        border: '1px solid var(--border-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${Math.max(10, Math.round(size * 0.36))}px`,
        fontWeight: 900,
        color: '#fff',
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

function formatCountdown(startTime?: string): string {
  if (!startTime) return 'Scheduled';
  const diffMin = Math.round((new Date(startTime).getTime() - Date.now()) / 60000);
  if (Number.isNaN(diffMin)) return 'Scheduled';
  if (diffMin <= 0) return 'Starting Soon';
  if (diffMin < 60) return `In ${diffMin}m`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return hrs < 24 ? `In ${hrs}h ${mins}m` : new Date(startTime).toLocaleDateString();
}

export default function EsportsPage() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [visibleMatches, setVisibleMatches] = useState(12);
  const [news, setNews] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{ openDota: any[]; reddit: any[] }>({ openDota: [], reddit: [] });
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'upcoming'>('all');
  const [gameFilter, setGameFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [votes, setVotes] = useState<{ t1: number; t2: number; voted?: 1 | 2 }>({ t1: 62, t2: 38 });
  const [speaking, setSpeaking] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const loadAllEsports = async (forceRefresh = false) => {
    if (!forceRefresh) setLoading(true);
    const refreshQ = forceRefresh ? '?refresh=1' : '';
    const discoverRefresh = forceRefresh ? '&refresh=1' : '';

    const [mRes, pRes, vRes, nRes] = await Promise.allSettled([
      fetch('/api/v1/esports').then((r) => r.json()),
      fetch(`/api/v1/esports/pulse${refreshQ}`).then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=esports&page=1').then((r) => r.json()),
      fetch(`/api/v1/discover?category=esports&limit=6&page=1${discoverRefresh}`).then((r) => r.json()),
    ]);

    if (mRes.status === 'fulfilled' && Array.isArray(mRes.value?.data)) {
      setMatches(mRes.value.data);
    }
    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        openDota: Array.isArray(pRes.value.openDota) ? pRes.value.openDota : [],
        reddit: Array.isArray(pRes.value.reddit) ? pRes.value.reddit : [],
      });
    }
    if (vRes.status === 'fulfilled' && Array.isArray(vRes.value?.data)) {
      setVideos(vRes.value.data.slice(0, 4));
    }
    if (nRes.status === 'fulfilled') {
      setNews(Array.isArray(nRes.value?.items) ? nRes.value.items : []);
      setNewsPage(1);
      setHasMoreNews(Boolean(nRes.value?.hasMore));
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAllEsports(false);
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
      await loadAllEsports(true);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMoreNews = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const d = await fetch(`/api/v1/discover?category=esports&limit=6&page=${next}`).then((r) => r.json());
      setNews((prev) => [...prev, ...(Array.isArray(d?.items) ? d.items : [])]);
      setNewsPage(next);
      setHasMoreNews(Boolean(d?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const games = useMemo(
    () => ['All', ...Array.from(new Set(matches.map((m) => m.game).filter(Boolean)))],
    [matches],
  );

  const filtered = useMemo(
    () =>
      matches.filter((m) => {
        const matchStatus =
          statusFilter === 'all'
            ? true
            : statusFilter === 'running'
              ? m.status === 'running'
              : m.status !== 'running';
        const matchGame = gameFilter === 'All' ? true : m.game === gameFilter;
        return matchStatus && matchGame;
      }),
    [matches, statusFilter, gameFilter],
  );

  const liveMatches = useMemo(() => matches.filter((m) => m.status === 'running'), [matches]);
  const upcomingMatches = useMemo(() => matches.filter((m) => m.status !== 'running'), [matches]);
  const liveCount = liveMatches.length;

  const featuredMatch = liveMatches[0] || upcomingMatches[0] || null;
  const topOpenDota = pulse.openDota[0] || null;
  const nextUpcoming = upcomingMatches[0] || null;
  const topReddit = pulse.reddit[0] || null;

  const totalVotes = votes.t1 + votes.t2;
  const pct1 = Math.round((votes.t1 / Math.max(1, totalVotes)) * 100);
  const pct2 = 100 - pct1;

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (featuredMatch) {
      pts.push(
        `Featured ${featuredMatch.status === 'running' ? 'Live' : 'Upcoming'} Clash: ${featuredMatch.team1 || 'TBD'} vs ${featuredMatch.team2 || 'TBD'} in ${featuredMatch.league || featuredMatch.game} (${featuredMatch.status === 'running' ? `${featuredMatch.score1 ?? 0} - ${featuredMatch.score2 ?? 0}` : formatCountdown(featuredMatch.startTime)}).`,
      );
    }
    if (topOpenDota) {
      pts.push(
        `OpenDota Pro Circuit: ${topOpenDota.radiantName} (${topOpenDota.radiantScore}) vs ${topOpenDota.direName} (${topOpenDota.direScore}) finished in ${topOpenDota.durationMin}m (${topOpenDota.leagueName}).`,
      );
    }
    if (topReddit?.title) {
      pts.push(`Community Buzz (${topReddit.subreddit}): ${topReddit.title}.`);
    } else if (news[0]?.title) {
      pts.push(`Esports Headline: ${news[0].title}.`);
    }
    if (pts.length === 0) {
      pts.push('Syncing live PandaScore brackets, OpenDota pro matches, and esports news...');
    }
    return pts;
  }, [featuredMatch, topOpenDota, topReddit, news]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Esports Briefing. ${briefingPoints.join(' ')}`,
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
        {/* 1. 4-Card Live Esports Pulse Strip */}
        <section
          aria-label="Live Esports Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Live Match */}
          <Link
            to={featuredMatch?.slug ? `/esports/${featuredMatch.slug}` : '/esports'}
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
                ● {featuredMatch?.status === 'running' ? 'LIVE MATCH' : 'TOP MATCH'}
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {featuredMatch ? `${featuredMatch.team1 || 'TBD'} vs ${featuredMatch.team2 || 'TBD'}` : 'Loading matches...'}
              </div>
              <div style={{ fontSize: '11px', color: '#fb7185', fontWeight: 700, marginTop: '2px' }}>
                {featuredMatch
                  ? featuredMatch.status === 'running'
                    ? `${featuredMatch.game} • ${featuredMatch.score1 ?? 0} - ${featuredMatch.score2 ?? 0}`
                    : `${featuredMatch.game} • ${formatCountdown(featuredMatch.startTime)}`
                  : 'PandaScore Live'}
              </div>
            </div>
            {featuredMatch && <TeamBadge name={featuredMatch.team1} logo={featuredMatch.team1Logo} size={36} />}
          </Link>

          {/* Card 2: OpenDota Pro */}
          <a
            href={topOpenDota?.url || 'https://www.opendota.com/matches'}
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
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#fb923c', letterSpacing: '0.06em', marginBottom: '4px' }}>
                🏆 OPENDOTA PRO
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topOpenDota ? `${topOpenDota.radiantName} vs ${topOpenDota.direName}` : 'Dota 2 Pro Circuit'}
              </div>
              <div style={{ fontSize: '11px', color: '#fdba74', fontWeight: 700, marginTop: '2px' }}>
                {topOpenDota ? `${topOpenDota.radiantScore}-${topOpenDota.direScore} • ${topOpenDota.durationMin}m` : 'Free Live Pro Stats'}
              </div>
            </div>
          </a>

          {/* Card 3: Next Upcoming */}
          <Link
            to={nextUpcoming?.slug ? `/esports/${nextUpcoming.slug}` : '/esports'}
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
                📅 NEXT UPCOMING
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {nextUpcoming ? `${nextUpcoming.team1 || 'TBD'} vs ${nextUpcoming.team2 || 'TBD'}` : 'Upcoming Brackets'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {nextUpcoming ? `${nextUpcoming.game} • ${formatCountdown(nextUpcoming.startTime)}` : 'Tournament Schedule'}
              </div>
            </div>
          </Link>

          {/* Card 4: Esports Buzz */}
          <a
            href={topReddit?.url || (news[0]?.slug ? `/articles/${news[0].slug}` : '/esports')}
            target={topReddit?.url ? '_blank' : undefined}
            rel={topReddit?.url ? 'noopener noreferrer' : undefined}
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
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#34d399', letterSpacing: '0.06em', marginBottom: '4px' }}>
                💬 ESPORTS BUZZ
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topReddit ? topReddit.title : news[0]?.title || 'Community Tournament Pulse'}
              </div>
              <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, marginTop: '2px' }}>
                {topReddit ? `▲ ${topReddit.ups.toLocaleString()} • ${topReddit.subreddit}` : news[0]?.sourceName || 'Live Coverage'}
              </div>
            </div>
          </a>
        </section>

        {/* 2. Header + Refresh Feed + View Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING ESPORTS
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Live matches, team logos, OpenDota pro stats, tournament highlights &amp; AI match briefings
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

            {liveCount > 0 && (
              <span style={{ padding: '6px 14px', borderRadius: '999px', background: 'rgba(229,9,20,0.16)', border: '1px solid var(--color-primary)', color: 'var(--color-primary)', fontSize: '12px', fontWeight: 800 }}>
                ● {liveCount} LIVE NOW
              </span>
            )}

            <div style={{ display: 'flex', padding: '3px', borderRadius: '999px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
              {(['cards', 'compact'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    border: 'none',
                    background: viewMode === mode ? 'var(--bg-tertiary)' : 'transparent',
                    color: viewMode === mode ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Status + Game Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-5)', alignItems: 'center' }}>
          {[
            { id: 'all', label: `All Matches (${matches.length})` },
            { id: 'running', label: `Live (${liveCount})` },
            { id: 'upcoming', label: `Upcoming (${matches.length - liveCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id as any);
                setVisibleMatches(12);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: statusFilter === tab.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: statusFilter === tab.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
          <span style={{ width: '1px', height: '22px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {games.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGameFilter(g);
                setVisibleMatches(12);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: gameFilter === g ? 'var(--bg-tertiary)' : 'transparent',
                color: gameFilter === g ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {/* 4. ✦ AI Esports Briefing Card */}
        <section
          aria-label="AI Esports Briefing"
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
              ✦ AI Esports Briefing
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

        {/* 5. 65/35 Featured Live Match Arena + Esports Highlights & VODs */}
        {(featuredMatch || videos.length > 0) && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: 'var(--space-8)',
              alignItems: 'stretch',
            }}
          >
            {featuredMatch && (
              <div
                style={{
                  gridColumn: videos.length > 0 ? 'span 2' : 'span 1',
                  borderRadius: '14px',
                  border: '1px solid rgba(225, 29, 72, 0.35)',
                  background: 'radial-gradient(circle at top, rgba(225,29,72,0.16), rgba(13,16,24,0.98) 70%)',
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ padding: '4px 10px', borderRadius: '6px', background: featuredMatch.status === 'running' ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: '#fff', fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em' }}>
                    {featuredMatch.status === 'running' ? '● LIVE' : 'UPCOMING'} • {featuredMatch.league || featuredMatch.game}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                    {featuredMatch.game}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '14px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <TeamBadge name={featuredMatch.team1} logo={featuredMatch.team1Logo} size={56} />
                    <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--text-primary)' }}>
                      {featuredMatch.team1 || 'TBD'}
                    </div>
                  </div>

                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 900, color: '#fff', letterSpacing: '0.04em' }}>
                    {featuredMatch.status === 'running'
                      ? `${featuredMatch.score1 ?? 0} - ${featuredMatch.score2 ?? 0}`
                      : 'VS'}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <TeamBadge name={featuredMatch.team2} logo={featuredMatch.team2Logo} size={56} />
                    <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--text-primary)' }}>
                      {featuredMatch.team2 || 'TBD'}
                    </div>
                  </div>
                </div>

                {/* Community Prediction Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800, marginBottom: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setVotes((v) => ({ t1: v.t1 + (v.voted === 1 ? 0 : 1), t2: v.t2, voted: 1 }))}
                      style={{ background: 'none', border: 'none', color: '#fb7185', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                    >
                      {pct1}% {featuredMatch.team1 || 'Team 1'} {votes.voted === 1 ? '✓' : ''}
                    </button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>FAN PICK</span>
                    <button
                      type="button"
                      onClick={() => setVotes((v) => ({ t1: v.t1, t2: v.t2 + (v.voted === 2 ? 0 : 1), voted: 2 }))}
                      style={{ background: 'none', border: 'none', color: '#60a5fa', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                    >
                      {votes.voted === 2 ? '✓ ' : ''}{featuredMatch.team2 || 'Team 2'} {pct2}%
                    </button>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: '#3b82f6', overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${pct1}%`, background: '#e11d48', transition: 'width 200ms ease' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {featuredMatch.streamUrl && (
                    <a
                      href={featuredMatch.streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ padding: '8px 16px', borderRadius: '999px', background: 'var(--color-primary)', color: '#fff', fontSize: '12px', fontWeight: 800, textDecoration: 'none' }}
                    >
                      ▶ Watch Stream
                    </a>
                  )}
                  <Link
                    to={`/esports/${featuredMatch.slug}`}
                    style={{ padding: '8px 16px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
                  >
                    Match Center →
                  </Link>
                </div>
              </div>
            )}

            {videos.length > 0 && (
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
                    🎬 Esports Highlights &amp; VODs
                  </h3>
                  <Link to="/videos" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                    All Videos →
                  </Link>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'space-between' }}>
                  {videos.slice(0, 3).map((v: any, idx: number) => (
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

        {/* 6. Live & Upcoming Matches */}
        <section style={{ marginBottom: 'var(--space-10)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
            🎮 Live &amp; Upcoming Matches
          </h2>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
              <LoadingSpinner size="lg" label="Loading live esports matches..." />
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-12)', color: 'var(--text-muted)' }}>
              No matches found for this filter.
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    viewMode === 'compact'
                      ? '1fr'
                      : 'repeat(auto-fill, minmax(310px, 1fr))',
                  gap: viewMode === 'compact' ? '8px' : '16px',
                  marginBottom: 'var(--space-6)',
                }}
              >
                {filtered.slice(0, visibleMatches).map((m) => {
                  const isLive = m.status === 'running';
                  const t1 = m.team1?.trim() || 'TBD';
                  const t2 = m.team2?.trim() || 'TBD';

                  if (viewMode === 'compact') {
                    return (
                      <Link
                        key={m.id}
                        to={`/esports/${m.slug}`}
                        style={{
                          textDecoration: 'none',
                          display: 'grid',
                          gridTemplateColumns: '120px 1fr auto 1fr 120px',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          background: 'var(--bg-surface)',
                          border: isLive ? '1px solid rgba(229,9,20,0.45)' : '1px solid var(--border-primary)',
                        }}
                      >
                        <span style={{ fontSize: '10px', fontWeight: 800, color: isLive ? '#ef4444' : 'var(--text-muted)', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {isLive ? '● LIVE' : 'UPCOMING'} • {m.game}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          <span>{t1}</span>
                          <TeamBadge name={t1} logo={m.team1Logo} size={24} />
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 900, color: '#fff', padding: '2px 8px', borderRadius: '6px', background: 'var(--bg-tertiary)' }}>
                          {isLive ? `${m.score1 ?? 0} - ${m.score2 ?? 0}` : 'VS'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          <TeamBadge name={t2} logo={m.team2Logo} size={24} />
                          <span>{t2}</span>
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'right' }}>
                          {m.startTime ? formatCountdown(m.startTime) : m.league}
                        </span>
                      </Link>
                    );
                  }

                  return (
                    <Link
                      key={m.id}
                      to={`/esports/${m.slug}`}
                      style={{
                        textDecoration: 'none',
                        padding: '16px',
                        borderRadius: '12px',
                        background: 'var(--bg-surface)',
                        border: isLive ? '1px solid rgba(229,9,20,0.45)' : '1px solid var(--border-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {m.game} {m.league ? `• ${m.league}` : ''}
                        </span>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: isLive ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                            color: isLive ? '#fff' : 'var(--text-muted)',
                            fontSize: '10px',
                            fontWeight: 800,
                            flexShrink: 0,
                          }}
                        >
                          {isLive ? '● LIVE' : 'UPCOMING'}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '10px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', textAlign: 'center' }}>
                          <TeamBadge name={t1} logo={m.team1Logo} size={36} />
                          <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.25 }}>
                            {t1}
                          </div>
                        </div>

                        <div style={{ fontSize: '12px', fontWeight: 900, color: isLive ? '#fb7185' : 'var(--text-muted)', padding: '4px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)' }}>
                          {isLive ? `${m.score1 ?? 0} - ${m.score2 ?? 0}` : 'VS'}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', textAlign: 'center' }}>
                          <TeamBadge name={t2} logo={m.team2Logo} size={36} />
                          <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.25 }}>
                            {t2}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <span>{m.startTime ? new Date(m.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'TBD'}</span>
                        <span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{formatCountdown(m.startTime)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {visibleMatches < filtered.length && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setVisibleMatches((v) => v + 12)}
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
                    Load More Matches ({filtered.length - visibleMatches} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* 7. OpenDota Pro Circuit (Free Key-Less API) */}
        {pulse.openDota.length > 0 && (
          <section style={{ marginBottom: 'var(--space-10)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              🏆 OpenDota Pro Circuit Results
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              {pulse.openDota.slice(0, 4).map((m: any) => (
                <a
                  key={m.matchId}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: 'none',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#fb923c', textTransform: 'uppercase' }}>
                    {m.leagueName} • {m.durationMin}m
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {m.radiantName} ({m.radiantScore}) vs {m.direName} ({m.direScore})
                  </div>
                  <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700 }}>
                    Winner: {m.radiantWin ? m.radiantName : m.direName} ↗
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 8. Latest Esports News */}
        {news.length > 0 && (
          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              📰 Latest Esports News
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {news.map((n: any, idx: number) => (
                <Link
                  key={`${n.slug}-${idx}`}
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
                      src={n.imageUrl || FALLBACK_ESPORTS_IMG}
                      alt={n.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const t = e.currentTarget;
                        if (t.src !== FALLBACK_ESPORTS_IMG) t.src = FALLBACK_ESPORTS_IMG;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ padding: '14px' }}>
                    <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      {n.sourceName || 'Esports'}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                      {n.title}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
              {hasMoreNews && (
                <button
                  type="button"
                  onClick={() => void loadMoreNews()}
                  disabled={loadingMoreNews}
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
                  {loadingMoreNews ? 'Loading...' : 'Load More Esports News'}
                </button>
              )}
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
