import type { NextConfig } from 'next';
import { webEnv } from './lib/env';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  transpilePackages: ['@raylinea/ui', '@raylinea/theme'],
  // The browser knows one origin, so the session's cookie is never another site's.
  rewrites: () =>
    Promise.resolve([
      { source: '/api/:path*', destination: `${webEnv.NEXT_PUBLIC_API_URL}/:path*` },
    ]),
};

export default nextConfig;
