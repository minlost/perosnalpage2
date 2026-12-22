import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Checks an HTTP Basic Auth header against INFO_PASSWORD. The username is
 * ignored. Without a configured password nobody gets in.
 */
export function isInfoAuthorized(header: string | null): boolean {
  const expected = process.env.INFO_PASSWORD;
  const encoded = header?.match(/^Basic\s+(.+)$/i)?.[1];
  if (!expected || !encoded) return false;

  const credentials = Buffer.from(encoded, "base64").toString("utf8");
  const separator = credentials.indexOf(":");
  if (separator === -1) return false;

  return timingSafeEqual(digest(credentials.slice(separator + 1)), digest(expected));
}
