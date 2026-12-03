// Usage : node sync/add-ytm.js sortie.log
// Ajoute à data/youtube-music.json les écoutes d'un nouvel export Google Takeout plus récentes que la dernière.
// sortie.log vient de : python3 tools/ytm_to_scrobblerlog.py watch-history.json sortie.log
import { readFileSync, writeFileSync } from "node:fs";
import { fromScrobblerLog } from "./scrobblerlog.js";
import { appendNewer, ytmFileText } from "./ytm.js";

const log = process.argv[2];
if (!log) {
  console.error("Usage : node sync/add-ytm.js sortie.log");
  process.exit(1);
}
const file = new URL("../data/youtube-music.json", import.meta.url);
const frozen = JSON.parse(readFileSync(file, "utf8")).listens;
const { listens, added } = appendNewer(frozen, fromScrobblerLog(readFileSync(log, "utf8")));
writeFileSync(file, ytmFileText(listens));
const day = (s) => new Date(s * 1000).toISOString().slice(0, 10);
console.log(`écoutes ajoutées : ${added} · historique YouTube Music : ${listens.length} (${day(listens[0][0])} → ${day(listens.at(-1)[0])})`);
