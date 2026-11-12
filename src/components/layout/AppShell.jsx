/**
 * @efferd/app-shell-2 — Enterprise Application Shell for Faculty Guard
 * Structural foundation for authenticated Faculty and Administrator portals.
 * Integrates:
 * - AppHeader with breadcrumbs, global search, theme toggle, and DropdownMenuMorph profile
 * - AppSidebar with role-specific navigation, department badge, and IconSwap collapse
 * - Transitions.dev: IconSwap, DropdownMenuMorph, Tooltip, BannerStack
 * - 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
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
  Compass,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { GlobalSearchModal } from '../common/GlobalSearchModal.jsx';
import { IconSwap, DropdownMenuMorph, Tooltip } from '../transitions/index.jsx';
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
    { label: 'Personal Vault', to: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Documents', to: '/faculty/documents', icon: FileText },
    { label: 'Access History', to: '/faculty/access-history', icon: History },
    { label: 'Weekly Digest', to: '/faculty/reports', icon: BarChart3 },
    { label: 'File Permissions', to: '/faculty/file-controls', icon: SlidersHorizontal },
    { label: 'Security Notices', to: '/faculty/notices', icon: Bell },
  ];

  const adminNavItems = [
    { label: 'Security Operations', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Faculty Registry', to: '/admin/users', icon: Users },
    { label: 'Vault Storage', to: '/admin/documents', icon: FolderOpen },
    { label: 'Security Alerts', to: '/admin/alerts', icon: ShieldAlert },
    { label: 'Audit Trail', to: '/admin/audit-log', icon: ClipboardList },
    { label: 'Institutional Reports', to: '/admin/reports', icon: BarChart3 },
    { label: 'Threat Settings', to: '/admin/settings', icon: Settings },
  ];

  const navLinks = role === 'admin' ? adminNavItems : facultyNavItems;

  const currentRoleLabel = role === 'admin' ? 'Administrator' : 'Faculty Member';
  const currentDept = user?.department || (role === 'admin' ? 'Central IT' : 'Physics');

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Header */}
        <div className="pb-4 border-b border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            {sidebarCollapsed && !isMobile ? (
              <div className="w-9 h-9 rounded-xl bg-[#263B37] text-[#F0ECE5] flex items-center justify-center font-heading font-bold text-sm shadow-xs">
                FG
              </div>
            ) : (
              <FacultyGuardLogo subtitle={role === 'admin' ? 'SECURITY COMMAND' : 'ACADEMIC VAULT'} />
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1.5 text-[#555D59] hover:text-[#111318] dark:text-[#BBB9B0] dark:hover:text-[#F0ECE5] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Role Badge Pill */}
        {(!sidebarCollapsed || isMobile) && (
          <div className="mt-4 px-3 py-1.5 rounded-full bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between shadow-2xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#111318] dark:text-[#F0ECE5] flex items-center gap-1.5">
              <span>{role === 'admin' ? 'ADMIN' : 'FACULTY'}</span>
              <span className="text-[#838780]">·</span>
              <span className="font-sans font-medium text-[#555D59] dark:text-[#BBB9B0] truncate max-w-[100px]">
                {currentDept}
              </span>
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#237A53] dark:bg-[#4ADE80]" />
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
                    'group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer',
                    isActive
                      ? 'bg-[#DDD8CE] text-[#111318] dark:bg-[#232A30] dark:text-[#F0ECE5] font-semibold shadow-2xs'
                      : 'text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] hover:bg-[#DDD8CE]/50 dark:hover:bg-[#232A30]/50',
                    sidebarCollapsed && !isMobile && 'justify-center px-2'
                  )
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0 opacity-80 group-hover:opacity-100" />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Profile Section */}
      <div className="pt-4 border-t border-[#DDD8CE] dark:border-[#30383A] space-y-3">
        {(!sidebarCollapsed || isMobile) && (
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono font-semibold text-[#838780] dark:text-[#767E80] uppercase tracking-wider">
              Enclave Theme
            </span>
            <ThemeToggle />
          </div>
        )}

        {/* User Profile Card */}
        <div
          className={cn(
            'flex items-center gap-3 p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] shadow-2xs',
            sidebarCollapsed && !isMobile && 'justify-center p-1.5'
          )}
        >
          <div className="w-8 h-8 rounded-full bg-[#DDD8CE] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : role === 'admin' ? 'AD' : 'FC'}
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] truncate">
                {user?.name || (role === 'admin' ? 'Security Admin' : 'Faculty Member')}
              </div>
              <div className="text-[10px] text-[#838780] dark:text-[#767E80] truncate font-mono">
                {user?.email || 'verified@college.edu'}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#B3261E] dark:text-[#F87171] hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] transition-colors cursor-pointer',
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
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-[#E8E4DA] dark:bg-[#171B20] border-r border-[#DDD8CE] dark:border-[#30383A] h-screen sticky top-0 p-5 transition-all duration-200 z-30 select-none',
          sidebarCollapsed ? 'w-20' : 'w-64'
        )}
      >
        <SidebarContent />

        {/* Collapse Toggle Tab */}
        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute -right-3 top-7 w-6 h-6 rounded-full bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] shadow-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#111318]/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#E8E4DA] dark:bg-[#171B20] p-6 shadow-2xl z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* APP HEADER */}
        <header className="sticky top-0 z-20 h-14 bg-[#FAF8F4]/90 dark:bg-[#1B2026]/90 backdrop-blur-md border-b border-[#DDD8CE] dark:border-[#30383A] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-[#111318] dark:text-[#F0ECE5]"
              aria-label="Open mobile menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumb Trail */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#555D59] dark:text-[#BBB9B0]">
              <span className="font-mono text-[#838780] dark:text-[#767E80]">
                {role === 'admin' ? 'Security Operations' : 'Academic Vault'}
              </span>
              <span>/</span>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <span className={idx === breadcrumbs.length - 1 ? 'font-semibold text-[#111318] dark:text-[#F0ECE5]' : ''}>
                    {crumb}
                  </span>
                  {idx < breadcrumbs.length - 1 && <span>/</span>}
                </React.Fragment>
              ))}
              {breadcrumbs.length === 0 && (
                <span className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{title || 'Dashboard'}</span>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5">
            {/* Search shortcut button */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] shadow-2xs transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search vault...</span>
              <kbd className="font-mono text-[10px] bg-[#E8E4DA] dark:bg-[#171B20] px-1.5 py-0.5 rounded text-[#555D59] dark:text-[#BBB9B0]">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle variant="icon" />

            {/* User Dropdown Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-medium text-[#111318] dark:text-[#F0ECE5] shadow-2xs hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] transition-colors cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-[#263B37] text-[#F0ECE5] flex items-center justify-center font-mono text-[11px] font-bold">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : role === 'admin' ? 'AD' : 'FC'}
                </div>
                <span className="hidden sm:inline-block max-w-[110px] truncate">
                  {user?.name || (role === 'admin' ? 'Admin' : 'Faculty')}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#838780]" />
              </button>

              <DropdownMenuMorph
                isOpen={userMenuOpen}
                onClose={() => setUserMenuOpen(false)}
                origin="top-right"
                className="right-0 top-full mt-2 w-56"
              >
                <div className="p-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                  <p className="text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] truncate">
                    {user?.name || (role === 'admin' ? 'Administrator' : 'Faculty Member')}
                  </p>
                  <p className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] truncate mt-0.5">
                    {user?.email || 'authenticated@college.edu'}
                  </p>
                </div>
                <div className="p-1 space-y-0.5">
                  <Link
                    to={role === 'admin' ? '/admin/settings' : '/faculty/file-controls'}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] rounded-md transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Account & Security Settings</span>
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Public Platform Overview</span>
                  </Link>
                </div>
                <div className="p-1 border-t border-[#DDD8CE] dark:border-[#30383A]">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#B3261E] dark:text-[#F87171] hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] rounded-md transition-colors cursor-pointer"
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
