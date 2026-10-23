import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  LayoutDashboard,
  Compass,
  Inbox,
  Send,
  MessageSquare,
  Repeat,
  User,
  ShieldAlert,
  LogOut,
  Bell,
  Menu,
  X,
  ShieldCheck,
  Check,
  Star,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Logo } from '../common/Logo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';
import { VerificationStatusCard } from '../verification/VerificationStatusCard.jsx';

export function StudentLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/community', label: 'Campus Feed', icon: Sparkles },
    { to: '/student/discover', label: 'Discover Skills', icon: Compass },
    { to: '/student/requests/new', label: 'Send Request', icon: Send },
    { to: '/student/requests/incoming', label: 'Incoming Requests', icon: Inbox },
    { to: '/student/requests/sent', label: 'Sent Requests', icon: Repeat },
    { to: '/student/messages', label: 'Messages', icon: MessageSquare },
    { to: '/student/exchanges', label: 'My Exchanges', icon: Check },
    { to: '/student/profile', label: 'Profile & Skills', icon: User },
    { to: '/student/blocked', label: 'Blocked Users', icon: ShieldAlert },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const avatarUrl = user?.profile?.avatarUrl ? getMediaUrl(user.profile.avatarUrl) : '';

  return (
    <div className="relative min-h-screen bg-[#f4f1eb] dark:bg-[#070b14] text-neutral-900 dark:text-neutral-100 flex flex-col selection:bg-black selection:text-white transition-colors duration-200 overflow-x-hidden">
      {/* Global Common Background for entire Student Portal: 3D Student Cards Illustration */}
      <div
        className="fixed inset-0 bg-cover bg-center pointer-events-none opacity-50 dark:opacity-25 mix-blend-multiply dark:mix-blend-screen transition-opacity duration-700"
        style={{ backgroundImage: "url('/student-navigation-bg.png')" }}
        aria-hidden="true"
      />
      {/* Ambient Frosted Blur Overlay */}
      <div
        className="fixed inset-0 bg-[#ebe8e2]/60 dark:bg-[#080c16]/80 backdrop-blur-[2px] pointer-events-none"
        aria-hidden="true"
      />
      
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#ebe8e2]/85 dark:bg-[#0c1222]/85 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/10 shadow-xs">
        <div className="px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 max-w-7xl mx-auto w-full">
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle navigation"
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Logo variant="full" theme="auto" to="/" size="sm" />
          </div>

          <div className="flex items-center gap-3">
            {/* Karma Rating Chip */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-semibold shadow-2xs">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Karma: {user?.profile?.karmaScore !== undefined ? Number(user.profile.karmaScore).toFixed(1) : '5.0'}</span>
            </div>

            {/* Admin Portal Switcher */}
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/15 hover:bg-violet-100 dark:hover:bg-violet-500/25 border border-violet-200 dark:border-violet-500/30 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Console
              </Link>
            )}

            {/* Theme Toggle Button */}
            <ThemeToggle size="sm" />

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#0c1222] backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-3 z-50 overflow-hidden text-slate-900 dark:text-slate-100"
                  >
                    <div className="px-4 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Notifications</p>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (!n.isRead) markNotificationRead(n.id);
                              if (n.link) {
                                setShowNotifications(false);
                                navigate(n.link);
                              }
                            }}
                            className={`px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer transition-colors ${
                              !n.isRead ? 'bg-brand-50/60 dark:bg-brand-500/10' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</p>
                              {!n.isRead && (
                                <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0 mt-1 shadow-xs" />
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2">{n.message}</p>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 block font-medium">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Student Profile Chip */}
            <Link to="/student/profile" className="flex items-center gap-2.5 pl-2.5 border-l border-slate-200 dark:border-slate-800 group hover:opacity-90 transition-opacity">
              <div className="relative w-8 h-8 rounded-full overflow-hidden bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center ring-2 ring-slate-200 dark:ring-slate-800 shadow-sm shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.fullName || 'Student'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : null}
                <span className={avatarUrl ? 'sr-only' : ''}>
                  {getInitials(user?.fullName)}
                </span>
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {user?.fullName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[120px]">
                  {user?.profile?.department || 'Apex Student'}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="relative z-10 flex-1 flex items-start max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        
        {/* Desktop Sidebar - permanently stable and pinned during scroll */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-20 self-start z-20">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-black/[0.08] dark:border-white/10 p-3.5 shadow-xl space-y-1 max-h-[calc(100vh-6rem)] overflow-y-auto">
            {/* Base tone */}
            <div className="absolute inset-0 bg-[#ebe8e2] dark:bg-[#0c1222] pointer-events-none" aria-hidden="true" />
            {/* Background image: 3D student cards illustration */}
            <div
              className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-65 dark:opacity-35 mix-blend-multiply dark:mix-blend-screen"
              style={{ backgroundImage: "url('/student-navigation-bg.png')" }}
              aria-hidden="true"
            />
            {/* Soft Frosted Glass Blur Overlay */}
            <div
              className="absolute inset-0 bg-white/40 dark:bg-black/40 backdrop-blur-[4px] pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 space-y-1">
              <div className="px-3 py-2 mb-1 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                    Student Navigation
                  </p>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300">
                  Apex
                </span>
              </div>

              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all duration-150 ${
                        isActive
                          ? 'bg-black text-white dark:bg-white dark:text-neutral-950 font-bold shadow-sm'
                          : 'text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="flex-1">{link.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </NavLink>
                );
              })}

              <div className="pt-3 mt-3 border-t border-black/10 dark:border-white/10">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden backdrop-blur-sm"
              />

              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 280 }}
                className="relative fixed inset-y-0 left-0 w-72 border-r border-black/10 dark:border-slate-800 z-50 p-4 flex flex-col justify-between overflow-y-auto"
              >
                {/* Base tone */}
                <div className="absolute inset-0 bg-[#ebe8e2] dark:bg-[#0c1222] pointer-events-none" aria-hidden="true" />
                {/* Background image & frosted overlay */}
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-65 dark:opacity-35 mix-blend-multiply dark:mix-blend-screen"
                  style={{ backgroundImage: "url('/student-navigation-bg.png')" }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-white/40 dark:bg-black/40 backdrop-blur-[4px] pointer-events-none"
                  aria-hidden="true"
                />

                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-slate-800">
                    <Logo variant="full" theme="auto" to="/" size="sm" />
                    <button
                      onClick={() => setMobileSidebarOpen(false)}
                      className="p-1.5 rounded-xl text-neutral-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-slate-800"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="space-y-1">
                    {navLinks.map((link) => {
                      const Icon = link.icon;
                      return (
                        <NavLink
                          key={link.to}
                          to={link.to}
                          end={link.end}
                          onClick={() => setMobileSidebarOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                              isActive
                                ? 'bg-black text-white dark:bg-white dark:text-neutral-950 font-bold shadow-xs'
                                : 'text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                            }`
                          }
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{link.label}</span>
                        </NavLink>
                      );
                    })}
                  </nav>
                </div>

                <div className="relative z-10 pt-4 border-t border-black/10 dark:border-slate-800 space-y-2">
                  <button
                    onClick={() => {
                      setMobileSidebarOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Dynamic Route Content */}
        <main className="flex-1 min-w-0">
          <VerificationStatusCard compact={true} />
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default StudentLayout;
