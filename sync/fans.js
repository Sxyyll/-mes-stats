// Classements des fans sur stats.fm (« top listeners » : les 1 000 plus gros auditeurs d'un artiste, d'un titre
// ou d'un album, réservés aux comptes stats.fm Plus, d'où la clé du compte). Le robot de la nuit en tire la
// place de Sayyll pour ses éléments les plus écoutés ; rien n'est gardé sur les autres fans.
import { STATSFM_API } from "./statsfm.js";
import { SITE_URL, STATSFM_USER } from "./config.js";

// Éléments demandés par période stats.fm (weeks = 4 semaines, months = 6 mois, lifetime = depuis toujours).
export const FAN_LIMITS = {
  lifetime: { artists: 50, tracks: 50, albums: 25 },
  months: { artists: 20, tracks: 20, albums: 10 },
  weeks: { artists: 20, tracks: 20, albums: 10 },
};

const ITEM = { artists: "artist", tracks: "track", albums: "album" };

class Refused extends Error {}

// Place de user dans un classement (0 = absent), taille du classement, écoutes du premier et du dernier.
export function placeOf(items, user) {
  const me = items.find((i) => i.user?.customId === user);
  return {
    place: me ? me.position : 0,
    size: items.length,
    first: items[0]?.streams ?? 0,
    last: items.at(-1)?.streams ?? 0,
  };
}

const sleep = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

// Une demande avec la clé : 401/403 arrêtent tout, une autre erreur est réessayée une fois puis donne null.
async function getJson(url, token, fetchImpl) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) throw new Refused();
      if (res.ok) return await res.json();
    } catch (e) {
      if (e instanceof Refused) throw e;
    }
  }
  return null;
}

// Fichier des places, ou le fichier de la veille (previous) si la clé manque ou est refusée.
// Ligne : [id stats.fm, place (0 = hors classement), taille, écoutes de Sayyll, écoutes du n°1, écoutes du dernier].
export async function collectFans({ user, token, fetchImpl = fetch, previous = null, now = Date.now(), pause = 200, limits = FAN_LIMITS }) {
  if (!token) return { status: "no-key", file: previous, count: 0 };
  const yesterday = (range, entity, id) => previous?.ranges?.[range]?.[entity]?.find((row) => row[0] === id) ?? null;
  const ranges = {};
  let count = 0; // classements lus
  let asked = 0;
  try {
    for (const [range, perEntity] of Object.entries(limits)) {
      ranges[range] = {};
      for (const [entity, n] of Object.entries(perEntity)) {
        const rows = [];
        ranges[range][entity] = rows;
        if (!n) continue;
        const top = await getJson(`${STATSFM_API}/users/${encodeURIComponent(user)}/top/${entity}?range=${range}&limit=${n}`, token, fetchImpl);
        if (!top) {
          rows.push(...(previous?.ranges?.[range]?.[entity] ?? []));
          continue;
        }
        for (const it of top.items || []) {
          const id = it[ITEM[entity]]?.id;
          if (id == null) continue;
          if (asked++) await sleep(pause);
          const board = await getJson(`${STATSFM_API}/${entity}/${id}/top/listeners?range=${range}`, token, fetchImpl);
          if (!board) {
            const old = yesterday(range, entity, id);
            if (old) rows.push(old);
            continue;
          }
          count++;
          const { place, size, first, last } = placeOf(board.items || [], user);
          rows.push([id, place, size, it.streams, first, last]);
        }
      }
    }
  } catch (e) {
    if (e instanceof Refused) return { status: "refused", file: previous, count: 0 };
    throw e;
  }
  return { status: "ok", file: { v: 1, at: new Date(now).toISOString(), ranges }, count };
}

// Le fichier des fans en ligne (celui de la veille), ou null.
async function onlineFans(fetchImpl) {
  try {
    const res = await fetchImpl(`${SITE_URL}data/fans.json`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Passage du robot de la nuit : le fichier à publier, ou null. N'échoue jamais et n'écrit jamais la clé.
export async function runFans({ token, fetchImpl = fetch, log = console.log, now = Date.now(), limits, pause }) {
  const previous = await onlineFans(fetchImpl);
  const kept = previous ? `places du ${String(previous.at).slice(0, 10)} gardées` : "pas de places à garder";
  try {
    const { status, file, count } = await collectFans({ user: STATSFM_USER, token, fetchImpl, previous, now, limits, pause });
    if (status === "no-key") log(`fans : pas de clé stats.fm (secret STATSFM_TOKEN), ${kept}`);
    else if (status === "refused") log(`fans : clé stats.fm à renouveler (refusée), ${kept}`);
    else if (!count) {
      log(`fans : stats.fm injoignable, ${kept}`);
      return previous;
    } else {
      const rows = Object.values(file.ranges).flatMap((r) => Object.values(r).flat());
      const firsts = rows.filter((row) => row[1] === 1).length;
      log(`fans : ${count} classements, ${rows.filter((row) => row[1] > 0).length} places dans les 1 000 (dont ${firsts} n°1)`);
    }
    return file;
  } catch (e) {
    log(`fans : erreur ${e?.message ?? e}, ${kept}`);
    return previous;
  }
}
