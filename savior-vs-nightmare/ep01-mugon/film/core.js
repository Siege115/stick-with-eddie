// Look + tools: SDF sculpting, anime toon material, ink outline, decals, post (DOF, bloom, drain, shock rings, grain)
import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const eo=(a,b,x)=>1-Math.pow(1-clamp((x-a)/(b-a)),3), ei=(a,b,x)=>Math.pow(clamp((x-a)/(b-a)),3);
export const pulse=(t,a,d)=>t<a?0:Math.exp(-(t-a)/d);
// keyframes: [[t,v,ease?],...] v = number | array ; ease: 's' smooth (default) 'o' fast-out 'i' fast-in 'l' linear 'h' hold
export function key(t,ks){ if(t<=ks[0][0])return ks[0][1]; for(let i=1;i<ks.length;i++){ const [b,vb,e='s']=ks[i],[a,va]=ks[i-1]; if(t<b){ const u=e=='h'?0:e=='o'?eo(a,b,t):e=='i'?ei(a,b,t):e=='l'?(t-a)/(b-a):ss(a,b,t); return Array.isArray(va)?va.map((x,j)=>lerp(x,vb[j],u)):lerp(va,vb,u);} } return ks[ks.length-1][1]; }
export const rnd=(s)=>{let a=s*2654435761>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const nz=(t,s=0)=>Math.sin(t*1.7+s*3.1)*.5+Math.sin(t*2.9+s*7.7)*.3+Math.sin(t*5.3+s*1.3)*.2;
export const U={time:{value:0},rimCol:{value:new THREE.Color(.55,.75,1.1)},rimDir:{value:V(-.6,.5,-.6)},rimAmt:{value:1}};

// ---------- SDF sculpt (surface nets) ----------
const sdCap=(p,q)=>{const{a,b,ra,rb}=q;const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,px=p[0]-a.x,py=p[1]-a.y,pz=p[2]-a.z;const h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-9));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-lerp(ra,rb,h)};
const sdEll=(p,q)=>{let x=p[0]-q.c.x,y=p[1]-q.c.y,z=p[2]-q.c.z;if(q.rx){const c=Math.cos(q.rx),s=Math.sin(q.rx);[y,z]=[y*c+z*s,-y*s+z*c]}if(q.rz){const c=Math.cos(q.rz),s=Math.sin(q.rz);[x,y]=[x*c+y*s,-x*s+y*c]}const r=q.r;const k0=Math.hypot(x/r.x,y/r.y,z/r.z),k1=Math.hypot(x/(r.x*r.x),y/(r.y*r.y),z/(r.z*r.z));return k1<1e-6?-Math.min(r.x,r.y,r.z):k0*(k0-1)/k1};
const sdBox=(p,q)=>{const x=Math.abs(p[0]-q.c.x)-q.r.x+q.e,y=Math.abs(p[1]-q.c.y)-q.r.y+q.e,z=Math.abs(p[2]-q.c.z)-q.r.z+q.e;return Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0)-q.e};
export const cap=(a,b,ra,rb=ra,bone,k=.03,o={})=>({f:sdCap,a,b,ra,rb,bone,k,...o});
export const ell=(c,r,bone,k=.03,o={})=>({f:sdEll,c,r,bone,k,...o});
export const box=(c,r,e,bone,k=.02,o={})=>({f:sdBox,c,r,e,bone,k,...o});
export const mir=(q,L='L',R='R')=>{const m=v=>v&&V(-v.x,v.y,v.z);const o={...q};for(const n of['a','b','c'])if(o[n])o[n]=m(o[n]);if(o.rz)o.rz=-o.rz;if(o.bone)o.bone=o.bone.replace(/L$/,'#').replace(/R$/,'L').replace('#','R');return o};
function field(prims,p){let d=1e9;for(const q of prims){const e=q.f(p,q);if(q.sub){const h=Math.max(q.k-Math.abs(-e-d),0)/q.k;d=Math.max(d,-e)+h*h*q.k*.25}else{const h=Math.max(q.k-Math.abs(d-e),0)/q.k;d=Math.min(d,e)-h*h*q.k*.25}}return d}
export function sculpt(prims,h,{bones=null,spread=.035,noise=null}={}){
  const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);
  for(const q of prims){if(q.sub)continue;for(const[c,r]of q.a?[[q.a,V(q.ra,q.ra,q.ra)],[q.b,V(q.rb,q.rb,q.rb)]]:[[q.c,q.rx||q.rz?V(1,1,1).multiplyScalar(Math.max(q.r.x,q.r.y,q.r.z)):q.r]]){lo.min(c.clone().sub(r));hi.max(c.clone().add(r))}}
  lo.addScalar(-h*2.5);hi.addScalar(h*2.5);
  const nx=Math.ceil((hi.x-lo.x)/h)+1,ny=Math.ceil((hi.y-lo.y)/h)+1,nz_=Math.ceil((hi.z-lo.z)/h)+1;
  const F=new Float32Array(nx*ny*nz_),id=(i,j,k)=>i+nx*(j+ny*k),P=[0,0,0];const f=p=>field(prims,p)+(noise?noise(p):0);
  for(let k=0;k<nz_;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){P[0]=lo.x+i*h;P[1]=lo.y+j*h;P[2]=lo.z+k*h;F[id(i,j,k)]=f(P)}
  const pos=[],vi=new Int32Array(nx*ny*nz_).fill(-1),idx=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<nz_-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const c=[];let m=0;for(let n=0;n<8;n++){c[n]=F[id(i+(n&1),j+(n>>1&1),k+(n>>2))];if(c[n]<0)m|=1<<n}
    if(m==0||m==255)continue;let x=0,y=0,z=0,w=0;
    for(const[a,b]of E)if((c[a]<0)!=(c[b]<0)){const t=c[a]/(c[a]-c[b]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);w++}
    vi[id(i,j,k)]=pos.length/3;pos.push(lo.x+(i+x/w)*h,lo.y+(j+y/w)*h,lo.z+(k+z/w)*h)}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
  for(let k=1;k<nz_-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    if(s!=(F[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
    if(s!=(F[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
    if(s!=(F[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
  const n=pos.length/3,nor=new Float32Array(n*3),e=h*.6;
  for(let v=0;v<n;v++){const p=[pos[v*3],pos[v*3+1],pos[v*3+2]];const g=[0,1,2].map(a=>{const q=[...p],r=[...p];q[a]+=e;r[a]-=e;return f(q)-f(r)});const l=Math.hypot(...g)||1;nor[v*3]=g[0]/l;nor[v*3+1]=g[1]/l;nor[v*3+2]=g[2]/l}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.setIndex(idx);
  if(bones){const si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let v=0;v<n;v++){const p=[pos[v*3],pos[v*3+1],pos[v*3+2]],W={};let mn=1e9;const ds=[];for(const q of prims){if(q.sub||!q.bone)continue;const d=q.f(p,q);ds.push([q.bone,d]);mn=Math.min(mn,d)}
      for(const[b,d]of ds)W[b]=Math.max(W[b]||0,Math.exp(-(d-mn)/spread*2));const t=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=t.reduce((a,b)=>a+b[1],0);t.forEach(([b,w],i)=>{si[v*4+i]=bones.indexOf(b);sw[v*4+i]=w/s})}
    g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4))}
  return g}
// front-projected decal patch cut from a sculpted mesh
export function decalGeo(g,{x0,x1,y0,y1,back=false,off=.0015,minN=.12}){const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,out=[],u=[];
  const s=back?-1:1;for(let v=0;v<p.count;v++)u.push((p.getX(v)*s-x0)/(x1-x0),(p.getY(v)-y0)/(y1-y0));
  for(let i=0;i<ix.length;i+=3){let ok=true;for(let j=0;j<3;j++){const v=ix[i+j];if(n.getZ(v)*s<minN||u[v*2]<0||u[v*2]>1||u[v*2+1]<0||u[v*2+1]>1)ok=false}if(ok)out.push(ix[i],ix[i+1],ix[i+2])}
  const d=new THREE.BufferGeometry();const q=new Float32Array(p.count*3);for(let v=0;v<p.count;v++){q[v*3]=p.getX(v)+n.getX(v)*off;q[v*3+1]=p.getY(v)+n.getY(v)*off;q[v*3+2]=p.getZ(v)+n.getZ(v)*off}
  d.setAttribute('position',new THREE.BufferAttribute(q,3));d.setAttribute('normal',n);d.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));if(g.attributes.skinIndex){d.setAttribute('skinIndex',g.attributes.skinIndex);d.setAttribute('skinWeight',g.attributes.skinWeight)}d.setIndex(out);return d}

// ---------- materials ----------
const ramp=(a)=>{const t=new THREE.DataTexture(new Uint8Array(a.flatMap(v=>[v,v,v,255])),a.length,1);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
const RAMP={cloth:ramp([38,44,52,70,150,205,225,238,246,250,255,255]),skin:ramp([70,78,88,110,185,226,240,248,252,255,255,255]),soft:ramp([30,48,70,95,122,150,176,200,220,236,248,255]),glossy:ramp([30,34,40,52,120,175,190,200,208,215,255,255])};
export function toon(color,{rampName='cloth',map=null,rim=1,emissive=0,emissiveMap=null,transparent=false,side=THREE.FrontSide,spec=0,grain=0,offset=0}={}){
  const m=new THREE.MeshToonMaterial({color,gradientMap:RAMP[rampName],map,transparent,side,emissive});if(emissiveMap)m.emissiveMap=emissiveMap;
  if(transparent)m.depthWrite=false;if(offset){m.polygonOffset=true;m.polygonOffsetFactor=offset;m.polygonOffsetUnits=offset}
  m.onBeforeCompile=s=>{s.uniforms.rimCol=U.rimCol;s.uniforms.rimDir=U.rimDir;s.uniforms.rimAmt=U.rimAmt;s.uniforms.uRim={value:rim};s.uniforms.uSpec={value:spec};s.uniforms.uGrain={value:grain};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>','#include <begin_vertex>\nvObj=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 rimCol,rimDir;uniform float uRim,rimAmt,uSpec,uGrain;varying vec3 vObj;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>','#include <color_fragment>\nif(uGrain>0.){float g=n3(vObj*vec3(420.,140.,420.))*.5+n3(vObj*38.)*.5;diffuseColor.rgb*=1.+(g-.5)*uGrain;}')
    .replace('#include <opaque_fragment>',`{vec3 N=normalize(normal),E=normalize(vViewPosition);float fr=pow(1.-clamp(dot(N,E),0.,1.),2.6);vec3 rd=normalize((viewMatrix*vec4(rimDir,0.)).xyz);float w=smoothstep(.0,.75,dot(N,rd)*.6+.35);
outgoingLight+=rimCol*smoothstep(.28,.5,fr)*w*uRim*rimAmt*(.25+.75*diffuseColor.rgb);
if(uSpec>0.){vec3 H=normalize(rd+E*1.3);outgoingLight+=uSpec*smoothstep(.93,.97,dot(N,H))*vec3(1.);}}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'tn';return m}
export function inkMat(w=.004,color=0x0a0812){const m=new THREE.MeshBasicMaterial({color,side:THREE.BackSide});m.onBeforeCompile=s=>{s.uniforms.ow={value:w};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float ow;')
  .replace('#include <begin_vertex>','vec3 transformed=position+normal*ow;')};m.customProgramCacheKey=()=>'ink';return m}
const inks={};export const ink=(w=.004,c=0x0a0812)=>inks[w+'_'+c]??=inkMat(w,c);
export function put(parent,geo,mat,{line=.004,skel=null,cast=true,recv=true}={}){const mk=(m)=>{let o;if(skel){o=new THREE.SkinnedMesh(geo,m);o.bind(skel,new THREE.Matrix4())}else o=new THREE.Mesh(geo,m);o.frustumCulled=false;return o};
  const o=mk(mat);o.castShadow=cast;o.receiveShadow=recv;parent.add(o);if(line){const l=mk(ink(line));if(skel)parent.add(l);else o.add(l);o.userData.ink=l}return o}
export function canvasTex(w,h,draw,{repeat=null,srgb=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}t.userData={ctx:x};return t}
// tapered tube through points (hair locks, fingers, ropes)
export function lock(pts,r0,r1,{seg=14,rad=7,flat=1,mid=null}={}){const c=new THREE.CatmullRomCurve3(pts),g=new THREE.TubeGeometry(c,seg,1,rad,false),p=g.attributes.position;for(let i=0;i<=seg;i++){const u=i/seg,o=c.getPointAt(u);const r=mid?(u<.4?lerp(r0,mid,ss(0,.4,u)):lerp(mid,r1,ss(.4,1,u))):lerp(r0,r1,u*u);for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;p.setXYZ(k,o.x+(p.getX(k)-o.x)*r,o.y+(p.getY(k)-o.y)*r*flat,o.z+(p.getZ(k)-o.z)*r)}}g.computeVertexNormals();return g}
export function merge(gs){let n=0,m=0;for(const g of gs){n+=g.attributes.position.count;m+=g.index?g.index.count:g.attributes.position.count}const P=new Float32Array(n*3),N=new Float32Array(n*3),T=new Float32Array(n*2),I=new Uint32Array(m);let a=0,b=0;for(const g of gs){P.set(g.attributes.position.array,a*3);N.set(g.attributes.normal.array,a*3);if(g.attributes.uv)T.set(g.attributes.uv.array,a*2);const c=g.index?g.index.count:g.attributes.position.count;for(let i=0;i<c;i++)I[b+i]=(g.index?g.index.array[i]:i)+a;a+=g.attributes.position.count;b+=c}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(T,2));g.setIndex(new THREE.BufferAttribute(I,1));return g}

// ---------- post ----------
export class Post{
  constructor(r,w,h){this.r=r;this.w=w;this.h=h;const f={type:THREE.HalfFloatType};this.rt=new THREE.WebGLRenderTarget(w,h,{...f,samples:4});this.rt.depthTexture=new THREE.DepthTexture(w,h);
    this.b=[2,4,8,16].map(d=>[0,1].map(()=>new THREE.WebGLRenderTarget(w/d|0,h/d|0,f)));
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);
    const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,depthTest:false,depthWrite:false});
    this.bl=M({t:{value:null},d:{value:new THREE.Vector2()}},'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(min(c,vec3(30.)),1.);}');
    this.u={t:{value:null},dep:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},time:{value:0},near:{value:.05},far:{value:200},focus:{value:3},ap:{value:0},bloom:{value:.5},drain:{value:0},gold:{value:0},expo:{value:1},flash:{value:0},flashCol:{value:new THREE.Color(1,1,1)},fade:{value:1},vig:{value:.45},grain:{value:.035},rad:{value:0},radC:{value:new THREE.Vector2(.5,.5)},dir:{value:new THREE.Vector2()},ring:{value:[0,1,2].map(()=>new THREE.Vector4(0,0,0,0))},asp:{value:w/h},tint:{value:new THREE.Color(1,1,1)},shadowT:{value:new THREE.Color(.0,.012,.03)},neg:{value:0},ov:{value:null},sat:{value:1.08},dtint:{value:0}};
    this.fx=M(this.u,`varying vec2 v;uniform sampler2D t,dep,b0,b1,b2,b3,ov;uniform float time,near,far,focus,ap,bloom,drain,gold,expo,flash,fade,vig,grain,rad,asp,neg,sat,dtint;uniform vec2 radC,dir;uniform vec4 ring[3];uniform vec3 flashCol,tint,shadowT;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lin(float z){return near*far/(far-z*(far-near));}
vec3 samp(vec2 p){vec3 c=texture2D(t,p).rgb;if(ap>0.){float z=lin(texture2D(dep,p).x);float k=clamp(abs(z-focus)/z*ap,0.,1.);vec3 s=mix(c,texture2D(b0,p).rgb,smoothstep(0.,.25,k));s=mix(s,texture2D(b1,p).rgb,smoothstep(.2,.6,k));c=mix(s,texture2D(b2,p).rgb,smoothstep(.6,1.,k));}return c;}
void main(){vec2 p=v;for(int i=0;i<3;i++){vec4 r=ring[i];if(r.w!=0.){vec2 d=(p-r.xy)*vec2(asp,1.);float l=length(d);float w=exp(-pow((l-r.z)/.035,2.));p+=normalize(d+1e-5)*w*r.w*vec2(1./asp,1.);}}
 vec3 c;if(rad>0.||dir!=vec2(0.)){c=vec3(0.);float j=h(gl_FragCoord.xy+time);for(int i=0;i<10;i++){float k=(float(i)+j)/10.-.5;c+=samp(clamp(p+(p-radC)*k*rad+dir*k,0.001,.999));}c/=10.;}else c=samp(p);
 vec3 bb=texture2D(b0,p).rgb*.15+texture2D(b1,p).rgb*.25+texture2D(b2,p).rgb*.3+texture2D(b3,p).rgb*.35;c+=max(bb-.32,0.)*bloom*1.6+bb*bloom*.12;
 c*=expo*tint;float l=dot(c,vec3(.25,.65,.1));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float s=(mx-mn)/(mx+1e-4);
 float red=smoothstep(.34,.66,s)*smoothstep(.25,.75,(c.r-max(c.g,c.b))/(mx-mn+1e-4));float gd=smoothstep(.2,.5,s)*step(c.b,c.g)*step(c.g*.98,c.r)*gold;float keep=max(red,gd);
 vec3 gr=mix(vec3(l),l*vec3(1.12,.9,.92),.6+.4*dtint);c=mix(c,mix(gr,c,keep),drain);
 l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,sat);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c+=shadowT*(1.-smoothstep(0.,.35,l));
 vec2 q=v-.5;c*=1.-vig*smoothstep(.25,.95,length(q*vec2(1.05,1.15))*1.35);c=mix(c,flashCol,flash);c=mix(c,vec3(1.)-c,neg);c*=fade;
 c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(time*7.13)*91.)-.5)*grain*(1.-.5*l);vec4 o=texture2D(ov,v);c=mix(c,o.rgb/max(o.a,.001),o.a);gl_FragColor=vec4(c,1.);}`);
    this.oc=document.createElement('canvas');this.oc.width=w;this.oc.height=h;this.ot=new THREE.CanvasTexture(this.oc);this.ot.colorSpace=THREE.NoColorSpace;this.ot.premultiplyAlpha=true;this.u.ov.value=this.ot}
  draw(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(scene,cam){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);let src=this.rt.texture;for(const[a,b]of this.b){this.bl.uniforms.t.value=src;this.bl.uniforms.d.value.set(1/a.width,0);this.draw(this.bl,a);this.bl.uniforms.t.value=a.texture;this.bl.uniforms.d.value.set(0,1/a.height);this.draw(this.bl,b);src=b.texture}
    const u=this.u;u.t.value=this.rt.texture;u.dep.value=this.rt.depthTexture;this.b.forEach((b,i)=>u['b'+i].value=b[1].texture);u.near.value=cam.near;u.far.value=cam.far;u.time.value=U.time.value;this.draw(this.fx,null)}
}
