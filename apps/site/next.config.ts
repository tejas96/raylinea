import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The pre-rendered shell only serves local icons and its generated social card.
  images: { unoptimized: true },
};

export default nextConfig;
