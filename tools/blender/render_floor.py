"""Rendu photoréaliste (Blender Cycles) d'un sol EPO LUXURY dans une pièce type de chantier.

Pièce blanche avec puits de lumière, baie vitrée à cadre noir, spots encastrés et plinthes :
le décor que l'on retrouve sur la plupart des photos de chantier. Le sol est une résine
très brillante (vernis « coat ») dont la teinte vient d'une texture photo ou d'un motif généré.

Usage (Blender 5.2+ en module Python `bpy`, ou `blender -b -P`) :
    python render_floor.py --look '<json>' --out rendu.jpg [--samples 96] [--res 1080 1350]
`look` reprend le champ `look` d'un rendu de assets/js/styles.js.
"""

import argparse
import json
import math
import tempfile
import sys
from pathlib import Path

import bpy  # doit précéder addon_utils, fourni par Blender
import addon_utils  # noqa: E402
from mathutils import Vector  # noqa: E402

from furniture import add_furniture  # noqa: E402  (même dossier que ce script)
from decor import add_decor  # noqa: E402
from evening import apply_evening  # noqa: E402
from garden import add_garden  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TEXTURES = ROOT / "assets" / "textures"

ROOM_W, ROOM_D, ROOM_H = 6.0, 7.0, 2.8  # largeur (x), profondeur (y), hauteur (z), en mètres
WALL_T = 0.15


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--look", required=True, help="JSON du champ look (styles.js)")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--samples", type=int, default=96)
    parser.add_argument("--res", type=int, nargs=2, default=[1080, 1350])
    parser.add_argument("--percent", type=int, default=100)
    parser.add_argument("--view", choices=("piece", "detail"), default="piece", help="vue d'ensemble ou gros plan rasant")
    parser.add_argument("--scene", default="vide", help="mobilier : salon, chambre, cuisine… (furniture.py)")
    parser.add_argument("--mood", choices=("jour", "soir"), default="jour", help="lumière du jour ou ambiance du soir (evening.py)")
    return parser.parse_args(argv)


def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def hex_color(code):
    code = code.lstrip("#")
    return tuple(srgb_to_linear(int(code[i : i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("cycles", default_set=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene


def box(name, size, location, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(material)
    return obj


def plane(name, size, location, rotation, material):
    bpy.ops.mesh.primitive_plane_add(size=1, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(material)
    return obj


def simple_material(name, color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def paint_material(name, color):
    """Peinture mate au rouleau : nuances à peine visibles et grain fin (peau d'orange)."""
    mat = bpy.data.materials.new(name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.88
    coords = nodes.new("ShaderNodeTexCoord")
    shade = nodes.new("ShaderNodeTexNoise")
    shade.inputs["Scale"].default_value = 2.5
    links.new(coords.outputs["Object"], shade.inputs["Vector"])
    tint = nodes.new("ShaderNodeValToRGB")
    tint.color_ramp.elements[0].color = tuple(c * 0.97 for c in color[:3]) + (1,)
    tint.color_ramp.elements[1].color = tuple(min(1.0, c * 1.02) for c in color[:3]) + (1,)
    links.new(shade.outputs["Fac"], tint.inputs["Fac"])
    links.new(tint.outputs["Color"], bsdf.inputs["Base Color"])
    grain = nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 260
    links.new(coords.outputs["Object"], grain.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.0003
    links.new(grain.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def add_wall_details(half_w, half_d, bay_w):
    """Joint creux sous le plafond, interrupteurs et prises : les détails d'un vrai chantier."""
    gap = simple_material("Joint_creux", (0.02, 0.02, 0.02, 1), roughness=0.9)
    plate = simple_material("Appareillage", (0.86, 0.86, 0.84, 1), roughness=0.35)
    hole = simple_material("Trou_prise", (0.03, 0.03, 0.03, 1), roughness=0.6)
    gap_h, z_gap = 0.015, ROOM_H - 0.0075
    side = (ROOM_W - bay_w) / 2
    for name, size, loc in (
        ("Joint_g", (0.004, ROOM_D, gap_h), (-half_w + 0.002, 0, z_gap)),
        ("Joint_d", (0.004, ROOM_D, gap_h), (half_w - 0.002, 0, z_gap)),
        ("Joint_fg", (side, 0.004, gap_h), (-half_w + side / 2, half_d - 0.002, z_gap)),
        ("Joint_fd", (side, 0.004, gap_h), (half_w - side / 2, half_d - 0.002, z_gap)),
        ("Joint_fl", (bay_w, 0.004, gap_h), (0, half_d - 0.002, z_gap)),
    ):
        box(name, size, loc, gap)
    # Plaques de 8 cm, là où la caméra les voit : mur de droite et mur du fond à gauche de la baie.
    # (nom, position, normale vers la pièce, prise ?)
    fittings = (
        ("Prise_d", (half_w, -0.3, 0.3), (-1, 0), True),
        ("Interrupteur_d", (half_w, -1.4, 1.1), (-1, 0), False),
        ("Interrupteur_fond", (-half_w + 0.45, half_d, 1.1), (0, -1), False),
        ("Prise_fond", (-half_w + 0.45, half_d, 0.3), (0, -1), True),
    )
    for name, (x, y, z), (nx, ny), is_socket in fittings:
        thin = lambda depth: (depth, 0.082, 0.082) if nx else (0.082, depth, 0.082)
        x, y = x + nx * 0.006, y + ny * 0.006
        box(name, thin(0.012), (x, y, z), plate)
        if is_socket:
            for d in (-0.0095, 0.0095):
                px, py = (x + nx * 0.006, y + d) if nx else (x + d, y + ny * 0.006)
                rot = (0, math.pi / 2, 0) if nx else (math.pi / 2, 0, 0)
                bpy.ops.mesh.primitive_cylinder_add(radius=0.0024, depth=0.004, location=(px, py, z), rotation=rot, vertices=12)
                bpy.context.active_object.data.materials.append(hole)
        else:
            key = (0.006, 0.05, 0.05) if nx else (0.05, 0.006, 0.05)
            box(f"{name}_touche", key, (x + nx * 0.008, y + ny * 0.008, z), plate)


def emission_material(name, color, strength):
    mat = bpy.data.materials.new(name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = color
    emit.inputs["Strength"].default_value = strength
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat


def exterior_material():
    """Vue par la baie : haie floue en bas, horizon voilé, ciel bleu en haut (lumière émise)."""
    mat = bpy.data.materials.new("Exterieur")
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    coords = nodes.new("ShaderNodeTexCoord")
    # Position monde en mètres : Z = hauteur au-dessus du sol, X = position le long de la baie.
    geometry = nodes.new("ShaderNodeNewGeometry")
    split = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geometry.outputs["Position"], split.inputs["Vector"])
    # Ligne d'horizon ondulée : la cime des arbres et des haies n'est jamais droite.
    wobble = nodes.new("ShaderNodeTexNoise")
    wobble.inputs["Scale"].default_value = 1.6
    wobble.inputs["Detail"].default_value = 6
    # Bruit selon X seulement : une silhouette de cimes, pas des taches.
    along_x = nodes.new("ShaderNodeCombineXYZ")
    links.new(split.outputs["X"], along_x.inputs["X"])
    links.new(along_x.outputs["Vector"], wobble.inputs["Vector"])
    offset = nodes.new("ShaderNodeMath")
    offset.operation = "MULTIPLY_ADD"
    # La baie ne voit qu'une bande étroite du plan (≈ 0,48 à 0,60) : petites amplitudes.
    offset.inputs[1].default_value = 0.6
    offset.inputs[2].default_value = -0.3
    links.new(wobble.outputs["Fac"], offset.inputs[0])
    height = nodes.new("ShaderNodeMath")
    height.operation = "ADD"
    links.new(split.outputs["Z"], height.inputs[0])
    links.new(offset.outputs["Value"], height.inputs[1])
    ramp = nodes.new("ShaderNodeValToRGB")
    stops = (
        # Facteur = (hauteur en mètres + 1) / 5 : arbres jusqu'à ≈ 1,5 m, ciel au-dessus.
        (0.0, (0.03, 0.06, 0.025)),  # pied de haie, à l'ombre
        (0.25, (0.05, 0.11, 0.04)),  # feuillage
        (0.495, (0.2, 0.32, 0.12)),  # cimes éclairées
        (0.505, (0.8, 0.86, 0.9)),  # horizon voilé
        (0.85, (0.32, 0.52, 0.9)),  # ciel
    )
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = stops[0][0], stops[0][1] + (1,)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = stops[-1][0], stops[-1][1] + (1,)
    for position, color in stops[1:-1]:
        ramp.color_ramp.elements.new(position).color = color + (1,)
    normalized = nodes.new("ShaderNodeMapRange")
    normalized.inputs["From Min"].default_value = -1.0
    normalized.inputs["From Max"].default_value = 4.0
    links.new(height.outputs["Value"], normalized.inputs["Value"])
    links.new(normalized.outputs["Result"], ramp.inputs["Fac"])
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.5
    links.new(ramp.outputs["Color"], emit.inputs["Color"])
    glow = add_sun_disk(nodes, links)
    total = nodes.new("ShaderNodeAddShader")
    links.new(emit.outputs["Emission"], total.inputs[0])
    links.new(glow.outputs["Emission"], total.inputs[1])
    out = nodes.new("ShaderNodeOutputMaterial")
    links.new(total.outputs["Shader"], out.inputs["Surface"])
    return mat


SUN_DISK_DEG = 0.6  # rayon apparent du disque (un peu plus que le vrai soleil, pour l'éclat)
SUN_HALO_DEG = 2.5  # halo autour du disque
SUN_DISK_STRENGTH = 200.0
SUN_HALO_STRENGTH = 1.5


def sun_direction():
    """Vecteur unitaire du sol vers le soleil, cohérent avec la lampe de add_sun()."""
    el, az = math.radians(SUN_ELEVATION_DEG), math.radians(SUN_AZIMUTH_DEG)
    return (-math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))


def add_sun_disk(nodes, links):
    """Le disque du soleil peint dans le ciel, à l'infini : seuls les rayons qui visent le soleil le voient.

    La caméra ne le voit pas en direct (le linteau le cache) mais la résine le reflète :
    c'est l'éclat qui manquait aux sols foncés.
    """
    geometry = nodes.new("ShaderNodeNewGeometry")
    facing = nodes.new("ShaderNodeVectorMath")
    facing.operation = "DOT_PRODUCT"
    links.new(geometry.outputs["Incoming"], facing.inputs[0])
    # « Incoming » pointe vers l'origine du rayon : on compare donc avec la direction opposée au soleil.
    facing.inputs[1].default_value = tuple(-c for c in sun_direction())

    def falloff(radius_deg, power):
        ramp = nodes.new("ShaderNodeMapRange")
        ramp.inputs["From Min"].default_value = math.cos(math.radians(radius_deg))
        ramp.inputs["From Max"].default_value = 1.0
        links.new(facing.outputs["Value"], ramp.inputs["Value"])
        shaped = nodes.new("ShaderNodeMath")
        shaped.operation = "POWER"
        shaped.inputs[1].default_value = power
        links.new(ramp.outputs["Result"], shaped.inputs[0])
        return shaped

    core = falloff(SUN_DISK_DEG, 0.3)
    halo = falloff(SUN_HALO_DEG, 6.0)
    mix = nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"  # cœur × force du disque + halo
    mix.inputs[1].default_value = SUN_DISK_STRENGTH
    links.new(core.outputs["Value"], mix.inputs[0])
    halo_strength = nodes.new("ShaderNodeMath")
    halo_strength.operation = "MULTIPLY"
    halo_strength.inputs[1].default_value = SUN_HALO_STRENGTH
    links.new(halo.outputs["Value"], halo_strength.inputs[0])
    links.new(halo_strength.outputs["Value"], mix.inputs[2])
    glow = nodes.new("ShaderNodeEmission")
    glow.inputs["Color"].default_value = (1.0, 0.9, 0.76, 1)
    links.new(mix.outputs["Value"], glow.inputs["Strength"])
    return glow


GLASS_IOR = 1.15  # 1,45 pour un verre ordinaire


def glass_material():
    mat = bpy.data.materials.new("Verre")
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.9, 0.95, 0.97, 1)
    bsdf.inputs["Roughness"].default_value = 0.0
    bsdf.inputs["Transmission Weight"].default_value = 1.0
    # Verre anti-reflet : le reflet de la pièce claire grisaillait la haie et le ciel derrière la baie.
    bsdf.inputs["IOR"].default_value = GLASS_IOR
    return mat


def sharpened_texture(path, soften=0.8):
    """Copie de la photo agrandie ×2 et renforcée (netteté des veines au premier plan).

    Utilise Pillow s'il est installé ; sinon, la photo d'origine.
    """
    try:
        from PIL import Image, ImageFilter
    except ImportError:
        return str(path)
    out = Path(tempfile.gettempdir()) / f"epo-hd2-{path.stem}-{soften}.png"
    if not out.exists():
        with Image.open(path) as photo:
            # 1. Lisse le damier de compression JPEG (sinon le sol paraît froissé de près).
            clean = photo.convert("RGB").filter(ImageFilter.MedianFilter(3))
            clean = clean.filter(ImageFilter.GaussianBlur(soften))
            big = clean.resize((photo.width * 2, photo.height * 2), Image.LANCZOS)
            # 2. N'affine que les vrais contours (veines) : seuil élevé, le bruit reste lisse.
            big.filter(ImageFilter.UnsharpMask(radius=3, percent=120, threshold=8)).save(out)
    return str(out)


def with_fine_detail(nodes, links, texcoord, color):
    """Ajoute le grain fin d'une vraie résine (nuances de quelques cm et de quelques mm).

    Les photos de chantier font ~4 mm par pixel : de près elles deviennent floues.
    Ce détail procédural, très discret, redonne de la matière au premier plan.
    """
    result = color
    for scale, strength in ((45.0, 0.1), (320.0, 0.06)):
        grain = nodes.new("ShaderNodeTexNoise")
        grain.inputs["Scale"].default_value = scale
        grain.inputs["Detail"].default_value = 4
        links.new(texcoord.outputs["Object"], grain.inputs["Vector"])
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "OVERLAY"
        mix.inputs["Factor"].default_value = strength
        links.new(result, mix.inputs["A"])
        links.new(grain.outputs["Color"], mix.inputs["B"])
        result = mix.outputs["Result"]
    return result


def floor_color_nodes(nodes, links, look):
    """Retourne la sortie couleur du sol : texture photo, ou motif généré selon la finition."""
    texcoord = nodes.new("ShaderNodeTexCoord")
    if look.get("texture"):
        mapping = nodes.new("ShaderNodeMapping")
        tile = float(look.get("tileMeters", 3))
        # Le plan du sol a des UV 0–1 : on répète la photo tous les `tile` mètres.
        image = nodes.new("ShaderNodeTexImage")
        # `textureSoften` (styles.js) : lissage plus fort pour une photo très compressée.
        soften = float(look.get("textureSoften", 0.8))
        image.image = bpy.data.images.load(sharpened_texture(TEXTURES / f"{look['texture']}.jpg", soften))
        width, height = image.image.size
        # Respecte les proportions de la photo : `tile` mètres en largeur, au prorata en profondeur.
        tile_depth = tile * height / width
        mapping.inputs["Scale"].default_value = (ROOM_W / tile, ROOM_D / tile_depth, 1)
        image.extension = "MIRROR"  # répétition en miroir : pas de raccord visible
        image.interpolation = "Cubic"
        links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])
        links.new(mapping.outputs["Vector"], image.inputs["Vector"])
        return with_fine_detail(nodes, links, texcoord, image.outputs["Color"])

    base, accent = hex_color(look["base"]), hex_color(look["accent"])
    finish = look.get("finish", "marbre")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = base
    ramp.color_ramp.elements[1].color = accent
    if finish == "paillettes":
        # Paillettes de ~4 mm : chaque cellule tire une teinte au hasard (fond, gris ou clair).
        voronoi = nodes.new("ShaderNodeTexVoronoi")
        voronoi.inputs["Scale"].default_value = 240
        links.new(texcoord.outputs["Object"], voronoi.inputs["Vector"])
        gray = nodes.new("ShaderNodeRGBToBW")
        links.new(voronoi.outputs["Color"], gray.inputs["Color"])
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[1].position = 0.84
        mid = ramp.color_ramp.elements.new(0.7)
        mid.color = tuple(0.5 * (b + a) for b, a in zip(base[:3], accent[:3])) + (1.0,)
        ramp.color_ramp.elements[0].color = base
        links.new(gray.outputs["Val"], ramp.inputs["Fac"])
        return ramp.outputs["Color"]

    noise = nodes.new("ShaderNodeTexNoise")
    metallic_finish = finish == "metallise"
    # Métallisé : nuages riches en détails. Marbre : peu de détails, pour de longues veines nettes.
    noise.inputs["Scale"].default_value = 0.55 if metallic_finish else 0.22
    noise.inputs["Detail"].default_value = 9 if metallic_finish else 3
    noise.inputs["Roughness"].default_value = 0.62 if metallic_finish else 0.5
    noise.inputs["Distortion"].default_value = 2.6 if metallic_finish else 0.6
    links.new(texcoord.outputs["Object"], noise.inputs["Vector"])
    if finish == "metallise":
        # Nuages de pigments : passage doux de la base à l'accent.
        # Le fond domine, l'accent forme des coulées.
        ramp.color_ramp.elements[0].position = 0.52
        ramp.color_ramp.elements[1].position = 0.7
        links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        return ramp.outputs["Color"]
    # Marbre : veines fines là où le bruit passe par 0,5 (|bruit − 0,5| proche de 0).
    centered = nodes.new("ShaderNodeMath")
    centered.operation = "SUBTRACT"
    centered.inputs[1].default_value = 0.5
    distance = nodes.new("ShaderNodeMath")
    distance.operation = "ABSOLUTE"
    links.new(noise.outputs["Fac"], centered.inputs[0])
    links.new(centered.outputs["Value"], distance.inputs[0])
    ramp.color_ramp.elements[0].color = accent
    ramp.color_ramp.elements[0].position = 0.008
    ramp.color_ramp.elements[1].color = base
    ramp.color_ramp.elements[1].position = 0.016
    links.new(distance.outputs["Value"], ramp.inputs["Fac"])
    return ramp.outputs["Color"]


def resin_material(look):
    mat = bpy.data.materials.new("Resine")
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    links.new(floor_color_nodes(nodes, links, look), bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = float(look.get("metalness", 0))
    bsdf.inputs["Roughness"].default_value = 0.22
    # Vernis : couche transparente très lisse, responsable de l'effet miroir.
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.015
    bsdf.inputs["Coat IOR"].default_value = 1.55
    # Très légère ondulation de surface : une résine coulée n'est jamais un miroir parfait.
    wave = nodes.new("ShaderNodeTexNoise")
    wave.inputs["Scale"].default_value = 1.6
    wave.inputs["Detail"].default_value = 2
    bump = nodes.new("ShaderNodeBump")
    # Amplitude réelle d'une peau d'orange de résine : quelques dixièmes de millimètre.
    bump.inputs["Strength"].default_value = 1.0
    bump.inputs["Distance"].default_value = 0.0004
    links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"], wave.inputs["Vector"])
    links.new(wave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Coat Normal"])
    return mat


def build_room(look):
    wall = paint_material("Mur", (0.82, 0.81, 0.79, 1))
    ceiling = paint_material("Plafond", (0.86, 0.86, 0.85, 1))
    frame = simple_material("Cadre", (0.015, 0.015, 0.016, 1), roughness=0.35, metallic=0.6)
    skirting = simple_material("Plinthe", (0.75, 0.74, 0.72, 1), roughness=0.3)
    sky = emission_material("Ciel", (0.85, 0.9, 1.0, 1), 3.0)
    garden = exterior_material()
    spot = emission_material("Spot", (1.0, 0.93, 0.82, 1), 60.0)

    floor = plane("Sol", (ROOM_W, ROOM_D), (0, 0, 0), (0, 0, 0), resin_material(look))
    floor.data.uv_layers.active  # UV 0–1 par défaut sur un plan
    half_w, half_d = ROOM_W / 2, ROOM_D / 2

    # Murs : arrière (baie vitrée), gauche, droite, avant (derrière la caméra, pour le reflet).
    box("Mur_gauche", (WALL_T, ROOM_D, ROOM_H), (-half_w - WALL_T / 2, 0, ROOM_H / 2), wall)
    box("Mur_droit", (WALL_T, ROOM_D, ROOM_H), (half_w + WALL_T / 2, 0, ROOM_H / 2), wall)
    box("Mur_avant", (ROOM_W, WALL_T, ROOM_H), (0, -half_d - WALL_T / 2, ROOM_H / 2), wall)
    # Mur du fond percé d'une baie de 3,4 m × 2,3 m.
    bay_w, bay_h = 3.4, 2.3
    side = (ROOM_W - bay_w) / 2
    y_back = half_d + WALL_T / 2
    box("Fond_gauche", (side, WALL_T, ROOM_H), (-half_w + side / 2, y_back, ROOM_H / 2), wall)
    box("Fond_droit", (side, WALL_T, ROOM_H), (half_w - side / 2, y_back, ROOM_H / 2), wall)
    box("Fond_linteau", (bay_w, WALL_T, ROOM_H - bay_h), (0, y_back, bay_h + (ROOM_H - bay_h) / 2), wall)
    # Baie : cadre noir, trois vantaux, verre, extérieur lumineux.
    for i in range(4):
        x = -bay_w / 2 + i * bay_w / 3
        box(f"Montant_{i}", (0.06, 0.08, bay_h), (x, half_d + 0.02, bay_h / 2), frame)
    box("Traverse_haut", (bay_w, 0.08, 0.06), (0, half_d + 0.02, bay_h - 0.03), frame)
    box("Traverse_bas", (bay_w, 0.08, 0.04), (0, half_d + 0.02, 0.02), frame)
    glass = plane("Verre", (bay_w, bay_h), (0, half_d + 0.04, bay_h / 2), (math.pi / 2, 0, 0), glass_material())
    # Toile de fond lointaine (ciel, horizon, rideau d'arbres) derrière le jardin en relief.
    outside = plane("Dehors", (40, 14), (0, half_d + 12.5, 4.0), (math.pi / 2, 0, 0), garden)
    # Le soleil traverse la vitre et le décor extérieur : seuls murs et menuiseries font ombre.
    glass.visible_shadow = False
    outside.visible_shadow = False

    # Plafond percé d'un puits de lumière de 1,6 m × 2,4 m.
    sk_w, sk_d, sk_y = 1.6, 2.4, -0.4
    ceil = lambda name, w, d, x, y: box(name, (w, d, 0.1), (x, y, ROOM_H + 0.05), ceiling)
    ceil("Plafond_gauche", (ROOM_W - sk_w) / 2, ROOM_D, -(ROOM_W + sk_w) / 4, 0)
    ceil("Plafond_droit", (ROOM_W - sk_w) / 2, ROOM_D, (ROOM_W + sk_w) / 4, 0)
    front_d = sk_y - sk_d / 2 + half_d
    back_d = half_d - (sk_y + sk_d / 2)
    ceil("Plafond_avant", sk_w, front_d, 0, -half_d + front_d / 2)
    ceil("Plafond_arriere", sk_w, back_d, 0, half_d - back_d / 2)
    # Gaine du puits et ciel au-dessus.
    for sign in (-1, 1):
        box(f"Gaine_x{sign}", (0.05, sk_d, 0.6), (sign * sk_w / 2, sk_y, ROOM_H + 0.3), wall)
        box(f"Gaine_y{sign}", (sk_w, 0.05, 0.6), (0, sk_y + sign * sk_d / 2, ROOM_H + 0.3), wall)
    plane("Ciel", (sk_w, sk_d), (0, sk_y, ROOM_H + 0.6), (math.pi, 0, 0), sky).visible_shadow = False

    # Spots encastrés : ils se reflètent en points lumineux dans la résine.
    bpy.ops.mesh.primitive_cylinder_add(radius=0.055, depth=0.01, location=(0, 0, 0))
    template = bpy.context.active_object
    template.data.materials.append(spot)
    for x in (-1.8, 1.8):
        for y in (-2.4, -0.4, 1.6):
            copy = template.copy()
            copy.name = f"Spot_{x:+.1f}_{y:+.1f}"
            copy.location = (x, y, ROOM_H - 0.006)
            bpy.context.collection.objects.link(copy)
    bpy.data.objects.remove(template)

    # Plinthes (remontée en résine) au pied des murs latéraux et du fond.
    for name, size, loc in (
        ("Plinthe_g", (0.012, ROOM_D, 0.08), (-half_w + 0.006, 0, 0.04)),
        ("Plinthe_d", (0.012, ROOM_D, 0.08), (half_w - 0.006, 0, 0.04)),
        ("Plinthe_fg", (side, 0.012, 0.08), (-half_w + side / 2, half_d - 0.006, 0.04)),
        ("Plinthe_fd", (side, 0.012, 0.08), (half_w - side / 2, half_d - 0.006, 0.04)),
    ):
        box(name, size, loc, skirting)
    add_wall_details(half_w, half_d, bay_w)

    # Lumière du jour : grande source douce dans le puits et devant la baie.
    bpy.ops.object.light_add(type="AREA", location=(0, sk_y, ROOM_H + 0.5))
    skylight = bpy.context.active_object
    skylight.name = "Lumiere_puits"
    skylight.data.shape = "RECTANGLE"
    skylight.data.size, skylight.data.size_y = sk_w, sk_d
    skylight.data.energy = 240  # ciel diffus : le soleil apporte le reste
    bpy.ops.object.light_add(type="AREA", location=(0, half_d + 0.6, bay_h / 2), rotation=(math.pi / 2, 0, 0))
    bay_light = bpy.context.active_object
    bay_light.name = "Lumiere_baie"
    bay_light.data.shape = "RECTANGLE"
    bay_light.data.size, bay_light.data.size_y = bay_w, bay_h
    bay_light.data.energy = 110


SUN_ELEVATION_DEG = 24  # soleil de fin d'après-midi : rayons longs sur le sol
SUN_AZIMUTH_DEG = -4  # presque face à la baie : son reflet passe par la vitre et brille sur la résine
SUN_STRENGTH = 15.0


def add_sun():
    """Soleil derrière la baie : taches de lumière au sol, découpées par les menuiseries."""
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.active_object
    sun.name = "Soleil"
    sun.data.energy = SUN_STRENGTH
    sun.data.color = (1.0, 0.9, 0.76)
    sun.data.angle = math.radians(0.8)  # ombres nettes mais pas coupantes
    # Une lampe soleil éclaire vers −Z : on la bascule vers la caméra (−Y) puis on la tourne.
    sun.rotation_euler = (-math.radians(90 - SUN_ELEVATION_DEG), 0, math.radians(SUN_AZIMUTH_DEG))
    return sun


def add_camera(scene, view="piece"):
    cam_data = bpy.data.cameras.new("Camera")
    cam_data.sensor_width = 36
    cam = bpy.data.objects.new("Camera", cam_data)
    scene.collection.objects.link(cam)
    if view == "detail":
        # Gros plan rasant : accroupi, objectif 35 mm, faible profondeur de champ.
        # La baie se reflète dans la résine : on voit la profondeur et le motif de près.
        cam_data.lens = 35
        cam.location = (0.4, -1.6, 0.55)
        target = Vector((0.0, 0.15, 0.0))
        cam_data.dof.use_dof = True
        cam_data.dof.focus_distance = 1.3
        cam_data.dof.aperture_fstop = 2.8
    else:
        # Vue « photo de chantier » : debout près de l'entrée, téléphone en grand-angle.
        cam_data.lens = 17
        cam.location = (-1.2, -ROOM_D / 2 + 0.35, 1.55)
        target = Vector((0.5, 1.4, -0.15))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam


def configure_render(scene, args):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 4
    scene.render.resolution_x, scene.render.resolution_y = args.res
    scene.render.resolution_percentage = args.percent
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"  # couleurs plus fidèles aux photos de chantier (séance 7)
    scene.view_settings.exposure = -0.9
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 84
    world = bpy.data.worlds.new("Monde")
    world.color = (0.02, 0.02, 0.022)
    scene.world = world
    scene.render.filepath = str(args.out)


def main():
    args = parse_args()
    look = json.loads(args.look)
    scene = reset_scene()
    build_room(look)
    add_furniture(args.scene)
    add_decor(args.scene)
    add_garden()
    add_sun()
    add_camera(scene, args.view)
    configure_render(scene, args)
    if args.mood == "soir":
        apply_evening(scene)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(json.dumps({"out": str(args.out), "res": args.res, "samples": args.samples}))


if __name__ == "__main__":
    main()
