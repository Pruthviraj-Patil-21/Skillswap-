import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Repeat, CheckCircle, Star, MessageSquare, AlertCircle, Calendar } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea } from '../../components/common/Input.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function MyExchanges() {
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Feedback modal
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  const fetchExchanges = async () => {
    try {
      setLoading(true);
      const [incRes, sentRes] = await Promise.all([
        api.get('/requests/incoming'),
        api.get('/requests/sent'),
      ]);

      const all = [
        ...(incRes.data || []).map((r) => ({ ...r, role: 'receiver', peer: r.sender })),
        ...(sentRes.data || []).map((r) => ({ ...r, role: 'sender', peer: r.receiver })),
      ];

      const filtered = all.filter((r) => ['ACCEPTED', 'COMPLETED'].includes(r.status));
      filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      setExchanges(filtered);
    } catch (err) {
      console.error('[Exchanges error]:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExchanges();
  }, []);

  const handleComplete = async (exchangeId) => {
    if (!window.confirm('Confirm that this skill exchange session has taken place? Both participants will be able to leave feedback.')) {
      return;
    }

    setActionLoading(true);
    try {
      await api.post(`/requests/${exchangeId}/complete`);
      alert('Exchange confirmed as completed! Please share your feedback.');
      fetchExchanges();
    } catch (err) {
      alert(err.message || 'Failed to complete exchange.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenFeedback = (ex) => {
    setSelectedExchange(ex);
    setRating(5);
    setComment('');
    setFeedbackError('');
    setFeedbackModalOpen(true);
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!selectedExchange) return;
    setSubmittingFeedback(true);
    setFeedbackError('');

    try {
      await api.post('/feedback', {
        exchangeRequestId: selectedExchange.id,
        rating,
        comment,
      });

      alert('Feedback submitted successfully! Thank you for supporting peer learning.');
      setFeedbackModalOpen(false);
      fetchExchanges();
    } catch (err) {
      setFeedbackError(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading your exchanges..." />;

  return (
    <div className="space-y-6 pb-16 text-neutral-900 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 font-display">My Skill Exchanges</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Active sessions, completion confirmations, and peer feedback
          </p>
        </div>
        <span className="self-start sm:self-auto px-4 py-1.5 rounded-full text-xs font-semibold bg-[#dedad1]/80 text-neutral-900 border border-black/10 backdrop-blur-md">
          {exchanges.length} Total Exchanges
        </span>
      </div>

      {exchanges.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No exchanges yet"
          description="Send an exchange request or accept an incoming request to start your first skill swap!"
          actionLabel="Discover Skills"
          onAction={() => (window.location.href = '/student/discover')}
        />
      ) : (
        <div className="space-y-4">
          {exchanges.map((ex) => (
            <motion.div
              key={ex.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[28px] sm:rounded-[36px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 sm:p-6 space-y-4 transition-all"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08]">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-black text-white font-bold text-base flex items-center justify-center shadow-xs shrink-0">
                    {ex.peer?.fullName?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-950">{ex.peer?.fullName}</h3>
                    <p className="text-xs text-neutral-600">
                      {ex.peer?.profile?.department || 'Student'} • Year {ex.peer?.profile?.year || '1'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge className={ex.status === 'COMPLETED' ? 'border-black/20 bg-black text-white font-semibold' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 font-semibold'}>
                    {ex.status === 'COMPLETED' ? 'Completed Exchange' : 'Active Session'}
                  </Badge>
                  <span className="text-xs text-neutral-500">
                    {new Date(ex.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Skill Swap Info */}
              <div className="p-4 rounded-2xl bg-[#ebe8e2]/80 border border-black/10 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600 font-medium">Skill Being Taught:</span>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-black/10">
                    <SkillIcon skillName={ex.skillWanted?.name} size="xs" showContainer={false} />
                    <span className="font-bold text-neutral-950 text-sm">{ex.skillWanted?.name}</span>
                  </div>
                </div>
                {ex.skillOffered && (
                  <div className="flex items-center justify-between pt-2 border-t border-black/10">
                    <span className="text-neutral-600 font-medium">Reciprocal Skill:</span>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-black/10">
                      <SkillIcon skillName={ex.skillOffered?.name} size="xs" showContainer={false} />
                      <span className="font-bold text-neutral-950 text-sm">{ex.skillOffered?.name}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-black/[0.08]">
                {ex.conversation && (
                  <Link to={`/student/messages?conv=${ex.conversation.id}`}>
                    <button className="rounded-full border border-black/20 hover:border-black text-neutral-900 hover:bg-black/5 px-4 py-2 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-all">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Chat
                    </button>
                  </Link>
                )}

                {ex.status === 'ACCEPTED' && (
                  <button
                    onClick={() => handleComplete(ex.id)}
                    disabled={actionLoading}
                    className="bg-black text-white hover:bg-neutral-800 rounded-full font-semibold px-5 py-2 text-xs shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Confirm Session Completed
                  </button>
                )}

                {ex.status === 'COMPLETED' && (
                  <button
                    onClick={() => handleOpenFeedback(ex)}
                    className="rounded-full border border-black/20 hover:border-black bg-white/60 text-neutral-900 hover:bg-black/5 px-4 py-2 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-all"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    Leave Feedback
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Feedback Modal */}
      <Modal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        title="Leave Feedback for Completed Exchange"
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          {feedbackError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{feedbackError}</span>
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-[#ebe8e2]/80 text-xs text-neutral-800 border border-black/10">
            Rating student: <span className="font-bold text-neutral-950">{selectedExchange?.peer?.fullName}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-2">
              Rating (1 to 5 Stars)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition-transform focus:outline-none cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= rating ? 'text-amber-400 fill-amber-400' : 'text-neutral-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-neutral-600 ml-2">{rating}.0 / 5.0</span>
            </div>
          </div>

          <Textarea
            id="comment"
            label="Feedback Review Comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the session? Did your peer explain concepts clearly?"
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setFeedbackModalOpen(false)}
              disabled={submittingFeedback}
              className="rounded-full border border-black/20 hover:border-black text-neutral-900 hover:bg-black/5 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingFeedback}
              className="bg-black text-white hover:bg-neutral-800 rounded-full font-semibold px-5 py-2 text-xs shadow-xs hover:shadow-md cursor-pointer transition-all"
            >
              Submit Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
