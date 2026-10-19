import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
import { Card } from '../../components/common/Card.jsx';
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
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campus Governance Overview</h1>
        <p className="text-sm text-slate-500 mt-1">
          Platform health, verification backlog, and moderation metrics for Apex Institute of Technology
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Students</span>
            <Users className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.totalStudents || 0}</p>
          <p className="text-[11px] text-emerald-600 font-medium">
            {stats.verifiedStudents || 0} Verified Accounts
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Verification</span>
            <UserCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.pendingVerifications || 0}</p>
          <Link
            to="/admin/verification"
            className="text-[11px] font-semibold text-brand-600 hover:underline block"
          >
            Review Queue →
          </Link>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Exchanges</span>
            <Repeat className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.totalRequests || 0}</p>
          <p className="text-[11px] text-slate-500">
            {stats.completedExchanges || 0} Confirmed Completed
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Unresolved Reports</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.unresolvedReports || 0}</p>
          <Link
            to="/admin/reports"
            className="text-[11px] font-semibold text-rose-600 hover:underline block"
          >
            Moderate Reports →
          </Link>
        </Card>
      </div>

      {/* Two Column Layout: Popular Skills & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Skills */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-600" />
              Most Popular Skills on Campus
            </h2>
            <Badge variant="indigo" size="xs">
              Campus Rankings
            </Badge>
          </div>

          <div className="divide-y divide-slate-100">
            {popularSkills.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No skill data available.</p>
            ) : (
              popularSkills.map((ps, idx) => (
                <div key={ps.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-slate-100 font-bold text-slate-500 flex items-center justify-center text-[11px]">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{ps.name}</p>
                      <p className="text-[11px] text-slate-400">{ps.category}</p>
                    </div>
                  </div>
                  <Badge variant="sky" size="xs">
                    {ps.count} Student Listings
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Recent Audit Activities */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-600" />
              Recent Administrative Activity
            </h2>
            <Link to="/admin/audit" className="text-xs font-semibold text-brand-600 hover:underline">
              Full Log →
            </Link>
          </div>

          <div className="space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No audit logs recorded yet.</p>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 font-mono text-[11px]">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Actor: {log.actor?.fullName || 'System'} ({log.actor?.role || 'SYSTEM'})
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
