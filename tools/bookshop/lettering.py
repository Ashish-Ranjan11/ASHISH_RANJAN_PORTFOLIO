# my name the way a sign painter would do it: tall tight capitals, no two quite alike, sun-faded
import numpy as np, cv2, random
from PIL import Image,ImageDraw,ImageFont
random.seed(12); rs=np.random.default_rng(12)
W,H=3000,680
def letters(s,font,size,x0,x1,base,jit,gap=1.0,sy=1):
    f=ImageFont.truetype(font,size); m=Image.new("L",(W,H),0); ws=[f.getlength(c)*(.55 if c==" " else 1) for c in s]; k=(x1-x0)/sum(ws); x=x0
    for c,w in zip(s,ws):
        if c!=" ":
            t=Image.new("L",(int(size*1.6),int(size*1.8)),0); ImageDraw.Draw(t).text((size*.3,size*1.35),c,font=f,fill=255,anchor="ls")
            hh=sy*(1+random.uniform(-jit,jit)); t=t.resize((int(t.width*k*random.uniform(.985,1.015)),int(t.height*hh)),Image.LANCZOS).rotate(random.uniform(-.9,.9)*jit*25,resample=Image.BICUBIC)
            l=Image.new("L",(W,H),0); l.paste(t,(int(x-size*.3*k),int(base-size*1.35*hh+random.uniform(-1,1)*size*jit*.35))); m=Image.fromarray(np.maximum(np.array(m),np.array(l)))
        x+=w*k
    return np.array(m).astype(np.float32)/255
def nz(s,a): n=rs.standard_normal((H//s+3,W//s+3)).astype(np.float32); n=cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC); return n*a
F="fonts/fontsource-league-gothic-6.0.0.ttf"
a=letters("ASHISH",F,640,75,1440,520,.016); b=letters("RANJAN",F,640,1540,2925,520,.016)
c=letters("AI ENGINEER & CREATIVE DESIGNER","fonts/fontsource-league-gothic-6.0.0.ttf",104,1770,2915,636,.012)
m=np.maximum(np.maximum(a,b),c)
X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
m=cv2.remap(m,X+nz(150,2.4)+nz(40,.55),Y+nz(150,2.4)+nz(40,.55),cv2.INTER_LINEAR)      # the hand
m=np.clip((cv2.GaussianBlur(m,(0,0),2.2)+nz(5,.05)-.5)*5+.5,0,1)                          # soft brush edge
wear=nz(60,.5)+nz(14,.35)+nz(4,.35); flake=np.clip((wear-1.5)*5,0,1)                       # chips
streak=cv2.resize(rs.random((9,W//3)).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)   # brush pull
al=m*(1-flake)*(.80+.2*streak)
r,g,bl=[np.full((H,W),v,np.float32) for v in(112,22,27)]
t=(nz(90,.12)+streak*.22-.05); rgb=np.stack([np.clip(q*(1+t)+t*24,0,255) for q in(r,g,bl)],2)
Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8)).save("name.png")
bg=Image.new("RGB",(W,H),"#e6d2a4"); im=Image.open("name.png"); bg.paste(im,(0,0),im); bg.resize((1200,272)).save("/tmp/n.png")
# record labels and sleeves
P=["#b3261f","#e0a030","#1f6f6a","#26406f","#d9622b","#efe0b9","#5d2a4a","#2c2320"]
S=Image.new("RGB",(4*512,2*512)); f1="fonts/fontsource-limelight-6.0.0.ttf"; f2="fonts/fontsource-rozha-one-6.0.0.ttf"; N=["Monsoon","Old Delhi","Night Raga","Teesta","Slow Train","Sunday","Gangtok","Evening"]
d=ImageDraw.Draw(S)
for i in range(8):
    x,y=(i%4)*512,(i//4)*512; A,B=P[i],P[(i+3)%8] if i!=5 else "#7c1f22"; d.rectangle([x,y,x+512,y+512],fill=A); k=i%4
    if k==0: [d.ellipse([x+256-r,y+300-r,x+256+r,y+300+r],outline=B,width=16) for r in range(40,200,36)]
    if k==1: [d.polygon([(x+256,y+300),(x+256+400*np.cos(q),y+300+400*np.sin(q)),(x+256+400*np.cos(q+.13),y+300+400*np.sin(q+.13))],fill=B) for q in np.arange(0,6.28,.26)]
    if k==2: d.ellipse([x+130,y+170,x+390,y+430],fill=B); [d.rectangle([x,y+330+j*28,x+512,y+342+j*28],fill=A) for j in range(5)]
    if k==3: [d.rectangle([x+40+j*56,y+480-60-((j*97)%230),x+76+j*56,y+480],fill=B) for j in range(8)]
    d.rectangle([x,y,x+512,y+120],fill=A); d.text((x+256,y+66),N[i],font=ImageFont.truetype([f1,f2][i%2],78),fill="#fff2d6" if i!=5 else "#5a1a1a",anchor="mm")
S.save("sleeves.png")
