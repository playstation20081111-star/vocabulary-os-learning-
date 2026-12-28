import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  claimAdminCredentialOnce,
  getAdminCredential,
  logSystemEvent,
} from '../db/media-db.ts';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const activeSessions = new Map<string, number>(); // token -> expiresAt

function getEnvAdminToken(): string | null {
  const val = process.env.ADMIN_API_TOKEN?.trim();
  return val && val.length >= 8 ? val : null;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function issueSessionToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  // Prune expired sessions
  for (const [k, exp] of activeSessions.entries()) {
    if (exp <= now) activeSessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const exp = now + SESSION_TTL_MS;
  activeSessions.set(token, exp);
  return { token, expiresAt: new Date(exp).toISOString() };
}

function extractPresentedToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim() || null;
  }
  const headerToken = req.headers['x-admin-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  return null;
}

export function getAdminAuthStatus(): {
  envTokenConfigured: boolean;
  passwordClaimed: boolean;
  setupRequired: boolean;
  authMode: 'env_token' | 'claimed_password' | 'unclaimed_setup';
} {
  const envTokenConfigured = Boolean(getEnvAdminToken());
  const passwordClaimed = Boolean(getAdminCredential());
  return {
    envTokenConfigured,
    passwordClaimed,
    setupRequired: !envTokenConfigured && !passwordClaimed,
    authMode: envTokenConfigured
      ? 'env_token'
      : passwordClaimed
      ? 'claimed_password'
      : 'unclaimed_setup',
  };
}

export function claimFirstRunAdminPassword(password: string): {
  ok: boolean;
  error?: string;
  token?: string;
  expiresAt?: string;
} {
  if (getEnvAdminToken()) {
    return { ok: false, error: 'ADMIN_API_TOKEN is already configured via environment secrets.' };
  }
  if (password.length < 10 || password.length > 128) {
    return { ok: false, error: 'Admin password must be between 10 and 128 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  const claimed = claimAdminCredentialOnce(salt, hash);
  if (!claimed) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  logSystemEvent('info', 'admin_auth', 'First-run admin password claimed successfully.');
  const session = issueSessionToken();
  return { ok: true, ...session };
}

export function loginAdmin(secret: string): {
  ok: boolean;
  error?: string;
  token?: string;
  expiresAt?: string;
} {
  const clean = secret.trim();
  if (!clean) return { ok: false, error: 'Credentials are required.' };

  const envToken = getEnvAdminToken();
  if (envToken) {
    if (timingSafeEqualStr(clean, envToken)) {
      const session = issueSessionToken();
      return { ok: true, ...session };
    }
    logSystemEvent('warn', 'admin_auth', 'Rejected invalid env admin token attempt.');
    return { ok: false, error: 'Invalid admin token.' };
  }

  const cred = getAdminCredential();
  if (!cred) {
    return { ok: false, error: 'Admin access is not set up yet. Complete first-run setup.' };
  }
  const candidateHash = hashPassword(clean, cred.salt);
  if (timingSafeEqualStr(candidateHash, cred.hash)) {
    const session = issueSessionToken();
    return { ok: true, ...session };
  }
  logSystemEvent('warn', 'admin_auth', 'Rejected invalid admin password login attempt.');
  return { ok: false, error: 'Invalid admin password.' };
}

export function logoutAdminToken(req: Request): void {
  const token = extractPresentedToken(req);
  if (token) activeSessions.delete(token);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const presented = extractPresentedToken(req);
  if (!presented) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }

  // 1. Check active in-memory session token
  const exp = activeSessions.get(presented);
  if (exp && exp > Date.now()) {
    next();
    return;
  }
  if (exp) activeSessions.delete(presented);

  // 2. Allow direct env ADMIN_API_TOKEN header for CLI / automation
  const envToken = getEnvAdminToken();
  if (envToken && timingSafeEqualStr(presented, envToken)) {
    next();
    return;
  }

  res.status(403).json({ error: 'Forbidden: invalid or expired admin credentials.' });
}
