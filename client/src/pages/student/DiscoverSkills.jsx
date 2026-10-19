import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Repeat,
  Star,
  Sparkles,
  User,
  BookOpen,
  Brain,
  Zap,
  CheckCircle2,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Textarea } from '../../components/common/Input.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { LightswindGlowCard } from '../../components/ui/LightswindGlowCard.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function DiscoverSkills() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Mode: 'ai' (AI Peer Recommendations) or 'browse' (Standard Catalog)
  const initialTab = searchParams.get('tab') === 'browse' ? 'browse' : 'ai';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [skillsList, setSkillsList] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [department, setDepartment] = useState(searchParams.get('dept') || '');
  const [year, setYear] = useState(searchParams.get('year') || '');

  // Request Exchange Modal
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState(null); // { student, skill }
  const [selectedSkillOffered, setSelectedSkillOffered] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState(null);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/skills/categories');
      setCategories(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSkills = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.append('q', query.trim());
      if (category) params.append('categoryId', category);
      if (department) params.append('department', department);
      if (year) params.append('year', year);

      const res = await api.get(`/skills/discover?${params.toString()}`);
      setSkillsList(res.data.items || []);
    } catch (err) {
      console.error('[Discover Skills Error]:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.append('q', query.trim());
      if (category) params.append('categoryId', category);
      if (department) params.append('department', department);
      if (year) params.append('year', year);
      params.append('limit', '12');

      const res = await api.get(`/skills/recommendations?${params.toString()}`);
      setRecommendations(res.data || []);
    } catch (err) {
      console.error('[AI Recommendations Error]:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'ai') {
        fetchRecommendations();
      } else {
        fetchSkills();
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, category, department, year, activeTab]);

  const handleOpenRequest = (target) => {
    setSelectedTarget(target);
    const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
    if (myTeaches.length > 0) {
      setSelectedSkillOffered(myTeaches[0].skillId);
    }
    const peerName = target.student.fullName.split(' ')[0];
    const skillName = target.skill.name;
    setRequestMessage(`Hi ${peerName}! I noticed you teach ${skillName} and would love to connect for a campus skill exchange.`);
    setRequestFeedback(null);
    setRequestModalOpen(true);
  };

  const handleOpenRequestFromAiCard = (rec) => {
    const targetSkill = rec.bestMatchedSkill || (rec.student.offeredSkills && rec.student.offeredSkills[0]);
    if (!targetSkill) return;

    handleOpenRequest({
      student: rec.student,
      skill: {
        id: targetSkill.skillId || targetSkill.id,
        name: targetSkill.name,
        category: targetSkill.category,
      },
      proficiency: targetSkill.proficiency,
      description: targetSkill.description,
    });
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!selectedTarget) return;
    setSendingRequest(true);
    setRequestFeedback(null);

    try {
      await api.post('/requests', {
        receiverId: selectedTarget.student.id,
        skillWantedId: selectedTarget.skill.id,
        skillOfferedId: selectedSkillOffered || null,
        message: requestMessage,
      });

      setRequestFeedback({ type: 'success', text: 'Exchange request sent successfully!' });
      setTimeout(() => {
        setRequestModalOpen(false);
      }, 1200);
    } catch (err) {
      setRequestFeedback({ type: 'error', text: err.message || 'Failed to send exchange request.' });
    } finally {
      setSendingRequest(false);
    }
  };

  const myTeaches = user?.profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const myLearns = user?.profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  const quickGoals = [
    ...(myLearns.map((s) => s.skill.name)),
    'React & Web',
    'Flutter Mobile',
    'Python & Machine Learning',
    'Figma UI/UX',
    'Data Structures & Algorithms',
  ].filter((val, idx, self) => self.indexOf(val) === idx).slice(0, 6);

  return (
    <div className="space-y-6 pb-12">
      {/* Title & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Discover Campus Skills</h1>
          <p className="text-sm text-slate-500 mt-1">
            Find peer teachers and skill exchange partners at Apex Institute of Technology
          </p>
        </div>

        {/* Discovery Mode Switcher Tabs */}
        <div className="inline-flex p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80 shadow-xs">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'ai'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Brain className="w-4 h-4 text-brand-600" />
            <span>AI Peer Match</span>
            <span className="px-1.5 py-0.2 bg-brand-100 text-brand-800 rounded-full text-[10px] font-bold">
              AI
            </span>
          </button>

          <button
            onClick={() => setActiveTab('browse')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'browse'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-slate-500" />
            <span>All Skill Offerings</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-soft p-5 space-y-4">
        <div className="relative group">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5 pointer-events-none group-focus-within:text-brand-500 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === 'ai'
                ? 'Enter your learning goal or target skill (e.g., "Build cross-platform mobile apps with Flutter", "React frontend")...'
                : 'Search catalog by skill name (React, Python), category, or keyword...'
            }
            className="w-full pl-11 pr-10 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Goal Pills (Visible in AI Match mode) */}
        {activeTab === 'ai' && quickGoals.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> Quick Goals:
            </span>
            {quickGoals.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setQuery(goal)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  query === goal
                    ? 'bg-brand-600 text-white border-brand-600 font-semibold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-brand-300 hover:text-brand-600'
                }`}
              >
                {goal}
              </button>
            ))}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] text-slate-400 hover:text-slate-600 underline ml-1"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-slate-100">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">All Skill Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">All Departments</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Data Science & AI">Data Science & AI</option>
            <option value="Design & Media">Design & Media</option>
            <option value="Electronics & Communication">Electronics</option>
            <option value="Mechanical Engineering">Mechanical</option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">All Academic Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
            <option value="Postgraduate / Master">Postgraduate</option>
          </select>
        </div>
      </div>

      {/* Content Rendering based on Tab */}
      {loading ? (
        <LoadingSpinner message={activeTab === 'ai' ? 'Computing AI semantic peer matches...' : 'Searching campus skills...'} />
      ) : activeTab === 'ai' ? (
        /* AI Peer Recommendations View */
        recommendations.length === 0 ? (
          <EmptyState
            icon={Brain}
            title="No matching student peers found"
            description="Try modifying your learning goal or relaxing department and category filters."
            actionLabel="Reset Search"
            onAction={() => {
              setQuery('');
              setCategory('');
              setDepartment('');
              setYear('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.map((rec) => (
              <LightswindGlowCard
                key={rec.student.id}
                spotlightColor="rgba(99, 102, 241, 0.12)"
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white border border-slate-200/80 shadow-soft"
              >
                <div>
                  {/* Top Peer Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/student/profile/${rec.student.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      {rec.student.avatarUrl ? (
                        <img
                          src={rec.student.avatarUrl}
                          alt={rec.student.fullName}
                          className="w-10 h-10 rounded-2xl object-cover ring-2 ring-indigo-500/20 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-bold items-center justify-center shadow-md shadow-brand-500/20 shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors">
                          {rec.student.fullName}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {rec.student.department} • {rec.student.year}
                        </p>
                      </div>
                    </Link>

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

                  {/* Explainable AI Match Reason */}
                  <div className="mt-3.5 p-3 rounded-xl bg-violet-50/80 border border-violet-100 text-xs text-violet-900 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{rec.matchReason}</span>
                  </div>

                  {/* Complementary swap badge if applicable */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  {/* Skills Section */}
                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Can Teach You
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

                {/* Footer Action */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                    {rec.student.availability || 'Flexible schedule'}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRequestFromAiCard(rec)}
                    className="gap-1.5 !rounded-xl"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Request Swap
                  </Button>
                </div>
              </LightswindGlowCard>
            ))}
          </div>
        )
      ) : (
        /* Standard Catalog Browsing View */
        skillsList.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No skills found"
            description="Try adjusting your search terms or clearing some filters to see more results."
            actionLabel="Clear Filters"
            onAction={() => {
              setQuery('');
              setCategory('');
              setDepartment('');
              setYear('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {skillsList.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white border border-slate-200/80 shadow-soft hover:shadow-md hover:border-slate-300 transition-all"
              >
                <div>
                  {/* Skill Name & Category with Tech Icon */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <SkillIcon skillName={item.skill.name} categoryName={item.skill.category} size="md" />
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-slate-400 block truncate">
                          {item.skill.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                          {item.skill.name}
                        </h3>
                      </div>
                    </div>
                    <Badge
                      variant={
                        item.proficiency === 'ADVANCED'
                          ? 'emerald'
                          : item.proficiency === 'INTERMEDIATE'
                          ? 'sky'
                          : 'slate'
                      }
                      size="xs"
                    >
                      {item.proficiency}
                    </Badge>
                  </div>

                  {/* Description */}
                  {item.description && (
                    <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  {/* Student Info */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/student/profile/${item.student.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      {item.student.avatarUrl ? (
                        <img
                          src={item.student.avatarUrl}
                          alt={item.student.fullName}
                          className="w-8 h-8 rounded-xl object-cover ring-1 ring-indigo-500/20 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-8 h-8 rounded-xl bg-brand-100 text-brand-700 text-xs font-bold items-center justify-center shrink-0 ${item.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {item.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800 group-hover:text-brand-600 transition-colors">
                          {item.student.fullName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {item.student.department} • {item.student.year}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1 text-xs text-slate-600 font-medium">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>{item.student.karmaScore?.toFixed(1) || '5.0'}</span>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRequest(item)}
                    className="w-full gap-1.5 !rounded-xl"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Request Swap
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Exchange Request Modal */}
      <Modal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title={`Request to Learn ${selectedTarget?.skill.name}`}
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

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <p className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Peer Teacher</p>
            <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedTarget?.student.fullName}</p>
            <p className="text-slate-500 mt-0.5">{selectedTarget?.student.department}</p>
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
                <option key={s.skillId} value={s.skillId}>
                  {s.skill?.name || 'Skill'} ({s.proficiency})
                </option>
              ))}
            </select>
          </div>

          <Textarea
            id="message"
            label="Introductory Message"
            rows={3}
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            placeholder="Tell them what you'd like to work on..."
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
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
