# Classement maison (sans ListenBrainz) — design

Approuvé par Sayyll le 2026-12-02 (« oui D vas-y »). Remplace ListenBrainz comme source du site ; le pont stats.fm → ListenBrainz (`docs/2026-12-02-pont-statsfm-design.md`) devient une sauvegarde facultative.

## Pourquoi
ListenBrainz n'a calculé **aucun classement** pour Sayyll (HTTP 204 sur toutes les périodes le 2026-12-02) et peut mettre jusqu'à deux semaines après un import, puis ne recalcule qu'une fois par jour. Sayyll veut voir ses classements tout de suite et à jour. On a déjà toutes les écoutes une par une : stats.fm (Spotify + Apple Music, 273 753) et YouTube Music (31 411, historique figé : Sayyll n'écoute plus que Apple Music). Le site calcule donc lui-même ses classements.

## Objectifs
- Classements, chiffres, genres, horloge et écoutes récentes calculés par le site, pour les 6 périodes existantes, disponibles immédiatement.
- À jour à la minute : les écoutes faites depuis la dernière mise à jour du fichier sont ajoutées à l'ouverture de la page.
- Une seule façon de compter pour toutes les sources (YouTube Music compris).
- Vraies photos d'artistes et pochettes (fournies par stats.fm).

## Non-objectifs
- Changer l'apparence ou la mise en page (les composants restent ; seule la source des données change).
- Minutes d'écoute (toujours pas : YouTube Music n'a pas de durées).
- Nouvelles écoutes YouTube Music ou Spotify (plus utilisés).

## Anti-objectifs
- Attendre un calcul extérieur pour voir ses classements.
- Un site cassé si stats.fm tombe : le site doit montrer au moins tout ce qui est dans le fichier.
- Des chiffres faux présentés comme exacts.

## Approches
- A. Le site lit les tops tout faits de stats.fm + YouTube Music rapproché par nom : moins de travail, mais fusion approximative et site cassé si stats.fm tombe.
- B. Un robot calcule les classements toutes les heures dans des fichiers : robuste, mais lourd et une heure de retard.
- C. Garder ListenBrainz et attendre : rien à faire, mais c'est le problème de départ.
- **D. Classement maison, choisi par Sayyll** : un fichier de toutes les écoutes, refait chaque jour par GitHub ; la page calcule tout et ajoute les écoutes du jour depuis stats.fm.

## Ce qu'on a vérifié (2026-12-02)
- stats.fm public, sans clé, CORS `*` : `/users/sayyll/streams` (écoutes avec `trackId`, `albumId`, `artistIds`, `endTime`, `playedMs`, `trackName`), `/albums/list` (nom, `image`, artistes), `/artists/list` (nom, `image`, `genres`).
- ListenBrainz garde les 31 411 écoutes YouTube Music, reconnaissables (`additional_info.original_submission_client` = « YouTube Music (Google Takeout) »).
- 84 écoutes YouTube Music ont la même chanson dans stats.fm à quelques minutes près : comptées une fois (même règle anti-doublons que le pont : même titre, 1er artiste, ±10 min, un pour un).

## Décisions
**Données**
- **YouTube Music : fichier fixe dans le projet** (`data/youtube-music.json`), fabriqué une fois depuis ListenBrainz : écoutes (début, artiste, titre). Il ne change plus.
- **Fichier de toutes les écoutes, refait à chaque mise en ligne** par le workflow de déploiement (à chaque push sur `main` + **une fois par jour**). Il n'est **pas** enregistré dans le projet (pas d'historique qui grossit) : il est fabriqué dans `public/data/` juste avant `vite build`. Contenu : la date de coupure, la table des titres (titre, artistes, album), des artistes (nom, photo, genres), des albums (nom, pochette, artiste), et la liste des écoutes (début + titre), en format compact. Les écoutes stats.fm sont celles terminées avant la coupure.
- Si stats.fm ne répond pas pendant la fabrication, la mise en ligne échoue et **le site précédent reste en ligne** (GitHub Pages garde la dernière version réussie).
- Identité : un titre stats.fm = son `trackId` ; une écoute YouTube Music rejoint le titre stats.fm de même titre et même 1er artiste (sans majuscules ni espaces en trop), sinon devient un titre à part sans album. Un artiste YouTube Music rejoint l'artiste stats.fm de même nom (et récupère sa photo et ses genres).
- Heure d'une écoute = son début (`endTime − playedMs` pour stats.fm), comme dans le pont.

**Page**
- Au chargement : le fichier (une fois pour toutes les sections), puis les écoutes stats.fm terminées après la coupure (noms des nouveaux albums/artistes demandés au besoin). Si cette 2ᵉ étape échoue, la page affiche quand même tout le fichier.
- Les quatre fonctions de données gardent la même forme qu'aujourd'hui (tops avec rang, nom, artiste, nombre, image et total ; horloge 24 h ; genres ; écoutes récentes) : `App.jsx` et les composants changent à peine.
- Périodes, à l'heure du navigateur : *cette semaine* = depuis lundi 0 h ; *ce mois-ci* = depuis le 1ᵉʳ ; *3 mois* / *6 mois* = 3 / 6 mois glissants (comme le disent les libellés « ces 3 derniers mois ») ; *cette année* = depuis le 1ᵉʳ janvier ; *depuis toujours*.
- Chiffres : écoutes, titres / artistes / albums différents de la période — exacts.
- Top artistes : chaque écoute compte pour chacun de ses artistes ; photo de l'artiste (à défaut, pochette de son album le plus écouté, comme aujourd'hui).
- Top albums : seulement les écoutes qui ont un album (pas YouTube Music).
- Genres : chaque écoute compte une fois pour chaque genre de ses artistes ; 20 premiers.
- Horloge : heure locale de chaque écoute (corrige au passage le défaut « heure d'été » de l'ancienne horloge).
- Écoutes récentes : les 50 dernières, toutes sources.
- Textes : plus de mention de ListenBrainz ; le lien du pseudo mène au profil stats.fm ; le bas de page dit jusqu'à quand les données sont à jour.

**ListenBrainz**
- Le site ne l'utilise plus ; le client ListenBrainz du site et ses tests sont retirés.
- Le robot « Copie stats.fm » perd son passage automatique (il reste lançable à la main) : ListenBrainz reste une sauvegarde qu'on peut rafraîchir.

## Mes choix (à corriger si besoin)
- Fichier compact visé **sous 2 Mo une fois compressé** ; calcul dans le navigateur à chaque changement de période (≈ 300 000 écoutes : quelques millisecondes).
- Mise en ligne quotidienne vers 4 h 17 UTC.
- `npm run data` fabrique le fichier en local pour `npm run dev` ; `npm run dev:mock` garde des données d'exemple sans internet.
- Le fichier YouTube Music dans le projet public rend cet historique lisible (il l'est déjà sur ListenBrainz).

## Laissé au builder
Format exact du fichier compact, découpage des modules, messages d'erreur, adaptation des tests de `App.jsx` et du mode `dev:mock`, mise à jour du README et de `CLAUDE.md`.
