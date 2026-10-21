import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Trash2, AlertCircle, Check, Loader2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { getMediaUrl, getInitials } from '../../utils/media.js';

export function AvatarUpload({
  currentAvatarUrl,
  currentUrl,
  userName = 'Student',
  onAvatarUpdated,
  onUploaded,
  className = '',
}) {
  const initialUrl = currentAvatarUrl || currentUrl || '';
  const [previewUrl, setPreviewUrl] = useState(initialUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  const notifyChange = (url) => {
    if (onAvatarUpdated) onAvatarUpdated(url);
    if (onUploaded) onUploaded(url);
  };

  // Sync if prop changes externally
  useEffect(() => {
    const nextUrl = currentAvatarUrl !== undefined ? currentAvatarUrl : currentUrl;
    if (nextUrl !== undefined) {
      setPreviewUrl(nextUrl || '');
    }
  }, [currentAvatarUrl, currentUrl]);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');

    // Format validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    // Size validation: 5 MB
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setError('Image file is too large. Maximum size allowed is 5 MB.');
      return;
    }

    // Immediate local preview
    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    // Upload to server
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await api.postFormData('/profile/avatar', formData);
      const serverUrl = res.data?.avatarUrl;
      if (!serverUrl) {
        throw new Error('Server did not return updated avatar reference.');
      }

      // Add cache-busting timestamp so browser reloads newly saved picture immediately
      const displayUrl = `${getMediaUrl(serverUrl)}?t=${Date.now()}`;
      setPreviewUrl(displayUrl);
      setSuccess('Profile picture updated successfully!');
      setTimeout(() => setSuccess(''), 3500);

      notifyChange(serverUrl);
    } catch (err) {
      setError(err.message || 'Failed to upload profile picture. Please try again.');
      setPreviewUrl(initialUrl);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setError('');
    setSuccess('');
    try {
      setUploading(true);
      await api.delete('/profile/avatar');
      setPreviewUrl('');
      setSuccess('Profile picture removed.');
      setTimeout(() => setSuccess(''), 3500);
      notifyChange(null);
    } catch (err) {
      setError(err.message || 'Failed to remove picture.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Clickable Avatar Circle */}
        <div
          className="relative group cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
          title="Click to change profile picture"
        >
          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-tr from-brand-600 to-indigo-600 ring-4 ring-slate-100 dark:ring-slate-800 shadow-md flex items-center justify-center text-white font-extrabold text-2xl select-none transition-transform group-hover:scale-102">
            {previewUrl ? (
              <img
                src={getMediaUrl(previewUrl)}
                alt={userName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className={`w-full h-full items-center justify-center bg-gradient-to-tr from-brand-600 to-indigo-600 ${
                previewUrl ? 'hidden' : 'flex'
              }`}
            >
              {getInitials(userName)}
            </div>
          </div>

          {/* Hover overlay */}
          <div className="absolute inset-0 rounded-2xl bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-semibold gap-1 backdrop-blur-2xs">
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-white" />
            ) : (
              <>
                <Camera className="w-5 h-5" />
                <span className="text-[10px]">Change</span>
              </>
            )}
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />

        {/* Action Controls & Guidelines */}
        <div className="space-y-2 text-center sm:text-left flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:hover:bg-brand-900/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30 text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </>
              )}
            </button>

            {previewUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/30 text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 border border-slate-200 dark:border-white/10 hover:border-rose-200 dark:hover:border-rose-500/30 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Upload your student profile photo (JPEG, PNG, or WebP). Maximum size 5 MB.
          </p>
        </div>
      </div>

      {/* Inline Feedback */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{success}</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AvatarUpload;
