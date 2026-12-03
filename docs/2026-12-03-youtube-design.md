# Écoutes de musique sur YouTube : une plateforme à part

Approuvé par Sayyll le 2026-12-03 (« Vasi et mets en ligne directement »).

## Pourquoi

Sayyll regarde aussi de la musique dans l'application YouTube ordinaire : clips, fancams, passages
en émission (Music Bank, Inkigayo…). Ces vidéos sont dans l'export Google Takeout (`watch-history.json`)
mais n'étaient comptées nulle part : seule la partie YouTube Music l'était.

Sayyll a relu la liste proposée (page de relecture, 2 358 vidéos retenues) et a demandé :
- de retirer les fancams de la chaîne **Fancam Bot** ;
- d'ajouter ces écoutes au site **totalement à part** : elles ne comptent ni dans Spotify, ni dans
  Apple Music, ni dans YouTube Music, ni dans « Toutes les plateformes ». Elles ne s'affichent que si
  on choisit la nouvelle plateforme **YouTube** dans le menu ;
- que le graphique des écoutes par mois (fiche d'une chanson, d'un artiste, d'un album) marche aussi
  pour elles.

## Ce qui compte comme une écoute

Une vidéo de l'application YouTube (`header` = `YouTube`, avec une chaîne) compte si :
- c'est une chaîne « … - Topic » (la chanson elle-même : artiste = nom de la chaîne, chanson = titre) ;
- ou une **fancam** (fancam, 직캠, facecam, focus, full cam…) ;
- ou un **passage en émission** (Music Bank, Inkigayo, M Countdown, Music Core, Show Champion, The Show,
  Studio Choom, It's Live, Killing Voice, MAMA, Gayo Daejeon, KCON… ou une chaîne d'émission : KBS Kpop,
  SBSKPOP, MBCkpop, M2, 1theK…) ;
- ou un **clip** d'une chaîne d'artiste ou de label, avec « MV », « performance video », « lyric video »,
  « official audio », « dance practice »… dans le titre ;

et si on reconnaît l'artiste (artiste écouté au moins 10 fois sur le site, nom latin ou alias coréen)
et la chanson (titre entre guillemets, ou titre connu de l'artiste présent dans le titre de la vidéo).

Ne compte pas :
- les shorts, coulisses, interviews, réactions, challenges, teasers, vlogs ;
- les clips sans mot de clip dans le titre ; les fancams et émissions sans chanson reconnue ;
- les vidéos quittées en moins de 30 secondes (la vidéo suivante, YouTube ou YouTube Music,
  commence moins de 30 s après) ;
- les reprises (« cover ») ;
- la chaîne **Fancam Bot** (demande de Sayyll).

Résultat sur l'export du 2026-12-03 : 2 263 écoutes (26/12/2022 → 30/11/2026) : 1 105 fancams,
547 clips, 493 émissions, 118 chansons Topic. aespa 1 051, LE SSERAFIM 156, Hearts2Hearts 152.

## Approches envisagées

1. **Liste figée + tri dans le projet** (choisie) : la liste est gardée dans `data/youtube.json`
   comme l'historique YouTube Music ; le tri devient un module testé, et un nouvel export n'ajoute
   que les vidéos plus récentes que la dernière, d'une commande.
2. Liste figée seulement : moins de travail aujourd'hui, mais chaque nouvel export demanderait de
   refaire le tri à la main.
3. Refaire le tri à chaque mise en ligne depuis l'export : impossible, l'export n'est pas en ligne
   (il vient d'un téléchargement Google Takeout manuel).

## Comment

- **Fichier** `data/youtube.json` : `{"listens":[[début (s), artiste, chanson, genre, chaîne], …]}`,
  une écoute par ligne, de la plus ancienne à la plus récente ; genre = `f` fancam, `c` clip,
  `e` émission, `t` Topic. La chaîne garde de quoi corriger plus tard (« enlève telle chaîne »).
- **Tri** `sync/youtube.js` : `youtubeListens(items, catalog)` porte le tri de l'essai (alias coréens
  appris des titres qui donnent aussi le nom latin + alias écrits à la main, guillemets, titres connus).
  `catalog` vient de `public/data/listens.json` (artistes écoutés ≥ 10 fois et leurs titres).
- **Commande** `node sync/add-youtube.js watch-history.json` (après `npm run data`) : ajoute à
  `data/youtube.json` les écoutes plus récentes que la dernière, affiche le nombre ajouté.
- **Fichier des écoutes** (`sync/dataset.js`) : chaque écoute YouTube a la lettre `v` dans `p` ;
  elle rejoint le titre le plus écouté de même nom et même premier artiste (pochette, album, photo
  d'artiste), sinon un nouveau titre sans album ; pas d'élimination de doublons (plateforme à part).
  `build-data.js` affiche aussi « YouTube N ».
- **Site** :
  - `PLATFORMS` gagne `{ id: "v", label: "YouTube" }`, en dernier ;
  - `platformView(ds, "all")` = toutes les écoutes **sauf** `v` ; `platformView(ds, "v")` = seulement
    elles ; tout le reste (tops, chiffres, horloge, genres, récentes, recherche, fiche, barres par mois)
    passe déjà par `platformView` ;
  - la fiche dit « … écoutes sur YouTube depuis toujours ».
- Les données d'exemple (`npm run dev:mock`) ont aussi des écoutes `v`.

## Non-objectifs

- Pas de fusion avec YouTube Music ni de détection de doublons entre les deux.
- Pas de nouveau graphique sur la page : les barres par mois sont celles de la fiche.
- Pas d'envoi à ListenBrainz.

## Laissé au constructeur

- Les détails des expressions du tri (mêmes listes que l'essai, adaptées au JavaScript).
- Petites différences possibles avec l'essai (limites de mots en JavaScript) : acceptées si le total
  reste proche de 2 263 et que les premiers artistes et titres sont les mêmes.
