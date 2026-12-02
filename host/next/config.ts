import type { NextConfig } from 'next';
export function createNextConfig(overrides: NextConfig = {}): NextConfig {
const config: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/:file([a-zA-Z0-9_-]+-sitemap[0-9]*\\.xml)',
          destination: '/api/seo/sitemap?file=:file',
        },
        {
          source: '/:file([a-zA-Z0-9_-]+-sitemap\\.xsl)',
          destination: '/api/seo/sitemap?file=:file',
        },
      ],
    };
  },
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
  output: 'standalone',
  turbopack: { root: process.cwd() },
  webpack(config) {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };
    return config;
  },
};
return {...config,...overrides};
}
