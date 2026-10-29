import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
};

export default nextConfig;
