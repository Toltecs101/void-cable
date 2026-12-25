/* ================= THE GUIDE: a time grid of every channel, plus search over every tape ================= */
const GRID_MIN=180, gridFail=new Set(), PX=()=>innerWidth<1000?4.4:Math.max(6,(innerWidth-214)/GRID_MIN);
/* a channel that didn't answer is only treated as off the air for 3 minutes, then it gets tried again */
function markDead(id){gridFail.add(id);setTimeout(()=>{gridFail.delete(id);renderGuide()},180000)}
function reminders(){try{return JSON.parse(store("voidcable.remind")||"[]")}catch(e){return []}}
function saveReminders(r){store("voidcable.remind",JSON.stringify(r))}
function cellsFor(c,t0,t1){
  if(c.type==="prime"){
    const out=[];let t=t0;
    while(t<t1){const b=primeBlock(new Date(t));let e=t+15*60000;while(e<t1&&primeBlock(new Date(e)).key===b.key)e+=15*60000;
      out.push({s:t,e:Math.min(e,t1),title:primeTarget(b).name,sub:b.label.split(" · ")[0]});t=e}
    return out;
  }
  if(c.type==="archive"||c.type==="nasa"){
    if(gridFail.has(c.id)&&!guideSched[c.id])return [{s:t0,e:t1,title:"No signal right now",dead:true}];
    const sc=guideSched[c.id];if(!sc)return null;
    const out=[];const w=whereNow(sc,t0);let i=w.i,st=t0-w.offset*1000,guard=0;
    while(st<t1&&guard++<500){const seg=sc.segs[i],en=st+seg.dur*1000;
      const last=out[out.length-1], name=seg.title;
      /* short parts of one show in a row are one listing, not six slivers */
      if(last&&(seg.isBreak||(last.title===name&&(seg.dur<1200||last.e-last.s<1200e3)&&en-last.s<5400e3)))last.e=en;else out.push({s:st,e:en,title:seg.isBreak?"Commercial break":seg.title,year:seg.year});
      st=en;i=(i+1)%sc.segs.length}
    return out;
  }
  if(c.type==="guide")return [{s:t0,e:t1,title:"Listings for every channel",sub:"with music"}];
  if(c.type==="radio")return [{s:t0,e:t1,title:"Live radio",sub:c.tag}];
  if(c.type==="weather")return [{s:t0,e:t1,title:"Forecasts and smooth jazz",sub:"Set your own city anytime"}];
  if(c.type==="youtube"&&!c.series)return [{s:t0,e:t1,title:ytTitles[c.id]||(c.id==="night-glow"?"George Clanton":"Adult Swim's own uploads"),sub:`a new one every ${c.slot/60} minutes`}];
  if(c.type==="youtube"){const out=[],slot=c.slot*1000;let st=Math.floor((t0-EPOCH)/slot)*slot+EPOCH;const tn=Date.now();
    while(st<t1){out.push({s:st,e:st+slot,title:c.series?ytSlot(c,st+1000).title:(st<=tn&&tn<st+slot&&ytTitles[c.id])||(c.id==="night-glow"?"George Clanton":"Adult Swim clip")});st+=slot}return out}
  return [];
}
const guideUI={off:0,q:"",hits:[]};
function guideOpen(){guideUI.off=0;renderListings();const me=$("grid").querySelector(".g-row.me");if(me)$("gridwrap").scrollTop=Math.max(0,me.offsetTop-120);$("gridwrap").scrollLeft=0}
function renderListings(){
  if(view!=="guide"||guideUI.q)return;
  const px=PX(), tn=Date.now(), t0=Math.floor(tn/1800000)*1800000+guideUI.off*1800000, t1=t0+GRID_MIN*60000, W=GRID_MIN*px, x=t=>(t-t0)/60000*px, rem=reminders();
  let h=`<div class="g" style="--w:${W}px"><div class="g-head"><div class="g-corner"><button type="button" data-shift="-2" aria-label="Earlier"${guideUI.off<=0?" disabled":""}>◀</button><button type="button" data-shift="2" aria-label="Later">▶</button></div><div class="g-times">`;
  for(let t=t0;t<t1;t+=1800000)h+=`<span style="left:${x(t)}px">${fmtClock(new Date(t))}</span>`;
  h+=`</div></div>`;
  for(const c of DIAL){
    if(!catOk(c))continue;
    const ci=CHANNELS.indexOf(c), cells=cellsFor(c,t0,t1);
    h+=`<div class="g-row${ci===cur?" me":""}"><button class="g-ch" type="button" data-card="${ci}">${logoImg(c)}<b>${esc(c.num)}</b><span>${esc(c.name)}</span></button><div class="g-line">`;
    if(!cells)h+=`<div class="g-cell wait" style="left:0;width:${W}px">Loading…</div>`;
    else for(const k of cells){
      const l=Math.max(0,x(k.s)), r=Math.min(W,x(k.e));if(r-l<10)continue;
      const on=k.s<=tn&&tn<k.e, has=rem.some(m=>m.ch===c.id&&m.start===k.s), u=on&&r-l>120?liveStill(c):"";
      h+=`<button class="g-cell${on?" on":""}${u?" pic":""}" type="button" style="left:${l}px;width:${r-l-2}px" data-i="${ci}" data-s="${k.s}" data-e="${k.e}" data-t="${esc(k.title)}">${u?`<img alt="" loading="lazy" src="${esc(u)}">`:""}<span class="gt">${esc(k.title)}</span><span class="t">${on?"On now":fmtClock(new Date(k.s))}${k.year&&!String(k.title).includes(k.year)?", "+esc(k.year):""}${has?", reminder set":""}</span></button>`;
    }
    h+=`</div></div>`;
  }
  if(t0<=tn)h+=`<div class="g-nowline" style="left:calc(var(--gc) + ${x(tn)}px)"></div>`;
  h+=`</div>`;
  const g=$("gridwrap"), kx=g.scrollLeft, ky=g.scrollTop;$("grid").innerHTML=h;g.scrollLeft=kx;g.scrollTop=ky;
}
$("grid").addEventListener("click",e=>{
  const sh=e.target.closest("[data-shift]");if(sh){guideUI.off=Math.max(0,guideUI.off+ +sh.dataset.shift);renderListings();$("gridwrap").scrollLeft=0;return}
  const cd=e.target.closest("[data-card]");if(cd){openCard(+cd.dataset.card);return}
  const cell=e.target.closest(".g-cell");if(!cell||!cell.dataset.s)return;
  const i=+cell.dataset.i, s0=+cell.dataset.s, e0=+cell.dataset.e, tn=Date.now();
  if(s0<=tn&&tn<e0){const im=cell.querySelector("img");if(im)zoomIn(im.getBoundingClientRect(),im.src);else showView("tv");tune(i);return}
  showSheet(i,s0,e0,cell.dataset.t);
});
/* what you can do with a show that hasn't started */
function showSheet(i,s0,e0,title,still){
  const c=CHANNELS[i], r=reminders(), k=r.findIndex(m=>m.ch===c.id&&m.start===s0), rows=[];
  if(isTape(c))rows.push({label:"Record it",sub:"You can close the app. It'll be on your shelf when it's over.",fn:()=>recordShow(c,s0,e0,title)});
  rows.push(k>=0?{label:"Remove the reminder",fn:()=>{r.splice(k,1);saveReminders(r);toast("Reminder removed.");renderListings()}}
    :{label:"Remind me",sub:"A heads-up on screen when it starts, if VOID CABLE is open.",fn:()=>{r.push({ch:c.id,start:s0,title});saveReminders(r);toast(`Reminder set for ${fmtClock(new Date(s0))}.`);renderListings()}});
  rows.push({label:`Go to channel ${c.num} now`,sub:onNow(c),still:liveStill(c),fn:()=>{showView("tv");tune(i)}});
  const day=new Date(s0), today=day.toDateString()===new Date().toDateString();
  sheetRows(title,`${c.name}, ${today?"":day.toLocaleDateString([], {weekday:"long"})+" "}${fmtClock(day)} to ${fmtClock(new Date(e0))}.`,rows);
}
/* search: every tape on every channel, with the next time it airs */
let findT;
$("find").addEventListener("input",()=>{clearTimeout(findT);findT=setTimeout(findRun,160)});
$("find").addEventListener("search",findRun);
function findRun(){
  const q=$("find").value.trim().toLowerCase();guideUI.q=q.length>=2?q:"";
  $("hits").hidden=!guideUI.q;$("gridwrap").hidden=!!guideUI.q;$("guideChips").hidden=!!guideUI.q;
  if(!guideUI.q){renderListings();return}
  const words=q.split(/\s+/), out=[];
  for(const c of DIAL){
    const sc=guideSched[c.id];if(!sc||c.type==="prime")continue;const seen=new Set();
    sc.segs.forEach((s,i)=>{if(s.isBreak||s.bad)return;const t=(s.title+" "+(s.tape||"")+" "+c.name+" "+(s.year||"")).toLowerCase(), n=(s.notes||"").toLowerCase();
      const inT=words.every(w=>t.includes(w));if(!inT&&!words.every(w=>t.includes(w)||n.includes(w)))return;if(seen.has(s.tape||s.title))return;seen.add(s.tape||s.title);
      out.push({c,s,i,at:nextAir(sc,i),rank:inT?0:1})});
  }
  out.sort((a,b)=>a.rank-b.rank||a.at-b.at);guideUI.hits=out.slice(0,60);
  const tn=Date.now(), when=t=>{if(!t)return "On now";const m=(t-tn)/60000;if(m<60)return `In ${Math.max(1,Math.round(m))} min`;const d=new Date(t);if(m<1440)return `${d.toDateString()===new Date().toDateString()?"Today":"Tomorrow"}, ${fmtClock(d)}`;return `${d.toLocaleDateString([], {weekday:"short",month:"short",day:"numeric"})}, ${fmtClock(d)}`};
  $("hits").innerHTML=(net.at?"":`<p class="empty">Still loading some channels.</p>`)+(guideUI.hits.length?guideUI.hits.map((h,k)=>{const u=h.at?"":liveStill(h.c);   // only what's on now gets a picture
   
    const note=!h.rank&&h.s.tape&&h.s.tape!==h.s.title?h.s.tape:h.rank&&h.s.notes?(()=>{const n=h.s.notes,p=n.toLowerCase().indexOf(words[0]);return "…"+n.slice(Math.max(0,p-24),p+60)+"…"})():"";
    return `<button class="hit" type="button" data-h="${k}">${u?`<img alt="" loading="lazy" src="${esc(u)}">`:`<span class="nopic">${logoImg(h.c)}</span>`}<span><b>${esc(h.s.title)}</b><small>${esc(h.c.num)} ${esc(h.c.name)}${note?`<br>${esc(note)}`:""}</small></span><time${h.at?"":' class="on"'}>${when(h.at)}</time></button>`}).join("")
    :`<p class="empty">Nothing matches "${esc(q)}". Try a show, a year or a network.</p>`);
}
$("hits").addEventListener("click",e=>{const b=e.target.closest("[data-h]");if(!b)return;const h=guideUI.hits[+b.dataset.h], i=CHANNELS.indexOf(h.c);
  if(!h.at){showView("tv");tune(i);return}showSheet(i,h.at,h.at+h.s.dur*1000,h.s.title)});

let remindFor=null;
setInterval(()=>{
  const r=reminders(), t=Date.now(), due=r.find(m=>m.start<=t+15000&&m.start>t-10*60000);
  const keep=r.filter(m=>m.start>t-10*60000&&m!==due);
  if(due){const c=CHANNELS[byId(due.ch)];remindFor=due;$("remindText").textContent=`Starting now on channel ${c?c.num:"?"}: ${due.title}`;$("remind").hidden=false}
  if(keep.length!==r.length)saveReminders(keep);
},10000);
$("remindGo").onclick=()=>{const i=remindFor?byId(remindFor.ch):-1;if(i>=0){showView("tv");tune(i)}$("remind").hidden=true};
$("remindX").onclick=()=>{$("remind").hidden=true};
