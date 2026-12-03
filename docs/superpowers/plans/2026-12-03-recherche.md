# Recherche Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une loupe en haut de la page pour retrouver un titre, un artiste ou un album, et une fiche (nombre d'écoutes, première / dernière écoute, barres par mois, 10 dernières écoutes) qui s'ouvre aussi en cliquant une carte des tops.

**Architecture:** Tout se calcule dans le navigateur à partir du jeu de données déjà chargé (`getDataset`). `src/data/search.js` cherche et construit les fiches ; `src/api/stats.js` les expose comme les autres sections ; trois composants React (`SearchBox`, `DetailPanel`, `MonthBars`) ; `App` ouvre la fiche et gère le bouton retour.

**Tech Stack:** React 18, Vite 6, vitest + Testing Library (jsdom). Aucune nouvelle dépendance.

**Spec:** `docs/2026-12-03-recherche-design.md`

## Global Constraints

- Textes en français ; composants React sans bibliothèque d'interface ; style dans `src/styles.css` avec les couleurs existantes (`--bg`, `--surface`, `--mint`…), Sora + Inter.
- Aucune nouvelle requête réseau : seulement `getDataset()`.
- Recherche dans toute l'histoire, sans majuscules ni accents, sur un morceau du nom, dès 1 caractère ; 5 résultats max par groupe (Titres / Artistes / Albums) ; ceux qui commencent par le texte d'abord, puis les plus écoutés.
- « Unknown track name » jamais dans la recherche ; doublons non fusionnés.
- Moins de 50 ms par frappe et par fiche sur les vraies données (305 000 écoutes).
- Copie exacte : « Aucun résultat », « Chargement… », « Impossible de charger tes écoutes », « Fermer », « Première écoute le 13 mai 2024 », « Dernière écoute le 2 décembre 2026 (il y a 3 jours) », « 2 déc. 2026 à 21:14 », « mai 2024 : 120 écoutes ».
- Commits : messages en anglais, terminés par les deux lignes Co-Authored-By / Claude-Session.

## Review Focus

1. Texte avec symboles (« (G)I-DLE », « P!nk », « + ») : trouvé tel quel, jamais d'erreur.
2. Coréen : « 에 » trouve « 에스파 » mais pas « 엑소 » (on retire les accents sans casser les syllabes).
3. Élément jamais écouté sur la période choisie : la fiche affiche « 0 ces 4 dernières semaines », jamais vide ni NaN.
4. Bouton retour du téléphone : ferme la fiche sans quitter le site ; fermer avec ✕ ne laisse pas d'étape en trop dans l'historique.
5. Frappe rapide : les résultats d'un texte plus ancien ne remplacent jamais ceux du texte le plus récent.

---

### Task 1: Recherche et fiches dans les données

**Files:** Create `src/data/search.js`, `src/data/search.test.js` ; Modify `src/data/stats.js`, `src/data/stats.test.js`, `src/api/stats.js`, `src/api/stats.test.js`

**Interfaces — Produces:**
- `normalize(text: string): string` — minuscules, accents retirés (`NFD`, suppression de U+0300–U+036F, puis `NFC`), espaces réduits, `trim`.
- `search(ds, query: string, limit = 5): { tracks: Hit[], artists: Hit[], albums: Hit[] }` avec `Hit = { kind: "track"|"artist"|"album", id: number, name: string, artist: string|null, cover: string|null, count: number }` (`count` = écoutes depuis toujours ; `artist` = noms des artistes joints par « , » pour un titre, artiste de l'album pour un album, `null` pour un artiste ; `cover` comme dans `top`). Index (noms normalisés + totaux) calculé une fois par `ds` (WeakMap).
- `detail(ds, kind, id: number, from: number|null, now = new Date()): Detail` avec `Detail = { kind, id, name, artist, cover, total, inPeriod, first: number|null, last: number|null, months: { year, month, count }[], recent: { at: number, track: string }[] }` — `months` en heure locale, du mois de la première écoute au mois de `now` inclus (mois vides à 0, `month` 0–11) ; `recent` = 10 dernières, la plus récente d'abord ; `inPeriod` = écoutes avec `at >= from` (toutes si `from` null). Couverture : titre → pochette de l'album sinon photo du 1er artiste ; artiste → sa photo sinon pochette de son album le plus écouté qui en a une ; album → sa pochette.
- `top()` : chaque élément gagne `kind` (`"track"`, `"artist"`, `"album"`) et `id` (index dans `ds.tracks` / `ds.artists` / `ds.albums`).
- `src/api/stats.js` : `fetchSearch(query: string): Promise<SearchResult>`, `fetchDetail(kind, id, range, { now } = {}): Promise<Detail>` (période via `rangeStart(range, now)`).

- [ ] **Step 1: Tests** (`search.test.js`, petit `ds` comme dans `stats.test.js`) :
  - `search ignores case and accents and matches part of a name` : `search(ds, "BEYONCE").artists[0].name` = `"Beyoncé"` ; `search(ds, "nova").tracks[0]` égal à `{ kind: "track", id: <index>, name: "Supernova", artist: "aespa", count: <n>, cover: <pochette> }`.
  - `names starting with the text come first, then the most listened` : titres « Melodrama » (5 écoutes) et « Drama » (1) → `["Drama", "Melodrama"]` pour « drama ».
  - `at most 5 results per group` (7 titres « Song 1…7 » → 5) ; `a blank query finds nothing` (`"  "` → trois listes vides).
  - `unknown titles are never found` (« Unknown track name » cherché par « unknown »).
  - `symbols are matched literally` : « (G)I-DLE » trouvé par `"(g)i-dle"`, `"+"` ne lève pas d'erreur.
  - `korean syllables stay whole` : `"에"` trouve « 에스파 », pas « 엑소 ».
  - `detail of a track` : `total`, `inPeriod`, `first`, `last`, `months` (ex. écoutes en mai et juillet 2024, `now` = août 2024 → 4 mois `[1,0,1,0]` pour mai…août), `recent` (10 max, plus récente d'abord).
  - `detail of an artist counts listens of every track they are on` (titre en collaboration compté) et `recent[].track` = titres ; `detail of an album` ; `inPeriod is 0 when nothing was listened in the period`.
  - `stats.test.js` : les attentes existantes de `top` incluent `kind` et `id`.
  - `stats.test.js` (api) : `fetchSearch("whip")` et `fetchDetail("artist", 0, "all_time")` lisent le fichier servi (même mise en place que les tests existants).
- [ ] **Step 2:** `npx vitest run src/data src/api` → FAIL (module absent, `kind` manquant).
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `git commit -m "feat(data): search titles, artists and albums, and build their detail"`

### Task 2: La fiche

**Files:** Create `src/components/DetailPanel.jsx`, `src/components/DetailPanel.test.jsx`, `src/components/MonthBars.jsx`, `src/lib/format.test.js` ; Modify `src/lib/format.js`, `src/styles.css`

**Interfaces — Consumes:** `fetchDetail` (Task 1), `useStat`, `Cover`, `listens`, `ago`. **Produces:**
- `fullDate(sec) → "13 mai 2024"`, `dateTime(sec) → "2 déc. 2026 à 21:14"`, `monthName(year, month) → "mai 2024"` dans `src/lib/format.js`.
- `MonthBars({ months })` : une barre par mois (hauteur ∝ écoutes), début d'année marqué ; légende sous les barres : mois survolé / touché « mai 2024 : 120 écoutes » (« 1 écoute »), sinon le mois record « Mois le plus écouté : mai 2024 (120 écoutes) ». `role="img"` avec `aria-label` « Écoutes par mois, de mai 2024 à décembre 2026 ».
- `DetailPanel({ kind, id, range, phrase, onClose })` : boîte de dialogue (`role="dialog"`, `aria-modal`, titre = nom) par-dessus un fond ; type (« Titre » / « Artiste » / « Album »), image, nom, artiste ; « 1 234 écoutes depuis toujours · 36 {phrase} » ; « Première écoute le … » / « Dernière écoute le … (il y a …) » ; `MonthBars` ; « 10 dernières écoutes » (`dateTime`, plus le titre pour un artiste ou un album). Fermer : bouton « Fermer » (✕), Échap, clic sur le fond. Focus sur la boîte à l'ouverture. Chargement / erreur via `SectionBody`. Plein écran sous 600 px.

- [ ] **Step 1: Tests** : `format.test.js` (les trois formats, avec `new Date(2026, 11, 2, 21, 14)`) ; `DetailPanel.test.jsx` (mocke `../api/stats.js`) : `shows counts, first and last listen`, `shows 0 for a period without listens` (« 0 ces 4 dernières semaines »), `lists the 10 latest listens with the track for an artist`, `draws one bar per month and names the record month`, `hovering a bar names its month` (« mai 2024 : 120 écoutes »), `closes with the button, Escape and a click outside`, `moves focus into the dialog`.
- [ ] **Step 2:** `npx vitest run src/lib src/components` → FAIL.
- [ ] **Step 3:** Implémenter (+ styles `.detail-*`, `.bars`).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `git commit -m "feat(site): detail panel with listens, dates and monthly bars"`

### Task 3: La loupe

**Files:** Create `src/components/SearchBox.jsx`, `src/components/SearchBox.test.jsx` ; Modify `src/styles.css`

**Interfaces — Consumes:** `fetchSearch` (Task 1), `Cover`, `listens`. **Produces:** `SearchBox({ onOpen(kind, id) })`.

Modèle combobox : `input` (`role="combobox"`, `aria-label` « Chercher un titre, un artiste ou un album », `aria-expanded`, `aria-controls`, `aria-activedescendant`) + liste (`role="listbox"`) en trois groupes (`role="group"`, libellés « Titres », « Artistes », « Albums », groupes vides masqués) d'options (`role="option"` : image, nom, artiste, « 1 858 écoutes »). ↑ ↓ déplacent la sélection (première option sélectionnée d'office), Entrée ou clic ouvre (`onOpen`) et referme la liste en gardant le texte ; Échap efface. Une réponse plus ancienne que le dernier texte tapé est ignorée. Pendant le chargement « Chargement… » ; en erreur « Impossible de charger tes écoutes ».

- [ ] **Step 1: Tests** (mocke `../api/stats.js`) : `typing shows titles, artists and albums with their listens`, `Enter opens the highlighted result and arrows move it`, `clicking a result opens it`, `says when nothing matches` (« Aucun résultat »), `Escape clears the search`, `an older answer never replaces the latest one` (réponses différées résolues dans le désordre), `shows loading then an error message`.
- [ ] **Step 2:** `npx vitest run src/components/SearchBox.test.jsx` → FAIL.
- [ ] **Step 3:** Implémenter (+ styles `.search*`).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `git commit -m "feat(site): search box"`

### Task 4: Brancher dans la page

**Files:** Modify `src/App.jsx`, `src/App.test.jsx`, `src/components/Carousel.jsx`, `src/styles.css`, `src/api/mockFetch.js` (si besoin), `README.md`, `CLAUDE.md`

**Interfaces — Consumes:** `SearchBox`, `DetailPanel` (Tasks 2–3), `kind`/`id` des éléments de `top` (Task 1). **Produces:** `Carousel` prend `onOpen(kind, id)` ; chaque carte devient un bouton.

Dans `App` : la loupe dans l'en-tête, à côté du choix de période (passe à la ligne sur téléphone) ; `openDetail(kind, id)` fait `history.pushState({ fiche: true }, "")` puis ouvre ; un `popstate` ferme ; `closeDetail()` ferme et fait `history.back()` seulement si `history.state?.fiche`. La fiche compte sur la période choisie.

- [ ] **Step 1: Tests** (`App.test.jsx`, mocke aussi `fetchSearch` / `fetchDetail`) : `clicking a top card opens its detail for the chosen period` (`fetchDetail` appelé avec `("track", 7, "four_weeks", …)`, dialogue visible), `the phone back button closes the detail` (`popstate` → plus de dialogue), `closing with the button goes back in history once` (espion sur `history.back`), `the search box is in the header`.
- [ ] **Step 2:** `npx vitest run src/App.test.jsx` → FAIL.
- [ ] **Step 3:** Implémenter (+ styles `.card-btn`, en-tête).
- [ ] **Step 4:** `npm test` → PASS ; `npm run data` (NODE_USE_ENV_PROXY=1) + `npx vite build` + `npx vite preview` + Playwright : chercher « supernova », « aespa », « 에스파 » ; ouvrir une fiche (temps < 50 ms par frappe / fiche), fiche aespa (≈ 100 barres sans défilement horizontal), à 1280 px et 390 px ; captures.
- [ ] **Step 5:** README (une ligne : la loupe) ; CLAUDE.md (modules, nombre de tests).
- [ ] **Step 6:** `git commit -m "feat(site): search from the header and open details from the tops"`
