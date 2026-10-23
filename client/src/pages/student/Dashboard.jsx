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
import { AnimatedList } from '../../components/ui/AnimatedList.jsx';
import { StarBorder } from '../../components/ui/StarBorder.jsx';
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
    return <LoadingSpinner fullPage message="Loading your campus command center..." />;
  }

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const myLearns = user?.profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  return (
    <div className="space-y-8 pb-12 text-neutral-900 animate-fade-in">
      {/* Verification Notice banner if pending */}
      {!user?.isVerified && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-950 flex items-start gap-3.5 shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/25 text-amber-900 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <h4 className="font-bold text-amber-950 text-sm">Account Pending Campus Verification</h4>
            <p className="text-amber-900/90 mt-0.5 leading-relaxed">
              Your college profile has been submitted for institutional verification. You can browse skills and manage your profile in the meantime. Full barter exchange will unlock upon approval.
            </p>
          </div>
        </motion.div>
      )}

      {/* Executive Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-black/[0.08]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 font-display">
              Campus Skill Hub
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#dedad1] text-neutral-900 border border-black/10 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Apex Network Live
            </span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-600 mt-1">
            Browse peer skills, coordinate learning sessions, and track exchange requests.
          </p>
        </div>

        {/* Global Quick Search & Action */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills (React, Python...)"
              className="w-full pl-9 pr-4 py-2 bg-[#dedad1]/80 border border-black/10 rounded-full text-xs text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-[#ebe8e2] focus:border-black/30 transition-all shadow-2xs"
            />
          </form>
          <Link
            to="/student/requests/new"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>New Request</span>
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
          className="rounded-[24px] sm:rounded-[28px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 flex items-center gap-4 cursor-default group hover:bg-[#dedad1] transition-all"
        >
          <div className="w-11 h-11 rounded-2xl bg-black text-white flex items-center justify-center shrink-0 shadow-xs">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-950 font-display tracking-tight">{user?.profile?.totalExchanges || 0}</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">Exchanges</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.04 }}
          className="rounded-[24px] sm:rounded-[28px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 flex items-center gap-4 cursor-default group hover:bg-[#dedad1] transition-all"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-900 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-2xs">
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-950 font-display tracking-tight">
              {user?.profile?.karmaScore ? Number(user.profile.karmaScore).toFixed(1) : '5.0'}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">Karma Score</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.08 }}
          className="rounded-[24px] sm:rounded-[28px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 flex items-center gap-4 cursor-default group hover:bg-[#dedad1] transition-all"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#ebe8e2] text-neutral-900 border border-black/10 flex items-center justify-center shrink-0 shadow-2xs">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-950 font-display tracking-tight">{pendingIncoming.length}</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">Pending Inquiries</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.12 }}
          className="rounded-[24px] sm:rounded-[28px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 flex items-center gap-4 cursor-default group hover:bg-[#dedad1] transition-all"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#ebe8e2] text-neutral-900 border border-black/10 flex items-center justify-center shrink-0 shadow-2xs">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-neutral-950 font-display tracking-tight">{myTeaches.length}</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">Skills Offered</p>
          </div>
        </motion.div>
      </div>

      {/* AI Recommendations Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-black text-white flex items-center justify-center shadow-xs">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-950 font-display">
                AI Peer Recommendations
              </h2>
              <p className="text-xs text-neutral-600">
                Ranked by complementary skill compatibility, semantic relevance & reputation
              </p>
            </div>
          </div>
          <Link
            to="/student/discover?tab=ai"
            className="text-xs font-semibold text-neutral-800 hover:text-black flex items-center gap-1 group underline underline-offset-4"
          >
            Explore All AI Matches <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Inline Goal Customization & Quick Filter Pills */}
        <div className="rounded-[24px] sm:rounded-[28px] p-5 bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md space-y-3.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3 pointer-events-none" />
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
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-black/10 text-xs text-neutral-900 bg-[#ebe8e2] placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black/15 focus:border-black/30 transition-all shadow-2xs"
              />
            </div>
            <button
              type="button"
              onClick={() => handleUpdateRecGoal(recGoal)}
              disabled={loadingRecs}
              className="px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {loadingRecs ? 'Matching...' : 'Update Matches'}
            </button>
          </div>

          {myLearns.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-0.5 text-xs">
              <span className="text-[11px] font-semibold text-neutral-600 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-600" /> Your Goals:
              </span>
              {myLearns.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleUpdateRecGoal(s.skill.name)}
                  className={`text-[11px] px-3 py-1 rounded-full border transition-all cursor-pointer ${
                    recGoal === s.skill.name
                      ? 'bg-black text-white border-black font-semibold shadow-xs'
                      : 'bg-[#ebe8e2] border-black/10 text-neutral-700 hover:text-black hover:border-black/30'
                  }`}
                >
                  {s.skill.name}
                </button>
              ))}
              {recGoal && (
                <button
                  type="button"
                  onClick={() => handleUpdateRecGoal('')}
                  className="text-[11px] text-neutral-500 hover:text-black underline ml-1 cursor-pointer"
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
            onAction={() => navigate('/student/profile/edit')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <motion.div
                key={rec.student.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between p-5 sm:p-6 space-y-4 rounded-[28px] sm:rounded-[32px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md hover:border-black/20 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {rec.student.avatarUrl ? (
                        <img
                          src={rec.student.avatarUrl}
                          alt={rec.student.fullName}
                          className="w-11 h-11 rounded-full object-cover ring-1 ring-black/10 shadow-xs shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-11 h-11 rounded-full bg-black text-white font-bold items-center justify-center shadow-xs shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <Link
                          to={`/student/profile/${rec.student.id}`}
                          className="text-sm font-bold text-neutral-950 hover:underline transition-colors"
                        >
                          {rec.student.fullName}
                        </Link>
                        <p className="text-xs text-neutral-600">
                          {rec.student.department} • Year {rec.student.year || '1'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-950 border border-amber-500/30">
                        ★ {rec.student.karmaScore?.toFixed(1) || '5.0'}
                      </span>
                      {rec.matchPercentage && (
                        <span className="text-[10px] font-bold text-white bg-black px-2.5 py-0.5 rounded-full shadow-2xs">
                          {rec.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explainable AI match reason */}
                  <div className="mt-3.5 p-3.5 rounded-2xl bg-[#ebe8e2] border border-black/[0.06] text-xs text-neutral-800 leading-relaxed font-medium flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-neutral-600 shrink-0 mt-0.5" />
                    <span>{rec.matchReason}</span>
                  </div>

                  {/* Reciprocal swap badge */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-950">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  <div className="mt-3.5 space-y-2.5 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {rec.student.offeredSkills?.map((s) => (
                          <div
                            key={s.id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border ${
                              s.name === rec.bestMatchedSkill?.name
                                ? 'bg-black text-white border-black shadow-xs'
                                : 'bg-[#ebe8e2] border-black/10 text-neutral-800'
                            }`}
                          >
                            <SkillIcon skillName={s.name} size="xs" showContainer={false} />
                            <span>{s.name}</span>
                            <span className="text-[10px] opacity-70 font-normal">({s.proficiency?.slice(0, 3)})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {rec.student.wantedSkills && rec.student.wantedSkills.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                          Wants to Learn
                        </span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {rec.student.wantedSkills.map((s) => (
                            <span key={s.id} className="border border-black/10 bg-[#ebe8e2]/70 text-neutral-700 px-2.5 py-0.5 rounded-full text-xs font-medium">
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-black/[0.08] flex items-center justify-between">
                  <span className="text-[11px] text-neutral-600 truncate max-w-[140px]">
                    {rec.student.availability || 'Flexible schedule'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenRequestModal(rec.student, rec.bestMatchedSkill)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs cursor-pointer"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Request Swap</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Two Column Section: Pending Incoming & Recent Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Requests */}
        <div className="rounded-[28px] sm:rounded-[32px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.08]">
            <h3 className="text-base font-bold text-neutral-950 font-display flex items-center gap-2">
              <Inbox className="w-4 h-4 text-neutral-800" />
              Incoming Exchange Requests
            </h3>
            <Link
              to="/student/requests/incoming"
              className="text-xs font-semibold text-neutral-700 hover:text-black underline underline-offset-4"
            >
              View All ({incomingRequests.length})
            </Link>
          </div>

          {pendingIncoming.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              No pending requests at the moment.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingIncoming.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  onClick={() => navigate('/student/requests/incoming')}
                  className="p-3.5 rounded-2xl border border-black/[0.06] hover:border-black/20 bg-[#ebe8e2] cursor-pointer transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      {req.sender?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-bold text-neutral-950 group-hover:underline">
                        {req.sender?.fullName || 'Student Peer'}
                      </p>
                      <p className="text-neutral-600 text-[11px]">
                        Wants to learn <span className="font-semibold text-neutral-900">{req.skillWanted?.name}</span>
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-black text-white shadow-2xs">
                    Review
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Conversations */}
        <div className="rounded-[28px] sm:rounded-[32px] bg-[#dedad1]/85 border border-black/[0.08] shadow-sm backdrop-blur-md p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.08]">
            <h3 className="text-base font-bold text-neutral-950 font-display flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-neutral-800" />
              Active Chat Sessions
            </h3>
            <Link
              to="/student/messages"
              className="text-xs font-semibold text-neutral-700 hover:text-black underline underline-offset-4"
            >
              All Messages ({conversations.length})
            </Link>
          </div>

          {conversations.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              No active conversations. Accept an exchange request to start chatting!
            </div>
          ) : (
            <div className="space-y-2.5">
              {conversations.slice(0, 3).map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => navigate(`/student/messages?conv=${conv.id}`)}
                  className="p-3.5 rounded-2xl border border-black/[0.06] hover:border-black/20 bg-[#ebe8e2] cursor-pointer transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-3">
                    {conv.peer?.avatarUrl ? (
                      <img
                        src={conv.peer.avatarUrl}
                        alt={conv.peer?.fullName || 'Peer avatar'}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-black/10 shrink-0"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className={`w-9 h-9 rounded-full bg-black text-white font-bold items-center justify-center shrink-0 ${conv.peer?.avatarUrl ? 'hidden' : 'flex'}`}>
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-bold text-neutral-950 group-hover:underline">
                        {conv.peer?.fullName}
                      </p>
                      <p className="text-neutral-600 truncate max-w-xs text-[11px]">
                        {conv.lastMessage?.content || `Swapping ${conv.skillWanted?.name}`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-0.5 group-hover:text-black transition-all" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Campus Achievements Section */}
      <div className="bg-[#dedad1]/85 rounded-[28px] sm:rounded-[36px] border border-black/[0.08] shadow-sm backdrop-blur-md p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-900 border border-amber-500/30 flex items-center justify-center shadow-2xs">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-950 tracking-tight flex items-center gap-2 font-display">
                Recent Student Achievements
                <span className="text-[11px] font-semibold text-neutral-800 bg-[#ebe8e2] border border-black/10 px-2.5 py-0.5 rounded-full">
                  Campus Wall
                </span>
              </h3>
              <p className="text-xs text-neutral-600">Inspiring projects, certifications & hackathon victories</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreatePostOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Share Your Achievement</span>
            </button>
            <Link
              to="/student/community"
              className="px-4 py-2 rounded-full border border-black/15 text-xs font-semibold text-neutral-800 hover:bg-black/5 transition-colors flex items-center gap-1 bg-[#ebe8e2]"
            >
              <span>Explore All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {recentPosts.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500">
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
                  className="rounded-2xl border border-black/[0.06] hover:border-black/20 bg-[#ebe8e2] p-4.5 transition-all shadow-2xs cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-2.5">
                    {/* Author & Category */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {post.author?.profile?.avatarUrl ? (
                          <img
                            src={post.author.profile.avatarUrl}
                            alt=""
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-black/10"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-black text-white font-bold text-[10px] flex items-center justify-center">
                            {post.author?.fullName?.charAt(0) || 'U'}
                          </div>
                        )}
                        <span className="text-xs font-bold text-neutral-950 truncate max-w-[110px]">
                          {post.author?.fullName || 'Peer'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-black/10 bg-[#dedad1] text-neutral-800">
                        <CatIcon className="w-3 h-3" />
                        {cat.label}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="text-xs font-bold text-neutral-950 line-clamp-2 group-hover:underline transition-colors leading-snug">
                      {post.title}
                    </h4>

                    {/* Description preview */}
                    <p className="text-[11px] text-neutral-600 line-clamp-2 leading-relaxed">
                      {post.description}
                    </p>

                    {/* Skill tags */}
                    {post.skills && post.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {post.skills.slice(0, 2).map((s) => (
                          <span
                            key={s.id || s.skillId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#dedad1] border border-black/10 text-[10px] font-medium text-neutral-800"
                          >
                            <SkillIcon skillName={s.skill?.name || 'Skill'} className="w-3 h-3 text-neutral-700" />
                            {s.skill?.name || 'Skill'}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Likes and Comments */}
                  <div className="pt-3 mt-3 border-t border-black/[0.08] flex items-center justify-between text-[11px] text-neutral-500">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500/20" />
                        {post.likesCount || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-neutral-500" />
                        {post.commentsCount || 0}
                      </span>
                    </div>
                    <span className="text-neutral-900 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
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
              className={`p-3.5 rounded-2xl text-xs font-semibold ${
                requestFeedback.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-950 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-950 border border-rose-500/30'
              }`}
            >
              {requestFeedback.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Skill You Want to Learn from {selectedPeer?.fullName?.split(' ')[0]} *
            </label>
            <select
              value={selectedSkillWanted}
              onChange={(e) => setSelectedSkillWanted(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm text-neutral-900 bg-[#ebe8e2] focus:outline-none focus:ring-2 focus:ring-black/15 shadow-2xs"
              required
            >
              {selectedPeer?.offeredSkills?.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id} className="bg-[#ebe8e2] text-neutral-900">
                  {s.name} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Skill You Offer in Return (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm text-neutral-900 bg-[#ebe8e2] focus:outline-none focus:ring-2 focus:ring-black/15 shadow-2xs"
            >
              <option value="" className="bg-[#ebe8e2] text-neutral-500">-- No specific skill offered --</option>
              {myTeaches.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id} className="bg-[#ebe8e2] text-neutral-900">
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
            <button
              type="button"
              onClick={() => setRequestModalOpen(false)}
              disabled={sendingRequest}
              className="px-4 py-2 rounded-full border border-black/15 text-neutral-800 hover:bg-black/5 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingRequest}
              className="px-5 py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              {sendingRequest ? 'Sending...' : 'Send Exchange Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Dashboard;
