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

const COMP=`varying vec2 v;uniform sampler2D t,dep;uniform mat4 iVP,VP;uniform vec3 cp,mistCol;uniform float time,near,far,ao,refl,mist;uniform vec2 px;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 wp(vec2 q){vec4 w=iVP*vec4(q*2.-1.,texture2D(dep,q).x*2.-1.,1.);return w.xyz/w.w;}
float lin(float z){return near*far/(far-z*(far-near));}
void main(){vec3 add=vec3(0.);float keep=1.;float d0=texture2D(dep,v).x;vec3 w=wp(v),V=w-cp;float L=length(V);V/=L;float z=lin(d0);
 if(d0<.9999){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(dot(n,V)>0.)n=-n;
  if(ao>0.){float a=0.,j=h(gl_FragCoord.xy)*6.28,rr=.16/z;for(int i=0;i<8;i++){float an=j+float(i)*2.4,r=rr*(.25+float(i)/9.);vec3 k=wp(v+vec2(cos(an)*px.x/px.y,sin(an))*r)-w;a+=max(dot(k,n)-.012*z*.4,0.)/(dot(k,k)*5.+.05);}keep*=1.-min(a*.11,.62)*ao;}
  if(refl>0.&&abs(w.y)<.02&&n.y>.7){vec3 R=vec3(V.x,-V.y,V.z);R.xz+=(vec2(h(gl_FragCoord.xy),h(gl_FragCoord.yx+5.))-.5)*.018;float s=.06;vec3 rc=vec3(0.);float hit=0.;for(int i=0;i<18;i++){vec3 q=w+R*s;vec4 k=VP*vec4(q,1.);vec2 u=k.xy/k.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||k.w<0.)break;float sd=lin(texture2D(dep,u).x),df=k.w-sd;if(df>0.&&df<.16+s*.3){rc=texture2D(t,u).rgb;hit=smoothstep(0.,.08,min(min(u.x,1.-u.x),1.-u.y));break;}s=s*1.27+.035;}
   float f=mix(.16,.75,pow(1.-abs(V.y),3.));float g=f*hit*refl;add=min(rc,vec3(2.5))*g;keep*=1.-.45*g;}
 }
 if(mist>0.){float D=min(L,26.),m=0.;for(int i=0;i<6;i++){float s=D*(float(i)+.5+.6*(h(gl_FragCoord.xy)-.5))/6.;vec3 q=cp+V*s;float y=max(q.y,0.);m+=exp(-y*2.4)*(.35+1.3*vn(q.xz*.9+vec2(time*.16,time*.05)+q.y)*vn(q.xz*2.3-time*.11));}float e=exp(-m*D/6.*mist*.22);add=add*e+mistCol*(1.-e);keep*=e;}
 gl_FragColor=vec4(add,keep);}`;
const JOIN=`varying vec2 v;uniform sampler2D t,dep,hf;uniform vec2 hp;uniform float near,far;float lin(float z){return near*far/(far-z*(far-near));}
void main(){vec3 c=texture2D(t,v).rgb;float z=lin(texture2D(dep,v).x);vec2 g=floor(v/hp-.5)+.5,fr=v/hp-g;vec4 s=vec4(0.);float W=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(float(x),float(y)),q=(g+o)*hp;float w=(x==0?1.-fr.x:fr.x)*(y==0?1.-fr.y:fr.y);w=(w+.01)/(.004+abs(lin(texture2D(dep,q).x)-z)/z);s+=texture2D(hf,q)*w;W+=w;}s/=W;gl_FragColor=vec4(c*s.a+s.rgb,1.);}`;
// ---------- post ----------
export class Post{
  constructor(r,w,h){this.r=r;this.w=w;this.h=h;const f={type:THREE.HalfFloatType};this.rt=new THREE.WebGLRenderTarget(w,h,{...f,samples:4});this.rt.depthTexture=new THREE.DepthTexture(w,h);
    this.b=[2,4,8,16].map(d=>[0,1].map(()=>new THREE.WebGLRenderTarget(w/d|0,h/d|0,f)));
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);
    const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,depthTest:false,depthWrite:false});
    this.bl=M({t:{value:null},d:{value:new THREE.Vector2()}},'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(min(c,vec3(30.)),1.);}');
    this.u={t:{value:null},dep:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},time:{value:0},near:{value:.05},far:{value:200},focus:{value:3},ap:{value:0},bloom:{value:.5},drain:{value:0},gold:{value:0},expo:{value:1},flash:{value:0},flashCol:{value:new THREE.Color(1,1,1)},fade:{value:1},vig:{value:.45},grain:{value:.035},rad:{value:0},radC:{value:new THREE.Vector2(.5,.5)},dir:{value:new THREE.Vector2()},ring:{value:[0,1,2].map(()=>new THREE.Vector4(0,0,0,0))},asp:{value:w/h},tint:{value:new THREE.Color(1,1,1)},shadowT:{value:new THREE.Color(.0,.012,.03)},neg:{value:0},ov:{value:null},sat:{value:1.08},dtint:{value:0},shaft:{value:0},shaftC:{value:new THREE.Vector2(.5,.5)},streak:{value:.25},ca:{value:.0016},impact:{value:0},prev:{value:null},trT:{value:0},trP:{value:1},trC:{value:new THREE.Vector2(.5,.5)}};
    this.rc=new THREE.WebGLRenderTarget(w,h,f);this.prevRT=new THREE.WebGLRenderTarget(w,h);this.u.prev.value=this.prevRT.texture;
    // scene-space pass: contact shade in corners, polished-floor reflections, low mist
    this.c={t:{value:null},dep:{value:null},iVP:{value:new THREE.Matrix4()},VP:{value:new THREE.Matrix4()},cp:{value:V()},time:this.u.time,near:this.u.near,far:this.u.far,ao:{value:1},refl:{value:0},mist:{value:0},mistCol:{value:new THREE.Color(.1,.16,.3)},px:{value:new THREE.Vector2(1/w,1/h)}};
    this.cm=M(this.c,COMP);this.half=new THREE.WebGLRenderTarget(w/2|0,h/2|0,{...f,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.j={t:this.c.t,dep:this.c.dep,hf:{value:this.half.texture},hp:{value:new THREE.Vector2(1/(w/2|0),1/(h/2|0))},near:this.u.near,far:this.u.far};this.jm=M(this.j,JOIN);
    this.fx=M(this.u,`varying vec2 v;uniform sampler2D t,dep,b0,b1,b2,b3,ov;uniform float time,near,far,focus,ap,bloom,drain,gold,expo,flash,fade,vig,grain,rad,asp,neg,sat,dtint;uniform vec2 radC,dir,shaftC,trC;uniform float shaft,streak,ca,impact,trT,trP;uniform sampler2D prev;uniform vec4 ring[3];uniform vec3 flashCol,tint,shadowT;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lin(float z){return near*far/(far-z*(far-near));}
vec3 samp(vec2 p){vec3 c=texture2D(t,p).rgb;if(ap>0.){float z=lin(texture2D(dep,p).x);float k=clamp(abs(z-focus)/z*ap,0.,1.);vec3 s=mix(c,texture2D(b0,p).rgb,smoothstep(0.,.25,k));s=mix(s,texture2D(b1,p).rgb,smoothstep(.2,.6,k));c=mix(s,texture2D(b2,p).rgb,smoothstep(.6,1.,k));}return c;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.2;}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.3));}
vec4 cell(vec2 p){vec2 g=floor(p),b=vec2(0.);float m=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=g+vec2(float(x),float(y));vec2 q=c+.15+.7*h2(c);float d=dot(q-p,q-p);if(d<m){m=d;b=q;}}return vec4(b,floor(b));}
// transitions from the last picture of the shot before
vec3 trans(vec3 c){float P=trP;vec2 q=v,a=vec2(asp,1.);vec3 gold=vec3(1.,.78,.32);
 if(trT<1.5){ // glass breaks and falls away
  vec2 s=vec2(5.,9.);vec4 k=cell(v*s);float r=h(k.zw),d=length((k.xy/s-trC)*a);float u=clamp((P*1.9-d*.8-r*.18)/.85,0.,1.);float sc=1.-u*u;float an=(r-.5)*2.4*u;vec2 l=(v*s-k.xy);l=mat2(cos(an),-sin(an),sin(an),cos(an))*l;vec2 src=k.xy+l/max(sc,.02);vec4 k2=cell(src);if(sc>.03&&distance(k2.xy,k.xy)<.01){vec2 e=src/s;vec3 pc=texture2D(prev,clamp(e+vec2(0.,u*.12),0.,1.)).rgb;vec4 k3=cell(src+vec2(.035,.03));float eg=distance(k3.xy,k.xy)>.01?1.:0.;return pc*(1.+.5*u*(r-.3))+gold*eg*(.35+.5*u)+gold*.25*pow(u,2.);}return c;}
 if(trT<2.5){ // a black seam opens like a door
  float w=.75*P*P+.06*P;float x=abs((v.x-.5)+.012*sin(v.y*23.+time*6.)*(1.-P))/(1.-.55*pow(abs(v.y-.5)*2.,2.)*(1.-P));float e=smoothstep(w,w-.02-.12*P,x);float g=exp(-abs(x-w)*42.)*(1.-P);return mix(vec3(0.),c,e)+vec3(1.,.07,.1)*g*.9;}
 if(trT<3.5){ // ring of sound pushes the next place out
  float d=length((v-trC)*a),r=P*1.35,n=.02*sin(atan(v.y-trC.y,v.x-trC.x)*9.+time*20.);float e=smoothstep(r+.01,r-.015,d+n);vec3 pc=texture2D(prev,clamp(v+normalize(v-trC+1e-4)*.09*exp(-pow((d-r)/.09,2.)),0.,1.)).rgb;float g=exp(-abs(d+n-r)*26.);return mix(pc,c,e)+gold*g*1.1*(1.-P*.5);}
 if(trT<4.5){ // flung rubble and ink cross the frame
  float d=v.x*.8+(1.-v.y)*.45,f=fb(v*a*vec2(7.,7.))*.42+fb(v*a*19.)*.12;float e=P*1.9-.3;float k=d+f;float in1=smoothstep(e,e-.02,k),bl=smoothstep(e+.34,e+.32,k);vec3 pc=texture2D(prev,clamp(v-vec2(.1,-.05)*P,0.,1.)).rgb;vec3 z=mix(pc,vec3(.012,.01,.02)+gold*.5*smoothstep(.03,.0,abs(k-e-.33))+vec3(.09,.08,.1)*step(.62,fb(v*a*26.)),bl);return mix(z,c,in1);}
 if(trT<5.5){ // whip: both pictures fly past
  float k=P*P*(3.-2.*P);vec3 z=vec3(0.);float bl=.22*sin(3.1416*P);for(int i=0;i<9;i++){float x=v.x+k+(float(i)/8.-.5)*bl;z+=x>1.?texture2D(prev,vec2(clamp(x-1.,0.,1.),v.y)).rgb*0.+c:texture2D(prev,vec2(clamp(x,0.,1.),v.y)).rgb;}return z/9.;}
 if(trT<6.5){ // paper burns away, top to bottom
  float f=fb(v*a*5.)*.32+fb(v*a*17.)*.1;float e=P*1.6-.2,k=(1.-v.y)*.95+f;vec3 pc=texture2D(prev,v+vec2(0.,.05*P)).rgb;float in1=smoothstep(e,e-.012,k);float g=exp(-max(k-e,0.)*20.);pc=mix(pc,vec3(.02,.01,.01),smoothstep(.16,.0,k-e));return mix(pc+vec3(1.,.5,.14)*g*1.1*step(e,k),c,in1);}
 return mix(texture2D(prev,(v-trC)*(1.-.12*P)+trC).rgb,c,smoothstep(0.,1.,P));}
void main(){vec2 p=v;for(int i=0;i<3;i++){vec4 r=ring[i];if(r.w!=0.){vec2 d=(p-r.xy)*vec2(asp,1.);float l=length(d);float w=exp(-pow((l-r.z)/.035,2.));p+=normalize(d+1e-5)*w*r.w*vec2(1./asp,1.);}}
 vec3 c;if(rad>0.||dir!=vec2(0.)){c=vec3(0.);float j=h(gl_FragCoord.xy+time);for(int i=0;i<10;i++){float k=(float(i)+j)/10.-.5;c+=samp(clamp(p+(p-radC)*k*rad+dir*k,0.001,.999));}c/=10.;}else{c=samp(p);if(ca>0.){vec2 o=(p-.5)*dot(p-.5,p-.5)*ca*4.;c.r=samp(p+o).r;c.b=samp(p-o).b;}}
 vec3 bb=texture2D(b0,p).rgb*.15+texture2D(b1,p).rgb*.25+texture2D(b2,p).rgb*.3+texture2D(b3,p).rgb*.35;c+=max(bb-.32,0.)*bloom*1.6+bb*bloom*.12;
 if(streak>0.){vec3 s=vec3(0.);for(int i=-5;i<6;i++){float x=float(i)*.045;s+=max(texture2D(b2,p+vec2(x,0.)).rgb-1.05,0.)*exp(-abs(x)*7.);}c+=s*streak*.3*vec3(.75,.9,1.2);}
 if(shaft>0.){vec3 s=vec3(0.);float w=1.,j=h(gl_FragCoord.xy);for(int i=0;i<16;i++){float k=(float(i)+j)/16.*.85;s+=max(texture2D(b0,mix(p,shaftC,k)).rgb-.75,0.)*w;w*=.93;}c+=min(s/16.,vec3(1.6))*shaft;}
 c*=expo*tint;float l=dot(c,vec3(.25,.65,.1));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float s=(mx-mn)/(mx+1e-4);
 float red=smoothstep(.34,.66,s)*smoothstep(.25,.75,(c.r-max(c.g,c.b))/(mx-mn+1e-4));float gd=smoothstep(.2,.5,s)*step(c.b,c.g)*step(c.g*.98,c.r)*gold;float keep=max(red,gd);
 vec3 gr=mix(vec3(l),l*vec3(1.12,.9,.92),.6+.4*dtint);c=mix(c,mix(gr,c,keep),drain);
 l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,sat);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c+=shadowT*(1.-smoothstep(0.,.35,l));
 vec2 q=v-.5;c*=1.-vig*smoothstep(.25,.95,length(q*vec2(1.05,1.15))*1.35);c=mix(c,flashCol,flash);if(impact>0.){float il=smoothstep(.31,.35,l+.05*(h(floor(gl_FragCoord.xy/3.))-.5));c=mix(c,mix(vec3(.01,.0,.02),flashCol,il),impact);}c=mix(c,vec3(1.)-c,neg);c*=fade;
 c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(time*7.13)*91.)-.5)*grain*(1.-.5*l);if(trT>.5&&trP<1.)c=trans(c);vec4 o=texture2D(ov,v);c=mix(c,o.rgb/max(o.a,.001),o.a);gl_FragColor=vec4(c,1.);}`);
    this.oc=document.createElement('canvas');this.oc.width=w;this.oc.height=h;this.ot=new THREE.CanvasTexture(this.oc);this.ot.colorSpace=THREE.NoColorSpace;this.ot.premultiplyAlpha=true;this.u.ov.value=this.ot}
  draw(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(scene,cam,to=null){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);{const c=this.c;c.t.value=this.rt.texture;c.dep.value=this.rt.depthTexture;c.VP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);c.iVP.value.copy(c.VP.value).invert();c.cp.value.copy(cam.position);this.u.near.value=cam.near;this.u.far.value=cam.far;this.draw(this.cm,this.half);this.draw(this.jm,this.rc)}let src=this.rc.texture;for(const[a,b]of this.b){this.bl.uniforms.t.value=src;this.bl.uniforms.d.value.set(1/a.width,0);this.draw(this.bl,a);this.bl.uniforms.t.value=a.texture;this.bl.uniforms.d.value.set(0,1/a.height);this.draw(this.bl,b);src=b.texture}
    const u=this.u;u.t.value=this.rc.texture;u.dep.value=this.rt.depthTexture;this.b.forEach((b,i)=>u['b'+i].value=b[1].texture);u.near.value=cam.near;u.far.value=cam.far;u.time.value=U.time.value;this.draw(this.fx,to)}
}
