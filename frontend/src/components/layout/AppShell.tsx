import { SidebarNav } from './SidebarNav';

interface AppShellProps {
  children: React.ReactNode;
  sidebarOpen?: boolean;
}

export function AppShell({ children, sidebarOpen = true }: AppShellProps) {
  return (
    <div className="tr-shell" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: '100%', minHeight: '100vh', overflowX: 'hidden' }}>
      <div className="tr-left-rail">
        <SidebarNav isCollapsed={!sidebarOpen} onToggle={() => {}} />
      </div>

      <main className="tr-main" style={{ flex: '1 1 0%', minWidth: 0, maxWidth: '1160px', padding: '16px 24px', margin: 0 }}>
        {children}
      </main>
    </div>
  );
}

AppShell.displayName = 'AppShell';
