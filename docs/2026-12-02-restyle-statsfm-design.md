# Restyle « comme stats.fm » — design court (approuvé le 2026-12-02)

**Pourquoi :** retrouver l'expérience stats.fm (capture fournie) avec ses écoutes YouTube Music.

**Approche retenue :** une seule page longue comme stats.fm (plus d'onglets), alimentée par l'API ListenBrainz. Alternatives écartées : garder les onglets (ne ressemble pas à la référence) ; recalculer les minutes à partir de durées externes (pas de durées pour YouTube Music → chiffres faux).

**Contenu, de haut en bas :**
- En-tête « Mes stats » + pseudo ; menu déroulant de période à droite.
- Chiffres : écoutes (somme de `daily-activity`), titres / artistes / albums différents (`total_*_count`).
- Top genres : pastilles défilantes (somme de `genre-activity` par genre).
- Top titres, Top artistes (ronds), Top albums : carrousels avec ‹ › et bouton grille.
- Horloge d'écoute : rosace 24 barres, heure locale du navigateur (ListenBrainz donne l'UTC).
- Écoutes récentes.

**Non-objectifs :** minutes / heures d'écoute, 2e horloge en minutes, vraies photos d'artistes.

**Style :** fond gris très foncé, titres blancs très gras, sous-titres et graphiques vert menthe, pochettes carrées sans bordure, artistes en cercle.

**Mes choix :** chaque section charge et gère ses erreurs seule ; artistes illustrés par la pochette de leur album le plus écouté ; une section sans données (genres non calculés) affiche un message court au lieu de disparaître.
