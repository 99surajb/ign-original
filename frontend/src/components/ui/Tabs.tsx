import React from 'react';

interface TabsProps {
  items: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

export function Tabs({ items, value, onChange, children }: TabsProps) {
  const content = React.Children.toArray(children) as React.ReactElement[];

  return (
    <div className="tabs" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div
        className="tabs-list"
        role="tablist"
        style={{
          display: 'flex',
          gap: 'var(--space-1)',
          borderBottom: '1px solid var(--border-primary)',
          marginBottom: 'var(--space-4)',
        }}
      >
        {items.map((item) => {
          const isActive = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.value)}
              style={{
                padding: 'var(--space-3) var(--space-4)',
                fontSize: 'var(--text-sm)',
                fontWeight: isActive ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderBottom: isActive ? '2px solid var(--color-primary)' : 'transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                transition: 'color var(--transition-fast)',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="tabs-panels" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {content.map((panel, i) => (
          <div
            key={i}
            role="tabpanel"
            hidden={items[i].value !== value}
            style={{ display: items[i].value === value ? 'block' : 'none' }}
          >
            {panel}
          </div>
        ))}
      </div>
    </div>
  );
}

Tabs.displayName = 'Tabs';
