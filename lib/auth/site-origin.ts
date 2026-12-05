/**
 * Public origin used for OAuth and email redirects.
 *
 * `NEXT_PUBLIC_SITE_URL` must be the canonical production URL. Falling back to
 * the request URL keeps local development and preview deployments working.
 */
export function siteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

/** The origin the browser actually used for this request. */
export function requestOrigin(request: Request): string {
  return new URL(request.url).origin;
}

/** Rejects cross-site browser POSTs before they reach auth logic. */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === requestOrigin(request);
  } catch {
    return false;
  }
}
