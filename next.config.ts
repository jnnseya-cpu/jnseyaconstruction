import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Origin the browser PUTs uploads to (the private S3-compatible bucket). */
function uploadOrigin() {
  const bucket = process.env.S3_BUCKET || process.env.S3_BUCKET_NAME;
  if (!bucket) return "";
  if (process.env.S3_ENDPOINT) return new URL(process.env.S3_ENDPOINT).origin;
  const region = process.env.S3_REGION || process.env.AWS_REGION || "eu-west-2";
  return `https://${bucket}.s3.${region}.amazonaws.com https://${bucket}.s3.amazonaws.com`;
}

// NF-05: security headers. Scripts allow 'unsafe-inline' because Next.js injects
// inline bootstrap scripts; move to nonces via middleware if a stricter CSP is needed.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://plausible.io https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${uploadOrigin()} https://challenges.cloudflare.com https://plausible.io https://www.google-analytics.com https://*.google-analytics.com`,
  "frame-src https://challenges.cloudflare.com",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep <title> and <meta description> in <head> on every page (SEO), including
  // pages that read the query string, instead of streaming them into the body.
  htmlLimitedBots: /.*/,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Direct uploads send only a receipt; 5MB covers the no-JavaScript fallback within Vercel's 4.5MB request cap.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async redirects() {
    // Homeowner advice moved under Nseya Consultancy (26 Nov 2026).
    return [{ source: "/homeowners", destination: "/consultancy/homeowners", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), accelerometer=(), gyroscope=(), magnetometer=(), display-capture=(), browsing-topics=()",
          },
          // Stops other sites keeping a handle on this window (cross-window attacks).
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        ],
      },
    ];
  },
};

export default nextConfig;
