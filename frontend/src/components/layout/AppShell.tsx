import { SidebarNav } from './SidebarNav';

interface AppShellProps {
  children: React.ReactNode;
  sidebarOpen?: boolean;
  onToggle?: () => void;
}

export function AppShell({ children, sidebarOpen = true, onToggle }: AppShellProps) {
  return (
    <div className="tr-shell" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: '100%', minHeight: '100vh', overflowX: 'hidden' }}>
      <div className="tr-left-rail">
        <SidebarNav isCollapsed={!sidebarOpen} onToggle={onToggle} />
      </div>

      <main className="tr-main" style={{ flex: '1 1 0%', minWidth: 0, maxWidth: '1180px', padding: '18px 24px', margin: 0 }}>
        {children}
      </main>
    </div>
  );
}

AppShell.displayName = 'AppShell';
