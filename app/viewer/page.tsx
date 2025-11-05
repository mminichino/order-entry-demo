"use client";

import { useEffect, useMemo, useState } from "react";

const LS_PG_KEY = "oe_pg_config";
const LS_REDIS_KEY = "oe_redis_config";

function inferIdColumn(table: string) {
  if (!table) return "";

  let singular: string;
  if (table.endsWith("es")) {
    singular = table.slice(0, -2);
  } else if (table.endsWith("s")) {
    singular = table.slice(0, -1);
  } else {
    singular = table;
  }

  return `${singular}_id`;
}

type PgResult = { ok: boolean; columns?: string[]; rows?: Record<string, unknown>[]; error?: string };
type RdResult = { ok: boolean; fields?: Record<string,string>; error?: string };

export default function DataViewerPage() {
  const [table, setTable] = useState("");
  const [idColumn, setIdColumn] = useState("");
  const [idValue, setIdValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [pgRes, setPgRes] = useState<PgResult | null>(null);
  const [rdRes, setRdRes] = useState<RdResult | null>(null);
  const [error, setError] = useState<string>("");
  const [showEdit, setShowEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editFields, setEditFields] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const inferred = inferIdColumn(table);
    setIdColumn(inferred);
  }, [table]);

  const hasConnections = useMemo(() => {
    try {
      return !!(localStorage.getItem(LS_PG_KEY) && localStorage.getItem(LS_REDIS_KEY));
    } catch {
      return false;
    }
  }, []);

  async function refresh() {
    setLoading(true);
    setError("");
    setPgRes(null);
    setRdRes(null);
    try {
      const pg = JSON.parse(localStorage.getItem(LS_PG_KEY) || "null");
      const redis = JSON.parse(localStorage.getItem(LS_REDIS_KEY) || "null");
      if (!pg || !redis) throw new Error("Please configure connections first.");
      if (!table || !idColumn || !idValue) throw new Error("Provide table, id column, and id value.");

      const key = `${table}:${idValue}`;

      const [pgResp, rdResp] = await Promise.all([
        fetch("/api/postgres", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pg, table, idColumn, idValue }),
        }),
        fetch("/api/redis", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ redis, key }),
        }),
      ]);

      const [pgJson, rdJson] = await Promise.all([pgResp.json(), rdResp.json()]);
      if (!pgResp.ok) throw new Error(pgJson.error || "Postgres query failed");
      if (!rdResp.ok) throw new Error(rdJson.error || "Redis query failed");
      setPgRes(pgJson);
      setRdRes(rdJson);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  const transposed = useMemo(() => {
    if (!pgRes?.columns || !pgRes?.rows) return null;
    const cols = pgRes.columns;
    const rows = pgRes.rows;
    return cols.map((col) => {
      return { col, values: rows.map((r) => r[col]) };
    });
  }, [pgRes]);

  function openEditDialog() {
    if (!pgRes?.rows || pgRes.rows.length === 0) return;
    const row = pgRes.rows[0] as Record<string, unknown>;
    const copy: Record<string, unknown> = {};
    Object.entries(row).forEach(([k, v]) => {
      copy[k] = v ?? "";
    });
    setEditFields(copy);
    setShowEdit(true);
  }

  async function saveEdit() {
    try {
      setSaving(true);
      setError("");
      const pg = JSON.parse(localStorage.getItem(LS_PG_KEY) || "null");
      if (!pg) throw new Error("Please configure Postgres connection first.");
      if (!table || !idColumn || !idValue) throw new Error("Provide table, id column, and id value.");

      const fields = { ...editFields };
      if (idColumn in fields) delete fields[idColumn];

      const resp = await fetch("/api/postgres", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pg, mode: "update", table, idColumn, idValue, fields }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || "Update failed");
      setShowEdit(false);
      await refresh();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Data Viewer</h1>

      {!hasConnections && (
        <div className="text-sm p-3 rounded border border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          No saved connections found. Please configure them on the Connections page first.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm">Table name</span>
          <input className="border rounded px-3 py-2 bg-transparent" placeholder="e.g. addresses" value={table} onChange={(e)=>setTable(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm">ID column</span>
          <input className="border rounded px-3 py-2 bg-transparent" placeholder="e.g. address_id" value={idColumn} onChange={(e)=>setIdColumn(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm">ID value</span>
          <input className="border rounded px-3 py-2 bg-transparent" placeholder="e.g. 101" value={idValue} onChange={(e)=>setIdValue(e.target.value)} />
        </label>
      </div>
      <div>
        <button disabled={loading} className="px-4 py-2 rounded bg-blue-600 text-white" onClick={refresh}>{loading ? "Refreshing..." : "Refresh"}</button>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border rounded">
          <div className="px-3 py-2 border-b font-medium flex items-center justify-between">
            <span>Postgres</span>
            {pgRes && pgRes.ok && (
              <button
                className="px-3 py-1.5 text-sm rounded bg-gray-700 text-white hover:bg-gray-800 disabled:opacity-50"
                onClick={openEditDialog}
                disabled={!pgRes?.rows || pgRes.rows.length === 0}
              >
                Edit
              </button>
            )}
          </div>
          <div className="p-3 overflow-auto">
            {!pgRes && <div className="text-sm opacity-70">No data yet.</div>}
            {pgRes && pgRes.ok && transposed && (
              <table className="min-w-full border-collapse">
                <tbody>
                  {transposed.map((row) => (
                    <tr key={row.col}>
                      <td className="p-2 align-top font-mono text-xs md:text-sm">{row.col}</td>
                      {row.values.map((v, i) => (
                        <td key={i} className="p-2 align-top font-mono text-xs md:text-sm whitespace-pre-wrap break-words">{String(v ?? "")}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {pgRes && !pgRes.ok && <div className="text-sm text-red-600">{pgRes.error}</div>}
          </div>
        </section>

        <section className="border rounded">
          <div className="px-3 py-2 border-b font-medium">Redis</div>
          <div className="p-3 overflow-auto">
            {!rdRes && <div className="text-sm opacity-70">No data yet.</div>}
            {rdRes && rdRes.ok && rdRes.fields && (
              <table className="min-w-full border-collapse">
                <tbody>
                  {Object.entries(rdRes.fields).length === 0 && (
                    <tr><td className="p-2 text-sm opacity-70">Key has no fields.</td></tr>
                  )}
                  {Object.entries(rdRes.fields).map(([k,v]) => (
                    <tr key={k}>
                      <td className="p-2 align-top font-mono text-xs md:text-sm whitespace-pre break-words">{k}</td>
                      <td className="p-2 align-top font-mono text-xs md:text-sm whitespace-pre-wrap break-words">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {rdRes && !rdRes.ok && <div className="text-sm text-red-600">{rdRes.error}</div>}
          </div>
        </section>
      </div>

      {showEdit && pgRes?.rows && pgRes.rows.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={()=>!saving && setShowEdit(false)} />
          <div className="relative bg-white dark:bg-neutral-900 rounded shadow-xl w-[90vw] max-w-2xl max-h-[85vh] flex flex-col">
            <div className="px-4 py-3 border-b font-medium flex items-center justify-between">
              <span>Edit row</span>
              <button className="text-sm px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>!saving && setShowEdit(false)} disabled={saving}>✕</button>
            </div>
            <div className="p-4 overflow-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pgRes.columns?.map((col) => (
                  <label key={col} className="flex flex-col gap-1">
                    <span className="text-xs uppercase tracking-wide opacity-70">{col}</span>
                    <input
                      className="border rounded px-3 py-2 bg-transparent"
                      value={String(editFields[col] ?? "")}
                      onChange={(e)=> setEditFields((prev)=> ({ ...prev, [col]: e.target.value }))}
                      disabled={col === idColumn || saving}
                    />
                  </label>
                ))}
              </div>
            </div>
            <div className="px-4 py-3 border-t flex items-center justify-end gap-2">
              <button className="px-4 py-2 rounded border" onClick={()=> setShowEdit(false)} disabled={saving}>Cancel</button>
              <button className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50" onClick={saveEdit} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
