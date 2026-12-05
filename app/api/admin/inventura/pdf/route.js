import { NextResponse } from "next/server";
import { inventuraPdf } from "../../../../../lib/inventurapdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST {date, rows:[{sku,name,size,stock,counted,cost}]} → PDF popisni list (nabavne vrednosti). */
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const rows = Array.isArray(b.rows) ? b.rows.filter((r) => r && r.sku && Number.isFinite(Number(r.counted))).map((r) => ({
    sku: String(r.sku), name: String(r.name || ""), size: String(r.size || ""),
    stock: Number(r.stock) || 0, counted: Number(r.counted),
    cost: r.cost == null || r.cost === "" ? null : Number(r.cost),
  })) : [];
  if (!rows.length) return NextResponse.json({ ok: false, error: "Ni preštetih postavk." }, { status: 400 });
  const pdf = await inventuraPdf({
    date: String(b.date || ""), rows,
    countedBy: "Katarina Žuvić", responsible: "Claudia Seidl",
    warehouse: "Glavno skladišče (brez konsignacije Samana)",
  });
  return new NextResponse(pdf, { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
}
