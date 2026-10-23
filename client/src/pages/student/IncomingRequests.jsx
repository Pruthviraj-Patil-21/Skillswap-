import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Inbox, Check, X, MessageSquare, Repeat, AlertCircle, ArrowRight, ShieldCheck, User, Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea } from '../../components/common/Input.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';
import { AnimatedList } from '../../components/ui/AnimatedList.jsx';

export function IncomingRequests() {
  const [requests, setRequests] = useState([]);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const navigate = useNavigate();

  // Decline modal
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [targetRequestId, setTargetRequestId] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
    const observer = new MutationObserver(() => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/requests/incoming');
      const data = res.data || [];
      setRequests(data);
      if (data.length > 0) {
        setSelectedRequestId(data[0].id);
      }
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
        return <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-900 font-semibold">Pending Response</Badge>;
      case 'ACCEPTED':
        return <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-900 font-semibold">Accepted</Badge>;
      case 'DECLINED':
        return <Badge className="border-rose-500/30 bg-rose-500/10 text-rose-900 font-semibold">Declined</Badge>;
      case 'CANCELLED':
        return <Badge className="border-black/15 bg-black/5 text-neutral-700 font-semibold">Cancelled</Badge>;
      case 'COMPLETED':
        return <Badge className="border-black/20 bg-black text-white font-semibold">Completed</Badge>;
      default:
        return <Badge className="border-black/15 bg-black/5 text-neutral-800">{status}</Badge>;
    }
  };

  const selectedRequest = requests.find((r) => r.id === selectedRequestId) || requests[0];

  const animatedItems = requests.map((req) => ({
    id: req.id,
    title: req.sender.fullName,
    description: req.skillOffered
      ? `Wants ${req.skillWanted.name} ⇄ Offers ${req.skillOffered.name}`
      : `Wants to learn ${req.skillWanted.name}`,
    meta: req.status === 'PENDING' ? 'Pending' : req.status === 'ACCEPTED' ? 'Accepted' : req.status,
    icon: (
      <div className="w-8 h-8 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
        {req.sender.fullName.charAt(0)}
      </div>
    ),
  }));

  return (
    <div className="space-y-6 pb-16 text-neutral-900 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 font-display">
            Incoming Exchange Requests
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Review and respond to peer requests from students wanting to learn skills you teach
          </p>
        </div>
        <span className="self-start sm:self-auto px-4 py-1.5 rounded-full text-xs font-semibold bg-[#dedad1]/80 text-neutral-900 border border-black/10 backdrop-blur-md">
          {requests.length} Total Requests
        </span>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left Column: Interactive AnimatedList Selection */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-neutral-600 uppercase tracking-wider">
                Select Request
              </span>
              <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-neutral-900" />
                <span>Interactive Pop List</span>
              </span>
            </div>

            <AnimatedList
              items={animatedItems}
              onItemSelect={(item) => setSelectedRequestId(item.id)}
              animation="pop"
              theme="light"
              width="100%"
              maxHeight={520}
              className="w-full shadow-sm border border-black/[0.08] rounded-[28px] overflow-hidden bg-[#dedad1]/85 backdrop-blur-md"
            />
          </div>

          {/* Right Column: Detailed View of Currently Selected Request */}
          <div className="lg:col-span-7">
            {selectedRequest && (
              <motion.div
                key={selectedRequest.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="rounded-[28px] sm:rounded-[36px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-6 sm:p-7 space-y-5"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.08]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-black text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
                      {selectedRequest.sender.fullName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/student/profile/${selectedRequest.sender.id}`}
                          className="text-base font-bold text-neutral-950 hover:underline transition-colors"
                        >
                          {selectedRequest.sender.fullName}
                        </Link>
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      </div>
                      <p className="text-xs text-neutral-600">
                        {selectedRequest.sender.profile?.department || 'Student'} • Year {selectedRequest.sender.profile?.year || '1'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {getStatusBadge(selectedRequest.status)}
                    <span className="text-xs text-neutral-500">
                      {new Date(selectedRequest.createdAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {/* Skills Involved in Peer Exchange */}
                <div className="p-4 rounded-2xl bg-[#ebe8e2]/80 border border-black/10 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-600 font-medium">Wants to learn from you:</span>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-black/10">
                      <SkillIcon skillName={selectedRequest.skillWanted.name} size="xs" showContainer={false} />
                      <span className="font-bold text-neutral-950 text-sm">
                        {selectedRequest.skillWanted.name}
                      </span>
                    </div>
                  </div>

                  {selectedRequest.skillOffered && (
                    <div className="flex items-center justify-between pt-2.5 border-t border-black/10">
                      <span className="text-neutral-600 font-medium">Offers to teach in return:</span>
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-black/10">
                        <SkillIcon skillName={selectedRequest.skillOffered.name} size="xs" showContainer={false} />
                        <span className="font-bold text-neutral-950 text-sm">
                          {selectedRequest.skillOffered.name}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Personal Message */}
                {selectedRequest.message ? (
                  <div className="text-xs text-neutral-800 bg-[#ebe8e2]/80 p-4 rounded-2xl border border-black/10 leading-relaxed italic">
                    "{selectedRequest.message}"
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 italic">No custom message included.</p>
                )}

                {/* Action Buttons */}
                <div className="pt-3 flex items-center justify-end gap-3 border-t border-black/[0.08]">
                  {selectedRequest.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleOpenDecline(selectedRequest.id)}
                        disabled={actionLoading}
                        className="rounded-full border border-black/20 hover:border-black text-neutral-900 hover:bg-black/5 px-5 py-2.5 text-xs font-semibold transition-all cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => handleAccept(selectedRequest.id)}
                        disabled={actionLoading}
                        className="bg-black text-white hover:bg-neutral-800 rounded-full font-semibold px-5 py-2.5 text-xs shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept & Unlock Chat
                      </button>
                    </>
                  )}

                  {selectedRequest.status === 'ACCEPTED' && selectedRequest.conversation && (
                    <Link to={`/student/messages?conv=${selectedRequest.conversation.id}`}>
                      <button className="bg-black text-white hover:bg-neutral-800 rounded-full font-semibold px-5 py-2.5 text-xs shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Open Private Chat
                      </button>
                    </Link>
                  )}
                </div>
              </motion.div>
            )}
          </div>

        </div>
      )}

      {/* Decline Reason Modal */}
      <Modal
        isOpen={declineModalOpen}
        onClose={() => setDeclineModalOpen(false)}
        title="Decline Exchange Request"
      >
        <form onSubmit={handleConfirmDecline} className="space-y-4">
          <p className="text-xs text-neutral-600">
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
            <button
              type="button"
              onClick={() => setDeclineModalOpen(false)}
              disabled={actionLoading}
              className="rounded-full border border-black/20 hover:border-black text-neutral-900 hover:bg-black/5 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700 px-4 py-2 text-xs font-semibold cursor-pointer shadow-xs"
            >
              Confirm Decline
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default IncomingRequests;
