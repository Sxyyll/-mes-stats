# Mes stats

Mon stats.fm perso, pour YouTube Music, Spotify et Apple Music : nombre d'écoutes, titres / artistes / albums différents, top genres, top titres, top artistes, top albums, horloge d'écoute et écoutes récentes.
Les données viennent de mon profil ListenBrainz (`Sayyll`), le site se met à jour tout seul.

## 1. Brancher tes écoutes sur ListenBrainz

Tout passe par ListenBrainz : le site ne fait qu'afficher ce qui s'y trouve.

- **Ton ancien historique YouTube Music** : sur listenbrainz.org, menu de ton profil → *Paramètres* → *Écoute d'importation*. Choisis **Audioscrobbler/Rockbox** et envoie le fichier `youtube-music-historique.log`.
- **Spotify, à partir de maintenant** : *Paramètres* → *Services de connexion* → connecte Spotify avec l'option qui enregistre ton historique. Les nouvelles écoutes arrivent toutes seules.
- **Ton ancien historique Spotify** (une seule fois) :
  1. Sur spotify.com, va dans *Compte* → *Confidentialité*, coche **Historique de streaming étendu** et envoie la demande. Attention : ce n'est pas la case « Données de compte », qui ne contient que la dernière année. Spotify peut mettre jusqu'à 30 jours à t'envoyer un mail avec le fichier (un .zip).
  2. Sur listenbrainz.org : *Paramètres* → *Écoute d'importation*, choisis le service **Spotify** et envoie le .zip tel quel, sans le décompresser.
  3. Si la page te demande des dates, mets comme date de fin le jour où tu as connecté Spotify à ListenBrainz : après ce jour-là, tes écoutes y sont déjà, et elles seraient comptées deux fois. Si elle ne demande pas de dates, importe quand même : les éventuels doublons ne concernent que la période après la connexion.
- **Ton ancien historique Apple Music** (une seule fois) :
  1. Sur privacy.apple.com, connecte-toi, choisis *Obtenir une copie de vos données*, coche **Informations sur Apple Media Services** et envoie la demande. Apple peut mettre jusqu'à 7 jours.
  2. ListenBrainz ne sait pas lire ce fichier : il faut d'abord le transformer en fichier .log, comme pour YouTube Music. L'outil pour ça sera ajouté dans `tools/` quand on aura le fichier sous les yeux, car son contenu change selon les comptes.
  3. Ensuite, comme pour YouTube Music : *Écoute d'importation* → **Audioscrobbler/Rockbox** → le fichier .log.
- **YouTube Music, à partir de maintenant** :
  - sur ordinateur : l'extension **Web Scrobbler** (Chrome ou Firefox), connectée à ListenBrainz ;
  - sur Android : l'appli **Pano Scrobbler**, connectée à ListenBrainz.
- **Apple Music, à partir de maintenant** : connecter Apple Music dans les *Services de connexion* de ListenBrainz **ne suffit pas**. Ça sert seulement à écouter de la musique sur le site listenbrainz.org ; ce que tu écoutes dans l'appli Apple Music n'est pas enregistré. Il faut une appli de scrobbling, qui dépend de l'appareil (Pano Scrobbler sur Android, une appli de scrobbling sur Mac). Sur iPhone, c'est plus limité.

ListenBrainz recalcule les classements environ une fois par jour, mais des écoutes importées peuvent mettre jusqu'à deux semaines à apparaître dans les classements. En attendant, le site affiche « Tes stats sont en cours de calcul » : c'est normal.

## 2. Mettre le site en ligne (gratuit, avec GitHub Pages)

1. Crée un compte sur **github.com** si tu n'en as pas.
2. Clique sur **New repository**, donne-lui un nom (par exemple `mes-stats`), laisse-le **Public**, puis **Create repository**.
3. Décompresse le zip du projet. Sur la page du dépôt vide, clique sur **uploading an existing file** et glisse **tout le contenu du dossier décompressé** (pas le dossier lui-même), y compris le dossier caché `.github`. Puis **Commit changes**.
   - Le zip ne contient que les fichiers utiles (une trentaine) : n'ajoute pas de dossier `node_modules` ou `dist` si tu en as un sur ton ordinateur.
   - Astuce : sur Mac, `Cmd + Maj + .` affiche les dossiers cachés ; sur Windows, *Affichage → Éléments masqués*.
   - Si le dossier `.github` n'apparaît pas dans le dépôt : **Add file → Create new file**, tape le nom `.github/workflows/deploy.yml`, colle le contenu de ce fichier, puis **Commit changes**.
4. Va dans **Settings → Pages**, et dans *Source* choisis **GitHub Actions**.
5. Va dans l'onglet **Actions**. Une première mise en ligne a sûrement échoué (croix rouge) : c'est normal, elle est partie avant l'étape 4. Clique sur **Mise en ligne** dans la colonne de gauche, puis sur **Run workflow** → **Run workflow**.
6. Attends 1 à 2 minutes. Quand c'est vert, ton site est à l'adresse `https://TON-PSEUDO-GITHUB.github.io/mes-stats/` (elle s'affiche aussi dans **Settings → Pages**).

Ensuite, chaque fois que tu modifies un fichier sur GitHub, le site se remet en ligne tout seul.

## Changer de profil

Ouvre `src/config.js` et change la ligne `export const LB_USER = "Sayyll";`.

## Pour bidouiller sur ton ordinateur (facultatif)

Il faut Node.js 20 ou plus.

```bash
npm install
npm run dev        # le site, avec tes vraies données ListenBrainz
npm run dev:mock   # le site avec des données d'exemple, sans internet
npm test           # les tests
```

## Plus tard : l'intégrer au site aespa

Le site est en React, sans bibliothèque d'interface : les composants de `src/components/` et le client `src/api/listenbrainz.js` peuvent être copiés tels quels dans un autre projet React.
