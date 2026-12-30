# Outils 3D : Blender + Claude

Les outils de la vidéo « 5 outils pour faire de la 3D avec Claude », et ce qui est en place dans ce projet.

| Outil | Rôle | État |
|---|---|---|
| **blender-skills** (EL4CTEO, v2.1.2) | Savoir-faire Blender pour Claude | 10 fiches utiles aux sols installées dans `.claude/skills/blender-*` |
| **dream-loop** (achimala) | Boucle « rendu → critique → correction » jusqu'à ressembler à une image cible | Installé dans `.claude/skills/dream-loop`. Les photos de chantier servent d'image cible. |
| **Blender** 5.3.1 | Moteur de rendu photoréaliste Cycles | Utilisé en ligne de commande par `tools/blender/` |
| **Blender MCP** (ahujasid) | Claude pilote Blender ouvert à l'écran | À brancher sur votre ordinateur, voir ci-dessous |
| **Hunyuan3D** (Tencent) | Photo → objet 3D | Non installé : demande une carte graphique NVIDIA (≈ 12 Go) et sert aux objets, pas aux sols |
| **UniRig** (VAST) | Squelette pour animer un personnage | Non installé : même besoin de carte graphique, sans usage pour des sols |

## Refaire les rendus photoréalistes

Chaque rendu du catalogue (`assets/js/styles.js`) a une image `assets/img/rendus-3d/<id>.jpg`, affichée dans l'application après les photos du chantier.

```sh
python3 -m venv .venv-blender && .venv-blender/bin/pip install bpy==5.3.1 pillow
BLENDER_PYTHON=.venv-blender/bin/python node tools/blender/render-all.mjs            # les 12 rendus
BLENDER_PYTHON=.venv-blender/bin/python node tools/blender/render-all.mjs rose noir-or # seulement ceux-là
```

Trois images par rendu (la pièce, un gros plan `-detail`, et la pièce le soir `-soir`, voir `evening.py`) ; `VUES=soir` ne refait que les vues demandées, en 1080 × 1350 : environ 5 minutes par image sur un processeur 4 cœurs, soit environ 3 heures pour les 36. Réglages de la pièce (dimensions, lumière, caméra) : `tools/blender/render_floor.py`.

## Brancher Blender MCP sur votre ordinateur

1. Installez [Blender](https://www.blender.org/download/) et [uv](https://docs.astral.sh/uv/getting-started/installation/).
2. Téléchargez `addon.py` depuis le dépôt `ahujasid/blender-mcp`. Dans Blender : Édition → Préférences → Modules complémentaires → Installer depuis le disque → `addon.py`, puis cochez « Interface: Blender MCP ».
3. Dans Blender, barre latérale (touche N) → onglet BlenderMCP → « Connect to Claude ».
4. Dans un terminal : `claude mcp add blender -- uvx blender-mcp`. Pour Claude Desktop, ajoutez le serveur `blender` avec la commande `uvx blender-mcp` dans Réglages → Développeur.
5. Demandez par exemple : « Ouvre la pièce de render_floor.py et mets le sol marbre rosé ».

N'ouvrez dans Blender que des fichiers de confiance : le module complémentaire laisse Claude exécuter du code Python dans Blender.
