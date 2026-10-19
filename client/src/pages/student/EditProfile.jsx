import React, { useState, useEffect } from 'react';
import { User, BookOpen, Plus, Trash2, Check, Star, AlertCircle } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';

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
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [proficiency, setProficiency] = useState('INTERMEDIATE');
  const [skillDescription, setSkillDescription] = useState('');
  const [addingSkill, setAddingSkill] = useState(false);

  // New skill creation state
  const [isCreatingNewSkill, setIsCreatingNewSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategoryId, setNewSkillCategoryId] = useState('');

  const fetchProfileAndCategories = async () => {
    try {
      setLoading(true);
      const [profRes, catRes] = await Promise.all([
        api.get('/profile/me'),
        api.get('/skills/categories'),
      ]);
      setProfile(profRes.data);
      setCategories(catRes.data || []);
      if (catRes.data && catRes.data.length > 0 && catRes.data[0].skills.length > 0) {
        setSelectedSkillId(catRes.data[0].skills[0].id);
        setNewSkillCategoryId(catRes.data[0].id);
      }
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

    try {
      await api.patch('/profile/me', {
        department: profile.department,
        year: profile.year,
        bio: profile.bio,
        availability: profile.availability,
        contactPreference: profile.contactPreference,
      });

      setSaveSuccess(true);
      await refreshUser();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      alert(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    setAddingSkill(true);

    try {
      let finalSkillId = selectedSkillId;

      if (isCreatingNewSkill) {
        if (!newSkillName.trim()) throw new Error('Skill name is required');
        const createdSkill = await api.post('/skills', {
          name: newSkillName.trim(),
          categoryId: newSkillCategoryId,
        });
        finalSkillId = createdSkill.data.id;
      }

      await api.post('/skills/my-skills', {
        skillId: finalSkillId,
        type: skillType,
        proficiency,
        description: skillDescription,
      });

      setAddSkillModalOpen(false);
      setIsCreatingNewSkill(false);
      setNewSkillName('');
      setSkillDescription('');
      fetchProfileAndCategories();
      await refreshUser();
    } catch (err) {
      alert(err.message || 'Failed to add skill.');
    } finally {
      setAddingSkill(false);
    }
  };

  const handleRemoveSkill = async (userSkillId) => {
    if (!window.confirm('Are you sure you want to remove this skill from your profile?')) return;
    try {
      await api.delete(`/skills/my-skills/${userSkillId}`);
      fetchProfileAndCategories();
      await refreshUser();
    } catch (err) {
      alert(err.message || 'Failed to remove skill.');
    }
  };

  if (loading) return <LoadingSpinner fullPage message="Loading your profile..." />;

  const offeredSkills = profile?.skills?.filter((s) => s.type === 'TEACH') || [];
  const wantedSkills = profile?.skills?.filter((s) => s.type === 'LEARN') || [];

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile & Listed Skills</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal details and skills you can teach or want to learn
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Profile changes saved successfully!</span>
        </div>
      )}

      {/* Main Profile Form */}
      <Card className="p-6 sm:p-8 space-y-6">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
          Student Details
        </h2>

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
              value={profile?.department || ''}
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
              value={profile?.year || ''}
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
            placeholder="Tell fellow students about your academic interests and passion projects..."
            value={profile?.bio || ''}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
          />

          <Input
            id="availability"
            label="General Availability for Swaps"
            placeholder="e.g. Mon & Wed after 5 PM, Weekends anytime"
            value={profile?.availability || ''}
            onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
          />

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" loading={savingProfile}>
              Save Profile Details
            </Button>
          </div>
        </form>
      </Card>

      {/* Skills Offered (TEACH) */}
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Skills I Can Teach (Offered)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              These appear in the campus skill discovery directory and AI recommendations
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSkillType('TEACH');
              setAddSkillModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill to Teach
          </Button>
        </div>

        {offeredSkills.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            You haven't listed any skills you can teach yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {offeredSkills.map((us) => (
              <div
                key={us.id}
                className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50 flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{us.skill.name}</span>
                    <Badge variant="sky" size="xs">
                      {us.proficiency}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">{us.skill.category.name}</span>
                  {us.description && <p className="text-slate-600 mt-1 line-clamp-2">{us.description}</p>}
                </div>
                <button
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Skills Wanted (LEARN) */}
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Skills I Want to Learn (Wanted)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Used by our AI vectorizer to find suitable peers who can teach you
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSkillType('LEARN');
              setAddSkillModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill to Learn
          </Button>
        </div>

        {wantedSkills.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            You haven't listed any skills you want to learn yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {wantedSkills.map((us) => (
              <div
                key={us.id}
                className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50 flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{us.skill.name}</span>
                    <Badge variant="violet" size="xs">
                      {us.proficiency}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">{us.skill.category.name}</span>
                </div>
                <button
                  onClick={() => handleRemoveSkill(us.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Remove skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add Skill Modal */}
      <Modal
        isOpen={addSkillModalOpen}
        onClose={() => setAddSkillModalOpen(false)}
        title={skillType === 'TEACH' ? 'Add Skill You Can Teach' : 'Add Skill You Want to Learn'}
      >
        <form onSubmit={handleAddSkill} className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">Skill Selection</label>
            <button
              type="button"
              onClick={() => setIsCreatingNewSkill(!isCreatingNewSkill)}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              {isCreatingNewSkill ? 'Select from catalog' : '+ Create custom skill'}
            </button>
          </div>

          {isCreatingNewSkill ? (
            <div className="space-y-3 p-3 bg-brand-50/50 rounded-lg border border-brand-100">
              <Input
                id="newSkillName"
                label="Custom Skill Name"
                placeholder="e.g. Next.js, Rust, Blender"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                required
              />
              <Select
                id="newSkillCat"
                label="Category"
                value={newSkillCategoryId}
                onChange={(e) => setNewSkillCategoryId(e.target.value)}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
          ) : (
            <div>
              <select
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                required
              >
                {categories.map((cat) => (
                  <optgroup key={cat.id} label={cat.name}>
                    {cat.skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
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

          <Textarea
            id="skillDesc"
            label="Description & What You Can Offer"
            rows={3}
            placeholder="e.g. Can walk through project setup, state management, and practical coding exercises..."
            value={skillDescription}
            onChange={(e) => setSkillDescription(e.target.value)}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddSkillModalOpen(false)}
              disabled={addingSkill}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={addingSkill}>
              Save Skill
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
