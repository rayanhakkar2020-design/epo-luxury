"""Mobilier simple par type de pièce, pour donner l'échelle aux rendus de sols.

Les meubles restent contre le mur de droite et dans le coin du fond à gauche :
le centre et le premier plan du sol restent dégagés, c'est lui qu'on vend.
Repère : x de -3 (gauche) à 3 (droite), y de -3,5 (caméra) à 3,5 (baie), z vers le haut.
"""

import math

import bpy

BEVEL_WIDTH = 0.025  # arêtes adoucies : un meuble réel n'a pas d'angle vif
FABRIC_WEAVE_SCALE = 900.0  # trame du tissu : très fine, visible seulement en lumière rasante


def material(name, color, roughness=0.6, metallic=0.0, coat=0.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color + (1.0,)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Coat Weight"].default_value = coat
    return mat


def fabric(name, color):
    """Tissu mat avec reflet velouté et trame en relief (bruit très fin sur la normale)."""
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = material(name, color, roughness=0.95)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Sheen Weight"].default_value = 0.4
    weave = nodes.new("ShaderNodeTexNoise")
    weave.inputs["Scale"].default_value = FABRIC_WEAVE_SCALE
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.0005
    links.new(weave.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def abat_jour():
    mat = bpy.data.materials.get("Abat_jour")
    if mat:
        return mat
    mat = material("Abat_jour", (0.9, 0.85, 0.76), roughness=0.9)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Emission Color"].default_value = (1.0, 0.8, 0.55, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 1.5
    return mat


def palette():
    return {
        "lin": fabric("Lin", (0.55, 0.5, 0.43)),
        "coussin": fabric("Coussin", (0.42, 0.36, 0.3)),
        "drap": fabric("Drap", (0.85, 0.84, 0.8)),
        "chene": material("Chene", (0.32, 0.2, 0.11), roughness=0.5),
        "noyer": material("Noyer", (0.12, 0.07, 0.04), roughness=0.45, coat=0.4),
        "pierre": material("Pierre", (0.78, 0.76, 0.72), roughness=0.25, coat=0.6),
        "laque": material("Laque", (0.86, 0.85, 0.83), roughness=0.3),
        "metal": material("Metal", (0.03, 0.03, 0.03), roughness=0.3, metallic=1.0),
        "laiton": material("Laiton", (0.8, 0.6, 0.3), roughness=0.25, metallic=1.0),
        "miroir": material("Miroir", (0.95, 0.95, 0.95), roughness=0.0, metallic=1.0),
        "cuir": material("Cuir", (0.05, 0.04, 0.035), roughness=0.4, coat=0.5),
        "rouge": material("Armoire", (0.5, 0.05, 0.04), roughness=0.35, coat=0.6),
        "abat_jour": abat_jour(),
    }


def block(name, size, location, mat, bevel=BEVEL_WIDTH):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new("Arrondi", "BEVEL")
        modifier.width = min(bevel, min(size) / 3)
        modifier.segments = 3
        bpy.ops.object.shade_smooth()
    return obj


def cylinder(name, radius, depth, location, mat, vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=location, vertices=vertices)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def sphere(name, radius, location, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location, segments=32, ring_count=16)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def lamp(m, x, y, height=1.6):
    """Lampadaire : socle, tige laiton et abat-jour en tissu éclairé de l'intérieur."""
    cylinder("Lampe_socle", 0.16, 0.025, (x, y, 0.0125), m["metal"])
    cylinder("Lampe_tige", 0.012, height, (x, y, height / 2), m["laiton"], vertices=12)
    bpy.ops.mesh.primitive_cone_add(radius1=0.24, radius2=0.16, depth=0.3, location=(x, y, height + 0.05), vertices=48)
    shade = bpy.context.active_object
    shade.name = "Abat_jour"
    shade.data.materials.append(m["abat_jour"])
    bpy.ops.object.shade_smooth()
    bpy.ops.object.light_add(type="POINT", location=(x, y, height))
    bulb = bpy.context.active_object
    bulb.name = "Ampoule_lampadaire"
    bulb.data.energy = 25
    bulb.data.color = (1.0, 0.82, 0.6)
    bulb.data.shadow_soft_size = 0.08


def stool(m, x, y, seat=0.75):
    cylinder("Assise", 0.19, 0.06, (x, y, seat), m["cuir"])
    cylinder("Pied", 0.025, seat, (x, y, seat / 2), m["laiton"], vertices=16)
    cylinder("Socle", 0.2, 0.02, (x, y, 0.01), m["laiton"])


def salon(m):
    # Canapé contre le mur de droite, table basse ronde, plante au fond à gauche.
    x, y, length = 2.5, 1.2, 2.3
    block("Canape_base", (0.95, length, 0.4), (x, y, 0.22), m["lin"])
    block("Canape_dossier", (0.24, length, 0.5), (x + 0.36, y, 0.62), m["lin"])
    for side in (-1, 1):
        block("Accoudoir", (0.95, 0.2, 0.62), (x, y + side * (length / 2 - 0.1), 0.33), m["lin"])
    for i in (-1, 0, 1):
        block("Coussin", (0.7, 0.62, 0.16), (x - 0.08, y + i * 0.64, 0.5), m["coussin"], bevel=0.06)
    cylinder("Table_basse", 0.48, 0.05, (1.25, y, 0.4), m["pierre"])
    cylinder("Table_pied", 0.18, 0.38, (1.25, y, 0.19), m["metal"])
    lamp(m, -2.55, 3.05)


def chambre(m):
    # Lit tête contre le mur de droite, chevets, plante.
    x, y = 2.0, 1.5
    block("Lit_cadre", (2.05, 1.7, 0.3), (x, y, 0.18), m["chene"])
    block("Matelas", (1.95, 1.6, 0.22), (x, y, 0.43), m["drap"], bevel=0.06)
    block("Couette", (1.3, 1.66, 0.08), (x - 0.35, y, 0.57), m["coussin"], bevel=0.04)
    block("Tete_de_lit", (0.1, 1.9, 0.9), (2.95, y, 0.55), m["lin"])
    for side in (-1, 1):
        block("Oreiller", (0.42, 0.62, 0.14), (2.62, y + side * 0.38, 0.62), m["drap"], bevel=0.07)
        block("Chevet", (0.45, 0.45, 0.5), (2.7, y + side * 1.25, 0.25), m["chene"])
    lamp(m, -2.55, 3.05)


def entree(m):
    # Console et miroir rond sur le mur de droite, banc, plante.
    block("Console", (0.38, 1.6, 0.06), (2.78, 1.4, 0.82), m["noyer"])
    for dy in (-0.75, 0.75):
        block("Console_pied", (0.04, 0.04, 0.8), (2.78, 1.4 + dy, 0.4), m["laiton"], bevel=0)
    mirror = cylinder("Miroir", 0.5, 0.02, (2.985, 1.4, 1.6), m["miroir"])
    mirror.rotation_euler = (0, math.pi / 2, 0)
    cylinder("Cadre_miroir", 0.52, 0.015, (2.995, 1.4, 1.6), m["laiton"]).rotation_euler = (0, math.pi / 2, 0)
    block("Banc", (0.4, 1.3, 0.08), (2.75, -0.6, 0.45), m["chene"])
    block("Banc_assise", (0.36, 1.26, 0.06), (2.75, -0.6, 0.52), m["lin"], bevel=0.02)
    for dy in (-0.55, 0.55):
        block("Banc_pied", (0.36, 0.05, 0.42), (2.75, -0.6 + dy, 0.21), m["chene"], bevel=0)
    lamp(m, -2.55, 3.05)


def bureau(m):
    # Bureau, chaise, bibliothèque basse.
    block("Plateau", (0.8, 1.7, 0.04), (2.5, 1.2, 0.75), m["chene"])
    for dx in (-0.35, 0.35):
        for dy in (-0.8, 0.8):
            block("Pied", (0.04, 0.04, 0.73), (2.5 + dx, 1.2 + dy, 0.365), m["metal"], bevel=0)
    block("Chaise_assise", (0.48, 0.48, 0.07), (1.85, 1.2, 0.47), m["cuir"])
    block("Chaise_dossier", (0.06, 0.46, 0.45), (1.6, 1.2, 0.75), m["cuir"])
    cylinder("Chaise_pied", 0.03, 0.44, (1.85, 1.2, 0.22), m["metal"], vertices=16)
    block("Bibliotheque", (0.4, 1.8, 0.9), (2.78, -1.0, 0.45), m["laque"])
    lamp(m, -2.55, 3.05)


def boutique(m):
    # Comptoir laqué sombre à plateau de pierre, tabourets, plante.
    block("Comptoir", (0.6, 2.4, 1.0), (2.55, 1.0, 0.5), m["noyer"])
    block("Plateau", (0.7, 2.5, 0.05), (2.52, 1.0, 1.03), m["pierre"])
    for dy in (-0.7, 0.0, 0.7):
        stool(m, 1.9, 1.0 + dy)
    lamp(m, -2.55, 3.05)


def coiffure(m):
    # Deux postes : miroir mural, tablette, fauteuil.
    for i, y in enumerate((0.2, 1.8)):
        block(f"Miroir_{i}", (0.02, 0.9, 1.2), (2.985, y, 1.35), m["miroir"], bevel=0)
        block(f"Cadre_{i}", (0.02, 0.96, 1.26), (2.995, y, 1.35), m["laiton"], bevel=0)
        block(f"Tablette_{i}", (0.35, 1.0, 0.04), (2.82, y, 0.85), m["pierre"])
        cylinder(f"Fauteuil_pied_{i}", 0.05, 0.42, (2.15, y, 0.21), m["laiton"], vertices=16)
        cylinder(f"Fauteuil_socle_{i}", 0.28, 0.03, (2.15, y, 0.015), m["laiton"])
        block(f"Fauteuil_assise_{i}", (0.55, 0.55, 0.14), (2.15, y, 0.5), m["cuir"], bevel=0.05)
        block(f"Fauteuil_dossier_{i}", (0.12, 0.55, 0.6), (1.86, y, 0.85), m["cuir"], bevel=0.05)
        for side in (-1, 1):
            block(f"Fauteuil_bras_{i}", (0.5, 0.08, 0.18), (2.15, y + side * 0.3, 0.66), m["cuir"], bevel=0.03)
    lamp(m, -2.55, 3.05)


def cuisine(m):
    # Îlot central blanc à plateau de pierre, trois tabourets côté séjour.
    block("Ilot", (0.95, 2.2, 0.88), (1.7, 1.3, 0.44), m["laque"])
    block("Plateau", (1.05, 2.3, 0.05), (1.7, 1.3, 0.905), m["pierre"])
    for dy in (-0.7, 0.0, 0.7):
        stool(m, 1.0, 1.3 + dy, seat=0.65)
    block("Meubles_hauts", (0.38, 2.6, 0.75), (2.81, 1.3, 1.9), m["laque"])
    lamp(m, -2.55, 3.05)


def garage(m):
    # Établi, servante d'atelier rouge, étagère métallique.
    block("Etabli", (0.75, 2.0, 0.06), (2.6, 1.3, 0.9), m["chene"])
    for dx in (-0.32, 0.32):
        for dy in (-0.95, 0.95):
            block("Etabli_pied", (0.05, 0.05, 0.88), (2.6 + dx, 1.3 + dy, 0.44), m["metal"], bevel=0)
    block("Panneau", (0.03, 2.0, 0.9), (2.985, 1.3, 1.5), m["laque"], bevel=0)
    block("Servante", (0.5, 0.75, 1.0), (2.7, -0.6, 0.55), m["rouge"])
    for i in range(4):
        block("Tiroir", (0.01, 0.7, 0.02), (2.445, -0.6, 0.3 + i * 0.22), m["metal"], bevel=0)
    for i, z in enumerate((0.1, 0.65, 1.2, 1.75)):
        block(f"Etagere_{i}", (0.45, 1.2, 0.03), (-2.75, 2.8, z), m["metal"], bevel=0)
    for dx in (-0.21, 0.21):
        for dy in (-0.58, 0.58):
            block("Montant", (0.03, 0.03, 1.85), (-2.75 + dx, 2.8 + dy, 0.925), m["metal"], bevel=0)
    for i, (dy, z, color) in enumerate(((-0.3, 0.8, "rouge"), (0.25, 0.8, "laque"), (0.0, 1.35, "laque"))):
        block(f"Caisse_{i}", (0.38, 0.4, 0.28), (-2.75, 2.8 + dy, z), m[color])


KITS = {
    "salon": salon,
    "chambre": chambre,
    "entree": entree,
    "bureau": bureau,
    "boutique": boutique,
    "coiffure": coiffure,
    "cuisine": cuisine,
    "garage": garage,
}


def add_furniture(kit):
    """Ajoute le mobilier du type de pièce `kit` ; ne fait rien pour 'vide' ou un nom inconnu."""
    builder = KITS.get(kit)
    if builder:
        builder(palette())
