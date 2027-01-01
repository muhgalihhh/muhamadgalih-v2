import numpy as np, openvdb as vdb, bpy
F=np.float32
def V(*a): return np.array(a,dtype=F)
def length(*c): return np.sqrt(sum(x*x for x in c))
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def rot(p,axis,deg,c=(0,0,0)):
    """rotate the sample space by -deg about axis through c (i.e. the shape turns +deg)"""
    x,y,z=[p[i]-c[i] for i in range(3)]
    a=np.radians(-deg); s,co=np.sin(a),np.cos(a)
    if axis=='x': y,z=y*co-z*s,y*s+z*co
    if axis=='y': x,z=x*co+z*s,-x*s+z*co
    if axis=='z': x,y=x*co-y*s,x*s+y*co
    return (x+c[0],y+c[1],z+c[2])
def ellipsoid(p,c,r):
    x,y,z=[p[i]-c[i] for i in range(3)]
    k0=length(x/r[0],y/r[1],z/r[2]); k1=length(x/r[0]**2,y/r[1]**2,z/r[2]**2)
    return k0*(k0-1)/np.maximum(k1,1e-5)
def sphere(p,c,r): return length(*[p[i]-c[i] for i in range(3)])-r
def capsule(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb
    a=np.array(a,F); b=np.array(b,F); ba=b-a
    pa=[p[i]-a[i] for i in range(3)]
    h=np.clip(sum(pa[i]*ba[i] for i in range(3))/float(ba@ba),0,1)
    return length(*[pa[i]-ba[i]*h for i in range(3)])-(ra+(rb-ra)*h)
def box(p,c,b,r):
    q=[np.abs(p[i]-c[i])-(b[i]-r) for i in range(3)]
    return length(*[np.maximum(v,0) for v in q])+np.minimum(np.maximum(q[0],np.maximum(q[1],q[2])),0)-r
def interp(z,zs,vs):
    """smooth (cubic hermite) profile"""
    zs=np.array(zs,float); vs=np.array(vs,float)
    m=np.gradient(vs,zs); i=np.clip(np.searchsorted(zs,z)-1,0,len(zs)-2)
    h=zs[i+1]-zs[i]; t=np.clip((z-zs[i])/h,0,1)
    return ((2*t**3-3*t**2+1)*vs[i]+(t**3-2*t**2+t)*h*m[i]+(-2*t**3+3*t**2)*vs[i+1]+(t**3-t**2)*h*m[i+1]).astype(F)

def polygonize(f,lo,hi,h):
    lo=np.array(lo,F); hi=np.array(hi,F); n=np.ceil((hi-lo)/h).astype(int)+1
    ax=[lo[i]+h*np.arange(n[i],dtype=F) for i in range(3)]
    P=np.meshgrid(*ax,indexing='ij'); d=f(tuple(P)).astype(F)
    g=vdb.FloatGrid(float(d.max())); g.copyFromArray(d)
    pts,tris,quads=g.convertToPolygons(isovalue=0.0,adaptivity=0.0)
    pts=pts.astype(F)*h+lo
    # pull vertices onto the exact surface: crisper than the raw voxel mesh
    e=h*.35
    for _ in range(3):
        c=lambda dx,dy,dz:f((pts[:,0]+dx,pts[:,1]+dy,pts[:,2]+dz))
        v=c(0,0,0); gr=np.stack([c(e,0,0)-c(-e,0,0),c(0,e,0)-c(0,-e,0),c(0,0,e)-c(0,0,-e)],1)/(2*e)
        step=(v/np.maximum((gr**2).sum(1),.15))[:,None]*gr
        L=np.linalg.norm(step,axis=1,keepdims=True); step*=np.minimum(1,h*.4/np.maximum(L,1e-9))
        pts=pts-step
    faces=[tuple(q) for q in quads]+[tuple(t) for t in tris]
    # outward winding
    a,b,c=[pts[[q[i] for q in faces]] for i in range(3)]
    nrm=np.cross(b-a,c-a); mid=(a+b+c)/3; nn=nrm/np.maximum(np.linalg.norm(nrm,axis=1,keepdims=True),1e-9)
    q=mid+nn*h*.5; r=mid-nn*h*.5
    if (f((q[:,0],q[:,1],q[:,2]))<f((r[:,0],r[:,1],r[:,2]))).mean()>.5: faces=[t[::-1] for t in faces]
    return pts,faces

def make(name,pts,faces,mat,uv=None,seed=None,origin=(0,0,0)):
    me=bpy.data.meshes.new(name); me.from_pydata((np.asarray(pts)-np.array(origin)).tolist(),[],faces); me.validate(); me.shade_smooth()
    if uv is not None:
        l=me.uv_layers.new(name='UVMap'); idx=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',idx)
        l.data.foreach_set('uv',np.asarray(uv,F)[idx].ravel())
    c=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); n=len(me.vertices)
    col=np.ones((n,4),F)
    if seed is not None: col[:,1]=seed
    c.data.foreach_set('color',col.ravel()); me.color_attributes.active_color=c
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); me.materials.append(mat); ob.location=origin
    return ob
def sdf_obj(name,f,lo,hi,h,mat,origin=(0,0,0),decimate=None):
    p,fa=polygonize(f,lo,hi,h); ob=make(name,p,fa,mat,origin=origin)
    if decimate:
        m=ob.modifiers.new('d','DECIMATE'); m.ratio=decimate
        dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data=me; me.shade_smooth()
    return ob

def catmull(P,n):
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    ts=np.linspace(0,len(P)-1,n)
    for t in ts:
        i=min(int(t),len(P)-2); u=t-i; a,b,c,d=Q[i:i+4]
        out.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.array(out)
def sweep(path,wid,thk,up,ring=10,closed=False,cap=True,ridge=.0,power=2.0):
    """tapered ribbon-tube; up(i,p)=surface normal hint. returns pts, faces, uv"""
    n=len(path); T=np.gradient(path,axis=0) if not closed else (np.roll(path,-1,0)-np.roll(path,1,0))
    T/=np.linalg.norm(T,axis=1,keepdims=True); pts=[];uv=[]
    for i in range(n):
        N=np.array(up(i,path[i]),float); N-=T[i]*(N@T[i]); N/=np.linalg.norm(N); B=np.cross(T[i],N)
        for j in range(ring):
            a=2*np.pi*j/ring; c,s=np.cos(a),np.sin(a)
            cx=np.sign(c)*abs(c)**(2/power); sy=np.sign(s)*abs(s)**(2/power)
            r=1+ridge*max(s,0)**6
            pts.append(path[i]+B*cx*wid[i]+N*sy*thk[i]*r); uv.append(((c+1)/2 if s>=0 else (c+1)/2, i/(n-1)))
    f=[]; m=n if closed else n-1
    for i in range(m):
        for j in range(ring):
            a=i*ring+j;b=i*ring+(j+1)%ring;c=((i+1)%n)*ring+(j+1)%ring;d=((i+1)%n)*ring+j; f.append((a,b,c,d))
    if cap and not closed:
        f.append(tuple(range(ring))[::-1]); f.append(tuple((n-1)*ring+j for j in range(ring)))
    return np.array(pts),[q[::-1] for q in f],np.array(uv)
def join(parts):
    P=[];Fa=[];U=[];S=[];o=0
    for k,(p,f,u) in enumerate(parts):
        P.append(p);U.append(u);Fa+= [tuple(i+o for i in q) for q in f]; o+=len(p); S.append(np.full(len(p),((k*0.618034)%1)))
    return np.vstack(P),Fa,np.vstack(U),np.concatenate(S)
