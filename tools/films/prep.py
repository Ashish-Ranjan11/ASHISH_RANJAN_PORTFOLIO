import cv2,numpy as np,json
P='p/skimage/data/';S='p/sklearn/datasets/images/'
up=lambda n,k: cv2.detailEnhance(cv2.resize(cv2.imread(n),None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4),sigma_s=3,sigma_r=.12)
w=lambda n,i: cv2.imwrite('f/'+n+'.jpg',i,[1,90])
for n,s,k in [('pagoda',S+'china.jpg',2),('flower',S+'flower.jpg',2),('coffee',P+'coffee.png',2),('rocket',P+'rocket.jpg',2),('cat',P+'chelsea.png',3),('coins',P+'coins.png',3),('moon',P+'moon.png',2),('retina',P+'retina.jpg',1)]: w(n,up(s,k))
# a genuine clone forgery: the pagoda copied, shrunk and pasted on the far shore
a=cv2.imread('f/pagoda.jpg').astype(np.float32); H,W=a.shape[:2]
hsv=cv2.cvtColor(a.astype(np.uint8),cv2.COLOR_BGR2GRAY)
x0,y0,x1,y1=70,20,350,300; x0,y0,x1,y1=[2*v for v in(x0,y0,x1,y1)]
src=a[y0:y1,x0:x1]; g=cv2.cvtColor(src.astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32); m=(np.linalg.norm(g-np.array([225,126,130]),axis=2)>62).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15))); n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype(np.float32)
s=.5; src=cv2.resize(src,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); m=cv2.GaussianBlur(cv2.resize(m,(src.shape[1],src.shape[0])),(0,0),1.2)[...,None]
yy=np.linspace(0,1,src.shape[0])[:,None,None]; m=m*np.clip((1-yy)*6,0,1)
b=a.copy(); X,Y=760,170; h,ww=src.shape[:2]; b[Y:Y+h,X:X+ww]=b[Y:Y+h,X:X+ww]*(1-m[:,::-1])+src[:,::-1]*m[:,::-1]; w('pagoda-fake',b); print('clone box',X/W,Y/H,ww/W,h/H)
def half(n,ang=.5,p=11,c=None):
    i=cv2.imread(f'f/{n}.jpg',0); i=cv2.createCLAHE(3,(6,6)).apply(i); k=1280/i.shape[1]; i=cv2.resize(i,None,fx=k*1.5,fy=k*1.5,interpolation=cv2.INTER_CUBIC); i=cv2.GaussianBlur(i,(0,0),3).astype(np.float32)/255
    Y,X=np.mgrid[0:i.shape[0],0:i.shape[1]].astype(np.float32); u=(X*np.cos(ang)+Y*np.sin(ang))*2*np.pi/p; v=(-X*np.sin(ang)+Y*np.cos(ang))*2*np.pi/p
    t=.5+.25*(np.cos(u)+np.cos(v)); o=np.clip((i*1.12-.04-t)*3.4+.5,0,1); o=(o*255).astype(np.uint8); cv2.imwrite(f'f/{n}-ht.png',np.dstack([np.zeros_like(o)]*3+[255-o]))   # ink on clear
for n in('pagoda','pagoda-fake','flower','coffee','rocket','cat','coins'): half(n)
A='../ASHACONNECT/frontend-redesigned/public/images/'
q=cv2.imread(A+'asha-home-visit.jpg'); print('asha',q.shape); w('asha',cv2.resize(q,None,fx=1400/q.shape[1],fy=1400/q.shape[1],interpolation=cv2.INTER_CUBIC)); half('asha',.4,13)
D='../ANEYE/'
for n,s in(('g0','frontendnetraai-demo/public/demo/grade0.png'),('g1','frontendnetraai-demo/public/demo/grade1.png'),('g2','docs/assets/netraai/grade2-fundus.png'),('ves','docs/assets/netraai/grade2-vessel-mask.png'),('ovl','docs/assets/netraai/grade2-structural-overlay.png')):
    i=cv2.imread(D+s); print(n,i.shape); k=2600/max(i.shape[:2]); i=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_LANCZOS4)
    if n in('g1','g2','ovl'): bl=cv2.GaussianBlur(i,(0,0),2.5); i=cv2.addWeighted(i,1.9,bl,-.55,8 if n!='g1' else -4)
    w(n,i)
# atlas panels
T=cv2.imread('../ATLAS-NeuralTerrain/docs/assets/2024-10-10T12-00_context3500_seed42_level95.png'); k=4775/2576
R={'obs':(94,185.5,696.5,486),'vtec':(960,185.5,1562,486),'width':(1814,185.5,2415.5,486),'dist':(94,774,696.5,1073.5),'dis':(960,774,1562,1073.5)}
pan={}
for n,(x,y,X,Y) in R.items(): pan[n]=T[int(y*k):int(Y*k),int(x*k):int(X*k)]; w('a-'+n,cv2.resize(pan[n],(1600,800),interpolation=cv2.INTER_CUBIC))
E='x_three-globe-2.45.7/package/example/img/'; day=cv2.imread(E+'earth-blue-marble.jpg').astype(np.float32); ngt=cv2.imread(E+'earth-night.jpg').astype(np.float32)
v=cv2.resize(pan['vtec'],(4096,2048),interpolation=cv2.INTER_CUBIC).astype(np.float32); v=cv2.GaussianBlur(v,(0,0),14); d=cv2.resize(pan['dis'],(4096,2048),interpolation=cv2.INTER_CUBIC).astype(np.float32)
o=cv2.resize(pan['obs'],(4096,2048),interpolation=cv2.INTER_AREA); om=(o.min(2)<205).astype(np.float32); om=cv2.GaussianBlur(om,(0,0),1.5)[...,None]
lum=ngt.max(2,keepdims=True)/255; topo=cv2.imread(E+'earth-topology.png').astype(np.float32); water=cv2.resize(cv2.imread(E+'earth-water.png'),(4096,2048)).astype(np.float32); coast=cv2.GaussianBlur(cv2.Canny(water[...,0].astype(np.uint8),60,160).astype(np.float32),(0,0),1.1)[...,None]/255*2
sk={'day':day*1.15,'obs':ngt*.75+om*np.array([90,205,255],np.float32),'vtec':np.clip(v*1.15,0,255)*.92+np.clip(coast,0,1)*150+ngt*.35}
N=800; r=372; Y,X=np.mgrid[0:N,0:N].astype(np.float32); x=(X-N/2)/r; y=(N/2-Y)/r; q=x*x+y*y; ins=q<1; z=np.sqrt(np.clip(1-q,0,1)); tl=.32; y2=y*np.cos(tl)+z*np.sin(tl); z2=-y*np.sin(tl)+z*np.cos(tl); lat=np.arcsin(np.clip(y2,-1,1)); lon=np.arctan2(x,z2)
sh=np.clip(.25+1.0*(x*-.55+y*.45+z*.75),.05,1.15)[...,None]; al=np.clip((1-np.sqrt(q))*r,0,1)[...,None]; rim=np.exp(-np.maximum(np.sqrt(q)-1,0)*22)[...,None]*(1-al)+al*np.clip(1-z,0,1)[...,None]**3*.6
for n,(L0,L1,cnt,lit) in {'day':(-60,10,40,1),'obs':(-110,-20,60,0),'vtec':(-20,100,75,0)}.items():
    for i in range(cnt):
        c=np.radians(L0+(L1-L0)*i/(cnt-1)); u=((lon+c)/(2*np.pi)+.5)%1*4096; im=cv2.remap(sk[n].astype(np.float32),u.astype(np.float32),((.5-lat/np.pi)*2048).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
        im=im*(sh if lit else np.clip(sh+.45,0,1.1))*al+rim*np.array([255,170,90],np.float32)*(.9 if lit else .55); cv2.imwrite(f'g/{n}{i:02d}.jpg',np.clip(im,0,255).astype(np.uint8),[1,88])
ps=json.load(open('../HACKPATH_AI/backend/app/data/sih2026.json')); ps=ps if isinstance(ps,list) else next(v for v in ps.values() if isinstance(v,list)); print(len(ps),ps[0].keys()); tk=[k for k in ps[0] if 'title' in k.lower()][0]; json.dump([p[tk] for p in ps],open('ps.json','w'))
