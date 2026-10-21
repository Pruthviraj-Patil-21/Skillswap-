import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, MessageSquare, XCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function SentRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/requests/sent');
      setRequests(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load sent requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCancel = async (requestId) => {
    if (!window.confirm('Are you sure you want to cancel this pending exchange request?')) return;
    setActionLoading(true);

    try {
      await api.post(`/requests/${requestId}/cancel`);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Failed to cancel request.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading sent requests..." />;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="amber" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">Awaiting Peer Response</Badge>;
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
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-display">Sent Exchange Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track the status of your skill exchange inquiries</p>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No sent requests"
          description="Find interesting skills on campus and send your first exchange request!"
          actionLabel="Discover Skills"
          onAction={() => navigate('/student/discover')}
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
                    {req.receiver.fullName.charAt(0)}
                  </div>
                  <div>
                    <Link
                      to={`/student/profile/${req.receiver.id}`}
                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                    >
                      {req.receiver.fullName}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {req.receiver.profile?.department || 'Student'} • Year {req.receiver.profile?.year || '1'}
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
                  <span className="text-slate-500 dark:text-slate-400 font-medium">You requested to learn:</span>
                  <div className="inline-flex items-center gap-2">
                    <SkillIcon skillName={req.skillWanted.name} size="xs" showContainer={false} />
                    <span className="font-bold text-brand-600 dark:text-brand-400 text-sm">{req.skillWanted.name}</span>
                  </div>
                </div>
                {req.skillOffered && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">You offered in return:</span>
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

              {/* Status Reason if declined/cancelled */}
              {req.statusReason && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold block text-[11px] text-slate-700 dark:text-slate-300">Note / Reason:</span>
                  {req.statusReason}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800">
                {req.status === 'PENDING' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCancel(req.id)}
                    disabled={actionLoading}
                    className="text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 gap-1.5 !rounded-xl"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel Request
                  </Button>
                )}

                {req.status === 'ACCEPTED' && req.conversation && (
                  <Link to={`/student/messages?conv=${req.conversation.id}`}>
                    <Button variant="primary" size="sm" className="gap-1.5 !rounded-xl shadow-lg shadow-brand-500/25">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Chat
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
