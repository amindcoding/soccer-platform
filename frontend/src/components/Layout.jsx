import { Outlet, Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, Users, Calendar, Dumbbell, HeartPulse, DollarSign, LogOut, Target } from 'lucide-react';

export default function Layout({ user, onLogout }) {
  const location = useLocation();

  const navigation = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Players', path: '/players', icon: Users },
    { name: 'Matches', path: '/matches', icon: Calendar },
    { name: 'Trainings', path: '/trainings', icon: Dumbbell },
    { name: 'Injuries', path: '/injuries', icon: HeartPulse },
    { name: 'Finances', path: '/finances', icon: DollarSign },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col" data-testid="sidebar">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>Soccer Manager</h1>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2" data-testid="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.name.toLowerCase()}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-emerald-500 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="mb-4 p-3 bg-slate-800 rounded-lg">
            <p className="text-sm text-slate-400">Logged in as</p>
            <p className="font-semibold text-white" data-testid="user-name">{user?.full_name}</p>
            <p className="text-xs text-emerald-400" data-testid="user-role">{user?.role}</p>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full border-slate-700 hover:bg-slate-800 hover:text-white"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-slate-950">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}