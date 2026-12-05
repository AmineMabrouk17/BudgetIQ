import { afterEach, describe, expect, it, vi } from "vitest";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("security logging", () => {
  it("hashes identifiers instead of logging raw values", () => {
    const hash = hashForLog("user@example.com");
    expect(hash).toHaveLength(16);
    expect(hash).not.toContain("@");
    expect(hashForLog("user@example.com")).toBe(hash);
  });

  it("emits structured events", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    logSecurityEvent("login_failure", { ipHash: "abc", code: "invalid" });

    expect(info).toHaveBeenCalledOnce();
    const payload = JSON.parse(info.mock.calls[0][0] as string);
    expect(payload).toMatchObject({
      level: "security",
      event: "login_failure",
      ipHash: "abc",
      code: "invalid",
    });
  });
});
