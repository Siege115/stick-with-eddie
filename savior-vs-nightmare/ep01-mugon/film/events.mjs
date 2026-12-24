// events.mjs: writes events.json (footsteps, wheel stops, landings) from the same paths the picture uses, so sound can never drift from it
import fs from 'node:fs';const tl=JSON.parse(fs.readFileSync(new URL('timeline.json',import.meta.url)));
globalThis.document??={createElement:()=>({getContext:()=>null})};
const {paths,WT}=await import('./paths.js');const o={wheel:WT,steps:{}};for(const id of[3,4,7,8]){const sh=tl.shots[id-1],p=paths(sh);const pick=(P,who,lo=0,hi=sh.dur)=>P.steps.filter(s=>s.t>=lo&&s.t<hi).map(s=>({t:+(sh.start+s.t).toFixed(3),who,len:+s.len.toFixed(2),n:s.n}));o.steps[id]=id==7?[...pick(p.run,'h',p.sw-.6,p.sw+.3),...pick(p.ef,'e')]:pick(p.feet,id==8?'h':'e')}
fs.writeFileSync(new URL('events.json',import.meta.url),JSON.stringify(o));for(const k in o.steps)console.log('shot',k,o.steps[k].length,'steps')
