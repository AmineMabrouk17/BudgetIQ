import crypto from "node:crypto";

/**
 * Signed headers that make the app treat a request as the demo user.
 *
 * Matches `lib/auth/preview-bypass.ts`: the timestamp and a random nonce are
 * signed together and accepted only inside a 60-second window. Tests compute a
 * fresh header set per navigation.
 */
export function previewAuthHeaders(): Record<string, string> {
  const secret = process.env.PREVIEW_TEST_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "PREVIEW_TEST_SECRET must be at least 32 characters for preview auth."
    );
  }

  const timestamp = String(Date.now());
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}`)
    .digest("hex");

  return {
    "x-test-auth-signature": signature,
    "x-test-auth-timestamp": timestamp,
    "x-test-auth-nonce": nonce,
  };
}
