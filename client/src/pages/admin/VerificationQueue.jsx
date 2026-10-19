import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, Check, X, ShieldAlert, AlertCircle, FileText, IdCard, GraduationCap } from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea } from '../../components/common/Input.jsx';

export function VerificationQueue() {
  const [pendingStudents, setPendingStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [targetStudentId, setTargetStudentId] = useState(null);
  const [rejectNotes, setRejectNotes] = useState('');

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/students?verificationStatus=PENDING');
      setPendingStudents(res.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleApprove = async (studentId) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/students/${studentId}/verification`, {
        status: 'APPROVED',
        notes: 'Identity confirmed by campus administrator.',
      });
      alert('Student verification approved successfully.');
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Approval failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReject = (studentId) => {
    setTargetStudentId(studentId);
    setRejectNotes('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!targetStudentId) return;
    setActionLoading(true);

    try {
      await api.patch(`/admin/students/${targetStudentId}/verification`, {
        status: 'REJECTED',
        notes: rejectNotes || 'College verification rejected due to unverified ID credentials.',
      });
      alert('Student verification marked as rejected.');
      setRejectModalOpen(false);
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading student verification queue..." />;

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Student Verification Queue</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review institutional identity claims to maintain trusted campus-only skill sharing
        </p>
      </div>

      {pendingStudents.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="Verification queue is clear!"
          description="All registered student profiles have been reviewed and approved."
        />
      ) : (
        <div className="space-y-4">
          {pendingStudents.map((st) => (
            <motion.div
              key={st.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-5 sm:p-6 space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-700 font-bold flex items-center justify-center shrink-0 border border-amber-200/60">
                    {st.fullName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{st.fullName}</h3>
                    <p className="text-xs text-slate-500 font-mono">{st.email}</p>
                  </div>
                </div>

                <Badge variant="amber" size="sm">Awaiting Review</Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50/70 border border-slate-200/70 rounded-2xl text-xs">
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">Department</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{st.profile?.department || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">Year of Study</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{st.profile?.year || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">College Student ID</span>
                  <p className="font-semibold text-slate-800 mt-0.5 font-mono">{st.collegeId || 'Not provided'}</p>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium text-[11px]">Registered Date</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{new Date(st.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {st.verificationNotes && (
                <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-100">
                  <span className="font-semibold text-slate-800">Notes:</span> {st.verificationNotes}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-100">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenReject(st.id)}
                  disabled={actionLoading}
                  className="text-rose-600 !rounded-xl"
                >
                  <X className="w-3.5 h-3.5 mr-1" />
                  Reject
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleApprove(st.id)}
                  disabled={actionLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 gap-1 !rounded-xl shadow-sm text-white"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve Verification
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Reject Student Verification"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Specify why this student account could not be verified (e.g. invalid student ID, unregistered roll number).
          </p>

          <Textarea
            id="rejNotes"
            label="Rejection Notes (Sent to Student)"
            rows={3}
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            placeholder="e.g. Student ID CS24B999 was not found in current semester registrar records."
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRejectModalOpen(false)}
              disabled={actionLoading}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" type="submit" loading={actionLoading} className="!rounded-xl shadow-sm">
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
