# Choisir ses dates sur un calendrier

Demandé par Sayyll le 2026-12-03 : « Fait en sorte que je puisse choisir à partir d'un calendrier les dates
pour les classements » ; « les écoutes pendant cette période » ; « garde les autres choix comme avant ».
Calendrier : celui du téléphone (choix 1).

## Pourquoi

Voir ses écoutes d'une période passée précise (un début et une fin), pas seulement les périodes qui
finissent aujourd'hui.

## Ce qui change pour Sayyll

- Le menu « Période » garde ses 7 choix et en gagne un dernier : **« Dates choisies… »**.
- Ce choix fait apparaître, sous les menus, deux cases de date « Du » et « Au » (`<input type="date">`) :
  toucher une case ouvre le calendrier du téléphone.
  - Au premier choix : les 4 dernières semaines (aujourd'hui − 27 jours → aujourd'hui).
  - Bornes : jour de la première écoute → aujourd'hui (`min` / `max`) ; « Du » ne peut pas dépasser
    « Au » (si on le fait quand même, l'autre date suit). Une case vidée garde l'ancienne date.
  - Les deux jours sont compris en entier, en heure du téléphone (du minuit de « Du » au minuit
    qui suit « Au »).
  - Sur téléphone, « Du » et « Au » se partagent une ligne.
- Toute la page suit ces dates : chiffres, top genres, top titres / artistes / albums, horloge, et le
  « sur la période » des fiches. Les sous-titres disent « du 1ᵉʳ mars au 15 avril 2025 »
  (l'année du début seulement si elle diffère : « du 28 décembre 2024 au 3 janvier 2025 »).
- « Dernières écoutes » s'arrête à la date de fin (pour les autres périodes, rien ne change : elles
  finissent aujourd'hui).
- Fonctionne avec le menu des plateformes (YouTube compris).
- Les dates choisies ne sont pas gardées en rechargeant la page (le site ouvre sur « 4 semaines »).

## Approches

1. **Calendrier du téléphone** (choisie) : deux cases de date natives ; rapide à faire, fiable,
   accessible ; apparence Apple.
2. Calendrier dessiné aux couleurs du site (début puis fin, période en menthe) : plus joli et identique
   partout, mais beaucoup plus de code et de risques au toucher.

## Comment

- Une période est soit un identifiant (`"four_weeks"`…), soit `{ from: "AAAA-MM-JJ", to: "AAAA-MM-JJ" }`.
  `rangeBounds(range, now)` → `{ from, to }` en secondes (`to` = `null` : jusqu'à maintenant) remplace
  `rangeStart` ; `top`, `clock`, `genres`, `recent` et `detail` prennent aussi la fin.
- `RANGES` gagne `{ id: "custom", label: "Dates choisies…" }` ; la phrase vient des dates.
- Aucun changement du fichier des écoutes.

## Laissé au constructeur

Nom des composants, mise en forme exacte des cases (même style que les menus), découpage en tâches.
