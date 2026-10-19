import { api } from './api.js';

export const communityService = {
  /**
   * Fetch paginated community achievement posts with filters
   */
  async getPosts(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.category && params.category !== 'ALL') query.append('category', params.category);
    if (params.skillId) query.append('skillId', params.skillId);
    if (params.authorId) query.append('authorId', params.authorId);
    if (params.sort) query.append('sort', params.sort);
    if (params.search) query.append('search', params.search);

    const queryString = query.toString();
    const endpoint = `/posts${queryString ? `?${queryString}` : ''}`;
    return api.get(endpoint);
  },

  /**
   * Fetch single post with comments
   */
  async getPostById(postId) {
    return api.get(`/posts/${postId}`);
  },

  /**
   * Create an achievement post
   */
  async createPost({ title, description, category, skillIds, mediaUrls }) {
    return api.post('/posts', {
      title,
      description,
      category,
      skillIds,
      mediaUrls,
    });
  },

  /**
   * Update own achievement post
   */
  async updatePost(postId, data) {
    return api.patch(`/posts/${postId}`, data);
  },

  /**
   * Delete own achievement post
   */
  async deletePost(postId) {
    return api.delete(`/posts/${postId}`);
  },

  /**
   * Toggle like/unlike on post
   */
  async toggleLike(postId) {
    return api.post(`/posts/${postId}/like`);
  },

  /**
   * Add a comment to post
   */
  async addComment(postId, content) {
    return api.post(`/posts/${postId}/comments`, { content });
  },

  /**
   * Delete a comment
   */
  async deleteComment(postId, commentId) {
    return api.delete(`/posts/${postId}/comments/${commentId}`);
  },

  /**
   * Upload media files (images/videos)
   */
  async uploadMedia(files) {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('media', files[i]);
    }
    return api.postFormData('/posts/media', formData);
  },
};
