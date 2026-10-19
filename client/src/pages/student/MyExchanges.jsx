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
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">My Skill Exchanges</h1>
        <p className="text-sm text-slate-500 mt-1">
          Active sessions, completion confirmations, and peer feedback
        </p>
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
              className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-5 sm:p-6 space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-base flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
                    {ex.peer?.fullName?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{ex.peer?.fullName}</h3>
                    <p className="text-xs text-slate-500">
                      {ex.peer?.profile?.department || 'Student'} • {ex.peer?.profile?.year || ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={ex.status === 'COMPLETED' ? 'indigo' : 'emerald'}>
                    {ex.status === 'COMPLETED' ? 'Completed Exchange' : 'Active Session'}
                  </Badge>
                  <span className="text-[11px] text-slate-400">
                    {new Date(ex.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Skill Swap Info */}
              <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Skill Being Taught:</span>
                  <div className="inline-flex items-center gap-2">
                    <SkillIcon skillName={ex.skillWanted?.name} size="xs" showContainer={false} />
                    <span className="font-bold text-brand-700 text-sm">{ex.skillWanted?.name}</span>
                  </div>
                </div>
                {ex.skillOffered && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <span className="text-slate-500 font-medium">Reciprocal Skill:</span>
                    <div className="inline-flex items-center gap-2">
                      <SkillIcon skillName={ex.skillOffered?.name} size="xs" showContainer={false} />
                      <span className="font-bold text-violet-700 text-sm">{ex.skillOffered?.name}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100">
                {ex.conversation && (
                  <Link to={`/student/messages?conv=${ex.conversation.id}`}>
                    <Button variant="secondary" size="sm" className="gap-1.5 !rounded-xl">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Chat
                    </Button>
                  </Link>
                )}

                {ex.status === 'ACCEPTED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleComplete(ex.id)}
                    disabled={actionLoading}
                    className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 !rounded-xl shadow-sm text-white"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Confirm Session Completed
                  </Button>
                )}

                {ex.status === 'COMPLETED' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenFeedback(ex)}
                    className="gap-1.5 text-amber-600 border-amber-300 hover:bg-amber-50 !rounded-xl"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    Leave Feedback
                  </Button>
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
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{feedbackError}</span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 text-xs text-slate-700 border border-slate-200/80">
            Rating student: <span className="font-bold text-slate-900">{selectedExchange?.peer?.fullName}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Rating (1 to 5 Stars)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition-transform focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-slate-600 ml-2">{rating}.0 / 5.0</span>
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
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setFeedbackModalOpen(false)}
              disabled={submittingFeedback}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={submittingFeedback} className="!rounded-xl shadow-sm">
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
