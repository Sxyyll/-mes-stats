# Mes stats — contexte du projet

Site perso façon **stats.fm** pour **Sayyll** (ListenBrainz : `Sayyll`, GitHub : `Sxyyll`), qui ajoute les écoutes **YouTube Music** (absentes de stats.fm) à Spotify et Apple Music. L'utilisateur écrit en français, n'est pas développeur : expliquer simplement, en français.

## Comment ça marche
- Toutes les écoutes vont dans **ListenBrainz** ; le site ne fait que lire l'API publique `https://api.listenbrainz.org/1` depuis le navigateur (CORS ok, pas de clé). Aucun serveur, aucune base.
- Sources : historique YouTube Music importé (fichier `.log`, voir plus bas) ; Spotify connecté dans ListenBrainz ; nouvelles écoutes YouTube Music via Web Scrobbler / Pano Scrobbler ; Apple Music via BrainzPlayer ou un scrobbler selon l'appareil.
- Déploiement : un push sur `main` lance `.github/workflows/deploy.yml` (tests + build + GitHub Pages). Vérifier avec `gh run list -R Sxyyll/-mes-stats --limit 1`.

## Commandes
```bash
npm install
npm run dev        # vraies données
npm run dev:mock   # données d'exemple hors ligne (VITE_MOCK remplace fetch, cf. src/api/mockFetch.js)
npm test           # vitest (47 tests)
npm run build
```

## Code
- `src/config.js` : pseudo ListenBrainz, périodes (`this_week`, `this_month`, `quarter`, `half_yearly`, `this_year`, `all_time`) avec libellé et `phrase`.
- `src/api/listenbrainz.js` : `fetchTop(entity, range)` (recordings / artists / release-groups, `total`, cache 1h), `fetchClock` (daily-activity, UTC → heure locale), `fetchGenres` (genre-activity agrégé), `fetchRecent`, `LBError{kind}`. HTTP 204 = stats pas encore calculées → `{status:'pending'}`.
- `src/hooks/useStat.js` : chargement par section, annulation des réponses périmées, `retry()` par section.
- `src/components/` : `StatTiles`, `Section`/`SectionBody`, `Carousel` (‹ › + grille), `GenreChips`, `ListeningClock` (rosace SVG), `RecentList`, `Cover` (initiales si pas de pochette).
- Style dans `src/styles.css` : fond `#1e1f23`, menthe `#3ee4a1`, Sora + Inter.
- Méthode suivie : TDD (test qui échoue d'abord), commits petits.

## Décisions prises avec l'utilisateur
- Approche « site en ligne branché sur ListenBrainz » (pas de page Claude, pas d'import manuel répété).
- Site indépendant, **à intégrer plus tard au site aespa** (React + Motion + GSAP, React Bits) : composants en React sans bibliothèque d'UI pour pouvoir les copier.
- Mise en page calquée sur stats.fm (capture fournie) : une seule page, pas d'onglets.
- Classements par nombre d'écoutes. **Pas de minutes / heures** : l'historique YouTube Music n'a pas de durées.
- Pas de photos d'artistes dans ListenBrainz → pochette de leur album le plus écouté.

## À savoir
- Les écoutes importées peuvent mettre **jusqu'à 2 semaines** à apparaître dans les stats ListenBrainz (recalcul ~quotidien).
- Import historique : `tools/ytm_to_scrobblerlog.py watch-history.json sortie.log` convertit un export Google Takeout (YouTube et YouTube Music → historique, JSON) en fichier Audioscrobbler ; l'importer sur ListenBrainz → Paramètres → Écoute d'importation → « Audioscrobbler/Rockbox ». Garde seulement YouTube Music, nettoie « - Topic », retire les titres passés en moins de 30 s. Premier import fait le 2026-12-02 (31 411 écoutes, 28/12/2023 → 10/11/2026).

## Petits défauts connus (laissés volontairement)
- `fetchClock` / `fetchGenres` ne sont pas en cache ; changer de période relance toutes les requêtes.
- Boutons ‹ › de 36 px, actifs aux deux bouts de la rangée.
- Horloge : décalage horaire du jour appliqué à toute la période (écoutes d'été +1h sur « depuis toujours »).
- Plusieurs sections en erreur annoncent chacune un `role=alert` ; `TABS` dans `config.js` n'est plus utilisé.
- Artistes en collaboration (« X & Y ») sans image ; un `listen_count` manquant afficherait « NaN écoutes ».

## Historique des docs
`docs/` contient les designs et plans (premier site, puis restyle stats.fm).
