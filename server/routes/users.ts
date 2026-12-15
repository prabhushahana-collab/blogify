import { Router } from 'express';
import { requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import { sanitizeImageUrl, sanitizePlainText, toPublicUser } from '../utils/security.ts';

export const usersRouter = Router();

usersRouter.get('/dashboard/summary', requireAuth, async (req, res, next) => {
  try {
    const summary = await store.getUserDashboardSummary(req.user!.id);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

usersRouter.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const updates: Record<string, any> = {};
    if (req.body?.username !== undefined) {
      const username = sanitizePlainText(req.body.username, 40);
      if (username.length < 2) {
        res.status(400).json({ error: 'Username must be at least 2 characters.' });
        return;
      }
      const existing = await store.findUserByUsername(username);
      if (existing && existing.id !== req.user!.id) {
        res.status(409).json({ error: 'That username is already taken.' });
        return;
      }
      updates.username = username;
    }
    if (req.body?.bio !== undefined) {
      updates.bio = sanitizePlainText(req.body.bio, 500);
    }
    if (req.body?.profileImage !== undefined) {
      updates.profileImage = sanitizeImageUrl(req.body.profileImage);
    }
    // Allow readers to upgrade themselves to authors (never allow self-elevation to admin)
    if (req.body?.role === 'author' && req.user!.role === 'reader') {
      updates.role = 'author';
    }

    const updated = await store.updateUserInternal(req.user!.id, updates);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    next(err);
  }
});

usersRouter.get('/:id', async (req, res, next) => {
  try {
    const user = await store.findUserById(String(req.params.id));
    if (!user) {
      res.status(404).json({ error: 'Author profile not found.' });
      return;
    }
    const postsResult = await store.listPosts({
      authorId: user.id,
      status: 'published',
      sort: 'newest',
      limit: 50,
    });
    const totalViews = postsResult.posts.reduce((sum, p) => sum + p.views, 0);

    // Strip private email on public profile responses
    res.json({
      profile: {
        id: user.id,
        username: user.username,
        profileImage: user.profileImage,
        bio: user.bio,
        role: user.role,
        createdAt: user.createdAt,
        totalPosts: postsResult.total,
        totalViews,
      },
      posts: postsResult.posts,
    });
  } catch (err) {
    next(err);
  }
});
