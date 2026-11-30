import { Award, Cpu, Diamond, Home, LockKeyhole, Play, RotateCcw, Timer, TriangleAlert, Zap, Trophy, X, RefreshCw, Globe } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { leaderboardConfigured, loadLeaderboard, loadPlaytimeLeaderboard, type LeaderboardEntry, type PlaytimeEntry } from "../game/leaderboard";
import { SKINS, SHOP_SKIN_IDS, TRAILS, type GameStats, type SkinId, type TrailId } from "../game/engine";
import { ACHIEVEMENTS, DAILY_QUESTS, getDailyShop, getDailyTrailShop, shopRemaining, questComplete, levelForXp, xpForNextLevel, xpIntoLevel, type Profile, type QuestId } from "../game/progression";


function formatPlaytime(seconds:number) { const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60); return h>0?`${h} h ${String(m).padStart(2,"0")} min`:`${m} min`; }

function LeaderboardPanel({onClose}:{onClose:()=>void}) {
  const [entries,setEntries]=useState<LeaderboardEntry[]>([]);
  const [playtimeEntries,setPlaytimeEntries]=useState<PlaytimeEntry[]>([]);
  const [mode,setMode]=useState<"score"|"time">("score");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [loaded,setLoaded]=useState(false);
  const refresh=async()=>{
    setLoading(true);setError("");
    try {
      const [scores,times]=await Promise.all([loadLeaderboard(),loadPlaytimeLeaderboard()]);
      setEntries(scores);setPlaytimeEntries(times);setLoaded(true);
    } catch(e) {
      setError(e instanceof Error?e.message:"Erreur de connexion.");
    } finally { setLoading(false); }
  };
  useEffect(()=>{
    if(leaderboardConfigured) void refresh();
    const onKeyDown=(event:KeyboardEvent)=>{if(event.key==="Escape")onClose();};
    window.addEventListener("keydown",onKeyDown);
    return()=>window.removeEventListener("keydown",onKeyDown);
  },[]);
  const rows=mode==="score"?entries:playtimeEntries;
  const top=rows.slice(0,3);
  return createPortal(
    <div className="leaderboard-backdrop fixed inset-0 z-[99999] flex items-center justify-center bg-[#020610]/95 p-2 backdrop-blur-xl sm:p-5" style={{position:"fixed",inset:0,zIndex:99999,width:"100vw",height:"100dvh"}} role="dialog" aria-modal="true" aria-label="Classement mondial" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}>
      <section className="leaderboard-window flex h-[calc(100dvh-16px)] min-h-0 w-full max-w-5xl flex-col overflow-hidden sm:h-[min(860px,calc(100dvh-40px))]">
        <header className="leaderboard-header flex shrink-0 items-center justify-between gap-3 px-4 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[9px] tracking-[0.28em] text-cyan-300/80"><Globe className="h-3.5 w-3.5"/> SPIKE NETWORK <span className="text-slate-600">// LIVE DATA</span></div>
            <h2 className="mt-1 font-display text-xl font-bold tracking-[0.08em] text-white sm:text-3xl">CLASSEMENT <span className="text-cyan-300">MONDIAL</span></h2>
            <p className="mt-1 hidden font-mono text-[9px] tracking-wider text-slate-500 sm:block">LES MEILLEURS OPÉRATEURS DU RÉSEAU</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button onClick={refresh} disabled={!leaderboardConfigured||loading} aria-label="Actualiser le classement" className="leaderboard-icon-btn flex h-10 w-10 items-center justify-center disabled:opacity-40"><RefreshCw className={`h-4 w-4 ${loading?"animate-spin":""}`}/></button>
            <button onClick={onClose} aria-label="Fermer" className="leaderboard-close flex h-10 w-10 items-center justify-center"><X className="h-5 w-5"/></button>
          </div>
        </header>
        <div className="leaderboard-toolbar flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-black/20 p-1">
            <button onClick={()=>setMode("score")} className={`leaderboard-tab px-4 py-2 font-mono text-[9px] tracking-wider sm:text-[10px] ${mode==="score"?"is-active":""}`}>MEILLEURS SCORES</button>
            <button onClick={()=>setMode("time")} className={`leaderboard-tab px-4 py-2 font-mono text-[9px] tracking-wider sm:text-[10px] ${mode==="time"?"is-active":""}`}>TEMPS DE JEU</button>
          </div>
          <div className="flex items-center gap-2 font-mono text-[8px] tracking-wider text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${leaderboardConfigured?"bg-emerald-400":"bg-amber-400"}`}/>{leaderboardConfigured?"RÉSEAU DISPONIBLE":"RÉSEAU NON CONFIGURÉ"}</div>
        </div>
        {!leaderboardConfigured&&<div className="mx-4 mt-3 shrink-0 border border-amber-400/25 bg-amber-400/5 px-4 py-3 font-mono text-[9px] leading-relaxed text-amber-100/80 sm:mx-7"><strong className="mb-1 block tracking-wider text-amber-200">CONNEXION AU SERVEUR À CONFIGURER</strong>Le tableau est prêt, mais le partage des scores nécessite la configuration des clés Supabase dans GitHub Actions.</div>}
        {error&&<p role="alert" className="mx-4 mt-3 shrink-0 font-mono text-[10px] text-rose-300 sm:mx-7">{error}</p>}
        <main className="leaderboard-main flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-3 pt-3 sm:px-7 sm:pt-4">
          {leaderboardConfigured&&loaded&&top.length>0&&<div className="leaderboard-podium mb-4 grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
            {top.map((entry,index)=>{
              const rank=index+1;
              const value=mode==="score"?(entry as LeaderboardEntry).best_score.toLocaleString("fr-FR"):formatPlaytime(Number((entry as PlaytimeEntry).total_seconds));
              return <div key={`${entry.player_name}-podium-${rank}`} className={`leaderboard-podium-card podium-${rank} leaderboard-enter`} style={{ animationDelay: `${index * 90}ms` }}>
                <span className="leaderboard-medal">{rank===1?"01 / ELITE":rank===2?"02 / PRO":"03 / ACE"}</span>
                <strong className="mt-2 block truncate font-display text-xs text-slate-100 sm:text-base">{entry.player_name}</strong>
                <span className="mt-1 block truncate font-mono text-sm font-bold text-cyan-200 sm:text-xl">{value}</span>
                <span className="mt-1 block font-mono text-[7px] tracking-widest text-slate-500">{mode==="score"?"POINTS":"TEMPS TOTAL"}</span>
              </div>;
            })}
          </div>}
          <div className="leaderboard-list flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="leaderboard-list-head grid shrink-0 grid-cols-[3.5rem_minmax(0,1fr)_6rem] gap-2 px-3 py-3 font-mono text-[8px] tracking-[0.2em] text-slate-500 sm:grid-cols-[5rem_minmax(0,1fr)_9rem] sm:px-5">
              <span>RANG</span><span>OPÉRATEUR</span><span className="text-right">{mode==="score"?"RECORD":"TEMPS"}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {rows.map((entry,index)=>{
                const value=mode==="score"?(entry as LeaderboardEntry).best_score.toLocaleString("fr-FR"):formatPlaytime(Number((entry as PlaytimeEntry).total_seconds));
                return <div key={`${entry.player_name}-${index}`} className={`leaderboard-row leaderboard-enter grid grid-cols-[3.5rem_minmax(0,1fr)_6rem] items-center gap-2 px-3 py-3 sm:grid-cols-[5rem_minmax(0,1fr)_9rem] sm:px-5 ${index<3?"leaderboard-row-top":""}`} style={{animationDelay:`${Math.min(index,12)*24}ms`}}>
                  <span className={`font-mono text-xs font-bold ${index===0?"text-amber-300":index===1?"text-slate-300":index===2?"text-orange-300":"text-slate-600"}`}>{String(index+1).padStart(2,"0")}</span>
                  <span className="min-w-0 truncate font-mono text-[10px] tracking-wide text-slate-200 sm:text-xs">{entry.player_name}</span>
                  <strong className="text-right font-display text-sm text-cyan-300 sm:text-base">{value}</strong>
                </div>;
              })}
              {leaderboardConfigured&&loaded&&rows.length===0&&<div className="flex min-h-40 flex-col items-center justify-center text-center"><Trophy className="mb-3 h-7 w-7 text-slate-700"/><p className="font-mono text-[10px] tracking-wider text-slate-400">{mode==="score"?"AUCUN SCORE ENREGISTRÉ":"AUCUN TEMPS DE JEU ENREGISTRÉ"}</p><p className="mt-2 font-mono text-[8px] text-slate-600">SOIS LE PREMIER À INSCRIRE TON NOM.</p></div>}
              {leaderboardConfigured&&!loaded&&!loading&&<div className="flex min-h-40 flex-col items-center justify-center text-center"><Trophy className="mb-3 h-7 w-7 text-slate-700"/><p className="font-mono text-[10px] text-slate-400">CLASSEMENT EN ATTENTE</p><button onClick={refresh} className="mt-3 font-mono text-[9px] tracking-wider text-cyan-300 hover:text-white">CHARGER LES SCORES</button></div>}
              {loading&&!loaded&&<div className="flex min-h-40 items-center justify-center gap-3 font-mono text-[9px] tracking-wider text-cyan-200"><RefreshCw className="h-4 w-4 animate-spin"/> SYNCHRONISATION DU RÉSEAU...</div>}
              {!leaderboardConfigured&&<div className="flex min-h-40 flex-col items-center justify-center text-center"><Globe className="mb-3 h-7 w-7 text-slate-700"/><p className="font-mono text-[10px] tracking-wider text-slate-500">EN ATTENTE DE CONNEXION</p><p className="mt-2 font-mono text-[8px] text-slate-600">LES SCORES APPARAÎTRONT ICI UNE FOIS LE SERVEUR CONFIGURÉ.</p></div>}
            </div>
          </div>
        </main>
        <footer className="leaderboard-footer flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-7">
          <span className="font-mono text-[8px] tracking-wider text-slate-600">SPIKE PROTOCOL <span className="text-cyan-400/60">/</span> GLOBAL RANKING</span>
          <span className="font-mono text-[8px] text-slate-500">{leaderboardConfigured&&loaded?`${rows.length} JOUEURS CLASSÉS`:"DONNÉES EN LIGNE"}</span>
        </footer>
      </section>
    </div>,
    document.body
  );
}

export function StartScreen({ best, selectedSkin, profile, countdown, accountConnected, accountName, onSaveAccountName, onSelectSkin, onBuySkin, onSelectTrail, onBuyTrail, onClaimQuest, onStart }: {
  best:number; selectedSkin:SkinId; profile:Profile; countdown:string; accountConnected:boolean; accountName:string|null; onSaveAccountName:(name:string)=>Promise<void>;
  onSelectSkin:(id:SkinId)=>void; onBuySkin:(id:SkinId)=>void; onSelectTrail:(id:TrailId)=>void; onBuyTrail:(id:TrailId)=>void; onClaimQuest:(id:QuestId)=>void; onStart:()=>void;
}) {
  const [showLeaderboard,setShowLeaderboard]=useState(false);
  const [activeTab,setActiveTab]=useState<"home"|"skins"|"shop"|"missions"|"achievements">("home");
  const [newPlayerName,setNewPlayerName]=useState("");
  const [nameError,setNameError]=useState("");
  const [savingName,setSavingName]=useState(false);
  const startGame=()=>onStart();
  const saveAccountName=async()=>{setSavingName(true);setNameError("");try{await onSaveAccountName(newPlayerName.trim());}catch(e){setNameError(e instanceof Error?e.message:"Impossible d'enregistrer ce pseudo.");}finally{setSavingName(false);}};
  const level=levelForXp(profile.xp), xp=xpIntoLevel(profile.xp), needed=xpForNextLevel(level);
  const activeQuests=DAILY_QUESTS.filter(q=>profile.quest.active.includes(q.id));
  const shopClock=Date.now();
  const shopOffers=getDailyShop(shopClock);
  const trailOffers=getDailyTrailShop(shopClock);
  const shopMs=shopRemaining(shopClock);
  const shopTimer=[Math.floor(shopMs/3600000),Math.floor(shopMs%3600000/60000),Math.floor(shopMs%60000/1000)].map(v=>String(v).padStart(2,"0")).join(":");
  return <div className="overlay-in command-center-menu absolute inset-0 z-30 overflow-y-auto px-4 py-8 sm:px-6"><div className="command-grid pointer-events-none fixed inset-0" aria-hidden="true"/><div className="command-aura command-aura-one pointer-events-none fixed" aria-hidden="true"/><div className="command-aura command-aura-two pointer-events-none fixed" aria-hidden="true"/>
    {accountConnected&&!accountName&&<div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Choisir ton pseudo">
      <div className="cyber-panel w-full max-w-md border-cyan-400/40 p-5 sm:p-6">
        <div className="font-mono text-[9px] tracking-[0.3em] text-cyan-300">IDENTITÉ EN LIGNE // ACTIVATION</div>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-wider text-slate-100">CHOISIS TON PSEUDO</h2>
        <p className="mt-3 font-mono text-[10px] leading-relaxed text-slate-400">Ce nom sera lié à ton compte e-mail et affiché dans les classements mondiaux. Il sera conservé lors de tes prochaines connexions.</p>
        <input autoFocus value={newPlayerName} onChange={e=>{setNewPlayerName(e.target.value.slice(0,18));setNameError("");}} onKeyDown={e=>{if(e.key==="Enter")void saveAccountName();}} maxLength={18} minLength={2} placeholder="Ton pseudo (2 à 18 caractères)" className="mt-4 w-full border border-cyan-400/30 bg-slate-950/90 px-4 py-3 font-mono text-sm tracking-wider text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-300"/>
        {nameError&&<p role="alert" className="mt-2 font-mono text-[9px] text-rose-300">{nameError}</p>}
        <button onClick={()=>void saveAccountName()} disabled={savingName||newPlayerName.trim().length<2} className="cyber-btn cyber-btn-primary mt-4 w-full px-5 py-3 font-mono text-[10px] font-bold tracking-[0.2em] disabled:opacity-50">{savingName?"VÉRIFICATION...":"VALIDER MON PSEUDO"}</button>
        <p className="mt-3 font-mono text-[8px] leading-relaxed text-slate-600">Si ce pseudo est déjà pris, un message te demandera d'en choisir un autre.</p>
      </div>
    </div>}
    <div className="command-content relative mx-auto flex w-full max-w-5xl flex-col items-center text-center">
      {activeTab==="home"&&<>
        <div className="command-kicker mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.5em] text-cyan-300/70"><Cpu className="h-3.5 w-3.5"/><span>SYS.BRÈCHE // v3.1</span><span className="blink-caret">▮</span></div>
        <h1 className="command-title glitch font-display text-[13vw] leading-[0.9] font-bold tracking-tight text-slate-100 uppercase sm:text-7xl md:text-8xl" data-text="SPIKE">SPIKE</h1>
        <h2 className="command-subtitle glitch neon-text-cyan font-display text-[10vw] leading-[1.05] font-bold tracking-[0.08em] text-cyan-300 uppercase sm:text-6xl" data-text="PROTOCOL">PROTOCOL</h2>
        <p className="mt-3 max-w-md font-mono text-[10px] leading-relaxed tracking-wide text-slate-400 sm:text-xs">Survivez aux pointes. Collectez les éclats. Dépassez votre record.</p>
        <div className="home-loadout mt-6 grid w-full max-w-3xl gap-3 md:grid-cols-[1.1fr_1fr]">
          <div className="home-skin-card relative flex min-h-44 items-center gap-5 overflow-hidden p-5 text-left">
            <div className="home-skin-orb shrink-0" style={{"--skin-bright":SKINS.find(s=>s.id===selectedSkin)?.bright??"#fff","--skin-mid":SKINS.find(s=>s.id===selectedSkin)?.mid??"#a5f3fc","--skin-dark":SKINS.find(s=>s.id===selectedSkin)?.dark??"#0891b2","--skin-glow":SKINS.find(s=>s.id===selectedSkin)?.glow??"#22d3ee"} as CSSProperties}/>
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[8px] tracking-[0.25em] text-cyan-300/70">ÉQUIPEMENT ACTIF</span>
              <strong className="mt-1 block truncate font-display text-xl font-bold tracking-wider text-white">{SKINS.find(s=>s.id===selectedSkin)?.name??"CYAN CORE"}</strong>
              <span className="mt-1 block font-mono text-[8px] text-slate-500">{profile.unlockedSkins.length} SKINS DÉBLOQUÉS · {profile.unlockedTrails.length} TRAÎNÉES</span>
              <button onClick={()=>setActiveTab("skins")} className="mt-3 border border-cyan-300/35 px-3 py-2 font-mono text-[8px] tracking-wider text-cyan-200 transition hover:border-cyan-200 hover:bg-cyan-300/10">GÉRER LA COLLECTION ↗</button>
            </div>
          </div>
          <div className="home-stats-grid grid grid-cols-2 gap-2">
            <div className="home-stat-card"><span>NIVEAU</span><strong className="text-cyan-200">{level}</strong></div>
            <div className="home-stat-card"><span>CRÉDITS</span><strong className="text-amber-200">{profile.credits.toLocaleString("fr-FR")} ◆</strong></div>
            <div className="home-stat-card"><span>RECORD PERSONNEL</span><strong>{best.toLocaleString("fr-FR")}</strong></div>
            <div className="home-stat-card"><span>PARTIES JOUÉES</span><strong>{profile.runs.toLocaleString("fr-FR")}</strong></div>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full max-w-3xl overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-gradient-to-r from-cyan-500 to-cyan-200 transition-all" style={{width:`${Math.min(100,xp/needed*100)}%`}}/></div>
        <div className="flex w-full max-w-3xl justify-between font-mono text-[8px] text-slate-500"><span>{xp}/{needed} XP POUR LE NIVEAU {level+1}</span><span>{profile.xp.toLocaleString("fr-FR")} XP AU TOTAL</span></div>
        <div className="command-actions mt-5 flex w-full max-w-3xl flex-col gap-2 sm:flex-row">
          <button onClick={startGame} className="cyber-btn cyber-btn-primary flex-[1.4] px-8 py-4 text-xs font-bold tracking-[0.3em]"><span className="inline-flex items-center justify-center gap-3"><Play className="h-4 w-4 fill-current"/>JOUER</span></button>
          <button onClick={()=>setShowLeaderboard(true)} className="cyber-btn cyber-btn-ghost flex-1 px-5 py-4 text-xs font-bold tracking-[0.2em]"><span className="inline-flex items-center justify-center gap-2"><Trophy className="h-4 w-4 text-amber-300"/>CLASSEMENT</span></button>
        </div>
        <div className={`mt-3 w-full max-w-3xl border p-3 text-left font-mono text-[9px] leading-relaxed ${accountConnected?"border-emerald-400/30 bg-emerald-400/5 text-emerald-200":"border-cyan-400/30 bg-cyan-400/5 text-cyan-100"}`}>
          <strong className="block tracking-wider">{accountConnected?"COMPTE CONNECTÉ":"CONSEIL : CONNECTE-TOI AVEC GMAIL"}</strong>
          {accountConnected?"Tes prochains records et ton temps de jeu seront associés à ton compte.":"Connecte-toi avec une adresse e-mail pour apparaître dans les records mondiaux. Tu peux jouer sans compte."}
        </div>
        {showLeaderboard&&<LeaderboardPanel onClose={()=>setShowLeaderboard(false)}/>}
      </>}
      <nav className="menu-navigation mt-7 grid w-full grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Navigation principale">
        {([{id:"home",label:"ACCUEIL"},{id:"skins",label:"COLLECTION"},{id:"shop",label:"BOUTIQUE"},{id:"missions",label:"MISSIONS"},{id:"achievements",label:"SUCCÈS"}] as const).map(tab=><button key={tab.id} onClick={()=>setActiveTab(tab.id)} aria-current={activeTab===tab.id?"page":undefined} className={`menu-nav-item border px-3 py-3 font-mono text-[9px] font-bold tracking-[0.16em] transition-all ${activeTab===tab.id?"border-cyan-300 bg-cyan-300/10 text-cyan-100":"border-slate-700 bg-slate-950/70 text-slate-500 hover:border-cyan-400/50"}`}>{tab.label}</button>)}
      </nav>
                        {activeTab==="skins"&&<section className="menu-section mt-8 w-full text-left">
        <div className="mb-3 flex items-end justify-between"><div><h3 className="font-display text-xl font-bold tracking-[0.15em] text-slate-100">IDENTITÉS <span className="text-cyan-300">//</span> SKINS</h3><p className="font-mono text-[9px] text-slate-500">Débloquez des skins et des traînées en progressant.</p></div><span className="font-mono text-[10px] text-cyan-300">{profile.unlockedSkins.length}/{SKINS.length}</span></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {SKINS.map((skin,index)=>{const unlocked=profile.unlockedSkins.includes(skin.id),active=selectedSkin===skin.id,achievement=ACHIEVEMENTS.find(a=>a.skin===skin.id);return <button key={skin.id} type="button" disabled={!unlocked} onClick={()=>onSelectSkin(skin.id)} style={{animationDelay:`${index*28}ms`}} className={`menu-card shop-item-enter relative flex min-h-[82px] flex-col items-center justify-center gap-1 border px-2 py-2 font-mono transition-all ${active?"border-cyan-300 bg-cyan-300/10 shadow-[0_0_14px_rgba(34,211,238,0.16)]":"border-slate-700/70 bg-slate-950/70"} ${unlocked?"opacity-100":"cursor-not-allowed opacity-50"}`}>
            <span className="h-3 w-12 rounded-full" style={{background:`linear-gradient(90deg,${skin.dark},${skin.mid},${skin.bright})`,boxShadow:`0 0 12px ${skin.glow}`}}/>
            <span className="text-[9px] font-bold tracking-[0.1em] text-slate-200">{skin.name}</span>
            <span className="inline-flex items-center gap-1 text-[7px] text-slate-500">{active?"ÉQUIPÉ":unlocked?"DISPONIBLE":achievement?<><LockKeyhole className="h-2.5 w-2.5"/>SUCCÈS</>:SHOP_SKIN_IDS.includes(skin.id)?<><LockKeyhole className="h-2.5 w-2.5"/>BOUTIQUE</>:<><LockKeyhole className="h-2.5 w-2.5"/>NIVEAU {skin.unlock}</>}</span>
          </button>})}
        </div>
      </section>}
      {activeTab==="shop"&&<section className="shop-page mt-7 w-full text-left">
        <div className="shop-hero mb-5 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-7">
          <div><span className="font-mono text-[9px] tracking-[0.3em] text-amber-200/75">SPIKE EXCHANGE // ROTATION QUOTIDIENNE</span><h3 className="mt-2 font-display text-3xl font-bold tracking-[0.08em] text-white sm:text-4xl">BOUTIQUE <span className="text-amber-300">EXCLUSIVE</span></h3><p className="mt-2 max-w-lg font-mono text-[9px] leading-relaxed text-slate-400">Des identités rares et des traînées sélectionnées. Les objets achetés restent dans ta collection.</p></div>
          <div className="shop-wallet shrink-0"><span>TON SOLDE</span><strong>{profile.credits.toLocaleString("fr-FR")} <i>◆</i></strong><small>RENOUVELLEMENT DANS {shopTimer}</small></div>
        </div>
        <div className="mb-3 flex items-end justify-between"><div><h4 className="font-display text-lg font-bold tracking-wider text-slate-100">SKINS À LA UNE</h4><p className="font-mono text-[8px] text-slate-500">3 modèles sélectionnés aujourd'hui.</p></div><span className="font-mono text-[8px] text-amber-200">ROTATION 24 H</span></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shopOffers.map((offer,index)=>{const skin=SKINS.find(s=>s.id===offer.id)!;const owned=profile.unlockedSkins.includes(offer.id);const active=selectedSkin===offer.id;const canAfford=profile.credits>=offer.price;return <article key={offer.id} className="shop-product-card shop-item-enter" style={{animationDelay:`${index*100}ms`}}>
          <div className="shop-product-art" style={{"--skin-bright":skin.bright,"--skin-mid":skin.mid,"--skin-dark":skin.dark,"--skin-glow":skin.glow} as React.CSSProperties}><span className="shop-rarity">{offer.rarity}</span><div className="shop-product-orb"/><span className="shop-art-code">SP / SKIN-{String(index+1).padStart(2,"0")}</span></div>
          <div className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h5 className="truncate font-display text-base font-bold tracking-wider text-white">{skin.name}</h5><p className="mt-1 font-mono text-[8px] text-slate-500">IDENTITÉ COSMÉTIQUE · SKIN</p></div><strong className="shrink-0 font-mono text-xs text-amber-200">{offer.price.toLocaleString("fr-FR")} ◆</strong></div>
            {owned?<button disabled={active} onClick={()=>onSelectSkin(offer.id)} className="shop-product-action mt-4 w-full">{active?"ÉQUIPÉ":"ÉQUIPER DEPUIS LA BOUTIQUE"}</button>:<button disabled={!canAfford} onClick={()=>onBuySkin(offer.id)} className="shop-product-action shop-buy mt-4 w-full disabled:cursor-not-allowed disabled:opacity-35">{canAfford?"ACHETER":"CRÉDITS INSUFFISANTS"} <span>· {offer.price.toLocaleString("fr-FR")} ◆</span></button>}
          </div></article>})}</div>
        <div className="mt-9 mb-3 flex items-end justify-between"><div><h4 className="font-display text-lg font-bold tracking-wider text-slate-100">TRAÎNÉES EXCLUSIVES</h4><p className="font-mono text-[8px] text-slate-500">Personnalise le sillage de ton opérateur.</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2">{trailOffers.map((offer,index)=>{const trail=TRAILS.find(t=>t.id===offer.id)!;const owned=profile.unlockedTrails.includes(offer.id);const active=profile.equippedTrail===offer.id;return <article key={offer.id} className="shop-trail-card shop-item-enter" style={{animationDelay:`${index*80}ms`}}>
          <div className="shop-trail-preview"><span style={{background:`linear-gradient(90deg,${trail.colors.join(",")})`,boxShadow:`0 0 22px ${trail.glow}`}}/></div>
          <div className="min-w-0 flex-1"><strong className="block font-display text-xs text-white">{trail.name}</strong><span className="font-mono text-[8px] text-slate-500">{offer.rarity} · {offer.price.toLocaleString("fr-FR")} ◆</span></div>
          {owned?<button disabled={active} onClick={()=>onSelectTrail(offer.id)} className="shop-trail-action">{active?"ÉQUIPÉ":"ÉQUIPER"}</button>:<button disabled={profile.credits<offer.price} onClick={()=>onBuyTrail(offer.id)} className="shop-trail-action shop-trail-buy disabled:opacity-35">{offer.price} ◆</button>}
        </article>})}</div>
      </section>}
      {activeTab==="skins"&&<section className="menu-section mt-7 w-full text-left"><div className="mb-3"><h3 className="font-display text-xl font-bold tracking-[0.15em] text-cyan-200">TRAÎNÉES ÉQUIPABLES <span className="text-cyan-300">//</span></h3><p className="font-mono text-[9px] text-slate-500">Débloque des traînées en montant de niveau. Les modèles exclusifs sont disponibles uniquement dans la boutique quotidienne.</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{TRAILS.map((trail,index)=>{const unlocked=profile.unlockedTrails.includes(trail.id),active=profile.equippedTrail===trail.id;return <button key={trail.id} disabled={!unlocked} onClick={()=>onSelectTrail(trail.id)} style={{animationDelay:`${index*35}ms`}} className={`menu-card shop-item-enter flex min-h-[76px] flex-col items-center justify-center gap-2 border p-2 font-mono ${active?"border-cyan-300 bg-cyan-300/10":"border-slate-700/70 bg-slate-950/70"} ${unlocked?"":"opacity-45"}`}><span className="h-2 w-16 rounded-full" style={{background:`linear-gradient(90deg,${trail.colors.join(",")})`,boxShadow:`0 0 14px ${trail.glow}`}}/><strong className="text-[9px] text-slate-200">{trail.name}</strong><span className="text-[7px] text-slate-500">{active?"ÉQUIPÉ":unlocked?"DISPONIBLE":"VERROUILLÉ"}</span></button>})}</div></section>}
      {activeTab==="missions"&&<section className="mt-8 w-full text-left">
        <div className="mb-3 flex items-end justify-between"><div><h3 className="font-display text-xl font-bold tracking-[0.15em] text-slate-100">MISSIONS QUOTIDIENNES <span className="text-cyan-300">//</span></h3><p className="font-mono text-[9px] text-slate-500">3 contrats renouvelés toutes les 24 heures.</p></div><div className="text-right"><span className="block font-mono text-[8px] text-slate-500">RENOUVELLEMENT</span><b className="font-mono text-xs text-amber-300">{countdown}</b></div></div>
        <div className="grid gap-2 md:grid-cols-3">{activeQuests.map((q,index)=>{const value=profile.quest.progress[q.id],complete=questComplete(profile,q.id),claimed=profile.quest.claimed.includes(q.id);return <div key={q.id} className="cyber-panel menu-card shop-item-enter p-3" style={{animationDelay:`${index*85}ms`}}><div className="flex items-center justify-between"><strong className="font-mono text-[10px] tracking-wider text-slate-200">{q.title}</strong><Diamond className="h-3.5 w-3.5 text-amber-300"/></div><p className="mt-1 min-h-8 font-mono text-[9px] text-slate-500">{q.description}</p><div className="mt-2 h-1.5 bg-slate-800"><div className="h-full bg-cyan-300" style={{width:`${Math.min(100,value/q.target*100)}%`}}/></div><div className="mt-2 flex items-center justify-between"><span className="font-mono text-[8px] text-slate-400">{Math.min(value,q.target)}/{q.target} · +{q.reward} ◆</span><button disabled={!complete||claimed} onClick={()=>onClaimQuest(q.id)} className="border border-cyan-400/40 px-2 py-1 font-mono text-[8px] text-cyan-200 disabled:opacity-30">{claimed?"RÉCUPÉRÉ":complete?"RÉCUPÉRER":"EN COURS"}</button></div></div>})}</div>
      </section>}
            {activeTab==="achievements"&&<section className="menu-section mt-8 mb-8 w-full text-left">
        <div className="mb-3 flex items-end justify-between"><div><h3 className="font-display text-xl font-bold tracking-[0.15em] text-slate-100">SUCCÈS <span className="text-cyan-300">//</span></h3><p className="font-mono text-[9px] text-slate-500">Défis permanents, récompensés par des skins rares.</p></div><span className="font-mono text-[10px] text-amber-300">{profile.unlockedAchievements.length}/{ACHIEVEMENTS.length}</span></div>
        <div className="grid gap-2 sm:grid-cols-2">{ACHIEVEMENTS.map((a,index)=>{const unlocked=profile.unlockedAchievements.includes(a.id);return <div key={a.id} className="menu-card shop-item-enter flex items-center gap-3 border border-slate-700/60 bg-slate-950/60 p-3" style={{animationDelay:`${index*35}ms`}}><Award className={`h-5 w-5 shrink-0 ${unlocked?"text-amber-300":"text-slate-600"}`}/><div className="min-w-0 flex-1"><strong className="block font-mono text-[9px] text-slate-200">{a.title}</strong><span className="block font-mono text-[8px] text-slate-500">{a.description}</span></div><span className="font-mono text-[7px] text-cyan-300">{unlocked?"OBTENU":`SKIN ${a.skin.toUpperCase()}`}</span></div>})}</div>
      </section>}
    </div>
  </div>;
}
export function PauseScreen({onResume,onQuit}:{onResume:()=>void;onQuit:()=>void}){return <div className="overlay-in absolute inset-0 z-30 flex items-center justify-center bg-[#05070d]/68 backdrop-blur-[5px]"><div className="cyber-panel flex w-[86vw] max-w-sm flex-col items-center px-8 py-9 text-center"><Timer className="pulse-glow mb-4 h-6 w-6 text-cyan-300"/><h2 className="font-display text-2xl font-bold tracking-[0.12em] text-slate-100 uppercase">Exécution suspendue</h2><p className="mt-2 font-mono text-[10px] tracking-[0.2em] text-slate-500">THREAD.ÉTAT = VEILLE</p><button onClick={onResume} className="cyber-btn cyber-btn-primary mt-7 w-full px-6 py-3.5 text-xs font-bold tracking-[0.28em]"><span className="inline-flex items-center gap-2.5"><Play className="h-4 w-4 fill-current"/>REPRENDRE</span></button><button onClick={onQuit} className="cyber-btn cyber-btn-ghost mt-3 w-full px-6 py-3 text-xs font-bold tracking-[0.28em]"><span className="inline-flex items-center gap-2.5"><Home className="h-4 w-4"/>MENU PRINCIPAL</span></button><p className="mt-5 font-mono text-[9px] tracking-[0.2em] text-slate-600">ÉCHAP / P — REPRISE RAPIDE</p></div></div>}
function StatCell({label,value,accent}:{label:string;value:string;accent?:boolean}){return <div className="flex flex-col items-center gap-0.5 border border-slate-400/10 bg-slate-900/40 px-1 py-2.5"><span className={`font-display text-lg leading-none font-bold sm:text-xl ${accent?"neon-text-cyan text-cyan-300":"text-slate-200"}`}>{value}</span><span className="font-mono text-[8px] tracking-[0.18em] text-slate-500 uppercase">{label}</span></div>}
export function GameOverScreen({stats,onRestart,onQuit}:{stats:GameStats;onRestart:()=>void;onQuit:()=>void}){return <div className="overlay-in absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0d0509]/85 px-3 py-6 backdrop-blur-[6px]"><div className="flex w-[90vw] max-w-md flex-col items-center text-center"><div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.4em] text-rose-400/80"><TriangleAlert className="h-3.5 w-3.5"/><span>INTEGRITÉ 0%</span></div><h2 className="glitch neon-text-pink mt-3 font-display text-5xl font-bold tracking-[0.06em] text-rose-400 uppercase sm:text-6xl" data-text="SIGNAL PERDU">SIGNAL PERDU</h2>{stats.newBest&&<div className="mt-4 border border-amber-300/40 bg-amber-300/10 px-4 py-1.5 font-mono text-[10px] font-bold tracking-[0.3em] text-amber-300">◆ NOUVEAU RECORD ◆</div>}<div className="mt-5"><div className="font-mono text-[9px] tracking-[0.4em] text-slate-500">SCORE FINAL</div><div className="neon-text-cyan font-display text-7xl leading-none font-bold text-cyan-300 sm:text-8xl">{stats.score}</div></div><div className="cyber-panel mt-5 grid w-full grid-cols-4 gap-1.5 p-3"><StatCell label="Record" value={String(stats.best)}/><StatCell label="Éclats" value={String(stats.shards)}/><StatCell label="Temps" value={`${stats.time.toFixed(1)}s`}/><StatCell label="V.max" value={String(stats.maxSpeed)}/></div><div className="mt-4 flex flex-col items-center gap-2"><div className="flex items-center gap-2 font-mono text-[11px] text-cyan-200"><Zap className="h-4 w-4"/>+{stats.xpEarned} XP GAGNÉS</div><div className="flex items-center gap-2 font-mono text-[13px] font-bold text-amber-300"><Diamond className="h-4 w-4"/>+{stats.creditsEarned} CRÉDITS GAGNÉS</div></div><div className="mt-7 flex w-full flex-col gap-3 sm:flex-row"><button onClick={onRestart} className="cyber-btn cyber-btn-primary flex-1 px-6 py-3.5 text-xs font-bold tracking-[0.26em]"><span className="inline-flex items-center gap-2.5"><RotateCcw className="h-4 w-4"/>RÉINITIALISER</span></button><button onClick={onQuit} className="cyber-btn cyber-btn-ghost px-6 py-3 text-xs font-bold tracking-[0.26em]"><span className="inline-flex items-center gap-2.5"><Home className="h-4 w-4"/>MENU</span></button></div><p className="mt-5 font-mono text-[9px] tracking-[0.2em] text-slate-600">ENTRÉE ↵ — RELANCE RAPIDE</p></div></div>}
