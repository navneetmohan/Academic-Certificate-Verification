import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  Files,
  ShieldCheck,
  Blocks,
  Building2,
  Activity,
  Settings,
  LogOut,
  Bell,
  ChevronRight,
  Menu,
  X,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { authService, activityService } from '../services/api';

const NAV_ITEMS = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Issue Certificate', path: '/issue', icon: FilePlus2 },
  { label: 'Certificate Registry', path: '/certificates', icon: Files },
  { label: 'Verify Certificate', path: '/verify', icon: ShieldCheck },
  { label: 'Blockchain Explorer', path: '/explorer', icon: Blocks },
  { label: 'Institution Management', path: '/institution', icon: Building2 },
  { label: 'Activity Logs', path: '/activity', icon: Activity },
  { label: 'Settings', path: '/settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/issue': 'Issue Certificate',
  '/certificates': 'Certificate Registry',
  '/verify': 'Verify Certificate',
  '/explorer': 'Blockchain Explorer',
  '/institution': 'Institution Management',
  '/activity': 'Activity Logs',
  '/settings': 'Settings',
};

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(authService.getCurrentUser());
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setUser(authService.getCurrentUser());
  }, [location.pathname]);

  useEffect(() => {
    const onUnauthorized = () => {
      navigate('/login', { replace: true });
    };
    window.addEventListener('certledger:unauthorized', onUnauthorized);
    return () => window.removeEventListener('certledger:unauthorized', onUnauthorized);
  }, [navigate]);

  useEffect(() => {
    let active = true;
    activityService
      .list({ page: 1, page_size: 5 })
      .then((res) => {
        if (active) setNotifications(res.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    if (location.pathname.startsWith('/certificate/')) return 'Certificate Details';
    return ROUTE_TITLES[location.pathname] || 'Dashboard';
  };

  const isActive = (path) => {
    if (path === '/certificates' && location.pathname.startsWith('/certificate/')) return true;
    return location.pathname === path;
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-[#14213D] text-slate-200 select-none">
      {/* Brand */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
        <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="truncate">
              <span className="font-bold text-base text-white tracking-tight block leading-tight">
                CertLedger
              </span>
              <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                Enterprise Registry
              </span>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 hidden lg:block"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Institution Footer */}
      {(!collapsed || isMobile) && user && (
        <div className="p-3 m-3 rounded-lg bg-white/5 border border-white/10">
          <div className="flex items-center gap-2 text-xs font-medium text-white truncate">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{user.name}</span>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            {user.wallet_address}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#1E293B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-xl">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumbs */}
            <nav className="flex items-center gap-1.5 text-sm min-w-0" aria-label="Breadcrumb">
              <Link to="/dashboard" className="text-slate-500 hover:text-slate-900 font-medium hidden sm:inline">
                CertLedger
              </Link>
              <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-semibold text-slate-900 truncate">{getPageTitle()}</span>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Recent Activity</span>
                    <Link
                      to="/activity"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-brand-600 hover:underline font-medium"
                    >
                      View all
                    </Link>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">
                      No recent activity recorded.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="px-4 py-2.5 hover:bg-slate-50">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-800">{n.action}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(n.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{n.details || n.resource_id}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-[#14213D] text-white flex items-center justify-center text-xs font-bold">
                  {(user?.name || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-slate-900 leading-tight max-w-[140px] truncate">
                    {user?.name || 'Administrator'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono leading-tight">
                    {user?.email}
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {user?.wallet_address}
                    </p>
                  </div>
                  <Link
                    to="/institution"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Institution Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Account Settings
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
