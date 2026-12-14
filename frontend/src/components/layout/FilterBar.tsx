import { useState } from 'react';

interface FilterBarProps {
  onCategoryChange?: (category: string) => void;
  onSortChange?: (sort: string) => void;
}

const CATEGORIES = [
  { label: 'All', value: 'all' },
  { label: 'Games', value: 'games' },
  { label: 'Movies', value: 'movies' },
  { label: 'TV', value: 'tv' },
  { label: 'Comics', value: 'comics' },
  { label: 'Tech', value: 'tech' },
];

const SORT_OPTIONS = [
  { label: 'Latest', value: 'latest' },
  { label: 'Trending', value: 'trending' },
  { label: 'Top Rated', value: 'top-rated' },
];

export function FilterBar({ onCategoryChange, onSortChange }: FilterBarProps) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [reviewScores, setReviewScores] = useState(false);
  const [editorsChoice, setEditorsChoice] = useState(false);
  const [activeSort, setActiveSort] = useState('latest');

  return (
    <div className="filter-bar" style={{ marginBottom: 'var(--space-8)' }}>
      {/* Category pills */}
      <div
        className="category-pills"
        style={{
          display: 'flex',
          gap: 'var(--space-2)',
          overflowX: 'auto',
          marginBottom: 'var(--space-4)',
          scrollbarWidth: 'none',
        }}
      >
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.value;
          return (
            <button
              key={cat.value}
              onClick={() => {
                setActiveCategory(cat.value);
                onCategoryChange?.(cat.value);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: `var(--space-1) var(--space-3)`,
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-sm)',
                fontWeight: isActive ? 'var(--font-weight-bold)' : 'var(--font-weight-medium)',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                border: `1px solid ${isActive ? 'var(--color-primary)' : 'var(--border-primary)'}`,
                borderRadius: 'var(--radius-full)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
                whiteSpace: 'nowrap',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Toggles and sort */}
      <div
        className="filter-controls"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        {/* Review Scores toggle */}
        <div
          className="filter-toggle"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: `var(--space-1_5) var(--space-3)`,
            backgroundColor: 'var(--bg-surface)',
            border: `1px solid ${reviewScores ? 'var(--color-primary)' : 'var(--border-primary)'}`,
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
          }}
          onClick={() => setReviewScores(!reviewScores)}
        >
          <span
            style={{
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              backgroundColor: reviewScores ? 'var(--color-primary)' : 'var(--border-secondary)',
              transition: 'all var(--transition-fast)',
            }}
          />
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--text-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Review Scores
          </span>
        </div>

        {/* Editors' Choice toggle */}
        <div
          className="filter-toggle"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: `var(--space-1_5) var(--space-3)`,
            backgroundColor: 'var(--bg-surface)',
            border: `1px solid ${editorsChoice ? 'var(--color-primary)' : 'var(--border-primary)'}`,
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
          }}
          onClick={() => setEditorsChoice(!editorsChoice)}
        >
          <span
            style={{
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              backgroundColor: editorsChoice ? 'var(--color-primary)' : 'var(--border-secondary)',
              transition: 'all var(--transition-fast)',
            }}
          />
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--text-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Editors' Choice
          </span>
        </div>

        {/* Sort dropdown */}
        <div
          className="sort-dropdown"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: `var(--space-1_5) var(--space-3)`,
            backgroundColor: 'var(--bg-surface)',
            border: `1px solid var(--border-primary)`,
            borderRadius: 'var(--radius-full)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginRight: 'var(--space-1)',
            }}
          >
            Sort by
          </span>
          <select
            value={activeSort}
            onChange={(e) => {
              setActiveSort(e.target.value);
              onSortChange?.(e.target.value);
            }}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--text-primary)',
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              cursor: 'pointer',
              appearance: 'none',
              paddingRight: 'var(--space-2)',
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ color: 'var(--text-muted)', flexShrink: 0 }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </div>
    </div>
  );
}

FilterBar.displayName = 'FilterBar';
