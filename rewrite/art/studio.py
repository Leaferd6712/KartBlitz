"""Render a local equirectangular studio probe with Blender 5.2 in background mode."""
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 512
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'HDR'
scene.render.filepath = str(Path(__file__).resolve().parents[1] / 'src' / 'studio.hdr')
bpy.ops.object.camera_add(location=(0, 0, 1.1), rotation=(1.57079633, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = 'PANO'
scene.camera.data.panorama_type = 'EQUIRECTANGULAR'


def panel(location, size, rgb, watts=0):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.scale = size
    mat = bpy.data.materials.new("Studio")
    mat.use_nodes = True
    inputs = mat.node_tree.nodes.get("Principled BSDF").inputs
    inputs["Base Color"].default_value = (*rgb, 1)
    inputs["Emission Color"].default_value = (*rgb, 1)
    inputs["Emission Strength"].default_value = watts
    obj.data.materials.append(mat)


panel((0, 0, 0), (9, 9, .01), (.16, .16, .19))
panel((0, 0, 6), (9, 9, .01), (.16, .17, .22))
for side in (-1, 1):
    panel((side*7, 0, 3), (.1, 8, 3), (.09, .10, .13))
    panel((0, side*7, 3), (8, .1, 3), (.19, .20, .26))
    panel((side*2, 0, 5.5), (.65, 4, .03), (1, .96, .9), 7)
    panel((0, side*6.5, 2), (5, .01, .12), (.5, .74, 1), 5)
    color = (1, .63, .43) if side == 1 else (.41, .77, 1)
    for offset in (-3, 0, 3):
        panel((side*6.5, offset, 2.8), (.03, .44, 2.1), color, 5)
bpy.ops.render.render(write_still=True)
