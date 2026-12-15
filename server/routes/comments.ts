import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import { sanitizePlainText } from '../utils/security.ts';

export const commentsRouter = Router();

commentsRouter.get('/posts/:id/comments', optionalAuth, async (req, res, next) => {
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
    const comments = await store.listCommentsForPost(post.id);
    res.json({ comments, total: comments.length });
  } catch (err) {
    next(err);
  }
});

commentsRouter.post('/posts/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const post = await store.findPostByIdOrSlug(String(req.params.id));
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published article not found.' });
      return;
    }

    const content = sanitizePlainText(req.body?.content, 2000);
    if (content.length < 1) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }

    let parentCommentId: string | null = null;
    if (typeof req.body?.parentCommentId === 'string' && req.body.parentCommentId.trim()) {
      const parent = await store.findCommentById(req.body.parentCommentId.trim());
      if (!parent || parent.postId !== post.id) {
        res.status(400).json({ error: 'Parent comment not found on this article.' });
        return;
      }
      // Keep threading clean at 1 level deep (attach replies-to-replies to root parent)
      parentCommentId = parent.parentCommentId || parent.id;
    }

    const comment = await store.createComment({
      postId: post.id,
      userId: req.user!.id,
      content,
      parentCommentId,
    });
    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

commentsRouter.put('/comments/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await store.findCommentById(String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existing.userId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only edit your own comments.' });
      return;
    }

    const content = sanitizePlainText(req.body?.content, 2000);
    if (content.length < 1) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }

    const updated = await store.updateComment(existing.id, content);
    res.json({ comment: updated });
  } catch (err) {
    next(err);
  }
});

commentsRouter.delete('/comments/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await store.findCommentById(String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existing.userId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own comments.' });
      return;
    }

    await store.deleteComment(existing.id);
    res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    next(err);
  }
});
