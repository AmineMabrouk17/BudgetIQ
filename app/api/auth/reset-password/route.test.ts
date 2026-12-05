// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  updateUser: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getUser: () => mocks.getUser(),
  createClient: async () => ({
    auth: { updateUser: mocks.updateUser },
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mocks.rateLimit(...args),
}));

import { POST } from "@/app/api/auth/reset-password/route";

function request(password: string) {
  return new NextRequest("http://localhost/api/auth/reset-password", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
    },
    body: JSON.stringify({ password }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ id: "user-1" });
  mocks.rateLimit.mockResolvedValue({ success: true });
  mocks.updateUser.mockResolvedValue({ error: null });
});

describe("POST /api/auth/reset-password", () => {
  it("requires a recovery session", async () => {
    mocks.getUser.mockResolvedValue(null);

    const response = await POST(request("twelvechars!"));
    expect(response.status).toBe(401);
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("rejects a password shorter than 12 characters", async () => {
    const response = await POST(request("elevenchars"));
    expect(response.status).toBe(400);
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password for an authenticated recovery session", async () => {
    const response = await POST(request("twelvechars!"));
    expect(response.status).toBe(200);
    expect(mocks.updateUser).toHaveBeenCalledWith({
      password: "twelvechars!",
    });
  });
});
