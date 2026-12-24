"""Narration + Eddie's last whisper with the free local Kokoro voice. Usage: voice.py <outdir>"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter
from kokoro_onnx import Kokoro
out=sys.argv[1]
# (shot, line, speed, pause after)
L=[
(1,"Something hunts you tonight.",.95,.25),(1,"Something else might save you.",.95,.3),
(2,"Mugon.",.85,.2),(2,"He eats every sound you make.",.97,.35),(2,"Hibiki.",.85,.2),(2,"Her drum can break a mountain.",.97,.3),(2,"Make it to morning?",.97,.3),
(3,"It's three thirty-three A.M.",.97,.25),(3,"Eddie comes down for water.",.97,.35),(3,"The fridge stops humming.",.95,.4),(3,"The clock stops ticking.",.93,.5),
(4,"He drops his glass.",.95,.45),(4,"It shatters.",.92,.5),(4,"And he doesn't hear a thing.",.82,.55),(4,"Something behind him swallowed it.",.9,.6),
(5,"He runs.",.98,.25),(5,"No footsteps.",.95,.4),(5,"He screams.",.98,.3),(5,"Nothing.",.88,.5),(5,"One more breath, and Mugon takes that too.",.95,.5),
(6,"Then, one sound gets through.",.93,.7),(6,"A drum.",.85,1.9),
(7,"She hits him with a thunderclap.",1.0,.5),(7,"He eats it.",.93,.6),(7,"She hits harder.",1.0,.8),(7,"He grows.",.85,1.3),
(8,"Every strike feeds him.",.97,.4),(8,"Her drum cracks.",.95,.5),(8,"So she does the one thing no warrior does.",.95,.6),(8,"She stops.",.78,.9),
(9,"She puts her ear to Eddie's chest.",.88,.6),(9,"One sound Mugon hasn't eaten.",.85,.8),
(10,"His heartbeat.",.88,.6),(10,"She drums it.",.95,.5),(10,"He swallows it.",.95,.5),(10,"But it keeps coming.",.97,.4),(10,"And coming.",.97,.5),(10,"He can't finish it.",.95,.7),
(11,"Every sound he ever stole comes out at once.",1.0,2.2),
(12,"Morning.",.9,.5),(12,"Birds.",.9,.4),(12,"Traffic.",.9,.4),(12,"Eddie made it.",.92,.6),(12,"He opens his mouth to say thank you.",.93,.5),(12,"Nothing comes out.",.88,.8),(12,"Then, from under the bed, in his own voice...",.88,.7),
]
k=Kokoro("models/kokoro-v1.0.onnx","models/voices-v1.0.bin")
nv="am_michael"   # the channel's narrator (same voice and speed as src/tts.py)
def trim(x,sr):
    e=np.convolve(np.abs(x),np.ones(240)/240,'same'); i=np.where(e>e.max()*.03)[0]
    return x[max(0,i[0]-int(.02*sr)):i[-1]+int(.06*sr)]
info=[]
# "Hibiki" = hee-BEE-kee, three clear "ee" vowels. She is said in one breath with her next line, then split at the pause.
HIB="hibˈiːki."; NEXT="hɜː dɹˈʌm kæn bɹˈeɪk ɐ mˈaʊntɪn."
def split(x,sr):
    n=int(.02*sr); e=np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0,len(x)-n,n)]); lo=int(.3/.02); hi=int(1.5/.02)
    q=e<e.max()*.05; best=(0,0); j=lo
    while j<min(hi,len(q)):
        if q[j]:
            m=j
            while m<len(q) and q[m]: m+=1
            if m-j>best[1]: best=(j,m-j)
            j=m
        j+=1
    c=(best[0]+best[1]//2)*n; return x[:c],x[c:]
hib=her=None
SLOW={"And he doesn't hear a thing.":.88,"She stops.":.86,"Nothing.":.94}
for i,(s,t,v,p) in enumerate(L):
    v=SLOW.get(t,.94 if s==9 else 1.0)
    if t=="Hibiki.":
        x,sr=k.create(HIB+" "+NEXT,voice=nv,speed=1.0,lang="en-us",is_phonemes=True); x,her=split(x,sr)
    elif t.startswith("Her drum can"): x=her
    else: x,sr=k.create(t,voice=nv,speed=v,lang="en-us")
    x=trim(x,sr)
    f=f"{out}/n{i:02d}.wav"; sf.write(f,x,sr); info.append(dict(shot=s,text=t,file=f,dur=len(x)/sr,pause=p,who="narrator"))
# whisper: Eddie's own voice, vocal pitch replaced by breath noise (LPC envelope on noise)
x,sr=k.create("Something hunts you tonight.",voice="am_puck",speed=.82,lang="en-us"); x=trim(x,sr)
def whisper(x,o=26,n=720):
    h=n//4; w=np.hanning(n); y=np.zeros(len(x)+n); r=np.random.default_rng(3)
    pre=lfilter([1,-.95],1,x)
    for a in range(0,len(pre)-n,h):
        f=pre[a:a+n]*w; R=np.correlate(f,f,'full')[n-1:n+o]; 
        if R[0]<1e-7: continue
        R[0]*=1.0005; M=np.array([[R[abs(p-q)] for q in range(o)] for p in range(o)]); c=np.linalg.solve(M,R[1:o+1])
        g=np.sqrt(max(R[0]-c@R[1:o+1],1e-9)/n*2.6); y[a:a+n]+=lfilter([g],np.r_[1,-c],r.standard_normal(n))*w*.6
    y=lfilter([1],[1,-.75],y); return y[:len(x)]/np.abs(y).max()*.7
w=whisper(x); sf.write(f"{out}/whisper.wav",w,sr)
info.append(dict(shot=12,text="Something hunts you tonight.",file=f"{out}/whisper.wav",dur=len(w)/sr,pause=0,who="eddie"))
json.dump(info,open(f"{out}/voice.json","w"),indent=1)
x,sr=k.create("Aaaaaahh!",voice="am_puck",speed=.75,lang="en-us"); sf.write(f"{out}/scream.wav",trim(x,sr),sr)
import collections; d=collections.defaultdict(float)
for q in info: d[q["shot"]]+=q["dur"]+q["pause"]
print({a:round(b,2) for a,b in d.items()},"total",round(sum(d.values()),1))
