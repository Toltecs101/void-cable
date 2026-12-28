/* ================= PICTURE IN PICTURE =================
   The picture pops out into a small window that stays up over other apps. The page is still the tuner: change the channel and the
   small window changes with it. Tape channels and the VCR only: a YouTube player, the weather and the guide aren't one video. */
const SAFARI_PIP=typeof vid.webkitSupportsPresentationMode==="function"&&typeof vid.webkitSetPresentationMode==="function"&&vid.webkitSupportsPresentationMode("picture-in-picture");
const pipSupported=()=>SAFARI_PIP||!!(document.pictureInPictureEnabled&&vid.requestPictureInPicture);
const canPop=()=>mode==="video"||mode==="tape";
function pipClose(){
  try{if(SAFARI_PIP)vid.webkitSetPresentationMode("inline");else if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{})}catch(e){}
}
async function pipToggle(){
  if(inPiP()){pipClose();return}
  if(cast.on){toast("It's on your TV right now.");return}
  if(!canPop()){toast("This channel can't pop out. Tape channels can.");return}
  if(vid.readyState<1){toast("Wait for the picture to come in, then try again.");return}
  try{if(SAFARI_PIP)vid.webkitSetPresentationMode("picture-in-picture");else await vid.requestPictureInPicture()}
  catch(e){toast("Wait for the picture to come in, then try again.")}
}
function pipCard(){
  const on=inPiP();$("pip").classList.toggle("on",on);$("pip").setAttribute("aria-pressed",on);
  $("pipCard").hidden=!(on&&canPop());if($("pipCard").hidden)return;
  $("pipTitle").textContent=$("title").textContent;const u=mode==="video"?liveStill(CHANNELS[cur]):"";$("pipCard").style.backgroundImage=u?`url("${u}")`:"none";
}
for(const ev of ["enterpictureinpicture","leavepictureinpicture","webkitpresentationmodechanged"])vid.addEventListener(ev,()=>setTimeout(pipCard,0));
new MutationObserver(pipCard).observe($("title"),{childList:true,characterData:true,subtree:true});
$("pip").onclick=pipToggle;$("pipBack").onclick=e=>{e.stopPropagation();pipClose()};
$("pip").hidden=!pipSupported();$("fsPip").hidden=!pipSupported();
