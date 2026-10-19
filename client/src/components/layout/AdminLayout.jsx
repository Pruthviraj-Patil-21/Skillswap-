import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  LayoutDashboard,
  Users,
  UserCheck,
  BookOpen,
  AlertTriangle,
  Building2,
  FileText,
  Activity,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../common/Badge.jsx';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Define all administrative navigation items with role requirements
  const allNavItems = [
    {
      to: '/admin',
      label: 'Admin Overview',
      icon: LayoutDashboard,
      end: true,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'],
    },
    {
      to: '/admin/students',
      label: 'Student Management',
      icon: Users,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN'],
    },
    {
      to: '/admin/verification',
      label: 'Verification Queue',
      icon: UserCheck,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN'],
    },
    {
      to: '/admin/skills',
      label: 'Skill Moderation',
      icon: BookOpen,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'],
    },
    {
      to: '/admin/reports',
      label: 'Reports & Moderation',
      icon: AlertTriangle,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN'],
    },
    {
      to: '/admin/administrators',
      label: 'Administrator Team',
      icon: Building2,
      roles: ['PLATFORM_ADMIN'],
    },
    {
      to: '/admin/audit',
      label: 'Security Audit Log',
      icon: FileText,
      roles: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'],
    },
    {
      to: '/admin/settings',
      label: 'Health & Settings',
      icon: Activity,
      roles: ['PLATFORM_ADMIN', 'TECHNICAL_ADMIN', 'COLLEGE_ADMIN'],
    },
  ];

  // Filter items matching user's administrative role (least privilege UI)
  const visibleNav = allNavItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col font-sans">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-xl text-white border-b border-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 md:hidden transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-brand-500 flex items-center justify-center text-white font-bold shadow-md shadow-violet-500/25 ring-1 ring-white/10 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">SkillSwap</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  Governance
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-400" /> Apex Institute of Technology
                </span>
                <Badge
                  variant={
                    user?.role === 'PLATFORM_ADMIN'
                      ? 'violet'
                      : user?.role === 'TECHNICAL_ADMIN'
                      ? 'sky'
                      : 'indigo'
                  }
                  size="xs"
                >
                  {user?.role?.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/student"
              className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Student Portal</span>
            </Link>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 px-3 py-1.5 rounded-xl hover:bg-rose-950/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 space-y-1 z-20"
          >
            {visibleNav.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-violet-600/20 text-violet-300 border border-violet-500/30 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Admin Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex gap-6">
        {/* Admin Sidebar */}
        <aside className="w-64 shrink-0 hidden md:block">
          <div className="sticky top-24 bg-white rounded-3xl border border-slate-200/80 p-3.5 shadow-soft space-y-1">
            <div className="px-3 py-2 flex items-center justify-between border-b border-slate-100 mb-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Governance</p>
              <span className="text-[10px] text-slate-400 font-mono">v1.2</span>
            </div>
            {visibleNav.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-violet-50 text-violet-800 font-bold border border-violet-200/80 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0 text-slate-500" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
