# lay the newly rendered patch into the pictures the site already has, with a soft edge
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
O='/home/claude/assets/out/'; P='/home/claude/site/public/shop/'
W=(.08,.74,.5,.935); T=(0,.765,.62,.885)
def lay(old,new,b,pic,q,data=False):
    a=Image.open(O+old if not old.startswith('/') else old).convert('RGB'); n=Image.open(O+new).convert('RGB')
    if n.size!=a.size: n=n.resize(a.size,1)
    w,h=a.size; f=int(h*.012); m=Image.new('L',a.size,0); ImageDraw.Draw(m).rectangle((int(b[0]*w)+(f if b[0]>0 else -f*3),int(b[1]*h)+f,int(b[2]*w)-f,int(b[3]*h)-f),fill=255); m=m.filter(ImageFilter.GaussianBlur(f*.42))
    r=Image.composite(n,a,m); e=np.abs(np.asarray(a,float)-np.asarray(n,float)).mean(2); x0,y0,x1,y1=[int(v) for v in (b[0]*w+4,b[1]*h+4,b[2]*w-4,b[3]*h-4)]
    print(pic,'edge diff top',round(e[y0:y0+f,x0:x1].mean(),1),'right',round(e[y0:y1,x1-f:x1].mean(),1),'bottom',round(e[y1-f:y1,x0:x1].mean(),1))
    r.save(P+pic,quality=q,method=6); return r
r=lay('road-wide.png','p-wide.png',W,'wide.webp',84); lay('road-n1.png','p-n1-wide.png',W,'night-lit-wide.webp',84); lay('road-n0.png','p-n0-wide.png',W,'night-dark-wide.webp',82); lay('road-wide-data.png','p-wide-data.png',W,'wide-data.webp',92)
t=lay('tall.png','p-tall.png',T,'tall.webp',84); lay('n1-tall.png','p-n1-tall.png',T,'night-lit-tall.webp',84); lay('n0-tall.png','p-n0-tall.png',T,'night-dark-tall.webp',82); lay('tall-data.png','p-tall-data.png',T,'tall-data.webp',92)
C=Image.new('RGB',(1500,900)); C.paste(r.crop((100,900,1300,1400)).resize((1080,450)),(0,0)); C.paste(t.crop((0,1600,760,2100)).resize((680,447)),(0,452)); C.save('/tmp/m.jpg')
