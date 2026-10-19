import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, Check, Clock, UserX, AlertCircle, FileText } from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea, Select } from '../../components/common/Input.jsx';

export function ReportsModeration() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Moderation resolution modal
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [targetStatus, setTargetStatus] = useState('RESOLVED');
  const [adminNotes, setAdminNotes] = useState('');

  const fetchReports = async () => {
    try {
      setLoading(true);
      const url = filterStatus ? `/admin/reports?status=${filterStatus}` : '/admin/reports';
      const res = await api.get(url);
      setReports(res.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filterStatus]);

  const handleOpenResolution = (report) => {
    setSelectedReport(report);
    setTargetStatus(report.status === 'PENDING' ? 'RESOLVED' : report.status);
    setAdminNotes(report.adminNotes || '');
    setResolveModalOpen(true);
  };

  const handleConfirmResolution = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    setActionLoading(true);

    try {
      await api.patch(`/admin/reports/${selectedReport.id}`, {
        status: targetStatus,
        adminNotes,
      });

      alert(`Report marked as ${targetStatus}.`);
      setResolveModalOpen(false);
      fetchReports();
    } catch (err) {
      alert(err.message || 'Failed to update report.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading moderation reports..." />;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="rose">Pending Review</Badge>;
      case 'UNDER_REVIEW':
        return <Badge variant="amber">Under Investigation</Badge>;
      case 'RESOLVED':
        return <Badge variant="emerald">Resolved</Badge>;
      case 'DISMISSED':
        return <Badge variant="slate">Dismissed</Badge>;
      default:
        return <Badge variant="slate">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Campus Reports & Moderation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Investigate student safety concerns, inappropriate communication, and honor code violations
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['', 'PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'].map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              filterStatus === st
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
            }`}
          >
            {st ? st.replace('_', ' ') : 'All Reports'}
          </button>
        ))}
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No reports found"
          description="There are currently no reports matching this filter."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <motion.div
              key={rep.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-5 sm:p-6 space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-sm font-bold text-slate-900">{rep.reason}</h3>
                    {getStatusBadge(rep.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Filed on {new Date(rep.createdAt).toLocaleString()}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenResolution(rep)}
                  className="!rounded-xl"
                >
                  Update Moderation Status
                </Button>
              </div>

              {/* Parties involved */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50/70 rounded-2xl border border-slate-200/70 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">Reporting Student:</span>
                  <p className="font-bold text-slate-800 mt-0.5">{rep.reporter.fullName}</p>
                  <p className="text-slate-500 font-mono text-[11px]">{rep.reporter.email}</p>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">Reported Student:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-bold text-slate-800">{rep.reportedUser.fullName}</span>
                    {rep.reportedUser.isSuspended && (
                      <Badge variant="rose" size="xs">
                        Currently Suspended
                      </Badge>
                    )}
                  </div>
                  <p className="text-slate-500 font-mono text-[11px]">{rep.reportedUser.email}</p>
                </div>
              </div>

              {/* Details */}
              {rep.details && (
                <div className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-100 leading-relaxed">
                  <span className="font-semibold block mb-0.5 text-slate-500 text-[11px]">Report Narrative:</span>
                  {rep.details}
                </div>
              )}

              {/* Admin Resolution Notes */}
              {rep.adminNotes && (
                <div className="text-xs text-violet-900 bg-violet-50/70 p-3.5 rounded-xl border border-violet-100">
                  <span className="font-semibold block mb-0.5 text-violet-700 text-[11px]">Administrator Notes:</span>
                  {rep.adminNotes}
                  {rep.resolvedBy && (
                    <span className="text-[10px] text-violet-500 block mt-1">
                      Handled by: {rep.resolvedBy.fullName}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Resolution Modal */}
      <Modal
        isOpen={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title="Update Report Status & Resolution Notes"
      >
        <form onSubmit={handleConfirmResolution} className="space-y-4">
          <Select
            id="modStatus"
            label="Moderation Status"
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
            options={[
              { value: 'PENDING', label: 'PENDING (Unaddressed)' },
              { value: 'UNDER_REVIEW', label: 'UNDER REVIEW (Investigation in progress)' },
              { value: 'RESOLVED', label: 'RESOLVED (Disciplinary action taken / resolved)' },
              { value: 'DISMISSED', label: 'DISMISSED (No violation found)' },
            ]}
          />

          <Textarea
            id="modNotes"
            label="Administrative Resolution Notes"
            rows={4}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Record the investigation outcome and any counseling or disciplinary actions taken..."
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setResolveModalOpen(false)}
              disabled={actionLoading}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading} className="!rounded-xl shadow-sm">
              Save Resolution
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
