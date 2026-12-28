/* ================= static ================= */
const sctx=snow.getContext("2d"), simg=sctx.createImageData(160,120);
let snowOn=true;
(function drawSnow(){
  if(snowOn&&!document.hidden){const d=simg.data;for(let p=0;p<d.length;p+=4){const v=Math.random()*255|0;d[p]=d[p+1]=d[p+2]=v;d[p+3]=255}sctx.putImageData(simg,0,0)}
  requestAnimationFrame(drawSnow);
})();
function setSnow(on){snowOn=on;snow.hidden=!on;if(!on)ghostHide()} // a clear picture always clears the tuning ghost too
/* While a channel is loading, show a "ONE MOMENT PLEASE" card instead of a bare message. Hard failures stay as plain text over static. */
const WAIT_MAP={"ADJUSTING THE ANTENNA…":"TUNING","TUNING IN…":"TUNING","BUFFERING…":"BUFFERING","RE-TUNING…":"RE-TUNING","WEAK SIGNAL · STILL TRYING…":"WEAK SIGNAL · STILL TRYING"};
const waitState={since:0,base:""};
function showMsg(t){
  if(WAIT_MAP[t]){msg.hidden=true;if(t==="BUFFERING…"&&!segPlayed)t="TUNING IN…";if($("wait").hidden||waitState.base!==WAIT_MAP[t]){if($("wait").hidden)waitState.since=Date.now();waitState.base=WAIT_MAP[t]}
    waitTick();$("wait").hidden=false;return}
  $("wait").hidden=true;msg.hidden=false;msg.textContent=t;
}
function hideMsg(){msg.hidden=true;$("wait").hidden=true}
function waitTick(){
  if($("wait").hidden&&waitState.since&&!waitState.base)return;
  const long=Date.now()-waitState.since>8000, big=typeof now!=="undefined"&&now&&now.seg&&now.seg.mbps>2.5;
  $("waitStatus").textContent=long&&waitState.base==="TUNING"?(big?"BIG TAPE · STILL TUNING":"STILL TUNING"):waitState.base;
  $("retune").hidden=!long||typeof mode==="undefined"||mode!=="video";
}
setInterval(()=>{if(!$("wait").hidden)waitTick()},1000);

/* ================= tuning ================= */
let lastCh=-1, tunedOnce=false;
let cur=0, token=0, mode=null, sched=null, now=null, soundOn=false, pausedAt=0, osdTimer, ytTitles={}, descBase="", primeKey=null;
function showOSD(){osd.style.opacity=1;clearTimeout(osdTimer);osdTimer=setTimeout(()=>osd.style.opacity=0,4000)}
function setNow({title, sub="", link, via, remain=""}){
  $("title").textContent=title;
  $("sub").textContent=sub;
  $("remain").textContent=remain;
  if(link){$("src").href=link;$("src").textContent=via||"source";$("src").hidden=false}else $("src").hidden=true;
  const ch=CHANNELS[cur];
  setVFD(mode==="tape"?title:`${ch.name}  ·  ${title}`);
  updateMediaSession(title, mode==="tape"?"Your VCR":`CH ${ch.num} · ${ch.name}`);
  if(rmt.code)pushRemoteState();
}
function stopAll(){
  mode=null;
  vid.pause();if(!cast.on&&!inPiP()){vid.removeAttribute("src");vid.load()}   // emptying the player would close the TV or the small window
  aud.pause();aud.removeAttribute("src");aud.load();
  $("ytbox").hidden=true;if(yt.player&&yt.player.stopVideo){try{yt.player.stopVideo()}catch(e){}}
  $("radioview").hidden=true;$("wxview").hidden=true;$("pvview").hidden=true;$("slate").hidden=true;pvStop();
  clearInterval(wx.timer);
}
function contextButtons(type){
  $("nextStation").hidden=type!=="radio";
  $("wxLoc").hidden=type!=="weather";
  const tv=type==="archive"||type==="nasa"||type==="prime";
  $("nextPanel").hidden=!tv;
  $("barwrap").hidden=!tv&&type!=="tape";$("recBtn").disabled=!(type==="archive"||type==="nasa"||type==="prime");
}
async function tune(idx,opt={}){
  if(!opt.scan)stopScan();
  if(sleepState.off){sleepState.off=false;$("sleepCover").hidden=true}
  const was=cur;
  cur=(idx+CHANNELS.length)%CHANNELS.length;
  if(tunedOnce&&was!==cur)lastCh=was;tunedOnce=true;
  tapeLeave();
  const ch=CHANNELS[cur], tk=++token;
  store("voidcable.ch",ch.id);
  try{history.replaceState(null,"","#"+ch.id)}catch(e){}
  osd.innerHTML=esc(ch.num)+"<small>"+esc(ch.name)+"</small>";showOSD();
  $("chname").textContent=ch.year?`${ch.year}, all day`:`Channel ${ch.num}, ${ch.name}`;
  setLED(ch.num);
  $("chicon").innerHTML=logoImg(ch);sfxZap();
  descBase=ch.blurb||"";$("desc").textContent=descBase;
  stopAll();setSnow(true);$("wait").hidden=true;ghostShow(ch);showMsg("ADJUSTING THE ANTENNA…");
  roomFor(ch);stripClear();
  if(chatOn&&chatShown())chatOpen();
  if(inPiP()&&!/^(archive|nasa|prime)$/.test(ch.type)){pipClose();vid.removeAttribute("src");vid.load()}   // nothing to show in the small window
  setNow({title:"Tuning…"});contextButtons(ch.type);renderGuide();renderViewers();heartbeat();
  try{
    if(ch.type==="archive"||ch.type==="nasa"){
      const s=await getSchedule(ch);guideSched[ch.id]=s;if(tk!==token)return;
      sched=s;mode="video";playCurrent(tk);
    }else if(ch.type==="prime"){
      const b=primeBlock(), target=primeTarget(b);
      primeKey=b.key;descBase=`${b.label}. ${target.blurb||""}`;$("desc").textContent=descBase;
      const s=await getSchedule(target);guideSched[ch.id]=s;if(tk!==token)return;
      sched=s;mode="video";playCurrent(tk);
    }else if(ch.type==="youtube") await ytTune(ch,tk);
    else if(ch.type==="radio") await radioTune(ch,tk);
    else if(ch.type==="weather") await wxTune(ch,tk);
    else if(ch.type==="guide") await pvTune(ch,tk);
  }catch(e){
    if(tk!==token)return;
    markDead(ch.id);
    ghostHide();setSnow(true);showMsg("NO SIGNAL");
    if(opt.dir||opt.scan)setTimeout(()=>{if(tk===token)chStep(opt.dir||1,opt.scan)},1200);   // surfing: don't stop on a dead channel
    setNow({title:"No signal on this channel right now", sub:"The source didn't answer. Try another channel or come back in a bit."});
  }
  if(tk===token)renderGuide();
}

/* ---- video channels (archive.org + NASA) ---- */
/* Tune in at the live point; after that, each clip plays to its real end before the next starts. */
function playCurrent(tk){
  if(rewinding)rwOff();
  let w=whereNow(sched);
  /* A tape that won't play keeps its slot. Something else from the channel fills in (the same pick for everyone), then the
     schedule carries on. Taking it out of the list instead would shift this viewer away from everybody else. */
  if(w.seg.bad&&w.seg.dur<=180)return playIndex(tk,(w.i+1)%sched.segs.length,0);
  if(w.seg.bad){const f=fillerFor(w);if(f)return playIndex(tk,f.i,f.offset,{i:w.i,end:Date.now()+(w.seg.dur-w.offset)*1000})}
  playIndex(tk,w.i,w.offset);
}
function fillerFor(w){
  const n=sched.segs.length, from=seedOf(w.seg.src)%n;
  for(let k=0;k<n;k++){const i=(from+k)%n, s=sched.segs[i];if(i!==w.i&&!s.bad&&!s.isBreak&&s.dur>120)return {i,offset:w.offset%Math.max(60,s.dur-30)}}
  return null;
}
/* Point the player straight at the right spot in the file (#t=) so it doesn't load from the start and then seek. */
function setSrc(seg,at,useDirect){
  const base=useDirect&&seg.direct?seg.direct:seg.src, t=(seg.start||0)+at;
  now.direct=base===seg.direct;now.target=t;
  vid.src=base;
  vid.onloadedmetadata=()=>{if(now.seg!==seg)return;if(Math.abs(vid.currentTime-t)>2){try{vid.currentTime=t}catch(e){}}safePlay(vid)};
  safePlay(vid);
}
/* iPhones sometimes ignore an early seek and start the tape from 0; fix that once it can play */
vid.addEventListener("canplay",()=>{if(mode==="video"&&now&&!segPlayed&&now.target>1&&vid.currentTime<now.target-5){try{vid.currentTime=now.target}catch(e){}}});
/* Tiny playback log (channel, tape, how long it took to start, what went wrong). No personal info. */
function diag(result,extra={}){
  try{
    if(!now||!now.seg||location.protocol==="file:")return;
    const s=now.seg, c=navigator.connection||{};
    const body=JSON.stringify({ch:CHANNELS[cur].id,tape:(s.link||"").split("/").pop()||s.src.split("/")[4]||"",brk:!!s.isBreak,
      mbps:Math.round((s.mbps||0)*10)/10,at:Math.round(now.target||0),ms:Date.now()-now.t0,result,net:c.effectiveType||"",
      dev:/iPhone|iPad/.test(navigator.userAgent)?"ios":/Android/.test(navigator.userAgent)?"android":"desktop",...extra});
    navigator.sendBeacon?navigator.sendBeacon("/api/diag",new Blob([body],{type:"application/json"})):fetch("/api/diag",{method:"POST",body,keepalive:true}).catch(()=>{});
  }catch(e){}
}
function advance(){
  if(mode==="tape")return tapeAdvance();
  if(mode!=="video"||!sched||!now)return;if(rewinding)return rwLive();
  const nx=(now.i+1)%sched.segs.length;
  if(now.slot||sched.segs[nx].bad)return playCurrent(token);
  playIndex(token,nx,0)}
function localElapsed(){return now?Math.max(0,vid.currentTime-(now.seg.start||0)):0}
function driftSec(){
  if(!sched||!now||now.slot)return 0;
  const loop=sched.total, wall=((Date.now()-EPOCH)/1000)%loop, mine=((sched.starts[now.i]||0)+localElapsed())%loop;
  let d=mine-wall;if(d>loop/2)d-=loop;if(d<-loop/2)d+=loop;return d;
}
function playIndex(tk,i,offset,slot=null){
  clearInterval(holdTimer);holding=false;segPlayed=false;stalls=[];lastAdv=Date.now();lastT=-1;stuckTries=0;userPaused=false;
  now={i,offset,seg:sched.segs[i],t0:Date.now(),slot};const s=now.seg;
  const nextShow=sched.segs.slice(now.i+1).concat(sched.segs).find(x=>!x.isBreak);
  setNow({title:s.isBreak?"Commercial Break":s.title, sub:s.isBreak?(nextShow?`Up next: ${nextShow.first||nextShow.title}`:""):(s.year?String(s.year):""),
    link:s.link, via:s.tape&&!s.isBreak&&s.tape!==s.title?`From the tape "${s.tape}" on archive.org`:s.via, remain:fmtLeft(s.dur-now.offset)});
  $("desc").textContent=s.isBreak?"We'll be right back after these messages.":(s.notes||descBase);
  renderNext();stripRender();
  vid.muted=!soundOn;
  if(!segPlayed&&!snow.hidden)showMsg("TUNING IN…");
  setSrc(s,offset,true);
}
function inPiP(){return document.pictureInPictureElement===vid||vid.webkitPresentationMode==="picture-in-picture"}
function resyncVideo(){
  if(mode!=="video"||!sched||!now)return;
  if(rewinding){if(vid.paused)safePlay(vid);return}   // rewinding: stay off the live feed
  if(!segPlayed){if(vid.paused)safePlay(vid);return}   // still loading: restarting would only throw away the progress
  if(Math.abs(driftSec())>(now.seg.mbps>2.5?120:30))return playCurrent(token);
  if(vid.paused)safePlay(vid);
}
vid.addEventListener("playing",()=>{if(mode==="video"||mode==="tape"){setSnow(false);hideMsg();ghostHide()}});
/* Smooth playback. Normal tune-ins and single hiccups use the browser's own buffering.
   Only when a show stalls twice within 45 seconds (choppy) do we pause briefly to build a cushion.
   If this browser stops loading while paused (common on iPhone), we never do that again this visit. */
let holding=false, holdTimer=null, holdWorks=true, segPlayed=false, stalls=[];
function bufferedAhead(){const t=vid.currentTime,b=vid.buffered;for(let i=0;i<b.length;i++){if(b.start(i)<=t+0.5&&b.end(i)>t)return b.end(i)-t}return 0}
vid.addEventListener("playing",()=>{
  if(mode==="video"&&now&&!segPlayed){diag("ok");dropRun=0;const seg=now.seg;
    /* playing with sound but no picture means the phone can't decode this tape's video: log it and skip it */
    setTimeout(()=>{if(mode==="video"&&now.seg===seg&&!vid.paused&&vid.readyState>=2&&!vid.videoWidth){diag("no-picture");dropSeg(seg)}},4000)}
  segPlayed=true});
vid.addEventListener("waiting",()=>{
  if(mode!=="video")return;
  showMsg("BUFFERING…");
  if(holding||!holdWorks||!segPlayed)return;
  const nowT=Date.now();stalls=stalls.filter(x=>nowT-x<45000);stalls.push(nowT);
  if(stalls.length<2)return;
  holding=true;vid.pause();
  const tk=token,start=nowT,target=(now&&now.seg&&now.seg.mbps>2.5)?15:8;
  let lastAhead=bufferedAhead(),lastGrow=nowT;
  clearInterval(holdTimer);
  holdTimer=setInterval(()=>{
    if(tk!==token||mode!=="video"){clearInterval(holdTimer);holding=false;return}
    const ahead=bufferedAhead();
    if(ahead>lastAhead+0.2){lastAhead=ahead;lastGrow=Date.now()}
    const stuck=Date.now()-lastGrow>2500;
    if(ahead>=target||stuck||Date.now()-start>15000){
      if(stuck)holdWorks=false;
      stalls=[];clearInterval(holdTimer);holding=false;hideMsg();safePlay(vid);
    }
  },300);
});
vid.addEventListener("ended",()=>{if(mode==="video"||mode==="tape")advance()});
/* archive.org links bounce to a storage server first; look that up early so the next clip starts faster */
const warmed=new Set();
vid.addEventListener("timeupdate",()=>{
  if(mode!=="video"||!now||!sched)return;
  const left=(now.seg.start||0)+now.seg.dur-vid.currentTime;
  if(left>25)return;
  for(let k=1;k<=3;k++){
    const nx=sched.segs[(now.i+k)%sched.segs.length];
    if(!nx||nx.direct||warmed.has(nx.src))continue;
    warmed.add(nx.src);
    fetch(nx.src,{headers:{Range:"bytes=0-1"}}).then(r=>{if(r.ok&&r.url&&r.url!==nx.src&&/^https:/.test(r.url))nx.direct=r.url}).catch(()=>{});
    if(!nx.isBreak)break;
  }
});
/* a segment that's only part of a file ends at its own mark */
vid.addEventListener("timeupdate",()=>{if(mode==="video"&&now&&!holding&&vid.currentTime>=(now.seg.start||0)+now.seg.dur+0.25)advance()});
/* a tape that won't load is skipped for this visit, and the channel moves on */
let dropRun=0;   // tapes skipped in a row without anything playing
function dropSeg(bad){
  setSnow(true);
  /* if several tapes in a row won't start, the problem is the connection, not the tapes: keep trying instead of skipping everything */
  if(++dropRun>3){showMsg("WEAK SIGNAL · STILL TRYING…");const seg=now.seg;stuckTries=0;lastAdv=Date.now();now.t0=Date.now();setSrc(seg,segPlayed?localElapsed():now.offset,false);return}
  showMsg("TUNING IN…");
  if(bad&&sched&&sched.segs.length>1){
    bad.bad=true;const tk=token;setTimeout(()=>{if(tk===token)playCurrent(tk)},500);
  }
}
vid.addEventListener("error",()=>{
  if(mode==="tape"&&vid.getAttribute("src"))return tapeError();
  if(mode!=="video"||!vid.getAttribute("src"))return;
  const code=vid.error?vid.error.code:0;
  if(now&&now.seg&&now.direct){
    const seg=now.seg;delete seg.direct;diag("direct-failed",{code});setSrc(seg,segPlayed?localElapsed():now.offset,false);return;
  }
  diag("error",{code});
  dropSeg(now&&now.seg);
});
/* Watchdog. A tape that hasn't started after 10 seconds gets one fresh try, and is skipped at 20.
   A tape that was playing and froze gets 20 seconds, one fresh try, then is skipped. */
let lastT=-1, lastAdv=Date.now(), stuckTries=0, userPaused=false;
vid.addEventListener("timeupdate",()=>{if(Math.abs(vid.currentTime-lastT)>0.05){lastT=vid.currentTime;lastAdv=Date.now();stuckTries=0}});
setInterval(()=>{
  if(mode!=="video"||!now||!sched||holding||userPaused||(document.hidden&&!inPiP())||(inPiP()&&vid.paused&&segPlayed))return;   // paused from the small window is a choice, not a stall
  if(Date.now()-lastAdv<(segPlayed?20000:now.seg.mbps*now.seg.dur>3e4?24000:10000))return;   // a tape over about 4 GB needs longer just to open
  lastAdv=Date.now();const seg=now.seg;
  if(stuckTries<1){
    stuckTries++;showMsg("RE-TUNING…");diag(segPlayed?"froze":"slow-start",{rs:vid.readyState,ns:vid.networkState,buf:Math.round(bufferedAhead())});
    delete seg.direct;setSrc(seg,segPlayed?localElapsed():now.offset,false);
    return;
  }
  stuckTries=0;diag("skipped",{rs:vid.readyState,ns:vid.networkState});dropSeg(seg);
},3000);
/* live TV never sits paused on the page: resume and jump back to "now" */
vid.addEventListener("pause",()=>{
  if(mode!=="video"||!vid.getAttribute("src")||holding)return;
  pausedAt=Date.now();
  if(!document.hidden&&!inPiP())setTimeout(()=>{if(mode==="video"&&vid.paused&&!document.hidden&&!inPiP())resyncVideo()},500);
});
vid.addEventListener("play",()=>{if(mode==="video"&&!holding&&pausedAt&&Date.now()-pausedAt>3000){pausedAt=0;setTimeout(resyncVideo,200)}});
vid.addEventListener("webkitendfullscreen",()=>setTimeout(resyncVideo,300));
vid.addEventListener("leavepictureinpicture",()=>setTimeout(resyncVideo,300));
vid.addEventListener("webkitpresentationmodechanged",()=>{if(vid.webkitPresentationMode==="inline")setTimeout(resyncVideo,300)});

/* ---- YouTube channels: synced time slots ---- */
const yt={player:null, ready:null, ids:{}, ch:null, slotK:-1, filler:0, cur:null};
function loadYT(){
  if(yt.ready)return yt.ready;
  yt.ready=new Promise((res,rej)=>{
    window.onYouTubeIframeAPIReady=res;
    const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";
    s.onerror=()=>{yt.ready=null;rej(new Error("YouTube didn't load"))};
    document.head.appendChild(s);
  });
  return yt.ready;
}
function ytMake(){
  return new Promise(res=>{
    yt.player=new YT.Player("ytmount",{width:"100%",height:"100%",
      playerVars:{playsinline:1,mute:1,autoplay:1,controls:0,rel:0,modestbranding:1,iv_load_policy:3,fs:0,disablekb:1},
      events:{onReady:()=>res(),onStateChange:ytState,onError:()=>{if(mode==="youtube")ytFiller()}}});
  });
}
async function ytTune(ch,tk){
  await loadYT();if(tk!==token)return;
  $("ytbox").hidden=false;
  if(!yt.player)await ytMake();
  if(tk!==token)return;
  mode="youtube";yt.ch=ch;
  if(ch.series){await ytPlaySlot();return}
  if(!yt.ids[ch.id])yt.ids[ch.id]=shuffleSeeded((await ytList(ch.playlist)).slice(),seedOf(ch.id));
  if(tk!==token)return;
  ytPlaySlot();
}
/* the videos in a playlist, in order */
async function ytList(list){
  if(yt.ids[list])return yt.ids[list];
  let was=null;try{was=(yt.player.getPlaylist()||[])[0]}catch(e){}
  yt.player.cuePlaylist({listType:"playlist",list});
  const ids=await waitFor(()=>{try{const p=yt.player.getPlaylist();return p&&p.length&&p[0]!==was?p:null}catch(e){return null}},12000);
  if(!ids)throw new Error("playlist empty");
  return yt.ids[list]=ids.slice();
}
/* which slot is on, and for channels that run whole series in order, which episode that is */
function ytSlot(ch,t=Date.now()){
  const s=(t-EPOCH)/1000, k=Math.floor(s/ch.slot), at=s-k*ch.slot;
  if(!ch.series)return {k,at};
  const total=ch.series.reduce((a,x)=>a+x.n,0);let e=((k%total)+total)%total;
  for(const x of ch.series){if(e<x.n)return {k,at,list:x.list,idx:e,title:x.name.replace(/, season \d+$/,""),ep:(x.name.match(/, (season \d+)$/)||["",""])[1].replace(/^s/,"S").concat(/, season/.test(x.name)?", episode ":"Episode ")+(x.from+e)};e-=x.n}
}
async function ytPlaySlot(){
  const ch=yt.ch, s=ytSlot(ch), tk=token;
  yt.slotK=s.k;yt.filler=0;yt.retried=false;clearTimeout(yt.stall);$("slate").hidden=true;
  if(ch.series){
    setNow({title:s.title, sub:s.ep});
    let ids;try{ids=await ytList(s.list)}catch(e){if(tk===token)ytSlate();return}
    if(tk!==token||yt.slotK!==s.k)return;
    yt.cur=ids[s.idx%ids.length];
    yt.player.loadVideoById({videoId:yt.cur,startSeconds:Math.floor(ytSlot(ch).at)});
  }else{
    const ids=yt.ids[ch.id];if(!ids)return;
    yt.cur=ids[s.k%ids.length];
    yt.player.loadVideoById({videoId:yt.cur,startSeconds:Math.floor(s.at)});
  }
  ytSound();
}
/* between episodes: a card with the next one and a countdown */
function ytSlate(){
  const ch=yt.ch, end=EPOCH+(ytSlot(ch).k+1)*ch.slot*1000, nx=ytSlot(ch,end+1000);
  try{yt.player.stopVideo()}catch(e){}
  setSnow(false);hideMsg();ghostHide();
  slateShow({ch,small:"Next episode",big:nx.title,end});
  setNow({title:nx.title, sub:`${nx.ep}. Starts at ${fmtClock(new Date(end))}`});
}
function ytFiller(){
  if(yt.ch.series)return ytSlate();
  const ids=yt.ids[yt.ch.id];
  if(++yt.filler>ids.length){showMsg("NO SIGNAL");return}
  yt.cur=ids[(yt.slotK+yt.filler)%ids.length];
  yt.player.loadVideoById({videoId:yt.cur,startSeconds:0});ytSound();
}
function ytSound(){try{if(soundOn){yt.player.unMute();yt.player.setVolume(100)}else yt.player.mute()}catch(e){}}
/* YouTube sometimes loads a video and never starts it: ask again once, then say so */
function ytStalled(){
  if(mode!=="youtube")return;
  if(yt.retried){showMsg("YOUTUBE IS SLOW TODAY");return}
  yt.retried=true;const ch=yt.ch;
  try{yt.player.loadVideoById({videoId:yt.cur,startSeconds:yt.filler?0:Math.floor(ytSlot(ch).at)});ytSound()}catch(e){}
}
function ytState(e){
  if(mode!=="youtube")return;
  if(e.data===1){
    setSnow(false);hideMsg();ghostHide();
    const d=yt.player.getVideoData()||{}, next=new Date(EPOCH+(yt.slotK+1)*yt.ch.slot*1000);
    if(yt.ch.series){
      const s=ytSlot(yt.ch), real=String(d.title||"").replace(/\s*[|(\[].*$/,"").trim();
      setNow({title:s.title, sub:[s.ep,real,`Next episode at ${fmtClock(next)}`].filter(Boolean).join(". "), link:"https://www.youtube.com/watch?v="+yt.cur, via:"Official upload on YouTube"});
      renderGuide();return;
    }
    const title=d.title||"Adult Swim";ytTitles[yt.ch.id]=title;
    setNow({title, sub:yt.filler?`Filler until the next program at ${fmtClock(next)}`:`Next program at ${fmtClock(next)}`, link:"https://www.youtube.com/watch?v="+yt.cur, via:"via YouTube"});
    renderGuide();
  }
  clearTimeout(yt.stall);
  if(e.data===3){showMsg("TRACKING…");yt.stall=setTimeout(ytStalled,15000)}
  if(e.data===0)ytFiller();
}

/* ---- radio channels (Radio Browser) ---- */
const radio={servers:null, server:null, lists:{}, list:null, idx:0, fails:0, ch:null};
async function rbServers(){
  if(radio.servers)return radio.servers;
  let names=[];
  try{const r=await getJSON("https://all.api.radio-browser.info/json/servers",6000);names=r.map(s=>s.name).filter(Boolean)}catch(e){}
  if(!names.length)names=["de1.api.radio-browser.info","nl1.api.radio-browser.info","at1.api.radio-browser.info","de2.api.radio-browser.info","fi1.api.radio-browser.info"];
  names=[...new Set(names)].sort(()=>Math.random()-.5);
  return radio.servers=names.map(n=>"https://"+n);
}
async function rbGet(path){
  for(const s of await rbServers()){try{const j=await getJSON(s+path,8000);radio.server=s;return j}catch(e){}}
  throw new Error("Radio Browser didn't answer");
}
async function radioTune(ch,tk){
  if(!radio.lists[ch.id]){
    const base=`/json/stations/search?tag=${encodeURIComponent(ch.tag)}&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=60`;
    let j=await rbGet(base+"&language=english");
    if(!j.length)j=await rbGet(base);
    const hls=!!aud.canPlayType("application/vnd.apple.mpegurl");
    const ok=j.filter(s=>/^https:/i.test(s.url_resolved||"")&&(hls||!(/\.m3u8/i.test(s.url_resolved)||s.hls===1)));
    if(!ok.length)throw new Error("no stations");
    radio.lists[ch.id]=ok.slice(0,25);
  }
  if(tk!==token)return;
  mode="radio";radio.ch=ch;radio.list=radio.lists[ch.id];radio.fails=0;
  const top=Math.min(10,radio.list.length);
  radio.idx=Math.floor((Date.now()-EPOCH)/1800000)%top; // same station for everyone, rotates every 30 min
  radioPlay();
}
function radioPlay(){
  const s=radio.list[radio.idx], ch=radio.ch;
  $("radioview").hidden=false;
  $("rvFreq").textContent=ch.num;$("rvName").textContent=(s.name||"Live radio").trim();
  $("rvWhere").textContent=["Live",s.country,s.codec&&s.bitrate?`${s.codec} ${s.bitrate}k`:s.codec].filter(Boolean).join(" · ");
  const logo=$("rvLogo");logo.hidden=true;
  if(/^https:/i.test(s.favicon||"")){logo.onload=()=>logo.hidden=false;logo.onerror=()=>logo.hidden=true;logo.src=s.favicon}
  setNow({title:(s.name||"Live radio").trim(), sub:[s.country,(s.tags||"").split(",").slice(0,3).join(", ")].filter(Boolean).join(" · "),
    link:s.homepage&&/^https?:/.test(s.homepage)?s.homepage:"https://www.radio-browser.info", via:"via Radio Browser"});
  aud.muted=!soundOn;aud.src=s.url_resolved;safePlay(aud);
  if(radio.server&&s.stationuuid)fetch(radio.server+"/json/url/"+s.stationuuid).catch(()=>{});
}
function nextStation(){if(mode!=="radio")return;radio.idx=(radio.idx+1)%radio.list.length;setSnow(true);showMsg("SEARCHING…");radioPlay()}

/* ---- Weather on the 8s (Open-Meteo + jazz) ---- */
const wx={loc:null, data:null, fetched:0, page:0, step:0, city:0, timer:null, cache:{}, tracks:[], track:0, musicFails:0};
const WMO={0:["Clear","☀️","🌙"],1:["Mostly Clear","🌤️","🌙"],2:["Partly Cloudy","⛅","☁️"],3:["Cloudy","☁️","☁️"],45:["Fog","🌫️"],48:["Freezing Fog","🌫️"],
  51:["Light Drizzle","🌦️"],53:["Drizzle","🌦️"],55:["Heavy Drizzle","🌧️"],56:["Freezing Drizzle","🌧️"],57:["Freezing Drizzle","🌧️"],
  61:["Light Rain","🌦️"],63:["Rain","🌧️"],65:["Heavy Rain","🌧️"],66:["Freezing Rain","🌧️"],67:["Freezing Rain","🌧️"],
  71:["Light Snow","🌨️"],73:["Snow","🌨️"],75:["Heavy Snow","❄️"],77:["Snow Grains","🌨️"],80:["Showers","🌦️"],81:["Showers","🌧️"],82:["Heavy Showers","⛈️"],
  85:["Snow Showers","🌨️"],86:["Snow Showers","❄️"],95:["Thunderstorms","⛈️"],96:["T-Storms, Hail","⛈️"],99:["T-Storms, Hail","⛈️"]};
function wmo(code,day=1){const w=WMO[code]||["Unknown","🌡️"];return [w[0], !day&&w[2]?w[2]:w[1]]}
const compass=d=>["N","NE","E","SE","S","SW","W","NW"][Math.round(((d%360)+360)%360/45)%8];
const hhmm=iso=>{const [h,m]=String(iso).slice(11,16).split(":").map(Number);if(isNaN(h))return"--";return `${(h%12)||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`};
const dayName=iso=>new Date(iso+"T12:00:00").toLocaleDateString([], {weekday:"short"}).toUpperCase();
function wxLoad(){try{const s=JSON.parse(store("voidcable.wxloc"));if(s&&isFinite(s.lat)&&s.name)return s}catch(e){}return null}
const wxHere=()=>wx.loc||WX_CITIES[wx.city%WX_CITIES.length];
async function wxGet(L){
  const k=L.lat.toFixed(2)+","+L.lon.toFixed(2), c=wx.cache[k];
  if(c&&Date.now()-c.at<600000)return c.data;
  const data=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lon}`+
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl`+
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset`+
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=6`);
  wx.cache[k]={data,at:Date.now()};return data;
}
async function wxFetch(){wx.data=await wxGet(wxHere());wx.fetched=Date.now()}
/* tour: each city gets Current Conditions, then the Extended Forecast. A saved city cycles all four pages. */
async function wxStep(){
  if(wx.loc){wx.page=(wx.page+1)%4;if(Date.now()-wx.fetched>600000){try{await wxFetch()}catch(e){}}wxRender();return}
  wx.step++;
  if(wx.step%2===0){
    const next=(wx.city+1)%WX_CITIES.length;
    try{wx.data=await wxGet(WX_CITIES[next]);wx.city=next;wx.fetched=Date.now()}catch(e){}
    wx.page=0;
  }else wx.page=2;
  wxRender();
  wxGet(WX_CITIES[(wx.city+1)%WX_CITIES.length]).catch(()=>{});
}
async function wxTune(ch,tk){
  wx.loc=wxLoad();
  if(!wx.loc)wx.city=Math.floor((Date.now()-EPOCH)/18000)%WX_CITIES.length; // same city for everyone at the same moment
  await wxFetch();if(tk!==token)return;
  mode="weather";$("wxview").hidden=false;setSnow(false);hideMsg();
  wx.page=0;wx.step=0;wxRender();
  clearInterval(wx.timer);
  wx.timer=setInterval(()=>{if(mode==="weather")wxStep()},9000);
  wxNowLine();
  wxMusic(ch,tk);
}
function wxNowLine(){
  if(wx.loc)setNow({title:`Local forecast for ${wx.loc.name}`, sub:"Smooth jazz all day. Local on the 8s at :08, :18, :28 and so on.", link:"https://open-meteo.com", via:"Weather data by Open-Meteo.com"});
  else setNow({title:"Weather Across America", sub:"Big-city forecasts and smooth jazz. Tap Set my city for your own forecast.", link:"https://open-meteo.com", via:"Weather data by Open-Meteo.com"});
}
function wxRender(){
  const d=wx.data;if(!d)return;
  const c=d.current, D=d.daily;
  $("wxCity").textContent=wxHere().name;
  const titles=["Current Conditions",wx.loc?"Local Forecast":"Today",`Extended Forecast`,"Almanac"];
  let html="";
  if(wx.page===0){
    const [txt,ico]=wmo(c.weather_code,c.is_day);
    html=`<div class="wx-cc"><div class="wx-big"><span class="ico">${ico}</span><span class="temp">${Math.round(c.temperature_2m)}°</span><span class="cond">${txt}</span></div>
      <dl class="wx-dl"><dt>Feels Like</dt><dd>${Math.round(c.apparent_temperature)}°</dd><dt>Humidity</dt><dd>${Math.round(c.relative_humidity_2m)}%</dd>
      <dt>Wind</dt><dd>${compass(c.wind_direction_10m)} ${Math.round(c.wind_speed_10m)} mph</dd><dt>Pressure</dt><dd>${(c.pressure_msl*0.02953).toFixed(2)} in</dd></dl></div>`;
  }else if(wx.page===1){
    const t0=wmo(D.weather_code[0])[0], t1=wmo(D.weather_code[1])[0];
    html=`<div class="wx-text"><div><b>TODAY:</b> ${t0}. High ${Math.round(D.temperature_2m_max[0])}°F. Chance of precipitation ${D.precipitation_probability_max[0]??0}%.</div>
      <div><b>TONIGHT:</b> Low around ${Math.round(D.temperature_2m_min[1])}°F.</div>
      <div><b>${dayName(D.time[1])}:</b> ${t1}. High ${Math.round(D.temperature_2m_max[1])}°F. Chance of precipitation ${D.precipitation_probability_max[1]??0}%.</div></div>`;
  }else if(wx.page===2){
    html=`<div class="wx-days">`+[1,2,3,4,5].map(i=>{const [t,ic]=wmo(D.weather_code[i]);
      return `<div><span class="d">${dayName(D.time[i])}</span><span class="i">${ic}</span><span class="c">${t}</span><span class="t">${Math.round(D.temperature_2m_max[i])}° <span>${Math.round(D.temperature_2m_min[i])}°</span></span></div>`}).join("")+`</div>`;
  }else{
    html=`<dl class="wx-dl" style="font-size:4.4cqw"><dt>Sunrise today</dt><dd>${hhmm(D.sunrise[0])}</dd><dt>Sunset today</dt><dd>${hhmm(D.sunset[0])}</dd>
      <dt>Sunrise ${dayName(D.time[1])}</dt><dd>${hhmm(D.sunrise[1])}</dd><dt>Sunset ${dayName(D.time[1])}</dt><dd>${hhmm(D.sunset[1])}</dd></dl>`;
  }
  $("wxBody").innerHTML=html;
  wxTitle(titles[wx.page]);
}
function wxTitle(base){
  const eights=new Date().getMinutes()%10===8;
  const el=$("wxTitle");el.textContent=eights&&wx.loc?"Local on the 8s":(base||el.dataset.base||"Current Conditions");
  if(base)el.dataset.base=base;el.classList.toggle("eights",eights);
}
async function wxMusic(ch,tk){
  try{
    if(!wx.tracks.length){
      for(const q of ch.music){
        let docs=[];try{docs=await archiveSearch(q,100)}catch(e){}
        if(!docs.length)continue;
        const order=shuffleSeeded(docs.slice(),seedOf(new Date().toDateString()));
        for(const d of order.slice(0,4)){
          let m=null;try{m=await getJSON("https://archive.org/metadata/"+encodeURIComponent(d.identifier))}catch(e){}
          const files=(m&&m.files||[]).filter(f=>/\.mp3$/i.test(f.name)&&f.private!=="true");
          files.forEach(f=>wx.tracks.push({src:"https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+encPath(f.name),title:f.title||f.name.split("/").pop().replace(/\.mp3$/i,"")}));
          if(wx.tracks.length>=8)break;
        }
        if(wx.tracks.length)break;
      }
      shuffleSeeded(wx.tracks,seedOf("jazz"+new Date().toDateString()));
    }
    if(tk!==token||!wx.tracks.length){if(!wx.tracks.length)$("wxMusic").textContent="♪ music offline";return}
    wx.musicFails=0;wxPlayTrack();
  }catch(e){}
}
function wxPlayTrack(){
  const t=wx.tracks[wx.track%wx.tracks.length];
  $("wxMusic").textContent="♪ "+t.title.slice(0,40);
  aud.muted=!soundOn;aud.src=t.src;safePlay(aud);
}
async function setWxCity(loc){
  wx.loc=loc;
  if(loc)store("voidcable.wxloc",JSON.stringify(loc));else{try{localStorage.removeItem("voidcable.wxloc")}catch(e){}}
  $("cityModal").hidden=true;
  if(mode!=="weather")return;
  try{if(!loc)wx.city=Math.floor((Date.now()-EPOCH)/18000)%WX_CITIES.length;await wxFetch();wx.page=0;wx.step=0;wxRender();wxNowLine();
    toast(loc?`Forecast set to ${loc.name}. Saved only on this device.`:"Showing cities across America.")}
  catch(e){toast("Couldn't load that forecast. Try again in a minute.")}
}
function useMyLocation(){
  if(!navigator.geolocation){toast("This browser can't share your location. Search for your city instead.");return}
  toast("Finding your forecast…");
  navigator.geolocation.getCurrentPosition(p=>{
    // rounded to about a mile, and only sent to the weather service
    setWxCity({lat:+p.coords.latitude.toFixed(2), lon:+p.coords.longitude.toFixed(2), name:"My Location"});
  },()=>toast("Location is off. Search for your city instead."),{timeout:12000,maximumAge:600000});
}
function openCity(){
  $("cityRes").innerHTML="";$("cityQ").value="";
  $("cityTour").hidden=!wx.loc;
  $("cityModal").hidden=false;setTimeout(()=>{try{$("cityQ").focus()}catch(e){}},50);
}
let cityHits=[];
$("cityForm").addEventListener("submit",async e=>{
  e.preventDefault();const q=$("cityQ").value.trim();if(q.length<2){toast("Type at least 2 letters of a city.");return}
  $("cityRes").innerHTML="<p>Searching…</p>";
  try{
    const j=await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,8000);
    cityHits=(j.results||[]).map(r=>({lat:+(+r.latitude).toFixed(2),lon:+(+r.longitude).toFixed(2),
      name:r.country_code==="US"?`${r.name}, ${US_ST[r.admin1]||r.admin1||"US"}`:[r.name,r.admin1,r.country].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(", ")}));
    $("cityRes").innerHTML=cityHits.length?cityHits.map((c,i)=>`<button class="btn" type="button" data-c="${i}">${esc(c.name)}</button>`).join(""):"<p>No cities found. Check the spelling and try again.</p>";
  }catch(err){$("cityRes").innerHTML="<p>Couldn't search right now. Try again in a minute.</p>"}
});
$("cityRes").addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b)setWxCity(cityHits[+b.dataset.c])});
$("cityGeo").onclick=useMyLocation;
$("cityTour").onclick=()=>setWxCity(null);
$("cityClose").onclick=()=>{$("cityModal").hidden=true};

/* audio element shared by radio + weather */
aud.addEventListener("playing",()=>{if(mode==="radio"){setSnow(false);hideMsg()}});
aud.addEventListener("ended",()=>{if(mode==="weather"||mode==="guide"){wx.track++;wxPlayTrack()}});
aud.addEventListener("error",()=>{
  if(!aud.getAttribute("src"))return;
  if(mode==="radio"){if(++radio.fails>=radio.list.length){showMsg("NO SIGNAL");return}radio.idx=(radio.idx+1)%radio.list.length;radioPlay()}
  if((mode==="weather"||mode==="guide")&&wx.tracks.length&&++wx.musicFails<wx.tracks.length){wx.track++;wxPlayTrack()}
});

/* description: two lines, More to expand */
