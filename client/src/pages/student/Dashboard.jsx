import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Search,
  Brain,
  Repeat,
  MessageSquare,
  ArrowRight,
  TrendingUp,
  Inbox,
  Send,
  Star,
  BookOpen,
  Calendar,
  CheckCircle,
  Zap,
  CheckCircle2,
  SlidersHorizontal,
  ChevronRight,
  ShieldAlert,
  Trophy,
  Heart,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Button } from '../../components/common/Button.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Card } from '../../components/common/Card.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Textarea, Select } from '../../components/common/Input.jsx';
import { LightswindGlowCard } from '../../components/ui/LightswindGlowCard.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';
import { CreatePostModal, ACHIEVEMENT_CATEGORIES } from '../../components/community/CreatePostModal.jsx';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [recGoal, setRecGoal] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Request modal state
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [selectedSkillWanted, setSelectedSkillWanted] = useState('');
  const [selectedSkillOffered, setSelectedSkillOffered] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [recRes, incRes, convRes, catRes, postsRes] = await Promise.all([
        api.get('/skills/recommendations?limit=4'),
        api.get('/requests/incoming'),
        api.get('/chat/conversations'),
        api.get('/skills/categories'),
        api.get('/posts?limit=3&sort=latest').catch(() => ({ data: { posts: [] } })),
      ]);

      setRecommendations(recRes.data || []);
      setIncomingRequests(incRes.data || []);
      setConversations(convRes.data || []);
      setCategories(catRes.data || []);
      setRecentPosts(postsRes.data?.posts || []);
    } catch (err) {
      console.error('[Dashboard Error]:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/student/discover?q=${encodeURIComponent(searchQuery.trim())}&tab=ai`);
    }
  };

  const handleUpdateRecGoal = async (goal) => {
    setRecGoal(goal);
    try {
      setLoadingRecs(true);
      const res = await api.get(`/skills/recommendations?q=${encodeURIComponent(goal)}&limit=4`);
      setRecommendations(res.data || []);
    } catch (err) {
      console.error('[Rec Goal Error]:', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleOpenRequestModal = (peer, bestSkill) => {
    setSelectedPeer(peer);
    if (bestSkill) {
      setSelectedSkillWanted(bestSkill.skillId || bestSkill.id);
    } else if (peer.offeredSkills && peer.offeredSkills.length > 0) {
      setSelectedSkillWanted(peer.offeredSkills[0].skillId);
    }

    const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
    if (myTeaches.length > 0) {
      setSelectedSkillOffered(myTeaches[0].skillId);
    }
    setRequestMessage(`Hi ${peer.fullName.split(' ')[0]}! I would love to connect for a campus skill exchange.`);
    setRequestFeedback(null);
    setRequestModalOpen(true);
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!selectedPeer || !selectedSkillWanted) return;
    setSendingRequest(true);
    setRequestFeedback(null);

    try {
      await api.post('/requests', {
        receiverId: selectedPeer.id,
        skillWantedId: selectedSkillWanted,
        skillOfferedId: selectedSkillOffered || null,
        message: requestMessage,
      });

      setRequestFeedback({ type: 'success', text: 'Exchange request sent successfully!' });
      setTimeout(() => {
        setRequestModalOpen(false);
        loadDashboardData();
      }, 1200);
    } catch (err) {
      setRequestFeedback({ type: 'error', text: err.message || 'Failed to send request.' });
    } finally {
      setSendingRequest(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage message="Loading your campus dashboard..." />;
  }

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const myLearns = user?.profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  return (
    <div className="space-y-8 pb-12">
      {/* Verification Notice banner if pending */}
      {!user?.isVerified && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 flex items-start gap-3.5 shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <h4 className="font-bold text-amber-950 text-sm">Account Pending Verification</h4>
            <p className="text-amber-900/80 mt-0.5 leading-relaxed">
              Your college profile has been submitted for institutional verification. You can browse skills and manage your profile in the meantime. Full exchange features will unlock upon approval.
            </p>
          </div>
        </motion.div>
      )}

      {/* Executive Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/70">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Campus Skill Hub
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Apex Network Active
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse peer skills, coordinate learning sessions, and track exchange requests.
          </p>
        </div>

        {/* Global Quick Search & Action */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills (React, Python...)"
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
            />
          </form>
          <Link to="/student/requests/new">
            <Button variant="primary" size="sm" className="gap-1.5 !rounded-xl text-xs whitespace-nowrap shadow-xs">
              <Send className="w-3.5 h-3.5" />
              New Request
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Stats Grid with Spring Pop Animation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-4.5 flex items-center gap-3.5 cursor-default"
        >
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 border border-brand-100">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">{user?.profile?.totalExchanges || 0}</p>
            <p className="text-xs text-slate-500 font-medium">Exchanges</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.04 }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-4.5 flex items-center gap-3.5 cursor-default"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <Star className="w-5 h-5 fill-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">
              {user?.profile?.karmaScore ? Number(user.profile.karmaScore).toFixed(1) : '5.0'}
            </p>
            <p className="text-xs text-slate-500 font-medium">Karma Score</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.08 }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-4.5 flex items-center gap-3.5 cursor-default"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">{pendingIncoming.length}</p>
            <p className="text-xs text-slate-500 font-medium">Pending Inquiries</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.12 }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-4.5 flex items-center gap-3.5 cursor-default"
        >
          <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0 border border-violet-100">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">{myTeaches.length}</p>
            <p className="text-xs text-slate-500 font-medium">Skills Offered</p>
          </div>
        </motion.div>
      </div>

      {/* AI Recommendations Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-brand-500/20">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                AI Peer Recommendations
              </h2>
              <p className="text-xs text-slate-500">
                Ranked by complementary skill compatibility, semantic relevance & reputation
              </p>
            </div>
          </div>
          <Link
            to="/student/discover?tab=ai"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 group"
          >
            Explore All AI Matches <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Inline Goal Customization & Quick Filter Pills */}
        <div className="rounded-2xl p-4 bg-gradient-to-r from-slate-50 via-white to-violet-50/50 border border-violet-100/70 shadow-soft space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-violet-500 absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                value={recGoal}
                onChange={(e) => setRecGoal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleUpdateRecGoal(recGoal);
                  }
                }}
                placeholder="Target a specific learning goal (e.g. Flutter mobile, React frontend, Machine Learning)..."
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUpdateRecGoal(recGoal)}
              loading={loadingRecs}
              className="text-xs font-medium !rounded-xl !py-2"
            >
              Update Matches
            </Button>
          </div>

          {myLearns.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500" /> Your Goals:
              </span>
              {myLearns.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleUpdateRecGoal(s.skill.name)}
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all ${
                    recGoal === s.skill.name
                      ? 'bg-violet-600 text-white border-violet-600 font-semibold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-violet-300 hover:text-violet-700'
                  }`}
                >
                  {s.skill.name}
                </button>
              ))}
              {recGoal && (
                <button
                  type="button"
                  onClick={() => handleUpdateRecGoal('')}
                  className="text-[11px] text-slate-400 hover:text-slate-600 underline ml-1"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        {loadingRecs ? (
          <LoadingSpinner message="Finding semantic peer matches on campus..." />
        ) : recommendations.length === 0 ? (
          <EmptyState
            icon={Brain}
            title="No peer recommendations yet"
            description="Add skills you want to learn to your profile so our AI vectorizer can recommend relevant campus peers."
            actionLabel="Update My Skills"
            onAction={() => navigate('/student/profile')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <LightswindGlowCard
                key={rec.student.id}
                spotlightColor="rgba(99, 102, 241, 0.12)"
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white border border-slate-200/80 shadow-soft"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {rec.student.avatarUrl ? (
                        <img
                          src={rec.student.avatarUrl}
                          alt={rec.student.fullName}
                          className="w-11 h-11 rounded-2xl object-cover ring-2 ring-indigo-500/20 shadow-xs shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-bold items-center justify-center shadow-md shadow-brand-500/20 shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <Link
                          to={`/student/profile/${rec.student.id}`}
                          className="text-sm font-bold text-slate-900 hover:text-brand-600 transition-colors"
                        >
                          {rec.student.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {rec.student.department} • {rec.student.year}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="emerald" size="xs">
                        ★ {rec.student.karmaScore?.toFixed(1) || '5.0'}
                      </Badge>
                      {rec.matchPercentage && (
                        <span className="text-[10px] font-bold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full border border-violet-200">
                          {rec.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explainable AI match reason */}
                  <div className="mt-3.5 p-3 rounded-xl bg-violet-50/70 border border-violet-100 text-xs text-violet-900 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{rec.matchReason}</span>
                  </div>

                  {/* Reciprocal swap badge */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {rec.student.offeredSkills?.map((s) => (
                          <div
                            key={s.id}
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border ${
                              s.name === rec.bestMatchedSkill?.name
                                ? 'bg-brand-50 border-brand-200 text-brand-900'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <SkillIcon skillName={s.name} size="xs" showContainer={false} />
                            <span>{s.name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({s.proficiency?.slice(0, 3)})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {rec.student.wantedSkills && rec.student.wantedSkills.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Wants to Learn
                        </span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {rec.student.wantedSkills.map((s) => (
                            <Badge key={s.id} variant="violet" size="xs">
                              {s.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                    {rec.student.availability || 'Flexible schedule'}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRequestModal(rec.student, rec.bestMatchedSkill)}
                    className="gap-1.5 !rounded-xl"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Request Swap
                  </Button>
                </div>
              </LightswindGlowCard>
            ))}
          </div>
        )}
      </div>

      {/* Two Column Section: Pending Incoming & Recent Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Requests */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Inbox className="w-4 h-4 text-brand-600" />
              Incoming Exchange Requests
            </h3>
            <Link
              to="/student/requests/incoming"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View All ({incomingRequests.length})
            </Link>
          </div>

          {pendingIncoming.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No pending requests at the moment.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingIncoming.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{req.sender?.fullName}</p>
                    <p className="text-slate-500 mt-0.5">
                      Wants to learn <span className="font-semibold text-brand-600">{req.skillWanted?.name}</span>
                    </p>
                  </div>
                  <Link to="/student/requests/incoming">
                    <Button variant="outline" size="sm" className="!rounded-xl text-xs">
                      Review
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Conversations */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              Active Chat Sessions
            </h3>
            <Link
              to="/student/messages"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              All Messages ({conversations.length})
            </Link>
          </div>

          {conversations.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No active conversations. Accept an exchange request to start chatting!
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.slice(0, 3).map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => navigate(`/student/messages?conv=${conv.id}`)}
                  className="p-3.5 rounded-xl border border-slate-100 hover:border-brand-200 bg-slate-50/40 hover:bg-brand-50/30 cursor-pointer transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-3">
                    {conv.peer?.avatarUrl ? (
                      <img
                        src={conv.peer.avatarUrl}
                        alt={conv.peer?.fullName || 'Peer avatar'}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-indigo-500/20 shrink-0"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className={`w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold items-center justify-center shrink-0 ${conv.peer?.avatarUrl ? 'hidden' : 'flex'}`}>
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 group-hover:text-brand-600 transition-colors">
                        {conv.peer?.fullName}
                      </p>
                      <p className="text-slate-500 truncate max-w-xs">
                        {conv.lastMessage?.content || `Swapping ${conv.skillWanted?.name}`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-brand-600 transition-all" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Campus Achievements Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Recent Student Achievements
                <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-full">
                  Campus Wall
                </span>
              </h3>
              <p className="text-xs text-slate-500">Inspiring projects, certifications & hackathon victories</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setIsCreatePostOpen(true)}
              className="gap-1.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white rounded-xl shadow-xs text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Share Your Achievement</span>
            </Button>
            <Link
              to="/student/community"
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-brand-600 hover:border-brand-200 transition-colors flex items-center gap-1"
            >
              <span>Explore All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {recentPosts.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No achievements posted yet today. Be the first to share your learning milestone!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {recentPosts.map((post, idx) => {
              const cat = ACHIEVEMENT_CATEGORIES.find((c) => c.value === post.category) || ACHIEVEMENT_CATEGORIES[0];
              const CatIcon = cat.icon;
              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25, delay: idx * 0.05 }}
                  onClick={() => navigate('/student/community')}
                  className="rounded-2xl border border-slate-200/80 hover:border-brand-300 bg-slate-50/50 hover:bg-white p-4.5 transition-all shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-2.5">
                    {/* Author & Category */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {post.author?.profile?.avatarUrl ? (
                          <img
                            src={post.author.profile.avatarUrl}
                            alt=""
                            className="w-7 h-7 rounded-xl object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">
                            {post.author?.fullName?.charAt(0) || 'U'}
                          </div>
                        )}
                        <span className="text-xs font-bold text-slate-800 truncate max-w-[110px]">
                          {post.author?.fullName || 'Peer'}
                        </span>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${cat.color}`}>
                        <CatIcon className="w-3 h-3" />
                        {cat.label}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-brand-600 transition-colors leading-snug">
                      {post.title}
                    </h4>

                    {/* Description preview */}
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {post.description}
                    </p>

                    {/* Skill tags */}
                    {post.skills && post.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {post.skills.slice(0, 2).map((s) => (
                          <span
                            key={s.id || s.skillId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10px] font-medium text-slate-600 shadow-2xs"
                          >
                            <SkillIcon skillName={s.skill?.name || 'Skill'} className="w-3 h-3 text-slate-500" />
                            {s.skill?.name || 'Skill'}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Likes and Comments */}
                  <div className="pt-3 mt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500/20" />
                        {post.likesCount || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-slate-400" />
                        {post.commentsCount || 0}
                      </span>
                    </div>
                    <span className="text-brand-600 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                      Read story <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Achievement Post Modal */}
      <CreatePostModal
        isOpen={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
        onPostCreated={(newPost) => setRecentPosts((prev) => [newPost, ...prev.slice(0, 2)])}
        authorProfile={user}
      />

      {/* Exchange Request Modal */}
      <Modal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={`Request Skill Exchange with ${selectedPeer?.fullName || 'Peer'}`}
      >
        <form onSubmit={handleSendRequest} className="space-y-4">
          {requestFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-medium ${
                requestFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {requestFeedback.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Skill You Want to Learn from {selectedPeer?.fullName?.split(' ')[0]} *
            </label>
            <select
              value={selectedSkillWanted}
              onChange={(e) => setSelectedSkillWanted(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              required
            >
              {selectedPeer?.offeredSkills?.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id}>
                  {s.name} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Skill You Offer in Return (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">-- No specific skill offered --</option>
              {myTeaches.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id}>
                  {s.skill?.name || s.name || 'Skill'} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <Textarea
            id="message"
            label="Introduction Message"
            rows={3}
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            placeholder="Tell them what you'd like to work on together..."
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
              Send Exchange Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
