/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.mlstatic.com",
      },
      {
        protocol: "http",
        hostname: "*.mlstatic.com",
      },
    ],
  },
  // Los secretos de entorno (MELI_CLIENT_ID, MELI_CLIENT_SECRET, etc.)
  // son accesibles solo en el servidor porque NO tienen el prefijo NEXT_PUBLIC_.
  // No se necesita serverRuntimeConfig en Next.js 15+.
};

module.exports = nextConfig;
