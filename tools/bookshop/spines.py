# atlas of 64 book covers: each cell is a cloth colour with foil bands and a title
from PIL import Image,ImageDraw,ImageFont
import random
random.seed(8)
C,R=8,8; W,H=512,80
F=[f"fonts/fontsource-{n}-6.0.0.ttf" for n in("rozha-one","oswald","gloock","league-gothic","antonio","limelight")]
cloth=["#7c1f22","#a8322b","#c8742b","#d9a441","#1f4a44","#2f6a5c","#1f3354","#34557e","#5a2740","#8c4a2a","#ead9b4","#f2e6cb","#3d2a22","#6d7a3a","#b9502f","#e3c27a","#16302f","#823a52"]
T=["FORGE","NETRA","ATLAS","FLINT","PULSE","ANEYE","ASHA CONNECT","DIGI DARSHAN","HACKPATH","WEMATCH","On Seeing","The Reading Lamp","Signals & Noise","Old Delhi","A Field Guide to Models","Letters from Sikkim","Form & Function","The Honest Machine","Colour","Typography","Monsoon","Poems","Maps","Attention","Light","Notes on Design","The Long Debate","Teesta","Proofs","Gradient","Evidence","Quiet Systems"]
im=Image.new("RGB",(C*W,R*H)); d=ImageDraw.Draw(im)
for i in range(C*R):
    x,y=(i%C)*W,(i//C)*H; c=cloth[(i*7)%len(cloth)]
    d.rectangle([x,y,x+W,y+H],fill=c); r,g,b=Image.new("RGB",(1,1),c).getpixel((0,0))
    foil="#4a1a18" if r+g+b>520 else random.choice(["#e8c878","#f1e2bd","#d8b25c"])
    s=i%4
    if s!=2:
        for k in (30,40,W-42,W-32): d.rectangle([x+k,y,x+k+3,y+H],fill=foil)
    if s==1: d.rectangle([x+110,y,x+400,y+H],fill="#efe0b9" if foil!="#4a1a18" else "#7c1f22"); foil="#5a1a1a" if foil!="#4a1a18" else "#f1e2bd"
    t=T[i%len(T)]; sz=52; f=ImageFont.truetype(F[i%len(F)],sz)
    while d.textlength(t,f)>(270 if s==1 else 360): sz-=2; f=ImageFont.truetype(F[i%len(F)],sz)
    d.text((x+W/2,y+H/2),t,font=f,fill=foil,anchor="mm")
im.save("spines.png")
