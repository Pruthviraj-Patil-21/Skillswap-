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

  const clearAllFilters = () => {
    setSelectedCategory('ALL');
    setSearchQuery('');
    setActiveSkillId('');
    setSortBy('latest');
  };

  const allCategories = [
    { value: 'ALL', label: 'All Achievements', icon: Sparkles },
    ...ACHIEVEMENT_CATEGORIES,
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Banner / Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-brand-950 p-6 sm:p-10 text-white shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-brand-300">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Campus Achievement Wall</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Celebrate Wins & Student Milestones
            </h1>
            <p className="text-sm sm:text-base text-slate-300 font-normal leading-relaxed">
              Explore hackathon victories, certifications, research breakthroughs, and open-source projects built by your peers across campus.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="gap-2 bg-gradient-to-r from-brand-500 to-indigo-500 hover:from-brand-400 hover:to-indigo-400 text-white rounded-2xl shadow-lg shadow-brand-500/30 px-6 py-3 font-semibold text-sm transform hover:-translate-y-0.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Share Achievement</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
        {/* Top Controls: Search + Sort Toggle + Refresh */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search achievements, technologies, or keywords..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-slate-900 placeholder-slate-400 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort & Refresh controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sort Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSortBy('latest')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all ${
                  sortBy === 'latest'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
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
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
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
              className="p-2.5 rounded-2xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-slate-200"
              title="Refresh feed"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-600' : ''}`} />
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
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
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
          <div className="flex items-center gap-2 pt-2 text-xs text-slate-600">
            <span>Filtered by tagged skill</span>
            <button
              onClick={() => setActiveSkillId('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 font-semibold hover:bg-brand-100 transition-colors"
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
        <div className="p-8 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <p className="text-sm text-rose-700 font-medium">{error}</p>
          <Button variant="secondary" onClick={() => fetchPosts(1)}>
            Try Again
          </Button>
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No achievements found"
          description={
            searchQuery || selectedCategory !== 'ALL' || activeSkillId
              ? 'Try adjusting your filters or search keywords to discover more achievements.'
              : 'Be the first student on campus to share an achievement, hackathon win, or completed project!'
          }
          actionLabel="Share an Achievement"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {/* Posts Stream */}
          <div className="grid grid-cols-1 gap-6">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
                onPostDeleted={handlePostDeleted}
                onSkillClick={handleSkillFilter}
              />
            ))}
          </div>

          {/* Pagination: Load More */}
          {pagination.page < pagination.totalPages && (
            <div className="flex justify-center pt-4">
              <Button
                variant="secondary"
                onClick={() => fetchPosts(pagination.page + 1, true)}
                className="gap-2 px-8 py-3 rounded-2xl shadow-xs hover:shadow-md transition-all font-semibold"
              >
                <span>Load More Achievements</span>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onPostCreated={handlePostCreated}
        authorProfile={user}
      />
    </div>
  );
}
