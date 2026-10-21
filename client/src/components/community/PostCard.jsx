import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  MessageCircle,
  Share2,
  Trash2,
  MoreVertical,
  Check,
  Send,
  AlertCircle,
  Loader2,
  ExternalLink,
  Tag,
  Film,
  Image as ImageIcon,
  Maximize2,
  X,
} from 'lucide-react';
import { communityService } from '../../services/community.service.js';
import { ACHIEVEMENT_CATEGORIES, isVideoFile } from './CreatePostModal.jsx';
import { SkillIcon } from '../common/SkillIcon.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';

function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function PostCard({
  post,
  currentUserId,
  onPostDeleted,
  onSkillClick,
}) {
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [isLiking, setIsLiking] = useState(false);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  const [copiedLink, setCopiedLink] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [expandedText, setExpandedText] = useState(false);
  const [activeMediaModal, setActiveMediaModal] = useState(null);

  const isAuthor = currentUserId && (post.authorId === currentUserId || post.author?.id === currentUserId);

  const categoryObj = ACHIEVEMENT_CATEGORIES.find((c) => c.value === post.category) || ACHIEVEMENT_CATEGORIES[9];
  const CategoryIcon = categoryObj.icon;

  const handleToggleLike = async () => {
    if (isLiking) return;
    const prevLiked = isLiked;
    const prevCount = likesCount;

    // Optimistic UI update
    setIsLiked(!prevLiked);
    setLikesCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);
    setIsLiking(true);

    try {
      const res = await communityService.toggleLike(post.id);
      setIsLiked(res.data.liked);
      setLikesCount(res.data.likesCount);
    } catch (err) {
      // Revert on error
      setIsLiked(prevLiked);
      setLikesCount(prevCount);
    } finally {
      setIsLiking(false);
    }
  };

  const handleToggleComments = async () => {
    if (!showComments && comments.length === 0 && commentsCount > 0) {
      setLoadingComments(true);
      try {
        const res = await communityService.getPostById(post.id);
        if (res.data?.comments) {
          setComments(res.data.comments);
        }
      } catch (err) {
        // silent fail
      } finally {
        setLoadingComments(false);
      }
    }
    setShowComments(!showComments);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || submittingComment) return;

    try {
      setSubmittingComment(true);
      const res = await communityService.addComment(post.id, newComment.trim());
      setComments((prev) => [...prev, res.data]);
      setCommentsCount((prev) => prev + 1);
      setNewComment('');
    } catch (err) {
      // Error handling
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await communityService.deleteComment(post.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      // Error handling
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this achievement post?')) return;

    try {
      setIsDeleting(true);
      await communityService.deletePost(post.id);
      if (onPostDeleted) {
        onPostDeleted(post.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to delete post');
    } finally {
      setIsDeleting(false);
      setShowMenu(false);
    }
  };

  const handleCopyLink = () => {
    const postUrl = `${window.location.origin}/student/community?postId=${post.id}`;
    navigator.clipboard.writeText(postUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const authorInitials = post.author?.fullName
    ? post.author.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const isLongDescription = post.description && post.description.length > 280;

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className="bg-white dark:bg-[#0c1222]/90 rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-xs dark:shadow-glass backdrop-blur-xl hover:border-slate-300 dark:hover:border-slate-700/80 transition-all overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Post Header */}
        <div className="p-5 sm:p-6 pb-3">
          <div className="flex items-start justify-between gap-3">
            {/* Author info */}
            <div className="flex items-center gap-3">
              <Link
                to={`/student/profile/${post.author?.id || post.authorId}`}
                className="relative shrink-0 group"
              >
                {post.author?.profile?.avatarUrl ? (
                  <img
                    src={getMediaUrl(post.author.profile.avatarUrl)}
                    alt={post.author.fullName}
                    className="w-11 h-11 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-800 group-hover:ring-brand-400 transition-all shadow-md"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-slate-200 dark:ring-slate-800 group-hover:ring-brand-400 transition-all shadow-md">
                    {authorInitials}
                  </div>
                )}
              </Link>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/student/profile/${post.author?.id || post.authorId}`}
                    className="font-bold text-slate-900 dark:text-white text-sm hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {post.author?.fullName || 'Campus Peer'}
                  </Link>
                  {post.author?.profile?.department && (
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-full">
                      {post.author.profile.department}
                      {post.author.profile.year ? ` • Year ${post.author.profile.year}` : ''}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatRelativeTime(post.createdAt)}
                </p>
              </div>
            </div>

            {/* Right side: Category badge & menu */}
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border ${categoryObj.color}`}
              >
                <CategoryIcon className="w-3.5 h-3.5" />
                {categoryObj.label}
              </span>

              {isAuthor && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    aria-label="Post options"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {showMenu && (
                    <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-[#080d1a] rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 z-20 animate-fade-in">
                      <button
                        type="button"
                        onClick={handleDeletePost}
                        disabled={isDeleting}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-colors text-left"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isDeleting ? 'Deleting...' : 'Delete Post'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Post Title */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-3.5 tracking-tight leading-snug">
            {post.title}
          </h3>

          {/* Post Description */}
          <div className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="whitespace-pre-line">
              {isLongDescription && !expandedText
                ? `${post.description.slice(0, 280)}...`
                : post.description}
            </p>
            {isLongDescription && (
              <button
                type="button"
                onClick={() => setExpandedText(!expandedText)}
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 mt-1"
              >
                {expandedText ? 'Show less' : 'Read full story'}
              </button>
            )}
          </div>

          {/* Skill Tags */}
          {post.skills && post.skills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2">
              {post.skills.map((item) => {
                const skillName = item.skill?.name || 'Skill';
                const skillId = item.skill?.id || item.skillId;
                return (
                  <button
                    key={item.id || skillId}
                    type="button"
                    onClick={() => onSkillClick && onSkillClick(skillId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-brand-50 dark:hover:bg-brand-500/10 border border-slate-200 dark:border-slate-800 hover:border-brand-400 dark:hover:border-brand-500/30 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 transition-all shadow-xs group"
                  >
                    <SkillIcon skillName={skillName} className="w-3.5 h-3.5 text-slate-500 group-hover:text-brand-500" />
                    <span>{skillName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Media Attachments Preview: Full Dual Photo & Video Support */}
        {post.mediaUrls && post.mediaUrls.length > 0 && (
          <div className="px-5 sm:px-6 py-2">
            <div
              className={`grid gap-2.5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#080d1a] ${
                post.mediaUrls.length === 1
                  ? 'grid-cols-1'
                  : post.mediaUrls.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : post.mediaUrls.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-2'
              }`}
            >
              {post.mediaUrls.map((url, i) => {
                const isVideo = isVideoFile(url);
                const resolvedUrl = getMediaUrl(url);
                return (
                  <div key={i} className="relative group overflow-hidden bg-black/60 aspect-video flex items-center justify-center">
                    {isVideo ? (
                      <video
                        src={resolvedUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        onClick={() => setActiveMediaModal(resolvedUrl)}
                        className="w-full h-full cursor-pointer relative"
                      >
                        <img
                          src={resolvedUrl}
                          alt={`Achievement attachment ${i + 1}`}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <span className="p-2 rounded-xl bg-black/70 backdrop-blur-md text-white shadow-md border border-white/10">
                            <Maximize2 className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Media Type Indicator Badge */}
                    <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-[10px] font-semibold text-white pointer-events-none border border-white/10">
                      {isVideo ? (
                        <>
                          <Film className="w-3 h-3 text-indigo-400" />
                          <span>Video</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-3 h-3 text-brand-400" />
                          <span>Photo</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Post Footer Actions */}
        <div className="px-5 sm:px-6 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 bg-slate-50/60 dark:bg-[#080d1a]/50">
          <div className="flex items-center gap-4">
            {/* Like button with spring micro-interaction */}
            <motion.button
              whileTap={{ scale: 0.88 }}
              type="button"
              onClick={handleToggleLike}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
                isLiked
                  ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 transition-colors ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span>{likesCount}</span>
            </motion.button>

            {/* Comment button */}
            <button
              type="button"
              onClick={handleToggleComments}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
                showComments
                  ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/15 border border-brand-200 dark:border-brand-500/30'
                  : 'text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>{commentsCount}</span>
            </button>
          </div>

          {/* Share button */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        {/* Comments Section Drawer */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080d1a] overflow-hidden"
            >
              <div className="p-5 space-y-4">
                {/* Comment Input */}
                <form onSubmit={handleAddComment} className="flex gap-2.5">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Congratulate or ask about their project..."
                    className="flex-1 px-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim() || submittingComment}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50 transition-colors shadow-xs"
                  >
                    {submittingComment ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Send</span>
                  </button>
                </form>

                {/* Comments List */}
                {loadingComments ? (
                  <div className="py-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" />
                    <span>Loading comments...</span>
                  </div>
                ) : comments.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-3">
                    No comments yet. Be the first to applaud this milestone!
                  </p>
                ) : (
                  <div className="space-y-3 pt-1">
                    {comments.map((comment) => {
                      const isCommentAuthor = currentUserId && (comment.authorId === currentUserId || comment.author?.id === currentUserId);
                      return (
                        <div
                          key={comment.id}
                          className="flex items-start justify-between gap-2.5 p-3 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 text-xs shadow-2xs"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {comment.author?.fullName?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {comment.author?.fullName || 'Peer'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatRelativeTime(comment.createdAt)}
                                </span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                                {comment.content}
                              </p>
                            </div>
                          </div>

                          {(isCommentAuthor || isAuthor) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                              title="Delete comment"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.article>

      {/* Full Size Image Preview Modal */}
      {activeMediaModal && (
        <div
          onClick={() => setActiveMediaModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={activeMediaModal}
              alt="Full size view"
              className="max-h-[85vh] w-auto rounded-2xl shadow-2xl border border-slate-800 object-contain"
            />
            <button
              onClick={() => setActiveMediaModal(null)}
              className="absolute top-3 right-3 p-2 rounded-xl bg-black/70 text-white hover:bg-rose-600 transition-colors border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
