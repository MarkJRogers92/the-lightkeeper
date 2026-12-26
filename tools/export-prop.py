"""Blender script for the checked .blend scenes in the Lightkeeper prop folders."""
import sys
from collections import defaultdict

import bpy
from mathutils import Matrix, Vector

scene = bpy.context.scene
props = [p for p in scene.objects if p.type in {'MESH', 'CURVE'} and not p.hide_render
         and not p.name.startswith('_')]
assert props, 'No prop geometry in review scene'

# The game swaps these material names for its own Three.js finishes.
batches = defaultdict(list)
hinges = {}
for prop in props:
    hinge = prop.get('joint')
    if hinge:
        point = tuple(prop['pivot'])
        if hinges.setdefault(hinge, point) != point:
            raise ValueError('Mixed pivot coordinates on ' + hinge)
    batches[hinge, prop.get('finish', 'paint')].append(prop)

bpy.ops.object.select_all(action='DESELECT')
for prop in props:
    prop.select_set(True)
bpy.context.view_layer.objects.active = props[0]
bpy.ops.object.convert(target='MESH')
parents = {}
for name, anchor in hinges.items():
    # A casting can have the same name as its hinge (for example Clapper).
    existing = bpy.data.objects.get(name)
    if existing is not None:
        existing.name = name + ' casting'
    parent = bpy.data.objects.new(name, None)
    scene.collection.objects.link(parent)
    parent.location = anchor
    parents[name] = parent

finished = list(parents.values())
for (hinge, finish), parts in batches.items():
    # Join in the local frame of the handle, shutter or bell that turns the part.
    origin = Vector(hinges.get(hinge, (0, 0, 0)))
    material = bpy.data.materials.get(finish) or bpy.data.materials.new(finish)
    for part in parts:
        part.data.transform(Matrix.Translation(-origin) @ part.matrix_world)
        part.matrix_world = Matrix.Identity(4)
        part.data.materials.clear()
        part.data.materials.append(material)
    bpy.context.view_layer.update()
    if len(parts) > 1:
        with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts):
            bpy.ops.object.join()
    mesh = parts[0]
    mesh.parent = parents.get(hinge)
    mesh.name = finish
    finished.append(mesh)

bpy.ops.object.select_all(action='DESELECT')
for item in finished:
    item.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', use_selection=True,
                          export_yup=True, export_animations=False, export_cameras=False,
                          export_lights=False, export_texcoords=True, export_normals=True)
