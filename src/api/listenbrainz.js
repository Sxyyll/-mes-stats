import { API_BASE, LB_USER } from "../config.js";

const CACHE_MS = 60 * 60 * 1000;
const cache = new Map();

// Clé du tableau dans la réponse, et champ qui porte le nom, pour chaque onglet.
const ENTITY = {
  recordings: { key: "recordings", name: "track_name" },
  artists: { key: "artists", name: "artist_name" },
  "release-groups": { key: "release_groups", name: "release_group_name" },
};

export class LBError extends Error {
  constructor(kind, message) {
    super(message || kind);
    this.name = "LBError";
    this.kind = kind;
  }
}

export function clearCache() {
  cache.clear();
}

export function coverUrl(o) {
  if (o && o.caa_release_mbid && o.caa_id) {
    return `https://coverartarchive.org/release/${o.caa_release_mbid}/${o.caa_id}-250.jpg`;
  }
  if (o && o.release_mbid) return `https://coverartarchive.org/release/${o.release_mbid}/front-250`;
  return null;
}

async function getJson(url, signal) {
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (e && e.name === "AbortError") throw e;
    throw new LBError("network");
  }
  if (res.status === 204) return null;
  if (res.status === 404) throw new LBError("notfound");
  if (res.status === 429) throw new LBError("ratelimit");
  if (!res.ok) throw new LBError("http", `HTTP ${res.status}`);
  return res.json();
}

export async function fetchTop(entity, range, { signal } = {}) {
  const def = ENTITY[entity];
  const cacheKey = `${entity}|${range}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const url = `${API_BASE}/stats/user/${encodeURIComponent(LB_USER)}/${entity}?range=${range}&count=100`;
  const data = await getJson(url, signal);
  if (data === null) return { status: "pending" };

  const rows = (data.payload && data.payload[def.key]) || [];
  const value = {
    status: "ok",
    lastUpdated: data.payload && data.payload.last_updated,
    items: rows.map((r, i) => ({
      rank: i + 1,
      name: r[def.name],
      artist: entity === "artists" ? null : r.artist_name,
      count: r.listen_count,
      cover: entity === "artists" ? null : coverUrl(r),
    })),
  };
  cache.set(cacheKey, { at: Date.now(), value });
  return value;
}

export async function fetchRecent({ signal } = {}) {
  const url = `${API_BASE}/user/${encodeURIComponent(LB_USER)}/listens?count=50`;
  const data = await getJson(url, signal);
  const listens = (data && data.payload && data.payload.listens) || [];
  return listens.map((l) => {
    const m = l.track_metadata || {};
    return { at: l.listened_at, track: m.track_name, artist: m.artist_name, cover: coverUrl(m.mbid_mapping) };
  });
}
