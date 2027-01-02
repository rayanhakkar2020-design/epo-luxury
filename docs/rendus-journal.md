# Amélioration des rendus 3D, jour après jour

Une séance par jour : on prend la **première case non cochée**, on l'améliore, on rend les sols concernés,
on compare aux photos de chantier (méthode dream-loop : rendu → critique → correction), puis on propose
le résultat en demande de fusion. Rien n'est mis en ligne sans l'accord d'EPO LUXURY.

Outils : `tools/blender/render_floor.py` (scène), `tools/blender/render-all.mjs` (rendu), `docs/blender.md`.
Référence visuelle : `assets/img/realisations/` (photos réelles).

Lien de vérification (privé, même adresse à chaque séance) : https://claude.ai/artifact/AU7QgfpAxLbVPutNBH1Mp5 — généré par `node tools/blender/apercu.mjs <avant> .apercu "<séance>" "<changement>"`, puis republié.

## À faire (par ordre de priorité)

- [x] **Extérieur derrière la baie** : remplacer l'aplat lumineux par un ciel en dégradé et une silhouette de jardin floue, pour des reflets plus crédibles dans la résine.
- [x] **Netteté du premier plan** : ajouter une micro-variation procédurale (nuances, fines veines) par-dessus la texture photo, pour masquer le flou des textures 1024 px près de la caméra.
- [x] **Pièce adaptée à chaque rendu** : mobilier simple selon « Idéal pour » (canapé pour un séjour, fauteuils de coiffure pour l'émeraude, voiture pour les paillettes), pour donner l'échelle.
- [x] **Deuxième point de vue** : un gros plan rasant du sol par rendu (reflets, profondeur de la résine), ajouté au carrousel.
- [x] **Lumière du jour** : rayons de soleil par la baie et le puits (lumière solaire orientée), ombres portées au sol.
- [x] **Murs et plafond** : légère texture de peinture, joint creux au plafond, interrupteurs et prise, comme sur les chantiers.
- [x] **Couleur fidèle** : comparer la teinte moyenne du sol rendu à celle de la photo de chantier, corriger l'exposition ou la balance par rendu.
- [x] **Résolution** : rendu 1080 × 1350 et compression WebP/JPEG optimisée, si le temps de rendu reste raisonnable.

### Prochaines améliorations (proposées après la séance 8)

- [x] **Éclat de soleil sur les sols noirs** : un reflet de soleil visible dans la vue d'ensemble des sols foncés (noir & or, noir & vert, cuivre).
- [x] **Jardin en relief** : feuillage avec volume et profondeur, pour le gros plan où la baie se voit en grand.
- [x] **Mobilier plus détaillé** : coussins, plaids, objets de déco, pour que les pièces paraissent habitées.

### Prochaines améliorations (proposées après la séance 11)

- [x] **Halo de soleil adouci sur les sols clairs** : garder l'éclat sur les sols foncés sans voiler le marbre blanc dans la vue d'ensemble.
- [x] **Jardin plus naturel** : buissons moins réguliers (moins « boules de buis »), gazon texturé visible dans le gros plan.
- [x] **Ambiance du soir** : une troisième vue par sol, au crépuscule, lampes et spots allumés, pour montrer la résine sous lumière artificielle.

### Prochaines améliorations (proposées après la séance 14)

- [x] **Pointe des arbustes élancés** : supprimer le gris contre le ciel (feuillage plus dense en haut).
- [x] **Reflets des spots au sol le soir** : petites flaques de lumière plus marquées sous chaque spot sur les sols clairs.
- [x] **Mise en avant dans l'application** : un bouton « Jour / Soir » sur chaque carte pour basculer directement entre les deux ambiances.

### Prochaines améliorations (proposées après la séance 17)

- [ ] **Gros plan du soir** : une quatrième vue, le gros plan rasant sous les spots allumés (reflets chauds dans la résine de près).
- [ ] **Reflets des spots sur les sols foncés** : un léger halo autour des reflets, pour que la lumière du soir se lise aussi sur les résines noires.
- [ ] **Fondu Jour → Soir dans l'application** : passer d'une ambiance à l'autre en fondu enchaîné sur place, au lieu de faire glisser les images.

## Journal

- 2026-12-23 : première série de 12 rendus (pièce type, puits de lumière, baie, spots, résine vernie).
- 2026-12-23 (séance 1) : extérieur réaliste derrière la baie (ligne d'arbres irrégulière, horizon clair, ciel bleu), calé en hauteur réelle (mètres) ; il se reflète dans les sols foncés. À revoir : feuillage encore uni de près, ajouter du relief.
- 2026-12-24 (séance 2) : sols à texture photo plus nets au premier plan (photo agrandie ×2 et affinée au rendu, grain fin de résine en surimpression) ; proportions des photos respectées (blanc veiné, rosé, gris argent ne sont plus étirés). À revoir : la tache noire au premier plan du blanc & noir reste un peu molle.
- 2026-12-24 (séance 3) : mobilier par type de pièce (tools/blender/furniture.py), choisi d'après la première pièce « Idéal pour » : séjour, chambre, entrée, bureau, cuisine, salon de coiffure, garage, boutique. Meubles contre les murs, arêtes arrondies, lampadaire allumé. À revoir : mobilier encore simple (formes géométriques), meubles hauts de cuisine un peu isolés.
- 2026-12-24 (séance 4) : gros plan rasant de chaque sol (objectif 35 mm à 55 cm du sol, faible profondeur de champ), ajouté au carrousel après la vue de la pièce (« Rendu 3D · gros plan ») ; deux défauts révélés par le gros plan et corrigés : relief de surface ramené à 0,4 mm (il était d'un mètre, la résine paraissait froissée) et damier de compression des photos lissé avant l'affinage (option textureSoften pour le blanc & noir, photo la plus compressée). À revoir : jardin encore plat quand on le voit en grand dans le gros plan.
- 2026-12-25 (séance 5) : soleil de fin d'après-midi (24° au-dessus de l'horizon, de biais) qui entre par la baie et le puits : rayons découpés par les menuiseries, ombres portées des meubles ; vitre, décor extérieur et ciel du puits laissent passer ses rayons ; lumière d'ambiance baissée pour que le soleil ressorte. À revoir : sur les sols noirs le soleil se voit peu (physiquement normal, un sol noir absorbe) ; essayer un éclat de soleil dans le reflet.
- 2026-12-26 (séances 6 à 8, demandées d'une traite) : murs et plafond en peinture mate au grain de rouleau, joint creux sous le plafond, interrupteurs et prises ; couleurs comparées aux photos de chantier (sols colorés plus saturés grâce au rendu « AgX Punchy », paillettes moins claires, plus proches du garage photographié) ; résolution portée à 1080 × 1350 (56 % de pixels en plus), contrôlée par un test. Toutes les cases initiales sont cochées ; 3 nouvelles améliorations proposées ci-dessus.
- 2026-12-26 (séance 9) : éclat du soleil dans la résine. Le soleil (−4°, presque face à la baie) a maintenant son disque peint dans le ciel extérieur, dans la direction exacte de la lampe : la résine le reflète à travers la baie, ce qui donne enfin un éclat aux sols foncés (noir & or, noir & vert, cuivre) ; les rayons au sol sont plus droits. À revoir : le halo voile un peu les sols très clairs.
- 2026-12-27 (séance 10) : jardin en relief (tools/blender/garden.py). Pelouse, haie libre de buissons qui se chevauchent sur deux rangs, cinq arbres et trois arbustes en vrais volumes, éclairés par le soleil et par une lumière de ciel liée au seul jardin (liaison de lumière Cycles) : la pièce n'est pas plus éclairée. La toile de fond recule à 16 m et ne sert plus qu'au ciel et au lointain. Aucun arbre dans l'axe du reflet du soleil, pour garder l'éclat sur la résine. À revoir : les buissons restent un peu « boules de buis » ; un gazon plus texturé de près.
- 2026-12-28 (séance 11) : pièces habitées (tools/blender/decor.py). Tissus avec trame en relief et reflet velouté (canapé, lit, coussins) ; coussins terracotta, ocre et crème ; plaid plié ; livres, vase et branches sèches, bougie, coupe de fruits, flacons ambrés ; plante en pot dans le coin du fond. Tout est posé sur les meubles : le sol reste dégagé. À revoir : les objets restent simples de près (pas de gros plan sur eux). Toutes les cases sont cochées : 3 nouvelles améliorations proposées ci-dessus.
- 2026-12-29 (séance 12) : halo du soleil resserré (4° → 2,5°) et atténué (4 → 1,5), disque un peu moins fort (300 → 200). Sur les sols clairs la tache éblouissante rétrécit et les veines se lisent autour du reflet ; sur les sols foncés l'éclat reste net. À revoir : sur le blanc le reflet du soleil reste vif dans la vue d'ensemble, c'est la physique d'un sol miroir face au soleil.
- 2026-12-30 (séance 13) : jardin plus naturel. Buissons de haie étirés et tournés au hasard, avec un second relief fin de feuilles ; trois verts différents (franc, doré, bleuté) ; un arbuste élancé tous les cinq buissons pour casser la ligne ; pelouse avec brins d'herbe en relief et bandes de tonte discrètes. À revoir : la pointe des arbustes élancés grisaille un peu contre le ciel.
- 2026-12-30 (séance 14) : ambiance du soir (tools/blender/evening.py, `--mood soir`). Troisième image par sol (`<id>-soir.jpg`) : soleil éteint, ciel bleu nuit avec lueur orangée à l'horizon, jardin en silhouette, puits de lumière bleu nuit, lampadaire allumé et un vrai faisceau chaud (2700 K) sous chacun des 6 spots ; exposition remontée. Le carrousel montre désormais 3 rendus 3D par sol. render-all.mjs accepte VUES=soir pour ne refaire que ces images. À revoir : sur les sols clairs, les flaques de lumière sous les spots restent discrètes.
- 2026-12-31 (séance 15) : pointe des arbustes élancés. Diagnostic : le gris venait surtout du reflet de la pièce claire dans la baie (vérifié avec une vitre sans reflet). Vitre anti-reflet le jour (IOR 1,15, `GLASS_IOR`), reflet normal gardé le soir (`NIGHT_GLASS_IOR`). Feuillage moins brillant (`FOLIAGE_SPECULAR` 0,12), arbustes élancés d'un vert plus franc, trois touffes serrées sur leur pointe (sans changer la disposition de la haie). 24 vues de jour refaites. À revoir : les vues du soir n'ont pas été refaites (jardin en silhouette, différence invisible) ; elles prendront les touffes au prochain rendu complet.
- 2027-01-01 (séance 16) : flaques de lumière sous les spots le soir. Faisceaux resserrés (cône 52° au lieu de 70°, bord doux 0,45) et plus puissants (240 W), exposition du soir +0,4 : chaque spot dessine une flaque chaude sur les sols clairs, la pièce reste aussi lumineuse qu'avant sur les sols foncés. Les 12 vues du soir refaites (elles prennent aussi la pointe feuillue des arbustes de la séance 15). À revoir : les flaques restent discrètes sur les sols foncés, où la résine reflète plutôt qu'elle ne diffuse.
- 2027-01-02 (séance 17) : bouton « Jour / Soir » sur chaque carte de l'application (assets/js/app.js `moodToggle`, `moodIndex` dans styles.js, style `.mood-toggle`). Il amène directement au rendu 3D de la pièce de jour ou du soir et indique l'ambiance affichée (`aria-pressed`). Test ajouté. Aucun rendu refait. Trois nouvelles améliorations proposées.
