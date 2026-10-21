import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  Repeat,
  Inbox,
  AlertTriangle,
  TrendingUp,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';

export function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/overview');
      setData(res.data);
    } catch (err) {
      console.error('[Admin Overview Error]:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) return <LoadingSpinner fullPage message="Loading administrative metrics..." />;

  const stats = data?.stats || {};
  const popularSkills = data?.popularSkills || [];
  const recentLogs = data?.recentAuditLogs || [];

  return (
    <div className="space-y-8 pb-16 text-slate-100 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">Campus Governance Overview</h1>
        <p className="text-sm text-slate-400 mt-1">
          Platform health, verification backlog, and moderation metrics for Apex Institute of Technology
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-5 space-y-2 hover:border-slate-700 transition-all"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Students</span>
            <div className="w-8 h-8 rounded-xl bg-brand-500/15 text-brand-400 flex items-center justify-center border border-brand-500/25">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-white tracking-tight">{stats.totalStudents || 0}</p>
          <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            {stats.verifiedStudents || 0} Verified Accounts
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-5 space-y-2 hover:border-slate-700 transition-all"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pending Verification</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center border border-amber-500/25">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-white tracking-tight">{stats.pendingVerifications || 0}</p>
          <Link
            to="/admin/verification"
            className="text-[11px] font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1 pt-0.5 group"
          >
            Review Queue <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-5 space-y-2 hover:border-slate-700 transition-all"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Exchanges</span>
            <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center border border-violet-500/25">
              <Repeat className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-white tracking-tight">{stats.totalRequests || 0}</p>
          <p className="text-[11px] text-slate-400 font-medium">
            {stats.completedExchanges || 0} Confirmed Completed
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-5 space-y-2 hover:border-slate-700 transition-all"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Unresolved Reports</span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center border border-rose-500/25">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-white tracking-tight">{stats.unresolvedReports || 0}</p>
          <Link
            to="/admin/reports"
            className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 pt-0.5 group"
          >
            Moderate Reports <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>
      </div>

      {/* Two Column Layout: Popular Skills & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Skills */}
        <div className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-400" />
              Most Popular Skills on Campus
            </h2>
            <Badge variant="indigo" size="xs" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
              Campus Rankings
            </Badge>
          </div>

          <div className="divide-y divide-slate-800/80">
            {popularSkills.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No skill data available.</p>
            ) : (
              popularSkills.map((ps, idx) => (
                <div key={ps.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-slate-900 border border-slate-800 font-bold text-slate-400 flex items-center justify-center text-xs">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-white text-sm">{ps.name}</p>
                      <p className="text-[11px] text-slate-500">{ps.category}</p>
                    </div>
                  </div>
                  <Badge variant="sky" size="xs" className="border-sky-500/30 bg-sky-500/10 text-sky-300">
                    {ps.count} Student Listings
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Audit Activities */}
        <div className="rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 shadow-glass backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-400" />
              Recent Administrative Activity
            </h2>
            <Link to="/admin/audit" className="text-xs font-semibold text-brand-400 hover:text-brand-300">
              Full Log →
            </Link>
          </div>

          <div className="space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No audit logs recorded yet.</p>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="p-3.5 rounded-2xl bg-[#080d1a] border border-slate-800 text-xs hover:border-slate-700 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300 font-mono text-[11px]">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Actor: <span className="font-medium text-white">{log.actor?.fullName || 'System'}</span> ({log.actor?.role || 'SYSTEM'})
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
