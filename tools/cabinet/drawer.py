import bpy,math,sys,random
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def mat(n,c,r=.5,m=0): x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(*c,1); b.inputs["Roughness"].default_value=r; b.inputs["Metallic"].default_value=m; return x
def box(x,y,z,w,h,d,m,bev=.012,seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,h,d); bpy.ops.object.transform_apply(scale=True); b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=seg; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
mask=len(sys.argv)>1 and sys.argv[-1]=="mask"
P=mat("paint",(.80,.80,.80),.42); B=mat("brass",(.83,.52,.17),.24,1); C=mat("card",(.93,.86,.70),.85); D=mat("dark",(.02,.012,.008),.9)
# old gloss paint: brush streaks, dings, and bare wood where hands have rubbed the edges
nt=P.node_tree; N=nt.nodes; L=nt.links; bs=N["Principled BSDF"]
tc=N.new("ShaderNodeTexCoord"); mp=N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1.5,38,1); L.new(tc.outputs["Object"],mp.inputs["Vector"])
st=N.new("ShaderNodeTexNoise"); st.inputs["Scale"].default_value=3; st.inputs["Detail"].default_value=8; L.new(mp.outputs[0],st.inputs["Vector"])
chip=N.new("ShaderNodeTexNoise"); chip.inputs["Scale"].default_value=9; chip.inputs["Detail"].default_value=12; chip.inputs["Roughness"].default_value=.72; L.new(tc.outputs["Object"],chip.inputs["Vector"])
geo=N.new("ShaderNodeNewGeometry"); bev=N.new("ShaderNodeBevel"); bev.inputs["Radius"].default_value=.03; bev.samples=4
dot=N.new("ShaderNodeVectorMath"); dot.operation="DOT_PRODUCT"; L.new(bev.outputs[0],dot.inputs[0]); L.new(geo.outputs["Normal"],dot.inputs[1])
edge=N.new("ShaderNodeMath"); edge.operation="SUBTRACT"; edge.inputs[0].default_value=1; L.new(dot.outputs["Value"],edge.inputs[1])
mul=N.new("ShaderNodeMath"); mul.operation="MULTIPLY_ADD"; L.new(edge.outputs[0],mul.inputs[0]); mul.inputs[1].default_value=2.6; L.new(chip.outputs["Fac"],mul.inputs[2])
rp=N.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position=.70; rp.color_ramp.elements[1].position=.735; L.new(mul.outputs[0],rp.inputs[0])
mx=N.new("ShaderNodeMix"); mx.data_type="RGBA"; mx.inputs["A"].default_value=(.80,.80,.80,1); mx.inputs["B"].default_value=(.17,.075,.03,1); L.new(rp.outputs[0],mx.inputs["Factor"])
L.new(mx.outputs["Result"],bs.inputs["Base Color"]); bu=N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value=.22; bu.inputs["Distance"].default_value=.012; L.new(st.outputs["Fac"],bu.inputs["Height"]); L.new(bu.outputs[0],bs.inputs["Normal"])
if mask:
    e=N.new("ShaderNodeEmission"); inv=N.new("ShaderNodeInvert"); L.new(rp.outputs[0],inv.inputs["Color"]); L.new(inv.outputs[0],e.inputs[0]); L.new(e.outputs[0],N["Material Output"].inputs[0])
    for m in(B,C,D): k=m.node_tree; e=k.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value=(0,0,0,1); k.links.new(e.outputs[0],k.nodes["Material Output"].inputs[0])
box(0,0,-.06,1.5,1,.12,P,.03,5)                                        # slab
for x,y,w,h in((0,.415,1.36,.05),(0,-.415,1.36,.05),(-.655,0,.05,.78),(.655,0,.05,.78)): box(x,y,.012,w,h,.05,P,.018)   # raised moulding
# label holder
box(0,.13,.012,.98,.40,.02,C,.004); 
for x,y,w,h in((0,.345,1.08,.045),(0,-.085,1.08,.045),(-.52,.13,.045,.46),(.52,.13,.045,.46)): box(x,y,.03,w,h,.045,B,.014)
for x in(-.585,.585):
    box(x,.13,.012,.11,.15,.03,B,.012); bpy.ops.mesh.primitive_uv_sphere_add(radius=.032,location=(x,.13,.03)); o=bpy.context.object; o.scale.z=.5; o.data.materials.append(B); bpy.ops.object.shade_smooth(); box(x,.13,.048,.044,.007,.01,D,.001)
# cup pull: a quarter dome, open underneath
import bmesh
me=bpy.data.meshes.new("cup"); bm=bmesh.new(); U,V=32,12; g=[]
for j in range(V+1):
    a=j/V*math.pi/2; row=[]
    for i in range(U+1): b=i/U*math.pi; row.append(bm.verts.new((-.25*math.cos(b)*(math.cos(a)*.12+.88),-.31+.155*math.sin(b)*math.cos(a)*1.0,.02+.15*math.sin(a)*(math.sin(b)**.45))))
    g.append(row)
for j in range(V):
    for i in range(U): bm.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
bm.to_mesh(me); o=bpy.data.objects.new("cup",me); S.collection.objects.link(o); o.data.materials.append(B); [setattr(p,"use_smooth",True) for p in me.polygons]; k=o.modifiers.new("s","SOLIDIFY"); k.thickness=.016
box(0,-.315,.014,.56,.03,.02,B,.008); 
for x in(-.262,.262): box(x,-.29,.014,.07,.075,.02,B,.01)
if not mask:
    def area(loc,rot,sz,e,c): l=bpy.data.lights.new("a","AREA"); l.energy=e; l.size=sz; l.color=c; o=bpy.data.objects.new("a",l); o.location=loc; o.rotation_euler=rot; S.collection.objects.link(o)
    area((-1.6,1.9,2.3),(-.72,-.52,0),1.1,95,(1,.93,.82)); area((1.8,.2,1.8),(0,.8,0),1.6,16,(.8,.88,1)); area((0,-2.2,1.6),(.9,0,0),1.2,10,(1,.8,.55))
    w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.35,.27,.2,1); w.node_tree.nodes["Background"].inputs[1].default_value=.55
cam=bpy.data.cameras.new("c"); cam.type="ORTHO"; cam.ortho_scale=1.5; o=bpy.data.objects.new("c",cam); o.location=(0,0,5); S.collection.objects.link(o); S.camera=o
S.render.engine="CYCLES"; S.cycles.device="CPU"; S.cycles.samples=12 if mask else 48; S.cycles.use_denoising=not mask; S.view_settings.view_transform="Standard"; S.render.resolution_x,S.render.resolution_y=768,512; S.render.filepath="out/drawer-mask.png" if mask else "out/drawer.png"; bpy.ops.render.render(write_still=True)
