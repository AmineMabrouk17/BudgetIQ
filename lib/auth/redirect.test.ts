import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/auth/redirect";

describe("safeRedirectPath", () => {
  it("accepts a same-origin relative path", () => {
    expect(safeRedirectPath("/dashboard?tab=all")).toBe("/dashboard?tab=all");
    expect(safeRedirectPath("/reset-password")).toBe("/reset-password");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    expect(safeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.example")).toBe("/dashboard");
  });

  it("rejects encoded protocol-relative and malformed paths", () => {
    expect(safeRedirectPath("/%2f%2fevil.example")).toBe("/dashboard");
    expect(safeRedirectPath("/%5cevil.example")).toBe("/dashboard");
    expect(safeRedirectPath("/%E0%A4%A")).toBe("/dashboard");
  });

  it("uses the supplied fallback", () => {
    expect(safeRedirectPath(null, "/login")).toBe("/login");
    expect(safeRedirectPath("//evil.example", "/login")).toBe("/login");
  });
});
