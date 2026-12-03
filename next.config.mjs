/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
    formats: ["image/webp"],
    minimumCacheTTL: 31536000, // optimised photos are cached for a year
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  },
};
export default nextConfig;
