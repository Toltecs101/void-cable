/* start: remote link > a lent tape > link (#channel) > last channel you watched > AFTER HOURS */
const DEFAULT_CH="after-hours";
const cameBack=!!store("voidcable.ch");
applyLook();
const remoteHash=location.hash.match(/^#remote-(\d{5})$/), tapeHash=location.hash.match(/^#tape=([\w-]+)$/);
if(remoteHash){enterRemote(remoteHash[1])}
else{
  let start=byId(location.hash.slice(1));
  if(start<0)start=byId(store("voidcable.ch")||"");
  if(start<0)start=byId(DEFAULT_CH);
  if(!calm()){screenEl.classList.add("booting");setTimeout(()=>screenEl.classList.remove("booting"),1300)}
  turned();layoutTV();renderChips();seatLayout();requestAnimationFrame(roomFrame);
  tune(start);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{layoutTV();room.dirty=true;$("vfd").dataset.t="";setNow({title:$("title").textContent,sub:$("sub").textContent})});
  if(tapeHash)tapeFromLink(tapeHash[1]);
  else if(!onTV){
    /* somebody who has been here before gets the tour once; a first visit just gets television */
    if(cameBack&&store("voidcable.new")!==WHATS_NEW)setTimeout(openNew,2600);
    store("voidcable.new",WHATS_NEW);
  }
  if(!onTV&&store("voidcable.dialhint")!=="1")setTimeout(()=>{$("dragHint").hidden=false;setTimeout(()=>{$("dragHint").hidden=true},9000)},9000);
  if(seats.hint&&!onTV)$("lookHint").hidden=false;
  setTimeout(loadNetwork,3500);
  setTimeout(pollReacts,1500);
  recLamp();remotePing();chatInit();
  if(onTV)tvBoot();
}
/* a channel link followed while the page is already open */
addEventListener("hashchange",()=>{const i=byId(location.hash.slice(1));if(i>=0&&i!==cur&&!remoteHash)tune(i)});
