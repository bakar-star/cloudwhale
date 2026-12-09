/* Cloud Whale meta layer: daily gift, missions + ranks, leaderboards, hats, trails, winter event,
   boss fights, TNT crates, crow splats, corkscrew spins, Candy Planet art, continue, haptics and the share card.
   Loaded (classic script) BEFORE the main game script, so it only declares things; it uses the game's globals
   (g, W, H, t, txt, pad, coins, ...) at call time. All top-level names start with X or M_ to avoid clashes. */

const XDAY=86400000;
const Xdk=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const Xweek=d=>{d=d||new Date();const u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),wd=u.getUTCDay()||7;u.setUTCDate(u.getUTCDate()+4-wd);const y0=new Date(Date.UTC(u.getUTCFullYear(),0,1));return u.getUTCFullYear()+'-W'+String(Math.ceil(((u-y0)/XDAY+1)/7)).padStart(2,'0')};
const XWINTER=(()=>{const d=new Date(),m=d.getMonth();return m===11||(m===0&&d.getDate()<=7)})();

/* ---------- cosmetics catalogue ---------- */
const XHATS=[{id:'none',n:'No Hat',c:0},{id:'santa',n:'Santa Hat',c:120,win:1},{id:'party',n:'Party Hat',c:90},{id:'cap',n:'Cool Cap',c:100},{id:'bow',n:'Big Bow',c:110},{id:'shades',n:'Shades',c:160},{id:'phones',n:'Headphones',c:220},{id:'pirate',n:'Pirate Hat',c:260},{id:'tophat',n:'Top Hat',c:300},{id:'viking',n:'Viking Helmet',c:380},{id:'halo',n:'Halo',c:450},{id:'crown2',n:'Royal Crown',c:600}];
const XTRAILS=[{id:'puff',n:'Cloud Puffs',c:0},{id:'snow',n:'Snowflakes',c:140,win:1},{id:'hearts',n:'Hearts',c:120},{id:'bubbles',n:'Bubbles',c:120},{id:'stars',n:'Stars',c:180},{id:'notes',n:'Music Notes',c:220},{id:'fire',n:'Fire',c:300},{id:'rainbow',n:'Rainbow Sparkle',c:400}];
const Xprice=it=>it.win&&XWINTER?0:it.c;

/* ---------- saved meta progress (localStorage cw3x, mirrored to users/<uid>/x) ---------- */
const XDEF=()=>({d:{last:'',streak:0},m:{xp:0,list:[]},h:['none'],hat:'none',tr:['puff'],trail:'puff',vib:true,fr:{},wk:{id:'',b:0}});
const Xarr=v=>Array.isArray(v)?v.filter(x=>x!=null):v&&typeof v==='object'?Object.values(v):[];
function Xnorm(o){const x=Object.assign(XDEF(),o||{});x.d=Object.assign({last:'',streak:0},x.d);x.m=Object.assign({xp:0,list:[]},x.m);x.m.list=Xarr(x.m.list);
  x.h=Xarr(x.h);if(!x.h.includes('none'))x.h.unshift('none');x.tr=Xarr(x.tr);if(!x.tr.includes('puff'))x.tr.unshift('puff');
  if(!x.h.includes(x.hat))x.hat='none';if(!x.tr.includes(x.trail))x.trail='puff';x.fr=x.fr&&typeof x.fr==='object'?x.fr:{};x.wk=Object.assign({id:'',b:0},x.wk);x.vib=x.vib!==false;return x}
let X=XDEF();try{X=Xnorm(JSON.parse(localStorage.getItem('cw3x')||'null'))}catch(e){}
function Xsave(){if(typeof MP!=='undefined'&&MP.local)return;try{localStorage.setItem('cw3x',JSON.stringify(X))}catch(e){}if(window.cloud&&cloud.on&&cloud.saveX)cloud.saveX(X)}
/* server copy wins when it has meta progress; otherwise upload what this device has */
function Xapply(x){if(x&&typeof x==='object'){X=Xnorm(x);try{localStorage.setItem('cw3x',JSON.stringify(X))}catch(e){}}else setTimeout(Xsave,500);Mfill()}
function XwipeAll(){X=XDEF();try{localStorage.setItem('cw3x',JSON.stringify(X))}catch(e){}Mfill()}
function Xvib(p){try{if(X.vib&&navigator.vibrate&&!(typeof MP!=='undefined'&&MP.local))navigator.vibrate(p)}catch(e){}}

/* ---------- daily gift: 7-day streak ---------- */
const XDREW=[20,35,50,70,90,120,150];
let XdailyShown=false;
function Xdaily(){const today=Xdk(),y=Xdk(new Date(Date.now()-XDAY)),claimed=X.d.last===today,cont=claimed||X.d.last===y,streak=cont?X.d.streak|0:0;return{claimed,day:claimed?(streak-1)%7:streak%7,streak}}
function XdailyClaim(){const I=Xdaily();if(I.claimed)return;const amt=XDREW[I.day];coins+=amt;X.d=Object.assign({},X.d,{last:Xdk(),streak:I.streak+1});let extra='';
  if(I.day===6){const pool=XHATS.filter(h=>!X.h.includes(h.id)&&h.c>0&&!h.win);if(pool.length){const h=pool[Math.random()*pool.length|0];X.h.push(h.id);extra=' + '+h.n+'!'}}
  save();Xsave();cloudDo(c=>c.earn(coins,best));sfx.jingle();Xvib([20,40,20]);burst(320,150,30,['#ffd23f','#fff','#ff8fb8'],180);toast={s:'+'+amt+' coins'+extra,l:2.6}}
function XdailyAuto(){if(XdailyShown||dlg||authState==='pending'||!tutDone||MP.on)return;XdailyShown=true;if(!Xdaily().claimed)dlg='daily'}

/* ---------- missions + ranks ---------- */
const XRANKS=['Guppy','Minnow','Pufferfish','Seahorse','Dolphin','Narwhal','Orca','Sky Captain','Cloud Admiral','Star Whale','Groove Legend','Candy King'];
const Mlvl=()=>Math.floor((X.m.xp|0)/3);
const Mrank=()=>{const l=Mlvl();return l<XRANKS.length?XRANKS[l]:'Legend '+(l-XRANKS.length+2)};
const MDEF={
 dist:{run:1,f:n=>'Fly '+fmt(n)+'m in one run',t:[300,600,1000,1600,2500,4000,6000]},
 don:{run:1,f:n=>'Grab '+n+' donuts in one run',t:[10,20,35,50,75]},
 coin:{run:1,f:n=>'Collect '+n+' coins in one run',t:[8,15,25,40,60]},
 bounce:{run:1,f:n=>'Bounce '+n+' times in one run',t:[8,15,25,40,60]},
 combo:{run:1,f:n=>'Do a '+['','','Double','Triple','Quad','Mega'][Math.min(5,n)]+' combo',t:[3,4,5]},
 close:{run:1,f:n=>'Get '+n+' close calls in one run',t:[2,4,7]},
 boost:{run:1,f:n=>'Use '+n+' boost'+(n>1?'s':'')+' in one run',t:[1,2,4],need:()=>ownedB.length>0},
 space:{run:1,f:()=>'Reach Outer Space',t:[1]},
 groove:{run:1,f:()=>'Reach Groove Galaxy',t:[1],need:()=>best>=1500},
 candy:{run:1,f:()=>'Reach Candy Planet',t:[1],need:()=>best>=3000},
 boss:{run:0,f:n=>n>1?'Beat '+n+' bosses':'Beat a boss',t:[1,3,5]},
 tnt:{run:0,f:n=>'Blast '+n+' TNT crate'+(n>1?'s':''),t:[1,3,6]},
 cork:{run:0,f:n=>'Do '+n+' corkscrew spin'+(n>1?'s':''),t:[1,3,6]},
 runs:{run:0,f:n=>'Play '+n+' runs',t:[3,5,8]},
 dive:{run:0,f:()=>'Dive underwater with a Snorkel',t:[1],need:()=>ownedB.includes('scuba')||ownedB.includes('shrimp')}};
let Mnote=null;
function Mfill(){const L=X.m.list;for(let i=L.length-1;i>=0;i--)if(!L[i]||!MDEF[L[i].k])L.splice(i,1);
  let guard=0;while(L.length<3&&guard++<60){const ks=Object.keys(MDEF).filter(k=>!L.some(m=>m.k===k)&&(!MDEF[k].need||MDEF[k].need()));if(!ks.length)break;
    const k=ks[Math.random()*ks.length|0],D=MDEF[k],tier=Math.min(D.t.length-1,Math.floor(Mlvl()/2)+(Math.random()<.4?1:0));
    L.push({k,n:D.t[tier],p:0,r:15+tier*12+Math.min(30,Mlvl()*3)})}}
function Mprog(k,v,add){if(typeof tut!=='undefined'&&tut||typeof MP!=='undefined'&&MP.local)return;let ch=false;
  for(const m of X.m.list.slice()){if(m.k!==k)continue;const np=add?m.p+v:Math.max(m.p,v);if(np===m.p)continue;m.p=Math.min(np,m.n);ch=true;if(m.p>=m.n)Mdone(m)}
  if(ch&&!Mnote)Xsave()}
function Mdone(m){const lv=Mlvl();coins+=m.r;X.m.xp=(X.m.xp|0)+1;X.m.list.splice(X.m.list.indexOf(m),1);
  Mnote={s:MDEF[m.k].f(m.n),r:m.r,l:3.2,up:Mlvl()>lv?Mrank():''};Mfill();save();Xsave();cloudDo(c=>c.earn(coins,best));sfx.jingle();Xvib([15,30,15])}

/* per-run counters (reset by the game's reset()) */
let MR={don:0,coin:0,bounce:0,boost:0,close:0};
let Mtick=0;

/* ---------- leaderboards ---------- */
const MLB={tab:0,rows:null,state:'idle',err:''};
function Mlb(){MLB.rows=null;MLB.err='';if(!window.cloud||!cloud.on){MLB.state='off';return}MLB.state='loading';const tab=MLB.tab;
  let p;if(tab===0)p=cloud.top('weekly/'+Xweek(),40);else if(tab===1)p=cloud.top('scores',40);
  else{const ids=[...new Set([cloud.me(),...Object.values(X.fr)])].filter(Boolean);p=Promise.all(ids.map(id=>cloud.scoreOf(id).catch(()=>null))).then(r=>r.filter(Boolean).sort((a,b)=>b.b-a.b))}
  p.then(r=>{if(MLB.tab!==tab)return;MLB.rows=r;MLB.state='ok'}).catch(e=>{if(MLB.tab!==tab)return;MLB.state='err';MLB.err=/permission/i.test(String(e&&(e.code||e.message)))?'Leaderboards need the new database rules (see firebase/README.md)':'Could not load the leaderboard'})}
async function MaddFriend(){if(!window.cloud||!cloud.on)return;const n=(prompt("Your friend's Cloud Whale username:")||'').trim();if(!n)return;
  if(!/^[A-Za-z0-9_]{3,16}$/.test(n)){toast={s:'That is not a valid username',l:2};return}
  try{const id=await cloud.uidOf(n);if(!id){toast={s:'No player called '+n,l:2};return}if(id===cloud.me()){toast={s:"That's you!",l:1.6};return}X.fr[n.toLowerCase()]=id;Xsave();toast={s:n+' added as a friend',l:2};Mlb()}
  catch(e){toast={s:'Could not add friend',l:2}}}
function MrunEnd(){if(typeof MP!=='undefined'&&MP.local)return;const wk=Xweek();if(X.wk.id!==wk)X.wk={id:wk,b:0};X.wk.b=Math.max(X.wk.b,score());Mprog('dist',score());Xsave();
  cloudDo(c=>c.post(best,X.wk.id,X.wk.b))}

/* ---------- menu + dialogs ---------- */
const MB={daily:{x:578,y:106,w:48,h:46},miss:{x:578,y:158,w:48,h:46},board:{x:578,y:210,w:48,h:46}};
const MD={claim:{x:250,y:206,w:140,h:44},lbT:[{x:150,y:74,w:104,h:28},{x:262,y:74,w:116,h:28},{x:386,y:74,w:104,h:28}],add:{x:396,y:270,w:118,h:30},login:{x:262,y:200,w:116,h:36}};
function Mbadge(x,y,s){g.fillStyle='#ff3d5a';g.beginPath();g.arc(x,y,8,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();txt(s,x,y+4,10,'#fff','center',.01,'rgba(0,0,0,0)')}
function Mgift(x,y,s,lid){g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';
  rr(-11,-3,22,16,3);g.fillStyle=lgr(0,-3,0,13,'#ff6a7a','#d02a44');g.fill();g.strokeStyle='#6a0a1a';g.lineWidth=1.6;g.stroke();
  g.save();g.translate(0,-4-(lid||0));rr(-13,-5,26,7,2);g.fillStyle=lgr(0,-5,0,2,'#ff8a96','#e03a52');g.fill();g.strokeStyle='#6a0a1a';g.stroke();g.restore();
  g.fillStyle='#ffd23f';g.fillRect(-2.6,-9-(lid||0),5.2,22+(lid||0));g.strokeStyle='#8a5a00';g.lineWidth=1;g.strokeRect(-2.6,-3,5.2,16);
  g.beginPath();g.ellipse(-5,-11-(lid||0),5,3,-.5,0,7);g.ellipse(5,-11-(lid||0),5,3,.5,0,7);g.fillStyle='#ffd23f';g.fill();g.strokeStyle='#8a5a00';g.stroke();g.restore()}
function Mtrophy(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.strokeStyle='#7a4a00';g.lineWidth=1.6;
  g.beginPath();g.arc(-11,-6,5,Math.PI*.5,Math.PI*1.5);g.moveTo(11,-11);g.arc(11,-6,5,-Math.PI*.5,Math.PI*.5);g.lineWidth=3;g.strokeStyle='#e0a010';g.stroke();
  g.beginPath();g.moveTo(-10,-12);g.lineTo(10,-12);g.quadraticCurveTo(10,4,0,6);g.quadraticCurveTo(-10,4,-10,-12);g.closePath();g.fillStyle=lgr(-10,0,10,0,'#ffe680','#e8a010');g.fill();g.lineWidth=1.6;g.strokeStyle='#7a4a00';g.stroke();
  g.fillStyle='#e8a010';g.fillRect(-2.5,5,5,5);g.strokeRect(-2.5,5,5,5);rr(-8,10,16,5,1.5);g.fillStyle='#8a5a20';g.fill();g.stroke();
  g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(-4,-6,2,5,.2,0,7);g.fill();g.restore()}
function Mscroll(x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';rr(-10,-13,20,26,3);g.fillStyle='#fff7e0';g.fill();g.strokeStyle='#7a5a2a';g.lineWidth=1.6;g.stroke();
  rr(-6,-17,12,6,2);g.fillStyle='#c98a3a';g.fill();g.stroke();
  for(let i=0;i<3;i++){g.strokeStyle=i<2?'#3fbf5a':'#c0b090';g.lineWidth=2;g.beginPath();g.moveTo(-6,-6+i*7);g.lineTo(-4,-4+i*7);g.lineTo(-1,-8+i*7);g.stroke();g.strokeStyle='#9a8a6a';g.lineWidth=1.4;g.beginPath();g.moveTo(1,-6+i*7);g.lineTo(7,-6+i*7);g.stroke()}g.restore()}
function XwinterGift(){const y=new Date().getFullYear()+(new Date().getMonth()===0?-1:0);if(!XWINTER||X.d.w===y||authState==='pending')return;X.d=Object.assign({},X.d,{w:y});if(!X.h.includes('santa'))X.h.push('santa');if(X.hat==='none')X.hat='santa';if(!X.tr.includes('snow'))X.tr.push('snow');Xsave();toast={s:'Winter gift: Santa hat + snow trail!',l:3}}
function Mmenu(){
  XwinterGift();XdailyAuto();
  const D=Xdaily();
  pad(MB.daily,'#ff9a5a','#c2541a',12);Mgift(MB.daily.x+24,MB.daily.y+24+Math.sin(t*4)*(D.claimed?0:1.5),1.05,D.claimed?0:Math.max(0,Math.sin(t*6))*2);if(!D.claimed)Mbadge(MB.daily.x+44,MB.daily.y+4,'!');
  pad(MB.miss,'#7ad06a','#3a8a2a',12);Mscroll(MB.miss.x+24,MB.miss.y+25,1);
  pad(MB.board,'#5ab8f0','#1a6aa8',12);Mtrophy(MB.board.x+24,MB.board.y+24,1);
  /* rank chip */
  g.font='700 13px '+F;const s='Rank '+(Mlvl()+1)+' · '+Mrank(),w=g.measureText(s).width+40,cx=VU.x0+14,cy=240+VU.uy;rr(cx,cy,w,28,14);g.fillStyle='rgba(20,10,40,.42)';g.fill();g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1.4;g.stroke();star(cx+16,cy+14,8);txt(s,cx+30,cy+19,13,'#fff','left',.01,'rgba(0,0,0,0)');
  if(XWINTER&&toast.l<=0){const wy=VU.uy;rr(178,294+wy,206,24,12);g.fillStyle='rgba(255,255,255,.88)';g.fill();g.strokeStyle='#7ac8f0';g.lineWidth=2;g.stroke();Xflake(194,306+wy,6,'#3a9ad8');txt('Winter event: free Santa hat!',290,311+wy,11,'#1a6aa8','center',.01,'rgba(0,0,0,0)')}
}
function MmenuTap(p){if(hit(MB.daily,p)){dlg='daily';sfx.tick();return true}if(hit(MB.miss,p)){Mfill();dlg='missions';sfx.tick();return true}if(hit(MB.board,p)){dlg='board';Mlb();sfx.tick();return true}return false}
function Mclose(){pad(dX,'#ff5a4a','#b02a20',9);g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(dX.x+11,dX.y+11);g.lineTo(dX.x+27,dX.y+27);g.moveTo(dX.x+27,dX.y+11);g.lineTo(dX.x+11,dX.y+27);g.stroke()}
function MdrawDlg(){
  if(dlg==='daily'){const D=Xdaily();panel(108,44,424,226);ribbon(320,46,220,'DAILY GIFT');
    for(let i=0;i<7;i++){const x=126+i*56,y=92,past=D.claimed?i<=D.day:i<D.day,now=!D.claimed&&i===D.day,big=i===6;
      rr(x,y,50,90,10);g.fillStyle=past?'#3fbf7a':now?lgr(0,y,0,y+90,'#ffe680','#ffb020'):'rgba(255,255,255,.92)';g.fill();g.strokeStyle=now?'#a86a00':past?'#1c7a4a':'#9ac8e8';g.lineWidth=now?3:2;g.stroke();
      if(now){g.save();g.globalAlpha=.35+.25*Math.sin(t*6);rr(x-3,y-3,56,96,12);g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.restore()}
      txt('DAY '+(i+1),x+25,y+16,10,past?'#fff':now?'#7a3e00':'#1a6aa8','center',.01,'rgba(0,0,0,0)');
      if(big||XWINTER)Mgift(x+25,y+46,big?1.25:.95,now?Math.max(0,Math.sin(t*6))*2:0);else{coin(x+20,y+48,.95);coin(x+29,y+43,.95)}
      txt('+'+XDREW[i],x+25,y+80,13,past?'#fff':now?'#7a3e00':'#1a6aa8','center',.01,'rgba(0,0,0,0)');
      if(past){g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x+15,y+46);g.lineTo(x+23,y+54);g.lineTo(x+37,y+36);g.stroke()}}
    txt('Day 7 also unlocks a mystery hat!',320,198,12,'#fff','center',3,'#0b4f8a');
    if(!D.claimed){pad(MD.claim,'#9fe84a','#4e9410',12);txtD('CLAIM!',MD.claim.x+MD.claim.w/2,MD.claim.y+31,22,'#fff','center',4.5,'#2a5e06')}
    else{const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n,hh=Math.floor(m/3600000),mm=Math.floor(m/60000)%60;txt('Next gift in '+hh+'h '+String(mm).padStart(2,'0')+'m',320,226,16,'#fff','center',4,'#0b4f8a');txt('Streak: '+D.streak+' day'+(D.streak>1?'s':''),320,250,13,'#ffe14a','center',3,'#0b4f8a')}
    Mclose();return true}
  if(dlg==='missions'){if(X.m.list.length<3)Mfill();panel(100,40,440,260);ribbon(320,42,200,'MISSIONS');
    const lv=Mlvl(),xp=(X.m.xp|0)%3;star(136,96,13);txt(String(lv+1),136,101,12,'#7a3e00','center',.01,'rgba(0,0,0,0)');txt('Rank '+(lv+1)+' · '+Mrank(),156,101,16,'#fff','left',4,'#0b4f8a');
    rr(356,88,160,14,7);g.fillStyle='rgba(0,30,70,.45)';g.fill();rr(356,88,160*xp/3,14,7);g.fillStyle='#ffd23f';if(xp)g.fill();txt(xp+'/3 to next rank',436,99,10,'#fff','center',3,'#0b4f8a');
    X.m.list.forEach((m,i)=>{const y=116+i*58,D=MDEF[m.k];rr(122,y,396,50,12);g.fillStyle='#fff';g.fill();g.strokeStyle='#9ac8e8';g.lineWidth=2;g.stroke();
      txt(D.f(m.n),136,y+21,14,'#1a4a7a','left',.01,'rgba(0,0,0,0)');rr(136,y+30,226,10,5);g.fillStyle='#d8e8f4';g.fill();const f=Math.min(1,m.p/m.n);if(f>0){rr(136,y+30,Math.max(10,226*f),10,5);g.fillStyle=lgr(0,y+30,0,y+40,'#8ff05a','#3fbf3a');g.fill()}
      txt(fmt(Math.floor(m.p))+'/'+fmt(m.n),370,y+40,11,'#5a7a9a','left',.01,'rgba(0,0,0,0)');
      rr(440,y+10,66,30,15);g.fillStyle='#ffd23f';g.fill();g.strokeStyle='#c98a10';g.stroke();coin(458,y+25,.8);txt('+'+m.r,486,y+30,13,'#7a3e00','center',.01,'rgba(0,0,0,0)')});
    Mclose();return true}
  if(dlg==='board'){panel(120,40,400,272);ribbon(320,42,230,'LEADERBOARD');
    ['THIS WEEK','ALL TIME','FRIENDS'].forEach((l,i)=>{const b=MD.lbT[i],on=MLB.tab===i;pad(b,on?'#ffc531':'#2aa6cf',on?'#c98a10':'#0f6f92',9);txt(l,b.x+b.w/2,b.y+19,12,'#fff','center',3,on?'#7a3e00':'#0a3f5a')});
    const me=window.cloud&&cloud.me&&cloud.me();
    if(MLB.state==='off'){txt('Log in to join the leaderboards!',320,170,15,'#fff','center',4,'#0b4f8a');if(authState==='out'){pad(MD.login,'#ffd45a','#c98a10',10);txt('LOG IN',MD.login.x+MD.login.w/2,MD.login.y+24,15,'#fff','center',3,'#a86a00')}}
    else if(MLB.state==='loading')txt('Loading…',320,180,16,'#fff','center',4,'#0b4f8a');
    else if(MLB.state==='err'){txt(MLB.err,320,180,12,'#fff','center',3,'#0b4f8a')}
    else if(MLB.rows){const R=MLB.rows;if(!R.length)txt(MLB.tab===2?'Add friends to compare scores!':'No scores yet. Be the first!',320,180,14,'#fff','center',4,'#0b4f8a');
      const mi=R.findIndex(r=>r.id===me),show=R.slice(0,7);
      show.forEach((r,i)=>{const y=110+i*22,mine=r.id===me;rr(140,y,360,20,6);g.fillStyle=mine?'rgba(255,210,63,.9)':i%2?'rgba(255,255,255,.14)':'rgba(255,255,255,.24)';g.fill();
        const md=['#ffd23f','#d8e0ea','#e09a5a'][i];if(md){g.fillStyle=md;g.beginPath();g.arc(158,y+10,8,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.stroke()}
        txt(String(i+1),158,y+14,11,md?'#5a3a00':'#fff','center',.01,'rgba(0,0,0,0)');txt(r.n,176,y+15,13,mine?'#5a3a00':'#fff','left',.01,'rgba(0,0,0,0)');txt(fmt(r.b)+'m',488,y+15,13,mine?'#5a3a00':'#fff','right',.01,'rgba(0,0,0,0)')});
      if(mi>=7){const y=268;rr(140,y,250,22,6);g.fillStyle='rgba(255,210,63,.9)';g.fill();txt('#'+(mi+1)+'  You  ·  '+fmt(R[mi].b)+'m',150,y+16,13,'#5a3a00','left',.01,'rgba(0,0,0,0)')}
      else if(mi<0&&MLB.tab===0&&X.wk.id===Xweek()&&X.wk.b>0)txt('Your best this week: '+fmt(X.wk.b)+'m',150,286,12,'#fff','left',3,'#0b4f8a')}
    if(MLB.tab===2&&MLB.state!=='off'){pad(MD.add,'#9fe84a','#4e9410',10);txt('+ ADD FRIEND',MD.add.x+MD.add.w/2,MD.add.y+20,12,'#fff','center',3,'#2a5e06')}
    Mclose();return true}
  return false}
function MdlgTap(p){
  if(dlg!=='daily'&&dlg!=='missions'&&dlg!=='board')return false;
  if(hit(dX,p)){dlg=null;sfx.tick();return true}
  if(dlg==='daily'&&hit(MD.claim,p)&&!Xdaily().claimed){XdailyClaim();return true}
  if(dlg==='board'){for(let i=0;i<3;i++)if(hit(MD.lbT[i],p)){MLB.tab=i;Mlb();sfx.tick();return true}
    if(MLB.tab===2&&hit(MD.add,p)){sfx.tick();MaddFriend();return true}
    if(MLB.state==='off'&&authState==='out'&&hit(MD.login,p)){dlg=null;openAuth('login',null);return true}}
  return true}

/* mission-complete card (top centre, any screen) */
function MdrawNote(){if(!Mnote)return;
  const k=Math.min(1,(3.2-Mnote.l)*5,Mnote.l*3),y=VU.y0-44+k*56;g.save();g.globalAlpha=Math.min(1,k*1.2);
  rr(170,y,300,Mnote.up?52:40,12);g.fillStyle=lgr(0,y,0,y+40,'#4adf7a','#1f9a4a');g.fill();g.strokeStyle='#fff';g.lineWidth=2.5;g.stroke();
  g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(186,y+20);g.lineTo(193,y+27);g.lineTo(205,y+13);g.stroke();
  txt('MISSION COMPLETE!',216,y+17,12,'#e8ffe0','left',.01,'rgba(0,0,0,0)');txt(Mnote.s,216,y+33,12,'#fff','left',3,'#145a2a');coin(436,y+20,.8);txt('+'+Mnote.r,452,y+25,12,'#fff','left',3,'#145a2a');
  if(Mnote.up)txt('RANK UP: '+Mnote.up+'!',320,y+48,12,'#ffe14a','center',3,'#145a2a');g.restore()}

/* ---------- hats (drawn in whale-local coordinates; head top is around (20,-13)) ---------- */
let XhatPrev=null;
function XwearHat(){const id=XhatPrev!==null?XhatPrev:X.hat;if(!id||id==='none')return;g.save();g.lineJoin='round';g.lineCap='round';const O='#2a1430';
  if(id==='shades'){g.fillStyle='#14121c';g.strokeStyle=O;g.lineWidth=1;g.beginPath();g.ellipse(15.5,-4.8,6.2,4.6,0,0,7);g.fill();g.beginPath();g.ellipse(26,-4.8,5,4,0,0,7);g.fill();g.lineWidth=1.6;g.strokeStyle='#14121c';g.beginPath();g.moveTo(20.5,-6);g.lineTo(22,-6);g.moveTo(9.5,-6);g.lineTo(4,-8);g.stroke();g.fillStyle='rgba(120,200,255,.75)';g.beginPath();g.ellipse(13.5,-6.6,2.4,1.1,-.4,0,7);g.ellipse(24.5,-6.4,1.8,.9,-.4,0,7);g.fill();g.restore();return}
  if(id==='phones'){g.strokeStyle='#e8303f';g.lineWidth=3;g.beginPath();g.moveTo(8,-6);g.quadraticCurveTo(14,-24,30,-11);g.stroke();g.strokeStyle='#ff7a86';g.lineWidth=1;g.beginPath();g.moveTo(9,-8);g.quadraticCurveTo(14,-22,28,-12);g.stroke();
    g.fillStyle='#2a2a38';g.strokeStyle=O;g.lineWidth=1;g.beginPath();g.ellipse(8,-4,4,5.6,-.2,0,7);g.fill();g.stroke();g.fillStyle='#e8303f';g.beginPath();g.ellipse(8.6,-4,2.4,4,-.2,0,7);g.fill();g.restore();return}
  g.translate(19,-14);g.rotate(.22);
  if(id==='santa'){g.beginPath();g.moveTo(-9,0);g.quadraticCurveTo(-6,-16,6,-17);g.quadraticCurveTo(13,-15,16,-7);g.quadraticCurveTo(9,-12,8,0);g.closePath();g.fillStyle=lgr(0,-17,0,0,'#ff4a4a','#b8141e');g.fill();g.strokeStyle=O;g.lineWidth=1;g.stroke();
    rr(-11,-3,21,6,3);g.fillStyle='#fff';g.fill();g.strokeStyle='#c8d0dc';g.stroke();g.beginPath();g.arc(16,-6,3.4,0,7);g.fillStyle='#fff';g.fill();g.stroke()}
  else if(id==='party'){g.beginPath();g.moveTo(-8,0);g.lineTo(0,-19);g.lineTo(8,0);g.closePath();g.fillStyle='#5ad0ff';g.fill();g.save();g.clip();for(let i=0;i<4;i++){g.fillStyle=['#ff5fa8','#ffd23f'][i%2];g.beginPath();g.moveTo(-10,-2-i*5);g.lineTo(10,-6-i*5);g.lineTo(10,-3-i*5);g.lineTo(-10,1-i*5);g.closePath();g.fill()}g.restore();g.strokeStyle=O;g.lineWidth=1;g.beginPath();g.moveTo(-8,0);g.lineTo(0,-19);g.lineTo(8,0);g.closePath();g.stroke();g.fillStyle='#ffd23f';g.beginPath();g.arc(0,-20,3,0,7);g.fill();g.stroke()}
  else if(id==='cap'){g.beginPath();g.ellipse(0,-1,10,8,0,Math.PI,0);g.fillStyle=lgr(0,-9,0,0,'#4a8af0','#1a4ab8');g.fill();g.strokeStyle=O;g.lineWidth=1;g.stroke();g.beginPath();g.moveTo(6,-1);g.quadraticCurveTo(16,-2,19,1);g.quadraticCurveTo(12,2,6,1);g.closePath();g.fillStyle='#1a3a90';g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,-9,1.6,0,7);g.fill();txt('W',-1,-2,6,'#fff','center',.01,'rgba(0,0,0,0)')}
  else if(id==='bow'){g.rotate(-.3);g.fillStyle='#ff5fa8';g.strokeStyle=O;g.lineWidth=1;g.beginPath();g.moveTo(0,-3);g.quadraticCurveTo(-12,-14,-11,-1);g.quadraticCurveTo(-8,3,0,-3);g.moveTo(0,-3);g.quadraticCurveTo(12,-14,11,-1);g.quadraticCurveTo(8,3,0,-3);g.fill();g.stroke();g.beginPath();g.arc(0,-3,2.6,0,7);g.fillStyle='#ff9ad0';g.fill();g.stroke()}
  else if(id==='pirate'){g.beginPath();g.moveTo(-13,0);g.quadraticCurveTo(-8,-6,-6,-12);g.quadraticCurveTo(0,-17,6,-12);g.quadraticCurveTo(8,-6,13,0);g.quadraticCurveTo(0,-4,-13,0);g.closePath();g.fillStyle=lgr(0,-17,0,0,'#3a3440','#141018');g.fill();g.strokeStyle='#d8a020';g.lineWidth=1.2;g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,-8,2.4,0,7);g.fill();g.fillStyle='#141018';g.fillRect(-1.4,-8.4,1,1);g.fillRect(.4,-8.4,1,1)}
  else if(id==='tophat'){rr(-11,-2,22,4,2);g.fillStyle='#1a1620';g.fill();rr(-7,-17,14,16,1.5);g.fill();g.strokeStyle='#4a4058';g.lineWidth=1;g.stroke();g.fillStyle='#d8243a';g.fillRect(-7,-6,14,3);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-5,-16,2,9)}
  else if(id==='viking'){g.beginPath();g.ellipse(0,-1,10,9,0,Math.PI,0);g.fillStyle=lgr(0,-10,0,0,'#c8d0dc','#7a8494');g.fill();g.strokeStyle=O;g.lineWidth=1;g.stroke();g.fillStyle='#b8862a';g.fillRect(-10,-2,20,3);
    for(const sd of[-1,1]){g.beginPath();g.moveTo(sd*8,-5);g.quadraticCurveTo(sd*17,-6,sd*16,-17);g.quadraticCurveTo(sd*13,-9,sd*7,-9);g.closePath();g.fillStyle='#fff6e0';g.fill();g.stroke()}}
  else if(id==='halo'){g.rotate(-.22);g.translate(0,-10);g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,230,120,.35)';g.beginPath();g.ellipse(0,0,13,5,0,0,7);g.fill();g.restore();g.strokeStyle='#ffd23f';g.lineWidth=2.6;g.beginPath();g.ellipse(0,-1+Math.sin(t*3),10,3.4,0,0,7);g.stroke();g.strokeStyle='#fff6c0';g.lineWidth=.9;g.stroke()}
  else if(id==='crown2'){g.beginPath();g.moveTo(-9,0);g.lineTo(-10,-11);g.lineTo(-5,-6);g.lineTo(0,-14);g.lineTo(5,-6);g.lineTo(10,-11);g.lineTo(9,0);g.closePath();g.fillStyle=lgr(0,-14,0,0,'#fff0a0','#e0a010');g.fill();g.strokeStyle='#7a4a00';g.lineWidth=1;g.stroke();for(const[x,c]of[[-5,'#ff3d5a'],[0,'#3a8af0'],[5,'#3fbf5a']]){g.fillStyle=c;g.beginPath();g.arc(x,-3,1.6,0,7);g.fill()}}
  g.restore()}

/* ---------- trails ---------- */
function XtrailPart(x,y){const id=X.trail,b={x,y,vx:-30,vy:0,g:0,l:1,dec:2.4,c:'rgba(255,255,255,.7)',r:2.5};
  if(id==='hearts')return Object.assign(b,{sh:'heart',c:Math.random()<.5?'#ff5fa8':'#ff8fc8',r:3,vy:-12,dec:1.8});
  if(id==='stars')return Object.assign(b,{sh:'star',c:Math.random()<.5?'#ffe14a':'#fff3a0',r:3.4,vy:(Math.random()-.5)*20,dec:1.9});
  if(id==='bubbles')return Object.assign(b,{sh:'bub',c:'rgba(210,245,255,.95)',r:2+Math.random()*2.5,vy:-18,dec:1.5});
  if(id==='notes')return Object.assign(b,{sh:'note',c:['#ff5fa8','#9a5cf0','#3a9ae8'][Math.random()*3|0],r:3,vy:-16,dec:1.7});
  if(id==='fire')return Object.assign(b,{sh:'fire',c:Math.random()<.5?'#ffb02e':'#ff5a3c',r:2.6+Math.random()*1.6,vy:-22,dec:3});
  if(id==='rainbow')return Object.assign(b,{sh:'spark',c:RAIN[(t*12|0)%RAIN.length],r:2.6,dec:2});
  if(id==='snow')return Object.assign(b,{sh:'snow',c:'#fff',r:3,vy:12,dec:1.6});
  return b}
function Xflake(x,y,r,c){g.save();g.strokeStyle=c||'#fff';g.lineWidth=Math.max(1,r*.28);g.lineCap='round';g.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;g.moveTo(x-Math.cos(a)*r,y-Math.sin(a)*r);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.stroke();g.restore()}
function XpShape(p){const r=p.r;
  if(p.sh==='heart'){g.beginPath();g.moveTo(p.x,p.y+r*.9);g.bezierCurveTo(p.x-r*1.6,p.y-r*.2,p.x-r*.7,p.y-r*1.4,p.x,p.y-r*.5);g.bezierCurveTo(p.x+r*.7,p.y-r*1.4,p.x+r*1.6,p.y-r*.2,p.x,p.y+r*.9);g.fill()}
  else if(p.sh==='star'){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2+t*2,q=i%2?r*.45:r;g.lineTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q)}g.closePath();g.fill()}
  else if(p.sh==='bub'){g.strokeStyle=p.c;g.lineWidth=1.2;g.beginPath();g.arc(p.x,p.y,r,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(p.x-r*.35,p.y-r*.35,r*.3,0,7);g.fill()}
  else if(p.sh==='note'){g.beginPath();g.ellipse(p.x,p.y,r*.9,r*.65,-.4,0,7);g.fill();g.fillRect(p.x+r*.6,p.y-r*2.6,1.3,r*2.6);g.fillRect(p.x+r*.6,p.y-r*2.6,r*1.2,1.3)}
  else if(p.sh==='fire'){const sv=g.globalCompositeOperation;g.globalCompositeOperation='lighter';g.beginPath();g.arc(p.x,p.y,r*(.6+.6*p.l),0,7);g.fill();g.globalCompositeOperation=sv}
  else if(p.sh==='spark'){g.beginPath();g.moveTo(p.x,p.y-r*1.4);g.lineTo(p.x+r*.4,p.y-r*.4);g.lineTo(p.x+r*1.4,p.y);g.lineTo(p.x+r*.4,p.y+r*.4);g.lineTo(p.x,p.y+r*1.4);g.lineTo(p.x-r*.4,p.y+r*.4);g.lineTo(p.x-r*1.4,p.y);g.lineTo(p.x-r*.4,p.y-r*.4);g.closePath();g.fill()}
  else if(p.sh==='snow')Xflake(p.x,p.y,r,p.c);
  else{g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()}}

/* ---------- shop tabs for hats + trails ---------- */
function XshopCard(c,own,eq,price,name){rr(c.x-46,c.y-46,92,108,14);const cg=g.createLinearGradient(0,c.y-46,0,c.y+62);cg.addColorStop(0,eq?'rgba(255,210,63,.36)':own?'rgba(63,191,122,.3)':'rgba(255,255,255,.16)');cg.addColorStop(1,eq?'rgba(255,210,63,.12)':own?'rgba(63,191,122,.1)':'rgba(255,255,255,.04)');g.fillStyle=cg;g.fill();g.strokeStyle=eq?'#ffd23f':own?'#3fbf7a':'rgba(170,225,255,.75)';g.lineWidth=eq?3:2;g.stroke()}
function XshopLabel(c,own,eq,price,name){txt(name,c.x,c.y+29,10,'#fff','center',2.5,'#04202f');const ly=c.y+52;rr(c.x-34,ly-10,68,20,10);
  if(own){g.fillStyle=eq?'#ffbe2e':'#3fbf7a';g.fill();txt(eq?'EQUIPPED':'OWNED',c.x,ly+4,10,'#fff','center',2.5,eq?'#a86a00':'#1c7a4a')}
  else if(price===0){g.fillStyle='#3a9ae8';g.fill();txt('FREE!',c.x,ly+5,12,'#fff','center',2.5,'#0a3f7a')}
  else{g.fillStyle='rgba(0,20,40,.55)';g.fill();coin(c.x-20,ly,.7);txt(fmt(price),c.x+8,ly+5,13,coins>=price?'#fff':'#ff9d9d','center',3,'#04202f')}}
function XdrawHats(){XHATS.forEach((h,i)=>{const c=cubePos(i);if(c.y<10||c.y>H+60)return;const own=X.h.includes(h.id),eq=X.hat===h.id,pr=Xprice(h);XshopCard(c,own,eq);
  g.save();rr(c.x-44,c.y-44,88,66,12);g.clip();XhatPrev=h.id;drawWhale(c.x-14,c.y+6,-.08,1.05,SKINS[skin],false);XhatPrev=null;g.restore();
  if(h.win&&XWINTER){Xflake(c.x+34,c.y-34,6,'#bfe8ff')}XshopLabel(c,own,eq,pr,h.n)})}
function XdrawTrails(){XTRAILS.forEach((tr,i)=>{const c=cubePos(i);if(c.y<10||c.y>H+60)return;const own=X.tr.includes(tr.id),eq=X.trail===tr.id,pr=Xprice(tr);XshopCard(c,own,eq);
  const sv=X.trail;X.trail=tr.id;g.save();rr(c.x-44,c.y-44,88,66,12);g.clip();for(let k=0;k<9;k++){const p=XtrailPart(0,0),f=k/8;p.x=c.x-36+f*52;p.y=c.y-12+Math.sin(f*5+t*3)*7;p.l=.35+f*.65;p.r*=1.25;p.c=p.c;g.globalAlpha=p.l;g.fillStyle=p.c;XpShape(p)}g.globalAlpha=1;drawWhale(c.x+26,c.y-14,-.1,.36,SKINS[skin],false);g.restore();X.trail=sv;
  XshopLabel(c,own,eq,pr,tr.n)})}
function XcosTap(p,list,key,ekey){for(let i=0;i<list.length;i++){const c=cubePos(i),it=list[i];if(Math.abs(p.x-c.x)<46&&p.y>c.y-44&&p.y<c.y+62){
  const pr=Xprice(it);if(X[key].includes(it.id)){X[ekey]=it.id;Xsave();sfx.tick();toast={s:it.n+' equipped',l:1.2}}
  else if(coins>=pr){coins-=pr;X[key].push(it.id);X[ekey]=it.id;save();Xsave();if(pr>0)cloudDo(c=>c.spend(pr),'Purchase failed');sfx.buy();burst(c.x,c.y,24,['#ffd23f','#fff'],160);toast={s:it.n+' unlocked!',l:1.4}}
  else{sfx.empty();toast={s:'Need '+(pr-coins)+' more coins',l:1.4}}return}}}

/* ---------- winter snow overlay (screen space) ---------- */
function Xsnow(){if(!XWINTER)return;const al=SEA-(H/2-cam);const a=st==='menu'?1:1-ramp(al,2600,3300);if(a<=0)return;g.save();g.globalAlpha=.85*a;g.fillStyle='#fff';
  const n=typeof PERF!=='undefined'&&PERF.low?20:46;for(let i=0;i<n;i++){const sp=18+(i%5)*7,x=(((i*97+Math.sin(t*.6+i)*18-bgx*.15)%W)+W)%W,y=(((i*53+t*sp)%(H+20))+H+20)%(H+20)-10,r=1+(i%3)*.7;g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore()}

/* ---------- bosses: every 1,000m a boss chases you for 9s, firing orbs; survive to win ---------- */
let XB=null,XnextBoss=1000;
function XbossTick(dt){
  if(!XB){if(!MP.on&&!tut&&air&&!under&&boost<=0&&score()>=XnextBoss){const sp=SEA-whale.y>STORM;XB={t:0,k:sp?'ufo':'king',x:W+150,y:whale.y-40,dur:9,fire:1.6};XnextBoss+=1000;banner={s:sp?'MOTHERSHIP!':'STORM KING!',l:1.6};sfx.siren();Xvib(60)}return}
  const B=XB;B.t+=dt;const tx=B.t<B.dur?W-118:W+220;B.x+=(tx-B.x)*Math.min(1,dt*1.6);B.y+=((whale.y-36)-B.y)*Math.min(1,dt*1.1);B.y=Math.max(SEA-CEIL+90,Math.min(SEA-90,B.y));
  if(B.t>1.3&&B.t<B.dur){B.fire-=dt;if(B.fire<=0){B.fire=Math.max(.7,1.3-B.t*.05);const sx=B.x-44,sy=B.y+14,a=Math.atan2(whale.y-sy,whale.x-sx),v=230;objs.push({k:'bolt',x:sx,y:sy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,b:B.k});sfx.zapLite()}}
  if(B.t>=B.dur&&!B.won){B.won=1;bonus+=100;coins+=10;runCoins+=10;pop(whale.x,whale.y-40,'Boss beaten! +100','#ffd23f');burst(whale.x,whale.y,26,PAL(),180);sfx.star();Mprog('boss',1,1);Xvib([30,40,30])}
  if(B.t>B.dur+2.6)XB=null}
function XbossDraw(){const B=XB;if(!B)return;g.save();g.translate(B.x,B.y);const fl=B.t<B.dur&&B.fire<.25;
  if(B.k==='king'){g.save();g.shadowColor='rgba(20,0,40,.4)';g.shadowBlur=typeof PERF!=='undefined'&&PERF.low?0:14;g.shadowOffsetY=8;g.beginPath();for(const[x,y,r]of[[-48,8,30],[-16,-14,38],[24,-8,34],[50,12,26],[0,18,34],[-30,20,28],[32,22,26]])g.moveTo(x+r,y),g.arc(x,y,r,0,7);g.fillStyle=lgr(0,-50,0,50,'#7a6a9a','#2e2448');g.fill();g.restore();
    g.strokeStyle='#1a1230';g.lineWidth=3;g.beginPath();for(const[x,y,r]of[[-48,8,30],[-16,-14,38],[24,-8,34],[50,12,26]])g.arc(x,y,r,Math.PI*1.05,Math.PI*1.95);g.stroke();
    g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(-20,-34,22,8,-.2,0,7);g.fill();
    for(const ex of[-22,14]){g.fillStyle='#fff';g.beginPath();g.ellipse(ex,0,11,9,0,0,7);g.fill();g.fillStyle=fl?'#ff3a3a':'#e81a1a';g.beginPath();g.arc(ex-3,2,4.6,0,7);g.fill();g.strokeStyle='#1a1230';g.lineWidth=4;g.beginPath();g.moveTo(ex-13,-14+(ex<0?0:6));g.lineTo(ex+11,-14+(ex<0?6:0));g.stroke()}
    g.fillStyle='#1a1230';g.beginPath();g.moveTo(-26,22);g.quadraticCurveTo(-4,12,18,22);g.quadraticCurveTo(-4,30,-26,22);g.fill();g.fillStyle='#fff';for(let i=0;i<4;i++)g.fillRect(-20+i*9,20,5,4);
    if(Math.sin(t*9)>.6){g.strokeStyle='#fff36a';g.lineWidth=3;g.beginPath();g.moveTo(-50,30);g.lineTo(-58,48);g.lineTo(-50,48);g.lineTo(-60,68);g.stroke()}
    rr(-44,-60,88,14,7);g.fillStyle='#ffd23f';g.fill();g.strokeStyle='#7a3e00';g.lineWidth=2;g.stroke();g.save();g.translate(0,-49);g.font='9px '+FD;g.textAlign='center';g.fillStyle='#7a3e00';g.fillText('STORM KING',0,0);g.restore()}
  else{g.save();g.globalCompositeOperation='lighter';const bg=g.createRadialGradient(0,30,4,0,40,90);bg.addColorStop(0,'rgba(140,255,200,.35)');bg.addColorStop(1,'rgba(140,255,200,0)');g.fillStyle=bg;g.beginPath();g.moveTo(-26,10);g.lineTo(-60,100);g.lineTo(60,100);g.lineTo(26,10);g.closePath();g.fill();g.restore();
    g.beginPath();g.ellipse(0,-12,26,22,0,Math.PI,0);g.fillStyle='rgba(170,240,255,.75)';g.fill();g.strokeStyle='#2a5a7a';g.lineWidth=2;g.stroke();
    g.fillStyle='#7be36f';g.beginPath();g.ellipse(0,-14,9,10,0,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.ellipse(-3,-16,2.2,3,0,0,7);g.ellipse(3,-16,2.2,3,0,0,7);g.fill();
    g.beginPath();g.ellipse(0,0,66,17,0,0,7);g.fillStyle=lgr(0,-17,0,17,'#e8eef8','#6a7a90');g.fill();g.strokeStyle='#2a3448';g.lineWidth=2.4;g.stroke();
    g.beginPath();g.ellipse(0,6,40,8,0,0,Math.PI);g.fillStyle='#3a4458';g.fill();
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2+t*3,x=Math.cos(a)*54;if(Math.sin(a)<0)continue;g.fillStyle=['#ff5a5a','#ffd23f','#5aff9a','#5ac8ff'][i%4];g.beginPath();g.arc(x,4,3.6,0,7);g.fill()}
    rr(-44,-50,88,14,7);g.fillStyle='#ffd23f';g.fill();g.strokeStyle='#7a3e00';g.lineWidth=2;g.stroke();g.save();g.translate(0,-39);g.font='9px '+FD;g.textAlign='center';g.fillStyle='#7a3e00';g.fillText('MOTHERSHIP',0,0);g.restore()}
  g.restore()}
function XbossHud(){const B=XB;if(!B||B.t>=B.dur||st!=='play')return;const f=1-B.t/B.dur,Y=VU.y0;rr(220,Y+52,200,16,8);g.fillStyle='rgba(20,10,40,.55)';g.fill();g.strokeStyle='#fff';g.lineWidth=1.6;g.stroke();
  if(f>0){rr(222,Y+54,196*f,12,6);g.fillStyle=lgr(0,Y+54,0,Y+66,'#ff7a5a','#d8243a');g.fill()}txt('SURVIVE!',320,Y+64,11,'#fff','center',3,'#5a0a1a')}
function boltArt(o){g.save();g.translate(o.x,o.y);const king=o.b==='king';g.globalCompositeOperation='lighter';const gg=g.createRadialGradient(0,0,1,0,0,16);gg.addColorStop(0,king?'rgba(255,250,170,.95)':'rgba(170,255,210,.95)');gg.addColorStop(1,king?'rgba(255,200,40,0)':'rgba(40,255,160,0)');g.fillStyle=gg;g.beginPath();g.arc(0,0,16,0,7);g.fill();g.globalCompositeOperation='source-over';
  g.fillStyle=king?'#fff36a':'#8affc8';g.strokeStyle=king?'#a86a00':'#0a7a4a';g.lineWidth=1.4;g.beginPath();g.arc(0,0,6.5,0,7);g.fill();g.stroke();
  if(king){g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(-2,-4);g.lineTo(1,-1);g.lineTo(-1,1);g.lineTo(2,4);g.stroke()}g.restore()}

/* ---------- TNT crate: a super bouncer that blows up hazards nearby ---------- */
function tntArt(o){const w=o.w||40,h=w*.78,x=o.x,y=o.y+(o.hit?3:0);g.save();g.lineJoin='round';
  rr(x,y,w,h,4);g.fillStyle=lgr(0,y,0,y+h,'#e8433a','#a8161a');g.fill();g.strokeStyle='#4a0806';g.lineWidth=2;g.stroke();
  g.fillStyle='#6a1a10';g.fillRect(x+2,y+h*.18,w-4,3);g.fillRect(x+2,y+h*.72,w-4,3);
  rr(x+w*.14,y+h*.3,w*.72,h*.38,3);g.fillStyle='#fff3d0';g.fill();g.strokeStyle='#4a0806';g.lineWidth=1.2;g.stroke();
  g.save();g.translate(x+w/2,y+h*.62);g.font=Math.round(w*.3)+'px '+FD;g.textAlign='center';g.fillStyle='#c01a14';g.fillText('TNT',0,0);g.restore();
  g.strokeStyle='#3a2a1a';g.lineWidth=2;g.beginPath();g.moveTo(x+w*.6,y);g.quadraticCurveTo(x+w*.66,y-8,x+w*.78,y-9);g.stroke();
  const fs=2.5+Math.sin(t*30)*1.2;g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,210,80,.9)';g.beginPath();g.arc(x+w*.8,y-10,fs+2,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+w*.8,y-10,fs*.6,0,7);g.fill();g.restore();
  g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x+3,y+2,w-6,2);g.restore()}
function XtntBlast(o,top2){o.got=1;shake=.42;flash=.14;sfx.boom();Xvib(80);const cx=o.x+(o.w||40)/2,cy=top2+12;
  burst(cx,cy,40,['#ffd23f','#ff7a2a','#fff','#6a6a6a'],260);pop(cx,top2-24,'KABOOM!','#ffb02e');
  for(const q of objs){if(q===o||q.got||!HR[q.k])continue;if(Math.hypot(q.x-cx,q.y-cy)<130){q.got=1;bonus+=10;pop(q.x,q.y-10,'+10','#ffe14a');burst(q.x,q.y,10,['#ffd23f','#fff'],120)}}
  Mprog('tnt',1,1)}

/* ---------- crow splat: a hit from a crow covers the screen in goo for a moment ---------- */
let XSPL=[];
function Xsplat(){sfx.splat();for(let i=0;i<5;i++)XSPL.push({x:70+Math.random()*(W-140),y:60+Math.random()*(H-150),r:20+Math.random()*24,rot:Math.random()*6,l:3+Math.random()*.6,seed:Math.random()*99})}
function XsplatDraw(){if(!XSPL.length)return;for(const s of XSPL){const a=Math.min(1,s.l/.8);if(a<=0)continue;g.save();g.globalAlpha=a*.94;g.translate(s.x,s.y);g.rotate(s.rot);
  g.fillStyle='#f4f2ea';g.beginPath();for(let i=0;i<14;i++){const an=i/14*Math.PI*2,rr2=s.r*(.72+.32*Math.abs(Math.sin(i*2.3+s.seed)));g.lineTo(Math.cos(an)*rr2,Math.sin(an)*rr2)}g.closePath();g.fill();
  for(let i=0;i<3;i++){const an=s.seed+i*2.1,d=s.r*1.1;g.beginPath();g.arc(Math.cos(an)*d,Math.sin(an)*d,s.r*.16,0,7);g.fill()}
  g.fillRect(-s.r*.2,0,s.r*.22,s.r*(1.1+(3.6-s.l)*.15));g.beginPath();g.arc(-s.r*.09,s.r*(1.1+(3.6-s.l)*.15),s.r*.15,0,7);g.fill();
  g.fillStyle='rgba(120,110,90,.35)';g.beginPath();g.arc(s.r*.18,s.r*.1,s.r*.3,0,7);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(-s.r*.3,-s.r*.35,s.r*.22,s.r*.1,-.5,0,7);g.fill();g.restore()}}

/* ---------- corkscrew spin ---------- */
let XspinT=0,XlastB=-9;
function Xbounced(){MR.bounce++;Mprog('bounce',MR.bounce);Mprog('combo',combo);Xvib(8);
  if(combo>=3&&combo%2===1&&t-XlastB<1.6){XspinT=.6;bonus+=15;pop(whale.x,whale.y-48,'Corkscrew! +15','#9fe8ff');Mprog('cork',1,1)}XlastB=t}
const XspinA=()=>XspinT>0?(1-XspinT/.6)*Math.PI*2:0;

/* ---------- continue (once per run) ---------- */
const XCOST=60,XoCont={x:226,y:213,w:188,h:44};let XcontUsed=false;
const XcanCont=()=>st==='over'&&!MP.on&&!XcontUsed&&t-overAt>.5&&t-overAt<6.5;
function XcontDraw(){if(!XcanCont())return;const ok=coins>=XCOST,k=1-(t-overAt-.5)/6;pad(XoCont,ok?'#9fe84a':'#b8c4cc',ok?'#4e9410':'#7a8890',12);
  txtD('CONTINUE',XoCont.x+70,XoCont.y+30,20,'#fff','center',4.5,ok?'#2a5e06':'#4a5860');coin(XoCont.x+138,XoCont.y+21,.8);txt(String(XCOST),XoCont.x+152,XoCont.y+27,15,'#fff','left',3,ok?'#2a5e06':'#4a5860');
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;g.beginPath();g.arc(XoCont.x+XoCont.w+14,XoCont.y+22,10,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,k));g.stroke()}
function XcontTap(p){if(!XcanCont()||!hit(XoCont,p))return false;if(coins<XCOST){sfx.empty();toast={s:'Need '+(XCOST-coins)+' more coins',l:1.6};return true}
  coins-=XCOST;XcontUsed=true;save();cloudDo(c=>c.spend(XCOST),'Could not save');
  st='play';air=true;under=0;boost=0;whale.y=SEA-BH-24;whale.vy=-920;fuel=Math.max(fuel,3);inv=2.2;seaG=1.4;shake=.2;objs=objs.filter(o=>!HR[o.k]&&o.k!=='bolt');XB=null;
  spray(whale.x);sfx.surge();Xvib(30);pop(whale.x,whale.y-40,'Back in the air!','#9fe84a');return true}

/* ---------- share card ---------- */
const XoShare={x:534,y:50,w:94,h:30};
function XshareDraw(){if(st!=='over'||MP.on||t-overAt<.6)return;pad(XoShare,'#5ab8f0','#1a6aa8',10);const x=XoShare.x+18,y=XoShare.y+15;g.fillStyle='#fff';for(const[a,b]of[[x-6,y],[x+5,y-6],[x+5,y+6]]){g.beginPath();g.arc(a,b,3,0,7);g.fill()}g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(x-6,y);g.lineTo(x+5,y-6);g.moveTo(x-6,y);g.lineTo(x+5,y+6);g.stroke();txt('SHARE',XoShare.x+58,XoShare.y+20,13,'#fff','center',3,'#0a3f7a')}
function XshareTap(p){if(st!=='over'||MP.on||t-overAt<.6||!hit(XoShare,p))return false;sfx.tick();Xshare();return true}
function XshareCanvas(sc,best0){const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d'),g0=g;g=x;try{
  x.setTransform(1200/640,0,0,1200/640,0,0);const HH=336;
  x.fillStyle='#7f3fe0';x.fillRect(0,0,W,HH);grooveBg(1);
  x.fillStyle='rgba(20,8,60,.25)';x.fillRect(0,0,W,HH);
  drawLogo(150,62,.85);
  g.save();XhatPrev=X.hat;drawWhale(170,215,-.15,2.6,SKINS[skin],true);XhatPrev=null;g.restore();
  rr(352,96,258,170,22);g.fillStyle='rgba(10,30,80,.72)';g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();
  txt('I FLEW',481,134,20,'#bfeaf5','center',.01,'rgba(0,0,0,0)');txtD(fmt(sc)+'m',481,190,sc>99999?40:52,'#ffd23f','center',8,'#5a2206');
  txt('Best: '+fmt(best0)+'m  ·  Rank: '+Mrank(),481,220,13,'#fff','center',.01,'rgba(0,0,0,0)');txtD('CAN YOU BEAT ME?',481,250,17,'#fff','center',4,'#0b2a6a');
  rr(150,296,340,30,15);g.fillStyle='rgba(255,255,255,.92)';g.fill();txt('bakar-star.github.io/cloudwhale',320,317,15,'#1a4ab8','center',.01,'rgba(0,0,0,0)');
  }finally{g=g0}return c}
function Xshare(){const sc=score(),url='https://bakar-star.github.io/cloudwhale/',text='I flew '+fmt(sc)+'m in Cloud Whale! Can you beat me? '+url;let c;try{c=XshareCanvas(sc,best)}catch(e){console.warn(e);return}
  c.toBlob(async b=>{if(!b)return;const f=new File([b],'cloud-whale-'+sc+'m.png',{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Cloud Whale',text});return}}catch(e){if(e&&e.name==='AbortError')return}
    try{if(navigator.share){await navigator.share({title:'Cloud Whale',text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast={s:'Score card saved!',l:1.8}},'image/png')}

/* ---------- Candy Planet (above Groove Galaxy) ---------- */
function candyBg(a){g.save();g.globalAlpha=a;const L=W+300;
  {const wg=g.createLinearGradient(0,0,0,H);wg.addColorStop(0,'rgba(255,196,232,.9)');wg.addColorStop(.6,'rgba(255,226,242,.86)');wg.addColorStop(1,'rgba(255,240,214,.9)');g.fillStyle=wg;g.fillRect(0,0,W,H)}
  for(let i=0;i<4;i++){const x=(((i*230-bgx*.03)%L)+L)%L-150,y=60+((i*71)%120),r=90+i*14,cg=g.createRadialGradient(x,y,4,x,y,r);cg.addColorStop(0,['rgba(255,255,255,.55)','rgba(255,190,230,.5)','rgba(190,255,230,.45)','rgba(255,240,170,.45)'][i]);cg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=cg;g.fillRect(x-r,y-r,r*2,r*2)}
  /* far gumdrop hills */
  for(let i=0;i<7;i++){const x=(((i*120-bgx*.06)%(W+240))+W+240)%(W+240)-120,h=70+((i*43)%50),c=['#ff9ad0','#9fe8c8','#ffd27a','#c8a8ff'][i%4];g.fillStyle=c;g.globalAlpha=a*.55;g.beginPath();g.moveTo(x-60,H+10);g.quadraticCurveTo(x,H-h*2,x+60,H+10);g.fill()}
  g.globalAlpha=a;
  /* giant lollipops */
  for(let i=0;i<3;i++){const x=(((i*260+90-bgx*.1)%(W+300))+W+300)%(W+300)-150,y=150+((i*61)%90),r=34+i*6;
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=6;g.beginPath();g.moveTo(x,y+r);g.lineTo(x,H+20);g.stroke();
    g.fillStyle=['#ff5fa8','#5ad0ff','#ffb02e'][i];g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=r*.18;g.beginPath();for(let k=0;k<34;k++){const an=k*.42+t*.6,rr2=k/34*r*.9;g.lineTo(x+Math.cos(an)*rr2,y+Math.sin(an)*rr2)}g.stroke();
    g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(x-r*.4,y-r*.45,r*.3,r*.14,-.6,0,7);g.fill()}
  /* candy canes */
  for(let i=0;i<2;i++){const x=(((i*330+250-bgx*.14)%(W+300))+W+300)%(W+300)-150,y=200;g.lineCap='round';g.lineWidth=12;g.strokeStyle='#fff';g.beginPath();g.moveTo(x,H+20);g.lineTo(x,y);g.arc(x+16,y,16,Math.PI,0);g.stroke();g.setLineDash([8,10]);g.lineDashOffset=-t*6;g.strokeStyle='#ff3d5a';g.stroke();g.setLineDash([])}
  /* sprinkles */
  for(let i=0;i<40;i++){const x=(((i*61-bgx*.2)%W)+W)%W,y=(i*37+Math.sin(t+i)*6)%H;g.save();g.translate(x,y);g.rotate(i);g.fillStyle=['#ff5fa8','#ffd23f','#5ad0ff','#9fe84a','#b06bff'][i%5];g.fillRect(-4,-1.2,8,2.4);g.restore()}
  g.restore()}
function cupcake(o){const w=o.w||46,x=o.x,y=o.y,sq=o.hit?.18:0;g.save();g.translate(x+w/2,y+w*.9);g.scale(1+sq*.3,1-sq);g.translate(-(x+w/2),-(y+w*.9));g.lineJoin='round';
  g.beginPath();g.moveTo(x+w*.12,y+w*.42);g.lineTo(x+w*.88,y+w*.42);g.lineTo(x+w*.78,y+w*.9);g.lineTo(x+w*.22,y+w*.9);g.closePath();g.fillStyle=lgr(0,y+w*.42,0,y+w*.9,'#5ad0ff','#1a8ac8');g.fill();g.strokeStyle='#0a3a6a';g.lineWidth=1.6;g.stroke();
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1.2;for(let i=1;i<5;i++){const fx=x+w*(.12+i*.152);g.beginPath();g.moveTo(fx,y+w*.44);g.lineTo(fx-w*.03*(i-2.5),y+w*.88);g.stroke()}
  g.beginPath();g.moveTo(x+w*.06,y+w*.44);for(const[a,b,c,d]of[[.1,.2,.3,.22],[.35,.0,.5,.12],[.65,.0,.7,.22],[.9,.2,.94,.44]])g.quadraticCurveTo(x+w*a,y+w*b,x+w*c,y+w*d);g.closePath();g.fillStyle=lgr(0,y,0,y+w*.44,'#ffd0ec','#ff7ac0');g.fill();g.strokeStyle='#8a1a5a';g.lineWidth=1.6;g.stroke();
  for(let i=0;i<6;i++){g.save();g.translate(x+w*(.22+i*.11),y+w*(.22+(i%2)*.08));g.rotate(i*1.3);g.fillStyle=['#ffd23f','#5ad0ff','#9fe84a'][i%3];g.fillRect(-2.5,-1,5,2);g.restore()}
  g.fillStyle='#e8243a';g.beginPath();g.arc(x+w*.52,y+w*.02,w*.09,0,7);g.fill();g.strokeStyle='#6a0a14';g.lineWidth=1.2;g.stroke();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(x+w*.49,y-w*.01,w*.03,0,7);g.fill();g.restore()}
function gumdrop(o){const w=o.w||44,x=o.x,y=o.y,sq=o.hit?.2:0,c=['#9fe84a','#ff5fa8','#ffb02e','#b06bff'][(o.v|0)%4];g.save();g.translate(x+w/2,y+w*.8);g.scale(1+sq*.3,1-sq);g.translate(-(x+w/2),-(y+w*.8));
  g.beginPath();g.moveTo(x,y+w*.8);g.quadraticCurveTo(x+w*.02,y,x+w/2,y);g.quadraticCurveTo(x+w*.98,y,x+w,y+w*.8);g.closePath();g.fillStyle=lgr(0,y,0,y+w*.8,shade(c,.35),c);g.fill();g.strokeStyle=shade(c,-.5);g.lineWidth=1.8;g.stroke();
  g.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<14;i++){const a=(i*2.4)%1,b=(i*.37)%1;g.fillRect(x+w*(.15+a*.7),y+w*(.15+b*.6),1.6,1.6)}g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(x+w*.34,y+w*.22,w*.12,w*.06,-.6,0,7);g.fill();g.restore()}
function mint(o){g.save();g.translate(o.x,o.y);g.rotate(t*3+(o.ph||0));g.fillStyle='#fff';g.beginPath();g.arc(0,0,18,0,7);g.fill();for(let i=0;i<6;i++){g.fillStyle='#e8243a';g.beginPath();g.moveTo(0,0);g.arc(0,0,17,i*Math.PI/3,i*Math.PI/3+Math.PI/6);g.closePath();g.fill()}
  g.strokeStyle='#6a0a14';g.lineWidth=2;g.beginPath();g.arc(0,0,18,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(-6,-8,6,3,-.6,0,7);g.fill();
  g.rotate(-(t*3+(o.ph||0)));g.fillStyle='#fff';g.beginPath();g.arc(-6,-2,4.4,0,7);g.arc(6,-2,4.4,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.arc(-5,-1,2,0,7);g.arc(7,-1,2,0,7);g.fill();g.strokeStyle='#6a0a14';g.lineWidth=2.4;g.beginPath();g.moveTo(-11,-9);g.lineTo(-2,-6);g.moveTo(11,-9);g.lineTo(2,-6);g.stroke();g.restore()}

/* ---------- per-frame hooks ---------- */
let XinCandy=0;
/* runs every update in every state */
function XtickAll(dt){if(XspinT>0)XspinT-=dt;if(Mnote){Mnote.l-=dt;if(Mnote.l<=0){Mnote=null;Xsave()}}if(XSPL.length){for(const s of XSPL)s.l-=dt;XSPL=XSPL.filter(s=>s.l>0)}}
function Xtick(dt){if(st!=='play')return;XbossTick(dt);Mtick-=dt;if(Mtick<=0){Mtick=.5;Mprog('dist',score())}}
function XrunReset(){MR={don:0,coin:0,bounce:0,boost:0,close:0};XB=null;XnextBoss=1000;XSPL=[];XspinT=0;XlastB=-9;XcontUsed=false;XinCandy=0;if(X.m.list.length<3)Mfill()}
