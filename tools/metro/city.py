# The city under the metro map: districts with their own street grids, parks, a river with bridges.
# Two sheets come out, one lying down for wide screens and one standing up for phones.
import math, random, sys
import numpy as np, cairocffi as cairo
from scipy.spatial import Voronoi
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.affinity import rotate
from shapely.ops import unary_union
OUT=sys.argv[1]
rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5))
def polys(g):
    if g.is_empty: return []
    return [g] if g.geom_type=="Polygon" else [p for p in getattr(g,"geoms",[]) if p.geom_type=="Polygon"]
def sheet(name,x0,y0,w,h,river,rw,px,cell,block,seed):
    R=random.Random(seed); N=np.random.default_rng(seed); S=cairo.ImageSurface(cairo.FORMAT_RGB24,int(w*px),int(h*px)); c=cairo.Context(S); c.scale(px,px); c.translate(-x0,-y0)
    page=box(x0,y0,x0+w,y0+h); c.set_source_rgb(*rgb("#fbf4e2")); c.paint()          # streets are the paper showing through
    def fill(g,col,a=1):
        for p in polys(g):
            for ring in [p.exterior,*p.interiors]:
                q=list(ring.coords); c.move_to(*q[0]); [c.line_to(*t) for t in q[1:]]; c.close_path()
            c.set_source_rgba(*rgb(col),a); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
    def smooth(pts,k=4):
        for _ in range(k): pts=[pts[0]]+[t for a,b in zip(pts,pts[1:]) for t in((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]+[pts[-1]]
        return pts
    course=LineString(smooth(river)); water=course.buffer(rw/2,quad_segs=12); bank=course.buffer(rw/2+rw*.22,quad_segs=12)
    nx,ny=int(w/cell)+3,int(h/cell)+3; seeds=[(x0+(i-1+R.uniform(.12,.88))*cell,y0+(j-1+R.uniform(.12,.88))*cell) for i in range(nx) for j in range(ny)]
    V=Voronoi(np.array(seeds)); parks=[]
    TINT=["#efe3c8","#ecdfc1","#f1e6cf","#e9dcbf","#eee0c6","#f0e2c2"]
    for k,rg in enumerate(V.point_region):
        reg=V.regions[rg]
        if -1 in reg or len(reg)<3: continue
        d=Polygon([V.vertices[q] for q in reg]).intersection(page.buffer(20)).difference(bank).buffer(-block*.17)
        if d.is_empty: continue
        roll=R.random()
        if roll<.13: parks.append(d.buffer(-block*.12).buffer(block*.3)); continue
        an=R.choice([0,0,45,-45,18,-24,72,30]); bw=block*R.uniform(.85,1.25); bh=bw*R.uniform(.5,.8); st=block*.13; cx,cy=d.centroid.coords[0]; m=max(d.bounds[2]-d.bounds[0],d.bounds[3]-d.bounds[1])
        ix,iy=int(m/bw)+2,int(m/bh)+2
        for i in range(-ix,ix):
            for j in range(-iy,iy):
                if R.random()<.035: continue
                b=rotate(box(cx+i*bw+st/2,cy+j*bh+st/2,cx+(i+1)*bw-st/2,cy+(j+1)*bh-st/2),an,origin=(cx,cy)).intersection(d)
                if b.area<bw*bh*.12: continue
                b=b.buffer(-block*.03).buffer(block*.03); t=R.choice(TINT); fill(b,t)
                # a few roofs, so close up it reads as buildings
                if R.random()<.5 and b.area>bw*bh*.5:
                    n=R.randint(2,4)
                    for q in range(n):
                        u=(q+.5)/n; r=rotate(box(cx+(i+.12+.76*(q/n))*bw+st/2,cy+(j+.2)*bh,cx+(i+.12+.76*((q+.78)/n))*bw,cy+(j+R.uniform(.55,.82))*bh),an,origin=(cx,cy)).intersection(b.buffer(-block*.05)); fill(r,R.choice(["#e3d3b0","#dfcda6","#e8d9ba","#e6cfa9"]))
    # the river, its banks, a few still ripples and the bridges
    fill(bank,"#dfe3c0"); fill(water,"#b9dbd6"); fill(course.buffer(rw*.33),"#c4e2dc"); fill(course.buffer(rw*.13),"#cde8e1")
    L=course.length
    for k in range(int(L/(rw*.33))):
        s=R.random()*L; p=course.interpolate(s); q=course.interpolate(min(L,s+rw*.3)); o=R.uniform(-.38,.38)*rw; a=math.atan2(q.y-p.y,q.x-p.x); nxx,nyy=-math.sin(a)*o,math.cos(a)*o
        c.move_to(p.x+nxx,p.y+nyy); c.line_to(q.x+nxx,q.y+nyy); c.set_source_rgba(1,1,1,.55); c.set_line_width(rw*.018); c.set_line_cap(cairo.LINE_CAP_ROUND); c.stroke()
    for f in (.12,.31,.47,.66,.84):
        p=course.interpolate(L*f); q=course.interpolate(L*f+2); a=math.atan2(q.y-p.y,q.x-p.x)+math.pi/2; e=rw*.78
        for lw,col in((rw*.2,"#cdbd97"),(rw*.15,"#fbf4e2")): c.move_to(p.x-math.cos(a)*e,p.y-math.sin(a)*e); c.line_to(p.x+math.cos(a)*e,p.y+math.sin(a)*e); c.set_line_width(lw); c.set_source_rgb(*rgb(col)); c.set_line_cap(cairo.LINE_CAP_BUTT); c.stroke()
    for g in parks:
        fill(g,"#d3dcae"); fill(g.buffer(-block*.14),"#c9d6a2")
        b=g.bounds; n=int(g.area/(block*block*.16)); 
        path=LineString([(b[0],R.uniform(b[1],b[3])),(sum(b[::2])/2,R.uniform(b[1],b[3])),(b[2],R.uniform(b[1],b[3]))]).buffer(block*.045).intersection(g); fill(path,"#fbf4e2")
        for _ in range(n):
            p=Point(R.uniform(b[0],b[2]),R.uniform(b[1],b[3]))
            if not g.buffer(-block*.13).contains(p) or path.distance(p)<block*.09: continue
            r=block*R.uniform(.07,.13); c.arc(p.x+r*.3,p.y+r*.42,r,0,7); c.set_source_rgba(*rgb("#7f9560"),.4); c.fill(); c.arc(p.x,p.y,r,0,7); c.set_source_rgb(*rgb(R.choice(["#a3b978","#94ad6a","#b2c587"]))); c.fill(); c.arc(p.x-r*.28,p.y-r*.3,r*.42,0,7); c.set_source_rgba(1,1,.85,.32); c.fill()
    # avenues
    S.write_to_png(OUT+f"/city-{name}.png")
wide=[(520,-420),(560,40),(600,150),(900,450),(905,600),(930,1160)]
sheet("wide",-420,-330,2412,1400,wide,82,1.12,150,34,11)
sheet("tall",-30,-190,438,1080,[(-60,318),(60,322),(120,362),(238,476),(290,486),(470,492)],38,2.3,72,15.5,5)
