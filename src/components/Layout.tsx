import { LayoutDashboard, Kanban, Users, Activity } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentPage: 'dashboard' | 'pipeline' | 'activities';
  onNavigate: (page: 'dashboard' | 'pipeline' | 'activities') => void;
}

export default function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pipeline' as const, label: 'Pipeline', icon: Kanban },
    { id: 'activities' as const, label: 'Activity Log', icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-navy-dark">
      <nav className="bg-navy border-b border-slate-700">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <img
                src="/main_short_whtie_logo.png"
                alt="Logo"
                className="h-8"
              />
            </div>

            <div className="flex space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-mint text-[#111827]'
                        : 'text-slate-300 hover:bg-navy-light hover:text-white'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
