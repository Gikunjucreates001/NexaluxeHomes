import type { NextConfig } from "next";

const configuredSupabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : null;
  } catch {
    return null;
  }
})();

const supabaseImageHosts = new Set([
  "gkxhhhqvoonemufmjhgp.supabase.co",
  ...(configuredSupabaseHost ? [configuredSupabaseHost] : []),
]);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["169.254.83.107", "localhost", "127.0.0.1"],
  turbopack: {
    root: process.cwd(),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "nexaluxe.co.ke",
        pathname: "/wp-content/uploads/**",
      },
      ...Array.from(supabaseImageHosts, (hostname) => ({
        protocol: "https" as const,
        hostname,
        pathname: "/storage/v1/object/public/nexaluxe-products/**",
      })),
    ],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
};

export default nextConfig;
