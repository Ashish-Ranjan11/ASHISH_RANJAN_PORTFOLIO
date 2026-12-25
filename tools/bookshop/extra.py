import sys; what=sys.argv[1]; sys.argv=["shop.py","/tmp/x.png","100","100","1","wide"]
exec(open("./shop.py").read().split("# ---------- building")[0])
S.render.engine="CYCLES"; c=S.cycles; c.samples=64; c.use_denoising=True; S.view_settings.view_transform="AgX"; S.view_settings.look="AgX - Medium High Contrast"
cam=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cam)); S.camera=co; co.location=(0,-10,0); co.rotation_euler=(math.pi/2,0,0); cam.type="ORTHO"; cam.sensor_fit="HORIZONTAL"
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background"); bg.inputs[0].default_value=(1,.9,.78,1); bg.inputs[1].default_value=.5
def area(p,q,e,col,s): L=bpy.data.lights.new("a","AREA"); L.energy=e; L.color=col; L.size=s; o=link(bpy.data.objects.new("a",L)); o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat("-Z","Y").to_euler()
if what=="wall":
    box(0,.1,3,12,.1,8,WALL,0); co.location=(0,-10,3.2); cam.ortho_scale=4.6
    s=bpy.data.lights.new("s","SUN"); s.energy=3; s.angle=.02; s.color=(1,.84,.6); o=link(bpy.data.objects.new("s",s)); D=Vector((.75,.35,-.45)).normalized(); o.rotation_euler=D.to_track_quat("-Z","Y").to_euler()
    S.render.resolution_x=1600; S.render.resolution_y=1000; S.view_settings.exposure=.5; S.render.filepath="out/wall.png"; bpy.ops.render.render(write_still=True)
else:
    def leather(name,a,b_,sc=1):
        m,t,b,_=mat(name); p=nd(t,"ShaderNodeNewGeometry").outputs["Position"]; v=nd(t,"ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=75*sc; t.links.new(p,v.inputs["Vector"]); n=noise(t,p,2.2,8,.6,.5); n2=noise(t,p,160,3)
        r=ramp(t,[(.3,a),(.7,b_)]); t.links.new(n.outputs[0],r.inputs[0]); k=ramp(t,[(0,(.5,.5,.5,1)),(.35,(1,1,1,1))]); t.links.new(v.outputs[0],k.inputs[0]); t.links.new(mixc(t,.55,r.outputs[0],k.outputs[0],"MULTIPLY"),b.inputs["Base Color"])
        rr=ramp(t,[(.3,(.32,.32,.32,1)),(.7,(.55,.55,.55,1))]); t.links.new(n.outputs[0],rr.inputs[0]); t.links.new(rr.outputs[0],b.inputs["Roughness"]); iv=nd(t,"ShaderNodeMath",operation="MULTIPLY_ADD"); t.links.new(v.outputs[0],iv.inputs[0]); iv.inputs[1].default_value=1; t.links.new(n2.outputs[0],iv.inputs[2]); bump(t,b,iv.outputs[0],.35,.006); return m
    COG=leather("cog","#6b2f14","#a85a2a"); THR=simple("thr","#e8c88e",.7)
    def slab(w,h,r,d,y,m,notch=0):
        import bmesh; pts=[]
        for cx,cz,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
            for k in range(13): a=math.radians(a0+k*7.5); pts.append((cx+r*math.cos(a),cz+r*math.sin(a)))
            if a0==0 and notch: pts+=[(notch*math.cos(math.radians(q))*1.0,h/2-notch*.42*math.sin(math.radians(q))) for q in range(0,181,8)]
        me=bpy.data.meshes.new("s"); bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,0,z)) for x,z in pts]); e=bmesh.ops.extrude_face_region(bm,geom=[f]); [setattr(q.co,"y",d) for q in e["geom"] if isinstance(q,bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); me.materials.append(m); o=link(bpy.data.objects.new("s",me)); o.location=(0,y,0); b=o.modifiers.new("b","BEVEL"); b.width=.035; b.segments=5; b.limit_method="ANGLE"; b.angle_limit=.9
        ins=[(x*(1-.085*2/w*.9),z*(1-.085*2/h*.9)) for x,z in pts]; return ins
    def stitch(ins,y):
        P=[Vector((x,0,z)) for x,z in ins]+[Vector((ins[0][0],0,ins[0][1]))]; acc=0; L=.052; gap=.03; on=True; cur=[]
        dense=[a.lerp(b,k/40) for a,b in zip(P,P[1:]) for k in range(40)]
        last=dense[0]; run=0; seg=[last]
        for q in dense[1:]:
            run+=(q-last).length; last=q
            if on: seg.append(q)
            if run>(L if on else gap):
                if on and len(seg)>1: a,b=seg[0],seg[-1]; m_=(a+b)/2; tube([(a.x,y+.012,a.z),(a.lerp(m_,.4).x,y-.008,a.lerp(m_,.4).z),(b.lerp(m_,.4).x,y-.008,b.lerp(m_,.4).z),(b.x,y+.012,b.z)],.0085,THR,2)
                on=not on; run=0; seg=[q]
    S.render.film_transparent=True; cam.ortho_scale=4.3; area((-2.6,-3.2,2.8),(0,0,0),230,(1,.86,.66),1.1); area((2.8,-2.2,-.5),(0,0,0),40,(1,.6,.35),1)
    if what=="pocket": ins=slab(4.12,1.72,.3,.12,0,COG,.42); stitch(ins,0); S.render.resolution_x=1000; S.render.resolution_y=440
    else: ins=slab(4.0,2.5,.34,.12,0,COG); stitch(ins,0); S.render.resolution_x=1000; S.render.resolution_y=620
    S.render.image_settings.color_mode="RGBA"; S.render.filepath=f"out/{what}.png"; bpy.ops.render.render(write_still=True)
