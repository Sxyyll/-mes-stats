# Filtre par plateforme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un menu « Plateforme » (Toutes / Spotify / Apple Music / YouTube Music) à côté de la période, qui filtre toute la page.

**Architecture:** La plateforme de chaque écoute est décidée à la fabrication du fichier (`sync/platforms.js`, d'après l'`importId` stats.fm) et enregistrée dans le fichier v2 (`p`). Le site garde un tableau `ds.platform` aligné sur `ds.at` / `ds.track` et fabrique, une fois par plateforme, une **vue** du jeu de données (mêmes titres / artistes / albums, seulement les écoutes de la plateforme) que toutes les fonctions de calcul lisent sans changement.

**Tech Stack:** Node 22 sans dépendance (`sync/`), React 18 + Vite 6, vitest + Testing Library.

**Spec:** `docs/2026-12-03-plateformes-design.md`

## Global Constraints

- Lettres : `s` Spotify, `a` Apple Music, `y` YouTube Music. Fichier `v: 2`, `p` = chaîne d'une lettre par écoute, dans l'ordre de `t` / `k`.
- Classement stats.fm : `importId -1` → `s`, `-2` → `a` ; autre import → `a` si **plus de 30 %** de ses écoutes partagent leur `endTime` exact avec une autre écoute du même import, sinon `s` ; import inconnu (écoute en direct) → `s` si `endTime` a des secondes ou millisecondes non nulles, sinon `a`.
- Menu : `aria-label="Plateforme"`, options « Toutes les plateformes », « Spotify », « Apple Music », « YouTube Music » ; ouvre toujours sur « Toutes les plateformes » ; même look que le menu de période.
- Fiche filtrée : « 1 234 écoutes sur Spotify depuis toujours » ; sans filtre, inchangée.
- « Dernière écoute prise en compte le … » reste la dernière écoute toutes plateformes.
- Pas de nouvelle dépendance ; composants React sans bibliothèque d'UI.
- Changer de plateforme pas plus lent que changer de période ; fichier : quelques dizaines de Ko compressés en plus au maximum.
- Tests : `beforeEach(() => { … })` avec accolades (un `beforeEach` qui renvoie un mock bloque vitest).

## Review Focus

1. Texte dans la loupe puis changement de plateforme : les résultats doivent être ceux de la nouvelle plateforme (test, tâche 5).
2. Écoute en direct rangée avant la fin du fichier (`addLive` insère au milieu) : `ds.platform` doit rester aligné (test, tâche 3).
3. Ancien fichier v1 resté dans le cache du navigateur : pas de plantage, « Toutes » normal, vues filtrées vides (test, tâche 3).
4. Bas de page sous un filtre : date de la dernière écoute toutes plateformes (test, tâche 3).
5. Recherche filtrée : pas de résultat à 0 écoute sur la plateforme (test, tâche 3).

---

### Task 1: Reconnaître la plateforme d'une écoute stats.fm

**Files:**
- Create: `sync/platforms.js`
- Test: `sync/platforms.test.js` (`// @vitest-environment node`)

**Interfaces:**
- Produces: `importPlatforms(streams: Stream[]): Map<number, "s"|"a">` ; `platformOf(stream: Stream, imports?: Map<number, "s"|"a">): "s"|"a"` (`Stream` = objet de `fetchStreams`, avec `importId`, `endTime`).

- [ ] **Step 1: Write the failing tests**
  - `"live syncs: -1 is Spotify, -2 is Apple Music"` : `importPlatforms` sur des écoutes `-1` et `-2` → `get(-1) === "s"`, `get(-2) === "a"` ; `platformOf({importId:-2, endTime:"…:16:05.109Z"})` → `"a"`.
  - `"an import where many listens share the same minute is Apple Music"` : import 7 avec 4 écoutes dont 2 au même `endTime` (50 %) → `"a"` ; import 8 avec 4 écoutes à des minutes différentes → `"s"` ; import 9 avec 10 écoutes dont 3 au même `endTime` (30 %, pas plus) → `"s"`.
  - `"an unknown import falls back on the seconds of its time"` : `platformOf({importId: 99, endTime: "2026-12-03T08:16:05.109Z"})` → `"s"` ; `"2026-12-03T08:16:00.000Z"` → `"a"` ; avec `imports` contenant `99 → "a"`, la Map gagne.
- [ ] **Step 2:** `npx vitest run sync/platforms.test.js` → FAIL (module introuvable).
- [ ] **Step 3: Implement** les deux fonctions dans `sync/platforms.js` (en-tête : comment on reconnaît, chiffres du 2026-12-03 : import Apple 77 % de minutes partagées, Spotify 0 à 6 %).
- [ ] **Step 4:** même commande → PASS.
- [ ] **Step 5: Commit** `feat(sync): tell Spotify and Apple Music listens apart`.

### Task 2: Fichier des écoutes v2 avec la plateforme

**Files:**
- Modify: `sync/dataset.js` (`buildDataset`, commentaire du format), `sync/build-data.js` (affichage)
- Test: `sync/dataset.test.js`

**Interfaces:**
- Consumes: `importPlatforms`, `platformOf` (tâche 1).
- Produces: `buildDataset(...)` → `data.v === 2`, `data.p` (chaîne, `p.length === k.length`), `report.platforms = { s, a, y }` (nombres).

- [ ] **Step 1: Write the failing tests** — dans `sync/dataset.test.js`, donner `importId` aux écoutes (`s1`, `s2` : `-1` ; `late`, `noartist` : `-2`) ; mettre à jour le premier test : `data.v` = 2, `report` = `{ listens: 3, ytmDuplicates: 1, dropped: 1, platforms: { s: 2, a: 0, y: 1 } }`, `data.p` = `"yss"` (Savage, Drama, Girls). Nouveau test `"each listen keeps its platform after sorting"` : une écoute Apple (`-2`) plus ancienne que les Spotify → sa lettre `a` arrive en premier dans `p`.
- [ ] **Step 2:** `npx vitest run sync/dataset.test.js` → FAIL (`v` vaut 1, `p` absent).
- [ ] **Step 3: Implement** — `listens` devient `[début, titre, lettre]` ; `importPlatforms(streams)` calculé une fois ; écoutes YouTube Music → `y` ; `p = listens.map(l => l[2]).join("")` après le tri ; `report.platforms`. `build-data.js` affiche `Spotify … · Apple Music … · YouTube Music …`.
- [ ] **Step 4:** `npx vitest run sync` → PASS.
- [ ] **Step 5: Commit** `feat(sync): store each listen's platform in the listens file`.

### Task 3: Le site lit la plateforme et fabrique une vue par plateforme

**Files:**
- Modify: `src/data/dataset.js` (`decode`, `addLive`, nouveau `platformView`), `src/data/stats.js` (`top` : `lastUpdated`), `src/data/search.js` (index : écarter les comptes à 0), `src/api/mockFetch.js` (v2 + `p`)
- Test: `src/data/dataset.test.js`, `src/data/stats.test.js`, `src/data/search.test.js`, `src/api/mockFetch.test.js`

**Interfaces:**
- Consumes: `platformOf` (tâche 1), fichier v2 (tâche 2).
- Produces: `ds.platform: string[]` (aligné sur `ds.at`) ; `platformView(ds, platform: "all"|"s"|"a"|"y")` → `ds` lui-même pour `"all"`, sinon `{ ...ds, at, track, platform, whole: ds }` gardé en cache (recalculé si `ds.at.length` change) ; `top(...).lastUpdated` = dernière écoute de `ds.whole || ds`.

- [ ] **Step 1: Write the failing tests**
  - `dataset.test.js` : `"decode keeps the platform of each listen"` (fichier v2 `p: "as"` → `ds.platform` = `["a","s"]`) ; `"an old v1 file still loads, platforms unknown"` (pas de `p` → `platformView(ds,"all")` a 2 écoutes, `platformView(ds,"s").at` vide) ; `"addLive keeps platforms in step with listens"` (reprendre le test `addLive` existant avec `importId: -2` / `-1` → `ds.platform` = `["s","a","s","a"]` pour l'ordre `[1, 0, 0, 2]` si le fichier est `p: "as"`… écrire les valeurs exactes d'après les débuts) ; `"platformView keeps only one platform's listens and is computed once"` (même objet au 2e appel ; `top(view,"artists",null).items[0].count` = écoutes de la plateforme).
  - `stats.test.js` : `"the last listen date ignores the platform filter"` (`top(platformView(ds,"y"),…).lastUpdated` = dernière écoute de `ds`).
  - `search.test.js` : `"a filtered search lists only what was played on that platform"` (un titre écouté seulement sur Spotify n'apparaît pas dans `search(platformView(ds,"a"), …)` ; les comptes sont ceux de la plateforme).
  - `mockFetch.test.js` : `mockDataset(now).v` = 2, `p.length` = `k.length`, les trois lettres présentes.
- [ ] **Step 2:** `npx vitest run src/data src/api/mockFetch.test.js` → FAIL.
- [ ] **Step 3: Implement** — `decode` : `ds.platform = Array.from(json.p ?? "")` complété par `""` si absent ; `addLive` : `ds.platform.splice(i, 0, platformOf(s))` ; `platformView` avec `WeakMap` ; `top` : `const all = ds.whole || ds` ; index de recherche : ne garder que `count > 0` ; mock : lettre au hasard (graine existante), `s` 60 %, `a` 25 %, `y` 15 %.
- [ ] **Step 4:** `npm test` → PASS (tout).
- [ ] **Step 5: Commit** `feat(site): one view of the listens per platform`.

### Task 4: Les fonctions de l'API acceptent une plateforme

**Files:**
- Modify: `src/api/stats.js`
- Test: `src/api/stats.test.js`

**Interfaces:**
- Consumes: `platformView` (tâche 3).
- Produces: `fetchTop(entity, range, { now, platform })`, `fetchClock(range, { now, platform })`, `fetchGenres(range, { now, platform })`, `fetchRecent({ platform })`, `fetchSearch(query, { platform })`, `fetchDetail(kind, id, range, { now, platform })` — `platform` par défaut `"all"`.

- [ ] **Step 1: Write the failing test** `"every section can be limited to one platform"` : fichier du test passé en v2 avec `p: "sya"` ; `fetchClock("all_time", { platform: "s" })` → `total` 1 ; `fetchTop("artists","all_time",{platform:"y"}).items` → WINTER seul ; `fetchSearch("whip", { platform: "a" }).tracks[0].count` → 1 ; `fetchDetail("artist", 0, "all_time", { platform: "s" }).total` → 1 ; `fetchRecent({ platform: "y" })[0].track` → `"Spark"`.
- [ ] **Step 2:** `npx vitest run src/api/stats.test.js` → FAIL.
- [ ] **Step 3: Implement** — chaque fonction lit `platformView(await getDataset(), platform)`.
- [ ] **Step 4:** même commande → PASS.
- [ ] **Step 5: Commit** `feat(site): sections can ask for one platform`.

### Task 5: Le menu « Plateforme » sur la page

**Files:**
- Modify: `src/config.js` (`PLATFORMS`, `DEFAULT_PLATFORM`), `src/App.jsx`, `src/components/SearchBox.jsx`, `src/components/DetailPanel.jsx`, `src/styles.css` (si le 2e menu déborde sur téléphone), `README.md`, `CLAUDE.md`
- Test: `src/App.test.jsx`, `src/components/SearchBox.test.jsx`, `src/components/DetailPanel.test.jsx`

**Interfaces:**
- Consumes: options `{ platform }` de la tâche 4.
- Produces: `PLATFORMS = [{ id: "all", label: "Toutes les plateformes" }, { id: "s", label: "Spotify" }, { id: "a", label: "Apple Music" }, { id: "y", label: "YouTube Music" }]`, `DEFAULT_PLATFORM = "all"` ; `SearchBox({ onOpen, platform })` ; `DetailPanel({ …, platform, platformName })` (`platformName` = `null` pour « Toutes »).

- [ ] **Step 1: Write the failing tests**
  - `App.test.jsx` : `"the platform menu reloads every section for that platform"` — combobox `Plateforme` vaut `all` au départ ; choisir `s` → `fetchTop`, `fetchClock`, `fetchGenres`, `fetchRecent` rappelés avec `platform: "s"` dans leurs options ; ouvrir une fiche → `fetchDetail` reçoit `platform: "s"`.
  - `SearchBox.test.jsx` : `"searches on the chosen platform and searches again when it changes"` — `render(<SearchBox platform="s" …/>)`, taper « ae » → `fetchSearch` appelé avec `("ae", { platform: "s" })` ; `rerender` avec `platform="a"` → nouvel appel `("ae", { platform: "a" })` et les options affichées sont celles de ce 2e appel ; la liste ne s'ouvre pas toute seule si elle était fermée.
  - `DetailPanel.test.jsx` : `"says which platform the counts are for"` — `platformName="Spotify"` → texte « 3 écoutes sur Spotify depuis toujours » ; sans `platformName` → « 3 écoutes depuis toujours » (test existant).
- [ ] **Step 2:** `npx vitest run src/App.test.jsx src/components` → FAIL.
- [ ] **Step 3: Implement** — `App` : état `platform`, second `<label className="period">` + `<select aria-label="Plateforme">` après celui de la période, dépendances `[range, platform]` / `[platform]` ; `SearchBox` : `platform` passé à `fetchSearch`, effet sur `platform` qui relance la recherche du texte en cours sans changer `open` ; `DetailPanel` : `fetchDetail(kind, id, range, { platform })`, `sur ${platformName}` avant « depuis toujours ». Vérifier sur téléphone (390 px) que loupe + 2 menus tiennent sans défilement horizontal ; sinon ajuster `.head-tools` dans `styles.css`.
- [ ] **Step 4:** `npm test` → PASS ; `npm run build` → OK.
- [ ] **Step 5:** README (une phrase sur le menu), CLAUDE.md (fichier v2 / `p`, `sync/platforms.js`, `platformView`, options `{ platform }`, décision, nombre de tests).
- [ ] **Step 6: Commit** `feat(site): platform menu next to the period`.

### Vérification finale

- [ ] `NODE_USE_ENV_PROXY=1 npm run data` : le journal donne ≈ 201 000 Spotify, ≈ 73 000 Apple Music, ≈ 31 300 YouTube Music ; fichier compressé en hausse de quelques dizaines de Ko au plus.
- [ ] `npx vite build && npx vite preview` + Playwright (iPhone 13) : chaque plateforme change les chiffres ; YouTube Music « cette semaine » → messages « aucune écoute » ; fiche « sur Spotify » ; bas de page inchangé ; temps de bascule sur « depuis toujours » ≲ 0,2 s.
