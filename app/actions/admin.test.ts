// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rateLimit: vi.fn(),
  cookieSet: vi.fn(),
  cookieGet: vi.fn(),
  cookieDelete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: mocks.cookieGet,
    set: mocks.cookieSet,
    delete: mocks.cookieDelete,
  }),
  headers: async () =>
    new Headers({
      "x-real-ip": "203.0.113.10",
    }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mocks.rateLimit(...args),
}));

import { authenticateAdmin } from "@/app/actions/admin";
import { verifyAdminSessionToken } from "@/lib/auth/admin-session";

function form(password: string): FormData {
  const data = new FormData();
  data.set("password", password);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  mocks.rateLimit.mockResolvedValue({ success: true });
  mocks.cookieGet.mockReturnValue(undefined);
});

describe("authenticateAdmin", () => {
  it("fails closed when ADMIN_PASSWORD is missing instead of accepting a default", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    vi.stubEnv("ADMIN_SESSION_SECRET", "");

    const result = await authenticateAdmin(form("admin12345"));

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not configured/i);
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("rejects a wrong password without setting a session", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "a".repeat(16));
    vi.stubEnv("ADMIN_SESSION_SECRET", "");

    const result = await authenticateAdmin(form("wrong-password"));

    expect(result.ok).toBe(false);
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("sets a signed, expiring session on the correct password", async () => {
    const password = "b".repeat(16);
    vi.stubEnv("ADMIN_PASSWORD", password);
    vi.stubEnv("ADMIN_SESSION_SECRET", "");

    const result = await authenticateAdmin(form(password));

    expect(result.ok).toBe(true);
    expect(mocks.cookieSet).toHaveBeenCalledOnce();
    const [, token, options] = mocks.cookieSet.mock.calls[0] as [
      string,
      string,
      { httpOnly: boolean; sameSite: string },
    ];
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("strict");
    expect(verifyAdminSessionToken(token)).toBe(true);
    expect(token).not.toBe("authenticated");
  });
});
