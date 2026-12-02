# Import Spotify / Apple Music (partie docs) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expliquer dans le README comment importer l'historique Spotify et préparer Apple Music, et mettre `CLAUDE.md` à jour.

**Architecture:** Documentation seulement. Le site ne change pas ; le convertisseur Apple Music (`tools/apple_music_to_scrobblerlog.py`) fera l'objet d'un plan séparé quand le fichier d'export sera arrivé.

**Tech Stack:** Markdown.

**Spec:** `docs/2026-12-02-import-spotify-apple-design.md`

## Global Constraints

- Français simple : l'utilisateur n'est pas développeur.
- Spotify : import du `.zip` « Historique de streaming étendu » avec le service « Spotify » de ListenBrainz ; date de fin = jour de la connexion de Spotify pour éviter les doublons.
- Apple Music : la connexion ListenBrainz sert seulement à écouter dans le lecteur de listenbrainz.org, elle n'enregistre pas les écoutes de l'appli.
- Ne rien changer dans `src/`.

## Review Focus

- Lecteur qui a déjà connecté Spotify et importe tout le zip : le README doit dire où mettre la date de fin, et quoi faire si la page ne propose pas de dates (importer quand même ; les doublons éventuels se limitent à la période après la connexion).
- Lecteur qui demande « Données de compte » au lieu de « Historique de streaming étendu » : le README nomme la bonne case.
- Lecteur qui croit que connecter Apple Music suffit : le README le contredit explicitement.

---

### Task 1: README et CLAUDE.md

**Files:**
- Modify: `README.md` (section « 1. Brancher tes écoutes sur ListenBrainz », puces Spotify et Apple Music)
- Modify: `CLAUDE.md` (« Comment ça marche » → Sources ; « À savoir » → imports)
- Add: `docs/2026-12-02-import-spotify-apple-design.md`, ce plan

- [ ] **Step 1: README, puce Spotify** — deux sous-puces : *nouvelles écoutes* (Services de connexion → Spotify → « enregistrer l'historique ») ; *ancien historique* (spotify.com → Compte → Confidentialité → « Historique de streaming étendu », jusqu'à 30 jours, pas « Données de compte » ; puis ListenBrainz → Paramètres → Écoute d'importation → service **Spotify** → le `.zip`, date de fin = jour de la connexion de Spotify).
- [ ] **Step 2: README, puce Apple Music** — *ancien historique* (privacy.apple.com → « Obtenir une copie de vos données » → « Informations sur Apple Media Services », jusqu'à 7 jours ; ListenBrainz ne lit pas ce fichier, il sera converti en `.log` comme YouTube Music, outil à venir) ; *nouvelles écoutes* (la connexion Apple Music de ListenBrainz sert seulement à écouter sur listenbrainz.org, elle n'enregistre pas l'appli ; il faut une appli de scrobbling selon l'appareil : à voir).
- [ ] **Step 3: CLAUDE.md** — Sources : préciser que la connexion Apple Music de ListenBrainz = lecture seulement (pas d'enregistrement). À savoir : ligne « Import Spotify : natif ListenBrainz (.zip historique étendu), date de fin = connexion Spotify » et « Import Apple Music : export demandé le 2026-12-02, convertisseur à écrire sur le vrai fichier (design `docs/2026-12-02-import-spotify-apple-design.md`) ».
- [ ] **Step 4: Vérifier** — Run: `npm test` → Expected: 47 tests passent (rien dans `src/` n'a bougé). Run: `git diff --stat` → seuls `README.md`, `CLAUDE.md`, `docs/` changent.
- [ ] **Step 5: Commit**

```bash
git add README.md CLAUDE.md docs/2026-12-02-import-spotify-apple-design.md docs/superpowers/plans/2026-12-02-import-spotify-apple.md
git commit -m "docs: steps to import Spotify and Apple Music history"
```
