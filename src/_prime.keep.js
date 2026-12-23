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
