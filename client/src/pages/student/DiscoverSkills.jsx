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
    <div className="space-y-6 pb-12 text-slate-900 dark:text-slate-100 animate-fade-in">
      {/* Title & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-display">Discover Campus Skills</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Find peer teachers and skill exchange partners at Apex Institute of Technology
          </p>
        </div>

        {/* Discovery Mode Switcher Tabs */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-[#0c1222] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-glass">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'ai'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Brain className="w-4 h-4 text-brand-300" />
            <span>AI Peer Match</span>
            <span className="px-1.5 py-0.2 bg-white/20 text-white rounded-full text-[10px] font-bold">
              AI
            </span>
          </button>

          <button
            onClick={() => setActiveTab('browse')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'browse'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>All Skill Offerings</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass backdrop-blur-xl p-5 space-y-4">
        <div className="relative group">
          <Search className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-4 top-3.5 pointer-events-none group-focus-within:text-brand-500 dark:group-focus-within:text-brand-400 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === 'ai'
                ? 'Enter your learning goal or target skill (e.g., "Build cross-platform mobile apps with Flutter", "React frontend")...'
                : 'Search catalog by skill name (React, Python), category, or keyword...'
            }
            className="w-full pl-11 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080d1a] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Goal Pills (Visible in AI Match mode) */}
        {activeTab === 'ai' && quickGoals.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" /> Quick Goals:
            </span>
            {quickGoals.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setQuery(goal)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  query === goal
                    ? 'bg-brand-600 text-white border-brand-500 font-semibold shadow-xs'
                    : 'bg-slate-100 dark:bg-[#080d1a] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {goal}
              </button>
            ))}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline ml-1"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          >
            <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">All Skill Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          >
            <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">All Departments</option>
            <option value="Computer Science" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Computer Science</option>
            <option value="Information Technology" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Information Technology</option>
            <option value="Data Science & AI" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Data Science & AI</option>
            <option value="Design & Media" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Design & Media</option>
            <option value="Electronics & Communication" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Electronics</option>
            <option value="Mechanical Engineering" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Mechanical</option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          >
            <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">All Academic Years</option>
            <option value="1st Year" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">1st Year</option>
            <option value="2nd Year" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">2nd Year</option>
            <option value="3rd Year" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">3rd Year</option>
            <option value="4th Year" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">4th Year</option>
            <option value="Postgraduate / Master" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Postgraduate</option>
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
                spotlightColor="rgba(99, 102, 241, 0.15)"
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass"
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
                          className="w-10 h-10 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-800 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold items-center justify-center shadow-md shadow-brand-500/20 shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {rec.student.fullName}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.student.department} • Year {rec.student.year || '1'}
                        </p>
                      </div>
                    </Link>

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

                  {/* Explainable AI Match Reason */}
                  <div className="mt-3.5 p-3 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-800 dark:text-violet-200 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{rec.matchReason}</span>
                  </div>

                  {/* Complementary swap badge if applicable */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  {/* Skills Section */}
                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                        Can Teach You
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

                {/* Footer Action */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 truncate max-w-[140px]">
                    {rec.student.availability || 'Flexible schedule'}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRequestFromAiCard(rec)}
                    className="gap-1.5 !rounded-xl shadow-md shadow-brand-500/20"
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
                className="flex flex-col justify-between p-5 space-y-4 rounded-2xl bg-white dark:bg-[#0c1222]/90 border border-slate-200 dark:border-slate-800/80 shadow-sm dark:shadow-glass hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <div>
                  {/* Skill Name & Category with Tech Icon */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <SkillIcon skillName={item.skill.name} categoryName={item.skill.category} size="md" />
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 block truncate">
                          {item.skill.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate">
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
                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  {/* Student Info */}
                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <Link
                      to={`/student/profile/${item.student.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      {item.student.avatarUrl ? (
                        <img
                          src={item.student.avatarUrl}
                          alt={item.student.fullName}
                          className="w-8 h-8 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-800 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-8 h-8 rounded-xl bg-brand-500/15 dark:bg-brand-500/20 text-brand-600 dark:text-brand-300 text-xs font-bold items-center justify-center shrink-0 border border-brand-500/30 ${item.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {item.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {item.student.fullName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {item.student.department} • Year {item.student.year || '1'}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
                      <Star className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 fill-amber-400" />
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
                    className="w-full gap-1.5 !rounded-xl shadow-md shadow-brand-500/20"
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
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              {requestFeedback.text}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 text-xs">
            <p className="text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider text-[10px]">Peer Teacher</p>
            <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{selectedTarget?.student.fullName}</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">{selectedTarget?.student.department}</p>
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
                <option key={s.skillId} value={s.skillId} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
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
              className="!rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={sendingRequest} className="!rounded-xl shadow-lg shadow-brand-500/25">
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
