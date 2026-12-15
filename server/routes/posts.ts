import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import type { PostStatus } from '../types.ts';
import {
  generateSlug,
  isValidCategory,
  sanitizeImageUrl,
  sanitizePlainText,
  sanitizeRichMarkdown,
  sanitizeTags,
} from '../utils/security.ts';

export const postsRouter = Router();

postsRouter.get('/meta', async (_req, res, next) => {
  try {
    const meta = await store.getPostsMeta();
    res.json(meta);
  } catch (err) {
    next(err);
  }
});

postsRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : undefined;
    const category =
      typeof req.query.category === 'string' && isValidCategory(req.query.category)
        ? req.query.category
        : undefined;
    const tag = typeof req.query.tag === 'string' ? sanitizePlainText(req.query.tag, 32).toLowerCase() : undefined;
    const rawSort = req.query.sort;
    const sort: 'newest' | 'oldest' | 'popular' =
      rawSort === 'oldest' || rawSort === 'popular' ? rawSort : 'newest';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '9'), 10) || 9));
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId.trim() : undefined;
    const featured =
      req.query.featured === 'true' ? true : req.query.featured === 'false' ? false : undefined;

    // Only allow viewing drafts for the authenticated author's own posts or admins
    let status: PostStatus | 'all' = 'published';
    const requestedStatus = req.query.status;
    if (
      (requestedStatus === 'draft' || requestedStatus === 'all') &&
      req.user &&
      (req.user.role === 'admin' || (authorId && authorId === req.user.id))
    ) {
      status = requestedStatus;
    }

    const result = await store.listPosts({
      q,
      category,
      tag,
      sort,
      page,
      limit,
      authorId,
      status,
      featured,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

postsRouter.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const post = await store.findPostByIdOrSlug(String(req.params.id));
    if (!post) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const isOwnerOrAdmin =
      Boolean(req.user) && (req.user!.role === 'admin' || req.user!.id === post.authorId);

    if (post.status !== 'published' && !isOwnerOrAdmin) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const skipView = req.query.noView === 'true';
    if (post.status === 'published' && !skipView) {
      await store.incrementPostViews(post.id);
      post.views += 1;
    }

    const [enriched] = await store.enrichPosts([post]);
    res.json({ post: enriched });
  } catch (err) {
    next(err);
  }
});

postsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user!.role !== 'author' && req.user!.role !== 'admin') {
      res.status(403).json({
        error: 'Only authors and admins can publish articles. Switch to an Author role in your profile settings.',
      });
      return;
    }

    const title = sanitizePlainText(req.body?.title, 180);
    const subtitle = sanitizePlainText(req.body?.subtitle, 320);
    const content = sanitizeRichMarkdown(req.body?.content, 50000);
    const coverImage = sanitizeImageUrl(req.body?.coverImage);
    const category = req.body?.category;
    const tags = sanitizeTags(req.body?.tags);
    const status: PostStatus = req.body?.status === 'published' ? 'published' : 'draft';
    const featured = req.user!.role === 'admin' ? Boolean(req.body?.featured) : false;

    if (title.length < 3) {
      res.status(400).json({ error: 'Article title must be at least 3 characters.' });
      return;
    }
    if (content.length < 20) {
      res.status(400).json({ error: 'Article content must be at least 20 characters.' });
      return;
    }
    if (!isValidCategory(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }

    const created = await store.createPost({
      title,
      subtitle,
      slug: generateSlug(title),
      content,
      coverImage,
      category,
      tags,
      authorId: req.user!.id,
      status,
      featured,
    });

    res.status(201).json({ post: created });
  } catch (err) {
    next(err);
  }
});

postsRouter.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await store.findPostByIdOrSlug(String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    if (existing.authorId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only edit your own articles.' });
      return;
    }

    const updates: Record<string, any> = {};
    if (req.body?.title !== undefined) {
      const title = sanitizePlainText(req.body.title, 180);
      if (title.length < 3) {
        res.status(400).json({ error: 'Article title must be at least 3 characters.' });
        return;
      }
      updates.title = title;
    }
    if (req.body?.subtitle !== undefined) {
      updates.subtitle = sanitizePlainText(req.body.subtitle, 320);
    }
    if (req.body?.content !== undefined) {
      const content = sanitizeRichMarkdown(req.body.content, 50000);
      if (content.length < 20) {
        res.status(400).json({ error: 'Article content must be at least 20 characters.' });
        return;
      }
      updates.content = content;
    }
    if (req.body?.coverImage !== undefined) {
      updates.coverImage = sanitizeImageUrl(req.body.coverImage);
    }
    if (req.body?.category !== undefined) {
      if (!isValidCategory(req.body.category)) {
        res.status(400).json({ error: 'Please select a valid category.' });
        return;
      }
      updates.category = req.body.category;
    }
    if (req.body?.tags !== undefined) {
      updates.tags = sanitizeTags(req.body.tags);
    }
    if (req.body?.status !== undefined) {
      if (req.body.status !== 'draft' && req.body.status !== 'published') {
        res.status(400).json({ error: 'Invalid post status.' });
        return;
      }
      updates.status = req.body.status;
    }
    if (req.body?.featured !== undefined && req.user!.role === 'admin') {
      updates.featured = Boolean(req.body.featured);
    }

    const updated = await store.updatePost(existing.id, updates);
    res.json({ post: updated });
  } catch (err) {
    next(err);
  }
});

postsRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await store.findPostByIdOrSlug(String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    if (existing.authorId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own articles.' });
      return;
    }

    await store.deletePost(existing.id);
    res.json({ message: 'Article deleted successfully.' });
  } catch (err) {
    next(err);
  }
});
