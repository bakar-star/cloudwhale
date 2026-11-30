/* Babylon.js layer for Cloud Whale: animated sea, 3D donuts, 3D boosts (power-up bubbles + rainbow donut), light motes.
   Sky, clouds, whale (2D narwhal), hazards, HUD and menus are all the original 2D art. If anything fails the 2D art takes over. */
(function(){
const G=window.GFX=window.GFX||{ready:false};
if(/[?&]2d=1/.test(location.search)||!window.BABYLON){console.warn('gfx3d: Babylon.js not loaded, using 2D art');G.done=true;return}
const B=BABYLON,W=640,H=360,cv=document.getElementById('b');
const fail=e=>{console.warn('gfx3d: falling back to 2D',e);G.ready=false;G.done=true;if(cv)cv.style.display='none'};
try{
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
/* Keep the original 640x360 game layer, but use real edge smoothing on capable devices. */
const eng=new B.Engine(cv,false,{stencil:false,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false},false);
cv.addEventListener('webglcontextlost',()=>fail('context lost'));
const sc=new B.Scene(eng);sc.clearColor=new B.Color4(0,0,0,0);sc.skipPointerMovePicking=true;sc.autoClearDepthAndStencil=true;
const cam=new B.FreeCamera('cam',new B.Vector3(W/2,-H/2,-200),sc);cam.setTarget(new B.Vector3(W/2,-H/2,0));
cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA;cam.orthoLeft=-W/2;cam.orthoRight=W/2;cam.orthoTop=H/2;cam.orthoBottom=-H/2;cam.minZ=1;cam.maxZ=400;
const hl=new B.HemisphericLight('h',new B.Vector3(0,1,-.6),sc);hl.intensity=.75;
const dl=new B.DirectionalLight('d',new B.Vector3(.35,-.55,1),sc);dl.intensity=1.05;
/* A restrained glow pass gives the existing collectible materials a soft arcade-game bloom.
   It is optional: unsupported devices keep the original renderer without losing gameplay. */
let glow=null;try{glow=new B.GlowLayer('cwGlow',sc,{blurKernelSize:mobile?16:32});glow.intensity=.38}catch(e){console.warn('gfx3d: glow disabled',e)}
const VS='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 vUV;void main(){vUV=uv;gl_Position=worldViewProjection*vec4(position,1.);}';
function shader(name,fs,uni){B.Effect.ShadersStore[name+'VertexShader']=VS;B.Effect.ShadersStore[name+'FragmentShader']=fs;
 const m=new B.ShaderMaterial(name,sc,{vertex:name,fragment:name},{attributes:['position','uv'],uniforms:['worldViewProjection'].concat(uni)});
 m.backFaceCulling=false;m.onError=(e,err)=>fail(err);return m}
/* animated sea with caustics */
const seaM=shader('cwsea','precision mediump float;varying vec2 vUV;uniform float time,bgx;uniform vec3 botCol;'+
'void main(){float x=vUV.x*660.-10.,py=(1.-vUV.y)*400.;float wave=8.+sin(x*.03+time*2.+bgx*.008)*4.;float dp=(py-wave)/290.;'+
'float a=smoothstep(0.,1.5,py-wave);vec3 col=mix(vec3(.10,.62,.77),vec3(.02,.16,.27),smoothstep(0.,1.,dp));col=mix(col,botCol*vec3(.48,.72,.92),.22);'+
'float cs=sin(x*.05+time)+sin(py*.07-time*1.3)+sin((x+py)*.04+time*.7);col+=pow(max(0.,cs/3.),3.)*(1.-clamp(dp,0.,1.))*.28*vec3(.6,1.,1.);'+
'float fo=smoothstep(5.,0.,py-wave)*(.55+.45*sin(x*.45+time*3.)*sin(x*.13-time*1.7));col=mix(col,vec3(.92,1.,1.),clamp(fo,0.,1.)*.8);col+=pow(max(0.,sin(x*.31+time*2.)*sin(py*.37-time*1.7)),12.)*.45*(1.-clamp(dp,0.,1.));gl_FragColor=vec4(col,clamp(a*.55+clamp(fo,0.,1.)*.4*a,0.,1.));}',['time','bgx','botCol']);
seaM.needAlphaBlending=()=>true;
const sea=B.MeshBuilder.CreatePlane('sea',{width:660,height:400},sc);sea.position.set(W/2,-300,40);sea.material=seaM;
/* materials */
const std=(r,g,b,e)=>{const m=new B.StandardMaterial('m',sc);m.diffuseColor=new B.Color3(r,g,b);m.specularColor=new B.Color3(.4,.4,.4);m.specularPower=32;m.emissiveColor=new B.Color3(r*(e||.22),g*(e||.22),b*(e||.22));m.freeze();return m};
const tex=(w,h,fn)=>{const t=new B.DynamicTexture('t',{width:w,height:h},sc,true);fn(t.getContext(),w,h);t.update();return t};
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
const texM=(t,e)=>{const m=new B.StandardMaterial('m',sc);m.diffuseTexture=t;m.specularColor=new B.Color3(.35,.35,.35);m.specularPower=40;m.emissiveColor=new B.Color3(e,e*.95,e*.9);m.freeze();return m};
const doughT=tex(128,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f3c98a');g.addColorStop(.45,'#e0a25a');g.addColorStop(.8,'#b9722f');g.addColorStop(1,'#f3c98a');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){c.fillStyle='rgba('+(i%3?'120,70,20':'255,235,190')+','+(.08+rnd()*.14)+')';c.beginPath();c.arc(rnd()*w,rnd()*h,.6+rnd()*1.4,0,7);c.fill()}});
const FR=[['#ff74ad','#ffa6cd'],['#eef1ff','#ffffff'],['#6b402e','#8d5c42']],SPR=['#ff4d6d','#ffd23f','#4dd0e1','#7bd957','#b57bff','#ffffff'];
const frostT=FR.map((f,vi)=>tex(256,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,f[0]);g.addColorStop(.5,f[1]);g.addColorStop(1,f[0]);c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='rgba(255,255,255,.3)';c.fillRect(0,h*.2,w,h*.08);
 for(let i=0;i<46;i++){c.save();c.translate(rnd()*w,h*.15+rnd()*h*.7);c.rotate(rnd()*6.28);c.fillStyle=SPR[(i+vi)%SPR.length];c.fillRect(-5,-1.6,10,3.2);c.restore()}}));
/* torus UVs run once around the ring: tile the texture so sprinkles/grain keep their shape instead of stretching */
doughT.uScale=3;frostT.forEach(t=>{t.uScale=3;t.anisotropicFilteringLevel=4});doughT.anisotropicFilteringLevel=4;
const doughM=texM(doughT,.28),frostM=frostT.map(t=>texM(t,.3));
const gc=new Map();
function gradM(c,e){const key=[c.r,c.g,c.b].map(v=>v.toFixed(2)).join()+e;let m=gc.get(key);if(!m){const f=(v,k,o)=>Math.min(255,Math.round(v*255*k+o));
 const t=tex(32,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgb('+f(c.r,1.2,40)+','+f(c.g,1.2,40)+','+f(c.b,1.2,40)+')');g.addColorStop(1,'rgb('+f(c.r,.7,0)+','+f(c.g,.7,0)+','+f(c.b,.7,0)+')');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.1)';for(let i=0;i<30;i++)x.fillRect(rnd()*w,rnd()*h,2,1)});
 m=texM(t,e);gc.set(key,m)}return m}
/* 3D donuts, pooled (3 meshes each) */
const pool=[];
function make(){const root=new B.TransformNode('r',sc);
 const dough=B.MeshBuilder.CreateTorus('d',{diameter:17,thickness:7.5,tessellation:32},sc);dough.rotation.x=Math.PI/2;dough.material=doughM;dough.parent=root;
 const frost=B.MeshBuilder.CreateTorus('f',{diameter:16.5,thickness:5.6,tessellation:32},sc);frost.rotation.x=Math.PI/2;frost.scaling.y=.6;frost.position.z=-2.2;frost.material=frostM[0];frost.parent=root;

 root.setEnabled(false);return{root,frost}}
/* drifting light motes */
const dt=new B.DynamicTexture('dot',64,sc,false),cx=dt.getContext(),gr=cx.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,64,64);dt.update();
const ps=new B.ParticleSystem('motes',mobile?34:72,sc);ps.particleTexture=dt;ps.emitter=new B.Vector3(W+20,-H/2,10);ps.minEmitBox=new B.Vector3(0,-H/2,0);ps.maxEmitBox=new B.Vector3(0,H/2,0);
ps.direction1=new B.Vector3(-1,.1,0);ps.direction2=new B.Vector3(-1,-.1,0);ps.minEmitPower=25;ps.maxEmitPower=70;ps.emitRate=mobile?4:9;ps.minLifeTime=6;ps.maxLifeTime=11;ps.minSize=1.5;ps.maxSize=4.5;
ps.color1=new B.Color4(1,1,.9,.5);ps.color2=new B.Color4(.8,.9,1,.4);ps.colorDead=new B.Color4(1,1,1,0);ps.blendMode=B.ParticleSystem.BLENDMODE_ONEONE;ps.start();
/* 3D boosts */
const hc=new Map(),hexC=h=>{let c=hc.get(h);if(!c){c=B.Color3.FromHexString(h);hc.set(h,c)}return c};
function P(root,t,mat,o,pos,scl,rot){let m;
 if(t==='s')m=B.MeshBuilder.CreateSphere('p',{diameter:1,segments:10},sc);
 else if(t==='b')m=B.MeshBuilder.CreateBox('p',{size:1},sc);
 else if(t==='t'){m=B.MeshBuilder.CreateTorus('p',{diameter:o.d,thickness:o.t,tessellation:20},sc);m.rotation.x=Math.PI/2}
 else m=B.MeshBuilder.CreateCylinder('p',Object.assign({tessellation:16},o),sc);
 if(scl)m.scaling.set(scl[0],scl[1],scl[2]);if(pos)m.position.set(pos[0],pos[1],pos[2]);if(rot)m.rotation.set(rot[0],rot[1],rot[2]);m.material=mat;m.parent=root;return m}
const PUC={turbo:'#ffd23f',magnet:'#ff6b6b',shield:'#6fc4ff',rocket:'#ff5a3c',speed:'#ffb02e',scuba:'#38d6c4',moto:'#ff5a3c',sleigh:'#d9362c',broom:'#e0a83a',sub:'#ffd23f'};
const RB=[[1,.2,.2],[1,.6,.1],[1,.9,.2],[.3,.85,.3],[.3,.6,1],[.7,.4,1]];
const wht=std(1,1,1,.5),glass=std(.75,.9,1,.5);glass.unfreeze();glass.alpha=.4;const shine=std(1,1,1,.9);shine.unfreeze();shine.alpha=.55;
function mkObs(k,pt){const r=new B.TransformNode('o',sc);
 if(k==='rdon'){P(r,'t',doughM,{d:23,t:11},[0,0,0]);RB.forEach((c,i)=>P(r,'t',gradM({r:c[0],g:c[1],b:c[2]},.3),{d:21-i*1.4,t:2.2},[0,0,-3.2-i*.15]));return{r}}
 if(k==='pu'){const c=hexC(G.puColor?G.puColor(pt):'#8fd3ff');
  /* glass bubble in 3D, with the 2D-painted icon floating inside it */
  const ic=icons.get(pt)||(()=>{const cvs=G.mkIcon&&G.mkIcon(pt);if(!cvs)return null;const dt=new B.DynamicTexture('ic',{width:128,height:128},sc,true);dt.hasAlpha=true;dt.getContext().drawImage(cvs,0,0);dt.update();
   const m=new B.StandardMaterial('icm',sc);m.diffuseTexture=dt;m.useAlphaFromDiffuseTexture=true;m.emissiveColor=new B.Color3(1,1,1);m.disableLighting=true;m.backFaceCulling=false;m.specularColor=new B.Color3(0,0,0);icons.set(pt,m);return m})();
  const tint=std(c.r,c.g,c.b,.5);tint.unfreeze();tint.alpha=.28;P(r,'s',tint,0,[0,0,2],[30,30,16]);
  if(ic){const pl=B.MeshBuilder.CreatePlane('icon',{size:1},sc);pl.scaling.set(42.7,42.7,1);pl.position.set(0,0,-4);pl.material=ic;pl.parent=r}
  P(r,'s',glass,0,[0,0,-8],[38,38,38]);P(r,'s',shine,0,[-8,9,-19],[10,5,2]);
  return{r}}
 return null}
const icons=new Map(),obs=new Map(),HAS=new Set(['pu','rdon']);
G.has=k=>HAS.has(k);G.whale3d=false;
let lw=0,lh=0;
G.update=p=>{if(!G.ready)return;try{
 cv.style.visibility='visible';
 if(cv.clientWidth!==lw||cv.clientHeight!==lh){lw=cv.clientWidth;lh=cv.clientHeight;eng.setHardwareScalingLevel(mobile?Math.max(1,window.devicePixelRatio||1):Math.max(.85,Math.min(1.5,(window.devicePixelRatio||1)*.85)));eng.resize()}
 seaM.setFloat('time',p.t);seaM.setFloat('bgx',p.bgx);if(p.bot)seaM.setColor3('botCol',new B.Color3(p.bot[0],p.bot[1],p.bot[2]));sea.position.y=-(p.y0-8)-200;sea.setEnabled(p.y0<H+10);
 let u=0;for(const o of p.d){if(u>=pool.length){if(pool.length>=60)break;pool.push(make())}const d=pool[u++];d.root.setEnabled(true);d.root.scaling.set(.68,.68,.68);
  d.root.position.set(o.x,-(o.y+Math.sin(p.t*4+o.x*.05)*2.5+p.cam),0);d.root.rotation.set(Math.sin(p.t*1.1+o.x*.03)*.35,Math.sin(p.t*1.5+o.x*.05)*.6,0);const f=frostM[o.v||0];if(d.frost.material!==f)d.frost.material=f}
 for(let i=u;i<pool.length;i++)if(pool[i].root.isEnabled())pool[i].root.setEnabled(false);
 const seen=new Set();for(const o of(p.o||[])){let n=obs.get(o.ref);if(!n){n=mkObs(o.k,o.p);if(!n)continue;obs.set(o.ref,n)}seen.add(o.ref);
  n.r.setEnabled(true);n.r.position.set(o.x,-(o.y+p.cam),-5);n.r.scaling.set(o.sc,o.sc*(o.hit?.8:1),o.sc);
  n.r.rotation.z=Math.sin(p.t*2+o.x*.02)*.05;n.r.rotation.y=o.k==='rdon'?Math.sin(p.t*1.5)*.5:Math.sin(p.t*1.2+o.x*.03)*.35}
 for(const[ref,n]of obs)if(!seen.has(ref)){n.r.getChildMeshes().forEach(m=>m.dispose());n.r.dispose();obs.delete(ref)}
 sc.render()}catch(e){fail(e)}};
G.hide=()=>{cv.style.visibility='hidden'};
G.ready=true;G.done=true;
}catch(e){fail(e)}
})();
