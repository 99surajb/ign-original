interface ThumbnailProps {
  src: string;
  alt: string;
  width?: string | number;
  height?: string | number;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function Thumbnail({
  src,
  alt,
  width = '100%',
  height = '200px',
  className,
  loading = 'lazy',
}: ThumbnailProps) {
  return (
    <div
      className={`thumbnail ${className || ''}`}
      style={{
        width,
        height,
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-primary)',
        position: 'relative',
      }}
    >
      <img
        src={src}
        alt={alt}
        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
        loading={loading}
        decoding="async"
      />
    </div>
  );
}

Thumbnail.displayName = 'Thumbnail';
