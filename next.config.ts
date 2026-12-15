import type { NextConfig } from "next";

/* Safe browser-protection headers. Deliberately no Content-Security-Policy yet: Razorpay, Google sign-in and Google Maps
   load scripts and frames from their own addresses, and a wrong policy would break payment. geolocation stays allowed
   because the order page has a "use my location" button. */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      /* Cloudflare's temporary *.workers.dev address must not show up in Google as a copy of the site */
      { source: '/:path*', has: [{ type: 'host', value: '.*\\.workers\\.dev' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
  /* one address for search engines: the old *.vercel.app address forwards to the real domain (no duplicate site in Google) */
  async redirects() {
    return [
      /* one address only: misalhub.com forwards to www.misalhub.com */
      { source: '/:path*', has: [{ type: 'host', value: 'misalhub.com' }], destination: 'https://www.misalhub.com/:path*', permanent: true },
      { source: '/:path*', has: [{ type: 'host', value: 'misalhubweb.vercel.app' }], destination: 'https://www.misalhub.com/:path*', permanent: true },
    ];
  },
};

export default nextConfig;
