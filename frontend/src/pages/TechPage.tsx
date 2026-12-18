import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

type TechFilter = 'ALL' | 'AI' | 'SPACE' | 'GITHUB' | 'EDUCATION' | 'TECH' | 'SCIENCE';

const TECH_TABS: { id: TechFilter; label: string }[] = [
  { id: 'ALL', label: 'All Tech' },
  { id: 'AI', label: 'AI & LLMs' },
  { id: 'SPACE', label: 'Space & Astronomy' },
  { id: 'GITHUB', label: 'GitHub & Open Source' },
  { id: 'EDUCATION', label: 'Education & Learning' },
  { id: 'TECH', label: 'Dev.to' },
  { id: 'SCIENCE', label: 'Science' },
];

const FALLBACK_TECH_IMG =
  'https://images-assets.nasa.gov/image/PIA25969/PIA25969~medium.jpg';

const GAMING_NOISE_REGEX =
  /\b(wordle|gta\s*6|gta\s*vi|xbox\s+wire|playstation\s*5|ps5\s+pro|nintendo\s+switch|stranger\s+than\s+heaven)\b/i;

export default function TechPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [hackerNews, setHackerNews] = useState<any[]>([]);
  const [discoverNews, setDiscoverNews] = useState<any[]>([]);
  const [pulse, setPulse] = useState<{ papers: any[]; repos: any[]; launches: any[] }>({
    papers: [],
    repos: [],
    launches: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMoreTech, setLoadingMoreTech] = useState(false);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [techPage, setTechPage] = useState(1);
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreTech, setHasMoreTech] = useState(true);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [filter, setFilter] = useState<TechFilter>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [speaking, setSpeaking] = useState(false);

  const loadTechFeed = async (targetPage: number, append: boolean, activeTab = filter) => {
    if (activeTab === 'GITHUB') {
      setLoading(false);
      setHasMoreTech(false);
      return;
    }
    if (append) setLoadingMoreTech(true);
    else if (!refreshing) setLoading(true);

    try {
      if (activeTab === 'AI' || activeTab === 'SPACE' || activeTab === 'EDUCATION') {
        const res = await fetch(`/api/v1/feeds/topics?topic=${activeTab.toLowerCase()}&page=${targetPage}`).then((r) => r.json());
        const list = (Array.isArray(res?.items) ? res.items : []).map((i: any) => ({ ...i, excerpt: i.summary }));
        setArticles((prev) => (append ? [...prev, ...list] : list));
        setHasMoreTech(Boolean(res?.hasMore));
      } else {
        const res = await fetch(`/api/v1/feeds/tech?page=${targetPage}`).then((r) => r.json());
        const art = Array.isArray(res?.articles) ? res.articles : [];
        const hn = Array.isArray(res?.hackerNews) ? res.hackerNews : [];
        setArticles((prev) => (append ? [...prev, ...art] : art));
        if (hn.length > 0) setHackerNews((prev) => (append ? [...prev, ...hn] : hn));
        setHasMoreTech(Boolean(res?.hasMore));
      }
      setTechPage(targetPage);
    } catch {
      if (!append) setArticles([]);
      setHasMoreTech(false);
    } finally {
      setLoading(false);
      setLoadingMoreTech(false);
    }
  };

  const loadPulseAndHeadlines = async (forceRefresh = false) => {
    const refreshQ = forceRefresh ? '?refresh=1' : '';
    const discoverRefresh = forceRefresh ? '&refresh=1' : '';
    const [pRes, dRes] = await Promise.allSettled([
      fetch(`/api/v1/tech/pulse${refreshQ}`).then((r) => r.json()),
      fetch(`/api/v1/discover?category=tech&limit=9&page=1${discoverRefresh}`).then((r) => r.json()),
    ]);

    if (pRes.status === 'fulfilled' && pRes.value) {
      setPulse({
        papers: Array.isArray(pRes.value.papers) ? pRes.value.papers : [],
        repos: Array.isArray(pRes.value.repos) ? pRes.value.repos : [],
        launches: Array.isArray(pRes.value.launches) ? pRes.value.launches : [],
      });
    }
    if (dRes.status === 'fulfilled') {
      const clean = (Array.isArray(dRes.value?.items) ? dRes.value.items : []).filter(
        (item: any) => !GAMING_NOISE_REGEX.test(String(item?.title || '')),
      );
      setDiscoverNews(clean);
      setNewsPage(1);
      setHasMoreNews(Boolean(dRes.value?.hasMore));
    }
  };

  useEffect(() => {
    void loadPulseAndHeadlines(false);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    void loadTechFeed(1, false, filter);
  }, [filter]);

  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadPulseAndHeadlines(true),
        loadTechFeed(1, false, filter),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const loadMoreHeadlines = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const d = await fetch(`/api/v1/discover?category=tech&limit=9&page=${next}`).then((r) => r.json());
      const items = (Array.isArray(d?.items) ? d.items : []).filter(
        (item: any) => !GAMING_NOISE_REGEX.test(String(item?.title || '')),
      );
      setDiscoverNews((prev) => [...prev, ...items]);
      setNewsPage(next);
      setHasMoreNews(Boolean(d?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const filteredArticles = useMemo(() => {
    if (filter === 'ALL' || filter === 'AI' || filter === 'SPACE' || filter === 'EDUCATION' || filter === 'GITHUB') {
      return articles;
    }
    return articles.filter((a) => a.category === filter);
  }, [articles, filter]);

  const heroStory = filteredArticles[0] || null;
  const gridArticles = useMemo(() => filteredArticles.slice(1), [filteredArticles]);

  const topPaper = pulse.papers[0] || null;
  const topRepo = pulse.repos[0] || null;
  const topLaunch = pulse.launches[0] || null;
  const topHn = hackerNews[0] || null;

  const openSourceShowcase = useMemo(() => {
    if (filter === 'GITHUB') {
      return [
        ...pulse.repos.map((r) => ({ kind: 'repo', ...r })),
        ...pulse.papers.map((p) => ({ kind: 'paper', ...p })),
      ];
    }
    const items: any[] = [];
    if (pulse.papers[0]) items.push({ kind: 'paper', ...pulse.papers[0] });
    if (pulse.repos[0]) items.push({ kind: 'repo', ...pulse.repos[0] });
    if (pulse.papers[1]) items.push({ kind: 'paper', ...pulse.papers[1] });
    if (pulse.repos[1]) items.push({ kind: 'repo', ...pulse.repos[1] });
    return items.slice(0, 4);
  }, [filter, pulse]);

  const briefingPoints = useMemo(() => {
    const pts: string[] = [];
    if (topPaper?.title) {
      pts.push(`Research: "${topPaper.title}" leads Hugging Face Daily Papers (${topPaper.upvotes} upvotes).`);
    }
    if (topRepo?.fullName) {
      pts.push(`Open Source: ${topRepo.fullName} (${topRepo.language}) is trending on GitHub with ${topRepo.stars.toLocaleString()} stars.`);
    }
    if (topLaunch?.name) {
      pts.push(`Aerospace: ${topLaunch.name} (${topLaunch.provider}) — Status: ${topLaunch.status}${topHn ? `; HN #1: "${topHn.title}"` : ''}.`);
    } else if (topHn?.title) {
      pts.push(`Hacker News #1: ${topHn.title} (${topHn.score} pts).`);
    }
    if (pts.length === 0) {
      pts.push('Syncing live Hugging Face papers, GitHub trending repos, SpaceDevs launches, and Hacker News...');
    }
    return pts;
  }, [topPaper, topRepo, topLaunch, topHn]);

  const handleSpeakBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `Torn Ring AI Tech Briefing. ${briefingPoints.join(' ')}`,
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
        {/* 1. 4-Card Live Tech & Space Pulse Strip */}
        <section
          aria-label="Live Tech Pulse"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
            marginBottom: 'var(--space-5)',
          }}
        >
          {/* Card 1: Hugging Face Daily Paper */}
          <a
            href={topPaper?.url || 'https://huggingface.co/papers'}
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
              background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.12), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(234, 179, 8, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#facc15', letterSpacing: '0.06em', marginBottom: '4px' }}>
                📄 HUGGING FACE PAPER
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topPaper ? topPaper.title : 'AI Research Papers'}
              </div>
              <div style={{ fontSize: '11px', color: '#fde047', fontWeight: 700, marginTop: '2px' }}>
                {topPaper ? `▲ ${topPaper.upvotes} upvotes • Daily Paper` : 'Hugging Face Hub'}
              </div>
            </div>
          </a>

          {/* Card 2: GitHub Trending */}
          <a
            href={topRepo?.url || 'https://github.com/trending'}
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
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(59, 130, 246, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#60a5fa', letterSpacing: '0.06em', marginBottom: '4px' }}>
                ⭐ GITHUB TRENDING
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topRepo ? topRepo.fullName : 'Open-Source AI Repos'}
              </div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginTop: '2px' }}>
                {topRepo ? `★ ${topRepo.stars.toLocaleString()} • ${topRepo.language}` : 'GitHub API Live'}
              </div>
            </div>
          </a>

          {/* Card 3: Next Rocket Launch */}
          <a
            href={topLaunch?.url || 'https://thespacedevs.com'}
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
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.14), rgba(17, 20, 28, 0.96))',
              border: '1px solid rgba(168, 85, 247, 0.35)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#c084fc', letterSpacing: '0.06em', marginBottom: '4px' }}>
                🚀 NEXT ROCKET LAUNCH
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topLaunch ? topLaunch.name : 'Orbital Launch Manifest'}
              </div>
              <div style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 700, marginTop: '2px' }}>
                {topLaunch ? `${topLaunch.provider} • ${topLaunch.status}` : 'SpaceDevs Live'}
              </div>
            </div>
            {topLaunch?.image && (
              <img
                src={topLaunch.image}
                alt={topLaunch.name}
                style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
          </a>

          {/* Card 4: Hacker News #1 */}
          <a
            href={topHn?.url || 'https://news.ycombinator.com'}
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
                🔥 HACKER NEWS #1
              </div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {topHn ? topHn.title : 'Top Developer Discussions'}
              </div>
              <div style={{ fontSize: '11px', color: '#fdba74', fontWeight: 700, marginTop: '2px' }}>
                {topHn ? `▲ ${topHn.score} pts • ${topHn.descendants || 0} comments` : 'Y Combinator HN'}
              </div>
            </div>
          </a>
        </section>

        {/* 2. Header + Refresh Feed + View Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING TECH, AI &amp; SPACE
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Developer deep-dives, AI research papers, GitHub trending, space launches &amp; live Hacker News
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

        {/* 3. Category Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          {TECH_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: filter === tab.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: filter === tab.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 4. ✦ AI Tech Briefing Card */}
        <section
          aria-label="AI Tech Briefing"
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
              ✦ AI Tech Briefing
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

        {/* 5. 65/35 Balanced Hero + Hacker News Top Discussions Split */}
        {(heroStory || hackerNews.length > 0) && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: 'var(--space-8)',
              alignItems: 'stretch',
            }}
          >
            {heroStory && (
              <Link
                to={`/articles/${heroStory.slug}`}
                style={{
                  gridColumn: hackerNews.length > 0 ? 'span 2' : 'span 1',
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
                  src={heroStory.imageUrl || FALLBACK_TECH_IMG}
                  alt={heroStory.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const t = e.currentTarget;
                    if (t.src !== FALLBACK_TECH_IMG) t.src = FALLBACK_TECH_IMG;
                  }}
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
                    background: 'linear-gradient(to top, rgba(9,11,16,0.97) 18%, rgba(9,11,16,0.38) 65%, transparent 100%)',
                  }}
                />
                <div style={{ position: 'relative', padding: '22px', zIndex: 1 }}>
                  <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '6px', background: 'var(--color-primary)', color: '#fff', fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em', marginBottom: '10px' }}>
                    {heroStory.category || 'TECH & AI'} BREAKTHROUGH
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.25rem, 2.2vw, 1.8rem)', fontWeight: 900, color: '#fff', margin: '0 0 8px 0', lineHeight: 1.2 }}>
                    {heroStory.title}
                  </h2>
                  {heroStory.excerpt && (
                    <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', margin: '0 0 12px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {heroStory.excerpt}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 700, color: '#fb7185' }}>
                    <span>{heroStory.sourceName || 'TORN RING TECH'}</span>
                    <span>Read AI Summary →</span>
                  </div>
                </div>
              </Link>
            )}

            {hackerNews.length > 0 && (
              <aside
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 12px 0' }}>
                    🔥 Hacker News Top Discussions
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {hackerNews.slice(0, 5).map((h: any, i: number) => (
                      <a
                        key={h.id || i}
                        href={h.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'none', paddingBottom: '10px', borderBottom: i < 4 ? '1px solid var(--border-primary)' : 'none', display: 'block' }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: '3px' }}>
                          {i + 1}. {h.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          ▲ {h.score} pts • 💬 {h.descendants || 0} comments • by {h.by}
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </aside>
            )}
          </section>
        )}

        {/* 6. 🤖 Trending AI Papers & Open-Source Repos (4-Card Strip) */}
        {openSourceShowcase.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-3)' }}>
              🤖 Trending AI Papers &amp; Open-Source Repos
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
              {openSourceShowcase.map((item: any, idx: number) => (
                <a
                  key={`${item.kind}-${item.id || idx}`}
                  href={item.url}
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
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 900, color: item.kind === 'paper' ? '#facc15' : '#60a5fa', textTransform: 'uppercase', marginBottom: '6px' }}>
                      {item.kind === 'paper' ? '📄 Hugging Face Paper' : `⭐ GitHub • ${item.language}`}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.kind === 'paper' ? item.title : item.fullName}
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {item.kind === 'paper' ? `▲ ${item.upvotes} upvotes` : `★ ${item.stars.toLocaleString()} stars`}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 7. Main Tech, AI & Space Articles (Full-Width 3-Column Grid) */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading tech & science feeds..." />
          </div>
        ) : (
          <>
            {gridArticles.length > 0 && (
              <section style={{ marginBottom: 'var(--space-8)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  ⚡ Deep Dives &amp; Space Dispatches
                </h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      viewMode === 'compact' ? '1fr' : 'repeat(auto-fill, minmax(290px, 1fr))',
                    gap: viewMode === 'compact' ? '8px' : '16px',
                  }}
                >
                  {gridArticles.map((a, idx) =>
                    viewMode === 'compact' ? (
                      <Link
                        key={`${a.id}-${idx}`}
                        to={`/articles/${a.slug}`}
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
                          <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', flexShrink: 0 }}>
                            {a.sourceName || a.category || 'TECH'}
                          </span>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {a.title}
                          </span>
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 700, flexShrink: 0 }}>Read →</span>
                      </Link>
                    ) : (
                      <Link
                        key={`${a.id}-${idx}`}
                        to={`/articles/${a.slug}`}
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
                            src={a.imageUrl || FALLBACK_TECH_IMG}
                            alt={a.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const t = e.currentTarget;
                              if (t.src !== FALLBACK_TECH_IMG) t.src = FALLBACK_TECH_IMG;
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>
                        <div style={{ padding: '14px' }}>
                          <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                            {a.sourceName || a.category} {a.readingTimeMinutes ? `• ${a.readingTimeMinutes} min read` : ''}
                          </div>
                          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: '6px' }}>
                            {a.title}
                          </div>
                          {a.excerpt && (
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {a.excerpt}
                            </div>
                          )}
                        </div>
                      </Link>
                    ),
                  )}
                </div>

                {hasMoreTech && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-5)' }}>
                    <button
                      type="button"
                      onClick={() => void loadTechFeed(techPage + 1, true)}
                      disabled={loadingMoreTech}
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
                      {loadingMoreTech ? 'Loading...' : 'Load More Tech & Science'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* 8. Latest Tech Headlines (Filtered Cleanly) */}
            {discoverNews.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  📰 Latest Tech, Dev &amp; Space Headlines
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {discoverNews.map((n: any, idx: number) => (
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
                          src={n.imageUrl || FALLBACK_TECH_IMG}
                          alt={n.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const t = e.currentTarget;
                            if (t.src !== FALLBACK_TECH_IMG) t.src = FALLBACK_TECH_IMG;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {n.sourceName || 'Tech'}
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
                      onClick={() => void loadMoreHeadlines()}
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
                      {loadingMoreNews ? 'Loading...' : 'Load More Headlines'}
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
    </AppShell>
  );
}
