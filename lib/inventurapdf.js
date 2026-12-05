import path from "node:path";
import { COMPANY } from "./legal";

/* Popisni list zaloge (inventura) za računovodstvo — PDF, pokončno A4.
   Vse vrednosti po nabavnih cenah brez DDV. */

const FONT = (n) => path.join(process.cwd(), "assets/fonts", n);
const num = (v, d = 2) =>
  v == null || v === "" ? "" : Number(v).toLocaleString("sl-SI", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" }).replace("−", "-");
const int = (v) => (v == null || v === "" ? "" : num(v, 0));
const sgn = (v) => (v > 0 ? "+" : "") + int(v);

export async function inventuraPdf({ date, rows, countedBy, responsible, warehouse }) {
  const { default: PDFDocument } = await import("pdfkit");
  const doc = new PDFDocument({ size: "A4", margin: 36, bufferPages: true,
    info: { Title: `Popisni list zaloge na dan ${date}`, Author: COMPANY.short } });
  doc.registerFont("R", FONT("Poppins-Regular.ttf"));
  doc.registerFont("B", FONT("Poppins-Bold.ttf"));
  const chunks = [];
  doc.on("data", (c) => chunks.push(c));
  const done = new Promise((res) => doc.on("end", () => res(Buffer.concat(chunks))));

  const L = 36, R = doc.page.width - 36, BOTTOM = doc.page.height - 56;
  const ink = "#111", gray = "#555", line = "#bbb";
  let y = 36;

  const t = (s, x, yy, w, { f = "R", s: size = 7.4, a = "left", c = ink } = {}) =>
    doc.font(f).fontSize(size).fillColor(c).text(String(s ?? ""), x, yy, { width: w, height: size * 1.45, align: a, ellipsis: true });
  const hr = (yy, col = line, wdt = 0.5) => doc.moveTo(L, yy).lineTo(R, yy).lineWidth(wdt).strokeColor(col).stroke();

  // ---- vrednosti ----
  const val = (q, c) => (q == null || c == null ? null : q * c);
  const items = rows.map((r) => ({ ...r, diff: r.counted - r.stock, bookV: val(r.stock, r.cost), realV: val(r.counted, r.cost), diffV: val(r.counted - r.stock, r.cost) }));
  const S = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const diffs = items.filter((r) => r.diff !== 0);
  const plus = diffs.filter((r) => r.diff > 0), minus = diffs.filter((r) => r.diff < 0);
  const noCost = diffs.filter((r) => r.cost == null).length;

  // ---- glava ----
  t("POPISNI LIST ZALOGE BLAGA", L, y, 400, { f: "B", s: 15 });
  t(`Inventura na dan ${date}`, L, y + 22, 400, { f: "B", s: 10.5 });
  t(COMPANY.name, R - 260, y, 260, { f: "B", s: 8, a: "right" });
  t(COMPANY.address, R - 260, y + 11, 260, { s: 7.4, a: "right", c: gray });
  t(`Matična št.: ${COMPANY.reg} · ID za DDV: ${COMPANY.vat}`, R - 260, y + 21, 260, { s: 7.4, a: "right", c: gray });
  y += 44; hr(y, ink, 1); y += 8;

  const info = [
    ["Skladišče", warehouse],
    ["Datum popisa", date],
    ["Popis izvedla", countedBy],
    ["Odgovorna oseba", responsible],
    ["Vrednotenje", "po nabavnih cenah, brez DDV (EUR)"],
  ];
  for (const [k, v] of info) { t(k + ":", L, y, 110, { c: gray, s: 8 }); t(v, L + 110, y, 380, { f: "B", s: 8 }); y += 12; }
  y += 8;

  // ---- povzetek ----
  t("POVZETEK", L, y, 300, { f: "B", s: 9.5 }); y += 15;
  const PX = [L, L + 250, L + 330, L + 410];
  const PW = [250, 76, 76, R - (L + 410)];
  const prow = (cells, bold, shade) => {
    if (shade) doc.rect(L, y - 3, R - L, 15).fill("#f1f1f1");
    cells.forEach((c, i) => t(c, PX[i] + (i ? 0 : 4), y, PW[i] - 4, { f: bold ? "B" : "R", s: 8, a: i ? "right" : "left" }));
    y += 15;
  };
  prow(["", "Postavk", "Kosov", "Nabavna vrednost (EUR)"], true, true);
  prow(["Knjižno stanje (po evidenci)", int(items.length), int(S(items, "stock")), num(S(items, "bookV"))]);
  prow(["Dejansko stanje (po popisu)", int(items.length), int(S(items, "counted")), num(S(items, "realV"))]);
  prow(["Viški (+)", int(plus.length), sgn(S(plus, "diff")), num(S(plus, "diffV"))]);
  prow(["Manjki (−)", int(minus.length), sgn(S(minus, "diff")), num(S(minus, "diffV"))]);
  hr(y - 3, ink, 0.8);
  prow(["NETO RAZLIKA", int(diffs.length), sgn(S(diffs, "diff")), num(S(diffs, "diffV"))], true);
  y += 4;
  const notes = [
    "Popisane so vse preštete postavke v glavnem skladišču. Blago v konsignaciji (Samana) ni vključeno.",
    "Nabavne cene so iz evidence nabav (Metakocka); pri artiklih brez cene je uporabljena povprečna cena vrste.",
  ];
  if (noCost) notes.push(`${noCost} postavk z razliko nima nabavne cene in v vrednosti ni upoštevanih.`);
  for (const n of notes) { doc.font("R").fontSize(7).fillColor(gray).text(n, L, y, { width: R - L }); y = doc.y + 2; }
  y += 10;

  // ---- tabele ----
  const COLS = [["Šifra (SKU)", 78, "left"], ["Artikel", 160, "left"], ["Vel.", 30, "left"], ["Knjižno", 38, "right"],
    ["Dejansko", 42, "right"], ["Razlika", 38, "right"], ["Nab. cena", 44, "right"], ["Knjižna vr.", 0, "right"]];
  const lastW = (R - L) - COLS.slice(0, -1).reduce((a, c) => a + c[1], 0);
  const X = []; let cx = L;
  for (const c of COLS) { X.push(cx); cx += c[1] || lastW; }

  const table = (title, list, lastTitle, lastKey) => {
    const heads = COLS.map((c, i) => (i === COLS.length - 1 ? [lastTitle, lastW, "right"] : c));
    const head = () => {
      t(title, L, y, 400, { f: "B", s: 9.5 }); y += 15;
      doc.rect(L, y - 3, R - L, 14).fill("#f1f1f1");
      heads.forEach(([h, w, a], i) => t(h, X[i] + 2, y, (w || lastW) - 6, { f: "B", s: 7, a }));
      y += 14;
    };
    if (y > BOTTOM - 60) { doc.addPage(); y = 36; }
    head();
    for (const r of list) {
      if (y > BOTTOM - 14) { doc.addPage(); y = 36; title = title.replace(/ \(nadaljevanje\)$/, "") + " (nadaljevanje)"; head(); }
      const cells = [r.sku, r.name, r.size, int(r.stock), int(r.counted), r.diff ? sgn(r.diff) : "0", num(r.cost), num(r[lastKey])];
      cells.forEach((c, i) => t(c, X[i] + 2, y, (heads[i][1] || lastW) - 6, { s: 7, a: heads[i][2], f: i === 5 && r.diff ? "B" : "R" }));
      y += 11;
      doc.moveTo(L, y - 2).lineTo(R, y - 2).lineWidth(0.3).strokeColor("#e2e2e2").stroke();
    }
    hr(y, ink, 0.8); y += 4;
    const tot = ["SKUPAJ", `${int(list.length)} postavk`, "", int(S(list, "stock")), int(S(list, "counted")), sgn(S(list, "diff")), "", num(S(list, lastKey))];
    tot.forEach((c, i) => t(c, X[i] + 2, y, (heads[i][1] || lastW) - 6, { f: "B", s: 7.2, a: heads[i][2] }));
    y += 22;
  };

  const byDiff = [...plus.sort((a, b) => b.diff - a.diff), ...minus.sort((a, b) => a.diff - b.diff)];
  table("RAZLIKE (VIŠKI IN MANJKI)", byDiff, "Vrednost razlike", "diffV");
  doc.addPage(); y = 36;
  table("CELOTEN POPIS (preštete postavke)", items, "Dejanska vr.", "realV");

  // ---- podpisi ----
  if (y > BOTTOM - 70) { doc.addPage(); y = 36; }
  y += 20;
  t(`Kraj in datum: Šmarje pri Jelšah, ${date}`, L, y, 300, { s: 8 }); y += 40;
  const sw = 200;
  doc.moveTo(L, y).lineTo(L + sw, y).lineWidth(0.6).strokeColor(ink).stroke();
  doc.moveTo(R - sw, y).lineTo(R, y).lineWidth(0.6).strokeColor(ink).stroke();
  t(`Popis izvedla: ${countedBy}`, L, y + 4, sw, { s: 7.6 });
  t(`Odgovorna oseba: ${responsible}`, R - sw, y + 4, sw, { s: 7.6 });

  // ---- noga ----
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc.page.margins.bottom = 0;
    const fy = doc.page.height - 36;
    doc.moveTo(L, fy - 6).lineTo(R, fy - 6).lineWidth(0.4).strokeColor(line).stroke();
    t(`${COMPANY.short} · Popisni list zaloge na dan ${date}`, L, fy, 350, { s: 6.8, c: gray });
    t(`Stran ${i + 1} od ${range.count}`, R - 120, fy, 120, { s: 6.8, c: gray, a: "right" });
  }
  doc.end();
  return done;
}
