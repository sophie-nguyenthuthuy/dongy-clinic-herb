import { NextResponse } from 'next/server';
import { z, type ZodSchema } from 'zod';

import { AuthError } from './rbac';
import { consume } from './rate-limit';
import { logger } from './logger';
import { env } from './env';

export interface ApiError {
  error: { code: string; message: string; issues?: unknown };
}

export function json<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  issues?: unknown,
): NextResponse<ApiError> {
  const body: ApiError = issues
    ? { error: { code, message, issues } }
    : { error: { code, message } };
  return NextResponse.json(body, { status });
}

export async function parseBody<S extends ZodSchema>(
  req: Request,
  schema: S,
): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiInputError('Body must be valid JSON');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiInputError('Validation failed', parsed.error.issues);
  }
  return parsed.data;
}

export class ApiInputError extends Error {
  constructor(
    message: string,
    public readonly issues?: unknown,
  ) {
    super(message);
    this.name = 'ApiInputError';
  }
}

/**
 * Standard wrapper for route handlers: enforces rate limit, catches
 * structured errors, logs, returns consistent JSON envelopes.
 */
export function route(
  handler: (req: Request) => Promise<NextResponse> | NextResponse,
  opts?: { scope?: 'public' | 'authenticated' },
) {
  return async function wrapped(req: Request): Promise<NextResponse> {
    const scope = opts?.scope ?? 'authenticated';
    const limit = scope === 'public' ? env().RATE_LIMIT_PUBLIC : env().RATE_LIMIT_AUTH;

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      'unknown';
    const key = `${scope}:${ip}:${new URL(req.url).pathname}`;
    const rl = consume(key, limit);
    if (!rl.ok) {
      return errorResponse('rate_limited', 'Too many requests', 429);
    }

    try {
      const res = await handler(req);
      res.headers.set('X-RateLimit-Remaining', String(rl.remaining));
      res.headers.set('X-RateLimit-Reset', String(Math.floor(rl.resetAt / 1000)));
      return res;
    } catch (err) {
      if (err instanceof AuthError) {
        return errorResponse(
          err.status === 401 ? 'unauthorized' : 'forbidden',
          err.message,
          err.status,
        );
      }
      if (err instanceof ApiInputError) {
        return errorResponse('invalid_input', err.message, 400, err.issues);
      }
      logger.error({ err, url: req.url }, 'Unhandled API error');
      return errorResponse('internal_error', 'Something went wrong', 500);
    }
  };
}
