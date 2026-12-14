import { Modal } from '@/components/ui/Modal';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  title: string;
}

export function VideoModal({ isOpen, onClose, videoId, title }: VideoModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div
        className="video-modal-container"
        style={{
          position: 'relative',
          width: '100%',
          height: '0',
          paddingBottom: '56.25%', // 16:9
          backgroundColor: '#000',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
        }}
      >
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
          title={title}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </Modal>
  );
}

VideoModal.displayName = 'VideoModal';
