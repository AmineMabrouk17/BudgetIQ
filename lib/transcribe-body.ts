import { MAX_AUDIO_BYTES } from "@/lib/transcribe";

/** Multipart framing, filenames and the small text fields around the audio. */
export const MAX_MULTIPART_BYTES = MAX_AUDIO_BYTES + 512 * 1024;

export class RequestBodyTooLargeError extends Error {
  constructor() {
    super("Request body exceeds the upload limit");
    this.name = "RequestBodyTooLargeError";
  }
}

/**
 * Parses multipart form data with a hard byte cap.
 *
 * `request.formData()` buffers the entire body before the route can inspect
 * `audio.size`, so a large body could exhaust the function before the 8 MB
 * check ran. This wrapper rejects a declared oversized body immediately and
 * aborts the stream as soon as it crosses the cap.
 */
export async function readLimitedFormData(
  request: Request,
  maxBytes = MAX_MULTIPART_BYTES
): Promise<FormData> {
  const contentLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new RequestBodyTooLargeError();
  }

  const contentType = request.headers.get("content-type");
  if (!contentType) throw new Error("Missing content type");
  if (!request.body) throw new Error("Missing request body");

  let received = 0;
  const limited = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > maxBytes) {
          controller.error(new RequestBodyTooLargeError());
          return;
        }
        controller.enqueue(chunk);
      },
    })
  );

  return new Response(limited, {
    headers: { "content-type": contentType },
  }).formData();
}
