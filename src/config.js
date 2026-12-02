// Ton pseudo ListenBrainz : c'est la seule ligne à changer pour un autre profil.
export const LB_USER = "Sayyll";

export const API_BASE = "https://api.listenbrainz.org/1";

export const RANGES = [
  { id: "this_week", label: "Cette semaine", phrase: "cette semaine" },
  { id: "this_month", label: "Ce mois-ci", phrase: "ce mois-ci" },
  { id: "quarter", label: "3 mois", phrase: "ces 3 derniers mois" },
  { id: "half_yearly", label: "6 mois", phrase: "ces 6 derniers mois" },
  { id: "this_year", label: "Cette année", phrase: "cette année" },
  { id: "all_time", label: "Depuis toujours", phrase: "depuis toujours" },
];

export const DEFAULT_RANGE = "this_month";

export const TABS = [
  { id: "recordings", label: "Titres" },
  { id: "artists", label: "Artistes" },
  { id: "release-groups", label: "Albums" },
];
