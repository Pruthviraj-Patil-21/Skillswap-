import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Plus,
  Search,
  Filter,
  Trophy,
  Flame,
  Clock,
  RefreshCw,
  Layers,
  ChevronDown,
  X,
  Share2,
  Image as ImageIcon,
  Video,
  PenSquare,
  Award,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { communityService } from '../../services/community.service.js';
import { PostCard } from '../../components/community/PostCard.jsx';
import { CreatePostModal, ACHIEVEMENT_CATEGORIES } from '../../components/community/CreatePostModal.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.jsx';

export function CommunityFeed() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'ALL');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'latest'); // 'latest' | 'popular'
  const [activeSkillId, setActiveSkillId] = useState(searchParams.get('skillId') || '');

  // Pagination
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });

  // Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [modalInitialMedia, setModalInitialMedia] = useState(null); // 'photo' | 'video' | null

  const fetchPosts = useCallback(
    async (page = 1, append = false) => {
      try {
        if (!append) setLoading(true);
        setError('');

        const params = {
          page,
          limit: 12,
          sort: sortBy,
        };

        if (selectedCategory !== 'ALL') params.category = selectedCategory;
        if (searchQuery.trim()) params.search = searchQuery.trim();
        if (activeSkillId) params.skillId = activeSkillId;

        const res = await communityService.getPosts(params);
        const { posts: newPosts, pagination: pag } = res.data;

        if (append) {
          setPosts((prev) => [...prev, ...newPosts]);
        } else {
          setPosts(newPosts || []);
        }

        setPagination(pag || { page, limit: 12, total: 0, totalPages: 1 });
      } catch (err) {
        setError(err.message || 'Failed to load community achievements.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, searchQuery, sortBy, activeSkillId]
  );

  useEffect(() => {
    fetchPosts(1);
  }, [fetchPosts]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPosts(1);
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
  };

  const handlePostDeleted = (deletedPostId) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
    setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
  };

  const handleSkillFilter = (skillId) => {
    setActiveSkillId(skillId);
  };

  const openCreateModalWith = (mediaType = null) => {
    setModalInitialMedia(mediaType);
    setIsCreateModalOpen(true);
  };

  const allCategories = [
    { value: 'ALL', label: 'All Achievements', icon: Sparkles },
    ...ACHIEVEMENT_CATEGORIES,
  ];

  return (
    <div className="max-w-5xl mx-auto px-2 sm:px-4 lg:px-6 py-4 space-y-6 animate-fade-in text-neutral-950">
      {/* Top Banner / Hero Header */}
      <div className="relative overflow-hidden rounded-[28px] sm:rounded-[36px] bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] p-6 sm:p-10 text-neutral-950 shadow-xs">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black text-white text-[11px] font-semibold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Campus Achievement & Project Feed</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-neutral-950 leading-tight font-display">
              Celebrate Wins & Student Milestones
            </h1>
            <p className="text-sm sm:text-base text-neutral-700 font-medium leading-relaxed">
              Explore hackathon victories, certifications, research breakthroughs, and open-source projects built by your peers across Apex Institute.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <button
              type="button"
              onClick={() => openCreateModalWith(null)}
              className="inline-flex items-center gap-2 bg-black hover:bg-neutral-800 text-white rounded-full shadow-xs px-6 py-3 font-semibold text-xs sm:text-sm transition-all hover:scale-105 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Share Achievement</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick-Post Composer Bar */}
      <div className="bg-[#dedad1]/85 backdrop-blur-md rounded-[24px] border border-black/[0.08] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-neutral-900 text-white font-bold flex items-center justify-center shrink-0 shadow-xs">
          {user?.fullName?.charAt(0) || 'U'}
        </div>

        <button
          onClick={() => openCreateModalWith(null)}
          className="flex-1 w-full text-left px-5 py-3 rounded-full bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/10 hover:border-black/20 text-neutral-600 hover:text-neutral-950 text-xs sm:text-sm font-medium transition-all"
        >
          Share a project demo, hackathon win, photo, or certification...
        </button>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => openCreateModalWith('photo')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-black/5 text-neutral-800 text-xs font-semibold transition-colors shadow-2xs"
          >
            <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>Photo</span>
          </button>
          <button
            onClick={() => openCreateModalWith('video')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-black/5 text-neutral-800 text-xs font-semibold transition-colors shadow-2xs"
          >
            <Video className="w-3.5 h-3.5 text-purple-600" />
            <span>Video</span>
          </button>
          <button
            onClick={() => openCreateModalWith(null)}
            className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-black hover:bg-neutral-800 text-white text-xs font-semibold transition-colors shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Post</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#dedad1]/85 backdrop-blur-md rounded-[24px] border border-black/[0.08] p-4 sm:p-5 shadow-xs space-y-4">
        {/* Top Controls: Search + Sort Toggle + Refresh */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search achievements, technologies, or keywords..."
              className="w-full pl-11 pr-10 py-2.5 text-xs sm:text-sm rounded-full border border-black/10 bg-[#ebe8e2]/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black text-neutral-950 placeholder:text-neutral-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-900"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort & Refresh controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sort Toggle */}
            <div className="flex bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/10 p-1 rounded-full text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSortBy('latest')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all ${
                  sortBy === 'latest'
                    ? 'bg-black text-white shadow-xs'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Latest</span>
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all ${
                  sortBy === 'popular'
                    ? 'bg-black text-white shadow-xs'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Popular</span>
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-full text-neutral-700 hover:text-black hover:bg-black/5 transition-colors border border-black/10 bg-[#ebe8e2]/80 backdrop-blur-sm cursor-pointer"
              title="Refresh feed"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-neutral-900' : ''}`} />
            </button>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar pt-1">
          {allCategories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                  isSelected
                    ? 'bg-black text-white border-black shadow-xs font-bold'
                    : 'bg-[#ebe8e2]/80 backdrop-blur-sm text-neutral-800 border-black/5 hover:bg-white hover:text-black'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Skill Filter indicator */}
        {activeSkillId && (
          <div className="flex items-center gap-2 pt-2 text-xs text-neutral-600">
            <span>Filtered by tagged skill</span>
            <button
              onClick={() => setActiveSkillId('')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-neutral-900 border border-black/10 font-semibold hover:bg-black hover:text-white transition-colors"
            >
              <span>Clear skill filter</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Feed Content */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center">
          <LoadingSpinner size="lg" message="Loading campus achievements..." />
        </div>
      ) : error ? (
        <div className="p-8 rounded-[24px] bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => fetchPosts(1)}
            className="px-5 py-2 rounded-full border border-black/15 text-xs font-semibold bg-white text-neutral-900 hover:bg-black hover:text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="p-12 rounded-[28px] bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.08] text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-full bg-white/90 border border-black/5 text-amber-500 flex items-center justify-center mx-auto shadow-2xs">
            <Trophy className="w-7 h-7 text-amber-500" />
          </div>
          <h3 className="text-lg font-bold text-neutral-950 font-display">No achievements found</h3>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto font-medium">
            {searchQuery || selectedCategory !== 'ALL' || activeSkillId
              ? 'No matching achievements found for current filters. Try resetting filters or searching for other keywords.'
              : 'Be the very first student to post an achievement, project demo, or hackathon victory!'}
          </p>
          <button
            type="button"
            onClick={() => openCreateModalWith(null)}
            className="inline-flex items-center gap-2 bg-black hover:bg-neutral-800 text-white rounded-full px-6 py-2.5 text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Share Achievement</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={user?.id}
              onPostDeleted={handlePostDeleted}
              onSkillClick={handleSkillFilter}
            />
          ))}

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchPosts(pagination.page - 1)}
                className="px-5 py-2 rounded-full border border-black/15 text-neutral-800 hover:text-black hover:border-black text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-white/80 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-neutral-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchPosts(pagination.page + 1)}
                className="px-5 py-2 rounded-full border border-black/15 text-neutral-800 hover:text-black hover:border-black text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-white/80 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create Achievement Modal */}
      <CreatePostModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setModalInitialMedia(null);
        }}
        onPostCreated={handlePostCreated}
        authorProfile={user}
        initialMediaType={modalInitialMedia}
      />
    </div>
  );
}
