import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, MessageSquare, XCircle, AlertCircle, ArrowRight, Clock, CheckCircle2, ShieldCheck, Filter } from 'lucide-react';
import { api } from '../../services/api.js';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function SentRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('ALL');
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

  const filteredRequests = requests.filter((r) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENDING') return r.status === 'PENDING';
    if (filter === 'ACCEPTED') return r.status === 'ACCEPTED';
    if (filter === 'DECLINED') return ['DECLINED', 'CANCELLED'].includes(r.status);
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-950 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Awaiting Response
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-950 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Accepted
          </span>
        );
      case 'DECLINED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-950 border border-rose-500/30">
            Declined
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-black/5 text-neutral-700 border border-black/10">
            Cancelled
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-black text-white shadow-2xs">
            Completed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ebe8e2] text-neutral-800 border border-black/10">
            {status}
          </span>
        );
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage message="Loading your sent exchange inquiries..." />;
  }

  return (
    <div className="space-y-6 pb-16 text-neutral-900 animate-fade-in">
      {/* Header matching Dashboard and other Portal pages */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-black/[0.08]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 font-display">
              Sent Exchange Requests
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#dedad1] text-neutral-900 border border-black/10 shadow-2xs">
              {requests.length} Sent
            </span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-600 mt-1">
            Track and manage your outgoing peer skill exchange proposals
          </p>
        </div>

        <Link
          to="/student/requests/new"
          className="self-start md:self-auto inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>New Request</span>
        </Link>
      </div>

      {/* Filter Tabs matching other sections */}
      {requests.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {[
            { id: 'ALL', label: 'All Requests', count: requests.length },
            { id: 'PENDING', label: 'Pending', count: requests.filter((r) => r.status === 'PENDING').length },
            { id: 'ACCEPTED', label: 'Accepted', count: requests.filter((r) => r.status === 'ACCEPTED').length },
            { id: 'DECLINED', label: 'Declined / Closed', count: requests.filter((r) => ['DECLINED', 'CANCELLED'].includes(r.status)).length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${filter === tab.id
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-[#dedad1]/80 text-neutral-700 hover:text-black hover:bg-[#dedad1] border border-black/5'
                }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filter === tab.id ? 'bg-white/20 text-white' : 'bg-black/5 text-neutral-600'
                }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No sent requests yet"
          description="Find interesting skills taught on campus and propose your first peer skill swap!"
          actionLabel="Discover Campus Skills"
          onAction={() => navigate('/student/discover')}
        />
      ) : filteredRequests.length === 0 ? (
        <div className="p-8 text-center rounded-[28px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md">
          <p className="text-xs text-neutral-600">No requests matching "{filter.toLowerCase()}" status.</p>
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className="mt-3 text-xs font-semibold text-neutral-900 underline underline-offset-4 cursor-pointer"
          >
            Show all requests
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[28px] sm:rounded-[36px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 sm:p-6 space-y-4 transition-all hover:border-black/20"
            >
              {/* Recipient Profile Row */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08]">
                <div className="flex items-center gap-3">
                  {req.receiver?.profile?.avatarUrl ? (
                    <img
                      src={req.receiver.profile.avatarUrl}
                      alt={req.receiver.fullName}
                      className="w-11 h-11 rounded-full object-cover ring-1 ring-black/10 shadow-xs shrink-0"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className={`w-11 h-11 rounded-full bg-black text-white font-bold text-base items-center justify-center shadow-xs shrink-0 ${req.receiver?.profile?.avatarUrl ? 'hidden' : 'flex'}`}>
                    {req.receiver?.fullName?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/student/profile/${req.receiver.id}`}
                        className="text-sm font-bold text-neutral-950 hover:underline transition-colors"
                      >
                        {req.receiver.fullName}
                      </Link>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <p className="text-xs text-neutral-600">
                      {req.receiver.profile?.department || 'Apex Student'} • Year {req.receiver.profile?.year || '1'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(req.status)}
                  <span className="text-xs text-neutral-500">
                    {new Date(req.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
              </div>

              {/* Skills Involved in Peer Exchange */}
              <div className="p-4 rounded-2xl bg-[#ebe8e2] border border-black/[0.06] text-xs space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-neutral-600 font-medium">You requested to learn:</span>
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black text-white shadow-xs">
                    <SkillIcon skillName={req.skillWanted.name} size="xs" showContainer={false} />
                    <span className="font-bold text-sm tracking-tight">{req.skillWanted.name}</span>
                  </div>
                </div>
                {req.skillOffered && (
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-black/[0.06]">
                    <span className="text-neutral-600 font-medium">You offered in return:</span>
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#dedad1] border border-black/10 text-neutral-900 shadow-2xs">
                      <SkillIcon skillName={req.skillOffered.name} size="xs" showContainer={false} />
                      <span className="font-bold text-sm tracking-tight">{req.skillOffered.name}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Message */}
              {req.message && (
                <div className="text-xs text-neutral-800 bg-[#ebe8e2] p-4 rounded-2xl border border-black/[0.06] italic leading-relaxed">
                  "{req.message}"
                </div>
              )}

              {/* Status Reason if declined/cancelled */}
              {req.statusReason && (
                <div className="p-3.5 rounded-2xl bg-[#ebe8e2] border border-black/[0.06] text-xs text-neutral-700">
                  <span className="font-semibold block text-[11px] text-neutral-900">Note / Reason:</span>
                  {req.statusReason}
                </div>
              )}

              {/* Action Buttons */}
              {(req.status === 'PENDING' || (req.status === 'ACCEPTED' && req.conversation)) && (
                <div className="flex items-center justify-end gap-2.5">
                  {req.status === 'PENDING' && (
                    <button
                      onClick={() => handleCancel(req.id)}
                      disabled={actionLoading}
                      className="rounded-full border border-black/15 hover:border-black text-neutral-800 hover:bg-black/5 px-4 py-2 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Cancel Request</span>
                    </button>
                  )}

                  {req.status === 'ACCEPTED' && req.conversation && (
                    <Link to={`/student/messages?conv=${req.conversation.id}`}>
                      <button className="bg-black text-white hover:bg-neutral-800 rounded-full font-semibold px-5 py-2 text-xs shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Open Chat</span>
                      </button>
                    </Link>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SentRequests;
