import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ADMIN_MENU = [
  { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/jobs', label: 'Manage Jobs', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: FileCheck2 },
  { to: '/admin/students', label: 'Students', icon: Users },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('Logged out.');
    navigate('/login');
  };

  const displayName = user?.full_name || user?.username || 'Placement Officer';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-[#F1EDFF] text-[#6D4AFF] font-semibold'
        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-100 px-4 py-5 justify-between">
      <div>
        <div className="flex items-center justify-between px-2 mb-7">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#5735E8] text-white flex items-center justify-center shadow-sm shadow-[#6D4AFF]/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">Jobflow</span>
              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#F1EDFF] text-[#6D4AFF] text-[10px] font-bold uppercase">
                Admin
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
          Placement Console
        </p>
        <nav className="space-y-1">
          {ADMIN_MENU.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#6D4AFF] to-[#4F2CD9] p-4 text-white">
          <div className="flex items-center gap-2 mb-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-bold">Django Admin Backup</span>
          </div>
          <p className="text-[11px] text-white/80 leading-relaxed">
            Access low-level ORM tables and bulk admin controls anytime.
          </p>
          <a
            href="http://127.0.0.1:8000/admin/"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#6D4AFF] text-xs font-semibold hover:bg-white/90 transition"
          >
            Open Django Admin <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2 px-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6D4AFF] to-[#8F73FF] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate">Placement Officer</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white/80 backdrop-blur border-b border-slate-100 px-4 sm:px-7 py-4 sticky top-0 z-30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Placement Officer Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-400">
                  Manage campus job drives, review student applications, and schedule interviews.
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate('/admin/jobs?new=true')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#6D4AFF]/25 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Post Job</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
