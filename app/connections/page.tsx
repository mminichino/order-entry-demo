"use client";

import { useEffect, useState } from "react";

type PgConfig = {
  host: string;
  port: string;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  schema?: string;
};

type RedisConfig = {
  host: string;
  port: string;
  password?: string;
  db?: string;
  tls?: boolean;
};

const LS_PG_KEY = "oe_pg_config";
const LS_REDIS_KEY = "oe_redis_config";

export default function ConnectionsPage() {
  const [pg, setPg] = useState<PgConfig>({ host: "", port: "5432", database: "", user: "", password: "", ssl: false, schema: "" });
  const [redis, setRedis] = useState<RedisConfig>({ host: "", port: "6379", password: "", db: "0", tls: false });
  const [status, setStatus] = useState<string>("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    try {
      const sPg = localStorage.getItem(LS_PG_KEY);
      if (sPg) setPg(JSON.parse(sPg));
      const sRd = localStorage.getItem(LS_REDIS_KEY);
      if (sRd) setRedis(JSON.parse(sRd));
    } catch {}
  }, []);

  function save() {
    localStorage.setItem(LS_PG_KEY, JSON.stringify(pg));
    localStorage.setItem(LS_REDIS_KEY, JSON.stringify(redis));
    setStatus("Saved connection settings locally.");
  }

  async function testConnections() {
    setTesting(true);
    setStatus("Testing connections...");
    try {
      const [pgRes, rdRes] = await Promise.all([
        fetch("/api/postgres", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "test", pg }) }),
        fetch("/api/redis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "test", redis }) }),
      ]);
      const [pgJson, rdJson] = await Promise.all([pgRes.json(), rdRes.json()]);
      if (!pgRes.ok) throw new Error(pgJson.error || "Postgres test failed");
      if (!rdRes.ok) throw new Error(rdJson.error || "Redis test failed");
      setStatus(`OK: Postgres (${pgJson.message}) | Redis (${rdJson.message})`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setStatus(`Error: ${message}`);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-2xl font-semibold">Connections</h1>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Postgres</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm">Host</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={pg.host} onChange={(e)=>setPg({ ...pg, host: e.target.value })} placeholder="localhost" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Port</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={pg.port} onChange={(e)=>setPg({ ...pg, port: e.target.value })} placeholder="5432" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Database</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={pg.database} onChange={(e)=>setPg({ ...pg, database: e.target.value })} placeholder="postgres" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Schema (optional)</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={pg.schema || ""} onChange={(e)=>setPg({ ...pg, schema: e.target.value })} placeholder="public" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">User</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={pg.user} onChange={(e)=>setPg({ ...pg, user: e.target.value })} placeholder="postgres" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Password</span>
            <input type="password" className="border rounded px-3 py-2 bg-transparent" value={pg.password} onChange={(e)=>setPg({ ...pg, password: e.target.value })} placeholder="" />
          </label>
          <label className="flex items-center gap-2 mt-6">
            <input type="checkbox" checked={!!pg.ssl} onChange={(e)=>setPg({ ...pg, ssl: e.target.checked })} />
            <span className="text-sm">SSL</span>
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Redis</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm">Host</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={redis.host} onChange={(e)=>setRedis({ ...redis, host: e.target.value })} placeholder="localhost" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Port</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={redis.port} onChange={(e)=>setRedis({ ...redis, port: e.target.value })} placeholder="6379" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Password</span>
            <input type="password" className="border rounded px-3 py-2 bg-transparent" value={redis.password || ""} onChange={(e)=>setRedis({ ...redis, password: e.target.value })} placeholder="" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">DB</span>
            <input className="border rounded px-3 py-2 bg-transparent" value={redis.db || "0"} onChange={(e)=>setRedis({ ...redis, db: e.target.value })} placeholder="0" />
          </label>
          <label className="flex items-center gap-2 mt-6">
            <input type="checkbox" checked={!!redis.tls} onChange={(e)=>setRedis({ ...redis, tls: e.target.checked })} />
            <span className="text-sm">TLS</span>
          </label>
        </div>
      </section>

      <div className="flex gap-3">
        <button className="px-4 py-2 rounded bg-blue-600 text-white" onClick={save}>Save</button>
        <button disabled={testing} className="px-4 py-2 rounded bg-neutral-200 dark:bg-neutral-800" onClick={testConnections}>{testing ? "Testing..." : "Test"}</button>
      </div>
      {status && <div className="text-sm opacity-80">{status}</div>}
    </div>
  );
}
