# Restyle stats.fm — Implementation Plan

> Executed inline (native), as chosen for the first plan; the user said « vas-y ».

**Goal:** One long stats.fm-style page. **Spec:** `docs/2026-12-02-restyle-statsfm-design.md`

## Global Constraints
- French UI. Range ids unchanged; each range gets a `phrase`: « cette semaine », « ce mois-ci », « ces 3 derniers mois », « ces 6 derniers mois », « cette année », « depuis toujours ».
- Endpoints: `/stats/user/{u}/daily-activity?range=` → `payload.daily_activity{Day:[{hour,listen_count}]}` (UTC); `/stats/user/{u}/genre-activity?range=` → `payload.genre_activity[{genre,hour,listen_count}]`; entity totals `total_recording_count|total_artist_count|total_release_group_count`.
- Colours: bg `#1e1f23`, surface `#2a2b31`, ink `#ffffff`, muted `#a3a3ad`, mint `#3ee4a1`.

## Review Focus
1. Genres or clock 204 while tops are ready → that section alone shows the pending note.
2. Clock hours shifted to browser local time (Paris UTC+1: UTC 23h counts at 0h).
3. Carousel arrows on a 360px phone; grid toggle shows all items.
4. Zero listens in range → tiles show 0, no NaN.
5. One section's network error doesn't blank the others; its Réessayer refetches it.

### Task 1: Client additions (`src/api/listenbrainz.js`)
- `fetchTop` result gains `total: number` (from `total_*_count`, fallback items.length).
- `fetchClock(range) → {status:'ok', hours:number[24], total:number} | {status:'pending'}`; hours rotated by `-new Date().getTimezoneOffset()/60` (rounded), summed over days.
- `fetchGenres(range) → {status:'ok', genres:{name,count}[]} | {status:'pending'}` sorted desc, top 20.
- Tests: totals mapping; clock sum + UTC→local shift (mock offset −60 → UTC 23 ↦ 0); genres aggregation/sort; 204 → pending.

### Task 2: Page (`src/App.jsx`, `src/components/{Section,Carousel,StatTiles,GenreChips,ListeningClock}.jsx`, `src/styles.css`)
- `useStat(fetcher, range)` hook → `{state, data, retry}` with abort of stale requests.
- Tests: period select changes all fetches; tiles show « 1 257 écoutes »-style values and titles/artists/albums totals; genre chips render names; clock renders 24 bars; a pending section shows its note while others render; section error + Réessayer refetches only that section; grid toggle shows all items; recent listens still listed.
- Visual check at 1280px and 360px with mock data, no horizontal page scroll.

### Task 3: Ship
- Full suite + build green, update README section list, push to `main`, confirm Actions run is green.
