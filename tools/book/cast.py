"""The photographs for the cover's collage, rendered plain and grey: a sea, a speaker on a block, and an audience from behind.
usage (Blender's python): cast.py <sea|speaker|crowd> <out dir>"""
import math, random, sys
import bpy, mathutils

WHAT, OUT = sys.argv[1], sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; V = mathutils.Vector; R = random.Random(23)


def mat(v, rough=.7, spec=.5):
    m = bpy.data.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (v, v, v, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = spec; return m


def sun(rot, e, a=.02): l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.angle = a; o = bpy.data.objects.new("s", l); S.collection.objects.link(o); o.rotation_euler = rot
def camera(loc, to, lens): c = bpy.data.cameras.new("c"); c.lens = lens; c.clip_end = 2000; o = bpy.data.objects.new("c", c); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (V(to) - V(loc)).to_track_quat("-Z", "Y").to_euler(); S.camera = o


def dress(name, at=(0, 0, 0), back=False, k=1., tone=.03, legs=True):
    """bring a figure in and tailor it: each garment is its patch of body, grown, fused and pressed smooth"""
    old = set(S.objects); bpy.ops.wm.obj_import(filepath=f"{OUT}/{name}.obj"); new = [o for o in S.objects if o not in old]
    for o in new:
        part = o.name.split(".")[0]; o.scale = (k,) * 3; o.location = at
        if back: o.rotation_euler.z += math.pi
        if part in ("trousers", "shoes") and not legs: bpy.data.objects.remove(o); continue
        o.data.materials.clear(); o.data.materials.append(mat({"skin": .10, "hair": .015}.get(part, tone), .8))
        grow, voxel, press = {"jacket": (.013, .010, 9), "trousers": (.013, .010, 8), "shoes": (.004, .006, 3), "hair": (.007, .007, 4), "skin": (0, 0, 0)}[part]
        if grow:
            for t, v in (("SOLIDIFY", dict(thickness=.016, offset=0)), ("REMESH", dict(mode="VOXEL", voxel_size=voxel)), ("DISPLACE", dict(strength=grow, mid_level=0)), ("SMOOTH", dict(factor=1, iterations=press)), ("REMESH", dict(mode="VOXEL", voxel_size=voxel)), ("DISPLACE", dict(strength=grow * .5, mid_level=0))):
                m = o.modifiers.new(t, t)
                for q, w in v.items(): setattr(m, q, w)
            if part in ("jacket", "trousers"):
                t = bpy.data.textures.new("f", "CLOUDS"); t.noise_scale = .16; m = o.modifiers.new("folds", "DISPLACE"); m.texture = t; m.strength = .016; m.texture_coords = "OBJECT"; e = bpy.data.objects.new("e", None); e.scale = (1, 1, .8); m.texture_coords_object = e
            m = o.modifiers.new("s", "SMOOTH"); m.iterations = 2; m.factor = .6
        for p in o.data.polygons: p.use_smooth = True


def rod(a, b, r, m): a, b = V(a), V(b); bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=(b - a).length, location=(a + b) / 2); o = bpy.context.object; o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m)


INK, GREY = mat(.03, .6), mat(.32, .85)
if WHAT == "sea":
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; m = o.modifiers.new("o", "OCEAN"); m.resolution = m.viewport_resolution = 22; m.spatial_size = 90; m.repeat_x, m.repeat_y = 3, 4; m.wave_scale = 5.2; m.choppiness = 1.35; m.wind_velocity = 21; m.wave_scale_min = .02; m.wave_alignment = .35; m.random_seed = 5; m.time = 3.2; m.use_foam = True; m.foam_coverage = .22; m.foam_layer_name = "foam"
    w = bpy.data.materials.new("w"); w.use_nodes = True; n = w.node_tree; b = n.nodes["Principled BSDF"]; a = n.nodes.new("ShaderNodeVertexColor"); a.layer_name = "foam"; r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .02; r.color_ramp.elements[0].color = (.012, .012, .012, 1); r.color_ramp.elements[1].position = .5; r.color_ramp.elements[1].color = (.95, .95, .95, 1)
    n.links.new(a.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .22; o.data.materials.append(w)
    camera((120, -20, 7.5), (128, 90, 9), 52); sun((math.radians(74), 0, math.radians(158)), 5); res = (1500, 1000); S.render.film_transparent = True; amb = .5
elif WHAT in ("speaker", "sit"):
    dress(WHAT, tone=.045)
    if WHAT == "speaker":
        x = .40; rod((x, -.05, 0), (x, -.05, 1.44), .009, INK); rod((x, -.05, .012), (x, -.05, 0), .13, INK); rod((x, -.05, 1.44), (x - .14, -.05, 1.52), .013, INK); rod((x - .06, -.05, 1.475), (x - .20, -.05, 1.555), .024, INK); bpy.ops.mesh.primitive_uv_sphere_add(radius=.034, location=(x - .215, -.05, 1.563)); bpy.context.object.data.materials.append(INK)
    camera((.1, -9, .95), (.1, 0, .88), 150); sun((math.radians(58), 0, math.radians(-52)), 7); sun((math.radians(-60), 0, math.radians(40)), 3); res = (1100, 1100); S.render.film_transparent = True; amb = .12
else:
    n = 0
    for r in range(3):
        for i in range(-6, 7):
            if R.random() < .05: continue
            w = R.choice(["back0", "back1", "back2", "back3", "back4", "back1"]); w = "hand" if (r, i) in ((1, -2), (2, 3)) else w
            dress(w, (i * .60 + (r % 2) * .3 + R.uniform(-.05, .05), -r * .85, -1.36 - r * .10 + R.uniform(-.05, .05)), True, R.uniform(.95, 1.08), R.choice([.02, .03, .05, .09]), False)
    camera((.1, -7.2, .55), (0, 0, -.06), 62); sun((math.radians(-66), 0, math.radians(20)), 4.5); sun((math.radians(-74), 0, math.radians(-34)), 2); res = (1800, 900); S.render.film_transparent = True; amb = .12
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); S.world.node_tree.nodes["Background"].inputs[1].default_value = amb
S.render.engine = "CYCLES"; S.cycles.samples = 24; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = res; S.view_settings.view_transform = "Standard"
S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; S.render.filepath = f"{OUT}/{WHAT}.png"; bpy.ops.render.render(write_still=True)
