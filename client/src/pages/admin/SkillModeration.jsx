import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Trash2,
  Edit2,
  Tag,
  Users,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  Filter,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { Input, Select, Textarea } from '../../components/common/Input.jsx';

export function SkillModeration() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'listings' | 'categories'
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Modals state
  const [addSkillOpen, setAddSkillOpen] = useState(false);
  const [editSkillOpen, setEditSkillOpen] = useState(false);
  const [deleteSkillOpen, setDeleteSkillOpen] = useState(false);
  const [targetSkill, setTargetSkill] = useState(null);

  const [addCategoryOpen, setAddCategoryOpen] = useState(false);

  const [moderateListingOpen, setModerateListingOpen] = useState(false);
  const [targetListing, setTargetListing] = useState(null);

  // Form states
  const [skillForm, setSkillForm] = useState({ name: '', categoryId: '', description: '' });
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', icon: 'BookOpen' });

  // Load skills and categories
  const fetchData = async () => {
    try {
      setLoading(true);
      const [skillsRes, catsRes] = await Promise.all([
        api.get('/admin/skills'),
        api.get('/skills/categories'),
      ]);
      setSkills(skillsRes.data || []);
      setCategories(catsRes.data || []);
    } catch (err) {
      console.error('[Skill Moderation Error]:', err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load skill catalog.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showNotification = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Add Skill
  const handleAddSkill = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/skills', skillForm);
      showNotification('success', `Skill "${skillForm.name}" created and vectorized.`);
      setAddSkillOpen(false);
      setSkillForm({ name: '', categoryId: '', description: '' });
      fetchData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to create skill.');
    } finally {
      setActionLoading(false);
    }
  };

  // Edit Skill
  const handleEditSkill = async (e) => {
    e.preventDefault();
    if (!targetSkill) return;
    setActionLoading(true);
    try {
      await api.patch(`/skills/${targetSkill.id}`, skillForm);
      showNotification('success', `Skill "${skillForm.name}" updated successfully.`);
      setEditSkillOpen(false);
      fetchData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to update skill.');
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Skill
  const handleDeleteSkill = async () => {
    if (!targetSkill) return;
    setActionLoading(true);
    try {
      await api.delete(`/skills/${targetSkill.id}`);
      showNotification('success', `Skill "${targetSkill.name}" removed from catalog.`);
      setDeleteSkillOpen(false);
      fetchData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to delete skill.');
    } finally {
      setActionLoading(false);
    }
  };

  // Add Category
  const handleAddCategory = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/skills/categories', categoryForm);
      showNotification('success', `Category "${categoryForm.name}" created.`);
      setAddCategoryOpen(false);
      setCategoryForm({ name: '', description: '', icon: 'BookOpen' });
      fetchData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to create category.');
    } finally {
      setActionLoading(false);
    }
  };

  // Moderate / Remove student user skill offering
  const handleModerateListing = async () => {
    if (!targetListing) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/user-skills/${targetListing.id}`);
      showNotification('success', `Student offering for "${targetListing.studentName}" moderated and removed.`);
      setModerateListingOpen(false);
      fetchData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to remove listing.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter skills
  const filteredSkills = skills.filter((s) => {
    const matchesSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = !selectedCategory || s.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Extract all student listings across skills
  const allListings = skills.flatMap((s) =>
    (s.userListings || []).map((ul) => ({
      ...ul,
      skillName: s.name,
      categoryName: s.categoryName,
    }))
  );

  const filteredListings = allListings.filter((l) => {
    const matchesSearch =
      !search ||
      l.studentName.toLowerCase().includes(search.toLowerCase()) ||
      l.studentEmail.toLowerCase().includes(search.toLowerCase()) ||
      l.skillName.toLowerCase().includes(search.toLowerCase()) ||
      (l.description && l.description.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  if (loading) return <LoadingSpinner fullPage message="Loading skill catalog & listings..." />;

  const isPlatformOrCollegeAdmin =
    user?.role === 'PLATFORM_ADMIN' || user?.role === 'COLLEGE_ADMIN';

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Skill Catalog & Offering Moderation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Curate verified academic skills, manage peer listing standards, and monitor AI embedding status
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'catalog' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSkillForm({
                  name: '',
                  categoryId: categories[0]?.id || '',
                  description: '',
                });
                setAddSkillOpen(true);
              }}
              className="gap-1.5 bg-violet-700 hover:bg-violet-800"
            >
              <Plus className="w-4 h-4" />
              Add Skill
            </Button>
          )}

          {activeTab === 'categories' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCategoryForm({ name: '', description: '', icon: 'BookOpen' });
                setAddCategoryOpen(true);
              }}
              className="gap-1.5 bg-violet-700 hover:bg-violet-800"
            >
              <Plus className="w-4 h-4" />
              New Category
            </Button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {feedback && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-[11px] underline font-medium hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => {
            setActiveTab('catalog');
            setSearch('');
          }}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'catalog'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Standardized Catalog ({skills.length})
        </button>

        <button
          onClick={() => {
            setActiveTab('listings');
            setSearch('');
          }}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'listings'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Student Skill Offerings ({allListings.length})
        </button>

        <button
          onClick={() => {
            setActiveTab('categories');
            setSearch('');
          }}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'categories'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Categories ({categories.length})
        </button>
      </div>

      {/* TAB 1: Catalog Skills */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <Card className="p-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search catalog skills by keyword or description..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {/* Table */}
          <Card className="p-0 overflow-hidden border-slate-200 shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Skill Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Embedding Vector</th>
                    <th className="px-4 py-3">Peer Teachers</th>
                    <th className="px-4 py-3">Learners</th>
                    <th className="px-4 py-3">Active Exchanges</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSkills.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No skills match the current search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredSkills.map((sk) => (
                      <tr key={sk.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{sk.name}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-xs">
                            {sk.description || 'No description provided.'}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <Badge variant="indigo" size="xs">
                            {sk.categoryName}
                          </Badge>
                        </td>

                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <Sparkles className="w-3 h-3 text-emerald-600" />
                            128-d Vector
                          </span>
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {sk.offeredCount} students
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {sk.wantedCount} students
                        </td>

                        <td className="px-4 py-3">
                          {sk.activeRequests > 0 ? (
                            <Badge variant="violet" size="xs">
                              {sk.activeRequests} Active
                            </Badge>
                          ) : (
                            <span className="text-slate-400 text-[11px]">None</span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setTargetSkill(sk);
                              setSkillForm({
                                name: sk.name,
                                categoryId: sk.categoryId,
                                description: sk.description || '',
                              });
                              setEditSkillOpen(true);
                            }}
                            className="text-slate-600 hover:text-slate-900"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setTargetSkill(sk);
                              setDeleteSkillOpen(true);
                            }}
                            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: Student Offerings Moderation */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <Card className="p-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search student skill offerings by student name, email, or skill..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </Card>

          <Card className="p-0 overflow-hidden border-slate-200 shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Skill & Category</th>
                    <th className="px-4 py-3">Listing Intent</th>
                    <th className="px-4 py-3">Proficiency</th>
                    <th className="px-4 py-3">Student Note / Description</th>
                    <th className="px-4 py-3">Account Status</th>
                    <th className="px-4 py-3 text-right">Moderation Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredListings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No student skill listings found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredListings.map((listing) => (
                      <tr key={listing.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{listing.studentName}</p>
                          <p className="text-[11px] font-mono text-slate-400">{listing.studentEmail}</p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{listing.skillName}</p>
                          <span className="text-[10px] text-slate-400">{listing.categoryName}</span>
                        </td>

                        <td className="px-4 py-3">
                          <Badge variant={listing.type === 'TEACH' ? 'emerald' : 'sky'} size="xs">
                            {listing.type === 'TEACH' ? 'Offering to Teach' : 'Looking to Learn'}
                          </Badge>
                        </td>

                        <td className="px-4 py-3 text-slate-700 font-medium">
                          {listing.proficiency}
                        </td>

                        <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                          {listing.description || <span className="text-slate-400 italic">No notes</span>}
                        </td>

                        <td className="px-4 py-3">
                          {listing.isSuspended ? (
                            <Badge variant="rose" size="xs">
                              Suspended
                            </Badge>
                          ) : (
                            <Badge variant="emerald" size="xs">
                              Active
                            </Badge>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          {isPlatformOrCollegeAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setTargetListing(listing);
                                setModerateListingOpen(true);
                              }}
                              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 text-[11px]"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Remove Listing
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: Categories Management */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Card key={cat.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 font-bold flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <Badge variant="violet" size="xs">
                  {cat.skills?.length || 0} skills
                </Badge>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 text-sm">{cat.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {cat.description || 'No description provided.'}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* MODAL: Add Skill */}
      <Modal isOpen={addSkillOpen} onClose={() => setAddSkillOpen(false)} title="Add Standardized Skill">
        <form onSubmit={handleAddSkill} className="space-y-4">
          <Input
            id="skillName"
            label="Skill Name"
            required
            placeholder="e.g. Next.js App Router"
            value={skillForm.name}
            onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
          />

          <Select
            id="skillCategory"
            label="Category"
            value={skillForm.categoryId}
            onChange={(e) => setSkillForm({ ...skillForm, categoryId: e.target.value })}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />

          <Textarea
            id="skillDesc"
            label="Catalog Description"
            rows={3}
            placeholder="Key concepts, frameworks, and topics covered..."
            value={skillForm.description}
            onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddSkillOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Create & Vectorize Skill
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Edit Skill */}
      <Modal isOpen={editSkillOpen} onClose={() => setEditSkillOpen(false)} title="Edit Skill Details">
        <form onSubmit={handleEditSkill} className="space-y-4">
          <Input
            id="editSkillName"
            label="Skill Name"
            required
            value={skillForm.name}
            onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
          />

          <Select
            id="editSkillCategory"
            label="Category"
            value={skillForm.categoryId}
            onChange={(e) => setSkillForm({ ...skillForm, categoryId: e.target.value })}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />

          <Textarea
            id="editSkillDesc"
            label="Catalog Description"
            rows={3}
            value={skillForm.description}
            onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditSkillOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Confirm Delete Skill (Destructive Confirmation Dialog) */}
      <Modal
        isOpen={deleteSkillOpen}
        onClose={() => setDeleteSkillOpen(false)}
        title="Confirm Skill Removal"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-800 space-y-1">
              <p className="font-bold">Are you sure you want to delete this skill from the catalog?</p>
              <p>
                Removing <span className="font-semibold">"{targetSkill?.name}"</span> will remove it from future student offerings. If active exchange requests exist, the deletion will be safely rejected by the backend.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteSkillOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteSkill}
              loading={actionLoading}
            >
              Confirm Deletion
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Add Category */}
      <Modal isOpen={addCategoryOpen} onClose={() => setAddCategoryOpen(false)} title="New Skill Category">
        <form onSubmit={handleAddCategory} className="space-y-4">
          <Input
            id="catName"
            label="Category Name"
            required
            placeholder="e.g. Cybersecurity & Cryptography"
            value={categoryForm.name}
            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
          />

          <Textarea
            id="catDesc"
            label="Description"
            rows={2}
            placeholder="Field description..."
            value={categoryForm.description}
            onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddCategoryOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={actionLoading}>
              Create Category
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Moderate Student Offering (Destructive Confirmation Dialog) */}
      <Modal
        isOpen={moderateListingOpen}
        onClose={() => setModerateListingOpen(false)}
        title="Moderate Student Skill Offering"
      >
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-bold">Take Disciplinary Action / Moderation</p>
              <p>
                You are removing the skill listing for <span className="font-semibold">{targetListing?.skillName}</span> posted by student <span className="font-semibold">{targetListing?.studentName}</span> ({targetListing?.studentEmail}).
              </p>
              <p className="text-[11px] text-amber-700">
                This action will be permanently recorded in the campus security audit log.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModerateListingOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleModerateListing}
              loading={actionLoading}
            >
              Confirm Removal
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
