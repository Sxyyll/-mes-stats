// Usage : node sync/build-data.js public/data/listens.json
// Fabrique le fichier de toutes les écoutes lu par le site (lancé à chaque mise en ligne).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { STATSFM_USER } from "./config.js";
import { fetchStreams, fetchCatalog } from "./statsfm.js";
import { buildDataset } from "./dataset.js";

const out = process.argv[2];
if (!out) {
  console.error("Usage : node sync/build-data.js public/data/listens.json");
  process.exit(1);
}

const cutoff = Math.floor(Date.now() / 60000) * 60;
const streams = await fetchStreams({ user: STATSFM_USER, before: cutoff * 1000 });
const catalog = await fetchCatalog(streams);
const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8")).listens;
const { data, report } = buildDataset({ streams, catalog, ytm: read("youtube-music.json"), youtube: read("youtube.json"), cutoff });
const text = JSON.stringify(data);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, text);
const mb = (n) => `${(n / 1e6).toFixed(1)} Mo`;
console.log(`écoutes : ${report.listens} (YouTube Music déjà dans stats.fm : ${report.ytmDuplicates}, sans artiste : ${report.dropped})`);
const { s: sp, a: am, y: yt, v: vid } = report.platforms;
console.log(`Spotify ${sp} · Apple Music ${am} · YouTube Music ${yt} · YouTube ${vid} (à part)`);
console.log(`titres ${data.tracks.length} · artistes ${data.artists.length} · albums ${data.albums.length} (${Math.round((report.datedAlbums / Math.max(1, data.albums.length)) * 100)} % avec année de sortie)`);
console.log(`fichier : ${mb(text.length)} (${mb(gzipSync(text).length)} compressé) · coupure ${new Date(cutoff * 1000).toISOString()}`);
