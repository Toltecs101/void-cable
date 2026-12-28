/* ================= THE VCR =================
   The schedule is arithmetic, so a recording doesn't need the app open, or even the show to have happened yet: a tape is just
   a channel, a start and an end, worked out the moment you press REC. Nothing is copied. Tapes live on this device. */
const TAPE_COLORS=["#c9463c","#e2a23c","#3f8f6a","#3f6fae","#8a5aa8","#d8d2c2"];
const vcr={list:[],cur:null,i:0,paused:false};
try{vcr.list=JSON.parse(store("voidcable.tapes")||"[]").filter(t=>t&&t.segs)}catch(e){}
function vcrSave(){store("voidcable.tapes",JSON.stringify(vcr.list));if(view==="tapes")vcrRender();recLamp()}
function recLamp(){const t=Date.now();$("recBtn").classList.toggle("on",vcr.list.some(x=>x.t0<=t&&t<x.t1&&x.rec))}
setInterval(recLamp,15000);
async function cutTape(c,t0,t1){
  const def=c.type==="prime"?primeTarget(primeBlock(new Date(t0))):c, s=await getSchedule(def), w=whereNow(s,t0);let i=w.i, off=w.offset, left=(t1-t0)/1000;const segs=[];
  while(left>.5&&segs.length<90){const x=s.segs[i], l=Math.min(left,x.dur-off);if(l>.5)segs.push({...slim(x),n:undefined,t:x.isBreak?"Commercial break":x.title,b:x.isBreak?1:undefined,p:Math.round(off*10)/10,l:Math.round(l*10)/10});left-=l;off=0;i=(i+1)%s.segs.length}
  return segs;
}
async function record(c,t0,t1,title,quiet){
  if(vcr.list.length>=30){toast("The shelf is full at 30 tapes. Throw one out first.");return null}
  if(vcr.list.some(x=>x.ch===c.id&&Math.abs(x.t0-t0)<2000&&Math.abs(x.t1-t1)<2000)){toast("You already have that one on tape.");return null}
  let segs;try{segs=await cutTape(c,t0,t1)}catch(e){toast("Couldn't read that channel's schedule. Try again in a minute.");return null}
  const tape={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),ch:c.id,num:c.num,name:c.name,title,t0,t1,rec:1,col:TAPE_COLORS[vcr.list.length%TAPE_COLORS.length],segs};
  vcr.list.unshift(tape);vcrSave();
  if(!quiet){const n=Date.now();toast(t1<=n?"On the shelf.":t0<=n?`Recording until ${fmtClock(new Date(t1))}. You can close the app.`:`Set for ${dayWord(t0)}${fmtClock(new Date(t0))}. You can close the app.`)}
  return tape;
}
const dayWord=t=>{const d=new Date(t),n=new Date();if(d.toDateString()===n.toDateString())return "";n.setDate(n.getDate()+1);return d.toDateString()===n.toDateString()?"tomorrow ":d.toLocaleDateString([], {weekday:"long"})+" "};
const recordShow=(c,s0,e0,title)=>record(c,s0,e0,title);
$("recBtn").onclick=async()=>{
  const c=CHANNELS[cur];if(!isTape(c)||!sched){toast("This channel can't be recorded.");return}
  const def=c.type==="prime"?primeTarget(primeBlock()):c, w=whereNow(sched), tn=Date.now(), n=sched.segs.length;
  /* the show that's on, start to finish, even if you walked in late */
  let i=w.i, st=tn-w.offset*1000;while(sched.segs[i].isBreak){i=(i-1+n)%n;st-=sched.segs[i].dur*1000}
  const show=sched.segs[i], en=st+show.dur*1000;let j=(i+1)%n, s2=en;while(sched.segs[j].isBreak){s2+=sched.segs[j].dur*1000;j=(j+1)%n}
  const nx=sched.segs[j], tonight=new Date();tonight.setHours(23,0,0,0);if(tonight<tn)tonight.setDate(tonight.getDate()+1);
  sheetRows("Record",`Channel ${c.year||c.num}, ${c.name}. Once it's set you can close the app.`,[
    {label:show.title,sub:w.offset>300&&i===w.i?`This one, from the beginning. Ends ${fmtClock(new Date(en))}.`:`This one. Ends ${fmtClock(new Date(en))}.`,still:stillFor(show,Math.min(show.dur*.3,w.offset)),fn:()=>record(c,st,en,show.title)},
    {label:nx.title,sub:`Next, ${fmtClock(new Date(s2))} to ${fmtClock(new Date(s2+nx.dur*1000))}.`,fn:()=>record(c,s2,s2+nx.dur*1000,nx.title)},
    {label:"The next two hours",sub:"Whatever's on, with the breaks.",fn:()=>record(c,tn,tn+72e5,`Two hours of ${c.name}`)},
    {label:"Overnight",sub:`${dayWord(+tonight)||"Tonight "}11:00 PM to 5:00 AM, for the morning.`.replace(/^./,m=>m.toUpperCase()),fn:()=>record(c,+tonight,+tonight+6*36e5,`${c.name}, overnight`)}]);
};
function tapeState(t){const n=Date.now();if(n<t.t0)return {k:"set",s:`Records ${dayWord(t.t0)}at ${fmtClock(new Date(t.t0))}`};if(n<t.t1)return {k:"rec",s:`Recording, ends ${fmtClock(new Date(t.t1))}`};return {k:"ok",s:t.seen?"Watched":"Ready to play"}}
function vcrRender(){
  const n=vcr.list.length;
  $("shelf").innerHTML=n?vcr.list.map(t=>{const st=tapeState(t), d=new Date(t.t0);return `<button class="vhs ${st.k}" type="button" data-t="${t.id}" style="--c:${t.col}"><span class="spine"><i></i><b>${esc(t.title)}</b><em>${d.toLocaleDateString([], {month:"short",day:"numeric"})}, ${fmtClock(d)}</em></span><span class="stat"><span>${esc(st.s)}</span><span>${fmtHMS((t.t1-t.t0)/1000).replace(/:\d\d$/,"")} ${(t.t1-t.t0)>=36e5?"hours":"min"}, ${esc(t.name)}</span></span></button>`}).join("")
    :`<div class="empty"><p>No tapes yet.</p><p>Press Rec under the TV, or tap any show in the guide. Set it before bed and it'll be here in the morning, even with your phone off.</p><button class="btn" type="button" id="goGuide">Find something to record</button></div>`;
  const g=$("goGuide");if(g)g.onclick=()=>showView("guide");
}
$("shelf").addEventListener("click",e=>{
  const b=e.target.closest("[data-t]");if(!b)return;const t=vcr.list.find(x=>x.id===b.dataset.t), st=tapeState(t), rows=[];
  if(st.k!=="set")rows.push({label:st.k==="rec"?"Play what's on it so far":"Play",sub:t.segs.filter(s=>!s.b).map(s=>s.t).slice(0,3).join(", "),fn:()=>{showView("tv");tapePlay(t)}});
  rows.push({label:"Lend it to a friend",sub:"Sends a link that plays this exact tape.",fn:()=>tapeShare(t)},{label:"Write a new label",fn:()=>{sheetOpen("New label",`<form id="lbl" class="joinform"><input id="lblIn" maxlength="60" aria-label="Label" value="${esc(t.title)}"><button class="btn" type="submit">Save</button></form>`);$("lbl").onsubmit=ev=>{ev.preventDefault();t.title=$("lblIn").value.trim()||t.title;vcrSave();sheetClose()};$("lblIn").select()}},
    {label:st.k==="ok"?"Throw it out":"Cancel the recording",fn:()=>{vcr.list=vcr.list.filter(x=>x!==t);vcrSave();toast(st.k==="ok"?"Tape thrown out.":"Recording canceled.")}});
  sheetRows(t.title,`${t.name}. ${st.s}.`,rows);
});
async function tapeShare(t){
  const code=btoa(unescape(encodeURIComponent(JSON.stringify([t.ch,t.t0,t.t1,t.title])))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""), url=location.origin+"/#tape="+code, text=`I taped this for you: ${t.title}`;
  if(navigator.share){try{await navigator.share({title:"VOID CABLE",text,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(url);toast("Link copied.")}catch(e){toast(url)}
}
async function tapeFromLink(code){
  try{
    const [ch,t0,t1,title]=JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g,"+").replace(/_/g,"/"))))), c=CHANNELS[byId(ch)];
    if(!c||!(t1>t0)||t1-t0>12*36e5||t0>Date.now())throw 0;
    const t={id:"lent",ch:c.id,num:c.num,name:c.name,title:String(title).slice(0,80),t0:+t0,t1:+t1,col:TAPE_COLORS[1],segs:await cutTape(c,+t0,+t1),lent:1};
    sheetRows("Someone lent you a tape",t.title,[{label:"Play it",sub:`Off ${c.name}, ${new Date(t.t0).toLocaleDateString([], {month:"long",day:"numeric"})} at ${fmtClock(new Date(t.t0))}`,fn:()=>{setSound(true);tapePlay(t)}},{label:"Put it on my shelf",fn:async()=>{if(await record(c,t.t0,t.t1,t.title,true))toast("It's on your shelf.")}}]);
  }catch(e){toast("That tape link doesn't play. Ask for a new one.")}
}
/* ---- playback ---- */
const tapeLen=t=>t.segs.reduce((a,s)=>a+s.l,0), tapeHave=t=>Math.min(tapeLen(t),(Date.now()-t.t0)/1000);
function tapePlay(t,at=0){
  token++;stopScan();if(rewinding)rwOff();stopAll();setSnow(true);stripClear();
  sched=null;now=null;mode="tape";vcr.cur=t;vcr.paused=false;document.body.classList.add("taping");contextButtons("tape");rwUI();rwRender();
  if(sleepState.off){sleepState.off=false;$("sleepCover").hidden=true}
  $("chname").textContent=`Your tape, ${t.name}`;setLED("AU");osd.innerHTML="PLAY ▶<small>SP</small>";showOSD();
  if(!t.lent){t.seen=1;vcrSave()}
  tapeSeek(at);
}
function tapePos(){const t=vcr.cur;let p=0;for(let k=0;k<vcr.i;k++)p+=t.segs[k].l;return p+Math.max(0,vid.currentTime-t.segs[vcr.i].p)}
function tapeSeek(at){
  const t=vcr.cur;if(!t)return;at=Math.max(0,Math.min(at,tapeHave(t)-1));let i=0;while(i<t.segs.length-1&&at>=t.segs[i].l){at-=t.segs[i].l;i++}
  const s=t.segs[i], x=fat({...s}), to=s.p+at;
  if(vcr.i===i&&vid.getAttribute("src")&&vid.readyState>0&&vid.dataset.tape===t.id+i){vid.currentTime=to}
  else{vcr.i=i;vid.dataset.tape=t.id+i;vid.muted=!soundOn;vid.src=x.src;vid.onloadedmetadata=()=>{if(mode!=="tape")return;if(Math.abs(vid.currentTime-to)>1)vid.currentTime=to;if(!vcr.paused)safePlay(vid)}}
  if(!vcr.paused)safePlay(vid);
  setNow({title:s.b?"Commercial break":s.t,sub:t.title===s.t?"":`On "${t.title}"`,link:x.link,via:x.via});$("desc").textContent="";tapeTick();
}
function tapeAdvance(){const t=vcr.cur;if(!t)return;let p=0;for(let k=0;k<=vcr.i;k++)p+=t.segs[k].l;if(vcr.i>=t.segs.length-1||p>=tapeHave(t)-1){tapeEnd();return}vid.removeAttribute("data-tape");tapeSeek(p+.1)}
function tapeError(){toast("That part of the tape is damaged. Skipping ahead.");if(vcr.cur&&vcr.i<vcr.cur.segs.length-1)tapeAdvance();else tapeEnd()}
function tapeEnd(){vid.pause();setSnow(false);hideMsg();ghostHide();slateShow({ch:null,small:"Stop",big:vcr.cur?vcr.cur.title:"",btn:"Back to live TV",fn:()=>tune(cur)})}
function tapeTick(){
  const t=vcr.cur;if(!t||!$("slate").hidden)return;const p=tapePos(), L=tapeLen(t);
  $("prog").style.width=(p/L*100).toFixed(2)+"%";$("elapsed").textContent=fmtHMS(p);$("total").textContent=fmtHMS(L);$("tpTime").textContent=fmtHMS(p);
}
vid.addEventListener("timeupdate",()=>{if(mode!=="tape"||!vcr.cur)return;const s=vcr.cur.segs[vcr.i];if(vid.currentTime>=s.p+s.l+.2)tapeAdvance()});
function tapeLeave(){vcr.cur=null;delete vid.dataset.tape;document.body.classList.remove("taping")}
function wind(d,label){if(mode!=="tape")return;$("slate").hidden=true;ghost.trk=performance.now()+520;ghost.ch=CHANNELS[cur];ghostRun();osd.innerHTML=label+"<small>"+fmtHMS(Math.max(0,tapePos()+d))+"</small>";showOSD();tapeSeek(tapePos()+d)}
function tapePause(){if(mode!=="tape")return;vcr.paused=!vcr.paused;vcr.paused?vid.pause():safePlay(vid);$("tpPlay").textContent=vcr.paused?"▶":"❚❚";$("tpPlay").setAttribute("aria-label",vcr.paused?"Play":"Pause");osd.innerHTML=vcr.paused?"PAUSE ❚❚<small>&nbsp;</small>":"PLAY ▶<small>SP</small>";showOSD()}
$("tpRew").onclick=()=>wind(-30,"REW ◀◀");$("tpFwd").onclick=()=>wind(30,"FF ▶▶");$("tpPlay").onclick=tapePause;$("tpStop").onclick=()=>tune(cur);
$("barwrap").addEventListener("click",e=>{if(mode!=="tape")return;const b=$("prog").parentElement.getBoundingClientRect();$("slate").hidden=true;tapeSeek((e.clientX-b.left)/b.width*tapeLen(vcr.cur))});
function tapeKey(e){const k={ArrowLeft:()=>wind(-30,"REW ◀◀"),ArrowRight:()=>wind(30,"FF ▶▶")," ":tapePause}[e.key];if(!k)return false;e.preventDefault();k();return true}
