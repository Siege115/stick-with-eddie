"""score.py: the orchestral score, written here note by note and played by FluidSynth with the FluidR3 GM sound bank (MIT licence).
render(T, marks) -> {stem: stereo array}. All times are film seconds, so every hit lands on the picture."""
import struct,subprocess,tempfile,os,numpy as np,soundfile as sf
SR=48000;SF="/usr/share/sounds/sf2/FluidR3_GM.sf2"
P=dict(str=48,trem=44,choir=52,ooh=53,brass=61,horn=60,bone=57,tuba=58,timp=47,taiko=116,piano=0,bass=43,cello=42,cel=8,vib=11)
N=dict(C=0,Db=1,D=2,Eb=3,E=4,F=5,Gb=6,G=7,Ab=8,A=9,Bb=10,B=11)
def n(s):return N[s[:-1]]+12*(int(s[-1])+1)
class Score:
    def __init__(s):s.q={}
    def add(s,stem,inst,t,d,p,v,pan=64):
        for x in(p if isinstance(p,(list,tuple))else[p]):s.q.setdefault(stem,[]).append((t,d,inst,n(x) if isinstance(x,str) else x,int(max(1,min(127,v))),pan))
    def exp(s,stem,inst,t,d,a,b):                      # swell: expression ramp on that instrument
        for i in range(int(d*20)+1):s.q.setdefault(stem,[]).append((t+i/20,None,inst,int(a+(b-a)*(i/(d*20))),0,0))
    def play(s,stem,dur,gain=.55,rev=1):
        ch={};ev=[]
        for t,d,inst,p,v,pan in s.q.get(stem,[]):
            if inst=="kit":c=9
            else:
                if inst not in ch:c=len(ch)+(len(ch)>=9);ch[inst]=c;ev+=[(0,0,bytes([0xC0|c,P[inst]])),(0,0,bytes([0xB0|c,91,int(85*rev)])),(0,0,bytes([0xB0|c,7,110]))]
                c=ch[inst]
            k=lambda x:max(0,int(round(x*960)))
            if d is None:ev.append((k(t),1,bytes([0xB0|c,11,max(0,min(127,p))])))
            else:ev+=[(k(t),2,bytes([0x90|c,p,v])),(k(t+d),0,bytes([0x80|c,p,0]))]
        ev.sort(key=lambda e:(e[0],e[1]));o=b"";last=0
        def vl(x):
            b=[x&127];x>>=7
            while x:b.append(x&127|128);x>>=7
            return bytes(b[::-1])
        for t,_,b in ev:o+=vl(t-last)+b;last=t
        o+=vl(int(1.5*960))+b"\xff\x2f\x00";mid=b"MThd"+struct.pack(">IHHH",6,0,1,480)+b"MTrk"+struct.pack(">I",len(o))+o
        with tempfile.TemporaryDirectory() as d:
            open(d+"/a.mid","wb").write(mid);subprocess.run(["fluidsynth","-ni","-r",str(SR),"-g",str(gain),"-o","synth.reverb.room-size=0.82","-o","synth.reverb.level=0.75","-o","synth.polyphony=512","-F",d+"/a.wav",SF,d+"/a.mid"],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);x,_=sf.read(d+"/a.wav")
        L=int((dur+.02)*SR);y=np.zeros((L,2));m=min(L,len(x));y[:m]=x[:m];return y
CH=dict(Dm=("D","F","A"),Bb=("Bb","D","F"),Gm=("G","Bb","D"),A=("A","Db","E"),C=("C","E","G"),F=("F","A","C"),Eb=("Eb","G","Bb"),D=("D","Gb","A"),G=("G","B","D"))
def compose(k):
    """k: dict of film times"""
    S=Score();a=S.add
    def tut(t,v=1,root="D"):                             # full-orchestra hit
        a("brass","bone",t,1.3,[root+"2",root+"3"],118*v);a("brass","tuba",t,1.5,[root+"1",root+"2"],122*v);a("brass","horn",t,1.1,[root+"3"],110*v);a("low","bass",t,1.2,[root+"1",root+"2"],118*v)
        a("perc","timp",t,.8,[root+"2"],122*v);a("perc","taiko",t,.8,[43,50],125*v);a("perc","kit",t,1,[49,35],108*v)
    def ost(t0,t1,chs,step,v0,v1,oc=3,bar=8):            # driving string figure
        i=0;t=t0
        while t<t1-.02:
            c=CH[chs[min(len(chs)-1,int(i//bar)%len(chs))]];p=[c[0],c[0],c[2],c[0],c[1],c[0],c[2],c[1]][i%8];u=(t-t0)/max(.01,t1-t0);v=v0+(v1-v0)*u+(12 if i%4==0 else 0)
            a("str","str",t,step*.72,[p+str(oc),p+str(oc+1)],v);a("low","cello",t,step*.8,[c[0]+str(oc-1)],v*.95)
            t+=step;i+=1
    def drums(t0,t1,step,v0,v1,pat="x..x..x.x.x.x.xx"):
        i=0;t=t0
        while t<t1-.02:
            u=(t-t0)/max(.01,t1-t0);v=v0+(v1-v0)*u;c=pat[i%len(pat)]
            if c=="x":a("perc","taiko",t,.5,[40 if i%8 else 36,45],v*(1 if i%8 else 1.12));a("perc","timp",t,.3,["D2"],v*.6) if i%8==0 else None
            elif i%2==0:a("perc","kit",t,.3,[41 if i%4 else 43],v*.5)
            t+=step;i+=1
    # 1 - the wheels: a held breath, then two locks
    n1,n2,b2=k["n1"],k["n2"],k["b2"]
    a("str","trem",0,b2+.2,["D3","A3","D4"],88);S.exp("str","trem",0,n1,34,96);S.exp("str","trem",n1,.5,60,70);S.exp("str","trem",n1+.5,b2-n1-.5,70,127);a("low","bass",0,b2,["D1","D2"],92);ost(.0,n1-.05,["Dm"],.147,34,66,3);ost(n1+.12,n2-.08,["Dm","Eb"],.147,52,88,3);tut(n1,.86,"D");tut(n2,.97,"F")
    drums(n2+.22,b2-.05,.11,60,112,"x.x.xxxxxxxxxxxx");a("choir","choir",n2,b2-n2+.1,["D4","F4","A4"],96)
    # 2 - match-up: him, her, him against her
    mk,ek,e2=k["mk"],k["ek"],k["e2"];st=.147
    tut(b2,1,"D");ost(b2+.294,mk-.1,["Dm","Eb"],st,66,84,2,8);drums(b2+.294,mk-.1,st,74,96)
    a("choir","choir",b2+.05,mk-b2-.1,["D3","A3","Eb4"],92);a("brass","bone",b2+1.3,1.2,["Eb2","Bb2"],88);a("brass","tuba",b2+1.3,1.2,["Eb1"],92)
    tut(mk,.95,"Bb");c=["Bb","C","Dm","Dm"];ost(mk+.147,ek-.05,c,st,84,104,3,4);drums(mk+.147,ek-.05,st,88,112)
    for i,(p,d) in enumerate([("D4",.44),("F4",.44),("A4",.62),("G4",.3),("A4",.9)]):a("brass","horn",mk+[0,.44,.88,1.5,1.8][i],d,[p,p[:-1]+"3"],110);a("brass","brass",mk+[0,.44,.88,1.5,1.8][i],d,[p],86)
    a("choir","choir",mk+.88,ek-mk-.9,["A3","D4","F4"],96)
    tut(ek,.82,"D");a("str","trem",ek+.1,e2-ek+.2,["A3","Bb3"],84);a("low","bass",ek,e2-ek,["D1"],84);drums(e2-.72,e2-.02,.09,60,110,"x")
    # 3 - the kitchen: a music box that stops when the clock stops
    b3,tf=k["b3"],k["tf"]
    for i,p in enumerate(["A5","F5","D5","E5","A4"]):
        t=b3+.9+i*.95
        if t<tf-.4:a("soft","cel",t,.9,[p],46-3*i)
    a("soft","ooh",b3+.2,tf-b3-.4,["D3","A3"],34)
    # 6 to 8 - battle. Every time he eats a hit the music is bitten off, then comes back higher
    tb,h1,e1,sw,h2,g2,sl,b8,hb,stp=(k[x] for x in("tb","h1","e1","sw","h2","g2","sl","b8","hb","stp"));s=.136
    tut(tb,1,"D");a("choir","choir",tb+.03,1.5,["D4","A4","D5"],112);ost(tb+.68,h1-.35,["Dm","Dm","Bb","C"],s,70,102,3,8);drums(tb+.41,h1-.4,s,86,118)
    a("brass","horn",tb+1.1,.9,["D3","A3"],96);a("brass","bone",tb+2.0,max(.4,h1-tb-2.4),["Bb2","F3"],100)
    tut(h1,1,"D")
    ost(e1+.75,h2-.2,["Gm","Gm","A","A"],s,84,112,3,8);drums(e1+.75,h2-.2,s,96,122);a("brass","bone",sw,.8,["G2","D3"],108);a("brass","horn",sw+.55,h2-sw-.7,["Bb3","Db4"],108);a("choir","choir",e1+.8,h2-e1-1.0,["G3","D4","Bb4"],98)
    tut(h2,1,"G");ost(h2+.85,sl-.1,["Bb","C"],s,96,118,3,4);drums(h2+.85,sl-.08,s,108,124,"x.xxx.xxx.xxxxxx");tut(sl,1,"A");a("choir","choir",sl,1.5,["A3","E4","A4","Db5"],112);drums(sl+.27,hb-.2,s,100,122,"x.x.x.xxxxxxxxxx");a("str","trem",sl+.2,hb-sl-.25,["A3","E4","A4"],112)
    tut(hb,1,"D");tut(hb+.02,.9,"D");a("choir","choir",hb,.85,["D4","A4","D5","F5"],118)
    a("str","str",hb+1.7,stp-hb-1.7,["D3","A3"],62);a("low","cello",hb+1.7,stp-hb-1.7,["D2"],74);a("choir","ooh",hb+1.9,stp-hb-2.0,["D4","F4"],58)
    for i,p in enumerate(["A4","G4","F4","E4","D4"]):
        t=hb+2.1+i*.98
        if t<stp-.3:a("soft","cello",t,.95,[p[:-1]+"3"],78)
    # 10 - his heartbeat becomes the song
    c0,e10=k["c0"],k["e10"];B=1.02;nb=int((e10-c0)/B)+1;prog=["Dm","Dm","Bb","Bb","F","C","Bb","C"]
    for i in range(nb):
        t=c0+i*B
        if t>=e10-.02:break
        d=min(B,e10-t);u=i/max(1,nb-1);c=CH[prog[i%8]]
        a("low","bass",t,d*.98,[c[0]+"1",c[0]+"2"],58+58*u);a("low","cello",t,d*.98,[c[0]+"2",c[2]+"2"],54+54*u)
        if i>=1:
            for j in range(4 if i<4 else 8):
                q=t+j*B/(4 if i<4 else 8)
                if q<e10-.03:a("str","str",q,B/9,[c[[0,2,1,2][j%4]]+"3",c[[0,2,1,2][j%4]]+"4"],50+58*u+(8 if j%4==0 else 0))
        if i>=2:a("choir","ooh" if i<4 else "choir",t,d,[c[0]+"4",c[1]+"4",c[2]+"4"],46+66*u)
        if i>=3:a("brass","horn",t,d,[c[0]+"3",c[2]+"3"],54+62*u)
        if i>=5:a("brass","bone",t,d*.9,[c[0]+"2",c[2]+"2"],104);a("brass","brass",t,d,[c[1]+"4",c[2]+"4"],96)
        if i>=2:
            for j,g in((0,1),(.27,.8),(.51,.55),(.765,.7))+(((.38,.5),(.64,.55),(.89,.6)) if i>=5 else ()):
                if t+j<e10-.03:a("perc","taiko",t+j,.4,[36,43],(58+66*u)*g)
    for i,p in enumerate(["D5","E5","F5","A5","G5","A5"]):
        t=c0+(2+i)*B
        if t<e10-.1:a("str","str",t,B*.98,[p,p[:-1]+"4"],66+9*i)
    b11,x=k["b11"],k["x11"];a("str","trem",b11,x-b11-.03,["A3","E4","A4","Db5"],118);a("low","bass",b11,x-b11-.03,["A1"],110);drums(b11,x-.04,.085,80,125,"x");a("brass","horn",b11,x-b11-.05,["A3","E4"],112);a("choir","choir",b11,x-b11-.04,["A4","Db5","E5"],110)
    # 11 - everything he stole comes home: D major
    e11=k["e11"];tut(x,1,"D")
    for i,(c,o) in enumerate((("D","Gb5"),("G","G5"),("D","A5"))):
        t=x+i*1.25;d=1.28 if i<2 else max(1.4,e11-t+1.0);q=CH[c];a("brass","brass",t,d,[q[0]+"4",q[1]+"4",q[2]+"4"],112-6*i);a("brass","bone",t,d,[q[0]+"2",q[2]+"3"],112-6*i);a("choir","choir",t,d,[q[0]+"4",q[1]+"4",q[2]+"4",o],120-6*i);a("str","str",t,d,[q[0]+"4",q[2]+"4",o,q[0]+"5"],112-8*i);a("low","bass",t,d,[q[0]+"1",q[0]+"2"],110);a("perc","timp",t,.8,[q[0]+"2"],110);a("perc","kit",t,1.5,[49],92-10*i)
        for j in range(8):
            if i<2:a("perc","taiko",t+j*.156,.3,[38,45],(108 if j%4==0 else 74)-10*i)
    # 12 - morning, a little too perfect; then it goes wrong
    b12,no,bed=k["b12"],k["no"],k["bed"]
    for i,(p,l) in enumerate((("Gb5","D3"),("E5",None),("D5","G3"),("B4",None),("A4","D3"),("D5",None),("E5","A3"),("Gb5",None))):
        t=b12+.7+i*.82
        if t<no-.25:a("soft","piano",t,1.6,[p],58);a("soft","piano",t,2.2,[l,l[0]+"4"],44) if l else None
    a("soft","str",b12+.3,no-b12-.5,["D3","A3","Gb4"],50);a("soft","piano",no+.02,2.4,["Eb4","D4"],52);a("low2","bass",bed+.2,k["wh"]-bed-.3,["D1","Eb1"],64)
    return S
