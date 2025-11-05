import {NextRequest} from "next/server";
import {Pool} from 'pg';

export const runtime = "nodejs";

function isIdent(s: unknown): s is string {
  return typeof s === "string" && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body?.mode as string | undefined;
    const pg = body?.pg ?? {};

    const config = {
      host: String(pg.host || ""),
      port: Number(pg.port || 5432),
      database: String(pg.database || ""),
      schema: String(pg.schema || ""),
      user: String(pg.user || ""),
      password: String(pg.password || ""),
      ssl: pg.ssl ? { rejectUnauthorized: false } : undefined,
    } as const;

    const schema = typeof pg.schema === "string" && pg.schema ? String(pg.schema) : undefined;
    if (schema && !isIdent(schema)) {
      return Response.json({ ok: false, error: "Invalid schema name." }, { status: 400 });
    }

    const pool = new Pool(config);
    const client = await pool.connect();
    try {
      if (schema) {
        await client.query(`set search_path to ${schema}`);
      }

      if (mode === "test") {
        const { rows } = await client.query("select 1 as ok");
        return Response.json({ ok: true, message: `connected (result=${rows[0]?.ok})` });
      }

      const table = body?.table;
      const idColumn = body?.idColumn;
      const idValue = body?.idValue;

      if (!isIdent(table) || !isIdent(idColumn)) {
        return Response.json({ ok: false, error: "Invalid table or idColumn name." }, { status: 400 });
      }

      if (mode === "update") {
        const fields = (body?.fields ?? {}) as Record<string, unknown>;
        const entries = Object.entries(fields).filter(([k]) => isIdent(k) && k !== idColumn);
        if (entries.length === 0) {
          return Response.json({ ok: false, error: "No valid fields to update." }, { status: 400 });
        }
        const setFragments: string[] = [];
        const values: unknown[] = [];
        entries.forEach(([col, val], idx) => {
          setFragments.push(`${col} = $${idx + 1}`);
          values.push(val);
        });
        values.push(idValue);
        const whereParamIndex = values.length;

        try {
          await client.query('begin');
          const updateSql = `update ${table} set ${setFragments.join(", ")} where ${idColumn} = $${whereParamIndex}`;
          await client.query(updateSql, values);
          const selectSql = `select * from ${table} where ${idColumn} = $1`;
          const { rows, fields: flds } = await client.query(selectSql, [idValue]);
          await client.query('commit');
          return Response.json({ ok: true, columns: (flds || []).map(f => f.name), rows });
        } catch (e) {
          await client.query('rollback');
          const message = e instanceof Error ? e.message : String(e);
          return Response.json({ ok: false, error: message }, { status: 500 });
        }
      }

      const text = `select * from ${table} where ${idColumn} = $1`;
      const values = [idValue];
      const result = await client.query(text, values);

      return Response.json({ ok: true, columns: (result.fields || []).map((f) => f.name), rows: result.rows });
    } finally {
      client.release();
      await pool.end();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Postgres error:", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
