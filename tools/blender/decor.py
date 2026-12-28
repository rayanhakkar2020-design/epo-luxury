"""Objets de vie posés sur le mobilier : coussins, plaids, vases, livres, plante.

Ils rendent les pièces habitées sans encombrer le sol : tout est posé sur les meubles
ou dans le coin du fond à gauche, à côté du lampadaire.
"""

import math
import random

import bpy

from furniture import block, cylinder, fabric, material, sphere

PLANT_SPOT = (-2.55, 2.35)  # coin du fond à gauche, devant le lampadaire


def decor_palette():
    return {
        "terracotta": fabric("Coussin_terracotta", (0.42, 0.14, 0.07)),
        "ocre": fabric("Coussin_ocre", (0.55, 0.38, 0.12)),
        "creme": fabric("Coussin_creme", (0.8, 0.76, 0.68)),
        "plaid": fabric("Plaid", (0.3, 0.27, 0.24)),
        "ceramique": material("Ceramique", (0.88, 0.86, 0.82), roughness=0.2, coat=0.8),
        "gres": material("Gres", (0.2, 0.17, 0.14), roughness=0.8),
        "verre_ambre": material("Verre_ambre", (0.45, 0.22, 0.06), roughness=0.05, coat=1.0),
        "feuille": material("Feuille_plante", (0.06, 0.16, 0.04), roughness=0.6),
        "feuille_claire": material("Feuille_claire", (0.14, 0.28, 0.07), roughness=0.6),
        "branche": material("Branche", (0.18, 0.12, 0.07), roughness=0.8),
        "fruit": material("Fruit", (0.75, 0.38, 0.05), roughness=0.4, coat=0.3),
        "livres": (
            material("Livre_vert", (0.1, 0.2, 0.16), roughness=0.7),
            material("Livre_sable", (0.7, 0.62, 0.5), roughness=0.7),
            material("Livre_brique", (0.4, 0.12, 0.08), roughness=0.7),
        ),
    }


def cushion(name, location, mat, size=0.45, tilt_deg=-18, turn_deg=0):
    """Coussin gonflé, appuyé en biais contre un dossier."""
    obj = sphere(name, size / 2, location, mat, scale=(0.32, 1.0, 1.0))
    obj.rotation_euler = (0, math.radians(tilt_deg), math.radians(turn_deg))
    return obj


def throw(name, size, location, mat, rotation=(0, 0, 0)):
    """Plaid plié : un pavé souple aux bords très arrondis."""
    obj = block(name, size, location, mat, bevel=min(size) * 0.45)
    obj.rotation_euler = rotation
    return obj


def books(m, x, y, z, count=3, along_y=True):
    """Pile de livres posés à plat, légèrement décalés."""
    for i in range(count):
        w, d, h = 0.24 - i * 0.02, 0.17 - i * 0.01, 0.035
        offset = (i % 2) * 0.015
        size = (d, w, h) if along_y else (w, d, h)
        block(f"Livre_{i}", size, (x + offset, y - offset, z + h / 2 + i * h), m["livres"][i % 3], bevel=0.004)
    return z + count * 0.035


def vase(m, x, y, z, height=0.3, branches=True):
    """Vase en céramique, avec quelques branches sèches."""
    body = sphere("Vase", 0.09, (x, y, z + height * 0.35), m["ceramique"], scale=(1, 1, height / 0.25))
    cylinder("Col_vase", 0.035, height * 0.25, (x, y, z + height * 0.8), m["ceramique"], vertices=24)
    if branches:
        for i, (lean, turn) in enumerate(((12, 0), (-10, 70), (18, 150))):
            stem = cylinder(f"Branche_{i}", 0.004, 0.55, (x, y, z + height + 0.2), m["branche"], vertices=6)
            stem.rotation_euler = (math.radians(lean), 0, math.radians(turn))
    return body


def bowl(m, x, y, z, fruits=True):
    """Coupe en grès, garnie de fruits."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, location=(x, y, z + 0.1), segments=32, ring_count=16)
    coupe = bpy.context.active_object
    coupe.name = "Coupe"
    coupe.scale = (1, 1, 0.45)
    coupe.data.materials.append(m["gres"])
    bpy.ops.object.shade_smooth()
    if fruits:
        for i, (dx, dy) in enumerate(((0.04, 0.0), (-0.05, 0.04), (0.0, -0.06))):
            sphere(f"Fruit_{i}", 0.04, (x + dx, y + dy, z + 0.12), m["fruit"])


def bottles(m, x, y, z, count=3):
    """Flacons en verre ambré alignés sur une tablette."""
    for i in range(count):
        h = 0.18 - (i % 2) * 0.05
        cylinder(f"Flacon_{i}", 0.03, h, (x, y - 0.12 + i * 0.12, z + h / 2), m["verre_ambre"], vertices=24)


PLANT_TUFTS = 9
PLANT_SEED = 3  # tirage fixe : la même plante à chaque rendu


def plant(m, x, y, height=1.1):
    """Plante en pot : pot en grès, tiges et touffes de feuillage réparties en éventail."""
    rng = random.Random(PLANT_SEED)
    cylinder("Pot", 0.2, 0.38, (x, y, 0.19), m["gres"])
    for i in range(PLANT_TUFTS):
        angle = i * 2 * math.pi / PLANT_TUFTS + rng.uniform(-0.3, 0.3)
        reach = rng.uniform(0.08, 0.28)
        z = height * rng.uniform(0.55, 1.0)
        tip = (x + reach * math.cos(angle), y + reach * math.sin(angle), z)
        stem = cylinder(f"Tige_{i}", 0.008, z - 0.35, ((x + tip[0]) / 2, (y + tip[1]) / 2, (0.35 + z) / 2), m["branche"], vertices=6)
        stem.rotation_euler = (-math.atan2(tip[1] - y, z - 0.35), math.atan2(tip[0] - x, z - 0.35), 0)
        r = rng.uniform(0.1, 0.17)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=r, location=tip)
        tuft = bpy.context.active_object
        tuft.name = f"Feuillage_{i}"
        tuft.scale = (1.0, 1.0, 0.7)
        texture = bpy.data.textures.new(f"Feuillage_{i}_nuages", type="CLOUDS")
        texture.noise_scale = r * 0.4
        displace = tuft.modifiers.new("Touffes", "DISPLACE")
        displace.texture = texture
        displace.strength = r * 0.6
        tuft.data.materials.append(m["feuille"] if i % 3 else m["feuille_claire"])
        bpy.ops.object.shade_smooth()


def salon(m):
    # Le canapé est en x = 2,5, y de 0,05 à 2,35 ; table basse ronde en (1,25 ; 1,2).
    cushion("Coussin_deco_1", (2.6, 0.45, 0.68), m["terracotta"])
    cushion("Coussin_deco_2", (2.6, 1.95, 0.68), m["ocre"], turn_deg=8)
    cushion("Coussin_deco_3", (2.55, 1.6, 0.66), m["creme"], size=0.38, turn_deg=-10)
    # Plaid plié posé sur l'assise du milieu, un peu de biais.
    throw("Plaid", (0.42, 0.5, 0.06), (2.3, 1.15, 0.61), m["plaid"], rotation=(0, 0, math.radians(12)))
    top = books(m, 1.05, 1.05, 0.425, along_y=False)
    vase(m, 1.4, 1.35, 0.425)
    cylinder("Bougie", 0.035, 0.08, (1.05, 1.05, top + 0.04), m["ceramique"], vertices=24)
    plant(m, *PLANT_SPOT)


def chambre(m):
    # Lit en x = 2,0, y = 1,5 ; chevets en y = 0,25 et 2,75.
    cushion("Coussin_deco_1", (2.4, 1.25, 0.72), m["terracotta"], size=0.4, tilt_deg=-25)
    cushion("Coussin_deco_2", (2.4, 1.75, 0.72), m["creme"], size=0.4, tilt_deg=-25, turn_deg=6)
    throw("Plaid", (0.45, 1.7, 0.05), (1.15, 1.5, 0.635), m["ocre"])
    for y in (0.25, 2.75):
        books(m, 2.7, y, 0.5, count=2)
    vase(m, 2.75, 2.85, 0.5, height=0.22, branches=False)
    plant(m, *PLANT_SPOT)


def entree(m):
    # Console en x = 2,78, y = 1,4, plateau à 0,85 m.
    vase(m, 2.8, 1.85, 0.85)
    bowl(m, 2.78, 1.2, 0.85, fruits=False)
    books(m, 2.78, 0.85, 0.85, count=2)
    plant(m, *PLANT_SPOT)


def bureau(m):
    # Bureau en x = 2,5, y = 1,2, plateau à 0,77 m ; bibliothèque basse en y = −1,0.
    books(m, 2.55, 1.75, 0.77)
    block("Ordinateur", (0.24, 0.34, 0.015), (2.45, 1.1, 0.778), m["livres"][0], bevel=0.004)
    vase(m, 2.78, -0.55, 0.9, height=0.25)
    books(m, 2.78, -1.3, 0.9, count=3)
    plant(m, *PLANT_SPOT)


def boutique(m):
    # Comptoir en x = 2,52, y = 1,0, plateau à 1,055 m.
    vase(m, 2.6, 1.9, 1.055)
    bottles(m, 2.65, 0.2, 1.055)
    bowl(m, 2.55, 1.1, 1.055)
    plant(m, *PLANT_SPOT)


def coiffure(m):
    # Tablettes en x = 2,82, y = 0,2 et 1,8, à 0,87 m.
    for y in (0.2, 1.8):
        bottles(m, 2.85, y, 0.87)
    plant(m, *PLANT_SPOT)


def cuisine(m):
    # Îlot en x = 1,7, y = 1,3, plateau à 0,93 m.
    bowl(m, 1.75, 1.8, 0.93)
    vase(m, 1.7, 0.6, 0.93, height=0.28)
    books(m, 1.75, 1.2, 0.93, count=2)
    plant(m, *PLANT_SPOT)


KITS = {
    "salon": salon,
    "chambre": chambre,
    "entree": entree,
    "bureau": bureau,
    "boutique": boutique,
    "coiffure": coiffure,
    "cuisine": cuisine,
}


def add_decor(kit):
    """Ajoute les objets de vie du type de pièce `kit` ; ne fait rien pour le garage ou un nom inconnu."""
    builder = KITS.get(kit)
    if builder:
        builder(decor_palette())
