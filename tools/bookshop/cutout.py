# card cut-outs for the pop-ups: engraved, on cream card, with a scissored white edge
import numpy as np, cv2
for n in("mic","film","gavel"):
    im=cv2.imread(f"out/{n}-cut.png",-1); im=cv2.resize(im,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; al=np.clip(im[...,3],0,1); _n,_l,_st,_=cv2.connectedComponentsWithStats((al>.12).astype(np.uint8)); _k=1+int(np.argmax(_st[1:,4])); al=al*cv2.dilate((_l==_k).astype(np.uint8),np.ones((5,5))); g=(.11*im[...,0]+.59*im[...,1]+.3*im[...,2])*al+(1-al); H,W=g.shape; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    if n=='film': _o=cv2.dilate(cv2.morphologyEx((al>.5).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))),np.ones((5,5))); al=al*_o; g=g*_o+(1-_o)
    e=cv2.Canny((cv2.GaussianBlur(g,(0,0),2)*255).astype(np.uint8),24,64); e=np.maximum(e,cv2.Canny((al*255).astype(np.uint8),60,160)); e=cv2.GaussianBlur(cv2.dilate(e,np.ones((3,3))),(0,0),1).astype(np.float32)/255
    b=cv2.GaussianBlur(g,(0,0),2.5); d=1-np.clip((b-.10)/.72,0,1)
    def hatch(a,p,lo,amp): u=X*np.cos(a)+Y*np.sin(a)+b*amp; w=np.abs(((u/p)%1)-.5)*2; k=np.clip((d-lo)/(1-lo),0,1); return np.clip((k*1.12-w)*p/2.2,0,1)
    ink=np.maximum.reduce([hatch(1.2,9,.14,46),hatch(.35,9,.46,30),hatch(2.2,9,.72,20),np.clip(e*1.5,0,1)])*(cv2.GaussianBlur(al,(0,0),1)>.1)
    solid=(al>.3).astype(np.uint8); solid=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61))) if n!="film" else cv2.morphologyEx(solid,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
    card=cv2.GaussianBlur(cv2.dilate(solid,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(35,35))).astype(np.float32),(0,0),4); card=np.clip((card-.5)*3+.5,0,1)
    tint=np.array({"mic":(168,214,244),"film":(170,206,226),"gavel":(158,196,232)}[n],np.float32)[None,None]*(1-.10*d[...,None]*al[...,None]); edge=np.clip(1-cv2.GaussianBlur(solid.astype(np.float32),(0,0),5)*1.2,0,1)[...,None]; tint=tint*(1-edge)+np.array((222,240,252),np.float32)*edge
    o=np.zeros((H,W,4),np.float32); o[...,:3]=tint*(1-ink[...,None]*.93)+np.array((20,26,58),np.float32)*ink[...,None]*.93; o[...,3]=card*255
    ys,xs=np.where(card>.4); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1]; k=900/max(o.shape[:2]); o=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); cv2.imwrite(f"out/{n}-pop.png",np.clip(o,0,255).astype(np.uint8)); print(n,o.shape)
