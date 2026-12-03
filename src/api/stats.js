// Ce que les sections demandent : tout est calculé dans le navigateur à partir du fichier des écoutes.
// Mêmes fonctions qu'avant (fetchTop, fetchClock, fetchGenres, fetchRecent) ; { now } sert aux tests.
import { getDataset } from "../data/dataset.js";
import { rangeStart, top, clock, genres, recent } from "../data/stats.js";
import { search, detail } from "../data/search.js";

// entity : recordings | artists | release-groups
export async function fetchTop(entity, range, { now } = {}) {
  return top(await getDataset(), entity, rangeStart(range, now));
}

export async function fetchClock(range, { now } = {}) {
  return clock(await getDataset(), rangeStart(range, now));
}

export async function fetchGenres(range, { now } = {}) {
  return genres(await getDataset(), rangeStart(range, now));
}

export async function fetchRecent() {
  return recent(await getDataset());
}

export async function fetchSearch(query) {
  return search(await getDataset(), query);
}

// kind : track | artist | album ; id : son index dans le jeu de données.
export async function fetchDetail(kind, id, range, { now } = {}) {
  return detail(await getDataset(), kind, id, rangeStart(range, now), now);
}
