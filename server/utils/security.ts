import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { BLOG_CATEGORIES, type BlogCategory, type PublicUser, type UserRecord, type UserRole } from '../types.ts';

const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_JWT_SECRET;
}

export interface JwtPayload {
  sub: string;
  role: UserRole;
  username: string;
}

export function signAuthToken(user: Pick<UserRecord, 'id' | 'role' | 'username'>): string {
  const payload: JwtPayload = {
    sub: user.id,
    role: user.role,
    username: user.username,
  };
  return jwt.sign(payload, getJwtSecret(), { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifyAuthToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (typeof decoded === 'object' && decoded !== null && typeof decoded.sub === 'string') {
      return decoded as JwtPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export const AUTH_COOKIE_NAME = 'blogify_session';

export function setAuthCookie(res: Response, token: string): void {
  const maxAgeSeconds = 60 * 60 * 24 * 7;
  // Emit HttpOnly; Secure; SameSite=None; Partitioned directly so iframe preview sessions work reliably
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function clearAuthCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  if (!hashed || !hashed.startsWith('$2')) return false;
  return bcrypt.compare(plain, hashed);
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    profileImage: user.profileImage,
    bio: user.bio,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * Strips raw HTML tags and dangerous control characters to prevent stored XSS.
 * Blog articles use safe Markdown formatting rendered via React JSX elements.
 */
export function sanitizePlainText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeRichMarkdown(input: unknown, maxLength = 50000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/data:text\/html/gi, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeImageUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  // Allow relative local assets created for the app
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return trimmed.slice(0, 300);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export function isValidCategory(value: unknown): value is BlogCategory {
  return typeof value === 'string' && (BLOG_CATEGORIES as readonly string[]).includes(value);
}

export function sanitizeTags(raw: unknown): string[] {
  let list: string[] = [];
  if (Array.isArray(raw)) {
    list = raw.filter((item): item is string => typeof item === 'string');
  } else if (typeof raw === 'string') {
    list = raw.split(',');
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const tag of list) {
    const norm = sanitizePlainText(tag, 32).replace(/^#/, '').toLowerCase();
    if (norm.length >= 2 && !seen.has(norm)) {
      seen.add(norm);
      cleaned.push(norm);
    }
    if (cleaned.length >= 8) break;
  }
  return cleaned;
}

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 72);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'article'}-${suffix}`;
}

export function estimateReadingTime(content: string): number {
  const words = content
    .replace(/[#*_`>\-\[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}
