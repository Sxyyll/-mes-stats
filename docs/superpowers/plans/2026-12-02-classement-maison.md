# Classement maison Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Le site calcule lui-même ses classements à partir d'un fichier de toutes les écoutes (stats.fm + YouTube Music), refait à chaque mise en ligne, complété en direct par les écoutes stats.fm récentes.

**Architecture:** Côté Node (`sync/`) : export unique YouTube Music → `data/youtube-music.json` ; fabrication du fichier compact `public/data/listens.json` au déploiement. Côté navigateur (`src/data/`) : décodage + ajout des écoutes récentes + calculs purs ; `src/api/stats.js` garde les quatre fonctions et leurs formes actuelles.

**Tech Stack:** Node 22, React 18, Vite 6, vitest, GitHub Actions.

**Spec:** `docs/2026-12-02-classement-maison-design.md`

## Global Constraints

- Composants visuels inchangés sauf : repli photo d'artiste dans `Carousel`, textes sans ListenBrainz (`StatusMessage`, en-tête, bas de page).
- Formes de sortie inchangées : `fetchTop(entity, range, {signal})` → `{status:"ok", lastUpdated, total, items:[{rank,name,artist,count,cover}]}` (`entity` ∈ `recordings|artists|release-groups`, 100 items max) ; `fetchClock` → `{status:"ok", hours:number[24], total}` ; `fetchGenres` → `{status:"ok", genres:[{name,count}]}` (20 max) ; `fetchRecent` → `[{at, track, artist, cover}]` (50, plus récente d'abord). Erreur de chargement du fichier → `Error` avec `kind = "network"`.
- Normaliser = minuscules + espaces fusionnés + `trim` ; anti-doublons = `dedupe` de `sync/listens.js`.
- Heure d'écoute = début (`endTime − playedMs`) ; stats.fm du fichier = `endTime < cutoff` ; écoutes en direct = `endTime ≥ cutoff`.
- Périodes (heure locale) : `this_week` lundi 0 h ; `this_month` le 1ᵉʳ 0 h ; `quarter` / `half_yearly` maintenant − 3 / 6 mois ; `this_year` 1ᵉʳ janvier 0 h ; `all_time` tout.
- Fichier compact `v:1` : `{v, cutoff, artists:[[name,image,genres[],sfId]], albums:[[name,image,artistIdx,sfId]], tracks:[[title,artistIdx[],albumIdx,sfId]], t:[premier début, puis écarts en s], k:[trackIdx]}` ; `-1` = pas d'album / pas d'artiste ; `sfId` = id stats.fm ou `0`. Écoutes triées par début.
- Tests Node du dossier `sync/` : `// @vitest-environment node` en 1ʳᵉ ligne.

## Review Focus

- Écoute à la frontière d'une période (lundi 0 h 00 local, 1ᵉʳ du mois) : comptée dans la bonne période → test Task 4.
- stats.fm injoignable à l'ouverture de la page : la page affiche quand même le fichier → test Task 5.
- Écoute en direct d'un titre / album / artiste absent du fichier : ajoutée sans casser les tables → test Task 5.
- Écoute avec plusieurs artistes : compte une fois par artiste au top artistes, une seule fois au total des écoutes → test Task 4.
- Écoute YouTube Music du même titre qu'une écoute stats.fm à quelques minutes : comptée une fois → test Task 2.

---

### Task 1: Export YouTube Music

**Files:** Create `sync/ytm.js`, `sync/export-ytm.js`, `data/youtube-music.json` ; Modify `sync/lb.js` ; Test `sync/ytm.test.js`, `sync/lb.test.js`

**Interfaces — Produces:** `fetchListens` renvoie aussi `client` (= `additional_info.original_submission_client ?? additional_info.submission_client ?? ""`). `ytmFromListens(listens) -> [[listenedAt, artist, title]]` (seulement `client === "YouTube Music (Google Takeout)"`, trié croissant). CLI `node sync/export-ytm.js data/youtube-music.json` → `{"listens":[…]}`.

- [ ] **Step 1: Tests** : `fetchListens` renvoie `client` ; `ytmFromListens` garde 2 écoutes YouTube Music sur 3 (la 3ᵉ `stats.fm`), triées.
- [ ] **Step 2:** `npx vitest run sync/ytm.test.js sync/lb.test.js` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS ; lancer l'export réel (`NODE_USE_ENV_PROXY=1`) → Expected : 31 411 écoutes, 28/12/2023 → 10/11/2026.
- [ ] **Step 5:** `git commit -m "feat(data): freeze YouTube Music history from ListenBrainz"`

### Task 2: Fabrication du fichier compact

**Files:** Create `sync/dataset.js`, `sync/build-data.js` ; Modify `sync/statsfm.js`, `package.json` (script `data`), `.gitignore` (`public/data/`) ; Test `sync/dataset.test.js`, `sync/statsfm.test.js`

**Interfaces — Consumes:** Task 1, `fetchStreams`, `dedupe`. **Produces:**
- `fetchCatalog(streams, {chunk, fetchImpl}) -> {albums: Map<id,{name,image,artists:[{id,name}]}>, artists: Map<id,{name,image,genres}>}` ; `fetchNames` en dérive (inchangé pour le robot).
- `buildDataset({ streams, catalog, ytm, cutoff }) -> object v:1` (format des Global Constraints).
- CLI `node sync/build-data.js public/data/listens.json` : cutoff = maintenant (minute), affiche nombre d'écoutes, doublons YouTube Music, taille.

- [ ] **Step 1: Tests** `buildDataset` : 2 écoutes stats.fm (dont une à 2 artistes) + 2 YouTube Music (une doublon à 3 min d'une stats.fm, une nouvelle d'un artiste connu sous une autre casse) → 3 écoutes ; l'écoute YouTube Music nouvelle pointe vers l'artiste stats.fm existant (photo, genres) et un titre sans album (`-1`) ; `t` en écarts, `k` aligné ; écoute stats.fm avec `endTime ≥ cutoff` ignorée. `fetchCatalog` garde `image`, `genres`, `artists`.
- [ ] **Step 2:** `npx vitest run sync/dataset.test.js sync/statsfm.test.js` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS ; fabrication réelle → Expected : ≈ 305 000 écoutes, ~84 doublons YouTube Music, fichier gzip < 2 Mo.
- [ ] **Step 5:** `git commit -m "feat(data): build the compact listens file"`

### Task 3: Décodage et écoutes en direct (navigateur)

**Files:** Create `src/data/dataset.js` ; Test `src/data/dataset.test.js`

**Interfaces — Produces:** `decode(json) -> Dataset` (`{cutoff, artists:[{name,image,genres}], albums:[{name,image,artist}], tracks:[{title,artists:int[],album:int}], at:Float64Array|number[], track:Int32Array|number[], sfTrack:Map, sfAlbum:Map, sfArtist:Map}`) ; `addLive(ds, streams, catalog) -> ds` (ajoute écoutes `endTime ≥ cutoff`, crée titres/albums/artistes manquants, garde l'ordre chronologique) ; `loadDataset({fetchImpl, url="./data/listens.json"}) -> Promise<Dataset>` (fichier, puis `fetchStreams({user:"sayyll", after:cutoff*1000})` + `fetchCatalog` des ids inconnus ; échec du direct ignoré ; échec du fichier → `kind:"network"`) ; mémoïsé par `getDataset()`.

- [ ] **Step 1: Tests** : `decode` d'un petit fichier → débuts absolus ; `addLive` avec titre connu + titre inconnu d'un album et artiste inconnus → 2 écoutes ajoutées, tables agrandies ; `loadDataset` avec stats.fm en échec → fichier seul ; fichier en échec → `kind: "network"`.
- [ ] **Step 2:** `npx vitest run src/data/dataset.test.js` → FAIL.
- [ ] **Step 3:** Implémenter (réutilise `sync/statsfm.js`).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(site): decode listens file and add live stats.fm listens"`

### Task 4: Calculs

**Files:** Create `src/data/stats.js` ; Test `src/data/stats.test.js`

**Interfaces — Consumes:** `Dataset`. **Produces:** `rangeStart(range, now: Date) -> number|null` (secondes ; `null` = tout) ; `top(ds, entity, from)`, `clock(ds, from)`, `genres(ds, from)`, `recent(ds, n=50)` aux formes des Global Constraints (`lastUpdated` = début de la dernière écoute ; artistes : `cover` = photo ou `null`, `artist: null` ; albums : `artist` = artiste de l'album).

- [ ] **Step 1: Tests** : `rangeStart` pour un mercredi 15 h (lundi 0 h local, 1ᵉʳ du mois, −3 mois, −6 mois, 1ᵉʳ janvier, `null`) ; écoute à lundi 0 h 00 comptée cette semaine, dimanche 23 h 59 non ; top titres trié par nombre puis nom, `total` = titres différents ; écoute à 2 artistes → +1 pour chacun au top artistes, +1 au total des écoutes ; top albums ignore `album = -1` ; genres d'une écoute dédoublonnés entre ses artistes ; horloge en heure locale ; `recent` plus récente d'abord.
- [ ] **Step 2:** `npx vitest run src/data/stats.test.js` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(site): compute rankings, totals, genres and clock"`

### Task 5: Brancher le site

**Files:** Create `src/api/stats.js` ; Modify `src/App.jsx`, `src/App.test.jsx`, `src/components/Carousel.jsx`, `src/components/StatusMessage.jsx`, `src/api/mockFetch.js`, `src/config.js` ; Delete `src/api/listenbrainz.js`, `src/api/listenbrainz.test.js` ; Test `src/api/stats.test.js`

**Interfaces — Consumes:** Tasks 3–4. **Produces:** `fetchTop`, `fetchClock`, `fetchGenres`, `fetchRecent` (mêmes signatures qu'avant) dans `src/api/stats.js`.

- [ ] **Step 1: Tests** : `stats.test.js` (dataset simulé : `fetchTop("artists","all_time")` renvoie photo ; fichier en échec → rejet `kind:"network"`) ; `App.test.jsx` mocke `./api/stats.js` ; carte artiste utilise `item.cover` avant `coverMap` ; plus aucun texte « ListenBrainz » ; lien du pseudo vers `https://stats.fm/sayyll`.
- [ ] **Step 2:** `npx vitest run src` → FAIL.
- [ ] **Step 3:** Implémenter ; `mockFetch` sert un petit fichier v:1 fabriqué depuis `fixtures.js` et une liste stats.fm vide.
- [ ] **Step 4:** `npm test` → PASS ; `npm run data && npx vite build && npx vite preview` + capture d'écran (Playwright) des périodes « Ce mois-ci » et « Depuis toujours ».
- [ ] **Step 5:** `git commit -m "feat(site): compute stats from our own listens instead of ListenBrainz"`

### Task 6: Mise en ligne quotidienne et docs

**Files:** Modify `.github/workflows/deploy.yml`, `.github/workflows/sync.yml`, `README.md`, `CLAUDE.md`

- [ ] **Step 1:** `deploy.yml` : `schedule: cron "17 4 * * *"` ; étape `node sync/build-data.js public/data/listens.json` entre les tests et `vite build`. `sync.yml` : retirer `schedule` et l'étape de réveil (garder `workflow_dispatch`).
- [ ] **Step 2:** README : d'où viennent les chiffres (fichier quotidien + écoutes du jour), plus besoin de ListenBrainz ni de la clé, profil stats.fm public obligatoire ; CLAUDE.md : nouvelles sources, modules, commandes, nombre de tests, défauts connus mis à jour (horloge corrigée).
- [ ] **Step 3:** `npm test` → PASS ; YAML valide ; `git diff --stat` cohérent.
- [ ] **Step 4:** `git commit -m "ci+docs: daily rebuild of the listens file"`
