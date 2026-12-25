import { type NextRequest, NextResponse } from 'next/server';
import { pages } from './routing/links';

const permanentRedirect = 308;
const pageRoots = new Set(Object.values(pages).map(({ slug }) => slug.split('/')[0]));

// Normalize locale casing before the Next server reads its prerender cache on macOS.
// Static hosts can serve the canonical files directly and reject unmatched paths.
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const [, first, ...rest] = url.pathname.split('/');
  if (!first || pageRoots.has(first.toLowerCase()) || !/^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(first)) {
    return NextResponse.next();
  }

  let canonical: string | undefined;
  try {
    [canonical] = Intl.getCanonicalLocales(first);
  } catch {
    // Unknown path segments are handled by the normal 404 route.
    return NextResponse.next();
  }
  if (!canonical || canonical === first || canonical.toLowerCase() !== first.toLowerCase()) {
    return NextResponse.next();
  }

  url.pathname = ['', canonical, ...rest].join('/');
  return NextResponse.redirect(url, permanentRedirect);
}

export const config = { matcher: '/((?!_next/|.*\\.).*)' };
