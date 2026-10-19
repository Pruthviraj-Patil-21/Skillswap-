import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  BookOpen,
  Plus,
  Trash2,
  Check,
  Star,
  AlertCircle,
  Sparkles,
  Building2,
  Calendar,
  Mail,
  MessageSquare,
  Clock,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { SkillPicker } from '../../components/common/SkillPicker.jsx';
import { SkillIcon } from '../../components/common/SkillIcon.jsx';
import { AvatarUpload } from '../../components/common/AvatarUpload.jsx';

export function EditProfile() {
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState('');

  // Add Skill Modal
  const [addSkillModalOpen, setAddSkillModalOpen] = useState(false);
  const [skillType, setSkillType] = useState('TEACH');
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [proficiency, setProficiency] = useState('INTERMEDIATE');
  const [skillDescription, setSkillDescription] = useState('');
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillModalSuccess, setSkillModalSuccess] = useState('');
  const [skillModalError, setSkillModalError] = useState('');

  const fetchProfileAndCategories = async () => {
    try {
      setLoading(true);
      setError('');
      const [profRes, catRes] = await Promise.all([
        api.get('/profile/me'),
        api.get('/skills/categories'),
      ]);

      const profData = profRes.data || {};
      setProfile({
        ...profData,
        department: profData.department || user?.profile?.department || 'Computer Science & Engineering',
        year: profData.year || user?.profile?.year || '1st Year',
        bio: profData.bio || '',
        availability: profData.availability || '',
        contactPreference: profData.contactPreference || '',
      });

      const loadedCats = catRes.data || [];
      setCategories(loadedCats);
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileAndCategories();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setSaveSuccess(false);
    setError('');

    try {
      const department = (profile?.department || user?.profile?.department || 'Computer Science & Engineering').trim();
      const year = (profile?.year || user?.profile?.year || '1st Year').trim();
      const bio = (profile?.bio || '').trim();
      const availability = (profile?.availability || '').trim();
      const contactPreference = (profile?.contactPreference || '').trim();

      const payload = {
        department: department.length >= 2 ? department : 'Computer Science & Engineering',
        year: year.length >= 1 ? year : '1st Year',
        bio,
        availability,
      };

      if (contactPreference) {
        payload.contactPreference = contactPreference;
      }

      await api.patch('/profile/me', payload);

      setSaveSuccess(true);
      setError('');
      await refreshUser();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const errorMsg =
        err.errors?.map((e) => `${e.field ? `${e.field}: ` : ''}${e.message}`).join(', ') ||
        err.message ||
        'Failed to update profile.';
      setError(errorMsg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateCustomSkill = async (name, categoryId) => {
    const res = await api.post('/skills', {
      name: name.trim(),
      categoryId,
    });
    // Refresh categories so the new skill appears everywhere
    const catRes = await api.get('/skills/categories');
    setCategories(catRes.data || []);
    return res.data;
  };

  const handleAddSkillSubmit = async (e, keepOpen = false) => {
    if (e) e.preventDefault();
    if (!selectedSkill) {
      setSkillModalError('Please select a skill from the catalogue first.');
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
        err.errors?.map((e) => `${e.field ? `${e.field}: ` : ''}${e.message}`).join(', ') ||
        err.message ||
        'Failed to add skill.';
      setSkillModalError(errorMsg);
    } finally {
      setAddingSkill(false);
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
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Profile & Listed Skills
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal academic details and the skills you can exchange with peers
        </p>
      </div>

      <AnimatePresence>
        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-semibold text-emerald-800 flex items-center gap-2 shadow-xs"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Profile changes saved successfully!</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-800 flex items-start gap-2.5 shadow-xs"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Unable to save profile</p>
              <p className="mt-0.5 text-rose-700 font-normal">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Profile Form */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Student Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">Academic credentials & exchange preferences</p>
          </div>
          <Badge variant="brand" size="xs">
            Student Profile
          </Badge>
        </div>
        <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Profile Photo (Display Picture)
          </label>
          <AvatarUpload
            currentAvatarUrl={profile?.avatarUrl || user?.profile?.avatarUrl}
            userName={user?.fullName}
            onAvatarUpdated={(newUrl) => {
              setProfile((prev) => ({ ...prev, avatarUrl: newUrl }));
              refreshUser();
            }}
          />
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="fullName"
              label="Full Name"
              disabled
              value={user?.fullName || ''}
              helperText="Managed by campus registrar"
            />
            <Input
              id="email"
              label="College Email"
              disabled
              value={user?.email || ''}
              helperText="Institutional identity"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              id="dept"
              label="Department"
              value={profile?.department || 'Computer Science & Engineering'}
              onChange={(e) => setProfile({ ...profile, department: e.target.value })}
              options={[
                { value: 'Computer Science & Engineering', label: 'Computer Science & Engineering' },
                { value: 'Information Technology', label: 'Information Technology' },
                { value: 'Data Science & AI', label: 'Data Science & AI' },
                { value: 'Design & Media', label: 'Design & Media' },
                { value: 'Electronics & Communication', label: 'Electronics & Communication' },
                { value: 'Electrical Engineering', label: 'Electrical Engineering' },
                { value: 'Mechanical Engineering', label: 'Mechanical Engineering' },
                { value: 'Business Administration', label: 'Business Administration' },
              ]}
            />

            <Select
              id="yr"
              label="Year of Study"
              value={profile?.year || '1st Year'}
              onChange={(e) => setProfile({ ...profile, year: e.target.value })}
              options={[
                { value: '1st Year', label: '1st Year' },
                { value: '2nd Year', label: '2nd Year' },
                { value: '3rd Year', label: '3rd Year' },
                { value: '4th Year', label: '4th Year' },
                { value: 'Postgraduate / Master', label: 'Postgraduate' },
              ]}
            />
          </div>

          <Textarea
            id="bio"
            label="Biography"
            rows={3}
            maxLength={1000}
            placeholder="Tell fellow students about your academic interests, passion projects, and learning goals..."
            value={profile?.bio || ''}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            helperText={`${(profile?.bio || '').length}/1000 characters`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="availability"
              label="General Availability for Swaps"
              maxLength={255}
              placeholder="e.g. Mon & Wed after 5 PM, Weekends anytime"
              value={profile?.availability || ''}
              onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
              helperText={`${(profile?.availability || '').length}/255 characters`}
            />

            <Input
              id="contactPreference"
              label="Preferred Contact Method"
              maxLength={255}
              placeholder="e.g. Campus Chat, Discord: user#1234, or Email"
              value={profile?.contactPreference || ''}
              onChange={(e) => setProfile({ ...profile, contactPreference: e.target.value })}
              helperText={`${(profile?.contactPreference || '').length}/255 characters`}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={savingProfile}
              className="!rounded-xl shadow-xs"
            >
              Save Profile Details
            </Button>
          </div>
        </form>
      </motion.div>

      {/* Skills Offered (TEACH) */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Skills I Can Teach (Offered)</h2>
              <Badge variant="sky" size="xs">
                {offeredSkills.length} Listed
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              These appear in the campus skill discovery directory and AI peer recommendations
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSkillType('TEACH');
              setSelectedSkill(null);
              setSkillModalError('');
              setSkillModalSuccess('');
              setAddSkillModalOpen(true);
            }}
            className="gap-1.5 !rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill to Teach
          </Button>
        </div>

        {offeredSkills.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-2xl bg-slate-50/70 border border-dashed border-slate-200">
            <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">You haven't listed any skills you can teach yet.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Add programming languages, frameworks, design tools, or student skills you're confident sharing.
            </p>
            <button
              type="button"
              onClick={() => {
                setSkillType('TEACH');
                setSelectedSkill(null);
                setAddSkillModalOpen(true);
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold border border-brand-200/60 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Browse Skill Catalogue</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {offeredSkills.map((us) => (
              <div
                key={us.id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-brand-200 flex items-start justify-between gap-3 text-xs shadow-xs transition-colors group"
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
                      <span className="font-bold text-slate-900 text-sm truncate">{us.skill.name}</span>
                      <Badge variant="sky" size="xs">
                        {us.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium block mt-0.5">
                      {us.skill.category?.name}
                    </span>
                    {us.description && (
                      <p className="text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {us.description}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                  title="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skills Wanted (LEARN) */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Skills I Want to Learn (Wanted)</h2>
              <Badge variant="violet" size="xs">
                {wantedSkills.length} Listed
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Used by our AI vectorizer to find suitable peers who can teach you
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSkillType('LEARN');
              setSelectedSkill(null);
              setSkillModalError('');
              setSkillModalSuccess('');
              setAddSkillModalOpen(true);
            }}
            className="gap-1.5 !rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill to Learn
          </Button>
        </div>

        {wantedSkills.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-2xl bg-slate-50/70 border border-dashed border-slate-200">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">You haven't listed any skills you want to learn yet.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Find mentors or exchange partners for technologies, frameworks, or languages you want to master.
            </p>
            <button
              type="button"
              onClick={() => {
                setSkillType('LEARN');
                setSelectedSkill(null);
                setAddSkillModalOpen(true);
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold border border-violet-200/60 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Browse Skill Catalogue</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {wantedSkills.map((us) => (
              <div
                key={us.id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-violet-200 flex items-start justify-between gap-3 text-xs shadow-xs transition-colors group"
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
                      <span className="font-bold text-slate-900 text-sm truncate">{us.skill.name}</span>
                      <Badge variant="violet" size="xs">
                        {us.proficiency}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium block mt-0.5">
                      {us.skill.category?.name}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                  title="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Skill Modal with Searchable SkillPicker */}
      <Modal
        isOpen={addSkillModalOpen}
        onClose={() => setAddSkillModalOpen(false)}
        title={skillType === 'TEACH' ? 'Add Skill You Can Teach' : 'Add Skill You Want to Learn'}
      >
        <div className="space-y-4">
          <AnimatePresence>
            {skillModalSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2"
              >
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{skillModalSuccess}</span>
              </motion.div>
            )}

            {skillModalError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{skillModalError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Searchable Skill Picker */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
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
            />
          </div>

          {selectedSkill && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 flex items-center gap-3"
            >
              <SkillIcon
                skillName={selectedSkill.name}
                categoryName={selectedSkill.categoryName || selectedSkill.category?.name}
                size="md"
              />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-900 block truncate">
                  {selectedSkill.name}
                </span>
                <span className="text-[11px] text-slate-500 block truncate">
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

          <div className="pt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={addingSkill || !selectedSkill}
              onClick={(e) => handleAddSkillSubmit(e, true)}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-40 transition-colors"
            >
              + Add & Select Another
            </button>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAddSkillModalOpen(false)}
                disabled={addingSkill}
                className="!rounded-xl"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => handleAddSkillSubmit(e, false)}
                loading={addingSkill}
                disabled={!selectedSkill}
                className="!rounded-xl shadow-xs"
              >
                Save Skill
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default EditProfile;
