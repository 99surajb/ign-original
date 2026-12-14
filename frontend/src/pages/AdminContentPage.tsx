import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, LoadingSpinner } from '@/components';
import { useAuth } from '@/context/AuthContext';

export default function AdminContentPage() {
  const [content, setContent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formMode, setFormMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    type: 'article' as 'article' | 'review' | 'guide',
    excerpt: '',
    body: '',
    categoryId: '',
    status: 'draft' as 'draft' | 'published' | 'scheduled',
    featured: false,
  });
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/content?limit=50');
      const data = await res.json();
      setContent(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load content');
    } finally {
      setLoading(false);
    }
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCreate = () => {
    setFormMode('create');
    setEditingItem(null);
    setFormData({
      title: '',
      slug: '',
      type: 'article',
      excerpt: '',
      body: '',
      categoryId: '',
      status: 'draft',
      featured: false,
    });
  };

  const handleEdit = (item: any) => {
    setFormMode('edit');
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      slug: item.slug || '',
      type: item.type || 'article',
      excerpt: item.excerpt || '',
      body: item.body || '',
      categoryId: item.categoryId || '',
      status: item.status || 'draft',
      featured: item.featured || false,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (formMode === 'create') {
        await fetch('/api/v1/admin/content', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch(`/api/v1/admin/content/${editingItem?.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      setFormMode('list');
      await loadContent();
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;
    try {
      await fetch(`/api/v1/admin/content/${id}`, { method: 'DELETE' });
      await loadContent();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <LoadingSpinner size="lg" label="Loading content..." />
      </div>
    );
  }

  return (
    <div className="admin-page" style={{ padding: 'var(--space-8) var(--space-4)' }}>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-8)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--text-3xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', margin: 0 }}>
              Content Management
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>
              Manage articles, reviews, and guides.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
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

        {formMode === 'list' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
              <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', margin: 0 }}>
                All Content ({content.length})
              </h2>
              <Button variant="primary" onClick={handleCreate}>
                + Add Content
              </Button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-primary)' }}>
                    <th style={{ textAlign: 'left', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'uppercase' }}>Title</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'uppercase' }}>Type</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ textAlign: 'left', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'uppercase' }}>Category</th>
                    <th style={{ textAlign: 'right', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', textTransform: 'uppercase' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {content.map((item) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border-primary)' }}>
                      <td style={{ padding: 'var(--space-4)', color: 'var(--text-primary)' }}>{item.title}</td>
                      <td style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{item.type}</td>
                      <td style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{item.status}</td>
                      <td style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{item.category?.name || item.categoryId}</td>
                      <td style={{ padding: 'var(--space-4)', textAlign: 'right' }}>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(item)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)} style={{ color: 'var(--color-primary)' }}>Delete</Button>
                      </td>
                    </tr>
                  ))}
                  {content.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No content found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
              <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', margin: 0 }}>
                {formMode === 'create' ? 'Create Content' : 'Edit Content'}
              </h2>
              <Button variant="secondary" onClick={() => setFormMode('list')}>
                Back to List
              </Button>
            </div>

            <form onSubmit={handleSave} style={{ maxWidth: '600px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 'var(--space-4)' }}>
                <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Excerpt</label>
                <textarea
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  rows={3}
                  style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                />
              </div>

              <div style={{ marginBottom: 'var(--space-4)' }}>
                <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Body</label>
                <textarea
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  rows={6}
                  style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                />
              </div>

              <div style={{ marginBottom: 'var(--space-4)' }}>
                <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Category ID</label>
                <input
                  type="text"
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  placeholder="UUID"
                  style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                />
              </div>

              <div style={{ marginBottom: 'var(--space-4)', display: 'flex', gap: 'var(--space-6)', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <label style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: 0, cursor: 'pointer' }}>Featured</label>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <label style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: 0 }}>Status:</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    style={{ padding: 'var(--space-2)', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)' }}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
              </div>

              <Button
                variant="primary"
                type="submit"
                disabled={loading}
                style={{ width: '100%', padding: 'var(--space-4)' }}
              >
                {loading ? <LoadingSpinner size="sm" /> : formMode === 'create' ? 'Create Content' : 'Update Content'}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
