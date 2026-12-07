// Usage : STATSFM_TOKEN=… node sync/build-fans.js public/data/fans.json
// Places de Sayyll dans les classements des fans stats.fm (lancé à chaque mise en ligne, voir sync/fans.js).
// Sans clé ou avec une clé refusée, garde les places en ligne ; ne fait jamais échouer la mise en ligne.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { runFans } from "./fans.js";

const out = process.argv[2];
if (!out) {
  console.error("Usage : node sync/build-fans.js public/data/fans.json");
  process.exit(1);
}

const file = await runFans({ token: process.env.STATSFM_TOKEN });
if (file) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(file));
}
