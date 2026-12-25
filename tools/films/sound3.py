"""Ten soundtracks, each played on its own set of instruments and struck on the cuts of its film.
   Reads the cut list that cut.py leaves next to every film: [start, length, what the shot is]."""
import numpy as np, json, sys, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; R=np.random.default_rng(7); mt=lambda m:440*2**((m-69)/12)
T=lambda d:np.arange(int(d*SR))/SR
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,min(b,SR*.45)],'band',fs=SR,output='sos'),x)
nz=lambda d:R.standard_normal(int(d*SR)); ex=lambda d,k:np.exp(-T(d)*k); drv=lambda x,g:np.tanh(x*g)
def swp(f0,f1,d,k): f=f1+(f0-f1)*np.exp(-T(d)*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
saw=lambda f,d,det=.004:sum(((T(d)*f*(1+q*det)+R.random())%1)*2-1 for q in(-1,0,1))/3
sq=lambda f,d,w=.5:np.where((T(d)*f)%1<w,1.,-1.)
def kick(f=48,d=.45,p=170,g=2): return drv(swp(p,f,d,34)*ex(d,8),g)
def sub(f=38,d=1.1,g=1.4): return drv(swp(f*2.2,f,d,12)*ex(d,3.2),g)
def snare(d=.22,t=190): return (bp(nz(d),900,9000)*ex(d,20)*.8+swp(t*1.5,t,d,40)*ex(d,26)*.6)
def clap(d=.25): x=np.zeros(int(d*SR)); n=nz(d); [x.__iadd__(np.where(T(d)>q,n*np.exp(-(T(d)-q)*(60 if q<.03 else 22)),0)) for q in(0,.011,.023,.034)]; return bp(x,900,5200)*.7
def hat(d=.05,f=7000): return hp(nz(d),f)*ex(d,70)
def bell(f,d=2.4,k=2.2,ks=(1,2.0,2.76,5.4,8.9)): return sum(np.sin(2*np.pi*f*r*T(d))*np.exp(-T(d)*k*(1+i*.8))/(1+i*1.1) for i,r in enumerate(ks))*.5
def fm(f,d,r=2,i=3,k=5): t=T(d); return np.sin(2*np.pi*f*t+i*np.exp(-t*k*1.4)*np.sin(2*np.pi*f*r*t))*np.exp(-t*k)
def pluck(f,d=.8,b=.5):
    n=int(SR/f); y=np.zeros(int(d*SR)); buf=lp(R.uniform(-1,1,n),3000+7000*b)
    for i in range(0,len(y),n):
        m=min(n,len(y)-i); y[i:i+m]=buf[:m]; buf=(.5*(buf+np.roll(buf,1)))*.994
    return y
def whoosh(d=.4,a=300,b=5000,rev=False): t=np.linspace(0,1,int(d*SR)); n=nz(d); lo,hi=lp(n,a*2),bp(n,a,b); e=np.sin(np.pi*t**(.55 if not rev else 2.6))**2; return (lo*(1-t)+hi*t)*e
def press(d=.4): return drv(kick(52,d,240,3)*1.1+bp(nz(d),200,2600)*ex(d,26)*.9,1.8)
def shut(): x=np.zeros(int(.16*SR)); [x[int(q*SR):].__iadd__((bp(nz(.16),1800,9000)*ex(.16,90))[:len(x)-int(q*SR)]*g) for q,g in((0,1),(.055,.75))]; return x*.9
def verb(x,d,mix,dark=5000): n=lp(R.standard_normal((2,int(d*SR))),dark)*np.exp(-T(d)*5/d); n/=np.sqrt((n**2).sum(1,keepdims=True)); return x+mix*np.stack([fftconvolve(x[c],n[c])[:x.shape[1]] for c in(0,1)])
class X:
    def __init__(s,D): s.b=np.zeros((2,int((D+.02)*SR))); s.D=D
    def __call__(s,t,x,g=1,p=0): i=int(max(0,t)*SR); m=min(len(x),s.b.shape[1]-i); 0<m and s.b[:,i:i+m].__iadd__(np.outer([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)],x[:m])*g*1.2)
    def pad(s,t,d,ns,g,cut=1400,a=.3,r=.6,w='saw'):
        e=np.clip(T(d)/a,0,1)*np.clip((d-T(d))/r,0,1)
        for k,n in enumerate(ns): s(t,lp((saw(mt(n),d,.006) if w=='saw' else np.sin(2*np.pi*mt(n)*T(d))+.3*np.sin(4*np.pi*mt(n)*T(d))),cut)*e,g,(-.6,.6,0,.35,-.35)[k%5])
def run(x,C,F,default):
    n={}
    for i,(t,d,k) in enumerate(C): n[k]=n.get(k,-1)+1; F.get(k,default)(t,d,n[k],i)
def forge(x,C):   # a printing press and a press camera
    x.pad(0,x.D,[28,28.1,35],.10,420,.05)
    F=dict(hit=lambda t,d,n,i:(x(t,press(),.95),x(t,saw(mt(28+[0,0,3,0,5][n%5]),.16)*ex(.16,14),.5)),shut=lambda t,d,n,i:(x(t,shut(),.9,(-.5,.5)[n%2]),x(t,kick(60,.2),.4)),
     drop=lambda t,d,n,i:(x(t-.25,whoosh(.28,400,7000,True),.6),x(t,press(.7),1.1),x(t,sub(34,1.2,2.4),1),x(t,drv(saw(mt(28),d+.2)*ex(d+.2,3),3),.4)),
     scan=lambda t,d,n,i:(x(t,whoosh(.5),.6),[x(t+.3+q*.07,sq(1900,.03)*.5,.35,.3) for q in range(5)],x(t+.3,press(),.8)),
     tape=lambda t,d,n,i:(x(t,drv(np.sin(2*np.pi*np.cumsum(np.linspace(420,40,int(d*SR)))/SR),2)*ex(d,2),.4,-.3),x(t,press(),.8)),slam=lambda t,d,n,i:(x(t,press(.6),1.1),x(t,sub(40),.7)),
     end=lambda t,d,n,i:(x(t,press(.9),1.2),x(t,sub(32,2,2.5),1.2),x.pad(t,d,[28,35,40,43],.22,1500,.02,1.2),[x(t+.42+q*.055,shut()[:3000],.3,-.4+q*.1) for q in range(7)])); run(x,C,F,F['hit']); return .7,.18
def netraai(x,C):   # a heartbeat, breath and glass
    for t in np.arange(0,x.D-1.9,.86): x(t,lp(kick(44,.35,90,1.2),160),.8); x(t+.24,lp(kick(40,.3,80,1.2),140),.5)
    x.pad(0,x.D,[50,57,64,68],.055,900,1.5,1.2,'sin'); S=[74,78,81,85,86,90]
    F=dict(boom=lambda t,d,n,i:(x(t,whoosh(.34,200,3000,True),.9),x(t+.3,sub(36,1.6),.9)),hit=lambda t,d,n,i:(x(t,sub(44,.6),.8),x(t,bell(mt(S[n%6]),1.4,4),.35)),drop=lambda t,d,n,i:(x(t-.2,whoosh(.24,300,6000,True),.7),x(t,sub(36,1.4),1),x(t,bell(mt(62+n*3),2.6,1.6),.45)),
     tick=lambda t,d,n,i:x(t,bell(mt(S[n%6]+12),.8,8,(1,3.01,6.2)),.42,(-.6,.6)[n%2]),scan=lambda t,d,n,i:(x(t,sub(40,.8),.6),[x(t+.12+q*.08,bell(mt(S[q]+12),1.4,4),.35,-.5+q*.35) for q in range(4)]),slam=lambda t,d,n,i:(x(t-.12,whoosh(.36,300,4000),.7,(-.5,.5)[n%2]),x(t,sub(38,.9),.8)),
     count=lambda t,d,n,i:([x(t+.5*(q/14)**1.7,bell(mt(74+q),.5,12),.22) for q in range(14)],x(t,sub(36,1.2),.8)),end=lambda t,d,n,i:(x(t,sub(34,2),1),x.pad(t,d,[50,57,62,66,73],.12,2400,.05,1.3),[x(t+q*.09,bell(mt(m),2.4,1.8),.34,-.5+q*.25) for q,m in enumerate([74,78,81,86,90])])); run(x,C,F,F['hit']); return 1.8,.4
def atlas(x,C):   # mission audio: rumble, static, pings
    e=np.interp(T(2.2),[0,.1,1,2.2],[0,1,.6,0]); x(0,drv(lp(nz(2.2),260)*3,1.5)*e,.8)
    x.pad(.6,x.D-.6,[43,50,57,62],.07,1100,1,1); beep=lambda f,d=.09:np.sin(2*np.pi*f*T(d))*np.minimum(1,(d-T(d))*200)
    F=dict(boom=lambda t,d,n,i:x(t,sub(30,1.6,3),1),hit=lambda t,d,n,i:(x(t,kick(46,.4),.9),x(t,hp(nz(.12),3000)*ex(.12,30),.3),x(t,beep(mt(86)),.2)),drop=lambda t,d,n,i:(x(t,sub(36,1.6),1),x(t,fm(mt(74),1.8,1.5,2,2.2),.4),x(t+.28,fm(mt(74),1.4,1.5,1,3),.16,.7)),
     tick=lambda t,d,n,i:(x(t,beep(mt([79,81,86,79,86,91,93][n%7]),.07),.34,(-.6,.6)[n%2]),x(t,kick(58,.16),.5),x(t,bp(nz(.05),2000,8000),.12)),count=lambda t,d,n,i:([x(t+.45*(q/12)**1.6,beep(mt(98-q),.03),.24) for q in range(12)],x(t,sub(38,1),.9)),slam=lambda t,d,n,i:(x(t-.1,whoosh(.36),.6),x(t,kick(42,.5),1)),
     end=lambda t,d,n,i:(x(t-.4,whoosh(.42,200,5000,True),.7),x(t,sub(32,2.2),1.1),x.pad(t,d,[43,50,55,62,66,74],.17,3200,.04,1.2),x(t+.35,beep(mt(86),.12),.22),x(t+.6,beep(mt(93),.2),.2))); run(x,C,F,F['hit']); return 1.5,.3
def flint(x,C):   # an 8-bit machine, then a struck match
    key=lambda:bp(nz(.04),1200,6000)*ex(.04,120)+kick(120,.04,300)*.4
    F=dict(type=lambda t,d,n,i:[x(t+q/21,key(),.6+.2*(q%3),-.2) for q in range(11)],good=lambda t,d,n,i:(x(t,sq(mt(76),.05,.25),.3),x(t+.04,sq(mt(83),.09,.25)*ex(.09,12),.32),x(t,kick(60,.15),.6)),bad=lambda t,d,n,i:(x(t,sq(mt(40),.12)*.8+sq(mt(41),.12)*.8,.34),x(t,kick(50,.2,150,3),.8)),
     hit=lambda t,d,n,i:(x(t,kick(48,.4,200,3),1),x(t,snare(.2),.5),x(t,sq(mt([40,43,45,52][n%4]),.2)*ex(.2,9),.3)),slam=lambda t,d,n,i:(x(t,kick(44,.5,220,3),1),x(t,clap(),.6),x(t,sq(mt(33),d,.3)*ex(d,4),.35)),
     drop=lambda t,d,n,i:(x(t-.16,hp(nz(.2),2500)*np.linspace(0,1,int(.2*SR))**2,.35),x(t,hp(nz(.5),1800)*ex(.5,7),.4),x(t,sub(36,1.2,3),1),x(t,sq(mt(40),.4)*ex(.4,6)+sq(mt(47),.4)*ex(.4,6),.25)),ticks=lambda t,d,n,i:([(x(t+q*.1,(sq(mt(76),.06,.25) if q!=2 else sq(mt(39),.09)),.3),x(t+q*.1,kick(60,.15),.6)) for q in range(4)],x(t+.45,sq(mt(83),.2,.25)*ex(.2,10),.3)),
     tick=lambda t,d,n,i:(x(t,sq(mt(64-n*2),.07,.12)*ex(.07,20),.4),x(t,key(),.7)),end=lambda t,d,n,i:(x(t,kick(40,.7,220,3),1.1),x(t,lp(drv(saw(mt(40),1.9)+saw(mt(47),1.9)+saw(mt(52),1.9),2.5),2600)*ex(1.9,1.6),.4),[x(t+.35+q/25,key(),.4,.2) for q in range(18)],x(t,hp(nz(1.6),3000)*ex(1.6,3.5),.14)))
    run(x,C,F,F['hit']); return .5,.1
def pulse(x,C):   # drum and bass at 174, engines passing
    st=60/174/4; pat={0:'k',4:'s',10:'k',12:'s'}
    for q in range(int((x.D-1.86)/st)): x(q*st,hat(.04),.2+.12*(q%2==0),.3); k=pat.get(q%16); k=='k' and x(q*st,kick(52,.25),.9); k=='s' and x(q*st,snare(.18),.85)
    rs=lambda n,d:lp(drv(saw(mt(n),d,.012)+saw(mt(n)+1.4,d,.01),2),650)
    F=dict(whoosh=lambda t,d,n,i:(x(t,whoosh(.45,300,7000),1,(-.8,.8)[n%2]),x(t,rs(29,d),.5)),hit=lambda t,d,n,i:(x(t-.04,whoosh(.2,500,9000),.5,(-.9,.9)[n%2]),x(t,rs([29,29,32,27,34,29][n%6],d+.05),.6)),glitch=lambda t,d,n,i:[x(t+q*.055,(sq(300+R.random()*1800,.03)*.4+nz(.03)*.3),.4,R.uniform(-1,1)) for q in range(6)],
     ticks=lambda t,d,n,i:[x(t+q*.36/60,hat(.01,4000),.6,q/30-1) for q in range(60)],drop=lambda t,d,n,i:(x(t,sub(40,1,2.5),1),x(t,rs(29,d+.1),.8),x(t,clap(),.5)),slam=lambda t,d,n,i:(x(t,whoosh(.35),.6,-.6),x(t+.18,sub(44,.6,2),.8),x(t,rs([32,34][n%2],d),.6)),
     end=lambda t,d,n,i:(x(t-.05,whoosh(.6,200,8000),1,-.5),x(t,sub(36,1.8,2.5),1.1),x(t,rs(29,1.8)*ex(1.8,1.8),.8),x(t,snare(.4),.7),x(t+.4,fm(mt(77),1.2,3.5,2,4),.25))); run(x,C,F,F['hit']); return .6,.12
def aneye(x,C):   # wooden toys: marimba, bubbles, fingers
    M=[60,64,67,69,72,76,79,81,84]; mar=lambda n,d=.7:(np.sin(2*np.pi*mt(n)*T(d))+.35*np.sin(2*np.pi*mt(n)*3.93*T(d))*ex(d,20))*ex(d,8); bub=lambda f=420:swp(f*.6,f*1.9,.09,-9)*ex(.09,26) if False else np.sin(2*np.pi*np.cumsum(np.linspace(f,f*2.4,int(.08*SR)))/SR)*ex(.08,30); snap=lambda:bp(nz(.09),1500,4200)*ex(.09,55)*1.3
    F=dict(hit=lambda t,d,n,i:(x(t,mar(M[n%9]),.8),x(t,bub(380+n*40),.5),x(t,kick(62,.18),.5)),tick=lambda t,d,n,i:(x(t,mar(M[(n*2)%9]+12,.4),.55,(-.5,.5)[n%2]),x(t,snap() if n%2 else kick(66,.14),.6)),drop=lambda t,d,n,i:(x(t,kick(50,.4),.9),[x(t+q*.03,mar(m,1.1),.45,-.4+q*.27) for q,m in enumerate([48,60,64,67])],x(t+.2,snap(),.7,.4)),
     scan=lambda t,d,n,i:[(x(t+q*.055,mar(M[q%9]+12,.3),.35,q/5-.8),) for q in range(9)],slam=lambda t,d,n,i:(x(t,kick(50,.35),.9),x(t,mar([53,55][n%2],1),.7),x(t+.2,snap(),.7)),end=lambda t,d,n,i:([x(t+q*.075,mar(m,1.6),.6,-.5+q*.17) for q,m in enumerate([48,60,64,67,72,76,84])],x(t,kick(48,.5),.9),x(t+.56,snap(),.8),x(t+.72,bub(520),.6)))
    run(x,C,F,F['hit']); return .8,.16
def ashaconnect(x,C):   # dhol, tumbi, claps, harmonium
    lo=lambda:drv(swp(150,72,.4,16)*ex(.4,8),1.8); hi=lambda:(bp(nz(.09),1400,5200)*ex(.09,50)+swp(620,430,.09,40)*ex(.09,40)*.7); hm=lambda t,d,ns,g:[x(t,lp(sq(mt(m),d,.32)+.5*sq(mt(m)*1.004,d,.2),1700)*np.clip(T(d)/.05,0,1)*np.clip((d-T(d))/.15,0,1),g,(-.3,.3)[k%2]) for k,m in enumerate(ns)]
    hm(0,x.D-1.9,[50,57],.035); st=.1
    for q in range(int((x.D-2.1)/st)):
        k=q%8; k in(0,3,6) and x(q*st,lo(),.55); k in(2,4,7) and x(q*st,hi(),.4,.4)
    P=[74,77,79,81,84,86]
    F=dict(dhol=lambda t,d,n,i:(x(t,lo(),1),x(t+.1,hi(),.7,.4),x(t,pluck(mt(P[n%6]),.5),.6,-.3)),paper=lambda t,d,n,i:([x(t+q*.09,bp(nz(.13),1500,8000)*ex(.13,22),.6,q/3-.6) for q in range(5)],x(t+.5,lo(),1.1),x(t+.5,clap(),.8)),drop=lambda t,d,n,i:(x(t,lo(),1.2),x(t,clap(),.8),hm(t,d,[62,65,69],.11),x(t,pluck(mt(74),1),.6)),
     chat=lambda t,d,n,i:[(x(t+q,fm(mt(m),.5,2,1,8),.5,p),x(t+q,lo(),.7)) for q,m,p in((.05,81,.5),(.4,74,-.5),(.72,86,-.4))],slam=lambda t,d,n,i:(x(t,whoosh(.3),.4),x(t,lo(),1),[x(t+q*.1,pluck(mt(P[(n+q)%6]),.3),.5) for q in range(4)]),
     end=lambda t,d,n,i:(x(t,lo(),1.2),x(t,clap(),.9),hm(t,1.9,[50,57,62,66,69],.10),[x(t+q*.1,pluck(mt(m),.9),.6,-.4+q*.13) for q,m in enumerate([74,78,81,86,81,86,90])],[x(t+q,lo(),.8) for q in(.3,.6,.7)])); run(x,C,F,F['dhol']); return .7,.14
def digidarshan(x,C):   # temple bell, tanpura, manjira, conch
    B=(1,2.02,2.41,3.01,4.1,5.43)
    for q in range(int(x.D/.42)): x(q*.42,pluck(mt([43,50,50,38][q%4]),1.8,.9),.34,(-.5,.5)[q%2])
    con=lambda d:(lp(saw(mt(55),d,.002),900)+.4*np.sin(2*np.pi*mt(55)*T(d)))*np.clip(T(d)/.25,0,1)*np.clip((d-T(d))/.4,0,1); man=lambda:bell(3150,.5,9,(1,1.47,2.1,2.9))
    F=dict(bell=lambda t,d,n,i:(x(t,bell(mt([62,67,69,62][n%4]),3,1.5,B),.8,(-.3,.3)[n%2]),x(t,sub(44,.9),.6)),hit=lambda t,d,n,i:(x(t,man(),.3,(-.6,.6)[n%2]),x(t,swp(170,86,.35,18)*ex(.35,9),.9)),tick=lambda t,d,n,i:(x(t,man(),.34,(-.7,.7)[n%2]),x(t,swp(300,190,.12,30)*ex(.12,25),.6)),
     drop=lambda t,d,n,i:(x(t,con(1.3),.4),x(t,sub(38,1.3),.9),x(t,man(),.3)),rise=lambda t,d,n,i:([x(t+.55*(1-(1-q/18)**1.5),swp(200+q*14,110+q*9,.14,24)*ex(.14,18),.4+.03*q,(-.4,.4)[q%2]) for q in range(18)]),slam=lambda t,d,n,i:(x(t,swp(160,72,.5,14)*ex(.5,7),1),x(t,man(),.3),x(t,whoosh(.3),.3)),
     end=lambda t,d,n,i:([x(t+q,bell(mt(m),3.4,1.1,B),g) for q,m,g in((0,50,.9),(.02,62,.7),(.4,69,.45),(.8,74,.35))],x(t,con(1.9),.3),x(t,sub(36,1.8),.8))); run(x,C,F,F['hit']); return 2.2,.34
def hackpath(x,C):   # stadium: stomps, brass stabs, a flicked reel
    stm=lambda:drv(kick(50,.3,130,2.4)+lp(nz(.3),700)*ex(.3,18)*1.2,1.4); br=lambda ns,d:sum(lp(saw(mt(n),d,.007),3400) for n in ns)/len(ns)*np.minimum(1,T(d)*90)*ex(d,4.5)*2.2; cr=bp(R.standard_normal(int(x.D*SR)),350,2600); x(0,cr*np.interp(T(x.D)[:len(cr)],[0,.4,x.D-2,x.D-1.8,x.D],[0,.3,.4,1,.25]),.10); ch=[[45,57,60,64],[48,60,64,67],[43,55,59,62],[50,57,62,65]]
    F=dict(stab=lambda t,d,n,i:(x(t,stm(),1),x(t+.13,clap(),.5),x(t,br(ch[n%4],.4),.55)),count=lambda t,d,n,i:([x(t+.36*(q/20)**1.8,bp(nz(.02),1500,7000),.5,q/10-1) for q in range(20)],x(t,stm(),1),x(t+.38,clap(),.8)),tick=lambda t,d,n,i:(x(t,bp(nz(.03),900+n*220,4000+n*300)*ex(.03,60),.9,(-.3,.3)[n%2]),x(t,sq(mt(60+n),.03,.3),.16),n%3==0 and x(t,stm(),.6)),
     whirr=lambda t,d,n,i:([x(t+q*d/26,bp(nz(.02),2000,8000)*ex(.02,60),.5,R.uniform(-.8,.8)) for q in range(26)],x(t,whoosh(d,200,6000),.6)),drop=lambda t,d,n,i:(x(t,stm(),1.3),x(t,sub(38,1,2.6),1),x(t,br(ch[0],.6),.6)),slam=lambda t,d,n,i:(x(t,stm(),1),x(t+.2,clap(),.7),x(t,br(ch[(n+1)%4],.5),.5)),hit=lambda t,d,n,i:(x(t,stm(),1),x(t+.2,stm(),.8)),
     end=lambda t,d,n,i:([x(t+q,stm(),1.1) for q in(0,.24)],x(t+.5,clap(),1.1),x(t,br(ch[0],1),.55),x(t+.5,br([57,60,64,69,76],1.4),.6),x(t,sub(36,1.4,2),.8))); run(x,C,F,F['hit']); return .9,.2
def wematch(x,C):   # small-room jazz: upright bass, keys, brushes, a pencil
    bs=lambda n,d=.4:lp(pluck(mt(n),d,.25),700)*2.2+np.sin(2*np.pi*mt(n)*T(d))*ex(d,7)*.5; rh=lambda ns,d=1.1:sum(fm(mt(n),d,1,1.1,3.2) for n in ns)/len(ns)*1.4; brs=lambda:hp(nz(.14),3500)*ex(.14,24)*.5; snap=lambda:bp(nz(.09),1500,4200)*ex(.09,55)*1.3; W=[41,45,48,50,46,45,43,48]; K=[[57,60,64,67],[56,62,65,71],[55,58,62,65],[53,57,60,64]]
    for q in range(int((x.D-1.95)/.2)): x(q*.2,brs(),.32 if q%2 else .5,.3)
    F=dict(pop=lambda t,d,n,i:(x(t,bs(W[n%8]),.9),x(t,np.sin(2*np.pi*np.cumsum(np.linspace(300,900+n*60,int(.05*SR)))/SR)*ex(.05,30),.7,(-.4,.4)[n%2])),whirr=lambda t,d,n,i:([x(t+q*.075,fm(mt([65,67,70,72,74,77,79,82][q]),.3,1,1,9),.4,q/4-.9) for q in range(8)],x(t,bs(41,.8),.9)),hit=lambda t,d,n,i:(x(t,rh(K[n%4],.8),.6),x(t,bs(W[(n*3)%8]),.9),x(t+.1,snap(),.5)),
     strike=lambda t,d,n,i:(x(t,rh([53,60,64,67],1.4),.6),x(t+.4,bp(nz(.24),1800,6500)*np.sin(np.pi*np.linspace(0,1,int(.24*SR))),.7),x(t,bs(41,.8),.9),x(t+.62,snap(),.7)),slam=lambda t,d,n,i:(x(t,bs(W[(n*2+1)%8],.6),1),x(t,rh(K[(n+1)%4],1),.5),x(t+.2,snap(),.5)),drop=lambda t,d,n,i:(x(t,rh([55,58,62,65,69],1.2),.7),x(t,bs(43,.8),1),x(t,kick(56,.25),.6)),
     end=lambda t,d,n,i:(x(t,rh([53,57,60,64,67,72],1.9),1),x(t,bs(41,1.4),1),x(t,kick(54,.3),.7),x(t+.45,snap(),.8),[x(t+.45+q*.09,fm(mt(m),1,1,1,5),.3) for q,m in enumerate([72,76,79,84])])); run(x,C,F,F['pop']); return .6,.14
for i in sys.argv[1:]:
    j=json.load(open(f'out3/{i}.json')); D=j['n']/30; x=X(D); d,m=globals()[i](x,j['cuts']); b=verb(x.b,d,m); b=hp(b,26); r=np.sqrt((b**2).mean()); b=np.tanh(b*(.15/r)); b*=.93/abs(b).max(); n=int(.12*SR); b[:,-n:]*=np.linspace(1,0,n); b=b[:,:int(D*SR)]
    w=wave.open(f'snd3/{i}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T*32767).astype('<i2').tobytes()); w.close(); print(i,round(D,2),'rms',round(20*np.log10(np.sqrt((b**2).mean())),1),flush=True)
