import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { UserModel } from '../models/User.ts';
import { PostModel } from '../models/Post.ts';
import { CommentModel } from '../models/Comment.ts';
import { NewsletterModel } from '../models/Newsletter.ts';
import { SEED_COMMENTS, SEED_POSTS, SEED_USERS } from '../config/seedData.ts';
import {
  BLOG_CATEGORIES,
  type BlogCategory,
  type CommentRecord,
  type CommentWithAuthor,
  type NewsletterRecord,
  type PostRecord,
  type PostStatus,
  type PostWithAuthor,
  type PublicUser,
  type UserRecord,
  type UserRole,
} from '../types.ts';
import { estimateReadingTime, hashPassword, toPublicUser } from '../utils/security.ts';

interface LocalDbSchema {
  users: UserRecord[];
  posts: PostRecord[];
  comments: CommentRecord[];
  newsletters: NewsletterRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'blogify-db.json');

let mode: 'mongodb' | 'local' = 'local';
let localDb: LocalDbSchema = {
  users: [],
  posts: [],
  comments: [],
  newsletters: [],
};

function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function saveLocalDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(localDb, null, 2), 'utf-8');
  fs.renameSync(tempPath, DATA_FILE);
}

function loadLocalDb(): void {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      localDb = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        posts: Array.isArray(parsed.posts) ? parsed.posts : [],
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        newsletters: Array.isArray(parsed.newsletters) ? parsed.newsletters : [],
      };
      return;
    } catch {
      // Fall through to fresh initialization if corrupted
    }
  }
  localDb = {
    users: structuredClone(SEED_USERS),
    posts: structuredClone(SEED_POSTS),
    comments: structuredClone(SEED_COMMENTS),
    newsletters: [],
  };
  saveLocalDb();
}

function mapMongoUser(doc: any): UserRecord {
  return {
    id: String(doc._id),
    username: doc.username,
    email: doc.email,
    password: doc.password,
    profileImage: doc.profileImage || '',
    bio: doc.bio || '',
    role: doc.role,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

function mapMongoPost(doc: any): PostRecord {
  return {
    id: String(doc._id),
    title: doc.title,
    subtitle: doc.subtitle || '',
    slug: doc.slug,
    content: doc.content,
    coverImage: doc.coverImage || '',
    category: doc.category,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    authorId: String(doc.authorId),
    status: doc.status,
    views: typeof doc.views === 'number' ? doc.views : 0,
    featured: Boolean(doc.featured),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

function mapMongoComment(doc: any): CommentRecord {
  return {
    id: String(doc._id),
    postId: String(doc.postId),
    userId: String(doc.userId),
    content: doc.content,
    parentCommentId: doc.parentCommentId ? String(doc.parentCommentId) : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export async function initializeDatabase(): Promise<{ mode: 'mongodb' | 'local' }> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      mode = 'mongodb';
      console.log('[Blogify DB] Connected to MongoDB via Mongoose');
      await seedMongoIfEmpty();
      await ensureEnvAdmin();
      return { mode };
    } catch (err) {
      console.warn(
        '[Blogify DB] MongoDB connection unavailable, falling back to persistent local database:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  mode = 'local';
  loadLocalDb();
  await ensureEnvAdmin();
  console.log('[Blogify DB] Using persistent local database at data/blogify-db.json');
  return { mode };
}

async function seedMongoIfEmpty(): Promise<void> {
  const existingPosts = await PostModel.countDocuments();
  if (existingPosts > 0) return;

  const idMap = new Map<string, mongoose.Types.ObjectId>();
  for (const seedUser of SEED_USERS) {
    let existing = await UserModel.findOne({ email: seedUser.email });
    if (!existing) {
      existing = await UserModel.create({
        username: seedUser.username,
        email: seedUser.email,
        password: 'editorial-profile-locked',
        profileImage: seedUser.profileImage,
        bio: seedUser.bio,
        role: seedUser.role,
        createdAt: new Date(seedUser.createdAt),
      });
    }
    idMap.set(seedUser.id, existing._id as mongoose.Types.ObjectId);
  }

  const postIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const seedPost of SEED_POSTS) {
    const authorObjId = idMap.get(seedPost.authorId);
    if (!authorObjId) continue;
    const created = await PostModel.create({
      title: seedPost.title,
      subtitle: seedPost.subtitle,
      slug: seedPost.slug,
      content: seedPost.content,
      coverImage: seedPost.coverImage,
      category: seedPost.category,
      tags: seedPost.tags,
      authorId: authorObjId,
      status: seedPost.status,
      views: seedPost.views,
      featured: seedPost.featured,
      createdAt: new Date(seedPost.createdAt),
      updatedAt: new Date(seedPost.updatedAt),
    });
    postIdMap.set(seedPost.id, created._id as mongoose.Types.ObjectId);
  }

  const commentIdMap = new Map<string, mongoose.Types.ObjectId>();
  for (const seedComment of SEED_COMMENTS) {
    const postObjId = postIdMap.get(seedComment.postId);
    const userObjId = idMap.get(seedComment.userId);
    if (!postObjId || !userObjId) continue;
    const parentObjId = seedComment.parentCommentId
      ? commentIdMap.get(seedComment.parentCommentId) || null
      : null;
    const created = await CommentModel.create({
      postId: postObjId,
      userId: userObjId,
      content: seedComment.content,
      parentCommentId: parentObjId,
      createdAt: new Date(seedComment.createdAt),
      updatedAt: new Date(seedComment.updatedAt),
    });
    commentIdMap.set(seedComment.id, created._id as mongoose.Types.ObjectId);
  }
}

async function ensureEnvAdmin(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword || adminPassword.length < 8) return;

  const existing = await store.findUserByEmail(adminEmail);
  const hashedPassword = await hashPassword(adminPassword);
  if (existing) {
    await store.updateUserInternal(existing.id, {
      role: 'admin',
      password: hashedPassword,
    });
  } else {
    await store.createUser({
      username: 'Blogify Admin',
      email: adminEmail,
      password: hashedPassword,
      bio: 'Managing Editor & Platform Administrator at Blogify.',
      profileImage: '',
      role: 'admin',
    });
  }
}

export interface ListPostsQuery {
  q?: string;
  category?: string;
  tag?: string;
  sort?: 'newest' | 'oldest' | 'popular';
  page?: number;
  limit?: number;
  authorId?: string;
  status?: PostStatus | 'all';
  featured?: boolean;
}

export const store = {
  getMode(): 'mongodb' | 'local' {
    return mode;
  },

  // --- USERS ---
  async hasAnyAdmin(): Promise<boolean> {
    if (mode === 'mongodb') {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    return localDb.users.some((u) => u.role === 'admin');
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (mode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? mapMongoUser(doc) : null;
    }
    return localDb.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserByUsername(username: string): Promise<UserRecord | null> {
    const normalized = username.trim().toLowerCase();
    if (mode === 'mongodb') {
      const doc = await UserModel.findOne({
        username: { $regex: `^${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      }).lean();
      return doc ? mapMongoUser(doc) : null;
    }
    return localDb.users.find((u) => u.username.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean();
      return doc ? mapMongoUser(doc) : null;
    }
    return localDb.users.find((u) => u.id === id) || null;
  },

  async listUsers(): Promise<PublicUser[]> {
    if (mode === 'mongodb') {
      const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => toPublicUser(mapMongoUser(d)));
    }
    return [...localDb.users]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicUser);
  },

  async createUser(input: {
    username: string;
    email: string;
    password: string;
    profileImage: string;
    bio: string;
    role: UserRole;
  }): Promise<UserRecord> {
    const now = new Date().toISOString();
    if (mode === 'mongodb') {
      const created = await UserModel.create({
        username: input.username,
        email: input.email.toLowerCase(),
        password: input.password,
        profileImage: input.profileImage,
        bio: input.bio,
        role: input.role,
      });
      return mapMongoUser(created);
    }
    const user: UserRecord = {
      id: generateId('usr'),
      username: input.username,
      email: input.email.toLowerCase(),
      password: input.password,
      profileImage: input.profileImage,
      bio: input.bio,
      role: input.role,
      createdAt: now,
    };
    localDb.users.push(user);
    saveLocalDb();
    return user;
  },

  async updateUserInternal(
    id: string,
    updates: Partial<Pick<UserRecord, 'username' | 'bio' | 'profileImage' | 'role' | 'password'>>
  ): Promise<UserRecord | null> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return doc ? mapMongoUser(doc) : null;
    }
    const idx = localDb.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    localDb.users[idx] = { ...localDb.users[idx], ...updates };
    saveLocalDb();
    return localDb.users[idx];
  },

  async deleteUser(id: string): Promise<boolean> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await UserModel.findByIdAndDelete(id);
      if (!deleted) return false;
      const userPosts = await PostModel.find({ authorId: id }).select('_id').lean();
      const postIds = userPosts.map((p) => p._id);
      await CommentModel.deleteMany({ $or: [{ userId: id }, { postId: { $in: postIds } }] });
      await PostModel.deleteMany({ authorId: id });
      return true;
    }
    const before = localDb.users.length;
    localDb.users = localDb.users.filter((u) => u.id !== id);
    if (localDb.users.length === before) return false;
    const removedPostIds = new Set(localDb.posts.filter((p) => p.authorId === id).map((p) => p.id));
    localDb.posts = localDb.posts.filter((p) => p.authorId !== id);
    localDb.comments = localDb.comments.filter(
      (c) => c.userId !== id && !removedPostIds.has(c.postId)
    );
    saveLocalDb();
    return true;
  },

  // --- POSTS ---
  async enrichPosts(posts: PostRecord[]): Promise<PostWithAuthor[]> {
    if (posts.length === 0) return [];
    const authorIds = Array.from(new Set(posts.map((p) => p.authorId)));
    const postIds = posts.map((p) => p.id);

    const authorMap = new Map<string, PublicUser>();
    const commentCountMap = new Map<string, number>();

    if (mode === 'mongodb') {
      const validAuthorIds = authorIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      const users = await UserModel.find({ _id: { $in: validAuthorIds } }).lean();
      for (const u of users) {
        const mapped = toPublicUser(mapMongoUser(u));
        authorMap.set(mapped.id, mapped);
      }
      const validPostIds = postIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));
      const counts = await CommentModel.aggregate([
        { $match: { postId: { $in: validPostIds } } },
        { $group: { _id: '$postId', count: { $sum: 1 } } },
      ]);
      for (const row of counts) {
        commentCountMap.set(String(row._id), row.count);
      }
    } else {
      for (const u of localDb.users) {
        if (authorIds.includes(u.id)) {
          authorMap.set(u.id, toPublicUser(u));
        }
      }
      for (const c of localDb.comments) {
        if (postIds.includes(c.postId)) {
          commentCountMap.set(c.postId, (commentCountMap.get(c.postId) || 0) + 1);
        }
      }
    }

    return posts.map((p) => {
      const author = authorMap.get(p.authorId) || {
        id: p.authorId,
        username: 'Unknown Author',
        profileImage: '',
        bio: '',
        role: 'author' as UserRole,
        createdAt: p.createdAt,
      };
      return {
        ...p,
        author: {
          id: author.id,
          username: author.username,
          profileImage: author.profileImage,
          bio: author.bio,
          role: author.role,
          createdAt: author.createdAt,
        },
        readingTime: estimateReadingTime(p.content),
        commentCount: commentCountMap.get(p.id) || 0,
      };
    });
  },

  async listPosts(query: ListPostsQuery): Promise<{
    posts: PostWithAuthor[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 9));
    const sort = query.sort || 'newest';

    if (mode === 'mongodb') {
      const filter: Record<string, any> = {};
      if (query.status && query.status !== 'all') {
        filter.status = query.status;
      }
      if (query.category) {
        filter.category = query.category;
      }
      if (query.tag) {
        filter.tags = query.tag.toLowerCase();
      }
      if (query.authorId) {
        if (!mongoose.Types.ObjectId.isValid(query.authorId)) {
          return { posts: [], total: 0, page, limit, totalPages: 1 };
        }
        filter.authorId = query.authorId;
      }
      if (typeof query.featured === 'boolean') {
        filter.featured = query.featured;
      }
      if (query.q && query.q.trim()) {
        const escaped = query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        filter.$or = [
          { title: regex },
          { subtitle: regex },
          { content: regex },
          { tags: regex },
          { category: regex },
        ];
      }

      const sortObj: Record<string, 1 | -1> =
        sort === 'oldest'
          ? { createdAt: 1 }
          : sort === 'popular'
            ? { views: -1, createdAt: -1 }
            : { createdAt: -1 };

      const [total, docs] = await Promise.all([
        PostModel.countDocuments(filter),
        PostModel.find(filter)
          .sort(sortObj)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
      ]);

      const enriched = await this.enrichPosts(docs.map(mapMongoPost));
      return {
        posts: enriched,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    let items = [...localDb.posts];
    if (query.status && query.status !== 'all') {
      items = items.filter((p) => p.status === query.status);
    }
    if (query.category) {
      items = items.filter((p) => p.category.toLowerCase() === query.category!.toLowerCase());
    }
    if (query.tag) {
      const needle = query.tag.toLowerCase();
      items = items.filter((p) => p.tags.some((t) => t.toLowerCase() === needle));
    }
    if (query.authorId) {
      items = items.filter((p) => p.authorId === query.authorId);
    }
    if (typeof query.featured === 'boolean') {
      items = items.filter((p) => p.featured === query.featured);
    }
    if (query.q && query.q.trim()) {
      const needle = query.q.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          p.subtitle.toLowerCase().includes(needle) ||
          p.content.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle) ||
          p.tags.some((t) => t.toLowerCase().includes(needle))
      );
    }

    items.sort((a, b) => {
      if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sort === 'popular') return b.views - a.views || b.createdAt.localeCompare(a.createdAt);
      return b.createdAt.localeCompare(a.createdAt);
    });

    const total = items.length;
    const sliced = items.slice((page - 1) * limit, page * limit);
    const enriched = await this.enrichPosts(sliced);
    return {
      posts: enriched,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async findPostByIdOrSlug(idOrSlug: string): Promise<PostRecord | null> {
    if (mode === 'mongodb') {
      if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
        const byId = await PostModel.findById(idOrSlug).lean();
        if (byId) return mapMongoPost(byId);
      }
      const bySlug = await PostModel.findOne({ slug: idOrSlug }).lean();
      return bySlug ? mapMongoPost(bySlug) : null;
    }
    return localDb.posts.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
  },

  async incrementPostViews(id: string): Promise<void> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return;
      await PostModel.findByIdAndUpdate(id, { $inc: { views: 1 } });
      return;
    }
    const post = localDb.posts.find((p) => p.id === id);
    if (post) {
      post.views += 1;
      saveLocalDb();
    }
  },

  async createPost(input: {
    title: string;
    subtitle: string;
    slug: string;
    content: string;
    coverImage: string;
    category: BlogCategory;
    tags: string[];
    authorId: string;
    status: PostStatus;
    featured?: boolean;
  }): Promise<PostWithAuthor> {
    const now = new Date().toISOString();
    let createdRecord: PostRecord;
    if (mode === 'mongodb') {
      const doc = await PostModel.create({
        title: input.title,
        subtitle: input.subtitle,
        slug: input.slug,
        content: input.content,
        coverImage: input.coverImage,
        category: input.category,
        tags: input.tags,
        authorId: new mongoose.Types.ObjectId(input.authorId),
        status: input.status,
        featured: Boolean(input.featured),
        views: 0,
      });
      createdRecord = mapMongoPost(doc);
    } else {
      createdRecord = {
        id: generateId('post'),
        title: input.title,
        subtitle: input.subtitle,
        slug: input.slug,
        content: input.content,
        coverImage: input.coverImage,
        category: input.category,
        tags: input.tags,
        authorId: input.authorId,
        status: input.status,
        views: 0,
        featured: Boolean(input.featured),
        createdAt: now,
        updatedAt: now,
      };
      localDb.posts.unshift(createdRecord);
      saveLocalDb();
    }
    const [enriched] = await this.enrichPosts([createdRecord]);
    return enriched;
  },

  async updatePost(
    id: string,
    updates: Partial<
      Pick<PostRecord, 'title' | 'subtitle' | 'content' | 'coverImage' | 'category' | 'tags' | 'status' | 'featured'>
    >
  ): Promise<PostWithAuthor | null> {
    let updatedRecord: PostRecord | null = null;
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await PostModel.findByIdAndUpdate(
        id,
        { $set: { ...updates, updatedAt: new Date() } },
        { new: true }
      ).lean();
      if (!doc) return null;
      updatedRecord = mapMongoPost(doc);
    } else {
      const idx = localDb.posts.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      localDb.posts[idx] = {
        ...localDb.posts[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      saveLocalDb();
      updatedRecord = localDb.posts[idx];
    }
    const [enriched] = await this.enrichPosts([updatedRecord]);
    return enriched;
  },

  async deletePost(id: string): Promise<boolean> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await PostModel.findByIdAndDelete(id);
      if (!deleted) return false;
      await CommentModel.deleteMany({ postId: id });
      return true;
    }
    const before = localDb.posts.length;
    localDb.posts = localDb.posts.filter((p) => p.id !== id);
    if (localDb.posts.length === before) return false;
    localDb.comments = localDb.comments.filter((c) => c.postId !== id);
    saveLocalDb();
    return true;
  },

  async getPostsMeta(): Promise<{
    categories: Array<{ name: BlogCategory; count: number }>;
    trendingTags: Array<{ tag: string; count: number }>;
  }> {
    let publishedPosts: Array<{ category: BlogCategory; tags: string[] }> = [];
    if (mode === 'mongodb') {
      const docs = await PostModel.find({ status: 'published' }).select('category tags').lean();
      publishedPosts = docs.map((d) => ({
        category: d.category as BlogCategory,
        tags: Array.isArray(d.tags) ? d.tags : [],
      }));
    } else {
      publishedPosts = localDb.posts
        .filter((p) => p.status === 'published')
        .map((p) => ({ category: p.category, tags: p.tags }));
    }

    const catCounts = new Map<BlogCategory, number>();
    for (const c of BLOG_CATEGORIES) catCounts.set(c, 0);
    const tagCounts = new Map<string, number>();

    for (const p of publishedPosts) {
      catCounts.set(p.category, (catCounts.get(p.category) || 0) + 1);
      for (const t of p.tags) {
        tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      }
    }

    const categories = BLOG_CATEGORIES.map((name) => ({
      name,
      count: catCounts.get(name) || 0,
    }));

    const trendingTags = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, 14);

    return { categories, trendingTags };
  },

  // --- COMMENTS ---
  async enrichComments(comments: CommentRecord[]): Promise<CommentWithAuthor[]> {
    if (comments.length === 0) return [];
    const userIds = Array.from(new Set(comments.map((c) => c.userId)));
    const userMap = new Map<string, PublicUser>();

    if (mode === 'mongodb') {
      const validUserIds = userIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      const docs = await UserModel.find({ _id: { $in: validUserIds } }).lean();
      for (const d of docs) {
        const mapped = toPublicUser(mapMongoUser(d));
        userMap.set(mapped.id, mapped);
      }
    } else {
      for (const u of localDb.users) {
        if (userIds.includes(u.id)) {
          userMap.set(u.id, toPublicUser(u));
        }
      }
    }

    return comments.map((c) => {
      const author = userMap.get(c.userId) || {
        id: c.userId,
        username: 'Former Reader',
        profileImage: '',
        role: 'reader' as UserRole,
      };
      return {
        ...c,
        author: {
          id: author.id,
          username: author.username,
          profileImage: author.profileImage,
          role: author.role,
        },
      };
    });
  },

  async listCommentsForPost(postId: string): Promise<CommentWithAuthor[]> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(postId)) return [];
      const docs = await CommentModel.find({ postId }).sort({ createdAt: 1 }).lean();
      return this.enrichComments(docs.map(mapMongoComment));
    }
    const items = localDb.comments
      .filter((c) => c.postId === postId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return this.enrichComments(items);
  },

  async listAllComments(): Promise<Array<CommentWithAuthor & { postTitle: string; postSlug: string }>> {
    let comments: CommentRecord[] = [];
    const postMap = new Map<string, { title: string; slug: string }>();

    if (mode === 'mongodb') {
      const [commentDocs, postDocs] = await Promise.all([
        CommentModel.find().sort({ createdAt: -1 }).limit(200).lean(),
        PostModel.find().select('title slug').lean(),
      ]);
      comments = commentDocs.map(mapMongoComment);
      for (const p of postDocs) {
        postMap.set(String(p._id), { title: p.title, slug: p.slug });
      }
    } else {
      comments = [...localDb.comments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      for (const p of localDb.posts) {
        postMap.set(p.id, { title: p.title, slug: p.slug });
      }
    }

    const enriched = await this.enrichComments(comments);
    return enriched.map((c) => ({
      ...c,
      postTitle: postMap.get(c.postId)?.title || 'Deleted Post',
      postSlug: postMap.get(c.postId)?.slug || '',
    }));
  },

  async findCommentById(id: string): Promise<CommentRecord | null> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CommentModel.findById(id).lean();
      return doc ? mapMongoComment(doc) : null;
    }
    return localDb.comments.find((c) => c.id === id) || null;
  },

  async createComment(input: {
    postId: string;
    userId: string;
    content: string;
    parentCommentId: string | null;
  }): Promise<CommentWithAuthor> {
    const now = new Date().toISOString();
    let record: CommentRecord;
    if (mode === 'mongodb') {
      const doc = await CommentModel.create({
        postId: new mongoose.Types.ObjectId(input.postId),
        userId: new mongoose.Types.ObjectId(input.userId),
        content: input.content,
        parentCommentId: input.parentCommentId
          ? new mongoose.Types.ObjectId(input.parentCommentId)
          : null,
      });
      record = mapMongoComment(doc);
    } else {
      record = {
        id: generateId('cmt'),
        postId: input.postId,
        userId: input.userId,
        content: input.content,
        parentCommentId: input.parentCommentId,
        createdAt: now,
        updatedAt: now,
      };
      localDb.comments.push(record);
      saveLocalDb();
    }
    const [enriched] = await this.enrichComments([record]);
    return enriched;
  },

  async updateComment(id: string, content: string): Promise<CommentWithAuthor | null> {
    let record: CommentRecord | null = null;
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CommentModel.findByIdAndUpdate(
        id,
        { $set: { content, updatedAt: new Date() } },
        { new: true }
      ).lean();
      if (!doc) return null;
      record = mapMongoComment(doc);
    } else {
      const idx = localDb.comments.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      localDb.comments[idx] = {
        ...localDb.comments[idx],
        content,
        updatedAt: new Date().toISOString(),
      };
      saveLocalDb();
      record = localDb.comments[idx];
    }
    const [enriched] = await this.enrichComments([record]);
    return enriched;
  },

  async deleteComment(id: string): Promise<boolean> {
    if (mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await CommentModel.findByIdAndDelete(id);
      if (!deleted) return false;
      await CommentModel.deleteMany({ parentCommentId: id });
      return true;
    }
    const before = localDb.comments.length;
    localDb.comments = localDb.comments.filter((c) => c.id !== id && c.parentCommentId !== id);
    if (localDb.comments.length === before) return false;
    saveLocalDb();
    return true;
  },

  // --- NEWSLETTER ---
  async subscribeNewsletter(email: string): Promise<{ record: NewsletterRecord; alreadySubscribed: boolean }> {
    const normalized = email.trim().toLowerCase();
    if (mode === 'mongodb') {
      const existing = await NewsletterModel.findOne({ email: normalized }).lean();
      if (existing) {
        return {
          record: {
            id: String(existing._id),
            email: existing.email,
            subscribedAt: new Date(existing.subscribedAt).toISOString(),
          },
          alreadySubscribed: true,
        };
      }
      const doc = await NewsletterModel.create({ email: normalized });
      return {
        record: {
          id: String(doc._id),
          email: doc.email,
          subscribedAt: new Date(doc.subscribedAt).toISOString(),
        },
        alreadySubscribed: false,
      };
    }

    const existing = localDb.newsletters.find((n) => n.email === normalized);
    if (existing) {
      return { record: existing, alreadySubscribed: true };
    }
    const record: NewsletterRecord = {
      id: generateId('sub'),
      email: normalized,
      subscribedAt: new Date().toISOString(),
    };
    localDb.newsletters.push(record);
    saveLocalDb();
    return { record, alreadySubscribed: false };
  },

  // --- DASHBOARD & ADMIN STATS ---
  async getUserDashboardSummary(userId: string) {
    const userPostsResult = await this.listPosts({ authorId: userId, status: 'all', limit: 100 });
    const posts = userPostsResult.posts;
    const publishedCount = posts.filter((p) => p.status === 'published').length;
    const draftCount = posts.filter((p) => p.status === 'draft').length;
    const totalViews = posts.reduce((acc, p) => acc + p.views, 0);
    const totalCommentsReceived = posts.reduce((acc, p) => acc + p.commentCount, 0);

    const postIds = new Set(posts.map((p) => p.id));
    let recentComments: Array<CommentWithAuthor & { postTitle: string; postSlug: string }> = [];
    if (postIds.size > 0) {
      const allComments = await this.listAllComments();
      recentComments = allComments.filter((c) => postIds.has(c.postId)).slice(0, 8);
    }

    return {
      stats: {
        publishedCount,
        draftCount,
        totalPosts: posts.length,
        totalViews,
        totalCommentsReceived,
      },
      posts,
      recentComments,
    };
  },

  async getAdminStats() {
    if (mode === 'mongodb') {
      const [
        totalUsers,
        totalPosts,
        publishedPosts,
        draftPosts,
        totalComments,
        newsletterCount,
        viewsAgg,
      ] = await Promise.all([
        UserModel.countDocuments(),
        PostModel.countDocuments(),
        PostModel.countDocuments({ status: 'published' }),
        PostModel.countDocuments({ status: 'draft' }),
        CommentModel.countDocuments(),
        NewsletterModel.countDocuments(),
        PostModel.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
      ]);
      return {
        totalUsers,
        totalPosts,
        publishedPosts,
        draftPosts,
        totalComments,
        newsletterCount,
        totalViews: viewsAgg[0]?.totalViews || 0,
        databaseMode: mode,
      };
    }

    return {
      totalUsers: localDb.users.length,
      totalPosts: localDb.posts.length,
      publishedPosts: localDb.posts.filter((p) => p.status === 'published').length,
      draftPosts: localDb.posts.filter((p) => p.status === 'draft').length,
      totalComments: localDb.comments.length,
      newsletterCount: localDb.newsletters.length,
      totalViews: localDb.posts.reduce((sum, p) => sum + p.views, 0),
      databaseMode: mode,
    };
  },
};
