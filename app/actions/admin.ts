"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/auth/admin-session";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

const MIN_ADMIN_PASSWORD_LENGTH = 16;

function configuredAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < MIN_ADMIN_PASSWORD_LENGTH) return null;
  return password;
}

/** Compares fixed-length digests so length and prefix timing do not leak. */
function constantTimeEqual(left: string, right: string): boolean {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export async function verifyAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export async function authenticateAdmin(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  const ip = getClientIp(await headers());
  const rate = await rateLimit({
    prefix: "admin-auth",
    identifier: ip,
    limit: 5,
    window: 60,
  });

  if (rate.unavailable) {
    logSecurityEvent("admin_auth_unavailable", { ipHash: hashForLog(ip) });
    return {
      ok: false,
      error: "Admin access is temporarily unavailable. Please try again later.",
    };
  }

  if (!rate.success) {
    logSecurityEvent("admin_auth_rate_limited", { ipHash: hashForLog(ip) });
    return {
      ok: false,
      error: "Too many attempts. Please wait a minute and try again.",
    };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) {
    return { ok: false, error: "Password is required." };
  }

  const expected = configuredAdminPassword();
  if (!expected) {
    logSecurityEvent("admin_auth_not_configured", { ipHash: hashForLog(ip) });
    return {
      ok: false,
      error: "Admin access is not configured on this server.",
    };
  }

  if (!constantTimeEqual(password, expected)) {
    logSecurityEvent("admin_auth_failure", { ipHash: hashForLog(ip) });
    return { ok: false, error: "Incorrect admin password." };
  }

  const token = createAdminSessionToken();
  if (!token) {
    logSecurityEvent("admin_auth_secret_missing", { ipHash: hashForLog(ip) });
    return {
      ok: false,
      error: "Admin access is not configured on this server.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });

  logSecurityEvent("admin_auth_success", { ipHash: hashForLog(ip) });
  revalidatePath("/admin");
  return { ok: true };
}

export async function logoutAdmin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  revalidatePath("/admin");
}
