// Lecture du profil public stats.fm (API non officielle, sans clé).
export const STATSFM_API = "https://api.stats.fm/api/v1";

async function getJson(url, fetchImpl) {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`stats.fm HTTP ${res.status} sur ${url}`);
  return res.json();
}

// Écoutes du plus récent au plus ancien, entre after et before (millisecondes).
// La page suivante repart de la plus ancienne + 1 ms : les écoutes de la même minute
// coupées par la limite de page sont redemandées, puis dédoublonnées par id.
export async function fetchStreams({ user, after, before = Date.now(), pageSize = 5000, fetchImpl = fetch }) {
  const seen = new Set();
  const out = [];
  let cursor = before;
  for (;;) {
    let url = `${STATSFM_API}/users/${encodeURIComponent(user)}/streams?limit=${pageSize}&before=${cursor}`;
    if (after != null) url += `&after=${after}`;
    const items = (await getJson(url, fetchImpl)).items || [];
    let fresh = 0;
    for (const s of items) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      out.push(s);
      fresh++;
    }
    if (items.length < pageSize || fresh === 0) return out;
    cursor = Math.min(...items.map((s) => Date.parse(s.endTime))) + 1;
  }
}

async function lookup(kind, ids, chunk, fetchImpl) {
  const names = new Map();
  for (let i = 0; i < ids.length; i += chunk) {
    const url = `${STATSFM_API}/${kind}/list?ids=${ids.slice(i, i + chunk).join(",")}`;
    for (const item of (await getJson(url, fetchImpl)).items || []) names.set(item.id, item.name);
  }
  return names;
}

// Noms des albums et des artistes cités par les écoutes.
export async function fetchNames(streams, { chunk = 100, fetchImpl = fetch } = {}) {
  const albumIds = [...new Set(streams.map((s) => s.albumId).filter((id) => id != null))];
  const artistIds = [...new Set(streams.flatMap((s) => s.artistIds || []))];
  return {
    albums: await lookup("albums", albumIds, chunk, fetchImpl),
    artists: await lookup("artists", artistIds, chunk, fetchImpl),
  };
}
