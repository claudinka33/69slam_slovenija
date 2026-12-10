import Link from "next/link";
import { getMenProducts, getOutletProducts, getSwimProducts, primeCatalog } from "../../lib/catalog";
import { getDict, LANGS, tx } from "../../lib/i18n";
import ProductGrid from "../../components/ProductGrid";
import BundleBar from "../../components/BundleBar";
import Image from "next/image";
import { IMG } from "../../lib/media";
import DetailShots from "../../components/DetailShots";
import { CountUp, Ticker } from "../../components/HeroExtras";
import { REVIEW_SUMMARY } from "../../lib/reviews";
import { db, dbConfigured } from "../../lib/db";
import { HeroText, GiftSection, HeroImage } from "../../components/Winter";
import { seasonPhase } from "../../lib/season";

// Modeli moških kopalk na prvi strani (prve 3 črke šifre)
const SWIM_MODELS = [
  { pre: ["SSB", "SEB"], kind: "ELASTIC", sl: "Elastic", en: "Elastic", sub: "" },
  { pre: ["SSN", "SSW", "SSZ", "SDW"], kind: "BOARDSHORT", sl: "Boardshort", en: "Boardshort", sub: "4-way stretch" },
  { pre: ["SSM"], kind: "VOLLEY", sl: "Volley short", en: "Volley short", sub: "4-way stretch" },
  { pre: ["SSC"], kind: "CLASSIC", sl: "Classic", en: "Classic", sub: "" },
  { pre: ["SSL", "SSX"], kind: "MEDIUM", sl: "Medium length", en: "Medium length", sub: "" },
  { pre: ["SLL", "SLX"], kind: "LONG", sl: "Long length", en: "Long length", sub: "" },
];

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = getDict(lang);
  return {
    title: tx(lang, "69SLAM.si — Moško spodnje perilo in kopalke", "69SLAM.si — Men's underwear & swimwear", "69SLAM.si — Muško donje rublje i kupaće hlače"),
    description: t.sub,
    alternates: {
      canonical: `https://69slam.si/${lang}`,
      languages: Object.fromEntries(LANGS.map((l) => [l, `https://69slam.si/${l}`])),
    },
  };
}

export default async function Home({ params }) {
  await primeCatalog();
  const { lang } = await params;
  const t = getDict(lang);
  const products = getMenProducts({ withEmpty: true });
  const boxers = products.filter((p) => p.group === "boksarice" && p.totalStock > 0);
  // od vsakega modela kopalk dizajn z največ zaloge (živa zaloga iz baze, sicer iz kataloga)
  const swimAll = getSwimProducts().filter((p) => p.img);
  let live = {};
  if (dbConfigured()) {
    try {
      const rows = await db()`SELECT code, SUM(GREATEST(stock,0))::int AS n FROM variants WHERE code LIKE 'SS%' OR code LIKE 'SL%' OR code LIKE 'SEB%' OR code LIKE 'SDW%' GROUP BY code`;
      live = Object.fromEntries(rows.map((r) => [r.code, r.n]));
    } catch {}
  }
  const stockOf = (p) => live[p.code] ?? p.totalStock ?? 0;
  // pravila: slika od blizu (ZOOM) ima prednost, nato največ zaloge; isti dizajn se ne ponovi pri dveh modelih
  const isZoom = (p) => /zoom/i.test(p.img || "");
  const usedNames = new Set();
  const swim = SWIM_MODELS.map((m) => {
    const list = swimAll.filter((p) => m.pre.some((x) => p.code.startsWith(x)) && stockOf(p) > 0)
      .sort((a, b) => (isZoom(b) - isZoom(a)) || (stockOf(b) - stockOf(a)));
    const want = { ELASTIC: "PLAIN AQUA GREEN", BOARDSHORT: "VICE", CLASSIC: "BALI", MEDIUM: "CANDY SPLASH" }[m.kind];
    const pick = (want && list.find((p) => p.name.toUpperCase().trim() === want)) || list.find((p) => !usedNames.has(p.name.toUpperCase())) || list[0];
    if (pick) usedNames.add(pick.name.toUpperCase());
    return pick ? { ...m, p: pick, n: list.length } : null;
  }).filter(Boolean);
  const outlet = getOutletProducts();
  const season = seasonPhase();
  // darila: 4 najbolj založeni redni printi spodnjic (brez razprodaje) + najnižja cena
  const giftPicks = boxers.filter((p) => p.img && !p.sale && !p.outlet).sort((a, b) => b.totalStock - a.totalStock).slice(0, 4)
    .map((p) => ({ code: p.code, slug: p.slug, name: p.name, img: p.img, price: p.price, effPrice: p.effPrice }));
  const giftFrom = boxers.filter((p) => !p.outlet && !p.sale).reduce((m, p) => Math.min(m, p.price), Infinity);

  return (
    <main>
      <section className={`hero hero2 ${season ? "winter" : ""}`}>
        <HeroImage initial={season}
          normal={<Image src="/img/hero.jpg" alt={tx(lang, "69SLAM moške spodnjice z drznim printom", "69SLAM men's underwear with a bold print", "69SLAM muške bokserice s odvažnim printom")} fill priority sizes="100vw" />}
          winter={<Image src="/img/hero-zima.jpg" alt={tx(lang, "Darilna škatlica 69SLAM s spodnjicami v ženski roki", "69SLAM gift box with boxers held in a woman's hand", "Poklon kutija 69SLAM s boksericama u ženskoj ruci")} fill priority sizes="100vw" />} />
        <div className="wrap">
          <HeroText lang={lang} initial={season} t={t}
            rating={<div className="hrate"><span>★★★★★</span> <b>{REVIEW_SUMMARY.rating}</b> · {REVIEW_SUMMARY.count} {tx(lang, "ocen kupcev", "customer reviews", "recenzija kupaca")}</div>}
            specs={<div className="specs">
              <div className="spec"><CountUp to={products.filter((p) => p.totalStock > 0).length} /><span>{t.spec1}</span></div>
              <div className="spec"><CountUp to={500} suffix="+" /><span>{t.spec2}</span></div>
              <div className="spec"><CountUp to={15} prefix="−" suffix=" %" ms={900} /><span>{t.spec3}</span></div>
            </div>} />
        </div>
      </section>

      <Ticker items={[
        tx(lang, "Ne lezejo navzgor", "Never ride up", "Ne podižu se"),
        tx(lang, "Hitro sušenje", "Quick drying", "Brzo sušenje"),
        tx(lang, "Svežina ves dan", "All-day fresh", "Svježina cijeli dan"),
        tx(lang, "Drzni printi", "Bold prints", "Odvažni printovi"),
        tx(lang, "100 % original 69SLAM", "100% original 69SLAM", "100 % original 69SLAM"),
      ]} />

      <section className="usps">
        <div className="wrap">
          <div className="usp"><span className="dot">▸</span><span>{t.usp1}</span></div>
          <div className="usp"><span className="dot">▸</span><span>{t.usp2}</span></div>
          <div className="usp"><span className="dot">▸</span><span>{t.usp3}</span></div>
          <div className="usp"><span className="dot">▸</span><span>{t.usp4}</span></div>
        </div>
      </section>

      <GiftSection lang={lang} initial={season} t={t} picks={giftPicks} fromPrice={Number.isFinite(giftFrom) ? giftFrom : null} />

      {outlet.length > 0 && (
        <Link href={`/${lang}/vse-more-ven`} className="outbar">
          <span className="ob-tag">{t.out_badge}</span>
          <b>{t.out_banner}</b>
          <span className="ob-cta">{t.out_cta}</span>
        </Link>
      )}

      <section className="shop wrap" id="shop">
        <div className="shead">
          <div className="over">{t.shop_over}</div>
          <h2>{t.shop_title}</h2>
          <div className="note">{t.shop_note}</div>
        </div>
        <ProductGrid products={products} lang={lang} t={t} />
      </section>

      <BundleBar t={t} />

      {swim.length > 0 && (
        <section className="swimband" id="kopalke">
          <div className="wrap">
            <div className="sw-txt">
              <div className="over">☀️ {t.swim_over}</div>
              <h2>{t.swim_title}</h2>
              <p>{t.swim_sub}</p>
              <Link href={`/${lang}/kopalke`} className="cta">{t.swim_cta}</Link>
            </div>
            <div className="sw-grid">
              {swim.map((m) => (
                <Link key={m.kind} href={`/${lang}/kopalke?model=${m.kind}`} className="sw-item" title={m[lang] || m.sl}>
                  <span style={{ backgroundImage: `url('${m.p.img}')` }} />
                  <b>{m[lang] || m.sl}</b>
                  <small>{m.sub ? `${m.sub} · ` : ""}{m.n} {lang === "en" ? (m.n === 1 ? "design" : "designs") : lang === "hr" ? (m.n % 10 === 1 && m.n % 100 !== 11 ? "dizajn" : "dizajna") : m.n === 1 ? "dizajn" : m.n === 2 ? "dizajna" : m.n < 5 ? "dizajni" : "dizajnov"}</small>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="tech" id="tech">
        <div className="wrap">
          <div className="over">{t.tech_over}</div>
          <h2>{t.tech_title}</h2>
          <div className="cols">
            <div className="tcard"><div className="big">STAY</div><h3>{t.t2t}</h3><p>{t.t2p}</p></div>
            <div className="tcard"><div className="big">DRY</div><h3>{t.t1t}</h3><p>{t.t1p}</p></div>
            <div className="tcard"><div className="big">FRESH</div><h3>{t.t3t}</h3><p>{t.t3p}</p></div>
          </div>
          <DetailShots lang={lang} tone="dark" />
          <p className="taud">{t.t_aud}</p>
        </div>
      </section>

      <section className="gameband" id="igra">
        <div className="wrap">
          <div className="gb-txt">
            <div className="over">❄️ {tx(lang, "Igra · Zimski surf", "Game · Winter Surf", "Igra · Zimski surf")}</div>
            <h2>{tx(lang, "Ujemi val in osvoji do −20 %", "Catch a wave and win up to −20 %", "Uhvati val i osvoji do −20 %")}</h2>
            <p>{tx(lang,
              "Naš surfer v božični kapi in kopalkah 69SLAM te čaka na valu. Surfaj, skači in pobiraj žetone 69. Ko zbereš dovolj točk, ti kodo za popust pošljemo na e-mail.",
              "Our surfer in a Christmas beanie and 69SLAM swim shorts is waiting on the wave. Surf, jump and collect 69 tokens. Score enough points and we'll e-mail you a discount code.",
              "Naš surfer u božićnoj kapi i 69SLAM kupaćim hlačama čeka te na valu. Surfaj, skači i skupljaj žetone 69. Kad skupiš dovoljno bodova, kod za popust šaljemo ti e-mailom.")}</p>
            <div className="gb-tiers">
              <span><b>−10 %</b>{tx(lang, "500 točk", "500 points", "500 bodova")}</span>
              <span><b>−20 %</b>{tx(lang, "1000 točk", "1000 points", "1000 bodova")}</span>
            </div>
            <a className="cta" href={`/${lang}/igra`}>{tx(lang, "Igraj zdaj →", "Play now →", "Igraj sada →")}</a>
            <p className="gb-note">{tx(lang, "Velja za neznižane izdelke, 1× na kupca.", "Valid on full-price items, once per customer.", "Vrijedi za proizvode koji nisu sniženi, 1× po kupcu.")}</p>
          </div>
          <a className="gb-shot" href={`/${lang}/igra`} aria-label={tx(lang, "Odpri igro", "Open the game", "Otvori igru")}>
            <Image src="/img/igra-surf.jpg" alt={tx(lang, "Surfer 69SLAM na valu z žetoni", "69SLAM surfer on a wave with tokens", "69SLAM surfer na valu sa žetonima")} fill sizes="(max-width: 760px) 100vw, 50vw" />
            <span className="gb-play">▶ {tx(lang, "Igraj", "Play", "Igraj")}</span>
          </a>
        </div>
      </section>

      <section className="story" id="story">
        <div className="wrap">
          <div className="over">{t.story_over}</div>
          <h2>{t.story_title}</h2>
          <div className="scols">
            <p>{t.story_p1}</p>
            <p>{t.story_p2}</p>
          </div>
          <a className="cta" href={`/${lang}/zgodba`} style={{ marginTop: 24 }}>
            {tx(lang, "Preberi celo zgodbo →", "Read the full story →", "Pročitaj cijelu priču →")}
          </a>
        </div>
      </section>
    </main>
  );
}
