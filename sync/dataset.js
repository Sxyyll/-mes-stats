// Fichier compact de toutes les écoutes (stats.fm + YouTube Music + vidéos YouTube), lu par le site.
//
// Format v2 :
//   cutoff  : coupure (s) — le fichier contient les écoutes stats.fm terminées avant
//   artists : [nom, photo, genres[], id stats.fm ou 0]
//   albums  : [nom, pochette, index de l'artiste ou -1, id stats.fm, année de sortie ou 0]
//   tracks  : [titre, index des artistes[], index de l'album ou -1, id stats.fm ou 0]
//   t       : débuts des écoutes triés : le premier en secondes, puis les écarts
//   k       : index du titre de chaque écoute
//   p       : plateforme de chaque écoute, une lettre : s Spotify, a Apple Music, y YouTube Music,
//             v YouTube (vidéos de musique, à part : le site ne les compte pas dans « toutes »)
import { dedupe } from "./listens.js";
import { importPlatforms, platformOf } from "./platforms.js";

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

export function buildDataset({ streams, catalog, ytm, youtube = [], cutoff }) {
  const artists = [];
  const artistBySf = new Map();
  const artistByName = new Map();
  const addArtist = (name, image, genres, sfId) => {
    const i = artists.push([name, image || "", genres || [], sfId || 0]) - 1;
    if (sfId) artistBySf.set(sfId, i);
    if (!artistByName.has(norm(name))) artistByName.set(norm(name), i);
    return i;
  };
  const sfArtist = (id, fallbackName) => {
    if (artistBySf.has(id)) return artistBySf.get(id);
    const a = catalog.artists.get(id);
    if (a) return addArtist(a.name, a.image, a.genres, id);
    return fallbackName ? addArtist(fallbackName, "", [], id) : -1;
  };

  const albums = [];
  const albumBySf = new Map();
  const sfAlbum = (id) => {
    if (albumBySf.has(id)) return albumBySf.get(id);
    const al = catalog.albums.get(id);
    if (!al) return -1;
    const first = al.artists[0];
    const artist = first ? sfArtist(first.id, first.name) : -1;
    const i = albums.push([al.name, al.image || "", artist, id, al.year || 0]) - 1;
    albumBySf.set(id, i);
    return i;
  };

  const tracks = [];
  const trackBySf = new Map();
  const listens = []; // [début, index du titre, plateforme]
  let dropped = 0;
  const imports = importPlatforms(streams);

  for (const s of streams) {
    if (Date.parse(s.endTime) >= cutoff * 1000) continue;
    const title = String(s.trackName ?? "").trim();
    const known = (s.artistIds || []).filter((id) => catalog.artists.has(id));
    if (!title || !known.length) {
      dropped++;
      continue;
    }
    let ti = trackBySf.get(s.trackId);
    if (ti === undefined) {
      ti = tracks.push([s.trackName, known.map((id) => sfArtist(id)), sfAlbum(s.albumId), s.trackId]) - 1;
      trackBySf.set(s.trackId, ti);
    }
    listens.push([Math.round((Date.parse(s.endTime) - s.playedMs) / 1000), ti, platformOf(s, imports)]);
  }

  // YouTube Music : on retire ce que stats.fm a déjà (même titre, même 1er artiste, ±10 min).
  const firstArtist = (ti) => artists[tracks[ti][1][0]][0];
  const existing = listens.map(([at, ti]) => ({ listenedAt: at, artist: firstArtist(ti), title: tracks[ti][0] }));
  const candidates = ytm.map(([at, artist, title]) => ({ listenedAt: at, artists: [artist], artist, title }));
  const { kept, duplicates } = dedupe(candidates, existing);

  // Un titre YouTube Music (ou une vidéo YouTube) rejoint le titre le plus écouté de même titre et même 1er artiste.
  const plays = new Map();
  for (const [, ti] of listens) plays.set(ti, (plays.get(ti) || 0) + 1);
  const trackByKey = new Map();
  for (const [ti, n] of [...plays].sort((a, b) => b[1] - a[1])) {
    const key = `${norm(tracks[ti][0])}|${norm(firstArtist(ti))}`;
    if (!trackByKey.has(key)) trackByKey.set(key, ti);
  }
  const joinTrack = (artist, title) => {
    const key = `${norm(title)}|${norm(artist)}`;
    let ti = trackByKey.get(key);
    if (ti === undefined) {
      const ai = artistByName.has(norm(artist)) ? artistByName.get(norm(artist)) : addArtist(artist, "", [], 0);
      ti = tracks.push([title, [ai], -1, 0]) - 1;
      trackByKey.set(key, ti);
    }
    return ti;
  };
  for (const y of kept) listens.push([y.listenedAt, joinTrack(y.artist, y.title), "y"]);
  // Vidéos YouTube : même rattachement, sans chercher de doublons (plateforme à part).
  for (const [at, artist, song] of youtube) listens.push([at, joinTrack(artist, song), "v"]);

  listens.sort((a, b) => a[0] - b[0]);
  const t = listens.map(([at], i) => (i ? at - listens[i - 1][0] : at));
  const p = listens.map(([, , platform]) => platform).join("");
  const platforms = { s: 0, a: 0, y: 0, v: 0 };
  for (const letter of p) platforms[letter]++;
  return {
    data: { v: 2, cutoff, artists, albums, tracks, t, k: listens.map(([, ti]) => ti), p },
    report: { listens: listens.length, ytmDuplicates: duplicates.length, dropped, platforms, datedAlbums: albums.filter((a) => a[4]).length },
  };
}
