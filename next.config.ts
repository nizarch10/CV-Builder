import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core', 'unpdf'],
  // The PDF route reads font files and the Chromium binary at run time.
  outputFileTracingIncludes: {
    '/api/pdf': ['./node_modules/@fontsource/**/files/*-{latin,latin-ext,bengali}-*-normal.woff2', './node_modules/@sparticuz/chromium/bin/**'],
  },
  poweredByHeader: false,
  async rewrites() {
    // Auth0 returns to the callback URL already registered for the app; while a social login is in flight, route it to the Auth0 handler.
    return { beforeFiles: [{ source: '/auth/callback', has: [{ type: 'cookie', key: 'proof_a0_flow' }], destination: '/api/auth0/callback' }], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ] }];
  },
};
export default config;
