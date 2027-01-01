import bpy, os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, time
from pose import *
pose(False)
sc=bpy.context.scene
render('_warm',(0,-30,7),(0,0,7),False,(64,64),66,1)      # sets up Cycles on the GPU
for o in O.values(): o.hide_render=False                  # the preview shows one hand per arm, the file has all three
w=sc.world; w.light_settings.distance=1.3
meshes={}
for o in O.values(): meshes.setdefault(o.data.name,o)
limbs=[o for n,o in O.items() if any(n.startswith(k) for k in ('upper','foreM','cuff','hand','thigh','shinM','shoe','sole','laces'))]
for o in O.values():
    if 'AO' not in o.data.color_attributes: o.data.color_attributes.new('AO','FLOAT_COLOR','POINT')
    o.data.color_attributes.active_color=o.data.color_attributes['AO']
sc.render.bake.target='VERTEX_COLORS'; sc.cycles.samples=256
def bake(objs,hide):
    for o in hide: o.hide_render=True
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.hide_render=False; o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.bake(type='AO')
    for o in hide: o.hide_render=False
t=time.time()
core=[o for o in O.values() if o not in limbs]; bake(core,limbs); print('BAKE core',round(time.time()-t,1)); t=time.time()
# limbs bake on their own, spread apart: a joint that is hidden now must not come out black once it bends
seen=set(); tmp=[]
for i,o in enumerate(limbs):
    if o.data.name in seen: continue
    seen.add(o.data.name); d=bpy.data.objects.new('tmp%d'%i,o.data); bpy.context.collection.objects.link(d); d.location=(60+i*12,0,0); tmp.append(d)
bpy.context.view_layer.update(); bake(tmp,list(O.values())); print('BAKE limbs',round(time.time()-t,1))
for d in tmp: bpy.data.objects.remove(d)
for m in {o.data for o in O.values()}:
    n=len(m.vertices); a=np.empty(n*4,np.float32); c=np.empty(n*4,np.float32)
    m.color_attributes['AO'].data.foreach_get('color',a); m.color_attributes['Col'].data.foreach_get('color',c)
    a=a.reshape(-1,4); c=c.reshape(-1,4); c[:,0]=a[:,0]; c[:,2]=1; m.color_attributes['Col'].data.foreach_set('color',c.ravel())
    m.color_attributes.remove(m.color_attributes['AO']); m.color_attributes.active_color=m.color_attributes['Col']
    print('AO',m.name,round(float(a[:,0].min()),2),round(float(a[:,0].mean()),2))
for e in J.values(): e.rotation_euler=(0,0,0)
bpy.ops.object.select_all(action='DESELECT')
for o in list(O.values())+list(J.values()): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'galih_raw.glb',export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_animations=False,export_skins=False,export_morph=False,
  export_normals=True,export_texcoords=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False)
print('EXPORT',os.path.getsize(OUT+'galih_raw.glb')//1024,'KB')
