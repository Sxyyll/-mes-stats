# Fiches artiste, titre et album : graphiques et plus d'infos

Demandé par Sayyll le 2026-12-04 : « Retravaille les cartes d'artiste, musique et album pour avoir des
graphiques et plus d'infos ». Précisé : « Les musiques les plus écoutées surtout, mais ajoute tes idées
aussi ». Période : **choix 3** (un interrupteur dans la fiche).

« Carte » = la fiche qui s'ouvre quand on touche un artiste, un titre ou un album (tops de la page principale,
recherche, récap). Les petites cartes des rangées ne changent pas.

## Pourquoi

En ouvrant un artiste, un album ou un titre, voir **ce qu'on en écoute le plus** et **comment on l'écoute**
(quand, sur quelle plateforme, depuis quand), au lieu d'un simple total.

## Objectifs

- Les titres les plus écoutés en vedette dans les fiches artiste et album.
- Plus de chiffres et de graphiques, sur le même modèle pour les trois sortes de fiche.
- Un interrupteur « Depuis toujours / la période d'où l'on vient » en haut de la fiche.

## Hors sujet (non-objectifs)

- Minutes ou heures d'écoute : tout en **nombre d'écoutes** (YouTube Music n'a pas de durées).
- Réunir les versions d'un même titre ou album (« Rich Man » de l'EP et de l'album restent séparés, comme partout).
- Informations venues d'ailleurs (biographie, popularité, abonnés) : absentes des données.
- Une adresse propre à chaque fiche, une image à partager.

## Ce qui serait raté même si ça marche

- Une fiche lente à s'ouvrir ou à changer de période (au-delà d'≈ 0,3 s, même pour aespa : 115 000 écoutes).
- Des titres les plus écoutés qui ne collent pas au top titres de la page pour la même période et la même
  plateforme.
- YouTube compté dans « Toutes les plateformes ».
- Une fiche qui déborde ou se lit mal sur téléphone.
- L'interrupteur qui change la période de la page derrière la fiche.

## Ce qui change pour Sayyll

### L'interrupteur de période

- Sous l'en-tête, deux boutons côte à côte : **« Depuis toujours »** et la période d'où l'on vient
  (« 4 semaines », « Cette année », « 2025 » depuis le récap, « Dates choisies »…).
- La fiche s'ouvre sur la période d'où l'on vient. Venue de « Depuis toujours » : pas d'interrupteur.
- Il change : la place dans le classement, les chiffres clés, les titres et albums les plus écoutés, les
  plateformes, les heures, les dernières écoutes.
- Il ne change pas : les graphiques par mois et par année (toujours depuis la première écoute : c'est
  l'évolution ; les mois de la période choisie y sont en menthe), la première et la dernière écoute.
- Il ne touche pas à la période de la page. Fermer puis rouvrir une fiche repart de la période d'où l'on vient.

### Le contenu de la fiche (dans l'ordre)

1. **En-tête** : photo ou pochette, sorte (Artiste / Titre / Album), nom, artiste.
   - Titre : son album et l'année de sortie ; album : l'année de sortie.
   - La place : « n°1 de tes artistes depuis toujours », « n°5 de tes titres ces 4 dernières semaines ».
     Pas de place sans écoute sur la période, ni pour un titre « Unknown track name ».
2. **Chiffres clés** (tuiles comme sur la page) : écoutes ; titres différents (artiste, album) ; jours
   d'écoute ; jour record (date et écoutes) ; plus longue série (« 34 jours d'affilée »).
   - Titre : à la place des titres différents, sa place chez l'artiste : « 2ᵉ titre d'aespa » (1ᵉʳ artiste
     crédité).
   - En dessous, comme aujourd'hui : première écoute le …, dernière écoute le … (il y a …).
3. **Tes titres les plus écoutés** (artiste : les 10 premiers ; album : tous les titres écoutés de l'album) :
   rang, pochette, titre, barre proportionnelle, nombre d'écoutes. Toucher un titre ouvre sa fiche.
4. **Ses albums les plus écoutés** (artiste seulement) : les 5 premiers, avec pochette, année et écoutes.
   Toucher ouvre la fiche de l'album.
5. **Écoutes par mois** : le graphique actuel, mois de la période en menthe.
6. **Écoutes par année** : une barre par année, de la première écoute à aujourd'hui, avec le nombre.
7. **Plateformes** (seulement avec « Toutes les plateformes ») : Spotify, Apple Music, YouTube Music, en une
   barre partagée avec nombres et pourcentages.
8. **Heures d'écoute** : la rosace de la page principale pour cet élément, « surtout vers 1 h ».
9. **Dernières écoutes** : les 10 dernières, jusqu'à la fin de la période choisie (avec le titre pour un
   artiste ou un album, comme aujourd'hui).

Aucune écoute sur la période choisie : « Aucune écoute ces 4 dernières semaines » à la place des parties 2 à 4
et 7 à 9 ; les graphiques par mois et par année restent.

### Règles communes

- La fiche suit le menu Plateforme, comme aujourd'hui ; YouTube reste à part.
- Mêmes comptes que les tops de la page : « Unknown track name » compté partout sauf dans les titres, versions
  séparées, artiste compté sur tous les titres où il est crédité.
- Toucher un titre ou un album dans une fiche ouvre sa fiche en gardant le choix de l'interrupteur ; le bouton
  retour du téléphone revient à la fiche d'avant, ✕ ferme tout.
- Téléphone : fiche en plein écran, comme aujourd'hui. Ordinateur : fiche plus large qu'aujourd'hui pour les
  graphiques.
- Mêmes couleurs, polices et cartes que le site. Rien ne déborde sur le côté.

## Approches

1. **Tout calculer dans le navigateur à l'ouverture de la fiche, graphiques faits maison** (choisie) : comme
   le reste du site ; réutilise les barres par mois et la rosace ; suit les plateformes, les dates choisies et
   les écoutes arrivées depuis la mise en ligne.
2. Une bibliothèque de graphiques (Recharts, Chart.js) : écartée. Le projet garde des composants sans
   bibliothèque pour pouvoir les copier dans le site aespa, et elle alourdirait la page.
3. Fiches préparées pendant la mise en ligne de la nuit : écartée. 16 000 titres × périodes × plateformes, et
   les dates choisies seraient impossibles.

## Comment

- **Calculs** : `detail(ds, kind, id, from, now, to)` (`src/data/search.js`, ou un module `src/data/detail.js`)
  s'enrichit, en un passage sur les écoutes de l'élément :
  - depuis toujours : écoutes par mois et par année, première et dernière écoute ;
  - sur la période : écoutes, titres différents, jours, jour record, série, écoutes par titre, par album, par
    plateforme, par heure, dernières écoutes jusqu'à `to` ;
  - la place vient de `top(ds, entité, from, to, Infinity)` (même ordre que les tops) ; la place d'un titre chez
    son artiste, des écoutes de ce 1ᵉʳ artiste sur la période.
- `fetchDetail(kind, id, range, { platform, now })` ne change pas ; la fiche l'appelle avec la période de
  l'interrupteur.
- **Page** : `DetailPanel` réorganisé ; petits composants nouveaux (interrupteur, liste classée avec barres,
  barres par année, plateformes) ; `MonthBars` peut mettre des mois en menthe ; `ListeningClock` et
  `StatTiles` réutilisés. `App` garde une pile de fiches pour le bouton retour.

## Précisions

- Jour record et série : jours en heure du téléphone, mêmes règles que le récap (série : à égalité, la plus
  récente).
- Plateformes : nombres de la période ; une plateforme sans écoute n'apparaît pas.
- Heures : cachées sous 10 écoutes sur la période (trop peu pour dire quelque chose).

## Laissé au constructeur

- Mise en forme exacte de chaque partie et de l'interrupteur.
- Découpage des composants et des calculs, découpage en tâches.

## Choix faits par Claude (à vérifier par Sayyll)

- Graphiques par mois et par année toujours depuis toujours, mois de la période en menthe.
- Première et dernière écoute toujours depuis toujours.
- 10 titres pour un artiste, tous ceux écoutés pour un album, 5 albums pour un artiste.
- Plateformes cachées quand une seule plateforme est choisie ; heures cachées sous 10 écoutes.
- « Dates choisies » comme nom du bouton pour des dates choisies.
- Bouton retour : fiche d'avant ; fiche plus large sur ordinateur.
