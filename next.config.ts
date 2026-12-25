import type { NextConfig } from 'next';
import withPWAInit from '@ducanh2912/next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  register: true,
  // Keep the project screenshot sets out of the service worker precache;
  // galleries and cards lazy-load only the ones a visitor scrolls to.
  publicExcludes: [
    '!noprecache/**/*',
    '!balancely/**/*',
    '!backup/**/*',
    '!tyler-grant-site/**/*',
  ],
  disable: process.env.NODE_ENV === 'development',
  workboxOptions: {
    skipWaiting: true,
  },
});

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Source images are immutable (unique keys), so keep optimized
    // variants for 31 days instead of the 4h default.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.tyler-grant.com',
        pathname: '/**',
      },
    ],
  },
  // Required for Next.js 16 with Turbopack
  turbopack: {},
  // The Demos tab was removed; send old links to Projects instead.
  async redirects() {
    return [{ source: '/demo', destination: '/projects', permanent: true }];
  },
};

export default withPWA(nextConfig);
