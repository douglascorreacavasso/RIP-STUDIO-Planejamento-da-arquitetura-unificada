import bpy,sys,math,mathutils
arq,saida,vista=sys.argv[-3],sys.argv[-2],sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=arq)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
lo=mathutils.Vector((1e9,)*3);hi=mathutils.Vector((-1e9,)*3)
for o in objs:
    for c in o.bound_box:
        w=o.matrix_world@mathutils.Vector(c);lo=mathutils.Vector(map(min,lo,w));hi=mathutils.Vector(map(max,hi,w))
cen=(lo+hi)/2;r=(hi-lo).length/2
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));bpy.context.scene.collection.objects.link(cam)
cam.data.type='ORTHO';cam.data.ortho_scale=r*2.05
az=math.radians(float(vista));el=math.radians(28)
d=mathutils.Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))*r*4
cam.location=cen+d;cam.rotation_euler=(cen-cam.location).to_track_quat('-Z','Y').to_euler()
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='BLENDER_WORKBENCH';sc.display.shading.light='FLAT';sc.display.shading.color_type='TEXTURE'
sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=256;sc.render.filepath=saida
sc.view_settings.view_transform='Standard'
bpy.ops.render.render(write_still=True)
print('ok',saida,[round(x,2) for x in lo],[round(x,2) for x in hi])
