import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const REGIONS = [
  { label: 'India', value: 'IN' },
  { label: 'Global', value: 'GLOBAL' },
  { label: 'US', value: 'US' },
  { label: 'UK', value: 'GB' },
];

const GAMING_FILTERS = [
  { label: 'All', value: 'all', search: '' },
  { label: 'PC', value: 'pc', search: 'PC gaming Steam' },
  { label: 'PS5', value: 'ps5', search: 'PlayStation PS5' },
  { label: 'Xbox', value: 'xbox', search: 'Xbox Game Pass' },
  { label: 'Switch', value: 'switch', search: 'Nintendo Switch' },
  { label: 'Free-to-Play', value: 'f2p', search: '' },
  { label: 'Giveaways', value: 'giveaways', search: '' },
  { label: 'Deals', value: 'deals', search: '' },
  { label: 'Indie', value: 'indie', search: 'indie game' },
  { label: 'Hardware', value: 'hardware', search: 'GPU gaming hardware' },
];

const FALLBACK_GAMING_IMAGE =
  'https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg';

const NON_GAMING_VIDEO_REGEX = /\b(anime|crunchyroll|manga|episode|season\s+\d+\s+trailer)\b/i;

export default function GamingPage() {
  const [region, setRegion] = useState('IN');
  const [activeFilter, setActiveFilter] = useState('all');
  const [news, setNews] = useState<any[]>([]);
  const [trailers, setTrailers] = useState<any[]>([]);
  const [esports, setEsports] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{
    giveaways: any[];
    deals: any[];
    freeToPlay: any[];
    reddit: any[];
  }>({ giveaways: [], deals: [], freeToPlay: [], reddit: [] });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const selectedFilterObj =
    GAMING_FILTERS.find((f) => f.value === activeFilter) || GAMING_FILTERS[0];

  const loadGamingNews = async (
    targetPage: number,
    append: boolean,
    rgn = region,
    filterSearch = selectedFilterObj.search,
    forceRefresh = false,
  ) => {
    if (append) setLoadingMore(true);
    else if (!forceRefresh) setLoading(true);
    try {
      const searchParam = filterSearch ? `&search=${encodeURIComponent(filterSearch)}` : '';
      const refreshParam = forceRefresh ? '&refresh=1' : '';
      const res = await fetch(
        `/api/v1/discover?category=gaming&region=${rgn}&limit=13&page=${targetPage}${searchParam}${refreshParam}`,
      ).then((r) => r.json());
      const items = Array.isArray(res?.items) ? res.items : [];
      setNews((prev) => (append ? [...prev, ...items] : items));
      setPage(targetPage);
      setHasMore(Boolean(res?.hasMore));
    } catch {
      if (!append) setNews([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadLiveSignals = async (forceRefresh = false) => {
    const refreshParam = forceRefresh ? '?refresh=1' : '';
    const [tRes, gRes, eRes, pRes] = await Promise.allSettled([
      fetch('/api/v1/feeds/videos?category=trailers&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=gameplay&page=1').then((r) => r.json()),
      fetch('/api/v1/esports').then((r) => r.json()),
      fetch(`/api/v1/gaming/pulse${refreshParam}`).then((r) => r.json()),
    ]);

    const rawTrailers =
      tRes.status === 'fulfilled' && Array.isArray(tRes.value?.data) ? tRes.value.data : [];
    const rawGameplay =
      gRes.status === 'fulfilled' && Array.isArray(gRes.value?.data) ? gRes.value.data : [];

    // Strictly filter out anime/non-gaming videos so only gaming trailers/gameplay appear
    const gamingVideos = [...rawGameplay, ...rawTrailers].filter(
      (v: any) => v?.videoId && v?.title && !NON_GAMING_VIDEO_REGEX.test(String(v.title)),
    );
    const dedupedVideos: any[] = [];
    const seenIds = new Set<string>();
    for (const v of gamingVideos) {
      if (!seenIds.has(v.videoId)) {
        seenIds.add(v.videoId);
        dedupedVideos.push(v);
      }
      if (dedupedVideos.length >= 3) break;
    }
    setTrailers(dedupedVideos);

    if (eRes.status === 'fulfilled' && Array.isArray(eRes.value?.data)) {
      setEsports(eRes.value.data.slice(0, 6));
    }

    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        giveaways: Array.isArray(pRes.value.giveaways) ? pRes.value.giveaways : [],
        deals: Array.isArray(pRes.value.deals) ? pRes.value.deals : [],
        freeToPlay: Array.isArray(pRes.value.freeToPlay) ? pRes.value.freeToPlay : [],
        reddit: Array.isArray(pRes.value.reddit) ? pRes.value.reddit : [],
      });
    }
  };

  useEffect(() => {
    void loadLiveSignals(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    void loadGamingNews(1, false, region, selectedFilterObj.search, false);
  }, [region, activeFilter]);

  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadGamingNews(1, false, region, selectedFilterObj.search, true),
        loadLiveSignals(true),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const leadStory = news[0] || null;
  const gridNews = useMemo(() => news.slice(1), [news]);

  const topGiveaway = pulse.giveaways[0] || null;
  const topDeal = pulse.deals[0] || null;
  const topEsports = esports[0] || null;
  const topReddit = pulse.reddit[0] || null;

  const showcaseDeals = useMemo(() => {
    if (activeFilter === 'giveaways') return pulse.giveaways.slice(0, 4).map((g) => ({ kind: 'giveaway', ...g }));
    if (activeFilter === 'deals') return pulse.deals.slice(0, 4).map((d) => ({ kind: 'deal', ...d }));
    if (activeFilter === 'f2p') return pulse.freeToPlay.slice(0, 4).map((f) => ({ kind: 'f2p', ...f }));
    const combined: any[] = [];
    if (pulse.giveaways[0]) combined.push({ kind: 'giveaway', ...pulse.giveaways[0] });
    if (pulse.deals[0]) combined.push({ kind: 'deal', ...pulse.deals[0] });
    if (pulse.deals[1]) combined.push({ kind: 'deal', ...pulse.deals[1] });
    if (pulse.freeToPlay[0]) combined.push({ kind: 'f2p', ...pulse.freeToPlay[0] });
    return combined.slice(0, 4);
  }, [activeFilter, pulse]);

  const briefingPoints = useMemo(() => {
    const points: string[] = [];
    if (leadStory?.title) {
      points.push(`Breaking Lead: ${leadStory.title} (${leadStory.sourceName || 'Gaming Press'}).`);
    }
    if (topGiveaway?.title) {
      points.push(
        `Free Game Alert: ${topGiveaway.title} is currently FREE on ${topGiveaway.platforms || 'PC'} (Worth ${topGiveaway.worth || 'FREE'}).`,
      );
    }
    if (topDeal?.title) {
      points.push(
        `Top Steam Discount: ${topDeal.title} is ${topDeal.savings}% off at $${topDeal.salePrice}${topEsports ? `, while ${topEsports.team1} vs ${topEsports.team2} is live in ${topEsports.game}` : ''}.`,
      );
    } else if (topReddit?.title) {
      points.push(`Community Pulse (${topReddit.subreddit}): ${topReddit.title}.`);
    }
    if (points.length === 0) {
      points.push('Syncing live gaming headlines, Steam discounts, and free giveaways...');
    }
    return points;
  }, [leadStory, topGiveaway, topDeal, topEsports, topReddit]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Gaming Briefing. ${briefingPoints.join(' ')}`,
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
        {/* 1. 4-Card Live Gaming Pulse Strip */}
        <section
          aria-label="Live Gaming Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: GamerPower Free Giveaway */}
          <a
            href={topGiveaway?.url || 'https://www.gamerpower.com'}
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
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(16, 185, 129, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#34d399', letterSpacing: '0.06em' }}>
                  🎁 FREE GAME GIVEAWAY
                </span>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>GamerPower</span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topGiveaway ? `${topGiveaway.title}` : 'Checking active giveaways...'}
              </div>
              <div style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, marginTop: '2px' }}>
                {topGiveaway ? `FREE (${topGiveaway.worth}) • ${topGiveaway.platforms}` : 'PC / Console'}
              </div>
            </div>
            {topGiveaway?.thumbnail && (
              <img
                src={topGiveaway.thumbnail}
                alt={topGiveaway.title}
                style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </a>

          {/* Card 2: CheapShark Top Steam Deal */}
          <a
            href={topDeal?.url || 'https://www.cheapshark.com'}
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
              background: 'linear-gradient(135deg, rgba(225, 29, 72, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(225, 29, 72, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#fb7185', letterSpacing: '0.06em' }}>
                  💸 TOP STEAM DEAL
                </span>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>CheapShark</span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topDeal ? topDeal.title : 'Scanning PC deals...'}
              </div>
              <div style={{ fontSize: '11px', color: '#fb7185', fontWeight: 700, marginTop: '2px' }}>
                {topDeal ? `-${topDeal.savings}% • $${topDeal.salePrice} (was $${topDeal.normalPrice})` : 'Steam / PC'}
              </div>
            </div>
            {topDeal?.thumb && (
              <img
                src={topDeal.thumb}
                alt={topDeal.title}
                style={{ width: '56px', height: '42px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </a>

          {/* Card 3: Live Pro Esports */}
          <Link
            to={topEsports?.slug ? `/esports/${topEsports.slug}` : '/esports'}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, color: '#60a5fa', letterSpacing: '0.06em' }}>
                  🎮 LIVE PRO ESPORTS
                </span>
                {topEsports?.status === 'running' && (
                  <span style={{ fontSize: '9px', fontWeight: 900, color: '#ef4444' }}>● LIVE</span>
                )}
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topEsports ? `${topEsports.team1} vs ${topEsports.team2}` : 'View Live Brackets'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {topEsports ? `${topEsports.game} • ${topEsports.league || 'Pro Circuit'}` : 'CS2 • Valorant • Dota 2'}
              </div>
            </div>
          </Link>

          {/* Card 4: Reddit Trending */}
          <a
            href={topReddit?.url || 'https://www.reddit.com/r/gaming'}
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
                  🔥 REDDIT TRENDING
                </span>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                  {topReddit?.subreddit || 'r/gaming'}
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topReddit ? topReddit.title : 'Loading community pulse...'}
              </div>
              <div style={{ fontSize: '11px', color: '#fdba74', fontWeight: 700, marginTop: '2px' }}>
                {topReddit ? `▲ ${topReddit.ups.toLocaleString()} upvotes • ${topReddit.comments} comments` : 'Live Discussion'}
              </div>
            </div>
          </a>
        </section>

        {/* 2. Page Header + Refresh Feed + Region Switcher */}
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
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-3xl)',
                fontWeight: 900,
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.02em',
              }}
            >
              TORN RING GAMING
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Real-time gaming news, free giveaways, live Steam deals, official trailers &amp; AI meta briefings
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
              style={{
                padding: '6px 14px',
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

            <div
              style={{
                display: 'flex',
                gap: '4px',
                padding: '3px',
                borderRadius: '999px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
              }}
            >
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRegion(r.value)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    border: 'none',
                    background: region === r.value ? 'var(--color-primary)' : 'transparent',
                    color: region === r.value ? '#fff' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Platform & Category Filter Bar */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: 'var(--space-5)',
          }}
        >
          {GAMING_FILTERS.map((f) => {
            const active = activeFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setActiveFilter(f.value)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: active ? '1px solid var(--color-primary)' : '1px solid var(--border-primary)',
                  background: active ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: active ? '#fff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* 4. ✦ AI Gaming Briefing Card */}
        <section
          aria-label="AI Gaming Briefing"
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
              ✦ AI Gaming Briefing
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

        {/* 5. 65/35 Asymmetric Hero + Official Game Trailers */}
        {(leadStory || trailers.length > 0) && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: 'var(--space-8)',
              alignItems: 'stretch',
            }}
          >
            {/* Lead Story (2/3 weight on wide screens via grid span) */}
            {leadStory && (
              <Link
                to={`/articles/${leadStory.slug}`}
                style={{
                  gridColumn: trailers.length > 0 ? 'span 2' : 'span 1',
                  textDecoration: 'none',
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
                  src={leadStory.imageUrl || FALLBACK_GAMING_IMAGE}
                  alt={leadStory.title}
                  referrerPolicy="no-referrer"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: 0.52,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(9,11,16,0.96) 15%, rgba(9,11,16,0.35) 65%, transparent 100%)',
                  }}
                />
                <div style={{ position: 'relative', padding: '22px', zIndex: 1 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      background: 'var(--color-primary)',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: 900,
                      letterSpacing: '0.06em',
                      marginBottom: '10px',
                    }}
                  >
                    BREAKING GAMING
                  </span>
                  <h2
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(1.25rem, 2.2vw, 1.75rem)',
                      fontWeight: 900,
                      color: '#fff',
                      margin: '0 0 8px 0',
                      lineHeight: 1.2,
                    }}
                  >
                    {leadStory.title}
                  </h2>
                  {leadStory.excerpt && (
                    <p
                      style={{
                        fontSize: '13px',
                        color: 'rgba(255,255,255,0.78)',
                        margin: '0 0 12px 0',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {leadStory.excerpt}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 700, color: '#fb7185' }}>
                    <span>{leadStory.sourceName || 'TORN RING'}</span>
                    <span>Read AI Summary →</span>
                  </div>
                </div>
              </Link>
            )}

            {/* Official Game Trailers Stack */}
            {trailers.length > 0 && (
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
                    🎬 Official Game Trailers
                  </h3>
                  <Link to="/videos" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                    All Videos →
                  </Link>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'space-between' }}>
                  {trailers.map((v: any, idx: number) => (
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

        {/* 6. 🎁 Live Free Games & PC Deals Row (4-Column Balanced Grid) */}
        {showcaseDeals.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                🎁 Live Free Games &amp; PC Deals
              </h2>
              <Link to="/games" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                Open Games Storefront →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
              {showcaseDeals.map((item: any, idx: number) => {
                const img = item.thumbnail || item.thumb || FALLBACK_GAMING_IMAGE;
                const badge =
                  item.kind === 'giveaway'
                    ? 'FREE'
                    : item.kind === 'deal'
                      ? `-${item.savings}%`
                      : 'F2P';
                const badgeBg = item.kind === 'giveaway' ? '#10b981' : item.kind === 'deal' ? '#e11d48' : '#3b82f6';
                const subtitle =
                  item.kind === 'giveaway'
                    ? `${item.platforms || 'PC'} • Worth ${item.worth || 'FREE'}`
                    : item.kind === 'deal'
                      ? `Steam • $${item.salePrice} (was $${item.normalPrice})`
                      : `${item.genre || 'Free-to-Play'} • ${item.platform || 'PC'}`;

                return (
                  <a
                    key={`${item.kind}-${item.id || item.dealID || idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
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
                      <img src={img} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span
                        style={{
                          position: 'absolute',
                          top: '8px',
                          left: '8px',
                          background: badgeBg,
                          color: '#fff',
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        {badge}
                      </span>
                    </div>
                    <div style={{ padding: '12px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {subtitle}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. Live Pro Gaming & Esports */}
        {esports.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Live Pro Gaming &amp; Esports
              </h2>
              <Link to="/esports" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                All Live Matches →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              {esports.map((m: any) => (
                <Link
                  key={m.id}
                  to={`/esports/${m.slug}`}
                  style={{
                    textDecoration: 'none',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-primary)',
                    background: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                    <span>{m.game}</span>
                    <span style={{ color: m.status === 'running' ? '#ef4444' : 'var(--text-muted)' }}>
                      {m.status === 'running' ? '● LIVE' : 'UPCOMING'}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {m.team1} vs {m.team2}
                  </div>
                  {m.league && (
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{m.league}</div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 8. Gaming Industry News & Community (3-Column Magazine Grid) */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              📰 Gaming Industry News &amp; Community ({region})
            </h2>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <LoadingSpinner size="lg" label="Loading gaming news..." />
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                {gridNews.map((n: any, idx: number) => (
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
                    <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                      <img
                        src={n.imageUrl || FALLBACK_GAMING_IMAGE}
                        alt={n.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                        {n.sourceName || 'Gaming'}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                        {n.title}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => void loadGamingNews(page + 1, true, region, selectedFilterObj.search, false)}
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
                    {loadingMore ? 'Loading...' : 'Load More Gaming News'}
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
            </>
          )}
        </section>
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
