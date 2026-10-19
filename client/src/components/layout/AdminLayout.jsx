import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../common/Badge.jsx';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Admin Top Banner */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white">SkillSwap Administration</span>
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

          <div className="flex items-center gap-4">
            <Link
              to="/student"
              className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Student Portal
            </Link>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6">
        {/* Admin Sidebar */}
        <aside className="w-64 shrink-0 hidden md:block">
          <div className="sticky top-24 bg-white rounded-xl border border-slate-200/80 p-3 shadow-soft space-y-1">
            <div className="px-3 py-2 flex items-center justify-between">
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
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-violet-50 text-violet-800 font-semibold border-l-4 border-violet-600 pl-2'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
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
