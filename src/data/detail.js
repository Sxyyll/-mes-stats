// Fiche d'un titre, d'un artiste ou d'un album (voir DetailPanel).
// Depuis toujours : total, première et dernière écoute, une case par mois et par année (heure locale) jusqu'à `now`.
// Entre `from` et `to` (exclu ; null = sans limite) : écoutes, place dans le classement, chiffres clés, titres et
// albums les plus écoutés, plateformes, heures ; 10 dernières écoutes avant `to`.
import { collator, UNKNOWN_TITLE, artistNames, firstIndex, endIndex } from "./stats.js";
import { hit } from "./search.js";

const DAY = 864e5;
const TOP_TRACKS = 10; // pour un artiste (un album : tous ses titres écoutés)
const TOP_ALBUMS = 5;
const PLATFORM_ORDER = ["s", "a", "y", "v"];

const monthIndex = (d) => d.getFullYear() * 12 + d.getMonth();
// Numéro d'un jour local (sans souci d'heure d'été) et minuit local de ce jour, en secondes.
const dayNumber = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
function midnightOf(n) {
  const u = new Date(n * DAY);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()).getTime() / 1000;
}
const add = (map, key) => map.set(key, (map.get(key) || 0) + 1);

const NAME = {
  track: (ds, k) => ds.tracks[k].title,
  artist: (ds, k) => ds.artists[k].name,
  album: (ds, k) => ds.albums[k].name,
};

// Écoutes de chaque titre (hors inconnus), artiste (crédité) ou album sur la période, pour toute la vue (comme top).
function countsIn(ds, kind, from, to) {
  const counts = new Uint32Array(kind === "track" ? ds.tracks.length : kind === "artist" ? ds.artists.length : ds.albums.length);
  for (let i = firstIndex(ds, from), end = endIndex(ds, to); i < end; i++) {
    const ti = ds.track[i];
    const t = ds.tracks[ti];
    if (kind === "track") {
      if (t.title !== UNKNOWN_TITLE) counts[ti]++;
    } else if (kind === "artist") for (const a of t.artists) counts[a]++;
    else if (t.album >= 0) counts[t.album]++;
  }
  return counts;
}

// Place de `id` (même ordre que top : écoutes décroissantes, puis nom), parmi les clés que `keep` accepte.
function placeOf(counts, id, nameOf, keep = () => true) {
  const mine = counts[id];
  if (!mine) return null;
  const name = nameOf(id);
  let rank = 1;
  for (let k = 0; k < counts.length; k++) {
    const c = counts[k];
    if (c < mine || k === id || !keep(k)) continue;
    if (c > mine || collator.compare(nameOf(k), name) < 0) rank++;
  }
  return rank;
}

// Clés d'une Map de comptes, classées comme top, avec leur rang.
function ranking(counts, nameOf, limit) {
  return [...counts]
    .sort((a, b) => b[1] - a[1] || collator.compare(nameOf(a[0]), nameOf(b[0])))
    .slice(0, limit)
    .map(([key, count], i) => ({ key, count, rank: i + 1 }));
}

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
  const perYear = new Map();
  const coverAlbums = new Map(); // albums d'un artiste depuis toujours (pochette de secours)
  const perTrack = new Map();
  const perAlbum = new Map();
  const perPlatform = new Map();
  const perDay = new Map();
  const hours = Array(24).fill(0);
  let month = 0;
  let nextMonth = -Infinity; // les écoutes sont triées : on ne recalcule le mois qu'en changeant de mois
  for (let i = 0; i < ds.at.length; i++) {
    const ti = ds.track[i];
    if (!matches[ti]) continue;
    const at = ds.at[i];
    const t = ds.tracks[ti];
    total++;
    if (first === null) first = at;
    last = at;
    if (at >= nextMonth) {
      const d = new Date(at * 1000);
      month = monthIndex(d);
      nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() / 1000;
    }
    add(perMonth, month);
    add(perYear, Math.floor(month / 12));
    if (kind === "artist" && t.album >= 0) add(coverAlbums, t.album);
    if ((from != null && at < from) || (to != null && at >= to)) continue;
    inPeriod++;
    if (t.title !== UNKNOWN_TITLE) add(perTrack, ti);
    if (t.album >= 0) add(perAlbum, t.album);
    if (ds.platform?.[i]) add(perPlatform, ds.platform[i]);
    const d = new Date(at * 1000);
    hours[d.getHours()]++;
    add(perDay, dayNumber(d));
  }

  const months = [];
  const years = [];
  if (first !== null) {
    for (let m = monthIndex(new Date(first * 1000)); m <= monthIndex(now); m++) {
      months.push({ year: Math.floor(m / 12), month: m % 12, count: perMonth.get(m) || 0 });
    }
    for (let y = new Date(first * 1000).getFullYear(); y <= now.getFullYear(); y++) years.push({ year: y, count: perYear.get(y) || 0 });
  }

  // Jour record (le premier à égalité) et plus longue série de jours d'affilée (la plus récente à égalité).
  let record = null;
  let streak = null;
  let run = 0;
  let previous = null;
  for (const [n, count] of perDay) {
    if (!record || count > record.count) record = { day: n, count };
    run = previous === n - 1 ? run + 1 : 1;
    if (!streak || run >= streak.days) streak = { days: run, from: n - run + 1, to: n };
    previous = n;
  }

  // Place dans le classement de la période, et place d'un titre parmi ceux de son 1er artiste.
  const nameOf = (k) => NAME[kind](ds, k);
  let rank = null;
  let artistRank = null;
  if (inPeriod && !(kind === "track" && ds.tracks[id].title === UNKNOWN_TITLE)) {
    const counts = countsIn(ds, kind, from, to);
    rank = placeOf(counts, id, nameOf);
    if (kind === "track") {
      const a = ds.tracks[id].artists[0];
      artistRank = { id: a, name: ds.artists[a].name, rank: placeOf(counts, id, nameOf, (k) => ds.tracks[k].artists.includes(a)) };
    }
  }

  const trackName = (ti) => ds.tracks[ti].title;
  const topTracks =
    kind === "track"
      ? []
      : ranking(perTrack, trackName, kind === "artist" ? TOP_TRACKS : Infinity).map(({ key, count, rank: r }) => {
          const t = ds.tracks[key];
          return { kind: "track", id: key, name: t.title, artist: artistNames(ds, t), cover: (t.album >= 0 && ds.albums[t.album].image) || null, count, rank: r };
        });
  const topAlbums =
    kind === "artist"
      ? ranking(perAlbum, (k) => ds.albums[k].name, TOP_ALBUMS).map(({ key, count, rank: r }) => {
          const al = ds.albums[key];
          return { kind: "album", id: key, name: al.name, artist: al.artist >= 0 ? ds.artists[al.artist].name : null, cover: al.image || null, year: al.year || null, count, rank: r };
        })
      : [];

  const recent = [];
  for (let i = endIndex(ds, to) - 1; i >= 0 && recent.length < 10; i--) {
    if (matches[ds.track[i]]) recent.push({ at: ds.at[i], track: ds.tracks[ds.track[i]].title });
  }

  const base = hit(ds, kind, id, total);
  let cover = base.cover;
  if (kind === "track") cover = cover || ds.artists[ds.tracks[id].artists[0]].image || null;
  if (kind === "artist" && !cover) {
    const best = [...coverAlbums].filter(([al]) => ds.albums[al].image).sort((a, b) => b[1] - a[1])[0];
    cover = best ? ds.albums[best[0]].image : null;
  }
  const trackAlbum = kind === "track" && ds.tracks[id].album >= 0 ? ds.tracks[id].album : -1;
  return {
    kind,
    id,
    name: base.name,
    artist: base.artist,
    cover,
    album: trackAlbum >= 0 ? { id: trackAlbum, name: ds.albums[trackAlbum].name } : null,
    year: kind === "album" ? ds.albums[id].year || null : trackAlbum >= 0 ? ds.albums[trackAlbum].year || null : null,
    from: from ?? null,
    to: to ?? null,
    total,
    first,
    last,
    months,
    years,
    inPeriod,
    rank,
    distinct: kind === "track" ? null : perTrack.size,
    days: perDay.size,
    record: record && { at: midnightOf(record.day), count: record.count },
    streak: streak && { days: streak.days, from: midnightOf(streak.from), to: midnightOf(streak.to) },
    artistRank,
    topTracks,
    topAlbums,
    platforms: PLATFORM_ORDER.filter((p) => perPlatform.get(p)).map((p) => ({ id: p, count: perPlatform.get(p) })),
    hours,
    recent,
  };
}
