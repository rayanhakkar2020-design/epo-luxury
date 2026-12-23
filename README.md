# EPO LUXURY – application clients

Site statique (aucune compilation) pour faire comprendre le travail d'EPO LUXURY à ses clients.

- **`index.html` – « Nos rendus »** : application à faire glisser, comme des stories.
  Haut/bas pour changer de rendu, gauche/droite pour parcourir les photos du chantier.
  Filtres par famille, écran « Tous » en vignettes. Installable sur téléphone
  (« Ajouter à l'écran d'accueil ») et consultable hors ligne.
- **`configurateur.html` – maquette 3D** : la pièce du client avec le sol choisi, puis la demande de devis.
  Chaque rendu de l'application s'ouvre ici avec `?style=<id>`.

## Rendus 3D photoréalistes

Générés avec Blender (Cycles) : voir [docs/blender.md](docs/blender.md).

## Ajouter un rendu

1. Mettre les photos (≈1400 px, JPEG) dans `assets/img/realisations/`.
2. Optionnel : une texture du sol vue de dessus dans `assets/textures/`.
3. Ajouter une entrée dans `assets/js/styles.js`.
4. Générer son rendu 3D : `node tools/blender/render-all.mjs <id>` (voir docs/blender.md).
5. `npm test` vérifie que toutes les photos, textures et rendus existent.

## Lancer en local

```sh
npm start   # http://localhost:8080
npm test
```
