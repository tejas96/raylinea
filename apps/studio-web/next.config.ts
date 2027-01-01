import type { NextConfig } from 'next';

/** The separate studio's pages. Its own server is `apps/studio-api`; nothing here holds a rule. */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: ['@raylinea/ui', '@raylinea/theme', '@raylinea/studio'],
  // The test page is opened at this address, so that it frames the studio from another website.
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
