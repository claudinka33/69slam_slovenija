"use client";
import { useEffect, useRef, useState } from "react";
import { LOGO_WHITE } from "../lib/brand";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "./CartContext";
import { LANGS } from "../lib/i18n";
import Search from "./Search";
import { useSeason } from "./Winter";
import { tx } from "../lib/i18n";

export default function Header({ lang, t, season = null }) {
  const phase = useSeason(season);
  const ship = (t.topbar || "").replace(/^🚚\s*/, "").split(" · ")[0];
  const topbar = phase === "xmas"
    ? tx(lang, "❄ Koda ZIMA10: −10 % na spodnjice · 🎁 Darilna škatlica brezplačno · Za božič naroči do 18. 12.", "❄ Code ZIMA10: −10% on boxers · 🎁 Free gift box · Order by 18 Dec for Christmas", "❄ Kod ZIMA10: −10 % na bokserice · 🎁 Poklon kutija besplatno · Za Božić naruči do 18. 12.")
    : phase === "winter"
    ? `❄ ${tx(lang, "Koda ZIMA10: −10 % na spodnjice", "Code ZIMA10: −10% on boxers", "Kod ZIMA10: −10 % na bokserice")} · ${tx(lang, "Darilna škatlica brezplačno", "Free gift box", "Poklon kutija besplatno")} · ${ship}`
    : t.topbar;
  // na mobilcu se kratka sporočila izmenjujejo
  const shorts = phase ? [
    tx(lang, "❄ Koda ZIMA10: −10 % na spodnjice", "❄ Code ZIMA10: −10% on boxers", "❄ Kod ZIMA10: −10 % na bokserice"),
    phase === "xmas"
      ? tx(lang, "🎁 Darilna škatlica brezplačno · Naroči do 18. 12.", "🎁 Free gift box · Order by 18 Dec", "🎁 Poklon kutija besplatno · Naruči do 18. 12.")
      : `🎁 ${tx(lang, "Darilna škatlica brezplačno", "Free gift box", "Poklon kutija besplatno")}`,
  ] : [];
  const [tick, setTick] = useState(0);
  useEffect(() => { if (!phase) return; const id = setInterval(() => setTick((n) => n + 1), 4000); return () => clearInterval(id); }, [phase]);
  const topShort = phase ? shorts[tick % shorts.length] : null;
  const { count, setDrawerOpen } = useCart();
  const pathname = usePathname() || `/${lang}`;
  const rest = pathname.replace(/^\/(sl|hr|en)/, "") || "";
  const [logoFailed, setLogoFailed] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [pathname]);
  // meni je fiksiran čez cel zaslon, zato se odpre kjerkoli na strani (brez zaklepanja drsenja, ki na iPhonu skoči na vrh)
  useEffect(() => {
    if (!menu) return;
    const onKey = (e) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);
  const logoRef = useRef(null);

  useEffect(() => {
    const img = logoRef.current;
    if (img && img.complete && img.naturalWidth === 0) setLogoFailed(true);
  }, []);

  return (
    <header className="site">
      <div className={`topbar ${phase ? "winter" : ""}`}>{topShort ? <><span className="tb-long">{topbar}</span><span className="tb-short">{topShort}</span></> : topbar}</div>
      <div className="wrap hrow">
        <button className={`burger ${menu ? "open" : ""}`} aria-label={lang === "en" ? "Menu" : lang === "hr" ? "Izbornik" : "Meni"} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <span /><span /><span />
        </button>
        <Link href={`/${lang}`} className="logo" aria-label="69SLAM Slovenija">
          {logoFailed ? (
            <>69<span>SLAM</span> <span className="tld">.SI</span></>
          ) : (
            <img
              ref={logoRef}
              src={LOGO_WHITE}
              alt="69SLAM"
              onError={() => setLogoFailed(true)}
              style={{ height: 26, width: "auto", display: "block" }}
            />
          )}
        </Link>
        <nav className="main">
          <Link href={`/${lang}/spodnjice`}>{t.nav_shop}</Link>
          <Link href={`/${lang}/kopalke`}>{t.nav_swim}</Link>
          <Link href={`/${lang}/dodatki`}>{t.nav_acc}</Link>
          <Link href={`/${lang}/zgodba`}>{t.nav_story}</Link>
          <Link href={`/${lang}/vse-more-ven`} className="nav-out">{t.nav_outlet}</Link>
        </nav>
        <div className="hspace" />
        <div className="langs">
          {LANGS.map((l) => (
            <Link key={l} href={`/${l}${rest}`} className={l === lang ? "active" : ""}>
              {l === "sl" ? "SI" : l.toUpperCase()}
            </Link>
          ))}
        </div>
        <Search lang={lang} />
        <button className="cartbtn" onClick={() => setDrawerOpen(true)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
          <span className="count">{count}</span>
        </button>
      </div>
      <div className={`mmenu ${menu ? "open" : ""}`} onClick={(e) => e.target === e.currentTarget && setMenu(false)}>
        <nav className="mmenu-in">
          <div className="mmenu-top">
            <img src={LOGO_WHITE} alt="69SLAM" style={{ height: 22, width: "auto" }} />
            <button className="mmenu-x" aria-label={lang === "en" ? "Close" : lang === "hr" ? "Zatvori" : "Zapri"} onClick={() => setMenu(false)}>✕</button>
          </div>
          <Link href={`/${lang}/spodnjice`} onClick={() => setMenu(false)}>{t.nav_shop}<span>→</span></Link>
          <Link href={`/${lang}/kopalke`} onClick={() => setMenu(false)}>{t.nav_swim}<span>→</span></Link>
          <Link href={`/${lang}/dodatki`} onClick={() => setMenu(false)}>{t.nav_acc}<span>→</span></Link>
          <Link href={`/${lang}/zgodba`} onClick={() => setMenu(false)}>{t.nav_story}<span>→</span></Link>
          <Link href={`/${lang}/vse-more-ven`} className="nav-out" onClick={() => setMenu(false)}>{t.nav_outlet}<span>→</span></Link>
          <div className="mmenu-langs">
            {LANGS.map((l) => (
              <Link key={l} href={`/${l}${rest}`} className={l === lang ? "active" : ""} onClick={() => setMenu(false)}>
                {l === "sl" ? "Slovenščina" : l === "hr" ? "Hrvatski" : "English"}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
