# joints + instancing + preview render
import bpy, math, sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mathutils import Matrix, Euler, Vector
from model import *
J={}
def joint(n,loc,parent=None):
    e=bpy.data.objects.new(n,None); bpy.context.collection.objects.link(e); e.location=loc
    if parent: e.parent=J[parent]
    J[n]=e; return e
def put(ob,j,world_origin=None):
    """parent keeping the mesh's current world placement relative to the joint's rest position"""
    ob.parent=J[j]; ob.matrix_parent_inverse=Matrix(); 
W={'root':(0,0,0),'hips':HIPS,'torso':HIPS,'headJ':NECK}
joint('root',(0,0,0)); joint('hips',HIPS,'root'); joint('torsoJ',(0,0,0),'hips')
for k in ('torso','hem','collar','neck','ziptape','zip','puller','pockettape','pocketzip','strap','buckle','bag'): O[k].location=(0,0,0); put(O[k],'torsoJ')
O['pelvis'].location=(0,0,0); put(O['pelvis'],'hips')
joint('headJ',tuple(NECK[i]-HIPS[i] for i in range(3)),'torsoJ')
for k in ('head','throat','hair','haircap','browL','browR'): O[k].location=Vector(O[k].location)-Vector(NECK); put(O[k],'headJ')
def inst(k,name,j,loc=(0,0,0),mirror=False):
    me=O[k].data
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); ob.location=loc
    if mirror: ob.scale.x=-1
    put(ob,j); O[name]=ob; return ob
for s,S_ in ((-1,'R'),(1,'L')):
    joint('arm'+S_,(s*SHO,.05,SHZ-HIPS[2]),'torsoJ'); joint('fore'+S_,(0,0,-LU),'arm'+S_); joint('hand'+S_,(0,0,-LF-.16),'fore'+S_)
    m=s>0
    inst('upper','upper'+S_,'arm'+S_,mirror=m); inst('fore','foreM'+S_,'fore'+S_,mirror=m); inst('cuff','cuff'+S_,'fore'+S_,mirror=m)
    for k in ('Open','Soft','Grip'): inst('hand'+k,'hand'+k+S_,'hand'+S_,mirror=m)      # the site shows one of the three
    joint('leg'+S_,(s*HIPX,0,HIPZ-HIPS[2]),'hips'); joint('shin'+S_,(0,0,-LT),'leg'+S_); joint('foot'+S_,(0,0,-LS+.03),'shin'+S_)
    inst('thigh','thigh'+S_,'leg'+S_,mirror=m); inst('shin','shinM'+S_,'shin'+S_,mirror=m)
    for k in ('shoe','sole','laces'): inst(k,k+S_,'foot'+S_,mirror=m)
for k in ('upper','fore','cuff','handOpen','handSoft','handGrip','thigh','shin','shoe','sole','laces'): bpy.data.objects.remove(O.pop(k))
D=math.radians
def pose(wave):
    for s,S_ in ((-1,'R'),(1,'L')):
        J['arm'+S_].rotation_euler=Euler((D(4),D(-s*16),0)); J['fore'+S_].rotation_euler=Euler((D(-10),D(s*4),0)); J['hand'+S_].rotation_euler=Euler((0,0,D(s*-70)))
        J['leg'+S_].rotation_euler=Euler((0,D(-s*3),0)); J['foot'+S_].rotation_euler=Euler((0,D(s*3),D(s*8)))
    if wave:
        J['armR'].rotation_euler=Euler((D(-18),D(38),0)); J['foreR'].rotation_euler=Euler((D(-8),D(134),0)); J['handR'].rotation_euler=Euler((D(-4),D(8),0))
        J['headJ'].rotation_euler=Euler((D(2),D(-5),D(-6)))
    else: J['headJ'].rotation_euler=Euler((0,0,0))

def render(tag,cam,look,wave=False,res=(760,760),lens=70,spp=40):
    sc=bpy.context.scene; pose(wave)
    for n in ('handSoftR','handGripR','handOpenL','handGripL'): O[n].hide_render=True
    if 'cam' not in bpy.data.objects:
        c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); sc.camera=c
        for n,l,e,sz,co in (('key',(-7,-10,19),1900,5,(1,.93,.84)),('fill',(9,-9,9),500,8,(.75,.85,1)),('rim',(6,9,17),2100,4,(.8,.9,1)),('rim2',(-8,7,13),900,4,(1,.85,.8))):
            d=bpy.data.lights.new(n,'AREA'); d.energy=e; d.size=sz; d.color=co; o=bpy.data.objects.new(n,d); bpy.context.collection.objects.link(o); o.location=l; o.rotation_euler=(Vector((0,0,10))-Vector(l)).to_track_quat('-Z','Y').to_euler()
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
        for n in w.node_tree.nodes:
            if n.type=='BACKGROUND': n.inputs[0].default_value=(.55,.68,.82,1); n.inputs[1].default_value=.55
        sc.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
        for d in p.devices: d.use=d.type=='OPTIX'
        sc.cycles.device='GPU'; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'
    c=bpy.data.objects['cam']; c.location=cam; c.data.lens=lens; c.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
    sc.cycles.samples=spp; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=OUT+tag+'.png'; bpy.ops.render.render(write_still=True)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['front','bust','back']
    import time
    V_={'wave':((-3,-24,9.6),(-.1,0,8.6),True,(760,820),62),'front':((0,-30,7.2),(0,0,7.0),False,(560,900),66),'q':((-14,-26,8),(0,0,7.0),False,(560,900),66),'side':((-30,0,7.2),(0,0,7.0),False,(560,900),66),'back':((0,30,7.2),(0,0,7.0),False,(560,900),66),
        'bust':((0,-22,11.2),(-.3,0,10.3),True,(860,820),80),'face':((0,-20,11.2),(0,0,11.2),False,(760,760),110),'faceq':((-9,-18,11.8),(0,0,11.2),False,(760,760),110),'backh':((8,19,12),(0,0,11),False,(700,700),100)}
    for k in a:
        t=time.time(); v=V_[k]; render(k,v[0],v[1],v[2],v[3],v[4]); print('RENDER',k,round(time.time()-t,1))
