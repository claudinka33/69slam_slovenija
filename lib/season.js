// Zimsko vzdušje na trgovini: od 1. 12. do konca februarja (po slovenskem času).
// "xmas" = 1.–26. 12. (božična besedila), "winter" = 27. 12. – konec februarja, null = izklopljeno.
export function seasonPhase(d = new Date()) {
  const s = d.toLocaleString("sv-SE", { timeZone: "Europe/Ljubljana" }).slice(0, 10); // YYYY-MM-DD
  const [, m, day] = s.split("-").map(Number);
  if (m === 12 && day <= 26) return "xmas";
  if (m === 12 || m === 1 || m === 2) return "winter";
  return null;
}
