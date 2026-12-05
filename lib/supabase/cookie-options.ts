import type { CookieOptions } from "@supabase/ssr";

/**
 * Auth cookies are server-only: the browser never needs to read the access or
 * refresh token because every auth operation runs in a Route Handler or Server
 * Action. `Secure` is disabled only for the local HTTP dev server.
 */
export const AUTH_COOKIE_OPTIONS: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 30,
};
