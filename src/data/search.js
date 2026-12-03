// Recherche de titres, artistes et albums dans toutes les écoutes, et fiche de chacun.
import { collator, UNKNOWN_TITLE, artistNames } from "./stats.js";

// Minuscules, sans accents (les syllabes coréennes restent entières), espaces réduits.
export function normalize(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const GROUPS = [
  ["tracks", "track"],
  ["artists", "artist"],
  ["albums", "album"],
];

// Noms simplifiés et nombre d'écoutes depuis toujours, calculés une fois par jeu de données
// (ou par vue d'une plateforme) ; ce qui n'y a aucune écoute n'est pas proposé.
const indexes = new WeakMap();
function indexOf(ds) {
  const cached = indexes.get(ds);
  if (cached && cached.listens === ds.at.length) return cached;
  const perTrack = new Array(ds.tracks.length).fill(0);
  for (const ti of ds.track) perTrack[ti]++;
  const perArtist = new Array(ds.artists.length).fill(0);
  const perAlbum = new Array(ds.albums.length).fill(0);
  ds.tracks.forEach((t, ti) => {
    for (const a of t.artists) perArtist[a] += perTrack[ti];
    if (t.album >= 0) perAlbum[t.album] += perTrack[ti];
  });
  const entries = (list, nameOf, counts, keep = () => true) =>
    list.flatMap((x, id) => (keep(x) && counts[id] > 0 ? [{ id, name: nameOf(x), key: normalize(nameOf(x)), count: counts[id] }] : []));
  const ix = {
    listens: ds.at.length,
    tracks: entries(ds.tracks, (t) => t.title, perTrack, (t) => t.title !== UNKNOWN_TITLE),
    artists: entries(ds.artists, (a) => a.name, perArtist),
    albums: entries(ds.albums, (al) => al.name, perAlbum),
  };
  indexes.set(ds, ix);
  return ix;
}

function hit(ds, kind, id, count) {
  if (kind === "track") {
    const t = ds.tracks[id];
    return { kind, id, name: t.title, artist: artistNames(ds, t), count, cover: (t.album >= 0 && ds.albums[t.album].image) || null };
  }
  if (kind === "artist") return { kind, id, name: ds.artists[id].name, artist: null, count, cover: ds.artists[id].image || null };
  const al = ds.albums[id];
  return { kind, id, name: al.name, artist: al.artist >= 0 ? ds.artists[al.artist].name : null, count, cover: al.image || null };
}

export function search(ds, query, limit = 5) {
  const q = normalize(query);
  const out = { tracks: [], artists: [], albums: [] };
  if (!q) return out;
  const ix = indexOf(ds);
  for (const [group, kind] of GROUPS) {
    const found = ix[group].filter((e) => e.key.includes(q));
    found.sort((a, b) => b.key.startsWith(q) - a.key.startsWith(q) || b.count - a.count || collator.compare(a.name, b.name));
    out[group] = found.slice(0, limit).map((e) => hit(ds, kind, e.id, e.count));
  }
  return out;
}

const monthIndex = (d) => d.getFullYear() * 12 + d.getMonth();

// Fiche d'un titre, d'un artiste ou d'un album : écoutes depuis toujours et entre `from` et `to` (exclu),
// première et dernière, une case par mois (heure locale) jusqu'au mois de `now`, 10 dernières.
export function detail(ds, kind, id, from, now = new Date(), to = null) {
  const matches = new Uint8Array(ds.tracks.length);
  ds.tracks.forEach((t, ti) => {
    if (kind === "track" ? ti === id : kind === "artist" ? t.artists.includes(id) : t.album === id) matches[ti] = 1;
  });

  let total = 0;
  let inPeriod = 0;
  let first = null;
  let last = null;
  const perMonth = new Map();
  const perAlbum = new Map();
  let month = 0;
  let nextMonth = -Infinity; // les écoutes sont triées : on ne recalcule le mois qu'en changeant de mois
  for (let i = 0; i < ds.at.length; i++) {
    const ti = ds.track[i];
    if (!matches[ti]) continue;
    const at = ds.at[i];
    total++;
    if ((from == null || at >= from) && (to == null || at < to)) inPeriod++;
    if (first === null) first = at;
    last = at;
    if (at >= nextMonth) {
      const d = new Date(at * 1000);
      month = monthIndex(d);
      nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() / 1000;
    }
    perMonth.set(month, (perMonth.get(month) || 0) + 1);
    const album = ds.tracks[ti].album;
    if (kind === "artist" && album >= 0) perAlbum.set(album, (perAlbum.get(album) || 0) + 1);
  }

  const months = [];
  if (first !== null) {
    for (let m = monthIndex(new Date(first * 1000)); m <= monthIndex(now); m++) {
      months.push({ year: Math.floor(m / 12), month: m % 12, count: perMonth.get(m) || 0 });
    }
  }

  const recent = [];
  for (let i = ds.at.length - 1; i >= 0 && recent.length < 10; i--) {
    if (matches[ds.track[i]]) recent.push({ at: ds.at[i], track: ds.tracks[ds.track[i]].title });
  }

  const base = hit(ds, kind, id, total);
  let cover = base.cover;
  if (kind === "track") cover = cover || ds.artists[ds.tracks[id].artists[0]].image || null;
  if (kind === "artist" && !cover) {
    const best = [...perAlbum].filter(([al]) => ds.albums[al].image).sort((a, b) => b[1] - a[1])[0];
    cover = best ? ds.albums[best[0]].image : null;
  }
  return { kind, id, name: base.name, artist: base.artist, cover, total, inPeriod, first, last, months, recent };
}
