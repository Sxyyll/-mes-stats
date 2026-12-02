// Ce que les sections demandent : tout est calculé dans le navigateur à partir du fichier des écoutes.
// Mêmes fonctions qu'avant (fetchTop, fetchClock, fetchGenres, fetchRecent) ; { now } sert aux tests.
import { getDataset } from "../data/dataset.js";
import { rangeStart, top, clock, genres, recent } from "../data/stats.js";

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
