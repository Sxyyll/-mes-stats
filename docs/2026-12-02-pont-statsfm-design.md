# Pont stats.fm → ListenBrainz — design

Remplace la partie « convertisseur Apple Music » de `docs/2026-12-02-import-spotify-apple-design.md` (plus besoin d'attendre les exports Spotify et Apple ; ils restent une sauvegarde).

## Pourquoi
Sayyll n'écoute plus que **Apple Music** (iPhone et ordinateur). ListenBrainz ne sait pas enregistrer Apple Music (sa connexion Apple sert seulement à écouter dans BrainzPlayer) et il n'y a pas de scrobbler fiable sur iPhone. **stats.fm**, lui, suit le compte Apple Music et contient tout l'historique (Spotify et Apple Music importés). On copie donc stats.fm dans ListenBrainz, pour que le site (qui ne lit que ListenBrainz) montre tout.

## Ce qu'on a constaté (2026-12-02)
- Profil stats.fm `sayyll` public, lisible **sans clé** (`https://api.stats.fm/api/v1`, CORS `*`), compte Plus.
- `GET /users/sayyll/streams?limit=…&before=<ms>&after=<ms>` : écoutes du plus récent au plus ancien ; `limit=5000` accepté. Champs : `id`, `endTime` (ISO, arrondi à la minute), `playedMs`, `trackId`, `trackName`, `albumId`, `artistIds[]`, `importId` (-2 = suivi Apple Music en direct, > 0 = fichiers importés). Pas de nom d'artiste ni d'album, pas de plateforme.
- `GET /tracks/list?ids=…`, `/albums/list?ids=…`, `/artists/list?ids=…` : noms (151 ids d'un coup OK). L'ordre de la réponse n'est pas celui des ids → indexer par `id`.
- `GET /users/sayyll/streams/stats?range=lifetime` : **273 929 écoutes**, toutes ≥ 30 s (`min 30000`), depuis le 2018-12-12.
- Suivi Apple Music de stats.fm : plusieurs titres reçoivent souvent le même `endTime` (ex. 5 à 06:11) → horaires approximatifs.
- ListenBrainz `Sayyll` : 31 412 écoutes = import YouTube Music (28/12/2023 → 10/11/2026) + 1 écoute Apple Music via BrainzPlayer (aespa « Hold On Tight », 21:13 UTC, aussi présente dans stats.fm à 21:12). **Aucune écoute Spotify** (Sayyll n'écoute plus Spotify).

## Objectifs
- Tout l'historique stats.fm dans ListenBrainz, une fois.
- Les nouvelles écoutes Apple Music (iPhone + ordi) arrivent ensuite seules, environ toutes les heures.
- Jamais une écoute comptée deux fois.

## Non-objectifs
- Modifier le site (`src/`). Minutes d'écoute. Spotify à venir. Plusieurs utilisateurs.

## Anti-objectifs
- Import manuel répété. Clé ListenBrainz visible publiquement. Doublons silencieux.

## Approches
- **A. Fichier pour l'historique + robot pour la suite. Choisie par Sayyll.** Historique en `.log` Audioscrobbler importé à la main (méthode déjà utilisée, vérifiable avant envoi) ; un robot GitHub Actions copie ensuite les nouvelles écoutes.
- B. Le robot envoie tout, historique compris : un seul outil, mais premier passage très long et difficile à vérifier.
- Écartées : refaire un `.log` régulièrement (import répété) ; faire lire stats.fm par le site (deux classements à fusionner).

## Décisions
**Source unique : stats.fm, toutes plateformes.** Plus de Spotify, donc pas de tri par plateforme : on copie tout ce qui n'est pas déjà dans ListenBrainz.

**Conversion d'une écoute stats.fm** (partagée par le fichier et le robot) :
- `listened_at` = début = `endTime − playedMs` (secondes UTC), comme le veut ListenBrainz.
- titre = `trackName` ; album = nom de `albumId` ; artiste = noms de `artistIds` dans l'ordre, joints par `", "`.
- durée = `playedMs` ; identifiant stats.fm de l'écoute gardé quand le format le permet (robot).
- Écoute dont l'artiste reste introuvable : écartée et comptée dans le résumé.

**Anti-doublons (une seule règle partout)** : une écoute stats.fm est écartée si ListenBrainz a déjà la même écoute — même titre et même artiste (sans tenir compte des majuscules ni des espaces), début à **10 minutes près**. Appariement **un pour un** : deux écoutes réelles du même titre rapprochées ne s'annulent pas l'une l'autre.

**Partie 1 — historique (`.log`, une fois)** : script lancé par Claude dans la session ; il lit tout stats.fm jusqu'à un instant `T`, retire les doublons contre ListenBrainz (YouTube Music + BrainzPlayer), écrit un `.log` Audioscrobbler (même format que `tools/ytm_to_scrobblerlog.py`, `#CLIENT/stats.fm`), affiche nombre d'écoutes, période, écartées. Sayyll l'importe : Écoute d'importation → « Audioscrobbler/Rockbox ». `T` est enregistré dans la config du projet.

**Partie 2 — robot (GitHub Actions, toutes les heures)** :
- Ne regarde que les écoutes postérieures à `T` (le fichier couvre l'avant : pas de course entre l'import du `.log` et le robot), sur les **30 derniers jours** (rattrape les retards de stats.fm et les pannes courtes). Lancement manuel possible avec un nombre de jours plus grand.
- Envoie à ListenBrainz (`POST /1/submit-listens`, type `import`) ce qui manque, avec `submission_client` propre au robot et l'id stats.fm dans `additional_info`.
- Clé ListenBrainz dans un **secret GitHub** `LISTENBRAINZ_TOKEN`, ajouté par Sayyll (jamais collé dans la conversation).
- **À activer seulement quand l'import du `.log` est visible dans ListenBrainz** (le nombre d'écoutes a augmenté). L'activation = Sayyll ajoute le secret. Tant que `T` n'est pas fixé ou que le secret n'existe pas, le robot ne fait rien et le dit (« pas encore activé »), sans se mettre en erreur (pas de mails chaque heure).
- Les robots programmés de GitHub ne tournent que depuis `main` : le robot ne démarre qu'une fois le travail ajouté à `main`.
- Échec (stats.fm change ou profil devenu privé, clé absente ou refusée) : le robot s'arrête en erreur avec un message clair ; GitHub prévient par mail.

## Mes choix (à corriger si besoin)
- **JavaScript (Node 20, sans dépendance)**, comme le site, pour le fichier et le robot ; tests vitest comme le reste.
- Code dans un dossier `sync/` à part (le site n'en dépend pas).
- Robot à une minute impaire de l'heure (pas pile), pour éviter les embouteillages de GitHub.
- **Réveil automatique** contre la pause de GitHub après 60 jours sans activité : le robot se réactive lui-même via l'API GitHub. Pas vérifié que cela suffit ; le README dira comment le relancer d'un clic.
- Le `.log` est envoyé à Sayyll comme fichier, **pas mis dans le dépôt** (public, 20 Mo).
- Fenêtre anti-doublons de 10 min et retour de 30 jours : valeurs réglables dans la config.

## Laissé au builder
Découpage exact des fichiers, taille des paquets d'ids et d'envoi (≤ 1000 écoutes par envoi ListenBrainz), politesse envers stats.fm (requêtes l'une après l'autre), messages du résumé, mise à jour du README (remplacer l'étape « convertisseur Apple » par le pont) et de `CLAUDE.md`.
