import bpy, sys, math, random, numpy as np
from mathutils import Vector, Matrix, Euler
A=sys.argv; OUT=A[1]; RX,RY,SPP=int(A[2]),int(A[3]),int(A[4]); VIEW=A[5] if len(A)>5 else "wide"
ROOT="./"
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; TALL=VIEW.startswith("tall");  R=random.Random(4); N=np.random.default_rng(4)
def link(o): S.collection.objects.link(o); return o

# ---------- materials ----------
def mat(name): 
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    out=t.nodes.new("ShaderNodeOutputMaterial"); b=t.nodes.new("ShaderNodeBsdfPrincipled"); t.links.new(b.outputs[0],out.inputs[0])
    return m,t,b,out
def nd(t,k,**kw):
    n=t.nodes.new(k)
    for a,v in kw.items(): setattr(n,a,v)
    return n
def hexc(h): 
    h=h.lstrip("#"); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def ramp(t,stops):
    r=nd(t,"ShaderNodeValToRGB"); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=hexc(c) if isinstance(c,str) else c
    return r
def noise(t,vec,scale,detail=6,rough=.6,dist=0):
    n=nd(t,"ShaderNodeTexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough; n.inputs["Distortion"].default_value=dist
    if vec: t.links.new(vec,n.inputs["Vector"])
    return n
def mixc(t,fac,a,b,mode="MIX"):
    m=nd(t,"ShaderNodeMix",data_type="RGBA",blend_type=mode); 
    for i,v in((0,fac),(6,a),(7,b)):
        if hasattr(v,"links") or isinstance(v,bpy.types.NodeSocket): t.links.new(v,m.inputs[i])
        else: m.inputs[i].default_value=v
    return m.outputs[2]
def bump(t,b,h,strength=.3,dist=.01):
    n=nd(t,"ShaderNodeBump"); n.inputs["Strength"].default_value=strength; n.inputs["Distance"].default_value=dist
    t.links.new(h,n.inputs["Height"]); t.links.new(n.outputs[0],b.inputs["Normal"])
def simple(name,col,rough=.6,scale=0,var=.25,metal=0):
    m,t,b,_=mat(name); b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal
    if scale:
        g=nd(t,"ShaderNodeNewGeometry"); n=noise(t,g.outputs["Position"],scale)
        c=hexc(col); d=tuple(x*(1-var*1.6) for x in c[:3])+(1,); l=tuple(min(1,x*(1+var)) for x in c[:3])+(1,)
        r=ramp(t,[(.3,d),(.7,l)]); t.links.new(n.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Base Color"]); bump(t,b,n.outputs[0],.35,.004)
    else: b.inputs["Base Color"].default_value=hexc(col)
    return m

def m_wall():
    m,t,b,_=mat("wall"); p=nd(t,"ShaderNodeNewGeometry").outputs["Position"]
    big=noise(t,p,.9,8,.62,.4); mid=noise(t,p,5,8,.65); fine=noise(t,p,70,4,.7)
    c1=ramp(t,[(.28,"#b8702a"),(.45,"#d68f3a"),(.6,"#e3a54e"),(.75,"#efbf74")]); t.links.new(big.outputs[0],c1.inputs[0])
    c2=ramp(t,[(.35,"#a9652a"),(.62,"#ffffff")]); t.links.new(mid.outputs[0],c2.inputs[0])
    c=mixc(t,.35,c1.outputs[0],c2.outputs[0],"MULTIPLY")
    # patches where the ochre has come off and the old lime shows
    pt=noise(t,p,2.1,10,.68,.8); pr=ramp(t,[(.66,(0,0,0,1)),(.68,(1,1,1,1))]); t.links.new(pt.outputs[0],pr.inputs[0])
    c=mixc(t,pr.outputs[0],c,hexc("#d9c3a0"))
    # damp rising from the ground
    sep=nd(t,"ShaderNodeSeparateXYZ"); t.links.new(p,sep.inputs[0])
    ad=nd(t,"ShaderNodeMath",operation="ADD"); t.links.new(sep.outputs[2],ad.inputs[0]); t.links.new(mid.outputs[0],ad.inputs[1])
    dr=ramp(t,[(.35,(.8,.8,.8,1)),(1.0,(0,0,0,1))]); t.links.new(ad.outputs[0],dr.inputs[0])
    c=mixc(t,dr.outputs[0],c,hexc("#6a4326"))
    t.links.new(c,b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.92
    h=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(fine.outputs[0],h.inputs[0]); h.inputs[1].default_value=.25; t.links.new(mid.outputs[0],h.inputs[2])
    h2=nd(t,"ShaderNodeMath",operation="SUBTRACT"); t.links.new(h.outputs[0],h2.inputs[0]); t.links.new(pr.outputs[0],h2.inputs[1])
    bump(t,b,h2.outputs[0],.55,.012); return m
def m_wood(name,a,bb,peel=None):
    m,t,b,_=mat(name); tc=nd(t,"ShaderNodeTexCoord"); mp=nd(t,"ShaderNodeMapping"); mp.inputs["Scale"].default_value=(14,14,1.1); t.links.new(tc.outputs["Object"],mp.inputs[0])
    n=noise(t,mp.outputs[0],3,8,.65,.6); r=ramp(t,[(.3,a),(.7,bb)]); t.links.new(n.outputs[0],r.inputs[0]); c=r.outputs[0]
    if peel:
        g=nd(t,"ShaderNodeNewGeometry"); q=noise(t,g.outputs["Position"],9,9,.7,.5); k=ramp(t,[(.55,(0,0,0,1)),(.63,(1,1,1,1))]); t.links.new(q.outputs[0],k.inputs[0]); c=mixc(t,k.outputs[0],c,hexc(peel))
    t.links.new(c,b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.55; bump(t,b,n.outputs[0],.3,.004); return m
def m_leaf(name,trans=.45,rough=.38,vein=.35):
    m,t,b,out=mat(name); a=nd(t,"ShaderNodeAttribute",attribute_name="col"); u=nd(t,"ShaderNodeUVMap",uv_map="uv"); s=nd(t,"ShaderNodeSeparateXYZ"); t.links.new(u.outputs[0],s.inputs[0])
    # midrib and side veins from the leaf's own uv
    ab=nd(t,"ShaderNodeMath",operation="ABSOLUTE"); t.links.new(s.outputs[0],ab.inputs[0])
    k=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(ab.outputs[0],k.inputs[0]); k.inputs[1].default_value=-1.0; t.links.new(s.outputs[1],k.inputs[2])
    w=nd(t,"ShaderNodeMath",operation="PINGPONG"); t.links.new(k.outputs[0],w.inputs[0]); w.inputs[1].default_value=.085
    r1=ramp(t,[(0,(1,1,1,1)),(.012,(0,0,0,1))]); t.links.new(w.outputs[0],r1.inputs[0]); r2=ramp(t,[(.01,(1,1,1,1)),(.05,(0,0,0,1))]); t.links.new(ab.outputs[0],r2.inputs[0])
    v=nd(t,"ShaderNodeMath",operation="MAXIMUM"); t.links.new(r1.outputs[0],v.inputs[0]); t.links.new(r2.outputs[0],v.inputs[1])
    vf=nd(t,"ShaderNodeMath",operation="MULTIPLY"); t.links.new(v.outputs[0],vf.inputs[0]); vf.inputs[1].default_value=vein
    li=nd(t,"ShaderNodeMix",data_type="RGBA",blend_type="SCREEN"); li.inputs[0].default_value=1; t.links.new(a.outputs[0],li.inputs[6]); li.inputs[7].default_value=(.25,.3,.12,1) if vein else (0,0,0,1)
    c=mixc(t,vf.outputs[0],a.outputs[0],li.outputs[2]); t.links.new(c,b.inputs["Base Color"]); b.inputs["Roughness"].default_value=rough
    tr=nd(t,"ShaderNodeBsdfTranslucent"); hs=nd(t,"ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value=1.15; hs.inputs["Value"].default_value=1.7; t.links.new(c,hs.inputs["Color"]); t.links.new(hs.outputs[0],tr.inputs[0])
    mx=nd(t,"ShaderNodeMixShader"); mx.inputs[0].default_value=trans; t.links.new(b.outputs[0],mx.inputs[1]); t.links.new(tr.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],out.inputs[0]); return m
def m_emit(name,col,st):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=nd(t,"ShaderNodeOutputMaterial"); e=nd(t,"ShaderNodeEmission"); e.inputs[0].default_value=hexc(col); e.inputs[1].default_value=st; t.links.new(e.outputs[0],o.inputs[0]); return m

WALL=m_wall(); WOOD=m_wood("wood","#3a1d10","#7a4524"); GREEN=m_wood("green","#12403c","#24665c","#6b4a30"); STONE=simple("stone","#a98c70",.85,9,.3)
TERRA=simple("terra","#b0562f",.8,14,.3); IRON=simple("iron","#231a16",.5,30,.3,.6); BRASS=simple("brass","#b58a3c",.35,20,.2,.9)
LEAF=m_leaf("leaf"); BIG=m_leaf("big",.3,.28,.45); PETAL=m_leaf("petal",.55,.7,.12); STEM=simple("stem","#5b4027",.8,20)

# ---------- helpers ----------
def box(x,y,z,sx,sy,sz,m,bev=.006,rot=(0,0,0)):
    me=bpy.data.meshes.new("b"); v=[(a*sx/2,b*sy/2,c*sz/2) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=link(bpy.data.objects.new("b",me)); o.location=(x,y,z); o.rotation_euler=rot; me.materials.append(m)
    if bev: k=o.modifiers.new("b","BEVEL"); k.width=bev; k.segments=2
    return o
def tube(pts,r,m,res=2,cyc=False):
    c=bpy.data.curves.new("t","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=res; s=c.splines.new("NURBS"); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4 if len(pts)>3 else 2
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyc; c.materials.append(m); return link(bpy.data.objects.new("t",c))
def lathe(prof,x,y,z,m,seg=48):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=i/seg*math.tau
        for r,h in prof: v.append((r*math.cos(a),r*math.sin(a),h))
    for i in range(seg):
        for k in range(n-1): a=i*n+k;b=((i+1)%seg)*n+k; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new("l"); me.from_pydata(v,[],f); me.shade_smooth(); me.materials.append(m); o=link(bpy.data.objects.new("l",me)); o.location=(x,y,z); return o

class Foliage:
    """Thousands of leaves joined into one mesh, each with its own colour and uv."""
    def __init__(s): s.v=[];s.f=[];s.c=[];s.u=[];s.n=0
    def add(s,geo,M,col):
        V,U,F=geo; P=V@np.array(M.to_3x3()).T+np.array(M.translation); s.v.append(P); s.u.append(U); s.f.append(F+s.n); s.n+=len(V)
        shade=(.82+.3*U[:,1:2]); s.c.append(np.concatenate([np.clip(np.array(col[:3])[None]*shade,0,1),np.ones((len(V),1))],1))
    def make(s,m,cam=True):
        V=np.concatenate(s.v);F=np.concatenate(s.f);C=np.concatenate(s.c);U=np.concatenate(s.u)
        me=bpy.data.meshes.new("fol"); me.vertices.add(len(V)); me.vertices.foreach_set("co",V.astype("f").ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index",F.astype("i").ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start",np.arange(0,F.size,3,dtype="i")); 
        a=me.color_attributes.new("col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",C.astype("f").ravel()); l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",U[F.ravel()].astype("f").ravel()); me.update(); me.validate(); me.shade_smooth(); me.materials.append(m)
        o=link(bpy.data.objects.new("fol",me)); o.visible_camera=cam; return o
def leafgeo(outline,curl=.25,fold=.3):
    """Half-outline (x>=0) from base to tip -> triangulated leaf. y is up the leaf."""
    o=np.array(outline,float); n=len(o); V=[];U=[]
    for side in(1,-1):
        for k in(0,.5,1.):
            for x,y in o: V.append((side*x*k,y,abs(x*k)*fold-curl*y*y)); U.append((side*x*k,y))
    F=[]
    for s in(0,1):
        for k in(0,1):
            for i in range(n-1):
                a=s*3*n+k*n+i; b=a+n
                q=[(a,b,b+1),(a,b+1,a+1)]; F+=q if s==0 else [t[::-1] for t in q]
    return np.array(V),np.array(U),np.array(F)
IVY=leafgeo([(0,0),(.22,-.08),(.42,.05),(.5,.22),(.36,.33),(.42,.5),(.26,.58),(.16,.78),(0,1)],.22,.35)
HEART=leafgeo([(0,0),(.24,-.1),(.44,.06),(.48,.28),(.38,.52),(.2,.78),(0,1.05)],.3,.35)
BRACT=leafgeo([(0,0),(.28,.12),(.43,.38),(.34,.68),(.13,.92),(0,1)],.45,.4)
OVAL=leafgeo([(0,0),(.2,.12),(.3,.34),(.28,.6),(.14,.86),(0,1)],.35,.5)
LANCE=leafgeo([(0,0),(.05,.15),(.075,.4),(.055,.7),(0,1)],.35,.5)
def slit():
    o=[(0,0),(.3,-.14),(.5,.0)]
    for i in range(5):
        y=.06+i*.17; w=.6*math.sin(math.pi*(.38+i*.105)); o+=[(w,y+.05),(w*.97,y+.14),(.13+.02*i,y+.13),(.13+.02*i,y+.15)]
    return o+[(.2,.97),(0,1.14)]
MON=leafgeo(slit(),.35,.22); BLADE=leafgeo([(0,0),(.06,.05),(.075,.4),(.06,.75),(.03,.93),(0,1)],.03,.5)
def orient(loc,normal,up,scale,roll=0):
    z=Vector(normal).normalized(); y=Vector(up); y=(y-z*y.dot(z)).normalized(); x=y.cross(z); M=Matrix((x,y,z)).transposed().to_4x4(); M=M@Matrix.Rotation(roll,4,"Z"); M=Matrix.Translation(loc)@M@Matrix.Scale(scale,4); return M
def lerpc(a,b,t): a,b=hexc(a),hexc(b); return [p+(q-p)*t for p,q in zip(a,b)]

# ---------- building (street is -y) ----------
DW,DH=1.0,2.62     # half door width, height
def wallpiece(x0,x1,z0,z1): 
    box((x0+x1)/2,.15,(z0+z1)/2,x1-x0,.3,z1-z0,WALL,0)
WX0,WX1,WZ0,WZ1=1.72,3.12,1.0,2.45   # display windows
for s in(-1,1):
    a=lambda p,q:(min(s*p,s*q),max(s*p,s*q))
    wallpiece(*a(DW,WX0),0,DH); wallpiece(*a(WX1,9),0,DH); wallpiece(*a(WX0,WX1),0,WZ0); wallpiece(*a(WX0,WX1),WZ1,DH)
wallpiece(-9,9,DH,7)
box(0,.12,DH+.09,2*DW+.5,.44,.2,STONE,.012); 
for s in(-1,1): box(s*(DW+.1),.1,DH/2,.2,.44,DH,STONE,.012)
box(0,-.2,.07,2*DW+1.1,.8,.14,STONE,.02); box(0,-.62,.03,2*DW+1.7,.5,.07,STONE,.02)
# door leaves folded back against the wall
for s in(-1,1):
    x=s*(DW+.02); L=.62; ang=s*math.radians(68)
    par=bpy.data.objects.new("d",None); link(par); par.location=(x,-.12,0); par.rotation_euler=(0,0,-ang if s>0 else -ang)
    def P(lx,lz,w,h,th=.045,off=0,m=GREEN): 
        o=box(s*lx,off,lz,w,th,h,m,.005); o.parent=par
    P(.04,DH/2,.08,DH-.06);P(L-.04,DH/2,.08,DH-.06)
    for z in(.1,.95,1.75,DH-.09): P(L/2,z,L,.13)
    for z,h in((.52,.75),(1.35,.7),(2.12,.62)): P(L/2,z,L-.1,h,.018)
    o=lathe([(0,.0),(.03,.0),(.034,.02),(.02,.035),(0,.04)],0,0,0,BRASS); o.parent=par; o.location=(s*(L-.05),-.03,1.2); o.rotation_euler=(math.pi/2,0,0)
# room
ROOM=simple("room","#8a5228",.9,6); 
box(0,3.3,1.5,3.6,.1,3.2,ROOM,0); box(0,1.7,3.0,3.6,3.3,.1,ROOM,0); box(0,1.7,-.05,3.6,3.3,.1,WOOD,0)
for s in(-1,1): box(s*1.75,1.75,1.5,.1,3.1,3.2,ROOM,0)
# paving
def m_pave():
    m,t,b,_=mat("pave"); g=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; br=nd(t,"ShaderNodeTexBrick"); t.links.new(g,br.inputs[0]); br.inputs["Scale"].default_value=1; br.inputs["Brick Width"].default_value=.62; br.inputs["Row Height"].default_value=.42; br.inputs["Mortar Size"].default_value=.012; br.inputs["Mortar Smooth"].default_value=.4; br.inputs["Color1"].default_value=hexc("#9c5a3f"); br.inputs["Color2"].default_value=hexc("#b98463"); br.inputs["Mortar"].default_value=hexc("#3c2a20")
    n=noise(t,g,6,9,.65); r=ramp(t,[(.3,"#8a7462"),(.7,"#ffffff")]); t.links.new(n.outputs[0],r.inputs[0]); c=mixc(t,.7,br.outputs[0],r.outputs[0],"MULTIPLY"); t.links.new(c,b.inputs["Base Color"])
    rr=ramp(t,[(.35,(.28,.28,.28,1)),(.65,(.75,.75,.75,1))]); t.links.new(n.outputs[0],rr.inputs[0]); t.links.new(rr.outputs[0],b.inputs["Roughness"])
    q=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(n.outputs[0],q.inputs[0]); q.inputs[1].default_value=.3; iv=nd(t,"ShaderNodeMath",operation="SUBTRACT"); iv.inputs[0].default_value=1; t.links.new(br.outputs[1],iv.inputs[1]); t.links.new(iv.outputs[0],q.inputs[2]); bump(t,b,q.outputs[0],.6,.02); return m
box(0,-5,-.05,20,10,.1,m_pave(),0)

# ---------- the name ----------
import os
STYLE=os.environ.get("STYLE","brass"); SY=-.02
GOLD,t,b,_=mat("gold"); g=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; n1=noise(t,g,11,8,.65); r=ramp(t,[(.3,"#8a5f22"),(.55,"#d9a748"),(.8,"#f6d58a")]); t.links.new(n1.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Base Color"]); b.inputs["Metallic"].default_value=.9; b.inputs["Roughness"].default_value=.34; bump(t,b,n1.outputs[0],.12,.003)
CARVE=simple("carve","#3a2013",.8); HALO=m_emit("halo","#ff9a35",16)
IVORY,t,b,_=mat("ivory"); b.inputs["Base Color"].default_value=hexc("#fff1d2"); b.inputs["Roughness"].default_value=.32; b.inputs["Emission Color"].default_value=hexc("#ffe0a8"); b.inputs["Emission Strength"].default_value=.55
def text(s,font,width,x,y,z,m,ext,sp=1,bev=.004,off=0):
    c=bpy.data.curves.new("x","FONT"); c.body=s; c.font=bpy.data.fonts.load(ROOT+f"fonts/{font}.ttf"); c.align_x="CENTER"; c.align_y="BOTTOM_BASELINE"; c.space_character=sp; c.extrude=ext; c.bevel_depth=bev; c.bevel_resolution=2; c.offset=off; c.materials.append(m); o=link(bpy.data.objects.new("x",c)); bpy.context.view_layer.update(); k=width/o.dimensions.x; c.size*=k; o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); return o
def backlit(s,font,w,x,z,sp):
    """Solid letters standing off the wall, with a slimmer glowing copy hidden behind them."""
    text(s,font,w,x,-.115,z,IVORY,.022,sp); h=text(s,font,w,x,-.045,z,HALO,.004,sp,0,-.004); h.visible_camera=False
if STYLE=="brass":
    if TALL: backlit("Ashish","instrument-normal",2.05,-.16,3.98,.97); backlit("Ranjan","instrument-italic",2.05,.18,3.24,.97)
    else: backlit("Ashish Ranjan","instrument-normal",4.7,0,3.16,.98)
    text("AI ENGINEER   &   CREATIVE DESIGNER","fontsource-oswald-6.0.0",1.95,0,-.104,DH+.055,CARVE,.001,1.35,0)
else:
    TEAL=m_wood("teal","#0b2b2a","#164a45")
    w,z,h=(2.95,3.78,1.62) if TALL else (6.3,3.36,1.0)
    box(0,-.06,z,w,.1,h,TEAL,.006)
    for q,d,k in((h/2+.05,.3,.07),(h/2-.02,.2,.05),(-h/2-.02,.22,.07),(-h/2+.05,.16,.035)): box(0,-.06-d/2+.05,z+q,w+d*.6,d,k,TEAL,.012)
    for s in(-1,1): box(s*(w/2-.02),-.1,z,.14,.16,h,TEAL,.012)
    if TALL: text("Ashish","instrument-normal",1.75,-.12,-.13,z+.1,GOLD,.012,.97); text("Ranjan","instrument-italic",1.75,.14,-.13,z-.5,GOLD,.012,.97)
    else: text("Ashish Ranjan","instrument-normal",4.1,0,-.13,z-.21,GOLD,.012,.98)
    text("AI ENGINEER   &   CREATIVE DESIGNER","fontsource-oswald-6.0.0",1.95,0,-.104,DH+.055,CARVE,.001,1.35,0)
RED=simple("signred","#7a1218",.4,12,.22)

# ---------- books ----------
im=bpy.data.images.load(ROOT+"spines.png"); COVER,t,b,_=mat("cover"); u=nd(t,"ShaderNodeUVMap",uv_map="uv"); ti=nd(t,"ShaderNodeTexImage",image=im); t.links.new(u.outputs[0],ti.inputs[0]); t.links.new(ti.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.5
PAGE,t,b,_=mat("page"); tc=nd(t,"ShaderNodeTexCoord"); w=nd(t,"ShaderNodeTexWave",bands_direction="Z"); w.inputs["Scale"].default_value=60; w.inputs["Distortion"].default_value=1.5; t.links.new(tc.outputs["Generated"],w.inputs[0]); r=ramp(t,[(0,"#c9ad7c"),(1,"#f3e5c4")]); t.links.new(w.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.9
BK=[]
for i in range(64):
    # lying flat: length x, depth y (spine at -y), thickness z; unit box
    cx,cy=i%8,i//8; u0,u1=cx/8+.002,(cx+1)/8-.002; v1=1-cy/8-.004; v0=1-(cy+1)/8+.004
    V=[];F=[];UV=[];MI=[]
    def quad(p,uv,mi): 
        n=len(V); V.extend(p); F.append((n,n+1,n+2,n+3)); UV.extend(uv); MI.append(mi)
    flat=[(u0+.004,v0+.002)]*2+[(u0+.02,v0+.004)]*2
    # rounded spine, 6 strips
    K=7; arc=[(-.5-.035*math.sin(j/K*math.pi),-.5+j/K) for j in range(K+1)]
    for j in range(K):
        (y0,z0),(y1,z1)=arc[j],arc[j+1]; quad([(-.5,y0,z0),(.5,y0,z0),(.5,y1,z1),(-.5,y1,z1)],[(u0,v0+(v1-v0)*j/K),(u1,v0+(v1-v0)*j/K),(u1,v0+(v1-v0)*(j+1)/K),(u0,v0+(v1-v0)*(j+1)/K)],0)
    e=.075
    for z,zz in((.5,.5-e),(-.5,-.5+e)):
        quad([(-.5,-.5,z),(.5,-.5,z),(.5,.5,z),(-.5,.5,z)],flat,0); quad([(-.5,-.5,zz),(.5,-.5,zz),(.5,.5,zz),(-.5,.5,zz)],flat,0)
        for a in(-.5,.5): quad([(a,-.5,z),(a,.5,z),(a,.5,zz),(a,-.5,zz)],flat,0)
        quad([(-.5,.5,z),(.5,.5,z),(.5,.5,zz),(-.5,.5,zz)],flat,0)
    q=.5-e; p=.475
    for a in(-p,p): quad([(a,-.5,-q),(a,.46,-q),(a,.46,q),(a,-.5,q)],flat,1)
    quad([(-p,.46,-q),(p,.46,-q),(p,.46,q),(-p,.46,q)],flat,1)
    me=bpy.data.meshes.new(f"bk{i}"); me.from_pydata(V,[],F); l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",np.array(UV).ravel()); me.polygons.foreach_set("material_index",MI); me.materials.append(COVER); me.materials.append(PAGE); BK.append(me)
def book(M): o=link(bpy.data.objects.new("bk",R.choice(BK))); o.matrix_world=M; return o
def stack(x,y,z0,top,L=.24,D=.17,lean=0,face=0):
    z=z0;i=0
    while z<top:
        h=R.uniform(.018,.05); l=L*R.uniform(.85,1.18); d=D*R.uniform(.85,1.15)
        M=Matrix.Translation((x+lean*(z-z0)+R.gauss(0,.009),y+R.gauss(0,.008),z+h/2))@Matrix.Rotation(face+R.gauss(0,.07)+(math.pi if R.random()<.22 else 0),4,"Z")@Matrix.Diagonal((l,d,h,1)); book(M); z+=h; i+=1
    return z
def upright(x0,x1,y,z,h):   # spines to the street
    x=x0
    while x<x1-.05:
        if R.random()<.1 and x<x1-.3: stack(x+.14,y,z,z+h*R.uniform(.4,.8)); x+=.29; continue
        w=R.uniform(.02,.05); hh=h*R.uniform(.68,.95); d=.17; tilt=R.uniform(.05,.14) if R.random()<.07 else 0
        M=Matrix.Translation((x+w/2+tilt*hh/2,y,z+hh/2))@Matrix.Rotation(tilt,4,"Y")@Matrix.Rotation(math.pi/2,4,"Y")@Matrix.Diagonal((hh,d,w,1)); book(M); x+=w+.0015+tilt*hh
def faceout(x,y,z,w,h,lean=.16):
    M=Matrix.Translation((x,y,z+h/2))@Matrix.Rotation(-lean,4,"X")@Matrix.Rotation(math.pi/2,4,"X")@Matrix.Diagonal((w,h,.022,1)); book(M)
# back wall of shelves and side shelves
for k in range(9):
    z=.08+k*.32; box(0,3.1,z,3.4,.3,.03,WOOD,.004); upright(-1.65,1.65,3.05,z+.015,.27)
for x in(-1.1,0,1.1): box(x,3.1,1.5,.035,.3,3,WOOD,.004)
for s in(-1,1):
    for k in range(9):
        z=.08+k*.32; box(s*1.6,1.75,z,.26,2.6,.03,WOOD,.004); y=.55
        while y<2.95:
            w=R.uniform(.02,.05);h=R.uniform(.19,.26); M=Matrix.Translation((s*1.58,y,z+.015+h/2))@Matrix.Rotation(-s*math.pi/2,4,"Z")@Matrix.Rotation(math.pi/2,4,"Y")@Matrix.Diagonal((h,.17,w,1)); book(M); y+=w+.002
# towers in the doorway
for x,y,h,l in((-.83,.35,1.95,.01),(-.8,.75,2.25,0),(-.52,1.0,1.25,.02),(.84,.4,1.7,-.01),(.8,.8,2.2,0),(.55,1.15,1.4,-.02),(-.85,-.02,.95,0),(.86,-.02,.62,0),(-.95,1.4,2.3,0),(1.0,1.5,2.3,0),(.1,2.4,.7,0),(-.35,2.3,1.0,0),(.5,2.2,.85,0)): stack(x,y,.14 if y<.4 else 0,h,.27,.2,l,R.uniform(-.12,.12))
# windows: recessed cases with books and iron bars
for s in(-1,1):
    cx=s*(WX0+WX1)/2; w=WX1-WX0; h=WZ1-WZ0; cz=(WZ0+WZ1)/2
    box(cx,.42,cz,w,.04,h,ROOM,0)
    for a in(-1,1): box(cx+a*(w/2-.02),.17,cz,.06,.5,h,WOOD,.004); box(cx+a*(w/2+.045),-.03,cz,.11,.1,h+.2,GREEN,.008)
    box(cx,-.03,WZ1+.05,w+.2,.1,.11,GREEN,.008); box(cx,-.07,WZ0-.05,w+.34,.2,.09,GREEN,.008); box(cx,-.05,WZ1+.13,w+.42,.2,.05,GREEN,.008)
    for k in(0,1,2):
        z=WZ0+.01+k*.48; box(cx,.2,z,w,.36,.03,WOOD,.004)
        if (k+(s>0))%2: upright(cx-w/2+.06,cx+w/2-.06,.17,z+.015,.36)
        else:
            x=cx-w/2+.2
            while x<cx+w/2-.12: bw=R.uniform(.17,.23); faceout(x,.12,z+.02,bw,bw*1.42); x+=bw+.035
    for i in range(1,9): tube([(cx-w/2+i*w/9,-.03,WZ0),(cx-w/2+i*w/9,-.03,WZ1)],.0065,IRON,1)
    for z in(cz-.24,cz+.24): tube([(cx-w/2,-.03,z),(cx+w/2,-.03,z)],.0065,IRON,1)
    L=bpy.data.lights.new("w","AREA"); L.energy=24; L.color=(1,.66,.33); L.size=w*.8; L.shape="RECTANGLE"; L.size_y=.1; o=link(bpy.data.objects.new("w",L)); o.location=(cx,.03,WZ1-.03); o.rotation_euler=(math.radians(-18),0,0)
# bench of books outside on the left, stool with chai on the right
bx=-2.35 if not TALL else -9; box(bx,-.55,.44,1.35,.42,.045,WOOD,.008)
for a in(-.6,.6):
    for q in(-.16,.16): box(bx+a,-.55+q,.21,.05,.05,.42,WOOD,.005)
x=bx-.52
while x<bx+.6: stack(x,-.55,.463,.463+R.uniform(.1,.42),.22,.16,0,R.uniform(-.2,.2)); x+=.265
sx=1.55 if not TALL else 9; lathe([(0,.5),(.17,.5),(.175,.48),(.17,.46),(0,.455)],sx,-.72,0,WOOD)
for a in range(4): q=a*math.pi/2+.6; tube([(sx+.11*math.cos(q),-.72+.11*math.sin(q),.46),(sx+.17*math.cos(q),-.72+.17*math.sin(q),0)],.014,WOOD)
stack(sx-.03,-.72,.5,.6,.21,.15,0,.3)
GL,t,b,_=mat("glass"); b.inputs["Transmission Weight"].default_value=1; b.inputs["Roughness"].default_value=.02; CHAI=simple("chai","#a55a24",.2)
lathe([(0,0),(.024,0),(.031,.075),(.029,.075),(.022,.004),(0,.004)],sx+.1,-.8,.5,GL); lathe([(0,.005),(.021,.005),(.0265,.06),(0,.06)],sx+.1,-.8,.5,CHAI)

# ---------- lamps ----------
BULB=m_emit("bulb","#ffb866",30); FAIRY=m_emit("fairy","#ffc677",30)
CANE,t,b,out=mat("cane"); b.inputs["Base Color"].default_value=hexc("#b9823f"); b.inputs["Roughness"].default_value=.6
def lamp(x,y,z,s=1,e=40,cord=None,arm=False):
    # woven bell: rings plus slanted ribs both ways
    prof=[(.035,.2),(.06,.18),(.12,.1),(.17,.02),(.2,-.07)]
    def at(f): 
        k=f*(len(prof)-1);i=min(int(k),len(prof)-2);q=k-i; return [prof[i][j]+(prof[i+1][j]-prof[i][j])*q for j in(0,1)]
    for i in range(11): r,h=at(i/10); tube([(x+s*r*math.cos(a/16*math.tau),y+s*r*math.sin(a/16*math.tau),z+s*h) for a in range(16)],.0045*s,CANE,1,True)
    for d in(-1,1):
        for i in range(26):
            tube([(x+s*at(f/6)[0]*math.cos(i/26*math.tau+d*f*.13),y+s*at(f/6)[0]*math.sin(i/26*math.tau+d*f*.13),z+s*at(f/6)[1]) for f in range(7)],.0032*s,CANE,1)
    lathe([(0,.03),(.02,.025),(.034,0),(.03,-.025),(0,-.042)],x,y,z,BULB,20)
    L=bpy.data.lights.new("p","POINT"); L.energy=e*1.7; L.color=(1,.62,.28); L.shadow_soft_size=.04; o=link(bpy.data.objects.new("p",L)); o.location=(x,y,z-.06)
    top=cord or z+.45; tube([(x,y,z+.2*s),(x,y,top)],.004,IRON,1)
    if arm: tube([(x,y,top),(x,y-.02,top+.05),(x,y+.12,top+.12),(x,.02,top+.02)],.009,IRON,2); 
lamp(0,1.3,2.5,1.15,58,3.0); lamp(-.9,2.2,2.55,.9,24,3.0); lamp(.95,2.3,2.5,.9,24,3.0)
lamp(-1.36,-.42,2.28,1.05,16,2.6,True); lamp(1.36,-.42,2.28,1.05,16,2.6,True); lamp(-3.55,-.5,2.5,1.15,18,2.85,True); lamp(3.55,-.5,2.5,1.15,18,2.85,True)
FP=[]
def swag(pts,sag,n):
    for (x0,y0,z0),(x1,y1,z1) in zip(pts,pts[1:]):
        P=[(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,z0+(z1-z0)*i/n-sag*math.sin(i/n*math.pi)) for i in range(n+1)]; tube(P,.0035,IRON,1)
        for q in P[1:]: lathe([(0,.0),(.008,-.004),(.0135,-.02),(.011,-.034),(0,-.042)],q[0],q[1],q[2],FAIRY,10); FP.append(q)
if not TALL: swag([(-5.2,-.7,4.6),(-2.5,-.75,4.35),(.1,-.75,4.42),(2.6,-.75,4.35),(5.2,-.7,4.65)],.22,11)
if TALL: swag([(-2.2,-.7,5.0),(0,-.75,4.86),(2.2,-.7,5.05)],.12,13)

# ---------- ivy ----------
fol=Foliage(); GS=["#2f5a22","#3f7029","#54832f","#1f4319","#6f9638","#8aa83f"]
def ivyleaf(x,y,z,s): fol.add(IVY if R.random()<.7 else HEART,orient((x,y,z),(R.gauss(0,.5),-1,R.gauss(.35,.4)),(R.gauss(0,.55),0,-1),s),lerpc(R.choice(GS),R.choice(GS),R.random()))
def vine(x,z,L,dx=0,den=1):
    pts=[];d=dx;n=max(4,int(L/.05))
    for i in range(n):
        y=-.03-R.random()*.05-.10*math.sin(min(1,i/n)*math.pi); pts.append((x,y,z)); 
        for _ in range(den+(R.random()<.5)): ivyleaf(x+R.gauss(0,.055),y-R.random()*.09,z+R.gauss(0,.03),R.uniform(.06,.125)*(1-.35*i/n))
        d+=R.gauss(0,.006); d*=.95; x+=d+dx*.3; z-=.05*R.uniform(.7,1.1)
    tube(pts,.0045,STEM,1)
def cover(x):   # how far down the ivy may hang at x, keeping the sign and door clear
    a=abs(x)
    if TALL: return 4.74 if a<1.64 else 1.2
    if a<2.45: return 4.1
    if a<3.3: return 2.75
    return .9
for i in range(230):
    x=R.uniform(-5.6,5.6); z=R.uniform(4.0,5.6)+(.75 if TALL else 0); low=cover(x)+R.expovariate(3.0)
    vine(x,z,max(.25,min(z-low,R.uniform(.5,3.4))),R.gauss(0,.01),1)
for x0,s in((-4.9,1),(-4.3,1),(4.4,1),(5,1)):
    for i in range(16): vine(x0+R.gauss(0,.4),R.uniform(2.5,4.4),R.uniform(1.2,3.2),0,2)
# shaggy top canopy
for i in range(5200):
    x=R.uniform(-5.6,5.6); z=(4.8 if TALL else 4.2)+abs(R.gauss(0,.55))+.1*math.sin(x*2.3); ivyleaf(x,-.05-R.random()*.32,z,R.uniform(.07,.14))
fol.make(LEAF)

# ---------- bougainvillea ----------
bo=Foliage(); bl=Foliage(); PK=["#c8145f","#dd2f7c","#e85a9a","#b80f56","#f07db0"]
def bloom(p,s):
    n=Vector((R.gauss(0,.6),-1,R.gauss(.1,.6))).normalized(); base=R.choice(PK); a0=R.random()*6.28; T=n.orthogonal().normalized()
    for k in range(3):
        d=Matrix.Rotation(a0+k*math.tau/3,3,n)@T; nn=(n*.75-d*.55).normalized(); bo.add(BRACT,orient(p,nn,d+n*.55,s*R.uniform(.9,1.1)),lerpc(base,"#ff9cc4",R.random()*.35))
def branch(p,d,L,dens):
    if TALL: p=(p[0]*.42,p[1],p[2]+.55)
    p=Vector(p);d=Vector(d).normalized();pts=[tuple(p)];n=int(L/.04)
    for i in range(n):
        d=(d+Vector((R.gauss(0,.05),R.gauss(0,.03),-.045))).normalized(); p=p+d*.04; p.y=min(p.y,-.14); pts.append(tuple(p)); f=i/n
        for _ in range(int(dens*(.7+1.5*f))+1): bloom(p+Vector((R.gauss(0,.05),R.gauss(0,.05)-.02,R.gauss(0,.045))),R.uniform(.04,.06))
        if R.random()<.5: bl.add(HEART,orient(p+Vector((R.gauss(0,.05),-.02,R.gauss(0,.05))),(R.gauss(0,.4),-1,.4),(R.gauss(0,1),0,-1),R.uniform(.05,.08)),lerpc("#3f7029","#7fa23f",R.random()))
    tube(pts,.006,STEM,1)
for i in range(34): branch((R.uniform(2.3,5.3),-.25,R.uniform(4.3,5.3)),(R.uniform(-1.1,.5),-.5,R.uniform(-.1,.6)),R.uniform(.6,1.7),2)
for i in range(13): branch((R.uniform(-5.4,-3.9),-.22,R.uniform(4.2,5.2)),(R.uniform(-.2,1),-.4,R.uniform(-.1,.4)),R.uniform(.5,1.3),2)
for i in range(0 if TALL else 7): branch((R.uniform(3.5,4.6),-.2,R.uniform(3.2,3.9)),(R.uniform(-.7,.2),-.4,.2),R.uniform(.4,.9),2)
for i in range(420): # fallen on the stones
    x=R.gauss(2.3,1.7);y=-.5-abs(R.gauss(0,1.1)); bo.add(BRACT,orient((x,y,.012),(R.gauss(0,.25),R.gauss(0,.25),1),(R.gauss(0,1),R.gauss(0,1),0),R.uniform(.035,.055)),lerpc(R.choice(PK),"#ffb0cf",R.random()*.4))
bo.make(PETAL); bl.make(LEAF)

# ---------- pots ----------
pl=Foliage(); SOIL=simple("soil","#2a1a12",.95,30)
def pot(x,y,r,h,m=TERRA): lathe([(0,0),(r*.68,0),(r*.92,h*.82),(r*1.06,h*.83),(r*1.08,h),(r*.95,h),(r*.9,h*.86),(0,h*.86)],x,y,0,m)
def stalk(p0,p1,lift,r=.006,m=None):
    a,b=Vector(p0),Vector(p1); mid=(a+b)/2+Vector((0,0,lift)); tube([a,(a+mid)/2+Vector((0,0,lift*.4)),mid,b],r,m or GSTEM,1)
GSTEM=simple("gstem","#4c7a35",.5)
def monstera(x,y,r,h,n,k):
    pot(x,y,r,h)
    for i in range(n):
        a=i*2.4+R.random()*.5; rad=k*R.uniform(.18,.5); z=h+k*R.uniform(.25,.85); p=Vector((x+rad*math.cos(a),y+rad*math.sin(a)*.8,z)); stalk((x,y,h*.86),p,.12*k)
        out=Vector((math.cos(a),math.sin(a),0)); s=k*R.uniform(.3,.44); nrm=(Vector((0,0,1))*.75+out*.5+Vector((0,-.65,0))).normalized(); pl.add(MON,orient(p,nrm,out*.8+Vector((0,-.1,-.75)),s),lerpc("#1f5a2c","#4d8f3d",R.random()))
def areca(x,y,r,h,n,k):
    pot(x,y,r,h)
    for i in range(n):
        a=i*2.4+R.random(); out=Vector((math.cos(a),math.sin(a)*.8,0)); L=k*R.uniform(.8,1.15); sp=R.uniform(.35,.8); P=[]
        for j in range(15):
            f=j/14; P.append(Vector((x,y,h*.86))+out*L*sp*f**1.5+Vector((0,0,L*(1.25*f-.62*f*f*sp*1.3))))
        tube([tuple(q) for q in P],.005,GSTEM,1); c=lerpc("#3a7a35","#86ab45",R.random())
        for j in range(4,15):
            dr=(P[j]-P[j-1]).normalized(); side=dr.cross(Vector((0,0,1))).normalized()
            for sgn in(-1,1):
                for q in(0,.5): pp=P[j-1].lerp(P[j],q); pl.add(LANCE,orient(pp,(side.cross(dr)*sgn*sgn+Vector((0,-.2,.6))),side*sgn+dr*.75+Vector((0,0,-.12)),k*.3*math.sin(math.pi*(.15+.75*(j-4)/11))),[v*R.uniform(.85,1.15) for v in c])
def snake(x,y,r,h,n,k):
    pot(x,y,r,h,simple("blue","#1f4a5c",.3,12))
    for i in range(n): a=R.random()*6.28; q=r*.6*R.random(); pl.add(BLADE,orient((x+q*math.cos(a),y+q*math.sin(a),h*.84),(R.gauss(0,.8),-1,0),(.22*math.cos(a),.2*math.sin(a),1),k*R.uniform(.6,1)),lerpc("#2c5a35","#7f9a4a",R.random()))
def gera(x,y,r,h,m=TERRA):
    pot(x,y,r,h,m)
    for i in range(60): a=R.random()*6.28; q=r*1.25*R.random()**.6; pl.add(HEART,orient((x+q*math.cos(a),y+q*math.sin(a),h+R.uniform(0,.12)),(math.cos(a)*.6,math.sin(a)*.6-.4,.9),(math.cos(a),math.sin(a),0),R.uniform(.05,.08)),lerpc("#2f6a30","#78a044",R.random()))
    for i in range(9):
        a=R.random()*6.28;q=r*R.random(); c=Vector((x+q*math.cos(a),y+q*math.sin(a)-.03,h+R.uniform(.13,.24))); stalk((x,y,h),c,.02,.003)
        for j in range(30):
            d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(.3,1))).normalized(); fl.add(OVAL,orient(c+d*.03,d,d.orthogonal(),.03),lerpc("#c3201f","#f0563a",R.random()))
fl=Foliage()
if TALL:
    monstera(-1.42,-1.0,.2,.36,14,.85); gera(-1.0,-1.5,.12,.2); snake(-1.72,-1.7,.14,.26,12,.7); areca(1.62,-.8,.22,.4,18,1.25); gera(1.1,-1.25,.13,.22); gera(1.5,-1.75,.13,.24,simple("cream","#d9c49a",.6,12))
else:
  monstera(-3.45,-.95,.24,.42,17,1.2); areca(-4.55,-.7,.26,.46,20,1.65); snake(-2.95,-1.35,.15,.27,12,.72); gera(-1.55,-1.0,.13,.22); gera(-4.0,-1.65,.16,.26)
  monstera(3.1,-.8,.23,.4,15,1.1); areca(4.35,-.65,.27,.46,22,1.75); gera(2.2,-1.05,.14,.24); gera(2.62,-1.4,.12,.2,simple("cream","#d9c49a",.6,12)); snake(3.75,-1.4,.16,.3,12,.75); monstera(5.1,-1.2,.25,.4,12,1.2)
pl.make(BIG); fl.make(PETAL)

# the reader himself is drawn live in the browser; here he only blocks light
for z,rad in((.45,.14),(.8,.17),(1.15,.2),(1.45,.17),(1.68,.1)):
    q=lathe([(0,-.2),(rad,-.12),(rad,.12),(0,.2)],0,-.02,z+.1,WOOD,16); q.visible_camera=False
# ---------- light ----------
sun=bpy.data.lights.new("s","SUN"); sun.energy=3.3; sun.color=(1,.74,.46); sun.angle=math.radians(1.4); o=link(bpy.data.objects.new("s",sun)); D=Vector((.62,.72,-.50)).normalized(); o.rotation_euler=D.to_track_quat("-Z","Y").to_euler()
gob=Foliage()     # a neem tree across the lane, only there for its shadow
for i in range(1500):
    if i%9==0: cc=Vector((R.uniform(-4.6,4.6),0,R.uniform(.4,5.4)))
    q=cc+Vector((R.gauss(0,.22),0,R.gauss(0,.18)))-D*R.uniform(5.5,7.5); gob.add(OVAL,orient(q,(R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)),(R.gauss(0,1),R.gauss(0,1),-1),R.uniform(.1,.2)),(.1,.2,.05,1))
gob.make(LEAF,False)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground"); bg.inputs[0].default_value=(.42,.5,.68,1); bg.inputs[1].default_value=.55
if not bg.outputs[0].links: 
    wo=w.node_tree.nodes.get("World Output") or w.node_tree.nodes.new("ShaderNodeOutputWorld"); w.node_tree.links.new(bg.outputs[0],wo.inputs[0])

# ---------- camera ----------
cam=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cam)); S.camera=co
def aim(p,q,lens): co.location=p; co.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cam.lens=lens; cam.sensor_width=36; cam.sensor_fit="HORIZONTAL"
if VIEW=="wide": aim((0,-10.6,1.95),(0,0,2.2),47)
elif VIEW=="tall": aim((0,-10.6,1.9),(0,0,2.55),108)
elif VIEW=="door": aim((0,-3.6,1.55),(0,1,1.5),35)
if VIEW=="talldoor": aim((0,-3.6,1.55),(0,1,1.5),62)
S.render.engine="CYCLES"; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=2; c.transmission_bounces=5; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
S.render.resolution_x=RX; S.render.resolution_y=RY; S.render.resolution_percentage=100; S.view_settings.view_transform="AgX"; S.view_settings.look="AgX - Medium High Contrast"; S.view_settings.exposure=.35
S.view_layers[0].use_pass_z=True
S.render.image_settings.file_format="PNG"; S.render.filepath=OUT
def data_pass():
    """Second image for the site: red is distance, green marks anything that should sway."""
    m=bpy.data.materials.new("data"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=nd(t,"ShaderNodeOutputMaterial"); e=nd(t,"ShaderNodeEmission"); cd=nd(t,"ShaderNodeCameraData"); mr=nd(t,"ShaderNodeMapRange"); near=2.0 if "door" in VIEW else 8.2; mr.inputs[1].default_value=near; mr.inputs[2].default_value=near+6; mr.inputs[3].default_value=1; mr.inputs[4].default_value=0; t.links.new(cd.outputs["View Z Depth"],mr.inputs[0]); oi=nd(t,"ShaderNodeObjectInfo"); sp=nd(t,"ShaderNodeSeparateColor"); t.links.new(oi.outputs["Color"],sp.inputs[0]); cc=nd(t,"ShaderNodeCombineColor"); t.links.new(mr.outputs[0],cc.inputs[0]); t.links.new(sp.outputs[0],cc.inputs[1]); t.links.new(cc.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],o.inputs[0])
    for ob in S.objects: ob.color=(1,1,1,1) if ob.name.startswith("fol") else (0,0,0,1)
    S.view_layers[0].material_override=m; c.samples=6; c.use_denoising=False; c.max_bounces=0; S.view_settings.view_transform="Raw"; S.view_settings.look="None"; S.view_settings.exposure=0; S.render.resolution_x=RX//2; S.render.resolution_y=RY//2; S.render.filepath=OUT.replace(".png","-data.png"); bpy.ops.render.render(write_still=True)
if __name__=="__main__":
    import time; t0=time.time(); bpy.ops.render.render(write_still=True); print("DONE",round(time.time()-t0))

    data_pass()
