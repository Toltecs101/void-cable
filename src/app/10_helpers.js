/* ================= helpers ================= */
const $ = id => document.getElementById(id);
const vid=$("vid"), aud=new Audio(), snow=$("snow"), msg=$("msg"), osd=$("osd"), screenEl=$("screen");
aud.preload="none";
const fmtClock = d => d.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
const fmtLeft = s => {s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h}h ${m}m left`:`${m}m left`};
const fmtHMS = s => {s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
const esc = s => String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function waitFor(fn, ms){const end=Date.now()+ms;while(Date.now()<end){const v=fn();if(v)return v;await sleep(300)}return null}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
let toastT;/* play with sound if allowed; if the browser blocks it, fall back to muted and ask for a tap */
function safePlay(el){
  return el.play().catch(err=>{
    if(err&&err.name==="NotAllowedError"&&!el.muted){
      el.muted=true;el.play().catch(()=>{});
      if(soundOn){soundOn=false;$("sound").hidden=false;$("fsSound").textContent="Sound";$("snd").classList.remove("on")}
    }
  });
}
function toast(t){let el=document.querySelector(".toast");if(!el){el=document.createElement("div");el.className="toast";document.body.appendChild(el)}
  el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,3500)}


/* ================= schedules =================
   Everyone gets the same tape list from /api/lineup. If that can't be reached, the page builds the list itself, the way it used to. */
const schedCache={}, guideSched={};
const lineupNet={down:location.protocol==="file:", fails:0};
const isTape=c=>c.type==="archive"||c.type==="nasa"||c.type==="prime";
const DIAL=CHANNELS.filter(c=>!c.hidden);           // what CH up/down, the wall and the guide walk through
const byId=id=>CHANNELS.findIndex(c=>c.id===id);
function rawLineup(def){                             // a channel's tapes, no ad breaks
  const id=def.id, key=lineupKey(def);
  if(!rawCache[key])rawCache[key]=(async()=>{
    if(!lineupNet.down){
      try{const j=await getJSON("/api/lineup?c="+encodeURIComponent(id)+"&k="+encodeURIComponent(LINEUP_VER+"/"+key),50000);lineupNet.fails=0;if(j.segs&&j.segs.length)return j.segs.map(fat)}
      catch(e){if(++lineupNet.fails>=4)lineupNet.down=true}
    }
    const lk=`voidcable.sched.${LINEUP_VER}.${key}`;
    try{const c=JSON.parse(store(lk)||"null");if(c&&Date.now()-c.at<24*3600e3&&c.segs.length)return c.segs.map(fat)}catch(e){}
    const s=await buildLineup(def);
    try{store(lk,JSON.stringify({at:Date.now(),segs:s.segs.map(slim)}))}catch(e){}
    return s.segs;
  })().catch(e=>{delete rawCache[key];throw e});
  return rawCache[key];
}
const rawCache={};
function getSchedule(ch){
  const key=lineupKey(ch);
  if(!schedCache[key])schedCache[key]=(async()=>{
    const poolP=ch.breaks?rawLineup(BREAK_POOLS[ch.breaks]).then(s=>({segs:s})).catch(()=>null):null;
    const s=finish((await rawLineup(ch)).map(x=>{const n=x.show?{name:x.show,first:x.show}:showName(x.title,ch,x.item);return {...x,tape:x.title,title:n.name,first:n.first}}));
    return ch.breaks?withBreaks(s,ch,await poolP):s;
  })().catch(e=>{delete schedCache[key];throw e});
  return schedCache[key];
}
/* the whole network in one download: what the wall, the guide and search run on */
const net={at:0,busy:null};
function loadNetwork(){
  if(net.busy)return net.busy;
  return net.busy=(async()=>{
    if(!lineupNet.down){
      try{
        const j=await getJSON("/api/lineup?k="+LINEUP_VER,40000);
        for(const [id,segs] of Object.entries(j.channels||{})){const d=LINEUPS.get(id);if(d&&segs.length&&!rawCache[lineupKey(d)])rawCache[lineupKey(d)]=Promise.resolve(segs.map(fat))}
      }catch(e){}
    }
    const todo=DIAL.filter(c=>isTape(c)&&!guideSched[c.id]);
    const one=async c=>{try{guideSched[c.id]=await getSchedule(c.type==="prime"?primeTarget(primeBlock()):c)}catch(e){markDead(c.id)}};
    const have=todo.filter(c=>rawCache[lineupKey(c.type==="prime"?primeTarget(primeBlock()):c)]), rest=todo.filter(c=>!have.includes(c));
    await Promise.all(have.map(one));net.at=Date.now();networkChanged();
    await pool(rest,3,async c=>{await one(c);networkChanged()});
    net.at=Date.now();networkChanged();
  })();
}
let netT;function networkChanged(){clearTimeout(netT);netT=setTimeout(()=>{renderGuide();wallDirty();if(view==="guide")renderListings();dialPreload()},120)}
/* the frame a channel is showing right now */
function liveStill(c,t=Date.now()){
  if(c.type==="youtube")return c.art?`https://i.ytimg.com/vi/${c.art}/mqdefault.jpg`:"";
  const sc=guideSched[c.id];if(!sc)return "";
  const w=whereNow(sc,t);return w.seg.isBreak?stillFor(w.seg,w.offset):stillFor(w.seg,(w.seg.start||0)+w.offset);
}
function onNow(c){
  const sc=guideSched[c.id];if(sc){const w=whereNow(sc);return w.seg.isBreak?"Commercial break":w.seg.title}
  if(gridFail.has(c.id))return "Off the air right now";
  return guideNow(c)||"";
}
/* when a tape next starts on its channel (0 = on now) */
function nextAir(sc,i){const w=whereNow(sc);if(i===w.i)return 0;const pos=sc.starts[w.i]+w.offset;let d=sc.starts[i]-pos;if(d<0)d+=sc.total;return Date.now()+d*1000}
/* where a schedule is at a moment. Never changes the list, so everyone who holds the same list agrees. */
function whereNow(sched,t=Date.now()){
  let pos=((t-EPOCH)/1000)%sched.total, i=0;
  while(i<sched.segs.length-1&&pos>=sched.segs[i].dur){pos-=sched.segs[i].dur;i++}
  return {i, offset:pos, seg:sched.segs[i]};
}

/* Weather Across America: shown until a viewer picks their own city (saved only on their device) */
const WX_CITIES = [
  {lat:40.7128,lon:-74.0060,name:"New York, NY"},{lat:34.0522,lon:-118.2437,name:"Los Angeles, CA"},
  {lat:41.8781,lon:-87.6298,name:"Chicago, IL"},{lat:29.7604,lon:-95.3698,name:"Houston, TX"},
  {lat:33.4484,lon:-112.0740,name:"Phoenix, AZ"},{lat:25.7617,lon:-80.1918,name:"Miami, FL"},
  {lat:47.6062,lon:-122.3321,name:"Seattle, WA"},{lat:39.7392,lon:-104.9903,name:"Denver, CO"},
  {lat:33.7490,lon:-84.3880,name:"Atlanta, GA"},{lat:42.3601,lon:-71.0589,name:"Boston, MA"}];
const US_ST={Alabama:"AL",Alaska:"AK",Arizona:"AZ",Arkansas:"AR",California:"CA",Colorado:"CO",Connecticut:"CT",Delaware:"DE",Florida:"FL",Georgia:"GA",Hawaii:"HI",Idaho:"ID",Illinois:"IL",Indiana:"IN",Iowa:"IA",Kansas:"KS",Kentucky:"KY",Louisiana:"LA",Maine:"ME",Maryland:"MD",Massachusetts:"MA",Michigan:"MI",Minnesota:"MN",Mississippi:"MS",Missouri:"MO",Montana:"MT",Nebraska:"NE",Nevada:"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND",Ohio:"OH",Oklahoma:"OK",Oregon:"OR",Pennsylvania:"PA","Rhode Island":"RI","South Carolina":"SC","South Dakota":"SD",Tennessee:"TN",Texas:"TX",Utah:"UT",Vermont:"VT",Virginia:"VA",Washington:"WA","West Virginia":"WV",Wisconsin:"WI",Wyoming:"WY","District of Columbia":"DC"};
function etParts(d=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(d).map(x=>[x.type,x.value]));
  return {wd:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(p.weekday), month:+p.month, day:+p.day, h:(+p.hour)%24, m:+p.minute};
}
function primeBlock(d=new Date()){
  const t=etParts(d), hm=t.h*60+t.m;
  if(t.month===10&&hm>=17*60) return {key:"halloween", label:"Spooky Specials · October evenings", target:PRIME_INLINE.halloween};
  if(t.month===12&&t.day<=25) return {key:"holiday", label:"Holiday Specials · December 1–25", target:PRIME_INLINE.holiday};
  if(hm>=23*60||hm<4*60) return {key:"late", label:"Late-night anime · 11 PM–4 AM ET", ref:"anime-04"};
  if(t.wd===6&&hm>=6*60&&hm<12*60) return {key:"saturday", label:"Saturday morning cartoons · 6 AM–noon ET", ref:"cereal-hours"};
  if(t.wd>=1&&t.wd<=5&&hm>=15*60&&hm<18*60) return {key:"afterschool", label:"After-school block · 3–6 PM ET", ref:"cartoon-2000s"};
  return {key:"classic", label:"Classic cartoons", ref:"toon-time"};
}
const primeTarget = b => b.target||CHANNELS.find(c=>c.id===b.ref);
