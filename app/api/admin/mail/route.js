import { NextResponse } from "next/server";
import { db, dbConfigured, ensureSchema } from "../../../../lib/db";
import { getSettings, saveSettings, processJobs } from "../../../../lib/marketing";
import { mailConfigured } from "../../../../lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Nastavitve samodejnih mailov, dnevnik, naročniki. ?view=subs&q= za seznam naročnikov. */
export async function GET(req) {
  if (!dbConfigured()) return NextResponse.json({ ok: false });
  await ensureSchema();
  const sql = db();
  const u = new URL(req.url);
  if (u.searchParams.get("view") === "subs") {
    const q = `%${(u.searchParams.get("q") || "").trim().toLowerCase()}%`;
    const subs = await sql`SELECT id, email, name, lang, source, created_at, unsubscribed_at FROM subscribers
      WHERE lower(email) LIKE ${q} OR lower(COALESCE(name,'')) LIKE ${q} ORDER BY created_at DESC LIMIT 300`;
    return NextResponse.json({ ok: true, subs });
  }
  if (u.searchParams.get("view") === "igra") {
    const days = Math.min(90, Math.max(1, Number(u.searchParams.get("days")) || 30));
    const since = new Date(Date.now() - days * 864e5).toISOString();
    const [s] = await sql`SELECT
        COUNT(*) FILTER (WHERE kind = 'visit')::int AS visits,
        COUNT(DISTINCT sid) FILTER (WHERE kind = 'visit')::int AS visitors,
        COUNT(*) FILTER (WHERE kind = 'start')::int AS starts,
        COUNT(*) FILTER (WHERE kind = 'play')::int AS games,
        COUNT(*) FILTER (WHERE kind = 'play' AND score >= 1000)::int AS won,
        COALESCE(ROUND(AVG(score) FILTER (WHERE kind = 'play')), 0)::int AS avg,
        COALESCE(MAX(score) FILTER (WHERE kind = 'play'), 0)::int AS best,
        COALESCE(ROUND(AVG((stats->>'secs')::int) FILTER (WHERE kind = 'play')), 0)::int AS secs,
        COUNT(DISTINCT lower(email)) FILTER (WHERE kind = 'claim')::int AS players,
        COUNT(*) FILTER (WHERE kind = 'visit' AND device = 'telefon')::int AS phone,
        COUNT(*) FILTER (WHERE kind = 'visit' AND device = 'racunalnik')::int AS pc,
        COUNT(*) FILTER (WHERE kind = 'visit' AND lang = 'sl')::int AS l_sl,
        COUNT(*) FILTER (WHERE kind = 'visit' AND lang = 'hr')::int AS l_hr,
        COUNT(*) FILTER (WHERE kind = 'visit' AND lang = 'en')::int AS l_en,
        COALESCE(SUM((stats->'crashes'->>'skala')::int) FILTER (WHERE kind = 'play'), 0)::int AS c_skala,
        COALESCE(SUM((stats->'crashes'->>'pes')::int) FILTER (WHERE kind = 'play'), 0)::int AS c_pes,
        COALESCE(SUM((stats->'crashes'->>'skok')::int) FILTER (WHERE kind = 'play'), 0)::int AS c_skok,
        COALESCE(SUM((stats->>'pena')::int) FILTER (WHERE kind = 'play'), 0)::int AS c_pena
      FROM game_plays WHERE at > ${since}`;
    const [o] = await sql`SELECT COUNT(*)::int AS orders, COALESCE(SUM(total_cents),0)::int AS revenue FROM orders
      WHERE coupon_code IN ('GAME10','PLAY20') AND status <> 'preklicano' AND created_at > ${since}`;
    const daily = await sql`SELECT to_char(date_trunc('day', at AT TIME ZONE 'Europe/Ljubljana'), 'YYYY-MM-DD') AS d,
        COUNT(*) FILTER (WHERE kind = 'visit')::int AS visits, COUNT(*) FILTER (WHERE kind = 'play')::int AS games,
        COUNT(*) FILTER (WHERE kind = 'claim')::int AS claims
      FROM game_plays WHERE at > now() - interval '14 days' GROUP BY 1 ORDER BY 1`;
    const games = await sql`SELECT g.id, g.score, g.lang, g.device, g.design, g.stats, g.at,
        (SELECT c.email FROM game_plays c WHERE c.kind = 'claim' AND c.sid = g.sid AND g.sid IS NOT NULL ORDER BY c.at DESC LIMIT 1) AS email
      FROM game_plays g WHERE g.kind = 'play' AND g.at > ${since} ORDER BY g.at DESC LIMIT 200`;
    const claims = await sql`SELECT id, email, score, code, lang, mail_ok, at FROM game_plays WHERE kind = 'claim' ORDER BY at DESC LIMIT 300`;
    return NextResponse.json({ ok: true, days, stats: { ...s, ...o }, daily, games, claims });
  }
  const [stats] = await sql`SELECT
      (SELECT COUNT(*) FROM subscribers WHERE unsubscribed_at IS NULL)::int AS active,
      (SELECT COUNT(*) FROM subscribers WHERE unsubscribed_at IS NOT NULL)::int AS unsub,
      (SELECT COUNT(*) FROM mail_jobs WHERE status = 'cakajoce')::int AS waiting,
      (SELECT COUNT(*) FROM mail_jobs WHERE status = 'poslano' AND sent_at > now() - interval '30 days')::int AS sent30,
      (SELECT COUNT(*) FROM carts WHERE created_at > now() - interval '30 days')::int AS carts30,
      (SELECT COUNT(*) FROM carts WHERE recovered_order IS NOT NULL AND created_at > now() - interval '30 days')::int AS recovered30,
      (SELECT COALESCE(SUM(o.total_cents),0) FROM carts c JOIN orders o ON o.id = c.recovered_order WHERE c.created_at > now() - interval '30 days'
         AND EXISTS (SELECT 1 FROM mail_jobs j WHERE j.ref_id = c.id AND j.kind IN ('cart1','cart2') AND j.status = 'poslano'))::int AS recovered_cents`;
  const jobs = await sql`SELECT j.id, j.kind, j.email, j.send_at, j.sent_at, j.status, j.info FROM mail_jobs j
    ORDER BY (j.status = 'cakajoce') DESC, COALESCE(j.sent_at, j.send_at) DESC LIMIT 80`;
  return NextResponse.json({ ok: true, settings: await getSettings(), stats, jobs, resend: mailConfigured(), cron: Boolean(process.env.CRON_SECRET) });
}

/** { settings } | { action: "run" } | { action: "unsub"|"resub"|"add", email } */
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  if (!dbConfigured()) return NextResponse.json({ ok: false, message: "Baza ni povezana." }, { status: 503 });
  await ensureSchema();
  const sql = db();
  if (b.settings) {
    const n = (v, lo, hi, d) => { const x = parseInt(v, 10); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; };
    const s = b.settings;
    const saved = await saveSettings({ review_on: !!s.review_on, review_days: n(s.review_days, 1, 60, 10), review_discount: n(s.review_discount, 0, 50, 10),
      cart_on: !!s.cart_on, cart_h1: n(s.cart_h1, 1, 72, 1), cart_h2: n(s.cart_h2, 2, 168, 24), cart_discount2: n(s.cart_discount2, 0, 50, 10) });
    return NextResponse.json({ ok: true, settings: saved });
  }
  if (b.action === "customers") {
    // vse stranke (naročila + uvoz iz Shopifyja) → naročniki; kdor se je že odjavil, ostane odjavljen
    const r = await sql`INSERT INTO subscribers (email, lang, source, name)
      SELECT DISTINCT ON (e) e, 'sl', 'stranka', n FROM (
        SELECT lower(trim(email)) AS e, name AS n FROM orders WHERE email LIKE '%@%'
        UNION ALL SELECT lower(trim(email)), name FROM shop_customers WHERE email LIKE '%@%') x
      ORDER BY e
      ON CONFLICT (email) DO NOTHING RETURNING id`;
    const [t] = await sql`SELECT COUNT(*)::int AS n FROM subscribers WHERE unsubscribed_at IS NULL`;
    return NextResponse.json({ ok: true, added: r.length, active: t.n, message: `Dodanih ${r.length} strank. Aktivnih naročnikov: ${t.n}.` });
  }
  if (b.action === "run") return NextResponse.json({ ok: true, ...(await processJobs(40)) });
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ ok: false, message: "E-mail ni pravilen." }, { status: 400 });
  if (b.action === "add") await sql`INSERT INTO subscribers (email, lang, source, name) VALUES (${email}, 'sl', 'ročno', ${b.name || null})
    ON CONFLICT (email) DO UPDATE SET unsubscribed_at = NULL`;
  else if (b.action === "unsub") await sql`UPDATE subscribers SET unsubscribed_at = now() WHERE lower(email) = ${email}`;
  else if (b.action === "resub") await sql`UPDATE subscribers SET unsubscribed_at = NULL WHERE lower(email) = ${email}`;
  else return NextResponse.json({ ok: false, message: "Neznano dejanje." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
