import { useEffect } from 'react';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  title: string;
}

export function VideoModal({ isOpen, onClose, videoId, title }: VideoModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-8)',
      }}
    >
      <button
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 'var(--space-4)',
          right: 'var(--space-4)',
          background: 'none',
          border: 'none',
          color: '#ffffff',
          fontSize: 'var(--text-2xl)',
          cursor: 'pointer',
          zIndex: 10000,
        }}
      >
        ✕
      </button>
      <div style={{ maxWidth: '960px', width: '100%', aspectRatio: '16 / 9', backgroundColor: '#000000' }}>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
          title={title}
          style={{ width: '100%', height: '100%' }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <h2
        style={{
          marginTop: 'var(--space-6)',
          color: '#ffffff',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--font-weight-bold)',
          textAlign: 'center',
        }}
      >
        {title}
      </h2>
    </div>
  );
}

VideoModal.displayName = 'VideoModal';
