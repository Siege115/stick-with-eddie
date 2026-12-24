"""voice.json -> timeline.json (frame-exact shot starts, line times)"""
import json,sys
v=json.load(open(sys.argv[1])); import os
FPS=int(os.environ.get("FPS",60)); lead={1:.5,2:.2,3:.35,4:.45,5:.45,6:.35,7:.15,8:.75,9:.35,10:.25,11:.25,12:.9}; mind={1:6.2,2:9.2,12:15.2}
out=[];t=0
for s in range(1,13):
    c=lead[s];L=[]
    for q in [q for q in v if q["shot"]==s]:
        L.append(dict(text=q["text"],a=round(c,3),b=round(c+q["dur"],3),who=q["who"],file=q["file"]));c+=q["dur"]+q["pause"]
    d=max(c,mind.get(s,0))
    if s==12: d=L[-1]["b"]+.06      # cut to black on "you"
    n=round(d*FPS); out.append(dict(id=s,start=round(t/FPS,4),f0=t,frames=n,dur=n/FPS,lines=L)); t+=n
json.dump(dict(fps=FPS,frames=t,dur=t/FPS,shots=out),open(sys.argv[2],"w"),indent=1); print(t/FPS,[(s["id"],round(s["dur"],2)) for s in out])
