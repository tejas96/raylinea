import type { NextConfig } from 'next';

/**
 * apps/studio is pure frontend/BFF — no domain logic (CLAUDE.md). Route handlers exist only
 * for cookie/session BFF glue; everything domain-shaped calls apps/api via ts-rest.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: ['@raylinea/studio', '@raylinea/ui', '@raylinea/theme'],
};

export default nextConfig;
