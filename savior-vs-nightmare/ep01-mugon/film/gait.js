// Footsteps. plan() turns a body path into real planted steps: a foot on the floor stays locked to one world spot until it lifts.
import {clamp,lerp,ss} from './core.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const BALL=.1,DROP=.062,HEEL=.05; // ankle to ball of foot / heel (m)
// root(t)->{x,z,ry}; home(t)->{L:{x,z,ry},R:{...}} wanted stance in body space; o.swing = seconds per step
export function plan(root,home,T,o={}){
  const D=1/240,sw=typeof o.swing=='function'?o.swing:()=>o.swing??.34,W=(t,n)=>{const r=root(t),h=home(t)[n],c=Math.cos(r.ry),s=Math.sin(r.ry);return{x:r.x+h.x*c+h.z*s,z:r.z-h.x*s+h.z*c,y:r.ry+(h.ry??0)}};
  const F={L:{p:W(0,'L'),segs:[],end:-1},R:{p:W(0,'R'),segs:[],end:-1}};
  for(let t=0;t<T;t+=D){
    const a=root(Math.max(0,t-.05)),b=root(t+.05),sp=Math.hypot(b.x-a.x,b.z-a.z)/.1,d=sw(t)*(sp>.3?1:1.05);
    const busy=['L','R'].find(n=>F[n].end>t);if(busy&&F[busy].end-t>d*(o.overlap??.0))continue;
    let best=null,be=sp>.25?.05:(o.th??.055);
    for(const n of['L','R']){if(F[n].end>t)continue;if(n==F.last&&t-F[n].end<d*.5)continue;const to=W(Math.min(T+1,t+d+(sp>.25?d*.55:0)),n),e=Math.hypot(to.x-F[n].p.x,to.z-F[n].p.z)+.14*Math.abs(wrap(to.y-F[n].p.y));if(e>be){be=e;best=[n,to]}}
    if(best){const[n,to]=best,len=Math.hypot(to.x-F[n].p.x,to.z-F[n].p.z);F[n].segs.push({t0:t,t1:t+d,a:{...F[n].p},b:to,len});F[n].p=to;F[n].end=t+d;F.last=n}
  }
  const at=(t,n)=>{const S=F[n].segs;let i=S.length-1;while(i>=0&&S[i].t0>t)i--;const s=S[i],nx=S[i+1],first=S[0]?.a??F[n].p;let x,z,y=0,yaw,pitch=0,air=false;
    if(s&&t<s.t1){const u=(t-s.t0)/(s.t1-s.t0),e=ss(0,1,u),k=clamp(s.len/.5,.25,1.2);x=lerp(s.a.x,s.b.x,e);z=lerp(s.a.z,s.b.z,e);yaw=s.a.y+wrap(s.b.y-s.a.y)*e;y=(o.lift??.13)*k*Math.sin(Math.PI*Math.pow(u,.8));pitch=k*(lerp(.55,-.28,ss(.1,.95,u)));air=u>.08&&u<.92;
      // direction of travel relative to the foot: only roll heel-to-toe when stepping forward
      const f=(s.b.x-s.a.x)*Math.sin(yaw)+(s.b.z-s.a.z)*Math.cos(yaw);pitch*=clamp(f/(s.len+.001),-.35,1)}
    else{const p=s?s.b:first;x=p.x;z=p.z;yaw=p.y;const roll=(q,sg)=>{const f=(q.b.x-q.a.x)*Math.sin(yaw)+(q.b.z-q.a.z)*Math.cos(yaw);return clamp(q.len/.5,.25,1.2)*clamp(f/(q.len+.001),-.35,1)*sg};
      if(nx&&nx.t0-t<.13)pitch=roll(nx,.55)*ss(.13,0,nx.t0-t)*1;if(s&&t-s.t1<.07)pitch+=roll(s,-.28)*(1-ss(0,.07,t-s.t1))}
    return{x,z,y,yaw,pitch,air}};
  return{at,steps:['L','R'].flatMap(n=>F[n].segs.map(s=>({t:s.t1,x:s.b.x,z:s.b.z,n,len:s.len}))).sort((a,b)=>a.t-b.t),
    // -> pose fields footL/footR in body space for the root at time t
    pose(t,scale=1){const r=root(t),c=Math.cos(r.ry),s=Math.sin(r.ry),out={};for(const n of['L','R']){const f=at(t,n);const p=f.pitch;
        // roll about ball (heel up) or heel (toe up) so the contact point does not move
        const piv=p>0?BALL:-HEEL,cp=Math.cos(p),sp=Math.sin(p);const dz=piv-(piv*cp-DROP*sp),dy=DROP*cp+piv*sp-DROP;
        const wx=f.x+Math.sin(f.yaw)*dz-r.x,wz=f.z+Math.cos(f.yaw)*dz-r.z;out['foot'+n]={x:wx*c-wz*s,z:wx*s+wz*c,y:.085+f.y+Math.max(0,dy),rx:p,ry:f.yaw-r.ry,air:f.air,pole:[Math.sin(f.yaw-r.ry)*.8+(n=='L'?.1:-.1),0,Math.cos(f.yaw-r.ry)]}}
      // hips ride between the feet, arms counter-swing
      const L=out.footL,R=out.footR;out.sway=clamp((L.z-R.z)/.6,-1,1);out.bob=-.035*Math.abs(out.sway);out.load=(L.air?-1:0)+(R.air?1:0);return out}}}
// constant-speed run along +z, exact ground lock: phase from distance, stance keeps world z fixed
export function runFeet(dist,{stride=1.9,duty=.3,lift=.4,w=.09}={}){const f=(ph,s)=>{ph=((ph%1)+1)%1;const h=duty*stride/2;if(ph<duty){const u=ph/duty,p=ss(.55,1,u)*.75-.18*(1-ss(0,.2,u));const piv=p>0?BALL:-HEEL,dz=piv-(piv*Math.cos(p)-DROP*Math.sin(p)),dy=DROP*Math.cos(p)+piv*Math.sin(p)-DROP;return{x:s*w,z:lerp(h,-h,u)+dz,y:.085+Math.max(0,dy),rx:p}}
    const u=(ph-duty)/(1-duty),e=ss(0,1,u);return{x:s*w,z:lerp(-h+.05,h,e)-.16*Math.sin(Math.PI*u)*(1-u)*1.6,y:.085+.06*(1-u)+lift*Math.sin(Math.PI*Math.pow(u,.75))*(1-.45*u),rx:lerp(.75,-.18,ss(.25,.95,u))+.45*Math.sin(Math.PI*Math.min(1,u*1.6)),air:true}};
  return{footL:f(dist/stride,1),footR:f(dist/stride+.5,-1),ph:dist/stride*Math.PI*2}}
