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
    return <LoadingSpinner fullPage message="Loading your campus command center..." />;
  }

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'PENDING');
  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const myLearns = user?.profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  return (
    <div className="space-y-8 pb-12 text-slate-900 dark:text-slate-100 animate-fade-in">
      {/* Verification Notice banner if pending */}
      {!user?.isVerified && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200 flex items-start gap-3.5 shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <h4 className="font-bold text-amber-800 dark:text-amber-300 text-sm">Account Pending Campus Verification</h4>
            <p className="text-amber-700/90 dark:text-amber-200/80 mt-0.5 leading-relaxed">
              Your college profile has been submitted for institutional verification. You can browse skills and manage your profile in the meantime. Full barter exchange will unlock upon approval.
            </p>
          </div>
        </motion.div>
      )}

      {/* Executive Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-display">
              Campus Skill Hub
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/15 text-brand-600 dark:text-brand-300 border border-brand-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              Apex Network Live
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse peer skills, coordinate learning sessions, and track exchange requests.
          </p>
        </div>

        {/* Global Quick Search & Action */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills (React, Python...)"
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all"
            />
          </form>
          <Link to="/student/requests/new">
            <Button variant="primary" size="sm" className="gap-1.5 !rounded-xl text-xs whitespace-nowrap shadow-lg shadow-brand-500/20 font-semibold">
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
          className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-4.5 flex items-center gap-3.5 cursor-default group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 border border-brand-500/25">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{user?.profile?.totalExchanges || 0}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Exchanges</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.04 }}
          className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-4.5 flex items-center gap-3.5 cursor-default group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/25">
            <Star className="w-5 h-5 fill-emerald-500 dark:fill-emerald-400 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {user?.profile?.karmaScore ? Number(user.profile.karmaScore).toFixed(1) : '5.0'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Karma Score</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.08 }}
          className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-4.5 flex items-center gap-3.5 cursor-default group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/25">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{pendingIncoming.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Pending Inquiries</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.025, y: -2 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.12 }}
          className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-4.5 flex items-center gap-3.5 cursor-default group hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 border border-violet-500/25">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{myTeaches.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Skills Offered</p>
          </div>
        </motion.div>
      </div>

      {/* AI Recommendations Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-brand-500/25 border border-brand-400/30">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                AI Peer Recommendations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ranked by complementary skill compatibility, semantic relevance & reputation
              </p>
            </div>
          </div>
          <Link
            to="/student/discover?tab=ai"
            className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 group"
          >
            Explore All AI Matches <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Inline Goal Customization & Quick Filter Pills */}
        <div className="rounded-2xl p-4 bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-glass backdrop-blur-xl space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-violet-500 dark:text-violet-400 absolute left-3.5 top-3 pointer-events-none" />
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
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#080d1a] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition-all"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUpdateRecGoal(recGoal)}
              loading={loadingRecs}
              className="text-xs font-medium !rounded-xl !py-2 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              Update Matches
            </Button>
          </div>

          {myLearns.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500 dark:text-amber-400" /> Your Goals:
              </span>
              {myLearns.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleUpdateRecGoal(s.skill.name)}
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all ${
                    recGoal === s.skill.name
                      ? 'bg-violet-600 text-white border-violet-500 font-semibold shadow-xs'
                      : 'bg-slate-100 dark:bg-[#080d1a] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-violet-500/40 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.skill.name}
                </button>
              ))}
              {recGoal && (
                <button
                  type="button"
                  onClick={() => handleUpdateRecGoal('')}
                  className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline ml-1"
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
              <LightswindGlowCard
                key={rec.student.id}
                spotlightColor="rgba(99, 102, 241, 0.15)"
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {rec.student.avatarUrl ? (
                        <img
                          src={rec.student.avatarUrl}
                          alt={rec.student.fullName}
                          className="w-11 h-11 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-800 shadow-md shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold items-center justify-center shadow-md shadow-brand-500/20 shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <Link
                          to={`/student/profile/${rec.student.id}`}
                          className="text-sm font-bold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                        >
                          {rec.student.fullName}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rec.student.department} • Year {rec.student.year || '1'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="emerald" size="xs" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        ★ {rec.student.karmaScore?.toFixed(1) || '5.0'}
                      </Badge>
                      {rec.matchPercentage && (
                        <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 bg-violet-500/15 px-2 py-0.5 rounded-full border border-violet-500/30">
                          {rec.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explainable AI match reason */}
                  <div className="mt-3.5 p-3 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-800 dark:text-violet-200 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{rec.matchReason}</span>
                  </div>

                  {/* Reciprocal swap badge */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {rec.student.offeredSkills?.map((s) => (
                          <div
                            key={s.id}
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border ${
                              s.name === rec.bestMatchedSkill?.name
                                ? 'bg-brand-500/15 border-brand-500/30 text-brand-700 dark:text-brand-300'
                                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <SkillIcon skillName={s.name} size="xs" showContainer={false} />
                            <span>{s.name}</span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">({s.proficiency?.slice(0, 3)})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {rec.student.wantedSkills && rec.student.wantedSkills.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                          Wants to Learn
                        </span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {rec.student.wantedSkills.map((s) => (
                            <Badge key={s.id} variant="violet" size="xs" className="border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">
                              {s.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 truncate max-w-[140px]">
                    {rec.student.availability || 'Flexible schedule'}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRequestModal(rec.student, rec.bestMatchedSkill)}
                    className="gap-1.5 !rounded-xl shadow-md shadow-brand-500/20"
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
        <div className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Inbox className="w-4 h-4 text-brand-500 dark:text-brand-400" />
              Incoming Exchange Requests
            </h3>
            <Link
              to="/student/requests/incoming"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
            >
              View All ({incomingRequests.length})
            </Link>
          </div>

          {pendingIncoming.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              No pending requests at the moment.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingIncoming.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080d1a] hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{req.sender?.fullName}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Wants to learn <span className="font-semibold text-brand-600 dark:text-brand-400">{req.skillWanted?.name}</span>
                    </p>
                  </div>
                  <Link to="/student/requests/incoming">
                    <Button variant="outline" size="sm" className="!rounded-xl text-xs border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
                      Review
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Conversations */}
        <div className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
              Active Chat Sessions
            </h3>
            <Link
              to="/student/messages"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
            >
              All Messages ({conversations.length})
            </Link>
          </div>

          {conversations.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              No active conversations. Accept an exchange request to start chatting!
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.slice(0, 3).map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => navigate(`/student/messages?conv=${conv.id}`)}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 bg-slate-50/70 dark:bg-[#080d1a] cursor-pointer transition-all flex items-center justify-between text-xs group"
                >
                  <div className="flex items-center gap-3">
                    {conv.peer?.avatarUrl ? (
                      <img
                        src={conv.peer.avatarUrl}
                        alt={conv.peer?.fullName || 'Peer avatar'}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-800 shrink-0"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className={`w-8 h-8 rounded-full bg-brand-500/15 dark:bg-brand-500/20 text-brand-600 dark:text-brand-300 font-bold items-center justify-center shrink-0 border border-brand-500/30 ${conv.peer?.avatarUrl ? 'hidden' : 'flex'}`}>
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {conv.peer?.fullName}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 truncate max-w-xs">
                        {conv.lastMessage?.content || `Swapping ${conv.skillWanted?.name}`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-all" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Campus Achievements Section */}
      <div className="bg-white dark:bg-[#0c1222]/90 rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Recent Student Achievements
                <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300 bg-brand-500/15 border border-brand-500/30 px-2 py-0.5 rounded-full">
                  Campus Wall
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Inspiring projects, certifications & hackathon victories</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setIsCreatePostOpen(true)}
              className="gap-1.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white rounded-xl shadow-md shadow-brand-500/20 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Share Your Achievement</span>
            </Button>
            <Link
              to="/student/community"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex items-center gap-1 bg-slate-100 dark:bg-[#080d1a]"
            >
              <span>Explore All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {recentPosts.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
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
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 bg-slate-50/80 dark:bg-[#080d1a] p-4.5 transition-all shadow-xs dark:shadow-glass cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-2.5">
                    {/* Author & Category */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {post.author?.profile?.avatarUrl ? (
                          <img
                            src={post.author.profile.avatarUrl}
                            alt=""
                            className="w-7 h-7 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-800"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">
                            {post.author?.fullName?.charAt(0) || 'U'}
                          </div>
                        )}
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[110px]">
                          {post.author?.fullName || 'Peer'}
                        </span>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${cat.color}`}>
                        <CatIcon className="w-3 h-3" />
                        {cat.label}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors leading-snug">
                      {post.title}
                    </h4>

                    {/* Description preview */}
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {post.description}
                    </p>

                    {/* Skill tags */}
                    {post.skills && post.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {post.skills.slice(0, 2).map((s) => (
                          <span
                            key={s.id || s.skillId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-medium text-slate-700 dark:text-slate-300"
                          >
                            <SkillIcon skillName={s.skill?.name || 'Skill'} className="w-3 h-3 text-brand-500 dark:text-brand-400" />
                            {s.skill?.name || 'Skill'}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Likes and Comments */}
                  <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500/20" />
                        {post.likesCount || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        {post.commentsCount || 0}
                      </span>
                    </div>
                    <span className="text-brand-600 dark:text-brand-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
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
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              {requestFeedback.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Skill You Want to Learn from {selectedPeer?.fullName?.split(' ')[0]} *
            </label>
            <select
              value={selectedSkillWanted}
              onChange={(e) => setSelectedSkillWanted(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              required
            >
              {selectedPeer?.offeredSkills?.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {s.name} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Skill You Offer in Return (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white bg-white dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            >
              <option value="" className="bg-white dark:bg-slate-900 text-slate-500">-- No specific skill offered --</option>
              {myTeaches.map((s) => (
                <option key={s.skillId || s.id} value={s.skillId || s.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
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
              className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={sendingRequest} className="!rounded-xl shadow-lg shadow-brand-500/25">
              Send Exchange Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
