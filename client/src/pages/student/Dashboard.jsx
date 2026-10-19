import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
      const [recRes, incRes, convRes, catRes] = await Promise.all([
        api.get('/skills/recommendations?limit=4'),
        api.get('/requests/incoming'),
        api.get('/chat/conversations'),
        api.get('/skills/categories'),
      ]);

      setRecommendations(recRes.data || []);
      setIncomingRequests(incRes.data || []);
      setConversations(convRes.data || []);
      setCategories(catRes.data || []);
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
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            ★
          </div>
          <div className="text-xs">
            <h4 className="font-bold text-amber-900 text-sm">Account Pending Verification</h4>
            <p className="text-amber-800 mt-0.5">
              Your college profile has been submitted for verification. You can browse skills and manage your profile in the meantime. Full exchange features will unlock upon approval.
            </p>
          </div>
        </div>
      )}

      {/* Greeting & Search Hero */}
      <div className="bg-gradient-to-r from-brand-700 via-brand-600 to-violet-700 rounded-2xl p-6 sm:p-8 text-white shadow-card relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium text-brand-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Apex Institute of Technology
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.fullName?.split(' ')[0]}!
          </h1>
          <p className="text-sm sm:text-base text-brand-100/90 leading-relaxed">
            What skill would you like to master today? Find verified students on campus ready to teach you.
          </p>

          <form onSubmit={handleSearchSubmit} className="pt-2">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any skill or goal, e.g. React, Flutter, Python, Figma..."
                className="w-full pl-11 pr-28 py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-white/20 shadow-lg"
              />
              <button
                type="submit"
                className="absolute right-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                Find Peers
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{user?.profile?.totalExchanges || 0}</p>
            <p className="text-xs text-slate-500 font-medium">Exchanges</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">
              {user?.profile?.karmaScore ? user.profile.karmaScore.toFixed(1) : '5.0'}
            </p>
            <p className="text-xs text-slate-500 font-medium">Karma Score</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{pendingIncoming.length}</p>
            <p className="text-xs text-slate-500 font-medium">Pending Inquiries</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{myTeaches.length}</p>
            <p className="text-xs text-slate-500 font-medium">Skills Offered</p>
          </div>
        </Card>
      </div>

      {/* AI Recommendations Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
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
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            Explore All AI Matches <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Inline Goal Customization & Quick Filter Pills */}
        <Card className="p-3.5 bg-gradient-to-r from-slate-50 to-violet-50/40 border-violet-100/60 space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-violet-500 absolute left-3 top-2.5 pointer-events-none" />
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
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUpdateRecGoal(recGoal)}
              loading={loadingRecs}
              className="text-xs font-medium"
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
                  className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                    recGoal === s.skill.name
                      ? 'bg-violet-100 border-violet-300 text-violet-800 font-bold'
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
        </Card>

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
              <Card key={rec.student.id} hover className="flex flex-col justify-between p-5 space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center border border-brand-200 shrink-0">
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
                        <span className="text-[10px] font-bold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
                          {rec.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explainable AI match reason */}
                  <div className="mt-3 p-2.5 rounded-lg bg-violet-50/70 border border-violet-100 text-xs text-violet-800 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
                    <span>{rec.matchReason}</span>
                  </div>

                  {/* Reciprocal swap badge */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {rec.student.offeredSkills?.map((s) => (
                          <Badge
                            key={s.id}
                            variant={s.name === rec.bestMatchedSkill?.name ? 'indigo' : 'slate'}
                            size="xs"
                          >
                            {s.name} ({s.proficiency})
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {rec.student.wantedSkills && rec.student.wantedSkills.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Wants to Learn
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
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
                    className="gap-1.5"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Request Swap
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Two Column Section: Pending Incoming & Recent Conversations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Requests */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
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
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{req.sender?.fullName}</p>
                    <p className="text-slate-500 mt-0.5">
                      Wants to learn <span className="font-semibold text-brand-600">{req.skillWanted?.name}</span>
                    </p>
                  </div>
                  <Link to="/student/requests/incoming">
                    <Button variant="outline" size="sm">
                      Review Request
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Conversations */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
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
                  className="p-3 rounded-lg border border-slate-200 hover:border-brand-300 bg-white cursor-pointer transition-colors flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center">
                      {conv.peer?.fullName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{conv.peer?.fullName}</p>
                      <p className="text-slate-500 truncate max-w-xs">
                        {conv.lastMessage?.content || `Swapping ${conv.skillWanted?.name}`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Exchange Request Modal */}
      <Modal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={`Request Skill Exchange with ${selectedPeer?.fullName || 'Peer'}`}
      >
        <form onSubmit={handleSendRequest} className="space-y-4">
          {requestFeedback && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                requestFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {requestFeedback.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skill You Want to Learn from {selectedPeer?.fullName?.split(' ')[0]} *
            </label>
            <select
              value={selectedSkillWanted}
              onChange={(e) => setSelectedSkillWanted(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skill You Offer in Return (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRequestModalOpen(false)}
              disabled={sendingRequest}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={sendingRequest}>
              Send Exchange Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
