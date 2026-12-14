/**
 * @efferd/app-shell-2 — Unified Warm Editorial App Shell (Theme C)
 * Single light-first palette: #F6F1E8 canvas, #F9F6EF sidebar, #FFFCF6 cards, #68744E olive, #353528 charcoal.
 * Features clickable profile trigger in header opening DropdownMenuMorph (My Profile, Account Settings, Security, Sign Out).
 */

import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  History,
  SlidersHorizontal,
  Bell,
  Users,
  ShieldAlert,
  ClipboardList,
  BarChart3,
  Settings,
  LogOut,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Search,
  ChevronDown,
  User,
  Shield,
} from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { GlobalSearchModal } from '../common/GlobalSearchModal.jsx';
import { IconSwap, DropdownMenuMorph } from '../transitions/index.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { cn } from '../../lib/utils.js';

export function AppShell({
  children,
  role = 'faculty',
  title = '',
  breadcrumbs = [],
  action = null,
}) {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('fg_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = () => setSearchModalOpen(true);
    window.addEventListener('open-global-search', handler);
    return () => window.removeEventListener('open-global-search', handler);
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('fg_sidebar_collapsed', String(next));
    } catch {}
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await clearAuth();
    navigate(role === 'admin' ? '/admin/login' : '/login', { replace: true });
  };

  const facultyNavItems = [
    { label: 'Overview', to: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Documents', to: '/faculty/documents', icon: FileText },
    { label: 'Permissions', to: '/faculty/file-controls', icon: SlidersHorizontal },
    { label: 'Activity', to: '/faculty/access-history', icon: History },
    { label: 'Weekly Report', to: '/faculty/reports', icon: BarChart3 },
    { label: 'Security Notices', to: '/faculty/notices', icon: Bell },
  ];

  const adminNavItems = [
    { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Alerts', to: '/admin/alerts', icon: ShieldAlert },
    { label: 'Documents', to: '/admin/documents', icon: FolderOpen },
    { label: 'Faculty & Depts', to: '/admin/users', icon: Users },
    { label: 'Audit Log', to: '/admin/audit-log', icon: ClipboardList },
    { label: 'Weekly Report', to: '/admin/reports', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  const navLinks = role === 'admin' ? adminNavItems : facultyNavItems;
  const currentDept = user?.department || (role === 'admin' ? 'Administration' : 'Department');
  const initials =
    user?.avatar ||
    (user?.name
      ? user.name
          .split(' ')
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : role === 'admin'
      ? 'AD'
      : 'FG');

  const profileRoute = role === 'admin' ? '/admin/profile' : '/faculty/profile';
  const settingsRoute = role === 'admin' ? '/admin/settings' : '/faculty/settings';
  const securityRoute = `${settingsRoute}?tab=security`;

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between">
          <Link to={role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard'} className="overflow-hidden">
            <FacultyGuardLogo
              subtitle={
                sidebarCollapsed && !isMobile
                  ? undefined
                  : role === 'admin'
                  ? 'Administration'
                  : currentDept
              }
            />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav aria-label="Workspace navigation" className="mt-6 space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={sidebarCollapsed && !isMobile ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-[#68744E] text-white shadow-2xs'
                      : 'text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD]/70',
                    sidebarCollapsed && !isMobile && 'justify-center px-2'
                  )
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#E5DDD0] space-y-2">
        <NavLink
          to={settingsRoute}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors',
              isActive
                ? 'bg-[#E9EBDD] text-[#353528] font-semibold'
                : 'text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD]/50',
              sidebarCollapsed && !isMobile && 'justify-center px-2'
            )
          }
        >
          <Settings className="w-4 h-4 flex-shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Account Settings</span>}
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#A84E32] hover:bg-[#FAEBE6] transition-colors cursor-pointer',
            sidebarCollapsed && !isMobile && 'justify-center px-2'
          )}
          title="Sign out"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#353528] flex flex-row">
      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-[#F9F6EF] border-r border-[#E5DDD0] h-screen sticky top-0 p-5 transition-all duration-200 z-30 select-none',
          sidebarCollapsed ? 'w-20' : 'w-64'
        )}
      >
        <SidebarContent />

        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute -right-3 top-7 w-6 h-6 rounded-full bg-[#FFFCF6] border border-[#E5DDD0] text-[#716F5C] hover:text-[#353528] shadow-xs flex items-center justify-center cursor-pointer"
          title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#353528]/35 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#F9F6EF] border-r border-[#E5DDD0] p-6 shadow-xl z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* MAIN SHELL CONTENT */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#F6F1E8]/90 backdrop-blur-md border-b border-[#E5DDD0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#716F5C] hover:bg-[#E9EBDD]/60 cursor-pointer"
              aria-label="Open menu"
            >
              <IconSwap
                state={mobileDrawerOpen ? 'b' : 'a'}
                iconA={<Menu className="w-5 h-5" />}
                iconB={<X className="w-5 h-5" />}
              />
            </button>

            <div className="flex items-center gap-2 text-xs text-[#716F5C] truncate">
              <span className="font-medium text-[#353528]">
                {role === 'admin' ? 'Administration' : currentDept}
              </span>
              {breadcrumbs.length > 0 ? (
                breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={idx}>
                    <span className="text-[#928A79]">/</span>
                    <span className={idx === breadcrumbs.length - 1 ? 'text-[#353528] font-medium' : ''}>
                      {crumb}
                    </span>
                  </React.Fragment>
                ))
              ) : title ? (
                <>
                  <span className="text-[#928A79]">/</span>
                  <span className="text-[#353528] font-medium">{title}</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {action}

            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFFCF6] border border-[#E5DDD0] text-xs text-[#716F5C] hover:border-[#68744E] hover:text-[#353528] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#928A79]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#F9F6EF] border border-[#E5DDD0] rounded text-[#928A79]">
                Ctrl K
              </kbd>
            </button>

            {/* Clickable User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full bg-[#FFFCF6] border border-[#E5DDD0] hover:border-[#68744E] transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-[#E9EBDD] text-[#445B3C] text-xs font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-medium text-[#353528] max-w-[130px] truncate">
                    {user?.name || 'Account'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#928A79]" />
              </button>

              <DropdownMenuMorph
                isOpen={userMenuOpen}
                onClose={() => setUserMenuOpen(false)}
                className="right-0 mt-2 w-60"
              >
                <div className="px-3 py-2.5 border-b border-[#E5DDD0]">
                  <div className="text-xs font-semibold text-[#353528] truncate">
                    {user?.name || 'Faculty Member'}
                  </div>
                  <div className="text-[11px] text-[#716F5C] truncate">{user?.email}</div>
                  <div className="mt-1 inline-block px-2 py-0.5 rounded-full bg-[#E9EBDD] text-[#445B3C] text-[10px] font-medium">
                    {currentDept}
                  </div>
                </div>

                <div className="py-1 space-y-0.5">
                  <Link
                    to={profileRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#353528] hover:bg-[#F9F6EF]"
                  >
                    <User className="w-3.5 h-3.5 text-[#68744E]" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to={settingsRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#353528] hover:bg-[#F9F6EF]"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#68744E]" />
                    <span>Account Settings</span>
                  </Link>
                  <Link
                    to={securityRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[#353528] hover:bg-[#F9F6EF]"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#68744E]" />
                    <span>Security</span>
                  </Link>
                </div>

                <div className="pt-1 border-t border-[#E5DDD0]">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#A84E32] hover:bg-[#FAEBE6] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </DropdownMenuMorph>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <GlobalSearchModal isOpen={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
    </div>
  );
}

export default AppShell;
