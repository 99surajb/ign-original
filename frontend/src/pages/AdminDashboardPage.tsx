import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Button, LoadingSpinner } from '@/components';
import { useAuth } from '@/context/AuthContext';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState<any>(null);
  const [watchdog, setWatchdog] = useState<any>(null);
  const [runningIngest, setRunningIngest] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [runningWatchdog, setRunningWatchdog] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const loadOverview = async () => {
    try {
      setError('');
      const [ovRes, wdRes] = await Promise.all([
        fetch('/api/v1/admin/overview').then((r) => r.json()),
        fetch('/api/v1/watchdog/status').then((r) => r.json()).catch(() => null),
      ]);
      setOverview(ovRes);
      if (wdRes?.data) setWatchdog(wdRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
    const timer = setInterval(() => {
      void loadOverview();
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleIngestNow = async () => {
    if (runningIngest) return;
    setRunningIngest(true);
    setNotice('');
    try {
      const res = await fetch('/api/v1/admin/ingest-now', { method: 'POST' }).then((r) => r.json());
      setNotice(
        `AI Editorial cycle complete: ${res?.status?.newArticlesLastRun ?? 0} new articles published (provider: ${res?.status?.providerUsed || 'none'}).`,
      );
      await loadOverview();
    } catch (err: any) {
      setError(err.message || 'AI ingest failed');
    } finally {
      setRunningIngest(false);
    }
  };

  const handleClearCaches = async () => {
    if (clearingCache) return;
    setClearingCache(true);
    setNotice('');
    try {
      await fetch('/api/v1/admin/clear-caches', { method: 'POST' });
      setNotice('All live pulse & storefront caches cleared.');
      await loadOverview();
    } catch (err: any) {
      setError(err.message || 'Cache clear failed');
    } finally {
      setClearingCache(false);
    }
  };

  const handleRunWatchdog = async () => {
    if (runningWatchdog) return;
    setRunningWatchdog(true);
    try {
      const res = await fetch('/api/v1/watchdog/run', { method: 'POST' }).then((r) => r.json());
      if (res?.data) setWatchdog(res.data);
      setNotice('AI Watchdog audit completed.');
    } catch {
      setError('Watchdog check failed.');
    } finally {
      setRunningWatchdog(false);
    }
  };

  if (loading && !overview) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading TORN RING Command Center..." />
        </div>
      </AppShell>
    );
  }

  const pipeline = overview?.pipeline || {};
  const server = overview?.server || {};
  const caches = overview?.caches || {};
  const recentArticles: any[] = Array.isArray(overview?.recentArticles) ? overview.recentArticles : [];
  const sourceHealth = overview?.sourceHealth || {};

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING ADMIN COMMAND CENTER
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Real-time AI editorial worker monitor, API source health, pulse caches &amp; recent publications
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => void loadOverview()}
              style={{ padding: '7px 14px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              ↻ Refresh Status
            </button>
            <button
              type="button"
              onClick={() => void handleIngestNow()}
              disabled={runningIngest}
              style={{ padding: '7px 14px', borderRadius: '999px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '12px', fontWeight: 800, cursor: runningIngest ? 'wait' : 'pointer' }}
            >
              {runningIngest ? 'Running AI Cycle...' : '▶ Run AI Publish Cycle'}
            </button>
            <button
              type="button"
              onClick={() => void handleClearCaches()}
              disabled={clearingCache}
              style={{ padding: '7px 14px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              {clearingCache ? 'Clearing...' : '🧹 Clear Caches'}
            </button>
            <Link
              to="/admin/content"
              style={{ padding: '7px 14px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
            >
              Manage Content →
            </Link>
            <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
              {user?.displayName || 'Admin'}
            </span>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Sign Out
            </Button>
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: 'var(--space-4)', padding: '12px 16px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#fca5a5', fontSize: '13px' }}>
            {error}
          </div>
        )}

        {notice && (
          <div style={{ marginBottom: 'var(--space-4)', padding: '12px 16px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10b981', color: '#6ee7b7', fontSize: '13px', fontWeight: 600 }}>
            {notice}
          </div>
        )}

        {/* 1. 4 KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: 'var(--space-6)' }}>
          <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total SQLite Articles</div>
            <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '4px' }}>{pipeline.totalDbArticles ?? 0}</div>
            <div style={{ fontSize: '11px', color: '#34d399', marginTop: '2px' }}>{pipeline.aiArticlesCount ?? 0} AI-authored</div>
          </div>

          <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active LLM Provider</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#fb7185', marginTop: '4px', textTransform: 'uppercase' }}>{pipeline.providerUsed || 'Ready'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>+{pipeline.newArticlesLastRun ?? 0} in last cycle</div>
          </div>

          <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Backend Uptime &amp; RAM</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#60a5fa', marginTop: '4px' }}>{Math.floor((server.uptimeSec || 0) / 60)}m</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{server.memoryMb || 0} MB RSS • {server.nodeVersion || 'Node'}</div>
          </div>

          <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>AI Watchdog Health</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: watchdog?.healthy === false ? '#ef4444' : '#34d399', marginTop: '4px' }}>
              {watchdog ? (watchdog.healthy ? 'HEALTHY' : 'ISSUES') : 'ACTIVE'}
            </div>
            <button type="button" onClick={() => void handleRunWatchdog()} disabled={runningWatchdog} style={{ marginTop: '6px', background: 'none', border: 'none', padding: 0, color: 'var(--color-primary)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
              {runningWatchdog ? 'Auditing...' : 'Run Route Audit →'}
            </button>
          </div>
        </div>

        {/* 2. AI Editorial Pipeline & Pulse Caches */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <section style={{ padding: '18px', borderRadius: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>
              🤖 AI Editorial Worker Schedule
            </h2>
            <div style={{ display: 'grid', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <div><strong>Last Run:</strong> {pipeline.lastRunAt ? new Date(pipeline.lastRunAt).toLocaleString() : 'Not yet'}</div>
              <div><strong>Next Scheduled Run:</strong> {pipeline.nextRunAt ? new Date(pipeline.nextRunAt).toLocaleString() : 'Every 30 min'}</div>
              <div><strong>Last Error:</strong> {pipeline.lastError || 'None (0 errors)'}</div>
            </div>
          </section>

          <section style={{ padding: '18px', borderRadius: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>
              📡 Live Pulse Caches &amp; Sources
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {[
                { label: 'Gaming Pulse', warm: caches.gamingPulse },
                { label: 'Anime Pulse', warm: caches.animePulse },
                { label: 'Esports Pulse', warm: caches.esportsPulse },
                { label: 'Sports Pulse', warm: caches.sportsPulse },
                { label: 'Tech Pulse', warm: caches.techPulse },
                { label: 'Reviews Pulse', warm: caches.reviewsPulse },
              ].map((c) => (
                <span
                  key={c.label}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: c.warm ? 'rgba(16,185,129,0.14)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${c.warm ? 'rgba(16,185,129,0.4)' : 'var(--border-primary)'}`,
                    color: c.warm ? '#34d399' : 'var(--text-muted)',
                  }}
                >
                  {c.label}: {c.warm ? 'WARM' : 'COLD'}
                </span>
              ))}
              <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, background: 'rgba(59,130,246,0.14)', border: '1px solid rgba(59,130,246,0.35)', color: '#93c5fd' }}>
                Storefront Cache: {caches.storefrontEntries ?? 0} keys
              </span>
            </div>
            {Array.isArray(sourceHealth?.sources) && sourceHealth.sources.length > 0 && (
              <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)' }}>
                Active Discovery Sources: {sourceHealth.sources.map((s: any) => s.name).join(' • ')}
              </div>
            )}
          </section>
        </div>

        {/* 3. Recently Published AI Articles */}
        <section style={{ padding: '18px', borderRadius: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px 0' }}>
            📰 Recently Published Articles ({recentArticles.length})
          </h2>
          {recentArticles.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No articles in SQLite yet. Click "Run AI Publish Cycle" above.</div>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {recentArticles.map((a) => (
                <div
                  key={a.id || a.slug}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-primary)',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
                      <span style={{ padding: '2px 7px', borderRadius: '6px', fontSize: '10px', fontWeight: 900, background: a.aiGenerated ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: '#fff' }}>
                        {a.aiGenerated ? 'AI AUTHORED' : 'RSS'}
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        {a.category} • {a.source}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {a.title}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : ''}
                    </span>
                    <Link
                      to={`/articles/${a.slug}`}
                      style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}
                    >
                      View →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
