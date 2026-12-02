# Mon stats.fm perso — design

## Pourquoi
Avoir l'équivalent de stats.fm, mais qui compte aussi les écoutes YouTube Music (stats.fm ne gère que Spotify et Apple Music). Usage personnel : un seul utilisateur, pas de comptes.

## Objectifs
- Classements à la stats.fm : **top titres, top artistes, top albums**, avec nombre d'écoutes et rang.
- Choix de la période : cette semaine, ce mois-ci, 3 mois (trimestre), 6 mois, cette année, depuis toujours.
- Écoutes de YouTube Music, Spotify et Apple Music réunies.
- Stats à jour sans rien faire (pas de fichier à redéposer).
- Liste des écoutes récentes.

## Non-objectifs (pour cette version)
- Plusieurs utilisateurs, comptes, connexion.
- Minutes d'écoute (l'historique YouTube Music n'a pas les durées : chiffres faux).
- Fonctions sociales, amis, comparaisons.
- Intégration dans le site aespa (prévue plus tard).

## Anti-objectifs
- Devoir exporter/importer des fichiers à la main pour voir ses stats à jour.
- Des chiffres faux présentés comme exacts.

## Contraintes
- Une page publiée sur claude.ai ne peut pas appeler d'autres sites → le site doit être hébergé ailleurs (GitHub Pages ou Vercel, gratuit).
- Les stats viennent de l'API publique ListenBrainz (CORS autorisé, pas de clé nécessaire pour un profil public). Les classements sont recalculés par ListenBrainz environ une fois par jour.
- Périodes disponibles = celles de ListenBrainz (`this_week`, `this_month`, `quarter`, `half_yearly`, `this_year`, `all_time`…) ; pas de « 4 dernières semaines » exactes.

## Approches envisagées
- **A. Site en ligne branché sur ListenBrainz** — à jour automatiquement ; il faut le mettre en ligne soi-même. **Choisie** : c'est ce qui fait l'intérêt de stats.fm.
- B. Page sur claude.ai alimentée par fichiers d'export — rien à héberger, mais il faut redéposer un export à chaque fois.
- C. Pages de stats de ListenBrainz telles quelles — rien à construire, mais pas l'expérience stats.fm.

## Décisions prises avec toi
- Approche A.
- Site indépendant, à intégrer plus tard au site aespa.
- Classements par nombre d'écoutes.

## Mes choix (à corriger si besoin)
- **Techno : React + Vite**, même famille que le site aespa, pour que les composants se déplacent facilement plus tard. Aucune base de données ni serveur : tout se fait dans le navigateur.
- **Nom d'utilisateur ListenBrainz dans un fichier de config**, une seule ligne à changer.
- **Look : sombre, mise en page inspirée de stats.fm** (onglets Titres / Artistes / Albums, sélecteur de période, grandes pochettes pour le top 3, liste numérotée ensuite).
- **Pochettes** via Cover Art Archive (lié à ListenBrainz). ListenBrainz ne fournit pas de photo d'artiste : pour un artiste, j'affiche la pochette de son album le plus écouté, sinon ses initiales.
- **Titres non reconnus** par ListenBrainz (fancams, covers YouTube) : affichés quand même, sans pochette.
- **Mise en ligne : GitHub Pages**, avec un guide pas à pas.

## Mise en place côté sources (hors code du site)
- YouTube Music, historique : import du fichier `.log` déjà créé.
- YouTube Music, en continu : Web Scrobbler (ordinateur) / Pano Scrobbler (Android) vers ListenBrainz.
- Spotify : connexion directe dans les réglages ListenBrainz.
- Apple Music : selon l'appareil utilisé (à voir au moment de la mise en place).

## Laissé au builder
- Découpage des composants, gestion du chargement et des erreurs (profil introuvable, stats pas encore calculées), mise en cache légère côté navigateur, affichage mobile.
