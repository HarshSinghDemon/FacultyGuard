/**
 * @efferd/app-shell-2 — Enterprise Application Shell for Faculty Guard
 * Structural foundation for authenticated Faculty and Administrator portals.
 * Integrates:
 * - AppHeader with breadcrumbs, global search, theme toggle, and DropdownMenuMorph profile
 * - AppSidebar with role-specific navigation, department badge, and IconSwap collapse
 * - Transitions.dev: IconSwap, DropdownMenuMorph, Tooltip, BannerStack
 * - Palette: Sage (#9CAF88), Off-White (#F7F5EF), Pale Sage Sidebar (#E9EDE4), Tomato (#E85D3F), Border (#DDE2D7).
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
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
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

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('fg_sidebar_collapsed', String(next));
    } catch {}
  };

  const handleLogout = () => {
    clearAuth();
    navigate(role === 'admin' ? '/admin/login' : '/login');
  };

  const facultyNavItems = [
    { label: 'Overview', to: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Documents', to: '/faculty/documents', icon: FileText },
    { label: 'Access History', to: '/faculty/access-history', icon: History },
    { label: 'Weekly Reports', to: '/faculty/reports', icon: BarChart3 },
    { label: 'File Controls', to: '/faculty/file-controls', icon: SlidersHorizontal },
    { label: 'Security Notices', to: '/faculty/notices', icon: Bell },
  ];

  const adminNavItems = [
    { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Security Alerts', to: '/admin/alerts', icon: ShieldAlert },
    { label: 'Documents', to: '/admin/documents', icon: FolderOpen },
    { label: 'Faculty Registry', to: '/admin/users', icon: Users },
    { label: 'Audit Trail', to: '/admin/audit-log', icon: ClipboardList },
    { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  const navLinks = role === 'admin' ? adminNavItems : facultyNavItems;
  const currentDept = user?.department || (role === 'admin' ? 'Security & Registrar' : 'Department of Physics');

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Logo & Toggle Header */}
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 overflow-hidden">
            <FacultyGuardLogo
              subtitle={sidebarCollapsed && !isMobile ? undefined : role === 'admin' ? 'COMMAND' : 'ACADEMIC VAULT'}
            />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1 rounded-lg text-[#536052] dark:text-[#CBD2C5]"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Role Badge Pill */}
        {(!sidebarCollapsed || isMobile) && (
          <div className="mt-4 px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#2D352C] border border-[#DCE5DA] dark:border-[#384236] flex items-center justify-between shadow-2xs">
            <span className="text-[11px] font-semibold tracking-wide text-[#242922] dark:text-[#F7F5EF] flex items-center gap-1.5">
              <span className="uppercase">{role === 'admin' ? 'ADMINISTRATOR' : 'FACULTY MEMBER'}</span>
              <span className="text-[#9CAF88]">·</span>
              <span className="font-medium text-[#536052] dark:text-[#CBD2C5] truncate max-w-[110px]">
                {currentDept.replace(/^Department of\s+/i, '')}
              </span>
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]" />
          </div>
        )}

        {/* Navigation List */}
        <nav className="mt-5 space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={sidebarCollapsed && !isMobile ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer',
                    isActive
                      ? 'bg-[#D2DFCE] text-[#17251E] dark:bg-[#344033] dark:text-[#F7F5EF] font-semibold shadow-2xs'
                      : 'text-[#536052] dark:text-[#A8B4A5] hover:text-[#17251E] dark:hover:text-[#F7F5EF] hover:bg-[#DDE8D9]/60 dark:hover:bg-[#30382F]/60',
                    sidebarCollapsed && !isMobile && 'justify-center px-2'
                  )
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0 opacity-75 group-hover:opacity-100" />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Profile Section */}
      <div className="pt-4 border-t border-[#DCE5DA] dark:border-[#384236] space-y-3">
        {(!sidebarCollapsed || isMobile) && (
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono font-semibold text-[#7D8678] dark:text-[#8E9888] uppercase tracking-wider">
              Enclave Theme
            </span>
            <ThemeToggle />
          </div>
        )}

        {/* User Profile Card (Matching Reference Image 1) */}
        <div
          className={cn(
            'flex items-center gap-3 p-2.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#2D352C] border border-[#DCE5DA] dark:border-[#384236] shadow-2xs',
            sidebarCollapsed && !isMobile && 'justify-center p-1.5'
          )}
        >
          <div className="w-9 h-9 rounded-full bg-[#EAF0E7] dark:bg-[#384236] text-[#17251E] dark:text-[#F7F5EF] font-bold text-xs flex items-center justify-center flex-shrink-0 border border-[#DCE5DA] dark:border-[#424A40]">
            {user?.name ? user.name.slice(0, 1).toUpperCase() : role === 'admin' ? 'A' : 'H'}
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#17251E] dark:text-[#F7F5EF] truncate">
                {user?.name || (role === 'admin' ? 'Dr. Sarah Lin' : 'Harsh')}
              </div>
              <div className="text-[11px] text-[#536052] dark:text-[#A8B4A5] truncate font-medium">
                {role === 'admin' ? 'Security Operations' : `Faculty · ${currentDept.replace(/^Department of\s+/i, '') || 'Physics'}`}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#E85D3F] hover:bg-[#FDF1EE] dark:hover:bg-[#3E1E1B] transition-colors cursor-pointer',
            sidebarCollapsed && !isMobile && 'justify-center px-1'
          )}
          title="Sign out"
        >
          <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#1D221D] text-[#242922] dark:text-[#F7F5EF] flex flex-row transition-colors">
      {/* DESKTOP COLLAPSIBLE SIDEBAR */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-[#EAF0E7] dark:bg-[#252C24] border-r border-[#DCE5DA] dark:border-[#384236] h-screen sticky top-0 p-5 transition-all duration-200 z-30 select-none',
          sidebarCollapsed ? 'w-20' : 'w-64'
        )}
      >
        <SidebarContent />

        {/* Collapse Toggle Tab */}
        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute -right-3 top-7 w-6 h-6 rounded-full bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DCE5DA] dark:border-[#384236] text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] shadow-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#20251F]/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#E9EDE4] dark:bg-[#272E26] p-6 shadow-2xl z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* APP HEADER */}
        <header className="sticky top-0 z-20 h-14 bg-[#FFFFFF]/90 dark:bg-[#30382F]/90 backdrop-blur-md border-b border-[#DDE2D7] dark:border-[#424A40] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#DDE2D7] dark:border-[#424A40] text-[#242922] dark:text-[#F7F5EF]"
              aria-label="Open mobile menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumb Trail */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#536052] dark:text-[#CBD2C5]">
              <span className="font-mono text-[#7D8678] dark:text-[#8E9888]">
                {role === 'admin' ? 'Security Operations' : 'Academic Vault'}
              </span>
              <span>/</span>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <span className={idx === breadcrumbs.length - 1 ? 'font-semibold text-[#242922] dark:text-[#F7F5EF]' : ''}>
                    {crumb}
                  </span>
                  {idx < breadcrumbs.length - 1 && <span>/</span>}
                </React.Fragment>
              ))}
              {breadcrumbs.length === 0 && (
                <span className="font-semibold text-[#242922] dark:text-[#F7F5EF]">{title || 'Dashboard'}</span>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5">
            {/* Search shortcut button */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#DDE2D7] dark:border-[#424A40] bg-[#F7F5EF] dark:bg-[#272E26] text-xs text-[#7D8678] hover:text-[#242922] dark:hover:text-[#F7F5EF] shadow-2xs transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search vault...</span>
              <kbd className="font-mono text-[10px] bg-[#E9EDE4] dark:bg-[#30382F] px-1.5 py-0.5 rounded text-[#536052] dark:text-[#CBD2C5]">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle variant="icon" />

            {/* User Dropdown Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-[#DDE2D7] dark:border-[#424A40] bg-[#F7F5EF] dark:bg-[#272E26] text-xs font-medium text-[#242922] dark:text-[#F7F5EF] shadow-2xs hover:bg-[#E9EDE4] dark:hover:bg-[#30382F] transition-colors cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-[#9CAF88] text-[#242922] flex items-center justify-center font-mono text-[11px] font-bold">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : role === 'admin' ? 'AD' : 'FC'}
                </div>
                <span className="hidden sm:inline-block max-w-[110px] truncate">
                  {user?.name || (role === 'admin' ? 'Admin' : 'Faculty')}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#7D8678]" />
              </button>

              <DropdownMenuMorph
                isOpen={userMenuOpen}
                onClose={() => setUserMenuOpen(false)}
                origin="top-right"
                className="right-0 top-full mt-2 w-56"
              >
                <div className="p-3 border-b border-[#DDE2D7] dark:border-[#424A40]">
                  <p className="text-xs font-semibold text-[#242922] dark:text-[#F7F5EF] truncate">
                    {user?.name || (role === 'admin' ? 'Administrator' : 'Faculty Member')}
                  </p>
                  <p className="text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888] truncate mt-0.5">
                    {user?.email || 'authenticated@college.edu'}
                  </p>
                </div>
                <div className="p-1 space-y-0.5">
                  <Link
                    to={role === 'admin' ? '/admin/settings' : '/faculty/file-controls'}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] hover:bg-[#E9EDE4] dark:hover:bg-[#30382F] rounded-md transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Account & Security Settings</span>
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] hover:bg-[#E9EDE4] dark:hover:bg-[#30382F] rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Public Platform Overview</span>
                  </Link>
                </div>
                <div className="p-1 border-t border-[#DDE2D7] dark:border-[#424A40]">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#E85D3F] hover:bg-[#FDF1EE] dark:hover:bg-[#3E1E1B] rounded-md transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </DropdownMenuMorph>
            </div>
          </div>
        </header>

        {/* WORKSPACE MAIN BODY */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
}

export default AppShell;
