import type { NextFunction, Request, Response } from 'express';
import { store } from '../services/store.ts';
import type { PublicUser, UserRole } from '../types.ts';
import { AUTH_COOKIE_NAME, toPublicUser, verifyAuthToken } from '../utils/security.ts';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      authSource?: 'bearer' | 'cookie';
    }
  }
}

function extractToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, source: 'bearer' };
  }
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return { token: cookieToken.trim(), source: 'cookie' };
  }
  return { token: null, source: null };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const { token, source } = extractToken(req);
  if (!token || !source) {
    next();
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    next();
    return;
  }
  const user = await store.findUserById(payload.sub);
  if (user) {
    req.user = toPublicUser(user);
    req.authSource = source;
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  await optionalAuth(req, res, () => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
      return;
    }

    // Verify CSRF defense on cookie-authenticated state-changing requests
    if (
      req.authSource === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())
    ) {
      const requestedWith = req.headers['x-requested-with'];
      const origin = req.headers.origin;
      const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();

      let originMatchesHost = false;
      if (typeof origin === 'string' && host) {
        try {
          originMatchesHost = new URL(origin).host === host;
        } catch {
          originMatchesHost = false;
        }
      }

      if (requestedWith !== 'XMLHttpRequest' && !originMatchesHost) {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }

    next();
  });
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}
