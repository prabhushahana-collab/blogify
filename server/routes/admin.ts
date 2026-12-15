import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import type { UserRole } from '../types.ts';
import { toPublicUser } from '../utils/security.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/stats', async (_req, res, next) => {
  try {
    const stats = await store.getAdminStats();
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await store.listUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id/role', async (req, res, next) => {
  try {
    const targetId = String(req.params.id);
    const role = req.body?.role as UserRole;
    if (role !== 'admin' && role !== 'author' && role !== 'reader') {
      res.status(400).json({ error: 'Invalid role selected.' });
      return;
    }
    if (targetId === req.user!.id && role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own administrator role.' });
      return;
    }
    const updated = await store.updateUserInternal(targetId, { role });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/users/:id', async (req, res, next) => {
  try {
    const targetId = String(req.params.id);
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'You cannot delete your own administrator account.' });
      return;
    }
    const deleted = await store.deleteUser(targetId);
    if (!deleted) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ message: 'User account deleted.' });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/posts', async (_req, res, next) => {
  try {
    const result = await store.listPosts({ status: 'all', sort: 'newest', limit: 100 });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/posts/:id', async (req, res, next) => {
  try {
    const existing = await store.findPostByIdOrSlug(String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    await store.deletePost(existing.id);
    res.json({ message: 'Article removed by administrator.' });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/comments', async (_req, res, next) => {
  try {
    const comments = await store.listAllComments();
    res.json({ comments });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/comments/:id', async (req, res, next) => {
  try {
    const deleted = await store.deleteComment(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    res.json({ message: 'Comment removed by administrator.' });
  } catch (err) {
    next(err);
  }
});
