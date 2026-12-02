import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Checks an access code (see /access). Only a SHA-256 of the founder's code is kept in this public repo; ACCESS_CODE
 * in the environment, when set, replaces it. The page itself stores the unlock in the browser.
 */
const DEFAULT_HASH = "899d0ee382097b2b1e7e45d75fc0e9139dc1415d3870e90cfb51f214e89d200d";
const sha = (s: string) => createHash("sha256").update(s).digest();
const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? norm(body.code).slice(0, 64) : "";
  const want = process.env.ACCESS_CODE ? sha(norm(process.env.ACCESS_CODE)) : Buffer.from(DEFAULT_HASH, "hex");
  const ok = code.length > 0 && timingSafeEqual(sha(code), want);
  if (!ok) await new Promise((r) => setTimeout(r, 600)); // slows guessing
  return Response.json({ ok }, { status: ok ? 200 : 401, headers: { "Cache-Control": "no-store" } });
}
