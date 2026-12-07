# Toi face aux autres fans (classements stats.fm)

Demandé par Sayyll le 2026-12-07 : « J'aimerais savoir où je me compare en écoute comparé à d'autres personnes,
tu peux utiliser mon compte s'il n'y a pas de risque ». Forme : **choix 3**, une ligne dans les fiches **et** une
partie sur la page principale.

## Pourquoi

Savoir où Sayyll se place parmi les autres auditeurs d'un artiste, d'un titre ou d'un album : « n°61 des fans
d'aespa », « n°1 des fans de Trevor Jones ».

## Ce qu'on sait (test du 2026-12-07, avec la clé du compte)

- stats.fm donne pour chaque artiste, titre ou album ses **1 000 plus gros auditeurs**, classés par nombre
  d'écoutes : `GET /api/v1/{artists|tracks|albums}/{id}/top/listeners?range=weeks|months|lifetime`
  (4 semaines, 6 mois, depuis toujours). Seuls y figurent les abonnés **stats.fm Plus** qui ont importé leur
  historique et accepté les classements ; Sayyll a Plus et les accepte.
- Sans compte : 403. Avec l'en-tête `Authorization: Bearer <clé>` : 200. `range=today` répond 503 ; `limit` et
  `offset` sont ignorés (toujours 1 000 lignes). Une réponse pèse ≈ 850 Ko (≈ 130 Ko compressée) et met
  0,2 à 1 s.
- Chaque ligne : `position`, `streams`, `playedMs`, `indicator`, `user` (pseudo, nom, photo…).
- Les nombres sont ceux de **stats.fm** (Spotify + Apple Music), **sans YouTube Music** : aespa 111 111 écoutes
  sur stats.fm contre ≈ 115 000 sur le site.
- Exemples (depuis toujours) : aespa n°61 (le n°1 : 729 092), Steve Jablonsky n°5, Trevor Jones n°1, titre
  Dirty Work n°12, album The Thin Red Line n°1 ; Gracie Abrams hors des 1 000 (il faut 19 558 écoutes).
  aespa sur 4 semaines : n°369 ; sur 6 mois : n°133.
- La clé est le cookie `identityToken` du site stats.fm. Le cookie lu le 2026-12-07 expire le
  **2026-12-09 à 21:04 UTC** ; aucun moyen connu de la prolonger. À vérifier après cette date : la clé
  marche-t-elle encore ?

## Objectifs

- Dans chaque fiche : une ligne « n°61 des fans d'aespa sur stats.fm », avec le détail (taille du classement,
  écoutes de Sayyll et du n°1 sur stats.fm).
- Sur la page principale : une partie **« Toi face aux autres fans »** avec les meilleures places de Sayyll
  (ses n°1 d'abord), qui ouvrent la fiche.
- Mis à jour chaque nuit par le robot de mise en ligne.

## Hors sujet (non-objectifs)

- Une place pour **tous** les titres : seulement les plus écoutés (limites plus bas).
- Les noms ou photos des autres fans.
- Le classement entre amis stats.fm.
- Une mise à jour en direct dans le navigateur.
- D'autres périodes que 4 semaines, 6 mois et depuis toujours (stats.fm n'en a pas d'autres).
- Le récap.

## Ce qui serait raté même si ça marche

- La clé visible dans le site, dans le fichier publié ou dans les journaux du robot.
- La mise en ligne de la nuit qui échoue, ou un mail d'erreur chaque nuit, parce que la clé a expiré.
- Les places qui disparaissent du site quand la clé expire.
- Une confusion entre le nombre d'écoutes du site (avec YouTube Music) et celui de stats.fm.
- Une place affichée pour une autre période que celle de la page ou de la fiche, sans le dire.

## Approches

1. **Clé dans le site** (le navigateur demande les classements à la volée) : rejetée, le site est public et
   n'importe qui pourrait lire la clé.
2. **Petit serveur** qui garde la clé et répond à la demande, pour n'importe quel titre : rejetée, un compte
   chez un hébergeur et quelque chose à entretenir, alors que le site n'a volontairement aucun serveur.
3. **Le robot de la nuit** (choisie) : il lit la clé dans le coffre de GitHub, va chercher les places et les
   range dans un petit fichier publié avec le site. Coût : places de la veille, seulement pour les éléments
   les plus écoutés.

## Le design

### Le robot (Node 22, sans dépendance, dans `sync/`)

- Nouvelle étape de `deploy.yml` après le fichier des écoutes : `node sync/build-fans.js public/data/fans.json`,
  avec `STATSFM_TOKEN: ${{ secrets.STATSFM_TOKEN }}`.
- Pour chaque période (`lifetime`, `months`, `weeks`), il prend le top de Sayyll **sur stats.fm**
  (`/users/sayyll/top/{artists|tracks|albums}?range=…&limit=N`) puis le classement des fans de chacun, sur la
  même période :
  - depuis toujours : 50 artistes, 50 titres, 25 albums ;
  - 6 mois et 4 semaines : 20 artistes, 20 titres, 10 albums chacun ;
  - soit 225 classements, ≈ 30 Mo compressés, ≈ 3 min (petite pause entre deux demandes).
- Pour chaque élément il garde : l'id stats.fm, la place (0 = pas dans les 1 000), la taille du classement,
  les écoutes de Sayyll sur stats.fm, celles du n°1 et celles du dernier classé. **Rien sur les autres fans.**
- Fichier `public/data/fans.json` (quelques Ko) :
  `{ "v": 1, "at": "<date ISO de la récolte>", "ranges": { "lifetime": { "artists": [[sfId, place, taille,
  mes écoutes, n°1, dernier], …], "tracks": […], "albums": […] }, "months": {…}, "weeks": {…} } }`.
- **Clé absente ou refusée (401/403)** : le robot reprend le `fans.json` actuellement en ligne
  (`https://sxyyll.github.io/-mes-stats/data/fans.json`) tel quel et écrit « clé stats.fm à renouveler » dans
  son journal ; s'il n'y en a pas, pas de fichier (le site n'affiche rien). La mise en ligne continue.
- **Un classement en échec** (5xx, délai dépassé) : un nouvel essai, puis la valeur de la veille pour cet
  élément si elle existe, sinon il est omis.
- Le robot **n'échoue jamais** à cause des fans et **n'écrit jamais la clé** dans son journal.

### Le site

- `src/data/fans.js` : chargement de `data/fans.json` (absent ou illisible = pas de fans, sans message
  d'erreur) ; correspondance des périodes : « 4 semaines » → `weeks`, « 6 mois » → `months`,
  « Depuis toujours » → `lifetime` ; les autres périodes (cette semaine, ce mois-ci, 3 mois, cette année, dates
  choisies) → `lifetime`, annoncé « depuis toujours » ; lien entre un élément du site et son id stats.fm par les
  index du jeu de données (`sfArtist`, `sfTrack`, `sfAlbum`). Les éléments venus seulement de YouTube Music
  n'ont pas d'id stats.fm, donc pas de place.
- **Fiche** (seulement avec « Toutes les plateformes ») : sous la ligne de place existante,
  - « **n°61 des fans d'aespa sur stats.fm** », puis en petit « sur 1 000 classés · tes 111 111 écoutes sur
    stats.fm · le n°1 : 729 092 » (pour une place n°1 : « … · personne n'en a plus ») ;
  - hors des 1 000 : « Pas dans les 1 000 premiers fans sur stats.fm (il en faut 19 558) » ;
  - non calculé pour cette période : rien.
  - Elle suit l'interrupteur de la fiche ; quand la période n'existe pas sur stats.fm, c'est la place depuis
    toujours, avec « depuis toujours » écrit dans la ligne.
- **Page principale** : nouvelle partie « Toi face aux autres fans » après « Top albums », sous-titre « Tes
  meilleures places parmi les fans sur stats.fm, {période} » (« depuis toujours » quand la période n'existe pas
  sur stats.fm).
  - Jusqu'à 10 lignes, artistes, titres et albums mélangés, de la meilleure place à la moins bonne (à place
    égale : ordre stable, laissé au constructeur).
  - Chaque ligne : pochette ou photo, nom, sorte (« artiste », « titre », « album »), « n°5 sur 1 000 » ;
    toucher ouvre la fiche.
  - En bas : « Classements stats.fm du 7 décembre » (date de la récolte), pour voir s'ils sont anciens.
  - Cachée avec une autre plateforme que « Toutes », ou sans fichier ; sans aucune place dans les 1 000 :
    « Aucune place parmi les 1 000 premiers fans {période} ».

### La clé

- Sayyll ajoute en personne le secret GitHub `STATSFM_TOKEN` (Réglages du projet → Secrets and variables →
  Actions), avec un pas-à-pas ; jamais dans le chat.
- Celle rangée dans l'environnement claude.ai « mes-stats » sert aux tests ; Sayyll peut la supprimer à tout
  moment.
- Quand elle expire : les places restent en ligne avec leur date ; Sayyll recopie une nouvelle clé (même
  manipulation) pour les rafraîchir.

### Tests (TDD)

- `sync/` : lecture d'un classement (place trouvée, absente, taille), format du fichier, clé refusée → fichier
  de la veille gardé, pas de clé → pareil, nouvel essai puis valeur de la veille, la clé n'apparaît jamais dans
  le journal.
- `src/data/fans.js` : correspondance des périodes, place d'un élément, tri des meilleures places.
- `DetailPanel` et `App` : les textes de la ligne (place, n°1, hors des 1 000, rien), la partie affichée,
  cachée et vide.

## Laissé au constructeur

Mise en forme exacte (réutiliser `RankedList` si ça colle), départage des égalités dans la partie, nom des
fonctions, délai entre deux demandes.
