// Réglages des scripts (fichier des écoutes, pont stats.fm → ListenBrainz).
// Pseudo stats.fm (le profil doit rester public) : même réglage que le site.
export { STATSFM_USER } from "../src/config.js";

// Pseudo ListenBrainz (seulement pour le pont et l'historique YouTube Music).
export const LB_USER = "Sayyll";

// Coupure entre le fichier d'historique et le robot (secondes UTC) :
// le fichier contient les écoutes terminées avant, le robot copie celles d'après.
// Tant que c'est null, le robot ne fait rien.
export const SYNC_SINCE = 1796250780; // 2026-12-02 22:33 UTC : fichier statsfm-historique.log (273 753 écoutes)

// Une écoute est un doublon si ListenBrainz a le même titre du même artiste à 10 minutes près.
export const DEDUPE_WINDOW_SEC = 600;

// Le robot revérifie les 30 derniers jours à chaque passage.
export const LOOKBACK_DAYS = 30;

// Adresse du site en ligne (le robot y relit les classements des fans de la veille).
export const SITE_URL = "https://sxyyll.github.io/-mes-stats/";
