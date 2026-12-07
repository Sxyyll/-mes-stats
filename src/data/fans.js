// Places de Sayyll parmi les fans sur stats.fm : public/data/fans.json, refait chaque nuit par le robot
// (voir sync/fans.js). Lignes [id stats.fm, place (0 = hors classement), taille, écoutes de Sayyll, du n°1, du dernier].
import { getDataset } from "./dataset.js";

// Périodes du site qui existent sur stats.fm ; toutes les autres prennent « depuis toujours ».
const STATSFM = {
  four_weeks: { key: "weeks", phrase: "ces 4 dernières semaines" },
  half_yearly: { key: "months", phrase: "ces 6 derniers mois" },
  all_time: { key: "lifetime", phrase: "depuis toujours" },
};
const KINDS = [
  ["artists", "artist", "sfArtist"],
  ["tracks", "track", "sfTrack"],
  ["albums", "album", "sfAlbum"],
];
const ORDER = { artist: 0, track: 1, album: 2 };

export function fanRange(range) {
  const known = typeof range === "string" ? STATSFM[range] : null;
  return known ? { ...known, exact: true } : { ...STATSFM.all_time, exact: false };
}

// Fichier → { at (secondes), ranges: { weeks|months|lifetime: { artist|track|album: Map(index du site → place) } } } ;
// null si ce n'est pas un fichier des fans. Les ids stats.fm inconnus du jeu de données sont ignorés.
export function decodeFans(json, ds) {
  if (!json || typeof json.ranges !== "object" || json.ranges === null || Array.isArray(json.ranges)) return null;
  const ranges = {};
  for (const [key, entities] of Object.entries(json.ranges)) {
    ranges[key] = {};
    for (const [entity, kind, index] of KINDS) {
      const map = new Map();
      for (const [sf, place, size, mine, first, last] of Array.isArray(entities?.[entity]) ? entities[entity] : []) {
        const id = ds[index].get(sf);
        if (id !== undefined) map.set(id, { place, size, mine, first, last });
      }
      ranges[key][kind] = map;
    }
  }
  return { at: Date.parse(json.at) / 1000, ranges };
}

// Place d'un élément du site pour une période du site (avec la phrase de la période stats.fm), ou null.
export function fanPlace(fans, kind, id, range) {
  if (!fans) return null;
  const { key, phrase } = fanRange(range);
  const row = fans.ranges[key]?.[kind]?.get(id);
  return row ? { ...row, phrase } : null;
}

// Meilleures places (dans les 1 000) : place, puis écoutes de Sayyll, puis artiste / titre / album.
export function bestPlaces(fans, range, limit = 10) {
  if (!fans) return null;
  const { key, phrase } = fanRange(range);
  const items = [];
  for (const [kind, map] of Object.entries(fans.ranges[key] ?? {})) {
    for (const [id, row] of map) if (row.place > 0) items.push({ kind, id, place: row.place, size: row.size, mine: row.mine });
  }
  items.sort((a, b) => a.place - b.place || b.mine - a.mine || ORDER[a.kind] - ORDER[b.kind] || a.id - b.id);
  return { at: fans.at, phrase, items: items.slice(0, limit) };
}

// Le fichier, ou null s'il manque ou ne se lit pas ; une erreur réseau est lancée (pour réessayer plus tard).
export async function loadFans({ fetchImpl = fetch, url = "./data/fans.json" } = {}) {
  const res = await fetchImpl(url);
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

let shared = null;
// Un seul chargement, avec le jeu de données ; sans fichier lisible : null (sans message d'erreur).
export function getFans() {
  if (!shared) {
    shared = Promise.all([loadFans(), getDataset()])
      .then(([json, ds]) => decodeFans(json, ds))
      .catch(() => {
        shared = null;
        return null;
      });
  }
  return shared;
}
