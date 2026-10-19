import React, { useState, useEffect } from 'react';
import {
  FileText,
  Shield,
  User,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';

export function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [targetFilter, setTargetFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '20');
      if (actionFilter) params.append('action', actionFilter);
      if (targetFilter) params.append('targetType', targetFilter);

      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      setLogs(res.data.items || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [actionFilter, targetFilter]);

  if (loading && logs.length === 0) {
    return <LoadingSpinner fullPage message="Loading system audit records..." />;
  }

  const getActionBadgeVariant = (action) => {
    if (action.includes('SUSPENDED') || action.includes('REVOKED') || action.includes('REJECTED')) {
      return 'rose';
    }
    if (action.includes('APPROVED') || action.includes('APPOINTED') || action.includes('TRANSFERRED')) {
      return 'emerald';
    }
    if (action.includes('SETTINGS') || action.includes('ROLE')) {
      return 'amber';
    }
    return 'indigo';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Security & Governance Audit Log
            </h1>
            <Badge variant="emerald" size="xs">
              Immutable Records
            </Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Tamper-proof administrative event log tracking student verification, suspensions, roles, and ownership transfer
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 font-medium"
          >
            <option value="">All Action Types</option>
            <option value="USER_SUSPENDED">USER_SUSPENDED</option>
            <option value="USER_UNSUSPENDED">USER_UNSUSPENDED</option>
            <option value="USER_ROLE_CHANGED">USER_ROLE_CHANGED</option>
            <option value="STUDENT_VERIFICATION_APPROVED">STUDENT_VERIFICATION_APPROVED</option>
            <option value="STUDENT_VERIFICATION_REJECTED">STUDENT_VERIFICATION_REJECTED</option>
            <option value="REPORT_RESOLVED">REPORT_RESOLVED</option>
            <option value="REPORT_DISMISSED">REPORT_DISMISSED</option>
            <option value="ADMINISTRATOR_APPOINTED">ADMINISTRATOR_APPOINTED</option>
            <option value="ADMINISTRATOR_ROLE_UPDATED">ADMINISTRATOR_ROLE_UPDATED</option>
            <option value="ADMINISTRATOR_REVOKED">ADMINISTRATOR_REVOKED</option>
            <option value="OPERATIONAL_OWNERSHIP_TRANSFERRED">OPERATIONAL_OWNERSHIP_TRANSFERRED</option>
            <option value="PLATFORM_SETTINGS_UPDATED">PLATFORM_SETTINGS_UPDATED</option>
            <option value="USER_SKILL_MODERATED">USER_SKILL_MODERATED</option>
          </select>

          <select
            value={targetFilter}
            onChange={(e) => setTargetFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 font-medium"
          >
            <option value="">All Target Types</option>
            <option value="User">User</option>
            <option value="Report">Report</option>
            <option value="Skill">Skill</option>
            <option value="UserSkill">UserSkill</option>
            <option value="PlatformSettings">PlatformSettings</option>
            <option value="PlatformGovernance">PlatformGovernance</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="overflow-hidden p-0 border-slate-200 shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Administrative Action</th>
                <th className="px-4 py-3">Actor (Administrator)</th>
                <th className="px-4 py-3">Target Entity</th>
                <th className="px-4 py-3">Context / Summary</th>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-sans text-xs">
                    No audit records match the current filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={getActionBadgeVariant(log.action)} size="xs">
                        {log.action}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {log.actor ? (
                        <div>
                          <span className="font-sans font-semibold text-slate-800">
                            {log.actor.fullName}
                          </span>
                          <span className="text-slate-400 block text-[10px]">{log.actor.role}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">SYSTEM</span>
                      )}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-slate-700 font-sans">
                      <span className="font-medium">{log.targetType}</span>{' '}
                      {log.targetId && (
                        <span className="text-slate-400 font-mono text-[10px]">
                          #{log.targetId.slice(0, 8)}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate font-sans">
                      {log.details || '—'}
                    </td>

                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {log.ipAddress || '127.0.0.1'}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        className="text-slate-600 hover:text-slate-900"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-sans">
          <span>
            Showing {logs.length} of {pagination.total} records (Page {pagination.page} of{' '}
            {pagination.pages || 1})
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => fetchLogs(pagination.page - 1)}
              className="p-1.5"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.pages}
              onClick={() => fetchLogs(pagination.page + 1)}
              className="p-1.5"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* MODAL: Detailed Audit Event View */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Audit Record Inspection"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs font-sans">
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Action</span>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{selectedLog.action}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Timestamp</span>
                <p className="font-mono text-slate-700 mt-0.5">
                  {new Date(selectedLog.createdAt).toISOString()}
                </p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Actor</span>
                <p className="font-medium text-slate-900 mt-0.5">
                  {selectedLog.actor?.fullName || 'SYSTEM'} ({selectedLog.actor?.role || 'AUTO'})
                </p>
                <p className="font-mono text-[10px] text-slate-400">{selectedLog.actor?.email}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Target</span>
                <p className="font-mono text-slate-900 mt-0.5">
                  {selectedLog.targetType} #{selectedLog.targetId}
                </p>
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                JSON Event Payload / Context
              </span>
              <pre className="p-3 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] overflow-x-auto max-h-60">
                {(() => {
                  try {
                    const parsed = JSON.parse(selectedLog.details);
                    return JSON.stringify(parsed, null, 2);
                  } catch {
                    return selectedLog.details || 'No payload recorded';
                  }
                })()}
              </pre>
            </div>

            <div className="pt-2 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedLog(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
