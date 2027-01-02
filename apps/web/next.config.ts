import { join } from 'node:path';
import type { NextConfig } from 'next';
import { webEnv } from './lib/env';
import { firstFiles } from './lib/first-files';

/** Every part, the ones of Animate UI too, takes the small Motion, and what moves it comes later. */
const SMALL_MOTION = '../../packages/ui/src/motion/small.ts';

/** What is changed of webpack's own settings; only `next build` uses it. */
interface Bundler {
  readonly resolve: { readonly alias: Record<string, string> };
  readonly optimization: { readonly splitChunks: { readonly cacheGroups: object } };
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  transpilePackages: ['@raylinea/ui', '@raylinea/theme'],
  webpack: (config: Bundler, { isServer, dev }: { isServer: boolean; dev: boolean }) => {
    config.resolve.alias['motion/react$'] = join(process.cwd(), SMALL_MOTION);
    if (!isServer && !dev) Object.assign(config.optimization.splitChunks.cacheGroups, firstFiles);
    return config;
  },
  turbopack: { resolveAlias: { 'motion/react': SMALL_MOTION } },
  // The browser knows one origin, so the session's cookie is never another site's.
  rewrites: () =>
    Promise.resolve([
      { source: '/api/:path*', destination: `${webEnv.NEXT_PUBLIC_API_URL}/:path*` },
    ]),
};

export default nextConfig;
