import type { Response } from 'express';

type HttpErrorLike = { message?: unknown; statusCode?: unknown };

/** Log implementation details on the server while returning safe messages to clients. */
export function handleRouteError(
  res: Response,
  error: unknown,
  context: string,
  message = 'An unexpected server error occurred.'
) {
  console.error(`[${context}]`, error);
  const candidate = error as HttpErrorLike | null;
  const statusCode = Number(candidate?.statusCode);
  if (Number.isInteger(statusCode) && statusCode >= 400 && statusCode < 500) {
    return res.status(statusCode).json({ error: typeof candidate?.message === 'string' ? candidate.message : message });
  }
  return res.status(500).json({ error: message });
}
