"""Ambiance du soir : la même pièce au crépuscule, lampes et spots allumés.

S'applique à la scène de jour déjà construite : on éteint le soleil, on passe le ciel au bleu
nuit avec une lueur orangée à l'horizon, et on allume les lumières artificielles. La résine
montre alors ses reflets sous lumière chaude, comme chez le client le soir.
"""

import math

import bpy

# Ciel du crépuscule vu par la baie, par position dans le dégradé de hauteur (exterior_material).
DUSK_STOPS = (
    (0.02, 0.025, 0.02),  # pied de haie : presque noir
    (0.035, 0.045, 0.04),  # feuillage dans la pénombre
    (0.08, 0.07, 0.07),  # cimes, dernières lueurs
    (0.95, 0.42, 0.16),  # horizon orangé
    (0.07, 0.1, 0.28),  # ciel bleu nuit
)
DUSK_SKY_STRENGTH = 1.1
DUSK_SKYLIGHT = ((0.12, 0.16, 0.35, 1), 0.22)  # le puits de lumière : bleu nuit, faible
DUSK_AMBIENT = {"Lumiere_puits": 4.0, "Lumiere_baie": 10.0, "Ciel_jardin": 120.0}
DUSK_AMBIENT_COLOR = (0.55, 0.65, 1.0)
WARM_WHITE = (1.0, 0.76, 0.5)  # ampoule à 2700 K
LAMP_BULB_WATTS = 90.0
LAMP_SHADE_GLOW = 5.0
SPOT_WATTS = 240.0
SPOT_CONE_DEG = 52.0  # faisceau resserré : une flaque de lumière sous chaque spot
SPOT_BLEND = 0.45  # bord doux, comme un vrai spot
EVENING_EXPOSURE = 0.4
NIGHT_GLASS_IOR = 1.45  # le soir, la pièce allumée se reflète dans la baie, comme en vrai


def _dusk_exterior():
    mat = bpy.data.materials.get("Exterieur")
    if not mat:
        return
    nodes = mat.node_tree.nodes
    ramp = next(n for n in nodes if n.bl_idname == "ShaderNodeValToRGB")
    for element, color in zip(sorted(ramp.color_ramp.elements, key=lambda e: e.position), DUSK_STOPS):
        element.color = color + (1,)
    for emission in (n for n in nodes if n.bl_idname == "ShaderNodeEmission"):
        if emission.inputs["Color"].is_linked:
            emission.inputs["Strength"].default_value = DUSK_SKY_STRENGTH
        else:
            emission.inputs["Color"].default_value = (0, 0, 0, 1)  # plus de disque solaire


def _dusk_skylight():
    mat = bpy.data.materials.get("Ciel")
    if not mat:
        return
    emission = next(n for n in mat.node_tree.nodes if n.bl_idname == "ShaderNodeEmission")
    emission.inputs["Color"].default_value, emission.inputs["Strength"].default_value = DUSK_SKYLIGHT


def _dim_daylight():
    sun = bpy.data.objects.get("Soleil")
    if sun:
        sun.data.energy = 0.0
    for name, watts in DUSK_AMBIENT.items():
        light = bpy.data.objects.get(name)
        if light:
            light.data.energy = watts
            light.data.color = DUSK_AMBIENT_COLOR


def _lamps_on():
    bulb = bpy.data.objects.get("Ampoule_lampadaire")
    if bulb:
        bulb.data.energy = LAMP_BULB_WATTS
    shade = bpy.data.materials.get("Abat_jour")
    if shade:
        shade.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = LAMP_SHADE_GLOW


def _spot_beams():
    """Un vrai faisceau sous chaque spot encastré : des flaques de lumière chaude sur la résine."""
    for spot in [obj for obj in bpy.data.objects if obj.name.startswith("Spot_")]:
        x, y, z = spot.location
        bpy.ops.object.light_add(type="SPOT", location=(x, y, z - 0.02))
        beam = bpy.context.active_object
        beam.name = f"Faisceau_{spot.name}"
        beam.data.energy = SPOT_WATTS
        beam.data.color = WARM_WHITE
        beam.data.spot_size = math.radians(SPOT_CONE_DEG)
        beam.data.spot_blend = SPOT_BLEND
        beam.data.shadow_soft_size = 0.03


def _night_glass():
    glass = bpy.data.materials.get("Verre")
    if glass:
        glass.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = NIGHT_GLASS_IOR


def apply_evening(scene):
    _night_glass()
    _dusk_exterior()
    _dusk_skylight()
    _dim_daylight()
    _lamps_on()
    _spot_beams()
    scene.view_settings.exposure = EVENING_EXPOSURE
