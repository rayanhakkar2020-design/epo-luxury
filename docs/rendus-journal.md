# Amélioration des rendus 3D, jour après jour

Une séance par jour : on prend la **première case non cochée**, on l'améliore, on rend les sols concernés,
on compare aux photos de chantier (méthode dream-loop : rendu → critique → correction), puis on propose
le résultat en demande de fusion. Rien n'est mis en ligne sans l'accord d'EPO LUXURY.

Outils : `tools/blender/render_floor.py` (scène), `tools/blender/render-all.mjs` (rendu), `docs/blender.md`.
Référence visuelle : `assets/img/realisations/` (photos réelles).

## À faire (par ordre de priorité)

- [x] **Extérieur derrière la baie** : remplacer l'aplat lumineux par un ciel en dégradé et une silhouette de jardin floue, pour des reflets plus crédibles dans la résine.
- [ ] **Netteté du premier plan** : ajouter une micro-variation procédurale (nuances, fines veines) par-dessus la texture photo, pour masquer le flou des textures 1024 px près de la caméra.
- [ ] **Pièce adaptée à chaque rendu** : mobilier simple selon « Idéal pour » (canapé pour un séjour, fauteuils de coiffure pour l'émeraude, voiture pour les paillettes), pour donner l'échelle.
- [ ] **Deuxième point de vue** : un gros plan rasant du sol par rendu (reflets, profondeur de la résine), ajouté au carrousel.
- [ ] **Lumière du jour** : rayons de soleil par la baie et le puits (lumière solaire orientée), ombres portées au sol.
- [ ] **Murs et plafond** : légère texture de peinture, joint creux au plafond, interrupteurs et prise, comme sur les chantiers.
- [ ] **Couleur fidèle** : comparer la teinte moyenne du sol rendu à celle de la photo de chantier, corriger l'exposition ou la balance par rendu.
- [ ] **Résolution** : rendu 1080 × 1350 et compression WebP/JPEG optimisée, si le temps de rendu reste raisonnable.

## Journal

- 2026-12-23 : première série de 12 rendus (pièce type, puits de lumière, baie, spots, résine vernie).
- 2026-12-23 (séance 1) : extérieur réaliste derrière la baie (ligne d'arbres irrégulière, horizon clair, ciel bleu), calé en hauteur réelle (mètres) ; il se reflète dans les sols foncés. À revoir : feuillage encore uni de près, ajouter du relief.
