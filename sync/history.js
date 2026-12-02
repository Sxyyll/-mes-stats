// Historique stats.fm complet → texte .log, sans ce que ListenBrainz a déjà.
import { STATSFM_USER, LB_USER, DEDUPE_WINDOW_SEC } from "./config.js";
import { fetchStreams, fetchNames } from "./statsfm.js";
import { fetchListens } from "./lb.js";
import { toListen, dedupe } from "./listens.js";
import { toScrobblerLog } from "./scrobblerlog.js";

// until : coupure en secondes ; seules les écoutes terminées avant sont gardées.
export async function buildHistory({ until, fetchImpl = fetch }) {
  const streams = (await fetchStreams({ user: STATSFM_USER, before: until * 1000, fetchImpl }))
    .filter((s) => Date.parse(s.endTime) < until * 1000);
  const names = await fetchNames(streams, { fetchImpl });
  const listens = streams.map((s) => toListen(s, names));
  const valid = listens.filter(Boolean);
  const existing = await fetchListens({ user: LB_USER, minTs: 0, fetchImpl });
  const { kept, duplicates } = dedupe(valid, existing, DEDUPE_WINDOW_SEC);
  // dedupe rend les écoutes gardées triées par date.
  return {
    text: toScrobblerLog(kept),
    kept: kept.length,
    duplicates: duplicates.length,
    dropped: listens.length - valid.length,
    first: kept.length ? kept[0].listenedAt : null,
    last: kept.length ? kept[kept.length - 1].listenedAt : null,
  };
}
