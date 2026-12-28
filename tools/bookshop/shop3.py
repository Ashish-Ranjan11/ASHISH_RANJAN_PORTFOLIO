import sys
src=open(__file__.rsplit("/",1)[0]+"/shop.py").read()
def cut(a,b): return src[src.index(a):src.index(b)]
exec(src.split("# ---------- building")[0])
exec(cut("GOLD,t,b,_=mat","CARVE="))
exec(cut("# ---------- books ----------","# back wall of shelves"))
# ---------- materials of the lane ----------
def m_conc(name,base,dark,light):
    m,t,b,_=mat(name); p=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; mp=nd(t,"ShaderNodeMapping"); mp.inputs["Scale"].default_value=(5,5,1.1); t.links.new(p,mp.inputs[0])
    n=noise(t,p,4,10,.68,.4); st=noise(t,mp.outputs[0],2.2,7,.65); f=noise(t,p,55,4,.7)
    r=ramp(t,[(.3,dark),(.5,base),(.72,light)]); t.links.new(n.outputs[0],r.inputs[0]); k=ramp(t,[(.38,dark),(.6,"#ffffff")]); t.links.new(st.outputs[0],k.inputs[0])
    t.links.new(mixc(t,.6,r.outputs[0],k.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.9
    q=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(f.outputs[0],q.inputs[0]); q.inputs[1].default_value=.3; t.links.new(n.outputs[0],q.inputs[2]); bump(t,b,q.outputs[0],.55,.012); return m
POST=m_conc("post","#b3a285","#6c5c46","#cdbf9f"); BEAM=m_conc("beam","#e4d0a2","#a98d5c","#efe1bd"); STEP=m_conc("step","#8f8372","#4e463b","#a79b87")
BROWN=m_wood("brown","#3b1e10","#7d4a28"); INSIDE=simple("inside","#5a3a22",.9,8); VINYL,t,b,_=mat("vinyl"); b.inputs["Base Color"].default_value=(.012,.011,.012,1); b.inputs["Roughness"].default_value=.28
tc=nd(t,"ShaderNodeTexCoord"); sx_=nd(t,"ShaderNodeVectorMath",operation="LENGTH"); mm=nd(t,"ShaderNodeVectorMath",operation="MULTIPLY"); mm.inputs[1].default_value=(1,1,0); t.links.new(tc.outputs["Object"],mm.inputs[0]); t.links.new(mm.outputs[0],sx_.inputs[0]); w_=nd(t,"ShaderNodeMath",operation="SINE"); ml=nd(t,"ShaderNodeMath",operation="MULTIPLY"); ml.inputs[1].default_value=1500; t.links.new(sx_.outputs[1],ml.inputs[0]); t.links.new(ml.outputs[0],w_.inputs[0]); bump(t,b,w_.outputs[0],.25,.0006)
BLACK=simple("enamel","#101311",.22); CHROME=simple("chrome","#c9c6bf",.18,0,0,1); RUB=simple("rubber","#141210",.8); LEATHER=simple("leather","#6b3518",.45,30,.3); PAPERY=simple("note","#e7cf6a",.8,20,.12); WHITEP=simple("notew","#e4dcc8",.8,20,.12); ACW=simple("ac","#cfc6b0",.6,12,.12)
def grid(cx,y,cz,w,h,step,r=.0016,m=None):
    c=bpy.data.curves.new("g","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=0
    def ln(a,b): s=c.splines.new("POLY"); s.points.add(1); s.points[0].co=(*a,1); s.points[1].co=(*b,1)
    x=cx-w/2
    while x<=cx+w/2: ln((x,y,cz-h/2),(x,y,cz+h/2)); x+=step
    z=cz-h/2
    while z<=cz+h/2: ln((cx-w/2,y,z),(cx+w/2,y,z)); z+=step
    c.materials.append(m or IRON); link(bpy.data.objects.new("g",c))

# ---------- front ----------
D2,DH=.74,2.3; exec("def wallpiece(x0,x1,z0,z1): box((x0+x1)/2,.15,(z0+z1)/2,x1-x0,.3,z1-z0,WALL,0)")
wallpiece(-9,-D2,0,DH); wallpiece(D2,9,0,DH); wallpiece(-9,9,DH,8)
for s in(-1,1): box(s*(D2+.13),-.03,DH/2,.27,.5,DH,POST,.018)
BZ=2.62; box(0,-.14,BZ,2.62,.56,.58,BEAM,.022); box(0,-.1,BZ+.32,2.8,.66,.05,STEP,.012); box(0,-.02,DH-.04,1.5,.3,.09,BROWN,.006)
# painted name, laid straight on the beam
me=bpy.data.meshes.new("nm"); hw,hh=1.18,1.24*680/3000; me.from_pydata([(-hw,-.4212,BZ-hh+.012),(hw,-.4212,BZ-hh+.012),(hw,-.4212,BZ+hh+.012),(-hw,-.4212,BZ+hh+.012)],[],[(0,1,2,3)]); l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",[0,0,1,0,1,1,0,1])
m,t,b,out=mat("paint"); ti=nd(t,"ShaderNodeTexImage",image=bpy.data.images.load(ROOT+"name.png")); t.links.new(ti.outputs[0],b.inputs["Base Color"]); t.links.new(ti.outputs[1],b.inputs["Alpha"]); b.inputs["Roughness"].default_value=.6; me.materials.append(m); link(bpy.data.objects.new("nm",me))
box(0,-.42,.05,2.3,.62,.1,STEP,.02); box(0,-.25,.12,1.9,.4,.08,STEP,.02)
# room: deep, narrow, and full
box(0,4.2,1.4,3,.1,3,INSIDE,0); box(0,2.2,2.5,3,4.2,.1,INSIDE,0); box(0,2,.13,3,4,.06,simple("mat","#5d3430",.9,14),0)
for s in(-1,1): box(s*1.45,2.2,1.4,.1,4.2,3,INSIDE,0)
for k in range(8):
    z=.18+k*.3; box(0,4.0,z,2.8,.3,.025,BROWN,.004); upright(-1.35,1.35,3.93,z+.014,.26)
for s in(-1,1):
    for k in range(8):
        z=.18+k*.3; box(s*1.28,2.3,z,.26,3.2,.025,BROWN,.004); y=.75
        while y<3.8:
            if R.random()<.12: stack(s*1.24,y+.1,z+.014,z+.2,.2,.15,0,math.pi/2); y+=.22; continue
            w=R.uniform(.018,.045);h=R.uniform(.17,.25); M=Matrix.Translation((s*1.25,y,z+.014+h/2))@Matrix.Rotation(-s*math.pi/2,4,"Z")@Matrix.Rotation(math.pi/2,4,"Y")@Matrix.Diagonal((h,.16,w,1)); book(M); y+=w+.002
for x,y,h,le in((-.62,.42,1.55,.012),(-.66,.72,2.05,0),(-.4,.98,1.35,.02),(-.7,1.15,2.2,0),(.62,.45,1.9,-.01),(.4,.75,1.05,-.012),(.66,.85,2.15,0),(.45,1.25,1.7,0),(-.35,1.5,1.0,0),(-.62,.12,.62,0),(.64,.14,1.0,-.01),(-.75,1.6,2.1,0),(.75,1.7,2.2,0),(.3,2.1,1.2,0),(-.3,2.4,1.5,0),(0,3.2,1.6,0)): stack(x,y,.16,h,.24,.18,le,R.uniform(-.25,.25))
# notes and cuttings stuck round the doorway
for s in(-1,1):
    for i in range(20): 
        z=R.uniform(.7,2.15); w=R.uniform(.07,.13); box(s*(D2-.004),R.uniform(-.22,.2),z,.003,w,w*R.uniform(.8,1.5),R.choice([PAPERY,WHITEP,WHITEP]),0,(R.gauss(0,.07),0,0))
for x,z,w in((-.88,1.62,.13),(-.84,1.36,.12),(.9,1.75,.12)): box(x,-.284,z,w,.003,w*1.35,R.choice([PAPERY,WHITEP]),0,(0,R.gauss(0,.05),0))

# ---------- cabinets behind wire mesh ----------
def cabinet(cx,cz,w,h,rows,y=-.02,mix=0):
    d=.2; box(cx,y+.02,cz,w,.02,h,simple("cb","#6d4322",.9,9),0)
    for s in(-1,1): box(cx+s*w/2,y-d/2,cz,.05,d,h+.05,BROWN,.005); box(cx,y-d/2,cz+s*h/2,w+.05,d,.05,BROWN,.005)
    for k in range(1,rows): box(cx,y-d/2+.01,cz-h/2+k*h/rows,w,d-.03,.02,BROWN,.003)
    for k in range(rows):
        z=cz-h/2+k*h/rows+.03; H=h/rows-.05
        if (k+mix)%3==2: upright(cx-w/2+.04,cx+w/2-.04,y-.09,z-.015,min(H,.3)); continue
        x=cx-w/2+.05
        while x<cx+w/2-.12: bw=R.uniform(.13,.17); bh=min(bw*1.45,H*.95); faceout(x+bw/2,y-.1,z,bw,bh,.2); x+=bw+R.uniform(.015,.05)
    grid(cx,y-d-.004,cz,w,h,.036)
    L=bpy.data.lights.new("w","AREA"); L.energy=5; L.color=(1,.62,.3); L.size=w*.7; L.shape="RECTANGLE"; L.size_y=.05; o=link(bpy.data.objects.new("w",L)); o.location=(cx,y-d+.02,cz+h/2-.04); o.rotation_euler=(math.radians(25),0,0)
cabinet(-1.72,1.62,.92,1.36,4); cabinet(1.66,2.2,.86,.62,2,-.02,1); cabinet(1.66,1.46,.86,.6,2); box(1.13,-.02,1.92,.0,.0,.0,BROWN,0)
if not TALL: cabinet(-3.0,1.75,.8,1.1,3,-.02,1)
# air conditioner on its bracket, books left on top
if True:
    ax=-1.72; box(ax,-.2,2.72,.82,.5,.46,ACW,.02)
    for i in range(13): box(ax-.08,-.452,2.54+i*.029,.56,.01,.012,ACW,.003,(.5,0,0))
    box(ax+.29,-.452,2.72,.16,.01,.34,ACW,.004); 
    for s in(-1,1): tube([(ax+s*.3,0,2.3),(ax+s*.3,-.42,2.48)],.012,IRON); tube([(ax+s*.3,0,2.48),(ax+s*.3,-.45,2.48)],.012,IRON)
    stack(ax-.18,-.2,2.95,3.13,.27,.2,0,.2)
# round louvred vent, conduit and loose wires
v=lathe([(.27,0),(.33,0),(.34,.03),(.33,.06),(.27,.06)],.62,-.0,3.62,POST); v.rotation_euler=(math.pi/2,0,0)
for i in range(-4,5): box(.62,-.02,3.62+i*.06,2*math.sqrt(max(0,.27**2-(i*.06)**2)),.012,.05,POST,.003,(.6,0,0))
tube([(-1.35,-.02,2.98),(.2,-.04,3.02),(1.5,-.02,2.97),(2.6,-.02,3.05)],.018,GREEN)
for i in range(7): z=R.uniform(3.1,4.2); tube([(-3.5,-.03,z),(-1.2,-.05,z-R.uniform(.05,.3)),(.8,-.05,z-R.uniform(-.1,.25)),(3.5,-.03,z+R.uniform(-.2,.3))],.0035,IRON,1)

# ---------- gramophone, records ----------
sl=bpy.data.images.load(ROOT+"sleeves3.png"); SLV,t,b,_=mat("sleeve"); u=nd(t,"ShaderNodeUVMap",uv_map="uv"); ti=nd(t,"ShaderNodeTexImage",image=sl); t.links.new(u.outputs[0],ti.inputs[0]); t.links.new(ti.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.45
def sleeve(i,M,s=.31):
    cx,cy=i%4,i//4; me=bpy.data.meshes.new("sl"); h=s/2; me.from_pydata([(-h,-.002,-h),(h,-.002,-h),(h,-.002,h),(-h,-.002,h),(-h,.002,-h),(h,.002,-h),(h,.002,h),(-h,.002,h)],[],[(0,1,2,3),(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7),(4,5,1,0)])
    uv=[(cx/4,1-(cy+1)/2),((cx+1)/4,1-(cy+1)/2),((cx+1)/4,1-cy/2),(cx/4,1-cy/2)]; l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",np.array(uv+uv+[uv[0]]*4*0+[uv[2]]*16).ravel()); me.materials.append(SLV); o=link(bpy.data.objects.new("sl",me)); o.matrix_world=M
def disc(M,r=.15,lab="#b3261f"):
    for prof,mm in(([(.052,.0016),(r,.0012),(r+.001,0),(r,-.0012),(.052,-.0016)],VINYL),([(.0035,.0022),(.052,.0022),(.052,-.0022)],simple("lab",lab,.5))): o=lathe(prof,0,0,0,mm,72); o.matrix_world=M
def T(x,y,z,rx=0,ry=0,rz=0): return Matrix.Translation((x,y,z))@Euler((rx,ry,rz)).to_matrix().to_4x4()
def crate(x,y,z,rz,n=22,w=.42,dd=.36,h=.26):
    P=T(x,y,z,0,0,rz)
    def pb_(lx,ly,lz,a,b,c): o=box(0,0,0,a,b,c,BROWN,.003); o.matrix_world=P@Matrix.Translation((lx,ly,lz))
    for s in(-1,1):
        for k in range(3): pb_(0,s*dd/2,.045+k*.09,w,.012,.07); pb_(s*w/2,0,.045+k*.09,.012,dd,.07)
    pb_(0,0,.01,w,dd,.012)
    for i in range(n): sleeve(R.randrange(8),P@T(R.gauss(0,.008),-dd/2+.03+i*(dd-.06)/n,.17,-.13+R.gauss(0,.02),0,R.gauss(0,.01)))
gx,gy=(-1.24,-.82) if TALL else (-1.42,-.85)
# stool, box, turntable, horn
for q in range(4): a=q*math.pi/2+.78; tube([(gx+.17*math.cos(a),gy+.17*math.sin(a),.44),(gx+.21*math.cos(a),gy+.21*math.sin(a),0)],.016,BROWN)
box(gx,gy,.46,.46,.44,.04,BROWN,.008); box(gx,gy,.56,.38,.36,.15,m_wood("rose","#40150c","#8a3a1c"),.012); box(gx,gy,.645,.41,.39,.022,BROWN,.008); box(gx,gy,.487,.41,.39,.022,BROWN,.008)
disc(T(gx-.02,gy-.03,.672),.135); lathe([(0,.012),(.14,.012),(.142,0)],gx-.02,gy-.03,.656,BRASS)
arm=[(gx+.1,gy+.15,.67),(gx+.1,gy+.17,.86),(gx+.06,gy+.18,1.0),(gx-.0,gy+.12,1.06),(gx-.07,gy+.0,1.07)]
tube(arm,.017,GOLD,4); tube([(gx+.1,gy+.15,.78),(gx+.1,gy+.02,.74),(gx+.04,gy-.05,.69)],.009,CHROME,3)
H=[];n=44
for i in range(18): f=i/17; H.append((.017+.05*f+.24*f**3.6,f*.46))
V=[];F=[]
for i,(r,h) in enumerate(H):
    for k in range(n*2): a=k/(n*2)*math.tau; q=r*(1+.055*(i/17)**2*abs(math.sin(a*5.5))); V.append((q*math.cos(a),q*math.sin(a),h))
for i in range(17):
    for k in range(n*2): a=i*n*2+k; b_=i*n*2+(k+1)%(n*2); F.append((a,b_,b_+n*2,a+n*2))
me=bpy.data.meshes.new("horn"); me.from_pydata(V,[],F); me.shade_smooth(); me.materials.append(GOLD); o=link(bpy.data.objects.new("horn",me)); d=Vector((-.12,-.8,.52)).normalized(); o.matrix_world=Matrix.Translation(arm[-1])@d.to_track_quat("Z","Y").to_matrix().to_4x4()
tube([(gx+.2,gy-.05,.56),(gx+.27,gy-.05,.56),(gx+.27,gy-.05,.5),(gx+.31,gy-.05,.5)],.006,CHROME)
crate(gx-.52,gy-.12,0,.12); crate(gx-.5,gy-.1,.29,-.08,16)
REC=((0,-.86,"#e0a030"),(6,-.47,"#b3261f"),(3,-.08,"#1f6f6a")) if TALL else ((0,-1.61,"#e0a030"),(6,-1.255,"#b3261f"),(3,-.9,"#1f6f6a"))   # the featured three, each with its record half out
for k,(i,x,lab) in enumerate(REC): z=.162; y=-1.12 if TALL else -1.2; q=(.05,-.03,-.06)[k]; sleeve(i,T(x,y,z,-.24,0,q),.325); disc(T(x+.02,y+.035,z+.085,math.pi/2-.24,0,q),.152,lab)

# ---------- the roadster ----------
def cycle(X,Y,rz,lean):
    par=link(bpy.data.objects.new("cyc",None)); par.location=(X,Y,0); par.rotation_euler=(lean,0,rz); st=set(S.objects)
    R_=.345; A=(-.56,0,R_); B=(.56,0,R_); BB=(-.1,0,.29); SEAT=(-.24,0,.78); HT=(.36,0,.86); HB=(.395,0,.66)
    for c in(A,B):
        for r,th,mm in((R_-.012,.017,RUB),(R_-.035,.011,CHROME)): tube([(c[0]+r*math.cos(k/32*math.tau),0,c[2]+r*math.sin(k/32*math.tau)) for k in range(32)],th,mm,3,True)
        for k in range(32): a=k/32*math.tau; q=a+(.5 if k%2 else -.5); tube([(c[0]+.02*math.cos(q),(-.028 if k%4<2 else .028),c[2]+.02*math.sin(q)),(c[0]+(R_-.035)*math.cos(a),0,c[2]+(R_-.035)*math.sin(a))],.0012,CHROME,0)
        tube([(c[0],-.045,c[2]),(c[0],.045,c[2])],.014,CHROME)
        a0,a1=((.1,2.9) if c is A else (.35,2.55)); tube([(c[0]+(R_+.022)*math.cos(a0+(a1-a0)*k/16),0,c[2]+(R_+.022)*math.sin(a0+(a1-a0)*k/16)) for k in range(17)],.017,BLACK,2)
    for p,q,r in((SEAT,HT,.0145),(BB,HB,.0155),(BB,SEAT,.0145),(HB,HT,.018),(SEAT,(-.25,0,.86),.012)): tube([p,q],r,BLACK,3)
    for s in(-1,1): 
        tube([(BB[0],s*.03,BB[2]),(A[0],s*.055,A[2])],.009,BLACK); tube([(SEAT[0],s*.012,SEAT[2]-.02),(A[0],s*.055,A[2])],.0075,BLACK); tube([(HB[0]+.005,s*.05,HB[2]-.03),(.47,s*.05,.5),(B[0],s*.05,B[2])],.009,BLACK)
        tube([(-.28,s*.07,.77),(-.8,s*.07,.775),(-.8,0,.775)],.006,CHROME); tube([(-.72,s*.07,.775),(A[0],s*.06,A[2])],.005,CHROME)
        # bars sweep back to the rider
        tube([(.345,0,.93),(.36,s*.12,.95),(.33,s*.24,.955),(.2,s*.27,.94)],.0105,CHROME,3); tube([(.26,s*.262,.947),(.15,s*.275,.932)],.0165,LEATHER,3); tube([(.33,s*.2,.93),(.22,s*.25,.915),(.17,s*.26,.905)],.005,CHROME)
        a=BB; tube([(a[0],s*.05,a[2]),(a[0]+s*.12,s*.06,a[2]-s*.11)],.009,CHROME); box(a[0]+s*.12,s*.11,a[2]-s*.11,.09,.08,.022,RUB,.005)
    for y in(-.05,0,.05): tube([(-.3,y,.778),(-.8,y,.778)],.005,CHROME)
    tube([HT,(.345,0,.93)],.012,CHROME); box(-.33,-.046,.315,.56,.03,.12,BLACK,.014)     # chain case
    lathe([(.0,.0),(.03,.002),(.05,.02),(.052,.045),(0,.05)],0,0,0,CHROME,24).matrix_world=T(.45,0,.9,0,math.pi/2,0)  # lamp
    me=bpy.data.meshes.new("sad"); V=[(-.17,-.11,0),(-.17,.11,0),(-.05,.1,.005),(.06,.035,0),(.16,.022,-.01),(.16,-.022,-.01),(.06,-.035,0),(-.05,-.1,.005)]; V+=[(x,y*1.02,z-.05) for x,y,z in V]; F=[tuple(range(8))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]; me.from_pydata(V,[],F); me.materials.append(LEATHER); me.shade_smooth(); o=link(bpy.data.objects.new("sad",me)); o.location=(-.25,0,.93); k=o.modifiers.new("s","SUBSURF"); k.render_levels=k.levels=3
    for s in(-1,1): tube([(-.36+.012*math.cos(i*.9),s*.06+.012*math.sin(i*.9),.86+i*.0022) for i in range(22)],.003,CHROME,1)
    tube([(-.12,-.03,.27),(-.14,-.16,.02)],.008,BLACK)      # stand
    # books strapped on the carrier, a cane basket of flowers at the front
    z=.785
    for i in range(6): h=R.uniform(.025,.045); book(Matrix.Translation((-.57,0,z+h/2))@Matrix.Rotation(R.gauss(0,.08),4,"Z")@Matrix.Diagonal((.25,.18,h,1))); z+=h
    for x in(-.63,-.5): tube([(x,-.1,.78),(x,-.095,z+.003),(x,.095,z+.003),(x,.1,.78)],.004,LEATHER)
    def bk_(f): return .1+.035*f
    for j in range(9): f=j/8; tube([(.6+bk_(f)*math.cos(k/14*math.tau),bk_(f)*1.15*math.sin(k/14*math.tau),.72+.2*f) for k in range(14)],.005,CANE,1,True)
    for k in range(22): a=k/22*math.tau; tube([(.6+bk_(0)*math.cos(a),bk_(0)*1.15*math.sin(a),.72),(.6+bk_(1)*math.cos(a+.25),bk_(1)*1.15*math.sin(a+.25),.92)],.004,CANE,1)
    for o in set(S.objects)-st:
        if o.parent is None: M=o.matrix_world.copy() if o.matrix_world!=Matrix() else o.matrix_basis.copy(); o.parent=par
    bpy.context.view_layer.update(); return par
exec(cut("# ---------- lamps ----------","lamp(0,1.3"))
CX,CY=(1.5,-.95) if TALL else (2.05,-.72)
CP=cycle(CX,CY,.16 if not TALL else .5,-.09)
CPm=CP.matrix_world.copy()
FP=[]
exec(cut("def swag(","\nif not TALL: swag"))
lamp(-1.12,-.46,2.02,1.0,16,2.28,False); lamp(1.2,-.42,1.86,.9,14,2.5,False); lamp(0,1.1,2.1,.9,16,2.45); 
if not TALL: lamp(-3.0,-.5,2.62,1.0,12,3.0); lamp(3.1,-.45,2.45,1.05,16,2.9)
swag([(-3.6,-.5,4.0),(-1.6,-.6,3.78),(.4,-.55,4.0),(2.2,-.6,3.7),(3.8,-.5,3.95)],.2,13); swag([(-3.6,-.35,3.35),(-1.0,-.4,3.5),(1.3,-.4,3.3),(3.8,-.35,3.55)],.16,15)
L=bpy.data.lights.new("t","AREA"); L.energy=34; L.color=(.86,.94,1); L.shape="RECTANGLE"; L.size=1.1; L.size_y=.05; o=link(bpy.data.objects.new("t",L)); o.location=(0,2.6,2.4)

# ---------- creepers: money plant, thin and trailing ----------
fol=Foliage(); GS=["#335a24","#46752c","#5f8f33","#264a1e","#86a63e","#b3bd55"]
def lf(p,s,g=None): fol.add(HEART if R.random()<.75 else OVAL,orient(p,(R.gauss(0,.55),-1,R.gauss(.45,.45)),(R.gauss(0,.6),0,-1),s),lerpc(R.choice(g or GS),R.choice(g or GS),R.random()))
def trail(x,y,z,L,s=.085,dx=0,gap=.055):
    pts=[];d=dx
    for i in range(int(L/gap)):
        pts.append((x,y,z)); f=1-.45*i*gap/L; side=1 if i%2 else -1; lf((x+side*.03+R.gauss(0,.015),y-.02-R.random()*.04,z),s*f*R.uniform(.75,1.25))
        if R.random()<.55: lf((x-side*.035,y-.03,z-.02),s*f*R.uniform(.6,1))
        d=d*.93+R.gauss(0,.007); x+=d; y+=R.gauss(0,.006); y=min(y,-.05); z-=gap*R.uniform(.7,1.05)
    if len(pts)>3: tube(pts,.0032,STEM,1)
def bushy(x0,x1,z0,z1,n,s=.09,y=-.1):
    for _ in range(n): cx=R.uniform(x0,x1); lf((cx,y-R.random()*.28,R.uniform(z0,z1)),s*R.uniform(.7,1.35))
for _ in range(95): x=R.uniform(-3.9,-1.9)if R.random()<.6 else R.uniform(-2.3,-1.35); trail(x,-.1-R.random()*.35,R.uniform(3.1,4.5),R.uniform(.5,1.6 if x>-2.3 else 2.6),.085)
for _ in range(70): trail(R.uniform(1.5,3.9),-.08-R.random()*.3,R.uniform(3.2,4.6),R.uniform(.5,1.2)if R.random()<.6 else R.uniform(1,2.2),.08)
for _ in range(70): trail(R.uniform(-1.4,1.5),-.08-R.random()*.2,R.uniform(3.6,4.7),R.uniform(.3,.95),.075,R.gauss(0,.012))
for _ in range(26): trail(R.uniform(-1.35,1.35),-.44,2.99,R.uniform(.08,.28),.065,R.gauss(0,.02),.04)       # spilling over the beam
for _ in range(9): trail(R.choice([-1,1])*R.uniform(1.18,1.32),-.45,2.98,R.uniform(.5,1.1),.07,0,.045)
bushy(-1.3,1.35,2.97,3.12,420,.075,-.18); bushy(-3.9,3.9,3.9,4.7,2900,.095,-.08); bushy(-3.9,-2.2,2.9,4.2,900); bushy(2.4,3.9,3.2,4.3,700)
if TALL: bushy(-2.2,2.2,4.4,6.0,3600,.1,-.1); [trail(R.uniform(-2,2),-.2,R.uniform(4.4,5.6),R.uniform(.5,1.3),.09) for _ in range(60)]
# bougainvillea, only a few sprays of it
exec(cut("bo=Foliage()","for i in range(34)").replace("if TALL: p=(p[0]*.42,p[1],p[2]+.55)","pass"))
for i in range(15): branch((R.uniform(1.4,3.3),-.3,R.uniform(3.7,4.5)),(R.uniform(-1,.4),-.4,.25),R.uniform(.5,1.2),1.3)
for i in range(7): branch((R.uniform(-1.6,-.4),-.3,R.uniform(4.0,4.6)),(R.uniform(-.6,1),-.4,.2),R.uniform(.4,.9),1.2)
for i in range(130): x=R.gauss(1.3,1.5);y=-.75-abs(R.gauss(0,.9)); bo.add(BRACT,orient((x,y,.012),(R.gauss(0,.25),R.gauss(0,.25),1),(R.gauss(0,1),R.gauss(0,1),0),R.uniform(.035,.05)),lerpc(R.choice(PK),"#ffb0cf",R.random()*.4))
for i in range(90): x=R.uniform(-3.4,3.4);y=-.8-abs(R.gauss(0,1)); fol.add(HEART,orient((x,y,.012),(R.gauss(0,.3),R.gauss(0,.3),1),(R.gauss(0,1),R.gauss(0,1),0),R.uniform(.04,.07)),lerpc("#8a8a35","#b8862f",R.random()))
# flowers in the basket, in world space
bpy.context.view_layer.update(); bw=CP.matrix_world@Vector((.6,0,.95))
for i in range(46): bloom(bw+Vector((R.gauss(0,.075),R.gauss(0,.075),R.uniform(0,.14))),R.uniform(.04,.055))
for i in range(40): lf(tuple(bw+Vector((R.gauss(0,.09),R.gauss(0,.09),R.uniform(-.03,.1)))),.07)
fol.make(LEAF); bo.make(PETAL); bl.make(LEAF)

# ---------- plants on the ground ----------
exec(cut("pl=Foliage()","fl=Foliage()").replace('simple("blue","#1f4a5c",.3,12)','TERRA'))
def fing():
    o=[(0,0),(.1,-.05)]
    for i in range(7):
        y=.02+i*.135; w=.6*math.sin(math.pi*(.3+i*.095)); o+=[(w*.3,y+.004),(w*.75,y+.03),(w,y+.075),(w*.7,y+.092),(.085,y+.1),(.08,y+.125)]
    return o+[(.12,1.02),(0,1.2)]
PHI=leafgeo(fing(),.38,.16)
def selloum(x,y,h,n,k,front=1):
    for i in range(n):
        a=math.pi+math.pi*(i+.5)/n*1.0+R.gauss(0,.35) if R.random()<.8 else R.random()*6.28; el=R.uniform(.25,1.15); L=k*R.uniform(.6,1.05); out=Vector((math.cos(a),math.sin(a)*.75,0)); p=Vector((x,y,h))+out*L*math.cos(el)*.8+Vector((0,0,L*math.sin(el))); p.y=min(p.y,-.35); stalk((x,y,h),p,.1*k,.007); s=k*R.uniform(.34,.5); nr=(Vector((0,0,1))*.8+out*.35+Vector((0,-.7,0))).normalized(); pl.add(PHI,orient(p,nr,out*.9+Vector((0,-.15,-.55)),s),lerpc("#1d4f2a","#4c8a3e",R.random()))
fl=Foliage()
def poin(x,y,k=1):
    pot(x,y,.1*k,.17*k,simple("bp","#1f1b19",.6))
    for f in range(6):
        c=Vector((x+R.gauss(0,.085)*k,y+R.gauss(0,.06)*k,(.3+R.random()*.17)*k)); stalk((x,y,.15*k),c,.01,.003)
        for i in range(8): a=i/8*6.28+f; d=Vector((math.cos(a),math.sin(a)-.15,.12)); fl.add(OVAL,orient(c,Vector((0,-.75,.8))-d*.2,d,.1*k*R.uniform(.8,1.1)),lerpc("#b0121c","#e0382f",R.random()))
        for i in range(5): a=R.random()*6.28; d=Vector((math.cos(a),math.sin(a),-.25)); pl.add(OVAL,orient(c-Vector((0,0,.03)),(0,-.6,.8),d,.12*k),lerpc("#234f28","#4a7a38",R.random()))
CREAM=simple("cream","#cbb68c",.75,10,.2)
if TALL:
    pot(-1.62,-1.25,.2,.3); selloum(-1.62,-1.25,.3,18,.6); poin(.92,-.98); poin(1.12,-1.25,.95); poin(.82,-1.32,.85); poin(*((-1.22,-1.3,.8) if TALL else (-.6,-1.24,.78)))
else:
    pot(-2.75,-.9,.26,.36); selloum(-2.75,-.9,.36,24,1.05); pot(-3.3,-1.3,.2,.3); selloum(-3.3,-1.3,.3,14,.8)
    poin(1.0,-.86); poin(1.2,-1.12,.95); poin(.86,-1.2,.85); poin(-.53,-1.17,.74)
    pot(3.15,-1.15,.28,.5,CREAM); areca(3.15,-1.15,.28,.5,22,1.35); pot(3.6,-.7,.2,.3); selloum(3.6,-.7,.3,12,.85)
pl.make(BIG); fl.make(PETAL)

# ---------- ground ----------
def m_pav():
    m,t,b,_=mat("pave"); g=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; wv=nd(t,"ShaderNodeVectorMath",operation="ADD"); nn=noise(t,g,1.3,2); sc=nd(t,"ShaderNodeVectorMath",operation="SCALE"); sc.inputs["Scale"].default_value=.05; t.links.new(nn.outputs[1],sc.inputs[0]); t.links.new(g,wv.inputs[0]); t.links.new(sc.outputs[0],wv.inputs[1])
    br=nd(t,"ShaderNodeTexBrick"); t.links.new(wv.outputs[0],br.inputs[0]); br.inputs["Scale"].default_value=1; br.inputs["Brick Width"].default_value=.24; br.inputs["Row Height"].default_value=.125; br.inputs["Mortar Size"].default_value=.006; br.inputs["Mortar Smooth"].default_value=.5; br.inputs["Color1"].default_value=hexc("#6d655b"); br.inputs["Color2"].default_value=hexc("#918573"); br.inputs["Mortar"].default_value=hexc("#2b251f")
    n=noise(t,g,5,9,.68); r=ramp(t,[(.32,"#7a6a56"),(.68,"#ffffff")]); t.links.new(n.outputs[0],r.inputs[0]); t.links.new(mixc(t,.75,br.outputs[0],r.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); rr=ramp(t,[(.35,(.3,.3,.3,1)),(.6,(.8,.8,.8,1))]); t.links.new(n.outputs[0],rr.inputs[0]); t.links.new(rr.outputs[0],b.inputs["Roughness"])
    q=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(n.outputs[0],q.inputs[0]); q.inputs[1].default_value=.35; iv=nd(t,"ShaderNodeMath",operation="SUBTRACT"); iv.inputs[0].default_value=1; t.links.new(br.outputs[1],iv.inputs[1]); t.links.new(iv.outputs[0],q.inputs[2]); bump(t,b,q.outputs[0],.7,.018); return m
box(0,-5,-.05,20,10,.1,m_pav(),0)

# ---------- late sun through a neem tree, tungsten coming on ----------
sun=bpy.data.lights.new("s","SUN"); sun.energy=float(__import__("os").environ.get("SUN","3.6")); sun.color=(1,.72,.42); sun.angle=math.radians(1.1); o=link(bpy.data.objects.new("s",sun)); D=Vector((-.6,.72,-.52)).normalized(); o.rotation_euler=D.to_track_quat("-Z","Y").to_euler()
gob=Foliage()
for i in range(4200):
    if i%14==0: cc=Vector((R.uniform(-3.8,3.8),0,R.uniform(.2,5.0)))
    q=cc+Vector((R.gauss(0,.24),0,R.gauss(0,.2)))-D*R.uniform(5.5,7.5); gob.add(OVAL,orient(q,(R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)),(R.gauss(0,1),R.gauss(0,1),-1),R.uniform(.12,.22)),(.1,.2,.05,1))
gob.make(LEAF,False)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background"); bg.inputs[0].default_value=(.40,.50,.58,1); bg.inputs[1].default_value=.42
cam=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cam)); S.camera=co
def aim(p,q,lens): co.location=p; co.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cam.lens=lens; cam.sensor_width=36; cam.sensor_fit="HORIZONTAL"
if TALL: aim((-.55,-8.6,1.6),(.06,0,2.3),86)
else: aim((-1.0,-8.6,1.55),(.12,0,1.82),45.5*.88); cam.shift_y=-.05/1.6   # pulled back, road in view
exec(src[src.index('S.render.engine="CYCLES"'):].replace('"AgX - Medium High Contrast"','"AgX - High Contrast"').replace("exposure=.35","exposure=.40").replace("near+6","near+7").replace("near=2.0 if \"door\" in VIEW else 8.2","near=6.6").replace("S.render.filepath=OUT\n","S.render.filepath=OUT\nB=__import__(\"os\").environ.get(\"PATCH\")\nif B: S.render.use_border=True; S.render.border_min_x,S.render.border_max_y,S.render.border_max_x,S.render.border_min_y=[float(q) if k%2==0 else 1-float(q) for k,q in enumerate(B.split(\",\"))]\n"))
