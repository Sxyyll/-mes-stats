// Usage : node sync/export-ytm.js data/youtube-music.json
// Fige l'historique YouTube Music (lu dans ListenBrainz) dans un fichier du projet. À ne lancer qu'une fois.
import { writeFileSync } from "node:fs";
import { LB_USER } from "./config.js";
import { fetchListens } from "./lb.js";
import { ytmFromListens } from "./ytm.js";

const out = process.argv[2];
if (!out) {
  console.error("Usage : node sync/export-ytm.js data/youtube-music.json");
  process.exit(1);
}
// L'historique YouTube Music commence le 28/12/2023.
const listens = ytmFromListens(await fetchListens({ user: LB_USER, minTs: Date.parse("2023-12-01") / 1000 }));
writeFileSync(out, `{"listens":[\n${listens.map((l) => JSON.stringify(l)).join(",\n")}\n]}\n`);
const day = (s) => new Date(s * 1000).toISOString().slice(0, 10);
console.log(`écoutes YouTube Music : ${listens.length} (${day(listens[0][0])} → ${day(listens.at(-1)[0])})`);
