interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  siblingCount?: number;
}

export function Pagination({ page, totalPages, onChange, siblingCount = 1 }: PaginationProps) {
  if (totalPages <= 1) return null;

  const range = (start: number, end: number) => {
    const length = end - start + 1;
    return Array.from({ length }, (_, i) => start + i);
  };

  const pages = range(1, totalPages);
  const showDots = totalPages > 2 * siblingCount + 4;

  const renderPageButton = (p: number, label?: string) => (
    <button
      key={p}
      type="button"
      onClick={() => onChange(p)}
      style={{
        padding: 'var(--space-2) var(--space-4)',
        fontSize: 'var(--text-sm)',
        fontWeight: p === page ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
        color: p === page ? 'var(--text-inverse)' : 'var(--text-secondary)',
        backgroundColor: p === page ? 'var(--color-primary)' : 'transparent',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-primary)',
        cursor: 'pointer',
      }}
    >
      {label || p}
    </button>
  );

  const visiblePages: Array<number | '...'> = [];

  if (showDots) {
    visiblePages.push(1);
    const left = Math.max(2, page - siblingCount);
    const right = Math.min(totalPages - 1, page + siblingCount);
    if (left > 2) visiblePages.push('...');
    range(left, right).forEach((p) => visiblePages.push(p));
    if (right < totalPages - 1) visiblePages.push('...');
    visiblePages.push(totalPages);
  } else {
    pages.forEach((p) => visiblePages.push(p));
  }

  return (
    <nav className="pagination" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', justifyContent: 'center' }}>
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        style={{
          padding: 'var(--space-2) var(--space-4)',
          fontSize: 'var(--text-sm)',
          opacity: page === 1 ? 0.5 : 1,
          cursor: page === 1 ? 'not-allowed' : 'pointer',
          color: 'var(--text-secondary)',
        }}
      >
        Previous
      </button>
      {visiblePages.map((item) => {
        if (item === '...') {
          return (
            <span key="dots" style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-2) var(--space-4)' }}>
              …
            </span>
          );
        }
        return renderPageButton(item);
      })}
      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
        style={{
          padding: 'var(--space-2) var(--space-4)',
          fontSize: 'var(--text-sm)',
          opacity: page === totalPages ? 0.5 : 1,
          cursor: page === totalPages ? 'not-allowed' : 'pointer',
          color: 'var(--text-secondary)',
        }}
      >
        Next
      </button>
    </nav>
  );
}

Pagination.displayName = 'Pagination';
