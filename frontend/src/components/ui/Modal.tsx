import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="modal-backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          zIndex: 'var(--z-modal-backdrop)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(4px)',
        }}
        onClick={onClose}
      >
        <div
          className="modal"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-xl)',
            boxShadow: 'var(--shadow-xl)',
            width: '90%',
            maxWidth: 700,
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 'var(--z-modal)',
          }}
        >
          {title && (
            <div
              className="modal-header"
              style={{
                padding: 'var(--space-6)',
                borderBottom: '1px solid var(--border-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 className="modal-title" style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-semibold)' }}>
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="modal-close"
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 'var(text-2xl)', cursor: 'pointer' }}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
          )}
          <div
            className="modal-body"
            style={{ padding: 'var(--space-6)', overflowY: 'auto', flex: 1 }}
          >
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

Modal.displayName = 'Modal';
