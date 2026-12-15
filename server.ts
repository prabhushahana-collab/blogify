import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { initializeDatabase, store } from './server/services/store.ts';
import { authRouter } from './server/routes/auth.ts';
import { postsRouter } from './server/routes/posts.ts';
import { commentsRouter } from './server/routes/comments.ts';
import { usersRouter } from './server/routes/users.ts';
import { adminRouter } from './server/routes/admin.ts';
import { newsletterRouter } from './server/routes/newsletter.ts';

async function startServer() {
  await initializeDatabase();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Trust reverse proxy headers for Cloud Run / Render deployments
  app.set('trust proxy', 1);

  // Explicit CORS allowlist (never wildcard on authenticated endpoints)
  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app') || origin.endsWith('.onrender.com')) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Basic security headers (avoid X-Frame-Options so AI Studio iframe preview works smoothly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: store.getMode() });
  });

  // REST API routes
  app.use('/api/auth', authRouter);
  app.use('/api/posts', postsRouter);
  app.use('/api', commentsRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/newsletter', newsletterRouter);

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler
  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('[Blogify Server Error]', err);
      const message =
        err instanceof Error && err.message && process.env.NODE_ENV !== 'production'
          ? err.message
          : 'An unexpected server error occurred.';
      res.status(500).json({ error: message });
    }
  );

  // Vite middleware in development; static dist serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Blogify] Full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Blogify] Fatal startup error:', err);
  process.exit(1);
});
