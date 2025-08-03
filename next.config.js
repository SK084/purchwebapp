/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    domains: ['localhost'],
  },
  env: {
    NEXTAUTH_URL: 'http://localhost:3001',
    NEXTAUTH_SECRET: 'sdfgfgfdgfdgfdgfdgfdgfdgfdgfdgfdgfd',
    MONGODB_URI: 'mongodb://localhost:27017/webapp1',
  },
  publicRuntimeConfig: {
    NEXTAUTH_URL: process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : 'production_url',
  },
  webpack: (config) => {
    // Add polyfills for node modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: false
    };

    config.ignoreWarnings = [
      (warning) => {
        return (
          warning.module &&
          warning.module.resource.includes('app/layout.css')
        );
      },
    ];

    return config;
  }
}

module.exports = nextConfig
