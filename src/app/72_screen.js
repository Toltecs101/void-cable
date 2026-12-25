/* ================= views and sheets ================= */
let view="tv";
const VIEWS=["tv","wall","guide","time","tapes"];
function showView(v){
  if(!VIEWS.includes(v))v="tv";
  const was=view;view=v;document.body.dataset.view=v;
  VIEWS.forEach(k=>{if(k!=="tv")$("view-"+k).hidden=k!==v});
  document.querySelectorAll("#nav [data-go]").forEach(b=>b.setAttribute("aria-current",b.dataset.go===v?"page":"false"));
  if(v==="tv"){if(was==="tv")scrollTo({top:0,behavior:"smooth"});else turned();room.last=0;return}
  document.body.classList.remove("chat-open");
  loadNetwork();
  if(v==="wall")wallOpen();if(v==="guide")guideOpen();if(v==="time")timeOpen();if(v==="tapes")vcrRender();
}
$("nav").addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)showView(b.dataset.go)});
document.querySelectorAll(".mini").forEach(m=>m.onclick=()=>showView("tv"));
/* the small live monitor in the corner of the other views */
setInterval(()=>{
  if(view==="tv"||document.hidden)return;
  const c=document.querySelector(`#view-${view} .mini canvas`);if(!c)return;const x=c.getContext("2d");
  if((mode==="video"||mode==="tape")&&vid.readyState>=2&&vid.videoWidth&&!snowOn){try{x.drawImage(vid,0,0,c.width,c.height)}catch(e){}}
  else{x.imageSmoothingEnabled=false;x.fillStyle=`hsl(${gfxHue(CHANNELS[cur])} 45% 26%)`;x.fillRect(0,0,c.width,c.height);const im=logoEl(CHANNELS[cur]);if(im.complete&&im.naturalWidth)x.drawImage(im,c.width/2-24,c.height/2-24,48,48)}
  c.nextElementSibling.textContent=mode==="tape"?"Your tape":CHANNELS[cur].num;
},125);
const logoEls=new Map();function logoEl(ch){let i=logoEls.get(ch.id);if(!i){i=new Image();i.src=logoURL(ch);logoEls.set(ch.id,i)}return i}

/* one bottom sheet for every short menu */
function sheetOpen(title,html){$("sheetTitle").textContent=title;$("morePanel").hidden=true;$("sheetBody").hidden=false;$("sheetBody").onclick=null;$("sheetBody").innerHTML=html;$("sheet").hidden=false}
function sheetClose(){$("sheet").hidden=true}
/* rows: [{label, sub, fn, still}] */
function sheetRows(title,lead,rows){
  sheetOpen(title,(lead?`<p>${esc(lead)}</p>`:"")+rows.map((r,i)=>`<button class="rowbtn" type="button" data-r="${i}">${r.still?`<img alt="" src="${esc(r.still)}">`:""}<span><b>${esc(r.label)}</b>${r.sub?`<small>${esc(r.sub)}</small>`:""}</span></button>`).join(""));
  $("sheetBody").onclick=e=>{const b=e.target.closest("[data-r]");if(!b)return;sheetClose();rows[+b.dataset.r].fn()};
}
$("moreBtn").onclick=()=>{$("sheetTitle").textContent="More";$("sheetBody").hidden=true;$("morePanel").hidden=false;$("sheet").hidden=false};
$("sheetX").onclick=sheetClose;$("sheet").addEventListener("click",e=>{if(e.target===$("sheet"))sheetClose()});

/* ================= VFD: the lit text on the deck ================= */
function setVFD(t){
  const el=$("vfd");if(el.dataset.t===t)return;el.dataset.t=t;el.classList.remove("run");el.innerHTML=`<span>${esc(t)}</span>`;
  requestAnimationFrame(()=>{const s=el.firstElementChild;if(s&&s.scrollWidth>el.clientWidth+2){s.innerHTML=`${esc(t)}<i></i>${esc(t)}<i></i>`;el.style.setProperty("--dur",Math.max(9,t.length*.28)+"s");el.classList.add("run")}});
}

/* ================= a card on the screen (between episodes, end of a tape) ================= */
const slate={end:0};
function slateShow({ch,small,big,end=0,btn,fn}){
  $("slateLogo").innerHTML=ch?logoImg(ch):"";$("slateSmall").textContent=small;$("slateBig").textContent=big;slate.end=end;slateTick();
  $("slateBtn").hidden=!btn;if(btn){$("slateBtn").textContent=btn;$("slateBtn").onclick=e=>{e.stopPropagation();fn()}}
  $("slate").classList.toggle("blue",!ch);$("slate").hidden=false;
}
function slateTick(){if($("slate").hidden)return;const l=Math.max(0,Math.round((slate.end-Date.now())/1000));$("slateTime").textContent=slate.end?`in ${fmtHMS(l)}`:""}

/* ================= THE DIAL =================
   Drag the picture sideways and you're turning an analog tuner: the station you're on slides into snow, the next one swims up
   out of it, and what you see coming is the real frame it's showing at that moment. The same frame covers the wait after a
   channel change, so surfing never lands on a blank screen. */
const ghost={cv:$("ghost"),x:$("ghost").getContext("2d"),on:false,img:null,ch:null,from:0,drag:null,raf:0,noise:mk(160,120),out:0};
const stills=new Map();
function stillImg(url){if(!url)return null;let i=stills.get(url);if(!i){i=new Image();i.decoding="async";i.src=url;stills.set(url,i);if(stills.size>90)stills.delete(stills.keys().next().value)}return i}
const imgOK=i=>i&&i.complete&&i.naturalWidth>0;
function dialPreload(){if(view!=="tv"||!net.at||CHANNELS[cur].hidden)return;const at=DIAL.indexOf(CHANNELS[cur]);for(const d of [1,-1,2,-2])stillImg(liveStill(DIAL[(at+d+DIAL.length)%DIAL.length]))}
setInterval(dialPreload,20000);
{const nx=ghost.noise.getContext("2d"),im=nx.createImageData(160,120);ghost.grain=()=>{const d=im.data;for(let p=0;p<d.length;p+=4){const v=Math.random()*255|0;d[p]=d[p+1]=d[p+2]=v;d[p+3]=255}nx.putImageData(im,0,0)}}
function ghostShow(ch){ghost.ch=ch;ghost.img=stillImg(liveStill(ch));ghost.from=performance.now();ghost.out=0;ghostRun()}
function ghostHide(){if(ghost.on&&!ghost.drag&&!ghost.out)ghost.out=performance.now()}
function ghostRun(){if(ghost.on)return;ghost.on=true;ghost.cv.hidden=false;ghost.cv.style.opacity=1;ghost.raf=requestAnimationFrame(ghostFrame)}
function ghostStop(){ghost.on=false;ghost.cv.hidden=true;cancelAnimationFrame(ghost.raf)}
/* one station at a given signal strength (0 = snow, 1 = clean) */
function paintStation(ch,img,s,ts,live){
  const x=ghost.x,W=320,H=240;x.globalAlpha=1;x.fillStyle="#08070a";x.fillRect(0,0,W,H);
  const src=live&&vid.readyState>=2&&vid.videoWidth&&!snowOn?vid:imgOK(img)?img:null, tear=(1-s)*46, roll=s<.45?((ts/7)%H)*(1-s*2.2):0;
  if(src){
    const n=24,h=H/n,sw=src.videoWidth||src.naturalWidth,sh=src.videoHeight||src.naturalHeight;
    for(let i=0;i<n;i++){const off=s>.97?0:(Math.sin(i*1.7+ts/90)+Math.sin(i*.6-ts/140))*tear*.4+(Math.random()-.5)*tear*.5, y=(i*h+roll)%H;try{x.drawImage(src,0,sh*i/n,sw,sh/n,off,y,W,h+1)}catch(e){}}
  }else{
    x.fillStyle=`hsl(${gfxHue(ch)} 50% 30%)`;x.fillRect(0,0,W,H);const l=logoEl(ch);x.imageSmoothingEnabled=false;if(imgOK(l))x.drawImage(l,W/2-56+(Math.random()-.5)*tear,H/2-62,112,112);x.imageSmoothingEnabled=true;
  }
  if(s<1){if((ghost.k=(ghost.k||0)+1)%2)ghost.grain();x.globalAlpha=Math.min(.96,(1-s)*.95);x.imageSmoothingEnabled=false;x.drawImage(ghost.noise,0,0,W,H);x.imageSmoothingEnabled=true;x.globalAlpha=1}
}
function ghostFrame(ts){
  if(!ghost.on)return;ghost.raf=requestAnimationFrame(ghostFrame);
  const d=ghost.drag;
  if(d){
    const n=DIAL.length, near=Math.round(d.pos), gap=Math.abs(d.pos-near), s=calm()?1:Math.max(0,1-Math.pow(gap*2.1,1.5)), ch=DIAL[((near%n)+n)%n];
    paintStation(ch,stillImg(liveStill(ch)),s,ts,ch===CHANNELS[cur]);
    if(d.near!==near){d.near=near;setLED(ch.num);osd.innerHTML=esc(ch.num)+"<small>"+esc(ch.name)+"</small>";osd.style.opacity=1;clearTimeout(osdTimer);if(navigator.vibrate)navigator.vibrate(6);
      for(const k of [1,2,-1])stillImg(liveStill(DIAL[(((near+k*(d.dir||1))%n)+n)%n]))}
    hiss((1-s)*.05);return;
  }
  if(ghost.trk){if(ts>ghost.trk){ghost.trk=0;ghostStop();return}paintStation(ghost.ch,null,.74,ts,true);return}
  const age=ts-ghost.from;
  if(ghost.out){const o=1-(ts-ghost.out)/320;if(o<=0){ghostStop();return}ghost.cv.style.opacity=o}
  if(!ghost.img||!imgOK(ghost.img)){const u=liveStill(ghost.ch);if(u)ghost.img=stillImg(u)}
  /* snow clears to a watchable frame, then keeps a little grain so it never passes for the finished picture */
  const s=calm()?.8:Math.min(.8,.15+age/520*.65)-(Math.sin(ts/260)>.96?.25:0);
  paintStation(ghost.ch,ghost.img,Math.max(0,s),ts,false);
}
const tilted=matchMedia("(orientation:portrait) and (max-width:600px)");
let hissG=null;
function hiss(v){
  if(!sfx.on||!soundOn||!sfx.ctx)return;
  try{if(!hissG){const c=sfx.ctx,b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;s.loop=true;hissG=c.createGain();hissG.gain.value=0;s.connect(hissG);hissG.connect(c.destination);s.start()}
    hissG.gain.setTargetAtTime(v,sfx.ctx.currentTime,.03)}catch(e){}
}
screenEl.addEventListener("pointerdown",e=>{
  if(e.button||e.target.closest("button,.pv-list,.slate button")||mode==="tape"||sleepState.off)return;
  ghost.p={x:e.clientX,y:e.clientY,id:e.pointerId,at:Math.max(0,DIAL.indexOf(CHANNELS[cur])),w:screenEl.clientWidth};
});
screenEl.addEventListener("pointermove",e=>{
  const p=ghost.p;if(!p||p.id!==e.pointerId)return;
  const tilt=tilted.matches&&document.body.classList.contains("tvmode"), dx=tilt?e.clientY-p.y:e.clientX-p.x, dy=tilt?e.clientX-p.x:e.clientY-p.y;   // the picture is on its side: so is the drag
  if(!ghost.drag){if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.3)return;ghost.drag={pos:p.at,near:null};ghost.out=0;try{screenEl.setPointerCapture(p.id)}catch(err){}ghostRun();loadNetwork();$("dragHint").hidden=true;store("voidcable.dialhint","1")}
  const np=p.at-dx/(p.w*.3);ghost.drag.dir=np>=ghost.drag.pos?1:-1;ghost.drag.pos=np;
});
function dialDrop(e){
  const p=ghost.p;ghost.p=null;const d=ghost.drag;if(!d||(p&&e&&p.id!==e.pointerId))return;ghost.drag=null;hiss(0);ghost.moved=performance.now();
  const n=DIAL.length, ch=DIAL[((Math.round(d.pos)%n)+n)%n];
  if(ch===CHANNELS[cur]){setLED(ch.num);showOSD();if(snowOn)ghostShow(ch);else{ghost.out=performance.now()-200}}
  else{ghost.on=false;cancelAnimationFrame(ghost.raf);tune(CHANNELS.indexOf(ch))}
}
screenEl.addEventListener("pointerup",dialDrop);screenEl.addEventListener("pointercancel",dialDrop);

/* ================= the strip: this tape so far, a frame at a time ================= */
const strip={key:"",n:0};
function stripClear(){$("strip").hidden=true;strip.key=""}
function stripRender(){
  if(mode!=="video"||!sched||!now||now.seg.isBreak||now.slot){stripClear();return}
  const w=rewinding?{i:now.i,seg:now.seg,offset:now.seg.dur}:whereNow(sched), seg=now.seg, live=w.i===now.i&&!rewinding?w.offset:seg.dur;
  if(!seg.th||live<90){stripClear();return}
  const t=seg.times||(seg.times=unpackTimes(seg.tt)), seen=t.filter(x=>x<=live), n=Math.min(9,seen.length);if(n<2){stripClear();return}
  const pick=Array.from({length:n},(_,k)=>seen[Math.round(k*(seen.length-1)/(n-1))]), key=[now.i,token,pick.join()].join("/");if(key===strip.key)return;strip.key=key;
  $("strip").innerHTML=pick.map((s,k)=>`<button type="button" data-at="${s}" aria-label="Go back to ${fmtHMS(s)}"><img alt="" loading="lazy" src="${stillURL(seg,s)}"><span>${k===n-1&&!rewinding?"Live":fmtHMS(s)}</span></button>`).join("");
  $("strip").hidden=false;$("strip").scrollLeft=1e5;
}
$("strip").addEventListener("click",e=>{
  const b=e.target.closest("[data-at]");if(!b||mode!=="video"||!now)return;
  if(b===$("strip").lastElementChild&&!rewinding)return;
  const i=now.i;rwOn();playIndex(token,i,+b.dataset.at);rwKey="";rwRender();scrollTo({top:0,behavior:"smooth"});
});
setInterval(()=>{if(view==="tv"&&!document.hidden)stripRender()},15000);
