# three record sleeves, one per featured project, dropped into the sheet the crates already use
from PIL import Image, ImageDraw, ImageFont
import math
S=2048; f="fonts/"
import glob
FONT=[p for p in glob.glob(f+"*.ttf") if "imelight" in p or "Limelight" in p]; FONT=FONT[0] if FONT else sorted(glob.glob(f+"*.ttf"))[0]
def base(bg,title,fg,size):
    im=Image.new("RGB",(S,S),bg); d=ImageDraw.Draw(im); ft=ImageFont.truetype(FONT,size); w=d.textlength(title,font=ft); d.text(((S-w)/2,110),title,font=ft,fill=fg); return im,d
# FORGE: a flame under a magnifying glass
a,d=base("#a81f22","FORGE","#fbe9c6",520); cx,cy=950,1265
def path(start,segs):
    p=[start]
    for c1,c2,e in segs:
        x=p[-1]; p+=[tuple((1-t)**3*x[k]+3*(1-t)**2*t*c1[k]+3*(1-t)*t*t*c2[k]+t**3*e[k] for k in(0,1)) for t in(n/40 for n in range(1,41))]
    return p
def flame(k,dy,col):
    P=[(0,-400),((60,-260),(250,-170),(255,40)),((258,190),(140,290),(0,290)),((-140,290),(-262,190),(-250,30)),((-242,-60),(-190,-110),(-150,-190)),((-140,-110),(-110,-80),(-70,-70)),((-90,-190),(-60,-310),(0,-400))]
    q=lambda p:(cx+p[0]*k,cy+dy+p[1]*k); d.polygon(path(q(P[0]),[tuple(map(q,t)) for t in P[1:]]),fill=col)
import cmath
an=math.radians(45); ux,uy=math.cos(an),math.sin(an)
def bar(r0,r1,w,col): d.line([(cx+ux*r0,cy+uy*r0),(cx+ux*r1,cy+uy*r1)],fill=col,width=w); [d.ellipse((cx+ux*r-w/2,cy+uy*r-w/2,cx+ux*r+w/2,cy+uy*r+w/2),fill=col) for r in(r0,r1)]
bar(500,930,175,"#16110f"); bar(500,590,100,"#e09a2d")
for r,c_ in((560,"#fbe9c6"),(465,"#16110f")): d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c_)
flame(1.12,64,"#e8461f"); flame(.79,138,"#f0a02c"); flame(.43,216,"#fbe9c6")
d.arc((cx-412,cy-412,cx+412,cy+412),196,238,fill="#fbe9c6",width=34)
# NETRA AI: an eye made of rings
b,d=base("#0f5a4c","NETRA AI","#fbe9c6",390); cx,cy=1024,1290
m=Image.new("L",(S,S),0); q=ImageDraw.Draw(m); R=1010; h=560
q.ellipse((cx-R,cy-h+0-(R-h),cx+R,cy-h+2*R-(R-h)),fill=255); m2=Image.new("L",(S,S),0); ImageDraw.Draw(m2).ellipse((cx-R,cy+h-2*R+(R-h),cx+R,cy+h+(R-h)),fill=255)
from PIL import ImageChops
L=ImageChops.multiply(*[x for x in (lambda A,B:(A,B))(Image.new("L",(S,S),0),Image.new("L",(S,S),0))])
p1=Image.new("L",(S,S),0); ImageDraw.Draw(p1).ellipse((cx-1100,cy-520,cx+1100,cy-520+2200),fill=255); p2=Image.new("L",(S,S),0); ImageDraw.Draw(p2).ellipse((cx-1100,cy+520-2200,cx+1100,cy+520),fill=255); L=ImageChops.multiply(p1,p2)
b.paste(Image.new("RGB",(S,S),"#fbe9c6"),(0,0),L); d=ImageDraw.Draw(b)
for r,c in((430,"#e09a2d"),(350,"#0f5a4c"),(270,"#fbe9c6"),(205,"#16110f")): d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c)
d.ellipse((cx+30,cy-120,cx+110,cy-40),fill="#fbe9c6")
# ATLAS: a globe of drifting contour lines
c,d=base("#e09a2d","ATLAS","#2a1230",540); cx,cy,r=1024,1330,570; d.ellipse((cx-r,cy-r,cx+r,cy+r),fill="#2a1a4a")
g=Image.new("RGB",(S,S),"#2a1a4a"); q=ImageDraw.Draw(g)
for k in range(-9,10):
    pts=[(x,cy+k*88+66*math.sin(x/190+k*.3)+26*math.sin(x/83+k*.32)) for x in range(300,1760,8)]; q.line(pts,fill="#fbe9c6" if k%3 else "#e8563a",width=30 if k%3 else 46,joint="curve")
m=Image.new("L",(S,S),0); ImageDraw.Draw(m).ellipse((cx-r+36,cy-r+36,cx+r-36,cy+r-36),fill=255); c.paste(g,(0,0),m)
sheet=Image.open("sleeves.png").convert("RGB").resize((4096,2048),1); 
for i,x in((0,a),(6,b),(3,c)): sheet.paste(x.resize((1024,1024),1),((i%4)*1024,(i//4)*1024))
sheet.save("sleeves3.png"); W=Image.new("RGB",(1200,400)); [W.paste(x.resize((400,400),1),(k*400,0)) for k,x in enumerate((a,b,c))]; W.save("/tmp/m.jpg")
