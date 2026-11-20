import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Make sure the share-image route can read the bundled fonts on Vercel.
  outputFileTracingIncludes: { "/og/**": ["./assets/fonts/**"] },
};

export default nextConfig;
