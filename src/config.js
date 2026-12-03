// Ton nom affiché et ton pseudo stats.fm (le profil doit rester public).
export const USER_NAME = "Sayyll";
export const STATSFM_USER = "sayyll";

export const RANGES = [
  { id: "this_week", label: "Cette semaine", phrase: "cette semaine" },
  { id: "four_weeks", label: "4 semaines", phrase: "ces 4 dernières semaines" },
  { id: "this_month", label: "Ce mois-ci", phrase: "ce mois-ci" },
  { id: "quarter", label: "3 mois", phrase: "ces 3 derniers mois" },
  { id: "half_yearly", label: "6 mois", phrase: "ces 6 derniers mois" },
  { id: "this_year", label: "Cette année", phrase: "cette année" },
  { id: "all_time", label: "Depuis toujours", phrase: "depuis toujours" },
  { id: "custom", label: "Dates choisies…" }, // deux cases de date ; la phrase vient des jours choisis
];

export const DEFAULT_RANGE = "four_weeks";

// Plateformes (lettres du fichier des écoutes, voir sync/platforms.js).
export const PLATFORMS = [
  { id: "all", label: "Toutes les plateformes" },
  { id: "s", label: "Spotify" },
  { id: "a", label: "Apple Music" },
  { id: "y", label: "YouTube Music" },
  { id: "v", label: "YouTube" }, // à part : jamais compté dans « Toutes les plateformes »
];

export const DEFAULT_PLATFORM = "all";
