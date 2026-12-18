import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  Check,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  Search,
  Settings,
  Upload,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import UploadResumeModal from './UploadResumeModal';

const MAIN_MENU = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Job Listings', icon: Briefcase },
  { to: '/applications', label: 'My Applications', icon: FileText },
  { to: '/interviews', label: 'Interview Schedule', icon: Calendar },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const notifRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications/');
      setNotifications(data.results || []);
      setUnreadCount(data.unread_count ?? 0);
    } catch {
      // Silent fail on background poll
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read/`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      toast.error('Failed to mark notification as read.');
    }
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/jobs?search=${encodeURIComponent(q)}` : '/jobs');
  };

  const handleLogout = () => {
    logout();
    toast.info('Logged out.');
    navigate('/login');
  };

  const displayName = user?.full_name || user?.username || 'Student';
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
        {/* Brand header */}
        <div className="flex items-center justify-between px-2 mb-7">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#5735E8] text-white flex items-center justify-center shadow-sm shadow-[#6D4AFF]/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Jobflow</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="hidden lg:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-400">
            <PanelLeftClose className="w-4 h-4" />
          </span>
        </div>

        {/* MAIN MENU */}
        <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
          Main Menu
        </p>
        <nav className="space-y-1">
          {MAIN_MENU.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Purple Promo Card (matches screenshot) */}
        <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#6D4AFF] via-[#6743F7] to-[#4F2CD9] p-4 text-white relative overflow-hidden shadow-md shadow-[#6D4AFF]/20">
          <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full border-8 border-white/15 bg-white/10" />
          <div className="absolute right-2 top-2 w-9 h-9 rounded-full border-4 border-white/20" />
          <h4 className="font-bold text-sm leading-snug pr-8">
            Interview Preparation Tips
          </h4>
          <p className="text-[11px] text-white/80 mt-1.5 leading-relaxed">
            Strategies to succeed in behavioral & technical placement rounds.
          </p>
          <button
            type="button"
            onClick={() => setTipsOpen(true)}
            className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#6D4AFF] text-xs font-semibold hover:bg-white/90 transition cursor-pointer"
          >
            Learn More <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* OTHER */}
        <p className="px-3 mt-6 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
          Other
        </p>
        <nav className="space-y-1">
          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={navClass}
          >
            <UserCircle className="w-4 h-4" />
            <span>Profile</span>
          </NavLink>
          <button
            type="button"
            onClick={() => {
              setHelpOpen(true);
              setMobileOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Help & Support</span>
          </button>
          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </NavLink>
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2 px-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6D4AFF] to-[#8F73FF] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white/80 backdrop-blur border-b border-slate-100 px-4 sm:px-7 py-4 sticky top-0 z-30">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Welcome Back, {displayName}!
                </h1>
                <p className="text-xs sm:text-sm text-slate-400">
                  Your Career Journey Starts Here. Track and Manage Your Applications Seamlessly.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Top Search */}
              <form onSubmit={handleGlobalSearch} className="relative flex-1 sm:w-56 md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search jobs..."
                  className="w-full pl-9 pr-4 py-2 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20 focus:border-[#6D4AFF]"
                />
              </form>

              {/* Notification Bell Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    fetchNotifications();
                  }}
                  className="relative p-2.5 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <span className="font-bold text-sm text-slate-900">Notifications</span>
                      <span className="text-xs font-medium text-[#6D4AFF]">
                        {unreadCount} unread
                      </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 mt-1">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-6">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`py-3 flex items-start justify-between gap-3 ${
                              n.is_read ? 'opacity-65' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-slate-700 leading-relaxed">{n.message}</p>
                              <p className="text-[10px] text-slate-400 mt-1">
                                {new Date(n.created_at).toLocaleString()}
                              </p>
                            </div>
                            {!n.is_read && (
                              <button
                                onClick={() => handleMarkRead(n.id)}
                                title="Mark as read"
                                className="p-1.5 rounded-lg bg-[#F1EDFF] text-[#6D4AFF] hover:bg-[#E4DCFF] shrink-0 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Upload Resume CTA */}
              <button
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#6D4AFF] hover:bg-[#5735E8] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#6D4AFF]/30 transition cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Resume</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          <Outlet context={{ openUploadModal: () => setUploadOpen(true), refreshNotifications: fetchNotifications }} />
        </main>
      </div>

      {/* Modals */}
      <UploadResumeModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => window.dispatchEvent(new CustomEvent('jobflow:profile-updated'))}
      />

      {tipsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900">Interview Preparation Tips</h3>
              <button onClick={() => setTipsOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="p-3 rounded-xl bg-[#F8F6FF]">
                <strong className="text-slate-900">1. Use the STAR Method:</strong> Structure behavioral answers around Situation, Task, Action, and measurable Result.
              </li>
              <li className="p-3 rounded-xl bg-[#F8F6FF]">
                <strong className="text-slate-900">2. Tailor Skills to Job Descriptions:</strong> Highlight matching technologies from the job&apos;s required skills list.
              </li>
              <li className="p-3 rounded-xl bg-[#F8F6FF]">
                <strong className="text-slate-900">3. Review Core Projects:</strong> Be ready to walk through architecture decisions, trade-offs, and testing in your resume projects.
              </li>
            </ul>
          </div>
        </div>
      )}

      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900">Help & Placement Support</h3>
              <button onClick={() => setHelpOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Need help with your resume, eligibility, or interview schedules? Contact the Campus Placement Cell at{' '}
              <span className="font-semibold text-[#6D4AFF]">placement@college.edu</span> or update your profile details on the Profile page.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
