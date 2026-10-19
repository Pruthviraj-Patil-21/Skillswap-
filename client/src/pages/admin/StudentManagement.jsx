import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserX,
  AlertCircle,
  CheckCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';

export function StudentManagement() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Suspend modal
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [targetStudent, setTargetStudent] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState('');

  // Student Detail Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailStudent, setDetailStudent] = useState(null);

  const fetchStudents = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '15');
      if (search.trim()) params.append('q', search.trim());
      if (department) params.append('department', department);
      if (statusFilter !== '') params.append('isSuspended', statusFilter);
      if (verificationFilter) params.append('verificationStatus', verificationFilter);

      const res = await api.get(`/admin/students?${params.toString()}`);
      setStudents(res.data.items || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load students.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(1);
  }, [department, statusFilter, verificationFilter]);

  const showNotification = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStudents(1);
  };

  const handleOpenSuspend = (student) => {
    setTargetStudent(student);
    setSuspensionReason(
      student.suspensionReason || 'Violation of campus learning community standards.'
    );
    setSuspendModalOpen(true);
  };

  const handleToggleSuspend = async (e) => {
    e.preventDefault();
    if (!targetStudent) return;
    setActionLoading(true);

    const isSuspending = !targetStudent.isSuspended;

    try {
      await api.patch(`/admin/students/${targetStudent.id}/status`, {
        isSuspended: isSuspending,
        suspensionReason: isSuspending ? suspensionReason : null,
      });

      showNotification(
        'success',
        isSuspending
          ? `Account for ${targetStudent.fullName} suspended.`
          : `Account for ${targetStudent.fullName} reactivated.`
      );
      setSuspendModalOpen(false);
      fetchStudents(pagination.page);
    } catch (err) {
      showNotification('error', err.message || 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = async (studentId) => {
    try {
      const res = await api.get(`/admin/students/${studentId}`);
      setDetailStudent(res.data);
      setDetailModalOpen(true);
    } catch (err) {
      showNotification('error', err.message || 'Failed to load student details.');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Student Account Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review accounts, inspect profiles, manage campus access, and handle disciplinary suspensions
        </p>
      </div>

      {/* Notifications */}
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-[11px] underline font-medium hover:opacity-80"
          >
            Dismiss
          </button>
        </motion.div>
      )}

      {/* Search & Multi-Filter Bar */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-5 space-y-3.5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, college email, or student ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <Button type="submit" variant="primary" size="sm" className="bg-violet-700 hover:bg-violet-800 !rounded-xl">
            Search
          </Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-slate-100">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
          >
            <option value="">All Departments</option>
            <option value="Computer Science & Engineering">Computer Science</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Data Science & AI">Data Science & AI</option>
            <option value="Design & Media">Design & Media</option>
            <option value="Electronics & Communication">Electronics</option>
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
          >
            <option value="">All Verification Statuses</option>
            <option value="APPROVED">Verified Only</option>
            <option value="PENDING">Pending Review</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
          >
            <option value="">All Account Statuses</option>
            <option value="false">Active Only</option>
            <option value="true">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner message="Loading student records..." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Student Name & Email</th>
                  <th className="px-5 py-3.5">Department & Year</th>
                  <th className="px-5 py-3.5">Verification</th>
                  <th className="px-5 py-3.5">Account Status</th>
                  <th className="px-5 py-3.5">Skills Offered</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      No student records match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  students.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{st.fullName}</p>
                        <p className="text-slate-400 text-[11px] font-mono">{st.email}</p>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="text-slate-800">{st.profile?.department || 'General'}</p>
                        <p className="text-slate-400 text-[11px]">{st.profile?.year || 'Student'}</p>
                      </td>

                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            st.verificationStatus === 'APPROVED'
                              ? 'emerald'
                              : st.verificationStatus === 'PENDING'
                              ? 'amber'
                              : 'rose'
                          }
                          size="xs"
                        >
                          {st.verificationStatus}
                        </Badge>
                      </td>

                      <td className="px-5 py-3.5">
                        {st.isSuspended ? (
                          <Badge variant="rose" size="xs">
                            Suspended
                          </Badge>
                        ) : (
                          <Badge variant="emerald" size="xs">
                            Active
                          </Badge>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-slate-800">
                          {st.profile?.skills?.length || 0} skills
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right space-x-1 whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(st.id)}
                          className="text-slate-600 hover:text-slate-900 !rounded-xl"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          variant={st.isSuspended ? 'secondary' : 'ghost'}
                          size="sm"
                          onClick={() => handleOpenSuspend(st)}
                          className={st.isSuspended ? 'text-emerald-700 !rounded-xl' : 'text-rose-600 hover:bg-rose-50 !rounded-xl'}
                        >
                          {st.isSuspended ? 'Reactivate' : 'Suspend'}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {students.length} of {pagination.total} students (Page {pagination.page} of{' '}
              {pagination.pages || 1})
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchStudents(pagination.page - 1)}
                className="p-1.5 !rounded-xl"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchStudents(pagination.page + 1)}
                className="p-1.5 !rounded-xl"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Suspend/Unsuspend Confirmation Dialog */}
      <Modal
        isOpen={suspendModalOpen}
        onClose={() => setSuspendModalOpen(false)}
        title={targetStudent?.isSuspended ? 'Confirm Account Reactivation' : 'Suspend Student Account'}
      >
        <form onSubmit={handleToggleSuspend} className="space-y-4">
          <div
            className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
              targetStudent?.isSuspended
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <p className="font-bold">
              {targetStudent?.isSuspended
                ? `Reactivate campus account for ${targetStudent?.fullName}?`
                : `Suspend campus access for ${targetStudent?.fullName}?`}
            </p>
            <p className="text-[11px] leading-relaxed">
              {targetStudent?.isSuspended
                ? 'This student will immediately regain access to send exchange requests and message peers.'
                : 'The student will be blocked from logging in, sending requests, or participating in chats until unsuspended by an administrator.'}
            </p>
          </div>

          {!targetStudent?.isSuspended && (
            <Textarea
              id="suspensionReason"
              label="Documented Reason for Suspension"
              rows={3}
              required
              placeholder="Explain the guideline violation or disciplinary reason..."
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
            />
          )}

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSuspendModalOpen(false)}
              disabled={actionLoading}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button
              variant={targetStudent?.isSuspended ? 'primary' : 'danger'}
              size="sm"
              type="submit"
              loading={actionLoading}
              className="!rounded-xl shadow-sm"
            >
              {targetStudent?.isSuspended ? 'Confirm Reactivation' : 'Confirm Suspension'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Student Profile Details Inspection */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Student Account Inspection"
      >
        {detailStudent && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-2xl">
              <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white font-bold flex items-center justify-center text-sm shadow-md shadow-violet-500/20">
                {detailStudent.fullName.charAt(0)}
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">{detailStudent.fullName}</p>
                <p className="text-slate-500 font-mono text-[11px]">{detailStudent.email}</p>
                <p className="text-[11px] text-slate-400">
                  {detailStudent.profile?.department} • {detailStudent.profile?.year}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-2xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Karma Score</span>
                <p className="text-base font-bold text-slate-800 mt-0.5">
                  {detailStudent.profile?.karmaScore ? detailStudent.profile.karmaScore.toFixed(1) : '5.0'} / 5.0
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Total Exchanges</span>
                <p className="text-base font-bold text-slate-800 mt-0.5">
                  {detailStudent.profile?.totalExchanges || 0}
                </p>
              </div>
            </div>

            <div>
              <p className="font-bold text-slate-800 mb-1.5">Listed Skills:</p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {detailStudent.profile?.skills?.map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{s.skill.name}</span>
                      <span className="text-slate-400 text-[10px] block">
                        {s.skill.category.name} • {s.proficiency}
                      </span>
                    </div>
                    <Badge variant={s.type === 'TEACH' ? 'emerald' : 'sky'} size="xs">
                      {s.type}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {detailStudent.reportsAgainst?.length > 0 && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl">
                <p className="font-bold text-rose-800 mb-1">
                  Reports Against Student ({detailStudent.reportsAgainst.length}):
                </p>
                <div className="space-y-1">
                  {detailStudent.reportsAgainst.map((r) => (
                    <div key={r.id} className="text-[11px] text-rose-700">
                      • {r.reason} ({r.status})
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setDetailModalOpen(false)} className="!rounded-xl">
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
