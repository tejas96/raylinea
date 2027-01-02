import { InternalServerErrorException } from '@nestjs/common';
import { SESSION_LIFE_MS } from '@raylinea/domain';
import type { CookieOptions, Request, Response } from 'express';
import { ENV } from '../../config/env';

/** `__Host-` makes the browser refuse a copy of it from another subdomain; it asks for https. */
const SESSION_COOKIE = ENV.NODE_ENV === 'production' ? '__Host-session' : 'raylinea_session';

const options: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: ENV.NODE_ENV === 'production',
  path: '/',
};

/** The one way to the response in a ts-rest handler, which gets only the request. */
export function responseOf(req: Request): Response {
  if (req.res === undefined) throw new InternalServerErrorException('a request has no response');
  return req.res;
}

export function sessionSecretOf(req: Request): string | null {
  for (const pair of (req.headers.cookie ?? '').split(';')) {
    const at = pair.indexOf('=');
    if (at > 0 && pair.slice(0, at).trim() === SESSION_COOKIE) return pair.slice(at + 1).trim();
  }
  return null;
}

export function setSessionCookie(res: Response, secret: string): void {
  res.cookie(SESSION_COOKIE, secret, { ...options, maxAge: SESSION_LIFE_MS });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, options);
}
