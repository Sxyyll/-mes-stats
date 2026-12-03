# Filtre par plateforme — design

Approuvé par Sayyll le 2026-12-03 (« Vasi »). Taille : petite fonctionnalité.

## Pourquoi
Sayyll écoute (ou a écouté) sur trois plateformes : Spotify, Apple Music et YouTube Music, parfois en même temps (été 2025 : Spotify et Apple Music en parallèle). Il veut pouvoir regarder ses stats d'**une seule plateforme**, avec un filtre qui change toute la page, comme la période.

## Objectifs
- Un menu « plateforme » à côté du menu de période : **Toutes les plateformes / Spotify / Apple Music / YouTube Music**.
- Le choix change **toute la page** : chiffres du haut, top genres, top titres / artistes / albums, horloge, écoutes récentes, recherche et fiches.

## Non-objectifs
- Pas de combinaison de plateformes (par exemple « Spotify + Apple Music ») : une seule à la fois, ou toutes.
- Pas de répartition par plateforme dans les fiches, pas de logo de plateforme sur chaque écoute.
- Pas de distinction iPhone / ordinateur pour Apple Music (stats.fm ne la donne pas).
- Le choix n'est pas retenu d'une visite à l'autre (comme la période).

## Anti-objectifs
- Une écoute rangée sur la mauvaise plateforme.
- Alourdir sensiblement le fichier des écoutes ou ralentir la page.
- Abîmer la page actuelle (périodes, recherche, fiches).

## Approches
1. **Menu déroulant à côté de la période** — choisi par Sayyll : même geste que la période, peu de place sur téléphone, une plateforme à la fois.
2. Trois boutons à allumer / éteindre : permet de combiner, mais ajoute une ligne en haut et plus de gestes.

Côté données, une seule façon sensée : enregistrer la plateforme de chaque écoute dans le fichier des écoutes au moment de le fabriquer, puis filtrer dans le navigateur. (Refaire la détection dans le navigateur demanderait de garder dans le fichier des informations stats.fm qui ne servent qu'à ça.)

## Comment on reconnaît la plateforme (constaté le 2026-12-03)
stats.fm ne donne pas la plateforme d'une écoute, mais chaque écoute porte un `importId` : son fichier d'import, ou la synchro automatique.
- `-1` = synchro Spotify (heures au millième de seconde, comme l'API Spotify) ; `-2` = synchro Apple Music (commence le 09/08/2026, le lendemain de la fin de l'import Apple).
- Imports : Apple Music range plusieurs titres à la même minute (77 % des écoutes de l'import Apple partagent leur minute avec une autre), Spotify presque jamais (0 à 6 %).
- Résultat : Spotify ≈ 201 000 écoutes (07/2018 → 05/2026), Apple Music ≈ 73 000 (10/2023 → aujourd'hui), YouTube Music 31 411 (12/2023 → 11/2026, fichier `data/youtube-music.json`).

## Mes choix (Sayyll peut les corriger)
- Le site s'ouvre toujours sur « Toutes les plateformes ».
- Si une plateforme n'a aucune écoute sur la période (YouTube Music cette semaine), chaque section affiche son message habituel « aucune écoute ».
- La recherche ne trouve que ce qui a été écouté sur la plateforme choisie ; la fiche compte seulement ces écoutes et le dit (« 1 234 écoutes sur Spotify depuis toujours »).
- Les 83 écoutes YouTube Music écartées car déjà dans stats.fm restent comptées sur la plateforme stats.fm.
- « Dernière écoute prise en compte le … » en bas de la page reste la dernière écoute toutes plateformes confondues.

## Pour le constructeur
- Fichier des écoutes en **v2** : comme la v1, plus `p`, une chaîne d'un caractère par écoute (dans l'ordre de `t` / `k`) : `s` Spotify, `a` Apple Music, `y` YouTube Music. Le site sait encore lire la v1 (toutes les écoutes « inconnues », seul « Toutes » les montre) le temps d'une mise en ligne.
- Classement fait par `sync/dataset.js` : `-1` → Spotify, `-2` → Apple Music ; autre `importId` → Apple Music si plus de 30 % de ses écoutes partagent leur heure de fin exacte avec une autre écoute du même import, sinon Spotify. `build-data.js` affiche le nombre d'écoutes par plateforme (visible dans le journal de la mise en ligne de la nuit).
- Écoutes ajoutées en direct par le site (`addLive`) : même règle (en pratique `-2` → Apple Music, `-1` → Spotify ; un autre `importId` → Spotify si son heure a des secondes, sinon Apple Music).
- Toutes les fonctions de calcul (`top`, `clock`, `genres`, `recent`, `search`, `detail`) lisent `ds.at` / `ds.track` : le plus simple est une **vue filtrée** du jeu de données par plateforme (mêmes titres / artistes / albums, seulement les écoutes de la plateforme), calculée une fois et gardée ; la recherche garde son index par vue.
- Objectif : changer de plateforme pas plus lent que changer de période (≈ 0,2 s sur « depuis toujours »). Fichier : quelques dizaines de Ko compressés en plus au maximum.
- Composants React sans bibliothèque, dans le style actuel ; le menu a le même look que celui de la période, `aria-label="Plateforme"`.
