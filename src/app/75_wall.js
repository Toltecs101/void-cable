/* ================= THE WALL =================
   Every channel at once, each set showing the frame it's really on. Nothing here is video: archive.org keeps a still for about
   every minute of a tape and the schedule says which minute each channel is at, so ninety sets cost less than one stream. */
const wall={io:null,seen:new Set(),t:0,built:""};
function wallBuild(){
  const order=DIAL.filter(catOk).sort((a,b)=>catFilter==="all"?favs.has(b.id)-favs.has(a.id)||parseFloat(a.num)-parseFloat(b.num):parseFloat(a.num)-parseFloat(b.num));
  wall.seen.clear();if(wall.io)wall.io.disconnect();
  $("wall").innerHTML=order.length?order.map(c=>{
    const k=seedOf(c.id)%4;
    return `<button class="set k${k}${c===CHANNELS[cur]?" me":""}" type="button" data-id="${esc(c.id)}"><span class="tube"><img class="lg art" alt="" src="${logoURL(c)}" style="--h:${gfxHue(c)}"><img class="shot" alt="" hidden><i></i></span><span class="lab"><b>${esc(c.num)}</b><em>${esc(c.name)}</em></span><small></small></button>`}).join("")
    :`<p class="empty">${catFilter==="fav"?"No favorites yet. Open a channel's card from the deck and add it.":"Nothing in this group right now."}</p>`;
  wall.io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)wall.seen.add(e.target);else wall.seen.delete(e.target)}wallTick(true)},{root:$("view-wall"),rootMargin:"300px"});
  $("wall").querySelectorAll(".set").forEach(s=>wall.io.observe(s));
}
function wallOpen(){wallBuild();wallMeta();const me=$("wall").querySelector(".me");if(me)me.scrollIntoView({block:"center"})}
function wallDirty(){if(view==="wall")wallTick(true)}
/* swap in the new frame when a channel's minute turns over */
function wallTick(){
  if(view!=="wall"||document.hidden)return;
  for(const s of wall.seen){
    const c=CHANNELS[byId(s.dataset.id)];if(!c)continue;
    const url=liveStill(c), on=onNow(c), sm=s.lastElementChild;
    if(sm.textContent!==on)sm.textContent=on;
    if(url&&s.dataset.u!==url){
      s.dataset.u=url;const im=new Image();im.onload=()=>{if(s.dataset.u!==url)return;const q=s.querySelector(".shot");q.src=url;q.hidden=false;s.classList.remove("blip");void s.offsetWidth;s.classList.add("blip")};im.src=url;
    }
  }
}
setInterval(wallTick,2000);
function wallMeta(){
  if(view!=="wall")return;
  $("wall").querySelectorAll(".set").forEach(s=>{
    const c=CHANNELS[byId(s.dataset.id)], n=viewers&&viewers.channels&&viewers.channels[c.id];s.classList.toggle("me",c===CHANNELS[cur]);s.classList.toggle("fav",favs.has(c.id));s.classList.toggle("new",NEW_IDS.has(c.id));
    let v=s.querySelector(".ppl");if(n){if(!v){v=document.createElement("span");v.className="ppl";s.firstElementChild.appendChild(v)}v.textContent=n===1?"1 watching":`${n} watching`}else if(v)v.remove();
  });
}
/* walk up to a set: it grows into your TV */
$("wall").addEventListener("click",e=>{
  const s=e.target.closest(".set");if(!s)return;const i=byId(s.dataset.id), tube=s.querySelector(".tube").getBoundingClientRect();
  zoomIn(tube,s.querySelector(".shot").hidden?s.querySelector(".art").src:s.querySelector(".shot").src);
  if(i!==cur||mode==="tape")tune(i);
});
function zoomIn(from,src){
  showView("tv");scrollTo({top:0});if(calm())return;
  const to=screenEl.getBoundingClientRect(), z=document.createElement("div");z.className="zoom";z.style.cssText=`left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;background-image:url("${src}")`;
  document.body.appendChild(z);
  z.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`,opacity:1},{transform:"none",opacity:1,offset:.75},{transform:"none",opacity:0}],{duration:620,easing:"cubic-bezier(.3,.8,.3,1)"}).onfinish=()=>z.remove();
}
