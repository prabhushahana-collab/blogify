import { Router } from 'express';
import { requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import type { UserRole } from '../types.ts';
import {
  clearAuthCookie,
  hashPassword,
  isValidEmail,
  sanitizePlainText,
  setAuthCookie,
  signAuthToken,
  toPublicUser,
  verifyPassword,
} from '../utils/security.ts';

export const authRouter = Router();

authRouter.get('/admin-status', async (_req, res, next) => {
  try {
    const hasAdmin = await store.hasAnyAdmin();
    res.json({ hasAdmin });
  } catch (err) {
    next(err);
  }
});

// One-time atomic bootstrap for claiming the first Admin account when no admin exists yet
authRouter.post('/setup-admin', async (req, res, next) => {
  try {
    if (process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()) {
      res.status(403).json({
        error: 'Admin credentials are managed via server environment configuration.',
      });
      return;
    }
    const alreadyHasAdmin = await store.hasAnyAdmin();
    if (alreadyHasAdmin) {
      res.status(409).json({ error: 'An administrator account has already been configured.' });
      return;
    }

    const username = sanitizePlainText(req.body?.username, 40);
    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }

    const [existingEmail, existingUsername] = await Promise.all([
      store.findUserByEmail(email),
      store.findUserByUsername(username),
    ]);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (existingUsername) {
      res.status(409).json({ error: 'This username is already taken.' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const created = await store.createUser({
      username,
      email,
      password: hashedPassword,
      profileImage: '',
      bio: 'Managing Editor & Platform Administrator at Blogify.',
      role: 'admin',
    });

    const token = signAuthToken(created);
    setAuthCookie(res, token);
    res.status(201).json({
      token,
      user: toPublicUser(created),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const username = sanitizePlainText(req.body?.username, 40);
    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = req.body?.role;
    const role: UserRole = requestedRole === 'reader' ? 'reader' : 'author';

    if (username.length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters long.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const [existingEmail, existingUsername] = await Promise.all([
      store.findUserByEmail(email),
      store.findUserByUsername(username),
    ]);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (existingUsername) {
      res.status(409).json({ error: 'That username is already in use. Please choose another.' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const created = await store.createUser({
      username,
      email,
      password: hashedPassword,
      profileImage: '',
      bio: role === 'author' ? 'Independent writer on Blogify.' : 'Avid reader on Blogify.',
      role,
    });

    const token = signAuthToken(created);
    setAuthCookie(res, token);
    res.status(201).json({
      token,
      user: toPublicUser(created),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const email = sanitizePlainText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please provide both email and password.' });
      return;
    }

    const user = await store.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({
      token,
      user: toPublicUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
