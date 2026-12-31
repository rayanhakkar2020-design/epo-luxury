"""Jardin en relief derrière la baie : pelouse, haie, arbres et arbustes en vrais volumes.

Les volumes sont éclairés par le soleil de la scène et par une lumière de ciel réservée au
jardin (liaison de lumière Cycles) : l'intérieur de la pièce ne change pas.
"""

import math
import random

import bpy

GARDEN_COLLECTION = "Jardin"
LAWN_SIZE = (24.0, 14.0)
HEDGE_Y = 9.5  # mètres depuis le centre de la pièce
HEDGE_HEIGHT = 1.1
HEDGE_SEED = 7  # tirage fixe : le même jardin à chaque rendu
# Arbres derrière la haie : (x, y, hauteur du houppier, rayon). Aucun dans l'axe x ∈ [−2,5 ; 0,5],
# où passe le reflet du soleil sur la résine.
TREES = (
    (-7.5, 14.5, 4.4, 1.9),
    (-4.4, 13.2, 3.8, 1.5),
    (2.4, 13.6, 4.0, 1.6),
    (5.2, 14.8, 4.8, 2.1),
    (8.6, 13.0, 3.6, 1.6),
)
# Arbustes en boule près de la baie : (x, y, rayon).
SHRUBS = ((-2.4, 5.2, 0.45), (2.3, 5.0, 0.55), (3.1, 5.6, 0.35))
PLUME_TIP_OFFSETS = ((0.0, 0.0, 0.93), (-0.12, 0.05, 0.84), (0.13, -0.04, 0.8))  # x, y en rayons ; z en hauteur
FOLIAGE_SPECULAR = 0.12  # 0,5 par défaut dans Blender
LEAF_DETAIL_RATIO = 0.18  # taille des « feuilles » par rapport aux grosses touffes
PLUME_EVERY = 5  # un arbuste élancé tous les cinq buissons de haie
LAWN_STRIPE_WIDTH = 1.2  # mètres : bandes de tonte
SKY_FILL_STRENGTH = 1400.0  # watts : la lumière du ciel sur les faces à contre-jour


def _foliage_material(name, dark, light):
    """Feuillage : couleur qui varie par touffes, translucide face au soleil."""
    mat = bpy.data.materials.new(name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.88
    # Feuillage vu de loin : presque mat. Un reflet fort blanchit les cimes au soleil et grise le haut contre le ciel.
    bsdf.inputs["Specular IOR Level"].default_value = FOLIAGE_SPECULAR
    bsdf.inputs["Subsurface Weight"].default_value = 0.15
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.0
    noise.inputs["Detail"].default_value = 8.0
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = dark + (1,)
    ramp.color_ramp.elements[1].color = light + (1,)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Subsurface Radius"])
    return mat


def _simple(name, color, roughness):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color + (1,)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def _lumpy(obj, strength, scale):
    """Contour irrégulier de feuillage : subdivision puis déplacement par un bruit de nuages."""
    texture = bpy.data.textures.new(f"{obj.name}_nuages", type="CLOUDS")
    texture.noise_scale = scale
    displace = obj.modifiers.new("Touffes", "DISPLACE")
    displace.texture = texture
    displace.strength = strength
    displace.texture_coords = "GLOBAL"
    # Second relief, très fin : des feuilles, pas une surface lisse.
    leaves = bpy.data.textures.new(f"{obj.name}_feuilles", type="CLOUDS")
    leaves.noise_scale = scale * LEAF_DETAIL_RATIO
    fine = obj.modifiers.new("Feuilles", "DISPLACE")
    fine.texture = leaves
    fine.strength = strength * LEAF_DETAIL_RATIO * 1.5
    fine.texture_coords = "GLOBAL"


def _link(obj, collection, material):
    for owner in obj.users_collection:
        owner.objects.unlink(obj)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    bpy.ops.object.shade_smooth()


def _crown(name, location, radius, height, collection, material, rng=None):
    """Houppier ou buisson ; avec `rng`, forme un peu étirée et tournée au hasard."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=radius, location=location)
    crown = bpy.context.active_object
    crown.name = name
    stretch_x, stretch_y = (rng.uniform(0.8, 1.35), rng.uniform(0.8, 1.2)) if rng else (1.0, 1.0)
    crown.scale = (stretch_x, stretch_y, height / (2 * radius))
    if rng:
        crown.rotation_euler = (rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), rng.uniform(0, math.pi))
    _lumpy(crown, radius * 0.35, radius * 0.45)
    _link(crown, collection, material)
    return crown


def _hedge(collection, materials, plume_material):
    """Haie libre : buissons de formes et de verts variés, avec quelques arbustes élancés."""
    rng = random.Random(HEDGE_SEED)
    x = -LAWN_SIZE[0] / 2
    i = 0
    while x < LAWN_SIZE[0] / 2:
        radius = rng.uniform(0.45, 0.75)
        height = HEDGE_HEIGHT * rng.uniform(0.7, 1.25)
        y = HEDGE_Y + (0.35 if i % 2 else -0.25) + rng.uniform(-0.15, 0.15)  # deux rangs en quinconce
        if i % PLUME_EVERY == PLUME_EVERY - 1:
            # Arbuste élancé (type graminée ou cyprès nain) qui casse la ligne de la haie.
            tall = HEDGE_HEIGHT * rng.uniform(1.5, 1.9)
            _crown(f"Plume_{i}", (x, y + 0.2, tall * 0.5), radius * 0.42, tall, collection, plume_material, rng)
            # Touffes serrées sur la pointe : une cime feuillue, pas un sommet lisse qui grisaille contre le ciel.
            for k, offset in enumerate(PLUME_TIP_OFFSETS):
                tip = (x + offset[0] * radius, y + 0.2 + offset[1] * radius, tall * offset[2])
                _crown(f"Plume_{i}_cime_{k}", tip, radius * 0.24, radius * 0.5, collection, plume_material)  # sans rng : la haie garde sa disposition
        else:
            _crown(f"Haie_{i}", (x, y, height * 0.5), radius, height, collection, rng.choice(materials), rng)
        x += radius * rng.uniform(0.7, 0.95)  # les buissons se chevauchent : une haie continue
        i += 1


def _lawn(collection):
    """Pelouse : plaques de vert, bandes de tonte discrètes et brins d'herbe en relief."""
    mat = _foliage_material("Pelouse", (0.06, 0.14, 0.03), (0.16, 0.3, 0.07))
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Subsurface Weight"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.95
    patches = next(n for n in nodes if n.bl_idname == "ShaderNodeTexNoise")
    ramp = next(n for n in nodes if n.bl_idname == "ShaderNodeValToRGB")
    stripes = nodes.new("ShaderNodeTexWave")
    stripes.wave_type, stripes.bands_direction = "BANDS", "X"
    stripes.inputs["Scale"].default_value = 1.0 / LAWN_STRIPE_WIDTH
    # L'objet est mis à l'échelle de la pelouse : on travaille en coordonnées monde pour des bandes en mètres.
    geometry = nodes.new("ShaderNodeNewGeometry")
    links.new(geometry.outputs["Position"], stripes.inputs["Vector"])
    links.new(geometry.outputs["Position"], patches.inputs["Vector"])
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    mix.inputs["Factor"].default_value = 0.25  # bandes à peine visibles
    links.new(patches.outputs["Fac"], mix.inputs["A"])
    links.new(stripes.outputs["Fac"], mix.inputs["B"])
    links.new(mix.outputs["Result"], ramp.inputs["Fac"])
    blades = nodes.new("ShaderNodeTexNoise")
    blades.inputs["Scale"].default_value = 260.0
    blades.inputs["Detail"].default_value = 4.0
    links.new(geometry.outputs["Position"], blades.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.8
    bump.inputs["Distance"].default_value = 0.01
    links.new(blades.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 3.6 + LAWN_SIZE[1] / 2, -0.02))
    lawn = bpy.context.active_object
    lawn.name = "Pelouse"
    lawn.scale = (LAWN_SIZE[0], LAWN_SIZE[1], 1)
    _link(lawn, collection, mat)


def _sky_fill(collection):
    """Lumière du ciel bleuté, liée au seul jardin : elle n'éclaire ni la pièce ni le sol en résine."""
    bpy.ops.object.light_add(type="AREA", location=(-7.0, 5.0, 6.0))
    fill = bpy.context.active_object
    fill.name = "Ciel_jardin"
    fill.data.shape = "RECTANGLE"
    fill.data.size, fill.data.size_y = 8.0, 6.0
    fill.data.energy = SKY_FILL_STRENGTH
    fill.data.color = (0.75, 0.85, 1.0)
    # Vers le jardin, en plongée et de biais depuis la gauche : les touffes prennent du modelé.
    fill.rotation_euler = (math.radians(-40), 0, math.radians(-30))
    fill.visible_camera = False
    fill.visible_glossy = False
    fill.light_linking.receiver_collection = collection


def add_garden():
    """Construit le jardin dans sa propre collection et renvoie celle-ci."""
    collection = bpy.data.collections.new(GARDEN_COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    leaves = _foliage_material("Feuillage", (0.05, 0.13, 0.03), (0.3, 0.45, 0.12))
    hedge_leaves = _foliage_material("Feuillage_haie", (0.02, 0.07, 0.02), (0.12, 0.24, 0.05))
    hedge_variants = (
        hedge_leaves,
        _foliage_material("Feuillage_haie_dore", (0.05, 0.09, 0.02), (0.22, 0.28, 0.07)),
        _foliage_material("Feuillage_haie_bleute", (0.025, 0.065, 0.03), (0.1, 0.21, 0.08)),
    )
    plume = _foliage_material("Feuillage_plume", (0.025, 0.08, 0.022), (0.09, 0.21, 0.05))  # vert franc : un vert sourd grisaille à contre-jour
    bark = _simple("Ecorce", (0.08, 0.06, 0.045), 0.9)
    _lawn(collection)
    _hedge(collection, hedge_variants, plume)
    for i, (x, y, height, radius) in enumerate(TREES):
        trunk_h = height * 0.3
        bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=trunk_h, location=(x, y, trunk_h / 2), vertices=12)
        trunk = bpy.context.active_object
        trunk.name = f"Tronc_{i}"
        _link(trunk, collection, bark)
        _crown(f"Houppier_{i}", (x, y, trunk_h + height * 0.38), radius, height * 0.78, collection, leaves)
    for i, (x, y, radius) in enumerate(SHRUBS):
        _crown(f"Arbuste_{i}", (x, y, radius * 0.85), radius, radius * 1.8, collection, hedge_leaves)
    _sky_fill(collection)
    return collection
