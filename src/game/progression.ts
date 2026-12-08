import { SHOP_SKIN_IDS, SHOP_TRAIL_IDS, TRAILS, type SkinId, type TrailId } from "./engine";
export type QuestId = "runs" | "shards" | "score" | "survive" | "record" | "highscore" | "runs_5" | "shards_15" | "score_75" | "survive_90" | "record_120" | "highscore_150";
export type QuestMetric = "runs" | "shards" | "score" | "survive" | "record" | "highscore";
export type AchievementId = "first_run" | "score_25" | "score_75" | "score_150" | "shard_hunter" | "survivor" | "ten_runs" | "record_100" | "level_20" | "level_22" | "level_24" | "level_26" | "level_28" | "level_30" | "level_35" | "level_40" | "level_45" | "level_50" | "level_60" | "score_200" | "score_300" | "shards_250" | "shards_500" | "runs_100" | "runs_250" | "survive_300" | "level_70" | "level_80" | "level_100";
export interface DailyQuest { id: QuestId; title: string; description: string; target: number; reward: number; metric: QuestMetric; }
export const DAILY_QUESTS: DailyQuest[] = [
{id:"runs",title:"RECONNAISSANCE",description:"Terminer 2 tentatives.",target:2,reward:120,metric:"runs"},
{id:"shards",title:"MOISSON DE DONNÉES",description:"Collecter 5 éclats.",target:5,reward:180,metric:"shards"},
{id:"score",title:"FRANCHISSEMENT",description:"Atteindre 30 points sur une tentative.",target:30,reward:200,metric:"score"},
{id:"survive",title:"SURVIVANT",description:"Survivre 45 secondes sur une tentative.",target:45,reward:220,metric:"survive"},
{id:"record",title:"AU-DELÀ DES LIMITES",description:"Atteindre 60 points.",target:60,reward:300,metric:"record"},
{id:"highscore",title:"PIRATAGE MAJEUR",description:"Atteindre 100 points.",target:100,reward:450,metric:"highscore"},
{id:"runs_5",title:"OPÉRATEUR ACHARNÉ",description:"Terminer 5 tentatives.",target:5,reward:260,metric:"runs"},
{id:"shards_15",title:"MINAGE INTENSIF",description:"Collecter 15 éclats sur la journée.",target:15,reward:320,metric:"shards"},
{id:"score_75",title:"ZONE ROUGE",description:"Atteindre 75 points sur une tentative.",target:75,reward:380,metric:"score"},
{id:"survive_90",title:"ENDURANCE MAXIMALE",description:"Survivre 90 secondes sur une tentative.",target:90,reward:400,metric:"survive"},
{id:"record_120",title:"PASSEMENT DE LIMITE",description:"Atteindre 120 points.",target:120,reward:500,metric:"record"},
{id:"highscore_150",title:"SOMMET DU RÉSEAU",description:"Atteindre 150 points.",target:150,reward:650,metric:"highscore"}];
export interface Achievement { id:AchievementId; title:string; description:string; target:number; metric:"runs"|"best"|"shards"|"time"|"level"; skin:SkinId; }
export const ACHIEVEMENTS: Achievement[] = [
{id:"first_run",title:"PREMIER CONTACT",description:"Terminer une première tentative.",target:1,metric:"runs",skin:"warborn"},
{id:"score_25",title:"OPÉRATEUR",description:"Atteindre 25 points.",target:25,metric:"best",skin:"cobalt"},
{id:"score_75",title:"NETRUNNER",description:"Atteindre 75 points.",target:75,metric:"best",skin:"inferno"},
{id:"score_150",title:"FANTÔME",description:"Atteindre 150 points.",target:150,metric:"best",skin:"spectral"},
{id:"shard_hunter",title:"COLLECTEUR DE DONNÉES",description:"Collecter 100 éclats au total.",target:100,metric:"shards",skin:"headhunter"},
{id:"survivor",title:"INÉPUISABLE",description:"Survivre 180 secondes en une tentative.",target:180,metric:"time",skin:"immortal"},
{id:"ten_runs",title:"VIEILLE BRANCHE",description:"Terminer 50 tentatives.",target:50,metric:"runs",skin:"vanguard"},
{id:"record_100",title:"CENTURION",description:"Atteindre 250 points.",target:250,metric:"best",skin:"apex"},
{id:"level_20",title:"LÉGENDE DU SYSTÈME",description:"Atteindre le niveau 20.",target:20,metric:"level",skin:"overlord"},
{id:"level_22",title:"SURCADENCE",description:"Atteindre le niveau 22.",target:22,metric:"level",skin:"streakskin"},
{id:"level_24",title:"NOVA NUMÉRIQUE",description:"Atteindre le niveau 24.",target:24,metric:"level",skin:"cybernova"},
{id:"level_26",title:"CŒUR IONIQUE",description:"Atteindre le niveau 26.",target:26,metric:"level",skin:"ionstorm"},
{id:"level_28",title:"FANTÔME DU RÉSEAU",description:"Atteindre le niveau 28.",target:28,metric:"level",skin:"phantomx"},
{id:"level_30",title:"ÉCLAT RADIEUX",description:"Atteindre le niveau 30.",target:30,metric:"level",skin:"radiant"},
{id:"level_35",title:"ABYSSE",description:"Atteindre le niveau 35.",target:35,metric:"level",skin:"abyssal"},
{id:"level_40",title:"CODE VERT",description:"Atteindre le niveau 40.",target:40,metric:"level",skin:"matrix"},
{id:"level_45",title:"NOVA ROUGE",description:"Atteindre le niveau 45.",target:45,metric:"level",skin:"novaedge"},
{id:"level_50",title:"PARADOXE",description:"Atteindre le niveau 50.",target:50,metric:"level",skin:"paradox"},
{id:"level_60",title:"SURFRÉQUENCE",description:"Atteindre le niveau 60.",target:60,metric:"level",skin:"overclock"},
{id:"score_200",title:"ÉLITE DU SYSTÈME",description:"Atteindre 200 points.",target:200,metric:"best",skin:"galaxy"},
{id:"score_300",title:"AU-DELÀ DU RÉEL",description:"Atteindre 300 points.",target:300,metric:"best",skin:"chromatic"},
{id:"shards_250",title:"ARCHÉOLOGUE",description:"Collecter 250 éclats au total.",target:250,metric:"shards",skin:"sunken"},
{id:"shards_500",title:"BANQUE DE DONNÉES",description:"Collecter 500 éclats au total.",target:500,metric:"shards",skin:"singularity"},
{id:"runs_100",title:"VÉTÉRAN",description:"Terminer 100 tentatives.",target:100,metric:"runs",skin:"venomwave"},
{id:"runs_250",title:"INARRÊTABLE",description:"Terminer 250 tentatives.",target:250,metric:"runs",skin:"bloodmoon"},
{id:"survive_300",title:"CINQ MINUTES",description:"Survivre 300 secondes en une tentative.",target:300,metric:"time",skin:"frostbite"},
{id:"level_70",title:"TRANSCENDANCE",description:"Atteindre le niveau 70.",target:70,metric:"level",skin:"neonviper"},
{id:"level_80",title:"SINGULARITÉ",description:"Atteindre le niveau 80.",target:80,metric:"level",skin:"hologram"},
{id:"level_100",title:"MAÎTRE DU RÉSEAU",description:"Atteindre le niveau 100.",target:100,metric:"level",skin:"overclock"}];
export interface Profile { xp:number; credits:number; runs:number; totalShards:number; best:number; longestRun:number; unlockedAchievements:AchievementId[]; unlockedSkins:SkinId[]; equippedSkin:SkinId; unlockedTrails:TrailId[]; equippedTrail:TrailId; quest:{resetAt:number;active:QuestId[];progress:Record<QuestId,number>;claimed:QuestId[]}; }
const DAY=86400000;
const empty=():Record<QuestId,number>=>({runs:0,shards:0,score:0,survive:0,record:0,highscore:0,runs_5:0,shards_15:0,score_75:0,survive_90:0,record_120:0,highscore_150:0});
function fresh(now=Date.now()){const pool=[...DAILY_QUESTS];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return{resetAt:now,active:pool.slice(0,5).map(q=>q.id),progress:empty(),claimed:[] as QuestId[]};}
// Progression constante : chaque niveau demande toujours 100 XP.
// Le coût ne grimpe jamais, même après le niveau 21.
const XP_CURVE: Array<readonly [level:number, cost:number]> = [
  [1, 100], [10, 180], [11, 200], [25, 350], [26, 400],
  [50, 650], [51, 700], [75, 950], [76, 1000], [100, 1500],
];

export const xpForNextLevel = (level:number):number => {
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  for (let index = 1; index < XP_CURVE.length; index++) {
    const [endLevel, endCost] = XP_CURVE[index];
    const [startLevel, startCost] = XP_CURVE[index - 1];
    if (safeLevel <= endLevel) {
      const ratio = (safeLevel - startLevel) / (endLevel - startLevel);
      return Math.round(startCost + (endCost - startCost) * ratio);
    }
  }
  return 1500 + (safeLevel - 100) * 30;
};

export const xpRequiredForLevel = (level:number):number => {
  const targetLevel = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  let total = 0;
  for (let current = 1; current < targetLevel; current++) total += xpForNextLevel(current);
  return total;
};

export const levelForXp = (xp:number):number => {
  let level = 1;
  let remaining = Math.max(0, Number.isFinite(xp) ? xp : 0);
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level++;
  }
  return level;
};
export const xpIntoLevel=(xp:number)=>Math.max(0,xp-xpRequiredForLevel(levelForXp(xp)));
const LEVEL_SKINS:{id:SkinId;level:number}[]=[{id:"plasma",level:2},{id:"toxic",level:3},{id:"sunset",level:4},{id:"ice",level:5},{id:"void",level:6},{id:"cobalt",level:7},{id:"crimson",level:8},{id:"sandstorm",level:9},{id:"digital",level:10},{id:"carbon",level:11},{id:"royal",level:12},{id:"hazard",level:13},{id:"aurora",level:14},{id:"obsidian",level:15},{id:"titan",level:16},{id:"eclipse",level:17},{id:"inferno",level:18},{id:"overdrive",level:19},{id:"apex",level:20},{id:"streakskin",level:22},{id:"cybernova",level:24},{id:"ionstorm",level:26},{id:"phantomx",level:28},{id:"radiant",level:30},{id:"abyssal",level:35},{id:"matrix",level:40},{id:"novaedge",level:45},{id:"paradox",level:50},{id:"overclock",level:60},{id:"neonrift",level:65}];
const MILESTONE_TRAIL_LEVELS=[3,5,7,9,11,13,15,18,21,24,27] as const;
const LEVEL_TRAILS:{level:number;id:TrailId}[]=[{level:6,id:"streaktrail"},{level:12,id:"iontrail"},{level:18,id:"nebularush"},{level:24,id:"glacier"},{level:30,id:"voltage"},{level:36,id:"spectraltrail"},{level:42,id:"quantum"},{level:48,id:"starfall"}];
function milestoneTrails():TrailId[]{
 const pool=TRAILS.filter(t=>t.id!=="comet"&&!SHOP_TRAIL_IDS.includes(t.id));
 let seed=0x51a7;
 for(let i=pool.length-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=seed%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 return MILESTONE_TRAIL_LEVELS.map((_,index)=>pool[index]?.id).filter((id):id is TrailId=>Boolean(id));
}
export function trailUnlockLevel(id:TrailId):number|null{
 if(id==="comet")return 1;
 if(SHOP_TRAIL_IDS.includes(id))return null;
 const level=LEVEL_TRAILS.find(item=>item.id===id)?.level;
 if(level!==undefined)return level;
 const index=milestoneTrails().indexOf(id);
 return index>=0?MILESTONE_TRAIL_LEVELS[index]:null;
}
function trailsUnlockedAtLevel(level:number):TrailId[]{
 const milestones=milestoneTrails().filter((id,index)=>level>=MILESTONE_TRAIL_LEVELS[index]);
 return [...milestones,...LEVEL_TRAILS.filter(item=>level>=item.level).map(item=>item.id)];
}
export function normalizeProfile(profile:Profile):Profile{
 const validTrailIds=new Set(TRAILS.map(trail=>trail.id));
 const savedTrails=Array.isArray(profile.unlockedTrails)?profile.unlockedTrails.filter((id):id is TrailId=>validTrailIds.has(id)): [];
 const level=levelForXp(Number.isFinite(profile.xp)?profile.xp:0);
 const unlockedTrails=Array.from(new Set<TrailId>(["comet",...savedTrails,...trailsUnlockedAtLevel(level)]));
 const equippedTrail=unlockedTrails.includes(profile.equippedTrail)?profile.equippedTrail:"comet";
 return {...profile,unlockedTrails,equippedTrail};
}
export function createProfile():Profile{return {xp:0,credits:0,runs:0,totalShards:0,best:0,longestRun:0,unlockedAchievements:[],unlockedSkins:["classic"],equippedSkin:"classic",unlockedTrails:["comet"],equippedTrail:"comet",quest:fresh()};}
export function loadProfile():Profile{const base:Profile=createProfile();try{const s=JSON.parse(localStorage.getItem("spike-profile")||"null") as Partial<Profile>|null;if(!s)return base;const p:Profile={...base,...s,unlockedAchievements:Array.isArray(s.unlockedAchievements)?s.unlockedAchievements:[],unlockedSkins:Array.isArray(s.unlockedSkins)?s.unlockedSkins:["classic"],quest:s.quest&&typeof s.quest.resetAt==="number"&&Date.now()<s.quest.resetAt+DAY&&Array.isArray(s.quest.active)&&s.quest.active.length===5?{...fresh(s.quest.resetAt),...s.quest,progress:{...empty(),...s.quest.progress}}:fresh()};p.unlockedSkins=Array.from(new Set([...p.unlockedSkins,...LEVEL_SKINS.filter(x=>levelForXp(p.xp)>=x.level).map(x=>x.id)]));const normalized=normalizeProfile(p);saveProfile(normalized);return normalized;}catch{return base;}}
export function saveProfile(p:Profile){try{localStorage.setItem("spike-profile",JSON.stringify(p));}catch{/* stockage indisponible */}}
export function ensureDaily(p:Profile,now=Date.now()):Profile{return now<p.quest.resetAt+DAY?p:{...p,quest:fresh(now)};}
export function remaining(p:Profile,now=Date.now()){return Math.max(0,p.quest.resetAt+DAY-now);}
export function recordRun(profile:Profile,r:{score:number;shards:number;time:number}){const p=ensureDaily(profile);const xpEarned=Math.max(0,Math.floor(r.score*1.5));const creditsEarned=Math.max(0,Math.floor(r.score*2));const xp=p.xp+xpEarned,runs=p.runs+1,totalShards=p.totalShards+r.shards,best=Math.max(p.best,r.score),longestRun=Math.max(p.longestRun,r.time),level=levelForXp(xp);const values={runs,best,shards:totalShards,time:longestRun,level};const newly=ACHIEVEMENTS.filter(a=>!p.unlockedAchievements.includes(a.id)&&values[a.metric]>=a.target);const unlockedAchievements=[...p.unlockedAchievements,...newly.map(a=>a.id)];const unlockedTrails=normalizeProfile({...p,xp}).unlockedTrails;const quest={...p.quest,progress:{...p.quest.progress,runs:p.quest.progress.runs+1,shards:p.quest.progress.shards+r.shards,score:Math.max(p.quest.progress.score,r.score),survive:Math.max(p.quest.progress.survive,Math.floor(r.time)),record:Math.max(p.quest.progress.record,best),highscore:Math.max(p.quest.progress.highscore,r.score),runs_5:p.quest.progress.runs+1,shards_15:p.quest.progress.shards+r.shards,score_75:Math.max(p.quest.progress.score,r.score),survive_90:Math.max(p.quest.progress.survive,Math.floor(r.time)),record_120:Math.max(p.quest.progress.record,best),highscore_150:Math.max(p.quest.progress.highscore,r.score)}};return{profile:{...p,xp,credits:p.credits+creditsEarned,runs,totalShards,best,longestRun,unlockedAchievements,unlockedSkins:Array.from(new Set([...p.unlockedSkins,...LEVEL_SKINS.filter(x=>level>=x.level).map(x=>x.id),...newly.map(a=>a.skin)])),unlockedTrails,quest},xpEarned,creditsEarned,unlocked:newly.map(a=>a.id)};}

export type ShopRarity = "MYTHIQUE" | "RARE" | "PREMIUM";
export interface DailyShopOffer { id:SkinId; price:number; rarity:ShopRarity; }
export interface DailyTrailOffer { id:TrailId; price:number; rarity:ShopRarity; }
const MYTHIC_SKINS:SkinId[]=["singularity","hologram","galaxy","chromatic","nebula"];
const RARE_SKINS:SkinId[]=["prism","royalflare","cyberpunk","goldrush","starlight","ultraviolet","ghostwire"];
function shopPrice(id:SkinId):DailyShopOffer{
 if(MYTHIC_SKINS.includes(id))return {id,price:1000,rarity:"MYTHIQUE"};
 if(RARE_SKINS.includes(id))return {id,price:900,rarity:"RARE"};
 return {id,price:800,rarity:"PREMIUM"};
}
export function getDailyShop(now=Date.now()):DailyShopOffer[]{
 const day=Math.floor(now/DAY), pool=[...SHOP_SKIN_IDS];
 let seed=(day+0x9e3779b9)>>>0;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 return pool.slice(0,3).map(id=>shopPrice(id));
}
export function getDailyTrailShop(now=Date.now()):DailyTrailOffer[]{
 const day=Math.floor(now/DAY),pool=[...SHOP_TRAIL_IDS];let seed=(day+0x7f4a7c15)>>>0;
 const random=()=>{seed=(seed*1103515245+12345)>>>0;return seed/4294967296;};
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 return pool.slice(0,3).map((id,index)=>({id,price:index===0?1000:index===1?850:700,rarity:(index===0?"RARE":"PREMIUM") as ShopRarity}));
}
export function buyShopTrail(profile:Profile,id:TrailId,now=Date.now()):Profile{
 const offer=getDailyTrailShop(now).find(x=>x.id===id);
 if(!offer||profile.unlockedTrails.includes(id)||profile.credits<offer.price)return profile;
 return {...profile,credits:profile.credits-offer.price,unlockedTrails:[...profile.unlockedTrails,id]};
}
export function shopRemaining(now=Date.now()){return DAY-(now%DAY);}
export function buyShopSkin(profile:Profile,id:SkinId,now=Date.now()):Profile{
 const offer=getDailyShop(now).find(x=>x.id===id);
 if(!offer||profile.unlockedSkins.includes(id)||profile.credits<offer.price)return profile;
 return {...profile,credits:profile.credits-offer.price,unlockedSkins:[...profile.unlockedSkins,id]};
}

export function questComplete(p:Profile,id:QuestId){const q=DAILY_QUESTS.find(x=>x.id===id);return !!q&&p.quest.progress[id]>=q.target;}
export function claimQuest(p:Profile,id:QuestId):Profile{const q=DAILY_QUESTS.find(x=>x.id===id);if(!q||!p.quest.active.includes(id)||p.quest.claimed.includes(id)||!questComplete(p,id))return p;return{...p,credits:p.credits+q.reward,quest:{...p.quest,claimed:[...p.quest.claimed,id]}};}
