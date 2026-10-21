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
  Video,
  UploadCloud,
  Check,
  AlertCircle,
  Loader2,
  Trash2,
  Eye,
  PenSquare,
  Play,
  Film,
} from 'lucide-react';
import { communityService } from '../../services/community.service.js';
import { api } from '../../services/api.js';
import { SkillPicker } from '../common/SkillPicker.jsx';
import { SkillIcon } from '../common/SkillIcon.jsx';
import { Button } from '../common/Button.jsx';

export const ACHIEVEMENT_CATEGORIES = [
  { value: 'HACKATHON', label: 'Hackathon', icon: Trophy, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  { value: 'PROJECT', label: 'Project Launch', icon: Rocket, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' },
  { value: 'CERTIFICATE', label: 'Certification', icon: Award, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  { value: 'INTERNSHIP', label: 'Internship', icon: Briefcase, color: 'text-sky-400 bg-sky-500/10 border-sky-500/30' },
  { value: 'COMPETITION', label: 'Competition Win', icon: Medal, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
  { value: 'COURSE', label: 'Course Completed', icon: BookOpen, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' },
  { value: 'ACADEMIC', label: 'Academic Honor', icon: GraduationCap, color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' },
  { value: 'WORKSHOP', label: 'Workshop / Talk', icon: Users, color: 'text-teal-400 bg-teal-500/10 border-teal-500/30' },
  { value: 'MILESTONE', label: 'Milestone', icon: Sparkles, color: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  { value: 'OTHER', label: 'Other', icon: Bookmark, color: 'text-slate-400 bg-slate-800/60 border-slate-700' },
];

export function isVideoFile(fileOrUrl) {
  if (!fileOrUrl) return false;
  if (typeof fileOrUrl === 'string') {
    const cleanUrl = fileOrUrl.split('?')[0].toLowerCase();
    return cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.webm') || cleanUrl.endsWith('.mov') || cleanUrl.endsWith('.ogg');
  }
  return fileOrUrl.type?.startsWith('video/') || false;
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CreatePostModal({ isOpen, onClose, onPostCreated, authorProfile, initialMediaType = null }) {
  const [activeTab, setActiveTab] = useState('compose'); // 'compose' | 'preview'
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('PROJECT');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const dropzoneInputRef = useRef(null);

  // Load skill categories
  useEffect(() => {
    if (isOpen) {
      api.get('/skills/categories')
        .then((res) => setCategories(res.data || []))
        .catch(() => {});
      
      // Auto open picker if requested
      if (initialMediaType === 'photo' && photoInputRef.current) {
        setTimeout(() => photoInputRef.current?.click(), 150);
      } else if (initialMediaType === 'video' && videoInputRef.current) {
        setTimeout(() => videoInputRef.current?.click(), 150);
      }
    }
  }, [isOpen, initialMediaType]);

  // Clean previews on unmount
  useEffect(() => {
    return () => {
      mediaPreviews.forEach((item) => {
        if (item.url && item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
      });
    };
  }, [mediaPreviews]);

  if (!isOpen) return null;

  const handleFilesAdded = (filesToAdd) => {
    if (!filesToAdd.length) return;

    if (mediaFiles.length + filesToAdd.length > 4) {
      setError('You can attach a maximum of 4 media files per post.');
      return;
    }

    // Check size limit: 15MB per file (backend multer limit)
    for (const f of filesToAdd) {
      if (f.size > 15 * 1024 * 1024) {
        setError(`File "${f.name}" exceeds the 15MB upload limit.`);
        return;
      }
    }

    const newPreviewItems = filesToAdd.map((file) => ({
      url: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
      isVideo: file.type.startsWith('video/') || file.name.match(/\.(mp4|webm|mov)$/i),
    }));

    setMediaFiles((prev) => [...prev, ...filesToAdd]);
    setMediaPreviews((prev) => [...prev, ...newPreviewItems]);
    setError('');
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    handleFilesAdded(files);
    e.target.value = ''; // reset so user can re-select same file if needed
  };

  const removeMedia = (index) => {
    const previewToRevoke = mediaPreviews[index];
    if (previewToRevoke?.url && previewToRevoke.url.startsWith('blob:')) {
      URL.revokeObjectURL(previewToRevoke.url);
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
        setUploadProgress(25);
        const progressTimer = setInterval(() => {
          setUploadProgress((p) => (p < 85 ? p + 15 : p));
        }, 300);

        const uploadRes = await communityService.uploadMedia(mediaFiles);
        clearInterval(progressTimer);
        setUploadProgress(100);
        uploadedUrls = uploadRes.data?.mediaUrls || [];
        setUploadingMedia(false);
      }

      // Create post payload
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
      setUploadProgress(0);
    }
  };

  const selectedCategoryObj = ACHIEVEMENT_CATEGORIES.find((c) => c.value === category) || ACHIEVEMENT_CATEGORIES[0];
  const CategoryIcon = selectedCategoryObj.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/70 backdrop-blur-md animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className="relative w-full max-w-2xl bg-white dark:bg-[#0c1222] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6 text-slate-900 dark:text-slate-100 flex flex-col max-h-[92vh]"
      >
        {/* Hidden File Inputs */}
        <input
          type="file"
          ref={photoInputRef}
          onChange={handleFileChange}
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
        />
        <input
          type="file"
          ref={videoInputRef}
          onChange={handleFileChange}
          multiple
          accept="video/mp4,video/webm"
          className="hidden"
        />
        <input
          type="file"
          ref={dropzoneInputRef}
          onChange={handleFileChange}
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
          className="hidden"
        />

        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#080d1a]/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/25 border border-brand-400/30">
              <Trophy className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Share Campus Achievement
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-500/15 dark:bg-brand-500/20 text-brand-600 dark:text-brand-300 border border-brand-500/30">
                  Apex Community
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Showcase your projects, hackathons, and certifications</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Toggle */}
            <div className="flex bg-slate-200/80 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('compose')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'compose' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <PenSquare className="w-3.5 h-3.5" />
                Compose
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                  activeTab === 'preview' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2.5 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab Content: Compose */}
        {activeTab === 'compose' ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
            {/* Category Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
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
                          ? `${cat.color} ring-2 ring-brand-500/40 shadow-sm font-bold scale-102`
                          : 'bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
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
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Achievement Title <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">{title.length}/200</span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Won 1st Place at Smart Campus AI Hackathon 2026"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-all"
                required
              />
            </div>

            {/* Description */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Description & Key Takeaways <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">{description.length}/5000</span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Share the story behind this accomplishment. What tools did you use, what hurdles did you overcome, and what advice would you share with your peers?"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080d1a] focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 leading-relaxed resize-none transition-all"
                required
              />
            </div>

            {/* Skill Tags with SkillPicker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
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

            {/* Media Upload Section with Dedicated Controls */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Media Attachments (Photos & Videos)
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Add up to 4 photos or video recordings (up to 15MB each)</p>
                </div>
                <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400 bg-brand-500/10 px-2.5 py-1 rounded-xl border border-brand-500/20">
                  {mediaFiles.length} / 4 attached
                </span>
              </div>

              {/* Explicit Add Photo & Add Video Action Controls */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={mediaFiles.length >= 4}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-900/80 hover:bg-slate-200/80 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-brand-500/50 text-slate-800 dark:text-slate-200 hover:text-brand-600 dark:hover:text-white transition-all group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="w-7 h-7 rounded-lg bg-brand-500/15 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 group-hover:scale-110 flex items-center justify-center transition-transform">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold">Add Photo</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">JPG, PNG, WebP, GIF</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={mediaFiles.length >= 4}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-900/80 hover:bg-slate-200/80 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white transition-all group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 flex items-center justify-center transition-transform">
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold">Add Video</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">MP4, WebM (up to 15MB)</div>
                  </div>
                </button>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => dropzoneInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-brand-500/50 bg-slate-50/60 dark:bg-[#080d1a]/60 hover:bg-brand-500/5 rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group"
              >
                <div className="w-10 h-10 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 group-hover:bg-brand-500/20 text-slate-500 dark:text-slate-400 group-hover:text-brand-500 dark:group-hover:text-brand-400 flex items-center justify-center transition-colors">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">Click to browse files</span> or drag media here
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Supports images & full HD video clips</p>
              </div>

              {/* Upload Progress Bar */}
              {uploadingMedia && (
                <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-brand-500/30 space-y-2 animate-pulse">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-brand-600 dark:text-brand-300 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Uploading media attachments to campus server...
                    </span>
                    <span className="text-brand-600 dark:text-brand-400">{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-500 to-indigo-500 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Media Previews with Video/Image Badge and Playback */}
              {mediaPreviews.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  {mediaPreviews.map((item, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#080d1a] aspect-video flex flex-col justify-between shadow-lg"
                    >
                      {item.isVideo ? (
                        <video
                          src={item.url}
                          controls
                          className="w-full h-full object-cover"
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      )}

                      {/* Header Badge */}
                      <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[10px] font-semibold text-white pointer-events-none border border-white/10">
                        {item.isVideo ? (
                          <>
                            <Film className="w-3 h-3 text-indigo-400" />
                            <span>Video ({formatFileSize(item.size)})</span>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-3 h-3 text-brand-400" />
                            <span>Photo ({formatFileSize(item.size)})</span>
                          </>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeMedia(idx)}
                        className="absolute top-2 right-2 p-1.5 rounded-xl bg-black/70 backdrop-blur-md text-slate-300 hover:text-white hover:bg-rose-600 transition-colors border border-white/10"
                        title="Remove attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 shrink-0">
              <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || uploadingMedia}
                className="gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white rounded-xl shadow-lg shadow-brand-500/25 px-6 font-semibold"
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
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            <div className="bg-slate-50 dark:bg-[#080d1a] rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-md">
                  {authorProfile?.fullName?.charAt(0) || 'U'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{authorProfile?.fullName || 'Your Student Name'}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Just now • Campus Community</p>
                </div>
                <div className="ml-auto">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${selectedCategoryObj.color}`}>
                    <CategoryIcon className="w-3.5 h-3.5" />
                    {selectedCategoryObj.label}
                  </span>
                </div>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                {title || 'Achievement Title Preview'}
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed mb-4">
                {description || 'Your description will appear here...'}
              </p>

              {/* Skills preview */}
              {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {selectedSkills.map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <SkillIcon skillName={s.name} className="w-3.5 h-3.5 text-brand-500 dark:text-brand-400" />
                      {s.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Media preview */}
              {mediaPreviews.length > 0 && (
                <div className={`grid gap-2 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 ${mediaPreviews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  {mediaPreviews.map((item, i) => (
                    <div key={i} className="relative aspect-video bg-black/10 dark:bg-black/40">
                      {item.isVideo ? (
                        <video src={item.url} controls className="w-full h-full object-cover" />
                      ) : (
                        <img src={item.url} alt="Post preview" className="w-full h-full object-cover" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={() => setActiveTab('compose')}
                className="bg-brand-600 hover:bg-brand-500 text-white rounded-xl"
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
