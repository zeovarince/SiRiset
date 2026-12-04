import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sembunyikan header X-Powered-By & badge "N" mode dev (keamanan + tampilan proyektor UAS).
  poweredByHeader: false,
  devIndicators: false,
  outputFileTracingExcludes: {
    "*": [
      ".git/**",
      ".next/cache/**",
      ".vercel/**",
      "dokumentasi/**",
      "markdown/**",
      "storage/**",
      "demo-assets/**",
      "src/**",
      "prisma/seed.ts",
    ],
  },
  experimental: {
    serverActions: {
      // Unggah PDF maks 4 MB + overhead multipart (aman di bawah batas 4.5 MB Vercel Serverless).
      bodySizeLimit: "4.5mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/register",
        destination: "/login?mode=register",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
        ],
      },
    ];
  },
};

export default nextConfig;
