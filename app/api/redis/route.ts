import { NextRequest } from "next/server";
import Redis from "ioredis";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body?.mode as string | undefined;
    const r = body?.redis ?? {};

    const options = {
      host: r.host || "",
      port: Number(r.port || 6379),
      password: r.password || undefined,
      db: r.db != null ? Number(r.db) : undefined,
    };

    const client = new Redis(options);

    if (mode === "test") {
      const pong = await client.ping();
      await client.quit();
      return Response.json({ ok: true, message: `ping=${pong}` });
    }

    const key = String(body?.key || "");
    if (!key) {
      await client.quit();
      return Response.json({ ok: false, error: "Missing key" }, { status: 400 });
    }

    const map = await client.hgetall(key);
    await client.quit();

    return Response.json({ ok: true, key, fields: map });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Redis error:", message);
    return Response.json({ ok: false, error: message || String(e) }, { status: 500 });
  }
}
