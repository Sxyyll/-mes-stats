// Usage : node sync/add-youtube.js watch-history.json   (après npm run data)
// Ajoute à data/youtube.json la musique regardée dans l'application YouTube depuis la dernière vidéo gardée.
// watch-history.json vient d'un export Google Takeout (YouTube et YouTube Music › historique).
import { readFileSync, writeFileSync } from "node:fs";
import { catalogOf, youtubeListens, appendYoutube } from "./youtube.js";
import { ytmFileText } from "./ytm.js";

const history = process.argv[2];
if (!history) {
  console.error("Usage : node sync/add-youtube.js watch-history.json");
  process.exit(1);
}
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const catalog = catalogOf(read(new URL("../public/data/listens.json", import.meta.url)));
const file = new URL("../data/youtube.json", import.meta.url);
const { listens, added } = appendYoutube(read(file).listens, youtubeListens(read(history), catalog));
writeFileSync(file, ytmFileText(listens));
const day = (s) => new Date(s * 1000).toISOString().slice(0, 10);
const span = listens.length ? ` (${day(listens[0][0])} → ${day(listens.at(-1)[0])})` : "";
console.log(`écoutes ajoutées : ${added} · YouTube : ${listens.length}${span}`);
