// Shared game rules. Runs on the server (authoritative) and in the browser (display only).
(function(root){
const G={};
G.rnd=Math.random;
G.TB=[
{n:'Common',w:5000,c:'#9aa0b8',v:1},{n:'Uncommon',w:2500,c:'#5ee08a',v:3},{n:'Rare',w:1000,c:'#4aa8ff',v:10},
{n:'Epic',w:200,c:'#b36bff',v:50},{n:'Legendary',w:40,c:'#ffb02e',v:300},{n:'Mythic',w:5,c:'#ff4d6d',v:2500},{n:'Divine',w:1,c:'#ffffff',v:25000},{n:'Secret',w:0,c:'#00ffd5',v:250000},{n:'Omega',w:0,c:'#ff2bd6',v:25000000}];
const TB=G.TB;
// Each theme lists 8 tiers (Common to Secret) of [emoji, name, optional position]. Names must be 30 characters or less and must not contain "|".
const THEMES={
classic:{n:'Classic',e:'🎲',items:[
[['🪨','Pebble'],['🍂','Dry Leaf'],['🥄','Old Spoon'],['🧦','Lost Sock']],
[['🍀','Clover'],['🐚','Seashell'],['🔑','Rusty Key']],
[['💎','Sapphire'],['🦊','Fox Spirit'],['🗡️','Hero Blade']],
[['🐉','Baby Dragon'],['🔮','Oracle Orb'],['👑','Lost Crown']],
[['🌋','Magma Heart'],['🦄','Unicorn']],
[['🌌','Galaxy Shard'],['☄️','Comet Soul']],
[['✨','The Origin'],['🌠','Star Born']],
[['🕳️','The Void']]]},
football:{n:'Football Cards',e:'⚽',items:[
[['🧤','Bobby Fumbleton','GK'],['🦵','Ted Trippington','CB'],['🐢','Slow Sam Pellett','LB'],['🪑','Gary Benchwood','CM']],
[['🏃','Ivo Brandt','RW'],['🧤','Piotr Nowacki','GK'],['🛡️','Dario Kessler','CB']],
[['⚽','Tomas Reinholt','ST'],['🧠','Joao Almeida Prado','CM'],['🧱','Felix Okonkwo-Reed','CB']],
[['🎯','Mateo Cordero','CAM'],['🥇','Idris Kamara','ST'],['🛡️','Viktor Haldane','CB']],
[['🌟','Andre Beaumont','LW'],['🏆','Hugo Salvatierra','CAM']],
[['🔥','Ruben Castellanos','ST'],['🪄','Luka Brandvold','CM']],
[['🐐','The Magician','RW'],['🚀','The Titan','ST']],
[['👁️','The Phantom Ten','CAM']]]},
basketball:{n:'Basketball Cards',e:'🏀',items:[
[['🏀','Dribble Dan Foulkes','PG'],['🥅','Brick Barry Rimmer','SG'],['👟','Slippy Joe Tanner','SF'],['🪑','Benny Pine','C']],
[['🏃','Marcus Delacroix','SG'],['🧤','Owen Fitzgerald','PF'],['📋','Yuri Petrenko','C']],
[['🎯','Terrence Walloway','SG'],['🦘','Jamal Okafor-Bell','SF'],['🧱','Dmitri Volkanov','C']],
[['⭐','Cairo Washington-Lee','PG'],['👑','Isaiah Montrose','SF'],['🔒','Anton Rask','PF']],
[['🏆','Darius Kingsley','SG'],['💎','Zeke Lamarr','PG']],
[['🔥','Tobias Wren','PF'],['🎩','Milo Calderwood','PG']],
[['🌙','The Midnight Legend','SG'],['🌊','The Splash Prophet','PG']],
[['👽','The Cosmic Giant','C']]]},
baseball:{n:'Baseball Cards',e:'⚾',items:[
[['🧢','Clumsy Carl Mudge','LF'],['🧤','Butterfingers Bud','3B'],['⚾','Wild Willy Pitch','P'],['🪵','Splinter Stan','C']],
[['🏃','Hector Villanueva','CF'],['💪','Nolan Brightwater','P'],['📋','Sven Aldrich','2B']],
[['💥','Rocco Delvecchio','1B'],['🎯','Elias Thornquist','P'],['🧤','Kenji Morioka','SS']],
[['⭐','Abel Quintana','C'],['🔥','Gus Hollander','P'],['🏟️','Tyrell Banks','RF']],
[['🏆','Wade Calloway','CF'],['👑','Bruno Maldonado','1B']],
[['☄️','Cyrus Vandermeer','P'],['🌠','Lars Oyelaran','LF']],
[['🐐','The Immortal Slugger','RF'],['⚡','The Unhittable','P']],
[['🌌','The Ghost Batter','DH']]]},
cars:{n:'Cars',e:'🏎️',items:[
[['🛒','Rusty Shopping Cart'],['🚲','Wobbly Bicycle'],['🚗','Smoking Old Banger'],['🛞','Flat Tire Wreck']],
[['🚙','Family Hatchback'],['🚐','Old Camper Van'],['🛻','Farm Pickup']],
[['🚕','Tuned Sport Coupe'],['🏁','Rally Hero'],['🚘','Muscle Car']],
[['🏎️','Entry Supercar'],['⚡','Electric Roadster'],['🚓','Vintage Classic']],
[['🔥','Track Hypercar'],['🏆','Le Mans Racer']],
[['🚀','Open-Wheel Prototype'],['🌌','Concept From The Future']],
[['🏁','The Grand Prix Phantom'],['🐂','The Thunder Bull Hypercar']],
[['🛸','The Warp Drive Racer']]]},
bikes:{n:'Motorbikes',e:'🏍️',items:[
[['🛵','Rusty Moped'],['🛴','Flat Tire Scooter'],['🚲','Squeaky Pedal Bike'],['🏍️','Stalled Dirt Bike']],
[['🏍️','Commuter Bike'],['📦','Delivery Scooter'],['☕','Cafe Racer Wreck']],
[['🛣️','Street Bike'],['🏜️','Dirt Jumper'],['🌅','Highway Cruiser']],
[['💨','Sport Bike'],['⚡','Superbike'],['🧭','Adventure Tourer']],
[['🏁','Track Racer'],['🔧','Custom Chopper']],
[['🚀','Prototype Racer'],['🔋','Electric Rocket']],
[['🌑','The Midnight Racer'],['🌩️','The Lightning Superbike']],
[['👻','The Phantom Rider']]]},
space:{n:'Space',e:'🚀',items:[
[['🔩','Rusty Bolt'],['📡','Broken Antenna'],['🛰️','Dented Satellite'],['🌫️','Space Dust']],
[['🌑','Moon Rock'],['🌦️','Weather Satellite'],['🛸','Space Probe']],
[['🤖','Mars Rover'],['🏗️','Station Module'],['☄️','Comet']],
[['🚀','Heavy Rocket'],['🔭','Telescope Array'],['🔴','Red Planet Colony']],
[['🪐','Gas Giant'],['🕳️','Black Hole']],
[['💫','Neutron Star'],['🌌','Galaxy Core']],
[['💥','The Big Bang'],['♾️','The Infinite Universe']],
[['🕳️','The Forbidden Star']]]},
animals:{n:'Animals',e:'🐾',items:[
[['🐦','Street Pigeon'],['🐀','Stray Rat'],['🐌','Garden Snail'],['🐸','Muddy Frog']],
[['🐈','House Cat'],['🦊','Red Fox'],['🦉','Night Owl']],
[['🐺','Grey Wolf'],['🦅','Eagle'],['🐬','Dolphin']],
[['🐅','Tiger'],['🐻‍❄️','Polar Bear'],['🦈','Hunting Shark']],
[['🦁','Golden Lion'],['🐆','Snow Leopard']],
[['🔥','Phoenix'],['🐙','The Kraken']],
[['🌙','The Moon Wolf'],['☀️','The Sun Eagle']],
[['🐲','The Ancient One']]]},
fantasy:{n:'Fantasy',e:'🐉',items:[
[['🧪','Goblin Scrap'],['🪄','Broken Wand'],['🟢','Slime Puddle'],['📜','Soggy Scroll']],
[['🧙','Apprentice Mage'],['🏹','Elf Archer'],['⛏️','Dwarf Miner']],
[['🛡️','Knight'],['🧙‍♂️','Wizard'],['🦄','Unicorn']],
[['🦅','Griffin'],['🥚','Dragon Egg'],['🗡️','Enchanted Sword']],
[['🐉','Dragon'],['🔮','Archmage']],
[['🔥','Elder Dragon'],['⛈️','Titan of Storms']],
[['🌳','The World Tree'],['👑','The Dragon God']],
[['🔱','The Creator Spirit']]]},
gaming:{n:'Gaming',e:'🎮',items:[
[['🎮','Cracked Controller'],['🔋','Dead Battery'],['💾','Dusty Cartridge'],['🧵','Tangled Cable']],
[['🪙','Arcade Token'],['📟','Handheld Console'],['🎧','Headset']],
[['⌨️','Gaming Keyboard'],['📺','Retro Console'],['🕹️','Joystick']],
[['🖥️','Gaming PC'],['🥽','VR Headset'],['🏆','Tournament Trophy']],
[['👕','Pro Player Jersey'],['🥇','Golden Controller']],
[['⏱️','Speedrun World Record'],['🧪','Prototype Console']],
[['👾','The Final Boss'],['💾','The Legendary Save File']],
[['🧿','The Glitch In The Matrix']]]},
music:{n:'Music',e:'🎸',items:[
[['🎸','Broken Guitar String'],['🎺','Out Of Tune Kazoo'],['📀','Cracked Record'],['🎧','Tangled Earbuds']],
[['🎵','Harmonica'],['🥁','Tambourine'],['🎤','Street Busker']],
[['🎸','Electric Guitar'],['🥁','Drum Kit'],['🎹','Synth']],
[['🎙️','Studio Mic'],['💿','Vinyl Collection'],['🎪','Festival Stage']],
[['💿','Platinum Record'],['🎹','Golden Piano']],
[['🌍','World Tour'],['🏛️','Symphony Hall']],
[['🎼','The Perfect Song'],['🎤','The Legendary Voice']],
[['🎶','The Song Of Creation']]]}
};
Object.values(THEMES).forEach(t=>{t.items.push([['🔱','Omega Entity']])});
G.THEMES=THEMES;
const THEME_COST=G.THEME_COST=5000;
const KT=G.KT=(th,ti,name)=>th==='classic'?ti+'-'+name:th+'.'+ti+'-'+name;
// Every card of the same rarity has the same odds and the same points per second, in every collection.
const TIER_N=G.TIER_N=[4,45,1500,100000,6e6,2e8,8e8,5e11,1e39];
const ODDS=G.ODDS={};
Object.entries(THEMES).forEach(([id,th])=>th.items.forEach((arr,ti)=>arr.forEach(it=>{ODDS[KT(id,ti,it[1])]=TIER_N[ti]})));
const BOOST_FROM=G.BOOST_FROM=500;
G.rating=N=>Math.min(100,Math.round(40+59*Math.log10(N)/9));
const UPS=G.UPS=[
{id:'luck',name:'Luck',desc:'Luck level = luck multiplier (Lv 3 = x3)',base:15,mult:1.3,max:250},
{id:'speed',name:'Roll Speed',desc:'Faster rolls',base:25,mult:1.8,max:8},
{id:'bonus',name:'Coin Bonus',desc:'+25% coins per level',base:40,mult:1.7,max:20},
{id:'auto',name:'Auto-Roll',desc:'Unlocks auto-roll',base:2000000,mult:1,max:1}
];
G.RANKS={admin:{n:'Admin',cap:5e6,c:'#4aa8ff'},headadmin:{n:'Head Admin',cap:5e7,c:'#b36bff'},owner:{n:'Owner',cap:1e8,c:'#ff4d6d'},creator:{n:'Creator',cap:Infinity,c:'#ffb02e'}};
G.GIFT_CAP=500000;
const AVATARS=[
{id:'rookie',n:'Newcomer',e:'👤',p:0,r1:'#4b5170',gl:'#8890b8'},
{id:'bronze',n:'Bronze Shield',e:'🛡️',p:100,r1:'linear-gradient(150deg,#f0b27a,#7a4a21)',gl:'#cd7f32',bg1:'#3a2a1c'},
{id:'silver',n:'Silver Blade',e:'⚔️',p:500,r1:'linear-gradient(150deg,#ffffff,#8f99a8)',gl:'#cfd6e3',bg1:'#30384a'},
{id:'gold',n:'Golden Crown',e:'👑',p:2500,r1:'linear-gradient(150deg,#fff0a0,#d49a12)',gl:'#ffd23f',bg1:'#4a3510',pulse:1},
{id:'emerald',n:'Emerald Wolf',e:'🐺',p:10000,r1:'linear-gradient(150deg,#8dffc8,#0f8a5f)',gl:'#2bff9a',bg1:'#0f3a2c',pulse:1},
{id:'sapphire',n:'Sapphire Eagle',e:'🦅',p:50000,r1:'linear-gradient(150deg,#9fd0ff,#1b46c9)',gl:'#4aa8ff',bg1:'#122453',pulse:1,spin:'conic-gradient(from 0deg,#4aa8ff,#fff,#1b46c9,#4aa8ff)'},
{id:'ruby',n:'Ruby Dragon',e:'🐉',p:250000,r1:'linear-gradient(150deg,#ff9aa8,#a30f2d)',gl:'#ff3b5c',bg1:'#4a0f1c',pulse:1,spin:'conic-gradient(from 0deg,#ff3b5c,#ffb02e,#a30f2d,#ff3b5c)',orb:1},
{id:'royal',n:'Royal Lion',e:'🦁',p:1000000,r1:'#2a1a50',gl:'#ffd23f',bg1:'#2c1a5c',pulse:1,spin:'conic-gradient(from 0deg,#ffd23f,#8a4dff,#ffd23f,#fff,#8a4dff,#ffd23f)',orb:1},
{id:'diamond',n:'Diamond Elite',e:'💎',p:10000000,r1:'#101a30',gl:'#7fe8ff',bg1:'#0e2a4a',pulse:1,spin:'conic-gradient(from 0deg,#ff7bd5,#7fe8ff,#b8ff9a,#fff2b0,#ff7bd5)',orb:2},
{id:'legend',n:'Cosmic Legend',e:'🌌',p:100000000,r1:'#05060d',gl:'#00ffd5',bg1:'#1a0f3c',pulse:1,spin:'conic-gradient(from 0deg,#00ffd5,#ff00c8,#4aa8ff,#fff,#00ffd5)',orb:2}
];
AVATARS.forEach(a=>a.p*=2);
const AV=G.AV={};AVATARS.forEach(a=>AV[a.id]=a);G.AVATARS=AVATARS;
G.MUTS=[
{id:'cosmic',n:'Cosmic',i:'🌌',o:20000,q:1.5e6,m:5e8,cap:.02,c:'#b36bff'},{id:'rainbow',n:'Rainbow',i:'🌈',o:2000,q:150000,m:1.5e8,cap:.05,c:'#ff7bd5'},
{id:'diamond',n:'Diamond',i:'💎',o:200,q:15000,m:5e5,cap:.1,c:'#7fe8ff'},{id:'golden',n:'Golden',i:'🌟',o:40,q:1500,m:2e7,cap:.2,c:'#ffb02e'},{id:'shiny',n:'Shiny',i:'✨',o:8,q:150,m:1e5,cap:.3,c:'#ffe27a'}];
const MUTS=G.MUTS,MUT=G.MUT={};MUTS.forEach(x=>MUT[x.id]=x);
G.CR_DROP=[0,0,2,10,50,200,1000,10000,1000000];G.MUT_DROP={shiny:4,golden:20,diamond:100,rainbow:500,cosmic:5000};
G.QPOOL=[
{id:'qr50',t:'Roll 50 times',k:'rolls',n:50,r:30},{id:'qr200',t:'Roll 200 times',k:'rolls',n:200,r:80},
{id:'qrare5',t:'Pull 5 Rare or better',k:'rare',n:5,r:40},{id:'qepic1',t:'Pull an Epic or better',k:'epic',n:1,r:60},
{id:'qepic3',t:'Pull 3 Epic or better',k:'epic',n:3,r:120},{id:'qmut1',t:'Get a mutation',k:'mut',n:1,r:50}];
const QPOOL=G.QPOOL;
const ACH=G.ACH=[
{id:'roll1',n:'First Roll',d:'Roll once',r:10,ok:S=>S.rolls>=1},
{id:'roll100',n:'Getting Started',d:'Roll 100 times',r:50,ok:S=>S.rolls>=100},
{id:'roll1k',n:'Roll Addict',d:'Roll 1,000 times',r:200,ok:S=>S.rolls>=1000},
{id:'roll10k',n:'Roll Machine',d:'Roll 10,000 times',r:1000,ok:S=>S.rolls>=10000},
{id:'epic',n:'Purple Haze',d:'Pull an Epic',r:25,ok:S=>S.hi.tier>=3},
{id:'leg',n:'Golden Touch',d:'Pull a Legendary',r:75,ok:S=>S.hi.tier>=4},
{id:'myth',n:'Mythic Hunter',d:'Pull a Mythic',r:200,ok:S=>S.hi.tier>=5},
{id:'div',n:'Divine Intervention',d:'Pull a Divine',r:500,ok:S=>S.hi.tier>=6},
{id:'sec',n:'Secret Keeper',d:'Pull a Secret',r:5000,ok:S=>S.hi.tier>=7},
{id:'omg',n:'Omega',d:'Pull an Omega',r:1000000,ok:S=>S.hi.tier>=8},
{id:'chest10',n:'Treasure Hunter',d:'Open 10 chests',r:300,ok:S=>S.chestsOpened>=10},
{id:'str25',n:'On Fire',d:'Reach a 25 roll lucky streak',r:400,ok:S=>S.bestStreak>=25},
{id:'vault5',n:'Big Spender',d:'Buy 5 Vault levels',r:1000,ok:S=>S.vault.inc+S.vault.luck>=5},
{id:'mut1',n:'Mutant',d:'Get any mutation',r:50,ok:S=>S.hi.mut>=8},
{id:'mutg',n:'Gold Rush',d:'Get a Golden mutation',r:150,ok:S=>S.hi.mut>=40},
{id:'mutd',n:'Ice Cold',d:'Get a Diamond mutation',r:500,ok:S=>S.hi.mut>=200},
{id:'mutr',n:'Over The Rainbow',d:'Get a Rainbow mutation',r:1500,ok:S=>S.hi.mut>=2000},
{id:'mutc',n:'Cosmic Miracle',d:'Get a Cosmic mutation',r:10000,ok:S=>S.hi.mut>=20000},
{id:'ips1m',n:'Millionaire',d:'Earn 1M points/sec',r:100,ok:S=>S.hi.ips>=1e6},
{id:'ips1b',n:'Billionaire',d:'Earn 1B points/sec',r:500,ok:S=>S.hi.ips>=1e9},
{id:'ips1t',n:'Trillionaire',d:'Earn 1T points/sec',r:2500,ok:S=>S.hi.ips>=1e12},
{id:'ips1q',n:'Quadrillionaire',d:'Earn 1Qa points/sec',r:10000,ok:S=>S.hi.ips>=1e15},
{id:'rb1',n:'Reborn',d:'Rebirth once',r:500,ok:S=>S.rebirths>=1},
{id:'rb5',n:'Eternal',d:'Rebirth 5 times',r:3000,ok:S=>S.rebirths>=5},
{id:'th3',n:'Collector',d:'Unlock 3 collections',r:100,ok:S=>S.themes.length>=3},
{id:'th6',n:'Hoarder',d:'Unlock 6 collections',r:400,ok:S=>S.themes.length>=6}];

G.fresh=()=>({coins:0,credits:0,rolls:0,lv:{luck:0,speed:0,bonus:0,auto:0},found:{},rank:'',theme:'classic',themes:['classic'],avatar:'rookie',avatars:['rookie'],rebirths:0,ips:0,hi:{tier:-1,mut:0,ips:0},pot:{},pity:{div:0,sec:0},streak:0,bestStreak:0,chests:0,chestsOpened:0,wheel:{last:''},vault:{inc:0,luck:0},ach:{},daily:{last:'',streak:0},q:{day:'',prog:{},claimed:{}},sea:{m:'',s:0},pets:{own:{},act:''},gb:0,inv:{up:0,ever:0},shop:{day:'',b:[0,0,0]},bc:[],idx:[],mer:{slot:0,b:[0,0,0]}});
const num=(v,max)=>{v=Number(v);return Number.isFinite(v)&&v>0?Math.min(v,max||1e300):0};
// Make any state object valid (used for old accounts too).
G.norm=function(x){
const f=G.fresh(),S=Object.assign(f,x&&typeof x==='object'?x:{});
delete S.used;delete S.rbSure;
S.coins=num(S.coins);S.credits=Math.floor(num(S.credits));S.rolls=Math.floor(num(S.rolls));S.ips=num(S.ips);S.rebirths=Math.floor(num(S.rebirths,1e6));
const lv={};for(const u of UPS)lv[u.id]=Math.floor(num(S.lv&&S.lv[u.id],u.max));S.lv=lv;
const fd={};if(S.found&&typeof S.found==='object')for(const k of Object.keys(S.found)){const b=k.split('*');if(!ODDS[b[0]]||(b[1]&&!MUT[b[1]])||b.length>2)continue;const n=Math.floor(num(S.found[k],1e9));if(n)fd[k]=n}S.found=fd;
if(!G.RANKS[S.rank])S.rank='';
S.avatars=(Array.isArray(S.avatars)?S.avatars:[]).filter(a=>AV[a]);if(!S.avatars.includes('rookie'))S.avatars.unshift('rookie');if(!AV[S.avatar]||!S.avatars.includes(S.avatar))S.avatar='rookie';
S.themes=(Array.isArray(S.themes)?S.themes:[]).filter((t,i,a)=>THEMES[t]&&a.indexOf(t)===i);if(!S.themes.length)S.themes=['classic'];if(!S.themes.includes(S.theme))S.theme=S.themes[0];
const h=S.hi||{};S.hi={tier:Math.max(-1,Math.min(8,(Number.isFinite(Number(h.tier))?Math.floor(Number(h.tier)):-1))),mut:num(h.mut),ips:num(h.ips)};
const a={};if(S.ach&&typeof S.ach==='object')for(const x of ACH)if(S.ach[x.id]===2)a[x.id]=2;S.ach=a;const po={},lim=Date.now()+3.6e6+1e4;for(const p of G.POTIONS){const v=Number(S.pot&&S.pot[p.id]);if(Number.isFinite(v)&&v>0)po[p.id]=Math.min(v,lim)}S.pot=po;const py=S.pity||{};S.pity={div:Math.floor(num(py.div,1e15)),sec:Math.floor(num(py.sec,1e15))};S.streak=Math.floor(num(S.streak,1e9));S.bestStreak=Math.floor(num(S.bestStreak,1e9));S.chests=Math.floor(num(S.chests,999));S.chestsOpened=Math.floor(num(S.chestsOpened,1e9));S.wheel={last:typeof (S.wheel&&S.wheel.last)==='string'?S.wheel.last.slice(0,10):''};const vv=S.vault||{};S.vault={inc:Math.floor(num(vv.inc,500)),luck:Math.floor(num(vv.luck,500))};
const d=S.daily||{};S.daily={last:typeof d.last==='string'?d.last.slice(0,10):'',streak:Math.floor(num(d.streak,1e5))};
const q=S.q||{};const pr={},cl={};for(const k of ['rolls','rare','epic','mut'])pr[k]=Math.floor(num(q.prog&&q.prog[k],1e9));for(const x of QPOOL)if(q.claimed&&q.claimed[x.id])cl[x.id]=1;
S.q={day:typeof q.day==='string'?q.day.slice(0,10):'',prog:pr,claimed:cl};
const se=S.sea||{};S.sea={m:typeof se.m==='string'?se.m.slice(0,7):'',s:Math.floor(num(se.s,1e15))};
const sh=S.shop||{};S.shop={day:typeof sh.day==='string'?sh.day.slice(0,10):'',b:[0,1,2].map(i=>sh.b&&sh.b[i]?1:0)};
const pt=S.pets||{},po2={};for(const p of G.PETS)if(pt.own&&pt.own[p.id]!==undefined)po2[p.id]=Math.floor(num(pt.own[p.id],1e9));S.pets={own:po2,act:po2[pt.act]!==undefined?pt.act:''};S.gb=Math.floor(num(S.gb,30));
const iv=S.inv||{};S.inv={up:Math.max(0,Math.min(8,Math.floor(num(iv.up,8)))),ever:Math.floor(num(iv.ever,1e9))};
S.bc=(Array.isArray(S.bc)?S.bc:[]).filter(Number.isInteger).slice(-12);
S.idx=(Array.isArray(S.idx)?S.idx:[]).filter((n,i,a)=>G.INDEX_MS.some(m=>m.n===n)&&a.indexOf(n)===i);
const me=S.mer||{};S.mer={slot:Math.floor(num(me.slot,1e9)),b:[0,1,2].map(i=>me.b&&me.b[i]?1:0)};
return S};
const isCreator=S=>S.rank==='creator';G.isCreator=isCreator;
G.CREATOR_LUCK=1e6;
G.PITY_DIV=1e5;G.PITY_SEC=2e6;G.SECRET_N=4e9;G.OMEGA_N=2e10;G.CREATOR_OMEGA_N=5e7;
G.VAULT={inc:{n:'Vault: Income',e:'💰',d:'+50% points per second per level, kept through rebirth',base:1e10,mult:4},luck:{n:'Vault: Luck',e:'🍀',d:'+25% luck per level, kept through rebirth',base:1e11,mult:5}};
G.vaultCost=(S,id)=>3*G.VAULT[id].base*Math.pow(G.VAULT[id].mult,S.vault[id]);
G.nowFn=()=>Date.now();
// World biomes rotate every 10 minutes for everyone.
G.BIOME_MS=600000;
G.BIOMES=[
{id:'clear',n:'Clear Skies',e:'☀️',w:30,luck:1,inc:1,c:'#9aa0b8'},
{id:'rain',n:'Rain',e:'🌧️',w:18,luck:1.5,inc:1,c:'#4aa8ff'},
{id:'windy',n:'Windy',e:'🌬️',w:14,luck:1,inc:2,c:'#5ee08a'},
{id:'snow',n:'Snowstorm',e:'❄️',w:10,luck:2,inc:1,c:'#7fe8ff'},
{id:'starfall',n:'Starfall',e:'🌠',w:8,luck:3,inc:1.5,c:'#ffb02e'},
{id:'bloodmoon',n:'Blood Moon',e:'🌕',w:6,luck:2,inc:3,c:'#ff4d6d'},
{id:'glitch',n:'GLITCH',e:'👾',w:3,luck:5,inc:5,c:'#00ffd5'}];
const hash32=n=>{n=Math.imul(n^(n>>>15),2246822507);n=Math.imul(n^(n>>>13),3266489909);return ((n^(n>>>16))>>>0)/4294967296};
G.biome=now=>{const slot=Math.floor(now/G.BIOME_MS),tot=G.BIOMES.reduce((a,b)=>a+b.w,0);let x=hash32(slot)*tot,b=G.BIOMES[0];for(const y of G.BIOMES){if(x<y.w){b=y;break}x-=y.w}
return Object.assign({},b,{end:(slot+1)*G.BIOME_MS})};
// Potions are bought with credits and last for a while. Buying again adds time (max 1 hour).
G.POTIONS=[
{id:'lk2',n:'Luck Potion',e:'🧪',d:'x2 luck',dur:300,cost:50,c:'#5ee08a'},
{id:'lk5',n:'Mega Luck Potion',e:'⚗️',d:'x5 luck',dur:300,cost:300,c:'#4aa8ff'},
{id:'sp',n:'Speed Potion',e:'⚡',d:'Rolls twice as fast',dur:300,cost:100,c:'#ffb02e'},
{id:'in2',n:'Gold Potion',e:'🍯',d:'x2 points per second',dur:600,cost:150,c:'#ffd23f'}];
// One potion per mutation: x10 chance for that mutation while active.
G.BASE_POTIONS=G.POTIONS.length;
const MPC={shiny:80,golden:200,diamond:500,rainbow:1500,cosmic:5000};
MUTS.slice().reverse().forEach(x=>G.POTIONS.push({id:'mt_'+x.id,n:x.n+' Potion',e:x.i,d:'x10 chance of '+x.n+' mutations',dur:300,cost:MPC[x.id],c:x.c,mut:x.id}));
G.POTIONS.forEach(p=>p.cost*=2);
const potOn=(S,id)=>(S.pot&&S.pot[id]||0)>G.nowFn();G.potOn=potOn;
G.luck=S=>isCreator(S)?G.CREATOR_LUCK:(1+G.petB(S,'luck'))*(1+.03*S.gb)*G.event(G.nowFn()).luck*(1+S.lv.luck)*(1+S.rebirths*.5)*G.biome(G.nowFn()).luck*(potOn(S,'lk2')?2:1)*(potOn(S,'lk5')?5:1)*(1+.25*S.vault.luck);
G.cost=(S,u)=>Math.floor(3*u.base*Math.pow(u.mult,S.lv[u.id]));
G.delay=S=>Math.max(250,Math.round((900-S.lv.speed*80)*(potOn(S,'sp')?.5:1)));
G.mutP=(S,x)=>Math.min(x.cap,G.luck(S)*(potOn(S,'mt_'+x.id)?10:1)/x.q);
G.pickMut=S=>{let u=G.rnd();for(const x of MUTS){const p=G.mutP(S,x);if(u<p)return x;u-=p}return null};
G.baseKey=k=>k.split('*')[0];
G.oddsOfKey=k=>{const a=k.split('*'),n=ODDS[a[0]];return n?n*(a[1]&&MUT[a[1]]?MUT[a[1]].m:1):0};
// Secret and Omega scale with luck (p = luck / SECRET_N or OMEGA_N). Only the creator gets better odds.
G.CREATOR_SECRET_N=5e5;
G.dist=function(S,themeId){const L=G.luck(S),th=THEMES[themeId];const rows=[];
th.items.forEach((arr,ti)=>arr.forEach((it,j)=>rows.push({ti,j,it,N:ODDS[KT(themeId,ti,it[1])]})));
const secret=rows.filter(r=>r.ti>=7),boosted=rows.filter(r=>r.N>=BOOST_FROM&&r.ti<7),low=rows.filter(r=>r.N<BOOST_FROM);
secret.forEach(r=>{const bn=r.ti===8?G.OMEGA_N:G.SECRET_N;r.p=isCreator(S)?(.9/boosted.length)/(r.ti===8?25:5):Math.min(Math.max(L,1)/bn,.01)});let bs=secret.reduce((a,r)=>a+r.p,0);
const cap=.9/boosted.length;
boosted.forEach(r=>{r.p=L>=G.CREATOR_LUCK?cap:Math.min(L/r.N,cap);bs+=r.p});
const lw=low.reduce((a,r)=>a+1/r.N,0);low.forEach(r=>r.p=(1-bs)*(1/r.N)/lw);
return rows};
G.pick=function(S,themeId){const rows=G.dist(S,themeId);let u=G.rnd();
const rare=rows.filter(r=>r.N>=BOOST_FROM).sort((a,b)=>b.N-a.N);
for(const r of rare){if(u<r.p)return r;u-=r.p}
const low=rows.filter(r=>r.N<BOOST_FROM);let x=G.rnd()*low.reduce((a,r)=>a+r.p,0);
for(const r of low){x-=r.p;if(x<0)return r}return low[0]};
G.bonusM=S=>1+S.lv.bonus*.25;
G.incM=S=>(1+G.petB(S,'inc'))*G.event(G.nowFn()).inc*G.bonusM(S)*(1+S.rebirths)*G.biome(G.nowFn()).inc*(potOn(S,'in2')?2:1)*(1+.5*S.vault.inc);
// Set bonus: own every Common to Epic card of a collection (any mutation counts) = +10% points per second for each such collection.
G.setsDone=S=>{const own=new Set(Object.keys(S.found).map(k=>k.split('*')[0]));let n=0;
for(const [id,th] of Object.entries(THEMES)){let ok=true;for(let ti=0;ti<4&&ok;ti++)for(const it of th.items[ti])if(!own.has(KT(id,ti,it[1]))){ok=false;break}if(ok)n++}return n};
G.income=S=>{let t=0;for(const k in S.found){const n=G.oddsOfKey(k);if(n)t+=n*S.found[k]}return t*G.incM(S)*(1+.1*G.setsDone(S))};
G.rbAt=r=>5e7*Math.pow(5,r);
G.rbCr=r=>Math.ceil(1000*Math.pow(3,r));
G.rbCost=S=>G.rbAt(S.rebirths);
G.rbCredits=S=>G.rbCr(S.rebirths);
G.CREATOR_BATCH=1000;
const dayStr=now=>new Date(now).toISOString().slice(0,10);G.dayStr=dayStr;
G.ensureDay=(S,now)=>{if(S.q.day!==dayStr(now))S.q={day:dayStr(now),prog:{},claimed:{}}};
G.todaysQuests=now=>{const n=Math.floor(now/864e5);return [0,2,4].map(o=>QPOOL[(n+o)%QPOOL.length])};
G.claimable=(S,now)=>{let n=(S.daily.last!==dayStr(now)?1:0)+(S.chests>0?1:0)+(G.wheelFree(S,now)?1:0);const q=S.q.day===dayStr(now)?S.q:{prog:{},claimed:{}};
G.todaysQuests(now).forEach(x=>{if((q.prog[x.k]||0)>=x.n&&!q.claimed[x.id])n++});
ACH.forEach(a=>{if(a.ok(S)&&S.ach[a.id]!==2)n++});return n};
G.trackHi=S=>{S.ips=G.income(S);S.hi.ips=Math.max(S.hi.ips||0,S.ips)};
const addProg=(S,k,now)=>{G.ensureDay(S,now);S.q.prog[k]=(S.q.prog[k]||0)+1};
// ---- actions. Each returns {error} or {ok:true,...} and changes S in place.
G.STREAK_BONUS={10:10,25:50,50:250,100:1000,250:5000};


// ---- weekly events
G.EVENTS=[{id:'lucky',n:'Lucky Week',e:'🍀',luck:2,inc:1,cr:1,boss:1,d:'Luck x2'},{id:'gold',n:'Gold Rush',e:'💰',luck:1,inc:2,cr:1,boss:1,d:'Points x2'},
{id:'carn',n:'Credit Carnival',e:'🎉',luck:1,inc:1,cr:2,boss:1,d:'Credit drops x2'},{id:'war',n:'Boss Week',e:'⚔️',luck:1,inc:1,cr:1,boss:2,d:'Boss damage x2'},
{id:'mega',n:'Mega Week',e:'🌈',luck:1.5,inc:1.5,cr:1.5,boss:1.5,d:'Everything x1.5'}];
G.XMAS={id:'xmas',n:'Christmas Festival',e:'🎄',luck:2,inc:2,cr:2,boss:2,d:'Everything x2'};
G.event=now=>{const d=new Date(now),m=d.getUTCMonth(),dd=d.getUTCDate();if((m===11&&dd>=20)||(m===0&&dd<=2))return G.XMAS;return G.EVENTS[Math.floor(now/(7*864e5))%G.EVENTS.length]};
// ---- pets
G.PETS=[
{id:'sprout',n:'Sprout',e:'🌱',r:0,t:'luck',v:.05},{id:'pebble',n:'Pebble',e:'🪨',r:0,t:'inc',v:.10},{id:'cub',n:'Cub',e:'🐻',r:0,t:'boss',v:.10},{id:'mouse',n:'Coin Mouse',e:'🐭',r:0,t:'cr',v:.10},
{id:'fox',n:'Fox',e:'🦊',r:1,t:'luck',v:.10},{id:'pup',n:'Golem Pup',e:'🐶',r:1,t:'inc',v:.25},{id:'hawk',n:'Hawk',e:'🦅',r:1,t:'boss',v:.25},{id:'magpie',n:'Magpie',e:'🐦',r:1,t:'cr',v:.25},
{id:'unicorn',n:'Unicorn',e:'🦄',r:2,t:'luck',v:.25},{id:'dragon',n:'Dragonling',e:'🐲',r:2,t:'inc',v:.75},{id:'wolf',n:'Wolf',e:'🐺',r:2,t:'boss',v:.75},
{id:'bat',n:'Lucky Bat',e:'🦇',r:1,t:'luck',v:.15},{id:'tiger',n:'Tiger',e:'🐯',r:2,t:'cr',v:.6},{id:'kraken',n:'Baby Kraken',e:'🐙',r:2,t:'luck',v:.35},{id:'robot',n:'Robo Buddy',e:'🤖',r:2,t:'inc',v:.9},
{id:'phoenix',n:'Phoenix',e:'🔥',r:3,t:'all',v:1},{id:'starcat',n:'Star Cat',e:'🐱',r:3,t:'all',v:1.4},{id:'omegaowl',n:'Omega Owl',e:'🦉',r:3,t:'all',v:1.8}];
G.PET_RAR=[{n:'Common',c:'#9aa3c7',w:55},{n:'Rare',c:'#4aa8ff',w:30},{n:'Epic',c:'#b36bff',w:12},{n:'Legendary',c:'#ffb02e',w:3}];
G.EGG_COST=600;
G.petLv=xp=>Math.min(50,Math.floor(Math.sqrt((xp||0)/5)));
G.petB=(S,type)=>{const id=S.pets&&S.pets.act;if(!id)return 0;const p=G.PETS.find(x=>x.id===id);if(!p||(p.t!==type&&p.t!=='all'))return 0;return p.v*(p.t==='all'?.35:1)*(1+G.petLv(S.pets.own[id])*.1)};
G.hatch=function(S){if(S.rank!=='creator'){if(S.credits<G.EGG_COST)return {error:'Not enough credits'};S.credits-=G.EGG_COST}
let x=G.rnd()*100,r=0;for(let i=0;i<4;i++){if(x<G.PET_RAR[i].w){r=i;break}x-=G.PET_RAR[i].w}
const pool=G.PETS.filter(p=>p.r===r),p=pool[Math.floor(G.rnd()*pool.length)],dup=S.pets.own[p.id]!==undefined;
S.pets.own[p.id]=Math.min(1e9,(S.pets.own[p.id]||0)+(dup?100:0));if(!S.pets.act)S.pets.act=p.id;return {ok:true,id:p.id,dup}};
G.petEquip=(S,id)=>{if(id!==''&&S.pets.own[id]===undefined)return {error:'You do not own that pet'};S.pets.act=id;return {ok:true}};
// ---- seasons (calendar month), titles, crafting, daily shop
G.monthStr=now=>new Date(now).toISOString().slice(0,7);
G.seaAdd=(S,now,n)=>{const m=G.monthStr(now);if(S.sea.m!==m)S.sea={m,s:0};S.sea.s+=Math.max(0,Math.floor(n))};
G.title=(S,champ)=>{const r=S.rebirths||0,t=S.hi?S.hi.tier:-1;
if(champ)return '🏅 Season Champion';
if(t>=8)return '🔱 Omega Hunter';
const rt=r>=1000?'👑 Immortal':r>=500?'🌠 Mythic Soul':r>=100?'♾️ Eternal':r>=50?'🌟 Ascended':r>=10?'🔥 Phoenix':r>=1?'🔁 Reborn':'';
if(rt)return rt;return t>=7?'🕳️ Secret Finder':''};
G.parseKey=k=>{const m=String(k).match(/^(?:([a-z]+)\.)?(\d)-(.+)$/);if(!m)return null;const th=m[1]||'classic',ti=+m[2],T=THEMES[th];if(!T||!T.items[ti])return null;const j=T.items[ti].findIndex(x=>x[1]===m[3]);return j<0?null:{th,ti,j,it:T.items[ti][j]}};
G.CRAFT_N=5;
G.craft=function(S,key){const p=G.parseKey(key);if(!p||String(key).includes('*'))return {error:'That card cannot be crafted'};
if(p.ti>5)return {error:'Divine and above cannot be crafted'};if((S.found[key]||0)<G.CRAFT_N)return {error:'You need '+G.CRAFT_N+' copies'};
S.found[key]-=G.CRAFT_N;if(!S.found[key])delete S.found[key];
const arr=THEMES[p.th].items[p.ti+1],j=Math.floor(G.rnd()*arr.length),nk=KT(p.th,p.ti+1,arr[j][1]);
const isNew=!S.found[nk];S.found[nk]=(S.found[nk]||0)+1;S.hi.tier=Math.max(S.hi.tier,p.ti+1);G.trackHi(S);
return {ok:true,ti:p.ti+1,j,key:nk,isNew,e:arr[j][0],name:arr[j][1]}};
G.SHOP_PRICE=[800,12000,80000,800000];
G.shopOffers=now=>{const day=Math.floor(now/864e5),ids=Object.keys(THEMES).sort();
const h=n=>{let x=(day*2654435761+n*40503)>>>0;x^=x>>>13;x=Math.imul(x,1274126177)>>>0;return (x^(x>>>16))>>>0};
const mk=(n,ti,price)=>{const th=ids[h(n)%ids.length],arr=THEMES[th].items[ti],j=h(n+9)%arr.length;return {th,ti,j,e:arr[j][0],name:arr[j][1],price,key:KT(th,ti,arr[j][1])}};
const sec=h(5)%2===0;return [mk(1,3,G.SHOP_PRICE[0]),mk(2,5,G.SHOP_PRICE[1]),sec?mk(3,7,G.SHOP_PRICE[3]):mk(3,6,G.SHOP_PRICE[2])]};
G.buyShop=function(S,i,now){i=Math.floor(Number(i));if(!(i>=0&&i<3))return {error:'Bad item'};const d=dayStr(now);if(S.shop.day!==d)S.shop={day:d,b:[0,0,0]};
if(S.shop.b[i])return {error:'Already bought today'};const o=G.shopOffers(now)[i];
if(S.rank!=='creator'){if(S.credits<o.price)return {error:'Not enough credits'};S.credits-=o.price}
S.shop.b[i]=1;S.found[o.key]=(S.found[o.key]||0)+1;S.hi.tier=Math.max(S.hi.tier,o.ti);G.trackHi(S);return {ok:true,name:o.name,e:o.e}};
G.CHEST_ODDS=1/60;
G.roll=function(S,now){
const th=S.theme;S.pity.div++;S.pity.sec++;
const forced=ti=>{const rows=G.dist(S,th).filter(r=>r.ti===ti);return rows[Math.floor(G.rnd()*rows.length)]};
let pk,pity=null;
if(S.pity.sec>=G.PITY_SEC){pk=forced(7);pity='secret'}else if(S.pity.div>=G.PITY_DIV){pk=forced(6);pity='divine'}else pk=G.pick(S,th);
const ti=pk.ti,t=TB[ti],it=pk.it;
if(ti>=6)S.pity.div=0;if(ti>=7)S.pity.sec=0;
const gain=Math.ceil(t.v*G.bonusM(S));S.coins+=gain;S.rolls++;
const mu=G.pickMut(S),k=KT(th,ti,it[1])+(mu?'*'+mu.id:'');
const isNew=!S.found[k];S.found[k]=(S.found[k]||0)+1;
S.hi.tier=Math.max(S.hi.tier,ti);if(mu)S.hi.mut=Math.max(S.hi.mut,mu.o);
G.seaAdd(S,now,(ti+1)*(ti+1));addProg(S,'rolls',now);if(ti>=2)addProg(S,'rare',now);if(ti>=3)addProg(S,'epic',now);if(mu)addProg(S,'mut',now);
let drop=(G.CR_DROP[ti]||0)+(mu?G.MUT_DROP[mu.id]:0);drop=Math.ceil(drop*(1+G.petB(S,'cr'))*G.event(now).cr);if(S.pets.act)S.pets.own[S.pets.act]=Math.min(1e9,(S.pets.own[S.pets.act]||0)+1);
// lucky streak: consecutive non-Common pulls
let streakBonus=0,streakCr=0;
if(ti>=1){S.streak++;S.bestStreak=Math.max(S.bestStreak,S.streak);streakBonus=Math.ceil(G.income(S)*Math.min(S.streak,100)*2);S.coins+=streakBonus;streakCr=G.STREAK_BONUS[S.streak]||0;drop+=streakCr}else S.streak=0;
S.credits+=drop;
let chest=false;if(ti>=3||G.rnd()<G.CHEST_ODDS){chest=true;S.chests=Math.min(999,S.chests+1)}
G.trackHi(S);
return {ok:true,ti,j:pk.j,mu:mu?mu.id:null,isNew,gain,drop,pity,chest,streak:S.streak,streakBonus,streakCr,odds:Math.round(1/pk.p),oddsE:Math.round(1/(pk.p*(mu?G.mutP(S,mu):1))),eff:pk.N*(mu?mu.m:1)}};
G.openChest=function(S){if(S.chests<1)return {error:'No chests'};S.chests--;S.chestsOpened++;
const u=G.rnd();let out;
if(u<.5){const n=10+Math.floor(G.rnd()*51);S.credits+=n;out={kind:'credits',amount:n,label:n+' credits'}}
else if(u<.7){const n=100+Math.floor(G.rnd()*201);S.credits+=n;out={kind:'credits',amount:n,label:n+' credits'}}
else if(u<.85){const p=G.POTIONS[Math.floor(G.rnd()*G.BASE_POTIONS)],now=G.nowFn();S.pot[p.id]=Math.min(Math.max(now,S.pot[p.id]||0)+p.dur*1000,now+3.6e6);out={kind:'potion',label:p.e+' '+p.n+' ('+(p.dur/60)+' min)'}}
else if(u<.97){const n=Math.max(1000,Math.ceil(G.income(S)*600));S.coins+=n;out={kind:'points',amount:n,label:'points (10 minutes of income)'}}
else{S.credits+=2000;out={kind:'credits',amount:2000,label:'2,000 credits (JACKPOT chest)'}}
G.trackHi(S);return Object.assign({ok:true},out)};
// Fate flip: bet a share of your points. 45% to win double, otherwise you lose the bet.
G.FLIP_WIN=.45;
G.flip=function(S,frac){const f={'10':.1,'50':.5,'100':1}[String(frac)];if(!f)return {error:'Bad bet'};
if(S.coins<1000)return {error:'You need at least 1,000 points to flip.'};
const bet=Math.floor(S.coins*f),win=G.rnd()<G.FLIP_WIN;S.coins+=win?bet:-bet;G.trackHi(S);return {ok:true,win,bet}};
G.WHEEL_COST=120;
G.WHEEL=[
{w:32,e:'💳',t:'c',v:20},{w:26,e:'💳',t:'c',v:50},{w:18,e:'💳',t:'c',v:100},{w:8,e:'💳',t:'c',v:250},
{w:.3,e:'💎',t:'c',v:2000},{w:.05,e:'🎰',t:'c',v:20000},
{w:6,e:'🧪',t:'p',v:'lk2'},{w:3,e:'⚗️',t:'p',v:'lk5'},{w:3,e:'⚡',t:'p',v:'sp'},{w:3.5,e:'🍯',t:'p',v:'in2'},{w:.15,e:'💰',t:'s',v:1800}];
G.wheelFree=(S,now)=>S.wheel.last!==dayStr(now);
G.spinWheel=function(S,now){const free=G.wheelFree(S,now);
if(free)S.wheel.last=dayStr(now);else if(!isCreator(S)){if(S.credits<G.WHEEL_COST)return {error:'Not enough credits'};S.credits-=G.WHEEL_COST}
let x=G.rnd()*100,pz=G.WHEEL[0];for(const w of G.WHEEL){if(x<w.w){pz=w;break}x-=w.w}
let label;
if(pz.t==='c'){S.credits+=pz.v;label=pz.v.toLocaleString()+' credits'+(pz.v>=2000?' - JACKPOT!':'')}
else if(pz.t==='p'){const p=G.POTIONS.find(y=>y.id===pz.v),n=G.nowFn();S.pot[p.id]=Math.min(Math.max(n,S.pot[p.id]||0)+p.dur*1000,n+3.6e6);label=p.e+' '+p.n}
else{const n=Math.max(1000,Math.ceil(G.income(S)*pz.v));S.coins+=n;label='points (30 minutes of income)'}
G.trackHi(S);return {ok:true,prize:G.WHEEL.indexOf(pz),label,free}};
G.buyVault=function(S,id,max){if(!G.VAULT[id])return {error:'Unknown'};let n=0;
const lim=max?200:1;
while(n<lim&&S.vault[id]<500){if(isCreator(S)){S.vault[id]++;n++;continue}const c=G.vaultCost(S,id);if(S.coins<c)break;S.coins-=c;S.vault[id]++;n++}
if(!n)return {error:'Not enough points'};G.trackHi(S);return {ok:true,n}};
G.upgrade=function(S,id){let n=1;if(id==='luck10'){id='luck';n=10}
const u=UPS.find(x=>x.id===id);if(!u)return {error:'Unknown upgrade'};
if(isCreator(S)){S.lv[id]+=n;return {ok:true}}
n=Math.min(n,u.max-S.lv[id]);if(n<=0)return {error:'Maxed'};const c=G.cost(S,u)*n;
if(S.coins>=c)S.coins-=c;else if(S.credits>=c)S.credits-=c;else return {error:'Not enough points'};
S.lv[id]+=n;return {ok:true}};
G.unlockTheme=function(S,id){if(!THEMES[id])return {error:'Unknown collection'};if(S.themes.includes(id))return {error:'Already unlocked'};
if(!isCreator(S)){if(S.coins<THEME_COST)return {error:'You need '+THEME_COST.toLocaleString()+' points to unlock a new collection.'};S.coins-=THEME_COST}
S.themes.push(id);S.theme=id;return {ok:true}};
G.setTheme=function(S,id){if(!S.themes.includes(id))return {error:'Locked'};S.theme=id;return {ok:true}};
G.buyAvatar=function(S,id){const a=AV[id];if(!a)return {error:'Unknown avatar'};
if(!S.avatars.includes(id)){if(!isCreator(S)){if(S.credits<a.p)return {error:'Not enough credits'};S.credits-=a.p}S.avatars.push(id)}
S.avatar=id;return {ok:true}};
G.equipAvatar=function(S,id){if(!S.avatars.includes(id))return {error:'Not owned'};S.avatar=id;return {ok:true}};
G.buyPotion=function(S,id){const p=G.POTIONS.find(x=>x.id===id);if(!p)return {error:'Unknown potion'};
if(!isCreator(S)){if(S.credits<p.cost)return {error:'Not enough credits'};S.credits-=p.cost}
const now=G.nowFn(),cur=Math.max(now,S.pot[id]||0);S.pot[id]=Math.min(cur+p.dur*1000,now+3.6e6);return {ok:true}};
// Pay each rebirth with points if you have enough, otherwise with credits.
G.rebirthPlan=S=>{if(isCreator(S))return {n:G.CREATOR_BATCH,spend:0,free:true};let c=S.coins,cr=S.credits,r=S.rebirths,n=0,spend=0;
while(n<1000){if(c>=G.rbAt(r))c-=G.rbAt(r);else if(cr>=G.rbCr(r)){cr-=G.rbCr(r);spend+=G.rbCr(r)}else break;r++;n++}return {n,spend}};
G.rebirthCount=S=>G.rebirthPlan(S).n;
G.INV_MAX=13;
G.invSlots=S=>Math.min(G.INV_MAX,5+S.inv.up+Math.floor(S.inv.ever/10));
G.invKeep=S=>Object.keys(S.found).filter(k=>G.oddsOfKey(k)>0).sort((a,b)=>G.oddsOfKey(b)-G.oddsOfKey(a)).slice(0,G.invSlots(S));
G.invUpgrade=function(S){if(G.invSlots(S)>=G.INV_MAX)return {error:'Inventory is maxed'};
if(S.rank!=='creator'){if(S.rebirths<2)return {error:'You need 2 rebirths to upgrade'};S.rebirths-=2}S.inv.up++;return {ok:true}};
G.rebirth=function(S,max){const p=G.rebirthPlan(S);if(p.n<1)return {error:'Not enough points or credits'};
let n=max?p.n:1,spend=0;
if(!p.free){let c=S.coins,cr=S.credits,r=S.rebirths;for(let i=0;i<n;i++){if(c>=G.rbAt(r))c-=G.rbAt(r);else{cr-=G.rbCr(r);spend+=G.rbCr(r)}r++}}
else if(!max)n=1;
S.credits-=spend;
for(let i=0;i<n;i++){S.rebirths++;S.credits+=300*S.rebirths}
const kept=G.invKeep(S).map(k=>[k,S.found[k]]);S.inv.ever+=n;S.coins=0;S.found={};kept.forEach(x=>S.found[x[0]]=x[1]);S.lv.luck=0;S.lv.speed=0;S.lv.bonus=0;G.trackHi(S);return {ok:true,n}};
G.daily=function(S,now){const t=dayStr(now);if(S.daily.last===t)return {error:'Come back tomorrow'};
S.daily.streak=S.daily.last===dayStr(now-864e5)?S.daily.streak+1:1;S.daily.last=t;S.credits+=50*Math.min(S.daily.streak,10);return {ok:true}};
G.claimQuest=function(S,id,now){G.ensureDay(S,now);const q=G.todaysQuests(now).find(x=>x.id===id);
if(!q||S.q.claimed[id]||(S.q.prog[q.k]||0)<q.n)return {error:'Not ready'};S.q.claimed[id]=1;S.credits+=q.r*2;return {ok:true}};
G.claimAch=function(S,id){const a=ACH.find(x=>x.id===id);if(!a||!a.ok(S)||S.ach[id]===2)return {error:'Not ready'};S.ach[id]=2;S.credits+=a.r*2;return {ok:true}};

// Collection index: rewards for how many different cards you have found.
G.INDEX_MS=[{n:10,cr:300,ch:0},{n:25,cr:1500,ch:1},{n:50,cr:6000,ch:2},{n:100,cr:25000,ch:3},{n:150,cr:80000,ch:4},{n:200,cr:200000,ch:6},{n:231,cr:1000000,ch:10}];
G.indexCount=S=>{const s=new Set();for(const k in S.found)s.add(k.split('*')[0]);return s.size};
G.claimIndex=function(S,n){n=Math.floor(Number(n));const m=G.INDEX_MS.find(x=>x.n===n);if(!m||G.indexCount(S)<n||S.idx.includes(n))return {error:'Not ready'};S.idx.push(n);S.credits+=m.cr;S.chests=Math.min(999,S.chests+m.ch);return {ok:true,credits:m.cr,chests:m.ch}};
// Wandering merchant: new offers every 20 minutes, each can be bought once.
G.MER_MS=20*60000;
G.merchant=now=>{const slot=Math.floor(now/G.MER_MS);
const h=n=>{let x=(slot*2654435761+n*40503)>>>0;x^=x>>>13;x=Math.imul(x,1274126177)>>>0;return (x^(x>>>16))>>>0};
const pot=G.POTIONS[h(1)%G.BASE_POTIONS],ch=2+h(2)%3;
return {slot,end:(slot+1)*G.MER_MS,offers:[
{t:'p',id:pot.id,e:pot.e,n:pot.n+' x3 time',price:Math.ceil(pot.cost*2)},
{t:'c',e:'🎁',n:ch+' mystery chests',ch,price:150*ch},
{t:'x',e:'💰',n:'1 hour of points',price:400}]}};
G.buyMerchant=function(S,i,now){i=Math.floor(Number(i));if(!(i>=0&&i<3))return {error:'Bad item'};const m=G.merchant(now);if(S.mer.slot!==m.slot)S.mer={slot:m.slot,b:[0,0,0]};
if(S.mer.b[i])return {error:'Sold out'};const o=m.offers[i];
if(S.rank!=='creator'){if(S.credits<o.price)return {error:'Not enough credits'};S.credits-=o.price}
S.mer.b[i]=1;
if(o.t==='p'){const p=G.POTIONS.find(x=>x.id===o.id),cur=Math.max(now,S.pot[o.id]||0);S.pot[o.id]=Math.min(cur+p.dur*3000,now+3.6e6)}
else if(o.t==='c')S.chests=Math.min(999,S.chests+o.ch);
else S.coins+=Math.max(1000,G.income(S)*3600);
return {ok:true,e:o.e,name:o.n}};
if(typeof module!=='undefined'&&module.exports)module.exports=G;else root.G=G;
})(typeof window!=='undefined'?window:globalThis);
