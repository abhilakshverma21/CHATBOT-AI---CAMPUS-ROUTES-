/** @type {import('next').NextConfig} */
const MAP_API_URL = process.env.MAP_API_URL || "http://127.0.0.1:8000";

const nextConfig = {
  reactStrictMode: true,
  // The campus map (map-service) is a separate Python API; the browser only
  // ever talks to this origin, under /map-api.
  async rewrites() {
    return [{ source: "/map-api/:path*", destination: `${MAP_API_URL}/api/:path*` }];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
