// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  RequestBodyTooLargeError,
  readLimitedFormData,
} from "@/lib/transcribe-body";

function requestWithBody(
  body: ReadableStream<Uint8Array> | null,
  headers: Record<string, string>
): Request {
  return {
    headers: new Headers(headers),
    body,
  } as unknown as Request;
}

describe("readLimitedFormData", () => {
  it("rejects a declared oversized body before parsing", async () => {
    const request = requestWithBody(null, {
      "content-type": "multipart/form-data; boundary=x",
      "content-length": "2048",
    });

    await expect(readLimitedFormData(request, 1024)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError
    );
  });

  it("aborts a chunked body as soon as it crosses the cap", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(100));
        controller.enqueue(new Uint8Array(100));
        controller.close();
      },
    });
    const request = requestWithBody(body, {
      "content-type": "multipart/form-data; boundary=x",
    });

    await expect(readLimitedFormData(request, 50)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError
    );
  });

  it("parses a small multipart body normally", async () => {
    const form = new FormData();
    form.append("audio", new File([new Uint8Array(32)], "a.webm", { type: "audio/webm" }));
    const request = new Request("http://localhost/api/transcribe", {
      method: "POST",
      body: form,
    });

    const parsed = await readLimitedFormData(request, 1024 * 1024);
    expect(parsed.get("audio")).toBeInstanceOf(File);
  });
});
