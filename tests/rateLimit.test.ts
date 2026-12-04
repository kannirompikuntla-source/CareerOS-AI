import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { createRateLimiter } from '../server/rateLimit';

const makeReq = (ip = '203.0.113.7') => ({ ip }) as Request;

const makeRes = () => {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as unknown,
    setHeader(name: string, value: string) {
      res.headers[name.toLowerCase()] = value;
    },
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  return res as unknown as Response & { statusCode: number; headers: Record<string, string>; body: unknown };
};

describe('createRateLimiter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests up to the limit and then answers 429 with Retry-After', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 3 });
    const next = vi.fn();
    for (let i = 0; i < 3; i += 1) limiter(makeReq(), makeRes(), next);
    expect(next).toHaveBeenCalledTimes(3);

    const res = makeRes();
    limiter(makeReq(), res, next);
    expect(next).toHaveBeenCalledTimes(3);
    expect(res.statusCode).toBe(429);
    expect(res.headers['retry-after']).toBeDefined();
    expect(res.body).toEqual({ error: expect.stringContaining('Too many attempts') });
  });

  it('tracks each client address independently', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
    const next = vi.fn();
    limiter(makeReq('198.51.100.1'), makeRes(), next);
    limiter(makeReq('198.51.100.1'), makeRes(), next);
    limiter(makeReq('198.51.100.2'), makeRes(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('lets traffic through again once the window has elapsed', () => {
    vi.useFakeTimers();
    const limiter = createRateLimiter({ windowMs: 1_000, max: 1 });
    const next = vi.fn();
    limiter(makeReq(), makeRes(), next);
    limiter(makeReq(), makeRes(), next);
    expect(next).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1_001);
    limiter(makeReq(), makeRes(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });
});
