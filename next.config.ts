import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // The assistant records voice notes, so the app itself may use the
    // microphone; everything else stays denied.
    value: "camera=(), microphone=(self), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

// Next.js dev server blocks non-localhost origins from loading dev resources
// (HMR, and it breaks client hydration) unless listed here. Loaded from
// ALLOWED_DEV_ORIGINS (comma-separated) so dev-only origins stay out of git.
function readAllowedDevOrigins(): string[] {
  const list = (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.length > 0) return list;
  // Turbopack evaluates next.config.ts in a worker that does not have
  // .env.local loaded into process.env, so fall back to reading the file.
  try {
    const file = join(process.cwd(), ".env.local");
    // .env.local is optional (and absent on Vercel). Only read it when it is
    // actually present; a missing file is not an error.
    if (!existsSync(file)) return [];
    const line = readFileSync(file, "utf8")
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.startsWith("ALLOWED_DEV_ORIGINS="));
    if (line) {
      return line
        .slice("ALLOWED_DEV_ORIGINS=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  } catch {
    // A malformed or unreadable optional file is not a build failure.
  }
  return [];
}

const allowedDevOrigins = readAllowedDevOrigins();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(allowedDevOrigins.length > 0 ? { allowedDevOrigins } : {}),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.googleusercontent.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;