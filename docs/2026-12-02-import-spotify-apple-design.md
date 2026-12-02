# Import de l'historique Spotify et Apple Music — design court (approuvé le 2026-12-02)

**Pourquoi :** que les anciennes écoutes Spotify et Apple Music comptent dans le site, comme l'historique YouTube Music. Import fait une seule fois (pas d'import manuel répété).

**Ce qui existe déjà :** le site lit seulement ListenBrainz. Spotify est connecté à ListenBrainz (« enregistrer l'historique ») : les nouvelles écoutes Spotify arrivent seules. La connexion Apple Music de ListenBrainz sert uniquement à écouter dans le lecteur de listenbrainz.org (vérifié dans le code de ListenBrainz : seule option « Play music on ListenBrainz », pas d'importeur Apple) : elle n'enregistre pas les écoutes de l'appli Apple Music.

**Approches envisagées (pour Apple Music) :**
- **A. Convertisseur à côté du site** (`tools/`, comme `ytm_to_scrobblerlog.py`) : le fichier Apple est converti en `.log` Audioscrobbler, importé dans ListenBrainz. **Choisie** : rapide, méthode déjà éprouvée, le site ne change pas.
- B. Page « Importer » dans le site (conversion dans le navigateur, téléchargement du `.log`) : autonome, mais plus de travail pour une page utilisée une fois, à emporter ensuite dans le site aespa.
- (Écartée) Envoi direct des écoutes depuis le site avec le jeton ListenBrainz : gestion d'un secret dans une page publique.

**Spotify :** rien à coder. ListenBrainz importe directement le `.zip` « Historique de streaming étendu » (service « Spotify »). Précaution : arrêter l'import au jour de la connexion de Spotify pour éviter les doublons. Marche à suivre dans le README.

**Apple Music :** `tools/apple_music_to_scrobblerlog.py`, mêmes règles que YouTube Music (écoutes de moins de 30 s retirées, noms nettoyés), sortie importée avec « Audioscrobbler/Rockbox ». **Écrit quand le vrai fichier d'export arrive** (demandé le 2026-12-02 sur privacy.apple.com, « Informations sur Apple Media Services ») : le format a changé plusieurs fois selon les années (certains exports n'ont pas le nom des artistes dans le fichier d'activité), il faut le voir avant de choisir quel fichier lire.

**Non-objectifs :** modifier le site ; écoutes Apple Music à venir (dépend de l'appareil, sujet à part) ; minutes d'écoute.

**Mes choix :** design dans `docs/` comme les précédents ; aujourd'hui seulement le README (et `CLAUDE.md`) ; le convertisseur Apple attend le fichier.
