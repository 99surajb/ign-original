import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { api } from '@/lib/api';
import type { NormalizedGame } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner, ErrorState } from '@/components';

const PLATFORMS = ['PC', 'PlayStation 5', 'Xbox Series X|S', 'Nintendo Switch', 'PlayStation 4', 'Xbox One'];
const GENRES = ['Action', 'Adventure', 'RPG', 'Shooter', 'Strategy', 'Sports', 'Racing', 'Indie'];

const STORES = [
  { name: 'Steam Store', url: 'https://store.steampowered.com' },
  { name: 'Xbox Store', url: 'https://www.xbox.com/games' },
  { name: 'PlayStation Store', url: 'https://store.playstation.com' },
  { name: 'Epic Games Store', url: 'https://store.epicgames.com' },
  { name: 'GOG.com', url: 'https://www.gog.com' },
  { name: 'CheapShark Deals', url: 'https://www.cheapshark.com' },
];

type StoreTab = 'all' | 'deals' | 'giveaways' | 'f2p' | 'steam' | 'steamspy';

const STORE_TABS: { id: StoreTab; label: string; loadLabel: string }[] = [
  { id: 'all', label: 'All Catalog & Deals', loadLabel: 'Load More Games' },
  { id: 'deals', label: 'PC Deals (CheapShark)', loadLabel: 'Load More PC Deals' },
  { id: 'giveaways', label: 'Free Giveaways (GamerPower)', loadLabel: 'Load More Giveaways' },
  { id: 'f2p', label: 'Free-to-Play (FreeToGame)', loadLabel: 'Load More Free-to-Play' },
  { id: 'steam', label: 'Steam Top Sellers', loadLabel: 'Load More Steam Games' },
  { id: 'steamspy', label: 'Most Played (SteamSpy)', loadLabel: 'Load More Top Played' },
];

const FALLBACK_STORE_IMG =
  'https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg';

interface GamesDirectoryPageProps {
  searchParams?: { [key: string]: string | string[] | undefined };
}

export default function GamesDirectoryPage({ searchParams }: GamesDirectoryPageProps) {
  const [games, setGames] = useState<NormalizedGame[]>([]);
  const [pulse, setPulse] = useState<{ giveaways: any[]; deals: any[]; freeToPlay: any[] }>({
    giveaways: [],
    deals: [],
    freeToPlay: [],
  });
  const [storeItems, setStoreItems] = useState<any[]>([]);
  const [storePage, setStorePage] = useState(1);
  const [storeHasMore, setStoreHasMore] = useState(false);
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeLoadingMore, setStoreLoadingMore] = useState(false);
  const [dealSort, setDealSort] = useState<'Savings' | 'Metacritic' | 'Price' | 'Recent'>('Savings');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [storeTab, setStoreTab] = useState<StoreTab>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const q = typeof searchParams?.q === 'string' ? searchParams.q : '';

  const loadPulse = async (forceRefresh = false) => {
    try {
      const res = await fetch(`/api/v1/gaming/pulse${forceRefresh ? '?refresh=1' : ''}`).then((r) => r.json());
      if (res) {
        setPulse({
          giveaways: Array.isArray(res.giveaways) ? res.giveaways : [],
          deals: Array.isArray(res.deals) ? res.deals : [],
          freeToPlay: Array.isArray(res.freeToPlay) ? res.freeToPlay : [],
        });
      }
    } catch {
      // Keep storefront resilient
    }
  };

  const loadStorefrontTab = async (
    targetTab: StoreTab,
    targetPage: number,
    append: boolean,
    forceRefresh = false,
  ) => {
    if (targetTab === 'all') return;
    if (append) setStoreLoadingMore(true);
    else setStoreLoading(true);
    try {
      const params = new URLSearchParams({
        tab: targetTab,
        page: String(targetPage),
        limit: '24',
        sort: dealSort,
      });
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (genreFilter !== 'all') params.set('genre', genreFilter.toLowerCase());
      if (forceRefresh) params.set('refresh', '1');

      const res = await fetch(`/api/v1/games/storefront?${params.toString()}`).then((r) => r.json());
      const list = Array.isArray(res?.items) ? res.items : [];
      setStoreItems((prev) => (append ? [...prev, ...list] : list));
      setStorePage(targetPage);
      setStoreHasMore(Boolean(res?.hasMore));
    } catch {
      if (!append) setStoreItems([]);
      setStoreHasMore(false);
    } finally {
      setStoreLoading(false);
      setStoreLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadPulse(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const initialQ = q || searchQuery;
        const res = await api.getGames({
          search: initialQ || undefined,
          page: 1,
          limit: 24,
        });
        if (mounted) {
          setGames(res.data || []);
          setPage(1);
          setHasMore(Boolean(res.meta?.hasMore ?? (res.data || []).length >= 20));
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Failed to load games');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void loadData();
    return () => {
      mounted = false;
    };
  }, [q, searchQuery]);

  useEffect(() => {
    if (storeTab !== 'all') {
      void loadStorefrontTab(storeTab, 1, false, false);
    }
  }, [storeTab, searchQuery, genreFilter, dealSort]);

  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const initialQ = q || searchQuery;
      const tasks: Promise<any>[] = [loadPulse(true)];
      if (storeTab === 'all') {
        const nextSeedPage = page === 1 ? 2 : 1;
        tasks.push(
          api.getGames({ search: initialQ || undefined, page: nextSeedPage, limit: 24 }).then((gRes) => {
            setGames(gRes.data || []);
            setPage(nextSeedPage);
            setHasMore(Boolean(gRes.meta?.hasMore ?? (gRes.data || []).length >= 20));
          }),
        );
      } else {
        tasks.push(loadStorefrontTab(storeTab, 1, false, true));
      }
      await Promise.all(tasks);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const initialQ = q || searchQuery;
      const res = await api.getGames({
        search: initialQ || undefined,
        page: nextPage,
        limit: 24,
      });
      const newGames = res.data || [];
      if (newGames.length > 0) {
        setGames((prev) => {
          const seen = new Set(prev.map((x) => x.slug));
          return [...prev, ...newGames.filter((x) => !seen.has(x.slug))];
        });
        setPage(nextPage);
        setHasMore(Boolean(res.meta?.hasMore ?? newGames.length >= 20));
      } else {
        setHasMore(false);
      }
    } catch {
      // Ignore load more errors
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredGames = useMemo(
    () =>
      games.filter((game) => {
        const matchesSearch =
          !searchQuery || game.title.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesPlatform =
          platformFilter === 'all' ||
          (game.platforms &&
            game.platforms.some((p) => p.toLowerCase().includes(platformFilter.toLowerCase())));
        const matchesGenre =
          genreFilter === 'all' ||
          (game.genres &&
            game.genres.some((g) => g.toLowerCase().includes(genreFilter.toLowerCase())));
        return matchesSearch && matchesPlatform && matchesGenre;
      }),
    [games, searchQuery, platformFilter, genreFilter],
  );

  const topGiveaway = pulse.giveaways[0] || null;
  const topDeal = pulse.deals[0] || null;
  const topF2P = pulse.freeToPlay[0] || null;
  const topCatalog = games[0] || null;

  const previewDeals = useMemo(() => {
    const combined: any[] = [];
    if (pulse.giveaways[0]) combined.push({ kind: 'giveaway', ...pulse.giveaways[0] });
    if (pulse.deals[0]) combined.push({ kind: 'deal', ...pulse.deals[0] });
    if (pulse.deals[1]) combined.push({ kind: 'deal', ...pulse.deals[1] });
    if (pulse.freeToPlay[0]) combined.push({ kind: 'f2p', ...pulse.freeToPlay[0] });
    return combined.slice(0, 4);
  }, [pulse]);

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (topGiveaway?.title) {
      pts.push(
        `Free Game Claim: ${topGiveaway.title} is FREE on ${topGiveaway.platforms || 'PC'} (Worth ${topGiveaway.worth || 'FREE'}).`,
      );
    }
    if (topDeal?.title) {
      pts.push(
        `Deepest Steam Discount: ${topDeal.title} is ${topDeal.savings}% off at $${topDeal.salePrice} (down from $${topDeal.normalPrice}).`,
      );
    }
    if (topCatalog?.title) {
      pts.push(
        `Storefront Spotlight: ${topCatalog.title} (${topCatalog.platforms?.slice(0, 2).join(', ') || 'Multiplatform'})${topF2P ? `; ${topF2P.title} leads Free-to-Play` : ''}.`,
      );
    }
    if (pts.length === 0) {
      pts.push('Syncing live GamerPower giveaways, CheapShark Steam deals, Steam Top Sellers, and FreeToGame...');
    }
    return pts;
  }, [topGiveaway, topDeal, topF2P, topCatalog]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Storefront Briefing. ${briefingPoints.join(' ')}`,
    );
    utterance.rate = 1.02;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading storefront & live deals..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Error loading games" description={error} />
      </AppShell>
    );
  }

  const activeTabMeta = STORE_TABS.find((t) => t.id === storeTab) || STORE_TABS[0];

  return (
    <AppShell>
      <section className="games-directory" style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-5) var(--space-4)', marginBottom: 'var(--space-10)' }}>
        {/* 1. 4-Card Live Storefront Pulse Strip */}
        <div
          aria-label="Live Storefront Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Free Giveaway */}
          <button
            type="button"
            onClick={() => setStoreTab('giveaways')}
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
                🎁 FREE GIVEAWAY
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topGiveaway ? topGiveaway.title : 'Active Free Games'}
              </div>
              <div style={{ fontSize: '11px', color: '#86efac', fontWeight: 700, marginTop: '2px' }}>
                {topGiveaway ? `FREE (${topGiveaway.worth}) • View All →` : 'GamerPower Live'}
              </div>
            </div>
            {topGiveaway?.thumbnail && (
              <img src={topGiveaway.thumbnail} alt={topGiveaway.title} style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
            )}
          </button>

          {/* Card 2: Top Steam Deal */}
          <button
            type="button"
            onClick={() => setStoreTab('deals')}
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
                💸 TOP STEAM DEAL
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topDeal ? topDeal.title : 'Steam Discounts'}
              </div>
              <div style={{ fontSize: '11px', color: '#fda4af', fontWeight: 700, marginTop: '2px' }}>
                {topDeal ? `-${topDeal.savings}% • $${topDeal.salePrice} • All Deals →` : 'CheapShark Live'}
              </div>
            </div>
            {topDeal?.thumb && (
              <img src={topDeal.thumb} alt={topDeal.title} style={{ width: '56px', height: '42px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
            )}
          </button>

          {/* Card 3: Top Free-to-Play */}
          <button
            type="button"
            onClick={() => setStoreTab('f2p')}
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
                🆓 FREE-TO-PLAY (400+)
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topF2P ? topF2P.title : 'Trending F2P Games'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {topF2P ? `${topF2P.genre} • Browse All →` : 'FreeToGame Live'}
              </div>
            </div>
            {topF2P?.thumbnail && (
              <img src={topF2P.thumbnail} alt={topF2P.title} style={{ width: '56px', height: '42px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
            )}
          </button>

          {/* Card 4: Steam Top Sellers */}
          <button
            type="button"
            onClick={() => setStoreTab('steam')}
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
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#c084fc', letterSpacing: '0.06em', marginBottom: '4px' }}>
                🔥 STEAM &amp; STEAMSPY
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topCatalog ? topCatalog.title : 'Steam Top Sellers'}
              </div>
              <div style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 700, marginTop: '2px' }}>
                Top Sellers &amp; Live Charts →
              </div>
            </div>
          </button>
        </div>

        {/* 2. Header + Refresh Feed + View Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING GAMES STOREFRONT
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Infinite key-free gaming hub: CheapShark deals, GamerPower giveaways, FreeToGame 400+, Steam &amp; RAWG catalog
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

        {/* Storefront Quick Links */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-5)' }}>
          {STORES.map((st) => (
            <a
              key={st.name}
              href={st.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '6px 12px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 700, textDecoration: 'none' }}
            >
              {st.name} ↗
            </a>
          ))}
        </div>

        {/* 3. ✦ AI Storefront Briefing Card */}
        <section
          aria-label="AI Storefront Briefing"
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
              ✦ AI Storefront Briefing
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

        {/* 4. Mode Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          {STORE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStoreTab(t.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: storeTab === t.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: storeTab === t.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 5. Search + Platform/Genre/Sort Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <input
              type="text"
              placeholder={`Search ${activeTabMeta.label.toLowerCase()}…`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                padding: 'var(--space-3) var(--space-4)',
                fontSize: 'var(--text-base)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-lg)',
                color: 'var(--text-primary)',
              }}
            />
            <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
              Clear
            </Button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
            {storeTab === 'all' && (
              <>
                <label style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Platform
                </label>
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-sm)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
                >
                  <option value="all">All Platforms</option>
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </>
            )}

            {(storeTab === 'all' || storeTab === 'f2p' || storeTab === 'giveaways') && (
              <>
                <label style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Genre / Platform
                </label>
                <select
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-sm)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
                >
                  <option value="all">All Genres</option>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </>
            )}

            {storeTab === 'deals' && (
              <>
                <label style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Sort Deals By
                </label>
                <select
                  value={dealSort}
                  onChange={(e) => setDealSort(e.target.value as any)}
                  style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-sm)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
                >
                  <option value="Savings">Biggest Discount (%)</option>
                  <option value="Metacritic">Metacritic Score</option>
                  <option value="Price">Lowest Price ($)</option>
                  <option value="Recent">Most Recent</option>
                </select>
              </>
            )}

            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginLeft: 'auto' }}>
              {storeTab === 'all' ? `${filteredGames.length} games loaded` : `${storeItems.length} items loaded`}
            </span>
          </div>
        </div>

        {/* 6A. Preview Deals Row when on All Catalog */}
        {storeTab === 'all' && previewDeals.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                🔥 Live PC Deals, Giveaways &amp; Free-to-Play
              </h2>
              <button
                type="button"
                onClick={() => setStoreTab('deals')}
                style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Explore All Deals →
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
              {previewDeals.map((item: any, idx: number) => {
                const img = item.thumbnail || item.thumb || FALLBACK_STORE_IMG;
                const badge = item.kind === 'giveaway' ? 'FREE' : item.kind === 'deal' ? `-${item.savings}%` : 'F2P';
                const badgeBg = item.kind === 'giveaway' ? '#10b981' : item.kind === 'deal' ? '#e11d48' : '#3b82f6';
                const subtitle =
                  item.kind === 'giveaway'
                    ? `${item.platforms || 'PC'} • Worth ${item.worth || 'FREE'}`
                    : item.kind === 'deal'
                      ? `Steam • $${item.salePrice} (was $${item.normalPrice})`
                      : `${item.genre || 'F2P'} • ${item.platform || 'PC'}`;

                return (
                  <a
                    key={`${item.kind}-${item.id || item.dealID || idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                  >
                    <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                      <img src={img} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', top: '8px', left: '8px', background: badgeBg, color: '#fff', fontSize: '10px', fontWeight: 900, padding: '3px 8px', borderRadius: '6px' }}>
                        {badge}
                      </span>
                    </div>
                    <div style={{ padding: '12px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' }}>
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

        {/* 6B. Paginated Storefront Tabs (Deals / Giveaways / F2P / Steam / SteamSpy) */}
        {storeTab !== 'all' ? (
          storeLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <LoadingSpinner size="lg" label={`Loading ${activeTabMeta.label}...`} />
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    viewMode === 'compact' ? '1fr' : 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: viewMode === 'compact' ? '8px' : '16px',
                }}
              >
                {storeItems.map((item: any, idx: number) =>
                  viewMode === 'compact' ? (
                    <a
                      key={`${item.kind}-${item.id}-${idx}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        textDecoration: 'none',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-primary)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <span style={{ padding: '2px 7px', borderRadius: '6px', background: 'var(--color-primary)', color: '#fff', fontSize: '10px', fontWeight: 900, flexShrink: 0 }}>
                          {item.badge}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </span>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>
                        {item.subtitle} ↗
                      </span>
                    </a>
                  ) : (
                    <a
                      key={`${item.kind}-${item.id}-${idx}`}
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
                        <img
                          src={item.thumbnail || FALLBACK_STORE_IMG}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const t = e.currentTarget;
                            if (t.src !== FALLBACK_STORE_IMG) t.src = FALLBACK_STORE_IMG;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            background: item.kind === 'giveaway' ? '#10b981' : item.kind === 'f2p' ? '#3b82f6' : '#e11d48',
                            color: '#fff',
                            fontSize: '10px',
                            fontWeight: 900,
                            padding: '3px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                          {item.subtitle}
                        </div>
                      </div>
                    </a>
                  ),
                )}
                {storeItems.length === 0 && (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
                    No matching items found in {activeTabMeta.label}.
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-8)' }}>
                {storeHasMore && (
                  <Button
                    onClick={() => void loadStorefrontTab(storeTab, storePage + 1, true, false)}
                    disabled={storeLoadingMore}
                    style={{ width: 'auto' }}
                  >
                    {storeLoadingMore ? 'Loading more…' : activeTabMeta.loadLabel}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => void handleRefreshAll()}
                  disabled={refreshing}
                  style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {refreshing ? '↻ Refreshing...' : '↻ Refresh Feed'}
                </button>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Back to Top ↑
                </button>
              </div>
            </>
          )
        ) : (
          /* 7. Infinite Game Catalog Grid / Compact */
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  viewMode === 'compact' ? '1fr' : 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: viewMode === 'compact' ? '8px' : 'var(--space-4)',
              }}
            >
              {filteredGames.map((game, index) =>
                viewMode === 'compact' ? (
                  <Link
                    key={`game-compact-${game.slug || index}`}
                    to={`/games/${game.slug}`}
                    style={{
                      textDecoration: 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', flexShrink: 0 }}>
                        {game.genres?.[0] || 'GAME'}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {game.title}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {game.platforms?.slice(0, 2).join(' • ') || 'Multiplatform'}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#34d399' }}>
                        {game.rating ? `★ ${game.rating.toFixed(1)}` : 'TBA'}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <article
                    key={`game-${game.slug || index}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: 'var(--radius-xl)',
                      overflow: 'hidden',
                      height: '100%',
                    }}
                  >
                    <Link to={`/games/${game.slug}`} style={{ textDecoration: 'none' }}>
                      <div
                        className="game-cover"
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: '250px',
                          backgroundColor: 'var(--bg-tertiary)',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {game.coverImageUrl ? (
                          <img
                            src={game.coverImageUrl}
                            alt={game.title}
                            referrerPolicy="no-referrer"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', textAlign: 'center', background: 'linear-gradient(135deg, #1a1a24, #0d0d14)', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>
                            {game.title}
                          </div>
                        )}
                        {game.rating && (
                          <span style={{ position: 'absolute', bottom: '8px', left: '8px', background: 'rgba(10,10,15,0.9)', border: '2px solid #22c55e', color: '#fff', fontSize: '11px', fontWeight: 800, padding: '2px 7px', borderRadius: '999px' }}>
                            ★ {game.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </Link>
                    <div style={{ padding: 'var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      {game.genres?.[0] && (
                        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)', display: 'block' }}>
                          {game.genres[0]}
                        </span>
                      )}
                      <Link
                        to={`/games/${game.slug}`}
                        style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', textDecoration: 'none', marginBottom: 'var(--space-1)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                      >
                        {game.title}
                      </Link>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'auto' }}>
                        {game.platforms?.slice(0, 3).join(' • ') || 'Multiplatform'}
                      </div>
                    </div>
                  </article>
                ),
              )}
              {filteredGames.length === 0 && (
                <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-8)', textAlign: 'center' }}>
                  No games found matching your criteria.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-8)' }}>
              {hasMore && (
                <Button onClick={loadMore} disabled={loadingMore} style={{ width: 'auto' }}>
                  {loadingMore ? 'Loading more…' : 'Load More Games'}
                </Button>
              )}
              <button
                type="button"
                onClick={() => void handleRefreshAll()}
                disabled={refreshing}
                style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
              >
                {refreshing ? '↻ Refreshing...' : '↻ Refresh Feed'}
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
              >
                Back to Top ↑
              </button>
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
