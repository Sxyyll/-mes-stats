// Réglages du pont stats.fm → ListenBrainz.
export { LB_USER } from "../src/config.js";

// Pseudo stats.fm (le profil doit rester public).
export const STATSFM_USER = "sayyll";

// Coupure entre le fichier d'historique et le robot (secondes UTC) :
// le fichier contient les écoutes terminées avant, le robot copie celles d'après.
// Tant que c'est null, le robot ne fait rien.
export const SYNC_SINCE = 1796250780; // 2026-12-02 22:33 UTC : fichier statsfm-historique.log (273 753 écoutes)

// Une écoute est un doublon si ListenBrainz a le même titre du même artiste à 10 minutes près.
export const DEDUPE_WINDOW_SEC = 600;

// Le robot revérifie les 30 derniers jours à chaque passage.
export const LOOKBACK_DAYS = 30;
