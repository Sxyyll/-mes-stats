// Toutes les écoutes en mémoire : le fichier refait à chaque mise en ligne (public/data/listens.json,
// voir sync/dataset.js), plus les écoutes que stats.fm a enregistrées depuis.
import { fetchStreams, fetchCatalog } from "../../sync/statsfm.js";
import { platformOf } from "../../sync/platforms.js";
import { STATSFM_USER } from "../config.js";

export function decode(json) {
  const ds = {
    cutoff: json.cutoff,
    artists: [],
    albums: [],
    tracks: [],
    at: [],
    track: [],
    platform: [], // s Spotify, a Apple Music, y YouTube Music, v YouTube ("" : fichier v1, inconnue)
    sfArtist: new Map(),
    sfAlbum: new Map(),
    sfTrack: new Map(),
  };
  json.artists.forEach(([name, image, genres, sf], i) => {
    ds.artists.push({ name, image, genres });
    if (sf) ds.sfArtist.set(sf, i);
  });
  json.albums.forEach(([name, image, artist, sf, year], i) => {
    ds.albums.push({ name, image, artist, year: year || null }); // année de sortie (absente d'un ancien fichier)
    if (sf) ds.sfAlbum.set(sf, i);
  });
  json.tracks.forEach(([title, artists, album, sf], i) => {
    ds.tracks.push({ title, artists, album });
    if (sf) ds.sfTrack.set(sf, i);
  });
  const letters = json.p || "";
  let at = 0;
  json.t.forEach((gap, i) => {
    at = i ? at + gap : gap;
    ds.at.push(at);
    ds.track.push(json.k[i]);
    ds.platform.push(letters[i] || "");
  });
  return ds;
}

function artistIndex(ds, id, catalog, fallbackName) {
  if (ds.sfArtist.has(id)) return ds.sfArtist.get(id);
  const a = catalog.artists.get(id);
  if (!a && !fallbackName) return -1;
  const i = ds.artists.push(a ? { name: a.name, image: a.image, genres: a.genres } : { name: fallbackName, image: "", genres: [] }) - 1;
  ds.sfArtist.set(id, i);
  return i;
}

function albumIndex(ds, id, catalog) {
  if (ds.sfAlbum.has(id)) return ds.sfAlbum.get(id);
  const al = catalog.albums.get(id);
  if (!al) return -1;
  const first = al.artists[0];
  const artist = first ? artistIndex(ds, first.id, catalog, first.name) : -1;
  const i = ds.albums.push({ name: al.name, image: al.image, artist, year: al.year || null }) - 1;
  ds.sfAlbum.set(id, i);
  return i;
}

// Ajoute les écoutes stats.fm terminées après la coupure, en gardant l'ordre chronologique.
export function addLive(ds, streams, catalog) {
  const fresh = streams
    .filter((s) => Date.parse(s.endTime) >= ds.cutoff * 1000 && String(s.trackName ?? "").trim())
    .map((s) => ({ s, at: Math.round((Date.parse(s.endTime) - s.playedMs) / 1000) }))
    .sort((a, b) => a.at - b.at);
  for (const { s, at } of fresh) {
    let ti = ds.sfTrack.get(s.trackId);
    if (ti === undefined) {
      const artists = (s.artistIds || []).map((id) => artistIndex(ds, id, catalog)).filter((i) => i >= 0);
      if (!artists.length) continue;
      ti = ds.tracks.push({ title: s.trackName, artists, album: albumIndex(ds, s.albumId, catalog) }) - 1;
      ds.sfTrack.set(s.trackId, ti);
    }
    // Une écoute commencée avant la coupure se range un peu avant la fin.
    let i = ds.at.length;
    while (i > 0 && ds.at[i - 1] > at) i--;
    ds.at.splice(i, 0, at);
    ds.track.splice(i, 0, ti);
    ds.platform.splice(i, 0, platformOf(s));
  }
  return ds;
}

// Les écoutes d'une seule plateforme, avec les mêmes titres, artistes et albums.
// « all » : toutes sauf YouTube (v), qui reste à part et ne se voit que quand on le choisit.
// Chaque vue est calculée une fois, et refaite si des écoutes ont été ajoutées.
const views = new WeakMap();
export function platformView(ds, platform = "all") {
  if (platform === "all" && !ds.platform?.includes("v")) return ds;
  let cache = views.get(ds);
  if (!cache || cache.listens !== ds.at.length) {
    cache = { listens: ds.at.length, byPlatform: new Map() };
    views.set(ds, cache);
  }
  if (!cache.byPlatform.has(platform)) {
    const keep = platform === "all" ? (p) => p !== "v" : (p) => p === platform;
    const at = [];
    const track = [];
    const kept = [];
    for (let i = 0; i < ds.at.length; i++) {
      if (!keep(ds.platform?.[i])) continue;
      at.push(ds.at[i]);
      track.push(ds.track[i]);
      kept.push(ds.platform[i]);
    }
    cache.byPlatform.set(platform, { ...ds, at, track, platform: kept, whole: ds });
  }
  return cache.byPlatform.get(platform);
}

function failure(message) {
  const e = new Error(message);
  e.kind = "network";
  return e;
}

export async function loadDataset({ fetchImpl = fetch, url = "./data/listens.json" } = {}) {
  let res;
  try {
    res = await fetchImpl(url);
  } catch {
    throw failure("fichier des écoutes injoignable");
  }
  if (!res.ok) throw failure(`fichier des écoutes : HTTP ${res.status}`);
  const ds = decode(await res.json());
  try {
    const streams = await fetchStreams({ user: STATSFM_USER, after: ds.cutoff * 1000, pageSize: 1000, fetchImpl });
    // Seuls les albums et artistes inconnus du fichier sont demandés.
    const unknown = streams.map((s) => ({
      albumId: ds.sfAlbum.has(s.albumId) ? null : s.albumId,
      artistIds: (s.artistIds || []).filter((id) => !ds.sfArtist.has(id)),
    }));
    addLive(ds, streams, await fetchCatalog(unknown, { fetchImpl }));
  } catch {
    // stats.fm injoignable : on garde le fichier.
  }
  return ds;
}

let shared = null;
// Un seul chargement pour toutes les sections ; un échec permet de réessayer.
export function getDataset() {
  if (!shared) shared = loadDataset().catch((e) => {
    shared = null;
    throw e;
  });
  return shared;
}
