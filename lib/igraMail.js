// E-mail s kodo za popust iz igre Zimski surf (69slam.si/sl/igra, /hr/igra, /en/igra)
import { SITE, esc } from "./mail";

export const GAME_TIERS = [
  { min: 1000, code: "PLAY20", percent: 20, tier: 1000 },
  { min: 500, code: "GAME10", percent: 10, tier: 500 },
];
export const tierFor = (score) => GAME_TIERS.find((t) => score >= t.min) || null;

const T = {
  sl: {
    subject: (c, p) => `Tvoja koda ${c} za −${p} % je tukaj 🏄`,
    badge: "❄ ZIMSKI SURF", kicker: (t) => `ČESTITAMO, ${t}+ TOČK 🏄`, h1: "Val je tvoj.<br>Popust tudi.",
    intro: (p) => `Odlično si surfal v naši božični igri. Tukaj je tvoja koda za <b>${p}&nbsp;% popusta</b> na 69slam.si.`,
    yours: "TVOJA KODA", valid: (p) => `<b>−${p}&nbsp;%</b> na vse neznižane izdelke · vpiši jo v košarici`,
    b1: "SPODNJICE →", b2: "KOPALKE →",
    giftH: "Darilo pod jelko? 🎁",
    gift: "Naše najbolj priljubljene so boksarice <b>BOX</b> z daljšo hlačnico, ki ne lezejo navzgor. Za kopanje pozimi ali v toplicah pa kopalke s printi, kot jih je imel tvoj surfer.",
    terms: "Koda velja za neznižane izdelke in jo lahko uporabiš enkrat. Popusti se ne seštevajo: če ima izdelek že akcijsko ceno ali uporabiš Paket 3, velja ugodnejši popust.",
    foot1: "Brezplačna dostava nad 50 € · 14 dni za vračilo",
    why: (e) => `To sporočilo si prejel, ker si v igri 69SLAM Zimski surf vpisal svoj e-mail (${e}).`, unsub: "Odjava od e-mailov",
  },
  hr: {
    subject: (c, p) => `Tvoj kod ${c} za −${p} % je ovdje 🏄`,
    badge: "❄ ZIMSKI SURF", kicker: (t) => `ČESTITAMO, ${t}+ BODOVA 🏄`, h1: "Val je tvoj.<br>Popust također.",
    intro: (p) => `Odlično si surfao u našoj božićnoj igri. Evo tvog koda za <b>${p}&nbsp;% popusta</b> na 69slam.si.`,
    yours: "TVOJ KOD", valid: (p) => `<b>−${p}&nbsp;%</b> na sve proizvode koji nisu sniženi · upiši ga u košarici`,
    b1: "MUŠKE BOKSERICE →", b2: "KUPAĆE HLAČE →",
    giftH: "Poklon ispod bora? 🎁",
    gift: "Najpopularnije su naše <b>BOX</b> muške bokserice s dužom nogavicom koje se ne podižu. A za kupanje zimi ili u toplicama muške kupaće hlače s printovima, kakve je nosio tvoj surfer.",
    terms: "Kod vrijedi za proizvode koji nisu sniženi i možeš ga iskoristiti jednom. Popusti se ne zbrajaju: ako proizvod već ima akcijsku cijenu ili koristiš Paket 3, vrijedi povoljniji popust.",
    foot1: "Besplatna dostava iznad 80 € · 14 dana za povrat",
    why: (e) => `Ovu poruku primaš jer si u igri 69SLAM Zimski surf upisao svoj e-mail (${e}).`, unsub: "Odjava od e-mailova",
  },
  en: {
    subject: (c, p) => `Your code ${c} for −${p} % is here 🏄`,
    badge: "❄ WINTER SURF", kicker: (t) => `CONGRATS, ${t}+ POINTS 🏄`, h1: "The wave is yours.<br>So is the discount.",
    intro: (p) => `You surfed great in our Christmas game. Here is your code for <b>${p}&nbsp;% off</b> at 69slam.si.`,
    yours: "YOUR CODE", valid: (p) => `<b>−${p}&nbsp;%</b> on all full-price items · enter it in the cart`,
    b1: "UNDERWEAR →", b2: "SWIM SHORTS →",
    giftH: "A gift under the tree? 🎁",
    gift: "Our bestsellers are the <b>BOX</b> boxers with a longer leg that doesn't ride up. And for a winter swim or the spa: printed swim shorts, just like the ones your surfer wore.",
    terms: "The code is valid on full-price items and can be used once. Discounts don't stack: if an item is already on sale or you use the Pack of 3, the better discount applies.",
    foot1: "Free EU shipping over 80 € · 14 days to return",
    why: (e) => `You're getting this e-mail because you entered your address (${e}) in the 69SLAM Winter Surf game.`, unsub: "Unsubscribe",
  },
};

export const gameMailSubject = (lang, code, percent) => (T[lang] || T.sl).subject(code, percent);

export function renderGameMail({ code, percent, tier, email, unsub, lang = "sl" }) {
  const t = T[lang] || T.sl, L = T[lang] ? lang : "sl";
  return `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${code}</title>
<style>
@media (max-width:600px){
 .wrap{width:100%!important}
 .pad{padding-left:22px!important;padding-right:22px!important}
 .h1{font-size:34px!important}
 .code{font-size:40px!important}
 .col{display:block!important;width:100%!important;padding:0 0 10px 0!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#f5f5f7;">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f5f5f7;">
<tr><td align="center" style="padding:24px 10px;">
<table role="presentation" cellpadding="0" cellspacing="0" width="600" class="wrap" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
 <tr><td style="background:#0a0a0a;padding:22px 32px;" class="pad">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>
   <td style="font-family:Arial,Helvetica,sans-serif;font-size:26px;font-weight:900;color:#ffffff;letter-spacing:1px;">69<span style="color:#e63946;">SLAM</span></td>
   <td align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;color:#ffffff;letter-spacing:2px;">${t.badge}</td>
  </tr></table>
 </td></tr>
 <tr><td class="pad" style="padding:40px 32px 8px 32px;font-family:Arial,Helvetica,sans-serif;">
  <p style="margin:0 0 10px 0;font-size:13px;font-weight:700;letter-spacing:2px;color:#e63946;">${t.kicker(tier)}</p>
  <h1 class="h1" style="margin:0;font-size:40px;line-height:1.05;font-weight:900;color:#0a0a0a;text-transform:uppercase;letter-spacing:-0.5px;">${t.h1}</h1>
  <p style="margin:16px 0 0 0;font-size:16px;line-height:1.6;color:#333333;">${t.intro(percent)}</p>
 </td></tr>
 <tr><td class="pad" style="padding:24px 32px;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:3px dashed #e63946;border-radius:16px;background:#fff7f7;">
   <tr><td align="center" style="padding:24px 16px;font-family:Arial,Helvetica,sans-serif;">
    <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;letter-spacing:2px;color:#666666;">${t.yours}</p>
    <p class="code" style="margin:0;font-size:48px;line-height:1.1;font-weight:900;color:#0a0a0a;letter-spacing:4px;">${code}</p>
    <p style="margin:8px 0 0 0;font-size:14px;line-height:1.5;color:#333333;">${t.valid(percent)}</p>
   </td></tr>
  </table>
 </td></tr>
 <tr><td class="pad" style="padding:0 32px 8px 32px;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>
   <td class="col" width="50%" style="padding:0 6px 0 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="background:#e63946;border-radius:12px;">
     <a href="${SITE}/${L}/spodnjice" style="display:block;padding:16px 10px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:800;color:#ffffff;text-decoration:none;letter-spacing:1px;">${t.b1}</a>
    </td></tr></table>
   </td>
   <td class="col" width="50%" style="padding:0 0 0 6px;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="background:#0a0a0a;border-radius:12px;">
     <a href="${SITE}/${L}/kopalke" style="display:block;padding:16px 10px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:800;color:#ffffff;text-decoration:none;letter-spacing:1px;">${t.b2}</a>
    </td></tr></table>
   </td>
  </tr></table>
 </td></tr>
 <tr><td class="pad" style="padding:24px 32px 8px 32px;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f5f5f7;border-radius:16px;">
   <tr><td style="padding:22px 24px;font-family:Arial,Helvetica,sans-serif;">
    <p style="margin:0 0 6px 0;font-size:18px;font-weight:900;color:#0a0a0a;text-transform:uppercase;">${t.giftH}</p>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#333333;">${t.gift}</p>
   </td></tr>
  </table>
 </td></tr>
 <tr><td class="pad" style="padding:20px 32px 32px 32px;font-family:Arial,Helvetica,sans-serif;">
  <p style="margin:0;font-size:13px;line-height:1.6;color:#666666;">${t.terms}</p>
 </td></tr>
 <tr><td style="background:#0a0a0a;padding:24px 32px;font-family:Arial,Helvetica,sans-serif;" class="pad">
  <p style="margin:0 0 6px 0;font-size:13px;font-weight:700;color:#ffffff;">${t.foot1}</p>
  <p style="margin:0;font-size:12px;line-height:1.6;color:#9a9aa2;">Freestyle Freak d.o.o. · <a href="${SITE}/${L}" style="color:#9a9aa2;">69slam.si</a><br>
  ${t.why(esc(email))}<br>
  <a href="${unsub}" style="color:#9a9aa2;">${t.unsub}</a></p>
 </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
