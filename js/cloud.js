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
const startPresence=()=>{
  if(hb)clearInterval(hb);
  const R=ref(db,'presence/'+U.key),dev=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'m':'d',ok=['menu','ready','play','pause','over','shop','tutorial'];
  /* onDisconnect is one-shot: re-arm it every time the connection comes back, or a blip leaves a ghost player */
  if(unConn)unConn();
  unConn=F.onValue(ref(db,'.info/connected'),s=>{if(s.val())F.onDisconnect(R).remove().catch(()=>{})});
  const beat=()=>{try{
    if(!U||Date.now()<pauseTo||document.visibilityState==='hidden'&&Date.now()-lastT<60000)return;
    const s=window.cwState?window.cwState():{st:'menu',d:0,c:0,mp:0,sk:'0',b:0,co:0};
    const sig=[s.st,s.mp,Math.floor(s.d/50),s.b,s.co].join();
    if(sig===lastP&&Date.now()-lastT<20000)return;
    lastP=sig;lastT=Date.now();
    set(R,{name:S.name,st:ok.includes(s.st)?s.st:'menu',d:s.d,c:s.c,mp:s.mp,sk:s.sk,b:s.b|0,co:s.co|0,dev,t:serverTimestamp()}).then(()=>{pauseTo=0;warned=false}).catch(e=>{pauseTo=Date.now()+60000;if(!warned){warned=true;console.warn('presence refused by the database rules (retrying every 60s). Open pages/diagnose.html while signed in to see which field is rejected.',e&&e.code)}});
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
C.logout=async()=>{stopPresence();await signOut(auth);U=S=null;C.on=false;C.name='';setState('out');window.cloudLoggedOut&&cloudLoggedOut()};

C.earn=(coins,best)=>run(async()=>{const u={};if(coins>S.coins)u.coins=coins;if(best>S.best)u.best=best;if(!Object.keys(u).length)return;u.t=serverTimestamp();try{await update(U,u);await sync()}catch(e){await refuse(e)}});
C.buy=(kind,id,price)=>run(async()=>{const u={coins:S.coins-price,last:(kind==='boost'?'b':'s')+id};
  if(kind==='boost')u['ownedB/'+id]=true;else{u['owned/'+id]=true;u.skin=String(id)}
  try{await update(U,u);await sync()}catch(e){await refuse(e)}});
C.equip=i=>run(async()=>{try{await update(U,{skin:String(i)});await sync()}catch(e){await refuse(e)}});
C.tutDone=()=>run(async()=>{if(S.tut)return;try{await update(U,{tut:true});await sync()}catch(e){await refuse(e)}});

try{
  const u=await authReady;
  if(u){await profile(u);enter()}else setState('out');
}catch(e){console.warn('cloud: could not load account',e);setState('off')}
})();
