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
