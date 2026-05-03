/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'fonts.gstatic.com',
      },
    ],
    formats: ['image/webp', 'image/avif'],
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },

  compress: true,
  output: 'standalone',
  trailingSlash: false,

  // Optimize for large projects to prevent system crashes
  experimental: {
    // Reduce memory usage
    workerThreads: false,
    cpus: 1,
  },

  // Turbopack config (Next.js 16+ default)
  turbopack: {
    // Empty config to acknowledge Turbopack usage
  },

  webpack: (config) => {
    // Reduce file watchers to prevent system overload
    config.watchOptions = {
      poll: 1000, // Check for changes every second instead of watching all files
      aggregateTimeout: 300, // Delay before rebuilding
      ignored: /node_modules/, // Don't watch node_modules
    }
    return config
  },
}

module.exports = nextConfig
