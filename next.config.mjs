/**
 * NFC testing runs the dev server behind an https tunnel (iOS ignores tags
 * with http links). Allow that host for dev assets and Server Actions.
 */
const tunnelHost = (() => {
  try {
    const { hostname } = new URL(process.env.APP_ORIGIN ?? "");
    return hostname === "localhost" ? null : hostname;
  } catch {
    return null;
  }
})();

const noStore = [
  { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  // Passport and login URLs carry the guest's token. Never leak it.
  { key: "Referrer-Policy", value: "no-referrer" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(tunnelHost ? { allowedDevOrigins: [tunnelHost] } : {}),
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000", ...(tunnelHost ? [tunnelHost] : [])],
    },
  },
  async headers() {
    return [
      { source: "/b/:code", headers: noStore },
      { source: "/p/:token", headers: noStore },
      { source: "/login/:token", headers: noStore },
    ];
  },
};

export default nextConfig;
