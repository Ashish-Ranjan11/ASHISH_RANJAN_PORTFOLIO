import sys; what=sys.argv[1]; sys.argv=["shop.py","/tmp/x.png","100","100","1","wide"]
src=open("./shop.py").read()
exec(src.split("# ---------- building")[0]); exec(src[src.index("GOLD,t,b,_=mat"):src.index("CARVE=")])
S.render.engine="CYCLES"; c=S.cycles; c.samples=40; c.use_denoising=True; S.view_settings.view_transform="AgX"; S.view_settings.look="AgX - Medium High Contrast"
cam=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cam)); S.camera=co; cam.sensor_fit="HORIZONTAL"
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background"); bg.inputs[0].default_value=(1,.95,.9,1); bg.inputs[1].default_value=.35
def aim(p,q,lens): co.location=p; co.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cam.lens=lens
def area(p,q,e,col,s): L=bpy.data.lights.new("a","AREA"); L.energy=e; L.color=col; L.size=s; o=link(bpy.data.objects.new("a",L)); o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler()
G=simple("g","#8d8d8d",.4); D=simple("d","#2a2a2a",.35); L_=simple("l","#dedede",.5); M=simple("m","#bdbdbd",.22,0,0,1)
def put(o,x,y,z,rx=0,ry=0,rz=0): o.matrix_world=Matrix.Translation((x,y,z))@Euler((rx,ry,rz)).to_matrix().to_4x4(); return o
if what=="desk":
    WD,t,b,_=mat("desk"); g=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; oi=nd(t,"ShaderNodeObjectInfo"); mp=nd(t,"ShaderNodeMapping"); mp.inputs["Scale"].default_value=(.55,9,1); t.links.new(g,mp.inputs[0]); cb=nd(t,"ShaderNodeCombineXYZ"); t.links.new(oi.outputs["Random"],cb.inputs[0]); sc=nd(t,"ShaderNodeVectorMath",operation="SCALE"); sc.inputs["Scale"].default_value=37; t.links.new(cb.outputs[0],sc.inputs[0]); t.links.new(sc.outputs[0],mp.inputs[1])
    n=noise(t,mp.outputs[0],1.6,10,.62,1.1); f=noise(t,mp.outputs[0],9,6,.7); r=ramp(t,[(.3,"#2b140a"),(.48,"#5b3018"),(.6,"#7d4826"),(.75,"#4a2512")]); t.links.new(n.outputs[0],r.inputs[0]); k=ramp(t,[(.3,"#6a5040"),(.6,"#ffffff")]); t.links.new(f.outputs[0],k.inputs[0]); t.links.new(mixc(t,.7,r.outputs[0],k.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.42; bump(t,b,f.outputs[0],.25,.006)
    for i in range(7): box(0,(i-3)*.9,-.05,9,.892,.1,WD,.01)
    box(0,0,-.13,9,7,.1,simple("gap","#0c0503"),0)
    pt=Foliage()
    for i in range(64):
        a=R.random()*6.28; r=R.uniform(1.0,1.75); x,y=r*math.cos(a)*1.42,r*math.sin(a)*1.02
        if (abs(x)<1.32 and abs(y)<.95) or (x>1.3 and y>.2 and x<2.3): continue
        pt.add(BRACT if R.random()<.7 else HEART,orient((x,y,.02+R.random()*.02),(R.gauss(0,.35),R.gauss(0,.35),1),(R.gauss(0,1),R.gauss(0,1),0),R.uniform(.09,.15)),lerpc("#c8145f","#ff9cc4",R.random()) if R.random()<.7 else lerpc("#3f7029","#9aa83f",R.random()))
    pt.make(PETAL)
    gx,gy=1.78,.62
    for q in(-1,1): tube([(gx+q*.21+.17*math.cos(a/16*math.tau),gy+.16*math.sin(a/16*math.tau),.04) for a in range(16)],.013,BRASS,3,True); tube([(gx+q*.38,gy,.05),(gx+q*.42,gy+.3,.05),(gx+q*.36,gy+.56,.04)],.011,BRASS,3)
    tube([(gx-.045,gy+.02,.05),(gx,gy+.07,.06),(gx+.045,gy+.02,.05)],.012,BRASS,3)
    co.location=(0,0,9); co.rotation_euler=(0,0,0); cam.type="ORTHO"; cam.ortho_scale=6.4; bg.inputs[1].default_value=.12; area((-2.4,2.0,2.6),(0,0,0),190,(1,.72,.42),.5); area((3,-2,3),(0,0,0),30,(1,.7,.45),1)
    S.render.resolution_x,S.render.resolution_y=1800,1125
else:
    S.render.resolution_x,S.render.resolution_y=700,860; box(0,3,0,20,.1,20,L_,0)
    area((-3,-3.5,4),(0,0,1),420,(1,1,1),.7); area((3,-1,2),(0,0,1),60,(1,1,1),1)
    if what=="mic":
        lathe([(0,-.9),(.42,-.9),(.44,-.84),(.36,-.8),(.06,-.76),(.045,-.7),(.045,.25),(0,.25)],0,0,0,M); aim((-.9,-5.2,.75),(0,0,.2),55)
        P=[(0,1.12),(.18,1.09),(.31,1.0),(.38,.84),(.4,.62),(.38,.42),(.3,.3),(.16,.25),(0,.25)]; o=lathe(P,0,0,0,M,64); o.scale=(1,.8,1)
        for i in range(9): x=-.3+i*.075; h=.37*math.sqrt(max(.05,1-(x/.42)**2)); box(x,-.33+abs(x)*.22,.67,.035,.07,h*2,D,.012)
        for z in(.42,.67,.92): tube([(.405*math.cos(a)*(1 if z==.67 else .95),.33*math.sin(a)*(1 if z==.67 else .95),z) for a in [k/40*math.tau for k in range(40)]],.022,M,3,True)
        for k in range(3): tube([(.75+.22*k+.0*q,-.2,.67+(.3+.16*k)*math.sin(q)) if False else (.55+(.12+.24*k)*math.cos(q)+.1,-.1,.67+(.3+.2*k)*math.sin(q)) for q in [(-.8+1.6*j/12) for j in range(13)]],.016,D,2)
    if what=="film":
        aim((-2.6,-5.4,1.4),(.25,0,.35),52); box(0,0,.1,1.0,.5,.78,G,.05); box(-.05,0,-.34,1.2,.62,.1,D,.03)
        for a in(-.5,.5): tube([(a,-.2,-.38),(a*1.5,-.35,-1.2)],.03,M); tube([(a,.2,-.38),(a*1.3,.35,-1.2)],.03,M)
        for x,z,r in((-.32,1.0,.46),(.48,.86,.36)):
            for y in(-.07,.07):
                o=lathe([(r*.9,-.012),(r,-.012),(r,.012),(r*.9,.012),(r*.9,-.012)],0,0,0,M,56); put(o,x,y,z,math.pi/2)
                for k in range(5): q=k/5*math.tau; tube([(x+.05*math.cos(q),y,z+.05*math.sin(q)),(x+r*.93*math.cos(q),y,z+r*.93*math.sin(q))],.022,M,2)
            put(lathe([(0,-.06),(r*.66,-.06),(r*.66,.06),(0,.06)],0,0,0,D,48),x,0,z,math.pi/2)
        put(lathe([(.0,0),(.15,0),(.15,.2),(.2,.22),(.2,.46),(.15,.46),(.13,.4),(0,.38)],0,0,0,M,40),.5,0,.2,0,math.pi/2)
        for k in range(-3,4): tube([(1.0,0,.2+k*.018),(2.2,0,.2+k*.17)],.008,D,1)
        put(lathe([(0,0),(.05,0),(.05,.05),(0,.05)],0,0,0,D),-.2,-.26,.15,math.pi/2)
    if what=="gavel":
        aim((-1.3,-4.9,1.9),(.2,0,.12),50); W=simple("gw","#6a6a6a",.35); lathe([(0,-.7),(.72,-.7),(.76,-.64),(.72,-.52),(.6,-.5),(0,-.5)],-.2,0,0,W)
        A=Matrix.Translation((-.12,0,-.1))@Euler((0,math.radians(66),math.radians(-24))).to_matrix().to_4x4()
        h=lathe([(0,-.52),(.24,-.52),(.27,-.48),(.27,-.38),(.22,-.34),(.24,-.3),(.2,-.24),(.2,.24),(.24,.3),(.22,.34),(.27,.38),(.27,.48),(.24,.52),(0,.52)],0,0,0,W); h.matrix_world=A
        h=lathe([(0,.1),(.05,.1),(.055,.5),(.075,.9),(.06,1.3),(.085,1.55),(.06,1.66),(0,1.68)],0,0,0,W); h.matrix_world=A@Euler((math.pi/2,0,0)).to_matrix().to_4x4()
S.render.filepath=f"out/{what}.png"; bpy.ops.render.render(write_still=True)
