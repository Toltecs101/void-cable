/* ================= ON A TV =================
   Three ways to get this off the phone and onto the big screen:
   1. AirPlay (Safari on iPhone, iPad and Mac) or Chromecast (Chrome on Android): the tape itself plays on the TV, the phone stays the tuner.
   2. /tv in the TV's own web browser: the TV shows a code, the phone types it in and becomes the remote. Plays every channel.
   3. Screen mirroring, for the whole room. */
const cast={on:false, el:null};
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const castEl=()=>canCast()?(mode==="radio"?aud:vid):cast.el||vid;
const canCast=()=>mode==="video"||mode==="tape"||mode==="radio";
function castPick(){
  const el=castEl();if(!canCast()&&!cast.on)return;
  setSound(true);                                     // a muted phone would send a silent picture
  if(el.webkitShowPlaybackTargetPicker){try{el.webkitShowPlaybackTargetPicker()}catch(e){toast("AirPlay isn't available here.")}return}
  if(el.remote&&el.remote.prompt)el.remote.prompt().catch(e=>{if(e&&e.name==="NotFoundError")toast("No Chromecast found on this Wi-Fi.");else if(e&&e.name!=="NotAllowedError")toast("Couldn't reach a TV.")});
}
function castSet(on,el){
  if(cast.on===on&&cast.el===el)return;cast.on=on;cast.el=on?el:null;
  $("tvBtn").classList.toggle("on",on);castCard();
  if(on)toast("Playing on your TV. Change channels from here.");else if(mode==="video")setTimeout(resyncVideo,400);
}
function castCard(){
  const show=cast.on&&canCast(), ch=CHANNELS[cur];$("castCard").hidden=!show;
  if(cast.on&&mode&&!show&&cast.told!==ch.id){cast.told=ch.id;toast("This channel can't go to the TV this way, so it's on your phone.")}
  if(!show)return;cast.told="";
  $("castTitle").textContent=$("title").textContent;const u=liveStill(CHANNELS[cur]);$("castCard").style.backgroundImage=u?`url("${u}")`:"none";
}
for(const el of [vid,aud]){
  el.addEventListener("webkitcurrentplaybacktargetiswirelesschanged",()=>castSet(!!el.webkitCurrentPlaybackTargetIsWireless,el));
  if(el.remote&&el.remote.addEventListener){el.remote.addEventListener("connect",()=>castSet(true,el));el.remote.addEventListener("disconnect",()=>castSet(false,el))}
}
$("castStop").onclick=e=>{e.stopPropagation();castPick()};
new MutationObserver(castCard).observe($("title"),{childList:true,characterData:true,subtree:true});

function tvSheet(){
  const air=!!vid.webkitShowPlaybackTargetPicker, chrome=!air&&!!(vid.remote&&vid.remote.prompt), ok=canCast();
  const row=(id,label,sub,off)=>`<button class="rowbtn" type="button" id="${id}"${off?" disabled":""}><span><b>${label}</b><small>${sub}</small></span></button>`;
  const no="Not for this channel. YouTube, weather and guide channels need the second way, below.";
  sheetOpen("Play on your TV",
    (air?row("tvAir",cast.on?"Change or stop AirPlay":"AirPlay",ok?"Apple TV, Roku, and most newer Samsung, LG, Sony and Vizio TVs. Same Wi-Fi as your phone.":no,!ok&&!cast.on):"")+
    (chrome?row("tvAir",cast.on?"Change or stop casting":"Chromecast",ok?"Chromecast and Google TV on the same Wi-Fi.":no,!ok&&!cast.on):"")+
    `<div class="tvhow"><h3>${air||chrome?"Or use the TV's web browser":"Use the TV's web browser"}</h3>
      <p>On the TV, go to <b>${esc(location.host)}/tv</b>. It shows a code. Type it here and this phone becomes the remote. Every channel works this way.</p>
      <form class="joinform" id="tvForm"><input id="tvJoin" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" placeholder="12345" aria-label="Code on your TV"><button class="btn hot" type="submit">Connect</button></form>
      ${isIOS?`<p>To put the whole room up there, open Control Center and tap Screen Mirroring.</p>`:""}</div>`);
  if($("tvAir"))$("tvAir").onclick=()=>{castPick();sheetClose()};
  $("tvForm").addEventListener("submit",async e=>{
    e.preventDefault();const c=$("tvJoin").value.trim();if(!/^\d{5}$/.test(c)){toast("Enter the 5-digit code on your TV.");return}
    const b=e.target.querySelector("button");b.disabled=true;
    try{
      const j=await(await fetch(`/api/remote?code=${c}&since=${Date.now()}`)).json();
      if(!j.state){toast("No TV is showing that code. Check it and try again.");b.disabled=false;return}
      await fetch("/api/remote",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:c,cmd:"tune",arg:CHANNELS[cur].id})});   // the TV picks up what the phone was watching
      history.replaceState(null,"",location.pathname+"#remote-"+c);location.reload();
    }catch(err){toast("Couldn't reach your TV. Try again.");b.disabled=false}
  });
}
$("tvBtn").onclick=tvSheet;

/* ---- the page on the TV itself (/tv) ---- */
const onTV=/^\/tv\/?$/.test(location.pathname);
function tvBoot(){
  document.body.classList.add("onTV","tvmode");$("fscouch").hidden=store("voidcable.fscouch")!=="1";
  let code=store("voidcable.tvcode")||"";if(!/^\d{5}$/.test(code)){code=String(10000+Math.floor(Math.random()*90000));store("voidcable.tvcode",code)}
  rmt.code=code;hostRemote();
  $("tvHost").textContent=location.host;$("tvCode").textContent=code;$("fsCode").textContent="Phone code "+code;$("fsCode").hidden=false;$("sound").textContent="Press OK for sound";
  $("tvCard").hidden=false;$("tvStart").focus();
  loadQR().then(()=>{$("tvQR").innerHTML="";const n=Math.round(Math.min(innerWidth*.2,innerHeight*.36));new QRCode($("tvQR"),{text:location.origin+"/#remote-"+code,width:n,height:n,colorDark:"#17161b",colorLight:"#ffffff"})}).catch(()=>{$("tvQR").hidden=true});
  $("tvStart").onclick=e=>{e.stopPropagation();$("tvCard").hidden=true;setSound(true);pokeFsBar()};
  addEventListener("mousemove",pokeFsBar,{passive:true});
  /* a TV remote is four arrows and OK: up and down change the channel, left and right walk the buttons */
  addEventListener("keydown",e=>{
    if(!$("tvCard").hidden)return;pokeFsBar();
    if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
    const b=[...document.querySelectorAll("#fsbar .btn")], k=b.indexOf(document.activeElement);e.preventDefault();b[k<0?0:(k+(e.key==="ArrowRight"?1:-1)+b.length)%b.length].focus();
  });
}
function tvPaired(){
  if(!onTV||$("tvCard").hidden)return;
  $("tvCard").hidden=true;toast("Phone connected.");if(!soundOn)setSound(true);
  setTimeout(()=>{if(!soundOn)$("sound").focus()},600);
}
