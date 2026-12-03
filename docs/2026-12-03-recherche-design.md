# Recherche — design

Approuvé par Sayyll le 2026-12-03 (« oui vas-y »). Taille : petite fonctionnalité.

## Pourquoi
Sayyll veut retrouver un titre, un album ou un artiste précis, même s'il n'est pas dans les tops (les carrousels ne montrent que les 100 premiers de la période), et savoir **combien de fois** et **quand** il l'a écouté.

## Objectifs
- Une loupe en haut de la page : on tape un nom, les résultats s'affichent en trois groupes, Titres / Artistes / Albums.
- Choisir un résultat ouvre une **fiche** par-dessus la page :
  - nombre d'écoutes **depuis toujours** et **sur la période choisie** en haut de la page ;
  - date de la **première** et de la **dernière** écoute ;
  - **une barre par mois**, du mois de la première écoute jusqu'à aujourd'hui ;
  - les **10 dernières écoutes** (date et heure ; pour un artiste ou un album, avec le titre écouté).
- Bonus : cliquer une carte des tops (titre, artiste, album) ouvre la même fiche.

## Non-objectifs
- Pas de page à part ni d'adresse propre par fiche (le site reste une seule page).
- Pas de minutes (l'historique YouTube Music n'a pas de durées).
- Pas de liste complète des écoutes, pas de « top titres de l'artiste » dans la fiche.
- Pas de fusion des doublons : 109 titres existent en plusieurs exemplaires (single / album) et 69 noms d'artistes en double ; ils restent séparés, comme dans les tops et sur stats.fm.
- Les lignes « Écoutes récentes » ne deviennent pas cliquables.

## Anti-objectifs
- Une recherche qui rame ou fige la page pendant la frappe.
- Abîmer la page actuelle (tops, horloge, périodes).

## Approches
1. **Loupe en haut + fiche par-dessus la page** — choisie par Sayyll, avec le bonus des cartes cliquables. Les stats restent en place dessous ; facile à recopier dans le site aespa.
2. Section « Recherche » dans la page, fiche affichée sur place : plus simple, mais allonge la page et la fiche se perd au milieu.
3. Une page par titre / album / artiste avec son adresse : plus de travail et contraire au choix « une seule page ».

## Décidé avec Sayyll
- Contenu de la fiche : nombre d'écoutes + première / dernière écoute + barres par mois + 10 dernières écoutes.
- Approche 1 + cartes des tops cliquables.

## Mes choix (Sayyll peut les corriger)
- Recherche dans **toute l'histoire** (pas seulement la période), sans tenir compte des majuscules ni des accents, sur un **morceau du nom** (« super » trouve Supernova), dès le premier caractère (coréen, japonais).
- Jusqu'à **5 résultats par groupe** : d'abord les noms qui commencent par le texte tapé, puis les plus écoutés. Chaque résultat : image, nom, artiste (titres et albums), nombre d'écoutes. « Aucun résultat » si rien ne correspond.
- Clavier : ↑ ↓ pour choisir, Entrée pour ouvrir, Échap pour effacer / fermer.
- Les titres « Unknown track name » n'apparaissent pas dans la recherche (comme dans le top titres).
- Dates en français : « 13 mai 2024 » ; la dernière écoute ajoute « il y a 3 jours » ; écoutes listées « 2 déc. 2026 à 21:14 » (heure du navigateur).
- Barres : le début de chaque année est marqué ; survoler ou toucher une barre affiche « mai 2024 : 120 écoutes ».
- Fiche : fermée par ✕, Échap, un clic à côté, ou le bouton retour du téléphone ; plein écran sur téléphone.
- Le chiffre « sur la période » suit la période choisie au moment d'ouvrir la fiche (la fiche couvre la page : on ne change pas de période pendant qu'elle est ouverte).
- Les écoutes ajoutées en direct depuis stats.fm comptent, comme partout sur le site.
- Tant que les écoutes ne sont pas chargées, la loupe affiche « Chargement… » ; si le fichier est injoignable, le message d'erreur habituel.

## Pour le constructeur
- Tout se calcule dans le navigateur à partir du jeu de données déjà chargé (`getDataset`) : 305 000 écoutes, 16 000 titres, 5 900 artistes, 6 000 albums. Objectif : moins de 50 ms par frappe et par fiche.
- L'index de recherche (noms simplifiés + total d'écoutes de chaque titre, artiste, album) se calcule une fois par jeu de données.
- Les éléments des tops portent désormais leur type et leur identifiant pour ouvrir la bonne fiche (les noms ne suffisent pas : doublons).
- Composants React sans bibliothèque, dans le style actuel (`src/styles.css`). Accessibilité : la loupe suit le modèle « combobox » (liste de résultats annoncée), la fiche est une boîte de dialogue (focus dedans, rendu au bouton d'origine à la fermeture).
