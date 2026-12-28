/* === lineup + look v2 === pixel logos, categories, channel cards, what's new, menu (picture / set / static), poll, CH 1 guide.
   Everything here is additive: it reads player state and calls tune(); the playback engine above is untouched. */
const PICO={0:"#000000",1:"#1D2B53",2:"#7E2553",3:"#008751",4:"#AB5236",5:"#5F574F",6:"#C2C3C7",7:"#FFF1E8",8:"#FF004D",9:"#FFA300",a:"#FFEC27",b:"#00E436",c:"#29ADFF",d:"#83769C",e:"#FF77A8",f:"#FFCCAA"};
/* 12x12 glyphs, one palette character per pixel ("." = clear), rows separated by "/" */
const GLYPHS={tv:"...6....6.../....6..6..../.....66...../.5555555555./.5cccccc5a5./.5c7cccc555./.5cc7ccc5a5./.5cccccc555./.5cccccc585./.5555555555./..55....55../............",
  star:".....aa...../.....aa...../....aaaa..../aaaaaaaaaaaa/.aaaaaaaaaa./..aaaaaaaa../...aaaaaa.../..aaaaaaaa../..aaa..aaa../.aaa....aaa./.aa......aa./............",
  moon:"....aaaa..../..aaaa....../.aaaa.....7./.aaa......../aaaa...7..../aaaa......../aaaa......../.aaaa.....a./.aaaaa...aa./..aaaaaaaa../....aaaa..../............",
  anvil:"............/............/66666666666./.5666666666./..56666666../....5666..../....5666..../....5666..../...566666.../..56666666../..55555555../............",
  bowl:"............/....9.b.8.../..8.a.9.c.b./...b.8.a.9../.7777777777./c7777777777c/cccccccccccc/.cccccccccc./.dccccccccd./..dccccccd../...dddddd.../............",
  juicebox:".......77.../......7...../.....7....../..eeeeeeee../..e8888888../..e8888888../..e88aa888../..e8aaaa88../..e8aaaa88../..e88aa888../..e8888888../..22222222..",
  bolt:".......aaa../......aaa.../.....aaa..../....aaa...../...aaaaaaa../..aaaaaaa.../.....aaa..../....aaa...../...aaa....../..aaa......./..aa......../..a.........",
  robot:".....88...../.....66...../..66666666../.6666666666./.6cc6666cc6./.6cc6666cc6./.6666666666./.6655555566./.6657575766./.6655555566./..66666666../...66..66...",
  splat:"....bb...b../.b..bbb...../...bbbbb.bb./.bbbbbbbbbb./bbbb7bbbbbb./.bbb7bbbbbbb/.bbbbbbbbbb./..bbbbbbbb../.bbbb.bbb.../.bb...bb..b./......b...../............",
  sakura:".....ee...../....eeee..../.ee.eeee.ee./eeee.ee.eeee/eeeeeaaeeeee/.eeeaaaaeee./...eaaaae.../..eee..eee../.eeee..eeee./.eeee..eeee./..ee....ee../............",
  fish:"............/............/...cccc...c./..cccccc.cc./.c7ccccccccc/.c0cccccccc./.cccccccccc./..cccccc.cc./...cccc...c./............/.7....7...../............",
  palm:"..bbb.bbb.../.bbbbbbbbb../bb.bbbbb.bb./b..b3b3b..b./...b.4.b..../.....4....../.....4....../....44....../....4......./...44......./..9999999.../.999999999..",
  camcorder:"............/............/.666666...../.6ddddd6..6./.6d555d6.66./.6d575d6666./.6d555d6666./.6ddddd6.66./.666666...6./..6..6....../.66..66...../............",
  bat:"............/.d........d./.dd......dd./.ddd.dd.ddd./.dddddddddd./dddddddddddd/dddd8dd8dddd/.dddddddddd./.dd.dddd.dd./.d...dd...d./............/............",
  cloud:"........aa../......a.aa.a/.......aaaa./....77.aaaaa/..77777aaaa./.7777777aa../7777777777../7777777777../.77777777.../............/..c..c..c.../.c..c..c....",
  rocket:".....77...../....7777..../....7cc7..../....7cc7..../....7777..../...877778.../..88777788../..8.7777.8../....9aa9..../.....aa...../.....9....../............",
  note:"....aaaaaaa./....aaaaaaa./....a.....a./....a.....a./....a.....a./....a.....a./....a.....a./..aaa...aaa./.aaaa..aaaa./.aaaa..aaaa./..aa....aa../............",
  coin:"...aaaaaa.../..aaaaaaaa../.aaaa99aaaa./.aaa9999aaa./.aaa99aaaaa./.aaaa999aaa./.aaaaaa99aa./.aaa9999aaa./.aaaa99aaaa./..aaaaaaaa../...aaaaaa.../............",
  pencil:".........ee./........eee./.......a6e../......aaa6../.....aaaa.../....aaaa..../...aaaa...../..aaaa....../.faaa......./.ffa......../.5f........./............",
  radio:".........6../........6.../.......6..../.4444444444./.4666644444./.4655646664./.4666646a64./.4655646664./.4666644444./.4444444444./............/............",
  boombox:"............/...666666.../...6....6.../.dddddddddd./.d666ddd666./.d6d6d8d6d6./.d666ddd666./.ddddccdddd./.dddddddddd./............/............/............",
  couch:"............/............/.cccccccccc./.cccccccccc./.cccccccccc./ccc777777ccc/ccc777777ccc/cccccccccccc/cccccccccccc/.d........d./.d........d./............",
  mug:"............/...6.6.6..../....6.6...../............/.77777777.../.7777777777./.77788777.7./.77788777.7./.7777777777./.77777777.../..777777..../............",
  belt:"............/............/....aaaa..../...aaaaaa.../444a9aa9a444/444aa99aa444/444aa99aa444/444a9aa9a444/...aaaaaa.../....aaaa..../............/............",
  mask:"...888888.../..88888888../.8888888888./.8778888778./.8707887078./.8778888778./.8888778888./.8888888888./.8887777888./..88777788../...888888.../............",
  helmet:"...888888.../..88888888../.8888888888./.8888888888./.8000000008./.8077000008./.8800000088./.8888888888./.8866666688./..86666668../...888888.../............",
  diamond:"............/..cccccccc../.c7ccccc7cc./cc7cccccc7cc/cccccccccccc/.cccccccccc./..cccccccc../...cccccc.../....cccc..../.....cc...../............/............",
  globe:"...cccccc.../..ccbbbccc../.cbbbbbcccc./.cbbbbccbbc./ccbbbcccbbbc/cccbbcccbbcc/ccccbbccccbc/.cccbbbcccc./.ccccbbcccc./..ccccbccc../...cccccc.../............",
  question:".aaaaaaaaaa./aaaaaaaaaaaa/aaa888888aaa/aa88aaaa88aa/aaaaaaaa88aa/aaaaaa888aaa/aaaaa88aaaaa/aaaaa88aaaaa/aaaaaaaaaaaa/aaaaa88aaaaa/aaaaaaaaaaaa/.aaaaaaaaaa.",
  car:"............/............/...888888.../..8cc88cc8../.88cc88cc88./888888888888/8a88888888a8/888888888888/.5588888855./.55......55./............/............",
  bars:"77aaccbbee88/77aaccbbee88/77aaccbbee88/77aaccbbee88/77aaccbbee88/77aaccbbee88/77aaccbbee88/77aaccbbee88/88556655cc77/88556655cc77/dd77dd555555/dd77dd555555",
  fire:".....8....../....88....../....888..8../...8898.88../..88999888../..89999988../.8899a99988./.899aaa9998./.89aaaaa998./.899aaaa998./..899aa998../...888888...",
  pumpkin:".....33...../.....3....../..99999999../.9999999999./999099990999/990009900099/999999999999/999909909999/990000000099/.9900000099./..99999999../............",
  balloon:"...888888.../..88788888../.8878888888./.8878888888./.8888888888./.8888888888./..88888888../...888888.../....8888..../.....66...../....6......./.....6......",
  leaf:".........bb./......bbbbb./....bbbbbbb./...bbbb3bbb./..bbbb3bbbb./..bbb3bbbb../.bbb3bbbbb../.bb3bbbbb.../.b3bbbbb..../.3bbbb....../3.........../............",
  bird:"............/....cccc..../...cc0ccc.../.99cccccc.../...cccccccc./...ccccccccc/...7cccccc../...77cccc.../....7777..../.....9.9..../....99.99.../............",
  sword:"..........77/.........767/........767./.......767../......767.../.a...767..../.aa.767...../..aa67....../..4aa......./.44.aa....../44...a....../4...........",
  pine:".....33...../....3333..../....3b33..../...33bb33.../...3bb333.../..33bbb333../..3bbb3333../.33bbbb3333./.3bbbb33333./.....44...../.....44...../............",
  hat:"............/............/...dddddd.../..dddddddd../..dddddddd../..88888888../..dddddddd../dddddddddddd/.dddddddddd./............/............/............",
  ufo:"............/....cccc..../...c77ccc.../..cccccccc../.6666666666./666a66a66a66/.6666666666./..dddddddd../...b....b.../..b......b../.b........b./............",
  tophat:"............/..77777777../..77777777../..77777777../..77777777../..77777777../..88888888../..77777777../777777777777/.7777777777./............/............",
  shuriken:".....6....../.....66...../.....666..../6....666..../666.6666..../.6666556666./....6666.666/....666....6/....666...../.....66...../......6...../............",
  dumbbell:"............/............/.ee......ee./.ee......ee./eeee....eeee/eeee6666eeee/eeee6666eeee/eeee....eeee/.ee......ee./.ee......ee./............/............",
  phone:"............/.8888888888./888888888888/88.888888.88/88..8888..88/....8888..../...888888.../..88a88a88../..88888888../..88a88a88../..88888888../............",
  gamepad:"............/............/.6666666666./666666666666/660666666866/600066668666/660666666666/666666666666/.666....666./.66......66./............/............",
  joystick:".....88...../....8888..../....8888..../.....88...../.....66...../.....66...../.....66...../..ddd66ddd../.ddddddda8d./.dddddddddd./.dddddddddd./............",
  popcorn:"..77.77.77../.7777777777./.7a77a777a7./.7777777777./.8787878787./.8787878787./.8787878787./..87878787../..87878787../..87878787../...878787.../............",
  skateboard:"............/............/............/............/9..........9/.9999999999./..99999999../..6......6../.666....666./..6......6../............/............",
  floppy:"............/.cccccccccc./.cc666666cc./.cc666656cc./.cc666656cc./.cccccccccc./.cccccccccc./.cc777777cc./.cc777777cc./.cc777777cc./.cccccccccc./............",
  mic:"....6666..../...666666.../...656566.../...665656.../...656566.../...666666.../....6666..../.....dd...../.....dd...../.....dd...../...dddddd.../............",
  book:"............/............/.cccc..cccc./c7777cc7777c/c7557cc7557c/c7777cc7777c/c7557cc7557c/c7777cc7777c/c7777cc7777c/cccccccccccc/.....cc...../............",
  magnifier:"...6666...../..6cccc6..../.6cc7ccc6.../.6c7cccc6.../.6cccccc6.../.6cccccc6.../..6cccc6..../...666644.../.......444../........444./.........44./............",
  cactus:".....bb...../.....bb...../.....bb..b../.b...bb..b../.b...bb..b../.b...bbbbb../.bbbbbb...../.....bb...../.....bb...../.....bb...../.9999999999./............",
  trefoil:"...aaaaaa.../..a00aa00a../.a000aa000a./.a000aa000a./.aa00aa00aa./.aaaa00aaaa./.aaaa00aaaa./.aaa0000aaa./.aaa0000aaa./..aa0000aa../...aaaaaa.../............",
  clipboard:"....6666..../..44666644../..47777774../..47555574../..47777774../..47555574../..47777774../..47557774../..47777774../..47777774../..44444444../............",
  raygun:"............/............/..8........./.888888888a./8866666666aa/.888888888a./..8.888...../....888...../....88....../....88....../............/............",
  eye:"............/............/...777777.../..77cccc77../.777c00c777./7777c00c7777/.777cccc777./..77777777../...777777.../............/............/............",
  saturn:"............/....9999..../...999999.../..99999999../6.99999999.6/.6699999966./..96666669../..99999999../...999999.../....9999..../............/............",
  ghost:"...777777.../..77777777../.7777777777./.7707777077./.7707777077./.7777777777./.7777777777./.7777777777./.7777777777./.7777777777./.77.777.777./.7...7...7..",
  bus:"............/............/.aaaaaaaaaa./.acacacacaa./.acacacacaa./aaaaaaaaaaaa/a0000000000a/aaaaaaaaaa8a/.55aaaaaa55./.55......55./............/............",
  chef:"...777777.../..77777777../.7777777777./.7777777777./.7777777777./..77777777../..77777777../..76767677../..77777777../..66666666../............/............",
  speech:"............/.eeeeeeeeee./eeeeeeeeeeee/eeeeeeeeeeee/ee77e77e77ee/ee77e77e77ee/eeeeeeeeeeee/.eeeeeeeeee./...eee....../..ee......../.e........../............",
  lava:"....6666..../....d88d..../...d8888d.../...de88ed.../...dee8ed.../..d8eee88d../..d88ee88d../..d888e88d../...d8888d.../...666666.../..66666666../............",
  mask2:".aaaaaaaaaa./.aaaaaaaaaa./.a00aaaa00a./.a00aaaa00a./.aaaaaaaaaa./.a0aaaaaa0a./.a00aaaa00a./.aa000000aa./..aa0000aa../...aaaaaa.../....aaaa..../............",
  owl:".44......44./.4444444444./.4777447774./.4707447074./.4777447774./.4444994444./.4444444444./.44f4f4f444./.444f4f4f44./..44444444../...99..99.../............",
  reel:"...666666.../..66666666../.6605665066./.6055665506./.6666006666./.6666006666./.6055665506./.6605665066./..66666666../...666666.66/..........66/............",
  grid:"............/aaaaaaaaaaaa/............/cc.777.77777/cc.777.77777/............/cc.77777.777/cc.77777.777/............/cc.77.777777/cc.77.777777/............",
  bomb:"........a.9./.......6.a../......6...../....dddd..../...dddddd.../..dd7ddddd../..d7dddddd../..dddddddd../..dddddddd../...dddddd.../....dddd..../............",
  checker:"777...777.../777...777.../777...777.../...777...777/...777...777/...777...777/777...777.../777...777.../777...777.../...777...777/...777...777/...777...777",
  skull:"...777777.../..77777777../.7777777777./.7007777007./.7007777007./.7777007777./.7777777777./..77777777../..70707077../..77777777../............/............",
  vhs:"............/............/666666666666/6dddddddddd6/6d07d77d70d6/6d00d77d00d6/6d07d77d70d6/6dddddddddd6/666666666666/............/............/............",
  dish:"............/.......66.../.....6666.../....66666.8./...666666.../...66666..../...6666...../....66.d..../.....ddd..../....ddddd.../...ddddddd../............",
  pie:"............/............/....7777..../..77777777../.7777777777./.7777777777./999999999999/.9999999999./..44444444../............/............/............",
  badge:"............/....9999..../...999999.../..99a99a99../.9999aa9999./.99aaaaaa99./.999aaaa999./.99aa99aa99./..99999999../...999999.../....9999..../............",
  guitar:".........66./........66../.......4..../......4...../.....4....../..9994....../.999949...../.99909999.../.999999999../..99999999../...999999.../............",
  cards:"............/..7777....../..7667..777./..7676.77977/..7766.79997/..7676.79997/..7667.77977/..7777..7777/.......8888./........88../............/............",
  spinner:"............/.....66...../....6666..../..cc6666cc../.cccc66cccc./66cc9aa9cc66/66cc9aa9cc66/.cccc66cccc./..cc6666cc../....5555..../.....55...../......5.....",
  stone:"....6666..../..66666666../.6666666666./.6655555566./.6666556666./.6666556666./.6655555566./.6666666666./.6666666666./.6666666666./3b66666666b3/333b3333b333",
  soda:"........88../.......8..../.......7..../..77777777../..88888888../..87878787../..88888888../...888888.../...878787.../...888888.../...777777.../............",
  sun:".....aa...../.a...aa...a./..a......a../....9999..../...999999.../aa.999999.aa/aa.999999.aa/...999999.../....9999..../..a......a../.a...aa...a./.....aa.....",
  calendar:"............/..6......6../.8888888888./.8888888888./.7777777777./.7577577577./.7777777777./.7577588577./.7777788777./.7577577577./.7777777777./............",
  trophy:"............/.aaaaaaaaaa./a.aaaaaaaa.a/a.aaaaaaaa.a/.aaaaaaaaaa./..aaaaaaaa../...aaaaaa.../....aaaa..../.....aa...../.....aa...../...aaaaaa.../............"};
/* channel id -> glyph, or [glyph, "ab" pairs to recolor: a becomes b] */
const LOGO_OF={
  "void-guide":"grid","void-prime":"star","after-hours":"moon","toon-time":"anvil","kids-club":"juicebox","action-block":"bolt","cartoon-2000s":"tv",
  "slime-time":"splat","anime-04":"sakura","swim-uploads":"fish","night-glow":"palm","cable-access":"camcorder","creature-feature":"bat",
  "weather":"cloud","mission-control":"rocket","cereal-hours":"bowl","video-hits":"guitar","commercial-break":"coin","homeroom":"pencil",
  "smooth-fm":"radio","retro-fm":["radio","48"],"night-drive-fm":["radio","4d"],"boombox":"boombox","must-see":"couch","late-late":"mug",
  "territory-days":"belt","morphin-hour":"helmet","shop-at-home":"diamond","action-news":"globe","game-show":"question","drive-in":"car",
  "sign-off":"bars","yule-log":"fire","fright-night":"pumpkin","parade":"balloon","nature-hour":"leaf","bird-up":"bird","swim-action-05":"sword",
  "happy-accidents":"pine","satellite":["robot","69c8"],"rerun-city":["tv","c6"],"midnight-noir":"hat","static-zone":"ufo","silent-hour":"tophat",
  "kung-fu":"shuriken","monday-night":"mask","sweat-tape":"dumbbell","but-wait":"phone","game-den":"joystick","coming-attractions":"popcorn",
  "session":"skateboard","big-orange-couch":["couch","c9d4"],"saturday-rewind":"vhs","saturday-04":"bomb","checkerboard-98":"checker",
  "home-by-330":"bus","cartoon-express":"ghost","robot-hour":"robot","double-dog-dare":"trophy","story-time":"book","tape-trader":["vhs","6e"],
  "first-run":"dish","warp-factor":"saturn","unsolved":"magnifier","daytime":"speech","two-drink":"mic","sketch-pad":"mask2","liquid-hours":"lava",
  "i-want-my-tv":["note","ae"],"player-two":"gamepad","byte-size":"floppy","kitchen-tv":"chef","orientation-day":"clipboard","duck-and-cover":"trefoil",
  "stakeout":"badge","the-unknown":"eye","rocket-serials":"raygun","dead-of-night":"skull","high-noon":"cactus","pie-fight":"pie","vacation-reel":"reel",
  "saturday-anime":["dish","6c8e"],"midnight-run":["moon","ae7c"],"giant-robot":["robot","6e8a"],"moon-tapes":["vhs","6aae"],"monster-club":["bomb","5c6b"],"astro-age":["rocket","8c"],"coming-to-vhs":["popcorn","8c"],
  "duel-academy":"cards","chaos-control":"diamond","let-it-rip":"spinner","this-night":"calendar","endsville":"stone","cartoon-fridays":"soda","one-saturday":"sun"};
const CAT_OF={
  "void-guide":"live","void-prime":"toons","after-hours":"toons","toon-time":"toons","kids-club":"toons","action-block":"anime","cartoon-2000s":"toons",
  "slime-time":"toons","anime-04":"anime","swim-uploads":"toons","night-glow":"music","cable-access":"weird","creature-feature":"movies",
  "weather":"live","mission-control":"learn","cereal-hours":"toons","video-hits":"music","commercial-break":"weird","homeroom":"learn",
  "smooth-fm":"music","retro-fm":"music","night-drive-fm":"music","boombox":"music","must-see":"tv","late-late":"tv","territory-days":"sports",
  "morphin-hour":"toons","shop-at-home":"weird","action-news":"tv","game-show":"tv","drive-in":"movies","sign-off":"weird","yule-log":"weird",
  "fright-night":"toons","parade":"tv","nature-hour":"learn","bird-up":"weird","swim-action-05":"anime","happy-accidents":"learn","satellite":"movies",
  "rerun-city":"tv","midnight-noir":"movies","static-zone":"movies","silent-hour":"movies","kung-fu":"movies","monday-night":"sports",
  "sweat-tape":"sports","but-wait":"weird","game-den":"weird","coming-attractions":"movies","session":"sports","big-orange-couch":"toons",
  "saturday-rewind":"toons","saturday-04":"toons","checkerboard-98":"toons","home-by-330":"toons","cartoon-express":"toons","robot-hour":"toons",
  "double-dog-dare":"tv","story-time":"learn","tape-trader":"anime","first-run":"tv","warp-factor":"tv","unsolved":"tv","daytime":"tv",
  "two-drink":"tv","sketch-pad":"tv","liquid-hours":"toons","i-want-my-tv":"music","player-two":"tv","byte-size":"learn","kitchen-tv":"learn",
  "orientation-day":"weird","duck-and-cover":"learn","stakeout":"tv","the-unknown":"tv","rocket-serials":"movies","dead-of-night":"movies",
  "high-noon":"movies","pie-fight":"movies","vacation-reel":"weird",
  "saturday-anime":"anime","midnight-run":"anime","giant-robot":"anime","moon-tapes":"anime","monster-club":"anime","astro-age":"anime","coming-to-vhs":"anime","duel-academy":"anime",
  "chaos-control":"anime","let-it-rip":"anime","this-night":"tv","endsville":"toons","cartoon-fridays":"toons","one-saturday":"toons"};
const CATS=[["all","Everything"],["fav","Favorites"],["new","New"],["anime","Anime"],["toons","Cartoons"],["tv","Prime time"],["movies","Movies"],["music","Music"],["weird","Weird"],["learn","Learning"],["sports","Sports"],["live","Live"]];
const CAT_LABEL=Object.fromEntries(CATS);
const NEW_IDS=new Set(["endsville","cartoon-fridays","one-saturday","saturday-anime","midnight-run","giant-robot","moon-tapes","monster-club","astro-age","coming-to-vhs","duel-academy","chaos-control","let-it-rip","this-night"]);

/* ---- pixel logos: drawn once per channel on a 16x16 canvas, shown scaled up with hard pixels ---- */
const logoCache=new Map();
function logoURL(ch){
  if(logoCache.has(ch.id))return logoCache.get(ch.id);
  let spec=LOGO_OF[ch.id]||"tv", swap="";
  if(Array.isArray(spec)){swap=spec[1]||"";spec=spec[0]}
  let u="";
  try{
    const g=(GLYPHS[spec]||GLYPHS.tv).split("/"), cv=document.createElement("canvas");cv.width=cv.height=16;
    const x=cv.getContext("2d");
    x.fillStyle="#08070a";x.fillRect(1,0,14,16);x.fillRect(0,1,16,14);
    x.fillStyle=`hsl(${gfxHue(ch)},85%,60%)`;x.fillRect(2,1,12,14);x.fillRect(1,2,14,12);
    x.fillStyle="#17161b";x.fillRect(2,2,12,12);
    g.forEach((row,y)=>{for(let k=0;k<12;k++){let c=row[k];if(!c||c===".")continue;
      for(let s=0;s<swap.length;s+=2)if(swap[s]===c){c=swap[s+1];break}
      x.fillStyle=PICO[c]||"#fff";x.fillRect(k+2,y+2,1,1)}});
    u=cv.toDataURL("image/png");
  }catch(e){}
  logoCache.set(ch.id,u);return u;
}
const logoImg=ch=>`<img class="lg" alt="" width="16" height="16" src="${logoURL(ch)}">`;

/* ---- cable box: LED channel readout, LAST channel, channel-change static ---- */

function setLED(num){const el=$("barnum");el.textContent=num;el.dataset.ghost=String(num).replace(/[0-9]/g,"8")}
$("lastBtn").onclick=()=>{if(lastCh>=0&&CHANNELS[lastCh])tune(lastCh);else toast("No last channel yet. Change the channel once first.")};
const sfx={ctx:null,on:store("voidcable.sfx")!=="0"};
function sfxInit(){if(sfx.ctx||!sfx.on)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC)sfx.ctx=new AC()}catch(e){}}
function sfxZap(){
  if(!sfx.on||!soundOn||!sfx.ctx)return;
  try{
    const c=sfx.ctx;if(c.state==="suspended")c.resume();
    const n=Math.floor(c.sampleRate*.2), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=c.createBufferSource(), g=c.createGain();g.gain.value=.06;s.buffer=b;s.connect(g);g.connect(c.destination);s.start();
  }catch(e){}
}

/* ---- picture + cabinet settings (saved on this device) ---- */
const look={crt:store("voidcable.crt")||"soft", skin:{night:"night",wood:"wood",cream:"cream"}[store("voidcable.skin")]||"night"};
function applyLook(){
  document.body.dataset.crt=look.crt;document.body.dataset.skin=look.skin;roomDirty();
  document.querySelectorAll("#crtSeg .btn").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.crt===look.crt)));
  document.querySelectorAll("#skinSeg .btn").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.skin===look.skin)));
  document.querySelectorAll("#sfxSeg .btn").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.sfx==="1")===sfx.on)));
}
$("crtSeg").addEventListener("click",e=>{const b=e.target.closest("[data-crt]");if(!b)return;look.crt=b.dataset.crt;store("voidcable.crt",look.crt);applyLook()});
$("skinSeg").addEventListener("click",e=>{const b=e.target.closest("[data-skin]");if(!b)return;look.skin=b.dataset.skin;store("voidcable.skin",look.skin);applyLook()});
const rxSeg=()=>document.querySelectorAll("#reactSeg .btn").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.rx==="1")!==hideReacts)));rxSeg();
$("reactSeg").addEventListener("click",e=>{const b=e.target.closest("[data-rx]");if(!b)return;hideReacts=b.dataset.rx==="0";store("voidcable.hideReacts",hideReacts?"1":"0");rxSeg()});
document.querySelector(".newlist").addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(!b)return;$("newModal").hidden=true;if(b.dataset.f==="cast"){tvSheet();return}showView(b.dataset.f);if(b.dataset.f==="tv"){$("dragHint").hidden=false;setTimeout(()=>{$("dragHint").hidden=true},6000)}});
$("sfxSeg").addEventListener("click",e=>{const b=e.target.closest("[data-sfx]");if(!b)return;sfx.on=b.dataset.sfx==="1";store("voidcable.sfx",sfx.on?"1":"0");if(sfx.on&&soundOn)sfxInit();applyLook()});
$("menuBtn").onclick=()=>{sheetClose();$("menuModal").hidden=false;pollLoad()};
$("menuClose").onclick=()=>{$("menuModal").hidden=true};
$("menuNew").onclick=()=>{sheetClose();openNew()};
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.hidden=true}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")["menuModal","cardModal","newModal"].forEach(id=>{$(id).hidden=true})});

/* ---- category chips over the channel list ---- */
let catFilter="all";
function catOk(c){return catFilter==="all"||(catFilter==="fav"?favs.has(c.id):catFilter==="new"?NEW_IDS.has(c.id):(CAT_OF[c.id]||"tv")===catFilter)}
function renderChips(){
  const used=new Set(DIAL.map(c=>CAT_OF[c.id]||"tv"));
  const html=CATS.filter(([k])=>k==="all"||k==="fav"||k==="new"||used.has(k)).map(([k,t])=>`<button type="button" data-cat="${k}" aria-pressed="${k===catFilter}">${t}</button>`).join("");
  document.querySelectorAll(".chips").forEach(el=>{el.innerHTML=html});
}
document.addEventListener("click",e=>{const b=e.target.closest(".chips [data-cat]");if(!b)return;catFilter=b.dataset.cat;renderChips();wallBuild();if(view==="guide")renderListings()});

/* ---- channel card: what a channel is, what's on now and next ---- */
let cardI=-1;
function cardRows(c){
  if(!isTape(c))return `<div class="row on"><time>On now</time><span>${esc(guideNow(c)||c.blurb)}</span></div>`;
  const sc=guideSched[c.id];
  if(!sc)return gridFail.has(c.id)?`<div class="row"><time>--:--</time><span>Off the air right now. Try again in a few minutes.</span></div>`
    :`<div class="row"><time>…</time><span>Loading the schedule…</span></div>`;
  const w=whereNow(sc), out=[];let k=w.i, st=Date.now()-w.offset*1000, g=0;
  while(out.length<5&&g++<sc.segs.length*2){const s=sc.segs[k];
    if(!s.isBreak)out.push(`<div class="row${out.length?"":" on"}"><time>${out.length?fmtClock(new Date(st)):"On now"}</time><span>${esc(s.title)}</span></div>`);
    st+=s.dur*1000;k=(k+1)%sc.segs.length}
  return out.join("");
}
function cardFill(){
  const c=CHANNELS[cardI];if(!c)return;
  $("ccList").innerHTML=cardRows(c);
  $("ccFav").textContent=favs.has(c.id)?"Remove favorite":"Add to favorites";
  $("ccTune").textContent=cardI===cur?"You're watching it":"Tune in";
}
function openCard(i){
  const c=CHANNELS[i];if(!c)return;cardI=i;
  $("ccLogo").src=logoURL(c);$("ccNum").textContent=c.year?"On the time dial":`Channel ${c.num}`;$("ccName").textContent=c.name;
  $("ccCat").textContent=(CAT_LABEL[CAT_OF[c.id]]||"Television")+(NEW_IDS.has(c.id)?", new":"")+(c.season?", in season":"");
  $("ccBlurb").textContent=c.blurb||"";
  cardFill();$("cardModal").hidden=false;
  const target=c.type==="prime"?primeTarget(primeBlock()):c;
  if(isTape(c)&&!guideSched[c.id]&&target)
    getSchedule(target).then(s=>{guideSched[c.id]=s}).catch(()=>markDead(c.id)).then(()=>{if(cardI===i&&!$("cardModal").hidden)cardFill();renderGuide()});
}
$("chicon").onclick=()=>openCard(cur);
$("ccClose").onclick=()=>{$("cardModal").hidden=true};
$("ccTune").onclick=()=>{$("cardModal").hidden=true;if(cardI!==cur&&cardI>=0)tune(cardI);showView("tv")};
$("ccFav").onclick=()=>{const c=CHANNELS[cardI];if(!c)return;favs.has(c.id)?favs.delete(c.id):favs.add(c.id);store("voidcable.favs",JSON.stringify([...favs]));cardFill();renderGuide()};
$("ccShare").onclick=async()=>{
  const c=CHANNELS[cardI];if(!c)return;const url=location.origin+"/#"+c.id, text=`CH ${c.num} ${c.name} on VOID CABLE`;
  if(navigator.share){try{await navigator.share({title:"VOID CABLE",text,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(url);toast("🔗 Link copied: "+url)}catch(e){toast("🔗 "+url)}
};

/* ---- what's new: shown once per update, and from the menu ---- */
const WHATS_NEW="2026-12-23";
function openNew(){
  const list=CHANNELS.map((c,i)=>[c,i]).filter(([c])=>NEW_IDS.has(c.id));
  $("newList").innerHTML=list.map(([c,i])=>`<button class="newrow" type="button" data-i="${i}">${logoImg(c)}<span><b>${esc(c.num)} ${esc(c.name)}</b><span>${esc(c.blurb)}</span></span></button>`).join("");
  $("newModal").hidden=false;
}
$("newList").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(!b)return;$("newModal").hidden=true;tune(+b.dataset.i);showView("tv")});
$("newClose").onclick=()=>{$("newModal").hidden=true};
$("newGo").onclick=()=>{$("newModal").hidden=true;showView("wall")};

/* ---- poll (Netlify Function): one vote per device, change it any time ---- */
const POLL={id:"next-channel-1", q:"Which channel should we build next?",
  opts:["SOAP DISH: 80s daytime soaps","SPORTS REPLAY: classic games with the ads","BRITCOM NIGHT: British comedy off PBS","THE DOCKET: People's Court and Judge Wapner","TRUCK STOP: monster trucks and motorsports"]};
const poll={data:null,busy:false};
function pollShow(){
  const d=poll.data, counts=d&&Array.isArray(d.counts)?d.counts:[], total=counts.reduce((a,b)=>a+(+b||0),0), mine=d&&Number.isInteger(d.mine)?d.mine:-1;
  $("pollQ").textContent=POLL.q;
  $("pollOpts").innerHTML=POLL.opts.map((o,i)=>{const n=+counts[i]||0, pct=total?Math.round(n/total*100):0;
    return `<button class="poll-opt${i===mine?" mine":""}" type="button" data-opt="${i}"><i style="width:${d?pct:0}%"></i><span>${esc(o)}</span><b>${d?(i===mine?"✓ ":"")+pct+"%":""}</b></button>`}).join("");
  $("pollNote").textContent=!d?"Loading votes…":d.off?"Voting is offline right now. Try again later.":mine>=0?`${total} vote${total===1?"":"s"} so far. Tap another to change yours.`:`${total} vote${total===1?"":"s"} so far. Tap one to vote.`;
}
async function pollLoad(){
  pollShow();
  if(location.protocol==="file:")return;
  try{
    const r=await fetch(`/api/poll?poll=${POLL.id}&id=${encodeURIComponent(clientId)}`,{cache:"no-store"});
    if(!r.ok||!/json/.test(r.headers.get("content-type")||""))throw 0;
    poll.data=await r.json();
  }catch(e){poll.data={off:true,counts:[]}}
  pollShow();
}
$("pollOpts").addEventListener("click",async e=>{
  const b=e.target.closest("[data-opt]");if(!b||poll.busy||(poll.data&&poll.data.off))return;
  poll.busy=true;
  try{
    const r=await fetch("/api/poll",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({poll:POLL.id,opt:+b.dataset.opt,id:clientId})});
    if(!r.ok)throw 0;poll.data=await r.json();pollShow();toast("Vote counted. Thanks!");
  }catch(err){toast("Couldn't count that vote. Try again in a moment.")}
  finally{poll.busy=false}
});

/* ---- CH 1, VOID GUIDE: listings for every channel scroll by on their own, with music. Tap a row to tune in. ---- */
const pv={raf:0,y:0,last:0,h:0,speed:.016,timer:null,rendered:0,nSched:-1,promoK:-1};
function pvCells(c,t0,t1){
  if(c.type==="youtube"&&!c.series)return [{s:t0,e:t1,title:ytTitles[c.id]||c.blurb}];
  if(isTape(c)&&c.type!=="prime"&&gridFail.has(c.id)&&!guideSched[c.id])return [{s:t0,e:t1,title:"Off the air right now",dim:true}];
  return cellsFor(c,t0,t1)||[{s:t0,e:t1,title:c.blurb||"",dim:true}];
}
function pvRender(){
  const tn=Date.now(), t0=Math.floor(tn/1800000)*1800000, t1=t0+90*60000, pct=t=>Math.max(0,Math.min(100,(t-t0)/(t1-t0)*100));
  $("pvHead").innerHTML=`<span>${esc(new Date().toLocaleDateString([], {weekday:"short"}).toUpperCase())}</span>`+[0,1,2].map(k=>`<span>${fmtClock(new Date(t0+k*1800000))}</span>`).join("");
  const rows=CHANNELS.map((c,i)=>{
    if(c.type==="guide"||c.hidden)return "";
    const cells=pvCells(c,t0,t1).map(k=>{const l=pct(k.s), r=pct(k.e);if(r-l<6)return "";
      return `<span class="pv-cell${k.dim?" dim":""}" style="left:${l.toFixed(2)}%;width:calc(${(r-l).toFixed(2)}% - .5cqw)">${esc(k.title)}</span>`}).join("");
    return `<button class="pv-row" type="button" data-i="${i}"><span class="pv-ch"><b>${esc(c.num)}</b>${esc(gfxShort(c))}</span><span class="pv-line">${cells}</span></button>`}).join("");
  $("pvRows").innerHTML=rows+rows;   /* doubled, so the scroll loops without a seam */
  pv.h=$("pvRows").scrollHeight/2;
  const first=$("pvRows").firstElementChild;if(first&&first.offsetHeight)pv.speed=first.offsetHeight/2300;
  pv.rendered=tn;pv.nSched=Object.keys(guideSched).length;
}
function pvPromo(){
  const d=new Date(), h=d.getHours();
  $("pvTime").textContent=`${h%12||12}:${String(d.getMinutes()).padStart(2,"0")}:${String(d.getSeconds()).padStart(2,"0")}`;
  $("pvDate").textContent=d.toLocaleDateString([], {weekday:"long",month:"short",day:"numeric"}).toUpperCase();
  const list=DIAL.filter(c=>c.type!=="guide"), k=Math.floor(Date.now()/8000)%list.length;
  if(k===pv.promoK)return;pv.promoK=k;
  const c=list[k];let on="";const sc=guideSched[c.id];
  if(sc){const w=whereNow(sc);if(!w.seg.isBreak)on=w.seg.title}
  $("pvLogo").src=logoURL(c);$("pvPNum").textContent=`ON CHANNEL ${c.num}`;$("pvPName").textContent=c.name;
  $("pvPText").textContent=on?`Now: ${on}`:(c.blurb||"");
}
function pvFrame(ts){
  if(mode!=="guide")return;
  const dt=Math.min(100,ts-(pv.last||ts));pv.last=ts;
  if(pv.h>0){pv.y+=dt*pv.speed;if(pv.y>=pv.h)pv.y-=pv.h;$("pvRows").style.transform=`translate3d(0,${(-pv.y).toFixed(1)}px,0)`}
  pv.raf=requestAnimationFrame(pvFrame);
}
function pvStop(){cancelAnimationFrame(pv.raf);clearInterval(pv.timer);pv.timer=null}
async function pvTune(ch,tk){
  mode="guide";$("pvview").hidden=false;setSnow(false);hideMsg();
  clearTimeout(osdTimer);osd.style.opacity=0;   // the channel readout would sit on top of the guide's promo panel
  pv.promoK=-1;pvRender();pvPromo();pv.last=0;pvStop();pv.raf=requestAnimationFrame(pvFrame);
  pv.timer=setInterval(()=>{
    if(mode!=="guide")return;
    pvPromo();
    if(Date.now()-pv.rendered>30000||(Object.keys(guideSched).length!==pv.nSched&&Date.now()-pv.rendered>4000))pvRender();
  },1000);
  setNow({title:"What's on, on every channel", sub:"Listings scroll by on their own. Tap a row to tune in."});
  loadNetwork();
  const wxCh=CHANNELS.find(c=>c.type==="weather");
  if(wxCh&&wxCh.music)wxMusic(wxCh,tk);
}
$("pvRows").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)tune(+b.dataset.i)});
/* === /lineup + look v2 === */

