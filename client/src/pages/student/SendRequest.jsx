import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Send,
  Repeat,
  ArrowLeft,
  Star,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  User,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Textarea } from '../../components/common/Input.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';

export function SendRequest() {
  const { studentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [targetStudent, setTargetStudent] = useState(null);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(studentId || '');
  const [selectedSkillWanted, setSelectedSkillWanted] = useState('');
  const [selectedSkillOffered, setSelectedSkillOffered] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        if (selectedStudentId) {
          const res = await api.get(`/profile/student/${selectedStudentId}`);
          setTargetStudent(res.data);
          const offered = res.data.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
          if (offered.length > 0) {
            setSelectedSkillWanted(offered[0].skillId);
          }
        } else {
          const res = await api.get('/skills/discover');
          const uniqueStudents = [];
          const seen = new Set();
          (res.data.items || []).forEach((item) => {
            if (!seen.has(item.student.id) && item.student.id !== user?.id) {
              seen.add(item.student.id);
              uniqueStudents.push(item);
            }
          });
          setAvailableStudents(uniqueStudents);
          if (uniqueStudents.length > 0) {
            setSelectedStudentId(uniqueStudents[0].student.id);
          }
        }

        const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
        if (myTeaches.length > 0) {
          setSelectedSkillOffered(myTeaches[0].skillId);
        }
      } catch (err) {
        setError(err.message || 'Failed to load recipient student information.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedStudentId, user?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (!selectedStudentId || !selectedSkillWanted) {
        throw new Error('Please select a student and the skill you want to learn.');
      }

      await api.post('/requests', {
        receiverId: selectedStudentId,
        skillWantedId: selectedSkillWanted,
        skillOfferedId: selectedSkillOffered || null,
        message: message.trim(),
      });

      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to send exchange request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading exchange form..." />;

  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const offeredByPeer = targetStudent?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16 text-neutral-950 animate-fade-in">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2.5 rounded-full border border-black/10 bg-[#ebe8e2]/80 hover:bg-black hover:text-white transition-all cursor-pointer"
          title="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-950 font-display">
            Send Skill Exchange Request
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 font-medium">
            Propose a reciprocal peer learning session with a verified student
          </p>
        </div>
      </div>

      {success ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-[32px] p-8 text-center space-y-5 border border-emerald-500/30 bg-[#dedad1]/90 backdrop-blur-md shadow-sm text-neutral-950"
        >
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-neutral-950 font-display">Request Sent Successfully!</h3>
            <p className="text-sm text-neutral-700 max-w-md mx-auto mt-1 leading-relaxed">
              Your request has been dispatched to{' '}
              <span className="font-semibold text-neutral-950">{targetStudent?.fullName || 'the student'}</span>. Once accepted, your private chat will unlock automatically.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to="/student/requests/sent"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold shadow-xs"
            >
              View Sent Requests
            </Link>
            <Link
              to="/student"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-black/20 hover:border-black text-neutral-900 text-xs font-semibold hover:bg-black/5"
            >
              Go to Dashboard
            </Link>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[32px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-6 sm:p-8 space-y-6 text-neutral-950"
        >
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Peer Summary Preview */}
          {targetStudent ? (
            <div className="p-4.5 rounded-2xl bg-[#ebe8e2]/80 border border-black/10 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-black text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
                {targetStudent.fullName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-neutral-950">{targetStudent.fullName}</h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white border border-black/10 text-neutral-900">
                    ★ {targetStudent.profile?.karmaScore ? targetStudent.profile.karmaScore.toFixed(1) : '5.0'}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {targetStudent.profile?.department} • Year {targetStudent.profile?.year || '1'}
                </p>
                {targetStudent.profile?.bio && (
                  <p className="text-xs text-neutral-700 mt-2 line-clamp-2 leading-relaxed">
                    {targetStudent.profile.bio}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                Select Peer Student *
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-black/10 text-sm text-neutral-950 bg-[#ebe8e2]/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black"
                required
              >
                {availableStudents.map((item) => (
                  <option key={item.student.id} value={item.student.id}>
                    {item.student.fullName} ({item.student.department}) — Teaches {item.skill.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Skill Wanted */}
            <div>
              <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                Skill You Want to Learn *
              </label>
              {offeredByPeer.length > 0 ? (
                <select
                  value={selectedSkillWanted}
                  onChange={(e) => setSelectedSkillWanted(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-black/10 text-sm text-neutral-950 bg-[#ebe8e2]/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black"
                  required
                >
                  {offeredByPeer.map((s) => (
                    <option key={s.skillId} value={s.skillId}>
                      {s.name} ({s.proficiency} level)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 rounded-2xl bg-[#ebe8e2]/80 border border-black/10 text-xs text-neutral-500">
                  Recipient has not listed any skills yet.
                </div>
              )}
            </div>

            {/* Skill Offered */}
            <div>
              <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                Skill You Can Teach in Return (Optional)
              </label>
              <select
                value={selectedSkillOffered}
                onChange={(e) => setSelectedSkillOffered(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-black/10 text-sm text-neutral-950 bg-[#ebe8e2]/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black"
              >
                <option value="">-- No specific skill offered (One-way request) --</option>
                {myTeaches.map((s) => (
                  <option key={s.skillId} value={s.skillId}>
                    {s.skill?.name || 'Skill'} ({s.proficiency})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-neutral-500">
                Offering a complementary skill significantly increases the chance of acceptance.
              </p>
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                Introductory Message *
              </label>
              <textarea
                id="message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi! I'd love to learn from you. I am looking to build a project and would appreciate your guidance..."
                className="w-full px-4 py-3 rounded-2xl border border-black/10 text-sm text-neutral-950 bg-[#ebe8e2]/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black resize-none leading-relaxed"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-black/20 text-neutral-800 hover:bg-black/5 text-xs font-semibold transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold shadow-xs hover:shadow-md transition-all disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Exchange Request</span>
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
}
