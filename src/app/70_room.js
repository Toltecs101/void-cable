/* ================= THE ROOM =================
   The TV sits in a pixel-art living room, and the picture is the light source: a few times a second the video is shrunk to a
   handful of pixels and that color is thrown across the walls, the shelf and the backs of everybody's heads.
   Units in this file are art pixels (one is room.S screen pixels). The picture is only drawn to a canvas, never read back. */
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
const room={S:3,W:0,H:0,geo:null,base:null,emis:[],theme:"den",year:0,dirty:true,L:mk(1,1),T:mk(8,6),T0:mk(32,24),G:mk(64,48),M:null,last:0,warm:0};
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const xmas=(()=>{const d=new Date(),m=d.getMonth()+1;return m===12||(m===1&&d.getDate()<=2)})();
/* wall, pattern, trim, floor, rug, couch, couch shade, pattern kind */
const THEMES={
  den:["#5b7268","#667f74","#7a5636","#6b4a34","#8c4238","#9c5a32","#74401f","diamond"],
  anime:["#675a96","#7467a6","#3f3a5c","#5c4a55","#3f5f8f","#3d6b8a","#2b4d66","panel"],
  toons:["#c79a4c","#d5ab5c","#a8623a","#9a6a40","#4f8f8a","#c8553d","#9b3b2a","dots"],
  movies:["#7d3a3c","#8a4648","#4b2a24","#573628","#3a2a3c","#5a3550","#3f2438","diamond"],
  music:["#46608f","#5270a2","#2f3a55","#4a4458","#8a4a78","#b0702f","#83501f","wave"],
  weird:["#8a6a3c","#7a5c32","#5a4022","#6a5a3a","#6a7a3a","#7f8a3f","#5c652c","wood"],
  learn:["#7b8f68","#879c74","#6a5334","#74573a","#a08048","#54759a","#3c5774","stripe"],
  sports:["#55749a","#6182a9","#44546a","#6b5a48","#8f3f3a","#4a4e5c","#343743","stripe"],
  live:["#4f7281","#5a7f8f","#3b4a52","#5a4a44","#47606e","#8c6a4a","#674b31","panel"],
  y50:["#83b0a2","#93c0b2","#a9583f","#8a6444","#c98a6a","#c46f58","#97503d","atomic"],
  y60:["#c98a4a","#d99c5b","#7a4a2a","#7c5636","#c0602c","#8a9a3f","#66732b","flower"],
  y70:["#8d5a2c","#7c4c22","#5a3416","#7a4a2c","#d08a2a","#b8692a","#8a4a1a","wood"],
  y80:["#7a6aa0","#8878b0","#d87aa0","#6a5a78","#4a9a9a","#d06a8a","#a04a68","grid"],
  y90:["#5b8f92","#69a0a3","#8a5a9a","#7a6a5a","#7a4a9a","#4a6a9a","#354f78","squiggle"],
  y00:["#93a3af","#9fafbb","#6a727a","#8a7a68","#6a7a8a","#5a5e68","#42454e","stripe"]};
function roomFor(ch){
  const cat=CAT_OF[ch.id]||"den";
  const t=ch.year?"y"+(ch.year<1960?"50":ch.year>=2000?"00":String(ch.year).slice(2,3)+"0"):THEMES[cat]?cat:"den";
  room.hue=gfxHue(ch);
  if(t!==room.theme){room.theme=t;room.dirty=true}
}
function roomDirty(){room.dirty=true}
addEventListener("resize",()=>{room.dirty=true;layoutTV()});

/* size the picture in whole art pixels, so the cabinet drawn around it lines up */
function layoutTV(){
  const st=$("stage"), full=wide();
  const S=full?Math.max(3,Math.min(6,Math.round(innerHeight/300))):3;room.S=S;
  document.documentElement.style.setProperty("--s",S+"px");
  const avail=st.clientWidth;let w;
  if(full){const h=innerHeight-66-S*16-112-(S*27+56)+12;w=Math.min(Math.floor((avail-S*24)/S),Math.floor(h/S*4/3))}
  else w=Math.floor(avail/S)-14;
  w=Math.max(80,w-w%4);
  const el=$("tvset");el.style.width=w*S+"px";el.style.height=Math.round(w*.75)*S+"px";
  $("deck").style.width=(full?Math.min(w+12,Math.round(avail/S)-16):w+8)*S+"px";
  document.documentElement.style.setProperty("--tvb",Math.round(el.getBoundingClientRect().bottom+scrollY+S*10)+"px");
}

function roomBuild(){
  const S=room.S, r=$("stage").getBoundingClientRect(), rel=e=>{const b=$(e).getBoundingClientRect();return {x:Math.round((b.left-r.left)/S),y:Math.round((b.top-r.top)/S),w:Math.round(b.width/S),h:Math.round(b.height/S)}};
  const W=Math.ceil(r.width/S), H=Math.ceil(r.height/S);if(W<20||H<20)return;
  room.W=W;room.H=H;const c=$("room");c.width=W;c.height=H;c.style.width=W*S+"px";c.style.height=H*S+"px";
  room.L=mk(Math.ceil(W/2),Math.ceil(H/2));
  const sc=rel("tvset"), dk=rel("deck"), cab={x:sc.x-5,y:sc.y-5,w:sc.w+10,h:sc.h+14};
  const floor=dk.y+dk.h+3;room.geo={sc,dk,cab,floor};room.emis=[];
  const b=room.base=mk(W,H), g=b.getContext("2d"), P=THEMES[room.theme], R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x|0,y|0,w|0,h|0)};
  const E=(x,y,w,h,col,o={})=>room.emis.push({x:x|0,y:y|0,w,h,col,...o}), rnd=mulberry(seedOf(room.theme+W));
  /* wall */
  R(0,0,W,floor,P[0]);wallpaper(g,W,floor,P[7],P[1],rnd);
  R(0,floor-7,W,7,P[2]);R(0,floor-7,W,1,mix(P[2],"#ffffff",.25));R(0,floor-1,W,1,mix(P[2],"#000000",.45));
  /* floor and rug */
  R(0,floor,W,H-floor,P[3]);for(let y=floor+3;y<H;y+=5)for(let x=(y*7)%23;x<W;x+=23)R(x,y,9+((x*3+y)%9),1,mix(P[3],"#000000",.16));
  const rx=Math.max(4,cab.x-22), rw=W-rx*2;R(rx,floor+4,rw,H-floor-4,P[4]);R(rx+2,floor+6,rw-4,H-floor-6,mix(P[4],"#ffffff",.12));R(rx+4,floor+8,rw-8,H-floor-8,P[4]);
  for(let x=rx+8;x<rx+rw-8;x+=8)R(x,floor+10,4,1,mix(P[4],"#ffffff",.3));
  /* furniture on wide screens */
  const side=cab.x;
  if(side>=46){roomWindow(R,E,Math.round(side/2)-21,Math.max(18,cab.y+2),42,56,P,rnd);roomShelf(R,E,W-Math.round(side/2)-22,floor-104,44,104,P,rnd);
    if(xmas)roomTree(R,E,Math.round(side/2)-18,floor-54+8,rnd);else roomPlant(R,Math.round(side/2)-8,floor-26);
    roomPoster(R,W-Math.round(side/2)-14,Math.max(12,floor-104-46),28,38,rnd)}
  else if(side>=22&&xmas)roomTree(R,E,2,floor-46,rnd);
  /* stand */
  const wood=mix(P[2],"#8a5a34",.5), sx=dk.x-4, sw=dk.w+8, sy=cab.y+cab.h;
  R(sx,sy,sw,floor-sy+2,wood);R(sx,sy,sw,2,mix(wood,"#ffffff",.22));R(sx,floor+1,sw,1,"#00000088");for(let y=sy+5;y<floor;y+=6)R(sx+2+(y%11),y,sw-10,1,mix(wood,"#000000",.12));
  R(sx+2,floor+2,4,4,mix(wood,"#000000",.4));R(sx+sw-6,floor+2,4,4,mix(wood,"#000000",.4));
  R(dk.x-1,dk.y-1,dk.w+2,dk.h+2,"#0b0a0d");
  /* the set */
  const K={night:["#34323b","#55525f","#1b1a20"],wood:["#7d4d26","#a86f3c","#4a2a12"],cream:["#cfc4ab","#ece3cd","#94896f"]}[look.skin]||["#34323b","#55525f","#1b1a20"];
  const q=cab;R(q.x+2,q.y,q.w-4,q.h,K[0]);R(q.x,q.y+2,q.w,q.h-4,K[0]);R(q.x+1,q.y+1,q.w-2,q.h-2,K[0]);R(q.x+2,q.y,q.w-4,1,K[1]);R(q.x+1,q.y+1,1,1,K[1]);R(q.x+q.w-2,q.y+1,1,1,K[1]);R(q.x,q.y+2,1,q.h-6,K[1]);
  R(q.x+2,q.y+q.h-2,q.w-4,2,K[2]);R(q.x+q.w-1,q.y+2,1,q.h-4,K[2]);
  if(look.skin==="wood")for(let y=q.y+3;y<q.y+q.h-2;y+=3)for(let x=q.x+2+(y*5)%13;x<q.x+q.w-6;x+=17)R(x,y,7,1,mix(K[0],"#000000",.18));
  R(sc.x-3,sc.y-2,sc.w+6,sc.h+4,"#111014");R(sc.x-2,sc.y-3,sc.w+4,sc.h+6,"#111014");R(sc.x-1,sc.y-1,sc.w+2,sc.h+2,"#050406");
  const cy=q.y+q.h-7;for(let x=q.x+8;x<q.x+Math.min(46,q.w*.42);x+=2)for(let y=cy;y<cy+4;y+=2)R(x,y,1,1,K[2]);
  R(q.x+q.w-24,cy,5,4,K[2]);R(q.x+q.w-24,cy,5,1,K[1]);R(q.x+q.w-16,cy,5,4,K[2]);R(q.x+q.w-16,cy,5,1,K[1]);
  E(q.x+q.w-7,cy+1,2,2,"#4dff8a");
  /* rabbit ears */
  const roomy=side>=46, ax=roomy?q.x+Math.round(q.w*.5):Math.round(W*.47);R(ax-4,q.y-3,9,3,"#25242b");R(ax-3,q.y-4,7,1,"#4a4854");
  for(let k=0;k<(roomy?15:9)&&q.y-5-k>1;k++){R(ax-2-Math.round(k*(roomy?.85:.7)),q.y-5-k,1,1,"#b9b6c4");R(ax+2+Math.round(k*.6),q.y-5-k,1,1,"#b9b6c4")}
  /* December: a string of lights along the top of the set */
  if(xmas){const cols=["#ff5a48","#ffc24a","#59e08a","#58a8ff","#ff7ad0"];let i=0;for(let x=q.x+4;x<q.x+q.w-3;x+=6,i++){const sag=[0,1,2,1][i%4];R(x,q.y-1+sag*0,6,1,"#1d3a28");E(x+2,q.y+sag*0,2,2,cols[i%5],{tw:i})}}
  room.cat={x:roomy?q.x+Math.round(q.w*.72):ax+11,y:q.y};
  /* falloff mask for the glow */
  if(!room.M){const m=room.M=mk(64,48), mg=m.getContext("2d");mg.save();mg.scale(1,.75);const gr=mg.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(.45,"rgba(0,0,0,.62)");gr.addColorStop(.75,"rgba(0,0,0,.2)");gr.addColorStop(1,"rgba(0,0,0,0)");mg.fillStyle=gr;mg.fillRect(0,0,64,64);mg.restore()}
  const cc=$("couch"), cr=$("couchwrap").getBoundingClientRect();cc.width=Math.ceil(cr.width/S);cc.height=Math.ceil(cr.height/S);cc.style.width=cc.width*S+"px";cc.style.height=cc.height*S+"px";
  room.dirty=false;seatLayout();
}
function mix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("")}
function wallpaper(g,W,H,kind,c,rnd){
  g.fillStyle=c;const R=(x,y,w,h)=>g.fillRect(x,y,w,h);
  if(kind==="diamond")for(let y=0;y<H;y+=12)for(let x=(y/12%2)*8;x<W;x+=16){R(x+3,y,2,1);R(x+2,y+1,4,1);R(x+1,y+2,6,1);R(x+2,y+3,4,1);R(x+3,y+4,2,1)}
  if(kind==="panel")for(let x=0;x<W;x+=18){R(x,0,1,H);R(x+4,8,10,H-26)}
  if(kind==="dots")for(let y=2;y<H;y+=8)for(let x=(y>>3)%2*5;x<W;x+=10)R(x,y,3,3);
  if(kind==="wave")for(let x=0;x<W;x++)for(let y=6;y<H;y+=14)R(x,y+Math.round(Math.sin(x/5)*3),1,2);
  if(kind==="wood")for(let x=0;x<W;x+=14){R(x,0,2,H);for(let y=(x*3)%19;y<H;y+=19)R(x+5+(y%5),y,1,9)}
  if(kind==="stripe")for(let x=0;x<W;x+=10)R(x,0,4,H);
  if(kind==="atomic")for(let y=6;y<H;y+=22)for(let x=(y/22|0)%2*13+4;x<W;x+=26){R(x-4,y,9,1);R(x,y-4,1,9);R(x-2,y-2,1,1);R(x+2,y-2,1,1);R(x-2,y+2,1,1);R(x+2,y+2,1,1)}
  if(kind==="flower")for(let y=6;y<H;y+=16)for(let x=(y/16|0)%2*9+4;x<W;x+=18){R(x-1,y-4,3,3);R(x-4,y-1,3,3);R(x+2,y-1,3,3);R(x-1,y+2,3,3)}
  if(kind==="grid"){for(let x=0;x<W;x+=12)R(x,0,1,H);for(let y=0;y<H;y+=12)R(0,y,W,1)}
  if(kind==="squiggle")for(let y=6;y<H;y+=17)for(let x=(y*5)%21;x<W;x+=27){R(x,y,3,2);R(x+3,y-2,3,2);R(x+6,y,3,2);R(x+9,y-2,3,2);R(x+16,y+6,3,3)}
}
function roomWindow(R,E,x,y,w,h,P,rnd){
  const t=new Date().getHours()+new Date().getMinutes()/60, day=t>=7.5&&t<17, dusk=(t>=6&&t<7.5)||(t>=17&&t<18.5), trim=mix(P[2],"#ffffff",.35);
  R(x-3,y-3,w+6,h+6,trim);R(x-5,y+h+3,w+10,3,mix(trim,"#000000",.2));R(x-2,y-2,w+4,h+4,"#0a0c18");
  const sky=day?["#6fa8d8","#9cc8e4","#cfe3ea"]:dusk?["#3a3a78","#9a5a80","#e8946a"]:["#0d1230","#172048","#25305e"];
  sky.forEach((c,i)=>E(x,y+Math.round(h*i/3),w,Math.ceil(h/3),c,{dim:day?.9:.8}));
  if(!day)for(let i=0;i<16;i++)E(x+1+rnd()*(w-2),y+1+rnd()*h*.6,1,1,"#cfd6ff",{tw:i*3,slow:1});
  if(!day){E(x+w-13,y+6,6,8,"#f3ecc8");E(x+w-14,y+7,8,6,"#f3ecc8")}
  if(room.theme==="anime"){                                     // rooftops and neon
    let bx=x;while(bx<x+w){const bw=5+Math.floor(rnd()*8), bh=12+Math.floor(rnd()*24);E(bx,y+h-bh,Math.min(bw,x+w-bx),bh,"#12142c");
      for(let yy=y+h-bh+2;yy<y+h-2;yy+=4)for(let xx=bx+1;xx<Math.min(bx+bw,x+w)-1;xx+=3)if(rnd()<.45)E(xx,yy,1,2,rnd()<.3?"#7fe0ff":"#ffd27a");bx+=bw+1}
    E(x+8,y+h-24,3,12,"#ff4f9a",{tw:5});E(x+w-12,y+h-17,8,3,"#4fe8ff",{tw:9});
  }else{
    const roof=day?"#5a4a4a":"#0a0e20";E(x,y+h-9,w,9,roof);for(let k=0;k<9;k++)E(x+6+k,y+h-9-k,18-k*2,1,roof);E(x+12,y+h-7,3,3,day?"#cfe3ea":"#ffcf7a");
    if(room.theme==="movies"){for(let k=0;k<22;k++)E(x+w-8-(k>>1),y+h-10-k,1,1,"#060812");for(let k=0;k<10;k++)E(x+w-14-k,y+h-20-(k>>1),1,1,"#060812")}
  }
  E(x+(w>>1)-1,y,2,h,mix(trim,"#000000",day?.3:.72));E(x,y+(h>>1)-1,w,2,mix(trim,"#000000",day?.3:.72));
  const cur=mix(P[5],"#ffffff",.12);R(x-8,y-7,w+16,3,mix(P[2],"#000000",.3));[[x-8,8],[x+w,8]].forEach(([cx,cw])=>{for(let k=0;k<cw;k++)R(cx+k,y-4,1,h+10-(k%3),k%3?cur:mix(cur,"#000000",.25))});
  room.sky=day?[150,175,190,.34]:dusk?[170,110,110,.22]:[60,80,150,.2];
}
function roomShelf(R,E,x,y,w,h,P,rnd){
  const wood=mix(P[2],"#7a4f2e",.55), dark=mix(wood,"#000000",.5);R(x,y,w,h,wood);R(x+2,y+2,w-4,h-4,dark);
  const cols=["#c9463c","#e2a23c","#3f8f6a","#3f6fae","#8a5aa8","#d8d2c2","#26252c","#26252c","#26252c"];
  for(let r=0;r<4;r++){const sy=y+2+r*25, fy=sy+22;R(x,fy,w,3,wood);R(x,fy,w,1,mix(wood,"#ffffff",.2));
    if(r===1){R(x+5,fy-13,17,13,"#3b3944");R(x+5,fy-13,17,1,"#5a5766");E(x+7,fy-10,8,3,"#ff6a3a");R(x+17,fy-10,3,3,"#1b1a20");R(x+17,fy-5,3,3,"#1b1a20");E(x+28,fy-15,5,11,"#ff5aa0",{lava:1});R(x+27,fy-4,7,4,"#c9c4b4");R(x+28,fy-17,5,2,"#c9c4b4");continue}
    let bx=x+3;while(bx<x+w-6){const gap=rnd()<.1;if(gap){bx+=4;continue}const bh=15+Math.floor(rnd()*3), c=cols[Math.floor(rnd()*cols.length)];R(bx,fy-bh,3,bh,c);R(bx,fy-bh+3,3,4,mix(c,"#ffffff",.55));R(bx+2,fy-bh,1,bh,mix(c,"#000000",.3));bx+=3+(rnd()<.2?1:0)}}
}
function roomPoster(R,x,y,w,h,rnd){
  const h1=room.hue||200, hs=(h,s,l)=>`hsl(${h%360} ${s}% ${l}%)`;R(x-1,y-1,w+2,h+2,"#e8e2d2");R(x,y,w,h,hs(h1,45,32));
  R(x,y+h*.62,w,h*.38,hs(h1+30,50,22));for(let k=0;k<11;k++)R(x+w/2-k,y+h*.2+k,k*2,1,hs(h1+180,70,62));for(let k=0;k<11;k++)R(x+w/2-11+k,y+h*.2+11+k,(11-k)*2,1,hs(h1+180,70,48));
  R(x+3,y+h-9,w-6,3,"#e8e2d2");R(x+6,y+h-5,w-12,1,"#e8e2d2");
}
function roomPlant(R,x,y){R(x+3,y+16,11,10,"#b0613a");R(x+2,y+14,13,3,"#c97a4e");[[8,0,14],[4,4,11],[12,3,12],[1,8,7],[15,8,7]].forEach(([lx,ly,lh])=>{for(let k=0;k<lh;k++)R(x+lx+(lx<8?-1:1)*((k*k)>>5)*-1,y+ly+k,2,1,k%3?"#4f8a4a":"#6aa85c")})}
function roomTree(R,E,x,y,rnd){
  const cols=["#ff5a48","#ffc24a","#59e08a","#58a8ff","#ff7ad0"];R(x+16,y+44,4,8,"#5a3a22");R(x+11,y+48,14,5,"#a83a34");
  for(let t=0;t<3;t++)for(let k=0;k<17;k++){const wd=4+k*(1+t*.28)|0;R(x+18-(wd>>1),y+4+t*12+k,wd,1,k>14?"#24563a":"#2f6f48")}
  let i=0;for(let t=0;t<3;t++)for(let k=4;k<17;k+=4){const wd=4+k*(1+t*.28)|0;for(let q=-1;q<=1;q++){E(x+18+q*(wd>>1)*.7,y+4+t*12+k,1.6,1.6,cols[i%5],{tw:i});i++}}
  E(x+17,y,3,5,"#ffe07a",{tw:2,slow:1});E(x+16,y+2,5,1,"#ffe07a",{tw:2,slow:1});
}

/* the tiny copy of the picture that lights everything. Blended over the last one, so cuts glow over instead of strobing. */
function sampleLight(ts){
  const T=room.T.getContext("2d"), Z=room.T0.getContext("2d");let ok=false;
  if(cast.on||inPiP()){const im=stillImg(liveStill(CHANNELS[cur]));if(imgOK(im)){try{Z.drawImage(im,0,0,32,24);ok=true}catch(e){}}}
  else if(!snowOn&&(mode==="video"||mode==="tape")&&vid.readyState>=2&&vid.videoWidth){try{Z.drawImage(vid,0,0,32,24);ok=true}catch(e){}}
  if(!ok){
    if(snowOn){for(let i=0;i<24;i++){const v=70+Math.random()*90|0;Z.fillStyle=`rgb(${v},${v},${v+12})`;Z.fillRect(i%6*6,(i/6|0)*6,6,6)}}
    else if(mode){const h=mode==="guide"?235:mode==="weather"?222:room.hue||210;for(let i=0;i<12;i++){const n=Math.sin(ts/900+i*2.1)+Math.sin(ts/370+i*5.3);Z.fillStyle=`hsl(${h+n*14} 62% ${46+n*9}%)`;Z.fillRect(i%4*8,(i/4|0)*8,8,8)}}
    else{Z.fillStyle="#000";Z.fillRect(0,0,32,24)}
  }
  T.globalAlpha=calm()?.08:.3;T.drawImage(room.T0,0,0,8,6);T.globalAlpha=1;
  if(fsElement()||document.body.classList.contains("tvmode")){const a=$("amb").getContext("2d");a.imageSmoothingEnabled=true;a.drawImage(room.T,0,0,16,12)}
}
function roomFrame(ts){
  requestAnimationFrame(roomFrame);
  if(document.hidden||ts-room.last<80)return;room.last=ts;
  const full=fsElement()||document.body.classList.contains("tvmode");
  if(document.body.classList.contains("remotemode")||(view!=="tv"&&!full))return;
  sampleLight(ts);
  if(!full){
    if(scrollY>innerHeight)return;
    if(room.dirty||!room.base)roomBuild();if(!room.base)return;
    const {W,H,geo:{sc},L,T,G,M}=room, l=L.getContext("2d"), g=G.getContext("2d"), sky=room.sky;
    g.globalCompositeOperation="copy";g.imageSmoothingEnabled=true;g.drawImage(T,0,0,64,48);g.globalCompositeOperation="lighter";g.drawImage(T,0,0,64,48);g.globalCompositeOperation="destination-in";g.drawImage(M,0,0);
    l.globalCompositeOperation="source-over";l.fillStyle=sky?"#2a2838":"#262430";l.fillRect(0,0,L.width,L.height);
    if(sky&&geoSide()){const k=l.createRadialGradient(0,L.height*.4,2,0,L.height*.4,L.width*.5);k.addColorStop(0,`rgba(${sky[0]},${sky[1]},${sky[2]},${sky[3]})`);k.addColorStop(1,"rgba(0,0,0,0)");l.globalCompositeOperation="lighter";l.fillStyle=k;l.fillRect(0,0,L.width,L.height)}
    l.globalCompositeOperation="lighter";
    const put=(kx,ky,dy,a)=>{const w=sc.w*kx/2,h=sc.h*ky/2;l.globalAlpha=a;l.drawImage(G,(sc.x+sc.w/2)/2-w/2,(sc.y+sc.h/2)/2-h/2+dy,w,h)};
    put(3.4,3.2,0,.75);put(1.75,1.9,0,.95);put(2,1.1,sc.h*.36,.8);l.globalAlpha=1;
    const x=$("room").getContext("2d");x.imageSmoothingEnabled=true;x.globalCompositeOperation="source-over";x.drawImage(room.base,0,0);
    x.globalCompositeOperation="multiply";x.drawImage(L,0,0,W,H);x.globalCompositeOperation="source-over";
    for(const e of room.emis){
      let a=e.dim||1;if(e.tw!=null)a=calm()?.9:e.slow?.55+.45*Math.sin(ts/1400+e.tw):.45+.55*Math.max(0,Math.sin(ts/700+e.tw*1.9));
      x.globalAlpha=a;x.fillStyle=e.col;x.fillRect(e.x,e.y,e.w,e.h);
      if(e.lava){x.fillStyle="#ffc0de";x.fillRect(e.x+1,e.y+Math.round(4+3*Math.sin(ts/1700)),3,3);x.fillRect(e.x+2,e.y+Math.round(6-4*Math.sin(ts/2300)),2,2)}
    }
    x.globalAlpha=1;drawCat(x,ts);
  }
  drawCouch(ts,full);
}
const geoSide=()=>room.geo&&room.geo.cab.x>=46;
/* Void, the house cat. Sleeps on the set because it's warm. Wakes up when people react. */
let catUp=0;
function drawCat(x,ts){
  const c=room.cat;if(!c)return;const up=ts<catUp, X=c.x, Y=c.y, R=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(X+a,Y+b,w,h)}, br=Math.sin(ts/900)>0?1:0, B="#16131c", hi="#3a3348";
  R(2,-6-br,15,6+br,B);R(1,-4,17,4,B);R(3,-7-br,11,1,hi);
  const hy=up?-13:-8;R(13,hy,9,7,B);R(13,hy-2,2,2,B);R(20,hy-2,2,2,B);R(14,hy-1,7,1,hi);
  if(up){R(15,hy+2,2,2,"#9dff6a");R(19,hy+2,2,2,"#9dff6a")}else{R(15,hy+4,2,1,"#4a4258");R(19,hy+4,2,1,"#4a4258")}
  const f=Math.sin(ts/(up?160:1300))*2|0;R(-3,-2+f,5,2,B);R(-5,-4+f*2,3,3,B);
}

/* ================= THE COUCH =================
   One head per person watching this channel right now. Yours has the marker; tap it to change your look. Nothing here is made up:
   if you're alone, you're alone (with the cat). A look is four characters: hair style, hair color, shirt, skin. */
const HAIR=["#2c2230","#4a2e20","#7a4a28","#b5702f","#dcb45c","#c2413a","#3f78d0","#d968a4","#cfcac2","#4f9a6a"], SHIRT=["#b5483c","#3f6aa8","#4a8a5c","#c9923a","#6f55a0","#8f8a80","#2f3a4a","#c06a8a"], SKIN=["#f0c8a0","#d8a074","#a8704a","#6e4630"];
const LOOKS=12;
let myLook=store("voidcable.look")||"";
if(!/^[0-9a-c][0-9][0-7][0-3]$/.test(myLook)){const r=mulberry(seedOf(clientId+"look"));myLook=[Math.floor(r()*LOOKS).toString(36),Math.floor(r()*HAIR.length),Math.floor(r()*SHIRT.length),Math.floor(r()*SKIN.length)].join("");store("voidcable.look",myLook)}
const seats={list:[{w:"me",l:myLook,me:true,x:0}],ch:null,A:mk(1,1),R:mk(1,1),hint:store("voidcable.lookhint")!=="1"};
function seatsFrom(list,ch){
  const others=(list||[]).filter(s=>s&&!s.me&&/^[0-9a-c][0-9][0-7][0-3]$/.test(s.l||"")).slice(0,14);
  seats.ch=ch;seats.list=[{w:"me",l:myLook,me:true,x:0,up:0},...others.map(o=>({w:o.w,l:o.l,x:0,up:0}))];seatLayout();
}
function seatLayout(){
  const W=$("couch").width||120, gap=W<170?21:26, room4=Math.max(1,Math.floor((W-26)/gap));
  seats.extra=Math.max(0,seats.list.length-room4);
  seats.list.forEach((s,i)=>{s.off=i>=room4;const k=i===0?0:(i%2?1:-1)*Math.ceil(i/2);s.x=Math.round(W/2+(k+((Math.min(seats.list.length,room4)%2)?0:-.5))*gap)});
  const me=seats.list[0], b=$("mySeat").style;b.left=(me.x-10)*room.S+"px";b.width=21*room.S+"px";b.top=8*room.S+"px";b.height=24*room.S+"px";
  $("couchMore").hidden=!seats.extra;$("couchMore").textContent="+"+seats.extra;$("couchMore").setAttribute("aria-label",`and ${seats.extra} more watching`);
}
function seatCheer(who){
  let s=seats.list.find(x=>x.w===who&&!x.off);if(!s){const o=seats.list.filter(x=>!x.me&&!x.off);s=o[Math.floor(Math.random()*o.length)]||seats.list[0]}
  s.up=performance.now()+900;catUp=performance.now()+2600;
  return {x:s.x*room.S-14,y:-6};
}
function head(g,x,y,look,t,up){
  const st=parseInt(look[0],36), hc=HAIR[+look[1]], sh=SHIRT[+look[2]], sk=SKIN[+look[3]], hd=mix(hc,"#000000",.28), hl=mix(hc,"#ffffff",.16), R=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
  if(up){R(-11,-20,3,12,sh);R(9,-20,3,12,sh);R(-11,-23,3,3,sk);R(9,-23,3,3,sk)}
  R(-9,-5,19,6,sh);R(-7,-7,15,2,sh);R(-9,-5,19,1,mix(sh,"#ffffff",.18));
  R(-2,-9,5,3,sk);R(-7,-15,2,4,sk);R(6,-15,2,4,sk);
  const cap=(a,b)=>{R(-4,-21,9,1,a);R(-5,-20,11,2,a);R(-6,-18,13,6,a);R(-5,-12,11,2,a);R(-4,-10,9,1,b);R(-6,-14,1,2,b);R(6,-14,1,2,b)};
  if(st===2){R(-7,-25,15,3,hc);R(-9,-22,19,9,hc);R(-8,-13,17,2,hd);R(-6,-26,13,1,hl);return}
  cap(hc,hd);R(-3,-21,7,1,hl);
  if(st===1){R(-7,-16,15,12,hc);R(-6,-4,13,1,hd);R(0,-15,1,10,hd)}
  if(st===3){R(-1,-17,3,3,"#e8e2d2");R(-1,-14,3,9,hc);R(0,-5,2,2,hd)}
  if(st===4){R(-3,-26,7,5,hc);R(-2,-27,5,1,hl)}
  if(st===5){const b=SHIRT[(+look[2]+3)%8];R(-6,-20,13,7,b);R(-5,-22,11,2,b);R(-6,-14,13,2,mix(b,"#ffffff",.25));R(-1,-24,3,2,"#e8e2d2")}
  if(st===6){const b=SHIRT[(+look[2]+1)%8];R(-6,-20,13,6,b);R(-4,-22,9,2,b);R(-5,-14,11,2,mix(b,"#000000",.3));R(-2,-16,5,2,sk)}
  if(st===7){R(-7,-20,1,4,"#d8d3c6");R(7,-20,1,4,"#d8d3c6");R(-5,-23,11,1,"#d8d3c6");R(-6,-22,2,2,"#d8d3c6");R(5,-22,2,2,"#d8d3c6");R(-9,-17,3,6,"#c9463c");R(7,-17,3,6,"#c9463c")}
  if(st===8){[[-8,-19,4],[-6,-25,5],[-1,-28,7],[4,-25,5],[7,-19,4]].forEach(([a,b,h])=>{R(a,b,3,h,hc);R(a+1,b-1,1,1,hl)})}
  if(st===9){R(-11,-16,5,8,hc);R(7,-16,5,8,hc);R(-7,-16,2,2,"#e06a8a");R(6,-16,2,2,"#e06a8a")}
  if(st===10){R(-1,-26,3,14,"#e84f6a");R(0,-27,1,1,"#ff9ab0")}
  if(st===11){R(-6,-24,4,4,"#2a2630");R(3,-24,4,4,"#2a2630");R(-5,-23,2,2,"#e88aa8");R(4,-23,2,2,"#e88aa8")}
}
function drawCouch(ts,full){
  const cv=full?$("fscouch"):$("couch");if(full){if(cv.hidden)return;const w=screenEl.clientWidth, h=screenEl.clientHeight, k=Math.max(3,Math.round(h/150));cv.width=Math.ceil(w/k);cv.height=36;cv.style.height=36*k+"px"}
  const W=cv.width,H=cv.height;if(W<20)return;
  if(seats.A.width!==W||seats.A.height!==H){seats.A=mk(W,H);seats.R=mk(W,H)}
  const A=seats.A.getContext("2d"), R=seats.R.getContext("2d"), P=THEMES[room.theme], top=full?H-3:31, px=(a,b,w,h,c)=>{A.fillStyle=c;A.fillRect(a,b,w,h)};
  A.clearRect(0,0,W,H);
  const sx=full?W/2-($("couch").width||W)/2:0;
  for(const s of seats.list){if(s.off)continue;const j=ts<(s.up||0)?Math.abs(Math.sin((s.up-ts)/110))*4|0:0, bob=!calm()&&Math.sin(ts/1300+s.x)>.6?1:0;head(A,Math.round(sx+s.x),top+3-j+bob,s.l,ts,ts<(s.up||0))}
  /* the couch goes in front of them */
  if(!full){px(5,top,W-10,H-top,P[5]);px(8,top-1,W-16,1,P[5]);px(0,top+6,11,H,P[5]);px(W-11,top+6,11,H,P[5]);px(1,top+5,9,1,P[5]);px(W-10,top+5,9,1,P[5]);
    for(let x=22;x<W-14;x+=Math.max(24,Math.round((W-20)/5)))px(x,top+3,1,H,P[6]);px(11,top+6,1,H,P[6]);px(W-12,top+6,1,H,P[6]);for(let x=9;x<W-9;x+=6)px(x,top+2,3,1,mix(P[5],"#ffffff",.14))}
  /* top edges catch the picture's color */
  R.globalCompositeOperation="copy";R.drawImage(seats.A,0,0);R.globalCompositeOperation="destination-out";R.drawImage(seats.A,0,1);
  R.globalCompositeOperation="source-in";R.imageSmoothingEnabled=true;R.drawImage(room.T,0,0,W,H);
  A.globalCompositeOperation="source-atop";A.fillStyle=full?"rgba(4,3,8,.97)":"rgba(9,7,16,.5)";A.fillRect(0,0,W,H);
  A.globalAlpha=full?0:.16;A.imageSmoothingEnabled=true;A.globalCompositeOperation="source-atop";if(!full)A.drawImage(room.T,0,0,W,H*2);A.globalAlpha=1;A.globalCompositeOperation="source-over";
  const x=cv.getContext("2d");x.globalCompositeOperation="copy";x.drawImage(seats.A,0,0);x.globalCompositeOperation="lighter";x.globalAlpha=full?.4:.72;x.drawImage(seats.R,0,0);x.globalAlpha=1;
  if(!full){const me=seats.list[0], y=top-29-(Math.sin(ts/400)>0?1:0);if(seats.list.length>1||seats.hint){x.globalCompositeOperation="source-over";x.fillStyle="#ffb84d";x.fillRect(me.x-2,y,5,1);x.fillRect(me.x-1,y+1,3,1);x.fillRect(me.x,y+2,1,1)}}
}
$("mySeat").onclick=()=>lookSheet();
$("lookHint").onclick=()=>lookSheet();
function lookSheet(){
  seats.hint=false;store("voidcable.lookhint","1");$("lookHint").hidden=true;
  const sw=(n,list)=>`<div class="sw" data-k="${n}">${list.map((c,i)=>`<button type="button" data-v="${i}" aria-label="Choice ${i+1}" aria-pressed="${+myLook[n]===i}" style="background:${c}"></button>`).join("")}</div>`;
  const draw=()=>{const c=$("lookCv");if(!c)return;const g=c.getContext("2d");g.clearRect(0,0,34,34);head(g,16,33,myLook,0,false)};
  sheetOpen("Your seat on the couch",`<div class="lookbox"><canvas id="lookCv" width="34" height="34"></canvas><div><p>This is how other people see you from behind. No name, no account.</p><div class="lookarrows"><button class="btn" type="button" data-st="-1" aria-label="Previous style">◀</button><span>Hair</span><button class="btn" type="button" data-st="1" aria-label="Next style">▶</button></div></div></div>
    <h3>Hair color</h3>${sw(1,HAIR)}<h3>Shirt</h3>${sw(2,SHIRT)}<h3>Skin</h3>${sw(3,SKIN)}`);
  const set=(k,v)=>{myLook=myLook.slice(0,k)+v+myLook.slice(k+1);seats.list[0].l=myLook;store("voidcable.look",myLook);draw();clearTimeout(seats.save);seats.save=setTimeout(()=>{hbLast=0;heartbeat()},1200)};
  $("sheetBody").onclick=e=>{
    const a=e.target.closest("[data-st]");if(a){set(0,((parseInt(myLook[0],36)+ +a.dataset.st+LOOKS)%LOOKS).toString(36));return}
    const b=e.target.closest("[data-v]");if(b){const row=b.closest("[data-k]");row.querySelectorAll("button").forEach(q=>q.setAttribute("aria-pressed",String(q===b)));set(+row.dataset.k,b.dataset.v)}
  };
  draw();
}
