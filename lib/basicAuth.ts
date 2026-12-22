import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Constant-time comparison of two secrets of any length. */
export const sameSecret = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/**
 * Checks an HTTP Basic Auth header against a password. The username is
 * ignored. Without a configured password nobody gets in.
 */
export function isPasswordValid(header: string | null, expected: string | undefined): boolean {
  const encoded = header?.match(/^Basic\s+(.+)$/i)?.[1];
  if (!expected || !encoded) return false;

  const credentials = Buffer.from(encoded, "base64").toString("utf8");
  const separator = credentials.indexOf(":");
  if (separator === -1) return false;

  return sameSecret(credentials.slice(separator + 1), expected);
}
