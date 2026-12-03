// Ce que les sections demandent : tout est calculé dans le navigateur à partir du fichier des écoutes.
// Mêmes fonctions qu'avant (fetchTop, fetchClock, fetchGenres, fetchRecent) ; { now } sert aux tests,
// { platform } limite le calcul à une plateforme (« all » par défaut, voir PLATFORMS dans config.js).
import { getDataset, platformView } from "../data/dataset.js";
import { rangeStart, top, clock, genres, recent } from "../data/stats.js";
import { search, detail } from "../data/search.js";

const listensOf = async (platform) => platformView(await getDataset(), platform);

// entity : recordings | artists | release-groups
export async function fetchTop(entity, range, { now, platform } = {}) {
  return top(await listensOf(platform), entity, rangeStart(range, now));
}

export async function fetchClock(range, { now, platform } = {}) {
  return clock(await listensOf(platform), rangeStart(range, now));
}

export async function fetchGenres(range, { now, platform } = {}) {
  return genres(await listensOf(platform), rangeStart(range, now));
}

export async function fetchRecent({ platform } = {}) {
  return recent(await listensOf(platform));
}

export async function fetchSearch(query, { platform } = {}) {
  return search(await listensOf(platform), query);
}

// kind : track | artist | album ; id : son index dans le jeu de données.
export async function fetchDetail(kind, id, range, { now, platform } = {}) {
  return detail(await listensOf(platform), kind, id, rangeStart(range, now), now);
}
