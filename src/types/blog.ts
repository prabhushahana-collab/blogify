export type UserRole = 'admin' | 'author' | 'reader';
export type PostStatus = 'draft' | 'published';

export const BLOG_CATEGORIES = [
  'Technology',
  'Education',
  'Programming',
  'Lifestyle',
  'Travel',
  'Business',
  'Science',
  'Personal Development',
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export const EDITORIAL_COVER_PRESETS = [
  {
    label: 'Modernist Library',
    url: '/src/assets/images/hero_architecture_light_1797320836769.jpg',
  },
  {
    label: 'Engineering Desk',
    url: '/src/assets/images/cover_programming_desk_1797320838002.jpg',
  },
  {
    label: 'Optical Prisms',
    url: '/src/assets/images/cover_science_optics_1797320839798.jpg',
  },
  {
    label: 'Kyoto at Dawn',
    url: '/src/assets/images/cover_travel_kyoto_1797320841276.jpg',
  },
  {
    label: 'Ceramics Atelier',
    url: '/src/assets/images/cover_lifestyle_studio_1797320841903.jpg',
  },
  {
    label: 'Twilight Reading Room',
    url: '/src/assets/images/cover_business_atelier_1797320842164.jpg',
  },
] as const;

export interface User {
  id: string;
  username: string;
  email: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthorProfile {
  id: string;
  username: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  createdAt: string;
  totalPosts: number;
  totalViews: number;
}

export interface Post {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  coverImage: string;
  category: BlogCategory;
  tags: string[];
  authorId: string;
  status: PostStatus;
  views: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  readingTime: number;
  commentCount: number;
  author: {
    id: string;
    username: string;
    profileImage: string;
    bio: string;
    role: UserRole;
    createdAt: string;
  };
}

export interface CommentItem {
  id: string;
  postId: string;
  userId: string;
  content: string;
  parentCommentId: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
    profileImage: string;
    role: UserRole;
  };
  postTitle?: string;
  postSlug?: string;
}

export interface CategoryMeta {
  name: BlogCategory;
  count: number;
}

export interface TagMeta {
  tag: string;
  count: number;
}

export interface PaginatedPosts {
  posts: Post[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DashboardSummary {
  stats: {
    publishedCount: number;
    draftCount: number;
    totalPosts: number;
    totalViews: number;
    totalCommentsReceived: number;
  };
  posts: Post[];
  recentComments: CommentItem[];
}

export interface AdminStats {
  totalUsers: number;
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalComments: number;
  newsletterCount: number;
  totalViews: number;
  databaseMode: 'mongodb' | 'local';
}

export function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}
