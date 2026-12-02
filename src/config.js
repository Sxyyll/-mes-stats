// Ton pseudo ListenBrainz : c'est la seule ligne à changer pour un autre profil.
export const LB_USER = "Sayyll";

export const API_BASE = "https://api.listenbrainz.org/1";

export const RANGES = [
  { id: "this_week", label: "Cette semaine" },
  { id: "this_month", label: "Ce mois-ci" },
  { id: "quarter", label: "3 mois" },
  { id: "half_yearly", label: "6 mois" },
  { id: "this_year", label: "Cette année" },
  { id: "all_time", label: "Depuis toujours" },
];

export const DEFAULT_RANGE = "this_month";

export const TABS = [
  { id: "recordings", label: "Titres" },
  { id: "artists", label: "Artistes" },
  { id: "release-groups", label: "Albums" },
];
