import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, math
from sdf import *
bpy.ops.wm.read_factory_settings(use_empty=True)
HEAD=(0,-.10,11.28); NECK=(0,0.16,9.75); HIPS=(0,0,5.35)
SHO=1.27; SHZ=8.50; LU=1.72; LF=1.62
HIPX=.66; HIPZ=4.95; LT=2.05; LS=2.1

def srgb(h):
    c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))+(1,)
def mat(name,hexc,rough=.6,**kw):
    m=bpy.data.materials.new(name); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED') if m.node_tree and m.node_tree.nodes else None
    if b is None:
        m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=srgb(hexc); b.inputs['Roughness'].default_value=rough
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    m.diffuse_color=srgb(hexc); return m
M=dict(skin=mat('skin','#E9AC90',.55), hair=mat('hair','#24425A',.42), jacket=mat('jacket','#565C8C',.85), rib=mat('rib','#4B517E',.85),
  pants=mat('pants','#33343A',.85), shoe=mat('shoe','#E7E0D4',.6), sole=mat('sole','#D8CFC0',.7), black=mat('black','#17181C',.7),
  strap=mat('strap','#1D1E22',.65), metal=mat('metal','#C9CBD2',.3,Metallic=1.0), brow=mat('brow','#172634',.6))
O={}

# ───────────────────────── head ─────────────────────────
EAR=(1.0,.16,-.36,42)      # where an ear starts (x, y, z) and how far it leans back; the face shader draws its fold in the same place
def head(p):
    x,y,z=p; ax=np.abs(x); q=(ax,y,z)
    d=ellipsoid(p,(0,.33,.34),(1.14,1.36,1.20))
    # the face: one smooth profile from the forehead to the chin (half width, front and back at each height).
    # Everything on it is painted, so its outline has no dent anywhere, from no side
    zs=[-1.40,-1.37,-1.30,-1.18,-1.00,-.75,-.45,-.10,.25,.62,1.00]
    w=np.maximum(interp(z,zs,[.04,.21,.39,.57,.75,.925,1.035,1.085,1.07,.97,.66]),.04)
    f=interp(z,zs,[-.72,-.82,-.91,-.97,-1.015,-1.05,-1.07,-1.07,-1.03,-.93,-.58]); b=interp(z,zs,[-.60,-.48,-.33,-.13,.12,.44,.74,.95,1.05,1.05,.80])
    r=(np.abs(x/w)**2.2+np.abs((y-(f+b)/2)/((b-f)/2))**2.2)**(1/2.2)
    d=smin(d,smax((r-1)*np.minimum(w,(b-f)/2)*.8,np.maximum(z-1.0,-1.40-z),.04),.24)
    d=smin(d,capsule(p,(0,-1.02,-.20),(0,-1.11,-.40),.04,.06),.18)  # bridge
    d=smin(d,ellipsoid(p,(0,-1.15,-.46),(.11,.12,.09)),.12)         # a small nose, its shade is painted
    # ears: they grow out of the side of the head and lean back (u: away from the head, n: the side you look into)
    c,s_=np.cos(np.radians(EAR[3])),np.sin(np.radians(EAR[3])); X,Y=ax-EAR[0],y-EAR[1]; t=z-EAR[2]
    u=X*c+Y*s_-t*.10; n=X*s_-Y*c
    e=(u,n,t); ear=ellipsoid(e,(.20,0,0),(.32,.13,.38))
    ear=smax(ear,-ellipsoid(e,(.25,.17,.02),(.205,.13,.265)),.05)
    return smin(d,ear,.13)
O['head']=sdf_obj('head',lambda p:head((p[0],p[1],p[2])),(-1.75,-1.6,-1.65),(1.75,1.9,1.70),.043,M['skin'])
O['head'].location=HEAD
# the neck is a piece of its own, so the jaw gets a line and only the neck is in its shade
O['throat']=sdf_obj('throat',lambda p:capsule(p,(0,.36,-.75),(0,.26,-1.95),.48,.54),(-.8,-.5,-1.95),(.8,1.1,-.2),.06,M['skin']); O['throat'].location=HEAD

def surf(d0,off=0,c=(0,0,0)):
    """march from the head centre along d0 to the head surface"""
    d0=np.array(d0,float); d0/=np.linalg.norm(d0); lo,hi=0.0,2.6
    for _ in range(40):
        m=(lo+hi)/2; pt=np.array(c)+d0*m
        if head(tuple(np.array([v],F) for v in pt))[0]<0: lo=m
        else: hi=m
    return np.array(c)+d0*(lo+off)
def front(x,z,off=0):
    lo,hi=-2.2,0.0
    for _ in range(40):
        m=(lo+hi)/2
        if head(tuple(np.array([v],F) for v in (x,m,z)))[0]>0: lo=m
        else: hi=m
    return np.array((x,lo-off,z))

# brows: fat tapered strokes hugging the forehead
for s,n in ((-1,'browR'),(1,'browL')):
    xs=[.17,.36,.60,.82,1.02]; zs=[.355,.395,.42,.405,.335]
    P=catmull([front(s*a,b,.035) for a,b in zip(xs,zs)],16); t=np.linspace(0,1,16)
    w=.100*np.clip(np.minimum((t+.22)*4.5,(1.06-t)*1.7),0,1)**.7
    pp,f,u=sweep(P,w,w*.45,lambda i,p:(p[0]*.5,-1,.1),ring=10)
    c=np.array(front(s*.58,.40)); O[n]=make(n,pp,f,M['brow'],uv=u,origin=c); O[n].location=np.array(HEAD)+c

# ───────────────────────── hair ─────────────────────────
rng=np.random.default_rng(11)
C=np.array((0,.44,.42)); R=np.array((1.56,1.66,1.50))
def vol(phi,th,k=1.0):
    """point on the hair volume. phi 0=front, 90=his left(+x), th 0=crown"""
    a,b=math.radians(phi),math.radians(th)
    return C+R*k*np.array((math.sin(b)*math.sin(a),-math.sin(b)*math.cos(a),math.cos(b)))
def leaf(P,w,th,n=26,ring=12,root=.45,peak=.42,ridge=.10):
    """a fat leaf-shaped lock through P, with a soft point at the end"""
    P=catmull(P,120); a=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s=np.linspace(0,1,n)
    P=np.stack([np.interp(s*a[-1],a,P[:,k]) for k in range(3)],1)
    v=np.clip((s-peak)/(1-peak),0,1); pr=np.where(s<peak,root+(1-root)*np.sin(np.minimum(s/peak,1)*np.pi/2),(1-v**2.1)**.95)
    # the lock lies on the head at the root; towards the tip it keeps its own twist
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=[]
    for i in range(n):
        h=P[i]-C; h=h/np.linalg.norm(h); g=1 if i==0 else float(np.clip((.62-s[i])/.25,0,1)); q=h*g+(0 if i==0 else N[-1]*(1-g)); q=q-T[i]*(q@T[i]); N.append(q/np.linalg.norm(q))
    return sweep(P,np.maximum(w*pr,.008),np.maximum(th*pr**.72,.008),lambda i,p:N[i],ring=ring,ridge=ridge)
def curl(P,out,ang,ln,k=6):
    """carry a path on for ln, turning ang degrees towards `out`: the flick at the end of every lock"""
    P=[np.array(p,float) for p in P]; h=P[-1]-P[-2]; h/=np.linalg.norm(h); o=np.array(out,float); o-=h*(o@h); o/=np.linalg.norm(o)
    for i in range(1,k+1):
        a=math.radians(ang)*(i-.5)/k; P.append(P[-1]+(h*math.cos(a)+o*math.sin(a))*ln/k)
    return P
def lock(phi,te,w,th,k0=.98,k1=1.05,drift=0,ang=110,ln=.5,start=8,sw=0):
    pts=[vol(phi+drift*t+sw*math.sin(t*math.pi*1.3),start+(te-start)*t,k0+(k1-k0)*t+.06*math.sin(t*math.pi)) for t in np.linspace(0,1,6)]
    o=pts[-1]-C; o[2]=0; o/=np.linalg.norm(o)+1e-6; side=np.array((-o[1],o[0],0))*(1 if drift>=0 else -1)
    return leaf(curl(pts,o+side*.45+np.array((0,0,.25)),ang,ln),w,th)
L=[]
def cap(p):
    x,y,z=p; d=ellipsoid(p,tuple(C),tuple(R*np.array((.90,.93,.94))))
    line=1.32-1.62*sstep(-.75,-.05,y)-.62*sstep(.3,1.3,y)          # hairline: high in front, down behind the ears
    return smax(d,line-z,.12)
capP,capF=polygonize(cap,(-1.7,-1.5,-1.4),(1.7,2.3,2.1),.10)
# nape: short, close to the neck
for i in range(7):
    ph=128+104*(i+.5)/7; L.append(lock(ph,136,.34,.15,.90,.86,drift=(180-ph)*.10,ang=25,ln=.22,start=60))
# back and sides, three tiers from the bottom up
for n,a0,a1,te,w,k,an,ln,st in ((9,70,290,104,.44,.99,100,.46,26),(8,74,286,84,.50,1.05,112,.54,12),(6,84,276,58,.50,1.09,112,.52,6)):
    for i in range(n):
        ph=a0+(a1-a0)*(i+.5)/n+rng.uniform(-4,4); sd=1 if ph<180 else -1; b=1-abs(ph-180)/110
        L.append(lock(ph,te+rng.uniform(-5,5)-8*max(b,0),w*rng.uniform(.92,1.1),.29,k-.03,k+.01,drift=-sd*rng.uniform(6,18)*(1 if rng.random()<.75 else -1),
          ang=an*rng.uniform(.85,1.1)*(1-.25*max(b,0)),ln=ln*rng.uniform(.85,1.15)*(1-.2*max(b,0)),start=st,sw=sd*rng.uniform(-6,6)))
m=lambda P,s:[(s*x,y,z) for x,y,z in P]
for s in (-1,1):
    j=(lambda P,a=.05:[(x+rng.uniform(-a,a)*(i>1),y,z+rng.uniform(-a,a)*(i>1)) for i,(x,y,z) in enumerate(P)]) if s>0 else (lambda P,a=0:P)
    # sideburns, flat against the head
    L.append(leaf(m([(1.02,-.34,.95),(1.10,-.42,.45),(1.10,-.42,.05),(1.06,-.44,-.36)],s),.20,.07,root=.9,peak=.3))
    o=(s,0,.35); u=(s*.15,0,1)
    # over the ears
    L.append(leaf(curl(m(j([(.70,.30,1.62),(1.30,.12,1.22),(1.55,.0,.66),(1.62,-.06,.28)]),s),o,118,.46),.36,.27))
    L.append(leaf(curl(m(j([(.55,.10,1.78),(1.24,-.18,1.42),(1.60,-.30,.94),(1.70,-.36,.62)]),s),o,118,.50),.38,.28))
    # the curtain: lowest lock frames the forehead, the ones above overlap it
    L.append(leaf(curl(m(j([(.03,.05,1.80),(.07,-.78,1.66),(.24,-1.27,1.20),(.62,-1.38,.84),(1.10,-1.16,.64),(1.42,-.92,.62)],.03),s),u,80,.44),.29,.19,peak=.48))
    L.append(leaf(curl(m(j([(.02,.08,1.86),(.22,-.72,1.80),(.58,-1.20,1.40),(1.08,-1.14,1.04),(1.50,-.88,.90)]),s),u,90,.52),.40,.25,peak=.44))
    L.append(leaf(curl(m(j([(.04,.12,1.90),(.42,-.48,1.94),(.96,-.76,1.66),(1.42,-.62,1.36),(1.62,-.48,1.20)]),s),u,105,.52),.40,.27,peak=.42))
    L.append(leaf(curl(m(j([(.04,.18,1.92),(.46,-.14,2.06),(.92,-.20,1.94),(1.24,-.16,1.72)]),s),u,108,.58),.38,.30,peak=.40))
# a few loose ones on top break the symmetry
L.append(leaf(curl([(.0,.05,1.92),(-.20,-.84,1.92),(-.54,-1.36,1.62),(-.96,-1.48,1.34)],(-.3,0,1),62,.46),.28,.17))
L.append(leaf(curl([(.0,.05,1.92),(.18,-.84,1.92),(.44,-1.36,1.58),(.84,-1.48,1.18),(1.18,-1.36,1.00)],(.3,0,1),58,.42),.26,.17))
# crown sprouts
def strand(P,w,t):
    P=catmull(P,18); s=np.linspace(0,1,18); W=w*(np.clip(s*2.4+.55,0,1))*np.clip((1-s)*1.7,0,1)**.8+.004
    return sweep(P,W,W*t,lambda i,p:(0,-1,.4),ring=9)
L.append(strand([(-.02,.02,1.90),(-.12,-.06,2.32),(-.48,-.14,2.56),(-1.00,-.16,2.34)],.175,.75))
L.append(strand([(.04,.02,1.90),(.16,-.06,2.28),(.44,-.12,2.52),(.86,-.12,2.42)],.155,.75))
hp,hf,hu,hs=join(L)
O['hair']=make('hair',hp,hf,M['hair'],uv=hu,seed=hs); O['hair'].location=HEAD
O['haircap']=make('haircap',capP,capF,M['hair'],uv=np.zeros((len(capP),2)),seed=np.zeros(len(capP))); O['haircap'].location=HEAD

# ───────────────────────── torso ─────────────────────────
TZ=[5.2,5.6,6.1,6.9,7.8,8.6,9.05,9.4,9.75]; TA=[1.42,1.58,1.84,1.72,1.58,1.42,1.20,1.02,.90]; TB=[1.02,1.14,1.34,1.26,1.18,1.10,1.00,.92,.84]
def ridge(a,z,A,B,w,amp):
    """a soft fold from A to B in (angle,height) space, fading at both ends"""
    ba=(B[0]-A[0],B[1]-A[1]); L2=ba[0]**2+ba[1]**2
    da=(a-A[0]+np.pi)%(2*np.pi)-np.pi; h=((da*ba[0]+(z-A[1])*ba[1])/L2); hc=np.clip(h,0,1)
    d2=(da-ba[0]*hc)**2+(z-A[1]-ba[1]*hc)**2
    return amp*np.exp(-d2/(w*w))*(.35+.65*np.sin(np.pi*np.clip(h,0,1)))
FOLDS=[((-.5,6.0),(-1.3,6.9),.13,.085),((.45,5.95),(1.35,6.7),.13,.08),((-.25,5.9),(-.7,6.35),.10,.06),((.2,5.95),(.6,6.4),.10,.06),
 ((-1.55,7.7),(-.75,8.35),.13,.07),((1.55,7.7),(.75,8.3),.13,.07),((-1.5,6.2),(-1.9,7.4),.14,.08),((1.5,6.1),(1.95,7.3),.14,.08),
 ((2.4,6.0),(3.0,6.9),.15,.08),((-2.4,6.0),(-3.0,6.8),.15,.08),((-1.7,8.2),(-2.6,7.6),.14,.06),((1.7,8.2),(2.6,7.6),.14,.06),((-.9,5.85),(-1.5,6.1),.09,.06),((.95,5.85),(1.6,6.15),.09,.06)]
def torso_raw(p,infl=0.):
    x,y,z=p; a=interp(z,TZ,TA)+infl; b=interp(z,TZ,TB)+infl
    n=2.35; r=(np.abs(x/a)**n+np.abs(y/b)**n)**(1/n)
    return (r-1)*np.minimum(a,b)
def torso(p):
    x,y,z=p; d=torso_raw(p)*.9; an=np.arctan2(x,-y)
    for A,B,w,amp in FOLDS: d=d-ridge(an,z,A,B,w,amp)
    # yoke of the shoulders
    d=smin(d,capsule((np.abs(x),y,z),(.40,.06,8.94),(1.16,.05,8.50),.60,.58),.28)
    d=smax(d,z-9.55,.2); d=smax(d,5.55-z,.10)
    return d
O['torso']=sdf_obj('torso',torso,(-2.25,-1.75,5.3),(2.25,1.75,9.9),.075,M['jacket'],origin=HIPS)
def torso_front(x,z,off=0,s=-1,fn=torso):
    lo,hi=0.0,2.4
    for _ in range(40):
        m=(lo+hi)/2
        if fn((np.array([x],F),np.array([s*m],F),np.array([z],F)))[0]<0: lo=m
        else: hi=m
    return np.array((x,s*(lo+off),z))
# hem and cuffs: ribbed bands with real UVs for the knit
def band(cx,cy,z0,z1,a,b,bulge=.07,n=72,tap=0.0,m=9,flip=False):
    pts=[];uv=[];f=[]
    prof=[(-.10,.02)]+[(t,bulge*math.sin(math.pi*t)**.6) for t in np.linspace(0,1,m-2)]+[(1.10,-.02)]
    prof[0]=(.04,-.12); prof[-1]=(.96,-.12)
    for i,(t,o) in enumerate(prof):
        for j in range(n+1):
            an=2*np.pi*j/n; k=1-tap*t
            pts.append((cx+(a*k+o)*np.sin(an),cy-(b*k+o)*np.cos(an),z0+(z1-z0)*t)); uv.append((j/n,t))
    for i in range(len(prof)-1):
        for j in range(n):
            q=(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j); f.append(q)
    return np.array(pts),f,np.array(uv)
bp,bf,bu=band(0,0,5.16,5.72,1.50,1.10,.085)
O['hem']=make('hem',bp,bf,M['rib'],uv=bu,origin=HIPS)
# stand-up collar, open at the front
def crx(h): return 1.00+.13*np.sin(np.clip(h,0,1)*np.pi*.85)-.05*h, .90+.12*np.sin(np.clip(h,0,1)*np.pi*.85)-.04*h
def cgap(z): return .04+.50*np.clip((z-9.16)/.80,0,1)**1.15
def collar(p):
    x,y,z=p; h=(z-9.05)/1.0; rx,ry=crx(h); yy=y-.10
    r=length(x/rx,yy/ry); d=np.abs((r-1)*.93)-.115
    an=np.arctan2(x,-yy); top=9.74+.26*sstep(.5,2.6,np.abs(an))
    d=smax(d,z-top,.20); d=smax(d,8.95-z,.05)
    return smax(d,cgap(z)-np.where(yy<0,np.abs(x),9.),.14)           # the zip is left open at the top
O['collar']=sdf_obj('collar',collar,(-1.5,-1.3,8.8),(1.5,1.5,10.5),.056,M['jacket'],origin=HIPS)
def turtleneck(p):
    x,y,z=p; r=length(x,y-.13); prof=.60+.03*np.sin((z-9.2)*1.5)
    return smax(smax(r-prof,z-9.74,.10),8.9-z,.05)
O['neck']=sdf_obj('neck',turtleneck,(-.8,-.7,8.8),(.8,.95,10.0),.06,M['black'],origin=HIPS)

# zip: tape, teeth, puller
zs=np.linspace(5.25,9.16,40)
def full(p): return np.minimum(torso(p),np.where(p[2]<5.72,torso_raw((p[0],p[1],np.full_like(p[2],5.6)),.02),9))
ZP=np.array([torso_front(0,z,.012,fn=full) for z in zs])
ZP=np.vstack([ZP,[(0,-.80,9.55)]]) if False else ZP
pp,f,u=sweep(ZP,np.full(len(ZP),.115),np.full(len(ZP),.028),lambda i,p:(0,-1,.05),ring=8,power=5); O['ziptape']=make('ziptape',pp,f,M['black'],uv=u,origin=HIPS)
def boxmesh(c,h,ax=None,bev=.0):
    X=np.array([(sx,sy,sz) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)],float)*np.array(h)
    if ax is not None: X=X@np.array(ax)
    return X+np.array(c),[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],np.zeros((8,2))
teeth=[]; path=catmull(ZP,96)
for i,p in enumerate(path):
    s=1 if i%2 else -1; teeth.append(boxmesh(p+np.array((s*.026,-.030,0)),(.040,.022,.0165)))
def edge(s):
    out=[]
    for k in range(13):
        z=9.22+.48*k/12; rx,ry=crx((z-9.05)/1.0); x=cgap(z)+.045; out.append((s*x,.10-(ry+.085)*math.sqrt(max(0,1-(x/(rx+.1))**2)),z))
    return np.array(out)
for s in (-1,1):
    for p in catmull(edge(s),20): teeth.append(boxmesh(p,(.030,.075,.018)))
pz=torso_front(0,9.10,.07)
teeth.append(boxmesh(pz+np.array((0,-.02,0)),(.075,.045,.10)))
O['zip']=make('zip',*join(teeth)[:2],M['metal'],origin=HIPS)
def puller(p):
    x,y,z=p; c=pz+np.array((0,-.075,-.24)); d=box(p,c,(.075,.030,.17),.03); return smax(d,-box(p,c+np.array((0,0,-.05)),(.035,.2,.07),.02),.01)
O['puller']=sdf_obj('puller',puller,pz+np.array((-.15,-.2,-.5)),pz+np.array((.15,.1,.05)),.018,M['metal'],origin=HIPS,decimate=.5)
# chest pocket zip (his left) and slanted hand pockets
def seam(a,b,w,t,m,off=.012,n=14):
    P=np.array([torso_front(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,off) for k in np.linspace(0,1,n)])
    pp,f,u=sweep(P,np.full(n,w),np.full(n,t),lambda i,p:(p[0]*.4,-1,0),ring=8,power=5); return pp,f,u
O['pockettape']=make('pockettape',*join([seam((.84,7.55),(.84,8.32),.060,.022,0),seam((-.78,6.15),(-1.06,7.05),.030,.022,0),seam((.78,6.15),(1.06,7.05),.030,.022,0)])[:2],M['strap'],origin=HIPS)
t2=[boxmesh(torso_front(.84,z,.035),(.026,.012,.016)) for z in np.linspace(7.6,8.28,17)]
t2.append(boxmesh(torso_front(.84,7.46,.05),(.030,.02,.10)))
O['pocketzip']=make('pocketzip',*join(t2)[:2],M['metal'],origin=HIPS)

# cross-body strap: a plane through his right shoulder and left hip, wrapped onto the jacket
A=np.array((-1.00,0,9.10)); Bp=np.array((1.62,0,6.15)); u1=(Bp-A)/np.linalg.norm(Bp-A); u2=np.array((0,1.,0)); cen=(A+Bp)/2
body=torso
loop=[]
for a in np.linspace(0,2*np.pi,90,endpoint=False):
    d=u1*math.cos(a)+u2*math.sin(a); lo,hi=0,4
    for _ in range(36):
        m=(lo+hi)/2; q=cen+d*m
        if body(tuple(np.array([v],F) for v in q))[0]<0: lo=m
        else: hi=m
    loop.append(cen+d*(lo+.045))
loop=np.array(loop)
for _ in range(5): loop=.25*np.roll(loop,1,0)+.5*loop+.25*np.roll(loop,-1,0)
def sn(i,p):
    e=.05; g=[body(tuple(np.array([p[k]+(e if k==j else 0)],F) for k in range(3)))[0]-body(tuple(np.array([p[k]-(e if k==j else 0)],F) for k in range(3)))[0] for j in range(3)]
    return np.array(g)+1e-6
for i,q in enumerate(loop):                                       # smoothing pulls the strap inwards at the hip: push it back out
    d=q-cen; r=np.linalg.norm(d); d/=r; lo,hi=0,4
    for _ in range(30):
        m=(lo+hi)/2
        if body(tuple(np.array([v],F) for v in cen+d*m))[0]<0: lo=m
        else: hi=m
    loop[i]=cen+d*max(r,lo+.05)
loop=.25*np.roll(loop,1,0)+.5*loop+.25*np.roll(loop,-1,0)
NL=np.array([sn(0,q)/np.linalg.norm(sn(0,q)) for q in loop])
for _ in range(8): NL=.25*np.roll(NL,1,0)+.5*NL+.25*np.roll(NL,-1,0)
pp,f,u=sweep(loop,np.full(90,.165),np.full(90,.040),lambda i,p:NL[i],ring=10,closed=True,power=5); O['strap']=make('strap',pp,f,M['strap'],uv=u,origin=HIPS)
def frame(i):
    t=loop[(i+1)%90]-loop[i-1]; t/=np.linalg.norm(t); n=sn(0,loop[i]); n-=t*(n@t); n/=np.linalg.norm(n); return np.array((np.cross(t,n),n,t))
fi=[i for i in range(90) if loop[i][1]<-.3]; i0=min(fi,key=lambda i:abs(loop[i][2]-8.05)); fr=frame(i0); c0=loop[i0]
def buckle(p):
    q=np.stack([p[k]-c0[k] for k in range(3)],0); l=tuple(sum(fr[r][k]*q[k] for k in range(3)) for r in range(3))
    d=box(l,(0,.06,0),(.235,.065,.20),.05); d=smax(d,-box(l,(0,.12,.075),(.15,.09,.045),.02),.02); return smax(d,-box(l,(0,.12,-.075),(.15,.09,.045),.02),.02)
O['buckle']=sdf_obj('buckle',buckle,c0-.42,c0+.42,.030,M['black'],origin=HIPS)
bi=[i for i in range(90) if loop[i][1]>.3]; j0=min(bi,key=lambda i:abs(loop[i][2]-7.35)); bf_=frame(j0); bc=loop[j0]
n_=bf_[1]; t_=np.array((1.,0,0))*np.sign(bf_[2][0])*.93+np.array((0,0,1.))*np.sign(bf_[2][2])*.37; t_-=n_*(n_@t_); t_/=np.linalg.norm(t_); bf_=np.array((np.cross(t_,n_),n_,t_))
def bag(p):
    q=[p[k]-bc[k] for k in range(3)]; l=tuple(sum(bf_[r][k]*q[k] for k in range(3)) for r in range(3)); l=(l[2],l[1],l[0])
    d=box(l,(0,.30,0),(.78,.27,.52),.16); d=smin(d,box(l,(0,.58,-.10),(.62,.10,.34),.09),.05)
    return smax(d,-(np.abs(l[2]-.30)-.012+np.where(l[1]>.5,0,9)),.02)
O['bag']=sdf_obj('bag',bag,bc-1.35,bc+1.35,.058,M['strap'],origin=HIPS)

# ───────────────────────── limbs: straight down at rest, posed by the joints ─────────────────────────
def ringfold(t,a,t0,a0,sl,w,amp): return amp*np.exp(-((t-t0-sl*np.cos(a-a0))/w)**2)*(.5+.5*np.cos(a-a0))
def upper(p):
    x,y,z=p; t=-z; a=np.arctan2(x,-y); r=interp(t,[-.1,.4,1.0,LU],[.62,.66,.64,.62])
    d=capsule(p,(0,0,0),(0,0,-LU),0)-r
    for f_ in ((.55,2.6,.22,.10,.05),(1.15,-1.0,.20,.10,.06),(1.42,1.2,.18,.09,.06),(.95,2.4,.16,.08,.04)): d=d-ringfold(t,a,*f_)
    return d*.9
def fore(p):
    x,y,z=p; t=-z; a=np.arctan2(x,-y); r=interp(t,[0,.5,1.05,1.35,LF],[.62,.66,.72,.68,.46])
    d=capsule(p,(0,0,0),(0,0,-LF+.02),0)-r
    for f_ in ((.45,1.2,.20,.09,.05),(.80,-1.4,.22,.10,.065),(1.05,.6,.20,.09,.07),(1.22,3.0,.18,.09,.07),(1.33,-1.0,.10,.07,.05)): d=d-ringfold(t,a,*f_)
    return smax(d*.9,t-LF,.08)
O['upper']=sdf_obj('upper',upper,(-.95,-.95,-2.5),(.95,.95,.85),.068,M['jacket'])
O['fore']=sdf_obj('fore',fore,(-.95,-.95,-1.9),(.95,.95,.8),.062,M['jacket'])
cp,cf,cu=band(0,0,-LF-.30,-LF+.06,.375,.36,.075,n=40,m=8); O['cuff']=make('cuff',cp,cf,M['rib'],uv=cu)

def hand(curl,spread,thumbc,tc=(10,14,8)):
    """right hand hanging down, palm to the front (-y), thumb at -x"""
    def fk(base,ang,lens,c,r):
        pts=[np.array(base,float)]; th=0
        for i,l in enumerate(lens):
            th+=math.radians(c[i]); d=np.array((math.sin(math.radians(ang))*math.cos(th),-math.sin(th),-math.cos(th)*math.cos(math.radians(ang)))); pts.append(pts[-1]+d*l)
        return pts
    segs=[]
    for bx,ang,l,r in ((-.285,-11,1.0,.132),(-.095,-3.5,1.10,.138),(.10,4,1.03,.134),(.285,13,.84,.118)):
        segs.append((fk((bx,.0,-.80),ang*spread,[.27*l,.21*l,.17*l],curl,r),r))
    th=fk((-.30,-.05,-.40),-50*thumbc,[.22,.25,.20],tc,.15)
    def f(p):
        d=ellipsoid(p,(0,.02,-.56),(.46,.215,.44)); d=smin(d,box(p,(0,.01,-.60),(.40,.165,.27),.15),.12)
        d=smin(d,capsule(p,(0,.03,.10),(0,.03,-.35),.25,.27),.18)
        d=smin(d,ellipsoid(p,(-.22,-.10,-.46),(.19,.16,.27)),.12)     # thumb pad
        d=smin(d,ellipsoid(p,(.24,-.09,-.50),(.15,.13,.25)),.12)
        F_=None
        for pts,r in segs:
            g=None
            for i in range(3):
                c=capsule(p,pts[i],pts[i+1],r*(1-.04*i),r*(1-.04*(i+1))); g=c if g is None else smin(g,c,.03)
            d=smin(d,g,.075)
        g=None
        for i in range(3):
            c=capsule(p,th[i],th[i+1],(.165,.145,.14)[i],(.145,.14,.125)[i]); g=c if g is None else smin(g,c,.04)
        d=smin(d,g,.10)
        # palm creases
        palm=sstep(.0,-.09,p[1])
        d=d+.013*palm*(np.exp(-((p[0]*.35+p[2]+.70)/.036)**2)*np.exp(-(p[0]/.27)**4)+np.exp(-((p[0]*-.55+p[2]+.52)/.036)**2)*np.exp(-((p[0]-.05)/.20)**4))
        return d
    return f
O['handOpen']=sdf_obj('handOpen',hand((3,5,5),1.55,1.0),(-1.15,-.65,-1.85),(.85,.45,.35),.038,M['skin'])
O['handSoft']=sdf_obj('handSoft',hand((16,26,22),.7,.55),(-1.05,-1.0,-1.75),(.75,.45,.35),.040,M['skin'])
O['handGrip']=sdf_obj('handGrip',hand((42,52,44),.35,.45,(58,26,14)),(-1.0,-1.3,-1.6),(.75,.45,.35),.038,M['skin'])   # around something ~.35 thick, axis along x

def pelvis(p):
    x,y,z=p; d=ellipsoid(p,(0,.0,5.15),(1.38,1.0,.85)); d=smin(d,capsule((np.abs(x),y,z),(.62,0,5.0),(.68,0,4.5),.78),.3); return smax(d,z-5.6,.1)
O['pelvis']=sdf_obj('pelvis',pelvis,(-1.8,-1.4,3.4),(1.8,1.4,5.8),.085,M['pants'],origin=HIPS)
def thigh(p):
    x,y,z=p; t=-z; a=np.arctan2(x,-y); r=interp(t,[0,.7,1.4,LT],[.80,.80,.76,.72]); d=capsule(p,(0,0,0),(0,0,-LT),0)-r
    for f_ in ((.5,.6,.25,.12,.05),(1.5,-1.2,.2,.11,.05),(1.8,.8,.2,.1,.05)): d=d-ringfold(t,a,*f_)
    return d*.9
def shin(p):
    x,y,z=p; t=-z; a=np.arctan2(x,-y); r=interp(t,[0,.7,1.4,1.75,LS],[.72,.74,.80,.86,.84]); d=capsule(p,(0,0,0),(0,0,-LS-.4),0)-r
    for f_ in ((.6,1.0,.25,.1,.05),(1.15,-1.0,.24,.1,.06),(1.45,.7,.22,.09,.07),(1.68,-2.4,.2,.09,.07),(1.72,2.4,.2,.09,.07)): d=d-ringfold(t,a,*f_)
    d=smax(d*.9,t-LS,.12); return smax(d,-(smax(length(x,y)-.66,-(t-LS+.5),.05)),.05)
O['thigh']=sdf_obj('thigh',thigh,(-1.1,-1.1,-3.0),(1.1,1.1,1.0),.09,M['pants'])
O['shin']=sdf_obj('shin',shin,(-1.1,-1.1,-2.3),(1.1,1.1,.95),.080,M['pants'])
# shoe, origin at the ankle, sole at z=-.80
def shoe(p):
    x,y,z=p; w=.46+.05*np.exp(-((y+.75)/.4)**2)-.04*sstep(.1,.6,y)
    d=ellipsoid((x*(.5/w),y,z),(0,-.72,-.47),(.50,.62,.36)); d=smin(d,ellipsoid((x*(.5/w),y,z),(0,.05,-.30),(.47,.56,.50)),.28)
    d=smin(d,ellipsoid(p,(0,-.42,-.22),(.30,.42,.26)),.15)
    d=smax(d,-(z+.66),.03); d=smax(d,-ellipsoid(p,(0,.10,.28),(.30,.34,.30)),.05)
    d=d-.022*np.exp(-((length(x*1.05,(y+.62)*.95)-.44)/.035)**2)*(y<-.62)*(z>-.5)
    return d
def sole(p):
    x,y,z=p; w=.52+.05*np.exp(-((y+.75)/.45)**2)-.05*sstep(.0,.6,y); yy=np.clip(y,-.86,.12); r=length(x/w*.52,(y-yy))-.50
    return smax(r,np.abs(z+.67)-.135,.06)
O['shoe']=sdf_obj('shoe',shoe,(-.7,-1.55,-.85),(.7,.85,.4),.056,M['shoe'])
O['sole']=sdf_obj('sole',sole,(-.75,-1.6,-.95),(.75,.85,-.4),.056,M['sole'])
lp=[]
for k,(y,z) in enumerate(((-.70,-.115),(-.52,-.03),(-.34,.035),(-.18,.10))):
    P=catmull([(-.27,y+.05,z-.13),(-.14,y,z-.015),(0,y-.01,z+.02),(.14,y,z-.015),(.27,y+.05,z-.13)],10); lp.append(sweep(P,np.full(10,.052),np.full(10,.032),lambda i,p:(p[0],-.4,1),ring=8))
O['laces']=make('laces',*join(lp)[:2],M['sole'])
print("VERTS",{k:len(o.data.vertices) for k,o in O.items()},sum(len(o.data.vertices) for o in O.values()))
