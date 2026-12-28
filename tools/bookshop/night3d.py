# the shop after dark. same model, new light: moon and fairy lights, with the lamps off or on
import os,sys
src=open(__file__.rsplit("/",1)[0]+"/shop3.py").read().replace("    data_pass()\n","").replace("c.samples=6;","c.samples=6;")
head,tail=src.split("# ---------- late sun")
exec(head)
tube([(-1.12,-.46,1.93),(-1.118,-.46,1.5)],.0035,IRON,1); lathe([(0,.03),(.012,.02),(.016,0),(.01,-.02),(0,-.024)],-1.118,-.46,1.48,BRASS,16)
ON=os.environ["LAMPS"]=="1"
for o in S.objects:
    if o.type=="LIGHT": o.data.energy*=1.75 if ON else 0
for n,k in(("bulb",34 if ON else 0),("fairy",11)):
    m=bpy.data.materials.get(n)
    for nd_ in m.node_tree.nodes:
        if nd_.type=="EMISSION": nd_.inputs[1].default_value=k
if not ON:
    for m in bpy.data.materials:
        if m.name.startswith("bulb"):
            for nd_ in m.node_tree.nodes:
                if nd_.type=="EMISSION": nd_.inputs[0].default_value=(.3,.36,.42,1); nd_.inputs[1].default_value=.10
gob=Foliage()
moon=bpy.data.lights.new("s","SUN"); moon.energy=.95; moon.color=(.42,.60,1); moon.angle=math.radians(1.6); o=link(bpy.data.objects.new("s",moon)); D=Vector((-.55,.74,-.62)).normalized(); o.rotation_euler=D.to_track_quat("-Z","Y").to_euler()
for i in range(3200):
    if i%14==0: cc=Vector((R.uniform(-3.8,3.8),0,R.uniform(.2,5.0)))
    q=cc+Vector((R.gauss(0,.24),0,R.gauss(0,.2)))-D*R.uniform(5.5,7.5); gob.add(OVAL,orient(q,(R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)),(R.gauss(0,1),R.gauss(0,1),-1),R.uniform(.12,.22)),(.1,.2,.05,1))
gob.make(LEAF,False)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get("Background"); bg.inputs[0].default_value=(.07,.15,.36,1); bg.inputs[1].default_value=.62
rest="cam=bpy.data.cameras.new"+tail.split("cam=bpy.data.cameras.new",1)[1]
exec(rest.replace("exposure=.40","exposure=.62"))
