import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  timeoutMs?: number;
  shouldRetry?: (err: unknown) => boolean;
}

export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label = 'operation'): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms during ${label}`)), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const retries = Math.max(0, opts.retries ?? 2);
  const baseDelayMs = Math.max(50, opts.baseDelayMs ?? 350);
  const shouldRetry =
    opts.shouldRetry ??
    ((err: unknown) => {
      const msg = String(err instanceof Error ? err.message : err).toLowerCase();
      if (msg.includes('per day') || msg.includes('daily limit') || msg.includes('free tier') || msg.includes('quota')) {
        return false;
      }
      return (
        msg.includes('timeout') ||
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('502') ||
        msg.includes('econnreset') ||
        msg.includes('fetch failed')
      );
    });

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const task = fn();
      return opts.timeoutMs ? await withTimeout(task, opts.timeoutMs, 'retryable-call') : await task;
    } catch (err) {
      lastErr = err;
      if (attempt >= retries || !shouldRetry(err)) break;
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastErr;
}

// Lightweight in-memory job lock to prevent duplicate expensive generation calls
const activeJobs = new Map<string, Promise<unknown>>();

export async function runWithJobLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = activeJobs.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const next = fn().finally(() => {
    activeJobs.delete(key);
  });
  activeJobs.set(key, next);
  return next;
}

export function isJobLocked(key: string): boolean {
  return activeJobs.has(key);
}

// Sliding-window rate limiter keyed by IP + route bucket
interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

export function createRateLimiter(opts: { windowMs: number; maxRequests: number; bucket: string }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${opts.bucket}:${ip}`;
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const entry = buckets.get(key) ?? { hits: [] };
    entry.hits = entry.hits.filter((ts) => ts > cutoff);
    if (entry.hits.length >= opts.maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait before trying again.',
        retryAfterSec: Math.ceil(opts.windowMs / 1000),
      });
      return;
    }
    entry.hits.push(now);
    buckets.set(key, entry);
    // Occasional pruning to avoid unbounded memory growth
    if (buckets.size > 500) {
      for (const [k, v] of buckets.entries()) {
        if (v.hits.every((ts) => ts <= cutoff)) buckets.delete(k);
      }
    }
    next();
  };
}

export function redactSecrets(input: string): string {
  return input
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, '[REDACTED_SECRET]')
    .replace(/Bearer\s+[0-9A-Za-z._-]{16,}/gi, 'Bearer [REDACTED]')
    .replace(/(api[_-]?key|token|secret)=([^&\s]+)/gi, '$1=[REDACTED]');
}

export function makeStableId(prefix: string): string {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}
