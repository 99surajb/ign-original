interface ImageGalleryProps {
  images: { src: string; alt: string; caption?: string }[];
  currentIndex?: number;
  onIndexChange?: (index: number) => void;
}

export function ImageGallery({
  images,
  currentIndex = 0,
  onIndexChange,
}: ImageGalleryProps) {
  if (images.length === 0) return null;

  return (
    <div className="image-gallery" style={{ width: '100%', position: 'relative' }}>
      <div
        className="gallery-main"
        style={{
          position: 'relative',
          width: '100%',
          height: '500px',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-primary)',
        }}
      >
        <img
          src={images[currentIndex]?.src}
          alt={images[currentIndex]?.alt}
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
          loading="eager"
        />
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onIndexChange?.((currentIndex + 1) % images.length)}
            style={{
              position: 'absolute',
              right: 'var(--space-4)',
              bottom: 'var(--space-4)',
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              color: 'var(--text-primary)',
              border: 'none',
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-full)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: 'var(--text-sm)',
            }}
          >
            {currentIndex + 1} / {images.length}
          </button>
        )}
      </div>

      {images.length > 1 && (
        <div
          className="gallery-thumbs"
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-4)',
            overflowX: 'auto',
            paddingBottom: 'var(--space-2)',
          }}
        >
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => onIndexChange?.(i)}
              style={{
                width: '80px',
                height: '60px',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: i === currentIndex ? '2px solid var(--color-primary)' : '1px solid var(--border-primary)',
                backgroundColor: 'var(--bg-tertiary)',
                flexShrink: 0,
                cursor: 'pointer',
                opacity: i === currentIndex ? 1 : 0.6,
                transition: 'opacity var(--transition-fast), border-color var(--transition-fast)',
              }}
            >
              <img
                src={img.src}
                alt={img.alt}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

ImageGallery.displayName = 'ImageGallery';
