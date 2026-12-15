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

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  password: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  profileImage: string;
  bio: string;
  role: UserRole;
  createdAt: string;
}

export interface PostRecord {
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
}

export interface PostWithAuthor extends PostRecord {
  author: Pick<PublicUser, 'id' | 'username' | 'profileImage' | 'bio' | 'role' | 'createdAt'>;
  readingTime: number;
  commentCount: number;
}

export interface CommentRecord {
  id: string;
  postId: string;
  userId: string;
  content: string;
  parentCommentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommentWithAuthor extends CommentRecord {
  author: Pick<PublicUser, 'id' | 'username' | 'profileImage' | 'role'>;
}

export interface NewsletterRecord {
  id: string;
  email: string;
  subscribedAt: string;
}
