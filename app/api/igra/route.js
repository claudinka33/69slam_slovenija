import { NextResponse } from "next/server";
import { db, dbConfigured, ensureSchema } from "../../../lib/db";
import { send, mailConfigured } from "../../../lib/mail";
import { unsubUrl } from "../../../lib/marketing";
import { tierFor, renderGameMail, gameMailSubject } from "../../../lib/igraMail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const M = {
  email: ["Vpiši pravilen e-mail.", "Enter a valid e-mail.", "Upiši ispravnu e-mail adresu."],
  consent: ["Za kodo potrdi prejemanje e-novic.", "To get the code, agree to receive e-mails.", "Za kod potvrdi primanje e-novosti."],
  score: ["Za kodo rabiš vsaj 1000 točk.", "You need at least 1000 points for a code.", "Za kod trebaš barem 1000 bodova."],
  later: ["Poskusi kasneje.", "Please try again later.", "Pokušaj kasnije."],
  fail: ["E-maila nismo mogli poslati. Preveri naslov in poskusi znova.", "We couldn't send the e-mail. Check the address and try again.", "E-mail nismo mogli poslati. Provjeri adresu i pokušaj ponovno."],
};

/**
 * Igra Zimski surf.
 * { type: "end", score, lang } → zabeleži odigrano igro (brez e-maila).
 * { email, score, consent, lang } → prijava na novice + e-mail s kodo (GAME10 / PLAY20), zapis v game_plays.
 */
export async function POST(req) {
  const b = await req.json().catch(() => null);
  const lang = ["sl", "hr", "en"].includes(b?.lang) ? b.lang : "sl";
  const i = lang === "en" ? 1 : lang === "hr" ? 2 : 0;
  const bad = (k, status = 400) => NextResponse.json({ ok: false, message: M[k][i] }, { status });
  const score = Math.max(0, Math.min(100000, Math.floor(Number(b?.score) || 0)));
  if (!dbConfigured()) return bad("later", 503);
  await ensureSchema();
  const sql = db();

  const sid = String(b?.sid || "").slice(0, 40) || null;
  const device = ["telefon", "racunalnik"].includes(b?.device) ? b.device : null;
  const design = String(b?.design || "").slice(0, 40) || null;
  if (b?.type === "visit" || b?.type === "start") {
    await sql`INSERT INTO game_plays (kind, score, lang, sid, device, design) VALUES (${b.type}, 0, ${lang}, ${sid}, ${device}, ${design})`;
    return NextResponse.json({ ok: true });
  }
  if (b?.type === "end") {
    const n = (v) => Math.max(0, Math.min(100000, Math.floor(Number(v) || 0)));
    const cr = b?.crashes || {};
    const stats = {
      secs: n(b?.secs), waves: n(b?.waves), tricks: n(b?.tricks), coins: n(b?.coins), tube: n(b?.tube),
      best: b?.best ? String(b.best).slice(0, 40) : null, lives: n(b?.lives), pena: n(b?.pena), quit: !!b?.quit,
      crashes: { skala: n(cr.skala), pes: n(cr.pes), skok: n(cr.skok) },
    };
    await sql`INSERT INTO game_plays (kind, score, lang, sid, device, design, stats) VALUES ('play', ${score}, ${lang}, ${sid}, ${device}, ${design}, ${JSON.stringify(stats)})`;
    return NextResponse.json({ ok: true });
  }

  const email = String(b?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return bad("email");
  if (!b?.consent) return bad("consent");
  const t = tierFor(score);
  if (!t) return bad("score");
  if (!mailConfigured()) return bad("later", 503);

  await sql`INSERT INTO subscribers (email, lang, source) VALUES (${email}, ${lang}, 'igra surf')
    ON CONFLICT (email) DO UPDATE SET unsubscribed_at = NULL`;
  // isti naslov in koda največ 1× na dan (da ne pošiljamo vedno znova)
  const [had] = await sql`SELECT id FROM game_plays WHERE lower(email) = ${email} AND code = ${t.code}
    AND mail_ok AND at > now() - interval '1 day' LIMIT 1`;
  let mailOk = null;
  if (!had) {
    const html = renderGameMail({ ...t, email, lang, unsub: unsubUrl(email, lang) });
    const r = await send({ to: email, subject: gameMailSubject(lang, t.code, t.percent), html, log: { kind: "igra" } });
    mailOk = !r?.error;
  }
  await sql`INSERT INTO game_plays (kind, email, score, code, lang, mail_ok, sid) VALUES ('claim', ${email}, ${score}, ${t.code}, ${lang}, ${mailOk}, ${sid})`;
  if (mailOk === false) return bad("fail", 502);
  return NextResponse.json({ ok: true, code: t.code });
}
