// Récap d'une année (page « Ton récap ») et une ligne par année, calculés à partir des écoutes
// d'une plateforme (voir platformView). Années en heure du navigateur, du 1er janvier 0:00 au suivant.
import { rangeBounds, firstIndex, endIndex, top, genres, artistNames, UNKNOWN_TITLE } from "./stats.js";

const DAY = 864e5;
const TOP = 5;
const AGE_MIN = 10; // écoutes datées nécessaires pour l'âge de la musique
const OLDEST_MIN = 3; // écoutes d'un titre pour être « ton plus ancien titre »
const ERA = 5; // années de « ton époque »

// En janvier, l'année en cours est presque vide : le récap s'ouvre sur l'année d'avant.
export function defaultRecapYear(now = new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

const yearBounds = (year) => rangeBounds({ from: `${year}-01-01`, to: `${year}-12-31` });
// Jour de l'année (0 = 1er janvier) d'une date locale, sans souci d'heure d'été.
const dayOfYear = (date, year) => Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / DAY);
const midnight = (year, day) => new Date(year, 0, 1 + day).getTime() / 1000;

function artistItem(ds, ai, count) {
  const a = ds.artists[ai];
  return { kind: "artist", id: ai, name: a.name, artist: null, cover: a.image || null, count };
}
function trackItem(ds, ti, count) {
  const t = ds.tracks[ti];
  return { kind: "track", id: ti, name: t.title, artist: artistNames(ds, t), cover: t.album >= 0 ? ds.albums[t.album].image || null : null, count };
}
function best(counts) {
  let key = null;
  let n = 0;
  for (const [k, c] of counts) if (c > n) [key, n] = [k, c];
  return key === null ? null : [key, n];
}
const add = (map, key, n = 1) => map.set(key, (map.get(key) || 0) + n);

// Artiste n°1 des écoutes a..b (avec ses écoutes) et son titre le plus écouté sur ces écoutes.
function leader(ds, a, b) {
  const artists = new Map();
  for (let i = a; i < b; i++) ds.tracks[ds.track[i]].artists.forEach((ai) => add(artists, ai));
  const ba = best(artists);
  if (!ba) return { artist: null, track: null };
  const tracks = new Map();
  for (let i = a; i < b; i++) {
    const t = ds.tracks[ds.track[i]];
    if (t.title !== UNKNOWN_TITLE && t.artists.includes(ba[0])) add(tracks, ds.track[i]);
  }
  const bt = best(tracks);
  return { artist: artistItem(ds, ...ba), track: bt && trackItem(ds, ...bt) };
}

// Première écoute de chaque artiste, titre et album (dans cette vue), calculée une fois.
const firsts = new WeakMap();
function firstListens(ds) {
  let f = firsts.get(ds);
  if (f && f.listens === ds.at.length) return f;
  f = { listens: ds.at.length, artist: new Map(), track: new Map(), album: new Map() };
  for (let i = 0; i < ds.at.length; i++) {
    const ti = ds.track[i];
    if (f.track.has(ti)) continue;
    const t = ds.tracks[ti];
    f.track.set(ti, ds.at[i]);
    for (const a of t.artists) if (!f.artist.has(a)) f.artist.set(a, ds.at[i]);
    if (t.album >= 0 && !f.album.has(t.album)) f.album.set(t.album, ds.at[i]);
  }
  firsts.set(ds, f);
  return f;
}

// current : top(...) de l'année pour chaque entité (déjà calculés par recap).
// before : place dans le classement complet de l'année d'avant (null : pas écouté cette année-là) ;
// isNew : écouté pour la toute première fois cette année (sinon, absent l'an dernier = « de retour »).
function tops(ds, current, year) {
  const start = yearBounds(year).from;
  const prev = yearBounds(year - 1);
  const compare = endIndex(ds, prev.to) > firstIndex(ds, prev.from);
  const first = firstListens(ds);
  const out = { compare };
  for (const [key, entity, kind] of [["artists", "artists", "artist"], ["tracks", "recordings", "track"], ["albums", "release-groups", "album"]]) {
    const before = new Map(compare ? top(ds, entity, prev.from, prev.to, Infinity).items.map((it) => [it.id, it.rank]) : []);
    out[key] = current[entity].items.slice(0, TOP).map((it, i) => ({
      ...it,
      before: before.get(it.id) ?? null,
      isNew: first[kind].get(it.id) >= start,
      ...(i === 0 ? { discovered: first[kind].get(it.id) ?? null } : {}),
    }));
  }
  return out;
}

function ageOf(ds, start, end, year) {
  const byYear = new Map();
  const byTrack = new Map();
  let counted = 0;
  let sum = 0;
  for (let i = start; i < end; i++) {
    const t = ds.tracks[ds.track[i]];
    const released = t.album >= 0 ? ds.albums[t.album].year : null;
    if (!released) continue;
    counted++;
    sum += Math.max(0, year - released);
    add(byYear, released);
    if (t.title !== UNKNOWN_TITLE) add(byTrack, ds.track[i]);
  }
  if (counted < AGE_MIN) return null;
  // « Ton époque » : les 5 années de sortie de suite qui réunissent le plus d'écoutes (à égalité, les plus récentes).
  const releaseYears = [...byYear.keys()];
  const lo = Math.min(...releaseYears);
  const hi = Math.max(...releaseYears);
  let era = null;
  let eraCount = -1;
  for (let s = lo; s <= Math.max(lo, hi - ERA + 1); s++) {
    let n = 0;
    for (let y = s; y < s + ERA; y++) n += byYear.get(y) || 0;
    if (n >= eraCount) [era, eraCount] = [[s, Math.min(s + ERA - 1, hi)], n];
  }
  let oldest = null;
  for (const [ti, n] of byTrack) {
    if (n < OLDEST_MIN) continue;
    const y = ds.albums[ds.tracks[ti].album].year;
    if (!oldest || y < oldest.year || (y === oldest.year && n > oldest.n)) oldest = { ti, n, year: y };
  }
  return {
    average: Math.round((sum / counted) * 10) / 10,
    era,
    fresh: Math.round(((byYear.get(year) || 0) / counted) * 100),
    oldest: oldest && (({ name, artist, cover }) => ({ name, artist, year: oldest.year, cover }))(trackItem(ds, oldest.ti, oldest.n)),
    counted,
  };
}

export function recap(ds, year, now = new Date()) {
  const partial = year === now.getFullYear();
  const { from, to } = yearBounds(year);
  const start = firstIndex(ds, from);
  const end = endIndex(ds, to);
  const total = end - start;

  // Comparaison : l'année d'avant entière, ou jusqu'au même jour pour l'année en cours.
  const prevEnd = new Date(now);
  prevEnd.setFullYear(year - 1);
  const prev = { from: yearBounds(year - 1).from, to: partial ? prevEnd.getTime() / 1000 : from };
  const prevTotal = endIndex(ds, prev.to) - firstIndex(ds, prev.from);

  // Mois par mois (jusqu'au mois en cours pour l'année en cours), avec l'artiste n°1 et son titre le plus écouté.
  const months = [];
  for (let m = 0; m < (partial ? now.getMonth() + 1 : 12); m++) {
    const a = firstIndex(ds, new Date(year, m, 1).getTime() / 1000);
    const b = endIndex(ds, new Date(year, m + 1, 1).getTime() / 1000);
    months.push({ month: m, count: b - a, ...leader(ds, a, b) });
  }

  // Jours d'écoute et jour record.
  const perDay = new Map();
  for (let i = start; i < end; i++) add(perDay, dayOfYear(new Date(ds.at[i] * 1000), year));
  const daysInYear = partial ? dayOfYear(now, year) + 1 : Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY);

  const current = Object.fromEntries(["artists", "recordings", "release-groups"].map((e) => [e, top(ds, e, from, to)]));
  const yearArtists = current.artists;

  // Découvertes : artistes dont la toute première écoute tombe dans l'année.
  const first = firstListens(ds);
  const found = new Map();
  for (const [ai, at] of first.artist) if (at >= from && at < to) found.set(ai, 0);
  for (let i = start; i < end; i++) for (const ai of ds.tracks[ds.track[i]].artists) if (found.has(ai)) add(found, ai);
  const discoveries = {
    count: found.size,
    top: [...found].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, TOP).map(([ai, n]) => artistItem(ds, ai, n)),
  };

  let records = null;
  if (total) {
    const [day, dayCount] = best(perDay);
    const month = months.reduce((m, x) => (x.count > m.count ? x : m), months[0]);
    // Plus longue série de jours avec l'artiste n°1 (à égalité, la plus récente).
    const topArtist = yearArtists.items[0];
    const days = new Set();
    for (let i = start; i < end; i++) if (ds.tracks[ds.track[i]].artists.includes(topArtist.id)) days.add(dayOfYear(new Date(ds.at[i] * 1000), year));
    let streak = null;
    let run = 0;
    for (const d of [...days].sort((x, y) => x - y)) {
      run = days.has(d - 1) ? run + 1 : 1;
      if (!streak || run >= streak.days) streak = { days: run, from: d - run + 1, to: d };
    }
    records = {
      day: { at: midnight(year, day), count: dayCount },
      month: { month: month.month, count: month.count },
      streak: { artist: artistItem(ds, topArtist.id, topArtist.count), days: streak.days, from: midnight(year, streak.from), to: midnight(year, streak.to) },
    };
  }

  return {
    year,
    partial,
    total,
    tracks: current.recordings.total,
    artists: yearArtists.total,
    albums: current["release-groups"].total,
    days: perDay.size,
    daysInYear,
    previousYear: year - 1,
    change: prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null,
    months,
    tops: tops(ds, current, year),
    genres: genres(ds, from, to).genres.slice(0, 10),
    discoveries,
    records,
    age: ageOf(ds, start, end, year),
  };
}

// Une ligne par année (artiste n°1, ses écoutes et son titre le plus écouté), de l'année en cours à la première année avec une écoute dans cette vue.
export function years(ds, now = new Date()) {
  const all = ds.whole || ds;
  const thisYear = now.getFullYear();
  const firstYear = all.at.length ? new Date(all.at[0] * 1000).getFullYear() : thisYear;
  const rows = [];
  if (!ds.at.length) return { firstYear, rows };
  const oldest = new Date(ds.at[0] * 1000).getFullYear();
  for (let year = thisYear; year >= oldest; year--) {
    const { from, to } = yearBounds(year);
    const a = firstIndex(ds, from);
    const b = endIndex(ds, to);
    rows.push({ year, total: b - a, partial: year === thisYear, ...leader(ds, a, b) });
  }
  return { firstYear, rows };
}
