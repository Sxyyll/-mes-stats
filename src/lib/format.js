const nf = new Intl.NumberFormat("fr-FR");
const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

export function listens(n) {
  return `${nf.format(n)} ${n === 1 ? "écoute" : "écoutes"}`;
}

export function ago(unixSeconds, now = Date.now()) {
  const diff = Math.round(unixSeconds - now / 1000);
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export function day(unixSeconds) {
  return new Date(unixSeconds * 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
}

export function number(n) {
  return nf.format(n);
}

// « 13 mai 2024 »
export function fullDate(unixSeconds) {
  return new Date(unixSeconds * 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

// « 2 déc. 2026 à 21:14 »
export function dateTime(unixSeconds) {
  const d = new Date(unixSeconds * 1000);
  const date = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  return `${date} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
}

// month : 0 = janvier. « mai 2024 »
export function monthName(year, month) {
  return new Date(year, month, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

// Jours choisis (« AAAA-MM-JJ ») : « du 1er mars au 15 avril 2025 », « du 1er au 15 avril 2025 »,
// « le 3 mars 2025 », « du 28 décembre 2024 au 3 janvier 2025 ».
export function periodPhrase(from, to) {
  const parse = (day) => {
    const [y, m, d] = day.split("-").map(Number);
    return { y, m, d, date: new Date(y, m - 1, d) };
  };
  const a = parse(from);
  const b = parse(to);
  const dayOf = (x) => (x.d === 1 ? "1er" : String(x.d));
  const month = (x) => x.date.toLocaleDateString("fr-FR", { month: "long" });
  const end = `${dayOf(b)} ${month(b)} ${b.y}`;
  if (from === to) return `le ${end}`;
  if (a.y !== b.y) return `du ${dayOf(a)} ${month(a)} ${a.y} au ${end}`;
  if (a.m !== b.m) return `du ${dayOf(a)} ${month(a)} au ${end}`;
  return `du ${dayOf(a)} au ${end}`;
}

// Jour local « AAAA-MM-JJ » (valeur des cases de date).
export function isoDay(date) {
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// Place dans un classement : « 1ᵉʳ », « 3ᵉ ».
export function ordinal(n) {
  return n === 1 ? "1ᵉʳ" : `${n}ᵉ`;
}

// Évolution en pourcentage : « +12 % », « −8 % ».
export function percentChange(n) {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${nf.format(Math.abs(n))} %`;
}

// « d'aespa », « d'IU », « de Steve Jablonsky » (élision devant une voyelle).
export function ofName(name) {
  return /^[aeiouàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`;
}
