import path from "path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: false,
  turbopack: { root: path.resolve(".") },
  serverExternalPackages: ["@remotion/renderer", "@remotion/bundler"],
};

export default nextConfig;