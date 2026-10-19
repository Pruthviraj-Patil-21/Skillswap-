import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Trash2, AlertCircle, Check, Loader2 } from 'lucide-react';
import { api } from '../../services/api.js';

export function AvatarUpload({
  currentAvatarUrl,
  userName = 'Student',
  onAvatarUpdated,
  className = '',
}) {
  const [previewUrl, setPreviewUrl] = useState(currentAvatarUrl || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  // Sync if prop changes externally
  React.useEffect(() => {
    if (currentAvatarUrl !== undefined) {
      setPreviewUrl(currentAvatarUrl || '');
    }
  }, [currentAvatarUrl]);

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
      const serverUrl = res.data?.avatarUrl || localPreview;
      setPreviewUrl(serverUrl);
      setSuccess('Profile picture updated successfully!');
      setTimeout(() => setSuccess(''), 3000);

      if (onAvatarUpdated) {
        onAvatarUpdated(serverUrl);
      }
    } catch (err) {
      setError(err.message || 'Failed to upload image. Please try again.');
      setPreviewUrl(currentAvatarUrl || '');
    } finally {
      setUploading(false);
      // Reset input value to allow re-selecting same file if desired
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
      setTimeout(() => setSuccess(''), 3000);

      if (onAvatarUpdated) {
        onAvatarUpdated(null);
      }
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
        <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-tr from-brand-600 to-indigo-600 ring-4 ring-slate-100 shadow-md flex items-center justify-center text-white font-extrabold text-3xl select-none transition-transform group-hover:scale-102">
            {previewUrl ? (
              <img
                src={previewUrl}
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
              {userName?.charAt(0) || 'S'}
            </div>
          </div>

          {/* Hover overlay */}
          <div className="absolute inset-0 rounded-2xl bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-semibold gap-1 backdrop-blur-2xs">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                </>
              )}
            </button>

            {previewUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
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
            className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AvatarUpload;
