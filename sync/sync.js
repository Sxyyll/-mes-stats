// Un passage du robot : copie dans ListenBrainz les écoutes stats.fm récentes qui n'y sont pas encore.
import { STATSFM_USER, LB_USER, DEDUPE_WINDOW_SEC } from "./config.js";
import { fetchStreams, fetchNames } from "./statsfm.js";
import { fetchListens, submitListens } from "./lb.js";
import { toListen, dedupe } from "./listens.js";

// since : coupure (secondes) ; days : combien de jours revérifier ; now : maintenant (secondes).
export async function runSync({ token, since, days, now = Math.floor(Date.now() / 1000), fetchImpl = fetch }) {
  if (since == null) return { status: "inactive", reason: "SYNC_SINCE n'est pas encore fixé dans sync/config.js" };
  if (!token) return { status: "inactive", reason: "pas de clé LISTENBRAINZ_TOKEN dans les secrets GitHub" };

  const from = Math.max(since, now - days * 86400);
  const streams = (await fetchStreams({ user: STATSFM_USER, after: from * 1000, before: now * 1000, fetchImpl }))
    .filter((s) => Date.parse(s.endTime) >= since * 1000);
  const names = await fetchNames(streams, { fetchImpl });
  const listens = streams.map((s) => toListen(s, names));
  const valid = listens.filter(Boolean);
  const existing = await fetchListens({ user: LB_USER, minTs: from - DEDUPE_WINDOW_SEC, now, fetchImpl });
  const { kept, duplicates } = dedupe(valid, existing, DEDUPE_WINDOW_SEC);
  const sent = await submitListens({ token, listens: kept, fetchImpl });
  return { status: "ok", sent, duplicates: duplicates.length, dropped: listens.length - valid.length };
}
