/* ================= THE TIME DIAL =================
   Tune a year instead of a channel. 1955 to 2009 are each a channel of their own, on the same shared clock as everything else. */
const td={y:+(store("voidcable.year")||1994),t:null,open:false};
(function(){let h="";for(let y=YEAR_FROM;y<=YEAR_TO;y++)h+=`<button type="button" data-y="${y}" class="${y%10===0?"ten":y%5===0?"five":""}"><i></i>${y%5===0?`<span>${y}</span>`:""}</button>`;$("scale").innerHTML=h;
  $("decades").innerHTML=[1955,1965,1975,1985,1995,2004].map(y=>`<button type="button" data-y="${y}">’${String(y).slice(2,3)}0s</button>`).join("")})();
const tdStep=()=>$("scale").firstElementChild.offsetWidth||14;
function timeOpen(){td.open=true;requestAnimationFrame(()=>{$("scale").scrollLeft=(td.y-YEAR_FROM)*tdStep();timeShow(td.y,true)});nightCard()}
$("scale").addEventListener("scroll",()=>{
  const y=Math.max(YEAR_FROM,Math.min(YEAR_TO,YEAR_FROM+Math.round($("scale").scrollLeft/tdStep())));if(y!==td.y)timeShow(y);
},{passive:true});
function timeGo(y){$("scale").scrollTo({left:(y-YEAR_FROM)*tdStep(),behavior:calm()?"auto":"smooth"})}
$("scale").addEventListener("click",e=>{const b=e.target.closest("[data-y]");if(b)timeGo(+b.dataset.y)});
$("decades").addEventListener("click",e=>{const b=e.target.closest("[data-y]");if(b)timeGo(+b.dataset.y)});
function timeShow(y,now0){
  td.y=y;store("voidcable.year",String(y));$("yrBig").textContent=y;if(!now0&&navigator.vibrate)navigator.vibrate(4);
  const c=CHANNELS[byId("y"+y)], ready=guideSched[c.id];$("view-time").style.setProperty("--h",(y-YEAR_FROM)*6.6%360);
  if(ready)timeFill(c);else{$("yrShot").hidden=true;$("yrTitle").textContent="Finding tapes from "+y+"…";$("yrSub").textContent=""}
  clearTimeout(td.t);td.t=setTimeout(async()=>{
    if(!guideSched[c.id]){try{guideSched[c.id]=await getSchedule(c)}catch(e){if(td.y===y){$("yrTitle").textContent="No tapes from "+y+" right now";$("yrSub").textContent="Try the year next door."}return}}
    if(td.y===y)timeFill(c);
  },now0?0:260);
}
function timeFill(c){
  const sc=guideSched[c.id], w=whereNow(sc), u=stillFor(w.seg,w.offset), hrs=Math.round(sc.total/3600);
  $("yrTitle").textContent=w.seg.title;$("yrSub").textContent=`On now in ${c.year}. ${new Set(sc.segs.map(s=>s.item)).size} tapes, about ${hrs} hour${hrs===1?"":"s"} before it loops.`;
  if(u){$("yrShot").src=u;$("yrShot").hidden=false}else $("yrShot").hidden=true;
}
setInterval(()=>{if(view==="time"){const c=CHANNELS[byId("y"+td.y)];if(guideSched[c.id])timeFill(c)}},20000);
$("yrGo").onclick=()=>{const i=byId("y"+td.y);if(!$("yrShot").hidden)zoomIn($("yrShot").getBoundingClientRect(),$("yrShot").src);else showView("tv");tune(i)};
$("yrDown").onclick=()=>timeGo(Math.max(YEAR_FROM,td.y-1));$("yrUp").onclick=()=>timeGo(Math.min(YEAR_TO,td.y+1));
/* THIS NIGHT: tapes dated today's month and day */
async function nightCard(){
  const c=CHANNELS[byId("this-night")], d=new Date();
  $("nightDate").textContent=d.toLocaleDateString([], {month:"long",day:"numeric",timeZone:"America/New_York"});
  try{guideSched[c.id]=await getSchedule(c)}catch(e){$("nightList").innerHTML=`<p class="empty">Couldn't reach the archive. Try again in a minute.</p>`;return}
  const sc=guideSched[c.id], w=whereNow(sc);
  $("nightList").innerHTML=Array.from({length:Math.min(6,sc.segs.length)},(_,k)=>{const i=(w.i+k)%sc.segs.length,s=sc.segs[i],u=k?"":liveStill(c), at=nextAir(sc,i);   // only what's on now gets a picture
    return `<div class="night${k?" soon":""}">${k?"":u?`<img alt="" loading="lazy" src="${esc(u)}">`:`<span class="nopic">${logoImg(c)}</span>`}<b>${esc(String(s.date||s.year).slice(0,4))}</b><span>${esc(k?s.first||s.title:s.title)}</span><time>${at?fmtClock(new Date(at)):"On now"}</time></div>`}).join("");
}
$("nightGo").onclick=()=>{showView("tv");tune(byId("this-night"))};
