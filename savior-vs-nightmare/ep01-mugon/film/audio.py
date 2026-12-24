"""Sound effects synthesised here; score from score.py (FluidR3 sound bank, MIT licence). Usage: audio.py <timeline.json> <audiodir> <out.wav>"""
import sys,json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000;T=json.load(open(sys.argv[1]));AD=sys.argv[2];N=int((T["dur"]+.02)*SR);r=np.random.default_rng(333)
S={s["id"]:s for s in T["shots"]};st=lambda i:S[i]["start"];L=lambda i,n:(st(i)+S[i]["lines"][n]["a"],st(i)+S[i]["lines"][n]["b"]);end=lambda i:st(i)+S[i]["dur"]
bus={k:np.zeros((N,2)) for k in("voice","fx","music","amb")}
f_=lambda x,lo,hi:sosfilt(butter(2,[lo,hi],"band",fs=SR,output="sos"),x);lp=lambda x,f:sosfilt(butter(2,f,"low",fs=SR,output="sos"),x);hp=lambda x,f:sosfilt(butter(2,f,"high",fs=SR,output="sos"),x)
tt=lambda d:np.arange(int(d*SR))/SR;ns=lambda d:r.standard_normal(int(d*SR))
def fade(x,a=.003,b=.03):
    x=np.array(x,float);na,nb=min(int(a*SR),len(x)//3),min(int(b*SR),len(x)//3);x[:na]*=np.linspace(0,1,na);x[-nb:]*=np.linspace(1,0,nb);return x
def put(b,x,t,g=1,pan=0):
    if x.ndim==1:x=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.41
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),N-i)
    if n>0:bus[b][i:i+n]+=x[:n]*g
def hall(d=2.6,dk=.55,bright=4500):
    x=np.stack([lp(ns(d),bright),lp(ns(d),bright)],1)*np.exp(-tt(d)/dk)[:,None];x[:int(.012*SR)]=0;return x/np.sqrt((x**2).sum(0))
IR=hall()
def wet(x,m=.5,ir=None):
    ir=IR if ir is None else ir;y=np.stack([fftconvolve(x,ir[:,c]) for c in(0,1)],1);d=np.zeros_like(y);d[:len(x)]=x[:,None];return d+y*m*2.2
def drum(p=62,dk=.55,slap=.5,d=1.8):
    t=tt(d);f=p*(1+.85*np.exp(-t*32));ph=2*np.pi*np.cumsum(f)/SR
    x=np.sin(ph)*np.exp(-t/dk)+.42*np.sin(ph*1.59+.5)*np.exp(-t/(dk*.42))+.25*np.sin(ph*2.14)*np.exp(-t/(dk*.28))
    x+=slap*f_(ns(d),180,2600)*np.exp(-t*38)+slap*.35*hp(ns(d),2500)*np.exp(-t*90);return fade(np.tanh(x*1.5),.0008,.2)
def suck(x):                                    # a hit eaten: played backward, rising, then cut dead
    y=x[::-1][-int(.62*SR):];n=len(y);y=y*np.linspace(.1,1,n)**2;w=f_(ns(n/SR+.001)[:n],300,3000)*np.linspace(0,1,n)**3*.35;return fade(y*.8+w,.02,.004)
def click(f=2100,d=.035):return fade(np.sin(2*np.pi*f*tt(d))*np.exp(-tt(d)*160)+.5*hp(ns(d),2500)*np.exp(-tt(d)*240),.0004,.005)
def tick():return fade(f_(ns(.05),2200,6500)*np.exp(-tt(.05)*190)+.3*np.sin(2*np.pi*1500*tt(.05))*np.exp(-tt(.05)*130),.0004,.01)
def step(b=1):return fade(lp(ns(.16),420*b)*np.exp(-tt(.16)*32)*1.4+.16*hp(ns(.16),2000)*np.exp(-tt(.16)*60),.004,.03)
def whoosh(d=.5,lo=250,hi=2600):
    t=tt(d);e=np.sin(np.pi*t/d)**2;return fade((f_(ns(d),lo,hi*.5)*(1-t/d)+f_(ns(d),lo*2,hi)*(t/d))*e,.01,.05)
def glass(d=1.2):
    t=tt(d);x=hp(ns(d),3000)*np.exp(-t*24)*.8
    for i in range(26):
        a=r.uniform(0,.38);f=r.uniform(2300,9200);m=t>a;x[m]+=np.sin(2*np.pi*f*(t[m]-a))*np.exp(-(t[m]-a)*r.uniform(14,45))*r.uniform(.08,.3)
    return fade(x,.0005,.1)
def crackle(d=.7,n=16):
    x=np.zeros(int(d*SR))
    for i in range(n):
        k=int(r.uniform(0,d*.7)*SR*(i>0));q=f_(ns(.06),500,5200)*np.exp(-tt(.06)*r.uniform(60,170))*r.uniform(.3,1);m=min(len(q),len(x)-k);x[k:k+m]+=q[:m]
    return fade(x,.0005,.05)
def strings(fs,d,a=1.,b=1.):                    # low bowed ensemble
    t=tt(d);x=np.zeros((len(t),2))
    for f in fs:
        for j in range(5):
            ph=2*np.pi*np.cumsum(f*(1+r.uniform(-.004,.004)+.0025*np.sin(2*np.pi*(4.6+j*.23)*t+j)))/SR;y=sum(np.sin(ph*k+j)/k**1.25*(1 if k<9 else .4) for k in range(1,14));p=(j-2)/3;x[:,0]+=y*(1-p)/2;x[:,1]+=y*(1+p)/2
    e=np.minimum(1,t/a)*np.minimum(1,(d-t)/b);y=np.stack([lp(x[:,c],1500) for c in(0,1)],1)*e[:,None];return y/np.abs(y).max()
def pad(f,d,a=.5,b=.5):
    t=tt(d);x=sum(np.sin(2*np.pi*f*m*t+q)*g for m,g,q in((1,1,0),(1.007,.8,1),(2.003,.25,2),(3.01,.1,0)))*np.minimum(1,t/a)*np.minimum(1,(d-t)/b);return x*(.75+.25*np.sin(2*np.pi*.4*t))
def beat(g=1):                                  # ba-dum
    x=np.zeros(int(.8*SR))
    for a,p,q in((0,54,1),(.27,47,.72)):
        t=tt(.4);y=np.sin(2*np.pi*np.cumsum(p*(1+.5*np.exp(-t*40)))/SR)*np.exp(-t*13)*q+.1*q*lp(ns(.4),300)*np.exp(-t*40);i=int(a*SR);x[i:i+len(y)]+=y
    return fade(np.tanh(x*1.6),.002,.05)*g
def load(p):
    x,q=sf.read(p,dtype="float64");return resample_poly(x,2,1) if q==24000 else x
# ---- voice
lead=[]
for s in T["shots"]:
    for l in s["lines"]:
        x=load(l["file"]);t=s["start"]+l["a"]
        if l["who"]=="eddie":put("voice",fade(x,.01,.02)/np.abs(x).max()*.5,t);continue
        x=hp(x,60);x=x/np.sqrt((x**2).mean())*.17;x=np.where(np.abs(x)>.42,np.sign(x)*(.42+np.tanh((np.abs(x)-.42)/.3)*.3),x);g={9:.8}.get(s["id"],1);put("voice",fade(x),t,g);lead.append((t,t+l["b"]-l["a"]))
# ---- 1: wheels
t0=0;EV=json.load(open(sys.argv[1].replace("timeline","events")));WT=EV["wheel"];n1,n2=WT["n1"],WT["n2"]
for off,stop,turns,f,p in((.3,n1,WT["ta"],1500,-.2),(.3,n2,WT["tb"],2000,.2)):
    A=2*np.pi/8;g=np.linspace(0,stop,int(stop*2000));u=np.clip((g+off)/(stop+off),0,1);k=np.floor(turns*2*np.pi*(1-u)**WT["pw"]/A);c=g[1:][np.diff(k)!=0]
    q=-1
    for x in c:
        if x-q>.028:put("fx",click(f*r.uniform(.96,1.04)),x,.62,p);q=x
for t,p in((n1,58),(n2,74)):put("fx",wet(drum(p,.4,.8,1.2),.25),t,.62);put("fx",wet(click(700,.2)),t,.5)
put("fx",whoosh(.6,300,4200),end(1)-.5,.8)
# ---- 2: match-up
b2=st(2);put("fx",wet(drum(52,.7,.7),.4),b2,.8);mk=L(2,2)[0]-.25;ek=L(2,4)[0]-.35;put("fx",whoosh(.8),mk,.6);put("fx",wet(drum(66,.5,.8),.4),L(2,2)[0]-.02,.62);put("fx",whoosh(.6),ek,.5);put("fx",wet(drum(58,.5,.8),.35),L(2,4)[0],.55)
put("fx",suck(drum(60)),L(2,1)[1]-.45,.45)
put("fx",whoosh(.6,200,1800),end(2)-.55,.55)
# ---- 3: sounds removed one by one
b3=st(3);tf=L(3,2)[1]-.1;tc=L(3,3)[1]-.15;d=tf-b3;t=tt(d);hum=(np.sin(2*np.pi*60*t)+.6*np.sin(2*np.pi*120*t+1)+.28*np.sin(2*np.pi*180*t)+.12*np.sin(2*np.pi*240*t))*(1+.06*np.sin(2*np.pi*7*t))+.12*lp(ns(d),500)[:len(t)];put("amb",fade(hum,.5,.02),b3,.075,.25)
put("amb",fade(lp(ns(tc-b3),700),.4,.03),b3,.012)
k=b3
while k<tc-.05:put("amb",tick(),k,.42,-.05);k+=.625
for e in EV["steps"]["3"]:
    if e["t"]<tc:put("amb",step(),e["t"],.2+.22*min(1,e["len"]),.12 if e["n"]=="L" else -.12)
# ---- 4,5: silence. only a very faint low tone
put("music",pad(38.9,end(5)-tc+.2,.8,.2),tc,.02)
bus['fx']*=.42
# ---- 6: the drum gets through
b6=st(6);tb=b6+S[6]["lines"][1]["b"]-.05
for i in(0,.6,1.2):
    x=L(6,0)[0]+.2+i
    if x<tb-.4:put("fx",lp(drum(55,.5,.1),110),x,.12+.05*i)
put("fx",whoosh(.42,120,1500),tb-.42,.3);BIG=wet(drum(50,1.0,1.1,2.6)+np.pad(drum(100,.3,.9,.9),(0,int(1.7*SR)))*.5,.6);BIG=np.tanh(BIG/np.abs(BIG).max()*3.2);put("fx",BIG,tb,.95);put("fx",wet(crackle(.8,22),.3),tb+.03,.5)
# ---- 7,8: fight
s7=S[7]["lines"];b7=st(7);h1=b7+s7[0]["a"]+.62;e1=h1+.42;sw=b7+s7[2]["a"]-.75;h2=b7+s7[2]["a"]+.62;g2=b7+s7[3]["a"];sl=g2+.72
b8=st(8);hb=b8+S[8]["lines"][0]["a"]+.02;e8=hb+.95;ck=b8+S[8]["lines"][1]["a"]+.12;stp=L(8,3)[0]
for t,g,p in((h1,1.05,54),(h2,1.15,50)):
    put("fx",whoosh(.4,200,2000),t-.4,.4);D=wet(drum(p,.8,1,2),.5);n=int(.42*SR) if t==h1 else int(.3*SR);D=D[:n];D[-600:]*=np.linspace(1,0,600)[:,None];put("fx",D,t,g*.55);put("fx",suck(drum(p,.8,1,2)),t+n/SR-.12,.75)
put("fx",whoosh(.5,150,1400),sw-.05,.7,.4);put("fx",whoosh(.45,400,3200),sw+.25,.35,-.2);put("fx",crackle(.5,10),h2+.02,.4);put("fx",whoosh(.4,150,1700),sl-.36,.8,.3);cl=wet(f_(ns(.5),900,5200)*np.exp(-tt(.5)*22)+sum(np.sin(2*np.pi*f*tt(.5))*np.exp(-tt(.5)*9) for f in(620,1370,2210))*.25,.4);put("fx",cl,sl,.6);put("fx",f_(ns(.6),200,1500)*np.linspace(1,0,int(.6*SR))**1.5,sl+.03,.28);put("fx",pad(36,1.2,.4,.5),g2+.1,.3)
put("fx",whoosh(.5,150,1800),hb-.5,.6);put("fx",(lambda D:D*np.r_[np.ones(int(.8*SR)),np.linspace(1,0,int(.12*SR)),np.zeros(len(D)-int(.8*SR)-int(.12*SR))][:,None])(wet(drum(46,1.1,1.2,2.6),.6)),hb,.75);put("fx",suck(drum(46,1.1,1.2)),e8-.25,1.0);put("fx",wet(crackle(.6,18),.35),ck,.95);put("fx",wet(drum(88,.1,.2,.4),.2),ck,.4)
# ---- 9: one heartbeat
b9=st(9);k=b9+.2+1.02
while k<end(9)-.25:put("fx",beat(),k,.8);k+=1.02
# ---- 10: heartbeat becomes music
b10=st(10);c0=b10+S[10]["lines"][1]["a"]+.25;put("fx",beat(),b10+.05,.8);i=0;k=c0;TOT=end(10)-c0
while k<end(10)-.05:
    p=(k-c0)/TOT;put("fx",beat(),k,.5)
    for a,g in((0,1),(.27,.7)):put("fx",wet(drum(72-10*p,.22+.35*p,.25+.5*p,1.2),.25+.3*p),k+a,(.22+.28*p)*g)
    if 0<i<5:put("fx",suck(drum(72)),k+.62,.16)
    i+=1;k+=1.02
q=TOT/4
# ---- 11: every stolen sound at once
b11=st(11);hb=b11+.95;put("fx",pad(40,.8,.5,.02),b11,.35);put("fx",whoosh(.6,200,2600),hb-.62,.7);put("fx",BIG,hb,.85);put("fx",wet(drum(66,.8,1.1,2.2),.6),hb+.02,.4)
for a,g,p in((.12,.8,-.5),(.3,.55,.5),(.62,.4,.1)):put("fx",wet(glass(),.4),hb+a,g,0 if 1 else p)
for j in range(18):put("fx",step(1.6),hb+.2+j*.13+r.uniform(-.02,.02),.55*np.exp(-j*.09),r.uniform(-.7,.7))
for j in range(22):put("fx",tick(),hb+.15+j*.115,.8*np.exp(-j*.07),r.uniform(-.8,.8))
sc=load(AD+"/scream.wav");sc=sc/np.abs(sc).max();put("fx",wet(sc,.8),hb+.22,.42);put("fx",wet(resample_poly(sc,5,4),.8),hb+.5,.22)
t=tt(2.4);put("fx",(np.sin(2*np.pi*60*t)+.6*np.sin(2*np.pi*120*t)+.3*np.sin(2*np.pi*180*t))*np.minimum(1,t/.1)*np.exp(-t*1.1),hb+.15,.22);put("fx",wet(crackle(1.2,40),.4),hb+.12,.7)
# ---- 12: morning
b12=st(12);bed=L(12,6)[0];wh=L(12,7)[0];d=wh-b12-.1;put("amb",fade(lp(ns(d),500),1.0,1.4),b12,.02)
def bird(k):
    d=.09+.05*(k%3);t=tt(d);f=2900+500*(k%4)+900*np.sin(np.pi*t/d*(1+k%2))+260*np.sin(2*np.pi*34*t);return fade(np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d),.004,.02)
k=b12+.35;j=0
while k<bed-.4:
    for q in range(2+j%4):put("amb",wet(bird(j+q),.18,hall(.8,.15)),k+q*.15,.1+.05*(j%2),[-.6,.4,.7,-.2][j%4])
    k+=.75+.5*r.random();j+=1
d=bed-L(12,2)[0]+.6;t=tt(d);tr=lp(ns(d),240)*(.6+.4*np.sin(2*np.pi*.21*t));put("amb",fade(tr,1.0,1.2),L(12,2)[0]-.35,.075)
for a,f in((.35,392),(.75,392)):t=tt(.2);put("amb",fade(lp(np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.26*t)),900)),L(12,2)[0]+a,.016,.6)
# ---- score: orchestra, cut dead wherever he eats the sound
import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import score
b11=st(11);KM=dict(n1=n1,n2=n2,b2=b2,mk=mk,ek=L(2,4)[0]-.1,e2=end(2),b3=b3,tf=tf,tb=tb,h1=h1,e1=e1,sw=sw,h2=h2,g2=g2,sl=sl,b8=b8,hb=b8+S[8]["lines"][0]["a"]+.02,stp=stp,c0=c0,e10=end(10),b11=b11,x11=b11+.95,e11=end(11),b12=st(12),no=L(12,5)[0],bed=L(12,6)[0],wh=L(12,7)[0])
Q=score.compose(KM);LV=dict(low=.8,low2=.7,str=.62,brass=.78,choir=.8,perc=1.05,soft=.62)
from concurrent.futures import ThreadPoolExecutor as TP
with TP(4) as ex:stems=dict(ex.map(lambda k:(k,Q.play(k,T["dur"],1.0 if k in("soft","low2","choir") else .8)),Q.q))
mus=sum(stems[k]*LV[k] for k in stems);cut=np.ones(N)
def hush(a,b,rin=.03,rout=.02):
    i,j=int(a*SR),int(b*SR);x=int(rout*SR);y=int(rin*SR);cut[i:j]=0;cut[i-x:i]*=np.linspace(1,0,x);cut[j:j+y]*=np.linspace(0,1,y)
hush(tc-.05,tb-.005,.004,.25);hush(e1,e1+.72);hush(h2+.32,h2+.82);hush(sl-.06,sl-.004,.003);hush(e8-.08,e8+.55,.6);hush(stp,c0-.01,.01,.03);hush(b11+.9,b11+.945,.003);hush(L(12,5)[0]-.12,L(12,5)[0]+.0,.02,.12);hush(L(12,7)[0]-.3,T["dur"],.01,.5)
mus*=cut[:,None];ref=np.sqrt((mus[int(tb*SR):int(h1*SR)]**2).mean());bus["music"]+=mus/ref*.2
# ---- mix: duck under narration, limiter
sp=lambda x:f_(x.mean(1),300,4000);BED=bus["music"]+bus["amb"]
def ducked(gs):
    g=np.ones(N)
    for (a,b),q in zip(lead,gs):g[int(max(0,a-.05)*SR):int((b+.08)*SR)]=q
    w=np.hanning(int(.16*SR));g=fftconvolve(g-1,w/w.sum(),"same")+1;g[int((tb-.02)*SR):int((tb+.8)*SR)]=1;return g
gs=[.42]*len(lead);V_=sp(bus["voice"]*.8)
for it in range(5):                              # every line must sit at least 9 dB over the rest in the speech band
    g=ducked(gs);R_=sp((bus["fx"]*(.25+.75*g[:,None])+BED*g[:,None])*.62);w_=[]
    for k_,(a,b) in enumerate(lead):
        i,j=int(a*SR),int(b*SR);d_=10*np.log10((V_[i:j]**2).mean()/((R_[i:j]**2).mean()+1e-12));w_.append((round(float(d_),1),round(a,1)))
        if it<4 and d_<9:gs[k_]=max(.08,gs[k_]*10**((d_-9.5)/20))
print("voice over bed dB, lowest first",sorted(w_)[:6])
m=bus["voice"]*.8+(bus["fx"]*(.25+.75*g[:,None])+(bus["music"]+bus["amb"])*g[:,None])*.62
pk=np.max(np.abs(m),1);from scipy.ndimage import maximum_filter1d,uniform_filter1d
G=np.minimum(1,.7/np.maximum(maximum_filter1d(pk,int(.01*SR)),1e-6));G=uniform_filter1d(G,int(.006*SR));m*=G[:,None];m[:48]*=np.linspace(0,1,48)[:,None];m[-96:]*=np.linspace(1,0,96)[:,None]
sf.write(sys.argv[3],m,SR,subtype="PCM_24")
def rms(a,b):x=m[int(a*SR):int(b*SR)];return round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1)
print("first drum",rms(tb,tb+.4),"| loudest before it",max(rms(a,a+.4) for a in np.arange(0,tb-.45,.1)),"| silence gap S4",rms(L(4,1)[1]+.1,L(4,2)[0]-.05),"| mean limiter dB",round(20*np.log10(G.min()),1))

for s in T["shots"]:
    x,y=s["start"],s["start"]+s["dur"];q=G[int(x*SR):int(y*SR)];print(s["id"],"rms",rms(x,y),"peak400ms",max(rms(k,k+.4) for k in np.arange(x,y-.4,.1)),"limiter",round(20*np.log10(q.min()),1),"| >3dB for",round((q<.7).mean()*s["dur"],2),"s")

