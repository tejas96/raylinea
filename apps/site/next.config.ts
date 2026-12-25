import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Plain files in out/. The Caddyfile beside this one serves them and owns the redirects.
  output: 'export',
  // The pre-rendered shell only serves local icons and its generated social card.
  images: { unoptimized: true },
};

export default nextConfig;
