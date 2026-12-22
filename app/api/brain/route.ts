import { createHash } from "node:crypto";
import { sameSecret } from "@/lib/basicAuth";
import { MAX_BODY, parseBrain, saveBrain } from "@/lib/brain";

const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Receives the snapshot shown at /brain. The sender keeps the token; only its
 * SHA-256 is configured here (BRAIN_TOKEN_SHA256).
 */
export async function POST(request: Request) {
  const expected = process.env.BRAIN_TOKEN_SHA256;
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!expected || !token) return reply(401, "unauthorized");
  const hash = createHash("sha256").update(token).digest("hex");
  if (!sameSecret(hash, expected.trim().toLowerCase())) return reply(401, "unauthorized");

  const body = await request.text();
  if (body.length > MAX_BODY) return reply(413, "too large");

  let brain;
  try {
    brain = parseBrain(JSON.parse(body));
  } catch {
    return reply(400, "invalid JSON");
  }
  if (!brain) return reply(422, "not a snapshot");

  try {
    await saveBrain(brain);
  } catch (error) {
    console.error("brain: saving the snapshot failed", error);
    return reply(502, "storage failed");
  }
  return reply(200, "saved");
}
