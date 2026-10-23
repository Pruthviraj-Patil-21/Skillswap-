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
import { Textarea } from '../../components/common/Input.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';

export function DiscoverSkills() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Mode: 'ai' (AI Peer Recommendations) or 'browse' (Standard Catalog)
  const initialTab = searchParams.get('tab') || (user ? 'ai' : 'browse');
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
      setCategories(res.data || (Array.isArray(res) ? res : []));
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
      const items = res.data?.items || res.items || (Array.isArray(res.data) ? res.data : []);
      setSkillsList(items);
    } catch (err) {
      console.error('[Discover Skills Error]:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (!user) {
      setActiveTab('browse');
      fetchSkills();
      return;
    }
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.append('q', query.trim());
      if (category) params.append('categoryId', category);
      if (department) params.append('department', department);
      if (year) params.append('year', year);
      params.append('limit', '12');

      const res = await api.get(`/skills/recommendations?${params.toString()}`);
      const list = Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []);
      setRecommendations(list);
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
    <div className="space-y-6 pb-12 text-neutral-950 animate-fade-in">
      {/* Title & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950 font-display">Discover Campus Skills</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Find peer teachers and skill exchange partners at Apex Institute of Technology
          </p>
        </div>

        {/* Discovery Mode Switcher Tabs */}
        <div className="inline-flex p-1 bg-[#dedad1] rounded-full border border-black/10 shadow-xs">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'ai'
                ? 'bg-black text-white shadow-xs'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            <Brain className="w-4 h-4 text-blue-400" />
            <span>AI Peer Match</span>
            <span className="px-1.5 py-0.2 bg-white/20 text-white rounded-full text-[10px] font-bold">
              AI
            </span>
          </button>

          <button
            onClick={() => setActiveTab('browse')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'browse'
                ? 'bg-black text-white shadow-xs'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            <BookOpen className="w-4 h-4 text-neutral-600" />
            <span>All Skill Offerings</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-[24px] bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] shadow-xs p-5 sm:p-6 space-y-4">
        <div className="relative group">
          <Search className="w-5 h-5 text-neutral-500 absolute left-4 top-3.5 pointer-events-none group-focus-within:text-neutral-950 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === 'ai'
                ? 'Enter your learning goal or target skill (e.g., "Build cross-platform mobile apps with Flutter", "React frontend")...'
                : 'Search catalog by skill name (React, Python), category, or keyword...'
            }
            className="w-full pl-11 pr-10 py-3 rounded-full border border-black/10 bg-[#ebe8e2]/80 backdrop-blur-sm text-sm text-neutral-950 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-3.5 text-neutral-400 hover:text-neutral-900"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Goal Pills (Visible in AI Match mode) */}
        {activeTab === 'ai' && quickGoals.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] font-semibold text-neutral-600 mr-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> Quick Goals:
            </span>
            {quickGoals.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setQuery(goal)}
                className={`text-xs px-3.5 py-1 rounded-full border transition-all ${
                  query === goal
                    ? 'bg-black text-white border-black font-semibold shadow-xs'
                    : 'bg-[#ebe8e2]/80 backdrop-blur-sm border-black/10 text-neutral-800 hover:bg-black hover:text-white'
                }`}
              >
                {goal}
              </button>
            ))}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[11px] text-neutral-600 hover:text-neutral-950 underline ml-1"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-black/10">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-4 py-2.5 rounded-full border border-black/10 text-xs text-neutral-900 bg-[#ebe8e2]/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          >
            <option value="" className="bg-[#ebe8e2] text-neutral-900">All Skill Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#ebe8e2] text-neutral-900">
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-4 py-2.5 rounded-full border border-black/10 text-xs text-neutral-900 bg-[#ebe8e2]/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          >
            <option value="" className="bg-[#ebe8e2] text-neutral-900">All Departments</option>
            <option value="Computer Science" className="bg-[#ebe8e2] text-neutral-900">Computer Science</option>
            <option value="Information Technology" className="bg-[#ebe8e2] text-neutral-900">Information Technology</option>
            <option value="Data Science & AI" className="bg-[#ebe8e2] text-neutral-900">Data Science & AI</option>
            <option value="Design & Media" className="bg-[#ebe8e2] text-neutral-900">Design & Media</option>
            <option value="Electronics & Communication" className="bg-[#ebe8e2] text-neutral-900">Electronics</option>
            <option value="Mechanical Engineering" className="bg-[#ebe8e2] text-neutral-900">Mechanical</option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-4 py-2.5 rounded-full border border-black/10 text-xs text-neutral-900 bg-[#ebe8e2]/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          >
            <option value="" className="bg-[#ebe8e2] text-neutral-900">All Academic Years</option>
            <option value="1st Year" className="bg-[#ebe8e2] text-neutral-900">1st Year</option>
            <option value="2nd Year" className="bg-[#ebe8e2] text-neutral-900">2nd Year</option>
            <option value="3rd Year" className="bg-[#ebe8e2] text-neutral-900">3rd Year</option>
            <option value="4th Year" className="bg-[#ebe8e2] text-neutral-900">4th Year</option>
            <option value="Postgraduate / Master" className="bg-[#ebe8e2] text-neutral-900">Postgraduate</option>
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
              <div
                key={rec.student.id}
                className="flex flex-col justify-between p-5 sm:p-6 space-y-4 rounded-[24px] bg-[#dedad1]/85 backdrop-blur-md hover:bg-[#dedad1]/95 border border-black/[0.06] shadow-xs transition-all duration-200 text-left group"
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
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-black/10 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-10 h-10 rounded-full bg-neutral-900 text-white font-bold items-center justify-center shadow-xs shrink-0 ${rec.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {rec.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-neutral-950 group-hover:text-neutral-700 transition-colors">
                          {rec.student.fullName}
                        </h3>
                        <p className="text-[11px] text-neutral-600 font-medium">
                          {rec.student.department} • Year {rec.student.year || '1'}
                        </p>
                      </div>
                    </Link>

                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-white/90 px-2.5 py-0.5 rounded-full border border-black/5 shadow-2xs">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span>{rec.student.karmaScore?.toFixed(1) || '5.0'}</span>
                      </div>
                      {rec.matchPercentage && (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-500/15 px-2 py-0.5 rounded-full border border-blue-500/20">
                          {rec.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explainable AI Match Reason */}
                  <div className="mt-3.5 p-3.5 rounded-2xl bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/[0.06] text-xs text-neutral-800 flex items-start gap-2 shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-medium">{rec.matchReason}</span>
                  </div>

                  {/* Complementary swap badge if applicable */}
                  {rec.hasComplementaryMatch && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Two-Way Swap Compatible
                    </div>
                  )}

                  {/* Skills Section */}
                  <div className="mt-3.5 space-y-2.5 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                        Can Teach You
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {rec.student.offeredSkills?.map((s) => (
                          <div
                            key={s.id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                              s.name === rec.bestMatchedSkill?.name
                                ? 'bg-black text-white border-black'
                                : 'bg-white/90 border-black/5 text-neutral-900'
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
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {rec.student.wantedSkills.map((s) => (
                            <span key={s.id} className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-white/80 border border-black/5 text-neutral-900">
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-3 border-t border-black/10 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-neutral-500">
                    Instant Peer Exchange
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenRequestFromAiCard(rec)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold transition-all group-hover:scale-105 shadow-2xs cursor-pointer"
                  >
                    <span>Request Swap</span>
                    <Repeat className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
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
                className="flex flex-col justify-between p-5 sm:p-6 space-y-4 rounded-[24px] bg-[#dedad1]/85 backdrop-blur-md hover:bg-[#dedad1]/95 border border-black/[0.06] shadow-xs transition-all duration-200 text-left group"
              >
                <div>
                  {/* Skill Name & Category with Tech Icon */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <SkillIcon skillName={item.skill.name} categoryName={item.skill.category} size="md" />
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-neutral-500 block truncate">
                          {item.skill.category}
                        </span>
                        <h3 className="text-base font-bold text-neutral-950 mt-0.5 truncate">
                          {item.skill.name}
                        </h3>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-neutral-900 border border-black/5 shadow-2xs">
                      {item.proficiency}
                    </span>
                  </div>

                  {/* Description */}
                  {item.description && (
                    <div className="mt-2.5 p-3.5 rounded-2xl bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/[0.06] text-xs text-neutral-700 leading-relaxed line-clamp-3 font-medium shadow-2xs">
                      {item.description}
                    </div>
                  )}

                  {/* Student Info */}
                  <div className="mt-4 pt-3 border-t border-black/10 flex items-center justify-between">
                    <Link
                      to={`/student/profile/${item.student.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      {item.student.avatarUrl ? (
                        <img
                          src={item.student.avatarUrl}
                          alt={item.student.fullName}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-black/10 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div className={`w-8 h-8 rounded-full bg-neutral-900 text-white text-xs font-bold items-center justify-center shrink-0 ${item.student.avatarUrl ? 'hidden' : 'flex'}`}>
                        {item.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-neutral-950 group-hover:text-neutral-700 transition-colors">
                          {item.student.fullName}
                        </p>
                        <p className="text-[10px] text-neutral-600 font-medium">
                          {item.student.department} • Year {item.student.year || '1'}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-white/90 px-2 py-0.5 rounded-full border border-black/5 shadow-2xs">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span>{item.student.karmaScore?.toFixed(1) || '5.0'}</span>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRequest(item)}
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold transition-all shadow-xs cursor-pointer group-hover:scale-[1.02]"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Request Swap</span>
                  </button>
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

          <div className="p-4 rounded-2xl bg-[#ebe8e2] border border-black/10 text-xs">
            <p className="text-neutral-500 font-semibold uppercase tracking-wider text-[10px]">Peer Teacher</p>
            <p className="font-bold text-neutral-950 text-sm mt-0.5">{selectedTarget?.student.fullName}</p>
            <p className="text-neutral-600 mt-0.5">{selectedTarget?.student.department}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Skill You Offer in Return (Optional)
            </label>
            <select
              value={selectedSkillOffered}
              onChange={(e) => setSelectedSkillOffered(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-black/10 text-xs text-neutral-900 bg-[#ebe8e2] focus:outline-none focus:ring-2 focus:ring-black/10"
            >
              <option value="" className="bg-[#ebe8e2] text-neutral-600">-- No specific skill offered --</option>
              {myTeaches.map((s) => (
                <option key={s.skillId} value={s.skillId} className="bg-[#ebe8e2] text-neutral-900">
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
            <button
              type="button"
              onClick={() => setRequestModalOpen(false)}
              disabled={sendingRequest}
              className="px-5 py-2 rounded-full border border-black/15 text-neutral-700 hover:text-black hover:border-black text-xs font-semibold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingRequest}
              className="px-6 py-2 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold transition-all shadow-xs cursor-pointer"
            >
              {sendingRequest ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
