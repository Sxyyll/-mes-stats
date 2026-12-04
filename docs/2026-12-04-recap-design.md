# Ton récap — l'année façon Wrapped / Replay

Demandé par Sayyll le 2026-12-04 : « Fait un genre de Spotify Wrapped en prenant les meilleures idées des
Spotify et Apple Music Wrapped ». Pour lui-même, « afin de voir l'évolution de mes écoutes au fil de
l'année et des différentes années ». Forme choisie : **une page récap qu'on fait défiler** (choix 2), pas
une histoire en diapos.

## Pourquoi

Revoir une année d'écoute d'un coup d'œil, mois par mois, et la comparer aux autres années. Ce n'est pas
fait pour être partagé : pas d'image à poster, mais du détail et toutes les années depuis 2018.

## Objectifs

- Une page « Ton récap » par année (de la première écoute, 2018, à aujourd'hui), avec un menu Année.
- Les meilleures idées des deux : année en chiffres, mois par mois et série (Replay), tops avec le n°1 en
  grand, découvertes et âge de la musique (Wrapped), plus une vue « Tes années » pour l'évolution.
- L'esprit Wrapped sur une page sobre : gros chiffres, pochettes et photos, parties qui apparaissent en
  douceur quand on descend.

## Hors sujet (non-objectifs)

- Histoire plein écran en diapos (on pourra l'ajouter plus tard).
- Image ou carte à partager, musique de fond.
- Minutes ou heures : tout en **nombre d'écoutes**, comme le reste du site (YouTube Music n'a pas de durées).
- « Personnalité d'écoute » ou comparaison avec d'autres auditeurs : aucune donnée pour ça.

## Ce qui serait raté même si ça marche

- Une page lente ou qui bloque le téléphone. Le calcul de toutes les années doit rester invisible
  (≈ 0,2 s comme un changement de période).
- Des chiffres faux sur la limite d'une année : écoute du 31 décembre à 23:59 comptée l'année suivante,
  ou l'inverse.
- Une année en cours comparée à une année entière : « −65 % » le 4 décembre ne voudrait rien dire.
- YouTube compté dans « Toutes les plateformes ».

## Ce qui change pour Sayyll

### Ouvrir le récap

- Un bouton **« Ton récap »** en haut de la page principale ouvre la page récap.
- La page récap a, en haut :
  - « ← Mes stats » pour revenir ;
  - le titre « Ton récap 2026 » ;
  - un menu **Année** (de la plus récente à 2018) et le menu **Plateforme** (le même que sur la page
    principale : changer l'un change l'autre).
- Le bouton retour du téléphone ramène à la page principale. L'adresse se termine par `#recap` : recharger
  rouvre le récap, et on peut garder ce lien sur l'écran d'accueil du téléphone.
- Le récap ouvre sur l'année en cours ; en janvier, sur l'année d'avant (l'année en cours est trop vide).
- L'année en cours va du 1ᵉʳ janvier à aujourd'hui (« jusqu'à aujourd'hui » écrit sous le titre).

### Les parties de la page (dans l'ordre)

1. **L'année en chiffres**
   - En grand : le nombre d'écoutes.
   - À côté : titres différents, artistes différents, albums différents, jours d'écoute (« 328 jours sur
     338 »).
   - Comparaison avec l'année d'avant : « +12 % par rapport à 2025 ». Pour l'année en cours, elle se fait
     aux mêmes dates (du 1ᵉʳ janvier au même jour de 2025). Pas de comparaison pour la première année, ni
     quand l'année d'avant n'a aucune écoute.
2. **Mois par mois** (Replay)
   - Une ligne par mois : nom du mois, barre proportionnelle aux écoutes, nombre d'écoutes, puis l'artiste
     n°1 (photo), **ses écoutes du mois** et **son** titre le plus écouté ce mois-là (corrigé le 2026-12-04 à la
     demande de Sayyll : le titre n°1 du mois, souvent d'un autre artiste, « ne correspondait pas »).
   - Le mois record est mis en avant (menthe).
   - Les mois à venir de l'année en cours ne sont pas affichés ; un mois sans écoute affiche « — ».
3. **Tes tops** (Wrapped)
   - Top 5 artistes, top 5 titres, top 5 albums de l'année.
   - Le n°1 en grand avec sa pochette ou sa photo, son nombre d'écoutes et « découvert le 12 mars 2021 »
     (sa toute première écoute sur la plateforme choisie).
   - Pour suivre l'évolution, chaque élément indique sa place l'année d'avant : « 3ᵉ en 2025 » (même
     au-delà de 100 : « ↑ 406ᵉ en 2025 »), « = 1ᵉʳ en 2025 » s'il garde sa place ; absent l'année d'avant :
     « nouveau » s'il est écouté pour la toute première fois cette année, sinon « de retour » (corrigé le
     2026-12-04 à la demande de Sayyll : « nouveau » s'affichait pour tout ce qui sortait du top 100).
   - Toucher un élément ouvre sa fiche (la même que sur la page principale), limitée à cette année.
4. **Tes genres** : les 10 genres les plus écoutés de l'année (puces, comme la page principale).
5. **Découvertes**
   - Le nombre d'artistes écoutés pour la première fois cette année.
   - Les 5 plus écoutés d'entre eux ; le premier en grand : « Ta plus belle découverte ».
6. **Records**
   - Ton jour record (date et écoutes).
   - Ton mois record.
   - Ta plus longue série avec ton artiste n°1 : « 47 jours d'affilée avec aespa » (Replay), avec les dates
     de début et de fin.
7. **L'âge de ta musique** (idée de l'« âge d'écoute » de Wrapped 2025)
   - « Ta musique a en moyenne 1,8 an » : moyenne, sur les écoutes de l'année, de (année − année de sortie
     de l'album).
   - « Ton époque : 2022 – 2026 » : les 5 années de sortie qui réunissent le plus d'écoutes.
   - « Sorties de l'année : 42 % de tes écoutes ».
   - Ton plus ancien titre écouté au moins 3 fois cette année (titre, artiste, année de sortie).
   - Les écoutes sans album connu (une partie de YouTube Music, de YouTube) ne comptent pas ici ; s'il en
     reste moins de 10, la partie est cachée.
8. **Tes années** (pour l'évolution)
   - Une ligne par année, de la plus récente à la plus ancienne : année, barre des écoutes, nombre
     d'écoutes, artiste n°1 (photo), ses écoutes et son titre le plus écouté.
   - L'année affichée est mise en avant ; l'année en cours porte « en cours ».
   - Toucher une ligne affiche le récap de cette année (retour en haut de page).

### Règles communes

- Années en heure du téléphone, du 1ᵉʳ janvier 0:00 au 1ᵉʳ janvier suivant 0:00 (exclu), comme les autres
  périodes du site.
- Le récap suit le menu des plateformes : « Toutes » = Spotify + Apple Music + YouTube Music ; YouTube reste
  à part et n'apparaît que si on le choisit.
- Titres « Unknown track name » : comptés partout sauf dans les tops titres, comme ailleurs.
- Une année sans aucune écoute sur la plateforme choisie (Apple Music en 2019) : « Aucune écoute sur Apple
  Music en 2019 », la partie « Tes années » reste affichée.
- Fichier injoignable : même message d'erreur avec « Réessayer » que la page principale.
- Apparition en douceur de chaque partie en descendant ; rien ne bouge si le téléphone demande moins
  d'animations (`prefers-reduced-motion`).
- Mêmes couleurs, polices et cartes que le site (fond `#1e1f23`, menthe `#3ee4a1`, Sora + Inter). Sur
  téléphone, tout tient en largeur, sans défilement de côté.

## Approches

1. **Tout calculer dans le navigateur, comme le reste du site** (choisie). Le récap lit le même fichier des
   écoutes et respecte le menu des plateformes et les écoutes arrivées depuis la mise en ligne.
2. Récap préparé à l'avance pendant la mise en ligne de la nuit (un fichier par année) : page un peu plus
   rapide, mais une version par plateforme à fabriquer, et les écoutes du jour absentes. Écartée.

Pour la forme : **page récap** (choix 2 de Sayyll), plutôt qu'une histoire en diapos (choix 1) : mieux pour
suivre une évolution et y revenir souvent.

## Comment

- **Année de sortie des albums** :
  - `sync/statsfm.js` `fetchCatalog` garde aussi l'année de sortie (`releaseDate` de stats.fm, en ms →
    année UTC ; absente = `null`).
  - `sync/dataset.js` écrit les albums `[nom, pochette, artiste, id stats.fm, année]` (0 si inconnue). Le
    fichier reste en v2 : un ancien fichier sans année se lit encore (année inconnue).
  - `src/data/dataset.js` `decode` et `addLive` remplissent `album.year`. Coût : ≈ +10 Ko compressé.
- **Calculs** dans `src/data/recap.js`, à partir de `platformView` :
  - `recap(ds, year, now)` → chiffres, mois, tops (avec la place de l'année d'avant), genres, découvertes,
    records, âge de la musique ;
  - `years(ds, now)` → une ligne par année.
  - Les bornes viennent de `rangeBounds({ from: "AAAA-01-01", to: "AAAA-12-31" })`. `top` et `genres`
    existants sont réutilisés.
  - `src/api/stats.js` gagne `fetchRecap(year, { platform, now })` et `fetchYears({ platform, now })`.
- **Page** :
  - `src/components/Recap.jsx` (et ses petites parties) ;
  - `App` affiche la page principale ou le récap selon l'adresse (`#recap`), et garde un seul menu
    Plateforme partagé ;
  - la fiche (`DetailPanel`) s'ouvre aussi depuis le récap, avec la période `{ from: "AAAA-01-01", to:
    "AAAA-12-31" }` et la phrase « en 2025 ».
- Composants React sans bibliothèque, pour pouvoir les copier plus tard dans le site aespa.

## Précisions (relecture)

- Titres / artistes / albums différents : comme `top(...).total` (titres « Unknown track name » exclus).
  Jours d'écoute : jours (heure du téléphone) avec au moins une écoute, sur les jours de l'année écoulés.
- Pourcentage arrondi à l'unité ; « autant qu'en 2025 » à 0 %.
- Place de l'année d'avant : classement complet (pas seulement le top 100) de **toute** l'année d'avant,
  même pour l'année en cours.
- Récap : les noms et titres longs vont à la ligne au lieu d'être coupés par « … » (demandé le 2026-12-04).
- Série avec l'artiste n°1 : jours consécutifs de l'année avec au moins une écoute où il est crédité (comme
  le top artistes). À égalité, la plus récente.
- Découverte : artiste dont la toute première écoute (vue de la plateforme choisie) tombe dans l'année.
- Âge : une sortie postérieure à l'écoute (pré-écoute) compte 0 an. « Ton époque » : 5 années de sortie
  consécutives qui réunissent le plus d'écoutes ; à égalité, les plus récentes.
- « Tes années » : de la première année avec une écoute sur la plateforme choisie à l'année en cours ;
  le menu Année va toujours de la première écoute du site (2018) à l'année en cours.
- Fiche ouverte depuis le récap puis bouton retour : la fiche se ferme, on reste sur le récap. Retour
  depuis le récap : page principale.
- Données d'exemple (`npm run dev:mock`) : leurs albums ont aussi une année de sortie.

## Laissé au constructeur

- Mise en forme exacte des parties et du bouton « Ton récap ».
- Découpage des composants et des calculs.
- Animation exacte d'apparition.
- Découpage en tâches.

## Choix faits par Claude (à vérifier par Sayyll)

- Ouverture sur l'année en cours, sauf en janvier.
- Comparaison de l'année en cours aux mêmes dates de l'année d'avant.
- Place de l'année d'avant à côté de chaque élément des tops.
- « Âge de ta musique » calculé comme ci-dessus : Wrapped donne un âge de personne, ce qui demande ta date de
  naissance et la comparaison avec d'autres auditeurs.
- Une seule fiche et un seul menu Plateforme pour les deux pages.
