import React from 'react';

interface DropdownProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
}

export function Dropdown({ trigger, children, align = 'right' }: DropdownProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div
      className="dropdown"
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {trigger}
      </button>
      {isOpen && (
        <div
          className="dropdown-menu"
          style={{
            position: 'absolute',
            top: '100%',
            [align]: 0,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)',
            minWidth: '180px',
            zIndex: 'var(--z-dropdown)',
            padding: 'var(--space-2)',
            marginTop: 'var(--space-2)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

Dropdown.displayName = 'Dropdown';
