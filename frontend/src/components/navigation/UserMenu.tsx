import { Dropdown } from '../ui/Dropdown';
import { Button } from '../ui/Button';

interface UserMenuProps {
  isAuthenticated: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onProfile?: () => void;
}

export function UserMenu({
  isAuthenticated,
  onLogin,
  onLogout,
  onProfile,
}: UserMenuProps) {
  return (
    <div
      className="user-menu"
      style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}
    >
      {isAuthenticated ? (
        <Dropdown
          trigger={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 'var(--space-2) var(--space-4)' }}
            >
              Profile
            </button>
          }
        >
          {onProfile && (
            <button
              type="button"
              onClick={onProfile}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: 'var(--space-3) var(--space-4)',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-secondary)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              View Profile
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: 'var(--space-3) var(--space-4)',
              fontSize: 'var(--text-sm)',
              color: 'var(--color-primary)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              marginTop: 'var(--space-2)',
              borderTop: '1px solid var(--border-primary)',
              paddingTop: 'var(--space-4)',
            }}
          >
            Sign Out
          </button>
        </Dropdown>
      ) : (
        <Button variant="secondary" size="sm" onClick={onLogin}>
          Sign In
        </Button>
      )}
    </div>
  );
}

UserMenu.displayName = 'UserMenu';
