/* === rewind === */
/* REWIND / WHAT YOU MISSED: schedules are deterministic, so we know what aired earlier on this channel.
   Tapping one plays it privately from its start; LIVE (or the tape ending) snaps back to the shared live point.
   Nothing about this is sent or stored. */
var rewinding=false, rwKey="";
function rwUI(){
  $("rwPill").hidden=!rewinding;$("rwLive").hidden=!rewinding;$("rwBack").hidden=!(mode==="video"&&!!sched);
}
function rwOff(){rewinding=false;rwUI();rwKey="";rwRender()}
function rwOn(){if(!rewinding){rewinding=true;toast("You're off the live feed. Tap LIVE to rejoin.")}rwUI()}
function rwLive(){if(mode!=="video"||!sched){rwOff();return}playCurrent(token);rwUI()}
/* the last ~6 shows (commercial breaks skipped) that aired before the live one, oldest first */
function rwEarlier(max=6){
  if(!sched||!sched.segs.length)return [];
  const w=whereNow(sched), n=sched.segs.length, out=[];
  let k=w.i, st=Date.now()-w.offset*1000, back=0;
  const limit=Math.min(12*3600, sched.total-sched.segs[w.i].dur);   // never wrap round to the show that's on now
  for(let g=0;g<n&&out.length<max;g++){
    k=(k-1+n)%n;const s=sched.segs[k];back+=s.dur;if(back>limit+0.5)break;st-=s.dur*1000;
    if(!s.isBreak)out.push({i:k,seg:s,at:st});
  }
  return out.reverse();
}
function rwRender(){
  const panel=$("rwPanel");
  if(mode!=="video"||!sched||!now){panel.hidden=true;return}
  const w=whereNow(sched), key=[token,sched.total,sched.segs.length,w.i,rewinding?now.i:-1].join("/");
  if(key===rwKey)return;rwKey=key;
  const list=rwEarlier();panel.hidden=false;
  $("rwList").innerHTML=list.length?list.map(x=>`<button class="row${rewinding&&now.i===x.i?" on":""}" type="button" data-rw="${x.i}" title="Watch from the start (off the live feed)"><time>${fmtClock(new Date(x.at))}</time><span>${esc(x.seg.title)}</span></button>`).join("")
    :`<div class="row"><time>--:--</time><span>Nothing earlier on this channel yet.</span></div>`;
}
$("rwList").addEventListener("click",e=>{
  const b=e.target.closest("[data-rw]");if(!b||mode!=="video"||!sched)return;
  const i=+b.dataset.rw;if(!sched.segs[i])return;
  rwOn();playIndex(token,i,0);rwKey="";rwRender();
});
/* step back 30 seconds from where you are (crosses into the previous tape if needed) */
$("rwBack").onclick=()=>{
  if(mode!=="video"||!sched||!now)return;
  const n=sched.segs.length;let i=now.i, off=(segPlayed?localElapsed():now.offset)-30, g=0;
  while(off<0&&g++<n){i=(i-1+n)%n;off+=sched.segs[i].dur}
  if(off<0)off=0;
  rwOn();playIndex(token,i,off);rwKey="";rwRender();
};
$("rwLive").onclick=rwLive;
$("rwPillLive").onclick=e=>{e.stopPropagation();rwLive()};
setInterval(()=>{if(rewinding&&mode!=="video")rwOff();rwUI();rwRender()},1000);
/* === /rewind === */
/* === pwa === */
/* Installable app (manifest + shell-only service worker), add-to-home-screen hints, and share buttons.
   Nothing here talks to a server except fetching the page's own files; no analytics. */
const pwa={prompt:null, busy:false, url:"voidcable-tv.netlify.app"};
if("serviceWorker" in navigator&&location.protocol!=="file:"){
  const reg=()=>navigator.serviceWorker.register("/sw.js").catch(()=>{});
  if(document.readyState==="complete")reg();else window.addEventListener("load",reg);
}
const pwaStandalone=()=>navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);
/* Chrome / Android / desktop: keep the install prompt and offer it from an INSTALL button */
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();pwa.prompt=e;
  if(store("voidcable.install.no")!=="1"&&!pwaStandalone())$("installBtn").hidden=false;
});
window.addEventListener("appinstalled",()=>{pwa.prompt=null;$("installBtn").hidden=true;toast("VOID CABLE is on your home screen.")});
$("installBtn").onclick=async()=>{
  const p=pwa.prompt;if(!p){$("installBtn").hidden=true;return}
  pwa.prompt=null;$("installBtn").hidden=true;
  try{p.prompt();const r=await p.userChoice;if(r&&r.outcome==="dismissed")store("voidcable.install.no","1")}catch(e){}
};
/* iOS Safari has no install prompt: show a one-time banner that explains Share → Add to Home Screen */
(function pwaIOSHint(){
  const ua=navigator.userAgent||"";
  const ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const safari=/safari/i.test(ua)&&!/crios|fxios|edgios|opios|gsa\//i.test(ua);
  if(!ios||!safari||pwaStandalone()||store("voidcable.a2hs")==="1")return;
  setTimeout(()=>{
    if(document.body.classList.contains("remotemode")||document.querySelector(".pwa-ban"))return;
    const b=document.createElement("div");b.className="pwa-ban";b.setAttribute("role","dialog");b.setAttribute("aria-label","Add to Home Screen");
    b.innerHTML=`<p><b>Keep it on your home screen</b>Tap Share below, then Add to Home Screen. It opens like an app, with no browser bars.</p><button class="btn" type="button">Got it</button>`;
    b.querySelector("button").onclick=()=>{store("voidcable.a2hs","1");b.remove()};
    document.body.appendChild(b);
  },45000);
})();

/* "TONIGHT ON VOID CABLE" share card: a 1080x1350 PNG drawn on a canvas in the guide's colors */
function pwaFontsReady(){
  if(!document.fonts||!document.fonts.load)return Promise.resolve();
  return Promise.race([Promise.all([document.fonts.load('64px "Jersey 10"'),document.fonts.load('40px "VT323"')]),sleep(2500)]).catch(()=>{});
}
pwaFontsReady();   // warm the fonts so a tap can draw and share right away (iOS wants share() close to the tap)
function pwaLineup(max=8){
  const dead=id=>typeof gridFail!=="undefined"&&gridFail.has(id)&&!guideSched[id];
  const order=CHANNELS.map((c,i)=>i).filter(i=>!CHANNELS[i].hidden&&!dead(CHANNELS[i].id));
  const rank=i=>(i===cur?0:guideSched[CHANNELS[i].id]?1:2);
  order.sort((a,b)=>rank(a)-rank(b)||a-b);
  return order.slice(0,max).map(i=>{
    const c=CHANNELS[i];let on="";
    try{
      if(i===cur&&now&&now.seg&&!now.seg.isBreak&&now.seg.title)on=now.seg.title;
      const sc=guideSched[c.id];if(!on&&sc){const w=whereNow(sc);if(w.seg&&!w.seg.isBreak)on=w.seg.title||""}
    }catch(e){}
    return {num:c.num, name:c.name, on:String(on||c.blurb||"").replace(/\s+/g," ").trim(), live:!!on};
  });
}
function drawShareCard(){
  const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const x=cv.getContext("2d"), DISP='"Jersey 10","VT323","Courier New",monospace', MONO='"VT323","Courier New",monospace';
  const lin=(y0,y1,stops)=>{const g=x.createLinearGradient(0,y0,0,y1);stops.forEach(([o,c])=>g.addColorStop(o,c));return g};
  const fit=(t,max)=>{if(x.measureText(t).width<=max)return t;while(t.length>1&&x.measureText(t+"…").width>max)t=t.slice(0,-1);return t.trimEnd()+"…"};
  const shadowText=(t,px,py,col,sh,off)=>{x.fillStyle=sh;x.fillText(t,px+off,py+off);x.fillStyle=col;x.fillText(t,px,py)};
  const fitFont=(t,size,fam,max)=>{do{x.font=`${size}px ${fam}`}while(x.measureText(t).width>max&&--size>20);return size};
  x.imageSmoothingEnabled=false;x.textBaseline="alphabetic";
  // indigo body + a few stars
  x.fillStyle=lin(0,H,[[0,"#2b2a31"],[.45,"#1a191f"],[1,"#0d0c10"]]);x.fillRect(0,0,W,H);
  const r=mulberry(seedOf(new Date().toDateString()));x.fillStyle="rgba(103,243,212,.28)";
  for(let k=0;k<70;k++){const s=r()<.2?4:2;x.fillRect(Math.floor(r()*W),220+Math.floor(r()*(H-220)),s,s)}
  // amber masthead band with the slanted edge, like the site header
  const BH=200;
  x.fillStyle=lin(0,BH,[[0,"#2b2a31"],[1,"#1b1a20"]]);x.fillRect(0,0,W,BH);
  x.fillStyle=lin(0,BH,[[0,"#ffc76a"],[.55,"#f08a2a"],[1,"#b8471c"]]);
  x.beginPath();x.moveTo(0,0);x.lineTo(W*.8,0);x.lineTo(W*.8-60,BH);x.lineTo(0,BH);x.closePath();x.fill();
  x.fillStyle="rgba(255,255,255,.35)";x.fillRect(0,0,W*.8,4);
  x.fillStyle="#050322";x.fillRect(0,BH,W,6);
  // pixel TV (same 16x16 mark as the logo)
  const TV=[[4,0,1,1,"#fff1cc"],[5,1,1,1,"#fff1cc"],[6,2,1,1,"#fff1cc"],[11,0,1,1,"#fff1cc"],[10,1,1,1,"#fff1cc"],[9,2,1,1,"#fff1cc"],
    [1,3,14,11,"#050322"],[2,4,12,9,"#ffd84a"],[3,5,8,7,"#67f3d4"],[4,6,1,2,"#222127"],[5,8,1,2,"#222127"],[6,10,1,1,"#222127"],
    [7,8,1,2,"#222127"],[8,6,1,2,"#222127"],[12,5,1,1,"#b8471c"],[12,7,1,1,"#b8471c"],[12,10,1,1,"#ff3d3d"],[3,14,2,1,"#050322"],[11,14,2,1,"#050322"]];
  const px=9,tx=56,ty=(BH-16*px)/2;
  TV.forEach(([a,b,w,h])=>{x.fillStyle="rgba(0,0,0,.45)";x.fillRect(tx+a*px+5,ty+b*px+5,w*px,h*px)});
  TV.forEach(([a,b,w,h,c])=>{x.fillStyle=c;x.fillRect(tx+a*px,ty+b*px,w*px,h*px)});
  fitFont("VOID CABLE",110,DISP,560);shadowText("VOID CABLE",224,118,"#ffd84a","#3a1500",5);
  fitFont("EVERY TAPE, RIGHT NOW",40,MONO,540);shadowText("EVERY TAPE, RIGHT NOW",228,162,"#fff1cc","#5a2400",2);
  // clock on the indigo side of the band
  fitFont(fmtClock(new Date()).toUpperCase(),50,MONO,200);x.textAlign="right";shadowText(fmtClock(new Date()).toUpperCase(),W-36,118,"#f1ece2","#000",3);x.textAlign="left";
  // title + date
  const title="TONIGHT ON VOID CABLE";fitFont(title,108,DISP,W-120);
  shadowText(title,60,312,"#ffd84a","#000",5);
  const d=new Date(), date=d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).toUpperCase();
  x.font=`46px ${MONO}`;shadowText(fit(date,W-120),62,366,"#67f3d4","#000",3);
  // lineup rows
  const rows=pwaLineup(8), RY=400, RH=88, GAP=8, L=60, RW=W-120;
  rows.forEach((row,k)=>{
    const y=RY+k*(RH+GAP);
    x.fillStyle="#050322";x.fillRect(L-3,y-3,RW+6,RH+6+4);
    x.fillStyle=lin(y,y+RH,[[0,k%2?"#2b2a31":"#35333c"],[1,k%2?"#222127":"#29282f"]]);x.fillRect(L,y,RW,RH);
    x.fillStyle="rgba(255,255,255,.22)";x.fillRect(L,y,RW,3);x.fillRect(L,y,3,RH);
    // channel number tile
    const NW=150;x.fillStyle=lin(y,y+RH,[[0,"#fff0a0"],[.5,"#ffd84a"],[1,"#e0a400"]]);x.fillRect(L,y,NW,RH);
    x.fillStyle="#050322";x.fillRect(L+NW,y,3,RH);
    x.font=`30px ${MONO}`;x.fillStyle="#5a3a00";x.textAlign="center";x.fillText("CH",L+NW/2,y+28);
    x.font=`58px ${DISP}`;x.fillStyle="#2a1600";x.fillText(String(row.num),L+NW/2,y+77);x.textAlign="left";
    const TX=L+NW+22, TW=RW-NW-44;
    x.font=`48px ${DISP}`;shadowText(fit(row.name,TW-(row.live?110:0)),TX,y+42,"#f1ece2","#000",3);
    if(row.live){x.font=`30px ${MONO}`;const lw=x.measureText("● ON NOW").width;x.fillStyle="#ff3d3d";x.fillText("● ON NOW",L+RW-22-lw,y+38)}
    x.font=`38px ${MONO}`;x.fillStyle=row.live?"#ffb347":"#a9a49b";x.fillText(fit("— "+row.on,TW),TX,y+77);
  });
  // viewers + URL footer
  const FY=H-92;
  if(viewers&&typeof viewers.total==="number"&&viewers.total>0){
    x.font=`42px ${MONO}`;x.textAlign="center";
    shadowText(`★ ${viewers.total} WATCHING RIGHT NOW ★`,W/2,FY-32,"#ffd84a","#000",3);x.textAlign="left";
  }
  x.fillStyle="#050322";x.fillRect(0,FY-6,W,6);
  x.fillStyle=lin(FY,H,[[0,"#ffc76a"],[.55,"#f08a2a"],[1,"#b8471c"]]);x.fillRect(0,FY,W,H-FY);
  x.fillStyle="rgba(255,255,255,.35)";x.fillRect(0,FY,W,4);
  x.font=`60px ${DISP}`;x.textAlign="center";shadowText(pwa.url,W/2,FY+64,"#fff6d0","#3a1500",4);x.textAlign="left";
  return cv;
}
function pwaCanvasBlob(cv){   // synchronous, so share() still counts as part of the tap on iOS
  const b64=cv.toDataURL("image/png").split(",")[1], bin=atob(b64), u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return new Blob([u],{type:"image/png"});
}
function pwaDownload(blob,name){
  const a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000);
}
$("shareTonight").onclick=async()=>{
  if(pwa.busy)return;pwa.busy=true;$("shareTonight").disabled=true;
  try{
    if(document.fonts&&!document.fonts.check('64px "Jersey 10"'))await pwaFontsReady();
    const blob=pwaCanvasBlob(drawShareCard()), name="void-cable-tonight.png";
    const file=typeof File==="function"?new File([blob],name,{type:"image/png"}):null;
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:"Tonight on VOID CABLE",text:"Tonight on VOID CABLE · "+location.origin+"/"})}
      catch(e){if(e&&e.name!=="AbortError"){pwaDownload(blob,name);toast("📸 Saved the picture")}}
    }else{pwaDownload(blob,name);toast("📸 Saved tonight's lineup")}
  }catch(e){toast("Couldn't make the picture. Try again.")}
  finally{pwa.busy=false;$("shareTonight").disabled=false}
};
$("shareLink").onclick=async()=>{
  const c=CHANNELS[cur], url=location.origin+"/#"+c.id, text=`Watching CH ${c.num} ${c.name} on VOID CABLE`;
  if(navigator.share){
    try{await navigator.share({title:"VOID CABLE",text,url});return}catch(e){if(e&&e.name==="AbortError")return}
  }
  try{await navigator.clipboard.writeText(url);toast("🔗 Link copied: "+url)}
  catch(e){toast("🔗 "+url)}
};
/* === /pwa === */
/* === graphics === on-screen broadcast graphics. Overlays only; the picture itself is never filtered.
   Reads player state (mode, now, sched, cur) and listens to the video; nothing above is modified. */
const gfx={bugCh:null, l3For:null, l3T:null, bumpFor:null, bumpT:null, bumpT2:null, clockT:null, hover:false,
  calm:()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches};
const gfxHue=ch=>Number.isFinite(+ch.hue)&&ch.hue!==""?+ch.hue:seedOf(ch.id)%360;
const gfxShort=ch=>{if(ch.short)return ch.short;let out="";for(const w of String(ch.name).replace(/[,.!]/g,"").split(/\s+/)){const n=out?out+" "+w:w;if(n.length>12&&out)break;out=n}return out};
function gfxNextShow(){
  if(!sched||!now)return null;
  const n=sched.segs.length;let gap=0;
  for(let k=1;k<=n;k++){const s=sched.segs[(now.i+k)%n];if(!s.isBreak)return {seg:s,gap};gap+=s.dur}
  return null;
}
function gfxTick(){
  const ch=CHANNELS[cur];if(!ch)return;
  if(gfx.bugCh!==ch.id){gfx.bugCh=ch.id;$("gfxBugIco").innerHTML=logoImg(ch);$("gfxBugName").textContent=gfxShort(ch);$("gfxBug").style.setProperty("--gfx-hue",gfxHue(ch))}
  const covered=!$("wait").hidden||!$("sleepCover").hidden||!snow.hidden||!msg.hidden||!$("pairModal").hidden;
  const brk=mode==="video"&&now&&now.seg&&now.seg.isBreak;
  $("gfxBug").classList.toggle("off",covered||brk||!(mode==="video"||mode==="youtube"));
  if((covered||brk||mode!=="video")&&$("gfxL3").classList.contains("on"))gfxL3Hide();
  if(gfx.hover||gfx.clockT){const d=new Date(),h=d.getHours();$("gfxClockT").innerHTML=`${h%12||12}:${String(d.getMinutes()).padStart(2,"0")} <small>${h<12?"AM":"PM"}</small>`}
}
setInterval(gfxTick,500);
/* UP NEXT lower third: once per show, in its last minute */
function gfxL3Hide(){clearTimeout(gfx.l3T);$("gfxL3").classList.remove("on")}
vid.addEventListener("timeupdate",()=>{
  if(mode!=="video"||!now||!sched||!now.seg||now.seg.isBreak||gfx.l3For===now)return;
  const left=(now.seg.start||0)+now.seg.dur-vid.currentTime;
  if(left>60||left<9||vid.paused||!$("wait").hidden)return;
  const nx=gfxNextShow();if(!nx)return;
  gfx.l3For=now;
  $("gfxL3Title").textContent=nx.seg.first||nx.seg.title;
  $("gfxL3Time").textContent="STARTS "+fmtClock(new Date(Date.now()+(left+nx.gap)*1000)).toUpperCase();
  $("gfxL3").classList.add("on");clearTimeout(gfx.l3T);gfx.l3T=setTimeout(gfxL3Hide,7000);
});
/* bumper card when a new show starts while you're watching (not when you tune in mid-show) */
function gfxBumpHide(){
  const b=$("gfxBump");clearTimeout(gfx.bumpT);clearTimeout(gfx.bumpT2);
  if(b.hidden)return;b.classList.add("out");
  gfx.bumpT2=setTimeout(()=>{b.hidden=true},gfx.calm()?0:520);
}
vid.addEventListener("playing",()=>{
  if(mode!=="video"||!now||!now.seg||gfx.bumpFor===now)return;
  gfx.bumpFor=now;
  if(now.seg.isBreak||now.offset>=3)return;
  const ch=CHANNELS[cur], b=$("gfxBump");
  gfxL3Hide();
  $("gfxBumpCh").textContent="CH "+ch.num;$("gfxBumpTitle").textContent=now.seg.title;$("gfxBumpYear").textContent=now.seg.year?String(now.seg.year):"";
  clearTimeout(gfx.bumpT);clearTimeout(gfx.bumpT2);
  b.style.transition="none";b.hidden=false;b.classList.remove("out");void b.offsetWidth;b.style.transition="";
  gfx.bumpT=setTimeout(gfxBumpHide,2500);
});
$("gfxBump").addEventListener("click",gfxBumpHide);
/* channel change clears whatever broadcast graphics were up */
new MutationObserver(()=>{
  gfxBumpHide();gfxL3Hide();gfxTick();
}).observe(osd,{childList:true});
/* picture clock: while the pointer is over the screen, or for 3 seconds after a tap */
screenEl.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&!gfx.hover){gfx.hover=true;gfxTick();$("gfxClock").classList.add("on")}});
screenEl.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){gfx.hover=false;if(!gfx.clockT)$("gfxClock").classList.remove("on")}});
screenEl.addEventListener("pointerdown",e=>{
  if(e.pointerType==="mouse")return;
  clearTimeout(gfx.clockT);gfx.clockT=setTimeout(()=>{gfx.clockT=null;if(!gfx.hover)$("gfxClock").classList.remove("on")},3000);
  gfxTick();$("gfxClock").classList.add("on");
});
/* === /graphics === */

/* ================= phone remote (Netlify Function) ================= */
const rmt={ok:false, code:null, since:0, primed:false, timer:null};
async function remotePing(){
  if(location.protocol==="file:")return;
  try{const r=await fetch("/api/remote?ping=1");if(r.ok&&/json/.test(r.headers.get("content-type")||"")){rmt.ok=true;$("remoteBtn").hidden=false;return}}catch(e){}
  setTimeout(remotePing,60000);
}
function loadQR(){return window.QRCode?Promise.resolve():new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
async function openPair(){
  if(!rmt.code){rmt.code=String(10000+Math.floor(Math.random()*90000));hostRemote()}
  const link=location.origin+"/#remote-"+rmt.code;
  $("pairCode").textContent=rmt.code;$("pairLink").textContent=link.replace(/^https?:\/\//,"");
  $("pairModal").hidden=false;
  try{await loadQR();$("qr").hidden=false;$("qr").innerHTML="";new QRCode($("qr"),{text:link,width:180,height:180,colorDark:"#17161b",colorLight:"#ffffff"})}catch(e){$("qr").hidden=true}
}
/* checks for button presses every second or so while somebody's using the remote, and slows right down when nobody is */
function hostRemote(){clearTimeout(rmt.timer);rmt.since=0;rmt.primed=false;rmt.last=Date.now();pushRemoteState();pollRemote()}
async function pollRemote(){
  clearTimeout(rmt.timer);if(!rmt.code)return;
  if(!document.hidden)try{
    const r=await fetch(`/api/remote?code=${rmt.code}&since=${rmt.since}`);
    if(r.ok){const j=await r.json();rmt.since=j.now||rmt.since;
      if(!rmt.primed)rmt.primed=true;else for(const c of j.cmds||[]){rmt.last=Date.now();runRemote(c)}}
  }catch(e){}
  const idle=Date.now()-rmt.last;rmt.timer=setTimeout(pollRemote,idle<180000?1200:idle<1800000?2500:6000);
}
function runRemote(c){
  $("pairModal").hidden=true;tvPaired();
  const acts={up:()=>chStep(1),down:()=>chStep(-1),sound:()=>setSound(!soundOn),
    full:()=>{if(document.body.classList.toggle("tvmode"))pokeFsBar()},
    tune:()=>{const i=byId(String(c.arg));if(i>=0)tune(i)},
    react:()=>{if(EMOTES[c.arg])sendReact(+c.arg)}};
  (acts[c.cmd]||(()=>{}))();
}
let pushT;
function pushRemoteState(){
  if(!rmt.code)return;clearTimeout(pushT);
  pushT=setTimeout(()=>{const ch=CHANNELS[cur];fetch("/api/remote",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({code:rmt.code,state:{ch:ch.id,num:ch.num,name:ch.name,title:$("title").textContent,sound:soundOn}})}).catch(()=>{})},500);
}
function enterRemote(code){
  document.body.classList.add("remotemode");$("remoteUI").hidden=false;$("rCode").textContent="Code "+code;
  fetch("/api/remote",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code,cmd:"hi"})}).catch(()=>{});   // tells the TV a phone is here
  $("rReact").innerHTML=EMOTES.map((e,i)=>`<button class="btn" type="button" data-cmd="react" data-arg="${i}" aria-label="React ${e}">${e}</button>`).join("");
  $("rList").innerHTML=DIAL.map(c=>`<button class="btn" type="button" data-cmd="tune" data-arg="${esc(c.id)}"><b>${esc(c.num)}</b>${esc(c.name)}</button>`).join("");
  $("remoteUI").addEventListener("click",ev=>{
    const b=ev.target.closest("[data-cmd]");if(!b)return;
    fetch("/api/remote",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code,cmd:b.dataset.cmd,arg:b.dataset.arg??null})})
      .then(r=>{if(!r.ok)throw 0}).catch(()=>toast("Couldn't reach your TV. Check the code."));
    if(navigator.vibrate)navigator.vibrate(10);
  });
  $("rLeave").onclick=()=>{history.replaceState(null,"",location.pathname);location.reload()};
  const poll=async()=>{if(document.hidden)return;try{const r=await fetch(`/api/remote?code=${code}&since=${Date.now()}`);const j=await r.json();const st=j.state;
    if(st){$("rCh").textContent=`Channel ${st.num}, ${st.name}`;$("rTitle").textContent=st.title||"";$("rSound").textContent=st.sound?"Mute":"Sound"}}catch(e){}};
  poll();setInterval(poll,2500);
}
$("remoteBtn").onclick=()=>{sheetClose();openPair()};
$("pairClose").onclick=()=>{$("pairModal").hidden=true};
$("joinForm").addEventListener("submit",e=>{
  e.preventDefault();const c=$("joinCode").value.trim();
  if(!/^\d{5}$/.test(c)){toast("Enter the 5-digit code from your TV.");return}
  history.replaceState(null,"",location.pathname+"#remote-"+c);location.reload();
});

