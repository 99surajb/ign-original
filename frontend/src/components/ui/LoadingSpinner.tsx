interface LoadingSpinnerProps {
  size?: 'sm' | 'base' | 'lg';
  label?: string;
}

export function LoadingSpinner({ size = 'base', label }: LoadingSpinnerProps) {
  const sizes = {
    sm: { width: 16, height: 16 },
    base: { width: 24, height: 24 },
    lg: { width: 40, height: 40 },
  };
  const dims = sizes[size];

  return (
    <div
      className="loading-spinner"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-3)',
        opacity: '1',
      }}
    >
      <div
        className="spinner"
        style={{ width: dims.width, height: dims.height }}
      />
      {label && (
        <span className="spinner-label" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          {label}
        </span>
      )}
    </div>
  );
}

LoadingSpinner.displayName = 'LoadingSpinner';
