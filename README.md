# Mes stats

Mon stats.fm perso, pour YouTube Music, Spotify et Apple Music : nombre d'écoutes, titres / artistes / albums différents, top genres, top titres, top artistes, top albums, horloge d'écoute et écoutes récentes.
Les données viennent de mon profil ListenBrainz (`Sayyll`), le site se met à jour tout seul.

## 1. Brancher tes écoutes sur ListenBrainz

Tout passe par ListenBrainz : le site ne fait qu'afficher ce qui s'y trouve.

- **Ton ancien historique YouTube Music** : sur listenbrainz.org, menu de ton profil → *Paramètres* → *Écoute d'importation*. Choisis **Audioscrobbler/Rockbox** et envoie le fichier `youtube-music-historique.log`.
- **Spotify** : *Paramètres* → *Services de connexion* → connecte Spotify. Les nouvelles écoutes arrivent automatiquement. (Pour l'historique complet, demande ton « historique de streaming étendu » à Spotify, puis importe le .zip avec le service **Spotify**.)
- **YouTube Music, à partir de maintenant** :
  - sur ordinateur : l'extension **Web Scrobbler** (Chrome ou Firefox), connectée à ListenBrainz ;
  - sur Android : l'appli **Pano Scrobbler**, connectée à ListenBrainz.
- **Apple Music** : dépend de l'appareil (Pano Scrobbler sur Android, une appli de scrobbling sur Mac). Sur iPhone, c'est plus limité.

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
