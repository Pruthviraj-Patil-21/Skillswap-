import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserCheck,
  Check,
  X,
  ShieldAlert,
  AlertCircle,
  FileText,
  IdCard,
  GraduationCap,
  Eye,
  Trash2,
  Building2,
  Calendar,
  ExternalLink,
  RefreshCw,
  Search,
  Filter,
  Shield,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea } from '../../components/common/Input.jsx';

const REJECTION_PRESETS = [
  'Student ID photo is blurry, dark, or illegible.',
  'Student ID card has expired or is for a previous academic year.',
  'Name on the ID document does not match registration account name.',
  'Document is missing institutional seal, semester details, or roll number.',
];

export function VerificationQueue() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('PENDING'); // PENDING | APPROVED | REJECTED | ALL
  const [searchQuery, setSearchQuery] = useState('');

  // Document Inspection Modal
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [inspectedStudent, setInspectedStudent] = useState(null);
  const [docBlobUrl, setDocBlobUrl] = useState(null);
  const [docType, setDocType] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState('');

  // Reject Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [targetStudent, setTargetStudent] = useState(null);
  const [rejectNotes, setRejectNotes] = useState('');

  // Retention Cleanup State
  const [purgeLoading, setPurgeLoading] = useState(false);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const queryParam = statusFilter === 'ALL' ? '' : `&verificationStatus=${statusFilter}`;
      const searchParam = searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : '';
      const res = await api.get(`/admin/students?limit=50${queryParam}${searchParam}`);
      setStudents(res.data.items || []);
    } catch (err) {
      console.error('Failed to fetch verification queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchQueue();
  };

  const handleApprove = async (studentId) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/students/${studentId}/verification`, {
        status: 'APPROVED',
        notes: 'Identity confirmed by campus administrator.',
      });
      alert('Student verification approved successfully.');
      if (inspectModalOpen) handleCloseInspectModal();
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Approval failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReject = (student) => {
    setTargetStudent(student);
    setRejectNotes('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!targetStudent) return;
    setActionLoading(true);

    try {
      await api.patch(`/admin/students/${targetStudent.id}/verification`, {
        status: 'REJECTED',
        notes: rejectNotes || 'College verification rejected due to unverified ID credentials.',
      });
      alert('Student verification marked as rejected.');
      setRejectModalOpen(false);
      if (inspectModalOpen) handleCloseInspectModal();
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleInspectDocument = async (student) => {
    setInspectedStudent(student);
    setDocBlobUrl(null);
    setDocError('');
    setDocLoading(true);
    setInspectModalOpen(true);

    try {
      const token = localStorage.getItem('skillswap_token');
      const response = await fetch(`/api/admin/students/${student.id}/verification-document`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('No verification document file exists for this student.');
        }
        throw new Error('Failed to retrieve document from private storage.');
      }

      const contentType = response.headers.get('content-type') || '';
      setDocType(contentType);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDocBlobUrl(url);
    } catch (err) {
      setDocError(err.message || 'Error loading document.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleCloseInspectModal = () => {
    setInspectModalOpen(false);
    if (docBlobUrl) {
      URL.revokeObjectURL(docBlobUrl);
      setDocBlobUrl(null);
    }
    setInspectedStudent(null);
  };

  const handleDeleteDocument = async (studentId) => {
    if (!window.confirm('Delete this stored verification document for privacy/retention compliance?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/students/${studentId}/verification-document`);
      alert('Verification document file deleted.');
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Deletion failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkRetentionCleanup = async () => {
    if (!window.confirm('Run bulk retention purge? This deletes stored document files for students approved over 30 days ago.')) {
      return;
    }
    setPurgeLoading(true);
    try {
      const res = await api.post('/admin/verification-documents/cleanup', {
        daysOld: 30,
        onlyApproved: true,
      });
      alert(res.message || 'Retention cleanup completed.');
      fetchQueue();
    } catch (err) {
      alert(err.message || 'Cleanup failed.');
    } finally {
      setPurgeLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 text-slate-900 dark:text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Student Verification Queue
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manual administrative review of college enrollment documents to safeguard campus skill sharing
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchQueue}
            disabled={loading}
            className="!text-xs rounded-xl"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleBulkRetentionCleanup}
            loading={purgeLoading}
            className="!text-xs rounded-xl text-slate-600 dark:text-slate-300 hover:text-rose-600"
            title="Clean up document files older than 30 days for approved students"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5 text-rose-500" />
            Retention Purge (30d+)
          </Button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-2 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-white/5">
        <div className="flex items-center gap-1 overflow-x-auto p-1">
          {[
            { id: 'PENDING', label: 'Pending Review' },
            { id: 'APPROVED', label: 'Approved' },
            { id: 'REJECTED', label: 'Rejected' },
            { id: 'ALL', label: 'All Students' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative flex-1 md:max-w-xs px-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </form>
      </div>

      {/* Queue Content */}
      {loading ? (
        <LoadingSpinner message="Loading verification queue..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title={statusFilter === 'PENDING' ? 'Verification queue is clear!' : 'No students found'}
          description={
            statusFilter === 'PENDING'
              ? 'All registered student profiles have been reviewed and processed.'
              : 'Try adjusting your search query or tab filter.'
          }
        />
      ) : (
        <div className="space-y-4">
          {students.map((st) => {
            const isStudentPending = st.verificationStatus === 'PENDING';
            const isStudentApproved = st.verificationStatus === 'APPROVED';
            const isStudentRejected = st.verificationStatus === 'REJECTED';
            const hasDoc = Boolean(st.studentIdCardUrl);

            return (
              <motion.div
                key={st.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/80 dark:border-white/10 shadow-sm p-5 sm:p-6 space-y-4 hover:border-slate-300 dark:hover:border-white/20 transition-all"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 font-bold text-sm border ${
                        isStudentApproved
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                          : isStudentPending
                          ? 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                      }`}
                    >
                      {st.fullName?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {st.fullName}
                        {st.collegeName && (
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            • {st.collegeName}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{st.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasDoc && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/25">
                        <FileText className="w-3 h-3" />
                        ID Document Uploaded
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        isStudentApproved
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : isStudentPending
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {st.verificationStatus}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 rounded-2xl text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">Department</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                      {st.profile?.department || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">Year of Study</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {st.profile?.year || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">College Student ID</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 font-mono">
                      {st.collegeId || 'Not provided'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block font-medium text-[11px]">Registered Date</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {new Date(st.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Notes if present */}
                {st.verificationNotes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.02] p-3 rounded-xl border border-slate-200/50 dark:border-white/5">
                    <span className="font-semibold text-slate-800 dark:text-white">Admin Feedback Notes:</span>{' '}
                    {st.verificationNotes}
                  </p>
                )}

                {/* Actions row */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    {hasDoc ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleInspectDocument(st)}
                        className="!text-xs !py-1.5 rounded-xl border-brand-500/30 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Inspect Document
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-400 italic">No document attached</span>
                    )}

                    {hasDoc && (
                      <button
                        onClick={() => handleDeleteDocument(st.id)}
                        className="text-[11px] text-slate-400 hover:text-rose-500 p-1.5 transition-colors"
                        title="Purge document for privacy"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    {!isStudentRejected && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenReject(st)}
                        disabled={actionLoading}
                        className="text-rose-600 dark:text-rose-400 !text-xs !py-1.5 !rounded-xl"
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Reject
                      </Button>
                    )}

                    {!isStudentApproved && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(st.id)}
                        disabled={actionLoading}
                        className="bg-emerald-600 hover:bg-emerald-700 !text-xs !py-1.5 gap-1 !rounded-xl shadow-xs text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve Verification
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Document Inspection Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={handleCloseInspectModal}
        title={`Verification Document: ${inspectedStudent?.fullName || 'Student'}`}
      >
        <div className="space-y-4">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 text-xs grid grid-cols-2 gap-2">
            <div>
              <span className="text-slate-400">College:</span>{' '}
              <span className="font-semibold text-slate-800 dark:text-white">
                {inspectedStudent?.collegeName || 'Not specified'}
              </span>
            </div>
            <div>
              <span className="text-slate-400">ID / Roll No:</span>{' '}
              <span className="font-semibold text-slate-800 dark:text-white font-mono">
                {inspectedStudent?.collegeId || 'Not provided'}
              </span>
            </div>
          </div>

          {docLoading && (
            <div className="py-16 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-7 h-7 text-brand-500 animate-spin" />
              <p className="text-xs text-slate-500">Decrypting and streaming from private storage...</p>
            </div>
          )}

          {docError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{docError}</span>
            </div>
          )}

          {!docLoading && !docError && docBlobUrl && (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-950 flex items-center justify-center min-h-[320px] max-h-[500px]">
              {docType.includes('pdf') ? (
                <div className="p-6 text-center space-y-3 text-white">
                  <FileText className="w-12 h-12 text-rose-400 mx-auto" />
                  <p className="text-sm font-semibold">PDF Document Attached</p>
                  <a
                    href={docBlobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open PDF in Secure Sandboxed Tab
                  </a>
                </div>
              ) : (
                <img
                  src={docBlobUrl}
                  alt="Student ID card evidence"
                  className="max-h-[500px] w-auto object-contain mx-auto"
                />
              )}
            </div>
          )}

          {/* Quick Action Footer in Inspection Modal */}
          {inspectedStudent && (
            <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-white/10">
              <Button variant="secondary" size="sm" onClick={handleCloseInspectModal}>
                Close
              </Button>

              <div className="flex items-center gap-2">
                {inspectedStudent.verificationStatus !== 'REJECTED' && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleOpenReject(inspectedStudent)}
                    className="!text-xs rounded-xl"
                  >
                    <X className="w-3.5 h-3.5 mr-1" />
                    Reject Application
                  </Button>
                )}

                {inspectedStudent.verificationStatus !== 'APPROVED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApprove(inspectedStudent.id)}
                    loading={actionLoading}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white !text-xs rounded-xl"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Approve Verification
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={`Reject Verification: ${targetStudent?.fullName || 'Student'}`}
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Select a common reason or enter specific notes. The student will see this explanation and will be invited to resubmit a clear enrollment document.
          </p>

          {/* Quick preset chips */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Quick Preset Reasons
            </span>
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRejectNotes(preset)}
                  className="text-[11px] text-left px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 border border-transparent hover:border-rose-300 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            id="rejNotes"
            label="Rejection Notes (Sent to Student)"
            rows={3}
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            placeholder="e.g. Student ID CS24B999 was not found in current semester registrar records."
          />

          <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-100 dark:border-white/10">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRejectModalOpen(false)}
              disabled={actionLoading}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              type="submit"
              loading={actionLoading}
              className="!rounded-xl shadow-sm"
            >
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
