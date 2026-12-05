import { NextResponse } from "next/server";
import { db, dbConfigured } from "../../../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Arhiv zaključenih inventur: posnetek (stanje pred potrditvijo, prešteto, nabavna cena),
   iz katerega se kadarkoli znova naredi PDF in Excel za računovodstvo. */

async function ensure(sql) {
  await sql`CREATE TABLE IF NOT EXISTS inv_archive (
    id SERIAL PRIMARY KEY,
    date_label TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    summary JSONB,
    items JSONB NOT NULL
  )`;
}

function summarize(items) {
  let counted = 0, netQ = 0, netV = 0, bookV = 0, realV = 0;
  for (const it of items) {
    if (it.counted == null) continue;
    counted++;
    const d = it.counted - it.stock;
    netQ += d;
    if (it.cost != null) { netV += d * it.cost; bookV += it.stock * it.cost; realV += it.counted * it.cost; }
  }
  const r = (v) => Math.round(v * 100) / 100;
  return { counted, netQ, netV: r(netV), bookV: r(bookV), realV: r(realV) };
}

export async function GET(req) {
  if (!dbConfigured()) return NextResponse.json({ ok: false });
  const sql = db();
  await ensure(sql);
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const [row] = await sql`SELECT id, date_label, created_at, items FROM inv_archive WHERE id = ${Number(id)}`;
    if (!row) return NextResponse.json({ ok: false }, { status: 404 });
    return NextResponse.json({ ok: true, ...row });
  }
  const list = await sql`SELECT id, date_label, created_at, summary FROM inv_archive ORDER BY created_at DESC`;
  return NextResponse.json({ ok: true, list });
}

export async function POST(req) {
  if (!dbConfigured()) return NextResponse.json({ ok: false });
  const sql = db();
  await ensure(sql);
  const b = await req.json().catch(() => ({}));
  if (b.action === "delete") {
    await sql`DELETE FROM inv_archive WHERE id = ${Number(b.id)} AND created_at > now() - interval '1 hour'`;
    return NextResponse.json({ ok: true });
  }
  const items = Array.isArray(b.items) ? b.items.filter((x) => x && x.sku).map((x) => ({
    grp: String(x.grp || ""), sku: String(x.sku), name: String(x.name || ""), type: String(x.type || ""), size: String(x.size || ""),
    stock: Number(x.stock) || 0,
    counted: x.counted == null || x.counted === "" || !Number.isFinite(Number(x.counted)) ? null : Number(x.counted),
    cost: x.cost == null || x.cost === "" ? null : Number(x.cost),
  })) : [];
  if (!items.some((x) => x.counted != null)) return NextResponse.json({ ok: false, error: "Ni preštetih postavk." }, { status: 400 });
  const date = String(b.date || "").slice(0, 20);
  const summary = summarize(items);
  const [row] = await sql`INSERT INTO inv_archive (date_label, summary, items)
    VALUES (${date}, ${JSON.stringify(summary)}::jsonb, ${JSON.stringify(items)}::jsonb) RETURNING id`;
  return NextResponse.json({ ok: true, id: row.id });
}
