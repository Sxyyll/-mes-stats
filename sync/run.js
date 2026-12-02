// Usage : LISTENBRAINZ_TOKEN=… node sync/run.js   (SYNC_DAYS=… pour revérifier plus de jours)
// Lancé toutes les heures par .github/workflows/sync.yml.
import { SYNC_SINCE, LOOKBACK_DAYS } from "./config.js";
import { runSync } from "./sync.js";

const days = Number(process.env.SYNC_DAYS) || LOOKBACK_DAYS;
try {
  const res = await runSync({ token: process.env.LISTENBRAINZ_TOKEN, since: SYNC_SINCE, days });
  if (res.status === "inactive") {
    console.log(`Robot pas encore activé : ${res.reason}.`);
  } else {
    console.log(`Envoyées : ${res.sent} · déjà dans ListenBrainz : ${res.duplicates} · sans artiste : ${res.dropped} (${days} derniers jours)`);
  }
} catch (e) {
  console.error(`Échec : ${e.message}`);
  process.exit(1);
}
