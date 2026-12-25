function fitDesc(){const d=$("desc");d.classList.add("clamp");requestAnimationFrame(()=>{$("descMore").hidden=d.scrollHeight<=d.clientHeight+2;$("descMore").textContent="More"})}
new MutationObserver(fitDesc).observe($("desc"),{childList:true,characterData:true,subtree:true});
$("descMore").onclick=()=>{const d=$("desc"),open=d.classList.toggle("clamp");$("descMore").textContent=open?"More":"Less"};

/* ================= sound ================= */
function setSound(on){
  soundOn=on;vid.muted=!on;aud.muted=!on;if(on)sfxInit();
  if(mode==="youtube")ytSound();
  if(on){if(mode==="video"||mode==="tape")safePlay(vid);if(mode==="radio"||mode==="weather"||mode==="guide")safePlay(aud)}
  $("fsSound").textContent=on?"Mute":"Sound";$("snd").classList.toggle("on",on);$("snd").setAttribute("aria-label",on?"Mute":"Sound");
  $("sound").hidden=on;
  if(rmt.code)pushRemoteState();
}
$("sound").onclick=e=>{e.stopPropagation();setSound(!soundOn)};

/* ================= fullscreen + picture in picture ================= */
function fsElement(){return document.fullscreenElement||document.webkitFullscreenElement}
async function enterFS(){
  const req=screenEl.requestFullscreen||screenEl.webkitRequestFullscreen;
  if(req){try{await req.call(screenEl)}catch(e){}await sleep(350)}
  if(fsElement()){try{await screen.orientation.lock("landscape")}catch(e){}}
  else document.body.classList.add("tvmode"); // iPhone: fill the window instead of handing the video to iOS
  pokeFsBar();$("fscouch").hidden=store("voidcable.fscouch")!=="1";
  setTimeout(()=>{if(mode==="video")resyncVideo()},400);
}
/* turning a phone sideways while the TV is up fills the screen; turning it back puts you in the room again */
const sideways=matchMedia("(orientation:landscape) and (max-height:500px)");
function turned(){
  const on=document.body.classList.contains("tvmode");
  if(sideways.matches&&view==="tv"&&!on&&!fsElement()&&$("sheet").hidden){document.body.classList.add("tvmode","turned");pokeFsBar();$("fscouch").hidden=store("voidcable.fscouch")!=="1"}
  else if(!sideways.matches&&document.body.classList.contains("turned"))document.body.classList.remove("tvmode","turned");
}
sideways.addEventListener?.("change",()=>setTimeout(turned,120));
function exitFS(){
  if(fsElement()){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
  document.body.classList.remove("tvmode","turned");
  setTimeout(()=>{if(mode==="video")resyncVideo()},300);
}
let fsT;function pokeFsBar(){const b=$("fsbar");b.classList.remove("fade");clearTimeout(fsT);fsT=setTimeout(()=>b.classList.add("fade"),3500)}
screenEl.addEventListener("click",()=>{if(fsElement()||document.body.classList.contains("tvmode"))pokeFsBar()});
$("fsbar").addEventListener("click",e=>{
  const a=e.target.closest("[data-act]");if(!a)return;e.stopPropagation();pokeFsBar();
  ({down:()=>chStep(-1),up:()=>chStep(1),sound:()=>setSound(!soundOn),couch:()=>{const c=$("fscouch");c.hidden=!c.hidden;store("voidcable.fscouch",c.hidden?"0":"1")},exit:exitFS})[a.dataset.act]();
});
$("fs").onclick=enterFS;
function pipSupported(){return (document.pictureInPictureEnabled&&!!vid.requestPictureInPicture)||(typeof vid.webkitSupportsPresentationMode==="function"&&vid.webkitSupportsPresentationMode("picture-in-picture"))}
$("pip").onclick=async()=>{
  if(mode!=="video")return;
  try{
    if(document.pictureInPictureEnabled&&vid.requestPictureInPicture){
      if(document.pictureInPictureElement)await document.exitPictureInPicture();else await vid.requestPictureInPicture();
    }else vid.webkitSetPresentationMode(vid.webkitPresentationMode==="picture-in-picture"?"inline":"picture-in-picture");
  }catch(e){toast("Start the tape playing, then try Picture in Picture again.")}
};

/* lock screen / control center */
function updateMediaSession(title,artist){
  if(!("mediaSession" in navigator))return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title,artist,album:"VOID CABLE"})}catch(e){}
}
if("mediaSession" in navigator){
  const set=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f)}catch(e){}};
  set("nexttrack",()=>chStep(1));set("previoustrack",()=>chStep(-1));
  set("play",()=>{if(mode==="video"){userPaused=false;resyncVideo()}else if(mode==="youtube")yt.player.playVideo();else safePlay(aud)});
  set("pause",()=>{if(mode==="video"){userPaused=true;vid.pause()}else if(mode==="youtube")yt.player.pauseVideo();else aud.pause()});
}

/* coming back to the tab: jump back to live */
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)return;
  if(mode==="video")resyncVideo();
  if(mode==="youtube"&&yt.player){try{if(yt.player.getPlayerState()!==1)ytPlaySlot()}catch(e){}}
  if((mode==="radio"||mode==="weather"||mode==="guide")&&aud.paused&&aud.getAttribute("src"))safePlay(aud);
  heartbeat();
});

/* ================= viewers (Netlify Function) ================= */
const clientId=(()=>{let v=store("voidcable.cid");if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);store("voidcable.cid",v)}return v||Math.random().toString(36).slice(2)})();
let viewers=null, vFails=0, hbLast=0, vRetryAt=0;
async function heartbeat(){
  if((vFails>=3&&Date.now()<vRetryAt)||location.protocol==="file:"||Date.now()-hbLast<4000||document.body.classList.contains("remotemode"))return;
  hbLast=Date.now();
  try{
    const r=await fetch("/api/viewers",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({ch:CHANNELS[cur].id,id:clientId,look:myLook})});
    if(!r.ok||!/json/.test(r.headers.get("content-type")||""))throw new Error(r.status);
    viewers=await r.json();vFails=0;renderViewers();wallMeta();seatsFrom(viewers.seats,CHANNELS[cur].id);
  }catch(e){vFails++;if(vFails>=3)vRetryAt=Date.now()+60000}
}
function renderViewers(){
  const ok=viewers&&typeof viewers.total==="number";
  $("boxwatch").hidden=!ok;if(!ok)return;
  const n=(viewers.channels||{})[CHANNELS[cur].id]||1;
  $("boxwatch").textContent=n===viewers.total?`${n} on the couch`:`${n} here, ${viewers.total} on now`;
}
setInterval(heartbeat,25000);

/* ================= emote reactions (Netlify Function) ================= */
const EMOTES=["😂","🔥","😮","❤️","💀","👏"];
const react={ok:false, since:0, primed:false, mine:new Set(), fails:0, retryAt:0, busy:false, last:0, ch:null};
/* viewers can hide everyone else's floating reactions (saved on this device) */
let hideReacts=store("voidcable.hideReacts")==="1";
$("reactBar").innerHTML=EMOTES.map((e,i)=>`<button type="button" data-e="${i}" aria-label="React ${e}">${e}</button>`).join("");
$("reactBar").addEventListener("click",ev=>{const b=ev.target.closest("[data-e]");if(b)sendReact(+b.dataset.e)});
/* an emote goes up from whoever threw it. In fullscreen it rises over the picture instead. */
function floatEmote(e,who){
  const full=fsElement()||document.body.classList.contains("tvmode");
  const el=document.createElement("span");el.className="float";el.textContent=e;
  if(full){el.style.left=(58+Math.random()*34)+"%";el.style.setProperty("--dx",(Math.random()*18-9).toFixed(1)+"cqw");$("floats").appendChild(el)}
  else{const p=seatCheer(who);el.classList.add("up");el.style.left=p.x+"px";el.style.top=p.y+"px";el.style.setProperty("--dx",(Math.random()*40-20).toFixed(0)+"px");$("couchwrap").appendChild(el)}
  setTimeout(()=>el.remove(),2700);
}
async function sendReact(i){
  if(Date.now()-react.last<600)return;react.last=Date.now();
  floatEmote(EMOTES[i],"me");
  const id=Math.random().toString(36).slice(2,10);react.mine.add(id);
  try{await fetch("/api/react",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({ch:CHANNELS[cur].id,i,id,v:clientId})})}catch(e){}
}
async function pollReacts(){
  if(react.busy||document.hidden||(react.fails>=3&&Date.now()<react.retryAt)||location.protocol==="file:"||document.body.classList.contains("remotemode"))return;
  const ch=CHANNELS[cur].id;
  if(react.ch!==ch){react.ch=ch;react.since=0;react.primed=false}
  react.busy=true;
  try{
    const r=await fetch(`/api/react?ch=${encodeURIComponent(ch)}&since=${react.since}`);
    if(!r.ok||!/json/.test(r.headers.get("content-type")||""))throw new Error(r.status);
    const j=await r.json();react.fails=0;
    if(!react.ok)react.ok=true;
    if(react.ch===ch){
      react.since=j.now||react.since;
      if(react.primed&&!hideReacts)(j.items||[]).slice(-20).forEach((it,k)=>{if(!react.mine.has(it.id)&&EMOTES[it.i])setTimeout(()=>floatEmote(EMOTES[it.i],it.w),k*140)});
      react.primed=true;
    }
  }catch(e){react.fails++;if(react.fails>=3)react.retryAt=Date.now()+60000}
  finally{react.busy=false}
}
setInterval(pollReacts,3500);

/* ================= guide, up next, clock ================= */
function renderNext(){
  if(mode!=="video"||!now)return;
  /* just the next show's name and when it starts, the way a TV would say it. (During a rewind, what's next on the live feed.) */
  const live=(typeof rewinding!=="undefined"&&rewinding&&sched)?whereNow(sched):{i:now.i,seg:now.seg,offset:now.offset||0};
  const n=sched.segs.length;let k=live.i, start=Date.now()+(live.seg.dur-(live.offset||0))*1000, s=null;
  for(let g=0;g<n&&!s;g++){k=(k+1)%n;const x=sched.segs[k];if(x.isBreak||x.bad)start+=x.dur*1000;else s=x}
  $("nextlist").innerHTML=s?`<div class="row"><time>${fmtClock(new Date(start))}</time><span>${esc(s.first||s.title)}</span></div>`:"";
}
const KIND={archive:"TV",nasa:"TV",youtube:"WEB",radio:"FM",weather:"WX",prime:"TV",guide:"TV"};
function guideNow(c){
  if(c.type==="radio")return radio.lists[c.id]&&radio.ch===c&&mode==="radio"?radio.list[radio.idx].name:"Live radio";
  if(c.type==="weather")return "Forecasts and smooth jazz";
  if(c.type==="youtube")return c.series?ytSlot(c).title:ytTitles[c.id]||"Official uploads";
  if(c.type==="prime")return primeBlock().label;
  if(c.type==="guide")return "Listings, with music";
  return "";
}
/* favorites: starred channels sit at the top of the guide (saved on this device only) */
let favs=new Set();try{favs=new Set(JSON.parse(store("voidcable.favs")||"[]"))}catch(e){}
function renderGuide(){wallMeta()}
/* channel up/down skips channels that are off the air */
function chStep(dir,scan){
  const here=CHANNELS[cur], ring=here.hidden?CHANNELS.filter(c=>c.hidden):DIAL, at=ring.indexOf(here), n=ring.length;   // on the time dial, up and down move a year
  for(let k=1;k<=n;k++){const c=ring[(at+dir*k+n*2)%n];if(!gridFail.has(c.id)||k===n)return tune(CHANNELS.indexOf(c),{dir,scan})}
}
/* SCAN: flips through the channels on its own, like the scan button on an old TV. Any channel change stops it. */
const scan={timer:null};
function stopScan(){if(!scan.timer)return;clearInterval(scan.timer);scan.timer=null;$("scanBtn").classList.remove("on");$("scanBtn").textContent="Scan the channels"}
$("scanBtn").onclick=()=>{
  if(scan.timer){stopScan();toast("Scan stopped. Staying here.");return}
  sheetClose();showView("tv");
  chStep(1,true);scan.timer=setInterval(()=>chStep(1,true),9000);
  $("scanBtn").classList.add("on");$("scanBtn").textContent="Stop scanning";toast("Scanning. Change the channel yourself to stop.");
};
/* SLEEP timer: 30 / 60 / 90 minutes, then the sound fades and the TV switches off */
const sleepState={at:0,timer:null,off:false};
const SLEEP_STEPS=[0,30,60,90];
function sleepLabel(){const m=sleepState.at?Math.max(1,Math.ceil((sleepState.at-Date.now())/60000)):0;$("sleepBtn").textContent=m?`Sleep timer: ${m} min left`:"Sleep timer";$("sleepBtn").classList.toggle("on",!!m)}
$("sleepBtn").onclick=()=>{
  const left=sleepState.at?Math.ceil((sleepState.at-Date.now())/60000):0;
  const next=SLEEP_STEPS.find(x=>x>left+1)||0;
  sleepState.at=next?Date.now()+next*60000:0;sleepLabel();
  toast(next?`Sleep timer: TV turns off in ${next} minutes.`:"Sleep timer off.");
};
setInterval(()=>{
  if(!sleepState.at)return;sleepLabel();
  if(Date.now()<sleepState.at)return;
  sleepState.at=0;sleepLabel();stopScan();
  let v=1;const fade=setInterval(()=>{v=Math.max(0,v-0.1);try{vid.volume=v;aud.volume=v;if(yt.player&&yt.player.setVolume)yt.player.setVolume(v*100)}catch(e){}
    if(v<=0){clearInterval(fade);stopAll();setSnow(false);hideMsg();sleepState.off=true;$("sleepCover").hidden=false;try{vid.volume=1;aud.volume=1;if(yt.player&&yt.player.setVolume)yt.player.setVolume(100)}catch(e){}}},500);
},15000);
$("sleepCover").onclick=()=>tune(cur);
$("retune").onclick=e=>{
  e.stopPropagation();waitState.since=Date.now();waitTick();
  if(mode==="video"&&now&&now.seg){const seg=now.seg;delete seg.direct;stuckTries=0;lastAdv=Date.now();now.t0=Date.now();diag("retune-tap");setSrc(seg,segPlayed?localElapsed():now.offset,false)}
  else tune(cur);
};
$("up").onclick=()=>chStep(1);
$("snd").onclick=()=>setSound(!soundOn);
/* chat appears once the chat service answers: a sheet under the TV on phones, always open beside it on wide screens */
let chatOn=false;
const wide=()=>matchMedia("(min-width:1000px)").matches;
const chatShown=()=>chatOn&&(wide()||document.body.classList.contains("chat-open"));
function setChatOn(on){chatOn=on;$("chatPanel").hidden=!on;$("chatBtn").hidden=!on;if(!on)document.body.classList.remove("chat-open")}
setChatOn(false);
$("chatBtn").onclick=()=>{showView("tv");const o=document.body.classList.toggle("chat-open");if(o){scrollTo({top:0});chatOpen()}};
$("chatX").onclick=()=>document.body.classList.remove("chat-open");
$("logoLink").onclick=e=>{e.preventDefault();showView("tv");scrollTo({top:0,behavior:"smooth"})};
$("down").onclick=()=>chStep(-1);
$("nextStation").onclick=nextStation;
$("wxLoc").onclick=openCity;
document.addEventListener("keydown",e=>{
  if(e.target.closest&&e.target.closest("input,textarea"))return;
  if(e.key==="ArrowUp"){e.preventDefault();chStep(1)}
  if(e.key==="ArrowDown"){e.preventDefault();chStep(-1)}
  if(e.key==="Escape"){if(document.body.classList.contains("tvmode"))exitFS();else if(!$("sheet").hidden)sheetClose();else if(view!=="tv")showView("tv")}
  if(mode==="tape"&&tapeKey(e))return;
  if(e.key==="m"||e.key==="M")setSound(!soundOn);
  if(e.key==="f"||e.key==="F")enterFS();
  if(e.key==="w"||e.key==="W")showView(view==="wall"?"tv":"wall");
  if(e.key==="g"||e.key==="G")showView(view==="guide"?"tv":"guide");
  if(/^[0-9.]$/.test(e.key)&&!e.metaKey&&!e.ctrlKey){
    numEntry.v=(numEntry.v+e.key).slice(0,5);osd.innerHTML=esc(numEntry.v)+"<small>&nbsp;</small>";showOSD();
    clearTimeout(numEntry.t);numEntry.t=setTimeout(()=>{const v=numEntry.v, yr=+v>=YEAR_FROM&&+v<=YEAR_TO?byId("y"+v):-1, i=yr>=0?yr:CHANNELS.findIndex(c=>!c.hidden&&(c.num===v||parseFloat(c.num)===parseFloat(v)));numEntry.v="";if(i>=0)tune(i);else toast("No channel with that number.")},1300);
  }
});
const numEntry={v:"",t:null};

setInterval(()=>{
  const d=new Date();
  const t=d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
  {const tm=t.match(/^([\d:.\s]+?)\s*([^\d:.\s].*)?$/);$("boxtime").innerHTML=tm?esc(tm[1])+(tm[2]?"<i>"+esc(tm[2])+"</i>":""):esc(t)}
  $("wxTime").textContent=t+" · "+d.toLocaleDateString([], {weekday:"short",month:"short",day:"numeric"});
  if(mode==="weather")wxTitle();
  if(mode==="video"&&sched&&now){
    const el=Math.min(now.seg.dur,localElapsed());
    $("prog").style.width=(el/now.seg.dur*100).toFixed(2)+"%";$("remain").textContent=fmtLeft(now.seg.dur-el);
    $("elapsed").textContent=fmtHMS(el);$("total").textContent=fmtHMS(now.seg.dur);
  }
  if(CHANNELS[cur].type==="prime"&&primeKey&&primeBlock().key!==primeKey){primeKey=null;tune(cur)}
  if(mode==="youtube"&&yt.ch&&ytSlot(yt.ch).k!==yt.slotK)ytPlaySlot();
  if(mode==="video"&&now&&now.slot&&!rewinding&&Date.now()>=now.slot.end)playCurrent(token);
  if(mode==="tape")tapeTick();
  slateTick();
  if(CHANNELS[cur].daily&&lineupKey(CHANNELS[cur])!==dayKey){if(dayKey)tune(cur);dayKey=lineupKey(CHANNELS[cur])}
},1000);
let dayKey="";
/* drift check: if someone has fallen way behind live (5+ minutes), jump back to the live point */
setInterval(()=>{if(mode==="video"&&!rewinding&&!vid.paused&&!holding&&vid.readyState>=3&&!now.seg.isBreak&&Math.abs(driftSec())>300)playCurrent(token)},30000);
setInterval(()=>{if(view==="guide")renderListings()},60000);

/* ================= chat (sign in with Google, or Discord, to post) ================= */
const chat={me:null, admin:false, needsName:false, providers:{}, ch:null, since:0, keys:new Set(), busy:false, timer:null, fails:0};
async function chatInit(){
  if(location.protocol==="file:"||document.body.classList.contains("remotemode"))return;
  try{
    const r=await fetch("/api/auth/me",{cache:"no-store"});
    if(!r.ok||!/json/.test(r.headers.get("content-type")||""))throw 0;
    const j=await r.json();
    if(!j.configured)return;
    chat.me=j.user||null;chat.admin=!!j.admin;chat.needsName=!!j.needsName;chat.providers=j.providers||{discord:true};setChatOn(true);chatSignedIn();if(chatShown())chatOpen();
    const q=new URLSearchParams(location.search);
    if(q.get("chat")==="1"){
      showView("tv");document.body.classList.add("chat-open");chatOpen();
      if(q.get("signin"))toast("Sign-in didn't finish. Try again.");
      else if(chat.me&&chat.needsName){toast("Signed in. Now pick a chat name.");setTimeout(()=>$("chatName").focus(),300)}
      else if(chat.me)toast(`Signed in as ${chat.me.name}.`);
      try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
    }
  }catch(e){setTimeout(chatInit,60000)}
}
function chatSignedIn(){
  const me=chat.me, naming=!!me&&chat.needsName, p=chat.providers;
  $("chatForm").hidden=!me||naming;$("chatNameForm").hidden=!naming;
  $("chatSignInG").hidden=!!me||!p.google;$("chatSignIn").hidden=!!me||!p.discord;
  $("chatNote").hidden=!!me&&!naming;$("chatMe").hidden=!me;
  $("chatNote").textContent=naming?"This is the name people see in chat. It can't be someone else's, and it has nothing to do with your Google account."
    :p.google?"Anyone can read. To post, sign in with Google and pick a chat name. We don't keep your Google name, email or picture. Messages clear after 24 hours."
    :"Anyone can read. To post, sign in with Discord. We only get your Discord name and picture, never your email. Messages clear after 24 hours.";
  chatLinks();
  if(me)$("chatMe").innerHTML=naming?`Signed in. <button type="button" id="chatOut">Sign out</button>`
    :`Signed in as <b>${esc(me.name)}</b>${chat.admin?", moderator":""}. <button type="button" id="chatOut">Sign out</button>`;
  const out=$("chatOut");if(out)out.onclick=async()=>{try{await fetch("/api/auth/logout",{method:"POST"})}catch(e){}chat.me=null;chat.admin=false;chat.needsName=false;chatSignedIn();chatRender(true)};
}
function chatLinks(){
  const r="&r="+encodeURIComponent(CHANNELS[cur].id);
  $("chatSignInG").href="/api/auth/login?p=google"+r;$("chatSignIn").href="/api/auth/login?p=discord"+r;
}
function chatOpen(){
  const id=CHANNELS[cur].id;
  if(chat.ch!==id){chat.ch=id;chat.since=0;chat.keys.clear();$("chatList").innerHTML="";$("chatList").appendChild(chatEmptyEl())}
  $("chatCh").textContent=CHANNELS[cur].year?`${CHANNELS[cur].year} chat`:`Channel ${CHANNELS[cur].num} chat`;
  chatLinks();
  const n=viewers&&viewers.channels&&viewers.channels[id];$("chatHere").hidden=!n;if(n)$("chatHere").textContent=String(n);
  clearInterval(chat.timer);chat.timer=setInterval(chatPoll,3000);chatPoll();
}
function chatEmptyEl(){const p=document.createElement("p");p.className="chat-empty";p.id="chatEmpty";p.textContent="No messages on this channel yet. Say hi.";return p}
function chatRender(){ $("chatList").querySelectorAll(".msg-mod").forEach(m=>m.hidden=!chat.admin) }
function chatAdd(m){
  if(chat.keys.has(m.key))return;chat.keys.add(m.key);
  const list=$("chatList"), atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<40;
  const e=$("chatEmpty");if(e)e.remove();
  const row=document.createElement("div");row.className="msg-row"+(chat.me&&chat.me.id===m.uid?" mine":"");row.dataset.key=m.key;row.dataset.uid=m.uid;
  const tm=new Date(m.t).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
  const ok=/^https:\/\/cdn\.discordapp\.com\//.test(m.avatar||""), letter=esc((String(m.name||"?").trim()[0]||"?").toUpperCase());
  row.innerHTML=`<span class="av">${letter}${ok?`<img alt="" src="${esc(m.avatar)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:""}</span><div><b>${esc(m.name)}</b><time>${tm}</time><span class="t">${esc(m.text)}</span></div>
    <div class="msg-mod"${chat.admin?"":" hidden"}><button type="button" data-mod="delete" title="Delete message">✕</button><button type="button" data-mod="ban" title="Ban this person">BAN</button></div>`;
  list.appendChild(row);
  while(list.children.length>120)list.firstElementChild.remove();
  if(atBottom||(chat.me&&chat.me.id===m.uid))list.scrollTop=list.scrollHeight;
}
async function chatPoll(){
  if(!chatShown()||document.hidden||chat.busy){if(!chatShown())clearInterval(chat.timer);return}
  if(chat.fails>=3&&Math.random()>0.2)return;
  chat.busy=true;const ch=chat.ch;
  try{
    const r=await fetch(`/api/chat?ch=${encodeURIComponent(ch)}&since=${chat.since}`,{cache:"no-store"});
    if(!r.ok)throw 0;const j=await r.json();chat.fails=0;
    if(ch!==chat.ch)return;
    (j.deleted||[]).forEach(k=>{const el=$("chatList").querySelector(`[data-key="${CSS.escape(k)}"]`);if(el)el.remove()});
    (j.msgs||[]).forEach(chatAdd);
    if(j.msgs&&j.msgs.length)chat.since=Math.max(chat.since,...j.msgs.map(m=>m.t));
  }catch(e){chat.fails++}
  finally{chat.busy=false}
}
async function chatPost(body){
  const r=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401){chat.me=null;chatSignedIn();toast("Please sign in again.");return null}
  if(!r.ok){toast(j.error||"Couldn't send that. Try again in a moment.");return null}
  return j;
}
$("chatNameForm").addEventListener("submit",async e=>{
  e.preventDefault();const name=$("chatName").value.trim();if(!name)return;
  let r,j={};
  try{r=await fetch("/api/auth/name",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name})});j=await r.json()}catch(err){}
  if(r&&r.status===401){chat.me=null;chat.needsName=false;chatSignedIn();toast("Please sign in again.");return}
  if(!r||!r.ok||!j.user){toast(j.error||"Couldn't save that name. Try again.");return}
  chat.me=j.user;chat.needsName=false;chatSignedIn();toast(`You're ${j.user.name} in chat.`);setTimeout(()=>$("chatIn").focus(),100);
});
$("chatForm").addEventListener("submit",async e=>{
  e.preventDefault();const inp=$("chatIn"),text=inp.value.trim();if(!text)return;
  const claim=text.match(/^\/admin\s+(\S+)$/i);
  inp.value="";
  if(claim){const j=await chatPost({action:"claim",code:claim[1]});if(j){chat.admin=true;chatSignedIn();chatRender();toast("You're a moderator now.")}return}
  const j=await chatPost({ch:chat.ch,text});
  if(j&&j.msg){chatAdd(j.msg);chat.since=Math.max(chat.since,j.msg.t)}
  else inp.value=text;
});
$("chatList").addEventListener("click",async e=>{
  const b=e.target.closest("[data-mod]");if(!b||!chat.admin)return;
  const row=b.closest(".msg-row");
  if(b.dataset.mod==="delete"){if(await chatPost({action:"delete",ch:chat.ch,key:row.dataset.key}))row.remove()}
  else{
    if(b.dataset.armed!=="1"){b.dataset.armed="1";b.textContent="SURE?";setTimeout(()=>{b.dataset.armed="";b.textContent="BAN"},3000);return}
    if(await chatPost({action:"ban",ch:chat.ch,uid:row.dataset.uid})){
      $("chatList").querySelectorAll(`.msg-row[data-uid="${CSS.escape(row.dataset.uid)}"]`).forEach(x=>x.remove());toast("Banned. Their messages on this channel are gone.")}
  }
});

