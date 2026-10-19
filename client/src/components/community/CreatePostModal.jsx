import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Trophy,
  Rocket,
  Award,
  Briefcase,
  Medal,
  BookOpen,
  GraduationCap,
  Users,
  Bookmark,
  Image as ImageIcon,
  UploadCloud,
  Check,
  AlertCircle,
  Loader2,
  Trash2,
  Eye,
  PenSquare,
} from 'lucide-react';
import { communityService } from '../../services/community.service.js';
import { api } from '../../services/api.js';
import { SkillPicker } from '../common/SkillPicker.jsx';
import { SkillIcon } from '../common/SkillIcon.jsx';
import { Button } from '../common/Button.jsx';
import { LiquidMetalButton } from '../ui/LiquidMetalButton.jsx';

export const ACHIEVEMENT_CATEGORIES = [
  { value: 'HACKATHON', label: 'Hackathon', icon: Trophy, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { value: 'PROJECT', label: 'Project Launch', icon: Rocket, color: 'text-brand-600 bg-brand-50 border-brand-200' },
  { value: 'CERTIFICATE', label: 'Certification', icon: Award, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { value: 'INTERNSHIP', label: 'Internship', icon: Briefcase, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { value: 'COMPETITION', label: 'Competition Win', icon: Medal, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { value: 'COURSE', label: 'Course Completed', icon: BookOpen, color: 'text-cyan-600 bg-cyan-50 border-cyan-200' },
  { value: 'ACADEMIC', label: 'Academic Honor', icon: GraduationCap, color: 'text-rose-600 bg-rose-50 border-rose-200' },
  { value: 'WORKSHOP', label: 'Workshop / Talk', icon: Users, color: 'text-teal-600 bg-teal-50 border-teal-200' },
  { value: 'MILESTONE', label: 'Milestone', icon: Sparkles, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { value: 'OTHER', label: 'Other', icon: Bookmark, color: 'text-slate-600 bg-slate-50 border-slate-200' },
];

export function CreatePostModal({ isOpen, onClose, onPostCreated, authorProfile }) {
  const [activeTab, setActiveTab] = useState('compose'); // 'compose' | 'preview'
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('PROJECT');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  // Load skill categories for skill selector
  useEffect(() => {
    if (isOpen) {
      api.get('/skills/categories')
        .then((res) => setCategories(res.data || []))
        .catch(() => {});
    }
  }, [isOpen]);

  // Clean previews on unmount
  useEffect(() => {
    return () => {
      mediaPreviews.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [mediaPreviews]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (mediaFiles.length + files.length > 4) {
      setError('You can attach a maximum of 4 images or media files.');
      return;
    }

    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setMediaFiles((prev) => [...prev, ...files]);
    setMediaPreviews((prev) => [...prev, ...newPreviews]);
    setError('');
  };

  const removeMedia = (index) => {
    const previewToRevoke = mediaPreviews[index];
    if (previewToRevoke && previewToRevoke.startsWith('blob:')) {
      URL.revokeObjectURL(previewToRevoke);
    }
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
    setMediaPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSelectSkill = (skill) => {
    if (selectedSkills.some((s) => s.id === skill.id)) return;
    setSelectedSkills([...selectedSkills, skill]);
  };

  const handleRemoveSkill = (skillId) => {
    setSelectedSkills(selectedSkills.filter((s) => s.id !== skillId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || title.trim().length < 2) {
      setError('Please provide a title with at least 2 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 5) {
      setError('Please describe your achievement (minimum 5 characters).');
      return;
    }

    try {
      setSubmitting(true);
      let uploadedUrls = [];

      // If media files were picked, upload them first
      if (mediaFiles.length > 0) {
        setUploadingMedia(true);
        const uploadRes = await communityService.uploadMedia(mediaFiles);
        uploadedUrls = uploadRes.data?.mediaUrls || [];
        setUploadingMedia(false);
      }

      // Create post
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        skillIds: selectedSkills.map((s) => s.id),
        mediaUrls: uploadedUrls,
      };

      const res = await communityService.createPost(payload);

      // Reset form
      setTitle('');
      setDescription('');
      setSelectedSkills([]);
      setMediaFiles([]);
      setMediaPreviews([]);
      setActiveTab('compose');

      if (onPostCreated) {
        onPostCreated(res.data);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to publish post. Please check details.');
    } finally {
      setSubmitting(false);
      setUploadingMedia(false);
    }
  };

  const selectedCategoryObj = ACHIEVEMENT_CATEGORIES.find((c) => c.value === category) || ACHIEVEMENT_CATEGORIES[0];
  const CategoryIcon = selectedCategoryObj.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden my-8"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Share Campus Achievement</h3>
              <p className="text-xs text-slate-500">Inspire peers, showcase completed work & celebrate wins</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Toggle */}
            <div className="flex bg-slate-200/70 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('compose')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'compose' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenSquare className="w-3.5 h-3.5" />
                Compose
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'preview' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab Content: Compose */}
        {activeTab === 'compose' ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {/* Category Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Achievement Category
              </label>
              <div className="flex flex-wrap gap-2">
                {ACHIEVEMENT_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                        isSelected
                          ? `${cat.color} ring-2 ring-brand-500/30 shadow-xs font-bold`
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Achievement Title <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">{title.length}/200</span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Won 1st Place at Smart Campus AI Hackathon 2026"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm font-medium text-slate-900 placeholder-slate-400"
                required
              />
            </div>

            {/* Description */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Description & Key Takeaways <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">{description.length}/5000</span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Share the story behind this accomplishment. What tools did you use, what hurdles did you overcome, and what advice would you share with your peers?"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm text-slate-900 placeholder-slate-400 leading-relaxed resize-none"
                required
              />
            </div>

            {/* Skill Tags with SkillPicker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tag Relevant Technologies & Skills
              </label>
              <SkillPicker
                categories={categories}
                selectedSkills={selectedSkills}
                onSelectSkill={handleSelectSkill}
                onRemoveSkill={handleRemoveSkill}
                placeholder="Search and tag skills used in this achievement..."
                allowCustomSkills={false}
              />
            </div>

            {/* Media Upload */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Add Images / Media (Max 4)
                </label>
                <span className="text-[11px] text-slate-400">{mediaFiles.length}/4</span>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-brand-400 bg-slate-50/50 hover:bg-brand-50/20 rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group"
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-brand-100 text-slate-500 group-hover:text-brand-600 flex items-center justify-center transition-colors">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div className="text-xs">
                  <span className="font-semibold text-brand-600 hover:underline">Click to upload</span> or drag images here
                </div>
                <p className="text-[11px] text-slate-400">JPG, PNG, WebP or GIF up to 15MB</p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4"
                  className="hidden"
                />
              </div>

              {/* Media Previews */}
              {mediaPreviews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                  {mediaPreviews.map((url, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
                      <img src={url} alt="Attachment preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeMedia(idx)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/70 text-white hover:bg-rose-600 transition-colors opacity-90 group-hover:opacity-100"
                        title="Remove image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || uploadingMedia}
                className="gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white rounded-xl shadow-md shadow-brand-500/20 px-6"
              >
                {submitting || uploadingMedia ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{uploadingMedia ? 'Uploading media...' : 'Publishing...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Publish Achievement</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          /* Tab Content: Preview */
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-200/80">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-brand-500 text-white font-bold flex items-center justify-center text-sm">
                  {authorProfile?.fullName?.charAt(0) || 'U'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{authorProfile?.fullName || 'Your Student Name'}</h4>
                  <p className="text-xs text-slate-500">Just now • Campus Community</p>
                </div>
                <div className="ml-auto">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${selectedCategoryObj.color}`}>
                    <CategoryIcon className="w-3.5 h-3.5" />
                    {selectedCategoryObj.label}
                  </span>
                </div>
              </div>

              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {title || 'Achievement Title Preview'}
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed mb-4">
                {description || 'Your description will appear here...'}
              </p>

              {/* Skills preview */}
              {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {selectedSkills.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 shadow-2xs">
                      <SkillIcon skillName={s.name} className="w-3.5 h-3.5" />
                      {s.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Media preview */}
              {mediaPreviews.length > 0 && (
                <div className="grid grid-cols-2 gap-2 rounded-xl overflow-hidden border border-slate-200">
                  {mediaPreviews.map((url, i) => (
                    <img key={i} src={url} alt="Post preview" className="w-full h-44 object-cover" />
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={() => setActiveTab('compose')}
                className="bg-brand-600 text-white rounded-xl"
              >
                Back to Editing
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
