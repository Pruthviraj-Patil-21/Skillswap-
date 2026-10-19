import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User,
  Star,
  Repeat,
  Calendar,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Sparkles,
  ShieldCheck,
  Clock,
  MessageSquare,
  Trophy,
  Plus,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { communityService } from '../../services/community.service.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea, Select } from '../../components/common/Input.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';
import { PostCard } from '../../components/community/PostCard.jsx';

export function StudentProfile() {
  const { studentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Request modal state
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedSkillWanted, setSelectedSkillWanted] = useState('');
  const [selectedSkillOffered, setSelectedSkillOffered] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Report & Block state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate communication');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [posts, setPosts] = useState([]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const [res, postsRes] = await Promise.all([
        api.get(`/profile/student/${studentId}`),
        communityService.getPosts({ authorId: studentId }).catch(() => ({ data: { posts: [] } })),
      ]);
      setStudent(res.data);
      setPosts(postsRes.data?.posts || []);
      const offered = res.data.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
      if (offered.length > 0) {
        setSelectedSkillWanted(offered[0].skillId);
      }
    } catch (err) {
      setError(err.message || 'Unable to load student profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [studentId]);

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setSendingRequest(true);
    setFeedbackMsg(null);

    try {
      await api.post('/requests', {
        receiverId: studentId,
        skillWantedId: selectedSkillWanted,
        skillOfferedId: selectedSkillOffered || null,
        message: requestMessage,
      });

      setFeedbackMsg({ type: 'success', text: 'Skill exchange request sent!' });
      setTimeout(() => {
        setRequestModalOpen(false);
      }, 1200);
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Failed to send request.' });
    } finally {
      setSendingRequest(false);
    }
  };

  const handleBlockUser = async () => {
    if (!window.confirm(`Are you sure you want to block ${student.fullName}? You will no longer see each other's profiles or exchanges.`)) {
      return;
    }
    try {
      await api.post(`/profile/block/${studentId}`);
      alert('User has been blocked.');
      navigate('/student');
    } catch (err) {
      alert(err.message || 'Failed to block user.');
    }
  };

  const handleReportUser = async (e) => {
    e.preventDefault();
    setSubmittingReport(true);
    try {
      await api.post('/profile/report', {
        reportedUserId: studentId,
        reason: reportReason,
        details: reportDetails,
      });
      alert('Report submitted for campus moderation review.');
      setReportModalOpen(false);
    } catch (err) {
      alert(err.message || 'Failed to submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading student profile..." />;
  if (error || !student) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-slate-600 font-medium">{error || 'Student profile not found.'}</p>
        <Link to="/student/discover">
          <Button variant="secondary" className="!rounded-xl">Back to Discover</Button>
        </Link>
      </div>
    );
  }

  const isSelf = user?.id === student.id;
  const offeredSkills = student.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const wantedSkills = student.profile?.skills?.filter((s) => s.type === 'LEARN') || [];
  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      {/* Header Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {student.profile?.avatarUrl ? (
              <img
                src={student.profile.avatarUrl}
                alt={student.fullName}
                className="w-18 h-18 rounded-3xl object-cover ring-4 ring-indigo-50 shadow-lg shadow-brand-500/15 shrink-0"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className={`w-18 h-18 rounded-3xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 text-white font-extrabold text-2xl items-center justify-center shadow-lg shadow-brand-500/25 ring-4 ring-brand-50 shrink-0 ${
                student.profile?.avatarUrl ? 'hidden' : 'flex'
              }`}
            >
              {student.fullName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {student.fullName}
                </h1>
                {student.isVerified && (
                  <Badge variant="emerald" size="sm" className="gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Student
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                {student.profile?.department} • {student.profile?.year}
              </p>
            </div>
          </div>

          {!isSelf && (
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <Link to={`/student/requests/new/${studentId}`} className="flex-1 sm:flex-none">
                <Button
                  variant="primary"
                  className="w-full gap-2 !py-2.5 !rounded-xl shadow-md shadow-brand-500/20"
                >
                  <Repeat className="w-4 h-4" />
                  Send Exchange Request
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Bio */}
        {student.profile?.bio && (
          <div className="border-t border-slate-100 pt-5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">About</h4>
            <p className="text-sm text-slate-700 leading-relaxed font-normal">
              {student.profile.bio}
            </p>
          </div>
        )}

        {/* Meta details */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium text-[11px]">Karma Score</span>
            <div className="flex items-center gap-1.5 mt-1 font-bold text-slate-900 text-base">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>{student.profile?.karmaScore ? student.profile.karmaScore.toFixed(1) : '5.0'}</span>
              <span className="text-slate-400 font-normal text-xs">/ 5.0</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium text-[11px]">Completed Swaps</span>
            <p className="mt-1 font-bold text-slate-900 text-base">
              {student.profile?.totalExchanges || 0} <span className="text-slate-400 font-normal text-xs">sessions</span>
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium text-[11px]">Availability</span>
            <p className="mt-1 font-semibold text-slate-800 text-sm truncate flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-brand-600 shrink-0" />
              {student.profile?.availability || 'Flexible schedule'}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Skills Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Offered Skills */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-600" />
              Skills Offered (Can Teach)
            </h3>
            <Badge variant="indigo" size="xs">
              {offeredSkills.length} listed
            </Badge>
          </div>

          {offeredSkills.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No skills offered yet.</p>
          ) : (
            <div className="space-y-3">
              {offeredSkills.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/80 text-xs flex items-start gap-3 hover:border-brand-200 transition-colors shadow-xs"
                >
                  <SkillIcon skillName={s.name} categoryName={s.category} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm truncate">{s.name}</span>
                      <Badge variant="sky" size="xs">
                        {s.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium block mt-0.5">{s.category}</span>
                    {s.description && <p className="text-slate-600 pt-1 leading-relaxed">{s.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wanted Skills */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Star className="w-4 h-4 text-violet-600" />
              Skills Wanted (Wants to Learn)
            </h3>
            <Badge variant="violet" size="xs">
              {wantedSkills.length} listed
            </Badge>
          </div>

          {wantedSkills.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No skills listed yet.</p>
          ) : (
            <div className="space-y-3">
              {wantedSkills.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/80 text-xs flex items-start gap-3 hover:border-violet-200 transition-colors shadow-xs"
                >
                  <SkillIcon skillName={s.name} categoryName={s.category} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm truncate">{s.name}</span>
                      <Badge variant="violet" size="xs">
                        {s.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium block mt-0.5">{s.category}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Student Achievements & Campus Community Posts */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Achievements & Projects</h3>
              <p className="text-xs text-slate-400">Accomplishments, hackathon wins & milestones</p>
            </div>
          </div>
          <Badge variant="amber" size="xs">
            {posts.length} {posts.length === 1 ? 'achievement' : 'achievements'}
          </Badge>
        </div>

        {posts.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50/50 rounded-2xl border border-slate-100">
            No achievements or projects posted yet.
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
                onPostDeleted={(delId) => setPosts((prev) => prev.filter((p) => p.id !== delId))}
              />
            ))}
          </div>
        )}
      </div>

      {/* Student Reviews & Feedback */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-soft p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Peer Feedback & Reviews</h3>
        {student.recentFeedback && student.recentFeedback.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No completed exchange reviews recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {student.recentFeedback?.map((rev) => (
              <div key={rev.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{rev.authorName}</span>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <span>{rev.rating}.0</span>
                  </div>
                </div>
                {rev.comment && <p className="text-slate-600 leading-relaxed italic">"{rev.comment}"</p>}
                <span className="text-[10px] text-slate-400 block">
                  Skill taught: {rev.skillName || 'General exchange'} •{' '}
                  {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Moderation Actions (Report & Block) */}
      {!isSelf && (
        <div className="flex items-center justify-end gap-3 text-xs pt-4 border-t border-slate-200">
          <button
            onClick={() => setReportModalOpen(true)}
            className="text-slate-500 hover:text-amber-600 flex items-center gap-1 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Report Profile
          </button>
          <span className="text-slate-300">•</span>
          <button
            onClick={handleBlockUser}
            className="text-slate-500 hover:text-rose-600 flex items-center gap-1 transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Block Student
          </button>
        </div>
      )}

      {/* Exchange Request Modal */}
      <Modal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={`Request Exchange with ${student.fullName}`}
      >
        <form onSubmit={handleSendRequest} className="space-y-4">
          {feedbackMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedbackMsg.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Skill You Want to Learn *
            </label>
            <select
              value={selectedSkillWanted}
              onChange={(e) => setSelectedSkillWanted(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white"
              required
            >
              {offeredSkills.map((s) => (
                <option key={s.skillId} value={s.skillId}>
                  {s.name} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Skill You Can Offer (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white"
            >
              <option value="">-- No specific skill offered --</option>
              {myTeaches.map((s) => (
                <option key={s.skillId} value={s.skillId}>
                  {s.skill?.name || 'Skill'} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <Textarea
            id="reqMsg"
            label="Introductory Message"
            rows={3}
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            placeholder="Share why you'd like to learn this skill together..."
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRequestModalOpen(false)}
              disabled={sendingRequest}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={sendingRequest} className="!rounded-xl">
              Send Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title={`Report ${student.fullName}`}
      >
        <form onSubmit={handleReportUser} className="space-y-4">
          <Select
            id="reportReason"
            label="Reason for Report"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            options={[
              { value: 'Inappropriate communication', label: 'Inappropriate communication' },
              { value: 'Misleading skill claims', label: 'Misleading skill claims' },
              { value: 'Spam or unsolicited promotion', label: 'Spam or unsolicited promotion' },
              { value: 'Harassment or safety concern', label: 'Harassment or safety concern' },
              { value: 'Other campus honor code violation', label: 'Other violation' },
            ]}
          />

          <Textarea
            id="reportDetails"
            label="Details (Confidential to Campus Administrators)"
            rows={4}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Provide context to help campus moderators investigate..."
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReportModalOpen(false)}
              disabled={submittingReport}
              className="!rounded-xl"
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" type="submit" loading={submittingReport} className="!rounded-xl">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
