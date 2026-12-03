# Mes stats — contexte du projet

Site perso façon **stats.fm** pour **Sayyll** (ListenBrainz : `Sayyll`, GitHub : `Sxyyll`), qui ajoute les écoutes **YouTube Music** (absentes de stats.fm) à Spotify et Apple Music. L'utilisateur écrit en français, n'est pas développeur : expliquer simplement, en français.

## Comment ça marche
- Le site **calcule lui-même** ses classements dans le navigateur (plus de ListenBrainz depuis le 2026-12-02 : il n'avait calculé aucun classement). Aucun serveur, aucune base.
- Données : `public/data/listens.json` (toutes les écoutes, une par une, format compact v2 : avec la plateforme de chaque écoute), refait à chaque mise en ligne par `sync/build-data.js` depuis **stats.fm** (profil public `sayyll` : Spotify + Apple Music iPhone/ordi), `data/youtube-music.json` (historique YouTube Music, 31 418 écoutes, extrait de ListenBrainz puis complété par les nouveaux exports Google Takeout) et `data/youtube.json` (musique regardée dans l'application YouTube, 2 263 écoutes, plateforme **à part**). À l'ouverture, le site ajoute les écoutes stats.fm terminées après la coupure du fichier (API publique, CORS ok).
- Déploiement : `.github/workflows/deploy.yml` (push sur `main` + chaque nuit à 4h17 UTC : tests, fichier des écoutes, build, GitHub Pages ; job `keepalive` contre la pause des 60 jours). Vérifier avec `gh run list -R Sxyyll/-mes-stats --limit 1`.
- ListenBrainz n'est plus qu'une sauvegarde facultative : robot `sync.yml` lancé à la main seulement.

## Commandes
```bash
npm install
npm run data       # public/data/listens.json (NODE_USE_ENV_PROXY=1 dans le conteneur Claude) — nécessaire pour npm run dev
npm run dev        # vraies données
npm run dev:mock   # données d'exemple hors ligne (VITE_MOCK remplace fetch, cf. src/api/mockFetch.js)
npm test           # vitest (166 tests)
npm run build
# Nouvel export Google Takeout (YouTube Music) : n'ajoute que les écoutes après la dernière de data/youtube-music.json
python3 tools/ytm_to_scrobblerlog.py watch-history.json sortie.log
node sync/add-ytm.js sortie.log
# … et la musique regardée dans l'application YouTube (après npm run data) :
node sync/add-youtube.js watch-history.json
# Sauvegarde ListenBrainz (facultatif) :
node sync/make-log.js sortie.log   # historique stats.fm → .log
LISTENBRAINZ_TOKEN=… node sync/run.js   # un passage du robot
```

## Code
- `src/config.js` : `USER_NAME`, `STATSFM_USER`, périodes (`this_week`, `four_weeks` = 28 derniers jours comme stats.fm et période par défaut, `this_month`, `quarter`, `half_yearly`, `this_year`, `all_time`) avec libellé et `phrase`, plus `custom` « Dates choisies… » (sans phrase : `periodPhrase`) ; `PLATFORMS` (`all`, `s` Spotify, `a` Apple Music, `y` YouTube Music, `v` YouTube : à part, jamais dans `all`), `DEFAULT_PLATFORM = "all"`.
- `src/data/dataset.js` : `decode` (fichier v2 → tableaux `at`/`track`/`platform` triés + index des ids stats.fm ; un fichier v1 se lit encore, plateformes inconnues), `addLive` (écoutes stats.fm après la coupure, avec leur plateforme), `platformView(ds, platform)` (mêmes titres / artistes / albums, seulement les écoutes d'une plateforme ; `all` = toutes sauf `v` ; calculée une fois ; `whole` = jeu complet, pour la date du bas de page), `loadDataset`, `getDataset` (un seul chargement partagé, réessayable ; erreur `kind:"network"`).
- `src/data/stats.js` : `rangeStart` (périodes en heure locale, semaine depuis lundi), `rangeBounds(range)` → `{ from, to }` (une période = un identifiant ou des jours choisis `{ from, to }` « AAAA-MM-JJ », compris en entier ; `to` exclu, `null` = maintenant), `top` (recordings / artists / release-groups, 100 premiers, `total` = nombre distinct, titres « Unknown track name » exclus du top titres, `firstListen` pour le calendrier), `clock` (heure locale de chaque écoute), `genres` (top 20, une fois par écoute et par genre), `recent` (jusqu'à `to`) ; tous prennent `from, to`.
- `src/data/search.js` : `normalize` (sans majuscules ni accents, syllabes coréennes entières), `search(ds, query, 5)` (titres / artistes / albums, ceux qui commencent par le texte puis les plus écoutés ; index calculé une fois par jeu de données), `detail(ds, kind, id, from, now, to)` (total, sur la période, première / dernière écoute, écoutes par mois, 10 dernières).
- `src/api/stats.js` : `fetchTop(entity, range)` (éléments avec `kind` + `id`), `fetchClock`, `fetchGenres`, `fetchRecent({ range })`, `fetchSearch(query)`, `fetchDetail(kind, id, range)` ; `range` = identifiant ou jours choisis ; toutes acceptent `{ platform }` en option (`all` par défaut).
- `src/hooks/useStat.js` : chargement par section, annulation des réponses périmées, `retry()` par section.
- `src/components/` : `StatTiles`, `Section`/`SectionBody`, `Carousel` (‹ › + grille ; artistes : photo stats.fm, sinon pochette de leur meilleur album), `GenreChips`, `ListeningClock` (rosace SVG), `RecentList`, `Cover` (initiales si pas d'image), `StatusMessage` (`empty` / `error`), `SearchBox` (loupe, modèle combobox ; cacher le clavier du téléphone laisse les résultats ouverts, toucher ailleurs les ferme ; refait la recherche si la plateforme change), `DateRange` (cases « Du » / « Au » `type="date"` : calendrier du téléphone ; une date qui dépasse l'autre l'emmène, case vidée ignorée), `DetailPanel` (fiche en boîte de dialogue, « … écoutes sur Spotify depuis toujours » si une plateforme est choisie, rendue hors de `.page` ; la page devient `inert` tant qu'elle est ouverte ; `App` ajoute une étape d'historique pour que le bouton retour la ferme), `MonthBars`. Les cartes des tops sont des boutons qui ouvrent la fiche.
- Style dans `src/styles.css` : fond `#1e1f23`, menthe `#3ee4a1`, Sora + Inter.
- `sync/` (Node 22, sans dépendance) : `statsfm.js` (API stats.fm non officielle, `/users/{id}/streams` + `/albums|artists/list`, aussi utilisé par le site), `platforms.js` (`importPlatforms`, `platformOf` : Spotify ou Apple Music d'après l'`importId`, aussi utilisé par le site), `dataset.js` (`buildDataset` : fichier v2, `p` = une lettre `s`/`a`/`y`/`v` par écoute, doublons YouTube Music/stats.fm écartés ; YouTube Music et vidéos YouTube rattachées au titre de même nom et 1er artiste) + `build-data.js` (affiche le nombre d'écoutes par plateforme), `ytm.js` (`appendNewer`, `ytmFileText`) + `export-ytm.js` (extraction unique de `data/youtube-music.json` depuis ListenBrainz) + `add-ytm.js` (ajout des écoutes d'un nouvel export Takeout, lu par `fromScrobblerLog` de `scrobblerlog.js`), `youtube.js` (`catalogOf` : artistes écoutés ≥ 10 fois et leurs titres ; `youtubeListens` : tri des vidéos de l'application YouTube ; `appendYoutube`) + `add-youtube.js`. Sauvegarde ListenBrainz : `lb.js`, `listens.js` (`toListen`, `dedupe` : même titre + 1er artiste, ±10 min, un pour un), `scrobblerlog.js`, `history.js` + `make-log.js`, `sync.js` + `run.js`, `config.js` (`SYNC_SINCE`, `LB_USER`, 30 jours).
- Méthode suivie : TDD (test qui échoue d'abord), commits petits.

## Décisions prises avec l'utilisateur
- Approche « site en ligne » (pas de page Claude, pas d'import manuel répété) : d'abord branché sur ListenBrainz, remplacé ensuite par le classement maison.
- Site indépendant, **à intégrer plus tard au site aespa** (React + Motion + GSAP, React Bits) : composants en React sans bibliothèque d'UI pour pouvoir les copier.
- Mise en page calquée sur stats.fm (capture fournie) : une seule page, pas d'onglets.
- Classements par nombre d'écoutes. **Pas de minutes / heures** : l'historique YouTube Music n'a pas de durées.
- Photos d'artistes : celles de stats.fm ; à défaut, pochette de leur album le mieux classé sur la période.
- Filtre par plateforme (design `docs/2026-12-03-plateformes-design.md`) : un menu à côté de la période (Toutes / Spotify / Apple Music / YouTube Music) qui change toute la page ; une plateforme à la fois ; ouvre sur « Toutes » ; sur téléphone, loupe et menus prennent chacun toute la largeur.
- **YouTube à part** (design `docs/2026-12-03-youtube-design.md`) : la musique regardée dans l'application YouTube (clips MV, fancams avec chanson, passages en émission, chansons « Topic ») est une 5ᵉ plateforme « YouTube », totalement séparée : jamais comptée dans « Toutes les plateformes », visible seulement quand on la choisit. Pas comptés : shorts, coulisses, interviews, challenges, vlogs, reprises, vidéos quittées en moins de 30 s, chaîne **Fancam Bot** (demandé). Liste relue par Sayyll le 2026-12-03 (page de relecture).
- **Dates choisies** (design `docs/2026-12-03-dates-design.md`) : 8ᵉ choix du menu Période, deux cases de date (calendrier du téléphone, choix 1 plutôt qu'un calendrier dessiné), de la première écoute à aujourd'hui, au départ les 4 dernières semaines ; toute la page suit (sous-titres « du 1er mars au 15 avril 2025 », écoutes récentes jusqu'à la fin, fiches) ; les autres périodes inchangées ; non gardé au rechargement.
- Recherche (design `docs/2026-12-03-recherche-design.md`) : loupe en haut + fiche par-dessus la page (nombre d'écoutes, première / dernière, barres par mois, 10 dernières) ; cartes des tops cliquables ; doublons non fusionnés.
- Apple Music (seul service écouté maintenant, iPhone + ordi) : d'abord **pont stats.fm → ListenBrainz** (historique `.log` importé une fois + robot horaire).
- Puis **classement maison** (approche D, design `docs/2026-12-02-classement-maison-design.md`) : le site calcule tout depuis stats.fm + l'historique YouTube Music ; ListenBrainz n'est plus lu, le robot ne tourne plus tout seul.

## À savoir
- Vidéos YouTube (export du 2026-12-03) : 2 263 écoutes (26/12/2022 → 30/11/2026) : 1 105 fancams, 547 clips, 493 émissions, 118 Topic ; aespa 1 051. Artiste reconnu = écouté ≥ 10 fois (nom latin, dans l'ordre du titre) ou alias coréen (`ALIASES` + alias appris des titres). Fichier des écoutes : +~0,1 Mo compressé.
- Fichier des écoutes au 2026-12-02 : 305 166 écoutes (28/07/2018 → aujourd'hui), 16 045 titres, 5 855 artistes, 5 988 albums ; 4,6 Mo (1,4 Mo compressé). 83 écoutes YouTube Music écartées car déjà dans stats.fm (même titre + artiste à ±10 min), 94 écoutes stats.fm sans artiste écartées.
- Plateformes (constaté le 2026-12-03) : stats.fm ne donne pas la plateforme ; `importId` -1 = synchro Spotify, -2 = synchro Apple Music (depuis le 09/08/2026), imports Apple reconnus à leurs titres rangés à la même minute (77 % contre 0 à 6 % pour Spotify, seuil 30 %). Résultat : Spotify 201 083 (07/2018 → 05/2026), Apple Music 72 867 (10/2023 → aujourd'hui), YouTube Music 31 328. Le fichier compressé a pris ~20 Ko.
- stats.fm : horaires Apple Music approximatifs (plusieurs titres à la même minute) ; début d'écoute = `endTime − playedMs`. ~9 300 écoutes (06/2025 → 12/2025) ont pour titre « Unknown track name » (titres que stats.fm ne connaît plus) : comptées pour artistes / albums / genres / horloge, pas dans le top titres. API non officielle : si elle change ou si le profil devient privé, la mise en ligne de la nuit échoue (mail de GitHub) et le site garde la veille.
- Historique YouTube Music d'origine : `tools/ytm_to_scrobblerlog.py watch-history.json sortie.log` (Google Takeout → Audioscrobbler ; garde seulement YouTube Music, nettoie « - Topic », retire les titres passés en moins de 30 s). Importé dans ListenBrainz le 2026-12-02 (31 411 écoutes, 28/12/2023 → 10/11/2026), puis figé dans `data/youtube-music.json`. Export du 2026-12-03 : seulement 7 nouvelles écoutes YouTube Music (01/12/2026) ; le reste depuis le 10/11 est de l'application YouTube (vidéos), non retenu. Un nouvel export ne réécrit pas le passé (il diffère un peu : ~450 écoutes aux artistes nommés autrement, quelques écoutes en plus ou en moins), il n'ajoute que la suite. Ces ajouts ne sont pas envoyés à ListenBrainz.
- Sauvegarde ListenBrainz : `statsfm-historique.log` importé le 2026-12-02 (273 753 écoutes) ; `SYNC_SINCE = 1796250780` (2026-12-02 22:33 UTC) : avant = fichier, après = robot. Ne **pas** importer en plus les exports Spotify / Apple (doublons). Les stats ListenBrainz peuvent mettre jusqu'à 2 semaines à apparaître.

## Petits défauts connus (laissés volontairement)
- Le fichier des écoutes (1,4 Mo compressé) est téléchargé à chaque visite (cache du navigateur) ; les nouvelles écoutes n'apparaissent qu'en rechargeant la page.
- Changer de période recalcule toutes les sections (≈ 0,2 s sur « depuis toujours »).
- Boutons ‹ › de 36 px, actifs aux deux bouts de la rangée.
- Si le fichier est injoignable, chaque section annonce son propre `role=alert`.
- Les albums de l'historique YouTube Music sont inconnus : ces écoutes ne comptent que dans les titres / artistes s'ils ne correspondent pas à un titre stats.fm.
- Albums et titres en plusieurs versions (« - EP », « (Apple Music Edition) », « - Live… ») comptés séparément, comme chez stats.fm.

## Historique des docs
`docs/` contient les designs et plans (premier site, puis restyle stats.fm).
