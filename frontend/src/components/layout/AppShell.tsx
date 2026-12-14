import { SidebarNav } from './SidebarNav';

interface AppShellProps {
  children: React.ReactNode;
  sidebarOpen?: boolean;
  onToggle?: () => void;
}

export function AppShell({ children, sidebarOpen = true, onToggle }: AppShellProps) {
  return (
    <div className="tr-shell" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: '100%', minHeight: '100vh', overflowX: 'hidden' }}>
      <div className={`tr-left-rail ${!sidebarOpen ? 'is-collapsed' : ''}`}>
        <SidebarNav isCollapsed={!sidebarOpen} onToggle={onToggle} />
      </div>

      <main className="tr-main">
        {children}
      </main>
    </div>
  );
}

AppShell.displayName = 'AppShell';
