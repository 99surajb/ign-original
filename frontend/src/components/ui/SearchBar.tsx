interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (query: string) => void;
  disabled?: boolean;
}

export function SearchBar({
  placeholder = 'Search games, news, reviews...',
  value,
  onChange,
  onSubmit,
  disabled,
}: SearchBarProps) {
  return (
    <div className="search-bar" style={{ position: 'relative', display: 'flex', width: '100%', maxWidth: 500 }}>
      <svg
        className="search-icon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        style={{
          position: 'absolute',
          left: '0.75rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-muted)',
        }}
      >
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" />
      </svg>
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.(value || '');
        }}
        disabled={disabled}
        className="search-input"
        style={{
          width: '100%',
          padding: '0.625rem 1rem 0.625rem 2.75rem',
          fontSize: 'var(--text-base)',
          fontFamily: 'inherit',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-lg)',
          color: 'var(--text-primary)',
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
}

SearchBar.displayName = 'SearchBar';
