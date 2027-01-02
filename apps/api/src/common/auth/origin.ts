import { httpStatusFor } from '@raylinea/contracts';
import type { NextFunction, Request, Response } from 'express';
import { ENV } from '../../config/env';
import { sessionSecretOf } from './cookies';

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * A write comes from our own pages, or not at all. A browser always names the page a write comes from,
 * so a session cookie with no origin is refused too; another server's call carries neither.
 */
export function refuseForeignWrites(req: Request, res: Response, next: NextFunction): void {
  const { origin } = req.headers;
  const isForeign =
    origin === undefined ? sessionSecretOf(req) !== null : origin !== ENV.WEB_ORIGIN;
  if (READS.has(req.method) || !isForeign) {
    next();
    return;
  }
  res.status(httpStatusFor('FORBIDDEN')).json({
    error: {
      code: 'FORBIDDEN',
      message: 'This change did not come from a page of the product.',
      requestId: String(req.id),
    },
  });
}
