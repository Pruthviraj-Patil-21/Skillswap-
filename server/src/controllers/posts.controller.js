import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';

export const createPostSchema = {
  body: z.object({
    title: z.string().min(2, 'Title must be at least 2 characters').max(200, 'Title cannot exceed 200 characters'),
    description: z.string().min(5, 'Description must be at least 5 characters').max(5000, 'Description cannot exceed 5000 characters'),
    category: z.enum([
      'ACADEMIC',
      'CERTIFICATE',
      'PROJECT',
      'HACKATHON',
      'INTERNSHIP',
      'COMPETITION',
      'COURSE',
      'WORKSHOP',
      'MILESTONE',
      'OTHER',
    ]).default('OTHER'),
    skillIds: z.array(z.string().uuid()).optional().default([]),
    mediaUrls: z.array(z.string().url().or(z.string().startsWith('/uploads/'))).optional().default([]),
  }),
};

export const updatePostSchema = {
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    description: z.string().min(5).max(5000).optional(),
    category: z.enum([
      'ACADEMIC',
      'CERTIFICATE',
      'PROJECT',
      'HACKATHON',
      'INTERNSHIP',
      'COMPETITION',
      'COURSE',
      'WORKSHOP',
      'MILESTONE',
      'OTHER',
    ]).optional(),
    skillIds: z.array(z.string().uuid()).optional(),
    mediaUrls: z.array(z.string()).optional(),
  }),
};

export const createCommentSchema = {
  body: z.object({
    content: z.string().min(1, 'Comment cannot be empty').max(1000, 'Comment cannot exceed 1000 characters'),
  }),
};

/**
 * List / search community achievement posts
 */
export const getPosts = async (req, res, next) => {
  try {
    const {
      category,
      skillId,
      authorId,
      sort = 'latest',
      search,
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where = {};

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (authorId) {
      where.authorId = authorId;
    }

    if (skillId) {
      where.skills = {
        some: {
          skillId: skillId,
        },
      };
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    const orderBy = sort === 'popular'
      ? [{ likesCount: 'desc' }, { createdAt: 'desc' }]
      : [{ createdAt: 'desc' }];

    const [total, posts] = await Promise.all([
      prisma.post.count({ where }),
      prisma.post.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
              profile: {
                select: {
                  avatarUrl: true,
                  department: true,
                  year: true,
                  karmaScore: true,
                },
              },
            },
          },
          skills: {
            include: {
              skill: {
                select: {
                  id: true,
                  name: true,
                  category: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
          likes: req.user?.id ? {
            where: {
              userId: req.user.id,
            },
            select: {
              id: true,
            },
          } : false,
        },
      }),
    ]);

    const formattedPosts = posts.map((post) => {
      const isLiked = Boolean(post.likes && post.likes.length > 0);
      const { likes, ...rest } = post;
      return {
        ...rest,
        isLiked,
      };
    });

    return successResponse(res, 'Posts retrieved successfully', {
      posts: formattedPosts,
      pagination: {
        page: pageNum,
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single post by ID
 */
export const getPostById = async (req, res, next) => {
  try {
    const { postId } = req.params;

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            profile: {
              select: {
                avatarUrl: true,
                department: true,
                year: true,
                karmaScore: true,
              },
            },
          },
        },
        skills: {
          include: {
            skill: {
              select: {
                id: true,
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: {
              select: {
                id: true,
                fullName: true,
                profile: {
                  select: {
                    avatarUrl: true,
                    department: true,
                  },
                },
              },
            },
          },
        },
        likes: req.user?.id ? {
          where: {
            userId: req.user.id,
          },
          select: {
            id: true,
          },
        } : false,
      },
    });

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const isLiked = Boolean(post.likes && post.likes.length > 0);
    const { likes, ...rest } = post;

    return successResponse(res, 'Post retrieved successfully', {
      ...rest,
      isLiked,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new achievement post
 */
export const createPost = async (req, res, next) => {
  try {
    const authorId = req.user.id;
    const { title, description, category, skillIds = [], mediaUrls = [] } = req.body;

    // Verify skills exist if provided
    if (skillIds.length > 0) {
      const validSkillsCount = await prisma.skill.count({
        where: { id: { in: skillIds } },
      });
      if (validSkillsCount !== skillIds.length) {
        throw new BadRequestError('One or more selected skills do not exist');
      }
    }

    const newPost = await prisma.$transaction(async (tx) => {
      const post = await tx.post.create({
        data: {
          authorId,
          title: title.trim(),
          description: description.trim(),
          category,
          mediaUrls,
        },
      });

      if (skillIds.length > 0) {
        await tx.postSkill.createMany({
          data: skillIds.map((skillId) => ({
            postId: post.id,
            skillId,
          })),
        });
      }

      return tx.post.findUnique({
        where: { id: post.id },
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profile: {
                select: {
                  avatarUrl: true,
                  department: true,
                  year: true,
                },
              },
            },
          },
          skills: {
            include: {
              skill: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });
    });

    return successResponse(res, 'Achievement post created successfully', newPost, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing post
 */
export const updatePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;
    const { title, description, category, skillIds, mediaUrls } = req.body;

    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!existingPost) {
      throw new NotFoundError('Post not found');
    }

    if (existingPost.authorId !== userId && req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('You are not authorized to update this post');
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (category !== undefined) updateData.category = category;
    if (mediaUrls !== undefined) updateData.mediaUrls = mediaUrls;

    const updated = await prisma.$transaction(async (tx) => {
      if (skillIds !== undefined) {
        // Delete existing post skills and recreate
        await tx.postSkill.deleteMany({
          where: { postId },
        });

        if (skillIds.length > 0) {
          await tx.postSkill.createMany({
            data: skillIds.map((skillId) => ({
              postId,
              skillId,
            })),
          });
        }
      }

      return tx.post.update({
        where: { id: postId },
        data: updateData,
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              profile: {
                select: {
                  avatarUrl: true,
                },
              },
            },
          },
          skills: {
            include: {
              skill: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });
    });

    return successResponse(res, 'Post updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a post
 */
export const deletePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!existingPost) {
      throw new NotFoundError('Post not found');
    }

    if (existingPost.authorId !== userId && req.user.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenError('You are not authorized to delete this post');
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    return successResponse(res, 'Post deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle like / unlike on a post
 */
export const toggleLikePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const existingLike = await prisma.postLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
    });

    let liked = false;
    let updatedLikesCount = post.likesCount;

    if (existingLike) {
      // Unlike
      await prisma.$transaction([
        prisma.postLike.delete({
          where: { id: existingLike.id },
        }),
        prisma.post.update({
          where: { id: postId },
          data: {
            likesCount: {
              decrement: 1,
            },
          },
        }),
      ]);
      liked = false;
      updatedLikesCount = Math.max(0, updatedLikesCount - 1);
    } else {
      // Like
      await prisma.$transaction([
        prisma.postLike.create({
          data: {
            postId,
            userId,
          },
        }),
        prisma.post.update({
          where: { id: postId },
          data: {
            likesCount: {
              increment: 1,
            },
          },
        }),
      ]);
      liked = true;
      updatedLikesCount += 1;
    }

    return successResponse(res, liked ? 'Post liked' : 'Post unliked', {
      liked,
      likesCount: updatedLikesCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add a comment to a post
 */
export const addComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const authorId = req.user.id;
    const { content } = req.body;

    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const [comment] = await prisma.$transaction([
      prisma.postComment.create({
        data: {
          postId,
          authorId,
          content: content.trim(),
        },
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              profile: {
                select: {
                  avatarUrl: true,
                  department: true,
                },
              },
            },
          },
        },
      }),
      prisma.post.update({
        where: { id: postId },
        data: {
          commentsCount: {
            increment: 1,
          },
        },
      }),
    ]);

    return successResponse(res, 'Comment added successfully', comment, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a comment
 */
export const deleteComment = async (req, res, next) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.user.id;

    const comment = await prisma.postComment.findUnique({
      where: { id: commentId },
      include: { post: true },
    });

    if (!comment || comment.postId !== postId) {
      throw new NotFoundError('Comment not found');
    }

    // Only comment author, post author, or admin can delete
    const isCommentAuthor = comment.authorId === userId;
    const isPostAuthor = comment.post.authorId === userId;
    const isAdmin = req.user.role === 'PLATFORM_ADMIN';

    if (!isCommentAuthor && !isPostAuthor && !isAdmin) {
      throw new ForbiddenError('You are not authorized to delete this comment');
    }

    await prisma.$transaction([
      prisma.postComment.delete({
        where: { id: commentId },
      }),
      prisma.post.update({
        where: { id: postId },
        data: {
          commentsCount: {
            decrement: 1,
          },
        },
      }),
    ]);

    return successResponse(res, 'Comment deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Upload post media files
 */
export const uploadPostMedia = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new BadRequestError('No media files provided');
    }

    const mediaUrls = req.files.map((file) => `/uploads/posts/${file.filename}`);

    return successResponse(res, 'Media uploaded successfully', {
      mediaUrls,
    });
  } catch (error) {
    next(error);
  }
};
