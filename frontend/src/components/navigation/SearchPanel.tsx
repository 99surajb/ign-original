import React from 'react';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
}

export function SearchPanel({ isOpen, onClose, onSearch }: SearchPanelProps) {
  const [query, setQuery] = React.useState('');

  return (
    <div
      className="search-panel"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--bg-secondary)',
        zIndex: 'var(--z-modal)',
        transform: isOpen ? 'translateY(0)' : 'translateY(-100%)',
        transition: 'transform var(--transition-base) ease-in-out',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ padding: 'var(--space-6)', borderBottom: '1px solid var(--border-primary)' }}>
        <Button variant="ghost" size="sm" onClick={onClose} style={{ padding: 'var(--space-2)' }}>
          <span style={{ fontSize: 'var(--text-xl)' }}>{'←'}</span>
          <span className="visually-hidden">Close search</span>
        </Button>
      </div>
      <div style={{ padding: 'var(--space-6)' }}>
        <input
          type="search"
          placeholder="Search games, news, reviews..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onSubmit={(e) => {
            e.preventDefault();
            onSearch(query);
          }}
          autoFocus
          style={{
            width: '100%',
            padding: 'var(--space-4)',
            fontSize: 'var(--text-xl)',
            fontFamily: 'inherit',
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-xl)',
            color: 'var(--text-primary)',
          }}
        />
      </div>
      <div style={{ padding: 'var(--space-0) var(--space-6)', flex: 1, overflowY: 'auto' }}>
        {query ? (
          <EmptyState title="No results found" description={`No results found for "${query}"`} />
        ) : (
          <EmptyState
            title="Search"
            description="Enter a game title, news topic, or review to get started."
          />
        )}
      </div>
    </div>
  );
}

SearchPanel.displayName = 'SearchPanel';
