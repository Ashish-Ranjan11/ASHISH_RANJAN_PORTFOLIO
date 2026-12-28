"""The wall in the experience section: linen-covered boards in morning light, and the pins that go in it.
usage: python wall.py <out> <w> <h> <samples> <wall|tall|pin>"""
import sys
src=open(__file__.rsplit("/",1)[0]+"/shop.py").read()
exec(src.split("# ---------- building")[0])
KIND=sys.argv[5]; R=random.Random(7)
S.render.engine="CYCLES"; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.render.resolution_x,S.render.resolution_y=RX,RY; S.render.filepath=OUT; S.render.image_settings.file_format="PNG"
S.view_settings.view_transform="Standard"
W=bpy.data.worlds.new("w"); S.world=W; W.use_nodes=True; bg=W.node_tree.nodes["Background"]; bg.inputs[0].default_value=hexc("#fff8ea")
cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); link(cam); S.camera=cam; cam.data.type="ORTHO"
def lamp(kind,loc,to,e,size,col):
    d=bpy.data.lights.new("l",kind); d.energy=e; d.color=hexc(col)[:3]
    if kind=="SUN": d.angle=size
    else: d.size=size
    o=link(bpy.data.objects.new("l",d)); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
def rbox(x,y,z,w,d,h,m,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=4; bpy.ops.object.shade_smooth(); return o
if KIND!="pin":
    bg.inputs[1].default_value=1.08
    m,t,b,_=mat("linen"); p=nd(t,"ShaderNodeNewGeometry").outputs["Position"]
    big=noise(t,p,.5,6,.6); r=ramp(t,[(.3,"#e9dabb"),(.55,"#f0e4ca"),(.75,"#f5ebd6")]); t.links.new(big.outputs[0],r.inputs[0])
    # the weave: two sets of threads of uneven weight
    hs=[]
    for ax in("X","Z"):
        w=nd(t,"ShaderNodeTexWave",bands_direction=ax); w.inputs["Scale"].default_value=17; w.inputs["Distortion"].default_value=1.6; w.inputs["Detail"].default_value=3; w.inputs["Detail Scale"].default_value=2.2; t.links.new(p,w.inputs["Vector"]); hs.append(w.outputs[1])
    a=nd(t,"ShaderNodeMath",operation="MULTIPLY"); t.links.new(hs[0],a.inputs[0]); t.links.new(hs[1],a.inputs[1])
    dk=ramp(t,[(0,"#d9c59c"),(.5,"#ffffff")]); t.links.new(a.outputs[0],dk.inputs[0]); t.links.new(mixc(t,.32,r.outputs[0],dk.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); b.inputs["Roughness"].default_value=.95; bump(t,b,a.outputs[0],.35,.02)
    BR=simple("brass","#c79a4a",.28,0,0,1)
    x0,z0=-9,-6
    rbox(0,.12,0,30,.05,60,simple("gap","#a88a5c"),.001)
    for i in range(6):
        for j in range(-2,4): rbox(x0+1.8+i*3.6,0,-3+j*6,3.585,.12,5.985,m,.035)
    for i in range(1,6):
        for z in np.arange(-15.2,15.3,.95):
            for s in(-.13,.13):
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.033,location=(x0+i*3.6+s,-.062,z),segments=20,ring_count=12); o=bpy.context.object; o.scale.y=.5; o.data.materials.append(BR); bpy.ops.object.shade_smooth()
    # a tall window off to the left, with a tree outside it
    F=simple("frame","#ffffff"); cx,cy=-9.5,-9.
    def bar(x,z,w,h): rbox(x,cy,z,w,.05,h,F,.001)
    # sun comes from the upper left; the frame sits between it and the wall
    D=Vector((.62,1,-.42)).normalized(); off=lambda X,Z:(X-D.x/D.y*9,Z-D.z/D.y*9)
    X0,Z0=off(1.2,.4)
    for k in(-5.4,-1.8,1.8,5.4): bar(X0+k,Z0,.26,14)
    for k in(-4.6,-1.1,2.4,4.7): bar(X0,Z0+k,11,.26)
    bar(X0-9.4,Z0,8,20); bar(X0+11.4,Z0,12,20); bar(X0,Z0+7.2,12,5); bar(X0,Z0-7.1,12,5)
    N1=bpy.data.meshes.new("leaf"); N1.from_pydata([(-.5,0,0),(-.15,0,.17),(.25,0,.13),(.55,0,0),(.25,0,-.13),(-.15,0,-.17)],[],[(0,1,2,3,4,5)]); N1.materials.append(F)
    for c in range(9):
        ax,az=X0+R.uniform(1,7),Z0+R.uniform(-1,5.4); an=R.uniform(2.6,3.9)
        for k in range(46):
            q=k/46; o=link(bpy.data.objects.new("lf",N1)); o.location=(ax+math.cos(an+q*.7)*q*4,cy-2.2+R.uniform(-.8,.8),az+math.sin(an+q*.7)*q*3-q*q*1.4+R.uniform(-.12,.12)); o.rotation_euler=(R.uniform(-.8,.8),R.uniform(0,6.3),R.uniform(-.8,.8)); s=R.uniform(.45,.85); o.scale=(s,s,s)
    lamp("SUN",(-D.x*20,-D.y*20,-D.z*20),(0,0,0),.95,.03,"#ffe0aa")
    cam.location=(0,-20,0); cam.rotation_euler=(math.pi/2,0,0); cam.data.ortho_scale=16.6 if KIND=="wall" else 23; cam.location.x=0 if KIND=="wall" else 2.1
    # only the sun is meant to see the window and the tree
    for o in S.objects:
        if o.type=="MESH" and o.location.y<-3: o.visible_camera=False; o.visible_diffuse=False; o.visible_glossy=False
else:
    S.render.film_transparent=True; S.render.image_settings.color_mode="RGBA"; bg.inputs[1].default_value=.8
    RED,t,b,_=mat("red"); b.inputs["Base Color"].default_value=hexc("#b4121f"); b.inputs["Roughness"].default_value=.16; b.inputs["Coat Weight"].default_value=.6
    ST=simple("steel","#cfc8bd",.2,0,0,1)
    prof=[(0,.02),(.30,.02),(.33,.05),(.33,.09),(.30,.12),(.17,.16),(.14,.24),(.14,.42),(.2,.52),(.27,.57),(.29,.62),(.27,.67),(.18,.70),(0,.71)]
    n=64; v=[(r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),z) for r,z in prof for k in range(n)]; f=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(len(prof)-1) for k in range(n)]
    me=bpy.data.meshes.new("pin"); me.from_pydata(v,[],f); me.materials.append(RED); me.shade_smooth(); o=link(bpy.data.objects.new("pin",me)); o.rotation_euler=(math.radians(-16),math.radians(14),0); s=o.modifiers.new("s","SUBSURF"); s.levels=s.render_levels=2
    bpy.ops.mesh.primitive_plane_add(size=6); g=bpy.context.object; g.is_shadow_catcher=True
    lamp("AREA",(-3,2.6,5),(0,0,.2),260,.7,"#fff2dc"); lamp("AREA",(3,-3,4),(0,0,.2),40,2,"#ffd9b0")
    cam.location=(.12,-.12,8); cam.data.ortho_scale=1.7
bpy.ops.render.render(write_still=True)
