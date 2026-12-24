// Body paths and hit times shared by the picture (film.js) and the sound (events.mjs)
import {key,lerp,ss} from './core.js';
import {plan} from './gait.js';
export const WT={n1:2.35,n2:4.55,ta:.85,tb:1.45,pw:1.9};
export const wheelTimes=()=>WT;
export function paths(sh){const L=sh.lines;
  if(sh.id==3){const z=t=>key(t,[[0,-4.9],[.6,-4.35,'l'],[5.6,2.45,'l'],[6.3,3.0,'o']]),x=t=>lerp(-.28,.42,ss(3.4,6.0,t)),ry=t=>Math.atan2(x(t+.12)-x(t-.12),Math.max(.12,z(t+.12)-z(t-.12)))*.8-.5*ss(5.9,6.7,t);const root=t=>({x:x(t),z:z(t),ry:ry(t)});return{root,feet:plan(root,()=>({L:{x:.1,z:0,ry:.1},R:{x:-.1,z:0,ry:-.1}}),sh.dur,{swing:.37,lift:.12})}}
  if(sh.id==4){const td=L[0].a+.35,th=td+.42;return{td,th,root:()=>({x:0,z:3.2,ry:0}),feet:plan(()=>({x:0,z:3.2,ry:0}),t=>({L:{x:.12,z:.03-.2*ss(th+.1,th+.12,t),ry:.12},R:{x:-.13,z:0-.16*ss(th+.1,th+.12,t),ry:-.14}}),sh.dur,{swing:.2,lift:.16})}}
  if(sh.id==7){const h1=L[0].a+.62,eat1=h1+.42,sw=L[2].a-.75,h2=L[2].a+.62,g2=L[3].a,sl=g2+.72;const hz=t=>key(t,[[sw-.5,0],[sw+.3,-1.75,'s'],[h2-.24,-2.95,'o'],[h2+.4,-2.95],[g2+.12,-.2],[sl-.02,-.2],[sl+.62,1.35,'o']]),hx=t=>key(t,[[sw-.5,0],[sw+.2,1.12],[h2-.24,1.2],[h2+.4,1.2],[g2+.12,.1]]);
    const hroot=t=>({x:hx(t),z:hz(t),ry:Math.PI-.5*(ss(sw-.5,sw-.25,t)-ss(sw+.05,sw+.3,t))});const run=plan(hroot,t=>{const k=ss(sw-.55,sw-.45,t);return{L:{x:lerp(.4,.14,k),z:lerp(.16,0,k),ry:.2*(1-k)},R:{x:lerp(-.38,-.14,k),z:lerp(-.26,0,k),ry:-.2*(1-k)}}},sw+.4,{swing:.17,lift:.22});
    const er=t=>({x:lerp(-1.35,-.1,ss(sw,g2,t)),z:2.9,ry:Math.PI});const ef=plan(er,()=>({L:{x:.2,z:.16,ry:.2},R:{x:-.2,z:-.14,ry:-.2}}),sh.dur,{swing:.26,lift:.12});return{h1,eat1,sw,h2,g2,sl,hroot,run,er,ef}}
  if(sh.id==8){const lo=L[2].a+.3,st=L[3].a;return{feet:plan(()=>({x:0,z:0,ry:Math.PI}),t=>{const k=ss(lo+.5,lo+.9,t);return{L:{x:lerp(.4,.17,k),z:lerp(.16,.03,k),ry:.25},R:{x:lerp(-.38,-.17,k),z:lerp(-.26,-.03,k),ry:-.25}}},sh.dur,{swing:.42,lift:.09})}}
}
