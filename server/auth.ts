import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../src/shared/types.ts';
import { db, type StoredUser } from './db.ts';

export const AUTH_COOKIE_NAME = 'salonbook_token';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const JWT_SECRET =
  (process.env.JWT_SECRET || process.env.BETTER_AUTH_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

export interface JwtPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authViaCookie?: boolean;
}

export function signAuthToken(user: StoredUser): string {
  return jwt.sign({ sub: user._id, role: user.role } satisfies JwtPayload, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL_SECONDS,
  });
}

export function verifyAuthToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof decoded !== 'object' || !decoded || typeof decoded.sub !== 'string') {
      return null;
    }
    return decoded as JwtPayload;
  } catch {
    return null;
  }
}

export function setAuthCookie(_req: Request, res: Response, token: string): void {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${TOKEN_TTL_SECONDS}`,
    'HttpOnly',
    'SameSite=None',
    'Secure',
    'Partitioned',
  ];
  res.append('Set-Cookie', parts.join('; '));
}

export function clearAuthCookie(res: Response): void {
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=None',
    'Secure',
    'Partitioned',
  ];
  res.append('Set-Cookie', parts.join('; '));
}

function isSameOriginMutation(req: Request): boolean {
  const customHeader = req.get('x-requested-with');
  if (customHeader && customHeader.toLowerCase() === 'xmlhttprequest') {
    return true;
  }
  const origin = req.get('origin');
  if (!origin) return false;
  const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function isAllowedOrigin(origin: string, req: Request): boolean {
  const requestHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  try {
    const originUrl = new URL(origin);
    if (requestHost && originUrl.host === requestHost) return true;
    const appUrl = (process.env.APP_URL || '').trim();
    if (appUrl && new URL(appUrl).origin === originUrl.origin) return true;
    return false;
  } catch {
    return false;
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  let token = '';
  let viaCookie = false;

  const authHeader = req.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && typeof req.cookies[AUTH_COOKIE_NAME] === 'string') {
    token = req.cookies[AUTH_COOKIE_NAME];
    viaCookie = true;
  }

  if (!token) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return;
  }

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
  if (viaCookie && isMutation && !isSameOriginMutation(req)) {
    res.status(403).json({ message: 'Cross-origin request rejected.' });
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    return;
  }

  const user = db.users.find((u) => u._id === payload.sub);
  if (!user) {
    clearAuthCookie(res);
    res.status(401).json({ message: 'Account not found. Please sign in again.' });
    return;
  }

  if (user.isBlocked) {
    res.status(403).json({
      code: 'USER_BLOCKED',
      message: 'Your account has been suspended. Please contact the salon administrator.',
    });
    return;
  }

  req.authUser = user;
  req.authViaCookie = viaCookie;
  next();
}

export function requireRole(role: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    if (req.authUser.role !== role) {
      res.status(403).json({
        message:
          role === 'admin'
            ? 'Administrator privileges are required for this action.'
            : 'This action is restricted to customer accounts.',
      });
      return;
    }
    next();
  };
}
