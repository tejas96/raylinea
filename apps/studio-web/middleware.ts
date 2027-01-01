import { type NextRequest, NextResponse } from 'next/server';
import { frameOrigins } from './lib/frame-origins';

/** A customer's page, a page being printed and the test page stand alone: no website shows one. */
const ALONE = /^\/(p|print|test)(\/|$)/;

/** Every page names the websites that may show it. The list is the products', so a new one needs no release. */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const origins = ALONE.test(request.nextUrl.pathname) ? [] : await frameOrigins();
  const response = NextResponse.next();
  const who = origins.length === 0 ? "'none'" : origins.join(' ');
  response.headers.set('content-security-policy', `frame-ancestors ${who}`);
  return response;
}

export const config = {
  runtime: 'nodejs',
  // Not for a file: what the build made, and what `public/` holds.
  matcher: ['/((?!_next/static/|_next/image|studio/.*\\.[a-z0-9]+$|icon.svg$).*)'],
};
