/**
 * Unified Faculty Guard Application Shell
 * Distinct dual workspace identities:
 * - Admin / HOD (.admin-workspace): Dark-olive executive navigation, grouped oversight hierarchy, copper/terracotta accents.
 * - Faculty (.faculty-workspace): Warm-ivory canvas, pale-sage personal sidebar, compact everyday navigation.
 * Supports both Light (default) and Dark modes via CSS variables (--ws-*).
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
  Building2,
  KeyRound,
  CheckSquare,
  Megaphone,
  LifeBuoy,
  Share2,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Search,
  ChevronDown,
  User,
  Shield,
  Mail,
  Activity,
  ShieldCheck,
  FolderSearch,
} from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { GlobalSearchModal } from '../common/GlobalSearchModal.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { Avatar, Breadcrumbs } from '../common/FeedbackStates.jsx';
import { IconSwap, DropdownMenuMorph } from '../transitions/index.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';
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
  const [approvalRequired, setApprovalRequired] = useState(false);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/settings/public')
      .then((res) => {
        if (active && res.data?.policy) {
          setApprovalRequired(Boolean(res.data.policy.approvalRequired));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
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
    } catch {
      // Ignore storage failures
    }
  };

  const isAdminWorkspace = role === 'admin';
  const isHod = user?.role === 'head_of_dept';

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await clearAuth();
    navigate(isAdminWorkspace ? '/admin/login' : '/login', { replace: true });
  };

  const facultyNavItems = [
    { label: 'Overview', to: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Documents', to: '/faculty/documents', icon: FileText },
    { label: 'Shared With Me', to: '/faculty/shared', icon: Share2 },
    ...(approvalRequired
      ? [{ label: 'Submissions', to: '/faculty/submissions', icon: CheckSquare }]
      : []),
    { label: 'Permissions', to: '/faculty/file-controls', icon: SlidersHorizontal },
    { label: 'My Activity', to: '/faculty/access-history', icon: History },
    { label: 'My Reports', to: '/faculty/reports', icon: BarChart3 },
    { label: 'Notices', to: '/faculty/notices', icon: Bell },
    { label: 'Help & Support', to: '/faculty/support', icon: LifeBuoy },
  ];

  const adminNavGroups = [
    {
      heading: 'Governance',
      items: [
        { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Faculty & Users', to: '/admin/users', icon: Users },
        { label: 'Departments', to: '/admin/departments', icon: Building2 },
        { label: 'Documents', to: '/admin/documents', icon: FolderOpen },
        ...(approvalRequired
          ? [{ label: 'Approvals', to: '/admin/approvals', icon: CheckSquare }]
          : []),
      ],
    },
    {
      heading: 'Security Centre',
      items: [
        { label: 'Security Overview', to: '/admin/security', icon: ShieldCheck, end: true },
        { label: 'Sign-in Activity', to: '/admin/security/signin-activity', icon: Activity },
        { label: 'File Activity', to: '/admin/security/file-activity', icon: FileText },
      ],
    },
    {
      heading: 'Security & Audit',
      items: [
        { label: 'File Permissions', to: '/admin/permissions', icon: KeyRound },
        { label: 'Security Alerts', to: '/admin/alerts', icon: Shield },
        { label: 'Audit Log', to: '/admin/audit-log', icon: ClipboardList },
      ],
    },
    {
      heading: 'Operations',
      items: [
        { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
        { label: 'Weekly Email Reports', to: '/admin/weekly-reports', icon: Mail },
        { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
        { label: 'Settings', to: '/admin/settings', icon: Settings },
        { label: 'Support', to: '/admin/support', icon: LifeBuoy },
      ],
    },
  ];

  const currentDept = user?.department || (isAdminWorkspace ? 'Administration' : 'Department');
  const scopeLabel = isAdminWorkspace
    ? isHod
      ? `HOD · ${currentDept}`
      : 'Institutional Admin'
    : currentDept;

  const homeRoute = isAdminWorkspace ? '/admin/dashboard' : '/faculty/dashboard';
  const profileRoute = isAdminWorkspace ? '/admin/profile' : '/faculty/profile';
  const settingsRoute = isAdminWorkspace ? '/admin/settings' : '/faculty/settings';
  const securityRoute = `${settingsRoute}?tab=security`;

  const breadcrumbItems =
    breadcrumbs.length > 0 ? breadcrumbs : title ? [title] : [];

  const renderNavItem = (item, isMobile) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={Boolean(item.end)}
        title={sidebarCollapsed && !isMobile ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer',
            isActive
              ? 'bg-[var(--ws-sidebar-active-bg)] text-[var(--ws-sidebar-active-text)] shadow-2xs'
              : 'text-[var(--ws-sidebar-muted)] hover:text-[var(--ws-sidebar-text)] hover:bg-[var(--ws-sidebar-hover)]',
            sidebarCollapsed && !isMobile && 'justify-center px-2'
          )
        }
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="flex items-center justify-between gap-2">
          <Link to={homeRoute} className="overflow-hidden">
            <FacultyGuardLogo
              tone={isAdminWorkspace ? 'dark' : 'auto'}
              subtitle={
                sidebarCollapsed && !isMobile
                  ? undefined
                  : isAdminWorkspace
                  ? isHod
                    ? `${currentDept} HOD`
                    : 'Institutional Control'
                  : currentDept
              }
            />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1.5 rounded-lg text-[var(--ws-sidebar-muted)] hover:text-[var(--ws-sidebar-text)] hover:bg-[var(--ws-sidebar-hover)] cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {(!sidebarCollapsed || isMobile) && (
          <div className="mt-5 px-3 py-2 rounded-xl border border-[var(--ws-sidebar-border)] bg-[var(--ws-sidebar-hover)]">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ws-sidebar-muted)]">
              {isAdminWorkspace ? 'Command Scope' : 'Academic Workspace'}
            </div>
            <div className="text-xs font-medium text-[var(--ws-sidebar-text)] truncate mt-0.5">
              {scopeLabel}
            </div>
          </div>
        )}

        {isAdminWorkspace ? (
          <nav aria-label="Administrative navigation" className="mt-5 space-y-4">
            {adminNavGroups.map((group) => (
              <div key={group.heading} className="space-y-1">
                {(!sidebarCollapsed || isMobile) && (
                  <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ws-sidebar-muted)] opacity-75">
                    {group.heading}
                  </div>
                )}
                {group.items.map((item) => renderNavItem(item, isMobile))}
              </div>
            ))}
          </nav>
        ) : (
          <nav aria-label="Faculty navigation" className="mt-5 space-y-1">
            {facultyNavItems.map((item) => renderNavItem(item, isMobile))}
          </nav>
        )}
      </div>

      <div className="pt-4 mt-4 border-t border-[var(--ws-sidebar-border)] space-y-1.5">
        <NavLink
          to={settingsRoute}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors',
              isActive
                ? 'bg-[var(--ws-sidebar-active-bg)] text-[var(--ws-sidebar-active-text)] font-semibold'
                : 'text-[var(--ws-sidebar-muted)] hover:text-[var(--ws-sidebar-text)] hover:bg-[var(--ws-sidebar-hover)]',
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
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer',
            isAdminWorkspace
              ? 'text-[#E8B19D] hover:bg-[#C96A4B]/20 hover:text-[#FFF8F4]'
              : 'text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)]',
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
    <div
      data-workspace={role}
      className={cn(
        'min-h-screen flex flex-row bg-[var(--ws-bg)] text-[var(--ws-text)] transition-colors duration-200',
        isAdminWorkspace ? 'admin-workspace' : 'faculty-workspace'
      )}
    >
      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-[var(--ws-sidebar)] border-r border-[var(--ws-sidebar-border)] text-[var(--ws-sidebar-text)] h-screen sticky top-0 p-5 transition-all duration-200 z-30 select-none',
          sidebarCollapsed ? 'w-20' : 'w-64'
        )}
      >
        <SidebarContent />

        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute -right-3 top-7 w-6 h-6 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] shadow-xs flex items-center justify-center cursor-pointer"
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
            className="fixed inset-0 bg-[#1B1D16]/45 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[var(--ws-sidebar)] border-r border-[var(--ws-sidebar-border)] text-[var(--ws-sidebar-text)] p-6 shadow-xl z-10">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* MAIN SHELL CONTENT */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[var(--ws-header-bg)] backdrop-blur-md border-b border-[var(--ws-border)] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-subtle)] cursor-pointer"
              aria-label="Open menu"
            >
              <IconSwap
                state={mobileDrawerOpen ? 'b' : 'a'}
                iconA={<Menu className="w-5 h-5" />}
                iconB={<X className="w-5 h-5" />}
              />
            </button>

            <Breadcrumbs
              rootLabel={scopeLabel}
              rootTo={homeRoute}
              items={breadcrumbItems}
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {action}

            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs text-[var(--ws-text-secondary)] hover:border-[var(--ws-accent)] hover:text-[var(--ws-text)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] rounded text-[var(--ws-text-muted)]">
                Ctrl K
              </kbd>
            </button>

            <ThemeToggle variant="icon" />

            {/* Clickable User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-accent)] transition-colors cursor-pointer"
              >
                <Avatar name={user?.name || (isAdminWorkspace ? 'Admin' : 'Faculty')} src={user?.avatarUrl} size="sm" />
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-medium text-[var(--ws-text)] max-w-[130px] truncate">
                    {user?.name || 'Account'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
              </button>

              <DropdownMenuMorph
                isOpen={userMenuOpen}
                onClose={() => setUserMenuOpen(false)}
                className="right-0 mt-2 w-60"
              >
                <div className="px-3 py-2.5 border-b border-[var(--ws-border)]">
                  <div className="text-xs font-semibold text-[var(--ws-text)] truncate">
                    {user?.name || 'Faculty Member'}
                  </div>
                  <div className="text-[11px] text-[var(--ws-text-secondary)] truncate">{user?.email}</div>
                  <div className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-[var(--ws-accent-soft)] text-[var(--status-safe-text)] text-[10px] font-medium">
                    {scopeLabel}
                  </div>
                </div>

                <div className="py-1 space-y-0.5">
                  <Link
                    to={profileRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)]"
                  >
                    <User className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to={settingsRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)]"
                  >
                    <Settings className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
                    <span>Account Settings</span>
                  </Link>
                  <Link
                    to={securityRoute}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)]"
                  >
                    <Shield className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
                    <span>Security</span>
                  </Link>
                </div>

                <div className="pt-1 border-t border-[var(--ws-border)]">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)] cursor-pointer"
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
