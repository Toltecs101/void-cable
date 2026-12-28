/* VOID CABLE core: the channel lineup and the code that turns archive.org searches into schedules.
   Shared by the page (tools/build.mjs inlines it) and by netlify/functions/lineup.mts, so both build the same thing.
   No DOM in this file. */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function seedOf(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function shuffleSeeded(arr,seed){const r=mulberry(seed);for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function parseLen(v){if(v==null)return 0;if(typeof v==="number")return v;const s=String(v);let m;
  if((m=s.match(/(\d+):(\d+):(\d+(?:\.\d+)?)/)))return +m[1]*3600+ +m[2]*60+ +m[3];
  if((m=s.match(/(\d+):(\d+(?:\.\d+)?)/)))return +m[1]*60+ +m[2];
  if((m=s.match(/([\d.]+)\s*s\b/)))return +m[1];
  return parseFloat(s)||0}
const encPath = p => p.split("/").map(encodeURIComponent).join("/");
const https = u => String(u).replace(/^http:/,"https:").replace(/ /g,"%20");

/* ================= CHANNELS: edit to make your own =================
   type: archive (archive.org) · nasa (NASA video library) · youtube (playlist, or series:[...] played in order)
         radio (Radio Browser tag) · weather (Open-Meteo + jazz from archive.org) · guide · prime
   ids: hand-picked archive.org items ({id, all:true} takes the item as is, skipping the search filters)   */
/* helpers for the searches below: TAPE_Q = "taped off TV" (a VHS Vault item, or a title that says so); YRS = any year in a range */
const TAPE_Q='(collection:(vhsvault) OR title:("with commercials") OR title:(WOC) OR title:(broadcast) OR title:(airing) OR title:(VHS) OR title:(recording))';
/* T(archive.org item, what to call it, which file to take): one hand-picked tape */
const T=(id,show,only)=>({id,all:true,show,only}), GRIM="The Grim Adventures of Billy & Mandy";
const YRS=(a,b)=>{const y=[];for(let i=a;i<=b;i++)y.push(i);return `(year:[${a} TO ${b}] OR title:(${y.join(" OR ")}))`};
const CHANNELS = [
  {id:"void-prime", num:"7", name:"VOID PRIME", type:"prime", icon:"⭐", blurb:"Real TV hours, Eastern time. Cartoons at dawn, anime after midnight."},
  {id:"after-hours", num:"54", name:"AFTER HOURS", type:"archive", minDur:600, breaks:"cn00s", icon:"🌙", blurb:"Past midnight. The cartoons got weird.",
   q:'(title:("adult swim") OR subject:("adult swim") OR title:("[adult swim]")) AND mediatype:movies'},
  {id:"toon-time", num:"2", name:"TOON TIME", type:"archive", exclude:/(banned|censored)/i, icon:"🥫", blurb:"Popeye, Betty Boop and the rubber-hose gang.",
   maxYear:1975, q:'(collection:(animationandcartoons) OR subject:(cartoon) OR subject:(cartoons) OR subject:(animation) OR subject:(animated)) AND mediatype:movies AND (title:(Popeye) OR title:("Betty Boop") OR title:(Fleischer) OR title:("Felix the Cat") OR title:("Merrie Melodies") OR title:("Looney Tunes") OR title:(Superman))'},
  {id:"kids-club", num:"4", name:"KIDS CLUB", type:"archive", icon:"🧃", blurb:"Saturday mornings, taped off the network.",
   q:'(title:("Fox Kids") OR title:("Kids WB") OR title:("Kids\' WB") OR title:("One Saturday Morning") OR title:("Disney Afternoon") OR title:("ABC Saturday")) AND mediatype:movies'},
  {id:"action-block", num:"24", name:"ACTION BLOCK", type:"archive", maxYear:2008, breaks:"toonami", icon:"⚡", blurb:"Toonami, 1997 to 2008. Whole afternoons, from the very first block, commercials and all.",
   // off-air Toonami broadcast tapes (English, with original commercials) + a filtered search for more
   ids:["toonami1999","1999-fall-toonami-tape-o.-converted","2000-fall-toonami-tape-c.-converted","toonami_202204","YuYuHakusho1","Toonami_SD_Gundam_Force",
        "2007-cartoon-network-one-piece-broadcast-bad-girls","ToonamiDBZTenchiCardcaptor","dbz-cell","outlaw-star-toonami","toonami-vhs-recording-circa-2001-reupload",
        "toonami-may-20-2006-co","toonami-naruto-and-adult-swim-tape-2007-2008","2025-07-10-10-19-57-1",
        /* added Dec 2026: whole blocks with the breaks left in */
        "full-1st-ever-toonami-block-3-17-96","toonami-april-1997-woc","moltar-era-toonami-april-29-1999","ToonamiSMReBootAndDBZJuly14th1999WOC","cn-toonami-block-2000","toonami-2000-woc",
        "toonami-full.movie","toonami-villaintines-day-february-14th-2001-woc-incomplete","toonamitrappedinhyperspacewoc","Toonami-April-2004-vhs","monday-1-toonami-rlv-g",
        "toonami-1998-full-episodes-with-commercials","toonami-2005-full-episodes-with-commercials","toonami-dbz-transformation-vhs-capture","toonami-tape-3",
        "yt-5s.com-toonami-rising-sun-saturday-morning-cartoons-2000-full-episodes-with-commercials-480p"].map(id=>({id,all:true})),
   limit:32, q:'(title:(Toonami) OR subject:(Toonami)) AND (title:(WOC) OR title:(VHS) OR title:(broadcast) OR title:(airing) OR title:(recording)) AND mediatype:movies'},
  /* Hand-picked recordings off American TV, chosen from their descriptions and stills. A search here mostly turned up promo clips. */
  {id:"cartoon-2000s", rev:2, num:"25", name:"CARTOON BLOCK '00s", type:"archive", limit:24, minDur:420, breaks:"cn00s", icon:"📺", blurb:"Cartoon Network after school, 2000 to 2007. Dexter, the Powerpuff Girls, Ed, Edd n Eddy, Courage and Foster's.",
   ids:[T("CN000611WOC"),T("CN001402WOC"),T("cartoon-network-2-19-2001-1"),T("cartoon-network-june-20-2000-woc"),T("cartoon-network-december-18-2006-woc"),T("CN1CNCity"),
        T("feb601","Cow and Chicken, Dexter's Laboratory and more"),T("Powerpuff_Girls_Cartoon_Network_WOC_2000-02","The Powerpuff Girls"),T("cn-jbvo-toonheads-2000","JBVO and ToonHeads"),
        T("13th-annual-fancy-anvil-awards-cartoon-network-2002","The 13th Annual Fancy Anvil Awards"),T("2001-10-31-cartoon-network","Night of the Living Doo"),
        T("cn-nov-19-2003-woc-recording","Ed, Edd n Eddy, Samurai Jack and more"),T("fosters-class-of-3000-camp-lazlo_202610","Foster's Home, Camp Lazlo and more"),
        T("courage-cow-and-chicken-the-emperors-new-school-x-2-een-e-the-proud-family-x-4-b","Courage, Cow and Chicken and more"),
        T("brandy-and-mr.-whiskers-american-dragon-fosters-x-3-ed-edd-n-eddy-atomic-betty-c","Foster's Home, Ed, Edd n Eddy and more"),
        T("brandy-and-mr.-whiskers-x-2-same-fosters-camp-lazlo-catscratch-danny-phantom-ed-","Foster's Home, Camp Lazlo and more"),
        T("tape-1-superdog-jimmy-to-end-aug-05-deinterlaced","Krypto the Superdog, Jimmy Neutron and more"),T("cnnick","The Powerpuff Girls, Hey Arnold! and more"),T("blank-vhs-cn-2000s"),T("2023-06-26-02-56-16")]},
  {id:"endsville", num:"75", name:"ENDSVILLE", type:"archive", limit:12, breaks:"cn00s", icon:"🪦", blurb:"Billy & Mandy, all day long. Off Cartoon Network from premiere night in 2003 to the last movie.",
   ids:[T("cartoon-netowkr-summer-2004",GRIM),T("cartoon-network-2003-and-2004-with-mucha-lucha-billy-and-mandy-woc-vhs",GRIM,/Premiere \(June 13/),
        T("4-14-billy-and-mandy-save-christmas","Billy & Mandy Save Christmas"),T("billy-and-mandys-big-boogey-adventure","Billy & Mandy's Big Boogey Adventure"),
        T("wrath-of-the-spider-queen","Billy & Mandy: Wrath of the Spider Queen"),T("underfist-halloween-bash-2008-ant","Underfist: Halloween Bash")]},
  {id:"cartoon-fridays", num:"76", name:"CARTOON FRIDAYS", type:"archive", limit:12, breaks:"cn00s", icon:"🥤", blurb:"Friday nights on Cartoon Network, 2000 to 2006. New episodes, the hosts, and nobody making you go to bed.",
   ids:[T("cartoon-cartoon-fridays-mayor-hosts-november-24-2000-full-broadcast-tape","Cartoon Cartoon Fridays"),T("cartoon-cartoon-fridays-2001-2002-full-episodes-with-commercials","Cartoon Cartoon Fridays"),
        T("cartoon-cartoon-fridays-big-pick-2001-full-episodes-with-commercials","Cartoon Cartoon Fridays: The Big Pick"),T("cartoon-network-october-1-2004-woc_202509","Cartoon Network Fridays"),
        T("SmokesVHSTape1036","Ed, Edd n Eddy, Kids Next Door and more",/Disc 2/),T("cartoon-network-2003-and-2004-with-mucha-lucha-billy-and-mandy-woc-vhs","Mucha Lucha! and Billy & Mandy",/March 2004/),
        T("cartoon-network-fridays-spirited-grimm-juniper","Spirited Away, Billy & Mandy and Juniper Lee"),T("cartoonnetworksummer-2005kickoff","Summer 2005 Kickoff")]},
  {id:"one-saturday", num:"78", name:"ONE SATURDAY", type:"archive", limit:14, icon:"☀️", blurb:"Recess, Pepper Ann, Doug and The Weekenders off ABC, then Toon Disney and Disney Channel till dinner.",
   ids:[T("vts011_20200326","Disney's One Saturday Morning"),T("vts-01-1_20261027_0909","The Weekenders and Recess"),T("2004-toon-disney-chip-n-dales-doug-pepper-ann","Rescue Rangers, Doug and Pepper Ann"),
        T("old-cartoons-woc-vol.-269-toon-disney-2004-6-more-hours-h-264","Darkwing Duck, TaleSpin and more"),T("old-cartoons-woc-vol.-268-toon-disney-2004-6-hours-h-264","Toon Disney"),
        T("disneychanneljuly252002","The Parent Trap II and So Weird",/Disney Channel - July/),T("vts-01-1_20260901","Lilo & Stitch, Boy Meets World and more"),
        T("thebuzzonmaggieandbrandymr.whiskers","The Buzz on Maggie and Brandy & Mr. Whiskers"),T("lilostitchtank","Lilo & Stitch: The Series")]},
  {id:"slime-time", rev:2, num:"31", name:"SLIME TIME", type:"archive", minDur:600, limit:24, icon:"🟢", blurb:"Nicktoons, 1993 to 2007. Hey Arnold!, Rocko, CatDog, Invader Zim and SpongeBob. Get slimed.",
   ids:[T("vts-01-1_20261027","Hey Arnold!"),T("MP2Sep231939200Mpeg2video","Hey Arnold! and CatDog"),T("nicktoons-network-1","Rocko, Hey Arnold!, Invader Zim and more"),T("tape-59-ren-stimpy","The Ren & Stimpy Show"),
        T("nick-october-5th-2001-totallytwistedtelly-spongebob-invader-zim-kablam","SpongeBob, Invader Zim and KaBlam!"),T("nickelodeon-march-1st-2002-woc","SpongeBob SquarePants"),T("spongebob-house-party","SpongeBob's House Party"),
        T("nick-june2000","SpongeBob SquarePants and CatDog",/nick-june18/),T("vts-01-1_20260323","Jimmy Neutron, SpongeBob and more"),T("nickelodeon-nicktoons-2001-woc","Nicktoons Wild Hair Day"),
        T("nickelodeon-1998-rugrats","Rugrats"),T("2026-01-04-17-43-44-1","Rugrats and The Wild Thornberrys"),T("vts-01-1_20260516_0606","SNICK"),T("kids-choice-catdogrugrats","Kids' Choice Awards 1998"),
        T("nickelodeon-july-august96-complete","Muppet Babies, Beetlejuice and more"),T("nick050893"),T("1993-nickelodeon-nick-news-salute-your-shorts-rugrats-doug-ren-stimpy-are-you-af","Salute Your Shorts, Doug, Ren & Stimpy and more")]},
  {id:"anime-04", num:"56", name:"ANIME NIGHT", type:"archive", breaks:"toonami", icon:"🌸", blurb:"English dubs off Toonami and Adult Swim. Stay up late.",
   // Only tapes recorded off US Toonami / Adult Swim broadcasts, so every episode is the English dub. No open search here.
   ids:[{id:"2004-adult-swim-witch-hunter-robin",all:true},{id:"inuyasha-on-adult-swim",all:true},"zzAdultSwimBroadcasts",
        {id:"ToonamiDBZTenchiCardcaptor",all:true},{id:"outlaw-star-toonami",all:true},{id:"sailormoontape1",all:true},
        {id:"toonami-vhs-recording-circa-2001-reupload",all:true},{id:"dbz-cell",all:true},{id:"inuyasha-sept-2003",all:true},
        /* added Dec 2026 */
        {id:"blue-gender-ep-1-6.ia",all:true},{id:"adult-swim-complete-broadcast-woc-11-30-2002",all:true},{id:"classic-adult-swim-vhs-gundam-0080-ms-gundam-outlaw-star-digimon",all:true},
        {id:"myopic-vhs-no-03",all:true},{id:"myopic-vhs-no-06",all:true},{id:"2021-11-10-17-08-35",all:true},{id:"toonami-adult-swim-tape-may-and-june-2004",all:true},
        {id:"20241109-215649",all:true},{id:"gundam-0083-ep-3",all:true}], limit:24,
   match:/(inuyasha|witch hunter|fullmetal|ghost in the shell|bebop|lupin|case closed|trigun|big o\b|s-cry-ed|scryed|rurouni|kenshin|blue gender|gundam|wolf'?s rain|paranoia agent|samurai champloo|evangelion|outlaw star|hellsing|gantz|ergo proxy|eureka seven|kikaider|golden boy|tenchi|yu ?yu hakusho)/i,
   exclude:/(futurama|family guy|aqua teen|athf|sealab|brak|home movies|space ghost|harvey birdman|robot chicken|venture bros|squidbillies|king of the hill|simpsons|tom goes|perfect hair|code geass|death note|promo|bump|next -)/i},
  {id:"swim-uploads", num:"55", name:"SWIM UPLOADS", type:"youtube", icon:"🐟", blurb:"Straight off Adult Swim's YouTube.",
   playlist:"UUgPClNr5VSYC3syrDUIlzLw", slot:600},
  {id:"night-glow", num:"101", name:"NIGHT GLOW", type:"youtube", icon:"🌴", blurb:"George Clanton, straight off his official channel. Turn it up.",
   playlist:"UU6C01HYjoHZFNElj8WDjMWw", slot:300},
  {id:"cable-access", num:"11", name:"CABLE ACCESS", type:"archive", maxYear:2005, exclude:/(graduat|commencement|spelling bee|kimball school|recital|mothers day|public hearing|council|board of|commission|fincomm|committee|trustees|selectm[ae]n|town meeting|planning|bronxtalk|school board)/i, icon:"📼", blurb:"2 AM public access. Someone is doing… something.",
   q:'(title:("public access") OR subject:("public access") OR title:("cable access") OR title:("community access") OR title:("access television")) AND ('+YRS(1975,2004)+' OR '+TAPE_Q+') AND mediatype:movies'},
  {id:"creature-feature", num:"202", name:"CREATURE FEATURE", type:"archive", icon:"🧛", blurb:"A horror host, a monster movie, and the wisecracks.",
   q:'(subject:("horror host") OR title:("Commander USA") OR title:("Joe Bob") OR title:("Svengoolie") OR title:("Elvira") OR title:("Creature Feature")) AND mediatype:movies'},
  {id:"weather", num:"8", name:"WEATHER ON THE 8s", type:"weather", icon:"⛅", blurb:"The local forecast and smooth jazz, forever.",
   music:['(title:("weather channel") AND (music OR jazz)) AND mediatype:audio','(title:("weatherstar") OR title:("weatherscan")) AND mediatype:audio','subject:("smooth jazz") AND mediatype:audio']},
  {id:"mission-control", num:"62", name:"MISSION CONTROL", type:"nasa", icon:"🚀", blurb:"Liftoffs, spacewalks and mission footage.",
   q:["launch","spacewalk","apollo","mars rover"]},
  {id:"cereal-hours", num:"5", name:"CEREAL HOURS", type:"archive", maxYear:2004, icon:"🥣", blurb:"Saturday morning off the TV, ads and all.",
   q:'(title:("saturday morning") AND (cartoons OR commercials)) AND mediatype:movies'},
  {id:"video-hits", num:"30", name:"VIDEO HITS", type:"archive", maxYear:2000, icon:"🎸", blurb:"Late-night music videos off worn-out VHS.",
   q:'(title:("Friday Night Videos") OR title:("120 Minutes") OR title:("Headbangers Ball") OR title:("Night Flight")) AND mediatype:movies'},
  {id:"commercial-break", num:"77", name:"COMMERCIAL BREAK", type:"archive", icon:"💰", blurb:"Nothing but ads and station IDs.",
   q:'(title:("commercials") AND (vhs OR 1980s OR 1990s OR "commercial break")) AND mediatype:movies'},
  {id:"homeroom", num:"95", name:"HOMEROOM", type:"archive", exclude:/(puberty|menstru|\bsex)/i, maxYear:1985, icon:"✏️", blurb:"Mid-century classroom films. Sit up straight.",
   q:'collection:(prelinger) AND (subject:(education) OR subject:(etiquette) OR subject:(social guidance))'},
  {id:"smooth-fm", num:"88.1", name:"SMOOTH FM", type:"radio", icon:"🎷", blurb:"Live smooth jazz from around the world.", tag:"smooth jazz"},
  {id:"retro-fm", num:"98.7", name:"RETRO FM", type:"radio", icon:"📻", blurb:"Live 80s stations, still on the air.", tag:"80s"},
  {id:"night-drive-fm", num:"106.1", name:"NIGHT DRIVE FM", type:"radio", icon:"🌃", blurb:"Live chillout radio for the drive home.", tag:"chillout"},
  /* ---- added Nov 2026 ---- */
  {id:"boombox", num:"21", name:"BOOMBOX", icon:"🎤", type:"archive", maxYear:2002, blurb:"Rap City, Yo! MTV Raps, and the VCR on record.",
   q:'(title:("Rap City") OR title:("Yo! MTV Raps") OR title:("Yo MTV Raps") OR title:("Video Soul") OR title:("Video Music Box") OR (title:("The Box") AND (title:(music) OR title:(video) OR title:(videos) OR title:(channel)))) AND mediatype:movies',
   match:/(rap city|yo!? ?mtv raps|video soul|video music box|the box)/i,
   exclude:/(shut the box|blue ridge|review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tribute|tiktok|lyrics|karaoke|type beat|instrumental|box set|out of the box|jack in the box|xbox)/i},
  {id:"must-see", num:"6", name:"MUST SEE TV", icon:"🛋️", type:"archive", maxYear:2000, blurb:"Thursday night, 1996. Don't touch the remote.",
   q:'(title:("must see tv") OR title:("NBC Thursday") OR title:(TGIF) OR ((title:(NBC) OR title:(ABC) OR title:(CBS) OR title:(FOX)) AND (title:("with commercials") OR title:("original broadcast") OR title:("original airing") OR title:(primetime) OR title:("prime time")) AND (year:[1988 TO 2000] OR title:(1988 OR 1989 OR 1990 OR 1991 OR 1992 OR 1993 OR 1994 OR 1995 OR 1996 OR 1997 OR 1998 OR 1999 OR 2000 OR 1990s)))) AND mediatype:movies',
   match:/(must see|thursday|tgif|with commercials|original (broadcast|airing)|prime ?time|broadcast|airing)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|commercials only|just commercials|ad break|news|sports|football|\bnfl\b)/i},
  {id:"late-late", num:"23", name:"LATE LATE", icon:"🌃", type:"archive", maxYear:2009, blurb:"A monologue, a band, and one more guest before bed.",
   q:'(title:(Letterman) OR title:("Tonight Show") OR title:("Johnny Carson") OR title:(Arsenio) OR title:("Late Night with Conan") OR title:("Conan O\'Brien") OR title:("Late Night with David")) AND mediatype:movies',
   match:/(letterman|tonight show|carson|arsenio|conan o'?brien|late night)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|impersonat|impression|tribute|tiktok|youtube poop|\bytp\b|barbarian|conan exiles|fallon|kimmel|colbert|corden|seth meyers|\b20(1\d|2\d)\b)/i},
  {id:"territory-days", num:"67", name:"TERRITORY DAYS", icon:"💪", type:"archive", maxYear:1992, blurb:"Bingo halls, blood feuds and a local TV studio.",
   q:'(title:("Mid-South") OR title:("Mid South Wrestling") OR title:("World Class Championship") OR title:(WCCW) OR title:("Memphis Wrestling") OR title:("Championship Wrestling") OR title:(NWA) OR title:(AWA) OR title:("Mid-Atlantic") OR title:("Jim Crockett") OR title:("Portland Wrestling") OR title:("Stampede Wrestling")) AND (title:(wrestling) OR subject:(wrestling)) AND mediatype:movies',
   match:/(mid-?south|world class|wccw|memphis|\bnwa\b|\bawa\b|championship wrestling|mid-?atlantic|jim crockett|portland|stampede|territor)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|shoot interview|\bwcw\b|\bwwf\b|\bwwe\b|nitro|monday night|smackdown|\btna\b|impact|\baew\b|\becw\b|powerrr|2k\d\d|video game|gameplay|\b(199[3-9]|20\d\d)\b)/i},
  {id:"morphin-hour", num:"26", name:"MORPHIN HOUR", icon:"⚡", type:"archive", maxYear:2005, blurb:"It's morphin time. Five teens, one giant robot.",
   q:'(title:("Power Rangers") OR title:("Mighty Morphin") OR title:(Ultraman) OR title:("VR Troopers") OR title:(Beetleborgs) OR title:("Super Sentai") OR title:("Masked Rider") OR title:("Big Bad Beetleborgs")) AND mediatype:movies',
   match:/(power rangers|morphin|ultraman|vr troopers|beetleborgs|super sentai|masked rider)/i,
   exclude:/(super legends|dragon force|\bjoe-|critiqu|epis[oó]dio|\bcap \d|trocando|completo|movie all|review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|fan film|remaster(ed)? by|upscal|parody|cosplay|toy|figure|legacy wars|battle for the grid|gameplay|playthrough|let'?s play|\bmmd\b|japanese|\bjp\b|eng(lish)? ?subs?\b|\b20(0[6-9]|[12]\d)\b)/i},
  {id:"shop-at-home", num:"98", name:"SHOP AT HOME", icon:"💎", type:"archive", maxYear:2005, blurb:"Cubic zirconia. Call now, only 400 left.",
   q:'(title:(QVC) OR title:(HSN) OR title:("Home Shopping Network") OR title:("Home Shopping Club") OR title:("shopping channel") OR title:("Shop at Home") OR title:(ValueVision)) AND mediatype:movies',
   match:/(qvc|\bhsn\b|home shopping|shopping channel|shop at home|valuevision)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|haul|try ?on|\bvlog\b|bloopers?|fails?\b|\b20(0[6-9]|[12]\d)\b)/i},
  {id:"action-news", num:"9", name:"ACTION NEWS", icon:"📰", type:"archive", minDur:300, maxYear:2001, blurb:"Live at eleven. Film at eleven. Hair at eleven.",
   q:'(title:(news) OR title:(newscast)) AND (title:("local news") OR title:(newscast) OR title:("eyewitness news") OR title:("action news") OR title:(1980s OR 1990s OR 1980 OR 1981 OR 1982 OR 1983 OR 1984 OR 1985 OR 1986 OR 1987 OR 1988 OR 1989 OR 1990 OR 1991 OR 1992 OR 1993 OR 1994 OR 1995 OR 1996 OR 1997 OR 1998 OR 1999)) AND mediatype:movies',
   // case-sensitive on purpose: K/W call letters (KTLA, WXYZ) must be capitals
   match:/([Ll]ocal [Nn]ews|[Nn]ewscast|NEWSCAST|[Ee]yewitness [Nn]ews|[Aa]ction [Nn]ews|LOCAL NEWS|\b[KW][A-Z]{2,3}(-TV)?\b)/,
   exclude:/(weight watchers|review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|bloopers?|fails?\b|compilation|\bcnn\b|msnbc|fox news|nightly news|world news tonight|evening news|\bbbc\b|\b20(0[2-9]|[12]\d)\b)/i},
  {id:"game-show", num:"14", name:"GAME SHOW", icon:"🎰", type:"archive", maxYear:2005, blurb:"Come on down. No whammies. Survey says…",
   q:'(title:("Price Is Right") OR title:("Press Your Luck") OR title:("Supermarket Sweep") OR title:("Match Game") OR title:("Family Feud") OR title:("Card Sharks") OR title:("Joker\'s Wild") OR title:("Wheel of Fortune") OR title:("Body Language") OR title:("Hollywood Squares")) AND mediatype:movies',
   match:/(price is right|press your luck|supermarket sweep|match game|family feud|card sharks|joker'?s wild|wheel of fortune|body language|hollywood squares)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|\bsnl\b|tiktok|bloopers?|board game|pc game|video game|gameplay|playthrough|let'?s play|\bps[1-5]\b|xbox|\bwii\b|nintendo|\bds\b|mobile|\bapp\b|ubisoft|home game|\b20(0[6-9]|[12]\d)\b)/i},
  {id:"drive-in", rev:2, num:"71", name:"DRIVE-IN", icon:"🚗", type:"archive", strict:true, limit:24, maxYear:1979, minDur:10, maxDur:900, blurb:"Visit the snack bar. Ten minutes till showtime.",
   q:'(title:("drive-in") OR title:("drive in") OR title:(intermission) OR title:(snipe) OR title:("let\'s all go to the lobby") OR subject:("drive-in") OR subject:(intermission)) AND mediatype:movies',
   match:/(drive-? ?in (movie|theat|intermission|snack|ads?\b|spots?|trailer|clock|countdown|promo)|intermission|snipe|lobby|refreshment|concession|snack bar|countdown|trailer)/i,
   exclude:/(halo|quad|freestyle|cs ?source|counter-?strike|montage|\bkills?\b|xbox|playstation|call of duty|game night|no ?scope|archive-snipe|boudoir|pinup|\btoy\b|indoor|bowser|flooding|knights|review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|restaurant|food truck|\bvlog\b|music video|church|sermon|\b(19[89]\d|20\d\d)\b)/i},
  {id:"sign-off", num:"100", name:"STATION SIGN-OFF", icon:"🌙", type:"archive", limit:24, maxYear:2005, maxDur:600, blurb:"The broadcast day is over. Goodnight.",
   q:'(title:("sign off") OR title:("sign-off") OR title:(signoff) OR title:("test pattern") OR title:("Indian head") OR title:("test card") OR title:("station closedown") OR (title:("national anthem") AND (title:(tv) OR title:(station) OR title:(broadcast) OR title:(sign)))) AND mediatype:movies',
   match:/(sign[- ]?off|test pattern|indian head|test card|national anthem|closedown|end of (the )?broadcast day)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|youtube|my channel|analog horror|fake|fictional|fictitious|recreat|mock|minecraft|roblox|\bgta\b|cover|remix|sung by|super bowl|olympics|game)/i},
  {id:"yule-log", num:"120", name:"YULE LOG", icon:"🔥", type:"archive", maxYear:2009, season:{from:"12-01", to:"01-02"}, blurb:"A log, a fire, and carols till New Year's.",
   q:'(title:("yule log") OR title:(fireplace) OR (title:(christmas) AND (title:(special) OR title:(commercials) OR title:(commercial) OR title:(broadcast) OR title:(vhs)))) AND mediatype:movies',
   match:/(yule log|fireplace|christmas|xmas|holiday)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|asmr|\b\d+ ?hours?\b|minecraft|screensaver|animated fireplace|haul|decor|\b20(1\d|2\d)\b)/i},
  {id:"fright-night", num:"203", name:"FRIGHT NIGHT", icon:"🎃", type:"archive", maxYear:2005, season:{from:"10-01", to:"11-02"}, blurb:"Pumpkin specials and spooky ads, taped in October.",
   // horror hosts live on CREATURE FEATURE (202); this one is Halloween specials and spooky commercials only
   q:'(title:(halloween) AND (title:(special) OR title:(commercials) OR title:(commercial) OR title:(broadcast) OR title:(bumpers) OR title:(promos) OR title:(vhs))) AND mediatype:movies',
   match:/(halloween|great pumpkin|spooky|haunted|trick or treat)/i,
   exclude:/(kurumii|two italian|framingham|review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|horror host|elvira|svengoolie|joe bob|commander usa|creature feature|michael myers|carpenter|halloween (ii|iii|4|5|h20|kills|ends|resurrection)|costume ideas|makeup|tutorial|haul|decor|\b20(0[6-9]|[12]\d)\b)/i},
  {id:"parade", num:"111", name:"THANKSGIVING PARADE", icon:"🦃", type:"archive", maxYear:2005, season:{from:"11-20", to:"11-30"}, blurb:"Giant balloons, lip-synced floats, then the turkey.",
   q:'(title:("Thanksgiving Day Parade") OR title:("Macy\'s Thanksgiving") OR title:("Macys Thanksgiving") OR (title:(thanksgiving) AND (title:(parade) OR title:(special) OR title:(commercials) OR title:(broadcast)))) AND mediatype:movies',
   match:/(thanksgiving|parade|turkey)/i,
   exclude:/(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|football|\bnfl\b|recipe|cooking|\bvlog\b|travel|\b20(0[6-9]|[12]\d)\b)/i},
  {id:"nature-hour", num:"38", name:"NATURE HOUR", icon:"🦁", type:"archive", maxYear:1999, blurb:"Lions, whales and a narrator who's seen it all.",
   q:'(title:("wild kingdom") OR title:("national geographic") OR title:(wildlife) OR subject:(wildlife) OR (subject:(nature) AND subject:(documentary)) OR (title:(nature) AND title:(documentary))) AND '+YRS(1955,1999)+' AND mediatype:movies'},
  {id:"bird-up", num:"58", name:"BIRD UP", icon:"🐦", type:"archive", match:/eric andr/i, maxYear:2030, blurb:"A talk show falling apart on purpose. Nobody is safe.",
   q:'(title:("eric andre") OR subject:("eric andre") OR title:("eric andré")) AND mediatype:movies'},
  {id:"swim-action-05", num:"57", name:"SATURDAY ACTION '05", icon:"🗡️", type:"archive", maxYear:2008, breaks:"toonami", blurb:"Adult Swim's anime action block, mid-2000s. FMA, FLCL, Champloo, Inuyasha.", limit:18,
   ids:["rinse-repeat-adult-swim-saturday-ac-tn-2006-full-episodes-with-commercials","adult-swim-saturday-ac-tn-2006-full-episodes-with-commercials","toonami-adult-swim-july-1-2006",
        "toonami-adult-swim-tape-may-and-june-2004","2021-11-10-17-08-35"].map(id=>({id,all:true})),
   q:'(title:("adult swim") OR subject:("adult swim") OR title:("[as]")) AND (title:(anime) OR title:(action) OR title:(block) OR title:(Inuyasha) OR title:(FMA) OR title:("Fullmetal") OR title:(FLCL) OR title:(Champloo) OR title:(Bebop)) AND (year:[2002 TO 2008] OR title:(2002 OR 2003 OR 2004 OR 2005 OR 2006 OR 2007 OR 2008 OR "\'03" OR "\'04" OR "\'05" OR "\'06")) AND mediatype:movies',
   match:/(anime|action block|inuyasha|fullmetal|\bfma\b|flcl|champloo|bebop|s-?cry-?ed|ghost in the shell|wolf'?s rain|blue gender|trigun|big o\b|lupin|case closed|rurouni|kenshin|hellsing|eureka|ergo proxy|gantz|paranoia agent|witch hunter)/i,
   exclude:/(futurama|family guy|aqua teen|athf|sealab|harvey birdman|robot chicken|venture bros|squidbillies|king of the hill|simpsons|tom goes|code geass|death note|dual|japanese|raw)/i},
  {id:"happy-accidents", num:"12", name:"HAPPY ACCIDENTS", type:"youtube", icon:"🎨", art:"lLWEXRAnQd0", slot:1680, blurb:"The Joy of Painting in order, from the official Bob Ross channel. New canvas every 28 minutes.",
   series:[{list:"PLAEQD0ULngi5c9XxQCtE8zGh157RJWH39",name:"The Joy of Painting, season 26",n:13,from:1},{list:"PLAEQD0ULngi6J8P64GAMRZSzucIru0rMG",name:"The Joy of Painting, season 27",n:12,from:1},
     {list:"PLAEQD0ULngi6tej39ptiDqix2wd-W6glj",name:"The Joy of Painting, season 28",n:13,from:1},{list:"PLAEQD0ULngi6c0D5_ELtW5p_NLShDktAN",name:"The Joy of Painting, season 29",n:12,from:1},
     {list:"PLAEQD0ULngi7EkzzzLDl33ibKHMDdUFc0",name:"The Joy of Painting, season 30",n:12,from:1},{list:"PLAEQD0ULngi5PAjhOL-GfvbcQDn2Hujoj",name:"The Joy of Painting, season 31",n:12,from:1}]},
  {id:"satellite", num:"13", name:"SATELLITE OF LOVE", icon:"🤖", type:"archive", maxYear:2004, match:/(mst ?3k|mystery science)/i, exclude:/(rifftrax|pop culture bunker|best of riffs)/i, blurb:"Terrible movies. Three wisecracking silhouettes.",
   q:'(title:("Mystery Science Theater") OR title:(MST3K) OR subject:(MST3K)) AND mediatype:movies'},
  {id:"rerun-city", num:"3", name:"RERUN CITY", icon:"🛋️", type:"archive", maxYear:1979, minDur:900, blurb:"Black-and-white sitcoms and westerns. Laugh track included.",
   q:'collection:(classic_tv) AND mediatype:movies'},
  {id:"midnight-noir", num:"40", name:"MIDNIGHT NOIR", icon:"🕵️", type:"archive", exclude:/(^19\d\d - .+ - |\bvos?e?\b|crimen|asesino| - (el|la|los|las|un|una) |espa[nñ]ol)/i, maxYear:1965, blurb:"Rain, cigarette smoke and a dame in trouble.",
   q:'collection:(film_noir OR Film_Noir) AND mediatype:movies', minDur:2400},
  {id:"static-zone", num:"47", name:"THE STATIC ZONE", icon:"👽", type:"archive", maxYear:1975, blurb:"Flying saucers on strings and 1950s panic.",
   q:'collection:(SciFi_Horror) AND mediatype:movies'},
  {id:"silent-hour", num:"19", name:"SILENT HOUR", icon:"🎩", type:"archive", maxYear:1935, blurb:"No talking. Just piano and pratfalls.",
   q:'(collection:(silent_films) OR subject:("silent film")) AND mediatype:movies'},
  {id:"kung-fu", num:"36", name:"KUNG FU THEATER", icon:"🥋", type:"archive", maxYear:1985, blurb:"Dubbed punches, Saturday afternoon.",
   q:'(subject:("kung fu") OR subject:("martial arts") OR title:("kung fu")) AND collection:(feature_films) AND mediatype:movies'},
  {id:"monday-night", num:"66", name:"MONDAY NIGHT WAR", icon:"🤼", type:"archive", maxYear:2002, exclude:/(\bpromo\b|rise and fall|gameplay)/i, blurb:"Steel chairs, mean promos, real VHS.",
   q:'(title:(WCW) OR title:("WWF") OR title:(Nitro) OR title:("Monday Night Raw") OR title:("Saturday Night\'s Main Event")) AND mediatype:movies'},
  {id:"sweat-tape", num:"33", name:"SWEAT TAPE", icon:"🤸", type:"archive", maxYear:1999, exclude:/(senam|goyang|kreasi|talak|coach b|training class|session \d)/i, blurb:"Leg warmers on. Feel the burn.",
   q:'(title:(aerobics) OR title:(aerobic) OR (title:(workout) AND (title:(vhs) OR title:(1980s) OR title:(1990s) OR title:(80s)))) AND mediatype:movies'},
  {id:"but-wait", num:"99", name:"BUT WAIT, THERE'S MORE", icon:"📞", type:"archive", exclude:/(political)/i, blurb:"Operators are standing by.",
   q:'(title:(infomercial) OR subject:(infomercial)) AND mediatype:movies'},
  {id:"game-den", num:"64", name:"GAME DEN", icon:"🎮", type:"archive", limit:24, maxYear:2004, blurb:"Console hype, tip lines and game ads.",
   q:'(((title:("video game") OR title:(nintendo) OR title:(sega) OR title:(playstation)) AND (title:(commercial) OR title:(commercials) OR title:(ad) OR title:(ads))) OR title:("Nick Arcade") OR title:(GamePro)) AND mediatype:movies'},
  {id:"coming-attractions", num:"70", name:"COMING ATTRACTIONS", icon:"🍿", type:"archive", limit:30, maxDur:600, minDur:30, blurb:"Only the trailers. In a world…",
   q:'(title:(trailer) AND (subject:(trailer) OR collection:(movie_trailers) OR title:(theatrical))) AND mediatype:movies'},
  {id:"session", num:"43", name:"SESSION", icon:"🛹", type:"archive", blurb:"Skate videos dubbed off a friend's VHS.",
   q:'(title:("skate video") OR title:(skateboarding) OR subject:(skateboarding)) AND mediatype:movies'},
  /* ---- added Nov 11 2026: the big lineup ----
     shows:true = a channel of whole shows: promos, openings, trailers and reaction videos are skipped, nothing under 10 minutes
     airs, very heavy files are skipped, and one upload can't take over the channel. Every search here was checked against
     archive.org before it shipped. */
  {id:"void-guide", num:"1", name:"VOID GUIDE", type:"guide", icon:"📋", blurb:"Every channel's listings scrolling by with easy-listening music, like the old preview channel. Tap a row to tune in."},
  {id:"big-orange-couch", num:"32", name:"BIG ORANGE COUCH", type:"archive", icon:"🛋️", limit:14, blurb:"Saturday night Nick, 1992 to 2000. Whole SNICK nights with the breaks left in.",
   ids:["snick-10-08-94","snick-08-06-94","snick-05-07-94","snick-11-05-94","snick-08-20-94","snick-03-26-94","snick-09-03-94","snick-03-20-93","snick-12-26-92","snick-01-23-93",
        "snick03121994","20170403142618","march-11-and-12-2000-nickelodeon","snick-10-02-93","snick-12-03-94","snick-10-29-94","snick-05-28-94","snick-11-27-93","snick-07-23-94",
        "snick-06-25-94","snick-04-09-94","snick-10-09-93","snick-10-01-94","snick-11-13-93","snick-11-12-94","snick-12-18-93","snick-12-11-93","snick-01-29-94","snick-01-22-94",
        "snick-01-08-94","snick-11-20-93","snick-06-04-94"].map(id=>({id,all:true}))},
  {id:"saturday-rewind", num:"28", name:"SATURDAY REWIND", type:"archive", shows:true, limit:24, minDur:1200, icon:"⏪", blurb:"Whole network blocks rebuilt with their real commercials: Fox Kids, Kids' WB, Nick, Toon Disney, Sci-Fi Channel.",
   q:'title:("Rinse Repeat") AND (title:("With Commercials") OR title:("Full Episodes")) AND mediatype:movies',
   match:/(full episodes?|with commercials)/i, exclude:/(trump|pence|lincoln|murder|oppression|fatherh|same fear|scrub|regime)/i},
  {id:"saturday-04", num:"29", name:"SATURDAY '04", type:"archive", shows:true, limit:18, minDur:900, maxYear:2008, icon:"💣", blurb:"Kids' WB, 4Kids TV and the Fox Box. Pokémon, Yu-Gi-Oh! and Sonic X before lunch.",
   q:'(title:("4Kids") OR title:("Fox Box") OR title:("FoxBox") OR title:("Kids WB") OR title:("Kids\' WB") OR title:(Jetix)) AND '+YRS(2000,2008)+' AND mediatype:movies',
   exclude:/(anime ?rg|\bdvds?\b|complete collection|box ?set)/i},
  {id:"checkerboard-98", num:"27", name:"CHECKERBOARD '98", type:"archive", shows:true, limit:18, minDur:900, maxYear:1999, icon:"🏁", blurb:"Cartoon Network in the checkerboard years. Cartoon Cartoons, Cult Toons, Toon Heads.",
   q:'title:("Cartoon Network") AND '+YRS(1992,1999)+' AND mediatype:movies', exclude:/(adult swim|\[as\])/i},
  {id:"home-by-330", rev:2, exclude:/(dubbelg|lassie|sing[- ]along)/i, num:"34", name:"HOME BY 3:30", type:"archive", shows:true, limit:20, minDur:900, maxYear:2000, icon:"🚌", blurb:"Backpack down, TV on. The Disney Afternoon, Animaniacs, Tiny Toons and Batman.",
   q:'(title:("Disney Afternoon") OR title:("Rescue Rangers") OR title:(DuckTales) OR title:(TaleSpin) OR title:("Darkwing Duck") OR title:("Goof Troop") OR title:(Animaniacs) OR title:("Tiny Toon") OR title:("Batman: The Animated")) AND '+TAPE_Q+' AND mediatype:movies',
   match:/(disney afternoon|rescue rangers|ducktales|duck tales|talespin|darkwing|goof troop|animaniacs|tiny toon|batman)/i},
  {id:"cartoon-express", num:"42", name:"CARTOON EXPRESS", type:"archive", shows:true, limit:24, minDur:900, maxYear:2004, icon:"👻", blurb:"Yogi, Scooby, the Flintstones and the Jetsons, taped off Boomerang and the USA Cartoon Express.",
   q:'(title:("Hanna-Barbera") OR title:("Hanna Barbera") OR title:(Boomerang) OR title:("Cartoon Express") OR title:("Yogi Bear") OR title:(Flintstones) OR title:(Jetsons) OR title:("Scooby-Doo") OR title:("Scooby Doo") OR title:("Huckleberry Hound") OR title:("Top Cat") OR title:("Wacky Races")) AND '+TAPE_Q+' AND mediatype:movies',
   match:/(hanna|boomerang|cartoon express|yogi|flintstones|jetsons|scooby|huckleberry|top cat|wacky races)/i, exclude:/(unleashed|pokemon|movie|live action|dragon ?ball|\bdbz?k?\b|tcm salutes)/i},
  {id:"robot-hour", num:"51", name:"ROBOT HOUR", type:"archive", shows:true, limit:20, minDur:900, maxYear:1996, icon:"🤖", blurb:"Half-hour toy commercials we loved anyway. Voltron, Transformers, He-Man, G.I. Joe.",
   q:'(title:(Voltron) OR title:(Robotech) OR title:(Transformers) OR title:("G.I. Joe") OR title:("He-Man") OR title:(ThunderCats) OR title:("M.A.S.K.") OR title:(GoBots) OR title:(SilverHawks) OR title:("Inspector Gadget")) AND '+TAPE_Q+' AND mediatype:movies',
   match:/(voltron|robotech|transformers|g\.?i\.? ?joe|he-?man|thundercats|m\.?a\.?s\.?k|gobots|silverhawks|inspector gadget)/i, exclude:/(\btoys?\b|figure\b|movie|animated episode|generation 2)/i},
  {id:"double-dog-dare", num:"37", name:"DOUBLE DOG DARE", type:"archive", shows:true, limit:18, maxYear:2003, icon:"🏆", blurb:"Kid game shows. Obstacle courses, a talking temple, and somebody is getting slimed.",
   q:'(title:("Legends of the Hidden Temple") OR title:("Nick Arcade") OR title:("Nickelodeon GUTS") OR title:("Global GUTS") OR ((title:("Double Dare") OR title:("Figure It Out") OR title:("Finders Keepers") OR title:("What Would You Do") OR title:("Wild & Crazy Kids") OR title:("Think Fast") OR title:("Get the Picture")) AND (title:(Nickelodeon) OR subject:(Nickelodeon) OR subject:(nick) OR title:(Nick) OR title:(episode)))) AND mediatype:movies',
   match:/(double dare|hidden temple|guts|nick arcade|crazy kids|figure it out|finders keepers|what would you do|think fast|get the picture)/i, exclude:/(berenstain|arthur|anniversary)/i},
  {id:"story-time", num:"17", name:"STORY TIME", type:"archive", shows:true, limit:18, maxYear:2004, icon:"📚", blurb:"Public TV after school. Bill Nye, Reading Rainbow, Mister Rogers and the Magic School Bus.",
   q:'(title:("Reading Rainbow") OR title:("Mister Rogers") OR title:("Square One") OR title:("3-2-1 Contact") OR title:(Ghostwriter) OR title:(Wishbone) OR title:("Bill Nye") OR title:("Beakman") OR title:("Electric Company") OR title:("Carmen Sandiego") OR title:("Magic School Bus")) AND mediatype:movies',
   match:/(reading rainbow|mister rogers|square one|3-2-1 contact|ghostwriter|wishbone|bill nye|beakman|electric company|carmen sandiego|magic school bus)/i, exclude:/(\bgame\b|\bpc\b|cd-?rom|soundtrack|\bbook\b)/i},
  {id:"tape-trader", num:"52", name:"TAPE TRADER", type:"archive", shows:true, limit:18, maxYear:2003, icon:"📼", blurb:"English-dubbed anime off worn VHS. The tapes you traded at the comic shop.",
   q:'collection:(vhsvault) AND (subject:(anime) OR title:(anime)) AND mediatype:movies', exclude:/(\bsub\b|subtitled|\braw\b|japanese|fansub|music video|\bamv\b)/i},
  {id:"first-run", num:"10", name:"FIRST RUN", type:"archive", shows:true, limit:20, minDur:1200, maxDur:14400, maxYear:2004, icon:"📡", blurb:"Syndicated hours off the local station. X-Files, Baywatch, Quantum Leap, Knight Rider.",
   q:'(title:("X-Files") OR title:(Baywatch) OR title:(Xena) OR title:("Hercules: The Legendary") OR title:("Knight Rider") OR title:("A-Team") OR title:(MacGyver) OR title:("Quantum Leap") OR title:(Sliders) OR title:("Walker, Texas Ranger") OR title:(Renegade) OR title:(Highlander)) AND '+TAPE_Q+' AND mediatype:movies',
   match:/(x-?files|baywatch|xena|hercules|knight rider|a-team|macgyver|quantum leap|sliders|walker|renegade|highlander)/i},
  {id:"warp-factor", num:"50", name:"WARP FACTOR", type:"archive", shows:true, limit:18, minDur:1200, maxYear:2001, icon:"🪐", blurb:"Star Trek marathons, Doctor Who off PBS, and The Outer Limits, taped with the ads.",
   q:'(title:("Star Trek") OR title:("Babylon 5") OR title:("Space: 1999") OR title:("Battlestar Galactica") OR title:("Buck Rogers in the 25th") OR title:("Doctor Who") OR title:("seaQuest") OR title:("Outer Limits")) AND '+TAPE_Q+' AND mediatype:movies',
   match:/(star trek|babylon 5|space:? ?1999|battlestar|buck rogers|doctor who|seaquest|outer limits)/i, exclude:/(convention|panel|interview|motion picture)/i},
  {id:"unsolved", num:"45", name:"UNSOLVED", type:"archive", shows:true, limit:20, minDur:900, maxYear:2002, icon:"🔍", blurb:"That theme music. Unsolved Mysteries, Rescue 911 and America's Most Wanted.",
   q:'(title:("Unsolved Mysteries") OR title:("Rescue 911") OR title:("America\'s Most Wanted")) AND ('+TAPE_Q+' OR title:(episode) OR title:(season) OR title:(Stack) OR title:(Shatner) OR title:(NBC) OR title:(CBS) OR title:(FOX) OR title:(Lifetime)) AND mediatype:movies',
   match:/(unsolved mysteries|rescue 911|most wanted)/i, exclude:/(friends watch|fb market|animated|fan theor|revisiting|youtube|red web|greatest|\bgame\b|soundtrack)/i},
  {id:"daytime", num:"44", name:"DAYTIME", type:"archive", shows:true, limit:30, minDur:900, maxDur:10800, maxYear:2003, icon:"💬", blurb:"Home sick from school. Donahue, Geraldo, Sally, Ricki Lake.",
   q:'(title:(Donahue) OR title:("Sally Jessy") OR title:(Geraldo) OR title:("Jerry Springer") OR title:("Ricki Lake") OR title:("Jenny Jones") OR title:("Maury Povich") OR title:("Montel Williams") OR title:("Oprah Winfrey Show")) AND mediatype:movies',
   match:/(donahue|sally jessy|geraldo|springer|ricki lake|jenny jones|maury|montel|oprah)/i, exclude:/(david cole|mark web|too hot for tv|uncensored|opera\b|amedure|holocaust|\bnazi|klan\b|burzynski|antineoplaston|autism|vaccin|nancy donahue|book lover|sex scandal)/i},
  {id:"two-drink", num:"22", name:"TWO DRINK MINIMUM", type:"archive", shows:true, limit:18, maxYear:2005, icon:"🎙️", blurb:"A brick wall, a microphone and a stool. Stand-up off cable.",
   q:'(title:("Evening at the Improv") OR title:("Comic Strip Live") OR title:("Def Comedy Jam") OR title:("Comedy Central Presents") OR title:("One Night Stand") OR title:("Young Comedians") OR title:("Half Hour Comedy Hour") OR title:(ComicView) OR title:("Stand-Up Spotlight") OR title:("HBO Comedy") OR (collection:(vhsvault) AND (title:("stand up") OR title:("stand-up") OR title:(standup) OR subject:("stand-up comedy") OR subject:("stand up comedy")))) AND mediatype:movies',
   match:/(stand[- ]?up|improv|comic strip live|def comedy|comedy central presents|one night stand|young comedians|comedy hour|comic ?view|hbo comedy)/i, exclude:/(\becw\b|\bwwe\b|veggie|manga|\bdub\b|las vegas|open mic|lesson)/i},
  {id:"sketch-pad", num:"60", name:"SKETCH PAD", type:"archive", shows:true, limit:20, minDur:900, maxYear:2003, icon:"🎭", blurb:"Sketch comedy off the air. Saturday Night Live, Kids in the Hall, In Living Color, Mr. Show.",
   q:'(title:("Second City Television") OR title:("SCTV Network") OR title:("Kids in the Hall") OR title:("Mr. Show") OR title:(MADtv) OR title:("Upright Citizens Brigade") OR title:("Ben Stiller Show") OR ((title:("Saturday Night Live") OR title:("In Living Color")) AND '+TAPE_Q+')) AND mediatype:movies',
   match:/(second city|sctv|kids in the hall|in living color|mr\.? show|madtv|upright citizens|ben stiller show|saturday night live|snl)/i, exclude:/(baseball|negro|documentary|interview|re-?edited|hijab|kiamat)/i},
  {id:"liquid-hours", num:"59", name:"LIQUID HOURS", type:"archive", shows:true, limit:20, maxYear:2001, icon:"🧪", blurb:"MTV's weird cartoon years. Liquid Television, Æon Flux, The Maxx, Beavis and Butt-Head.",
   q:'(title:("Liquid Television") OR title:("Aeon Flux") OR title:("MTV Oddities") OR title:("The Maxx") OR title:("Beavis and Butt") OR title:("Spike and Mike") OR title:("Spike & Mike")) AND mediatype:movies',
   match:/(liquid television|aeon flux|oddities|the maxx|beavis|spike (and|&) mike)/i, exclude:/(\bgame\b|soundtrack|live action|2005|do america|do the universe)/i},
  {id:"i-want-my-tv", num:"61", name:"I WANT MY TV", type:"archive", shows:true, limit:18, minDur:900, maxYear:1999, icon:"🎵", blurb:"Music television when it played music. MTV and VH1 tapes, 1981 to 1999.",
   q:'collection:(vhsvault) AND (title:(MTV) OR title:(VH1) OR title:(MuchMusic)) AND mediatype:movies', match:/(mtv|vh1|muchmusic)/i},
  {id:"player-two", num:"65", name:"PLAYER TWO", type:"archive", shows:true, limit:18, maxYear:2013, icon:"🕹️", blurb:"TV about video games. X-Play, Attack of the Show, The Screen Savers, Starcade.",
   q:'(title:(G4TV) OR title:("G4 TV") OR title:(TechTV) OR title:("X-Play") OR title:("Attack of the Show") OR title:("Screen Savers") OR title:(Cinematech) OR title:("Electric Playground") OR title:(Starcade) OR title:("Video Power") OR title:("GamePro TV")) AND mediatype:movies',
   match:/(g4|techtv|x-?play|attack of the show|screen savers|cinematech|electric playground|starcade|video power|gamepro)/i, exclude:/(revival|202\d)/i},
  {id:"byte-size", num:"16", name:"BYTE SIZE", type:"archive", shows:true, limit:16, maxYear:2003, icon:"💾", blurb:"The Computer Chronicles and Net Cafe. 286s, modems, and what this 'web' thing might be good for.",
   q:'collection:(computerchronicles OR netcafe) AND mediatype:movies', exclude:/(arabic|spanish|french|german|japanese|portuguese|chinese)/i},
  {id:"kitchen-tv", num:"39", name:"KITCHEN TV", type:"archive", shows:true, limit:18, maxYear:2003, icon:"👨‍🍳", blurb:"Butter, wine and a wobbly soufflé. Julia Child, the Frugal Gourmet, Yan Can Cook.",
   q:'(title:("French Chef") OR title:("Julia Child") OR title:("Yan Can Cook") OR title:("Frugal Gourmet") OR title:("Galloping Gourmet") OR title:("Great Chefs") OR title:("Justin Wilson") OR title:("cooking show")) AND mediatype:movies',
   match:/(french chef|julia child|yan can cook|frugal gourmet|galloping gourmet|great chefs|justin wilson|cooking show)/i, exclude:/(chef dana|airing now|d ?& ?d\b|\bsml\b|pee pee|it'?s that cooking|exhibit|festival|interview)/i},
  {id:"orientation-day", num:"96", name:"ORIENTATION DAY", type:"archive", shows:true, limit:18, minDur:300, maxYear:2001, icon:"📋", blurb:"Welcome to the team. Please watch this tape before your first shift.",
   q:'(title:("training video") OR title:("employee training") OR title:("orientation video") OR title:("training tape") OR subject:("training video")) AND (collection:(vhsvault) OR year:[1960 TO 1999] OR title:(VHS) OR title:(1980s) OR title:(1990s)) AND mediatype:movies',
   match:/(training|orientation|employee)/i, exclude:/(\bdog\b|puppy|potty|fitness|workout|military|army|navy|air force|pilot|flight|football|basketball|baseball|soccer|martial|karate|weapon|firearm|pistol|rifle|sermon|church|\b20[012]\d\b)/i},
  {id:"duck-and-cover", num:"97", name:"DUCK & COVER", type:"archive", shows:true, minDur:240, maxYear:1975, icon:"☢️", blurb:"Cold War films about the atom. Stay calm and get under your desk.",
   q:'collection:(prelinger) AND (subject:("civil defense") OR title:(atomic) OR subject:(atomic) OR title:("civil defense") OR subject:("Cold War") OR title:(fallout) OR title:(bomb))'},
  {id:"stakeout", num:"41", name:"STAKEOUT", type:"archive", shows:true, minDur:1200, maxYear:1965, icon:"🚓", blurb:"Just the facts. Dragnet, Peter Gunn, Racket Squad and Sherlock Holmes.",
   q:'collection:(classic_tv) AND (title:(Dragnet) OR title:("Racket Squad") OR title:("Sherlock Holmes") OR title:("Mr. and Mrs. North") OR title:("Peter Gunn") OR title:("Man With a Camera") OR title:(Decoy) OR title:("Mr. District Attorney") OR title:("Burke\'s Law") OR title:("Dick Tracy"))'},
  {id:"the-unknown", num:"205", name:"THE UNKNOWN", type:"archive", shows:true, limit:16, minDur:1200, maxYear:1970, icon:"👁️", blurb:"Strange tales with a twist. One Step Beyond, Tales of Tomorrow, Alfred Hitchcock Presents.",
   q:'(title:("One Step Beyond") OR title:("Tales of Tomorrow") OR title:("Science Fiction Theatre") OR title:("Alfred Hitchcock Presents") OR (title:("Lights Out") AND collection:(classic_tv))) AND mediatype:movies',
   match:/(one step beyond|tales of tomorrow|science fiction theat|hitchcock presents|lights out)/i, exclude:/(radio|\botr\b|audio|frightmares)/i},
  {id:"rocket-serials", num:"204", name:"ROCKET SERIALS", type:"archive", shows:true, maxYear:1960, icon:"🔫", blurb:"To be continued! Flash Gordon, Buck Rogers and Commando Cody, one cliffhanger at a time.",
   q:'(title:("Flash Gordon") OR title:("Buck Rogers") OR title:("Commando Cody") OR title:("Radar Men") OR title:("Rocky Jones") OR title:("Space Patrol") OR title:("Tom Corbett") OR title:("Captain Video") OR title:("Undersea Kingdom") OR title:("Phantom Empire") OR title:("Zombies of the Stratosphere")) AND mediatype:movies',
   match:/(flash gordon|buck rogers|commando cody|radar men|rocky jones|space patrol|tom corbett|captain video|undersea kingdom|phantom empire|zombies of the stratosphere)/i, exclude:/(radio|1980|filmation|cartoon|animated|comic|\bps[1-5]\b|\bgame\b)/i},
  {id:"dead-of-night", num:"201", name:"DEAD OF NIGHT", type:"archive", shows:true, minDur:3000, maxYear:1985, icon:"💀", blurb:"Horror movies the late show ran at 1 AM. Lock the door.",
   q:'collection:(feature_films) AND subject:(horror) AND mediatype:movies'},
  {id:"high-noon", num:"102", name:"HIGH NOON", type:"archive", shows:true, minDur:2400, maxYear:1979, icon:"🌵", blurb:"Saturday matinee westerns. White hats, black hats, one street.",
   q:'collection:(feature_films) AND (subject:(western) OR subject:(westerns)) AND mediatype:movies'},
  {id:"pie-fight", num:"46", name:"PIE FIGHT", type:"archive", shows:true, maxYear:1965, icon:"🥧", blurb:"Chaplin, Keaton, Laurel & Hardy and the Stooges. Somebody's getting a pie.",
   q:'collection:(Comedy_Films) AND mediatype:movies'},
  {id:"vacation-reel", num:"130", name:"VACATION REEL", type:"archive", minDur:120, maxYear:1995, icon:"🎞️", blurb:"Other people's home movies. Somebody's 1960 road trip, mostly silent, all heart.",
   q:'collection:(home_movies) AND mediatype:movies'},
  /* ---- added Dec 23 2026: the anime wing ----
     Off-air recordings of English broadcasts, picked by hand, plus three channels that play the rights holders' own YouTube uploads.
     No disc or web rips. */
  {id:"saturday-anime", num:"48", name:"SATURDAY ANIME", type:"archive", icon:"📡", limit:20, blurb:"The Sci-Fi Channel's Saturday morning movies, 1995 to 2011. The first anime a lot of us ever saw.",
   ids:["venuswarsscifichannel","sci-fi-channel-saturday-anime-bubblegum-crash-1995-full-movie-with-commercials","sci-fi-channel-anime-saturday-1998-1999-full-episodes-with-commericals-part-1",
        "20240831_20240831_0739","cyber-city-oedo-808-sci-fi-channel-1997-full-movie-with-commercials","myopic-vhs-no-05","myopic-vhs-no-08","myopic-vhs-no-09",
        "odin-photon-space-sailer-starlight-sci-fi-channel-saturday-anime","lodosswarscifichannel","rinse-repeat-sci-fi-channel-saturday-anime-garzeys-wing-1999",
        "rg-veda-sci-fi-channel-saturday-anime-1996-full-movie-with-commercials","rinse-repeat-yu-yu-hakusho-the-movie-sci-fi-channel","vampire-hunter-d-sci-fi-channel-05-17-1997",
        "gall-force-scifi-rip","ani-monday-sci-fi-channel-june-2007","street-fighter-ii-v-sci-fi-channel","md-geist-ani-monday-sci-fi-channel","star-blazers-ani-monday-sci-fi-channel"].map(id=>({id,all:true}))},
  {id:"midnight-run", num:"53", name:"MIDNIGHT RUN", type:"archive", icon:"🌃", limit:14, breaks:"toonami", blurb:"Toonami after eleven, 1999 to 2003. Volume down, lights off, school tomorrow.",
   ids:["toonami-midnight-run-week-5","toonami-midnight-run-week-29","ToonamiMidnightRun200120024","toonami-midnight-run-special-edition-august-31th-2001-woc","toonami-midnight-run_202509",
        "cartoon-network-toonami-midnight-run-2000-mobile-suit-gundam-wing-episodes","tape-104_202501","daftpunk_202401","toonami-midnight-run-saturday-night-cartoons-1999-2000",
        "toonami-cn-too-midnight-run-1","2001-summer-toonami-midnight-run.-converted","toonami-midnight-run-special-edition-vhs-intros-with-commercials"].map(id=>({id,all:true}))},
  {id:"giant-robot", num:"49", name:"GIANT ROBOT", type:"archive", icon:"🤖", limit:20, blurb:"Gundam, Big O, Zoids, Robotech, and all of Giant Robot Week. Get in the robot.",
   ids:["giant-robot-week-evangelion","toonami-giant-robot-week-day-01-monday-feb-24th-2003","tooonami-giant-robot-week-complete-event-2003-with-commercials","toonami-giant-robot-week-vhs",
        "2003.02.27-cartoon-network-giant-robot-week-dai-guard-gigantor-robotech","gundam-0083-ep-3","classic-adult-swim-vhs-gundam-0080-ms-gundam-outlaw-star-digimon",
        "cartoon-network-toonami-midnight-run-2000-mobile-suit-gundam-wing-episodes","myopic-vhs-no-03","myopic-vhs-no-06","rbtch-cent-spring1986","vts-01-1_20250719_0347",
        "zoids_202411","zoids-final-four-toonami-broadcast-2003-01-04","2022-06-13-19-21-22","0x-01-tranzor-z-the-movie","Toonami_SD_Gundam_Force"].map(id=>({id,all:true}))},
  {id:"moon-tapes", num:"63", name:"MOON TAPES", type:"archive", icon:"🌙", limit:20, blurb:"Sailor Moon, Cardcaptors and Tenchi off Toonami, USA and Kids' WB. Somebody labeled every one of these.",
   ids:["toonami-sailor-moon-capoland-tape-1","toonami-sailor-moon-capoland-tape-2","capoland-tape-3-sailor-moon-cartoon-network","capoland-tape-4-toonami-sailor-moon-classic-gundam-wing-fox-kids-digimon",
        "capoland-tape-9-toonami-in-flight-movie-sailor-moon-s-the-movie","capoland-tape-10-usa-toonami-98-airings-of-sailor-moon-classic","capoland-tape-11-toonami-98-sailor-moon-episodes-1-11",
        "capoland-tape-12-toonami-98-sailor-moon-episodes-12-15-and-17-22","capoland-tape-13-toonami-98-sailor-moon-episodes-33-40","toonami-lunar-eclipse-sailor-moon-full-marathon-1999-05-23-woc",
        "sailormoontape1","vts-01-2_20241230","ToonamiDBZTenchiCardcaptor","tenchi-in-tokyo-toonami-version"].map(id=>({id,all:true}))},
  {id:"monster-club", num:"35", name:"MONSTER CLUB", type:"archive", icon:"🥚", limit:22, blurb:"Pokémon, Digimon and Yu-Gi-Oh! off Kids' WB, Fox Kids and YTV. Trade cards during the ads.",
   ids:["kids-wb-block-pokemon-yu-gi-oh-johnny-test-february-4-2006","2004-abc-family-digimon-frontier-broadcast","the-zeta-project-x-men-evolution-pokemon-kids-wb-broadcast-june-2001-woc",
        "ytv-pokemon-the-johto-journeys-16-for-crying-out-loud","2005-kids-wb-20-yu-gi-oh-broadcast-with-commercials","11-episodes-of-digimon-on-jetix-2004_202406","PokemonAndJudgeShowWB",
        "digimon-s-1-e-15-the-dark-network-of-etemon","cartoon-network-kids-wb-archies-weird-mysteries-scooby-and-scrappy-jackie-chan-a","ytv-pokemon-woc-1999","blank-vhs-ygo",
        "ytv-vision-of-escaflowne-15-lost-paradise","kids-wb-pokemon-destiny-deoxy-movie-woc","pokemon-kids-wb-december-1999","vts-01-2_20241230","my-vhs-saga-part-1-woc",
        "pokemon-2000-beauty-at-the-beach-tape","pokemon-jackie-chan-adventures-xiaolin-showdown-teen-titans-kids-wb-2001-2003-dvd-woc-recordings","pokemon-379-wheres-armaldo","rid-01-foxkids",
        "speed-racer-x-and-more"].map(id=>({id,all:true}))},
  {id:"astro-age", num:"18", name:"ASTRO AGE", type:"archive", icon:"🚀", limit:30, blurb:"Anime before anyone here called it that. Kimba, Speed Racer, 8th Man, G-Force and Star Blazers.",
   ids:["KimbaEpisode1","KimbaEpisode2","KimbaEpisode3","KimbaEpisode4","KimbaEpisode6","KimbaEpisode7","KimbaEpisode8","KimbaEpisode9","KimbaEpisode10","KimbaEpisode11_201904","KimbaEpisode12","KimbaEpisode13",
        "Battle_of_the_Planets_Cartoon_Network_Compilation_with_Commercials","Boomerang_Battle_Of_The_Planets_GForce_WOC_2004-04-25","SPEEDRACER92","F8Me18-16mmFS","2022-06-13-19-21-22",
        "force-five-danguard-ace-the-movie-vhsrip","force-five-starvengers-movie-dvd-040602","0x-01-tranzor-z-the-movie","vhs-tape-captain-harlock-copy","24134-complete-movie",
        "ytv-samurai-pizza-cats-23-big-cheese-shows-his-filmy-substance","star-blazers-ani-monday-sci-fi-channel","rbtch-cent-spring1986","vts-01-1_20250719_0347","encode-72"].map(id=>({id,all:true}))},
  {id:"coming-to-vhs", num:"68", name:"COMING TO VHS", type:"archive", icon:"🎞️", limit:26, minDur:30, blurb:"Anime trailers, comic-shop loop tapes and catalog reels, 1994 to 2004. Allow 6 to 8 weeks for delivery.",
   ids:["adv-trailers-1","adv-trailers-2","adv-trailers-3","adv-trailers-4","adv-trailers-5","adv-trailers-6","adv-trailers-7","adv-trailers-8","central-park-media-in-store-loop-reel-1998",
        "central-park-media-in-store-loop-reel-1996-anime-vhs","vhs_Animeigo_Fall_1994_Demo_Tape","a.-d.-vision-promotional-trailer-video-anime-vhs","adv-films-compilation-trailer-reel",
        "wanted-99-on-video-animation-previews-bandai-entertainment-viz-video-pioneer-anime-vhs","classic-manga-trailer","manga-trailers-vol-2","manga-entertainment-dvd-trailers",
        "adv-films-anime-ad-promo-circa-1998","adv-films-2002-anime-dvd-catalog","adv-films-2003-anime-dvd-catalog","adv-films-2004-anime-dvd-catalog","anime-network-reel"].map(id=>({id,all:true}))},
  {id:"duel-academy", num:"72", name:"DUEL ACADEMY", type:"youtube", icon:"🃏", art:"9025UtFcXQI", slot:1380, blurb:"Yu-Gi-Oh! GX, 5D's and ZEXAL in order, from the official Yu-Gi-Oh! channel. New episode every 23 minutes.",
   series:[{list:"PLLnj-61LKXSGIVO9hRWJ1iWe4Yilf7khR",name:"Yu-Gi-Oh! GX",n:52,from:1},{list:"PLLnj-61LKXSFHP51q_svlZbFnZBeVbCoY",name:"Yu-Gi-Oh! 5D's",n:64,from:1},{list:"PLLnj-61LKXSEAh-EA7UIbVT8pCx98JcHB",name:"Yu-Gi-Oh! ZEXAL",n:48,from:1}]},
  {id:"chaos-control", num:"73", name:"CHAOS CONTROL", type:"youtube", icon:"💎", art:"9CGih4gMRlk", slot:1380, blurb:"All 78 episodes of Sonic X in order, straight from the studio that made it. New episode every 23 minutes.",
   series:[{list:"PLj2Ugc-vxcWEQlpeFnutiOvQ7B1KNuzLU",name:"Sonic X",n:26,from:1},{list:"PLj2Ugc-vxcWGJbICmPjp8DADICabaURqC",name:"Sonic X",n:26,from:27},{list:"PLj2Ugc-vxcWGeCxC1zubwBBaUMLYSUJ7j",name:"Sonic X",n:26,from:53}]},
  {id:"let-it-rip", num:"74", name:"LET IT RIP", type:"youtube", icon:"🌀", art:"MZX00vlN1ps", slot:1380, blurb:"The first season of Beyblade in order, from the official Beyblade channel. New episode every 23 minutes.",
   series:[{list:"PLJ-JBvtUCWiz1Qtne5HlLBaEeTZUZBc7y",name:"Beyblade",n:51,from:1}]},
  {id:"this-night", num:"15", name:"THIS NIGHT", type:"archive", icon:"📅", daily:true, limit:26, blurb:"Everything here first aired on today's date, in some other year. New lineup at midnight Eastern."},
].sort((a,b)=>parseFloat(a.num)-parseFloat(b.num));
/* English only: skip items tagged with another language or dubbed/subbed for another market */
const EN_FILTER = ' AND NOT language:(spa OR spanish OR jpn OR japanese OR por OR portuguese OR fre OR french OR ger OR german OR ita OR italian OR rus OR russian OR chi OR chinese OR kor OR korean OR dut OR dutch OR pol OR polish)'+
  ' AND NOT title:("dual audio" OR "dual-audio" OR español OR espanol OR latino OR latinoamerica OR castellano OR doblaje OR dublado OR brasil OR deutsch OR deutschland OR français OR francais OR italiano OR vostfr OR subbed OR japanese OR polski OR russian OR vose OR subtitulado OR subtitulada OR legendado)';
/* Quality + source rules for search results:
   - clean disc/web rips of whole series are pirated copies, not broadcast history, so they're skipped
   - phone/camera recordings of a TV screen are skipped */
const RIP_RE = /(blu-?ray|bdrip|brrip|dvdrip|dvd rip|web-?dl|webrip|\b(720|1080|2160)p\b|\b4k\b|complete series|complete collection|full series|all episodes|season \d+ complete|\bremastered\b)/i;
const FILMED_RE = /(filmed|recorded (it )?(on|with) (my|a|an) (phone|camera|iphone|android)|phone recording|camera recording|off (of )?(my|the) (tv )?screen|screen ?recording|\bcam ?rip\b)/i;
/* on channels of whole shows (shows:true): no promos, openings, trailers, clips or reaction videos */
const SHOW_SKIP = /(review|reaction|reacts?\b|unboxing|podcast|commentary|\bai\b|ai[- ]generated|twitch|livestream|live stream|fan ?edit|remaster(ed)? by|upscal|parody|tiktok|opening (to|and closing)|closing to|openings\b|\bpromos?\b|trailers?\b|featurette|behind the scenes|making of|teaser|bumpers?\b|previews?\b|custom\b|commercials? (only|compilation|block)|\(clip\)|\bclips?\b)/i;
const NON_EN_FILE = /(dual[ -]?audio|\bjpn\b|\bjap\b|español|espanol|latino|castellano|doblaje|dublado|deutsch|français|francais|italiano|vostfr|\bvose\b|subtitulad|legendado|subbed|\bsub(titled)?\b|\braw\b|japanese)/i;
/* catches foreign-language uploads that aren't tagged with a language: counts common Spanish/Portuguese words in the title and notes */
const FOREIGN_WORDS=/\b(el|los|las|del|una|unos|con|para|por|como|pero|más|también|dibujos|animados|capítulo|episodio|temporada|película|doblada|doblado|português|desenho|episódio|não|você|então)\b/gi;
const looksForeign = t => /[\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(String(t)) || ((String(t).match(FOREIGN_WORDS)||[]).length>=3) || /[ñ¿¡ãõ]/i.test(String(t));
const EPOCH = Date.UTC(2026,0,1);
const ITEMS_PER_CHANNEL = 14;
const MAX_MBPS = 12; // only skip files far too heavy for any home connection
/* Commercial breaks: built only from WHOLE short clips (single bumpers, promos, ads), never slices of a long reel.
   If a pool can't find at least 4 whole clips, that channel just runs without breaks. */
const BREAK_POOLS = {
  toonami:{id:"breakpool-toonami", type:"archive", limit:1, minDur:3, maxDur:180,
    ids:[{id:"adult-swim-action",all:true}]},
  cn00s:{id:"breakpool-cn00s", type:"archive", limit:12, minDur:3, maxDur:180,
    q:'title:("Cartoon Network") AND (title:(bumper) OR title:(bumpers) OR title:(promo) OR title:(commercial) OR title:(ident)) AND (year:[2000 TO 2009] OR title:(2000 OR 2001 OR 2002 OR 2003 OR 2004 OR 2005 OR 2006 OR 2007 OR 2008 OR 2009)) AND mediatype:movies'},
};
/* VOID PRIME: one channel that follows a real TV schedule on Eastern time */
const PRIME_INLINE = {
  halloween:{id:"prime-halloween", name:"SPOOKY SPECIALS", type:"archive", breaks:"cn00s", blurb:"Halloween cartoons and TV specials.",
    q:'title:(halloween) AND (title:(special) OR title:(cartoon) OR subject:(cartoon) OR subject:(animation)) AND mediatype:movies'},
  holiday:{id:"prime-holiday", name:"HOLIDAY SPECIALS", type:"archive", breaks:"cn00s", blurb:"Christmas cartoons and TV specials.",
    q:'title:(christmas) AND (title:(special) OR title:(cartoon) OR subject:(cartoon) OR subject:(animation)) AND mediatype:movies'},
};

/* ---- the TIME dial: every year from 1955 to 2009 is its own synced channel ----
   They sit at the end of CHANNELS with hidden:true, so CH up/down, the guide and the wall skip them. */
const YEAR_FROM=1955, YEAR_TO=2009;
const YEAR_SKIP=/(koreanet|newsdesk|tagesschau|\bkbs\b|\bsbs\b|council|commission|board of|sermon|church|psikoyorum|arrepent|doblaje|super rtl|opening (&|and) closing|opening\b.*\bvhs|closing to|fbi warning|\blogo\b|nsfw|18\+|\bnude|playboy|democracy now|knight rider s\d|blu-ray|gameplay|longplay|birthday|wedding|graduation|recital|home (video|movie)|slicer|teletext|full movie)/i;
function yearChannel(y){
  const early=y<1978;
  return {id:"y"+y, num:"'"+String(y).slice(2), name:String(y), type:"archive", hidden:true, year:y, icon:"📅", shows:true, limit:36,
    minDur:early?420:720, maxDur:21600, maxYear:y+1, sort:"downloads desc", rows:early?90:110, exclude:YEAR_SKIP,
    blurb:`Television from ${y}, taped off the air and never thrown out.`,
    q:early
      ?`year:[${y} TO ${y}] AND collection:(classic_tv OR prelinger OR animationandcartoons OR newsandpublicaffairs OR television OR vhsvault OR universal_newsreels) AND mediatype:movies`
      :`collection:(vhsvault) AND date:[${y}-01-01 TO ${y}-12-31] AND title:(WOC OR "W/O/C" OR commercials OR broadcast OR recording OR taped OR aired OR airing OR newscast OR news OR episode OR episodes OR cartoon OR cartoons OR wrestling OR MTV OR NBC OR CBS OR ABC OR FOX OR HBO OR PBS OR USA OR TBS OR TNT OR WGN OR WWOR OR Nickelodeon OR Disney OR special OR marathon) AND mediatype:movies`};
}
for(let y=YEAR_FROM;y<=YEAR_TO;y++)CHANNELS.push(yearChannel(y));

/* ---- THIS NIGHT (CH 15): recordings dated today's month and day, in any year ---- */
function etDate(t=Date.now()){   // Eastern calendar day, so the lineup turns over for everyone at once
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
  return {y:+p.year,m:p.month,d:p.day,md:p.month+"-"+p.day};
}
function thisNight(ch,md=etDate().md){
  const days=[];for(let y=1950;y<=2009;y++)days.push(`${y}-${md}`);
  const month=["January","February","March","April","May","June","July","August","September","October","November","December"][+md.slice(0,2)-1], day=+md.slice(3);
  return {...ch, key:ch.id+"-"+md, minDur:240, maxDur:21600, maxYear:2009, sort:"downloads desc", rows:300, limit:40, exclude:YEAR_SKIP,
    q:`(date:(${days.join(" OR ")}) AND (collection:(vhsvault OR classic_tv OR vhskids OR wrestling OR television OR classic_tv_1970s OR classic_tv_1980s OR universal_newsreels OR prelinger) OR title:(WOC OR commercials OR broadcast OR newscast OR news OR episode OR "${month} ${day}" OR wrestling OR WWF OR NWA OR special OR christmas OR "price is right" OR game OR show))) AND mediatype:movies`};
}
/* what to actually build for a channel right now, and the key its lineup is stored under */
const lineupDef = ch => ch.daily?thisNight(ch):ch;
const lineupKey = ch => (ch.daily?ch.id+"-"+etDate().md:ch.id)+(ch.rev?"~"+ch.rev:"");   // rev: rebuild one channel without touching the rest

/* ================= building a schedule ================= */
const LINEUP_VER="v23";
function partLabel(base,i){
  const m=base.split("/").pop().match(/\b(part|pt|ep(?:isode)?|tape|disc|hour|reel|vol(?:ume)?)[\s._#-]*(\d{1,3})\b/i);
  if(!m)return `Part ${i+1}`;
  const w=m[1].toLowerCase(), word=/^ep/.test(w)?"Episode":/^pt|^part/.test(w)?"Part":/^vol/.test(w)?"Volume":w[0].toUpperCase()+w.slice(1);
  return `${word} ${+m[2]}`;
}
const DESC_JUNK=/(download|sorry (for|about)|fansub|\bebay\b|got me in|bear with me|description (to come|coming)|video player|does ?n[o']t (work|play)|upload|please|donat|subscribe|thank|if you (like|enjoy)|my (channel|collection)|patreon|youtube|follow|credit|ripped|digiti[sz]ed|transferred|captured|converted|found on a blank|blank vhs|enjoy|comment|let me know|copyright|fair use|no copyright|all rights|reserved|for archiv|preserv)/i;
const YEAR_RE=/\b(19[0-9]\d|20[0-3]\d)\b/g;
const titleOf=d=>unent(String((Array.isArray(d.title)?d.title[0]:d.title)||""));
const TAPEISH=/(vhs|\bwoc\b|w\/o\/c|commercials|broadcast|\bairings?\b|\baired\b|taped|\btape\b|recording|recorded|off[- ]air|betamax|\bblock\b)/i;
const JUNK_TITLE=/(!\w+ +!\w+|\bzoom\b|virtual (aerobics|class|meeting|tour|event)|affidavit|hunter biden|secret galaxy|fan ?made|titles recreation|split screen credits|city pop|\bi fixed\b|skate ?park|covid|webinar|roblox|minecraft|fortnite|\bgmod\b|\bytp\b|youtube poop|\bxxx\b|\bporn|funny or die|\[\d\d \d\d 2\d\]|hustle|g4tv\.com-video|appjudgment|big city greens|longplay|minstrel|blackface|banned cartoon|censored eleven|gizmoplex|adults? (footage|films?|videos?|content|movies?|only|entertainment)|explicit|erotic|topless|\bnud(e|es|ity|ist|ists)\b|playboy|penthouse|softcore|stripper|striptease|sex (tape|scene|symbol)|\bfetish|\bgore\b|snuff|beheading|execution|autopsy|faces of death)/i;
const ADULT=/(adults? (footage|films?|videos?|movies?|entertainment)|\bxxx\b|\bporn|\berotic|softcore|hardcore sex|\bnudity|full frontal|sexploitation|\bplayboy|\bpenthouse|\bhustler|spice channel|skinemax|faces of death)/i;
/* what can be ruled out from the search result alone, before asking archive.org for the item */
function titleOK(d,ch){
  const t=titleOf(d), max=ch.maxYear||2009, yrs=(t.match(YEAR_RE)||[]).map(Number);
  if(t.replace(/[^a-z]/gi,"").length<4||JUNK_TITLE.test(t)||looksForeign(t)||RIP_RE.test(t)||FILMED_RE.test(t))return false;
  if(ch.exclude&&ch.exclude.test(t))return false;
  if(yrs.length)return Math.min(...yrs)<=max;
  /* no year in the title, not a tape, and dated well after the channel's era: a modern upload */
  const dated=+String(d.date||d.year||"").slice(0,4);
  return (max<=1985&&!ch.strict)||max>2015||!(dated>max+3)||TAPEISH.test(t);
}
const SMALL=/^(the|and|of|on|for|to|in|a|an|at|my|by|or|vs|is|it|day|new|old|big|man|boy|men|one|two|top|end|red|war|all|out|not|you|we|no|go|up|so|get|has|who|how|why|was|are)$/i;
function cleanTitle(t){
  let s=t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu," ").replace(/_/g," ").replace(/\s*[¦|]\s*/g,", ")
    .replace(/^\s*rinse repeat\s*-\s*/i,"").replace(/^\s*yt ?5s\.? ?com\s*/i,"").replace(/^\s*\[ ?(\d{3,4}x ?\d{3,4}|anime ?rg) ?\]\s*/i,"").replace(/^cc(\d{3,4}) (\w+)$/i,"Computer Chronicles, show $1")
    .replace(/[(\[]\s*(w\.?\/?o\.?\/?c\.?|(high|poor|low|good) quality|incomplete|vhs ?rip|with commercials|4k[^)\]]*)\s*[)\]]/gi," ").replace(/\b(WOC|W\/O\/C)\b/g," ")
    .replace(/[\s,-]*\bfull (episodes?|movie)\b([ ,]*(with|w\/) ?(comm|inter|ads)\w*.*)?$/i,"").replace(/\. ?(3gp|mp4|avi|mkv|mpe?g|mov|wmv)$/i,"")
    .replace(/([(\[]) +/g,"$1").replace(/ +([)\],;:])/g,"$1").replace(/[(\[]\s*[)\]]/g," ").replace(/\s+/g," ").replace(/(, ?){2,}/g,", ").replace(/^[ ,:·–-]+|[ ,:·–-]+$/g,"");
  s=s.replace(/^([^\[\]]*)\] /,"$1: ").replace(/^(.{3,60}), (The|A|An)$/,"$2 $1").replace(/''/g,'"');
  if(s.length>12&&s===s.toUpperCase()&&/[A-Z]{5}/.test(s))s=s.replace(/[A-Z']+/g,(w,i)=>w.length<4&&!SMALL.test(w)?w:SMALL.test(w)&&i&&w.length<4?w.toLowerCase():w[0]+w.slice(1).toLowerCase());
  if(s.length>96)s=s.slice(0,96).replace(/[\s,(\[-]+\S*$/,"")+"…";
  return s||t;
}
function finish(segs){
  segs=segs.filter(Boolean);
  if(!segs.length) throw new Error("no playable tapes");
  return reindex({segs});
}
/* never two commercial breaks in a row (can happen if a show's file fails and gets dropped) */
function tidyBreaks(segs){const out=[];for(const x of segs){const p=out[out.length-1];if(x.isBreak&&p&&p.isBreak&&p.grp!==x.grp)continue;if(x.isBreak&&!p)continue;out.push(x)}return out.length?out:segs}
function reindex(sc){let t=0;sc.starts=sc.segs.map(x=>{const a=t;t+=x.dur;return a});sc.total=t;return sc}

const ENT={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",ndash:"-",mdash:"-",hellip:"…",rsquo:"’",lsquo:"‘",ldquo:"“",rdquo:"”",eacute:"é"};
const unent=t=>t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,e)=>{if(e[0]==="#"){const n=e[1].toLowerCase()==="x"?parseInt(e.slice(2),16):parseInt(e.slice(1),10);try{return String.fromCodePoint(n)}catch(x){return ""}}return ENT[e.toLowerCase()]??m});
function cleanDesc(h){
  if(!h)return "";
  const t=unent(String([].concat(h).join(" ")).replace(/<(br|\/p|\/div|\/li)\s*\/?>/gi," · ").replace(/<[^>]+>/g,""));
  const parts=t.replace(/https?:\/\/\S+/g,"").replace(/([.!?])\s+(?=[A-Z])/g,"$1\n").split(/\s*·\s*|\s*[\r\n]+\s*/)
    .map(x=>x.replace(/\s+/g," ").trim()).filter(x=>x&&x.length>1&&!DESC_JUNK.test(x));
  return parts.join(" · ").replace(/^this tape contains:?\s*·?\s*/i,"On this tape: ").replace(/this tape contains:?\s*·?\s*/ig,"On this tape: ").slice(0,260);
}
async function withBreaks(s,ch,pool){
  if(!pool)return s;
  const clips=pool.segs.filter(c=>!c.start&&c.dur<=180);
  if(clips.length<4)return s;
  const isOut=c=>/will return|we'll be right back|be right back/i.test(c.title), isIn=c=>/now continues|back to|and now/i.test(c.title);
  const outs=clips.filter(isOut), ins=clips.filter(isIn), mid=clips.filter(c=>!isOut(c)&&!isIn(c));
  const r=mulberry(seedOf(ch.id+"/breaks")), pick=a=>a[Math.floor(r()*a.length)];
  const out=[];let grp=0;
  for(const seg of s.segs){
    out.push(seg);grp++;
    const brk=[];
    if(outs.length)brk.push(pick(outs));
    const n=1+Math.floor(r()*2), pool2=mid.length?mid:clips;
    for(let k=0;k<n;k++){const c=pick(pool2);if(!brk.includes(c))brk.push(c)}
    if(ins.length)brk.push(pick(ins));
    for(const c of brk)out.push({...c,title:"Commercial Break",clip:c.title,isBreak:true,grp,start:0,notes:""});
  }
  return finish(out);
}

/* archive.org keeps a still of about every minute of every video. We store which seconds they were taken at, packed one
   character per still (the gap since the last one), so the wall can show the real frame a channel is on without loading video. */
function packTimes(a){let p=0,o="";for(const t of a){let g=t-p;p=t;while(g>85){o+="~";g-=85}o+=String.fromCharCode(40+g)}return o}
function unpackTimes(s){let p=0;const a=[];for(const c of s||""){const k=c.charCodeAt(0);if(k===126){p+=85;continue}p+=k-40;a.push(p)}return a}

async function getJSON(url, ms=12000){const ac=new AbortController();const t=setTimeout(()=>ac.abort(),ms);
  try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function archiveSearch(q, rows=300, sort="identifier asc"){
  const url="https://archive.org/advancedsearch.php?q="+encodeURIComponent("("+q+")"+EN_FILTER)+"&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=year&fl%5B%5D=date&rows="+rows+"&sort%5B%5D="+encodeURIComponent(sort)+"&output=json";
  return (await getJSON(url,25000)).response.docs;
}
async function pool(list,n,fn){const out=new Array(list.length);let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length){const k=i++;out[k]=await fn(list[k],k)}}));return out}
async function buildArchive(ch){
  const fixed=(ch.ids||[]).map(x=>typeof x==="string"?{identifier:x}:{identifier:x.id,all:!!x.all,only:x.only,show:x.show});
  let found=[];
  if(ch.q){try{found=(await archiveSearch(ch.q,ch.rows||300,ch.sort)).filter(d=>!fixed.some(f=>f.identifier===d.identifier))}catch(e){if(!fixed.length)throw e}}
  if(!fixed.length&&!found.length) throw new Error("no tapes");
  /* throw out what the title alone gives away, then open tapes a batch at a time until the channel is full */
  found=shuffleSeeded(found.filter(d=>titleOK(d,ch)),seedOf(ch.id));
  if(ch.match)found=found.filter(d=>ch.match.test(titleOf(d))).concat(found.filter(d=>!ch.match.test(titleOf(d))));
  if(ch.daily)found=found.filter(d=>TAPEISH.test(titleOf(d))).concat(found.filter(d=>!TAPEISH.test(titleOf(d))));
  const want=ch.limit||ITEMS_PER_CHANNEL, order=fixed.concat(found), good=[], began=Date.now();
  for(let at=0;at<order.length&&good.length<want&&at<want*4&&(!at||Date.now()-began<13000);){
    const wave=order.slice(at,at+Math.max(12,want-good.length+3));at+=wave.length;
    const metas=await pool(wave,12,d=>getJSON("https://archive.org/metadata/"+encodeURIComponent(d.identifier)).catch(()=>null));
    wave.forEach((d,i)=>{const x=tapeSegs(ch,d,metas[i]);if(x.length&&good.length<want)good.push(x)});
  }
  const segs=shuffleSeeded(good,seedOf(ch.id+"/order")).flat();
  if(ch.shows&&ch.year||ch.daily)segs.sort((a,b)=>seedOf(ch.id+a.item+a.file)-seedOf(ch.id+b.item+b.file));
  return finish(segs.map(hydrate));
}
/* one archive.org item, turned into the videos on it that are fit to air */
function tapeSegs(ch,d,m){
    const segs=[];
    if(!m||!m.files||m.is_dark||(m.metadata&&m.metadata["access-restricted-item"]==="true"))return segs;
    const md=m.metadata||{};
    const lang=[].concat(md.language||[]).join(" ").toLowerCase();
    if(lang&&!/eng/.test(lang))return segs;
    if(!d.title)d.title=md.title;
    if(!d.year)d.year=md.year||String(md.date||"").slice(0,4);
    if(!d.date)d.date=md.date||"";
    const notes=cleanDesc(md.description);
    /* era check: the earliest year named in the title or description must be within the channel's era.
       Catches modern uploads like a 2026 phone video of a TV. Items that name no year are kept. */
    if(!d.all&&looksForeign(titleOf(d)+" "+notes))return segs;
    if(!d.all&&(RIP_RE.test(titleOf(d)+" "+notes)||FILMED_RE.test(titleOf(d)+" "+notes)))return segs;
    if(!d.all){
      const yrs=(titleOf(d)+" "+notes).match(/\b(19[3-9]\d|20[0-3]\d)\b/g);
      if(yrs&&Math.min(...yrs.map(Number))>(ch.maxYear||2009))return segs;
    }
    if(!d.all&&!titleOK(d,ch))return segs;
    if(!d.all&&ADULT.test(titleOf(d)+" "+[].concat(md.subject||[]).join(" ")+" "+notes))return segs;
    /* the year on the label: the one in the title if there is one, and never the year somebody uploaded it */
    const max=ch.maxYear||2009, own=(titleOf(d).match(YEAR_RE)||[]).map(Number).find(y=>y<=max);
    const year=own||(+d.year&&+d.year<=max?String(d.year):""), date=+String(d.date||"").slice(0,4)<=max?String(d.date||"").slice(0,10):"";
    const name=cleanTitle(titleOf(d)||d.identifier);
    const groups={}, shots={};
    for(const f of m.files){
      const th=f.format==="Thumbnail"&&f.name.match(/^([^/]+\.thumbs\/)(.+)_(\d{6})\.jpg$/);if(th){(shots[th[2]]||=[]).push(+th[3]);continue}
      if(d.only&&!d.only.test(f.name))continue;
      if(!/\.mp4$/i.test(f.name)||f.private==="true"||NON_EN_FILE.test(f.name)||(+f.height&&+f.height<200)||(!d.all&&(RIP_RE.test(f.name)||FILMED_RE.test(f.name))))continue;
      if(!d.all){const hay=titleOf(d)+" "+f.name;if(ch.match&&!ch.match.test(hay))continue;if(ch.exclude&&ch.exclude.test(hay))continue;if(ch.shows&&SHOW_SKIP.test(hay))continue}
      const base=f.name.replace(/(\.ia)?\.mp4$/i,"").replace(/_512kb$/i,"");
      (groups[base]||=[]).push(f);
    }
    let bases=Object.keys(groups).sort();
    if(bases.length>(d.all?16:10))bases=shuffleSeeded(bases,seedOf(d.identifier)).slice(0,d.all?16:10).sort();   // one big upload can't take over a channel
    let labels=bases.map(partLabel);if(new Set(labels).size<labels.length)labels=bases.map((_,i)=>`Part ${i+1}`);
    for(const base of bases){
      const fs=groups[base];
      const dur=Math.max(...fs.map(f=>parseLen(f.length)));
      if(dur<(ch.minDur||(ch.shows?600:20))||dur>(ch.maxDur||Infinity))continue;
      fs.sort((a,b)=>(+a.size||9e12)-(+b.size||9e12));
      if(+fs[0].size&&(+fs[0].size*8)/(dur*1e6)>(ch.maxMbps||(ch.shows?5:MAX_MBPS)))continue;
      if(+fs[0].size&&dur>60&&(+fs[0].size*8)/(dur*1e6)<0.18)continue; // too low-bitrate to watch
      const shot=shots[base]||shots[base.split("/").pop()];
      segs.push({title:name+(bases.length>1?", "+labels[bases.indexOf(base)].toLowerCase():""), year, date, dur,
        mbps:+fs[0].size?Math.round((+fs[0].size*8)/(dur*1e6)*100)/100:0, notes, item:d.identifier, show:d.show, file:fs[0].name,
        th:shot&&shot.length?base.split("/").pop():"", tt:shot?packTimes(shot.sort((a,b)=>a-b)):""});
    }
    return segs;
}
/* the short form that's stored and sent, and back again */
const slim=x=>({t:x.title,w:x.show||undefined,y:x.year,a:x.date||undefined,d:Math.round(x.dur*100)/100,m:x.mbps||undefined,n:x.notes||undefined,i:x.item,f:x.file,h:x.th||undefined,s:x.tt||undefined,u:x.item?undefined:x.src,l:x.item?undefined:x.link,v:x.item?undefined:x.via});
const fat=x=>hydrate({title:cleanTitle(x.t),show:x.w||"",year:x.y||"",date:x.a||"",dur:x.d,mbps:x.m||0,notes:cleanDesc(x.n),item:x.i,file:x.f,th:x.h||"",tt:x.s||"",src:x.u,link:x.l,via:x.v});
function hydrate(x){
  if(x.item){x.src="https://archive.org/download/"+encodeURIComponent(x.item)+"/"+encPath(x.file);x.link="https://archive.org/details/"+x.item;x.via="via archive.org"}
  return x;
}
/* most items name a still by the second it was taken; some just count 1, 2, 3 and space them evenly over the tape */
function stillTimes(seg){
  if(seg.times)return seg.times;
  const a=unpackTimes(seg.tt), n=a.length, even=n>3&&a[0]<=1&&a[n-1]<=n+1&&seg.dur>n*4;
  seg.gap=even?seg.dur/a[n-1]:0;
  return seg.times=even?a.map(k=>Math.max(0,Math.round((k-.5)*seg.gap))):a;
}
/* the still nearest to a moment in a tape (a bit before it, never after, so it can't spoil anything) */
function stillFor(seg,at){
  if(!seg||!seg.th)return "";
  const a=stillTimes(seg);if(!a.length)return "";
  let lo=0,hi=a.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(a[m]<=at)lo=m;else hi=m-1}
  return stillURL(seg,a[lo]);
}
const stillURL=(seg,sec)=>"https://archive.org/download/"+encodeURIComponent(seg.item)+"/"+encodeURIComponent(seg.item)+".thumbs/"+encodeURIComponent(seg.th)+"_"+String(seg.gap?Math.round(sec/seg.gap+.5):sec).padStart(6,"0")+".jpg";

function nasaDuration(meta){
  let best=0,fallback=0;
  for(const [k,v] of Object.entries(meta||{})){
    if(!/duration/i.test(k))continue;
    const s=parseLen(v);
    if(!(s>0&&s<6*3600))continue;
    if(/(^|:)Duration$/.test(k))best=Math.max(best,s);else fallback=Math.max(fallback,s);
  }
  return best||fallback;
}
async function buildNasa(ch){
  let items=[];
  for(const q of [].concat(ch.q)){
    try{const j=await getJSON("https://images-api.nasa.gov/search?media_type=video&page_size=100&q="+encodeURIComponent(q));items.push(...j.collection.items)}catch(e){}
  }
  const seen=new Set();
  items=items.filter(it=>{const id=it.data&&it.data[0]&&it.data[0].nasa_id;if(!id||seen.has(id))return false;seen.add(id);return true})
             .sort((a,b)=>a.data[0].nasa_id<b.data[0].nasa_id?-1:1);
  if(!items.length) throw new Error("no NASA video");
  const pick=shuffleSeeded(items,seedOf(ch.id)).slice(0,14);
  const segs=await Promise.all(pick.map(async it=>{
    const d=it.data[0], id=d.nasa_id;
    let files=null;try{files=await getJSON(https(it.href))}catch(e){}
    let mp4=null;
    if(Array.isArray(files)){
      for(const p of ["~medium.mp4","~large.mp4","~mobile.mp4","~small.mp4","~preview.mp4","~orig.mp4"]){mp4=files.find(f=>f.endsWith(p));if(mp4)break}
      mp4=mp4||files.find(f=>/\.mp4$/i.test(f));
    }
    mp4=mp4?https(mp4):`https://images-assets.nasa.gov/video/${encodeURIComponent(id)}/${encodeURIComponent(id)}~medium.mp4`;
    let dur=0;
    const metaUrl=Array.isArray(files)&&files.find(f=>/metadata\.json$/i.test(f));
    if(metaUrl){try{dur=nasaDuration(await getJSON(https(metaUrl)))}catch(e){}}
    if(!dur&&typeof document!=="undefined")dur=await probeDuration(mp4);
    if(!dur||dur<10)return null;
    return {title:cleanTitle(String(d.title||id)).replace(/^(iss|jsc|ksc|nhq)[\w-]*\d\w*[ -]+/i,"").replace(/ \d{6}$/,"")||id, year:(d.date_created||"").slice(0,4), dur, src:mp4,
      link:"https://images.nasa.gov/details/"+encodeURIComponent(id), via:"via NASA"};
  }));
  return finish(segs);
}

/* lineup without ad breaks (those are stitched in by whoever plays it, from the shared pools) */
const buildLineup = ch => { const d=lineupDef(ch); return d.type==="nasa"?buildNasa(d):buildArchive(d) };
/* every lineup that can be asked for: channels, ad pools and the seasonal blocks of VOID PRIME */
const LINEUPS=new Map([...CHANNELS.filter(c=>c.type==="archive"||c.type==="nasa"),...Object.values(BREAK_POOLS),...Object.values(PRIME_INLINE)].map(c=>[c.id,c]));

{mulberry,seedOf,shuffleSeeded,parseLen,encPath,https,CHANNELS,BREAK_POOLS,PRIME_INLINE,YEAR_FROM,YEAR_TO,etDate,lineupDef,lineupKey,LINEUP_VER,LINEUPS,
  cleanDesc,finish,reindex,tidyBreaks,withBreaks,buildLineup,slim,fat,stillFor,stillURL,stillTimes,unpackTimes,packTimes,getJSON};
/* ================= SHOW NAMES =================
   The archive files tapes under whatever the person who digitized them typed ("Capoland Tape 10 - USA & Toonami 98' Airings
   Of Sailor Moon Classic"). TV never talked like that. This reads the show, or failing that the block or the network, out of
   the label, so listings say what a TV would say: Sailor Moon. The label itself stays on seg.tape.
   One show per entry: Name on screen=other spellings,comma separated. Matching ignores case, punctuation and spacing. */
const SHOW_LIST=`
Sailor Moon|Dragon Ball Z=dbz,dragonball z,dragon ball z kai|Dragon Ball GT=dbgt|Dragon Ball|Cardcaptors=cardcaptor sakura,card captors|Tenchi Muyo!=tenchi muyo,tenchi universe,tenchi in tokyo,tenchi|YuYu Hakusho=yu yu hakusho|Rurouni Kenshin|Outlaw Star|The Big O=big o|Cowboy Bebop|Gundam Wing=mobile suit gundam wing|Mobile Suit Gundam 0083=gundam 0083,0083 stardust memory|Mobile Suit Gundam 0080=gundam 0080|G Gundam|SD Gundam Force=sd gundam|Gundam Seed|The 08th MS Team=08th ms team|Mobile Suit Gundam=gundam|Robotech|Voltron|ThunderCats|SilverHawks|Zoids=zoids new century zero,zoids chaotic century,zoids final four|Ronin Warriors|Reboot|Beast Wars|Beast Machines|Transformers: Robots in Disguise=robots in disguise,rid01|Transformers|Hamtaro|Naruto|One Piece|Bleach|Inuyasha=inu yasha|Fullmetal Alchemist=full metal alchemist,fma|FLCL=fooly cooly|Samurai Champloo|Ghost in the Shell|Trigun|Hellsing|Lupin the 3rd=lupin the third,lupin iii,lupin|Witch Hunter Robin|Wolf's Rain|Paranoia Agent|Death Note|Neon Genesis Evangelion=evangelion|Blue Gender|Case Closed|Reign: The Conqueror=reign the conqueror|Pilot Candidate|Kikaider|Dai-Guard=dai guard,daiguard|Gigantor|Record of Lodoss War=lodoss|Vision of Escaflowne=escaflowne|Akira|Vampire Hunter D|Ninja Scroll|Demon City Shinjuku|Dominion Tank Police|Project A-Ko=project a ko|Roujin Z|Venus Wars|Gall Force|Casshan: Robot Hunter=casshan|Cyber City Oedo 808=cyber city oedo,oedo 808|RG Veda|Iria: Zeiram the Animation=iria|Galaxy Express 999=galaxy express|Lensman|Robot Carnival|Appleseed|Green Legend Ran|Tokyo Babylon|Armitage III=armitage|Giant Robo|Slayers|Ranma 1/2=ranma 1 2,ranma|Bubblegum Crisis|Magic Knight Rayearth=rayearth|Maison Ikkoku|Urusei Yatsura=lum invader,lum the invader|The Rose of Versailles=rose of versailles,rose versailles|Haunted Junction|Marmalade Boy|Serendipity the Pink Dragon=serendipity|Captain Harlock=harlock|Starvengers=getter robo|Danguard Ace|Force Five|Star Blazers=space battleship yamato|Battle of the Planets|G-Force: Guardians of Space=g force guardians,gforce|Kimba the White Lion=kimba|Speed Racer X|Speed Racer|Astro Boy|8th Man|Marine Boy|Tranzor Z|Samurai Pizza Cats|Pokémon=pokemon|Digimon=digimon frontier,digimon tamers|Yu-Gi-Oh! GX=yu gi oh gx|Yu-Gi-Oh!=yu gi oh,yugioh|Medabots|Monster Rancher|Mon Colle Knights|Flint the Time Detective=flint the time|Shaman King|Sonic X|Beyblade|Bakugan|Duel Masters|MegaMan NT Warrior=megaman nt|Megaman|Cubix|Ultimate Muscle|Kirby: Right Back at Ya!=kirby right back|Fighting Foodons|Hello Kitty|Made in Abyss|Attack on Titan|Soul Eater|Deadman Wonderland|Daigunder|Super Robot Monkey Team|Cybersix|Gravitation|Hajime no Ippo|Kill la Kill|
Dexter's Laboratory=dexters lab|The Powerpuff Girls=powerpuff|Johnny Bravo|Cow and Chicken|I Am Weasel|Ed, Edd n Eddy=ed edd n eddy,ed edd and eddy|Courage the Cowardly Dog=courage the cowardly|Mike, Lu & Og=mike lu and og|Samurai Jack|Sheep in the Big City|Time Squad|Grim & Evil=grim and evil|The Grim Adventures of Billy & Mandy=billy and mandy|Codename: Kids Next Door=kids next door,knd|Foster's Home for Imaginary Friends=fosters home|Teen Titans|Justice League Unlimited|Justice League|Star Wars: Clone Wars=clone wars|Camp Lazlo|My Gym Partner's a Monkey=my gym partner|Ben 10|Megas XLR|The Life and Times of Juniper Lee=juniper lee|Hi Hi Puffy AmiYumi=puffy amiyumi|Evil Con Carne|Space Ghost Coast to Coast=coast to coast|Space Ghost|Toon Heads=toonheads|The Moxy Show=moxy|What a Cartoon!=what a cartoon|Cartoon Planet|2 Stupid Dogs=two stupid dogs|SWAT Kats|Jonny Quest|The Flintstones=flintstones,stones a thon|The Jetsons=jetsons|Yogi Bear=yogi|Huckleberry Hound|Quick Draw McGraw|Top Cat|Pixie & Dixie=pixie and dixie|Wacky Races|Dastardly and Muttley|Josie and the Pussycats|Captain Caveman|Hong Kong Phooey|The Smurfs=smurfs|Snorks|Speed Buggy|The Skatebirds=skatebirds|Banana Splits|Laff-A-Lympics=laff a lympics|Magilla Gorilla|A Pup Named Scooby-Doo=pup named|Scooby-Doo=scooby,scooby and scrappy|Tom and Jerry=tom y jerry|Looney Tunes=merrie melodies,bugs bunny,bosko,daffy duck,porky pig|Popeye|Betty Boop|Felix the Cat|Casper and Friends|Casper|Woody Woodpecker|Mighty Mouse|Heckle and Jeckle|Rocky and Bullwinkle=bullwinkle|Underdog|Droopy|Tex Avery|Screen Songs=screen song|Color Classics=color classic|Superman|
Aqua Teen Hunger Force=aqua teen|Sealab 2021=sealab|Harvey Birdman, Attorney at Law=harvey birdman,birdman attorney|The Brak Show=brak show|Robot Chicken|The Venture Bros.=venture bros|Tim and Eric=tom goes to the mayor|Metalocalypse|Moral Orel|Squidbillies|12 Oz. Mouse=12 oz mouse|The Boondocks=boondocks|Home Movies=home movies adult swim|Futurama|Family Guy|American Dad|The Oblongs=oblongs|Mission Hill|Baby Blues|The Eric Andre Show=eric andre|King of the Hill|The Simpsons=simpsons|Daria|Beavis and Butt-Head=beavis|Æon Flux=aeon flux|The Maxx|Liquid Television|Celebrity Deathmatch|The Head|South Park|Duckman|The Critic|The Ren & Stimpy Show=ren and stimpy,ren stimpy|Dr. Katz=dr katz|Clone High|Happy Tree Friends|
Rugrats|Doug|Rocko's Modern Life=rocko|Aaahh!!! Real Monsters=real monsters|Hey Arnold!=hey arnold|The Angry Beavers=angry beavers|CatDog|KaBlam!=kablam|The Wild Thornberrys=wild thornberrys|SpongeBob SquarePants=spongebob|Rocket Power|As Told by Ginger|Invader Zim|The Fairly OddParents=fairly oddparents,fairly odd parents|Danny Phantom|Avatar: The Last Airbender=avatar the last|Jimmy Neutron|My Life as a Teenage Robot=teenage robot|All That|Kenan & Kel=kenan and kel|Clarissa Explains It All=clarissa|Are You Afraid of the Dark?=are you afraid of the dark,afraid of the dark|The Adventures of Pete & Pete=pete and pete|Salute Your Shorts|Hey Dude|Legends of the Hidden Temple=hidden temple|Double Dare 2000|Super Sloppy Double Dare|Family Double Dare|Double Dare|Nickelodeon GUTS=nickelodeon guts,global guts|Figure It Out|Finders Keepers|Wild & Crazy Kids=wild and crazy kids|What Would You Do?=what would you do|Think Fast|Nick Arcade|Get the Picture|Slime Time Live=slimetime live,slime time live|You Can't Do That on Television=you cant do that on television|Nick News|The Amanda Show=amanda show|Drake & Josh=drake and josh|Zoey 101|The Secret World of Alex Mack=alex mack|Space Cases|Shelby Woo|Roundhouse|Weinerville|Gullah Gullah Island|Eureeka's Castle=eureekas castle|Blue's Clues=blues clues|Dora the Explorer|Little Bear|Franklin|Bob the Builder|Maisy|Little Bill|Bananas in Pyjamas=bananas in pajamas|AstroBlast|
DuckTales=duck tales|Chip 'n Dale Rescue Rangers=chip n dale,rescue rangers|TaleSpin|Darkwing Duck|Goof Troop|Bonkers|Gargoyles|Gummi Bears|Aladdin|The Little Mermaid=little mermaid|Timon & Pumbaa=timon and pumbaa|Mighty Ducks|Quack Pack|Recess|Pepper Ann|Disney's Doug=disneys doug,brand spanking new doug|House of Mouse|Buzz Lightyear of Star Command=buzz lightyear|The Weekenders=weekenders|Teacher's Pet|Lloyd in Space|Kim Possible|Lilo & Stitch=lilo and stitch|The Proud Family=proud family|Lizzie McGuire|Even Stevens|That's So Raven=thats so raven|Hannah Montana|The Suite Life of Zack & Cody=suite life|Phineas and Ferb|Welcome to Pooh Corner=pooh corner|The New Adventures of Winnie the Pooh=new adventures of winnie|Winnie the Pooh|Bear in the Big Blue House=big blue house|The Wonderful World of Disney=wonderful world of disney|The Mickey Mouse Club=mickey mouse club|Mickey Mouse|Donald Duck|
Tiny Toon Adventures=tiny toon|Animaniacs|Pinky and the Brain=pinky|Freakazoid!=freakazoid|Batman: The Animated Series=batman the ani|The New Batman Adventures|Batman Beyond|The Batman|Batman|Superman: The Animated Series=superman the animated|Static Shock|Xiaolin Showdown|Jackie Chan Adventures=jackie chan adv|The Zeta Project=zeta project|X-Men: Evolution=x men evolution,xmen evolution|X-Men=x men,xmen|Spider-Man=spider man,spiderman|The Tick|Eek! The Cat=eek the cat|Taz-Mania=tazmania,taz mania|Bobby's World=bobbys world|Life with Louie|Goosebumps|Mighty Morphin Power Rangers=mighty morphin,mmpr|Power Rangers Lightspeed Rescue=lightspeed rescue|Power Rangers Wild Force|Power Rangers Ninja Storm|Power Rangers Jungle Fury|Power Rangers Dino Thunder=dino thunder|Power Rangers|Masked Rider|VR Troopers|Big Bad Beetleborgs=beetleborgs|Ultraman Gaia|Ultraman|Kamen Rider|Animorphs|Sylvester & Tweety Mysteries=sylvester and tweety,tweety mysteries|Road Rovers|Histeria!=histeria|Earthworm Jim|Johnny Test|Loonatics Unleashed|Archie's Weird Mysteries=archies weird|Totally Spies!=totally spies|Teenage Mutant Ninja Turtles=ninja turtles,tmnt|Winx Club|Magical DoReMi=doremi|Dog City|Peter Pan and the Pirates=peter pan|Attack of the Killer Tomatoes|Carmen Sandiego|The Magic School Bus=magic school bus|Donkey Kong Country|Super Mario Bros. Super Show=super mario|Sonic the Hedgehog|Captain N|Captain Planet|Camp Candy|Beetlejuice|The Real Ghostbusters=real ghostbusters|Ghostbusters|Garfield and Friends|Garfield|Muppet Babies|Fraggle Rock|The Muppet Show=muppet show|The Muppets=muppet,muppets|Alvin and the Chipmunks=alvin and|Inspector Gadget|He-Man and the Masters of the Universe=he man,heman|She-Ra: Princess of Power=she ra|G.I. Joe=gi joe,g i joe|Jem|Go-Bots=gobots,go bots|M.A.S.K.=kenner mask|C.O.P.S.=cops animated|My Little Pony|Care Bears|Strawberry Shortcake|Rainbow Brite|Centurions|Bravestarr|The Beatles=beatles|Beakman's World=beakman|Cowboys of Moo Mesa=moo mesa|The Addams Family=addams family|The Addams Family=addams|The Munsters=munsters|Dennis the Menace|Heathcliff|Richie Rich|Fat Albert|Schoolhouse Rock!=schoolhouse rock|Pee-wee's Playhouse=pee wee|Land of the Lost|H.R. Pufnstuf=pufnstuf|The Krofft Supershow=krofft|Isis=secrets of isis|Oddities|Bozo=bozo the clown|Percy the Park Keeper|Postman Pat|The Clangers=clangers|Mr. Men and Little Miss=mr men|Lizzie Dripping|Sooty|Supercar|Spot|Birdman and the Galaxy Trio=galaxy trio|
Sesame Street|Mister Rogers' Neighborhood=mister rogers,mr rogers|Reading Rainbow|Bill Nye the Science Guy=bill nye|3-2-1 Contact=3 2 1 contact|Zoom|Arthur|Barney & Friends=barney|Lamb Chop's Play-Along=lamb chop|Shining Time Station|Thomas & Friends=thomas and friends,thomas the tank|Teletubbies|Wishbone|Ghostwriter|Kratts' Creatures=kratts|Dragon Tales|Clifford the Big Red Dog=clifford|Caillou|Bookworm Bunch|Square One TV=square one|The Electric Company=electric company|Nova|Nature|Frontline|Mystery!|Masterpiece Theatre|Austin City Limits|Wall Street Week|This Old House|Charlie Rose|The Joy of Painting=joy of painting|Playschool|Rainbow|GamesMaster|Doctor Who=dr who|Blake's 7|Red Dwarf|Monty Python's Flying Circus=monty python|Fawlty Towers|Last of the Summer Wine=summer wine|Are You Being Served?=are you being served|
Mystery Science Theater 3000=mst3k,mystery science theater,mystery science|Star Trek: The Next Generation=next generation,tng|Star Trek: Deep Space Nine=deep space nine,deep space 9,ds9|Star Trek: Voyager=star trek voyager|Star Trek: The Animated Series=star trek the animated|Star Trek|Babylon 5|Space: 1999=space 1999|Battlestar Galactica|Buck Rogers|The Outer Limits=outer limits|The Twilight Zone=twilight zone|Tales of Tomorrow|One Step Beyond|Science Fiction Theatre=science fiction theat|Lights Out|13 Demon Street|Tales from the Crypt|Tales from the Darkside|Monsters|Friday the 13th: The Series=friday the 13th the series|Quantum Leap|Sliders|seaQuest DSV=seaquest|The X-Files=x files|Millennium|Xena: Warrior Princess=xena|Hercules: The Legendary Journeys=hercules|Highlander|Baywatch|Knight Rider|The A-Team=a team|Airwolf|MacGyver|Lois & Clark=lois and clark|Smallville|Buffy the Vampire Slayer=buffy|Charmed|Dark Shadows|Sightings|Beyond Reality|Swamp Thing|The Flash=the flash|The Incredible Hulk=incredible hulk|Wonder Woman|The Six Million Dollar Man=six million dollar|The Bionic Woman=bionic woman|Lost in Space|Voyage to the Bottom of the Sea|Land of the Giants|The Time Tunnel|Farscape|Stargate SG-1=stargate|Ghost Hunters|
Captain Video|Flash Gordon Conquers the Universe=flash gordon conquers|Flash Gordon|Undersea Kingdom|Radar Men from the Moon=radar men|Commando Cody|King of the Rocket Men=rocket men|The Phantom Creeps=phantom creeps|Zombies of the Stratosphere|
Seinfeld|Friends|Frasier|Cheers|ER=e r nbc|Mad About You|Wings|NewsRadio|3rd Rock from the Sun=3rd rock|Will & Grace=will and grace|Just Shoot Me!=just shoot me|Caroline in the City|Suddenly Susan|Night Court|The Cosby Show=cosby show|A Different World|Family Ties|The Golden Girls=golden girls|Empty Nest|ALF|The Fresh Prince of Bel-Air=fresh prince|Blossom|Full House|Family Matters|Step by Step=step by step abc|Boy Meets World|Perfect Strangers|Dinosaurs|Hangin' with Mr. Cooper=mr cooper|Baby Talk|Going Places|Sabrina the Teenage Witch=sabrina|Teen Angel|You Wish|Clueless|Two of a Kind|Home Improvement|Roseanne|Coach|The Wonder Years=wonder years|Growing Pains|Who's the Boss?=whos the boss|Married... with Children=married with children|In Living Color|Martin|Living Single|New York Undercover|Melrose Place|Beverly Hills, 90210=90210|Party of Five|Ally McBeal|That '70s Show=that 70s show|Malcolm in the Middle|The Nanny|Murphy Brown|Designing Women|Everybody Loves Raymond=everybody loves raymond|The King of Queens=king of queens|Touched by an Angel|Walker, Texas Ranger=walker texas|Dr. Quinn, Medicine Woman=dr quinn|Murder, She Wrote=murder she wrote|Diagnosis Murder|Matlock|Magnum, P.I.=magnum pi,magnum p i|Miami Vice|Hill Street Blues|L.A. Law=la law|Law & Order: Special Victims Unit=law and order svu,special victims|Law & Order=law and order|NYPD Blue|Homicide: Life on the Street=homicide life|Homicide|CSI|The West Wing=west wing|The Practice|Chicago Hope|The Pretender=pretender|Profiler|Sleepwalkers|Twin Peaks|Northern Exposure|Picket Fences|Dynasty|Dallas|Knots Landing|Falcon Crest|The Love Boat=love boat|Fantasy Island|Charlie's Angels=charlies angels|Three's Company=threes company|Happy Days|Laverne & Shirley=laverne and shirley|Mork & Mindy=mork and mindy|Welcome Back, Kotter=welcome back kotter|What's Happening!!=whats happening|Good Times|The Jeffersons=jeffersons|Sanford and Son|All in the Family|Maude|One Day at a Time|M*A*S*H=mash|The Mary Tyler Moore Show=mary tyler moore|The Bob Newhart Show=bob newhart|Newhart|Rhoda|WKRP in Cincinnati=wkrp|Taxi|Barney Miller|Soap|The Odd Couple=odd couple|The Brady Bunch=brady bunch|The Partridge Family=partridge family|Gilligan's Island=gilligans isl|I Dream of Jeannie=dream of jeannie|Bewitched|The Beverly Hillbillies=beverly hillbillies|Petticoat Junction|Green Acres|Hogan's Heroes=hogans heroes|Get Smart|Mister Ed=mr ed|My Favorite Martian|The Dick Van Dyke Show=dick van dyke|The Andy Griffith Show=andy griffith|Leave It to Beaver|I Love Lucy|The Lucy Show=lucy show|Here's Lucy=heres lucy|The Honeymooners=honeymooners|Make Room for Daddy|Father Knows Best|The Donna Reed Show=donna reed|The Farmer's Daughter=farmers daughter|The Adventures of Ozzie and Harriet=ozzie and harriet|The Buster Keaton Show=buster keaton show|The Jimmy Durante Show=jimmy durante|The Jack Benny Program=jack benny|The Burns and Allen Show=burns and allen|Texaco Star Theatre=texaco star|The Red Skelton Show=red skelton|The Colgate Comedy Hour=colgate comedy|The Milton Berle Show=milton berle|You Bet Your Life|Victory at Sea|The Frank Sinatra Show=frank sinatra show|The Ed Sullivan Show=ed sullivan|Your Show of Shows|Kraft Television Theatre|Studio One|Playhouse 90|Telephone Time|Alfred Hitchcock Presents=alfred hitchcock presents|Dragnet|Racket Squad|Peter Gunn|Man with a Camera|Dangerous Assignment|Mr. and Mrs. North=mr and mrs north|Sherlock Holmes|Dick Tracy|Highway Patrol|Martin Kane|Boston Blackie|Decoy|Perry Mason|Trackdown|The Lone Ranger=lone ranger|The Roy Rogers Show=roy rogers|Gunsmoke|Bonanza|Rawhide|Wagon Train|Branded|The Rifleman=rifleman|Maverick|Annie Oakley|The Cisco Kid=cisco kid|Death Valley Days|The Avengers=avengers|The Saint|The Prisoner|Danger Man|Ironside|N.Y.P.D.=nypd s01|Adam-12=adam 12|Emergency!=emergency|Kojak|Columbo|Starsky & Hutch=starsky|Hawaii Five-O=hawaii five|The Rockford Files=rockford|Mission: Impossible=mission impossible|The Man from U.N.C.L.E.=man from uncle|Daktari|Flipper|Lassie|Gentle Ben|Mutual of Omaha's Wild Kingdom=wild kingdom|The Cousteau Odyssey=cousteau|Tabitha|Blansky's Beauties|Dusty's Trail=dustys trail|Pink Lady|One Life to Live|All My Children|General Hospital|Days of Our Lives|The Young and the Restless=young and the restless|As the World Turns|Guiding Light|Another World|Santa Barbara|Passions|The OC=the oc|Monk|Survivor|American Idol|Fear Factor|Las Vegas|Heroes=heroes nbc|Jericho|My Name Is Earl|The Office=the office nbc|30 Rock|
The Tonight Show Starring Johnny Carson=johnny carson,carson|The Tonight Show with Jay Leno=jay leno,leno|The Tonight Show=tonight show|Late Night with David Letterman=late night with david l|The Late Show with David Letterman=late show with david,letterman,d lett|Late Night with Conan O'Brien=conan|The Arsenio Hall Show=arsenio|The Late Late Show=late late show|Politically Incorrect|The Daily Show=daily show|Saturday Night Live=snl|The Kids in the Hall=kids in the hall|Mr. Show=mr show|The Ben Stiller Show=ben stiller|Upright Citizens Brigade|SCTV=second city television|MADtv=mad tv,madtv|The State|The Benny Hill Show=benny hill|Rowan & Martin's Laugh-In=laugh in|The Carol Burnett Show=carol burnett|Hee Haw|Donahue|The Oprah Winfrey Show=oprah|Geraldo|Sally Jessy Raphael=sally jessy|Ricki Lake|The Jerry Springer Show=springer|The Montel Williams Show=montel|Jenny Jones|Maury=maury povich|The Rosie O'Donnell Show=rosie o|Live with Regis=regis|Judge Judy|Judge Mathis|The People's Court=peoples court|The Richard Simmons Show=richard simmons|Unsolved Mysteries|America's Most Wanted=americas most wanted|Rescue 911|Cops|Real TV|Ripley's Believe It or Not!=ripleys|Entertainment Tonight=ent tonight,entertainment tonight|Access Hollywood|Inside Edition|Hard Copy|A Current Affair=current affair|America's Funniest Home Videos=americas funniest|America's Funniest People|Dateline NBC=dateline|20/20=20 20 abc,abc 20 20|60 Minutes|48 Hours|Primetime Live|Nightline|Good Morning America=good morning america|Today=today show|Biography=a and e biography|MXC|Iron Chef|MythBusters|Junkyard Wars|Trading Spaces|Cribs=mtv cribs|
The Price Is Right=price is right|Wheel of Fortune|Jeopardy!=jeopardy|Family Feud|Press Your Luck|Match Game|Hollywood Squares|Let's Make a Deal=lets make a deal|The $20,000 Pyramid=20 000 pyramid|The $25,000 Pyramid=25 000 pyramid|Pyramid|The $64,000 Question=64 000 question|Password|What's My Line?=whats my line|I've Got a Secret=ive got a secret|To Tell the Truth|Body Language|Card Sharks|Tic Tac Dough|The Joker's Wild=jokers wild|Name That Tune|The Newlywed Game=newlywed game|The Dating Game=dating game|The Gong Show=gong show|Win, Lose or Draw=win lose or draw|Supermarket Sweep|Scrabble|Sale of the Century|Concentration|Who Wants to Be a Millionaire=wants to be a millionaire|American Gladiators|Star Search|Battle of the Network Stars|Strike It Rich|Stump the Stars|Queen for a Day|Beat the Clock|Truth or Consequences|Starcade|
120 Minutes|Headbangers Ball|Yo! MTV Raps=yo mtv|Rap City|Video Soul|Friday Night Videos|Total Request Live=trl|MTV Unplugged=unplugged|House of Style|Alternative Nation|Post Modern MTV|Pop-Up Video=pop up video|Behind the Music|Soul Train|American Bandstand|Solid Gold|Don Kirshner's Rock Concert=don kirshner,kirshner|The Midnight Special=midnight special|Night Flight|Remote Control|The Real World=real world|Road Rules|Jackass|The Box=the box music,the box uk,hours of the box|Much Music=muchmusic|Lollapalooza|Woodstock '94=woodstock 94|MTV Video Music Awards=video music awards,vmas|
WWF Monday Night Raw=monday night raw,wwf raw|WWF SmackDown!=smackdown|WWF Superstars|WWF Royal Rumble=royal rumble|WWF Survivor Series=survivor series|WrestleMania|SummerSlam|WWF Livewire=livewire|WCW Monday Nitro=wcw nitro,monday nitro,nitro|WCW Thunder|WCW Saturday Night|WCW Pay-Per-View=wcw pay per view,wcw ppv|WCW|WWF Wrestling=wwf|ECW|NWA Clash of the Champions=clash of the champions|NWA Wrestling=nwa|AWA Wrestling=awa|Memphis Wrestling=memphis wrestling|Mid-South Wrestling=mid south wrestling|World Class Championship Wrestling=world class championship,wccw|GLOW|
The French Chef=french chef|Julia Child|The Frugal Gourmet=frugal gourmet|Great Chefs|Yan Can Cook|Molto Mario|Emeril Live=emeril|The Computer Chronicles=computer chronicles,cc 122|Net Cafe|Computer Bowl|X-Play=x play,xplay|Attack of the Show|The Screen Savers=screen savers|Call for Help|Cinematech|GamePro TV=gamepro|Video Power|
A Charlie Brown Christmas=charlie brown christmas|It's the Great Pumpkin, Charlie Brown=great pumpkin|Charlie Brown=peanuts special|Frosty the Snowman=frosty|Rudolph the Red-Nosed Reindeer=rudolph|How the Grinch Stole Christmas!=grinch stole|Halloween Is Grinch Night=grinch nig|Santa Claus Is Comin' to Town=santa claus is com|The Paul Lynde Halloween Special=paul lynde|Bob Hope Christmas Special=bob hope chr|A Muppet Family Christmas|It's a Wonderful Life=wonderful life|A Christmas Carol=christmas carol|Dick Clark's New Year's Rockin' Eve=dick clark new y,rockin eve|Macy's Thanksgiving Day Parade=macys thanksgiving,thanksgiving day parade|The Yule Log=yule log|The Black & White Minstrel Show=minstrel show|
411 Video Magazine=411vm,411vp|Skateboarding|Denise Austin|Jane Fonda's Workout=jane fonda|The Firm=the firm tough,the firm parts|Body Flex|Aerobics Oz Style=oz style|Elvira's Movie Macabre=elvira,cassandra peterson|Svengoolie|Creature Feature|USA Up All Night=up all night|Monstervision=joe bob|Godzilla`;
/* blocks and networks: used only when no show is named on the label */
const BLOCK_LIST=`Toonami: Midnight Run=midnight run|Toonami: Giant Robot Week=giant robot week|Toonami: Rising Sun=toonami rising sun|Toonami|Adult Swim Action=adult swim action,saturday ac tn|Adult Swim|Cartoon Cartoon Fridays=cartoon cartoon fri,cartoon network fridays|SNICK=snick|Saturday Anime=saturday anime,anime saturday|Ani-Monday=ani monday|FoxBox=foxbox,fox box|4Kids TV=4kids|Kids' WB!=kids wb|Fox Kids|UPN Kids|Jetix|TGIF|Must See TV=must see tv|Disney's One Saturday Morning=one saturday morning|The Disney Afternoon=disney afternoon|Nick at Nite|Nick Jr.=nick jr|Playhouse Disney|PBS Kids|Noggin|The N=the n|Nick GaS=nick gas|YTV|Boomerang=boomerang,boomeraction|Saturday Morning Cartoons=saturday morning|Sunday Morning Cartoons=sunday morning cart|Weekday Morning Cartoons=weekday morning|Holiday Specials=christmas special,christmas specials,holiday special|Halloween Special=halloween special,halloween specials|HBO Comedy Hour|HBO Comedy=hbo com|Comedy Central Presents|Stand-Up=stand up|Super Bowl|NFL Football=nfl|NBA Basketball=nba|Olympic Games=olympics,olympic`;
/* the bare network: weaker than a block */
const NET_LIST=`Cartoon Network|Nickelodeon|Disney Channel=disney channel|Sci-Fi Channel=sci fi channel,scifi channel,sci fi|MTV|VH1|HBO|Game Show Network|TechTV|QVC|Home Shopping Club=home shopping,shop at home,hsn|Public Access=public access`;
/* what's left when a label names neither */
const KIND_LIST=`Commercials=commercial,commercials,infomercial,ads|Promos=promo,promos,bumpers|Coming Attractions=trailer,trailers|Local News=news,newscast,eyewitness news,action news|Home Movies=home movie,amateur film|Station Sign-Off=sign off,signoff,test pattern|Intermission=intermission,snack bar,snipe|Aerobics=aerobics,aerobic,workout`;

const nameNorm=t=>String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/æ/g,"ae").replace(/['’`´]/g,"").replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim();
/* every spelling, squeezed together ("Re Boot" and "ReBoot" are the same show) and filed by its first two letters */
const NAME_IX=(()=>{const ix=new Map();[SHOW_LIST,BLOCK_LIST,NET_LIST,KIND_LIST].forEach((list,tier)=>list.split("|").forEach((e,rank)=>{
  const [name,alt]=e.trim().split("="), n=nameNorm(name);if(!name)return;
  for(const k of new Set([n,...(alt?alt.split(",").map(nameNorm):[])])){
    const q=k.replace(/ /g,"");if(q.length<2)continue;
    const b=q.slice(0,2);(ix.get(b)||ix.set(b,[]).get(b)).push({name,q,tier,rank,plain:q===nameNorm(name).replace(/ /g,"")});
  }}));return ix})();
function nameHits(t){
  let c="";const at=[], ends=new Set();
  for(const w of nameNorm(t).split(" ")){at.push(c.length);c+=w;ends.add(c.length)}
  let hits=[];
  for(const i of at)for(const k of NAME_IX.get(c.slice(i,i+2))||[]){const e=i+k.q.length;if(c.startsWith(k.q,i)&&(ends.has(e)||(c[e]==="s"&&ends.has(e+1))||k.q.length>=9)&&(!k.plain||!PLAIN.has(k.name)||plainOK(t,k.name)))hits.push({name:k.name,i,e,tier:k.tier,rank:k.rank})}
  /* where two overlap, the longer one is the real one: Dragon Ball Z, not Dragon Ball */
  hits.sort((a,b)=>(b.e-b.i)-(a.e-a.i));const kept=[];for(const h of hits)if(!kept.some(k=>h.i<k.e&&k.i<h.e)&&!kept.some(k=>k.name===h.name))kept.push(h);
  if(!kept.length)return kept;
  const best=Math.min(...kept.map(h=>h.tier)), top=kept.filter(h=>h.tier===best);
  return best?[top.sort((a,b)=>a.rank-b.rank)[0]]:top.sort((a,b)=>a.i-b.i);   // several shows can share a tape; a block or network is one name
}
const MONTHS="jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
/* names that are also ordinary words only count when they stand on their own: "Martin, Living Single", not "Dean Martin Roast" */
const PLAIN=new Set("Spot|Zoom|Nova|Nature|Soap|Taxi|Coach|Wings|Martin|Friends|Monsters|Passions|Oddities|Password|Pyramid|Today|Survivor|Heroes|Recess|Rainbow|Arthur|Franklin|Dallas|Dynasty|Maverick|Flipper|Cops|Monk|Jem|ALF|The State|The Head|The Box|The Saint|Decoy|The Flash|Mystery!|Jackass|Cribs|Superman|Homicide|Millennium|Concentration|Scrabble|Remote Control|Emergency!|Gravitation|Doug|Akira|Casper|Batman|Sightings|Profiler|Roundhouse|Naruto|Bleach|Branded|Trackdown|Frontline|Biography|Nightline|Aladdin|Dinosaurs|Blossom|Sliders|Rhoda|Maude|Jericho|Skateboarding|Highlander|Bonkers|Underdog|Droopy|Isis|Clueless|The Office|The Practice|Another World|Going Places|You Wish|Good Times|Ripley's Believe It or Not!|Commando Cody".split("|"));
function plainOK(t,name){const w=name.replace(/[^a-z0-9 ]/gi,".?").replace(/ /g,"\\s+");return new RegExp(`(?:^|[-–,:;/&+~|•(\\]\\d]\\s*|\\b(?:and|with|tape|vhs|rip)\\s+)${w}(?=\\s*(?:$|[-–,:;/&+~|•()\\[]|and\\b|with\\b|\\d|s\\d|season|series|episode|ep\\b|part|vhs|promo|marathon))`,"i").test(t)}
const NAME_DATE=new RegExp(`(?:\\b(?:on|from|aired|mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?,?\\s+)?\\b(?:(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*(?:19|20)\\d\\d)?|(?:${MONTHS})\\.?,?\\s+(?:19|20)\\d\\d|\\d{1,2}\\s+(?:${MONTHS})\\.?,?\\s*(?:(?:19|20)\\d\\d)?|(?:19|20)\\d\\d[-./ ]\\d{1,2}[-./ ]\\d{1,2}|\\d{1,2}[-./]\\d{1,2}[-./]\\d{2,4})\\b`,"gi");
/* no known show on the label: scrape off the tape talk and use what the person called it */
function nameScrape(t){
  const quoted=t.match(/"([^"]{3,48})"/);if(quoted&&/[a-z]{3}/i.test(quoted[1])&&t.replace(quoted[0],"").replace(/[^a-z]/gi,"").length>5)return nameTidy(quoted[1]);
  let s=t.replace(/^\s*\[[^\]]*\]\s*/,"").replace(/^[^a-z0-9"$]+/i,"").replace(/^(?:blank |full |complete |used |old )*(?:vhs|beta|betamax|tape|dvd transfer|video(?=\s*(?:tape|record|[-:#\d(])))\b(?:\s*tapes?)?(?:\s*(?:recordings?|tv|rip))?\s*#?\d*\s*[-:•(]*\s*/i,"")
    .replace(NAME_DATE," ").replace(/^\s*[-:.]*\s*(?:19|20)\d\d(?:'?s)?\b(?!\s*(?:$|[a-z]*mile))\s*[-:]?\s*/i,"").replace(/^\s*\d{4,}(?:\s*[-–]\s*\d{1,8})?(?=\s|$)\s*/,"").replace(/^\s*\((?:entertainment|news|sports?|commercials?|misc|tv|kids|various)\)\s*$/i,"");
  if(/^\W*\d*\s*(?:enterta?i?n|entertan|misc|excerpts?\b)/i.test(s)&&!/entertainment tonight/i.test(s))return "";
  s=s.replace(/^\s*[KW][A-Z]{2,3}(?:-(?:TV|DT))?\s+/,"").replace(/^\s*channel\s+\d+\s+/i,"").replace(/^(the [a-z'. ]{3,30}? show)\b.+$/i,"$1").replace(/\s+(?:aka|a\.k\.a\.?)\s.+$/i,"").replace(/\s\d{6}\s*$/,"");
  const cut=s.search(/[(\[]/);if(cut>3&&/[a-z]{3}/i.test(s.slice(0,cut)))s=s.slice(0,cut);
  const yr=s.search(/\s[-–]?\s*(?:19|20)\d\d\b/);if(yr>3&&/[a-z]{3}/i.test(s.slice(0,yr)))s=s.slice(0,yr);
  s=s.replace(/[,\s-]*\b(?:s\d+\s*e\d+|(?:season|series|episodes?|eps?|part|disc|disk|tape|vol(?:ume)?|reel|chapter|show|issue|no)\.?\s*#?\s*(?:\d+|[ivx]+|one|two|three)\b).*$/i,"").replace(/\s#\s*\d+.*$/,"")
    .replace(/\b[KW][A-Z]{2,3}(?:-(?:TV|DT))?(?:\s+\d{1,2})?\b/g," ").replace(/\b(?:vhs|recordings?|broadcast|airings?|taped|capture|partial|incomplete|remastered|restored|uncut|full (?:movie|film|show|episode|tape)|off[- ]air|public domain|colori[sz]ed|narrated|w\/ ?commercials|with commercials|rip)\b/gi," ");
  const bits=s.split(/\s+[-–•~]\s+|\s*[-–]\s*$|:\s*$/).map(nameTidy).filter(x=>x.replace(/[^a-z0-9]/gi,"").length>2&&!/^(?:abc|cbs|nbc|fox|pbs|usa|tbs|tnt|wb|upn|bbc|itv|cnn|espn|network|tv|the|uk|us|entertainment|misc|various|unknown|untitled|test|video|movies?)$/i.test(x));
  return bits[0]||"";
}
function nameTidy(s){
  s=s.replace(/\s+/g," ").replace(/^[\s,.:;'\/–-]+|[\s,.:;\/–-]+$/g,"");
  if(s===s.toLowerCase()||(s.length>6&&s===s.toUpperCase()))s=s.toLowerCase().replace(/(^|[\s("-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  if(s.length>40&&s.search(/: /)>6)s=s.slice(0,s.search(/: /));
  if(s.length>52)s=s.slice(0,52).replace(/[\s,;:-]+\S*$/,"");
  while(/\s(?:and|with|of|on|in|the|a|from|by|for|to)$/i.test(s))s=s.replace(/\s\S+$/,"");
  return s.replace(/^[a-z]/,c=>c.toUpperCase()).replace(/([a-z,] )(And|Or|Of|The|At|In|On|To|A|An|For|With|From|By)(?= )/g,(m,a,w)=>a+w.toLowerCase()).replace(/([a-z] (?:and|or|of|the|at|in|on|to|a|an|for|with|from|by) )(The|A|An|Of)(?= )/g,(m,a,w)=>a+w.toLowerCase());
}
/* channels that run films: the title is the label, minus the clutter */
const FILM_CH=new Set("mission-control midnight-noir static-zone pie-fight high-noon silent-hour kung-fu dead-of-night coming-attractions homeroom duck-and-cover vacation-reel".split(" "));
const nameMemo=new Map();
/* {name: what's on, first: what a tape with several shows opens with} */
function showName(tape,ch,item){
  if(ch&&ch.id==="byte-size"&&!/computer bowl/i.test(tape))return /net ?_?-?caf/i.test(item+tape)?{first:"Net Cafe",name:"Net Cafe",known:1}:{first:"The Computer Chronicles",name:"The Computer Chronicles",known:1};
  const key=tape+"|"+(ch?ch.id:"");let r=nameMemo.get(key);if(r)return r;
  const part=tape.replace(/, (?:part|episode|tape|disc|hour|reel|volume) \d+$/,"").replace(/[(\[]?\s*\bw(?:ith|\/)\s*(?:the\s+|original\s+)?commercials?\b\s*[)\]]?/ig," ").replace(/\[AS\]/,"Adult Swim"), hits=ch&&FILM_CH.has(ch.id)?[]:nameHits(part), own=ch&&ch.year?"TV from "+ch.year:ch&&ch.name?ch.name.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()):"";
  if(hits.length&&hits[0].tier<3){const n=[...new Set(hits.map(h=>h.name))];r={first:n[0],name:n.length>2?n.slice(0,2).join(", ")+" and more":n.join(" and "),known:hits[0].tier+1}}
  else{const s=/\b(?:previews|trailers)\b/i.test(part)&&!FILM_CH.has(ch&&ch.id)&&!hits.length?"Coming Attractions":nameScrape(part).replace(/^(?:ABC|CBS|NBC|Fox|HBO|PBS)\s+(?:primetime|prime time|television|network)\s+(?=\S)/i,"").replace(/^[a-z]/,c=>c.toUpperCase()), k=hits[0]&&hits[0].name, n=k&&(!s||(k==="Local News"&&/\b(?:eyewitness|action|channel \d+|newscenter|newswatch) ?news|news (?:at|\d)/i.test(part))||nameNorm(s).split(" ").length>4||/\b(?:commercials?|promos?|news|trailers?|home movie|sign[- ]?off|breaks?)\b/i.test(s))?k:s||own||"Television";r={first:n,name:n,known:0}}
  nameMemo.set(key,r);return r;
}
(async()=>{
  const q=new URLSearchParams(location.search), ids=(q.get("ids")||"").split(",").filter(Boolean), shots=+q.get("shots")||0, o=document.getElementById("o");o.innerHTML="";
  const esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
  if(q.get("c")){ // a channel, built right here
    const def=LINEUPS.get(q.get("c")),t=Date.now(),b=await buildLineup(def);
    o.innerHTML=`<b>${q.get("c")}: ${b.segs.length} tapes, ${(b.segs.reduce((a,s)=>a+s.dur,0)/3600).toFixed(1)}h, ${Date.now()-t}ms</b><br>`+b.segs.map(s=>`${(s.dur/60).toFixed(0)}m ${s.mbps}Mb | ${esc((s.show?{name:s.show}:showName(s.title,CHANNELS.find(c=>c.id===q.get("c"))||{id:q.get("c"),name:""},s.item)).name)} | ${esc(s.title)} | ${esc(s.item)}`).join("<br>");
    document.getElementById("done").textContent="ALLDONE";return}
  const rows=await Promise.all(ids.map(async id=>{
    const m=await getJSON("https://archive.org/metadata/"+id).catch(()=>null);if(!m||!m.metadata)return `<h3>${id} NOT FOUND</h3>`;
    const md=m.metadata, segs=tapeSegs({id:"x",...(q.get("strict")?{}:{})},{identifier:id,title:md.title,all:!q.get("strict")},m);
    const raw=(m.files||[]).filter(f=>/\.mp4$/i.test(f.name)).length;
    return `<h3>${id} — ${esc(md.title)} [${md.date||md.year||""}] lang:${md.language||""} dark:${!!m.is_dark} restricted:${md["access-restricted-item"]||""} mp4s:${raw}</h3>${q.get("d")?`<div>${esc(String([].concat(md.description||[]).join(" ")).replace(/<[^>]+>/g," ").slice(0,+q.get("d")))}</div>`:""}`+
      segs.map(s=>{hydrate(s);const t=stillTimes(s),n=Math.min(shots,t.length);return `<div>${esc(s.file)} ${(s.dur/60).toFixed(0)}m ${s.mbps}Mb stills:${t.length}</div><div class="r">${Array.from({length:n},(_,k)=>{const x=t[Math.floor((k+.5)*t.length/n)];return `<figure><img src="${stillURL(s,x)}"><figcaption>${Math.floor(x/60)}m</figcaption></figure>`}).join("")}</div>`}).join("")}));
  o.innerHTML=rows.join("");document.getElementById("done").textContent="ALLDONE";
})();
