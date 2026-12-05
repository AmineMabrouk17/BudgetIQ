import { describe, expect, it } from "vitest";
import { getClientIp } from "@/lib/request-ip";

describe("getClientIp", () => {
  it("prefers proxy-controlled headers", () => {
    expect(
      getClientIp(
        new Headers({
          "x-real-ip": "203.0.113.9",
          "x-forwarded-for": "198.51.100.1, 203.0.113.9",
        })
      )
    ).toBe("203.0.113.9");
  });

  it("uses the last forwarded hop so a client cannot prepend a fake IP", () => {
    expect(
      getClientIp(
        new Headers({ "x-forwarded-for": "1.2.3.4, 198.51.100.7" })
      )
    ).toBe("198.51.100.7");
  });

  it("returns unknown when no address header is present", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
