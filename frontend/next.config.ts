import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mahii/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
