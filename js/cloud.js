/* Accounts + cloud save. Email/password sign-up with a unique username; coins, best, skins, boosts and the
   tutorial flag live in Firebase under users/<uid> and are guarded by database.rules.json. */
const C=window.cloud={on:false,state:'pending'};
const setState=(s,n)=>{C.state=s;window.cloudAuth&&cloudAuth(s,n)};
(async()=>{
let F;try{F=await import('./fb.js')}catch(e){console.warn('cloud: firebase unavailable',e);setState('off');return}
const {db,auth,ref,get,set,update,serverTimestamp,authReady,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,updateProfile,sendPasswordResetEmail}=F;
let S=null,U=null,q=Promise.resolve();
/* a username claim is one atomic write: usernames/<name> + claimed/<uid> (the rules allow one claim per account) */
const claim=(name,uid)=>update(ref(db),{['usernames/'+name.toLowerCase()]:uid,['claimed/'+uid]:name.toLowerCase()});
const need=()=>{if(!U)throw {code:'app/signed-out'}};
const sync=async()=>{S=(await get(U)).val();return S};
const run=fn=>{const p=q.then(()=>{need();return fn()});q=p.catch(()=>{});return p};
/* A denied write is either a rules problem or a stale sign-in (expired ID token / connection that lost its auth).
   Tell them apart: renew the token, reconnect, then read our own profile (readable only with a valid sign-in). */
const isDenied=e=>!!e&&(e.code==='PERMISSION_DENIED'||/permission_denied/i.test(e.message||''));
let authOk=true,lastRe=0;
const reauth=async why=>{
  try{const u=auth.currentUser;if(!u){authOk=false;return 'no-user'}
    await u.getIdToken(true);F.goOffline(db);F.goOnline(db);
    await new Promise(r=>setTimeout(r,900));
    if(U)await get(U);
    lastRe=Date.now();authOk=true;lastP='';
    const t=await u.getIdTokenResult().catch(()=>null);
    console.info('cloud: re-authenticated ('+why+'); token valid until',t&&t.expirationTime);return 'ok'}
  catch(e){authOk=false;console.warn('cloud: re-auth failed ('+why+')',e&&(e.code||e.message));return 'fail'}};
/* retry a denied write once after re-authenticating */
const withRetry=async fn=>{try{return await fn()}catch(e){if(!isDenied(e))throw e;const r=await reauth('write denied');if(r!=='ok')throw e;return await fn()}};
/* if the server refuses something, the server copy wins */
const refuse=async e=>{console.warn('cloud: refused',e);try{let v=await sync();if(!v&&auth.currentUser){await profile(auth.currentUser);v=S}if(v&&window.cloudApply)cloudApply(v,true)}catch(_){}throw e};
/* load the profile, or create it the first time (the username claim is what makes names unique) */
async function profile(user){
  const R=ref(db,'users/'+user.uid);let s=await get(R);
  if(!s.exists()){
    const name=user.displayName;if(!name)throw {code:'app/no-name'};
    const cl=ref(db,'usernames/'+name.toLowerCase()),c=await get(cl);
    if(!c.exists()){try{await claim(name,user.uid)}catch(e){throw {code:'app/name-taken'}}}else if(c.val()!==user.uid)throw {code:'app/name-taken'};
    await set(R,{name,coins:0,best:0,skin:'0',owned:{0:true},t:serverTimestamp(),joined:serverTimestamp(),tut:false});
    s=await get(R);
  }
  /* repair profiles that lost their `t` (last-save time), `tut` or `joined`: without `t` the rules reject every coin/score save */
  const v=s.val()||{},fix={};
  if(typeof v.t!=='number')fix.t=serverTimestamp();
  if(typeof v.tut!=='boolean')fix.tut=false;
  if(typeof v.joined!=='number')fix.joined=serverTimestamp(); /* old profiles without `joined` fail the rules' hasChildren check on every save */
  if(Object.keys(fix).length){try{await update(R,fix);s=await get(R)}catch(e){console.warn('cloud: could not repair profile',e)}}
  U=R;S=s.val();
}
/* presence heartbeat: tells the dashboard site what this player is doing right now. Removed automatically on disconnect. */
let hb=null,lastP='',lastT=0,unConn=null,pauseTo=0,warned=false;
let lastSave=0;
const autosave=(s,force)=>{try{if(!U||!S||!s)return;if(!force&&Date.now()-lastSave<20000)return;
  if((s.co|0)>S.coins||(s.b|0)>S.best){lastSave=Date.now();C.earn(s.co|0,s.b|0).catch(()=>{})}}catch(_){}};
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){autosave(window.cwState&&window.cwState(),true)}
  else if(auth.currentUser&&Date.now()-lastRe>300000){auth.currentUser.getIdToken(true).then(()=>{lastRe=Date.now()}).catch(()=>{})}});
setInterval(()=>{if(auth.currentUser)auth.currentUser.getIdToken(true).then(()=>{lastRe=Date.now()}).catch(()=>{})},30*60*1000); /* keep the sign-in fresh */
const startPresence=()=>{
  if(hb)clearInterval(hb);
  const R=ref(db,'presence/'+U.key),dev=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'m':'d',ok=['menu','ready','play','pause','over','shop','tutorial'];
  /* onDisconnect is one-shot: re-arm it every time the connection comes back, or a blip leaves a ghost player */
  if(unConn)unConn();
  unConn=F.onValue(ref(db,'.info/connected'),s=>{if(s.val())F.onDisconnect(R).remove().catch(()=>{})});
  const beat=()=>{try{
    if(!U||Date.now()<pauseTo||document.visibilityState==='hidden'&&Date.now()-lastT<60000)return;
    const s=window.cwState?window.cwState():{st:'menu',d:0,c:0,mp:0,sk:'0',b:0,co:0};
    const sig=[s.st,s.mp,Math.floor(s.d/50),s.b,s.co,s.z,s.rk].join();
    if(sig===lastP&&Date.now()-lastT<20000)return;
    autosave(s);
    lastP=sig;lastT=Date.now();
    set(R,Object.assign({name:S.name,st:ok.includes(s.st)?s.st:'menu',d:s.d,c:s.c,mp:s.mp,sk:s.sk,b:s.b|0,co:s.co|0,dev,t:serverTimestamp()},/^[spgcu]$/.test(s.z||'')?{z:s.z}:{},Number.isInteger(s.rk)&&s.rk>=0&&s.rk<1000?{rk:s.rk}:{})).then(()=>{pauseTo=0;warned=false}).catch(async e=>{pauseTo=Date.now()+60000;if(!isDenied(e))return;
      if(Date.now()-lastRe>300000){const r=await reauth('presence denied');if(r==='ok'){pauseTo=Date.now()+3000;return}}
      if(!warned){warned=true;console.warn('presence still refused after re-auth: this is the database RULES (retrying every 60s). Open pages/diagnose.html while signed in.',e&&e.code)}});
  }catch(_){}};
  beat();hb=setInterval(beat,2000);
};
const stopPresence=()=>{if(hb)clearInterval(hb);hb=null;lastP='';if(unConn){unConn();unConn=null}if(U)F.remove(ref(db,'presence/'+U.key)).catch(()=>{})};
const enter=()=>{C.on=true;C.name=S.name;setState('in',S.name);window.cloudApply&&cloudApply(S);startPresence()};

C.signup=async(name,email,pw)=>{
  if(!/^[A-Za-z0-9_]{3,16}$/.test(name))throw {code:'app/bad-name'};
  const cred=await createUserWithEmailAndPassword(auth,email,pw);
  try{await claim(name,cred.user.uid)}
  catch(e){await cred.user.delete().catch(()=>{});throw {code:'app/name-taken'}}
  await updateProfile(cred.user,{displayName:name});
  await profile(cred.user);enter();
};
C.login=async(email,pw)=>{const cred=await signInWithEmailAndPassword(auth,email,pw);await profile(cred.user);enter()};
C.reset=email=>sendPasswordResetEmail(auth,email);
C.logout=async()=>{stopPresence();U=S=null;await signOut(auth);C.on=false;C.name='';setState('out');window.cloudLoggedOut&&cloudLoggedOut()};

C.earn=(coins,best)=>run(async()=>{const u={};if(coins>S.coins)u.coins=coins;if(best>S.best)u.best=best;if(!Object.keys(u).length)return;u.t=serverTimestamp();try{await withRetry(()=>update(U,u));await sync()}catch(e){
  if(isDenied(e)&&!authOk){console.warn('cloud: save not accepted because the sign-in is stale; keeping your progress on this device and retrying');throw e}
  if(isDenied(e))console.warn('cloud: still denied after re-auth, so the database RULES refuse this save:',u);
  await refuse(e)}});
C.buy=(kind,id,price)=>run(async()=>{const u={coins:S.coins-price,last:(kind==='boost'?'b':'s')+id};
  if(kind==='boost')u['ownedB/'+id]=true;else{u['owned/'+id]=true;u.skin=String(id)}
  try{await withRetry(()=>update(U,u));await sync()}catch(e){await refuse(e)}});
C.equip=i=>run(async()=>{try{await withRetry(()=>update(U,{skin:String(i)}));await sync()}catch(e){await refuse(e)}});
/* spend coins on a cosmetic (hats / trails): a plain coin decrease, always allowed by the rules */
C.spend=price=>run(async()=>{const c=Math.max(0,S.coins-price);try{await withRetry(()=>update(U,{coins:c}));await sync()}catch(e){await refuse(e)}});
/* meta progress (daily gift, missions, hats, trails, friends): best effort, never blocks coin/score saves */
let xT=0,xLast='';
C.saveX=x=>{const j=JSON.stringify(x);if(!U||j===xLast)return;clearTimeout(xT);xT=setTimeout(()=>run(async()=>{try{await update(U,{x:JSON.parse(j)});xLast=j}catch(e){console.info('cloud: meta progress kept on this device only (publish firebase/database.rules.json to sync it)',e&&e.code)}}).catch(()=>{}),1500)};
/* leaderboards: scores/<uid> (all time) and weekly/<week>/<uid> */
C.post=(best,wk,wb)=>run(async()=>{if(!S)return;const n=S.name,b=Math.min(best,S.best),w=Math.min(wb,S.best),u={['scores/'+U.key]:{n,b,t:serverTimestamp()}};if(wk&&w>0)u['weekly/'+wk+'/'+U.key]={n,b:w,t:serverTimestamp()};
  try{await update(ref(db),u)}catch(e){console.info('cloud: leaderboard post refused (publish firebase/database.rules.json)',e&&e.code)}});
C.top=async(path,n)=>{const s=await get(F.query(ref(db,path),F.orderByChild('b'),F.limitToLast(n||50)));const r=[];s.forEach(c=>{const v=c.val()||{};r.push({id:c.key,n:v.n||'?',b:v.b|0})});return r.sort((a,b)=>b.b-a.b)};
C.uidOf=async name=>{const s=await get(ref(db,'usernames/'+String(name).toLowerCase()));return s.exists()?s.val():null};
C.scoreOf=async uid=>{const s=await get(ref(db,'scores/'+uid));const v=s.val();return v?{id:uid,n:v.n,b:v.b|0}:null};
C.me=()=>U?U.key:null;
C.tutDone=()=>run(async()=>{if(S.tut)return;try{await withRetry(()=>update(U,{tut:true}));await sync()}catch(e){await refuse(e)}});

try{
  const u=await authReady;
  if(u){await profile(u);enter()}else setState('out');
}catch(e){console.warn('cloud: could not load account',e);setState('off')}
/* if the browser's sign-in changes under us (signed out / another account in another tab), writes would be refused forever: log out here instead */
F.onAuthStateChanged(auth,u=>{
  if(U&&(!u||u.uid!==U.key)){console.warn('cloud: the sign-in changed in another tab (signed out or a different account); logging out here.');
    stopPresence();U=S=null;C.on=false;C.name='';setState('out');window.cloudLoggedOut&&cloudLoggedOut()}});
})();
