# turn a grey render into an old engraving: lines that swell where the picture is dark
import numpy as np, cv2, sys
paper=None
for n in("mic","film","gavel"):
    g=cv2.imread(f"out/{n}.png",0); g=cv2.resize(g,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; H,W=g.shape; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    e=cv2.Canny((cv2.GaussianBlur(g,(0,0),2)*255).astype(np.uint8),28,70); e=cv2.GaussianBlur(cv2.dilate(e,np.ones((3,3))),(0,0),1).astype(np.float32)/255
    b=cv2.GaussianBlur(g,(0,0),2.5); gx=cv2.GaussianBlur(cv2.Sobel(b,5,1,0,ksize=5),(0,0),9); d=1-np.clip((b-.10)/.72,0,1)
    def hatch(a,p,lo,amp): u=X*np.cos(a)+Y*np.sin(a)+b*amp; w=np.abs(((u/p)%1)-.5)*2; k=np.clip((d-lo)/(1-lo),0,1); return np.clip((k*1.12-w)*p/2.2,0,1)
    ink=np.maximum.reduce([hatch(1.2,9,.14,46),hatch(.35,9,.46,30),hatch(2.2,9,.72,20),np.clip(e*1.5,0,1)])
    v=np.clip(np.minimum.reduce([X,Y,W-X,H-Y])/90,0,1); ink*=v
    out=np.zeros((H,W,4),np.uint8); out[...,:3]=(20,26,58); out[...,3]=(cv2.GaussianBlur(ink,(0,0),.7)*255*.92).astype(np.uint8); cv2.imwrite(f"out/{n}-ink.png",cv2.resize(out,(W*3//4,H*3//4),interpolation=cv2.INTER_AREA))
