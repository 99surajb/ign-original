interface ImageLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  images: { src: string; alt: string }[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export function ImageLightbox({
  isOpen,
  onClose,
  images,
  currentIndex,
  onIndexChange,
}: ImageLightboxProps) {
  if (!isOpen) return null;

  return (
    <div
      className="image-lightbox"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        zIndex: 'var(--z-modal)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-4)',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 'var(--space-4)',
          right: 'var(--space-4)',
          background: 'none',
          border: 'none',
          color: 'var(--text-secondary)',
          fontSize: 'var(--text-3xl)',
          cursor: 'pointer',
          lineHeight: 1,
          padding: 'var(--space-2)',
        }}
        aria-label="Close lightbox"
      >
        ×
      </button>

      <div
        style={{
          position: 'relative',
          maxWidth: '90vw',
          maxHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <button
          type="button"
          onClick={() => onIndexChange((currentIndex - 1 + images.length) % images.length)}
          disabled={images.length <= 1}
          style={{
            position: 'absolute',
            left: 0,
            background: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            width: '48px',
            height: '48px',
            borderRadius: 'var(--radius-full)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-primary)',
            cursor: images.length > 1 ? 'pointer' : 'not-allowed',
            opacity: images.length > 1 ? 1 : 0.3,
          }}
          aria-label="Previous image"
        >
          <span style={{ fontSize: 'var(--text-xl)' }}>{'‹'}</span>
        </button>

        <img
          src={images[currentIndex]?.src}
          alt={images[currentIndex]?.alt}
          style={{
            maxWidth: '100%',
            maxHeight: '80vh',
            objectFit: 'contain',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-xl)',
          }}
          loading="eager"
        />

        <button
          type="button"
          onClick={() => onIndexChange((currentIndex + 1) % images.length)}
          disabled={images.length <= 1}
          style={{
            position: 'absolute',
            right: 0,
            background: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            width: '48px',
            height: '48px',
            borderRadius: 'var(--radius-full)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-primary)',
            cursor: images.length > 1 ? 'pointer' : 'not-allowed',
            opacity: images.length > 1 ? 1 : 0.3,
          }}
          aria-label="Next image"
        >
          <span style={{ fontSize: 'var(--text-xl)' }}>{'›'}</span>
        </button>
      </div>

      <div
        style={{
          marginTop: 'var(--space-4)',
          color: 'var(--text-secondary)',
          fontSize: 'var(--text-sm)',
        }}
      >
        {currentIndex + 1} / {images.length}
      </div>
    </div>
  );
}

ImageLightbox.displayName = 'ImageLightbox';
