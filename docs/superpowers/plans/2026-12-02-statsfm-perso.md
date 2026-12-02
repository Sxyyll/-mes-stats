# Mon stats.fm perso — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A personal stats.fm-style site showing top tracks / artists / albums and recent listens for ListenBrainz user `Sayyll`, fed by YouTube Music, Spotify and Apple Music.

**Architecture:** Static single-page React app; the browser calls the public ListenBrainz API (CORS-enabled, no key) and Cover Art Archive images directly. No server, no database. Deployed to GitHub Pages by a GitHub Actions workflow.

**Tech Stack:** Vite 6, React 18, Vitest + @testing-library/react + jsdom. Plain CSS (no UI kit) so components move easily into the aespa site later.

**Spec:** `docs/2026-12-02-statsfm-perso-design.md`

## Global Constraints

- ListenBrainz username lives in one place: `src/config.js` → `export const LB_USER = "Sayyll"`.
- API base: `https://api.listenbrainz.org/1`. Endpoints: `/stats/user/{user}/recordings|artists|release-groups?range=&count=` and `/user/{user}/listens?count=`.
- Ranges offered, in this order with these French labels: `this_week` « Cette semaine », `this_month` « Ce mois-ci », `quarter` « 3 mois », `half_yearly` « 6 mois », `this_year` « Cette année », `all_time` « Depuis toujours ». Default `this_month`.
- Tabs: « Titres » (recordings), « Artistes » (artists), « Albums » (release-groups), plus a « Récents » section.
- Rankings by listen count only. No minutes anywhere in the UI.
- Count per request: 100 (ListenBrainz max).
- Cover URL: `https://coverartarchive.org/release/{caa_release_mbid}/{caa_id}-250.jpg` when both exist, else `https://coverartarchive.org/release/{release_mbid}/front-250` when `release_mbid` exists, else `null`.
- UI language: French. Dark theme.
- Vite `base` must be `"./"` so the build works under any GitHub Pages path.

## Review Focus

1. Stats not computed yet (HTTP 204, e.g. right after import) → show « Tes stats sont en cours de calcul par ListenBrainz, reviens demain. », not a crash or blank list. (Task 2 test + Task 4 test)
2. No cover art (unmatched YouTube covers/fancams) or image 404 → initials tile, no broken-image icon. (Task 3 test + Task 4 test)
3. Very long or CJK titles (« 240629 에스파 카리나 솔로무대 - 'UP' 직캠… ») → one-line ellipsis, no horizontal scroll at 360px. (Task 4 CSS + test asserting `title` attribute holds full text)
4. Network failure or HTTP 429 → « Impossible de joindre ListenBrainz » + « Réessayer » button that refetches. (Task 2 test + Task 4 test)
5. Switching tab/range quickly → stale response must not overwrite the newer one. (Task 4 test)

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/config.js`, `src/setupTests.js`, `.gitignore`
- Test: `src/config.test.js`

**Interfaces:**
- Produces: `LB_USER: string`, `API_BASE: string`, `RANGES: {id: string, label: string}[]`, `DEFAULT_RANGE: string`, `TABS: {id: 'recordings'|'artists'|'release-groups', label: string}[]` from `src/config.js`.

- [ ] **Step 1: Write the failing test** — `config.test.js`: `LB_USER === "Sayyll"`; `RANGES.map(r => r.id)` equals `["this_week","this_month","quarter","half_yearly","this_year","all_time"]`; `DEFAULT_RANGE === "this_month"`; `TABS.map(t => t.label)` equals `["Titres","Artistes","Albums"]`.
- [ ] **Step 2: Run** `npx vitest run src/config.test.js` → FAIL (module not found).
- [ ] **Step 3: Implement** — `npm init`, install react/react-dom/vite/@vitejs/plugin-react/vitest/jsdom/@testing-library/react/@testing-library/jest-dom; `vite.config.js` with `base: "./"` and `test: {environment: "jsdom", setupFiles: "src/setupTests.js"}`; write `config.js`.
- [ ] **Step 4: Run** `npx vitest run` → PASS; `npx vite build` → exits 0.
- [ ] **Step 5: Commit** `feat: scaffold project and config`.

### Task 2: ListenBrainz client

**Files:**
- Create: `src/api/listenbrainz.js`
- Test: `src/api/listenbrainz.test.js`

**Interfaces:**
- Consumes: `LB_USER`, `API_BASE` (Task 1).
- Produces:
  - `fetchTop(entity, range, {signal}?) → Promise<{status: 'ok', items: Item[], lastUpdated: number} | {status: 'pending'}>`
  - `fetchRecent({signal}?) → Promise<Listen[]>`
  - `class LBError extends Error { kind: 'notfound'|'network'|'ratelimit'|'http' }`
  - `Item = {rank: number, name: string, artist: string|null, count: number, cover: string|null}` (for artists: `name` = artist, `artist` = null, `cover` = null).
  - `Listen = {at: number, track: string, artist: string, cover: string|null}`
  - `coverUrl(obj) → string|null` per Global Constraints.

- [ ] **Step 1: Write failing tests** (mock `global.fetch`):
  - `fetchTop("recordings","this_month")` calls URL `https://api.listenbrainz.org/1/stats/user/Sayyll/recordings?range=this_month&count=100`; maps payload `recordings[0] = {track_name:"Supernova", artist_name:"aespa", listen_count:42, caa_release_mbid:"abc", caa_id:123}` to `{rank:1, name:"Supernova", artist:"aespa", count:42, cover:"https://coverartarchive.org/release/abc/123-250.jpg"}`.
  - `release-groups` maps `release_group_name` → `name`.
  - HTTP 204 → `{status:'pending'}`.
  - HTTP 404 → rejects `LBError` with `kind:'notfound'`; 429 → `kind:'ratelimit'`; fetch throws → `kind:'network'`.
  - `coverUrl({release_mbid:"r1"})` → `".../release/r1/front-250"`; `coverUrl({})` → `null`.
  - `fetchRecent()` maps `listens[0] = {listened_at:1700000000, track_metadata:{track_name:"Drama", artist_name:"aespa", mbid_mapping:{caa_release_mbid:"x", caa_id:9}}}` to `{at:1700000000, track:"Drama", artist:"aespa", cover:".../release/x/9-250.jpg"}`; URL ends `/user/Sayyll/listens?count=50`.
  - Second identical `fetchTop` call within 1 hour does not call `fetch` again (in-memory cache keyed `entity|range`); `pending` and errors are not cached.
- [ ] **Step 2: Run** `npx vitest run src/api` → FAIL.
- [ ] **Step 3: Implement** in `src/api/listenbrainz.js`; payload array key per entity: `recordings`, `artists`, `release_groups`.
- [ ] **Step 4: Run** `npx vitest run src/api` → PASS.
- [ ] **Step 5: Commit** `feat: ListenBrainz API client`.

### Task 3: Artwork helpers

**Files:**
- Create: `src/lib/artwork.js`, `src/components/Cover.jsx`
- Test: `src/lib/artwork.test.js`, `src/components/Cover.test.jsx`

**Interfaces:**
- Consumes: `Item` (Task 2).
- Produces:
  - `initials(name: string) → string` — first letter of first two words, uppercased; works on CJK (`"에스파"` → `"에"`).
  - `artistCoverMap(albums: Item[]) → Map<string, string>` — lowercased artist name → cover of that artist's highest-ranked album with a cover.
  - `<Cover src={string|null} name={string} size={number} />` — `<img>` when `src`, falls back to an initials tile on `null` or on image `error`.

- [ ] **Step 1: Write failing tests** — `initials("Gracie Abrams") === "GA"`, `initials("aespa") === "A"`; `artistCoverMap` keeps the first (best-ranked) cover per artist and ignores items with `cover:null`; `<Cover src={null} name="aespa">` renders text `A` and no `img`; firing `error` on the `img` swaps to initials.
- [ ] **Step 2: Run** `npx vitest run src/lib src/components/Cover.test.jsx` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** same command → PASS.
- [ ] **Step 5: Commit** `feat: cover art with initials fallback`.

### Task 4: Pages and states

**Files:**
- Create: `src/App.jsx`, `src/components/TopList.jsx`, `src/components/RecentList.jsx`, `src/components/StatusMessage.jsx`, `src/styles.css`
- Test: `src/App.test.jsx`

**Interfaces:**
- Consumes: everything from Tasks 1–3.
- Produces: `<App />` (default export), rendered by `src/main.jsx`.

Layout (my call, stats.fm-inspired): header with « Mes stats » + `LB_USER`; tab row; range chips; top 3 as large cards (cover 160px, rank, name, artist, « N écoutes »); ranks 4–100 as a numbered list (cover 48px); « Récents » list below with relative time (« il y a 5 min », via `Intl.RelativeTimeFormat("fr")`). Artists tab uses `artistCoverMap` from a parallel `release-groups` fetch for the same range. Titles truncate with ellipsis and carry the full text in `title`. Dark palette, max width 960px, single column under 600px.

- [ ] **Step 1: Write failing tests** (mock the Task 2 module):
  - Default render shows tab « Titres » active, chip « Ce mois-ci » active, and calls `fetchTop("recordings","this_month")`.
  - Clicking « Artistes » then « 6 mois » calls `fetchTop("artists","half_yearly")`.
  - `pending` → text « Tes stats sont en cours de calcul par ListenBrainz, reviens demain. »
  - `LBError('network')` → « Impossible de joindre ListenBrainz » and a « Réessayer » button; clicking it calls `fetchTop` again.
  - `LBError('notfound')` → « Profil ListenBrainz introuvable : Sayyll ».
  - Stale response: first call resolves after the second → only the second call's items are shown.
  - A 120-character title renders with `title` attribute equal to the full text.
  - Items render « 42 écoutes » (singular « 1 écoute »).
- [ ] **Step 2: Run** `npx vitest run src/App.test.jsx` → FAIL.
- [ ] **Step 3: Implement** — use `AbortController` per request to drop stale responses.
- [ ] **Step 4: Run** `npx vitest run` → all PASS; `npx vite build` → exits 0.
- [ ] **Step 5: Visual check** — build with a mock-data flag (`VITE_MOCK=1` makes the client return fixture data from `src/api/fixtures.js`), screenshot at 1280px and 360px with Playwright, confirm no horizontal scroll at 360px.
- [ ] **Step 6: Commit** `feat: rankings, recent listens and states`.

### Task 5: Deployment and guide

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md` (French)

- [ ] **Step 1: Workflow** — on push to `main`: `npm ci`, `npx vitest run`, `npx vite build`, upload `dist` with `actions/upload-pages-artifact@v3`, deploy with `actions/deploy-pages@v4`.
- [ ] **Step 2: README** — French step-by-step: create GitHub repo, upload files, Settings → Pages → Source « GitHub Actions », where the site URL appears, how to change `LB_USER`; plus sources setup: import `youtube-music-historique.log` (Audioscrobbler/Rockbox), Spotify connect in ListenBrainz settings, Web Scrobbler / Pano Scrobbler for ongoing YouTube Music.
- [ ] **Step 3: Verify** — workflow YAML parses (`python3 -c "import yaml;yaml.safe_load(open('.github/workflows/deploy.yml'))"`), `npm ci && npx vite build` from clean clone succeeds.
- [ ] **Step 4: Commit** `chore: GitHub Pages deploy and guide`; zip the repo (without `node_modules`/`dist`) for delivery.
