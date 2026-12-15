import axios from 'axios';
import type {
  AdminStats,
  AuthorProfile,
  BlogCategory,
  CategoryMeta,
  CommentItem,
  DashboardSummary,
  PaginatedPosts,
  Post,
  PostStatus,
  TagMeta,
  User,
  UserRole,
} from '../types/blog';

// Hold Bearer token strictly in memory (never in localStorage or sessionStorage).
// Session persistence across reloads is provided via HttpOnly Secure SameSite=None Partitioned cookies.
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function getApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const serverMsg = error.response?.data?.error;
    if (typeof serverMsg === 'string' && serverMsg.trim()) {
      return serverMsg;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  async adminStatus(): Promise<{ hasAdmin: boolean }> {
    const { data } = await api.get('/auth/admin-status');
    return data;
  },
  async setupAdmin(payload: { username: string; email: string; password: string }): Promise<{ token: string; user: User }> {
    const { data } = await api.post('/auth/setup-admin', payload);
    setAuthToken(data.token);
    return data;
  },
  async register(payload: {
    username: string;
    email: string;
    password: string;
    role: 'author' | 'reader';
  }): Promise<{ token: string; user: User }> {
    const { data } = await api.post('/auth/register', payload);
    setAuthToken(data.token);
    return data;
  },
  async login(payload: { email: string; password: string }): Promise<{ token: string; user: User }> {
    const { data } = await api.post('/auth/login', payload);
    setAuthToken(data.token);
    return data;
  },
  async logout(): Promise<void> {
    setAuthToken(null);
    await api.post('/auth/logout');
  },
  async me(): Promise<{ user: User }> {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

export const postsApi = {
  async list(params?: {
    q?: string;
    category?: string;
    tag?: string;
    sort?: 'newest' | 'oldest' | 'popular';
    page?: number;
    limit?: number;
    authorId?: string;
    status?: PostStatus | 'all';
    featured?: boolean;
  }): Promise<PaginatedPosts> {
    const { data } = await api.get('/posts', { params });
    return data;
  },
  async meta(): Promise<{ categories: CategoryMeta[]; trendingTags: TagMeta[] }> {
    const { data } = await api.get('/posts/meta');
    return data;
  },
  async get(idOrSlug: string, noView = false): Promise<{ post: Post }> {
    const { data } = await api.get(`/posts/${encodeURIComponent(idOrSlug)}`, {
      params: noView ? { noView: 'true' } : undefined,
    });
    return data;
  },
  async create(payload: {
    title: string;
    subtitle: string;
    content: string;
    coverImage: string;
    category: BlogCategory;
    tags: string[];
    status: PostStatus;
    featured?: boolean;
  }): Promise<{ post: Post }> {
    const { data } = await api.post('/posts', payload);
    return data;
  },
  async update(
    id: string,
    payload: Partial<{
      title: string;
      subtitle: string;
      content: string;
      coverImage: string;
      category: BlogCategory;
      tags: string[];
      status: PostStatus;
      featured: boolean;
    }>
  ): Promise<{ post: Post }> {
    const { data } = await api.put(`/posts/${encodeURIComponent(id)}`, payload);
    return data;
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/posts/${encodeURIComponent(id)}`);
  },
};

export const commentsApi = {
  async list(postId: string): Promise<{ comments: CommentItem[]; total: number }> {
    const { data } = await api.get(`/posts/${encodeURIComponent(postId)}/comments`);
    return data;
  },
  async create(
    postId: string,
    payload: { content: string; parentCommentId?: string | null }
  ): Promise<{ comment: CommentItem }> {
    const { data } = await api.post(`/posts/${encodeURIComponent(postId)}/comments`, payload);
    return data;
  },
  async update(commentId: string, content: string): Promise<{ comment: CommentItem }> {
    const { data } = await api.put(`/comments/${encodeURIComponent(commentId)}`, { content });
    return data;
  },
  async remove(commentId: string): Promise<void> {
    await api.delete(`/comments/${encodeURIComponent(commentId)}`);
  },
};

export const usersApi = {
  async getProfile(id: string): Promise<{ profile: AuthorProfile; posts: Post[] }> {
    const { data } = await api.get(`/users/${encodeURIComponent(id)}`);
    return data;
  },
  async dashboardSummary(): Promise<DashboardSummary> {
    const { data } = await api.get('/users/dashboard/summary');
    return data;
  },
  async updateProfile(payload: {
    username?: string;
    bio?: string;
    profileImage?: string;
    role?: 'author';
  }): Promise<{ user: User }> {
    const { data } = await api.put('/users/profile', payload);
    return data;
  },
};

export const adminApi = {
  async stats(): Promise<{ stats: AdminStats }> {
    const { data } = await api.get('/admin/stats');
    return data;
  },
  async users(): Promise<{ users: User[] }> {
    const { data } = await api.get('/admin/users');
    return data;
  },
  async updateUserRole(id: string, role: UserRole): Promise<{ user: User }> {
    const { data } = await api.patch(`/admin/users/${encodeURIComponent(id)}/role`, { role });
    return data;
  },
  async deleteUser(id: string): Promise<void> {
    await api.delete(`/admin/users/${encodeURIComponent(id)}`);
  },
  async posts(): Promise<PaginatedPosts> {
    const { data } = await api.get('/admin/posts');
    return data;
  },
  async deletePost(id: string): Promise<void> {
    await api.delete(`/admin/posts/${encodeURIComponent(id)}`);
  },
  async comments(): Promise<{ comments: CommentItem[] }> {
    const { data } = await api.get('/admin/comments');
    return data;
  },
  async deleteComment(id: string): Promise<void> {
    await api.delete(`/admin/comments/${encodeURIComponent(id)}`);
  },
};

export const newsletterApi = {
  async subscribe(email: string): Promise<{ message: string; alreadySubscribed: boolean }> {
    const { data } = await api.post('/newsletter', { email });
    return data;
  },
};
