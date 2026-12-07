// Ce que les sections demandent : tout est calculé dans le navigateur à partir du fichier des écoutes.
// Mêmes fonctions qu'avant (fetchTop, fetchClock, fetchGenres, fetchRecent) ; { now } sert aux tests,
// { platform } limite le calcul à une plateforme (« all » par défaut, voir PLATFORMS dans config.js).
// range : un identifiant de RANGES, ou des jours choisis { from, to } (« AAAA-MM-JJ », voir rangeBounds).
import { getDataset, platformView } from "../data/dataset.js";
import { rangeBounds, top, clock, genres, recent } from "../data/stats.js";
import { search, hit } from "../data/search.js";
import { detail } from "../data/detail.js";
import { recap, years } from "../data/recap.js";
import { getFans, fanPlace, bestPlaces } from "../data/fans.js";

const listensOf = async (platform) => platformView(await getDataset(), platform);
// Les places parmi les fans viennent de stats.fm (Spotify + Apple Music) : seulement avec toutes les plateformes.
const fansOf = (platform) => (!platform || platform === "all" ? getFans() : null);

// entity : recordings | artists | release-groups
export async function fetchTop(entity, range, { now, platform } = {}) {
  const { from, to } = rangeBounds(range, now);
  return top(await listensOf(platform), entity, from, to);
}

export async function fetchClock(range, { now, platform } = {}) {
  const { from, to } = rangeBounds(range, now);
  return clock(await listensOf(platform), from, to);
}

export async function fetchGenres(range, { now, platform } = {}) {
  const { from, to } = rangeBounds(range, now);
  return genres(await listensOf(platform), from, to);
}

// Les dernières écoutes, jusqu'à la fin de la période (les toutes dernières sans période).
export async function fetchRecent({ platform, range } = {}) {
  return recent(await listensOf(platform), 50, rangeBounds(range).to);
}

export async function fetchSearch(query, { platform } = {}) {
  return search(await listensOf(platform), query);
}

// kind : track | artist | album ; id : son index dans le jeu de données.
// fans : place parmi les fans sur stats.fm pour cette période (voir data/fans.js), ou null.
export async function fetchDetail(kind, id, range, { now, platform } = {}) {
  const { from, to } = rangeBounds(range, now);
  const [ds, fans] = await Promise.all([listensOf(platform), fansOf(platform)]);
  return { ...detail(ds, kind, id, from, now, to), fans: fanPlace(fans, kind, id, range) };
}

// Partie « Toi face aux autres fans » : les 10 meilleures places, ou null (autre plateforme, pas de fichier).
const SORT = { artist: "artiste", track: "titre", album: "album" };
export async function fetchFans(range, { platform } = {}) {
  const [ds, fans] = await Promise.all([getDataset(), fansOf(platform)]);
  const best = bestPlaces(fans, range);
  if (!best) return null;
  const items = best.items.map(({ kind, id, place, size }) => {
    const h = hit(ds, kind, id);
    return { kind, id, name: h.name, sub: h.artist ? `${SORT[kind]} · ${h.artist}` : SORT[kind], cover: h.cover, place, size };
  });
  return { at: best.at, phrase: best.phrase, items };
}

// Page « Ton récap » : une année entière (jusqu'à maintenant pour l'année en cours), puis une ligne par année.
export async function fetchRecap(year, { now, platform } = {}) {
  return recap(await listensOf(platform), year, now);
}

export async function fetchYears({ now, platform } = {}) {
  return years(await listensOf(platform), now);
}
