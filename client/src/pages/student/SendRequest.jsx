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
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Send Skill Exchange Request
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Propose a reciprocal peer learning session with a verified student
          </p>
        </div>
      </div>

      {success ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl p-8 text-center space-y-5 border border-emerald-500/30 bg-emerald-500/10 shadow-soft"
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Request Sent Successfully!</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
              Your request has been dispatched to{' '}
              <span className="font-semibold text-slate-800">{targetStudent?.fullName || 'the student'}</span>. Once accepted, your private chat will unlock automatically.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/student/requests/sent">
              <Button variant="primary" className="!rounded-xl shadow-sm">View Sent Requests</Button>
            </Link>
            <Link to="/student">
              <Button variant="secondary" className="!rounded-xl">Go to Dashboard</Button>
            </Link>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 sm:p-8 space-y-6"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Peer Summary Preview */}
          {targetStudent ? (
            <div className="p-4.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-lg flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
                {targetStudent.fullName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">{targetStudent.fullName}</h3>
                  <Badge variant="emerald" size="xs">
                    ★ {targetStudent.profile?.karmaScore ? targetStudent.profile.karmaScore.toFixed(1) : '5.0'}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {targetStudent.profile?.department} • {targetStudent.profile?.year}
                </p>
                {targetStudent.profile?.bio && (
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {targetStudent.profile.bio}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Peer Student *
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skill You Want to Learn *
              </label>
              {offeredByPeer.length > 0 ? (
                <select
                  value={selectedSkillWanted}
                  onChange={(e) => setSelectedSkillWanted(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  required
                >
                  {offeredByPeer.map((s) => (
                    <option key={s.skillId} value={s.skillId}>
                      {s.name} ({s.proficiency} level)
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id="skillInfo"
                  disabled
                  value="No skills listed by student"
                  helperText="Recipient has not listed any skills yet."
                />
              )}
            </div>

            {/* Skill Offered */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skill You Can Teach in Return (Optional)
              </label>
              <select
                value={selectedSkillOffered}
                onChange={(e) => setSelectedSkillOffered(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="">-- No specific skill offered (One-way request) --</option>
                {myTeaches.map((s) => (
                  <option key={s.skillId} value={s.skillId}>
                    {s.skill?.name || 'Skill'} ({s.proficiency})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                Offering a complementary skill significantly increases the chance of acceptance.
              </p>
            </div>

            {/* Message */}
            <Textarea
              id="message"
              label="Introductory Message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi! I'd love to learn from you. I am looking to build a project and would appreciate your guidance..."
            />

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => navigate(-1)}
                disabled={submitting}
                className="!rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                className="gap-2 px-6 !rounded-xl shadow-md shadow-brand-500/20"
              >
                <Send className="w-4 h-4" />
                Submit Exchange Request
              </Button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
}
