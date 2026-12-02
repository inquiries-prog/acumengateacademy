import type { NextConfig } from "next";

const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Supabase Storage is the image host once configured (SRS 4).
      ...(supabaseHost
        ? [{ protocol: "https" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
        : []),
      // YouTube poster frames for the demo-class tiles. The video itself still
      // plays inline via youtube-nocookie (SRS 7.1.6 - never sent off-site).
      { protocol: "https" as const, hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  async redirects() {
    // The bare domain always goes to www (the canonical host). Done here, not
    // in the hosting panel, so it behaves the same on Hostinger and Vercel.
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "acumengateacademy.com" }],
        destination: "https://www.acumengateacademy.com/:path*",
        statusCode: 308,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
