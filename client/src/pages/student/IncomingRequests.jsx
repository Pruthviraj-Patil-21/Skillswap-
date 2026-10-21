import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Inbox, Check, X, MessageSquare, Repeat, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea } from '../../components/common/Input.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function IncomingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Decline modal
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [targetRequestId, setTargetRequestId] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/requests/incoming');
      setRequests(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAccept = async (requestId) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/requests/${requestId}/accept`);
      const convId = res.data.conversation?.id;
      if (convId) {
        navigate(`/student/messages?conv=${convId}`);
      } else {
        fetchRequests();
      }
    } catch (err) {
      alert(err.message || 'Failed to accept request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDecline = (requestId) => {
    setTargetRequestId(requestId);
    setDeclineReason('');
    setDeclineModalOpen(true);
  };

  const handleConfirmDecline = async (e) => {
    e.preventDefault();
    if (!targetRequestId) return;
    setActionLoading(true);

    try {
      await api.post(`/requests/${targetRequestId}/decline`, { reason: declineReason });
      setDeclineModalOpen(false);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Failed to decline request.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading incoming requests..." />;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="amber" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">Pending Response</Badge>;
      case 'ACCEPTED':
        return <Badge variant="emerald" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">Accepted</Badge>;
      case 'DECLINED':
        return <Badge variant="rose" className="border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300">Declined</Badge>;
      case 'CANCELLED':
        return <Badge variant="slate" className="border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Cancelled</Badge>;
      case 'COMPLETED':
        return <Badge variant="indigo" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">Completed</Badge>;
      default:
        return <Badge variant="slate">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 pb-16 text-slate-900 dark:text-slate-100 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-display">Incoming Exchange Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review requests from students wanting to learn skills you teach
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No incoming requests yet"
          description="Make sure you have listed skills you can teach in your profile so other students can discover you!"
          actionLabel="Edit Profile Skills"
          onAction={() => navigate('/student/profile/edit')}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white/90 dark:bg-[#0c1222]/90 border border-slate-200/80 dark:border-slate-800/80 shadow-soft dark:shadow-glass backdrop-blur-xl p-5 sm:p-6 space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-base flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0 border border-brand-400/20">
                    {req.sender.fullName.charAt(0)}
                  </div>
                  <div>
                    <Link
                      to={`/student/profile/${req.sender.id}`}
                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                    >
                      {req.sender.fullName}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {req.sender.profile?.department || 'Student'} • Year {req.sender.profile?.year || '1'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(req.status)}
                  <span className="text-[11px] text-slate-500">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Skills Involved */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Wants to learn from you:</span>
                  <div className="inline-flex items-center gap-2">
                    <SkillIcon skillName={req.skillWanted.name} size="xs" showContainer={false} />
                    <span className="font-bold text-brand-600 dark:text-brand-400 text-sm">{req.skillWanted.name}</span>
                  </div>
                </div>
                {req.skillOffered && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Offers to teach in return:</span>
                    <div className="inline-flex items-center gap-2">
                      <SkillIcon skillName={req.skillOffered.name} size="xs" showContainer={false} />
                      <span className="font-bold text-violet-600 dark:text-violet-400 text-sm">{req.skillOffered.name}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Message */}
              {req.message && (
                <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#080d1a] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 italic leading-relaxed">
                  "{req.message}"
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800">
                {req.status === 'PENDING' && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleOpenDecline(req.id)}
                      disabled={actionLoading}
                      className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      Decline
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAccept(req.id)}
                      loading={actionLoading}
                      className="gap-1.5 !rounded-xl shadow-lg shadow-brand-500/25"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept & Unlock Chat
                    </Button>
                  </>
                )}

                {req.status === 'ACCEPTED' && req.conversation && (
                  <Link to={`/student/messages?conv=${req.conversation.id}`}>
                    <Button variant="primary" size="sm" className="gap-1.5 !rounded-xl shadow-lg shadow-brand-500/25">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Private Chat
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Decline Reason Modal */}
      <Modal
        isOpen={declineModalOpen}
        onClose={() => setDeclineModalOpen(false)}
        title="Decline Exchange Request"
      >
        <form onSubmit={handleConfirmDecline} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            You can optionally provide a brief reason why you are unable to accept at this time (e.g. busy with exams, schedule conflict).
          </p>

          <Textarea
            id="declineReason"
            label="Reason (Optional)"
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="e.g. Unavailable during upcoming midterms, let's connect next month!"
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeclineModalOpen(false)}
              disabled={actionLoading}
              className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" type="submit" loading={actionLoading} className="!rounded-xl">
              Confirm Decline
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
