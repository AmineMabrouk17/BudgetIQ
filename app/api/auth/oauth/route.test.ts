// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signInWithOAuth: mocks.signInWithOAuth },
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mocks.rateLimit(...args),
}));

import { POST } from "@/app/api/auth/oauth/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockResolvedValue({ success: true });
  mocks.signInWithOAuth.mockResolvedValue({
    data: { url: "https://accounts.google.com/o/oauth2/auth" },
    error: null,
  });
});

describe("POST /api/auth/oauth", () => {
  it("returns the provider URL from the server-side PKCE flow", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/auth/oauth", {
        method: "POST",
        headers: { origin: "http://localhost" },
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      url: "https://accounts.google.com/o/oauth2/auth",
    });
  });

  it("returns 502 when the provider URL is missing", async () => {
    mocks.signInWithOAuth.mockResolvedValue({ data: {}, error: null });

    const response = await POST(
      new NextRequest("http://localhost/api/auth/oauth", {
        method: "POST",
        headers: { origin: "http://localhost" },
      })
    );

    expect(response.status).toBe(502);
  });
});
