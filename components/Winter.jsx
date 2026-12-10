"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "./CartContext";
import { seasonPhase } from "../lib/season";
import { LOGO_WHITE } from "../lib/brand";
import { fmt, tx } from "../lib/i18n";

/** Faza sezone: strežnik da začetno vrednost, brskalnik jo popravi po svojem datumu. */
export function useSeason(initial = null) {
  const [phase, setPhase] = useState(initial);
  useEffect(() => { setPhase(seasonPhase()); }, []);
  return phase;
}

/** Nežno sneženje čez stran (na mobilcu manj snežink, brez animacije ob »zmanjšaj gibanje«). */
export function Snow({ initial = null }) {
  const phase = useSeason(initial);
  const [flakes, setFlakes] = useState([]);
  useEffect(() => {
    if (!phase) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const n = window.innerWidth < 700 ? 16 : 34;
    setFlakes(Array.from({ length: n }, () => ({
      left: Math.random() * 100,
      size: 3 + Math.random() * 5,
      dur: 9 + Math.random() * 12,
      delay: -Math.random() * 20,
      drift: (Math.random() * 2 - 1) * 40,
      op: 0.55 + Math.random() * 0.4,
    })));
  }, [phase]);
  if (!phase || !flakes.length) return null;
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op,
          animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, "--drift": `${f.drift}px` }} />
      ))}
    </div>
  );
}

/** Slika v heroju: pozimi škatlica v roki, sicer običajna. */
export function HeroImage({ initial, normal, winter }) {
  const phase = useSeason(initial);
  return <div className={`heroimg ${phase ? "hz" : ""}`}>{phase ? winter : normal}</div>;
}

/** Besedilo v heroju: zimska različica od decembra do konca februarja. */
export function HeroText({ lang, initial, t, rating, specs, children }) {
  const phase = useSeason(initial);
  const W = {
    xmas: {
      kicker: tx(lang, "69SLAM · Darila za njega", "69SLAM · Gifts for him", "69SLAM · Pokloni za njega"),
      a: tx(lang, "Darilo,", "A gift", "Poklon"),
      b: tx(lang, "ki ga bo res nosil.", "he'll actually wear.", "koji će stvarno nositi."),
      sub: tx(lang,
        "Drzne boksarice iz mikrofibre, ki ne lezejo navzgor. V košarici označi »To je darilo« in spodnjice zapakiramo v črno darilno škatlico 69SLAM — brezplačno.",
        "Bold microfibre boxers that never ride up. Tick “This is a gift” in your cart and we'll pack the underwear in a black 69SLAM gift box — free.",
        "Odvažne bokserice od mikrofibre koje se ne podižu. U košarici označi »Ovo je poklon« i bokserice pakiramo u crnu poklon kutiju 69SLAM — besplatno."),
    },
    winter: {
      kicker: tx(lang, "69SLAM · Zimska izdaja", "69SLAM · Winter edition", "69SLAM · Zimsko izdanje"),
      a: tx(lang, "Zunaj mraz.", "Cold outside.", "Vani hladno."),
      b: tx(lang, "Spodaj drzno.", "Bold underneath.", "Ispod odvažno."),
      sub: tx(lang,
        "Boksarice iz mikrofibre, ki ne lezejo navzgor in ostanejo na mestu ves dan. Darilo zanj? V košarici označi »To je darilo« in jih zapakiramo v škatlico 69SLAM — brezplačno.",
        "Microfibre boxers that never ride up and stay put all day. A gift for him? Tick “This is a gift” in your cart and we'll pack them in a 69SLAM box — free.",
        "Bokserice od mikrofibre koje se ne podižu i ostaju na mjestu cijeli dan. Poklon za njega? U košarici označi »Ovo je poklon« i pakiramo ih u kutiju 69SLAM — besplatno."),
    },
  }[phase];
  return (
    <div>
      <span className="kicker">{W ? <>❄ {W.kicker}</> : t.kicker}</span>
      <h1>{W ? W.a : t.h1a}<br /><em>{W ? W.b : t.h1b}</em></h1>
      <p className="sub">{W ? W.sub : t.sub}</p>
      {rating}
      {specs}
      <Link className="cta" href={`/${lang}/spodnjice`}>{t.cta_shop}</Link>
      {W ? <a className="cta ghost" href="#darila">🎁 {tx(lang, "Darila", "Gifts", "Pokloni")}</a>
         : <Link className="cta ghost" href={`/${lang}/kopalke`}>{t.cta_why}</Link>}
      {children}
    </div>
  );
}

/** Darilna škatlica 69SLAM (narisana — črna škatla z rdečo pentljo). */
function GiftBox() {
  return (
    <div className="gbox" aria-hidden="true">
      <div className="gbox-lid"><span className="gbow" /></div>
      <div className="gbox-body"><img src={LOGO_WHITE} alt="" /></div>
    </div>
  );
}

/** Sklop »Darila za njega« na naslovnici. */
export function GiftSection({ lang, initial, t, picks = [], fromPrice }) {
  const phase = useSeason(initial);
  const { openBundle } = useCart();
  if (!phase) return null;
  const xmas = phase === "xmas";
  return (
    <section className="gifts" id="darila">
      <div className="wrap">
        <div className="g-head">
          <div className="over">🎁 {tx(lang, "Darila za njega", "Gifts for him", "Pokloni za njega")}</div>
          <h2>{xmas
            ? tx(lang, "Pod jelko nekaj drznega", "Something bold under the tree", "Pod bor nešto odvažno")
            : tx(lang, "Darilo zanj — za valentinovo ali kar tako", "A gift for him — for Valentine's or just because", "Poklon za njega — za Valentinovo ili tek tako")}</h2>
          <p>{xmas
            ? tx(lang, "Za darilo do božiča naroči do 18. 12. (dostava po Sloveniji).", "Order by 18 Dec for delivery in Slovenia before Christmas.", "Za poklon do Božića naruči do 18. 12. (dostava u Hrvatsku).")
            : tx(lang, "Spodnjice, ki jih bo res nosil — vsak dan.", "Underwear he'll actually wear — every day.", "Bokserice koje će stvarno nositi — svaki dan.")}</p>
        </div>
        <div className="g-cards">
          <div className="g-card g-dark">
            <span className="g-tag">−15 %</span>
            <h3>{tx(lang, "Paket 3 spodnjic", "Pack of 3 boxers", "Paket 3 bokserice")}</h3>
            <p>{tx(lang, "Izberi katerekoli 3 printe in prihrani 15 % — najbolj priljubljeno darilo.", "Pick any 3 prints and save 15% — the most popular gift.", "Odaberi bilo koja 3 printa i uštedi 15 % — najpopularniji poklon.")}</p>
            <button className="cta" onClick={openBundle}>{t.bundle_cta}</button>
          </div>
          <div className="g-card">
            <h3>{tx(lang, "Ene drzne spodnjice", "One bold pair", "Jedne odvažne bokserice")}</h3>
            <p>{fromPrice ? tx(lang, `Že od ${fmt(fromPrice)} — drzni printi za vsak okus.`, `From ${fmt(fromPrice)} — bold prints for every taste.`, `Već od ${fmt(fromPrice)} — odvažni printovi za svaki ukus.`) : tx(lang, "Drzni printi za vsak okus.", "Bold prints for every taste.", "Odvažni printovi za svaki ukus.")}</p>
            <div className="g-code">❄ {tx(lang, "Koda", "Code", "Kod")} <b>ZIMA10</b> = −10 % {tx(lang, "na spodnjice", "on boxers", "na bokserice")}</div>
            <Link className="cta ghost" href={`/${lang}/spodnjice`}>{tx(lang, "Izberi print", "Pick a print", "Odaberi print")} →</Link>
          </div>
          <div className="g-card g-boxcard">
            <GiftBox />
            <div>
              <h3>{tx(lang, "Darilna škatlica 69SLAM", "69SLAM gift box", "Poklon kutija 69SLAM")}</h3>
              <p>{tx(lang, "V košarici označi »To je darilo« — spodnjice zapakiramo v črno škatlico. Brezplačno.", "Tick “This is a gift” in your cart — we pack the underwear in a black box. Free.", "U košarici označi »Ovo je poklon« — bokserice pakiramo u crnu kutiju. Besplatno.")}</p>
            </div>
          </div>
        </div>
        {picks.length > 0 && (
          <div className="g-picks">
            {picks.map((p) => (
              <Link key={p.code} href={`/${lang}/p/${p.slug}`} className="g-pick">
                <span style={{ backgroundImage: `url('${p.img}')` }} />
                <b>{p.name}</b>
                <small>{p.effPrice < p.price ? <><s>{fmt(p.price)}</s> {fmt(p.effPrice)}</> : fmt(p.price)}</small>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Kljukica »To je darilo« v košarici in na blagajni (samo, če so v košarici spodnjice). */
export function GiftToggle({ lang }) {
  const { gift, setGift, giftable } = useCart();
  if (!giftable) return null;
  return (
    <label className={`gifttog ${gift ? "on" : ""}`}>
      <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
      <span className="gt-ico">🎁</span>
      <span>
        <b>{tx(lang, "To je darilo", "This is a gift", "Ovo je poklon")}</b>
        <small>{tx(lang, "Spodnjice zapakiramo v darilno škatlico 69SLAM · brezplačno", "We pack the underwear in a 69SLAM gift box · free", "Bokserice pakiramo u poklon kutiju 69SLAM · besplatno")}</small>
      </span>
    </label>
  );
}
