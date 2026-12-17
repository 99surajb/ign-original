import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, LoadingSpinner, EmptyState } from '@/components';
import { useAuth } from '@/context/AuthContext';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ content: 0, categories: 0, users: 0 });
  const [watchdog, setWatchdog] = useState<any>(null);
  const [runningWatchdog, setRunningWatchdog] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const [contentRes, categoriesRes, wdRes] = await Promise.all([
          fetch('/api/v1/content?limit=1').then((r) => r.json()),
          fetch('/api/v1/categories').then((r) => r.json()),
          fetch('/api/v1/watchdog/status').then((r) => r.json()).catch(() => null),
        ]);
        setStats({
          content: contentRes.meta?.total || 0,
          categories: categoriesRes.data?.length || 0,
          users: 0,
        });
        if (wdRes?.data) setWatchdog(wdRes.data);
      } catch (err: any) {
        setError(err.message || 'Failed to load stats');
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading && stats.content === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <LoadingSpinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="admin-page" style={{ padding: 'var(--space-8) var(--space-4)' }}>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-8)' }}>
          <h1
            style={{
              fontSize: 'var(--text-3xl)',
              fontWeight: 'var(--font-weight-extrabold)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            Admin Dashboard
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
              {user?.displayName} ({user?.role})
            </span>
            <Button variant="secondary" onClick={handleLogout}>
              Sign Out
            </Button>
          </div>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid var(--color-primary)',
              color: 'var(--color-primary)',
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Content Items
            </div>
            <div style={{ fontSize: 'var(--text-4xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', marginTop: 'var(--space-2)' }}>
              {stats.content}
            </div>
          </div>
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Categories
            </div>
            <div style={{ fontSize: 'var(--text-4xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', marginTop: 'var(--space-2)' }}>
              {stats.categories}
            </div>
          </div>
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Users
            </div>
            <div style={{ fontSize: 'var(--text-4xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', marginTop: 'var(--space-2)' }}>
              {stats.users}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', margin: 0 }}>
            Quick Actions
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <Button
            variant="primary"
            onClick={() => navigate('/admin/content')}
            style={{ padding: 'var(--space-4) var(--space-8)' }}
          >
            Manage Content
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/categories')}
            style={{ padding: 'var(--space-4) var(--space-8)' }}
          >
            Manage Categories
          </Button>
        </div>

        <EmptyState
          title="Admin Dashboard"
          description="Welcome to the TORN RING admin panel. Use the quick actions above to manage content and categories."
        />

        {/* Autonomous AI Watchdog Panel */}
        <section style={{ marginTop: 'var(--space-8)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                🛡 Autonomous AI Watchdog
              </h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Last Sweep: {watchdog?.lastRunAt ? new Date(watchdog.lastRunAt).toLocaleString() : 'Pending'} • Total Sweeps: {watchdog?.totalSweeps || 0} • Images Repaired: {watchdog?.imagesRepairedTotal || 0}
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={runningWatchdog}
              onClick={async () => {
                setRunningWatchdog(true);
                try {
                  const r = await fetch('/api/v1/watchdog/run', { method: 'POST' }).then((res) => res.json());
                  if (r?.data) setWatchdog(r.data);
                } finally {
                  setRunningWatchdog(false);
                }
              }}
            >
              {runningWatchdog ? 'Scanning...' : 'Run Watchdog Sweep'}
            </Button>
          </div>

          {Array.isArray(watchdog?.providers) && watchdog.providers.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
              {watchdog.providers.map((p: any) => (
                <div
                  key={p.name}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${p.status === 'OK' ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.45)'}`,
                    background: 'var(--bg-tertiary)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>{p.name}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{p.latencyMs}ms</div>
                  </div>
                  <span style={{ fontSize: '10px', fontWeight: 800, color: p.status === 'OK' ? '#22c55e' : '#ef4444' }}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
