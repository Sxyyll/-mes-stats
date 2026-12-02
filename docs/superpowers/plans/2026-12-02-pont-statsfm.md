# Pont stats.fm → ListenBrainz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Copier l'historique stats.fm dans ListenBrainz une fois (fichier `.log`), puis les nouvelles écoutes toutes les heures (robot GitHub Actions).

**Architecture:** Dossier `sync/` en Node 22 sans dépendance, indépendant du site. Fonctions pures (conversion, anti-doublons, format `.log`) + deux petits clients HTTP (stats.fm, ListenBrainz) avec `fetchImpl` injectable + deux scripts (`make-log.js`, `run.js`) + un workflow.

**Tech Stack:** Node 22 (`fetch` natif), vitest (déjà dans le projet), GitHub Actions.

**Spec:** `docs/2026-12-02-pont-statsfm-design.md`

## Global Constraints

- Aucun changement dans `src/` (le site). Aucune dépendance npm ajoutée.
- stats.fm : `https://api.stats.fm/api/v1`, utilisateur `sayyll`, sans clé. ListenBrainz : `https://api.listenbrainz.org/1`, utilisateur = `LB_USER` de `src/config.js`.
- `listened_at` = `round((Date.parse(endTime) − playedMs) / 1000)` (secondes UTC).
- Artiste = noms de `artistIds` dans l'ordre, joints par `", "`. Album = nom de `albumId` (ou vide). Titre = `trackName`.
- Anti-doublons : même titre normalisé, artiste ListenBrainz normalisé qui **commence par** le 1er artiste normalisé, début à ≤ 600 s ; appariement un pour un (le plus proche). Normaliser = minuscules + espaces fusionnés + `trim`.
- Coupure `T` (`SYNC_SINCE`, secondes) : fichier = écoutes avec `endTime < T` ; robot = `endTime ≥ T`, au plus 30 jours en arrière.
- Robot : `submission_client` = `"mes-stats sync"`, `additional_info.statsfm_stream_id` = id stats.fm ; envoi `listen_type: "import"`, ≤ 500 écoutes par requête.
- Robot non activé (`SYNC_SINCE` nul ou `LISTENBRAINZ_TOKEN` absent) : message « pas encore activé », code de sortie 0.
- Tests du dossier `sync/` : première ligne `// @vitest-environment node`.
- Format `.log` identique à `tools/ytm_to_scrobblerlog.py` (déjà accepté par ListenBrainz) : en-tête `#AUDIOSCROBBLER/1.1`, `#TZ/UTC`, `#CLIENT/stats.fm` ; 8 champs séparés par tabulation, **tous entre guillemets** (`"` interne doublé) : artiste, album, titre, `""`, durée en s, `L`, timestamp, `""`.

## Review Focus

- Plusieurs écoutes stats.fm à la même minute coupées par une limite de page : aucune perdue ni doublée (`before` = plus ancienne + 1 ms, dédoublonnage par `id`) → test Task 3.
- Même chanson écoutée deux fois en 10 min alors que ListenBrainz n'en a qu'une : une seule écartée → test Task 1.
- Robot relancé une heure plus tard : n'envoie rien de nouveau (ses envois précédents sont trouvés) → test Task 5.
- Écoute dont aucun artiste n'est résolu : écartée et comptée, pas de plantage → test Task 1.
- Titre avec tabulation, retour à la ligne ou guillemet : la ligne `.log` reste valide → test Task 2.

---

### Task 1: Conversion et anti-doublons

**Files:** Create `sync/listens.js`, Test `sync/listens.test.js`

**Interfaces — Produces:**
- `toListen(stream, names) -> Listen | null` avec `names = { albums: Map<number,string>, artists: Map<number,string> }` et `Listen = { listenedAt:number, artists:string[], artist:string, title:string, album:string, durationMs:number, streamId:string }`.
- `dedupe(candidates: Listen[], existing: {listenedAt, artist, title}[], windowSec = 600) -> { kept: Listen[], duplicates: Listen[] }`.

- [ ] **Step 1: Tests** `toListen` : stream `{id:"s1", endTime:"2026-12-02T22:13:00.000Z", playedMs:225960, trackName:"Close To You", albumId:7, artistIds:[1,2]}` + noms `{albums:{7:"The Secret of Us"}, artists:{1:"Gracie Abrams",2:"X"}}` → `{listenedAt:1796249354, artists:["Gracie Abrams","X"], artist:"Gracie Abrams, X", title:"Close To You", album:"The Secret of Us", durationMs:225960, streamId:"s1"}` ; artistes introuvables → `null` ; album inconnu → `""`. `dedupe` : existant `{listenedAt:1000, artist:"AESPA", title:"hold on  tight"}` écarte le candidat `aespa`/`Hold On Tight` à 1100 ; à 1700 il est gardé ; deux candidats identiques à 1000 et 1300 contre un seul existant → un gardé, un écarté ; existant `"Gracie Abrams & X"` apparié au candidat d'artistes `["Gracie Abrams","X"]`.
- [ ] **Step 2:** `npx vitest run sync/listens.test.js` → FAIL (module absent).
- [ ] **Step 3:** Implémenter (appariement : candidats triés par `listenedAt`, chacun prend l'existant libre compatible le plus proche).
- [ ] **Step 4:** même commande → PASS.
- [ ] **Step 5:** `git commit -m "feat(sync): convert stats.fm streams and drop duplicates"`

### Task 2: Format `.log`

**Files:** Create `sync/scrobblerlog.js`, Test `sync/scrobblerlog.test.js`

**Interfaces — Consumes:** `Listen` (Task 1). **Produces:** `toScrobblerLog(listens: Listen[]) -> string` (trié par `listenedAt`, se termine par `\n`).

- [ ] **Step 1: Tests** : en-tête exact `#AUDIOSCROBBLER/1.1\n#TZ/UTC\n#CLIENT/stats.fm\n` ; un `Listen` donne `"aespa"\t"Girls"\t"Girls"\t""\t"271"\t"L"\t"1796245000"\t""` (durée = `round(durationMs/1000)`) ; deux listens donnés dans le désordre sortent triés ; titre `a\tb\nc "d"` → champ `"a b c ""d"""`.
- [ ] **Step 2:** `npx vitest run sync/scrobblerlog.test.js` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(sync): Audioscrobbler log writer"`

### Task 3: Clients stats.fm et ListenBrainz

**Files:** Create `sync/statsfm.js`, `sync/lb.js`, Test `sync/statsfm.test.js`, `sync/lb.test.js`

**Interfaces — Produces:**
- `fetchStreams({ user, after?, before?, pageSize = 5000, fetchImpl = fetch }) -> Promise<Stream[]>` (du plus récent au plus ancien, sans doublon d'`id`). URL : `${STATSFM_API}/users/${user}/streams?limit=${pageSize}&before=${ms}` (+ `&after=${ms}`). Page suivante : `before` = `endTime` le plus ancien + 1 ; arrêt si page < `pageSize` ou aucun `id` nouveau.
- `fetchNames(streams, { chunk = 100, fetchImpl }) -> Promise<{ albums: Map, artists: Map }>` via `/albums/list?ids=` et `/artists/list?ids=` (réponse `{items:[{id,name}]}`, indexée par `id`).
- `fetchListens({ user, minTs, fetchImpl }) -> Promise<{listenedAt, artist, title}[]>` : `${LB_API}/user/${user}/listens?count=1000&max_ts=X`, X part de maintenant + 1, puis plus ancien + 1, dédoublonnage par `listened_at|recording_msid`, arrêt sous `minTs`, page vide ou rien de nouveau.
- `submitListens({ token, listens, fetchImpl, batch = 500 }) -> Promise<number>` : POST `${LB_API}/submit-listens`, en-têtes `Authorization: Token ${token}` et JSON, corps `{listen_type:"import", payload:[{listened_at, track_metadata:{artist_name, track_name, release_name (si non vide), additional_info:{submission_client:"mes-stats sync", duration_ms, statsfm_stream_id}}}]}` ; renvoie le nombre envoyé.
- Erreur HTTP : `throw new Error("<service> HTTP <status> …")` ; 401 ListenBrainz → message contenant « clé ListenBrainz refusée ».

- [ ] **Step 1: Tests** (fetch simulé) : pagination stats.fm avec `pageSize:3` où la page 1 finit par 2 écoutes à la même minute et la page 2 les redonne + 1 plus ancienne → 4 écoutes uniques, 2ᵉ appel avec `before` = ms de cette minute + 1 ; `fetchNames` découpe 150 ids en 2 appels et indexe par `id` même si l'ordre de réponse change ; `fetchListens` s'arrête sous `minTs` ; `submitListens` avec 1200 écoutes → 3 POST, en-tête `Token abc`, corps conforme ; 401 → erreur « clé ListenBrainz refusée ».
- [ ] **Step 2:** `npx vitest run sync/statsfm.test.js sync/lb.test.js` → FAIL.
- [ ] **Step 3:** Implémenter (appels l'un après l'autre).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(sync): stats.fm and ListenBrainz clients"`

### Task 4: Fichier d'historique + config, et génération réelle

**Files:** Create `sync/config.js`, `sync/history.js`, `sync/make-log.js`, Test `sync/history.test.js`

**Interfaces — Consumes:** Tasks 1–3. **Produces:**
- `sync/config.js` : `STATSFM_USER = "sayyll"`, `LB_USER` (réexporté de `../src/config.js`), `SYNC_SINCE = null`, `DEDUPE_WINDOW_SEC = 600`, `LOOKBACK_DAYS = 30`.
- `buildHistory({ until, fetchImpl }) -> Promise<{ text, kept, duplicates, dropped, first, last }>` (`until` en secondes ; garde `endTime < until*1000` ; dédoublonne contre toutes les écoutes ListenBrainz).
- CLI `node sync/make-log.js <sortie.log>` : `until` = maintenant (minute ronde), écrit le fichier, affiche nombres, période et la ligne `SYNC_SINCE = <until>` à mettre dans la config.

- [ ] **Step 1: Test** `buildHistory` (fetch simulé routé par URL) : 3 écoutes stats.fm dont une après `until` et une déjà dans ListenBrainz → `kept` 1, `duplicates` 1, texte avec 1 ligne de données.
- [ ] **Step 2:** `npx vitest run sync/history.test.js` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** Générer pour de vrai : `node sync/make-log.js <scratchpad>/statsfm-historique.log` → Expected : environ 273 900 écoutes gardées, période 2018-12 → 2026-12, ~1 doublon (aespa via BrainzPlayer). Vérifier les 5 premières et dernières lignes.
- [ ] **Step 6:** Mettre `SYNC_SINCE` à la valeur affichée ; `git commit -m "feat(sync): one-time history log from stats.fm"`

### Task 5: Robot

**Files:** Create `sync/run.js`, `sync/sync.js`, `.github/workflows/sync.yml`, Test `sync/sync.test.js`

**Interfaces — Consumes:** Tasks 1, 3, 4. **Produces:** `runSync({ token, since, days, now, fetchImpl }) -> Promise<{ status:"inactive", reason } | { status:"ok", sent, duplicates, dropped }>`. `from = max(since, now − days·86400)` ; écoutes stats.fm `after = from*1000`, filtrées `endTime ≥ since*1000` ; existants ListenBrainz depuis `from − 600`.

- [ ] **Step 1: Tests** : `since` nul → `inactive` sans appel réseau ; `token` vide → `inactive` ; 2 écoutes dont 1 déjà dans ListenBrainz → 1 envoyée ; relance où ListenBrainz contient l'envoi précédent → `sent: 0` et aucun POST.
- [ ] **Step 2:** `npx vitest run sync/sync.test.js` → FAIL.
- [ ] **Step 3:** Implémenter `runSync` ; `run.js` lit `LISTENBRAINZ_TOKEN`, `SYNC_DAYS` (défaut `LOOKBACK_DAYS`), affiche le résultat, sort en 1 seulement sur erreur.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `sync.yml` : `schedule: cron "23 * * * *"`, `workflow_dispatch` avec entrée `days` ; `permissions: contents: read, actions: write` ; `concurrency: sync` ; checkout, setup-node 22, `node sync/run.js` (env `LISTENBRAINZ_TOKEN: ${{ secrets.LISTENBRAINZ_TOKEN }}`, `SYNC_DAYS: ${{ inputs.days }}`) ; étape réveil `gh api -X PUT repos/${{ github.repository }}/actions/workflows/sync.yml/enable` avec `GH_TOKEN: ${{ github.token }}`, `continue-on-error: true`. Vérifier : `node sync/run.js` sans clé → « pas encore activé », code 0.
- [ ] **Step 6:** `git commit -m "feat(sync): hourly stats.fm to ListenBrainz robot"`

### Task 6: README et CLAUDE.md

**Files:** Modify `README.md`, `CLAUDE.md`

- [ ] **Step 1: README** : remplacer les étapes « ancien historique Apple Music » (convertisseur) et « Apple Music, à partir de maintenant » par le pont : (1) importer `statsfm-historique.log` (Audioscrobbler/Rockbox) ; (2) attendre que le nombre d'écoutes augmente sur ListenBrainz ; (3) créer la clé (listenbrainz.org → Paramètres → jeton utilisateur) et l'ajouter dans GitHub → Settings → Secrets and variables → Actions → `LISTENBRAINZ_TOKEN` ; (4) le robot tourne toutes les heures (onglet Actions → « Copie stats.fm ») ; relancer à la main ou après une pause : *Run workflow* (avec plus de jours si besoin). Garder Spotify tel quel ; préciser que les exports Spotify/Apple ne sont plus nécessaires (sauvegarde).
- [ ] **Step 2: CLAUDE.md** : Sources (stats.fm → ListenBrainz via `sync/`), Commandes (`node sync/make-log.js`, `node sync/run.js`), À savoir (`SYNC_SINCE`, horaires Apple approximatifs, API stats.fm non officielle, 47 → nouveau total de tests).
- [ ] **Step 3:** `npm test` → tout passe ; `git diff --stat` → rien dans `src/`.
- [ ] **Step 4:** `git commit -m "docs: stats.fm bridge setup"`
