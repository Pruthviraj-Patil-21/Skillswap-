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
import { Button } from '../../components/common/Button.jsx';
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in text-slate-900 dark:text-slate-100">
      {/* Top Banner / Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-indigo-800 to-slate-950 p-6 sm:p-10 text-white shadow-2xl border border-brand-500/30">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-brand-400/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-brand-200">
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span>Campus Achievement & Project Feed</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight font-display">
              Celebrate Wins & Student Milestones
            </h1>
            <p className="text-sm sm:text-base text-slate-200 font-normal leading-relaxed">
              Explore hackathon victories, certifications, research breakthroughs, and open-source projects built by your peers across Apex Institute.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <Button
              onClick={() => openCreateModalWith(null)}
              className="gap-2 bg-gradient-to-r from-brand-500 via-indigo-600 to-violet-600 hover:from-brand-400 hover:to-indigo-500 text-white rounded-2xl shadow-lg shadow-brand-500/30 px-6 py-3 font-semibold text-sm transform hover:-translate-y-0.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Share Achievement</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Quick-Post Composer Bar */}
      <div className="bg-white dark:bg-[#0c1222]/90 rounded-3xl border border-slate-200 dark:border-slate-800/80 p-4 sm:p-5 shadow-sm dark:shadow-glass backdrop-blur-xl flex flex-col sm:flex-row items-center gap-4">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold flex items-center justify-center shrink-0 shadow-md">
          {user?.fullName?.charAt(0) || 'U'}
        </div>

        <button
          onClick={() => openCreateModalWith(null)}
          className="flex-1 w-full text-left px-4 py-3 rounded-2xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs sm:text-sm font-medium transition-all"
        >
          Share a project demo, hackathon win, photo, or certification...
        </button>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => openCreateModalWith('photo')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5 text-brand-500 dark:text-brand-400" />
            <span>Photo</span>
          </button>
          <button
            onClick={() => openCreateModalWith('video')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition-colors"
          >
            <Video className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>Video</span>
          </button>
          <button
            onClick={() => openCreateModalWith(null)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors shadow-md shadow-brand-500/20"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Post</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#0c1222]/90 rounded-3xl border border-slate-200 dark:border-slate-800/80 p-4 sm:p-5 shadow-sm dark:shadow-glass backdrop-blur-xl space-y-4">
        {/* Top Controls: Search + Sort Toggle + Refresh */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search achievements, technologies, or keywords..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080d1a] focus:bg-white dark:focus:bg-[#0c1222] focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort & Refresh controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sort Toggle */}
            <div className="flex bg-slate-100 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-1 rounded-2xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSortBy('latest')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all ${
                  sortBy === 'latest'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Latest</span>
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all ${
                  sortBy === 'popular'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Popular</span>
              </button>
            </div>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-2xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#080d1a]"
              title="Refresh feed"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
          {allCategories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                  isSelected
                    ? 'bg-brand-600 text-white border-brand-500 shadow-sm font-bold'
                    : 'bg-slate-100 dark:bg-[#080d1a] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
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
          <div className="flex items-center gap-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Filtered by tagged skill</span>
            <button
              onClick={() => setActiveSkillId('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-300 border border-brand-500/30 font-semibold hover:bg-brand-500/25 transition-colors"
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
        <div className="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-600 dark:text-rose-300">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => fetchPosts(1)}>
            Try Again
          </Button>
        </div>
      ) : posts.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#0c1222]/80 border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7 text-amber-500 dark:text-amber-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No achievements found</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchQuery || selectedCategory !== 'ALL' || activeSkillId
              ? 'No matching achievements found for current filters. Try resetting filters or searching for other keywords.'
              : 'Be the very first student to post an achievement, project demo, or hackathon victory!'}
          </p>
          <Button
            onClick={() => openCreateModalWith(null)}
            className="bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-md gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Share Achievement</span>
          </Button>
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
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchPosts(pagination.page - 1)}
                className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                Previous
              </Button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchPosts(pagination.page + 1)}
                className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                Next
              </Button>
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
