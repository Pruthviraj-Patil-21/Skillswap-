import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  GraduationCap,
  Sparkles,
  BookOpen,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Save,
  ArrowRight,
  ShieldCheck,
  Star,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Button } from '../../components/common/Button.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { SkillPicker } from '../../components/common/SkillPicker.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';
import { AvatarUpload } from '../../components/common/AvatarUpload.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Artificial Intelligence & Data Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration (MBA)',
  'Interaction Design & Media',
  'Electrical Engineering',
  'Biotechnology',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate / Alumni'];

export function EditProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [categories, setCategories] = useState([]);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [year, setYear] = useState(YEARS[0]);
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Add Skill Modal & Inline State
  const [addSkillModalOpen, setAddSkillModalOpen] = useState(false);
  const [skillType, setSkillType] = useState('TEACH'); // 'TEACH' | 'LEARN'
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [proficiency, setProficiency] = useState('INTERMEDIATE');
  const [skillDescription, setSkillDescription] = useState('');
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillModalError, setSkillModalError] = useState('');
  const [skillModalSuccess, setSkillModalSuccess] = useState('');

  // Inline Quick-Add State for Teach
  const [inlineTeachSkill, setInlineTeachSkill] = useState(null);
  const [inlineTeachProf, setInlineTeachProf] = useState('INTERMEDIATE');
  const [inlineTeachDesc, setInlineTeachDesc] = useState('');
  const [addingInlineTeach, setAddingInlineTeach] = useState(false);
  const [inlineTeachMsg, setInlineTeachMsg] = useState({ type: '', text: '' });

  // Inline Quick-Add State for Learn
  const [inlineLearnSkill, setInlineLearnSkill] = useState(null);
  const [inlineLearnProf, setInlineLearnProf] = useState('BEGINNER');
  const [addingInlineLearn, setAddingInlineLearn] = useState(false);
  const [inlineLearnMsg, setInlineLearnMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchProfileAndCategories();
  }, []);

  const fetchProfileAndCategories = async () => {
    try {
      setLoading(true);
      const [profileRes, catRes] = await Promise.all([
        api.get('/profile/me'),
        api.get('/skills/categories'),
      ]);

      const profData = profileRes.data;
      setProfile(profData);
      setFullName(profData.user?.fullName || '');
      setDepartment(profData.department || DEPARTMENTS[0]);
      setYear(profData.year || YEARS[0]);
      setBio(profData.bio || '');
      setAvatarUrl(profData.avatarUrl || '');
      setCategories(catRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaveSuccess(false);

    try {
      await api.patch('/profile/me', {
        fullName: fullName.trim(),
        department,
        year,
        bio: bio.trim(),
      });

      setSaveSuccess(true);
      await refreshUser();
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (newUrl) => {
    setAvatarUrl(newUrl);
    refreshUser();
  };

  // Add Skill Submit (Modal)
  const handleAddSkillSubmit = async (e, keepOpen = false) => {
    if (e) e.preventDefault();
    if (!selectedSkill) {
      setSkillModalError('Please select a skill from the directory first.');
      return;
    }

    setAddingSkill(true);
    setSkillModalError('');
    setSkillModalSuccess('');

    try {
      const descPayload = (skillDescription || '').trim();

      await api.post('/skills/my-skills', {
        skillId: selectedSkill.id,
        type: skillType,
        proficiency,
        ...(descPayload ? { description: descPayload } : {}),
      });

      setSkillModalSuccess(`Added "${selectedSkill.name}" successfully!`);
      await fetchProfileAndCategories();
      await refreshUser();

      if (!keepOpen) {
        setTimeout(() => {
          setAddSkillModalOpen(false);
          setSelectedSkill(null);
          setSkillDescription('');
          setSkillModalSuccess('');
        }, 600);
      } else {
        setSelectedSkill(null);
        setSkillDescription('');
        setTimeout(() => setSkillModalSuccess(''), 2500);
      }
    } catch (err) {
      const errorMsg =
        err.errors?.map((errItem) => `${errItem.field ? `${errItem.field}: ` : ''}${errItem.message}`).join(', ') ||
        err.message ||
        'Failed to add skill.';
      setSkillModalError(errorMsg);
    } finally {
      setAddingSkill(false);
    }
  };

  // Inline Quick-Add for TEACH
  const handleInlineTeachAdd = async (e) => {
    if (e) e.preventDefault();
    if (!inlineTeachSkill) {
      setInlineTeachMsg({ type: 'error', text: 'Select a skill to teach first.' });
      return;
    }

    setAddingInlineTeach(true);
    setInlineTeachMsg({ type: '', text: '' });

    try {
      const desc = (inlineTeachDesc || '').trim();
      await api.post('/skills/my-skills', {
        skillId: inlineTeachSkill.id,
        type: 'TEACH',
        proficiency: inlineTeachProf,
        ...(desc ? { description: desc } : {}),
      });

      setInlineTeachMsg({ type: 'success', text: `Added "${inlineTeachSkill.name}" to skills you teach!` });
      setInlineTeachSkill(null);
      setInlineTeachDesc('');
      await fetchProfileAndCategories();
      await refreshUser();
      setTimeout(() => setInlineTeachMsg({ type: '', text: '' }), 3500);
    } catch (err) {
      setInlineTeachMsg({ type: 'error', text: err.message || 'Failed to add skill.' });
    } finally {
      setAddingInlineTeach(false);
    }
  };

  // Inline Quick-Add for LEARN
  const handleInlineLearnAdd = async (e) => {
    if (e) e.preventDefault();
    if (!inlineLearnSkill) {
      setInlineLearnMsg({ type: 'error', text: 'Select a skill you want to learn first.' });
      return;
    }

    setAddingInlineLearn(true);
    setInlineLearnMsg({ type: '', text: '' });

    try {
      await api.post('/skills/my-skills', {
        skillId: inlineLearnSkill.id,
        type: 'LEARN',
        proficiency: inlineLearnProf,
      });

      setInlineLearnMsg({ type: 'success', text: `Added "${inlineLearnSkill.name}" to skills you want to learn!` });
      setInlineLearnSkill(null);
      await fetchProfileAndCategories();
      await refreshUser();
      setTimeout(() => setInlineLearnMsg({ type: '', text: '' }), 3500);
    } catch (err) {
      setInlineLearnMsg({ type: 'error', text: err.message || 'Failed to add skill.' });
    } finally {
      setAddingInlineLearn(false);
    }
  };

  const handleCreateCustomSkill = async (name, categoryId) => {
    try {
      const res = await api.post('/skills', {
        name,
        categoryId,
      });
      const catRes = await api.get('/skills/categories');
      setCategories(catRes.data || []);
      return res.data;
    } catch (err) {
      throw new Error(err.message || 'Failed to create custom skill.');
    }
  };

  const handleRemoveSkill = async (userSkillId) => {
    if (!window.confirm('Are you sure you want to remove this skill from your profile?')) return;
    try {
      await api.delete(`/skills/my-skills/${userSkillId}`);
      await fetchProfileAndCategories();
      await refreshUser();
    } catch (err) {
      alert(err.message || 'Failed to remove skill.');
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading your profile & skills..." />;

  const offeredSkills = profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const wantedSkills = profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 text-slate-900 dark:text-slate-100">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black font-display tracking-tight text-slate-900 dark:text-white">
            Profile & Skills Hub
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your campus credentials and the skills you teach and learn with peers
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold shadow-xs">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span>Karma: {profile?.karmaScore ? Number(profile.karmaScore).toFixed(1) : '5.0'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Campus Verified</span>
          </div>
        </div>
      </div>

      {/* Global Alerts */}
      <AnimatePresence>
        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Profile changes saved successfully!</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-xs font-bold text-rose-700 dark:text-rose-300 flex items-start gap-2.5 shadow-lg"
          >
            <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Unable to save profile</p>
              <p className="mt-0.5 text-rose-600 dark:text-rose-200 font-normal">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 1: Academic & Personal Info */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 shadow-xl p-6 sm:p-8 space-y-6 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Student Details</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Academic credentials & campus identity</p>
          </div>
          <Badge variant="brand" size="xs">
            Apex Institute ID: {user?.id?.slice(0, 8)}
          </Badge>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-2">
            <AvatarUpload currentUrl={avatarUrl} onUploaded={handleAvatarChange} />
            <div className="space-y-1 text-center sm:text-left flex-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{fullName || 'Student Name'}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium pt-1">
                {department} • {year}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <Input
              id="fullName"
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <Select
              id="department"
              label="Academic Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />

            <Select
              id="year"
              label="Current Academic Year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              options={YEARS.map((y) => ({ value: y, label: y }))}
            />
          </div>

          <Textarea
            id="bio"
            label="About & Campus Interests"
            rows={3}
            maxLength={500}
            placeholder="Share your technical interests, hackathon projects, campus availability, and learning goals..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            helperText={`${bio.length}/500 characters`}
          />

          <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-white/10">
            <Button
              type="submit"
              variant="primary"
              loading={saving}
              className="gap-2 shadow-lg"
            >
              <Save className="w-4 h-4" />
              Save Student Profile
            </Button>
          </div>
        </form>
      </motion.div>

      {/* Section 2: Skills I Can Teach (TEACH) with FIXED Add Skill button */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 shadow-xl p-6 sm:p-8 space-y-6 backdrop-blur-xl"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Skills I Can Teach (Offered)</h2>
              <Badge variant="indigo" size="xs">
                {offeredSkills.length} Listed
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              These appear in the campus skill discovery directory and AI peer recommendations
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSkillType('TEACH');
              setSelectedSkill(null);
              setSkillModalError('');
              setSkillModalSuccess('');
              setAddSkillModalOpen(true);
            }}
            className="gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            <span>Open Skill Catalogue</span>
          </Button>
        </div>

        {/* PROMINENT INLINE QUICK-ADD SKILL BAR (CRITICAL USABILITY FIX) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 font-display">
                Quick-Add Skill To Teach
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Search directory or create custom skill</span>
          </div>

          {/* Inline Message */}
          {inlineTeachMsg.text && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                inlineTeachMsg.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              {inlineTeachMsg.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              )}
              <span>{inlineTeachMsg.text}</span>
            </div>
          )}

          {/* Form Controls & Always Visible Add Skill Button */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Select Skill to Teach
              </label>
              <SkillPicker
                categories={categories}
                selectedSkills={inlineTeachSkill ? [inlineTeachSkill] : []}
                onSelectSkill={(skill) => {
                  setInlineTeachSkill(skill);
                  setInlineTeachMsg({ type: '', text: '' });
                }}
                onRemoveSkill={() => setInlineTeachSkill(null)}
                onCreateCustomSkill={handleCreateCustomSkill}
                placeholder="Search React, Python, Figma, Docker..."
                closeOnSelect={true}
              />
            </div>

            <div className="md:col-span-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Proficiency Level
              </label>
              <select
                value={inlineTeachProf}
                onChange={(e) => setInlineTeachProf(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="BEGINNER">Beginner (Foundations)</option>
                <option value="INTERMEDIATE">Intermediate (Practical)</option>
                <option value="ADVANCED">Advanced (Mentorship Ready)</option>
              </select>
            </div>

            <div className="md:col-span-4">
              <Button
                type="button"
                id="inline-add-teach-skill-btn"
                variant="primary"
                disabled={addingInlineTeach || !inlineTeachSkill}
                loading={addingInlineTeach}
                onClick={handleInlineTeachAdd}
                className="w-full py-2.5 font-bold shadow-lg shadow-indigo-500/25 text-sm gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Skill to Teach</span>
              </Button>
            </div>
          </div>

          {inlineTeachSkill && (
            <div className="pt-2">
              <input
                type="text"
                maxLength={300}
                placeholder="Optional: What can you help peers build? (e.g., state management, clean architecture, project reviews)..."
                value={inlineTeachDesc}
                onChange={(e) => setInlineTeachDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900/90 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          )}
        </div>

        {/* Render Listed Offered Skills */}
        {offeredSkills.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-white/15">
            <GraduationCap className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No teaching skills listed yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Use the Quick-Add bar above or click Browse Skill Catalogue to list programming languages, design tools, or engineering subjects you can share.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {offeredSkills.map((us) => (
              <div
                key={us.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/60 hover:border-indigo-500/40 flex items-start justify-between gap-3 text-xs shadow-xs transition-all group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <SkillIcon
                    skillName={us.skill.name}
                    categoryName={us.skill.category?.name}
                    size="md"
                    showContainer={true}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm truncate">{us.skill.name}</span>
                      <Badge variant="indigo" size="xs">
                        {us.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5">
                      {us.skill.category?.name}
                    </span>
                    {us.description && (
                      <p className="text-slate-700 dark:text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
                        {us.description}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/15 transition-colors shrink-0"
                  title="Remove skill"
                  aria-label={`Remove ${us.skill.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Section 3: Skills I Want to Learn (LEARN) with FIXED Add Skill button */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 shadow-xl p-6 sm:p-8 space-y-6 backdrop-blur-xl"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Skills I Want to Learn (Wanted)</h2>
              <Badge variant="violet" size="xs">
                {wantedSkills.length} Listed
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Used by our AI vectorizer to find suitable peers who can teach you
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSkillType('LEARN');
              setSelectedSkill(null);
              setSkillModalError('');
              setSkillModalSuccess('');
              setAddSkillModalOpen(true);
            }}
            className="gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-violet-500 dark:text-violet-400" />
            <span>Open Skill Catalogue</span>
          </Button>
        </div>

        {/* PROMINENT INLINE QUICK-ADD SKILL BAR (CRITICAL USABILITY FIX) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-500/30 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 font-display">
                Quick-Add Skill To Learn
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Search technologies or concepts you want to study</span>
          </div>

          {/* Inline Message */}
          {inlineLearnMsg.text && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                inlineLearnMsg.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              {inlineLearnMsg.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              )}
              <span>{inlineLearnMsg.text}</span>
            </div>
          )}

          {/* Form Controls & Always Visible Add Skill Button */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Select Skill to Learn
              </label>
              <SkillPicker
                categories={categories}
                selectedSkills={inlineLearnSkill ? [inlineLearnSkill] : []}
                onSelectSkill={(skill) => {
                  setInlineLearnSkill(skill);
                  setInlineLearnMsg({ type: '', text: '' });
                }}
                onRemoveSkill={() => setInlineLearnSkill(null)}
                onCreateCustomSkill={handleCreateCustomSkill}
                placeholder="Search Python, Rust, Cloud, UI/UX..."
                closeOnSelect={true}
              />
            </div>

            <div className="md:col-span-3">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Current Level
              </label>
              <select
                value={inlineLearnProf}
                onChange={(e) => setInlineLearnProf(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
              >
                <option value="BEGINNER">Beginner (Starting Out)</option>
                <option value="INTERMEDIATE">Intermediate (Practicing)</option>
                <option value="ADVANCED">Advanced (Mastery)</option>
              </select>
            </div>

            <div className="md:col-span-4">
              <Button
                type="button"
                id="inline-add-learn-skill-btn"
                variant="accent"
                disabled={addingInlineLearn || !inlineLearnSkill}
                loading={addingInlineLearn}
                onClick={handleInlineLearnAdd}
                className="w-full py-2.5 font-bold shadow-lg shadow-violet-500/25 text-sm gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Skill to Learn</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Render Listed Wanted Skills */}
        {wantedSkills.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-white/15">
            <BookOpen className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No learning goals listed yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Add skills you want to learn so our AI engine can connect you with peers who teach those exact subjects.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {wantedSkills.map((us) => (
              <div
                key={us.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/60 hover:border-violet-500/40 flex items-start justify-between gap-3 text-xs shadow-xs transition-all group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <SkillIcon
                    skillName={us.skill.name}
                    categoryName={us.skill.category?.name}
                    size="md"
                    showContainer={true}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm truncate">{us.skill.name}</span>
                      <Badge variant="violet" size="xs">
                        {us.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5">
                      {us.skill.category?.name}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/15 transition-colors shrink-0"
                  title="Remove skill"
                  aria-label={`Remove ${us.skill.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* FULL CATALOGUE MODAL: Spacious, unclipped, always visible buttons */}
      <Modal
        isOpen={addSkillModalOpen}
        onClose={() => setAddSkillModalOpen(false)}
        title={skillType === 'TEACH' ? 'Add Skill You Can Teach' : 'Add Skill You Want to Learn'}
        maxWidth="max-w-xl"
      >
        <div className="space-y-5">
          <AnimatePresence>
            {skillModalSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
              >
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{skillModalSuccess}</span>
              </motion.div>
            )}

            {skillModalError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{skillModalError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Searchable Skill Picker */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5 uppercase tracking-wider">
              Select or Search Skill
            </label>
            <SkillPicker
              categories={categories}
              selectedSkills={selectedSkill ? [selectedSkill] : []}
              onSelectSkill={(skill) => {
                setSelectedSkill(skill);
                setSkillModalError('');
              }}
              onRemoveSkill={() => setSelectedSkill(null)}
              onCreateCustomSkill={handleCreateCustomSkill}
              placeholder="Search skills, technologies, or interests..."
              closeOnSelect={true}
            />
          </div>

          {selectedSkill && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3.5 bg-slate-100 dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-3"
            >
              <SkillIcon
                skillName={selectedSkill.name}
                categoryName={selectedSkill.categoryName || selectedSkill.category?.name}
                size="md"
              />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                  {selectedSkill.name}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                  {selectedSkill.categoryName || selectedSkill.category?.name}
                </span>
              </div>
              <Badge variant={skillType === 'TEACH' ? 'brand' : 'violet'} size="xs">
                Selected
              </Badge>
            </motion.div>
          )}

          <Select
            id="prof"
            label="Proficiency Level"
            value={proficiency}
            onChange={(e) => setProficiency(e.target.value)}
            options={[
              { value: 'BEGINNER', label: 'Beginner - Still learning or foundation' },
              { value: 'INTERMEDIATE', label: 'Intermediate - Comfortable with practical projects' },
              { value: 'ADVANCED', label: 'Advanced - Deep mastery and capable of tutoring' },
            ]}
          />

          {skillType === 'TEACH' && (
            <Textarea
              id="skillDesc"
              label="Description & What You Can Offer"
              rows={3}
              maxLength={500}
              placeholder="e.g. Can walk through project setup, state management, and practical coding exercises..."
              value={skillDescription}
              onChange={(e) => setSkillDescription(e.target.value)}
              helperText={`${(skillDescription || '').length}/500 characters`}
            />
          )}

          {/* Modal Action Buttons: Prominent, Visible, and Unclipped */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              disabled={addingSkill || !selectedSkill}
              onClick={(e) => handleAddSkillSubmit(e, true)}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 disabled:opacity-40 transition-colors order-2 sm:order-1"
            >
              + Add & Select Another Skill
            </button>

            <div className="flex items-center gap-2.5 w-full sm:w-auto order-1 sm:order-2">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setAddSkillModalOpen(false)}
                disabled={addingSkill}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button
                id="modal-add-skill-submit-btn"
                variant="primary"
                size="md"
                onClick={(e) => handleAddSkillSubmit(e, false)}
                loading={addingSkill}
                disabled={!selectedSkill}
                className="flex-1 sm:flex-none shadow-lg gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Skill</span>
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default EditProfile;
