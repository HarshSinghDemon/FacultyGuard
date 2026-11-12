/**
 * LAYER 1 — PRESENTATION ROLE-AWARE SIDEBAR COMPONENT
 * Primary Visual Reference: Weekly Report Dashboard Reference (Pale Sage Sidebar)
 * Light Palette: Sidebar (#EAF0E7), Surface Card (#FFFFFF), Border (#DCE5DA), Active Pill (#DCE5DA), Active Text (#17251E), Text (#17251E)
 * Dark Palette: Sidebar (#1C2721), Surface Card (#222E27), Border (#35443A), Active Pill (#2B3A31), Active Text (#F0F4EE), Text (#F0F4EE)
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
  Square,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FacultyGuardLogo } from './common/FacultyGuardLogo.jsx';
import { ThemeToggle } from './common/ThemeToggle.jsx';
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
        <div className="pb-5 border-b border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-between">
          <NavLink to="/" className="cursor-pointer" onClick={() => isMobile && setMobileOpen(false)}>
            {collapsed && !isMobile ? (
              <div className="w-8 h-8 rounded-xl bg-[#245B45] dark:bg-[#78A88B] text-[#FFFFFF] dark:text-[#151B18] flex items-center justify-center font-serif font-bold text-sm shadow-xs">
                FG
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="font-serif text-2xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE] block leading-none">
                  Faculty Guard
                </span>
                <span className="text-[10px] uppercase tracking-widest font-semibold text-[#87948A] dark:text-[#849489] block">
                  {role === 'admin' ? 'SECURITY COMMAND' : 'ACADEMIC VAULT'}
                </span>
              </div>
            )}
          </NavLink>

          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 text-[#5B6B60] hover:text-[#17251E] dark:text-[#B2C0B5] dark:hover:text-[#F0F4EE] rounded-lg cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* ROLE BADGE & PORTAL TAG (Exact Visual Reference Pill) */}
        {(!collapsed || isMobile) && (
          <div className="mt-4 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#222E27] border border-[#DCE5DA] dark:border-[#35443A] shadow-2xs flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#17251E] dark:text-[#F0F4EE] flex items-center gap-1.5">
              <span>{role === 'admin' ? 'ADMINISTRATOR' : 'FACULTY MEMBER'}</span>
              <span className="text-[#87948A] dark:text-[#849489]">·</span>
              <span className="font-medium text-[#5B6B60] dark:text-[#B2C0B5] truncate max-w-[95px]">
                {user?.department || 'Physics'}
              </span>
            </span>
          </div>
        )}

        {/* NAVIGATION LINKS */}
        <nav className="mt-5 space-y-1.5">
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
                      ? 'bg-[#DCE5DA] text-[#17251E] dark:bg-[#2B3A31] dark:text-[#F0F4EE] shadow-2xs font-semibold'
                      : 'text-[#5B6B60] dark:text-[#B2C0B5] hover:text-[#17251E] dark:hover:text-[#F0F4EE] hover:bg-[#DCE5DA]/40 dark:hover:bg-[#222E27]'
                  } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                }
              >
                <div className="w-4 h-4 rounded-[4px] border border-current opacity-70 flex items-center justify-center flex-shrink-0">
                  <div className="w-1.5 h-1.5 rounded-[1px] bg-current opacity-60" />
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
      <div className="pt-4 border-t border-[#DCE5DA] dark:border-[#35443A] space-y-3">
        {/* THEME TOGGLE */}
        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-[#87948A] dark:text-[#849489] uppercase tracking-wider">
              Theme
            </span>
            <ThemeToggle />
          </div>
        ) : (
          <div className="flex justify-center">
            <ThemeToggle variant="icon" />
          </div>
        )}

        {/* USER PROFILE CARD (Visual Reference Bottom Profile) */}
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#222E27] border border-[#DCE5DA] dark:border-[#35443A] shadow-2xs">
            <div className="w-8 h-8 rounded-full bg-[#DCE5DA] dark:bg-[#2B3A31] text-[#17251E] dark:text-[#F0F4EE] font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-2xs">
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
              <div className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE] truncate">
                {user?.name || (role === 'admin' ? 'Administrator' : 'Harsh')}
              </div>
              <div className="text-[10px] text-[#87948A] dark:text-[#849489] truncate">
                {role === 'admin' ? 'Security · Central Office' : `Faculty · ${user?.department || 'Physics'}`}
              </div>
            </div>
          </div>
        )}

        {/* LOGOUT BUTTON */}
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? 'Log out' : undefined}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#5B6B60] dark:text-[#B2C0B5] hover:text-[#B3261E] dark:hover:text-[#F87171] hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] transition-colors cursor-pointer ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(!collapsed || isMobile) && <span>Sign out</span>}
        </button>

        {/* COLLAPSE DESKTOP TOGGLE */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center py-1 text-[11px] text-[#87948A] dark:text-[#849489] hover:text-[#17251E] dark:hover:text-[#F0F4EE] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* MOBILE TOP TRIGGER BAR */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#EAF0E7]/95 dark:bg-[#1C2721]/95 backdrop-blur-md border-b border-[#DCE5DA] dark:border-[#35443A] z-40 px-4 flex items-center justify-between">
        <NavLink to="/">
          <span className="font-serif text-xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
            Faculty Guard
          </span>
        </NavLink>
        <div className="flex items-center gap-2">
          <ThemeToggle variant="icon" />
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl text-[#17251E] dark:text-[#F0F4EE] hover:bg-[#DCE5DA]/50 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* MOBILE SLIDE-OVER SHEET */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#17251E]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-72 max-w-[85vw] h-full bg-[#EAF0E7] dark:bg-[#1C2721] p-5 shadow-2xl border-r border-[#DCE5DA] dark:border-[#35443A]"
            >
              <NavContent isMobile />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DESKTOP FIXED/STICKY SIDEBAR */}
      <aside
        className={`hidden lg:flex flex-col justify-between p-5 min-h-screen bg-[#EAF0E7] dark:bg-[#1C2721] border-r border-[#DCE5DA] dark:border-[#35443A] transition-all duration-200 select-none flex-shrink-0 sticky top-0 z-30 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <NavContent />
      </aside>
    </>
  );
}

export default Sidebar;
