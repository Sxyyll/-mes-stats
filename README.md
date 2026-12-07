# Mes stats

Mon stats.fm perso, pour YouTube Music, Spotify et Apple Music : nombre d'écoutes, titres / artistes / albums différents, top genres, top titres, top artistes, top albums, horloge d'écoute et écoutes récentes.
Le site calcule lui-même ses classements, à partir de toutes mes écoutes, une par une.

La **loupe** en haut retrouve n'importe quel titre, artiste ou album (même hors des tops) ; sa fiche donne sa place dans ton classement, ses chiffres (écoutes, jours d'écoute, jour record, plus longue série), ses titres et albums les plus écoutés, des graphiques par mois, par année, par plateforme et par heure, et les 10 dernières écoutes. Un interrupteur passe de la période choisie à « Depuis toujours ». Cliquer une carte des tops (ou un titre dans une fiche) ouvre la même fiche ; le bouton retour revient à la fiche d'avant.

La partie **« Toi face aux autres fans »** donne tes meilleures places parmi les 1 000 plus gros auditeurs de chaque artiste, titre ou album sur stats.fm (4 semaines, 6 mois ou depuis toujours), et chaque fiche dit ta place (« n°61 des fans d'aespa sur stats.fm »). Le robot de la nuit les lit avec la clé de ton compte stats.fm (secret GitHub `STATSFM_TOKEN`) ; quand la clé expire, les places de la veille restent affichées avec leur date.

Le menu **période** propose « Cette semaine », « 4 semaines »… et **« Dates choisies… »** : deux cases « Du » et « Au » ouvrent le calendrier du téléphone, et toute la page (chiffres, tops, genres, horloge, écoutes récentes, fiches) ne compte que ces jours-là.

Le bouton **« Ton récap »**, en haut, ouvre une page façon Spotify Wrapped / Apple Music Replay (adresse `…/#recap`) : une année au choix (2018 → aujourd'hui) avec ses chiffres comparés à l'année d'avant (aux mêmes dates pour l'année en cours), une ligne par mois avec son n°1, les tops 5 avec leur place de l'année d'avant, les genres, les découvertes, les records (jour, mois, plus longue série avec ton artiste n°1), l'âge de ta musique (d'après l'année de sortie des albums) et « Tes années » pour voir l'évolution. Toucher une année, un titre, un artiste ou un album y mène ; le menu des plateformes marche aussi là.

Le menu **plateforme**, à côté de la période, limite toute la page (chiffres, tops, genres, horloge, écoutes récentes, recherche et fiches) à Spotify, Apple Music ou YouTube Music. Le choix **YouTube** montre à part la musique regardée dans l'application YouTube (clips, fancams, émissions) : ces écoutes ne comptent jamais dans « Toutes les plateformes ».

## 1. D'où viennent les chiffres

- **Spotify et Apple Music (iPhone et ordi)** : mon profil **stats.fm** (`sayyll`). Il doit rester **public**.
- **YouTube Music** : mon historique (31 418 écoutes, décembre 2023 → décembre 2026), rangé dans `data/youtube-music.json`. Pour ajouter les écoutes d'un nouvel export Google Takeout : `python3 tools/ytm_to_scrobblerlog.py watch-history.json sortie.log` puis `node sync/add-ytm.js sortie.log` (seules les écoutes après la dernière déjà rangée sont ajoutées).
- **YouTube** (à part) : la musique regardée dans l'application YouTube, rangée dans `data/youtube.json` (2 263 écoutes, décembre 2022 → novembre 2026 : clips, fancams, passages en émission, chansons « Topic » ; sans shorts, coulisses, reprises, vidéos quittées en moins de 30 s ni chaîne Fancam Bot). Pour un nouvel export Google Takeout : `npm run data` puis `node sync/add-youtube.js watch-history.json`.

Chaque nuit (vers 5 h), la mise en ligne refait le fichier de toutes les écoutes (`public/data/listens.json`, environ 308 000 écoutes, 1,5 Mo compressé, avec l'année de sortie des albums). En ouvrant le site, il ajoute les écoutes que stats.fm a enregistrées depuis : les classements sont à jour à quelques minutes près, sans attendre.

- Une écoute compte dès que stats.fm la connaît. Les heures des écoutes Apple Music sont approximatives (stats.fm en range souvent plusieurs à la même minute) : les classements restent justes, l'horloge d'écoute un peu moins.
- Quelques titres que stats.fm n'a pas reconnus (« Unknown track name », environ 9 000 écoutes en 2025) comptent pour leur artiste et leur album, mais pas dans le top titres.
- Si stats.fm ne répond pas, le site affiche le fichier de la nuit, et la mise en ligne de la nuit échoue (mail de GitHub) en gardant le site de la veille.

**ListenBrainz n'est plus nécessaire** : le site ne le lit plus. Le robot **Copie stats.fm** (onglet *Actions*) ne tourne plus tout seul ; tu peux encore le lancer à la main avec **Run workflow** pour mettre à jour la copie de tes écoutes sur ListenBrainz (il utilise le secret `LISTENBRAINZ_TOKEN`, que tu peux supprimer si tu n'en veux plus).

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

Ensuite, chaque fois que tu modifies un fichier sur GitHub, le site se remet en ligne tout seul, et il se remet aussi à jour chaque nuit.

- Si GitHub met la mise en ligne de la nuit en pause (bandeau dans l'onglet *Actions* après 60 jours sans changement dans le projet), clique sur **Enable workflow**. Normalement, elle se réactive elle-même à chaque passage.

## Changer de profil

Ouvre `src/config.js` et change les lignes `USER_NAME` (le nom affiché) et `STATSFM_USER` (le pseudo stats.fm). Le fichier `data/youtube-music.json` contient mon historique YouTube Music : vide sa liste (`{"listens":[]}`) pour un autre profil, de même que `data/youtube.json`.

## Pour bidouiller sur ton ordinateur (facultatif)

Il faut Node.js 20 ou plus.

```bash
npm install
npm run data       # fabrique le fichier de toutes les écoutes (à refaire pour avoir les dernières)
npm run dev        # le site, avec tes vraies données
npm run dev:mock   # le site avec des données d'exemple, sans internet
npm test           # les tests
```

Pour la copie sur ListenBrainz (facultatif) :

```bash
node sync/run.js   # un passage du robot (il faut LISTENBRAINZ_TOKEN=… devant)
node sync/make-log.js statsfm-historique.log   # refaire le fichier d'historique stats.fm
```

Si tu refais le fichier d'historique, recopie la ligne `SYNC_SINCE` qu'il affiche dans `sync/config.js` : c'est la limite entre le fichier et le robot.

## Plus tard : l'intégrer au site aespa

Le site est en React, sans bibliothèque d'interface : les composants de `src/components/`, les calculs de `src/data/` et `src/api/stats.js` peuvent être copiés tels quels dans un autre projet React (avec `sync/statsfm.js`, qu'ils utilisent pour lire stats.fm).
