import { SidebarNav } from './SidebarNav';
import { useSidebar } from '@/context/SidebarContext';

interface AppShellProps {
  children: React.ReactNode;
  sidebarOpen?: boolean;
  onToggle?: () => void;
}

export function AppShell({ children, sidebarOpen: propOpen, onToggle: propToggle }: AppShellProps) {
  const ctx = useSidebar();
  const isOpen = propOpen !== undefined ? propOpen : ctx.sidebarOpen;
  const handleToggle = propToggle || ctx.toggleSidebar;

  return (
    <div className="tr-shell" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: '100%', minHeight: '100vh' }}>
      <div className={`tr-left-rail ${!isOpen ? 'is-collapsed' : ''}`}>
        <SidebarNav isCollapsed={!isOpen} onToggle={handleToggle} />
      </div>

      <main className="tr-main">
        {children}
      </main>
    </div>
  );
}

AppShell.displayName = 'AppShell';
