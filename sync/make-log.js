// Usage : node sync/make-log.js sortie.log
// Fabrique le fichier d'historique stats.fm à importer dans ListenBrainz (Audioscrobbler/Rockbox).
import { writeFileSync } from "node:fs";
import { buildHistory } from "./history.js";

const out = process.argv[2];
if (!out) {
  console.error("Usage : node sync/make-log.js sortie.log");
  process.exit(1);
}

const until = Math.floor(Date.now() / 60000) * 60;
const day = (s) => new Date(s * 1000).toISOString().slice(0, 16).replace("T", " ");
const res = await buildHistory({ until });
writeFileSync(out, res.text);
console.log(`écoutes gardées : ${res.kept}`);
console.log(`déjà dans ListenBrainz (écartées) : ${res.duplicates}`);
console.log(`sans artiste connu (écartées) : ${res.dropped}`);
if (res.kept) console.log(`période : ${day(res.first)} → ${day(res.last)} (UTC)`);
console.log(`\nÀ mettre dans sync/config.js : export const SYNC_SINCE = ${until}; // ${day(until)} UTC`);
