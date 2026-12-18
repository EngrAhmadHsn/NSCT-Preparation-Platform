import type { NextConfig } from 'next';

// GitHub Pages serves this project site from /NSCT-Preparation-Platform/.
// Local `next dev`/`next build` without GITHUB_PAGES stays at the root.
const basePath = process.env.GITHUB_PAGES === '1' ? '/NSCT-Preparation-Platform' : '';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'export',
  trailingSlash: true,
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
