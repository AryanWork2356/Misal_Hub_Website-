import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  /* Cloudflare's temporary *.workers.dev address must not show up in Google as a copy of the site */
  async headers() {
    return [{ source: '/:path*', has: [{ type: 'host', value: '.*\\.workers\\.dev' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  /* one address for search engines: the old *.vercel.app address forwards to the real domain (no duplicate site in Google) */
  async redirects() {
    return [
      { source: '/:path*', has: [{ type: 'host', value: 'misalhubweb.vercel.app' }], destination: 'https://www.misalhub.com/:path*', permanent: true },
    ];
  },
};

export default nextConfig;
