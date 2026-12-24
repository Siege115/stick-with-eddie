import * as THREE from 'three';
import {V,clamp,lerp,ss,rnd,nz,cap,ell,box,mir,sculpt,decalGeo,toon,ink,put,canvasTex,lock,merge,U} from './core.js';
const Q=()=>new THREE.Quaternion();const v1=V(),v2=V(),v3=V(),m1=new THREE.Matrix4();
const basis=(d,pole)=>{const y=d.clone().normalize(),x=v1.crossVectors(y,pole).normalize().clone();if(x.lengthSq()<.1)x.set(1,0,0);const z=v2.crossVectors(x,y).clone();return Q().setFromRotationMatrix(m1.makeBasis(x,y,z))};
// ---- rig: bones have identity rest rotation, so rest-space = character space
class Rig{
  constructor(defs){this.root=new THREE.Group();this.B={};this.names=Object.keys(defs);this.rest={};const list=[];
    for(const n of this.names){const[p,x,y,z]=defs[n];const b=new THREE.Bone();b.name=n;this.B[n]=b;this.rest[n]=V(x,y,z);(p?this.B[p]:this.root).add(b);b.position.copy(this.rest[n]);if(p)b.position.sub(this.rest[p]);b.userData.p=b.position.clone();list.push(b)}
    this.root.updateMatrixWorld(true);this.skel=new THREE.Skeleton(list);this.meshes=new THREE.Group();this.root.add(this.meshes)}
  skin(prims,h,mat,o={}){const g=sculpt(prims,h,{bones:this.names,...o});const m=put(this.meshes,g,mat,{skel:this.skel,...o});m.geo=g;return m}
  // hard-attach geometry authored in rest space
  attach(bone,geo,mat,o){const g=geo.clone().translate(-this.rest[bone].x,-this.rest[bone].y,-this.rest[bone].z);return put(this.B[bone],g,mat,o)}
  reset(){for(const n of this.names){const b=this.B[n];b.position.copy(b.userData.p);b.quaternion.identity();b.scale.set(1,1,1)}}
  rot(n,x=0,y=0,z=0){this.B[n].rotation.set(x,y,z,'YXZ')}
  // world quaternion helpers relative to root
  qRoot(n){const q=Q();let b=this.B[n];while(b&&b!==this.root){q.premultiply(b.quaternion);b=b.parent}return q}
  pRoot(n){const b=this.B[n];b.updateWorldMatrix(true,false);return this.root.worldToLocal(b.getWorldPosition(V()))}
  ik(a,b,c,target,pole,endQ=null){const A=this.pRoot(a),r=this.rest;const l1=r[a].distanceTo(r[b]),l2=r[b].distanceTo(r[c]);const d=target.clone().sub(A);let L=clamp(d.length(),Math.abs(l1-l2)+.01,(l1+l2)*.999);d.normalize();
    const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();const ca=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sa=Math.sqrt(1-ca*ca);const el=A.clone().addScaledVector(d,l1*ca).addScaledVector(p,l1*sa),end=A.clone().addScaledVector(d,L);
    const rp=this.poleRest?.[a]||V(0,0,-1);const setw=(n,q)=>{const pq=this.qRoot(this.B[n].parent.name)||Q();this.B[n].quaternion.copy(pq.invert().multiply(q))};
    const q1=basis(el.clone().sub(A),p).multiply(basis(r[b].clone().sub(r[a]),rp).invert());setw(a,q1);const q2=basis(end.clone().sub(el),p).multiply(basis(r[c].clone().sub(r[b]),rp).invert());setw(b,q2);if(endQ)setw(c,endQ);return end}
}
const E=(x,y,z)=>Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
export const euler=E;

// ---- painted anime face
export function drawFace(x,s,S){ // x ctx, s size, S spec+expr
  x.clearRect(0,0,s,s);x.save();x.scale(s/1000,s/1000);x.lineCap='round';x.lineJoin='round';
  const e={open:1,openR:null,brow:0,tilt:0,mouth:'line',mo:.3,gx:0,gy:0,pupil:1,smile:0,blush:0,sweat:0,tear:0,...S.e};
  const eye=(sd)=>{x.save();x.translate(500+sd*S.ex,S.ey);x.scale(sd,1);const o=clamp(sd<0?e.open:(e.openR??e.open),0,1.35),W=S.ew,H=S.eh*o;
    const top=()=>{x.moveTo(-W,H*.28);x.bezierCurveTo(-W*.75,-H*.95,W*.25,-H*1.25,W*.98,-H*.12)};
    if(o>.12){x.save();x.beginPath();top();x.bezierCurveTo(W*.85,H*.75,-W*.55,H*1.05,-W,H*.28);x.closePath();x.fillStyle='#fbf6f2';x.fill();x.clip();
      x.fillStyle='rgba(70,60,95,.38)';x.beginPath();x.ellipse(0,-H*.95,W*1.2,H*.62,0,0,7);x.fill();
      const ix=e.gx*W*.42*sd,iy=e.gy*S.eh*.35-S.eh*.05,R=S.ir;const g=x.createLinearGradient(0,iy-R*1.2,0,iy+R*1.2);g.addColorStop(0,S.iris[0]);g.addColorStop(.55,S.iris[1]);g.addColorStop(1,S.iris[2]);
      x.fillStyle='#120a0c';x.beginPath();x.ellipse(ix,iy,R*1.02,R*1.2,0,0,7);x.fill();x.fillStyle=g;x.beginPath();x.ellipse(ix,iy,R*.9,R*1.08,0,0,7);x.fill();
      x.fillStyle='#0b0607';x.beginPath();x.ellipse(ix,iy-R*.05,R*.42*e.pupil,R*.55*e.pupil,0,0,7);x.fill();
      x.strokeStyle='rgba(255,220,170,.35)';x.lineWidth=5;x.beginPath();x.arc(ix,iy+R*.1,R*.68,.5,2.6);x.stroke();
      x.fillStyle='#fff';x.beginPath();x.ellipse(ix-sd*R*.34,iy-R*.5,R*.3,R*.36,0,0,7);x.fill();x.beginPath();x.ellipse(ix+sd*R*.36,iy+R*.5,R*.13,R*.15,0,0,7);x.fill();x.restore()}
    x.fillStyle=S.lash;x.beginPath();if(o>.12){top();x.lineTo(W*1.2,-H*.42-6);x.bezierCurveTo(W*.35,-H*1.25-S.lw*1.5,-W*.7,-H*1.05-S.lw,-W*1.06,H*.36);x.closePath();x.fill();x.strokeStyle=S.lash;x.lineWidth=S.lw*.28;x.beginPath();x.moveTo(W*.8,H*.32);x.quadraticCurveTo(W*.2,H*.86,-W*.45,H*.72);x.stroke()}
    else{x.strokeStyle=S.lash;x.lineWidth=S.lw*.8;x.beginPath();x.moveTo(-W,8);x.quadraticCurveTo(0,e.smile>0?-38:44,W*1.05,2);x.stroke()}
    x.strokeStyle=S.fold;x.lineWidth=6;if(o>.3){x.beginPath();x.moveTo(-W*.6,-H*1.02-S.lw*1.1);x.quadraticCurveTo(W*.2,-H*1.3-S.lw*1.7,W*.95,-H*.62-S.lw);x.stroke()}
    // brow
    const by=-S.eh*1.52-e.brow*46-(o>1?16:0);x.save();x.translate(0,by);x.rotate(-e.tilt*.42);x.fillStyle=S.hair;x.beginPath();x.moveTo(-W*1.05,14);x.quadraticCurveTo(-W*.1,-S.bw*1.15,W*1.15,8);x.quadraticCurveTo(0,-S.bw*.05,-W*.98,14+S.bw*.75);x.closePath();x.fill();
    if(S.scar&&sd>0){x.globalCompositeOperation='destination-out';x.lineWidth=13;x.beginPath();x.moveTo(W*.35,-S.bw*1.4);x.lineTo(W*.62,S.bw*.9);x.stroke();x.globalCompositeOperation='source-over';x.strokeStyle='#ffc4a6';x.lineWidth=11;x.beginPath();x.moveTo(W*.26,-S.bw*2);x.lineTo(W*.72,S.bw*1.5);x.stroke()}x.restore();
    if(e.blush){x.fillStyle=`rgba(220,90,70,${.28*e.blush})`;x.beginPath();x.ellipse(W*.3,S.eh*1.5,70,30,0,0,7);x.fill()}
    if(e.tear){x.fillStyle='rgba(190,230,255,.9)';x.beginPath();x.ellipse(W*.7,S.eh*(1+e.tear*.8),12,24+20*e.tear,0,0,7);x.fill()}x.restore()};
  eye(-1);eye(1);
  // nose
  x.strokeStyle=S.fold;x.lineWidth=7;x.beginPath();x.moveTo(488,S.ny-6);x.quadraticCurveTo(500,S.ny+7,514,S.ny-5);x.stroke();
  // mouth
  const my=S.my,m=e.mouth,o=e.mo;x.save();x.translate(500,my);x.strokeStyle=S.lip;x.lineWidth=9;x.beginPath();
  if(m=='line'){x.moveTo(-52,e.smile*-14);x.quadraticCurveTo(0,e.smile*30,56,e.smile*-20);x.stroke();if(S.lipc){x.strokeStyle=S.lipc;x.lineWidth=11;x.beginPath();x.moveTo(-26,21+e.smile*4);x.quadraticCurveTo(0,29+e.smile*8,26,21);x.stroke()}}
  else if(m=='wave'){x.moveTo(-54,4);x.bezierCurveTo(-30,-18,-12,22,8,0);x.bezierCurveTo(24,-18,40,14,56,0);x.stroke()}
  else{const w=m=='o'?34+20*o:m=='grit'?82:58+48*o,h=m=='grit'?30:26+118*o;const P=()=>{x.beginPath();if(m=='smile'){x.moveTo(-w,-h*.2);x.quadraticCurveTo(0,h*.08,w,-h*.2);x.quadraticCurveTo(w*.6,h,0,h);x.quadraticCurveTo(-w*.6,h,-w,-h*.2)}else if(m=='grit'){x.roundRect(-w,-h*.6,w*2,h*1.4,20)}else{x.ellipse(0,h*.35,w,h*.75,0,0,7)}x.closePath()};
    P();x.fillStyle=m=='grit'?'#f6eee8':'#3a0d14';x.fill();x.save();P();x.clip();if(m=='grit'){x.strokeStyle='#8a6a66';x.lineWidth=4;x.beginPath();x.moveTo(-w,2);x.lineTo(w,2);for(let i=-3;i<4;i++){x.moveTo(i*24,-40);x.lineTo(i*24,40)}x.stroke()}else{x.fillStyle='#d8606a';x.beginPath();x.ellipse(0,h*1.05,w*.7,h*.42,0,0,7);x.fill();x.fillStyle='#fdf6f0';const ty=m=='smile'?-h*.35:-h*.55;x.fillRect(-w,ty,w*2,(m=='smile'?.42:.36)*h+4)}x.restore();x.lineWidth=8;P();x.stroke()}
  x.restore();
  if(e.sweat){x.fillStyle='rgba(200,235,255,.92)';x.beginPath();x.moveTo(815,250);x.quadraticCurveTo(850,310,815,330);x.quadraticCurveTo(780,310,815,250);x.fill()}
  x.restore()}
const mkFace=(rig,headGeo,S,box_)=>{const t=canvasTex(1024,1024,c=>drawFace(c,1024,S));t.generateMipmaps=true;const g=decalGeo(headGeo,{...box_,off:.0012,minN:.05});const m=new THREE.MeshToonMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,gradientMap:toon(0).gradientMap,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.13});const o=rig.attach('head',g,m,{line:0,cast:false});let last='';return e=>{const k=JSON.stringify(e);if(k==last)return;last=k;drawFace(t.userData.ctx,1024,{...S,e});t.needsUpdate=true}};

// hands, authored at origin: wrist at 0, fingers toward -y, palm facing +z, th = side the thumb is on (x)
const HK={relax:{c:[[14,24,12],[20,30,16],[26,34,18],[32,38,20]],sp:.03,t:[[.05,-.05,.02],[.057,-.076,.034],[.054,-.095,.046]]},
  open:{c:[[4,12,8],[0,10,8],[4,14,10],[8,20,12]],sp:.2,t:[[.055,-.04,.014],[.075,-.062,.02],[.088,-.08,.022]]},
  flat:{c:[[6,8,5],[5,8,5],[6,9,5],[8,10,6]],sp:.05,t:[[.052,-.048,.016],[.062,-.074,.022],[.063,-.095,.026]]},
  fist:{c:[[78,96,60],[82,98,60],[84,98,60],[86,98,58]],sp:-.02,t:[[.047,-.046,.03],[.03,-.074,.058],[.004,-.083,.066]]},
  grip:{c:[[56,74,48],[60,76,48],[64,78,48],[68,80,46]],sp:0,t:[[.046,-.044,.03],[.034,-.068,.056],[.014,-.082,.068]]}};
function handPrims(kind,th,sc=1){const P=[],K=HK[kind],v=(x,y,z)=>V(x*sc,y*sc,z*sc);const c=(a,b,r,r2,k)=>P.push(cap(a,b,r*sc,r2*sc,'h',k*sc));
  c(v(0,.016,0),v(0,-.02,.001),.027,.0265,.02);P.push(ell(v(0,-.052,0),v(.041,.043,.0195),'h',.022*sc));P.push(ell(v(th*.026,-.036,.011),v(.019,.03,.017),'h',.016*sc));P.push(ell(v(-th*.024,-.05,.007),v(.015,.032,.015),'h',.014*sc));
  const L=[.079,.088,.081,.062],X=[.0305,.0102,-.0105,-.0305],Y=[-.08,-.085,-.082,-.073],RR=[.0102,.0106,.01,.0088];
  for(let i=0;i<4;i++){let p=v(th*X[i],Y[i],0),a=0;const sx=th*K.sp*(1.5-i)*.75;c(v(th*X[i]*.8,-.05,0),p,.0115,RR[i]+.0012,.008);
    [.46,.3,.24].forEach((f,j)=>{a+=K.c[i][j]*Math.PI/180;const d=V(sx*Math.cos(a),-Math.cos(a),Math.sin(a)).normalize(),q=p.clone().addScaledVector(d,L[i]*f*sc);c(p,q,RR[i]*(1-.07*j),RR[i]*(.94-.08*j),.004);p=q})}
  const T=K.t.map(q=>v(th*q[0],q[1],q[2])),t0=v(th*.024,-.018,.008);c(t0,T[0],.0145,.0128,.012);c(T[0],T[1],.0125,.0112,.004);c(T[1],T[2],.011,.0088,.004);return P}
const KINDS=Object.keys(HK);
const hands=(rig,mat,sc,line=.0022)=>{const H={};for(const[n,s]of[['L',1],['R',-1]]){H[n]={};for(const k of KINDS)H[n][k]=put(rig.B['hand'+n],sculpt(handPrims(k,s,sc),.0036*sc),mat,{line})}return(L,R)=>{for(const k of KINDS){H.L[k].visible=k==L;H.R[k].visible=k==R}}};
// hand orientation. q.rx/ry/rz = explicit euler; else fingers follow the forearm (or q.dir) with the palm toward q.palm. The wrist never bends past 50 degrees.
function handQ(q,s,fore){let e;if(q.rx!==undefined||q.ry!==undefined||q.rz!==undefined)e=E(q.rx||0,q.ry||0,q.rz||0);else{const d=(q.dir?V(...q.dir).normalize():fore.clone()),y=d.clone().negate(),pm=q.palm?V(...q.palm):V(-s,0,-.15);const z=pm.addScaledVector(y,-pm.dot(y)).normalize(),x=new THREE.Vector3().crossVectors(y,z);e=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
  const f=V(0,-1,0).applyQuaternion(e),an=f.angleTo(fore),mx=q.bend??.87;if(an>mx)e=Q().slerp(Q().setFromUnitVectors(f,fore),(an-mx)/an).multiply(e);return e}
const armIK=(R,n,o,q,s)=>{R.ik('arm'+n,'fore'+n,'hand'+n,o,V(...(q.pole||[s*.5,-.3,-1])));const fore=R.pRoot('hand'+n).sub(R.pRoot('fore'+n)).normalize();const pq=R.qRoot('fore'+n);R.B['hand'+n].quaternion.copy(pq.invert().multiply(handQ(q,s,fore)))};
// lower the pelvis until both feet can really reach their spots, so legs never stretch and feet never drag
const legReach=(R,T)=>{let need=0;const B=R.B;for(const n of['L','R']){if(T[n].air)continue;const A=R.pRoot('leg'+n),r=R.rest,l=(r['leg'+n].distanceTo(r['shin'+n])+r['shin'+n].distanceTo(r['foot'+n]))*.992;const d=Math.min(l*.97,Math.hypot(A.x-T[n].x,A.z-T[n].z)),mx=T[n].y+Math.sqrt(l*l-d*d);need=Math.max(need,A.y-mx)}if(need>0)B.hips.position.y-=need;return need};

// ================= EDDIE =================
export function makeEddie(){
  const R=new Rig({hips:[null,0,.93,0],spine:['hips',0,1.04,0],chest:['spine',0,1.2,-.005],neck:['chest',0,1.4,-.015],head:['neck',0,1.475,.005],
    armL:['chest',.165,1.355,-.01],foreL:['armL',.335,1.165,-.02],handL:['foreL',.48,.985,.0],armR:['chest',-.165,1.355,-.01],foreR:['armR',-.335,1.165,-.02],handR:['foreR',-.48,.985,.0],
    legL:['hips',.088,.9,0],shinL:['legL',.1,.49,.012],footL:['shinL',.105,.085,-.015],legR:['hips',-.088,.9,0],shinR:['legR',-.1,.49,.012],footR:['shinR',-.105,.085,-.015]});
  R.poleRest={legL:V(0,0,1),legR:V(0,0,1),armL:V(0,0,-1),armR:V(0,0,-1)};
  const skin=toon(0xb9794f,{rampName:'skin',rim:.8}),teal=toon(0x12807f,{grain:.12,rim:1.1}),rib=toon(0x0a4f57,{grain:.2}),tee=toon(0xf1efe9,{grain:.1}),gray=toon(0x8b909b,{grain:.22}),or=toon(0xf07a1c,{grain:.2}),blu=toon(0x2d63c8,{grain:.2}),hairM=toon(0x2a1712,{rampName:'glossy',rim:1.3,spec:.06});
  const hc=V(0,1.6,.012);
  const head=R.skin([ell(hc.clone().add(V(0,.028,-.012)),V(.108,.118,.118),'head',.02),ell(hc.clone().add(V(0,-.032,.012)),V(.092,.096,.092),'head',.05),ell(hc.clone().add(V(0,-.112,.052)),V(.03,.022,.026),'head',.07),
    ell(hc.clone().add(V(.052,-.05,.055)),V(.036,.032,.032),'head',.05),ell(hc.clone().add(V(-.052,-.05,.055)),V(.036,.032,.032),'head',.05),ell(hc.clone().add(V(0,-.034,.108)),V(.011,.014,.017),'head',.026),
    ell(hc.clone().add(V(.108,-.018,-.012)),V(.013,.03,.02),'head',.012),ell(hc.clone().add(V(-.108,-.018,-.012)),V(.013,.03,.02),'head',.012),cap(V(0,1.38,-.02),V(0,1.52,-.004),.046,.043,'neck',.025)],.0075,skin,{spread:.03,line:.003});
  const face=mkFace(R,head.geo,{ex:192,ey:440,ew:98,eh:88,ir:66,iris:['#2c120a','#6e3416','#c67a34'],lash:'#150a0a',lw:26,fold:'rgba(110,50,30,.75)',hair:'#24120e',bw:46,scar:true,ny:640,my:752,lip:'#5c2119'},{x0:-.125,x1:.125,y0:hc.y-.15,y1:hc.y+.1});
  // tee, jacket shell with open front
  R.skin([cap(V(0,1.0,0),V(0,1.3,-.005),.112,.118,'spine',.06),ell(V(0,1.3,-.005),V(.135,.09,.088),'chest',.05),ell(V(0,.96,0),V(.125,.07,.092),'hips',.05),ell(V(0,1.385,-.012),V(.07,.028,.062),'chest',.03)],.012,tee);
  const JP=[ell(V(0,1.31,-.012),V(.168,.12,.124),'chest',.06),cap(V(0,1.22,-.01),V(0,1.05,-.01),.15,.158,'spine',.07),ell(V(0,1.0,-.008),V(.162,.055,.135),'hips',.05),
    cap(V(.17,1.35,-.012),V(.335,1.165,-.02),.082,.078,'armL',.05),cap(V(.335,1.165,-.02),V(.455,1.02,-.004),.08,.066,'foreL',.045)];
  JP.push(mir(JP[3]),mir(JP[4]));JP.push({...cap(V(0,1.46,.15),V(0,.9,.165),.062,.1,'x',.03),sub:true},{...ell(V(0,1.47,.0),V(.078,.1,.075),'x',.03),sub:true});
  const fold=p=>.0022*Math.sin(p[1]*62+Math.sin(p[0]*22)*2.2)*Math.sin(p[0]*31+p[1]*18);
  const jac=R.skin(JP,.0105,teal,{noise:fold,line:.0042});
  const tor=(y,r,rx,rz,z,n,open=0,bone)=>{const pts=[];for(let i=0;i<=24;i++){const a=(Math.PI*.5+open)+(Math.PI*2-open*2)*i/24;pts.push(V(Math.cos(a)*rx,y,Math.sin(a)*rz+z))}return lock(pts,r,r,{seg:40,rad:8})};
  const cg=(g,b)=>R.attach(b,g,rib,{line:.003});
  cg(tor(.965,.024,.146,.122,-.008,0,.66),'hips');cg(tor(1.415,.026,.098,.085,-.012,0,.7),'chest');
  for(const[s,n]of[[1,'L'],[-1,'R']]){R.attach('fore'+n,sculpt([cap(V(s*.452,1.024,-.004),V(s*.478,.993,.0),.048,.043,'x')],.008),rib,{line:.003})}
  // zipper edges
  const zip=toon(0xf5c36a,{rim:1});
  // moon patch
  const mt=canvasTex(512,512,(x)=>{x.fillStyle='#0c3440';x.beginPath();x.arc(256,256,236,0,7);x.fill();x.lineWidth=20;x.strokeStyle='#ffb347';x.stroke();x.fillStyle='#ff8a1f';x.beginPath();x.arc(256,256,165,0,7);x.fill();x.fillStyle='#0c3440';x.beginPath();x.arc(330,215,140,0,7);x.fill();x.fillStyle='#ffd08a';for(const[a,b,r]of[[340,190,16],[385,290,11],[320,290,9]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}});
  const pg=decalGeo(jac.geo,{x0:.055,x1:.155,y0:1.225,y1:1.325,off:.003,minN:.2});put(R.meshes,pg,toon(0xffffff,{map:mt,transparent:true,offset:-3,emissive:0x333333,emissiveMap:mt}),{skel:R.skel,line:0,cast:false});
  // pants, socks
  const LP=[ell(V(0,.945,-.005),V(.134,.075,.104),'hips',.05),cap(V(.074,.89,0),V(.1,.49,.012),.084,.07,'legL',.05),cap(V(.1,.49,.012),V(.105,.17,-.01),.078,.064,'shinL',.045),ell(V(.105,.135,-.012),V(.052,.028,.054),'shinL',.012)];
  for(const q of[LP,LP.map(q=>mir(q))])R.skin(q,.0115,gray,{noise:p=>.003*Math.sin(p[1]*55+p[0]*30)*Math.sin(p[2]*40+p[1]*25)});
  const foot=s=>[cap(V(s*.105,.12,-.016),V(s*.105,.06,-.02),.04,.04,'x',.03),cap(V(s*.105,.045,-.035),V(s*.112,.036,.085),.04,.036,'x',.03),ell(V(s*.113,.032,.11),V(.043,.03,.042),'x',.03)];
  R.attach('footR',sculpt(foot(-1),.008),or,{line:.0035});R.attach('footL',sculpt(foot(1),.008),blu,{line:.0035});
  const setHands=hands(R,skin,1.1);
  // hair: mass of springy curls
  const r=rnd(11),gs=[];gs.push(sculpt([ell(hc.clone().add(V(0,.055,-.03)),V(.118,.105,.118),'x',.03),ell(hc.clone().add(V(0,-.02,-.075)),V(.095,.095,.06),'x',.04)],.011));
  const curl=(p,n,L,rad,tw)=>{const t=V(r()-.5,-.7+r()*.6,r()-.5).addScaledVector(n,.55).normalize(),b=v3.crossVectors(t,n).normalize().clone(),c=b.clone().cross(t),pts=[];const ph=r()*6.3;for(let i=0;i<=9;i++){const u=i/9,a=ph+u*tw,q=rad*(.5+.6*u);pts.push(p.clone().addScaledVector(t,L*u).addScaledVector(b,Math.cos(a)*q).addScaledVector(c,Math.sin(a)*q).addScaledVector(n,.012*Math.sin(u*3)))}return lock(pts,.012,.004,{seg:18,rad:6,mid:.0195})};
  for(let i=0;i<150;i++){const y=1-1.45*(i+.5)/150,a=i*2.39996,q=Math.sqrt(Math.max(0,1-y*y));const n=V(Math.cos(a)*q,y,Math.sin(a)*q);if(n.z>.35&&n.y<.42)continue;if(n.y<-.1&&n.z>-.05)continue;const p=hc.clone().add(V(n.x*.112,n.y*.112+.05,n.z*.112-.025));gs.push(curl(p,n,.05+r()*.035,.013+r()*.007,7+r()*4))}
  for(const[x,l]of[[-.075,.062],[-.045,.075],[-.012,.06],[.02,.078],[.052,.066],[.08,.06],[-.098,.075],[.1,.075]]){const n=V(x*3,.55,1).normalize();const p=hc.clone().add(V(x,.098-Math.abs(x)*.35,.088-Math.abs(x)*.42));const t=V(x*2.4+(r()-.5)*.5,-1,.28).normalize(),pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push(p.clone().addScaledVector(t,l*u).add(V(Math.sin(u*6+x*40)*.012,0,.016*Math.sin(u*3)+Math.cos(u*6+x*40)*.006)))}gs.push(lock(pts,.012,.003,{seg:16,rad:6,mid:.019}))}
  const hair=R.attach('head',merge(gs),hairM,{line:.0035});
  const api={rig:R,root:R.root,face,setHands,hair,h:1.75,E:{},
    pose(p){R.reset();const B=R.B;const h=p.hips||{};B.hips.position.set(h.x||0,.93+(h.y||0),h.z||0);R.B.head.scale.setScalar(1.13);R.rot('hips',h.rx,h.ry,h.rz);const w=(n)=>{const q=p[n]||[0,0,0];R.rot(n,...q)};['spine','chest','neck','head'].forEach(w);
      const T={};for(const[s,n]of[[1,'L'],[-1,'R']]){const q=p['foot'+n]||{};T[n]=Object.assign(V(q.x??s*.11,q.y??.085,q.z??-.015),{air:q.air})}api.drop=legReach(R,T);const f=(s,n)=>{const q=p['foot'+n]||{};R.ik('leg'+n,'shin'+n,'foot'+n,T[n],V(...(q.pole||[s*.12,0,1])),E(q.rx||0,(q.ry??s*.15),q.rz||0))};f(1,'L');f(-1,'R');
      const a=(s,n)=>{const q=p['hand'+n]||{};armIK(R,n,V(q.x??s*.27,q.y??.9,q.z??.07),q,s)};a(1,'L');a(-1,'R');setHands(p.hl||'relax',p.hr||'relax');if(p.face)face(p.face);hair.rotation.set((p.hairx||0),0,(p.hairz||0))}};
  api.pose({face:{}});return api}

// ================= HIBIKI =================
export function makeHibiki(){
  const R=new Rig({hips:[null,0,1.0,0],spine:['hips',0,1.12,0],chest:['spine',0,1.29,-.005],neck:['chest',0,1.52,-.015],head:['neck',0,1.6,.005],
    armL:['chest',.2,1.465,-.01],foreL:['armL',.375,1.25,-.02],handL:['foreL',.53,1.05,.0],armR:['chest',-.2,1.465,-.01],foreR:['armR',-.375,1.25,-.02],handR:['foreR',-.53,1.05,.0],
    legL:['hips',.105,.97,0],shinL:['legL',.12,.53,.012],footL:['shinL',.125,.085,-.015],legR:['hips',-.105,.97,0],shinR:['legR',-.12,.53,.012],footR:['shinR',-.125,.085,-.015]});
  R.poleRest={legL:V(0,0,1),legR:V(0,0,1),armL:V(0,0,-1),armR:V(0,0,-1)};
  const skin=toon(0x7a4630,{rampName:'skin',rim:1.1,spec:.05}),ind=toon(0x2a3a8f,{grain:.14,rim:1.2}),dark=toon(0x1a2050,{grain:.15}),band=toon(0xe7dcc6,{grain:.25}),silver=toon(0xb4bed6,{rampName:'glossy',rim:1.3,spec:.3}),red=toon(0xc4202a,{grain:.2}),bronze=toon(0xc88a3a,{rampName:'glossy',spec:.7,rim:1.4}),gold=toon(0xf2b53c,{rim:1.2,emissive:0x3a2406}),iron=toon(0x4a4e5a,{rampName:'glossy',spec:.8,rim:1.5}),wood=toon(0x7c2f1e,{rampName:'cloth',grain:.25,rim:1.1}),hide=toon(0xe9d9b8,{grain:.12});
  const hc=V(0,1.73,.012);
  const head=R.skin([ell(hc.clone().add(V(0,.028,-.012)),V(.103,.115,.116),'head',.02),ell(hc.clone().add(V(0,-.035,.012)),V(.084,.094,.09),'head',.05),ell(hc.clone().add(V(0,-.112,.05)),V(.036,.022,.026),'head',.065),
    ell(hc.clone().add(V(.054,-.04,.052)),V(.034,.028,.03),'head',.045),ell(hc.clone().add(V(-.054,-.04,.052)),V(.034,.028,.03),'head',.045),ell(hc.clone().add(V(0,-.036,.106)),V(.011,.016,.018),'head',.024),
    ell(hc.clone().add(V(.102,-.018,-.012)),V(.012,.028,.018),'head',.012),ell(hc.clone().add(V(-.102,-.018,-.012)),V(.012,.028,.018),'head',.012),cap(V(0,1.5,-.02),V(0,1.65,-.004),.054,.046,'neck',.025)],.0075,skin,{spread:.03,line:.003});
  const face=mkFace(R,head.geo,{ex:190,ey:448,ew:98,eh:66,ir:56,iris:['#4a2a06','#c98a1c','#ffe08a'],lash:'#0d0a12',lw:32,fold:'rgba(60,22,14,.8)',hair:'#c3cadb',bw:30,ny:650,my:760,lip:'#3a1210',lipc:'rgba(190,84,70,.9)'},{x0:-.125,x1:.125,y0:hc.y-.15,y1:hc.y+.1});
  // arms: strong, bare
  const A=[ell(V(.195,1.462,-.01),V(.078,.074,.074),'armL',.035),cap(V(.21,1.44,-.01),V(.375,1.25,-.02),.058,.05,'armL',.03),ell(V(.29,1.352,.006),V(.056,.07,.052),'armL',.03,{rz:-.72}),ell(V(.295,1.33,-.035),V(.054,.075,.048),'armL',.03,{rz:-.72}),cap(V(.375,1.25,-.02),V(.525,1.06,-.002),.055,.036,'foreL',.03),ell(V(.415,1.2,-.012),V(.054,.07,.05),'foreL',.03,{rz:-.67})];
  R.skin([...A,...A.map(q=>mir(q)),cap(V(-.12,1.5,-.02),V(.12,1.5,-.02),.05,.05,'chest',.04)],.0095,skin,{line:.0035});
  for(const[s,n]of[[1,'L'],[-1,'R']]){const gs=[];for(let i=0;i<7;i++){const u=.32+i*.1,c=V(lerp(.375,.53,u)*s,lerp(1.25,1.05,u),lerp(-.02,0,u)),t=V(.155*s,-.2,.02).normalize(),a=V(0,0,1),b=t.clone().cross(a).normalize(),a2=b.clone().cross(t),pts=[];const rr=lerp(.056,.041,u);for(let j=0;j<=12;j++){const th=j/12*6.283;pts.push(c.clone().addScaledVector(b,Math.cos(th)*rr).addScaledVector(a2,Math.sin(th)*rr).addScaledVector(t,.012*Math.sin(th+i)))}gs.push(lock(pts,.0125,.0125,{seg:24,rad:6}))}R.attach('fore'+n,merge(gs),band,{line:.002})}
  // coat torso (sleeveless, V-neck), sash
  const T=[ell(V(0,1.39,-.008),V(.158,.125,.112),'chest',.05),ell(V(.066,1.375,.06),V(.074,.066,.062),'chest',.04),ell(V(-.066,1.375,.06),V(.074,.066,.062),'chest',.04),cap(V(0,1.27,0),V(0,1.1,0),.108,.106,'spine',.07),ell(V(0,1.02,0),V(.148,.085,.118),'hips',.06),cap(V(.1,1.5,-.01),V(.165,1.49,-.012),.052,.05,'chest',.03),cap(V(-.1,1.5,-.01),V(-.165,1.49,-.012),.052,.05,'chest',.03)];
  const coat=R.skin(T,.0105,ind,{noise:p=>.0022*Math.sin(p[1]*60+Math.sin(p[0]*30)*2)*Math.sin(p[0]*28)});
  const ringG=(y,rx,rz,r,z=0)=>{const p=[];for(let i=0;i<=20;i++){const a=i/20*6.2832;p.push(V(Math.cos(a)*rx,y,Math.sin(a)*rz+z))}return lock(p,r,r,{seg:44,rad:8})};
  R.attach('spine',merge([ringG(1.115,.118,.112,.022),ringG(1.082,.124,.116,.022)]),red,{line:.003});
  // gold collar + wave stitching decal
  const col=s=>lock([V(s*.1,1.56,-.06),V(s*.098,1.545,.02),V(s*.066,1.47,.118),V(s*.012,1.36,.142),V(-s*.045,1.24,.125),V(-s*.07,1.13,.108)],.0125,.0125,{seg:26,rad:6});
  R.attach('chest',merge([col(1),col(-1)]),gold,{line:.0025});
  const wave=(x,w,h,sc,dense)=>{x.clearRect(0,0,w,h);x.strokeStyle='#ffcf5e';x.lineWidth=5*sc;for(let r=0;r<h/(46*sc)+1;r++)for(let i=-1;i<w/(92*sc)+1;i++){const cx=i*92*sc+(r%2)*46*sc,cy=r*46*sc*dense;for(const q of[42,28,14]){x.beginPath();x.arc(cx,cy,q*sc,Math.PI,0);x.stroke()}}};
  const wt=canvasTex(512,512,(x,w,h)=>{wave(x,w,h,1,1);x.globalCompositeOperation='destination-in';const g=x.createLinearGradient(0,0,512,0);g.addColorStop(0,'#000');g.addColorStop(.28,'#000');g.addColorStop(.36,'transparent');g.addColorStop(.64,'transparent');g.addColorStop(.72,'#000');x.fillStyle=g;x.fillRect(0,0,w,h)});
  const wm=toon(0xffffff,{map:wt,transparent:true,offset:-3,emissive:0x443311,emissiveMap:wt});for(const back of[false,true])put(R.meshes,decalGeo(coat.geo,{x0:-.18,x1:.18,y0:1.16,y1:1.52,off:.002,minN:.15,back}),wm,{skel:R.skel,line:0,cast:false});
  // legs: dark wrapped trousers, bare feet, ankle rings
  const LP=[ell(V(0,1.0,-.005),V(.145,.09,.112),'hips',.05),cap(V(.088,.94,0),V(.12,.53,.012),.094,.074,'legL',.05),cap(V(.12,.53,.012),V(.125,.24,-.01),.08,.05,'shinL',.045),ell(V(.122,.42,-.03),V(.062,.1,.055),'shinL',.04)];for(const q of[LP,LP.map(q=>mir(q))])R.skin(q,.0115,dark);
  const foot=s=>[cap(V(s*.125,.25,-.012),V(s*.125,.07,-.02),.044,.036,'x',.03),cap(V(s*.125,.045,-.04),V(s*.13,.034,.085),.036,.032,'x',.03),...[0,1,2,3,4].map(i=>cap(V(s*(.105+i*.0135),.024,.1),V(s*(.1+i*.0155),.018,.142-i*.009),.0125-(i>0)*.003,.011-(i>0)*.003,'x',.01))];
  for(const[s,n]of[[1,'L'],[-1,'R']]){R.attach('foot'+n,sculpt(foot(s),.0072),skin,{line:.003});const g=ringG(0,.052,.052,.011);R.attach('foot'+n,merge([g.clone().translate(s*.125,.125,-.018),g.clone().translate(s*.125,.153,-.016)]),bronze,{line:.0025})}
  const setHands=hands(R,skin,1.2);
  // coat skirt: open front, simulated flare
  const NA=40,NV=12,sg=new THREE.PlaneGeometry(1,1,NA,NV);const st=canvasTex(2048,512,(x,w,h)=>{x.fillStyle='#2a3a8f';x.fillRect(0,0,w,h);x.save();x.beginPath();x.rect(0,300,w,190);x.clip();x.fillStyle='#1c2768';x.fillRect(0,300,w,190);x.strokeStyle='#f0b545';x.lineWidth=7;for(let r=0;r<6;r++)for(let i=-1;i<24;i++){const cx=i*92+(r%2)*46,cy=330+r*46;for(const q of[42,28,14]){x.beginPath();x.arc(cx,cy,q,Math.PI,0);x.stroke()}}x.restore();x.fillStyle='#ffb52e';x.fillRect(0,290,w,10);x.fillRect(0,492,w,20);x.fillRect(0,0,14,h);x.fillRect(w-14,0,14,h)});
  const skM=toon(0xffffff,{map:st,side:THREE.DoubleSide,rim:1.1});const skirt=put(R.root,sg,skM,{line:0});const lag={x:0,z:0,y:0};
  // hair
  const g=[sculpt([ell(hc.clone().add(V(0,.05,-.022)),V(.112,.104,.116),'x',.03),ell(hc.clone().add(V(0,-.01,-.07)),V(.09,.09,.055),'x',.04)],.01)];const r=rnd(5);
  for(let i=0;i<34;i++){const a=lerp(-1.25,1.25,i/33),o=V(Math.sin(a)*.108,.075-Math.abs(a)*.028,Math.cos(a)*.098-.012);const s=hc.clone().add(o);const m=hc.clone().add(V(Math.sin(a)*.09,.16-Math.abs(a)*.03,.01)),e=hc.clone().add(V(Math.sin(a)*.03,.075,-.13));g.push(lock([s,s.clone().add(V(Math.sin(a)*.008,.035,.004)),m,e],.007,.006,{seg:14,rad:5,mid:.0135}))}
  for(let i=0;i<17;i++){const x=lerp(-.085,.09,i/16),p=hc.clone().add(V(x,.118-Math.abs(x)*.38,.074-Math.abs(x)*.36));const l=.052+.03*Math.sin(i*2.1)+Math.abs(x)*.25,d=(x<-.02?-1:1)*(.3+.25*r());g.push(lock([p.clone().add(V(0,.02,-.03)),p.clone().add(V(d*l*.2,0,.026)),p.clone().add(V(d*l*.6,-l*.6,.038)),p.clone().add(V(d*l,-l,.022))],.009,.0015,{mid:.0165}))}
  for(const[x,l,q]of[[.082,.15,1],[-.082,.17,1],[.06,.09,.7],[-.045,.1,.8],[.095,.12,.8],[-.097,.13,.8]]){const p=hc.clone().add(V(x,.088-Math.abs(x)*.2,.088-Math.abs(x)*.5));g.push(lock([p,p.clone().add(V(x*.22,-l*.1,.026)),p.clone().add(V(x*.36,-l*.55,.022)),p.clone().add(V(x*.2,-l,.008))],.006,.0015,{mid:.0125*q}))}
  R.attach('head',merge(g),silver,{line:.003});
  // braid: chain of plaits + red rope, simulated
  const NB=13,br=[];for(let i=0;i<NB;i++){const s=lerp(.05,.03,i/NB);const o=new THREE.Group();const gg=sculpt([ell(V(.018*(i%2?1:-1),0,0),V(s*.85,s*1.05,s*.72),'x',.02,{rz:(i%2?1:-1)*.6}),ell(V(.014*(i%2?-1:1),s*.35,.004),V(s*.7,s*.8,s*.62),'x',.02,{rz:(i%2?-1:1)*.6})],.009);put(o,gg,silver,{line:.003});if(i%3==1){const p=[];for(let j=0;j<=12;j++){const a=j/12*6.283;p.push(V(Math.cos(a)*s*1.02,.012*Math.sin(a*1),Math.sin(a)*s*.86))}put(o,lock(p,.0095,.0095,{seg:20,rad:6}),red,{line:.002})}R.root.add(o);br.push({o,p:V(),v:V()})}
  put(br[NB-1].o,lock([V(0,-.02,0),V(.005,-.08,0),V(-.01,-.15,.01)],.028,.002,{mid:.03}),silver,{line:.003});
  // war drum (cracked) + sticks
  const drum=makeDrum({wood,hide,bronze,red});drum.scale.setScalar(.72);R.B.chest.add(drum);drum.position.set(0,.09,-.33);drum.rotation.set(0,0,.5);
  const stick=()=>{const g=new THREE.Group();put(g,sculpt([cap(V(0,-.12,0),V(0,.42,0),.019,.027,'x',.01),ell(V(0,.43,0),V(.036,.05,.036),'x',.02),ell(V(0,-.13,0),V(.025,.02,.025),'x',.01)],.0095),iron,{line:.003});for(const y of[.1,.3])put(g,ringG(y,.026,.026,.006),gold,{line:0});return g};
  const stL=stick(),stR=stick();const HG=n=>{const g=new THREE.Group();g.position.set(0,-.088,.026);g.rotation.z=Math.PI/2;R.B['hand'+n].add(g);return g};const gl=HG('L'),gr=HG('R');gl.add(stL);gr.add(stR);for(const g of[gl,gr]){g.position.set(0,-.09,.022);g.quaternion.setFromUnitVectors(V(0,1,0),V(0,-.62,.78).normalize())}
  let first=true,lastP=V();
  const api={rig:R,root:R.root,face,setHands,drum,sticks:[gl,gr],h:1.85,wind:V(),
    pose(p){R.reset();const B=R.B,h=p.hips||{};B.hips.position.set(h.x||0,1+(h.y||0),h.z||0);B.head.scale.setScalar(1.1);R.rot('hips',h.rx,h.ry,h.rz);['spine','chest','neck','head'].forEach(n=>R.rot(n,...(p[n]||[0,0,0])));
      const T={};for(const[s,n]of[[1,'L'],[-1,'R']]){const q=p['foot'+n]||{};T[n]=Object.assign(V(q.x??s*.15,q.y??.085,q.z??-.015),{air:q.air})}api.drop=legReach(R,T);const f=(s,n)=>{const q=p['foot'+n]||{};R.ik('leg'+n,'shin'+n,'foot'+n,T[n],V(...(q.pole||[s*.25,0,1])),E(q.rx||0,(q.ry??s*.25),q.rz||0))};f(1,'L');f(-1,'R');
      const a=(s,n)=>{const q=p['hand'+n]||{};armIK(R,n,V(q.x??s*.33,q.y??1.0,q.z??.07),{pole:[s*.8,-.3,-1],...q},s)};a(1,'L');a(-1,'R');setHands(p.hl||(p.sticks===false?'relax':'grip'),p.hr||(p.sticks===false?'relax':'grip'));if(p.face)face(p.face);drum.visible=p.drum!==false;gl.visible=gr.visible=p.sticks!==false},
    reset(){first=true},
    sim(dt,t){const root=R.root;root.updateMatrixWorld(true);const hw=B=>R.B[B].getWorldPosition(V());
      // braid in world space
      const an=R.B.head.localToWorld(V(0,.11,-.15)),down=V(0,-1,0),L=.064*1.02;if(first){br.forEach((b,i)=>{b.p.copy(an).add(V(0,-L*i,-.02*Math.min(i,4)));b.v.set(0,0,0)});lastP.copy(hw('hips'));lag.x=lag.z=lag.y=0;first=false}
      const chest=R.B.chest.localToWorld(V(0,.05,-.12));const back=V(0,0,-1).applyQuaternion(root.quaternion);
      if(drum.visible){const C=(x,y,z)=>R.B.chest.localToWorld(V(x,y,z)),sw=Math.sin(t*1.7)*.012,P=[an,C(.13,.34,-.13),C(.185,.31,.0),C(.18,.22,.15),C(.165,.05,.2),C(.15+sw,-.15,.205),C(.14+sw*2,-.4,.2),C(.14,-.9,.2)];let s=0,k=0,pos=0;br.forEach((b,i)=>{const want=i*L;while(k<P.length-2&&want>pos+P[k].distanceTo(P[k+1])){pos+=P[k].distanceTo(P[k+1]);k++}b.p.copy(P[k]).lerp(P[k+1],(want-pos)/P[k].distanceTo(P[k+1]));b.v.set(0,0,0)})}else for(let k=0,K=Math.max(1,Math.round(dt*72));k<K;k++){const d=dt/K;br.forEach((b,i)=>{if(!i){b.p.copy(an);return}b.v.y-=11*d;b.v.addScaledVector(api.wind,d);b.v.x+=nz(t*1.1,i*.2)*.5*d;{const on=drum.visible,bk=on?Math.min(.5,.05+.06*i):.03+.004*i,dn=on?Math.max(0,i-6)*L*.95+Math.min(i,6)*L*.45:i*L*.98;const tg=an.clone().addScaledVector(back,bk);tg.y-=dn;b.v.addScaledVector(tg.sub(b.p),42*d);b.v.y+=8*d}b.v.multiplyScalar(Math.exp(-7*d));const o=b.p.clone();b.p.addScaledVector(b.v,d);const q=br[i-1].p;let e=b.p.clone().sub(q).setLength(L);b.p.copy(q).add(e);{const hb=b.p.clone().sub(an).dot(back);if(hb<.02){b.p.addScaledVector(back,.02-hb);e=b.p.clone().sub(q).setLength(L);b.p.copy(q).add(e)}}const c=b.p.clone().sub(chest);const dd=c.dot(back),lim=.04;b.v.copy(b.p).sub(o).divideScalar(d).clampLength(0,5);if(dd<lim&&c.y>-.7&&c.y<.36){b.p.addScaledVector(back,(lim-dd)*.3);const vb=b.v.dot(back);if(vb<0)b.v.addScaledVector(back,-vb)}})}
      
      br.forEach((b,i)=>{b.o.position.copy(root.worldToLocal(b.p.clone()));const n=i<NB-1?br[i+1].p:b.p.clone().add(b.p).sub(br[i-1].p);const d=root.worldToLocal(n.clone()).sub(b.o.position).negate().normalize();b.o.quaternion.setFromUnitVectors(V(0,1,0),d)});
      // skirt lag
      const hp=hw('hips'),vel=hp.clone().sub(lastP).divideScalar(Math.max(dt,1e-3));lastP.copy(hp);const lv=vel.applyQuaternion(root.quaternion.clone().invert());const k=1-Math.exp(-dt*7);lag.x+=(clamp(-lv.x*.09,-.4,.4)-lag.x)*k;lag.z+=(clamp(-lv.z*.09,-.45,.45)-lag.z)*k;lag.y+=(clamp(-lv.y*.1,-.12,.5)-lag.y)*k;
      const P=sg.attributes.position,c=root.worldToLocal(hw('hips')),kl=R.pRoot('shinL'),kr=R.pRoot('shinR');const hr=R.B.hips.rotation.y;
      for(let j=0;j<=NV;j++)for(let i=0;i<=NA;i++){const u=i/NA,v=j/NV,a=Math.PI*.5+.2+(Math.PI*2-.4)*u-hr;const fl=.115+v*(.17+Math.max(0,lag.y)*.6)+.02*v*Math.sin(u*44+Math.sin(t*2+u*6))+.02*v*nz(t*2.2,u*5);let x=Math.cos(a)*(fl+.03),z=Math.sin(a)*fl;let y=.085-v*.62+Math.max(0,lag.y)*v*.55;x+=lag.x*v*v;z+=lag.z*v*v;
        x+=c.x;y+=c.y;z+=c.z;for(const q of[kl,kr]){const dy=1-clamp(Math.abs(y-q.y)/.28),dx=x-q.x,dz=z-q.z,dl=Math.hypot(dx,dz);if(dy>0&&dl<.16){const s=(.16-dl)*dy;x+=dx/(dl+.001)*s;z+=dz/(dl+.001)*s}}P.setXYZ(j*(NA+1)+i,x,Math.max(y,.03),z)}P.needsUpdate=true;sg.computeVertexNormals()}};
  api.settle=()=>{first=true;for(let i=0;i<50;i++)api.sim(1/24,i/24)};api.pose({face:{smile:.6}});api.settle();return api}
export function makeDrum(M){const g=new THREE.Group();const pr=[];for(let i=0;i<=16;i++){const u=i/16*2-1;pr.push(new THREE.Vector2(.36+.075*(1-u*u),u*.42))}const b=new THREE.LatheGeometry(pr,40);b.rotateX(Math.PI/2);put(g,b,M.wood,{line:.006});
  const t=canvasTex(512,512,(x)=>{x.fillStyle='#ecdcb8';x.fillRect(0,0,512,512);const q=x.createRadialGradient(256,256,60,256,256,256);q.addColorStop(0,'rgba(120,70,30,.25)');q.addColorStop(.5,'rgba(120,70,30,0)');q.addColorStop(1,'rgba(90,50,20,.5)');x.fillStyle=q;x.fillRect(0,0,512,512);x.strokeStyle='#27408f';x.lineWidth=12;for(let k=0;k<3;k++){x.save();x.translate(256,256);x.rotate(k*2.094);x.beginPath();for(let a=0;a<2.6;a+=.05){const r=24+a*34;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.stroke();x.restore()}});
  const crackT=canvasTex(512,512,(x)=>{});const face=(z)=>{const c=new THREE.CircleGeometry(.36,40);if(z<0)c.rotateY(Math.PI);c.translate(0,0,z);const m=toon(0xffffff,{map:t,rim:.4});put(g,c,m,{line:0});const c2=c.clone().translate(0,0,Math.sign(z)*.002);const gm=new THREE.MeshBasicMaterial({map:crackT,transparent:true,depthWrite:false});put(g,c2,gm,{line:0,cast:false});return m};const f1=face(.422);face(-.422);
  const tk=[];for(const z of[.375,-.375])for(let i=0;i<22;i++){const a=i/22*6.283,s=new THREE.SphereGeometry(.0155,8,6);s.translate(Math.cos(a)*.382,Math.sin(a)*.382,z);tk.push(s)}put(g,merge(tk),M.bronze,{line:0});
  for(const z of[-.24,.24]){const p=[];for(let i=0;i<=20;i++){const a=i/20*6.283;p.push(V(Math.cos(a)*.418,Math.sin(a)*.418,z))}put(g,lock(p,.017,.017,{seg:44,rad:6}),M.red,{line:.003})}
  // old crack in the wood + growing crack on skin
  const oc=toon(0x140607);const cr=[];const r=rnd(8);let a=1.1;let q=V(Math.cos(a)*.40,Math.sin(a)*.40,.41);const pts=[q];for(let i=1;i<9;i++){a+=(r()-.5)*.28;const z=.41-i*.075;const rr=.366+.075*(1-(z/.42)**2);pts.push(V(Math.cos(a)*rr,Math.sin(a)*rr,z))}put(g,lock(pts,.014,.004,{seg:40,rad:5}),oc,{line:0});
  let lk=-1;g.crack=(k,glow=0)=>{const s=Math.round(k*40)+glow*1000;if(s==lk)return;lk=s;const x=crackT.userData.ctx;x.clearRect(0,0,512,512);if(k>0){const r=rnd(21);x.lineCap='round';for(const pass of glow?[0,1]:[0]){const rr=rnd(21);x.strokeStyle=pass?`rgba(255,200,90,${glow})`:'#1a0906';for(let i=0;i<9;i++){let a=i*.7+rr()*.5,px=256,py=256,L=k*(120+rr()*130);x.beginPath();x.moveTo(px,py);x.lineWidth=(pass?4:11)*(1-.0*i);for(let d=0;d<L;d+=22){a+=(rr()-.5)*.9;px+=Math.cos(a)*22;py+=Math.sin(a)*22;x.lineTo(px,py)}x.stroke()}}}crackT.needsUpdate=true};g.crack(.0);return g}

// ================= MUGON =================
export function makeMugon(){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);const H=2.74;
  const por=toon(0xe9e4e2,{rampName:'skin',rim:1.6,spec:.35}),ptMap=(side)=>canvasTex(1024,1024,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,1024,1024);const r=rnd(side>0?31:47);x.lineCap='round';for(let i=0;i<15;i++){let a=r()*6.28,px=r()*1024,py=r()*1024;for(let k=0;k<22;k++){x.strokeStyle='rgba(28,14,20,.9)';x.lineWidth=Math.max(1,7-k*.3);x.beginPath();x.moveTo(px,py);a+=(r()-.5)*1.1;px+=Math.cos(a)*22;py+=Math.sin(a)*22;x.lineTo(px,py);x.stroke()}}const g=x.createLinearGradient(0,0,0,1024);g.addColorStop(0,'rgba(60,20,34,.5)');g.addColorStop(.35,'rgba(60,20,34,0)');x.fillStyle=g;x.fillRect(0,0,1024,1024)});
  const head=new THREE.Group();head.position.y=H-.34;const neck=new THREE.Group();neck.position.y=H-.52;body.add(neck);head.position.y=.18;neck.add(head);
  // two porcelain halves hinged at the sides of the face
  const shell=(ps,pl)=>{const g=new THREE.SphereGeometry(1,40,48,ps,pl);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=-p.getZ(i),y=p.getY(i),z=-p.getX(i);const w=y<0?1-.42*Math.pow(-y,1.4):1;p.setXYZ(i,-x*.165*w,y*.275,z*.185*w)}g.computeVertexNormals();return g};
  const inM=toon(0x5a0a14,{side:THREE.BackSide,rim:.6});const halves=[];put(head,shell(-Math.PI/2*3,Math.PI),toon(0xf2eceb,{rampName:'skin',rim:1.5,spec:.5,map:ptMap(1)}),{line:.006});
  for(const s of[1,-1]){const g=shell(s>0?-Math.PI/2:0,Math.PI/2);const hin=new THREE.Group();hin.position.set(s*.163,0,0);g.translate(-s*.163,0,0);put(hin,g,toon(0xf2eceb,{rampName:'skin',rim:1.5,spec:.5,map:ptMap(s)}),{line:.006});put(hin,g.clone(),inM,{line:0,cast:false}).scale.setScalar(.985);head.add(hin);halves.push(hin)}
  const seam=put(head,lock([V(0,.27,.03),V(0,.2,.132),V(0,.08,.18),V(0,-.05,.181),V(0,-.18,.118),V(0,-.262,.04)],.0045,.0045,{seg:30,rad:5,mid:.006}),new THREE.MeshBasicMaterial({color:0x08000a}),{line:0,cast:false});
  const voidS=put(head,new THREE.SphereGeometry(1,32,24).scale(.15,.255,.13),new THREE.MeshBasicMaterial({color:0x000000}),{line:0,cast:false});
  const vr=put(head,new THREE.TorusGeometry(1,.028,10,60).scale(.158,.262,.2),new THREE.MeshBasicMaterial({color:0xff1a22}),{line:0,cast:false});vr.visible=false;
  const gcr=[];const gcm=new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.6,.6)});{const r=rnd(77);for(let i=0;i<11;i++){let a=(i/10-.5)*2.6,b=(r()-.5)*1.8;const pts=[];for(let k=0;k<7;k++){a+=(r()-.5)*.5;b=clamp(b+(r()-.5)*.6,-1.3,1.3);const w=Math.sin(b)<0?1-.42*Math.pow(-Math.sin(b),1.4):1;pts.push(V(Math.sin(a)*Math.cos(b)*.172*w,Math.sin(b)*.283,Math.cos(a)*Math.cos(b)*.193*w))}gcr.push(put(head,lock(pts,.003,.0015,{seg:20,rad:4,mid:.006}),gcm,{line:0,cast:false}))}}
  // robe: strips of torn sheet music on a flowing body
  const mus=(x,w,h,seed,base)=>{const r=rnd(seed);x.fillStyle=base;x.fillRect(0,0,w,h);const S=7;for(let k=0;k<S;k++){const y=40+k*(h-60)/S;x.strokeStyle='rgba(196,74,74,.6)';x.lineWidth=2.4;for(let l=0;l<5;l++){x.beginPath();x.moveTo(0,y+l*13);x.lineTo(w,y+l*13);x.stroke()}x.fillStyle='rgba(214,60,62,.85)';x.strokeStyle='rgba(214,60,62,.85)';x.lineWidth=4;for(let i=0;i<w/52;i++){const nx=20+i*52+r()*20,ny=y+Math.floor(r()*9)*6.5;x.beginPath();x.ellipse(nx,ny,9.5,7,-.35,0,7);x.fill();x.beginPath();x.moveTo(nx+8,ny);x.lineTo(nx+8,ny-44);x.stroke();if(r()>.6){x.lineWidth=7;x.beginPath();x.moveTo(nx+8,ny-44);x.lineTo(nx+56,ny-38+r()*10);x.stroke();x.lineWidth=4}}}for(let i=0;i<9;i++){x.fillStyle='rgba(10,0,6,.35)';x.beginPath();x.ellipse(r()*w,r()*h,20+r()*50,30+r()*90,0,0,7);x.fill()}};
  const tx=[['#16060c',3],['#0f050a',4],['#6e0f1b',5]].map(([b,s])=>canvasTex(512,1024,(x,w,h)=>{mus(x,w,h,s,b);x.globalCompositeOperation='destination-out';const r=rnd(s*9);x.beginPath();x.moveTo(0,h);for(let i=0;i<=26;i++)x.lineTo(i/26*w,h-14-r()*110*(i%2?1:.4));x.lineTo(w,h);x.fill();for(const sd of[0,1]){x.beginPath();x.moveTo(sd*w,0);for(let i=0;i<=30;i++)x.lineTo(sd?w-r()*16:r()*16,i/30*h);x.lineTo(sd*w,h);x.fill()}}));
  const mats=tx.map(t=>{const m=toon(0xffffff,{map:t,side:THREE.DoubleSide,rim:1.3,emissive:0x5a1016,emissiveMap:t});m.alphaTest=.5;return m});
  const NVv=16,NU=3,strips=[];const r=rnd(12);
  for(let L=0;L<3;L++){const n=[13,14,15][L];for(let i=0;i<n;i++){const g=new THREE.PlaneGeometry(1,1,NU,NVv);const o=put(body,g,mats[[0,1,0,2,1,0,1,2][(i*3+L*5)%8]],{line:0});strips.push({g,o,a:(i+L*.5)/n*6.283,L,len:[1,.72,.42][L]*(.93+r()*.12),w:6.283/n*1.32,s:r()*9})}}
  const core=put(body,new THREE.LatheGeometry([[.0,.02],[.34,.05],[.28,.6],[.2,1.2],[.15,1.7],[.19,2.0],[.13,2.2],[.05,2.3]].map(a=>new THREE.Vector2(...a)),24),toon(0x16040a,{rim:.6}),{line:0});
  const neckM=put(neck,sculpt([cap(V(0,-.14,0),V(0,.02,0),.055,.05,'x')],.014),toon(0x1b0a10,{rim:1}),{line:.003});
  // ruff of paper
  for(let i=0;i<16;i++){const g=new THREE.PlaneGeometry(.2,.26,2,3);const a=i/16*6.283;g.rotateX(-.9-(i%2)*.25);g.translate(0,.0,.17);g.rotateY(a);put(neck,g.translate(0,-.12-(i%2)*.02,0),mats[i%3],{line:0})}
  // arms: long 2-bone sleeves + six-fingered hands with bells
  const bell=toon(0xd9d2cc,{rampName:'glossy',rim:1.6,spec:.9});const handM=toon(0xe3dcda,{rampName:'skin',rim:1.4});
  const arms=[1,-1].map(s=>{const hand=new THREE.Group();body.add(hand);const fing=[];const palm=put(hand,sculpt([ell(V(0,-.09,0),V(.062,.085,.026),'x',.03),cap(V(0,.04,0),V(0,-.06,0),.03,.04,'x',.03)],.012),handM,{line:.004});
    for(let i=0;i<6;i++){const f=new THREE.Group();const thumb=i==0;f.position.set((thumb?-.055*s:(i-3)*.026*s),thumb?-.07:-.155,.0);const L=[.13,.2,.225,.235,.22,.18][i]*1.1;const f2=new THREE.Group(),f3=new THREE.Group();const a=L*.45,b=L*.32,c=L*.3;f2.position.y=-a;f3.position.y=-b;f.add(f2);f2.add(f3);put(f,sculpt([cap(V(),V(0,-a,0),.015,.0125,'x')],.007),handM,{line:.003});put(f2,sculpt([cap(V(),V(0,-b,0),.0135,.011,'x')],.007),handM,{line:.003});put(f3,sculpt([cap(V(),V(0,-c,0),.0115,.007,'x')],.006),handM,{line:.003});
      const bl=new THREE.Group();bl.position.y=-c-.004;f3.add(bl);const bg=new THREE.LatheGeometry([[0,0],[.009,-.002],[.013,-.012],[.015,-.026],[.022,-.036]].map(q=>new THREE.Vector2(...q)),14);const m2=bell.clone();m2.side=THREE.DoubleSide;m2.onBeforeCompile=bell.onBeforeCompile;m2.customProgramCacheKey=bell.customProgramCacheKey;put(bl,bg,m2,{line:.002});hand.add(f);fing.push({f,f2,f3,bl,thumb,i})}
    const sl=[0,1,2,3,4,5,6].map(i=>{const g=new THREE.PlaneGeometry(1,1,3,12);return{g,o:put(body,g,mats[i%3],{line:0}),a:i/7*6.283}});const under=put(body,new THREE.CylinderGeometry(1,1,1,10,8,true),toon(0x1c060d,{side:THREE.DoubleSide,rim:.8}),{line:0});return{s,hand,fing,sl,under}});
  // ink dripping upward
  const ND=46,dg=sculpt([ell(V(0,-.01,0),V(.016,.02,.016),'x',.01),cap(V(0,0,0),V(0,.045,0),.011,.002,'x',.01)],.007);const drops=new THREE.InstancedMesh(dg,toon(0x120308,{rampName:'glossy',rim:2,spec:.8}),ND);drops.frustumCulled=false;body.add(drops);const ds=Array.from({length:ND},()=>({a:r()*6.283,q:r(),s:.6+r()*1.1,sp:.18+r()*.25,rr:.36+r()*.32}));
  const st={vx:0,vz:0,last:null};const api={root,head,h:H,open:0,
    pose(p,t,dt=.04){ // p: lean, headYaw,headPitch,headRoll,open,handL,handR{x,y,z,curl,spread,rot},bulge
      const P=root.position;if(!st.last)st.last=P.clone();const v=P.clone().sub(st.last).divideScalar(Math.max(dt,1e-3));st.last.copy(P);v.applyQuaternion(root.quaternion.clone().invert());const k=1-Math.exp(-dt*3);st.vx+=(clamp(v.x*.12,-.5,.5)-st.vx)*k;st.vz+=(clamp(v.z*.12,-.6,.6)-st.vz)*k;
      const bul=p.bulge||0,lx=p.leanX||0,lz=p.lean||0;const sway=y=>{const u=y/H;return[lx*u*u+Math.sin(t*.9+u*2.4)*.03*u-st.vx*(1-u)*(1-u),lz*u*u+Math.cos(t*.7+u*2)*.025*u-st.vz*(1-u)*(1-u)]};
      const rad=y=>{const u=y/2.2;const b=u<.25?lerp(.42,.33,u/.25):u<.62?lerp(.33,.19,(u-.25)/.37):u<.88?lerp(.19,.23,(u-.62)/.26):lerp(.23,.11,(u-.88)/.12);return b*(1+bul*Math.exp(-Math.pow((u-.6)/.25,2))*1.5)};
      for(const q of strips){const A=q.g.attributes.position;const top=2.2-q.L*.02,len=2.2*q.len+(q.L==0?.0:0);for(let j=0;j<=NVv;j++){const vv=j/NVv;let y=top-vv*len;const R=rad(Math.max(y,0))+.012+q.L*.03+vv*vv*(q.L?.07:.05);const fl=(Math.sin(t*1.25+q.s+vv*4.2)*.05+Math.sin(t*2.1+q.s*2+vv*7)*.02)*vv;const[sx,sz]=sway(Math.max(y,0));y+=Math.max(0,.03-y)*1+(q.L==0?Math.abs(Math.sin(q.s+t*.8))*.06*vv*vv:0);for(let i=0;i<=NU;i++){const w=(i/NU-.5)*q.w*(1-.25*vv*(q.L>0?1:0));const a=q.a+w;const rr=R+fl+(Math.abs(i/NU-.5)<.2?.012:-.012);A.setXYZ(j*(NU+1)+i,Math.sin(a)*rr*1.08+sx,y,Math.cos(a)*rr+sz)}}A.needsUpdate=true;q.g.computeVertexNormals()}
      const[cx,cz]=sway(2.2);core.position.set(cx*.5,0,cz*.5);core.scale.set(1+bul*.8,1,1+bul*.8);neck.position.set(cx,H-.52,cz);neck.rotation.set((p.neckX||0)+lz*.25,0,0);head.rotation.set(p.headPitch||0,p.headYaw||0,p.headRoll||0,'YXZ');
      const op=clamp(p.open||0);api.open=op;halves[0].rotation.y=op*1.95;halves[1].rotation.y=-op*1.95;seam.visible=op<.03;vr.visible=op>.05;vr.scale.set(ss(0,.4,op),ss(0,.3,op),ss(0,.4,op));const cr=p.glow||0;gcr.forEach((g,i)=>g.visible=cr>i/gcr.length);head.scale.setScalar(1+(p.headBulge||0));
      arms.forEach((A,ai)=>{const q=(ai?p.handR:p.handL)||{},s=A.s;const sh=V(s*.17*(1+bul*.6)+cx,2.08,cz),e=V(q.x??s*.42,q.y??1.15,q.z??.25);const d=e.clone().sub(sh),L=d.length();const el=sh.clone().addScaledVector(d,.5).add(V(s*.16,-.16,-.12).multiplyScalar(clamp(1.6-L,.1,1)));A.hand.position.copy(e);const cv=new THREE.QuadraticBezierCurve3(sh,el,e);const T=cv.getTangent(1);A.hand.quaternion.setFromUnitVectors(V(0,-1,0),T).multiply(E(q.rx||0,q.ry||0,q.rz||0));A.hand.scale.setScalar(q.sc||1.15);
        const cu=q.curl??.25,sp=q.spread??.25;for(const f of A.fing){const w=Math.sin(t*1.3+f.i*.9+ai*2)*.05;f.f.rotation.set(-(f.thumb?.2:cu*.75)+w,0,(f.thumb?-.55*s:(f.i-3)*.13*s*sp*2));f.f2.rotation.x=-cu*.95+w;f.f3.rotation.x=-cu*.7+w;f.bl.rotation.x=cu*1.2+Math.sin(t*2.2+f.i)*.12}
        const fr=[];for(let j=0;j<=12;j++){const u=j/12,c=cv.getPoint(u),tn=cv.getTangent(u);const b=v1.crossVectors(tn,V(0,0,1)).normalize().clone(),n=b.clone().cross(tn);fr.push({c,b,n,u})}
        for(const S of A.sl){const G=S.g.attributes.position;for(let j=0;j<=12;j++){const f=fr[j],w0=.085+.11*f.u*f.u+.03*Math.sin(t*1.5+S.a+f.u*4)*f.u;for(let i=0;i<=3;i++){const a=S.a+(i/3-.5)*1.2;G.setXYZ(j*4+i,f.c.x+(f.b.x*Math.cos(a)+f.n.x*Math.sin(a))*w0,f.c.y+(f.b.y*Math.cos(a)+f.n.y*Math.sin(a))*w0-f.u*f.u*.05*(1+Math.sin(a)),f.c.z+(f.b.z*Math.cos(a)+f.n.z*Math.sin(a))*w0)}}G.needsUpdate=true;S.g.computeVertexNormals()}
        const UG=A.under.geometry.attributes.position;for(let j=0;j<=8;j++){const f=fr[Math.round(j/8*12)];for(let i=0;i<=10;i++){const a=i/10*6.283,w=.075;UG.setXYZ(j*11+i,f.c.x+(f.b.x*Math.cos(a)+f.n.x*Math.sin(a))*w,f.c.y+(f.b.y*Math.cos(a)+f.n.y*Math.sin(a))*w,f.c.z+(f.b.z*Math.cos(a)+f.n.z*Math.sin(a))*w)}}UG.needsUpdate=true;A.under.geometry.computeVertexNormals()});
      const M=new THREE.Matrix4();ds.forEach((d,i)=>{const u=(d.q+t*d.sp)%1;const y=u*1.5;const s=d.s*Math.sin(u*Math.PI)*1.1;M.compose(V(Math.sin(d.a+u*.5)*(d.rr+u*.1),y+.04,Math.cos(d.a+u*.5)*(d.rr+u*.1)),Q(),V(s,s*(1+u*.8),s));drops.setMatrixAt(i,M)});drops.instanceMatrix.needsUpdate=true},
    resetLag(){st.last=null;st.vx=st.vz=0}};
  api.pose({},0);return api}
