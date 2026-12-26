"""The room behind the shop: a darkroom under a red safelight. One wide picture the page pans across."""
import sys
src=open("/home/claude/assets/shop.py").read()
def cut(a,b): return src[src.index(a):src.index(b)]
exec(src.split("# ---------- building")[0])
exec(cut("# ---------- books ----------","# back wall of shelves"))
R=random.Random(11)
GLASS,t,b,_=mat("bottle"); b.inputs["Base Color"].default_value=hexc("#7a2a10"); b.inputs["Roughness"].default_value=.06; b.inputs["Transmission Weight"].default_value=.75; b.inputs["IOR"].default_value=1.5
ENAMEL=simple("enamel","#efe6d6",.2,14,.05); BLACK=simple("black","#14100f",.32); CREAMP=simple("label","#ead9b4",.8,30,.1); CHROME=simple("chrome","#cfc8bd",.16,0,0,1); BELL=simple("bellows","#1a1110",.7); ROPE=simple("rope","#b99a6a",.9,60,.3); PEG=m_wood("peg","#8a5a30","#d2a266"); TOP=m_wood("top","#2c140b","#6b3a1f"); SHELF=m_wood("shelf","#341a0e","#6d3d20")
PRINT=simple("print","#efe0c6",.45,0)
PIC,t,b,_=mat("pic"); u=nd(t,"ShaderNodeUVMap",uv_map="uv"); ti=nd(t,"ShaderNodeTexImage",image=bpy.data.images.load(ROOT+"prints.png")); t.links.new(u.outputs[0],ti.inputs[0]); t.links.new(ti.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.4
def picture(x,y,z,w,h,a,i):   # a print hung by its top edge, bellied out a little as wet paper does
    v=[];f=[];uv=[]
    for k in range(9):
        q=k/8
        for s in(-.5,.5): v.append((x+s*w*math.cos(a)+q*h*math.sin(a)*-1,y-.05*math.sin(q*2.6)*h-.01,z-q*h+s*w*math.sin(a)))
    for k in range(8):
        n=k*2; f.append((n,n+1,n+3,n+2)); uv+=[(i/6,1-k/8),((i+1)/6,1-k/8),((i+1)/6,1-(k+1)/8),(i/6,1-(k+1)/8)]
    me=bpy.data.meshes.new("pc"); me.from_pydata(v,[],f); l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",np.array(uv).ravel()); me.materials.append(PIC); me.shade_smooth(); link(bpy.data.objects.new("pc",me))
# limewash gone brown, over boards below the rail
WALL2,t,b,_=mat("dkwall"); p=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; n1=noise(t,p,1.1,9,.66,.5); n2=noise(t,p,9,8,.7); r=ramp(t,[(.3,"#7d4a34"),(.5,"#a86e4e"),(.7,"#c99572")]); t.links.new(n1.outputs[0],r.inputs[0]); k=ramp(t,[(.35,"#8a5a44"),(.6,"#ffffff")]); t.links.new(n2.outputs[0],k.inputs[0]); t.links.new(mixc(t,.5,r.outputs[0],k.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.85; bump(t,b,n2.outputs[0],.6,.02)
box(0,.1,2,12,.2,4.6,WALL2,0); box(0,-3,3.75,12,6.4,.1,SHELF,0); box(0,-3,-.05,12,8,.1,TOP,0)
for i in range(70): box(-4.9+i*.142,-.012,.62,.138,.03,1.3,GREEN,.006)
box(0,-.03,1.29,12,.07,.06,GREEN,.01)
# the bench
BZ=.98
for i,(y,w) in enumerate(((-.28,.34),(-.63,.34),(-.98,.34),(-1.33,.34))): box(R.uniform(-.1,.1),y,BZ-.04,9.4,w-.006,.08,TOP,.012,(0,0,0))
box(0,-1.46,BZ-.16,9.4,.05,.2,SHELF,.01)
for x in(-4.3,-2.1,.1,2.3,4.3): box(x,-1.38,.42,.12,.12,.84,SHELF,.012)
box(0,-.75,.35,9.2,1.1,.05,SHELF,.008)
# what's kept underneath
x=-4.1
while x<4.1:
    k=R.random()
    if k<.45: h=stack(x,-.95,.375,.375+R.uniform(.2,.42),.34,.26); x+=.44
    elif k<.8: box(x+.05,-.95,.375+.15,.4,.4,.3,SHELF,.01); box(x+.05,-1.155,.52,.12,.012,.07,BRASS,.004); x+=.52
    else: upright(x-.1,x+.45,-1.0,.378,.32); x+=.62
def liquid(name,col,rough):
    m,t,b,_=mat(name); b.inputs["Base Color"].default_value=hexc(col); b.inputs["Roughness"].default_value=rough; b.inputs["Coat Weight"].default_value=1; b.inputs["Coat Roughness"].default_value=.02
    g=nd(t,"ShaderNodeNewGeometry"); mp=nd(t,"ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,2.2,1); t.links.new(g.outputs["Position"],mp.inputs[0]); w=noise(t,mp.outputs[0],7,2,.4,1.6); bump(t,b,w.outputs[0],.5,.02); return m
LIQ=liquid("dev","#3a0f0a",.03)
def tray(x,w,d=.72,y=-.92,sheet=True):
    z=BZ; h=.13
    box(x,y,z+.012,w,d,.024,ENAMEL,.01)
    for s in(-1,1):
        box(x+s*w/2,y,z+h/2,.03,d+.03,h,ENAMEL,.012,(0,s*.18,0)); box(x,y+s*d/2,z+h/2,w+.03,.03,h,ENAMEL,.012,(-s*.18,0,0))
    if sheet: box(x+.03,y+.01,z+.074,w*.62,d*.66,.002,PRINT,0,(0,0,R.uniform(-.12,.12)))
    box(x,y,z+.082,w-.02,d-.02,.002,LIQ,0)
    tube([(x+w*.32,y-.1,z+.1),(x+w*.45,y-.3,z+.15),(x+w*.55,y-.52,z+.24)],.007,PEG)   # tongs
tray(-2.95,.98); tray(-1.75,.98,sheet=False); tray(1.25,.98)
def bottle(x,y,z,r,h,m=GLASS,lab=True):
    lathe([(0,0),(r*.96,0),(r,h*.03),(r,h*.62),(r*.86,h*.72),(r*.34,h*.82),(r*.32,h*.93),(r*.42,h*.94),(r*.42,h),(0,h)],x,y,z,m,40)
    lathe([(0,0),(r*.36,0),(r*.4,h*.1),(0,h*.1)],x,y,z+h,BLACK,24)
    if lab:
        v=[];f=[]
        for i in range(13):
            a=-math.pi/2-.95+i/12*1.9
            for q in(.18,.5): v.append((r*1.008*math.cos(a),r*1.008*math.sin(a),h*q))
        for i in range(12): f.append((i*2,i*2+2,i*2+3,i*2+1))
        me=bpy.data.meshes.new("lb"); me.from_pydata(v,[],f); me.materials.append(CREAMP); me.shade_smooth(); o=link(bpy.data.objects.new("lb",me)); o.location=(x,y,z)
def shelf(x,z,w):
    box(x,-.16,z,w,.3,.035,SHELF,.006)
    for s in(-1,1): tube([(x+s*(w/2-.15),-.02,z-.24),(x+s*(w/2-.15),-.1,z-.2),(x+s*(w/2-.15),-.26,z-.03)],.011,BRASS)
for x,z,w in((-3.2,1.78,2.3),(-3.35,2.38,1.9),(2.9,1.82,2.2),(2.75,2.44,1.9)): shelf(x,z,w)
def fill(x0,x1,z):
    x=x0
    while x<x1-.1:
        k=R.random()
        if k<.5: r=R.uniform(.055,.085); bottle(x+r,-.17,z,r,R.uniform(.26,.4),R.choice([GLASS,GLASS,GLASS,BLACK])); x+=r*2+.03
        elif k<.8: w=min(R.uniform(.25,.5),x1-x); upright(x,x+w,-.17,z,.3); x+=w+.04
        else: stack(x+.14,-.17,z,z+R.uniform(.1,.24)); x+=.33
fill(-4.3,-2.1,1.798); fill(-4.25,-2.45,2.398); fill(1.85,3.95,1.838); fill(1.85,3.65,2.458)
for x in(-3.75,-2.28,-.98,-.84,2.0): bottle(x,-.2-R.random()*.1,BZ,.075,R.uniform(.3,.4))
# enlarger, in the middle of the bench
ex=.12; box(ex,-.62,BZ+.03,.86,.78,.05,SHELF,.015); box(ex,-.7,BZ+.062,.5,.4,.012,PRINT,.002); tube([(ex,-.3,BZ+.05),(ex,-.33,BZ+.7),(ex,-.36,BZ+1.5)],.03,CHROME,4)
box(ex,-.42,BZ+1.02,.2,.24,.16,BLACK,.02); box(ex,-.7,BZ+1.02,.34,.36,.06,BLACK,.015)
for i in range(6): box(ex,-.7,BZ+.97-i*.034,.27-.018*(i%2)-i*.012,.27-.018*(i%2)-i*.012,.03,BELL,.006)
lathe([(0,0),(.05,0),(.06,.03),(.06,.09),(0,.09)],ex,-.7,BZ+.68,CHROME)
lathe([(.0,.5),(.06,.5),(.13,.44),(.17,.3),(.17,.05),(.19,0),(0,0)],ex,-.7,BZ+1.05,BLACK); lathe([(.193,-.004),(.2,.0),(.2,.02),(.19,.024)],ex,-.7,BZ+1.05,BRASS)
# timer clock, and a book of notes
def clock(x,y,z,r):
    o=lathe([(0,0),(r,0),(r*1.1,.03),(r*1.1,.07),(r,.085),(r*.96,.07),(0,.07)],x,y,z,BRASS); o.rotation_euler=(math.pi/2,0,0); f=lathe([(0,0),(r*.95,0)],x,y-.074,z,CREAMP); f.rotation_euler=(math.pi/2,0,0)
    for i in range(12): a=i/12*math.tau; box(x+math.sin(a)*r*.78,y-.078,z+math.cos(a)*r*.78,.008,.003,.04 if i%3 else .06,BLACK,0,(0,a,0))
    for a,l in((.5,.5),(-1.1,.72)): box(x+math.sin(a)*r*l/2,y-.082,z+math.cos(a)*r*l/2,.012,.003,r*l,BLACK,0,(0,a,0))
clock(-.95,-.02,2.35,.24)
stack(3.0,-.75,BZ,BZ+.2,.4,.3); upright(3.35,4.2,-.4,BZ,.34)
lathe([(0,0),(.09,0),(.1,.02),(.1,.2),(.09,.2),(.09,.03),(0,.03)],2.55,-.55,BZ,ENAMEL)
for i in range(6): a=R.uniform(-.25,.25); tube([(2.55,-.55,BZ+.05),(2.55+a*.3,-.55,BZ+.25),(2.55+a*.6,-.55+R.uniform(-.05,.05),BZ+.42)],.006,PEG)
# lines strung across, with sheets left to dry well behind the ones the page hangs
PK=[5,2,4,0,3,1]
def line(z,y,sag,xs):
    f=lambda x: z-sag*(1-(x/5)**2)
    tube([(x,y,f(x)) for x in np.linspace(-5,5,14)],.006,ROPE)
    for x in xs:
        w=R.uniform(.26,.36); h=w*R.uniform(1.15,1.35); zz=f(x); a=R.gauss(0,.05)
        w=.34; h=.43; picture(x,y,zz-.01,w,h,a,PK.pop())
        for s in(-1,1): box(x+s*w*.32,y-.012,zz-.01,.016,.03,.085,PEG,.003)
line(3.12,-.35,.16,(-1.55,-.35,.35,1.0,1.55,4.1))
# safelights: brass shades, red glass
RED=m_emit("red","#ff1604",5)
def safelight(x,y,z,s=1,e=120):
    tube([(x,y,3.7),(x,y,z+.3*s)],.008,BLACK); lathe([(.03*s,.3*s),(.05*s,.24*s),(.09*s,.2*s),(.2*s,.1*s),(.25*s,0),(.243*s,0),(.19*s,.09*s),(.08*s,.18*s),(.03*s,.2*s)],x,y,z,BRASS); lathe([(0,-.05*s),(.06*s,-.045*s),(.12*s,-.01*s),(.13*s,.05*s),(0,.09*s)],x,y,z,RED)
    l=bpy.data.lights.new("r","SPOT"); l.energy=e; l.color=(1,.085,.03); l.shadow_soft_size=.12; l.spot_size=2.75; l.spot_blend=.6; o=link(bpy.data.objects.new("r",l)); o.location=(x,y,z-.08)
safelight(-2.35,-1.0,2.72,1.15,250); safelight(1.65,-1.0,2.78,1.15,250); safelight(4.2,-.6,2.6,.8,60)
# a door left on the latch at the far end, with the shop's lamps behind it
box(4.72,-.55,1.55,.05,1.1,3.3,GREEN,.01,(0,0,.5)); l=bpy.data.lights.new("d","AREA"); l.energy=70; l.size=.35; l.size_y=2.6; l.shape="RECTANGLE"; l.color=(1,.55,.2); o=link(bpy.data.objects.new("d",l)); o.location=(4.95,-1.2,1.7); o.rotation_euler=(math.pi/2,0,math.pi/2)
f=bpy.data.lights.new("f","AREA"); f.energy=55; f.size=6; f.color=(1,.16,.07); o=link(bpy.data.objects.new("f",f)); o.location=(0,-7,3.4); o.rotation_euler=(math.radians(62),0,0)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground"); bg.inputs[0].default_value=(.5,.05,.03,1); bg.inputs[1].default_value=.05
cam=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cam)); S.camera=co
def aim(p,q,lens): co.location=p; co.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cam.lens=lens; cam.sensor_width=36; cam.sensor_fit="HORIZONTAL"
aim((0,-8.4,2.75),(0,0,1.64),36*8.5/8.6)
exec(src[src.index('S.render.engine="CYCLES"'):src.index("def data_pass")])
S.view_settings.look="AgX - Medium High Contrast"; S.view_settings.exposure=.45; c.max_bounces=6
import time; t0=time.time(); bpy.ops.render.render(write_still=True); print("DONE",round(time.time()-t0))
