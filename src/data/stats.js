// Calculs du site à partir de toutes les écoutes (voir dataset.js). Heures et périodes : heure du navigateur.

// Début de la période en secondes (null = depuis toujours).
export function rangeStart(range, now = new Date()) {
  const d = new Date(now);
  switch (range) {
    case "this_week":
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      break;
    case "four_weeks": // comme « 4 weeks » sur stats.fm
      d.setDate(d.getDate() - 28);
      break;
    case "this_month":
      d.setHours(0, 0, 0, 0);
      d.setDate(1);
      break;
    case "quarter":
      d.setMonth(d.getMonth() - 3);
      break;
    case "half_yearly":
      d.setMonth(d.getMonth() - 6);
      break;
    case "this_year":
      d.setHours(0, 0, 0, 0);
      d.setMonth(0, 1);
      break;
    default:
      return null;
  }
  return d.getTime() / 1000;
}

// Début et fin (exclue) d'une période en secondes ; null = sans limite.
// range : un identifiant de RANGES (jusqu'à maintenant) ou des jours choisis { from, to } (« AAAA-MM-JJ »),
// compris en entier, en heure locale.
export function rangeBounds(range, now = new Date()) {
  if (range && typeof range === "object") {
    const midnight = (day, plus = 0) => {
      const [y, m, d] = day.split("-").map(Number);
      return new Date(y, m - 1, d + plus).getTime() / 1000;
    };
    return { from: midnight(range.from), to: midnight(range.to, 1) };
  }
  return { from: rangeStart(range, now), to: null };
}

// Index de la première écoute à partir de `time` (les écoutes sont triées par début).
function indexAt(ds, time) {
  let lo = 0;
  let hi = ds.at.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ds.at[mid] < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
export const firstIndex = (ds, from) => (from == null ? 0 : indexAt(ds, from));
export const endIndex = (ds, to) => (to == null ? ds.at.length : indexAt(ds, to));

export const collator = new Intl.Collator("fr");
// Nom donné par stats.fm aux titres qu'il n'a pas reconnus : l'écoute compte, mais pas dans le top titres.
export const UNKNOWN_TITLE = "Unknown track name";
export const artistNames = (ds, t) => t.artists.map((a) => ds.artists[a].name).join(", ");

function ranked(counts, describe, limit) {
  const rows = [...counts].map(([key, count]) => ({ ...describe(key), count }));
  rows.sort((a, b) => b.count - a.count || collator.compare(a.name, b.name));
  return rows.slice(0, limit).map((r, i) => ({ rank: i + 1, ...r }));
}

// entity : recordings | artists | release-groups ; limit : les 100 premiers (Infinity : tous, pour le récap).
export function top(ds, entity, from, to = null, limit = 100) {
  const counts = new Map();
  const add = (key) => counts.set(key, (counts.get(key) || 0) + 1);
  for (let i = firstIndex(ds, from), end = endIndex(ds, to); i < end; i++) {
    const ti = ds.track[i];
    const t = ds.tracks[ti];
    if (entity === "recordings") {
      if (t.title !== UNKNOWN_TITLE) add(ti);
    }
    else if (entity === "artists") t.artists.forEach(add);
    else if (t.album >= 0) add(t.album);
  }
  let items;
  if (entity === "recordings") {
    items = ranked(counts, (ti) => {
      const t = ds.tracks[ti];
      return { kind: "track", id: ti, name: t.title, artist: artistNames(ds, t), cover: t.album >= 0 ? ds.albums[t.album].image || null : null };
    }, limit);
  } else if (entity === "artists") {
    items = ranked(counts, (ai) => ({ kind: "artist", id: ai, name: ds.artists[ai].name, artist: null, cover: ds.artists[ai].image || null }), limit);
  } else {
    items = ranked(counts, (bi) => {
      const al = ds.albums[bi];
      return { kind: "album", id: bi, name: al.name, artist: al.artist >= 0 ? ds.artists[al.artist].name : null, cover: al.image || null };
    }, limit);
  }
  // Date du bas de page (dernière écoute) et premier jour du calendrier : toutes plateformes, même dans une vue filtrée.
  const all = ds.whole || ds;
  const firstListen = all.at.length ? all.at[0] : null;
  return { status: "ok", lastUpdated: all.at.length ? all.at[all.at.length - 1] : null, firstListen, total: counts.size, items };
}

export function clock(ds, from, to = null) {
  const hours = Array(24).fill(0);
  const start = firstIndex(ds, from);
  const end = endIndex(ds, to);
  for (let i = start; i < end; i++) hours[new Date(ds.at[i] * 1000).getHours()]++;
  return { status: "ok", hours, total: end - start };
}

export function genres(ds, from, to = null) {
  const counts = new Map();
  for (let i = firstIndex(ds, from), end = endIndex(ds, to); i < end; i++) {
    const seen = new Set();
    for (const a of ds.tracks[ds.track[i]].artists) for (const g of ds.artists[a].genres) seen.add(g);
    for (const g of seen) counts.set(g, (counts.get(g) || 0) + 1);
  }
  const list = [...counts].map(([name, count]) => ({ name, count }));
  list.sort((a, b) => b.count - a.count || collator.compare(a.name, b.name));
  return { status: "ok", genres: list.slice(0, 20) };
}

// Les n dernières écoutes avant `to` (null : les toutes dernières).
export function recent(ds, n = 50, to = null) {
  const out = [];
  for (let i = endIndex(ds, to) - 1; i >= 0 && out.length < n; i--) {
    const t = ds.tracks[ds.track[i]];
    const cover = (t.album >= 0 && ds.albums[t.album].image) || ds.artists[t.artists[0]].image || null;
    out.push({ at: ds.at[i], track: t.title, artist: artistNames(ds, t), cover });
  }
  return out;
}
