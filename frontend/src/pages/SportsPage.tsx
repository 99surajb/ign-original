import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const SPORTS_TABS = ['All Sports', 'Football', 'Basketball', 'Cricket', 'Formula 1', 'Tennis'];

const FALLBACK_SPORTS_IMG =
  'https://a.espncdn.com/photo/2024/0515/r1333297_1296x729_16-9.jpg';

function TeamCrest({ name, logo, size = 32 }: { name: string; logo?: string | null; size?: number }) {
  const label = (name || 'Team').trim() || 'Team';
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
          padding: '2px',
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
      {label.slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function SportsPage() {
  const [matches, setMatches] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{ epl: any[]; nba: any[]; f1Standings: any[] }>({
    epl: [],
    nba: [],
    f1Standings: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sportFilter, setSportFilter] = useState('All Sports');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [visibleMatches, setVisibleMatches] = useState(9);
  const [extraNews, setExtraNews] = useState<any[]>([]);
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [votes, setVotes] = useState<{ t1: number; t2: number; voted?: 1 | 2 }>({ t1: 58, t2: 42 });
  const [speaking, setSpeaking] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const loadAllSports = async (forceRefresh = false) => {
    if (!forceRefresh) setLoading(true);
    const refreshQ = forceRefresh ? '?refresh=1' : '';
    const discoverRefresh = forceRefresh ? '&refresh=1' : '';

    const [sRes, pRes, vRes, dRes] = await Promise.allSettled([
      fetch('/api/v1/feeds/sports').then((r) => r.json()),
      fetch(`/api/v1/sports/pulse${refreshQ}`).then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=sports&page=1').then((r) => r.json()),
      fetch(`/api/v1/discover?category=sports&limit=6&page=1${discoverRefresh}`).then((r) => r.json()),
    ]);

    if (sRes.status === 'fulfilled') {
      setMatches(Array.isArray(sRes.value?.matches) ? sRes.value.matches : []);
      setNews(Array.isArray(sRes.value?.news) ? sRes.value.news : []);
    }
    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        epl: Array.isArray(pRes.value.epl) ? pRes.value.epl : [],
        nba: Array.isArray(pRes.value.nba) ? pRes.value.nba : [],
        f1Standings: Array.isArray(pRes.value.f1Standings) ? pRes.value.f1Standings : [],
      });
    }
    if (vRes.status === 'fulfilled') {
      setVideos(Array.isArray(vRes.value?.data) ? vRes.value.data : []);
    }
    if (dRes.status === 'fulfilled') {
      setExtraNews(Array.isArray(dRes.value?.items) ? dRes.value.items : []);
      setNewsPage(1);
      setHasMoreNews(Boolean(dRes.value?.hasMore));
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAllSports(false);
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
      await loadAllSports(true);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMoreNews = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const r = await fetch(`/api/v1/discover?category=sports&limit=6&page=${next}`).then((res) => res.json());
      setExtraNews((prev) => [...prev, ...(Array.isArray(r?.items) ? r.items : [])]);
      setNewsPage(next);
      setHasMoreNews(Boolean(r?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const filteredMatches = useMemo(
    () =>
      matches.filter((m) => {
        const okSport = sportFilter === 'All Sports' || m.sport === sportFilter;
        const okStatus = statusFilter === 'all' || m.status === statusFilter;
        return okSport && okStatus;
      }),
    [matches, sportFilter, statusFilter],
  );

  const combinedNews = useMemo(
    () => [
      ...news.filter((n) => sportFilter === 'All Sports' || n.sport === sportFilter),
      ...extraNews,
    ],
    [news, extraNews, sportFilter],
  );

  const liveCount = matches.filter((m) => m.status === 'live').length;
  const topCricket = matches.find((m) => m.sport === 'Cricket') || null;
  const topEpl = pulse.epl[0] || null;
  const topNba = pulse.nba[0] || null;
  const topF1 = pulse.f1Standings[0] || null;

  const featuredMatch = useMemo(() => {
    const liveMatch = matches.find((m) => m.status === 'live');
    if (liveMatch) return liveMatch;
    if (topEpl) {
      return {
        sport: 'Football',
        league: 'Premier League',
        status: topEpl.state === 'in' ? 'live' : 'upcoming',
        homeTeam: topEpl.homeTeam,
        awayTeam: topEpl.awayTeam,
        homeScore: topEpl.state === 'pre' ? null : topEpl.homeScore,
        awayScore: topEpl.state === 'pre' ? null : topEpl.awayScore,
        homeLogo: topEpl.homeLogo,
        awayLogo: topEpl.awayLogo,
        venue: topEpl.venue || topEpl.status,
        statusDetail: topEpl.status,
      };
    }
    return matches[0] || null;
  }, [matches, topEpl]);

  const totalVotes = votes.t1 + votes.t2;
  const pct1 = Math.round((votes.t1 / Math.max(1, totalVotes)) * 100);
  const pct2 = 100 - pct1;

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (topCricket) {
      pts.push(
        `Cricket Pulse: ${topCricket.homeTeam} vs ${topCricket.awayTeam} (${topCricket.league || 'International'}) — ${topCricket.statusDetail || topCricket.status}.`,
      );
    }
    if (topEpl) {
      pts.push(
        `Premier League: ${topEpl.homeTeam} ${topEpl.state === 'pre' ? 'vs' : `${topEpl.homeScore}-${topEpl.awayScore}`} ${topEpl.awayTeam} (${topEpl.status}).`,
      );
    } else if (matches[0]) {
      pts.push(
        `Matchday Highlight: ${matches[0].homeTeam} vs ${matches[0].awayTeam} in ${matches[0].league || matches[0].sport}.`,
      );
    }
    if (topF1) {
      pts.push(
        `NBA & F1: ${topNba ? `${topNba.homeTeam} vs ${topNba.awayTeam} (${topNba.status}); ` : ''}${topF1.driverName} leads F1 Championship with ${topF1.points} pts (${topF1.constructor}).`,
      );
    } else if (combinedNews[0]?.title) {
      pts.push(`Top Story: ${combinedNews[0].title}.`);
    }
    if (pts.length === 0) {
      pts.push('Syncing live Football, NBA, Cricket, and Formula 1 scoreboards...');
    }
    return pts;
  }, [topCricket, topEpl, topNba, topF1, matches, combinedNews]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Sports Briefing. ${briefingPoints.join(' ')}`,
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
        {/* 1. 4-Card Live Sports Pulse Strip */}
        <section
          aria-label="Live Sports Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Cricket */}
          <button
            type="button"
            onClick={() => setSportFilter('Cricket')}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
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
                🏏 LIVE CRICKET
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topCricket ? `${topCricket.homeTeam} vs ${topCricket.awayTeam}` : 'International & IPL Cricket'}
              </div>
              <div style={{ fontSize: '11px', color: '#fb7185', fontWeight: 700, marginTop: '2px' }}>
                {topCricket ? (topCricket.statusDetail || topCricket.league) : 'View Cricket Hub →'}
              </div>
            </div>
          </button>

          {/* Card 2: Premier League */}
          <button
            type="button"
            onClick={() => setSportFilter('Football')}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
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
                ⚽ PREMIER LEAGUE • ESPN
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topEpl ? `${topEpl.homeTeam} ${topEpl.state === 'pre' ? 'vs' : `${topEpl.homeScore}-${topEpl.awayScore}`} ${topEpl.awayTeam}` : 'EPL & UCL Fixtures'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {topEpl ? topEpl.status : 'Live Football Center'}
              </div>
            </div>
            {topEpl && <TeamCrest name={topEpl.homeTeam} logo={topEpl.homeLogo} size={34} />}
          </button>

          {/* Card 3: NBA Live */}
          <button
            type="button"
            onClick={() => setSportFilter('Basketball')}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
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
                🏀 NBA LIVE • ESPN
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topNba ? `${topNba.homeTeam} ${topNba.state === 'pre' ? 'vs' : `${topNba.homeScore}-${topNba.awayScore}`} ${topNba.awayTeam}` : 'NBA Scoreboard'}
              </div>
              <div style={{ fontSize: '11px', color: '#fdba74', fontWeight: 700, marginTop: '2px' }}>
                {topNba ? topNba.status : 'View Basketball →'}
              </div>
            </div>
            {topNba && <TeamCrest name={topNba.homeTeam} logo={topNba.homeLogo} size={34} />}
          </button>

          {/* Card 4: F1 Standings */}
          <button
            type="button"
            onClick={() => setSportFilter('Formula 1')}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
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
                🏎️ F1 STANDINGS • JOLPICA
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topF1 ? `#1 ${topF1.driverName} • ${topF1.points} pts` : 'Formula 1 Championship'}
              </div>
              <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, marginTop: '2px' }}>
                {topF1 ? `${topF1.constructor} • ${topF1.wins} wins` : 'Live Grid & Standings'}
              </div>
            </div>
          </button>
        </section>

        {/* 2. Header + Refresh Feed + View Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING GLOBAL SPORTS
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Live scoreboards, F1 standings, Cricket &amp; NBA pulse, highlights &amp; AI matchday briefings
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

        {/* 3. Sport + Status Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-5)', alignItems: 'center' }}>
          {SPORTS_TABS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setSportFilter(sp);
                setVisibleMatches(9);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: sportFilter === sp ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: sportFilter === sp ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sp}
            </button>
          ))}
          <span style={{ width: '1px', height: '22px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {(['all', 'live', 'upcoming', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setVisibleMatches(9);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: statusFilter === st ? 'var(--bg-tertiary)' : 'transparent',
                color: statusFilter === st ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        {/* 4. ✦ AI Sports Briefing Card */}
        <section
          aria-label="AI Sports Briefing"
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
              ✦ AI Sports Briefing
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

        {/* 5. 65/35 Featured Matchday Arena + 3-Card Sports Highlights & Clips */}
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
                  <span style={{ padding: '4px 10px', borderRadius: '6px', background: featuredMatch.status === 'live' ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: '#fff', fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em' }}>
                    {featuredMatch.status === 'live' ? '● LIVE' : String(featuredMatch.status || 'SCHEDULED').toUpperCase()} • {featuredMatch.league || featuredMatch.sport}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                    {featuredMatch.venue || featuredMatch.statusDetail || featuredMatch.sport}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '14px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <TeamCrest name={featuredMatch.homeTeam} logo={featuredMatch.homeLogo} size={56} />
                    <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--text-primary)' }}>
                      {featuredMatch.homeTeam}
                    </div>
                  </div>

                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 900, color: '#fff', letterSpacing: '0.04em' }}>
                    {featuredMatch.homeScore !== null && featuredMatch.homeScore !== undefined
                      ? `${featuredMatch.homeScore} - ${featuredMatch.awayScore}`
                      : 'VS'}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <TeamCrest name={featuredMatch.awayTeam} logo={featuredMatch.awayLogo} size={56} />
                    <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--text-primary)' }}>
                      {featuredMatch.awayTeam}
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800, marginBottom: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setVotes((v) => ({ t1: v.t1 + (v.voted === 1 ? 0 : 1), t2: v.t2, voted: 1 }))}
                      style={{ background: 'none', border: 'none', color: '#fb7185', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                    >
                      {pct1}% {featuredMatch.homeTeam} {votes.voted === 1 ? '✓' : ''}
                    </button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>FAN PICK</span>
                    <button
                      type="button"
                      onClick={() => setVotes((v) => ({ t1: v.t1, t2: v.t2 + (v.voted === 2 ? 0 : 1), voted: 2 }))}
                      style={{ background: 'none', border: 'none', color: '#60a5fa', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                    >
                      {votes.voted === 2 ? '✓ ' : ''}{featuredMatch.awayTeam} {pct2}%
                    </button>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: '#3b82f6', overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${pct1}%`, background: '#e11d48', transition: 'width 200ms ease' }} />
                  </div>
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
                    🎬 Sports Highlights &amp; Clips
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

        {/* 6. Global Match Center */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading live global sports..." />
          </div>
        ) : (
          <>
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                🏟️ Global Match Center ({filteredMatches.length})
              </h2>
              {filteredMatches.length === 0 ? (
                <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-surface)', borderRadius: '12px', border: '1px solid var(--border-primary)' }}>
                  No fixtures match this filter right now. Try switching to All Sports or click Refresh Feed.
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        viewMode === 'compact'
                          ? '1fr'
                          : 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: viewMode === 'compact' ? '8px' : '14px',
                    }}
                  >
                    {filteredMatches.slice(0, visibleMatches).map((m) => {
                      const isLive = m.status === 'live';

                      if (viewMode === 'compact') {
                        return (
                          <div
                            key={m.id}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '140px 1fr auto 1fr 140px',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '10px 14px',
                              borderRadius: '10px',
                              background: 'var(--bg-surface)',
                              border: isLive ? '1px solid rgba(229,9,20,0.45)' : '1px solid var(--border-primary)',
                            }}
                          >
                            <span style={{ fontSize: '10px', fontWeight: 800, color: isLive ? '#ef4444' : 'var(--text-muted)', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {isLive ? '● LIVE' : m.statusDetail || m.status} • {m.sport}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              <span>{m.homeTeam}</span>
                              <TeamCrest name={m.homeTeam} logo={m.homeLogo} size={22} />
                            </div>
                            <span style={{ fontSize: '12px', fontWeight: 900, color: '#fff', padding: '2px 8px', borderRadius: '6px', background: 'var(--bg-tertiary)' }}>
                              {m.homeScore !== null && m.homeScore !== undefined ? `${m.homeScore} - ${m.awayScore}` : 'VS'}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              <TeamCrest name={m.awayTeam} logo={m.awayLogo} size={22} />
                              <span>{m.awayTeam}</span>
                            </div>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {m.venue || m.league}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={m.id}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            background: 'var(--bg-surface)',
                            border: isLive ? '1px solid rgba(229,9,20,0.45)' : '1px solid var(--border-primary)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                              {m.sport} • {m.league}
                            </span>
                            <span style={{ padding: '2px 8px', borderRadius: '999px', background: isLive ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: isLive ? '#fff' : 'var(--text-muted)', fontSize: '10px', fontWeight: 800 }}>
                              {isLive ? `● ${m.statusDetail || 'LIVE'}` : m.statusDetail || m.status.toUpperCase()}
                            </span>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              <TeamCrest name={m.homeTeam} logo={m.homeLogo} size={28} />
                              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {m.homeTeam}
                              </span>
                            </div>
                            <span style={{ fontSize: '14px', fontWeight: 900, color: isLive ? 'var(--color-primary)' : 'var(--text-primary)', padding: '3px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.04)' }}>
                              {m.homeScore !== null && m.homeScore !== undefined ? `${m.homeScore} - ${m.awayScore}` : 'VS'}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', minWidth: 0 }}>
                              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }}>
                                {m.awayTeam}
                              </span>
                              <TeamCrest name={m.awayTeam} logo={m.awayLogo} size={28} />
                            </div>
                          </div>

                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {m.venue ? `${m.venue} • ` : ''}{m.startTime ? new Date(m.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {visibleMatches < filteredMatches.length && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-5)' }}>
                      <button
                        type="button"
                        onClick={() => setVisibleMatches((v) => v + 9)}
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
                        Load More Matches ({filteredMatches.length - visibleMatches} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 7. F1 Driver Championship Top 4 Strip (Free Jolpica F1 API) */}
            {pulse.f1Standings.length > 0 && (
              <section style={{ marginBottom: 'var(--space-8)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-3)' }}>
                  🏎️ F1 Driver Championship Top 4
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  {pulse.f1Standings.map((d: any) => (
                    <div
                      key={d.position}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '12px',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-primary)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {d.position}. {d.driverName}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {d.constructor}
                        </div>
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: 900, color: '#34d399' }}>
                        {d.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 8. Latest Global Sports News (Full-Width 3-Column Magazine Grid) */}
            {combinedNews.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  📰 Latest Global Sports News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {combinedNews.map((n: any, idx: number) => (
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
                          src={n.imageUrl || FALLBACK_SPORTS_IMG}
                          alt={n.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const t = e.currentTarget;
                            if (t.src !== FALLBACK_SPORTS_IMG) t.src = FALLBACK_SPORTS_IMG;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {n.sourceName || n.sport || 'Sports'}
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
                      {loadingMoreNews ? 'Loading...' : 'Load More Sports News'}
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
