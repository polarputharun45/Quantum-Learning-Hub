import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Atom,
  BookOpen,
  LayoutDashboard,
  Gamepad2,
  FlaskConical,
  Video,
  ClipboardCheck,
  Code2,
  Users,
  FileEdit,
  HelpCircle,
  CheckSquare,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Shield,
  ListChecks,
  Calculator,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../lib/theme';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const studentNav: NavItem[] = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Learn Syllabus', to: '/learn', icon: BookOpen },
    { label: '250 Mandatory Qs', to: '/mandatory', icon: ListChecks },
    { label: 'Quantum Arena', to: '/practice', icon: ClipboardCheck },
    { label: 'Numerical Lab', to: '/numerical', icon: Calculator },
    { label: 'Code Arena (Py/Java)', to: '/code-arena', icon: Code2 },
    { label: 'PythonSciPy Lab', to: '/coding', icon: FlaskConical },
    { label: 'Visualizations', to: '/visualizations', icon: Atom },
    { label: 'Videos', to: '/videos', icon: Video },
    { label: 'Quantum Games', to: '/games', icon: Gamepad2 },
    { label: 'Progress & Cert', to: '/certificate', icon: Award },
  ];

  const facultyNav: NavItem[] = [
    { label: 'Faculty Analytics', to: '/faculty', icon: LayoutDashboard },
    { label: 'Evaluate Queue', to: '/faculty/evaluations', icon: CheckSquare },
    { label: 'Manage Content', to: '/faculty/content', icon: FileEdit },
    { label: 'Questions & Games', to: '/faculty/questions', icon: HelpCircle },
    { label: 'Learn Workspace', to: '/learn', icon: BookOpen },
    { label: 'Visualizations', to: '/visualizations', icon: FlaskConical },
  ];

  const adminNav: NavItem[] = [
    { label: 'Admin Console', to: '/admin', icon: Shield },
    { label: 'Faculty Analytics', to: '/faculty', icon: Users },
    { label: 'Evaluate Queue', to: '/faculty/evaluations', icon: CheckSquare },
    { label: 'Manage Content', to: '/faculty/content', icon: FileEdit },
    { label: 'Questions & Games', to: '/faculty/questions', icon: HelpCircle },
    { label: 'Learn Workspace', to: '/learn', icon: BookOpen },
  ];

  const navItems = user?.role === 'admin' ? adminNav : user?.role === 'faculty' ? facultyNav : studentNav;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#fffdf0] dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col border-r border-yellow-200 dark:border-yellow-900/60 bg-white dark:bg-navy-900 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-yellow-200 dark:border-yellow-900/60">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow-md shadow-quantum-500/20">
              <Atom className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-none">Quantum Hub</div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">CSE218 • KARE</div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to || (item.to !== '/faculty' && item.to !== '/admin' && item.to !== '/dashboard' && location.pathname.startsWith(item.to + '/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-quantum-400 text-neutral-950 shadow-sm shadow-quantum-600/25'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-yellow-200 dark:border-yellow-900/60 p-3 space-y-2">
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-xs font-bold truncate">{user.full_name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="inline-flex rounded-full bg-quantum-100 dark:bg-quantum-900/50 px-2 py-0.5 text-[10px] font-bold uppercase text-quantum-700 dark:text-quantum-300">
                  {user.role}
                </span>
                {user.role === 'student' && (
                  <span className="text-[11px] font-mono font-bold text-amber-500">{user.xp_points} XP</span>
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        )}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-yellow-200/80 dark:border-yellow-900/60 bg-white/80 dark:bg-navy-900/80 backdrop-blur px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block text-xs font-medium text-slate-500 dark:text-slate-400">
              Kalasalingam Academy of Research and Education • <span className="text-slate-800 dark:text-slate-200 font-semibold">CSE218 Quantum Computation & Information</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title="Toggle light/dark theme"
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
