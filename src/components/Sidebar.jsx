/**
 * @efferd/app-shell-2 — Institutional Sidebar Component
 * Primary Visual Reference: Sage Sidebar with White Cards & Sora Brand Typography.
 * Mandatory 5-Brand Color System:
 * - Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * - Light Sidebar: #E8E4DA, Surface: #FAF8F4 / #FFFFFF, Active Nav: #DDD8CE, Text: #111318.
 * - Dark Sidebar: #171B20, Surface: #1B2026 / #232A30, Active Nav: #232A30, Text: #F0ECE5.
 * Transitions: IconSwap for collapse trigger, DropdownMenuMorph for profile menu.
 */

import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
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
  ShieldCheck,
} from 'lucide-react';
import { FacultyGuardLogo } from './common/FacultyGuardLogo.jsx';
import { ThemeToggle } from './common/ThemeToggle.jsx';
import { IconSwap } from './transitions/index.jsx';
import { useAuthStore } from '../shared/store/authStore.js';

export function Sidebar({ role = 'faculty' }) {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    navigate(role === 'admin' ? '/admin/login' : '/login');
  };

  const facultyLinks = [
    { label: 'Overview', to: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Documents', to: '/faculty/documents', icon: FileText },
    { label: 'Access History', to: '/faculty/access-history', icon: History },
    { label: 'Weekly Reports', to: '/faculty/reports', icon: BarChart3 },
    { label: 'File Controls', to: '/faculty/file-controls', icon: SlidersHorizontal },
    { label: 'Security Notices', to: '/faculty/notices', icon: Bell },
  ];

  const adminLinks = [
    { label: 'Global Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Faculty Directory', to: '/admin/users', icon: Users },
    { label: 'Document Vault', to: '/admin/documents', icon: FolderOpen },
    { label: 'Security Alerts', to: '/admin/alerts', icon: ShieldAlert },
    { label: 'Audit Trail', to: '/admin/audit-log', icon: ClipboardList },
    { label: 'Weekly Reports', to: '/admin/reports', icon: BarChart3 },
    { label: 'System Settings', to: '/admin/settings', icon: Settings },
  ];

  const links = role === 'admin' ? adminLinks : facultyLinks;

  const NavContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* BRAND HEADER */}
        <div className="pb-4 border-b border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
          <NavLink to="/" className="cursor-pointer" onClick={() => isMobile && setMobileOpen(false)}>
            {collapsed && !isMobile ? (
              <div className="w-8 h-8 rounded-xl bg-[#263B37] text-[#F0ECE5] flex items-center justify-center font-heading font-bold text-sm shadow-xs">
                FG
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="font-heading text-xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5] block leading-none">
                  Faculty Guard
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest font-semibold text-[#838780] dark:text-[#767E80] block mt-1">
                  {role === 'admin' ? 'SECURITY COMMAND' : 'ACADEMIC VAULT'}
                </span>
              </div>
            )}
          </NavLink>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 text-[#555D59] hover:text-[#111318] dark:text-[#BBB9B0] dark:hover:text-[#F0ECE5] rounded-lg cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* ROLE BADGE PILL */}
        {(!collapsed || isMobile) && (
          <div className="mt-4 px-3.5 py-1.5 rounded-full bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] shadow-2xs flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#111318] dark:text-[#F0ECE5] flex items-center gap-1.5">
              <span>{role === 'admin' ? 'ADMINISTRATOR' : 'FACULTY MEMBER'}</span>
              <span className="text-[#838780] dark:text-[#767E80]">·</span>
              <span className="font-sans font-medium text-[#555D59] dark:text-[#BBB9B0] truncate max-w-[100px]">
                {user?.department || 'Physics'}
              </span>
            </span>
          </div>
        )}

        {/* NAVIGATION LINKS */}
        <nav className="mt-5 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => isMobile && setMobileOpen(false)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#DDD8CE] text-[#111318] dark:bg-[#232A30] dark:text-[#F0ECE5] shadow-2xs font-semibold'
                      : 'text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] hover:bg-[#DDD8CE]/50 dark:hover:bg-[#232A30]/50'
                  } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                }
              >
                <div className="w-4 h-4 rounded-[4px] border border-current opacity-70 flex items-center justify-center flex-shrink-0">
                  <div className="w-1.5 h-1.5 rounded-[1px] bg-current opacity-70" />
                </div>
                {(!collapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* FOOTER: THEME SWITCHER + PROFILE + LOGOUT */}
      <div className="pt-4 border-t border-[#DDD8CE] dark:border-[#30383A] space-y-3">
        {/* THEME TOGGLE */}
        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono font-bold text-[#838780] dark:text-[#767E80] uppercase tracking-wider">
              Theme
            </span>
            <ThemeToggle />
          </div>
        ) : (
          <div className="flex justify-center">
            <ThemeToggle variant="icon" />
          </div>
        )}

        {/* USER PROFILE CARD */}
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] shadow-2xs">
            <div className="w-8 h-8 rounded-full bg-[#DDD8CE] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
              {user?.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase()
                : role === 'admin'
                ? 'AD'
                : 'H'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5] truncate">
                {user?.name || (role === 'admin' ? 'Administrator' : 'Harsh')}
              </div>
              <div className="text-[10px] text-[#838780] dark:text-[#767E80] truncate">
                {role === 'admin' ? 'Security · Central Office' : `Faculty · ${user?.department || 'Physics'}`}
              </div>
            </div>
          </div>
        )}

        {/* LOGOUT BUTTON */}
        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#B3261E] dark:text-[#F87171] hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] transition-colors cursor-pointer ${
            collapsed && !isMobile ? 'justify-center px-1' : ''
          }`}
          title="Sign out"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(!collapsed || isMobile) && <span>Log out session</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* MOBILE HEADER BAR */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#E8E4DA] dark:bg-[#171B20] border-b border-[#DDD8CE] dark:border-[#30383A] px-4 py-3 flex items-center justify-between">
        <NavLink to="/" className="flex items-center gap-2">
          <FacultyGuardLogo subtitle={role === 'admin' ? 'COMMAND' : 'VAULT'} />
        </NavLink>
        <div className="flex items-center gap-2">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] text-[#111318] dark:text-[#F0ECE5] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#111318]/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#E8E4DA] dark:bg-[#171B20] p-6 shadow-2xl z-10">
            <NavContent isMobile />
          </div>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside
        className={`hidden lg:flex flex-col bg-[#E8E4DA] dark:bg-[#171B20] border-r border-[#DDD8CE] dark:border-[#30383A] h-screen sticky top-0 p-5 transition-all duration-200 z-30 select-none ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <NavContent />

        {/* COLLAPSE TOGGLE TAB */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-7 w-6 h-6 rounded-full bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] shadow-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>
    </>
  );
}

export default Sidebar;
