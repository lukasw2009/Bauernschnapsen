'use strict';
(function(){
const KEY='schnapsen_tracker_v3', V2='bauernschnapsen_tracker_v2', V1='bauernschnapsen_tracker_v1';
const $=id=>document.getElementById(id), $$=(sel,root=document)=>[...root.querySelectorAll(sel)];
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'_'+Math.random().toString(36).slice(2);
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const nowIso=()=>new Date().toISOString();

function preset4(){
 const mods=[
  {id:'half',name:'Halbiert',operation:'multiply',value:.5,rounding:'ceil'},
  {id:'fleck',name:'Gefleckt',operation:'multiply',value:2,rounding:'none'},
  {id:'double',name:'Doppelfleck',operation:'multiply',value:4,rounding:'none'}
 ];
 const all=mods.map(m=>m.id);
 return{id:uid(),name:'Bauernschnapsen 4er',players:4,teamSize:2,scoreMode:'down',limit:24,bommerl:2,normalPoints:[1,2,3],modifiers:mods,announcements:[
  {name:'Schnapser',points:6,allowedModifierIds:[...all]},
  {name:'Bettler',points:5,allowedModifierIds:[...all]},
  {name:'Bauernschnapser',points:12,allowedModifierIds:[...all]},
  {name:'Land',points:9,allowedModifierIds:[...all]},
  {name:'Jodler',points:12,allowedModifierIds:[...all]},
  {name:'Kontra-Schnapser',points:12,allowedModifierIds:[]},
  {name:'Kontra-Bauernschnapser',points:24,allowedModifierIds:[]}
 ]};
}
function preset2(){return{id:uid(),name:'Schnapsen 2er · 7',players:2,teamSize:1,scoreMode:'down',limit:7,bommerl:0,normalPoints:[1,2,3],modifiers:[],announcements:[]}}
function preset3(){
 const mods=[{id:'half',name:'Halbiert',operation:'multiply',value:.5,rounding:'ceil'},{id:'fleck',name:'Gefleckt',operation:'multiply',value:2,rounding:'none'},{id:'double',name:'Doppelfleck',operation:'multiply',value:4,rounding:'none'}];
 const all=mods.map(m=>m.id);
 return{id:uid(),name:'Schnapsen 3er · jeder für sich',players:3,teamSize:1,scoreMode:'down',limit:24,bommerl:0,normalPoints:[1,2,3],modifiers:mods,announcements:[
  {name:'Schnapser',points:6,allowedModifierIds:[...all]},{name:'Bettler',points:5,allowedModifierIds:[...all]},{name:'Bauernschnapser',points:12,allowedModifierIds:[...all]},{name:'Land',points:9,allowedModifierIds:[...all]},{name:'Jodler',points:12,allowedModifierIds:[...all]},{name:'Kontra-Schnapser',points:12,allowedModifierIds:[]},{name:'Kontra-Bauernschnapser',points:24,allowedModifierIds:[]}
 ]};
}
function uiDefaults(){return{page:'game',more:'players',statsTab:'overview',rulesTab:'profile',historyFilters:false,statsFilters:false,historyProfile:'all',historyPlayer:'all',historyType:'all',historySort:'new',historyView:'games',historyCurrent:false,statsProfile:'all',statsPeriod:'all',statsSort:'games',statsScope:'all'}}
function normalizeUi(ui){
 const d=Object.assign(uiDefaults(),ui||{});
 if(d.page==='round')d.page='game';
 if(!['game','score','history','stats','more'].includes(d.page))d.page='game';
 if(!['players','rules','data'].includes(d.more))d.more='players';
 if(!['overview','players','teams','types'].includes(d.statsTab))d.statsTab='overview';
 if(!['profile','general','modifiers','announcements'].includes(d.rulesTab))d.rulesTab='profile';
 if(!['new','old'].includes(d.historySort))d.historySort='new';
 if(!['games','rounds'].includes(d.historyView))d.historyView='games';
 if(!['all','today','7','30'].includes(String(d.statsPeriod)))d.statsPeriod='all';
 if(!['games','wins','rate','points'].includes(d.statsSort))d.statsSort='games';
 if(!['all','current'].includes(d.statsScope))d.statsScope='all';
 d.historyFilters=!!d.historyFilters;d.statsFilters=!!d.statsFilters;d.historyCurrent=!!d.historyCurrent;
 d.historyProfile=String(d.historyProfile||'all');d.historyPlayer=String(d.historyPlayer||'all');d.historyType=String(d.historyType||'all');d.statsProfile=String(d.statsProfile||'all');
 return d;
}
function fresh(){const profiles=[preset4(),preset2(),preset3()];return{schema:13,players:[],active:[],team1:[],rounds:[],dealerRule:'off',playerOffsets:[],statisticAdjustments:{added:[],overrides:[],excludedRoundIds:[]},series:[],endedSessions:[],pausedGames:[],profiles,activeProfileId:profiles[0].id,board:null,sessionId:uid(),started:false,startDealerId:null,ui:uiDefaults()}}

function migrateProfile(p){
 if(!p||typeof p!=='object')return preset4();
 p.id=String(p.id||uid());p.name=String(p.name||'Regelprofil');
 p.players=Math.max(2,Math.min(4,Number(p.players)||4));
 p.teamSize=Math.max(1,Math.min(p.players-1,Number(p.teamSize)||1));
 const legacyThree=p.players===3&&p.teamSize===1&&p.name==='3 Spieler · 1 gegen 2';if(legacyThree){p.name='Schnapsen 3er · jeder für sich';p.bommerl=0;}
 p.scoreMode=p.scoreMode==='up'?'up':'down';
 p.limit=Math.max(1,Number(p.limit)||24);p.bommerl=Math.max(0,Number(p.bommerl)||0);
 p.normalPoints=Array.isArray(p.normalPoints)?[...new Set(p.normalPoints.map(Number).filter(n=>Number.isFinite(n)&&n>0))]:[1,2,3];if(!p.normalPoints.length)p.normalPoints=[1];
 if(!Array.isArray(p.modifiers)){
  const mods=[];
  if(p.mods?.half)mods.push({id:'half',name:'Halbiert',operation:'multiply',value:.5,rounding:p.mods.halfRound||'ceil'});
  if(p.mods?.fleck)mods.push({id:'fleck',name:'Gefleckt',operation:'multiply',value:Number(p.mods.fleckFactor)||2,rounding:'none'});
  if(p.mods?.double)mods.push({id:'double',name:'Doppelfleck',operation:'multiply',value:Number(p.mods.doubleFactor)||4,rounding:'none'});
  p.modifiers=mods;
 }
 const seen=new Set();
 p.modifiers=p.modifiers.map((m,i)=>{
  let id=String(m?.id||'m_'+uid()).replace(/\s/g,'_');while(seen.has(id))id+='_'+i;seen.add(id);
  return{id,name:String(m?.name||`Wertung ${i+1}`),operation:m?.operation==='add'?'add':'multiply',value:Number.isFinite(Number(m?.value))?Number(m.value):1,rounding:['none','ceil','floor','round'].includes(m?.rounding)?m.rounding:'none'}
 });
 p.announcements=Array.isArray(p.announcements)?p.announcements:[];
 p.announcements=p.announcements.map(a=>{
  let allowed=Array.isArray(a.allowedModifierIds)?a.allowedModifierIds.map(String):((a.fixed===true)?[]:p.modifiers.map(m=>m.id));
  allowed=allowed.filter(id=>p.modifiers.some(m=>m.id===id));
  return{name:String(a.name||'Ansage'),points:Math.max(0,Number(a.points)||0),allowedModifierIds:[...new Set(allowed)]};
 }).filter(a=>a.name.trim());
 if(legacyThree){if(!p.announcements.some(a=>a.name==='Kontra-Schnapser'))p.announcements.push({name:'Kontra-Schnapser',points:12,allowedModifierIds:[]});if(!p.announcements.some(a=>a.name==='Kontra-Bauernschnapser'))p.announcements.push({name:'Kontra-Bauernschnapser',points:24,allowedModifierIds:[]})}
 return p;
}
function normalizeData(d){
 if(!d||typeof d!=='object')d=fresh();
 if(!Array.isArray(d.profiles)||!d.profiles.length)d.profiles=[preset4(),preset2(),preset3()];
 // Einmalig ergänzen. Bestehende Profile und pausierte Partien behalten ihre IDs.
 if(!d.talonInstalled){
  if(!d.profiles.some(p=>p?.talon))d.profiles.splice(1,0,Talon.preset(uid()));
  d.talonInstalled=true;
 }
 const profileIds=new Set();d.profiles=d.profiles.map(migrateProfile).map(p=>{if(profileIds.has(p.id))p.id=uid();profileIds.add(p.id);return p});
 d.activeProfileId=String(d.activeProfileId||'');if(!d.profiles.some(p=>p.id===d.activeProfileId))d.activeProfileId=d.profiles[0].id;
 const playerIds=new Set();d.players=(Array.isArray(d.players)?d.players:[]).map(p=>{let id=String(p?.id||uid());if(playerIds.has(id))id=uid();playerIds.add(id);return{id,name:String(p?.name||'Spieler'),archived:!!p?.archived}});
 d.active=Array.isArray(d.active)?[...new Set(d.active.map(String))].filter(id=>d.players.some(p=>p.id===id)):[];
 d.team1=Array.isArray(d.team1)?[...new Set(d.team1.map(String))].filter(id=>d.active.includes(id)):[];
 d.rounds=Array.isArray(d.rounds)?d.rounds:[];d.series=Array.isArray(d.series)?d.series:[];d.endedSessions=Array.isArray(d.endedSessions)?d.endedSessions:[];d.pausedGames=Array.isArray(d.pausedGames)?d.pausedGames:[];
 d.dealerRule=['always','never'].includes(d.dealerRule)?d.dealerRule:'off';
 d.playerOffsets=PlayerTotals.normalize(d.playerOffsets,d.players);
 d.statisticAdjustments=window.StatRecords.normalize(d.statisticAdjustments);
 d.sessionId=String(d.sessionId||uid());d.started=!!d.started;d.startDealerId=d.startDealerId?String(d.startDealerId):null;
 d.ui=normalizeUi(d.ui);d.schema=13;
 const p=d.profiles.find(x=>x.id===d.activeProfileId)||d.profiles[0];
 if(!d.started){d.active=d.active.filter(id=>!d.players.find(pl=>pl.id===id)?.archived);d.team1=d.team1.filter(id=>d.active.includes(id));}
 // Ältere Zweier-Aufstellungen können noch auf die manuelle Seitenwahl warten.
 if(!d.started&&p.players===2&&d.active.length===2&&!d.team1.length)d.team1=[d.active[0]];
 const three=threePlayerMode(p),validSetup=three?d.active.length===3:(d.active.length===p.players&&d.team1.length===p.teamSize&&d.active.filter(id=>!d.team1.includes(id)).length===p.players-p.teamSize);
 if(three)d.team1=[];
 if(d.started&&!validSetup)d.started=false;
 const initial=p.scoreMode==='down'?p.limit:0,slots=three?3:2;
 if(!d.board||!Array.isArray(d.board.points)||d.board.points.length!==slots)d.board={points:Array(slots).fill(initial),bommerl:Array(slots).fill(0),over:false,dealerId:d.startDealerId||d.active[0]||null};
 d.board.points=d.board.points.map(n=>Number.isFinite(Number(n))?Number(n):initial);
 d.board.bommerl=Array.isArray(d.board.bommerl)&&d.board.bommerl.length===slots?d.board.bommerl.map(n=>Math.max(0,Number(n)||0)):Array(slots).fill(0);d.board.over=!!d.board.over;
 if(!d.board.dealerId||!d.active.includes(String(d.board.dealerId)))d.board.dealerId=d.startDealerId&&d.active.includes(d.startDealerId)?d.startDealerId:(d.active[0]||null);
 if(!d.startDealerId||!d.active.includes(d.startDealerId))d.startDealerId=d.active[0]||null;
 d.rounds.forEach(r=>{r.team1=Array.isArray(r.team1)?r.team1.map(String):[];r.team2=Array.isArray(r.team2)?r.team2.map(String):[];r.winner=Number(r.winner)||0;r.points=Number(r.points)||0;r.correction=!!r.correction||r.type==='Korrektur';if(r.correctionSide)r.correctionSide=Number(r.correctionSide)||0;if(r.correctionDelta)r.correctionDelta=Number(r.correctionDelta)||0;if(r.dealerId)r.dealerId=String(r.dealerId);if(r.profileId)r.profileId=String(r.profileId);if(r.sessionId)r.sessionId=String(r.sessionId);const oldDeclarer=r.declarerId;const participants=[...r.team1,...r.team2,...(Array.isArray(r.players)?r.players.map(String):[])];r.declarerId=!r.correction&&r.declarerId&&participants.includes(String(r.declarerId))?String(r.declarerId):null;r.fleckerId=!r.correction&&r.fleckerId&&participants.includes(String(r.fleckerId))?String(r.fleckerId):null;r.doubleFleckerId=!r.correction&&isDoubleFleckValue(r.modifierId,r.modifier)&&r.doubleFleckerId&&participants.includes(String(r.doubleFleckerId))&&String(r.doubleFleckerId)!==r.fleckerId?String(r.doubleFleckerId):null;r.resultPlayerId=r.resultPlayerId&&participants.includes(String(r.resultPlayerId))?String(r.resultPlayerId):(r.threePlayer&&isPlainRoundRecord(r)&&oldDeclarer&&participants.includes(String(oldDeclarer))?String(oldDeclarer):null);if(isPlainRoundRecord(r)){r.declarerId=null;r.declarationApplicable=false}if(Number(r.roleModelVersion)>=2){if(r.fleckerId===r.declarerId)r.fleckerId=null;if(r.doubleFleckerId===r.declarerId||r.doubleFleckerId===r.fleckerId)r.doubleFleckerId=null}r.halverId=!r.correction&&isHalfValue(r.modifierId,r.modifier)&&r.halverId&&participants.includes(String(r.halverId))?String(r.halverId):null});
 d.series.forEach(s=>{s.team1=Array.isArray(s.team1)?s.team1.map(String):[];s.team2=Array.isArray(s.team2)?s.team2.map(String):[];s.winner=Number(s.winner)||0;s.players=Array.isArray(s.players)?s.players.map(String):[];s.winnerPlayerIds=Array.isArray(s.winnerPlayerIds)?s.winnerPlayerIds.map(String):[];if(s.winnerPlayerId)s.winnerPlayerId=String(s.winnerPlayerId);if(s.profileId)s.profileId=String(s.profileId);if(s.sessionId)s.sessionId=String(s.sessionId)});
 d.endedSessions.forEach(s=>{s.team1=Array.isArray(s.team1)?s.team1.map(String):[];s.team2=Array.isArray(s.team2)?s.team2.map(String):[];if(s.profileId)s.profileId=String(s.profileId);if(s.sessionId)s.sessionId=String(s.sessionId)});
 const validSessions=new Set(d.rounds.map(r=>String(r.sessionId||r.id||'')).filter(Boolean));
 const dedupeSessions=(rows=[])=>{const seen=new Set();return rows.filter(x=>{const sid=String(x?.sessionId||x?.id||'');if(!sid||!validSessions.has(sid)||seen.has(sid))return false;seen.add(sid);return true})};
 d.series=dedupeSessions(d.series);const wonSessions=new Set(d.series.map(s=>String(s.sessionId||s.id)));
 d.endedSessions=dedupeSessions(d.endedSessions).filter(s=>!wonSessions.has(String(s.sessionId||s.id)));
 const closedSessions=new Set([...d.series,...d.endedSessions].map(s=>String(s.sessionId||s.id)));
 const pausedSeen=new Set();d.pausedGames=d.pausedGames.map(g=>{
  const profileId=String(g?.activeProfileId||g?.profileId||d.activeProfileId),p=d.profiles.find(x=>x.id===profileId),initial=p?.scoreMode==='down'?p.limit:0;
  const active=Array.isArray(g?.active)?[...new Set(g.active.map(String))].filter(id=>d.players.some(pl=>pl.id===id)):[];
  const three=threePlayerMode(p),team1=three?[]:(Array.isArray(g?.team1)?[...new Set(g.team1.map(String))].filter(id=>active.includes(id)):[]);
  const startDealerId=g?.startDealerId&&active.includes(String(g.startDealerId))?String(g.startDealerId):(active[0]||null),slots=three?3:2;
  const board=g?.board&&typeof g.board==='object'?clone(g.board):{points:Array(slots).fill(initial),bommerl:Array(slots).fill(0),over:false,dealerId:startDealerId};
  board.points=Array.isArray(board.points)&&board.points.length===slots?board.points.map(n=>Number.isFinite(Number(n))?Number(n):initial):Array(slots).fill(initial);
  board.bommerl=Array.isArray(board.bommerl)&&board.bommerl.length===slots?board.bommerl.map(n=>Math.max(0,Number(n)||0)):Array(slots).fill(0);board.over=false;
  board.dealerId=board.dealerId&&active.includes(String(board.dealerId))?String(board.dealerId):startDealerId;
  return{id:String(g?.id||uid()),sessionId:String(g?.sessionId||g?.id||uid()),pausedAt:String(g?.pausedAt||g?.at||nowIso()),activeProfileId:profileId,profileId,profileName:String(g?.profileName||p?.name||'Regelprofil'),active,team1,startDealerId,board,selectedGame:String(g?.selectedGame||'__normal'),selectedModifier:String(g?.selectedModifier||'base'),selectedNormal:Number.isFinite(Number(g?.selectedNormal))?Number(g.selectedNormal):1,selectedDeclarer:g?.selectedDeclarer&&active.includes(String(g.selectedDeclarer))?String(g.selectedDeclarer):null,selectedFlecker:g?.selectedFlecker&&active.includes(String(g.selectedFlecker))?String(g.selectedFlecker):null,selectedDoubleFlecker:g?.selectedDoubleFlecker&&active.includes(String(g.selectedDoubleFlecker))&&String(g.selectedDoubleFlecker)!==String(g.selectedFlecker||'')?String(g.selectedDoubleFlecker):null,selectedHalver:g?.selectedHalver&&active.includes(String(g.selectedHalver))?String(g.selectedHalver):null,selectedResultPlayer:g?.selectedResultPlayer&&active.includes(String(g.selectedResultPlayer))?String(g.selectedResultPlayer):null}
 }).filter(g=>{const p=d.profiles.find(x=>x.id===g.activeProfileId),sid=String(g.sessionId);if(!p||!sid||closedSessions.has(sid)||pausedSeen.has(sid))return false;pausedSeen.add(sid);return threePlayerMode(p)?g.active.length===3:(g.active.length===p.players&&g.team1.length===p.teamSize&&g.active.filter(id=>!g.team1.includes(id)).length===p.players-p.teamSize)});
 if(d.started)d.pausedGames=d.pausedGames.filter(g=>String(g.sessionId)!==String(d.sessionId));
 if(d.started&&d.board.over&&d.series.some(s=>String(s.sessionId)===String(d.sessionId))){d.started=false;if(['game','score'].includes(d.ui.page))d.ui.page='history'}
 if(d.roundDraft&&d.started&&String(d.roundDraft.sessionId)===d.sessionId){const draft=d.roundDraft;d.roundDraft={sessionId:d.sessionId,selectedGame:String(draft.selectedGame||'__normal'),selectedModifier:String(draft.selectedModifier||'base'),selectedNormal:Number(draft.selectedNormal)||1,selectedDeclarer:d.active.includes(draft.selectedDeclarer)?draft.selectedDeclarer:null,selectedFlecker:d.active.includes(draft.selectedFlecker)?draft.selectedFlecker:null,selectedDoubleFlecker:d.active.includes(draft.selectedDoubleFlecker)&&draft.selectedDoubleFlecker!==draft.selectedFlecker?draft.selectedDoubleFlecker:null,selectedHalver:d.active.includes(draft.selectedHalver)?draft.selectedHalver:null,selectedResultPlayer:d.active.includes(draft.selectedResultPlayer)?draft.selectedResultPlayer:null}}else d.roundDraft=null;
 if(d.ui.historyPlayer!=='all'&&!d.players.some(p=>p.id===d.ui.historyPlayer))d.ui.historyPlayer='all';
 return d;
}
function load(){
 try{const x=JSON.parse(localStorage.getItem(KEY));if(x)return normalizeData(x)}catch{}
 const n=fresh();
 try{const v2=JSON.parse(localStorage.getItem(V2));if(v2){Object.assign(n,{players:v2.players||[],active:v2.active||[],team1:v2.team1||[],rounds:v2.rounds||[],series:v2.series||[]});return normalizeData(n)}}catch{}
 try{const v1=JSON.parse(localStorage.getItem(V1));if(v1?.players){n.players=v1.players;return normalizeData(n)}}catch{}
 return normalizeData(n);
}
let data=load();
const savedRoundDraft=data.roundDraft&&data.roundDraft.sessionId===data.sessionId&&data.started?data.roundDraft:{};
let selectedNormal=Number(savedRoundDraft.selectedNormal)||1, selectedModifier=String(savedRoundDraft.selectedModifier||'base'), selectedGame=String(savedRoundDraft.selectedGame||'__normal'), selectedDeclarer=savedRoundDraft.selectedDeclarer||savedRoundDraft.selectedResultPlayer||null, selectedFlecker=savedRoundDraft.selectedFlecker||null, selectedDoubleFlecker=savedRoundDraft.selectedDoubleFlecker||null, selectedHalver=savedRoundDraft.selectedHalver||null, submitLockedUntil=0;
let roundInputRevision=0,lastSubmitRevision=-1,roundSaveFailed=false;
let ruleDraft=null, ruleDirty=false;
let saveWarningShown=false;
function save(){
 try{const serialized=JSON.stringify(data);localStorage.setItem(KEY,serialized);if(localStorage.getItem(KEY)!==serialized)throw Error('Speichern konnte nicht bestätigt werden');return true}
 catch{if(!saveWarningShown){saveWarningShown=true;alert('Speichern fehlgeschlagen. Dein Browser blockiert lokalen Speicher oder der Speicher ist voll.')}return false}
}
const removeSaved=()=>{try{localStorage.removeItem(KEY)}catch{}};
save();

function player(id){return data.players.find(p=>p.id===id)}
function pname(id){return player(id)?.name||'Unbekannt'}
function profile(){return data.profiles.find(p=>p.id===data.activeProfileId)||data.profiles[0]}
function threePlayerMode(p=profile()){return Number(p?.players)===3&&Number(p?.teamSize)===1}
function side2(){return data.active.filter(id=>!data.team1.includes(id))}
function ready(){const p=profile();if(threePlayerMode(p))return data.active.length===3;return data.active.length===p.players&&data.team1.length===p.teamSize&&side2().length===p.players-p.teamSize}
function initialScore(p=profile()){return p.scoreMode==='down'?p.limit:0}
function blankBoard(dealerId=null){const slots=threePlayerMode()?3:2;return{points:Array(slots).fill(initialScore()),bommerl:Array(slots).fill(0),over:false,dealerId:dealerId&&data.active.includes(dealerId)?dealerId:(data.startDealerId&&data.active.includes(data.startDealerId)?data.startDealerId:(data.active[0]||null))}}
function scorePair(board){return board&&Array.isArray(board.points)?board.points.map(fmt).join(' : '):'—'}
function fmt(n){return Number.isInteger(Number(n))?String(Number(n)):String(Math.round(Number(n)*100)/100)}
function teamSnapshot(){return{team1:[...data.team1],team2:[...side2()]}}
function nextDealer(id){if(!data.active.length)return null;const i=data.active.indexOf(id);return data.active[(i<0?0:i+1)%data.active.length]}
function currentDealer(){return data.board?.dealerId&&data.active.includes(data.board.dealerId)?data.board.dealerId:(data.startDealerId||data.active[0]||null)}
function isCorrection(r){return !!r?.correction||r?.type==='Korrektur'}
function roundPoints(r){return window.AnnouncementStats.roundPoints(r)}
function playerRoundPoints(r,id){return window.AnnouncementStats.playerPoints(r,id)}
function roundPointsText(r){const actual=roundPoints(r),nominal=Number(r.points)||0;return `${fmt(actual)} ${actual===1?"Punkt":"Punkte"}${Math.abs(actual-nominal)>0.000001?` (Regelwert ${fmt(nominal)})`:''}`}
function individualScoreText(r){if(!r.threePlayer||r.winner!==2)return '';const ids=r.team2||[],values=ids.map(id=>playerRoundPoints(r,id));return new Set(values).size>1?ids.map((id,i)=>`${pname(id)}: ${fmt(values[i])} Punkte`).join(' · '):''}
function correctionLabel(n){const v=Number(n)||0;return(v>0?'+':'')+fmt(v)}
function clampScore(n,p=profile()){return Math.max(0,Math.min(Number(p.limit)||999,Number(n)||0))}
function bombText(n){const max=profile().bommerl;if(!max)return'ohne Bommerl';return'Bommerl: '+Array.from({length:max},(_,i)=>i<n?'●':'○').join(' ')}
function roundFlow(r){const before=scorePair(r.beforeBoard),reached=scorePair(r.reachedBoard||r.afterBoard),after=scorePair(r.afterBoard);return r.bommerlTo&&!r.seriesWinner&&after!==reached?`${before} → ${reached} → ${after}`:`${before} → ${reached}`}
function correctionText(r,n1,n2){if(!isCorrection(r))return'';if(r.threePlayer&&r.correctionPlayerId)return`${pname(r.correctionPlayerId)}: ${correctionLabel(r.correctionDelta)}`;const side=Number(r.correctionSide)===2?2:1,name=side===1?n1:n2;return`${name}: ${correctionLabel(r.correctionDelta)}`}
function bommerlCount(r){return r?.bommerlTo?Math.max(1,Number(r.bommerlCount)||1):0}
function bommerlEventText(r,n1,n2){const count=bommerlCount(r);if(!count)return'';return`${count>1?'Doppel-Bommerl':'Bommerl'} für ${r.bommerlTo===1?n1:n2}`}
function roundStatusForSession(id){const s=data.series.find(x=>x.sessionId===id);if(s)return s.threePlayer?{type:'win3',winnerPlayerIds:s.winnerPlayerIds||[],label:'Gewonnen'}:{type:'win',winner:s.winner,label:'Gewonnen'};const e=data.endedSessions.find(x=>x.sessionId===id);if(e)return{type:'manual',label:'Manuell beendet'};if(data.started&&data.sessionId===id)return{type:'active',label:'Aktives Spiel'};const p=(data.pausedGames||[]).find(x=>String(x.sessionId)===String(id));if(p)return{type:'paused',pausedId:p.id,label:'Pausiert'};return{type:'open',label:'Nicht beendet'}}
function latestRoundCanResume(sessionId=data.sessionId){
 if(data.started||sessionId!==data.sessionId||!data.board.over||!ready())return false;
 const r=latestInGame();
 if(!r||r.profileId!==profile().id||!(r.seriesWinner||r.seriesWinnerIds?.length))return false;
 const same=(a,b)=>a?.length===b.length&&a.every((id,i)=>id===b[i]);
 return r.threePlayer?same(r.players,data.active):same(r.team1,data.team1)&&same(r.team2,side2());
}
function pausedRounds(game){return data.rounds.filter(r=>String(r.sessionId)===String(game.sessionId)&&!isCorrection(r)).length}
function pausedTeams(game){const p=data.profiles.find(x=>x.id===game.activeProfileId);if(threePlayerMode(p))return{t1:(game.active||[]).map(pname).join(' · ')||'3 Spieler',t2:''};const t1=(game.team1||[]).map(pname).join(' + ')||'Seite 1',t2=(game.active||[]).filter(id=>!(game.team1||[]).includes(id)).map(pname).join(' + ')||'Seite 2';return{t1,t2}}
function pausedSnapshot(){
 const p=profile();return{id:uid(),sessionId:data.sessionId,pausedAt:nowIso(),activeProfileId:data.activeProfileId,profileId:p.id,profileName:p.name,active:[...data.active],team1:[...data.team1],startDealerId:data.startDealerId,board:clone(data.board||blankBoard(data.startDealerId)),selectedGame,selectedModifier,selectedNormal,selectedDeclarer:isPlainSelection()?null:selectedDeclarer,selectedResultPlayer:isPlainSelection()&&threePlayerMode()?selectedDeclarer:null,selectedFlecker,selectedDoubleFlecker,selectedHalver}
}
function savePausedCurrent(){
 const snap=pausedSnapshot();data.pausedGames=(data.pausedGames||[]).filter(g=>String(g.sessionId)!==String(snap.sessionId));data.pausedGames.unshift(snap);return snap;
}
function pauseGame(){
 if(!data.started)return false;
 const previous=clone(data);
 savePausedCurrent();data.started=false;data.ui.page='game';
 if(!save()){data=previous;return false}
 closeGameMenu();renderAll();toast('Partie pausiert');window.scrollTo({top:0,behavior:'smooth'});return true;
}
function resumePausedGame(id){
 const game=(data.pausedGames||[]).find(g=>String(g.id)===String(id));if(!game)return;
 const p=data.profiles.find(x=>x.id===game.activeProfileId);if(!p)return alert('Das Regelprofil dieser pausierten Partie fehlt.');
 const active=(game.active||[]).filter(pid=>data.players.some(pl=>pl.id===pid)),team1=(game.team1||[]).filter(pid=>active.includes(pid));
 if(threePlayerMode(p)?active.length!==3:(active.length!==p.players||team1.length!==p.teamSize))return alert('Diese pausierte Partie kann nicht fortgesetzt werden, weil Spieler oder Regeln nicht mehr passen.');
 if(data.started&&!confirm('Aktuelle Partie pausieren und diese Partie fortsetzen?'))return;
 const previous=clone(data);
 if(data.started)savePausedCurrent();
 data.activeProfileId=game.activeProfileId;data.active=[...active];data.team1=[...team1];data.startDealerId=game.startDealerId&&active.includes(game.startDealerId)?game.startDealerId:active[0];data.sessionId=game.sessionId;data.board=clone(game.board);data.board.over=false;data.started=true;selectedGame=game.selectedGame||'__normal';selectedModifier=game.selectedModifier||'base';selectedNormal=Number.isFinite(Number(game.selectedNormal))?Number(game.selectedNormal):(p.normalPoints[0]||1);selectedDeclarer=active.includes(game.selectedDeclarer||game.selectedResultPlayer)?(game.selectedDeclarer||game.selectedResultPlayer):null;selectedFlecker=game.selectedFlecker&&active.includes(game.selectedFlecker)?game.selectedFlecker:null;selectedDoubleFlecker=game.selectedDoubleFlecker&&active.includes(game.selectedDoubleFlecker)&&game.selectedDoubleFlecker!==selectedFlecker?game.selectedDoubleFlecker:null;selectedHalver=active.includes(game.selectedHalver)?game.selectedHalver:null;data.pausedGames=data.pausedGames.filter(g=>String(g.id)!==String(game.id));
 const seat=Highlights.dealerIndex(active.map(pname),data.dealerRule,active.indexOf(data.board.dealerId));
 data.board.dealerId=active[seat];
 data.ui.page='game';
 if(!saveRoundDraft()){
  data=previous;
  const draft=data.roundDraft||{};
  selectedGame=draft.selectedGame||'__normal';selectedModifier=draft.selectedModifier||'base';
  selectedNormal=draft.selectedNormal||profile().normalPoints[0];
  selectedDeclarer=draft.selectedDeclarer||draft.selectedResultPlayer||null;
  selectedFlecker=draft.selectedFlecker||null;selectedDoubleFlecker=draft.selectedDoubleFlecker||null;selectedHalver=draft.selectedHalver||null;
  return;
 }
 submitLockedUntil=0;roundSaveFailed=false;
 closeGameMenu();renderAll();window.scrollTo(0,0);
}
function deletePausedGame(id){
 const game=(data.pausedGames||[]).find(g=>String(g.id)===String(id));if(!game)return;
 const teams=pausedTeams(game);if(!confirm(`Pausierte Partie ${teams.t1} vs. ${teams.t2} verwerfen? Der bisherige Verlauf dieser Partie wird gelöscht.`))return;
 removeSessionRecords(game.sessionId);save();renderAll();showPage('game');
}
function recordEndedSession(reason='manual'){
 const rs=data.rounds.filter(r=>r.sessionId===data.sessionId);if(!rs.length||data.endedSessions.some(e=>e.sessionId===data.sessionId)||data.series.some(s=>s.sessionId===data.sessionId))return;
 const p=profile(),t=teamSnapshot();data.endedSessions.unshift({id:uid(),sessionId:data.sessionId,at:nowIso(),profileId:p.id,profileName:p.name,team1:[...t.team1],team2:[...t.team2],board:clone(data.board),rounds:rs.length,reason});
}
function removeSessionRecords(sessionId){const id=String(sessionId);data.rounds=data.rounds.filter(r=>String(r.sessionId||r.id)!==id);data.series=data.series.filter(s=>String(s.sessionId||s.id)!==id);data.endedSessions=data.endedSessions.filter(s=>String(s.sessionId||s.id)!==id);data.pausedGames=(data.pausedGames||[]).filter(s=>String(s.sessionId||s.id)!==id)}
function resetSession({dealer=currentDealer()}={}){
 data.sessionId=uid();
 data.startDealerId=data.active.includes(dealer)?dealer:data.active[0];
 data.board=blankBoard(data.startDealerId);
 data.started=true;
 data.roundDraft=null;
 if(!save())return false;
 selectedGame='__normal';selectedModifier='base';selectedNormal=profile().normalPoints[0];
 selectedDeclarer=threePlayerMode()?nextDealer(data.startDealerId):null;
 selectedFlecker=null;selectedDoubleFlecker=null;selectedHalver=null;
 return true;
}
function addPlayerFrom(inputId){
 const input=$(inputId),n=input?.value.trim();if(!n)return;
 if(data.players.some(p=>p.name.toLowerCase()===n.toLowerCase()))return alert('Name existiert bereits.');
 const pl={id:uid(),name:n,archived:false};data.players.push(pl);
 if(inputId==='setupNewPlayer'&&!data.started&&data.active.length<profile().players){data.active.push(pl.id);if(!data.startDealerId)data.startDealerId=pl.id;data.board=blankBoard(data.startDealerId)}
 input.value='';if(inputId==='setupNewPlayer'){refreshLineup();if(data.active.length<profile().players)input.focus()}else{save();renderAll()}
}

function selectedAnnouncement(){if(selectedGame==='__normal')return{normal:true,name:'Normal',points:selectedNormal,allowedModifierIds:profile().modifiers.map(m=>m.id)};const i=Number(selectedGame);return profile().announcements[i]||{normal:true,name:'Normal',points:selectedNormal,allowedModifierIds:profile().modifiers.map(m=>m.id)}}
function modifierDef(){return profile().modifiers.find(m=>m.id===selectedModifier)||null}
function applyRounding(v,r){if(r==='ceil')return Math.ceil(v);if(r==='floor')return Math.floor(v);if(r==='round')return Math.round(v);return Math.round(v*1000)/1000}
function roundValue(){const a=selectedAnnouncement();let v=a.normal?Number(selectedNormal):Number(a.points)||0;const m=modifierDef();if(!m)return v;if(m.operation==='add')v+=Number(m.value)||0;else v*=Number(m.value)||0;return applyRounding(v,m.rounding)}
function modifierLabel(){return selectedModifier==='base'?'Normal':modifierDef()?.name||'Normal'}
function isDoubleFleckValue(id,name){return id==='double'||/doppel.*fleck|double/i.test(String(name||''))}
function isDoubleFleckModifier(){const m=modifierDef();return !!m&&isDoubleFleckValue(m.id,m.name)}
function isFleckModifier(){const m=modifierDef();return !!m&&(m.id==='talonRe'||m.id==='fleck'||isDoubleFleckValue(m.id,m.name)||/fleck|kontra/i.test(m.name))}
function isHalfValue(id,name){return id==='half'||/halb|half/i.test(String(name||''))}
function isHalfModifier(){const m=modifierDef();return !!m&&isHalfValue(m.id,m.name)}
function isPlainSelection(){return selectedAnnouncement().normal&&selectedModifier==='base'}
function isPlainRoundRecord(r){return r.type==='Normal'&&(!r.modifierId||r.modifierId==='base')&&(!r.modifier||r.modifier==='Normal')}
function roundRoleFields(){const applies=!isPlainSelection();return{roleModelVersion:2,declarationApplicable:applies,declarerId:applies?selectedDeclarer:null,resultPlayerId:!applies&&threePlayerMode()?selectedDeclarer:null,fleckerId:isFleckModifier()?selectedFlecker:null,doubleFleckerId:isDoubleFleckModifier()?selectedDoubleFlecker:null,halverId:isHalfModifier()?selectedHalver:null}}
function saveRoundDraft(){data.roundDraft={sessionId:data.sessionId,selectedGame,selectedModifier,selectedNormal,selectedDeclarer:isPlainSelection()?null:selectedDeclarer,selectedResultPlayer:isPlainSelection()&&threePlayerMode()?selectedDeclarer:null,selectedFlecker,selectedDoubleFlecker,selectedHalver};return save()}
function renderRoundActors(three){
 const plain=isPlainSelection();
 if(!data.active.includes(selectedDeclarer)||plain&&!three)selectedDeclarer=null;
 if(!data.active.includes(selectedFlecker)||!isFleckModifier()||selectedFlecker===selectedDeclarer)selectedFlecker=null;
 if(!data.active.includes(selectedDoubleFlecker)||!isDoubleFleckModifier()||[selectedFlecker,selectedDeclarer].includes(selectedDoubleFlecker))selectedDoubleFlecker=null;
 if(!data.active.includes(selectedHalver)||!isHalfModifier())selectedHalver=null;
 const options=(excluded=[])=>'<option value="">Bitte auswählen</option>'+data.active.map(id=>`<option value="${esc(id)}" ${excluded.includes(id)?'disabled':''}>${esc(pname(id))}</option>`).join('');
 const field=(name,visible,value,excluded,onchange)=>{const wrap=$(name+'Wrap'),select=$(name);wrap.classList.toggle('hidden',!visible);select.innerHTML=options(excluded);select.value=value||'';select.required=visible;select.onchange=e=>{onchange(e.target.value||null);renderRoundControls()}};
 field('roundDeclarer',!three&&!plain,selectedDeclarer,[],v=>selectedDeclarer=v);
 field('roundFlecker',isFleckModifier(),selectedFlecker,[selectedDeclarer],v=>selectedFlecker=v);
 field('roundDoubleFlecker',isDoubleFleckModifier(),selectedDoubleFlecker,[selectedDeclarer,selectedFlecker],v=>selectedDoubleFlecker=v);
 field('roundHalver',isHalfModifier(),selectedHalver,[],v=>selectedHalver=v);
 $('roundFleckerWrap').querySelector('label').textContent=Talon.enabled(profile())?'Wer gibt Kontra?':'Wer fleckt?';
 $('roundFleckerWrap').querySelector('.actorHint').textContent=Talon.enabled(profile())?'Wähle einen der beiden Gegner.':'Die Person, die den ersten Fleck ansagt.';
 $('threeDeclarerLabel').textContent=Talon.enabled(profile())?'Wer spielt allein?':plain?'Ergebnis für Spieler':'Ansager';
}
function restoreRoundSelection(r){
 if(isCorrection(r))return;
 const p=profile(),index=p.announcements.findIndex(a=>a.name===r.type);selectedGame=index>=0?String(index):'__normal';
 selectedModifier=p.modifiers.some(m=>m.id===r.modifierId)?r.modifierId:'base';
 if(selectedGame==='__normal'&&p.normalPoints.includes(Number(r.basePoints)))selectedNormal=Number(r.basePoints);
 selectedDeclarer=data.active.includes(r.declarerId)?r.declarerId:null;selectedFlecker=data.active.includes(r.fleckerId)?r.fleckerId:null;selectedDoubleFlecker=data.active.includes(r.doubleFleckerId)&&r.doubleFleckerId!==selectedFlecker?r.doubleFleckerId:null;selectedHalver=data.active.includes(r.halverId)?r.halverId:null;if(isPlainRoundRecord(r)&&r.threePlayer)selectedDeclarer=r.resultPlayerId||r.team1[0]||null;
}
function roundActorText(r){if(isCorrection(r))return'';return[isPlainRoundRecord(r)?'Normal ohne Ansage':r.declarerId?`Ansager: ${pname(r.declarerId)}`:'Ansager: nicht erfasst',r.fleckerId?`Gefleckt von: ${pname(r.fleckerId)}`:null,r.doubleFleckerId?`Doppelfleck von: ${pname(r.doubleFleckerId)}`:null,r.halverId?`Halbiert von: ${pname(r.halverId)}`:null].filter(Boolean).join(' · ')}

function preview(winner){
 return projectRound(data.board, profile(), data.active, selectedDeclarer, winner, roundValue());
}
function winnerText(winner){
 const ids=threePlayerMode()
  ? data.active.filter(id=>(id===selectedDeclarer)===(winner===1))
  : winner===1?data.team1:side2();
 return ids.map(pname).join(' + ');
}
function previewText(outcome){
 const score=scorePair(outcome.reached);
 if(outcome.after.over)return score+' · Partie endet';
 if(outcome.bommerlTo)return score+' · Bommerl '+outcome.after.bommerl.join(' : ');
 return '→ '+score;
}
function missingInput(){
 if(!Number.isFinite(roundValue())||roundValue()<=0)return 'Prüfe den Punktwert im Regelprofil.';
 if(!isPlainSelection()&&!data.active.includes(selectedDeclarer))return 'Wähle zuerst den Ansager.';
 if(isFleckModifier()&&(!data.active.includes(selectedFlecker)||selectedFlecker===selectedDeclarer))return Talon.enabled(profile())?'Wähle den Gegner, der Kontra gibt.':'Wähle eine andere Person für den ersten Fleck.';
 if(isDoubleFleckModifier()&&(!data.active.includes(selectedDoubleFlecker)||[selectedDeclarer,selectedFlecker].includes(selectedDoubleFlecker)))return 'Wähle eine dritte Person für den Doppelfleck.';
 if(isHalfModifier()&&!data.active.includes(selectedHalver))return 'Wähle die Person, die halbiert.';
 if(threePlayerMode()&&!data.active.includes(selectedDeclarer))return 'Wähle einen Spieler.';
 return '';
}
function addRound(winner){
 if(!data.started||!ready()||data.board.over||missingInput())return;
 if(Date.now()<submitLockedUntil&&roundInputRevision===lastSubmitRevision)return;
 const outcome=preview(winner);
 if(data.ui.confirmRound&&!confirm(winnerText(winner)+' · '+$('roundSummary').textContent+'\n'+previewText(outcome)+'\nRunde eintragen?'))return;
 const previousData=clone(data);
 const p=profile(),a=selectedAnnouncement(),before=clone(data.board),dealer=currentDealer();
 const {reached,after,seriesWinner,seriesWinnerIds,bommerlTo,bommerlCount:bommerlCountValue,doubleBommerl}=outcome;
 const pts=Number(roundValue());
 data.board=clone(after);
 if(threePlayerMode(p)){
  const declarerId=selectedDeclarer,defenderIds=data.active.filter(id=>id!==declarerId),creditedIds=winner===1?[declarerId]:defenderIds;
  const rec={id:uid(),sessionId:data.sessionId,at:nowIso(),profileId:p.id,profileName:p.name,type:a.name,modifier:modifierLabel(),modifierId:selectedModifier,points:pts,basePoints:a.normal?selectedNormal:a.points,fleckerId:isFleckModifier()?selectedFlecker:null,doubleFleckerId:isDoubleFleckModifier()?selectedDoubleFlecker:null,team1:[declarerId],team2:[...defenderIds],winner,beforeBoard:before,reachedBoard:reached,afterBoard:after,bommerlTo:null,bommerlCount:0,doubleBommerl:false,seriesWinner:null,dealerId:dealer,threePlayer:true,players:[...data.active],declarerId,roundWinnerIds:[...creditedIds],seriesWinnerIds:[...seriesWinnerIds],...roundRoleFields()};
  data.rounds.unshift(rec);
  if(seriesWinnerIds.length){data.series.unshift({id:uid(),sessionId:data.sessionId,at:rec.at,profileId:p.id,profileName:p.name,team1:[],team2:[...data.active],winner:0,bommerl:[...data.board.bommerl],threePlayer:true,players:[...data.active],winnerPlayerIds:[...seriesWinnerIds],winnerPlayerId:seriesWinnerIds.length===1?seriesWinnerIds[0]:null});data.pausedGames=(data.pausedGames||[]).filter(g=>String(g.sessionId)!==String(data.sessionId));data.started=false;data.ui.page='history'}
  finishRoundSave(rec,previousData,nextDealer(after.dealerId)||data.active[0]||null);return;
 }
 const teams=teamSnapshot();
 const rec={id:uid(),sessionId:data.sessionId,at:nowIso(),profileId:p.id,profileName:p.name,type:a.name,modifier:modifierLabel(),modifierId:selectedModifier,points:pts,basePoints:a.normal?selectedNormal:a.points,declarerId:data.active.includes(selectedDeclarer)?selectedDeclarer:null,fleckerId:isFleckModifier()?selectedFlecker:null,doubleFleckerId:isDoubleFleckModifier()?selectedDoubleFlecker:null,team1:[...teams.team1],team2:[...teams.team2],winner,beforeBoard:before,reachedBoard:reached,afterBoard:after,bommerlTo,bommerlCount:bommerlCountValue,doubleBommerl,seriesWinner,dealerId:dealer,...roundRoleFields()};
 data.rounds.unshift(rec);
 if(seriesWinner){data.series.unshift({id:uid(),sessionId:data.sessionId,at:rec.at,profileId:p.id,profileName:p.name,team1:[...teams.team1],team2:[...teams.team2],winner,bommerl:[...data.board.bommerl]});data.pausedGames=(data.pausedGames||[]).filter(g=>String(g.sessionId)!==String(data.sessionId));data.started=false;data.ui.page='history'}
 finishRoundSave(rec,previousData,null);
}


function finishRoundSave(rec,previousData,nextDeclarer){
 rec.scoreMode=profile().scoreMode;rec.scoreLimit=Number(profile().limit);rec.effectivePoints=roundPoints(rec);
 data.roundDraft=null;
 if(!data.started)data.ui.historyCurrent=false;
 if(!save()){
  data=previousData;roundSaveFailed=true;submitLockedUntil=0;renderAll();return false;
 }
 if(!data.started)$('historySearch').value='';
 roundSaveFailed=false;lastSubmitRevision=roundInputRevision;submitLockedUntil=Date.now()+420;
 selectedGame='__normal';selectedNormal=profile().normalPoints[0];selectedDeclarer=nextDeclarer;selectedModifier='base';selectedFlecker=null;selectedDoubleFlecker=null;selectedHalver=null;
 renderAll();window.scrollTo(0,0);
 if(!data.started)Highlights.celebrate();
 return true;
}
function renderRoundReceipt(){
 $('roundSaveError').classList.toggle('hidden',!roundSaveFailed);
 const rec=data.started?latestInGame():data.rounds[0],show=!!rec&&data.ui.page==='history'&&!latestRoundCanResume()&&!$('historySearch').value&&data.ui.historyView==='games'&&!data.ui.historyCurrent,receipt=$('lastRoundReceipt');
 receipt.classList.toggle('hidden',!show);if(!rec){receipt.removeAttribute('data-round-id');return}
 receipt.setAttribute('data-round-id',rec.id);
 $('lastRoundReceiptName').textContent=isCorrection(rec)?'Punktekorrektur gespeichert':roundDescription(rec);
 const winner=rec.winner===1?rec.team1:rec.winner===2?rec.team2:[];
 $('lastRoundReceiptDetail').textContent=[winner.length?`Gewonnen: ${winner.map(pname).join(' + ')}`:null,individualScoreText(rec),roundActorText(rec),new Date(rec.at).toLocaleTimeString('de-AT',{hour:'2-digit',minute:'2-digit'})].filter(Boolean).join(' · ');
}

function applyCorrection(side,delta){
 if(!data.started||!ready()||data.board.over)return;
 side=Number(side);delta=Number(delta);const p=profile(),maxSide=threePlayerMode(p)?3:2;if(side<1||side>maxSide||!Number.isFinite(delta)||delta===0)return alert('Bitte eine gültige Korrektur eingeben.');
 const previous=clone(data),before=clone(data.board),next=clampScore(Number(data.board.points[side-1])+delta,p);if(next===Number(data.board.points[side-1]))return alert('Diese Korrektur ändert den Punktestand nicht.');
 delta=Number((next-before.points[side-1]).toFixed(9));
 data.board.points[side-1]=next;const after=clone(data.board),teams=teamSnapshot(),three=threePlayerMode(p),targetId=three?data.active[side-1]:null,n1=teams.team1.map(pname).join(' + ')||'Seite 1',n2=teams.team2.map(pname).join(' + ')||'Seite 2';
 data.rounds.unshift({id:uid(),sessionId:data.sessionId,at:nowIso(),profileId:p.id,profileName:p.name,type:'Korrektur',modifier:correctionLabel(delta),modifierId:'manual_correction',points:Math.abs(delta),team1:three?[]:[...teams.team1],team2:three?[...data.active]:[...teams.team2],winner:0,beforeBoard:before,reachedBoard:after,afterBoard:after,bommerlTo:null,bommerlCount:0,doubleBommerl:false,seriesWinner:null,dealerId:currentDealer(),correction:true,correctionSide:side,correctionDelta:delta,threePlayer:three,players:three?[...data.active]:undefined,correctionPlayerId:targetId});
 if(!save()){data=previous;roundSaveFailed=true;renderAll();return}
 roundSaveFailed=false;renderAll();renderCorrectionPanel();toast(`${three?pname(targetId):(side===1?n1:n2)} ${correctionLabel(delta)}`);
}

function customCorrection(side,dir){
 const input=$('correctionAmount'),amount=Math.abs(Number(input?.value));if(!Number.isFinite(amount)||amount<=0)return alert('Bitte einen Korrekturwert größer als 0 eingeben.');
 applyCorrection(side,Number(dir)*amount);
}

function undoRound(){
 const r=latestInGame();
 if(!r||(!data.started&&!latestRoundCanResume()))return false;
 if(!confirm('Letzten Eintrag dieser Partie rückgängig machen?'))return false;
 const previous=clone(data);
 data.rounds.splice(data.rounds.indexOf(r),1);
 data.board=clone(r.beforeBoard||blankBoard());
 if(r.seriesWinner||r.seriesWinnerIds?.length){
  data.series=data.series.filter(s=>s.sessionId!==r.sessionId);
  data.started=true;data.board.over=false;
 }
 data.ui.page='game';
 if(!save()){data=previous;roundSaveFailed=true;renderAll();return false}
 roundSaveFailed=false;submitLockedUntil=0;
 restoreRoundSelection(r);
 renderAll();window.scrollTo(0,0);return true;
}
function startGame(dealer=data.startDealerId){
 if(data.started||!ready())return;
 const previous=clone(data);
 data.ui.page='game';
 if(!resetSession({dealer})){data=previous;renderAll();return}
 submitLockedUntil=0;
 roundSaveFailed=false;
 renderAll();
 window.scrollTo(0,0);
}
function editSetup(){
 if(!data.started)return;
 const has=data.rounds.some(r=>r.sessionId===data.sessionId);if(has&&!confirm('Laufendes Spiel beenden und Setup ändern? Der Zwischenstand bleibt im Verlauf.'))return;
 if(has)recordEndedSession('setup_changed');data.started=false;data.board=blankBoard(data.startDealerId);data.ui.page='game';save();closeGameMenu();renderAll();window.scrollTo({top:0,behavior:'smooth'});
}
function newSeries(){
 if(!data.started)return;
 const previous=clone(data);
 if(!data.board.over){const has=data.rounds.some(r=>r.sessionId===data.sessionId);if(has&&!confirm('Aktuelle Partie vorzeitig beenden und eine neue mit denselben Spielern starten?'))return;if(has)recordEndedSession('new_series')}
 data.ui.page='game';
 if(!resetSession()){data=previous;return}
 submitLockedUntil=0;roundSaveFailed=false;
 closeGameMenu();renderAll();window.scrollTo(0,0);
}
function endGame(){
 if(!data.started)return;const has=data.rounds.some(r=>r.sessionId===data.sessionId);if(has&&!confirm('Dieses Spiel wirklich vorzeitig beenden? Der aktuelle Stand bleibt im Verlauf.'))return;if(has)recordEndedSession('manual');data.started=false;save();closeGameMenu();renderAll();showPage('game');
}

function fillGuests(){
 if(data.started)return;
 // Gleiche Gastnamen wiederverwenden, damit die Spielerliste klein bleibt.
 for(let i=1;data.active.length<profile().players;i++){
  const name='Gast '+i;
  let guest=data.players.find(pl=>pl.name.toLowerCase()===name.toLowerCase());
  if(guest&&(guest.archived||data.active.includes(guest.id)))continue;
  if(!guest){
   guest={id:uid(),name,archived:false};
   data.players.push(guest);
  }
  data.active.push(guest.id);
 }
 refreshLineup();
}
function shuffleTeams(){
 if(data.started||data.active.length!==profile().players||threePlayerMode())return;
 const seats=[...data.active];
 for(let i=seats.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [seats[i],seats[j]]=[seats[j],seats[i]];
 }
 data.team1=seats.slice(0,profile().teamSize);
 refreshLineup();
}
function refreshLineup(){
 if(!data.active.includes(data.startDealerId))data.startDealerId=data.active[0]||null;
 if(profile().players===2&&data.active.length===2&&!data.team1.length)data.team1=[data.active[0]];
 data.board=blankBoard(data.startDealerId);
 save();
 renderAll();
}
function renderProfiles(){
 const opts=data.profiles.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
 const select=$('quickProfile'),p=profile();
 select.innerHTML=opts;select.value=data.activeProfileId;select.disabled=data.started;
 Talon.setup(p);
 $('profileSizes').replaceChildren();
 for(const n of [2,3,4]){
  const option=(n===3&&data.profiles.find(Talon.enabled))||data.profiles.find(item=>item.players===n);
  if(!option)continue;
  const b=document.createElement('button');
  b.type='button';b.textContent=n+' Spieler';
  b.setAttribute('aria-pressed',String(n===p.players));
  b.onclick=()=>{
   if(data.started||profile().id===option.id||(profile().players===n&&n!==3))return;
   select.value=option.id;select.dispatchEvent(new Event('change'));
  };
  $('profileSizes').append(b);
 }
 const limit=p.scoreMode==='down'?p.limit+' auf 0':'0 auf '+p.limit;
 $('subtitle').textContent=[limit+' Punkte',Talon.enabled(p)?'1 gegen 2 · 6 Karten + Talon':threePlayerMode()?'Jeder für sich':p.bommerl?p.bommerl+' Bommerl':'Ohne Bommerl'].join('  ·  ');
}
function renderSetup(){
 if(data.started)return;
 const p=profile(),three=threePlayerMode(p),players=data.players.filter(x=>!x.archived),wrap=$('activePlayers');wrap.innerHTML='';
 if(three)data.team1=[];
 $('setupHint').textContent=players.length?'Namen antippen oder neue Spieler hinzufügen.':'Gib eure Namen ein oder starte mit Gästen.';
 $('setupCount').textContent=data.active.length+' / '+p.players;
 $('setupCount').classList.toggle('complete',data.active.length===p.players);
 $('confirmRound').checked=!!data.ui.confirmRound;
 players.forEach(pl=>{const active=data.active.includes(pl.id),b=document.createElement('button');b.type='button';b.className='playerBtn'+(active?' active':'');b.textContent=pl.name;b.disabled=!active&&data.active.length>=p.players;b.setAttribute('aria-pressed',active?'true':'false');b.setAttribute('aria-label',`${pl.name} ${active?'aus der Partie entfernen':'zur Partie hinzufügen'}`);b.onclick=()=>{if(data.active.includes(pl.id)){data.active=data.active.filter(x=>x!==pl.id);data.team1=data.team1.filter(x=>x!==pl.id)}else if(data.active.length<p.players)data.active.push(pl.id);if(three)data.team1=[];else data.team1=data.team1.filter(x=>data.active.includes(x));refreshLineup()};wrap.appendChild(b)});
 const missingPlayers=Math.max(0,p.players-data.active.length),missingTeam=three?0:Math.max(0,p.teamSize-data.team1.length);
 $('activeHint').textContent=missingPlayers?'Noch '+missingPlayers+(missingPlayers===1?' Platz frei':' Plätze frei'):'Alle Plätze belegt';
 $('fillGuests').classList.toggle('hidden',!missingPlayers);
 $('clearSelection').classList.toggle('hidden',!!missingPlayers);
 $('setupNewPlayer').closest('.setupAdd').classList.toggle('hidden',!missingPlayers);
 const picker=$('teamPicker'),pickField=$('teamPickField'),teamsSummary=$('teamsSummary');picker.innerHTML='';pickField.classList.toggle('hidden',three||!!missingPlayers||p.players===2);teamsSummary.classList.toggle('hidden',three||!ready());$('teamPickLabel').textContent=`${p.teamSize} Spieler für Seite 1 auswählen`;
 if(!three&&!missingPlayers&&p.players!==2){data.active.forEach(id=>{const inTeam=data.team1.includes(id),name=pname(id),b=document.createElement('button');b.type='button';b.className='playerBtn'+(inTeam?' team1':'');b.textContent=name;b.disabled=!inTeam&&data.team1.length>=p.teamSize;b.setAttribute('aria-pressed',inTeam?'true':'false');b.setAttribute('aria-label',`${name} ${inTeam?'von Seite 1 entfernen':'zu Seite 1 hinzufügen'}`);b.onclick=()=>{if(data.team1.includes(id))data.team1=data.team1.filter(x=>x!==id);else if(data.team1.length<p.teamSize)data.team1.push(id);data.board=blankBoard(data.startDealerId);save();renderAll()};picker.appendChild(b)})}
 $('team1Names').textContent=data.team1.map(pname).join(' + ')||'—';$('team2Names').textContent=ready()?side2().map(pname).join(' + '):'—';
 $('drawDealer').classList.toggle('hidden',!!missingPlayers);
 $('dealerSetup').classList.toggle('hidden',!!missingPlayers);renderDealerSetup();$('startGame').disabled=!ready();$('startGame').textContent=ready()?'Spiel starten':missingPlayers?'Spieler auswählen':missingTeam?'Seite 1 festlegen':'Spiel vorbereiten';
}

function renderPausedGames(){
 const card=$('pausedGamesCard'),box=$('pausedGames');if(!card||!box)return;const games=data.pausedGames||[];card.classList.toggle('hidden',!games.length);if(!games.length){box.innerHTML='';return}
 $('pausedGamesHint').textContent=games.length===1?'Eine Partie wartet.':`${games.length} Partien warten.`;
 box.innerHTML=games.map(g=>{const {t1,t2}=pausedTeams(g),p=data.profiles.find(x=>x.id===g.activeProfileId),three=threePlayerMode(p),d=new Date(g.pausedAt),when=Number.isNaN(+d)?'':d.toLocaleString('de-AT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),rounds=pausedRounds(g),dealer=g.board?.dealerId?pname(g.board.dealerId):(g.startDealerId?pname(g.startDealerId):'—'),bombs=!three&&g.board?.bommerl?.length===2?`Bommerl ${g.board.bommerl[0]}:${g.board.bommerl[1]}`:'',meta=[p?.name||g.profileName||'Regelprofil',`${rounds} ${rounds===1?'Runde':'Runden'}`,when,`Geber: ${dealer}`,bombs].filter(Boolean).join(' · '),title=three?t1:`${t1} vs. ${t2}`;return`<div class="pausedGame"><div><strong>${esc(title)}</strong><span>${esc(scorePair(g.board))}</span><small>${esc(meta)}</small></div><div class="pausedActions"><button class="btn good" data-resume-game="${esc(g.id)}" type="button">Fortsetzen</button><button class="btn secondary" data-delete-paused="${esc(g.id)}" type="button">Verwerfen</button></div></div>`}).join('');
 $$('[data-resume-game]',box).forEach(b=>b.onclick=()=>resumePausedGame(b.dataset.resumeGame));$$('[data-delete-paused]',box).forEach(b=>b.onclick=()=>deletePausedGame(b.dataset.deletePaused));
}

function renderDealerSetup(){
 const order=$('dealerOrder');order.innerHTML=data.active.length?data.active.map((id,i)=>`<div class="dealerSeat"><button class="btn secondary dealerMove" data-seat="${i}" data-dir="-1" ${i===0?'disabled':''} type="button">↑</button><span>${i+1}. ${esc(pname(id))}</span><button class="btn secondary dealerMove" data-seat="${i}" data-dir="1" ${i===data.active.length-1?'disabled':''} type="button">↓</button></div>`).join(''):'<div class="small">Zuerst Spieler auswählen.</div>';
 $$('.dealerMove',order).forEach(b=>b.onclick=()=>{const i=Number(b.dataset.seat),j=i+Number(b.dataset.dir);if(j<0||j>=data.active.length)return;[data.active[i],data.active[j]]=[data.active[j],data.active[i]];data.board=blankBoard(data.startDealerId);save();renderAll()});
 const sel=$('startDealer');sel.innerHTML=data.active.map(id=>`<option value="${esc(id)}">${esc(pname(id))}</option>`).join('');if(!data.active.includes(data.startDealerId))data.startDealerId=data.active[0]||null;if(data.startDealerId)sel.value=data.startDealerId;sel.disabled=!data.active.length;sel.onchange=()=>{data.startDealerId=sel.value;data.board=blankBoard(data.startDealerId);save();renderAll()};
 $('dealerSetupSummary').textContent=data.startDealerId?`Start: ${pname(data.startDealerId)}`:'Automatisch';
}
function latestInGame(){
 return data.rounds.find(r=>r.sessionId===data.sessionId);
}
function renderRoundPage(){
 const active=data.started;
 $('gameSetup').classList.toggle('hidden',active);
 $('roundPage').classList.toggle('hidden',!active);
 if(!active)return;
 const rounds=data.rounds.filter(r=>r.sessionId===data.sessionId);
 const last=rounds[0],p=profile();
 const names=threePlayerMode()?data.active.map(pname):[data.team1,side2()].map(ids=>ids.map(pname).join(' + '));
 $('roundNumber').textContent='Runde '+(rounds.filter(r=>!isCorrection(r)).length+1);
 $('compactDealer').textContent='Geber · '+pname(currentDealer());
 $('liveScores').innerHTML=names.map((name,i)=>{
  const bommerl=p.bommerl&&!threePlayerMode()?'<small>Bommerl '+data.board.bommerl[i]+' / '+p.bommerl+'</small>':'';
  return '<span><span>'+esc(name)+'</span><strong>'+fmt(data.board.points[i])+'</strong>'+bommerl+'</span>';
 }).join('');
 $('roundProfileLabel').textContent=(p.scoreMode==='down'?'Ziel 0':'Ziel '+p.limit)+' · Danach gibt '+pname(nextDealer(currentDealer()));
 $('quickUndo').disabled=!last;
 $('lastPlay').classList.toggle('hidden',!last);
 if(last){
  const winners=last.winner===1?last.team1:last.team2;
  const detail=isCorrection(last)?correctionText(last,...names):winners.map(pname).join(' + ')+' · '+last.type+' · '+roundPointsText(last);
  $('lastPlay').textContent='Zuletzt · '+detail;
 }
 renderRoundControls();
}
function renderOutcomeButtons(){
 const missing=missingInput();
 $('roleHint').textContent=missing;
 for(const winner of [1,2]){
  const btn=$('win'+winner);
  btn.disabled=data.board.over||!!missing;
  const name=document.createElement('span'),score=document.createElement('small');
  name.textContent=winnerText(winner);
  score.textContent=previewText(preview(winner));
  btn.replaceChildren(name,score);
 }
}
function renderResult(){
 const show=latestRoundCanResume();
 $('resultPanel').classList.toggle('hidden',!show);
 if(!show)return;
 const last=latestInGame();
 const winners=last.threePlayer?last.seriesWinnerIds:last.seriesWinner===1?last.team1:last.team2;
 $('resultTitle').textContent=winners.map(pname).join(' + ')+(winners.length>1?' gewinnen':' gewinnt');
 const count=data.rounds.filter(r=>r.sessionId===data.sessionId&&!isCorrection(r)).length;
 const bombs=profile().bommerl&&!last.threePlayer?' · Bommerl '+data.board.bommerl.join(' : '):'';
 $('resultDetail').textContent=scorePair(data.board)+bombs+' · '+count+(count===1?' Runde':' Runden');
 $('rematch').textContent='Revanche mit '+pname(currentDealer())+' als Geber';
}
function renderChoices(groupId,selectId,options,selected,onPick){
 const choose=value=>{onPick(value);renderRoundControls()};
 const buttons=options.map(({value,label})=>{
  const b=document.createElement('button');
  b.type='button';
  b.className='choiceBtn'+(value===selected?' active':'');
  b.setAttribute('aria-pressed',String(value===selected));
  b.textContent=label;
  b.onclick=()=>choose(value);
  return b;
 });
 $(groupId).replaceChildren(...buttons);
 if(!selectId)return;
 const select=$(selectId);
 select.replaceChildren(...options.map(({value,label})=>new Option(label,value)));
 select.value=selected;
 select.disabled=options.length<2;
 select.onchange=()=>choose(select.value);
}
function renderRoundControls(){
 const p=profile(),three=threePlayerMode(p);if(!p.normalPoints.includes(selectedNormal))selectedNormal=p.normalPoints[0]||1;
 if(selectedGame!=='__normal'&&!p.announcements[Number(selectedGame)])selectedGame='__normal';
 const a=selectedAnnouncement(),allowed=a.normal?p.modifiers.map(m=>m.id):a.allowedModifierIds;
 if(selectedModifier!=='base'&&!allowed.includes(selectedModifier))selectedModifier='base';
 const games=[{value:'__normal',label:'Normal'},...p.announcements.map((x,i)=>({value:String(i),label:x.name+' · '+fmt(x.points)}))];
 const modifiers=[{value:'base',label:'Normal'},...p.modifiers.filter(m=>allowed.includes(m.id)).map(m=>({value:m.id,label:m.name}))];
 renderChoices('announcementButtons','gameType',games,selectedGame,value=>{selectedGame=value;selectedModifier='base'});
 renderChoices('modifierButtons','modifierType',modifiers,selectedModifier,value=>{selectedModifier=value});
 $('mobileModifier').classList.toggle('hidden',!allowed.length);
 $('normalPointsWrap').classList.toggle('hidden',!a.normal);
 renderChoices('normalPointsButtons',null,p.normalPoints.map(n=>({value:n,label:fmt(n)})),selectedNormal,n=>{selectedNormal=n});
 const dw=$('threeDeclarerWrap');
 dw.classList.toggle('hidden',!three);
 if(three){
  const rufer=nextDealer(currentDealer());
  const seats=Talon.enabled(p)?Talon.eligible(a.name,data.active,rufer):data.active;
  if(!seats.includes(selectedDeclarer))selectedDeclarer=seats.includes(rufer)?rufer:seats[0];
  renderChoices('threeDeclarerButtons',null,seats.map(id=>({value:id,label:pname(id)})),selectedDeclarer,id=>selectedDeclarer=id);
  Talon.round(p,a.name,pname(rufer),pname(selectedDeclarer),selectedModifier);
 }else $('talonRound').hidden=true;
 renderRoundActors(three);
 $('modifierWrap').classList.toggle('hidden',!allowed.length);
 $('roundValue').textContent=fmt(roundValue())+(roundValue()===1?' Punkt':' Punkte');
 $('roundSummary').textContent=[a.name,selectedModifier==='base'?null:modifierLabel(),$('roundValue').textContent].filter(Boolean).join(' · ');
 renderOutcomeButtons();
 saveRoundDraft();
}
function renderCorrectionPanel(){
 if(!$('correctionPanel'))return;const active=data.started&&ready()&&!data.board.over,three=threePlayerMode();$('openCorrection').disabled=!active;
 if(three){for(let i=1;i<=3;i++){$(`correctionName${i}`).textContent=pname(data.active[i-1]);$(`correctionScore${i}`).textContent=data.board?.points?fmt(data.board.points[i-1]):'—'}$('correctionTeam3')?.classList.remove('hidden');$$('[data-correct-custom="3"]').forEach(b=>b.classList.remove('hidden'))}
 else{$('correctionName1').textContent=data.team1.map(pname).join(' + ')||'Seite 1';$('correctionName2').textContent=side2().map(pname).join(' + ')||'Seite 2';$('correctionScore1').textContent=data.board?.points?fmt(data.board.points[0]):'—';$('correctionScore2').textContent=data.board?.points?fmt(data.board.points[1]):'—';$('correctionTeam3')?.classList.add('hidden');$$('[data-correct-custom="3"]').forEach(b=>b.classList.add('hidden'))}
 $$('[data-correct-side], [data-correct-custom]').forEach(b=>b.disabled=!active);
}
function openCorrectionPanel(){if(!data.started||data.board.over)return;renderCorrectionPanel();$('correctionPanel').classList.remove('hidden')}
function closeCorrectionPanel(){$('correctionPanel')?.classList.add('hidden')}
function renderScore(){
 const active=data.started;$('scoreEmpty').classList.toggle('hidden',active);$('scoreActive').classList.toggle('hidden',!active);$('scoreToHistory').classList.toggle('hidden',!data.rounds.length);if(!active)return;
 const p=profile(),three=threePlayerMode(p),n1=data.team1.map(pname).join(' + '),n2=side2().map(pname).join(' + ');$('activeProfileName').textContent=`${p.name} · ${p.scoreMode==='down'?p.limit+' runter':'bis '+p.limit}`;$('scoreboardTwo')?.classList.toggle('hidden',three);$('scoreboardThree')?.classList.toggle('hidden',!three);
 if(three){data.active.forEach((id,i)=>{$(`score3Name${i+1}`).textContent=pname(id);$(`score3Val${i+1}`).textContent=fmt(data.board.points[i])})}
 else{$('scoreName1').textContent=n1||'Seite 1';$('scoreName2').textContent=n2||'Seite 2';$('score1').textContent=fmt(data.board.points[0]);$('score2').textContent=fmt(data.board.points[1]);$('bomb1').textContent=bombText(data.board.bommerl[0]);$('bomb2').textContent=bombText(data.board.bommerl[1])}
 const st=$('gameStatus'),badge=$('activeStatusBadge');st.classList.toggle('win',data.board.over);badge.classList.toggle('ended',data.board.over);if(data.board.over){const ser=data.series.find(x=>x.sessionId===data.sessionId);if(three){const ids=ser?.winnerPlayerIds||[];st.textContent=ids.length?`${ids.map(pname).join(' + ')} gewinnt${ids.length>1?' gemeinsam':''}`:'Partie beendet'}else{const winner=ser?.winner===1?n1:n2;st.textContent=winner?`${winner} gewinnt die Partie`:'Partie beendet'}badge.textContent='PARTIE BEENDET'}else{st.textContent=p.scoreMode==='down'?'Ziel: auf 0 kommen':`Ziel: ${p.limit} Punkte`;badge.textContent='AKTIVES SPIEL'}
 const d=currentDealer(),n=nextDealer(d);$('dealerName').textContent=d?pname(d):'—';$('nextDealer').textContent=n&&data.active.length>1?`Nächster: ${pname(n)}`:'Nächster: —';renderActiveHistory();
}
function renderActiveHistory(){
 const rows=data.rounds.filter(r=>r.sessionId===data.sessionId);
 const count=rows.filter(r=>!isCorrection(r)).length;
 $('activeRoundCount').textContent=count+(count===1?' Runde':' Runden');
 $('liveReplay').classList.toggle('hidden',!rows.length);
 const box=$('activePointHistory');
 if(!rows.length){
  box.innerHTML='<div class="pointStep"><span class="pointScore">'+scorePair(data.board)+'</span><span class="pointDesc">Start</span></div>';
  return;
 }
 const teams=[data.team1,side2()].map(ids=>ids.map(pname).join(' + '));
 box.innerHTML=rows.slice(0,10).map(r=>{
  const correction=isCorrection(r);
  const title=correction?'Korrektur · '+correctionText(r,...teams):(r.winner===1?r.team1:r.team2).map(pname).join(' + ');
  const info=correction?'':[roundDescription(r),isPlainRoundRecord(r)?'':roundActorText(r)].filter(Boolean).join(' · ');
  return `<div class="pointStep"><span class="pointScore">${esc(roundFlow(r))}</span>
   <span class="pointDesc"><strong>${esc(title)}</strong>${info?'<br>'+esc(info):''}</span>
   <span class="pointWinner">${correction?'±':r.bommerlTo?esc(bommerlCount(r)+' Bommerl'):'✓'}</span></div>`;
 }).join('');
 const tools=document.createElement('div');
 tools.className='historyToolRow';
 tools.innerHTML='<button class="btn secondary" id="allActiveRounds" type="button">Alle Einträge</button><button class="btn danger pointHistoryClear" id="clearActiveHistory" type="button">Verlauf löschen</button>';
 box.append(tools);
 $('allActiveRounds').onclick=()=>openRoundHistory(true);
 $('clearActiveHistory').onclick=clearCurrentHistory;
}
function roundDescription(r){
 return [r.type,r.modifier&&r.modifier!=='Normal'?r.modifier:null,roundPointsText(r)].filter(Boolean).join(' · ');
}
function openRoundHistory(current){
 $('historySearch').value='';
 Object.assign(data.ui,{historyProfile:'all',historyPlayer:'all',historyType:'all',historySort:'new',historyView:'rounds',historyCurrent:current});
 showPage('history');
}
function profileChoices(){
 const map=new Map(data.profiles.map(p=>[p.id,p.name]));
 [...data.rounds,...data.series,...data.endedSessions].forEach(x=>{if(x?.profileId&&!map.has(String(x.profileId)))map.set(String(x.profileId),String(x.profileName||'Gelöschtes Regelprofil'))});
 return [...map.entries()].map(([id,name])=>({id,name}));
}
function populateHistoryFilters(){
 const hp=$('historyProfile'),pl=$('historyPlayer'),ty=$('historyType');hp.innerHTML='<option value="all">Alle Regelprofile</option>'+profileChoices().map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');if(data.ui.historyProfile!=='all'&&!profileChoices().some(p=>p.id===data.ui.historyProfile))data.ui.historyProfile='all';hp.value=data.ui.historyProfile;pl.innerHTML='<option value="all">Alle Spieler</option>'+data.players.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${p.archived?' (archiviert)':''}</option>`).join('');pl.value=data.ui.historyPlayer;const types=[...new Set(data.rounds.map(r=>r.type))].sort((a,b)=>String(a).localeCompare(String(b),'de'));ty.innerHTML='<option value="all">Alle Ansagen</option>'+types.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');ty.value=data.ui.historyType;$('historySort').value=data.ui.historySort;$('historyView').value=data.ui.historyView;$('historyCurrent').checked=!!data.ui.historyCurrent;
}
function matchesProfile(x,id){if(id==='all')return true;return String(x.profileId||'')===String(id)||(!x.profileId&&data.profiles.find(p=>p.id===id)?.name===x.profileName)}
function filteredHistory(){
 const words=$('historySearch').value.toLocaleLowerCase('de-AT').split(/\s+/).filter(Boolean);
 let rs=data.rounds.filter(r=>matchesProfile(r,data.ui.historyProfile));
 if(words.length)rs=rs.filter(r=>{
  const text=[r.type,r.modifier,r.profileName,...r.team1.map(pname),...r.team2.map(pname)].join(' ').toLocaleLowerCase('de-AT');
  return words.every(word=>text.includes(word));
 });
 if(data.ui.historyPlayer!=='all')rs=rs.filter(r=>r.team1.includes(data.ui.historyPlayer)||r.team2.includes(data.ui.historyPlayer));if(data.ui.historyType!=='all')rs=rs.filter(r=>r.type===data.ui.historyType);if(data.ui.historyCurrent)rs=data.started?rs.filter(r=>r.sessionId===data.sessionId):[];return rs.sort((a,b)=>(data.ui.historySort==='old'?1:-1)*(new Date(a.at)-new Date(b.at)))}
function roundCard(r,compact=false,removable=false){const n1=r.team1.map(pname).join(' + '),n2=r.team2.map(pname).join(' + '),d=new Date(r.at).toLocaleString('de-AT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),corr=isCorrection(r),three=!!r.threePlayer;let ev=corr?correctionText(r,n1,n2):bommerlEventText(r,n1,n2);if(three&&r.seriesWinnerIds?.length)ev+=(ev?' · ':'')+`Partie gewonnen: ${r.seriesWinnerIds.map(pname).join(' + ')}`;else if(r.seriesWinner)ev+=(ev?' · ':'')+`Partie gewonnen: ${r.seriesWinner===1?n1:n2}`;const meta=corr?`Punktekorrektur · ${d}`:`${r.dealerId?`Geber: ${esc(pname(r.dealerId))} · `:''}${esc(roundDescription(r))} · ${d}`;const top=three&&!corr?`<span class="${r.winner===1?'roundWin':''}">${esc(pname(r.declarerId||r.resultPlayerId||r.team1[0]))}${isPlainRoundRecord(r)?'':' (Ansager)'}</span><span>vs.</span><span class="${r.winner===2?'roundWin':''}">${esc(r.team2.map(pname).join(' + '))}</span>`:`<span class="${r.winner===1?'roundWin':''}">${esc(n1)}</span><span>vs.</span><span class="${r.winner===2?'roundWin':''}">${esc(n2)}</span>`;return`<div class="match ${corr?'correctionStep':''}" data-round-id="${esc(r.id)}"><div class="matchTop">${top}</div><div class="scoreChange"><strong>${esc(roundFlow(r))}</strong></div><div class="meta">${meta}</div>${!corr?`<div class="roundActorsMeta">${esc(roundActorText(r))}</div>`:''}${compact?'':`<div class="pill">${esc(r.profileName||'Regelprofil')}</div>`}${ev?`<div class="event">${esc(ev)}</div>`:''}${removable?`<div class="roundDeleteWrap"><button class="btn danger" data-round-delete="${esc(r.id)}" type="button">Runde löschen</button></div>`:''}</div>`}

function clearCurrentHistory(){if(!data.started)return;const sid=String(data.sessionId||''),count=data.rounds.filter(r=>String(r.sessionId)===sid).length;if(!count)return;if(!confirm('Punkteverlauf dieses Spiels löschen? Punktestand, Bommerl und Geber werden auf den Start zurückgesetzt.'))return;removeSessionRecords(sid);data.board=blankBoard(data.startDealerId);save();renderAll();showPage('score')}
function deleteSessionHistory(sessionId){const sid=String(sessionId),sessionRounds=data.rounds.filter(r=>String(r.sessionId||r.id)===sid);if(!sessionRounds.length)return;const active=data.started&&String(data.sessionId)===sid,first=sessionRounds[sessionRounds.length-1]||sessionRounds[0],n1=(first.team1||[]).map(pname).join(' + '),n2=(first.team2||[]).map(pname).join(' + '),msg=active?'Diese komplette History des laufenden Spiels löschen? Der Spielstand wird auf den Start zurückgesetzt.':`Partie ${n1||'Seite 1'} vs. ${n2||'Seite 2'} wirklich aus dem Verlauf löschen? Auch die zugehörige Statistik wird entfernt.`;if(!confirm(msg))return;removeSessionRecords(sid);if(active)data.board=blankBoard(data.startDealerId);save();renderAll();showPage(active?'score':'history')}
function deleteSingleRound(roundId){const round=data.rounds.find(r=>String(r.id)===String(roundId));if(!round)return;const sid=String(round.sessionId||round.id),active=data.started&&String(data.sessionId)===sid,paused=(data.pausedGames||[]).some(g=>String(g.sessionId)===sid);if(paused)return alert('Diese Partie ist pausiert. Setze sie fort oder verwirf sie komplett, bevor du einzelne Runden löschst.');if(active){const latest=data.rounds.find(r=>String(r.sessionId)===sid);if(!latest||String(latest.id)!==String(round.id))return alert('Bei einem laufenden Spiel kannst du nur die letzte Runde einzeln löschen. Für ältere Runden lösche den aktuellen Verlauf komplett.');if(!confirm('Letzte Runde wirklich aus der History löschen und den Spielstand zurücksetzen?'))return;data.rounds=data.rounds.filter(r=>String(r.id)!==String(round.id));data.series=data.series.filter(s=>String(s.sessionId)!==sid);data.endedSessions=data.endedSessions.filter(s=>String(s.sessionId)!==sid);data.board=clone(round.beforeBoard||blankBoard(data.startDealerId));data.board.over=false;save();renderAll();showPage('score');return}const hadResult=data.series.some(s=>String(s.sessionId)===sid)||data.endedSessions.some(s=>String(s.sessionId)===sid),extra=hadResult?' Das gespeicherte Partieresultat wird ebenfalls entfernt, damit die Statistik nicht widersprüchlich wird.':'';if(!confirm('Diese Runde wirklich löschen?'+extra))return;data.rounds=data.rounds.filter(r=>String(r.id)!==String(round.id));if(hadResult){data.series=data.series.filter(s=>String(s.sessionId)!==sid);data.endedSessions=data.endedSessions.filter(s=>String(s.sessionId)!==sid)}save();renderAll();showPage('history')}
function bindHistoryActions(root=$('history')){$$('[data-session-undo]',root).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();undoRound()});$$('[data-resume-game]',root).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();resumePausedGame(b.dataset.resumeGame)});$$('[data-session-delete]',root).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();deleteSessionHistory(b.dataset.sessionDelete)});$$('[data-round-delete]',root).forEach(b=>b.onclick=()=>deleteSingleRound(b.dataset.roundDelete))}
function renderHistory(){
 renderResult();
 renderRoundReceipt();
 populateHistoryFilters();$('historyFilterCard').classList.toggle('hidden',!data.ui.historyFilters);$('historyFilterToggle').textContent=data.ui.historyFilters?'Filter schließen':'Filter';const active=[];if($('historySearch').value.trim())active.push('Suche');if(data.ui.historyProfile!=='all')active.push('Profil');if(data.ui.historyPlayer!=='all')active.push('Spieler');if(data.ui.historyType!=='all')active.push('Ansage');if(data.ui.historyCurrent)active.push('aktuelles Spiel');$('historyFilterState').textContent=active.length?active.join(' · '):'Alle Einträge';
 const rows=filteredHistory(),box=$('history');if(!rows.length){box.innerHTML='<div class="card emptyState"><div class="small">'+(data.rounds.length?'Keine passenden Einträge.':'Deine erste Runde erscheint hier, sobald du sie einträgst.')+'</div></div>';return}if(data.ui.historyView==='rounds'){box.innerHTML=rows.map(r=>roundCard(r,false,true)).join('');bindHistoryActions(box);return}
 const groups=new Map();rows.forEach(r=>{const k=r.sessionId||r.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
 let entries=[...groups.entries()].map(([id,rs])=>({id,rs,stamp:Math.max(...rs.map(r=>+new Date(r.at)||0))}));entries.sort((a,b)=>(data.ui.historySort==='old'?1:-1)*(a.stamp-b.stamp));
 box.innerHTML=entries.map(({id,rs})=>{const sorted=rs.slice().sort((a,b)=>new Date(a.at)-new Date(b.at)),first=sorted[0],last=sorted.at(-1),three=!!first.threePlayer,n1=first.team1.map(pname).join(' + '),n2=first.team2.map(pname).join(' + '),when=new Date(first.at).toLocaleString('de-AT',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}),status=roundStatusForSession(id),played=sorted.filter(r=>!isCorrection(r)).length,corrections=sorted.length-played,counts=`${played} ${played===1?'Runde':'Runden'}${corrections?` · ${corrections} Korrektur${corrections===1?'':'en'}`:''}`;let result=status.label;if(status.type==='win')result=`Gewonnen: ${status.winner===1?n1:n2}`;if(status.type==='win3')result=`Gewonnen: ${(status.winnerPlayerIds||[]).map(pname).join(' + ')||'—'}`;const board=(data.pausedGames||[]).find(x=>String(x.sessionId)===String(id))?.board||data.endedSessions.find(x=>x.sessionId===id)?.board||last.afterBoard,bombs=!three&&board?.bommerl?.length===2?`${board.bommerl[0]} : ${board.bommerl[1]} Bommerl`:'',paused=(data.pausedGames||[]).find(x=>String(x.sessionId)===String(id)),resume=paused?`<button class="btn good" data-resume-game="${esc(paused.id)}" type="button">Fortsetzen</button>`:'',undo=latestRoundCanResume(id)?`<button class="btn secondary" data-session-undo="${esc(id)}" type="button">Letzte Runde zurück</button>`:'',title=three?(first.players||[...new Set([...first.team1,...first.team2])]).map(pname).join(' · '):`${n1} vs. ${n2}`;return`<details class="seriesGroup" ${id===data.sessionId&&data.started?'open':''}><summary><div><strong>${esc(title)}</strong><span>${esc(first.profileName||'Regelprofil')} · ${when} · ${counts}</span></div><div class="seriesResult ${status.type==='manual'?'manual':''}">${esc(result)}${bombs?`<small>${esc(bombs)}</small>`:''}</div></summary><div class="seriesRounds"><div class="historyToolRow">${resume}${undo}<button class="btn secondary replayBtn" type="button" data-replay="${esc(id)}">Replay</button><button class="btn danger" data-session-delete="${esc(id)}" type="button">Partie löschen</button></div>${sorted.map(r=>roundCard(r,true)).join('')}</div></details>`}).join('');bindHistoryActions(box);
}

function periodMatch(x,period){if(!period||period==='all')return true;const t=new Date(x.at),now=new Date();if(period==='today')return t.toDateString()===now.toDateString();return now-t<=Number(period)*86400000}
function statRounds(){return window.StatRecords.rows(data.rounds,data.statisticAdjustments).filter(r=>matchesProfile(r,data.ui.statsProfile)&&periodMatch(r,data.ui.statsPeriod)&&(data.ui.statsScope!=='current'||(data.started&&r.sessionId===data.sessionId)))}
function statsEditorState(){return{players:clone(data.players),profiles:clone(data.profiles),rows:window.StatRecords.rows(data.rounds,data.statisticAdjustments,true),ui:clone(data.ui),activeProfileId:data.activeProfileId}}
function commitStatistics(action){
 if(!action||typeof action!=='object')return{ok:false,error:'Die Änderung fehlt.'};
 const before=clone(data.statisticAdjustments),state=window.StatRecords.normalize(before),id=String(action.id||''),base=window.StatRecords.rows(data.rounds,state,true).find(r=>String(r.id)===id);
 if(action.type==='save'){
  if(id&&!base)return{ok:false,error:'Dieser Eintrag existiert nicht mehr. Bitte die Liste neu öffnen.'};
  const result=window.StatRecords.makeRecord(action.record,{players:data.players,profiles:data.profiles,base,id:id||'stat_'+uid()});
  if(!result.ok)return result;
  if(!base||base.statsManual){state.added=state.added.filter(r=>r.id!==result.record.id);state.added.unshift({...result.record,statsManual:true})}
  else{state.overrides=state.overrides.filter(r=>r.sourceRoundId!==id);state.overrides.push({sourceRoundId:id,record:result.record})}
 }else{
  if(!base)return{ok:false,error:'Dieser Eintrag existiert nicht mehr.'};
  if(action.type==='delete'&&base.statsManual)state.added=state.added.filter(r=>r.id!==id);
  else if(action.type==='exclude'&&!base.statsManual)state.excludedRoundIds=[...new Set([...state.excludedRoundIds,id])];
  else if(action.type==='restore'&&!base.statsManual)state.excludedRoundIds=state.excludedRoundIds.filter(key=>key!==id);
  else if(action.type==='reset'&&!base.statsManual){state.overrides=state.overrides.filter(r=>r.sourceRoundId!==id);state.excludedRoundIds=state.excludedRoundIds.filter(key=>key!==id)}
  else return{ok:false,error:'Diese Aktion passt nicht zu diesem Eintrag.'};
 }
 data.statisticAdjustments=state;
 if(!save()){data.statisticAdjustments=before;return{ok:false,error:'Speichern fehlgeschlagen. Die Statistik wurde nicht geändert. Deine Eingabe bleibt erhalten.'}}
 renderStats();renderPlayers();toast('Statistik gespeichert');return{ok:true};
}
function statSeries(){return data.series.filter(s=>matchesProfile(s,data.ui.statsProfile)&&periodMatch(s,data.ui.statsPeriod)&&(data.ui.statsScope!=='current'||(data.started&&s.sessionId===data.sessionId)))}
function statEnded(){return data.endedSessions.filter(s=>matchesProfile(s,data.ui.statsProfile)&&periodMatch(s,data.ui.statsPeriod)&&(data.ui.statsScope!=='current'||(data.started&&s.sessionId===data.sessionId)))}
function sideOf(x,pid){if(x.team1?.includes(pid))return 1;if(x.team2?.includes(pid))return 2;return 0}
function populateStatsFilters(){const sp=$('statsProfile');sp.innerHTML='<option value="all">Alle Regelprofile</option>'+profileChoices().map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');if(data.ui.statsProfile!=='all'&&!profileChoices().some(p=>p.id===data.ui.statsProfile))data.ui.statsProfile='all';sp.value=data.ui.statsProfile;$('statsPeriod').value=data.ui.statsPeriod;$('statsSort').value=data.ui.statsSort;$('statsScope').value=data.ui.statsScope}
function allPlayerTotals(){
 const rounds=window.StatRecords.rows(data.rounds,data.statisticAdjustments);
 const applyTotals=PlayerTotals.summarize(data.series,data.rounds.filter(r=>!isCorrection(r)),data.playerOffsets);
 return window.AnnouncementStats.compute({rounds,players:data.players,profiles:data.profiles,applyTotals}).players
  .sort((a,b)=>a.archived-b.archived||a.name.localeCompare(b.name,'de-AT'));
}
function savePlayerTotals(id,delta){
 if(!player(id))return false;
 const previous=data.playerOffsets;
 data.playerOffsets=previous.filter(row=>row.id!==id);
 if(Object.keys(delta).length)data.playerOffsets.push({id,delta});
 if(!save()){data.playerOffsets=previous;return false}
 renderStats();renderPlayers();toast('Spielerbilanz gespeichert');return true;
}
function renderStats(){
 populateStatsFilters();$('statsFilterCard').classList.toggle('hidden',!data.ui.statsFilters);$('statsFilterToggle').textContent=data.ui.statsFilters?'Filter schließen':'Filter';$$('[data-stats]').forEach(b=>b.classList.toggle('active',b.dataset.stats===data.ui.statsTab));$$('[data-stats-pane]').forEach(p=>p.classList.toggle('hidden',p.dataset.statsPane!==data.ui.statsTab));
 const rounds=statRounds(),eventRounds=data.rounds.filter(r=>!isCorrection(r)&&matchesProfile(r,data.ui.statsProfile)&&periodMatch(r,data.ui.statsPeriod)&&(data.ui.statsScope!=='current'||(data.started&&r.sessionId===data.sessionId))),series=statSeries(),ended=statEnded();
 const overall=data.ui.statsScope==='all'&&data.ui.statsPeriod==='all'&&data.ui.statsProfile==='all';
 const applyTotals=PlayerTotals.summarize(series,eventRounds,overall?data.playerOffsets:[]);
 const personalStats=window.AnnouncementStats.render({rounds,players:data.players,profiles:data.profiles,ui:data.ui,applyTotals});
 $('balanceNote').textContent=overall?(data.playerOffsets.length?'Korrigierte Gesamtwerte sind markiert.':''):'Bei aktiven Filtern siehst du die erfassten Werte ohne persönliche Gesamtkorrektur.';
 const total=rounds.reduce((s,r)=>s+roundPoints(r),0);$('totalRounds').textContent=rounds.length;$('totalSeries').textContent=series.length;$('totalEnded').textContent=ended.length;$('totalPoints').textContent=fmt(total);$('avgPoints').textContent=rounds.length?fmt(total/rounds.length):'0';
 const types=Object.create(null);rounds.forEach(r=>{const k=r.type||'Unbekannt';types[k]??={count:0,points:0};types[k].count++;types[k].points+=roundPoints(r)});const typeEntries=Object.entries(types).sort((a,b)=>b[1].count-a[1].count);$('topGame').textContent=typeEntries[0]?.[0]||'—';$('typeStats').innerHTML=typeEntries.map(([k,v])=>`<div class="stat"><span>${esc(k)}<br><span class="small">${fmt(v.points)} Punkte gesamt</span></span><strong>${v.count}×</strong></div>`).join('')||'<div class="small">Noch keine Daten.</div>';
 const numberLabel=new Intl.NumberFormat('de-AT',{maximumFractionDigits:3});
 const count=(n,one,many)=>n+' '+(n===1?one:many);
 const wins=(won,lost)=>count(won,'Sieg','Siege')+' · '+count(lost,'Niederlage','Niederlagen');
 const pdata=personalStats.players.map(p=>{
  const games=p.seriesWins+p.seriesLosses;
  return {...p,games,rate:games?p.seriesWins/games:0};
 }).filter(x=>x.participations||x.games||x.adjusted||x.given||x.taken);
 const sort=data.ui.statsSort;
 pdata.sort((a,b)=>sort==='wins'?b.seriesWins-a.seriesWins||b.roundWins-a.roundWins:sort==='rate'?b.rate-a.rate:sort==='points'?b.pointsWon-a.pointsWon:b.participations-a.participations);
 $('playerStats').innerHTML=pdata.map(x=>`<div class="stat richStat balanceRow"><div>
  <button class="playerStatsName" data-open-player-stats="${esc(x.id)}" type="button">${esc(x.name)} ↗</button>
  ${x.adjusted?'<span class="balanceBadge">Korrigiert</span>':''}
  <div class="small">${count(x.games,'Partie','Partien')} · ${wins(x.seriesWins,x.seriesLosses)}<br>
  ${count(x.participations,'Runde','Runden')} · ${wins(x.roundWins,x.roundLosses)}<br>
  +${numberLabel.format(x.pointsWon)} / −${numberLabel.format(x.pointsLost)} Punkte · Bilanz ${numberLabel.format(x.net)}<br>
  Bommerl · ${x.given} verteilt / ${x.taken} erhalten</div></div>
  <div class="balanceTools"><strong>${x.games?Math.round(x.rate*100)+'%':'—'}</strong>
  <button type="button" aria-label="Bilanz von ${esc(x.name)} bearbeiten" data-edit-balance="${esc(x.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4"/></svg></button></div>
  </div>`).join('')||'<div class="small">Noch keine Daten.</div>';
 const teams=Object.create(null);rounds.forEach(r=>[[r.team1,1],[r.team2,2]].forEach(([arr,side])=>{const k=[...arr].sort().join('|');teams[k]??={arr,rounds:0,wins:0,pts:0,series:0,seriesWins:0};teams[k].rounds++;if(r.winner===side){teams[k].wins++;teams[k].pts+=roundPoints(r)}}));series.forEach(s=>[[s.team1,1],[s.team2,2]].forEach(([arr,side])=>{const k=[...arr].sort().join('|');teams[k]??={arr,rounds:0,wins:0,pts:0,series:0,seriesWins:0};teams[k].series++;if(s.winner===side)teams[k].seriesWins++}));$('teamStats').innerHTML=Object.values(teams).sort((a,b)=>b.seriesWins-a.seriesWins||b.rounds-a.rounds).map(t=>`<div class="stat richStat"><span><strong>${t.arr.map(id=>esc(pname(id))).join(' + ')}</strong><br><span class="small">${t.rounds} Runden · ${t.wins} Rundensiege · ${fmt(t.pts)} Punkte<br>${t.series} Partien · ${t.seriesWins} Partiesiege</span></span><strong>${t.series?Math.round(t.seriesWins/t.series*100)+'%':'—'}</strong></div>`).join('')||'<div class="small">Noch keine Daten.</div>';
 const profs=Object.create(null);rounds.forEach(r=>{const key=r.profileId?`id:${r.profileId}`:`name:${r.profileName||'Unbekannt'}`;profs[key]??={id:r.profileId||null,name:r.profileName||'Unbekannt',rounds:0,points:0};profs[key].rounds++;profs[key].points+=roundPoints(r)});$('profileStats').innerHTML=Object.values(profs).sort((a,b)=>b.rounds-a.rounds).map(v=>{const current=v.id?data.profiles.find(p=>p.id===String(v.id)):null,name=current?.name||v.name;return`<div class="stat"><span>${esc(name)}<br><span class="small">${fmt(v.points)} Punkte</span></span><strong>${v.rounds} Runden</strong></div>`}).join('')||'<div class="small">Noch keine Daten.</div>';
 window.StatsEditor?.render();
}

function statsPlayerUsed(id){return data.playerOffsets.some(row=>row.id===id)||window.StatRecords.rows(data.rounds,data.statisticAdjustments,true).some(r=>r.team1.includes(id)||r.team2.includes(id))}
function renderPlayers(){const list=$('playerList');if(!data.players.length){list.innerHTML='<div class="small">Noch keine Spieler.</div>';return}list.innerHTML=data.players.map(p=>{const used=statsPlayerUsed(p.id)||data.rounds.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id))||data.series.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id))||data.endedSessions.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id));return`<div class="playerManage ${p.archived?'archived':''}" data-player="${esc(p.id)}"><div class="playerIdentity"><button class="playerStatsName" data-open-player-stats="${esc(p.id)}" type="button">${esc(p.name)} ↗</button>${p.archived?'<span class="pill">Archiviert</span>':''}</div><div class="playerActions"><button class="btn secondary renamePlayer" type="button">Umbenennen</button><button class="btn secondary archivePlayer" type="button">${p.archived?'Aktivieren':'Archivieren'}</button>${!used?'<button class="btn danger deletePlayer" type="button">Löschen</button>':''}</div></div>`}).join('');$$('[data-player]',list).forEach(row=>{const p=player(row.dataset.player),used=statsPlayerUsed(p.id)||data.rounds.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id))||data.series.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id))||data.endedSessions.some(r=>r.team1.includes(p.id)||r.team2.includes(p.id));row.querySelector('.renamePlayer').onclick=()=>{const n=prompt('Neuer Spielername:',p.name)?.trim();if(!n||n===p.name)return;if(data.players.some(x=>x.id!==p.id&&x.name.toLowerCase()===n.toLowerCase()))return alert('Name existiert bereits.');p.name=n;save();renderAll()};row.querySelector('.archivePlayer').onclick=()=>{if(!p.archived&&data.started&&data.active.includes(p.id))return alert('Dieser Spieler ist im aktiven Spiel. Beende oder ändere zuerst das Setup.');p.archived=!p.archived;if(p.archived){data.active=data.active.filter(x=>x!==p.id);data.team1=data.team1.filter(x=>x!==p.id);if(data.startDealerId===p.id)data.startDealerId=data.active[0]||null}save();renderAll()};if(!used)row.querySelector('.deletePlayer')?.addEventListener('click',()=>{if(!confirm(`„${p.name}“ wirklich löschen?`))return;data.players=data.players.filter(x=>x.id!==p.id);data.active=data.active.filter(x=>x!==p.id);data.team1=data.team1.filter(x=>x!==p.id);save();renderAll()})})}

function loadRuleDraft(id=data.ui.ruleProfileId||data.activeProfileId){const p=data.profiles.find(x=>x.id===id)||data.profiles[0];data.ui.ruleProfileId=p.id;ruleDraft=clone(p);ruleDirty=false;renderRuleEditor()}
function markDirty(){ruleDirty=true}
function renderRuleEditor(){
 if(!ruleDraft)loadRuleDraft(data.activeProfileId);const d=ruleDraft;$('profileSelect').innerHTML=data.profiles.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');$('profileSelect').value=d.id;$('rName').value=d.name;$('rPlayers').value=d.players;$('rTeamSize').value=d.teamSize;$('rScoreMode').value=d.scoreMode;$('rLimit').value=d.limit;$('rBommerl').value=d.bommerl;$('rNormalPoints').value=d.normalPoints.join(',');$('rLimitLabel').textContent=d.scoreMode==='down'?'Startpunkte':'Punkteziel';const locked=data.started&&d.id===data.activeProfileId;$('activeRuleLock').classList.toggle('hidden',!locked);$('saveProfile').disabled=locked;
 $('modifierEditor').innerHTML=d.modifiers.length?d.modifiers.map((m,i)=>`<div class="modifierRow" data-mod="${i}"><input class="modName" maxlength="28" value="${esc(m.name)}"><select class="modOp"><option value="multiply" ${m.operation==='multiply'?'selected':''}>× Faktor</option><option value="add" ${m.operation==='add'?'selected':''}>+ Punkte</option></select><input class="modValue" type="number" min="0" step="0.1" value="${m.value}"><select class="modRound"><option value="none" ${m.rounding==='none'?'selected':''}>exakt</option><option value="ceil" ${m.rounding==='ceil'?'selected':''}>aufrunden</option><option value="floor" ${m.rounding==='floor'?'selected':''}>abrunden</option><option value="round" ${m.rounding==='round'?'selected':''}>runden</option></select><button class="btn danger modifierDelete" type="button">×</button></div>`).join(''):'<div class="small">Nur „Normal“ ist aktiv.</div>';
 $$('.modifierRow').forEach(row=>{const i=Number(row.dataset.mod);row.querySelector('.modName').oninput=e=>{d.modifiers[i].name=e.target.value;markDirty()};row.querySelector('.modOp').onchange=e=>{d.modifiers[i].operation=e.target.value;markDirty()};row.querySelector('.modValue').oninput=e=>{d.modifiers[i].value=e.target.value===''?NaN:Number(e.target.value);markDirty()};row.querySelector('.modRound').onchange=e=>{d.modifiers[i].rounding=e.target.value;markDirty()};row.querySelector('.modifierDelete').onclick=()=>{const id=d.modifiers[i].id;d.modifiers.splice(i,1);d.announcements.forEach(a=>a.allowedModifierIds=a.allowedModifierIds.filter(x=>x!==id));markDirty();renderRuleEditor()}});
 $('announcementEditor').innerHTML=d.announcements.length?d.announcements.map((a,i)=>`<div class="announceEditorRow" data-ann="${i}"><div class="announceMain"><input class="annName" maxlength="35" value="${esc(a.name)}"><input class="annPoints" type="number" min="0.1" step=".5" value="${a.points}"><button class="btn danger annDelete" type="button">×</button></div><details class="announceAllowed"><summary>Erlaubte Wertungen <span class="small">${a.allowedModifierIds.length?esc(d.modifiers.filter(m=>a.allowedModifierIds.includes(m.id)).map(m=>m.name).join(', ')):'nur Normal'}</span></summary><div class="modifierChecks">${d.modifiers.map(m=>`<label class="check"><input class="annMod" type="checkbox" value="${esc(m.id)}" ${a.allowedModifierIds.includes(m.id)?'checked':''}> ${esc(m.name)}</label>`).join('')||'<span class="small">Keine zusätzlichen Wertungen.</span>'}</div></details></div>`).join(''):'<div class="small">Keine zusätzlichen Ansagen. „Normal“ ist immer vorhanden.</div>';
 $$('.announceEditorRow').forEach(row=>{const i=Number(row.dataset.ann);row.querySelector('.annName').oninput=e=>{d.announcements[i].name=e.target.value;markDirty()};row.querySelector('.annPoints').oninput=e=>{d.announcements[i].points=e.target.value===''?NaN:Number(e.target.value);markDirty()};row.querySelector('.annDelete').onclick=()=>{d.announcements.splice(i,1);markDirty();renderRuleEditor()};$$('.annMod',row).forEach(c=>c.onchange=()=>{d.announcements[i].allowedModifierIds=$$('.annMod:checked',row).map(x=>x.value);markDirty();const summary=row.querySelector('.announceAllowed summary .small');if(summary){const names=d.modifiers.filter(m=>d.announcements[i].allowedModifierIds.includes(m.id)).map(m=>m.name);summary.textContent=names.length?names.join(', '):'nur Normal'}})});
}
function syncRuleBasics(){if(!ruleDraft)return;ruleDraft.name=$('rName').value.trim();ruleDraft.players=Math.max(2,Math.min(4,Number($('rPlayers').value)||4));ruleDraft.teamSize=Math.max(1,Math.min(ruleDraft.players-1,Number($('rTeamSize').value)||1));ruleDraft.scoreMode=$('rScoreMode').value==='up'?'up':'down';ruleDraft.limit=Math.max(1,Number($('rLimit').value)||1);ruleDraft.bommerl=Math.max(0,Number($('rBommerl').value)||0);const pts=$('rNormalPoints').value.split(',').map(x=>Number(x.trim())).filter(n=>Number.isFinite(n)&&n>0);ruleDraft.normalPoints=[...new Set(pts)]}
function validateRuleDraft(){
 if(!ruleDraft)return'Kein Regelprofil ausgewählt.';
 if(!ruleDraft.name.trim())return'Das Regelprofil braucht einen Namen.';
 if(!ruleDraft.normalPoints.length)return'Mindestens einen Wert für normales Spiel eintragen.';
 const modNames=new Set();for(const m of ruleDraft.modifiers){const name=String(m.name||'').trim().toLowerCase();if(!name)return'Jede Wertung braucht einen Namen.';if(modNames.has(name))return'Wertungsnamen dürfen nicht doppelt vorkommen.';modNames.add(name);const v=Number(m.value);if(!Number.isFinite(v))return'Jede Wertung braucht einen gültigen Zahlenwert.';if(m.operation==='multiply'&&v<=0)return'Ein Faktor muss größer als 0 sein.';if(m.operation==='add'&&v<0)return'Zusatzpunkte dürfen nicht negativ sein.'}
 const annNames=new Set();for(const a of ruleDraft.announcements){const name=String(a.name||'').trim().toLowerCase();if(!name)return'Jede Ansage braucht einen Namen.';if(annNames.has(name))return'Ansagen dürfen nicht doppelt vorkommen.';annNames.add(name);if(!Number.isFinite(Number(a.points))||Number(a.points)<=0)return'Ansage-Punkte müssen größer als 0 sein.'}
 return'';
}
function saveProfile(){if(!ruleDraft)return;syncRuleBasics();const old=data.profiles.find(p=>p.id===ruleDraft.id);if(!old)return;if(data.started&&old.id===data.activeProfileId)return alert('Das aktive Regelprofil ist während eines laufenden Spiels gesperrt.');const validation=validateRuleDraft();if(validation)return alert(validation);const changedStructure=old.players!==ruleDraft.players||old.teamSize!==ruleDraft.teamSize||old.scoreMode!==ruleDraft.scoreMode||old.limit!==ruleDraft.limit||old.bommerl!==ruleDraft.bommerl;if(changedStructure&&(data.pausedGames||[]).some(g=>String(g.activeProfileId||g.profileId)===String(old.id)))return alert('Dieses Regelprofil wird in einer pausierten Partie verwendet. Setze oder verwirf diese Partie zuerst.');const i=data.profiles.findIndex(p=>p.id===ruleDraft.id);data.profiles[i]=migrateProfile(clone(ruleDraft));if(ruleDraft.id===data.activeProfileId&&changedStructure){data.active=[];data.team1=[];data.startDealerId=null;data.board=blankBoard()}save();ruleDirty=false;renderAll();loadRuleDraft(ruleDraft.id);toast('Regelprofil gespeichert')}
function newProfile(){if(ruleDirty&&!confirm('Ungespeicherte Änderungen verwerfen?'))return;const p=clone(profile());p.id=uid();p.name='Neues Regelprofil';data.profiles.push(migrateProfile(p));save();loadRuleDraft(p.id);renderAll()}
function duplicateProfile(){if(!ruleDraft)return;syncRuleBasics();const p=migrateProfile(clone(ruleDraft));p.id=uid();p.name=(p.name||'Regelprofil')+' Kopie';const idMap=new Map();p.modifiers=p.modifiers.map(m=>{const oldId=m.id,newId='m_'+uid();idMap.set(oldId,newId);return{...m,id:newId}});p.announcements=p.announcements.map(a=>({...a,allowedModifierIds:a.allowedModifierIds.map(id=>idMap.get(id)).filter(Boolean)}));data.profiles.push(p);save();loadRuleDraft(p.id);renderAll()}
function deleteProfile(){if(!ruleDraft||data.profiles.length<=1)return alert('Mindestens ein Regelprofil muss bleiben.');if(data.started&&ruleDraft.id===data.activeProfileId)return alert('Das aktive Regelprofil kann während eines laufenden Spiels nicht gelöscht werden.');if((data.pausedGames||[]).some(g=>String(g.activeProfileId||g.profileId)===String(ruleDraft.id)))return alert('Dieses Regelprofil wird in einer pausierten Partie verwendet. Setze oder verwirf diese Partie zuerst.');if(!confirm(`Profil „${ruleDraft.name}“ löschen?`))return;data.profiles=data.profiles.filter(p=>p.id!==ruleDraft.id);if(data.activeProfileId===ruleDraft.id){data.activeProfileId=data.profiles[0].id;data.active=[];data.team1=[];data.startDealerId=null;data.board=blankBoard()}save();loadRuleDraft(data.activeProfileId);renderAll()}

function downloadText(name,text,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportBackup(){downloadText(`schnapsen-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({format:'schnapsen-tracker-backup',version:13,exportedAt:nowIso(),data},null,2),'application/json')}
function importBackupFile(file){const reader=new FileReader();reader.onload=()=>{try{const raw=JSON.parse(reader.result),incoming=raw.data||raw;if(!incoming||!Array.isArray(incoming.players)||!Array.isArray(incoming.profiles)||!Array.isArray(incoming.rounds))throw Error();const prepared=normalizeData(incoming);prepared.roundDraft=null;if(!confirm('Backup importieren und aktuelle lokale Daten ersetzen?'))return;const previous=data;data=prepared;if(!save()){data=previous;alert('Import nicht gespeichert. Deine bisherigen Daten bleiben erhalten.');return}ruleDraft=null;selectedGame='__normal';selectedModifier='base';selectedDeclarer=null;selectedFlecker=null;selectedDoubleFlecker=null;selectedHalver=null;renderAll();loadRuleDraft(data.activeProfileId);toast('Backup importiert')}catch{alert('Ungültiges Schnapsen-Backup.')}};reader.readAsText(file)}
function csvCell(v){return`"${String(v??'').replaceAll('"','""')}"`}
function roleCsvPoints(r,role){const outcome=window.AnnouncementStats.roleOutcome(r,role);return outcome.known?(outcome.signedPoints>0?'+':'')+fmt(outcome.signedPoints):''}
function exportCsv(){const header=['Datum','Regelprofil','Seite 1','Seite 2','Geber','Ansage','Wertung','Punkte','Gewinner','Vorher','Erreicht','Danach','Bommerl','Partiesieg','Ansager','Gefleckt von','Doppelfleck von','Halbiert von','Regelwert','Persönlicher Gewinnabzug 3er','Herkunft','Statistikstatus','Ansager Bilanz','Flecker Bilanz','Doppelflecker Bilanz','Halbierer Bilanz'];const rows=[...window.StatRecords.rows(data.rounds,data.statisticAdjustments,true),...data.rounds.filter(isCorrection)].sort((a,b)=>new Date(a.at)-new Date(b.at)).map(r=>{const n1=r.team1.map(pname).join(' + '),n2=r.team2.map(pname).join(' + '),corr=isCorrection(r);return[r.at,r.profileName,n1,n2,r.dealerId?pname(r.dealerId):'',r.type,corr?correctionText(r,n1,n2):r.modifier,corr?r.points:roundPoints(r),corr?'':(r.winner===1?n1:r.winner===2?n2:''),scorePair(r.beforeBoard),scorePair(r.reachedBoard||r.afterBoard),scorePair(r.afterBoard),r.bommerlTo?(bommerlCount(r)>1?`${r.bommerlTo} x${bommerlCount(r)}`:r.bommerlTo):'',r.seriesWinner||'',corr?'':(r.declarerId?pname(r.declarerId):''),corr?'':(r.fleckerId?pname(r.fleckerId):''),corr?'':(r.doubleFleckerId?pname(r.doubleFleckerId):''),corr?'':(r.halverId?pname(r.halverId):''),corr?'':r.points,corr?'':individualScoreText(r),r.statsManual?'Manuell ergänzt':r.statsEditState==='edited'?'Statistik korrigiert':'Gespielte Runde',corr?'Punktekorrektur':r.statsEditState==='excluded'?'Ausgeschlossen':'In Auswertung',...['declarations','flecks','doubleFlecks','halves'].map(role=>corr?'':roleCsvPoints(r,role))]});downloadText(`schnapsen-verlauf-${new Date().toISOString().slice(0,10)}.csv`,'\uFEFF'+[header,...rows].map(row=>row.map(csvCell).join(';')).join('\n'),'text/csv;charset=utf-8')}
function toast(text){let t=document.createElement('div');t.textContent=text;t.style.cssText='position:fixed;left:50%;bottom:95px;pointer-events:none;transform:translateX(-50%);z-index:120;background:#111;color:#fff;border:1px solid rgba(255,255,255,.36);border-radius:999px;padding:8px 12px;font:700 12px system-ui;box-shadow:0 12px 30px rgba(0,0,0,.45)';document.body.appendChild(t);setTimeout(()=>t.remove(),1600)}

function showPage(page){data.ui.page=page;save();renderNavigation();window.scrollTo({top:0,behavior:'smooth'})}
function renderNavigation(){if(!['game','score','history','stats','more'].includes(data.ui.page))data.ui.page='game';const page=data.ui.page;$$('.page').forEach(p=>p.classList.add('hidden'));$('page-'+page)?.classList.remove('hidden');$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));if(page==='more')renderMore();if(page==='stats')renderStats();if(page==='history')renderHistory();if(page==='score')renderScore();renderRoundReceipt()}
function renderMore(){$$('[data-more]').forEach(b=>b.classList.toggle('active',b.dataset.more===data.ui.more));$$('[data-more-pane]').forEach(p=>p.classList.toggle('hidden',p.dataset.morePane!==data.ui.more));if(data.ui.more==='rules'){if(!ruleDraft)loadRuleDraft(data.activeProfileId);renderRuleTabs()}if(data.ui.more==='players')renderPlayers()}
function renderRuleTabs(){$$('[data-rules]').forEach(b=>b.classList.toggle('active',b.dataset.rules===data.ui.rulesTab));$$('[data-rules-pane]').forEach(p=>p.classList.toggle('hidden',p.dataset.rulesPane!==data.ui.rulesTab));renderRuleEditor()}
function openGameMenu(){$('gameActions').classList.remove('hidden');document.body.classList.add('bodyNoScroll');renderGameMenu()}
function closeGameMenu(){$('gameActions').classList.add('hidden');document.body.classList.remove('bodyNoScroll');closeCorrectionPanel()}
function renderGameMenu(){$('editGameSetup').disabled=!data.started;$('undoRound').disabled=!data.started||!latestInGame();$('openCorrection').disabled=!data.started||data.board.over;$('pauseGame').disabled=!data.started||data.board.over;$('newSeries').disabled=!data.started;$('endGame').disabled=!data.started||data.board.over;renderCorrectionPanel()}

function renderAll(){normalizeData(data);renderProfiles();renderSetup();renderPausedGames();renderRoundPage();renderScore();renderHistory();renderStats();renderPlayers();if(!ruleDraft)loadRuleDraft(data.ui.ruleProfileId||data.activeProfileId);else renderRuleEditor();renderNavigation();renderGameMenu();renderRoundReceipt()}

function openHighlights(id,poster=false){
 // Immer die gesamte Partie auswerten, auch wenn im Verlauf ein Filter aktiv ist.
 const rows=data.rounds.filter(r=>String(r.sessionId||r.id)===String(id)).reverse();
 const result=data.series.find(s=>String(s.sessionId)===String(id));
 Highlights.open({rows,result,pname,roundPoints,isCorrection,fmt,poster});
}
function bind(){
 PlayerTotals.bind(allPlayerTotals,savePlayerTotals);
 Highlights.bindRule(()=>data.dealerRule||'off',mode=>{
  const previous=data.dealerRule;
  data.dealerRule=mode;
  if(save())return true;
  data.dealerRule=previous;
  return false;
 });
 $('drawDealer').onclick=()=>Highlights.draw(data.active.map(pname),index=>{
  const selector=$('startDealer');
  selector.value=data.active[index];
  selector.dispatchEvent(new Event('change'));
 },data.dealerRule);
 $('liveReplay').onclick=$('finalReplay').onclick=()=>openHighlights(data.sessionId);
 $('finalPoster').onclick=()=>openHighlights(data.sessionId,true);
 $('history').addEventListener('click',e=>{
  const button=e.target.closest('[data-replay]');
  if(button)openHighlights(button.dataset.replay);
 });
 $('fillGuests').onclick=fillGuests;
 $('shuffleTeams').onclick=shuffleTeams;
 $('clearSelection').onclick=()=>{data.active=[];data.team1=[];refreshLineup()};
 $('confirmRound').onchange=e=>{data.ui.confirmRound=e.target.checked;save()};
 $('quickUndo').onclick=$('resultUndo').onclick=undoRound;
 $('changeTeams').onclick=()=>showPage('game');
 $('rematch').onclick=()=>{
  if(!latestRoundCanResume())return;
  startGame(currentDealer());
 };
 document.addEventListener('click',e=>{if(e.target.closest?.('#announcementButtons button,#normalPointsButtons button,#modifierButtons button,#threeDeclarerButtons button'))roundInputRevision++},true);
 document.addEventListener('change',e=>{if(['gameType','modifierType','roundDeclarer','roundFlecker','roundDoubleFlecker','roundHalver'].includes(e.target.id))roundInputRevision++},true);
 $('receiptToHistory').onclick=()=>openRoundHistory(data.started);
 $('historySearch').oninput=()=>{renderHistory();renderRoundReceipt()};
 $('quickProfile').onchange=e=>{if(data.started){e.target.value=data.activeProfileId;return}if(ruleDirty&&!confirm('Ungespeicherte Regeländerungen verwerfen?')){e.target.value=data.activeProfileId;return}data.activeProfileId=e.target.value;
 data.active=data.active.slice(0,profile().players);
 data.team1=profile().players===2&&data.active.length===2?[data.active[0]]:[];
 if(!data.active.includes(data.startDealerId))data.startDealerId=data.active[0]||null;
 data.board=blankBoard();selectedGame='__normal';selectedModifier='base';selectedNormal=profile().normalPoints[0]||1;selectedDeclarer=null;selectedFlecker=null;selectedDoubleFlecker=null;selectedHalver=null;data.roundDraft=null;save();ruleDraft=null;renderAll()};
 $('goRules').onclick=()=>{data.ui.more='rules';data.ui.rulesTab='profile';if(!ruleDirty)loadRuleDraft(profile().id);showPage('more')};$('startGame').onclick=()=>startGame();$('compactToScore').onclick=()=>showPage('score');$('scoreToGame').onclick=()=>showPage('game');$('scoreToHistory').onclick=()=>showPage('history');$('win1').onclick=()=>addRound(1);$('win2').onclick=()=>addRound(2);$$('.gameMenuOpen').forEach(b=>b.onclick=openGameMenu);$('closeGameMenu').onclick=closeGameMenu;$('gameActions').onclick=e=>{if(e.target===$('gameActions'))closeGameMenu()};$('editGameSetup').onclick=editSetup;$('undoRound').onclick=()=>{closeGameMenu();undoRound()};$('openCorrection').onclick=openCorrectionPanel;$('closeCorrection').onclick=closeCorrectionPanel;$$('[data-correct-side]').forEach(b=>b.onclick=()=>applyCorrection(b.dataset.correctSide,b.dataset.correctDelta));$$('[data-correct-custom]').forEach(b=>b.onclick=()=>customCorrection(b.dataset.correctCustom,b.dataset.correctDir));$('pauseGame').onclick=pauseGame;$('newSeries').onclick=newSeries;$('endGame').onclick=endGame;
 $$('[data-page]').forEach(b=>b.onclick=()=>showPage(b.dataset.page));$$('[data-more]').forEach(b=>b.onclick=()=>{data.ui.more=b.dataset.more;save();renderMore();window.scrollTo({top:0,behavior:'smooth'})});$$('[data-stats]').forEach(b=>b.onclick=()=>{data.ui.statsTab=b.dataset.stats;save();renderStats()});$$('[data-rules]').forEach(b=>b.onclick=()=>{syncRuleBasics();data.ui.rulesTab=b.dataset.rules;save();renderRuleTabs()});
 $('historyFilterToggle').onclick=()=>{data.ui.historyFilters=!data.ui.historyFilters;save();renderHistory()};['historyProfile','historyPlayer','historyType','historySort','historyView'].forEach(id=>$(id).onchange=e=>{data.ui[id]=e.target.value;save();renderHistory()});$('historyCurrent').onchange=e=>{data.ui.historyCurrent=e.target.checked;save();renderHistory()};$('clearHistoryFilters').onclick=()=>{$('historySearch').value='';Object.assign(data.ui,{historyProfile:'all',historyPlayer:'all',historyType:'all',historySort:'new',historyView:'games',historyCurrent:false});save();renderHistory()};
 $('statsFilterToggle').onclick=()=>{data.ui.statsFilters=!data.ui.statsFilters;save();renderStats()};['statsProfile','statsPeriod','statsSort','statsScope'].forEach(id=>$(id).onchange=e=>{data.ui[id]=e.target.value;save();renderStats()});
 $('addPlayer').onclick=()=>addPlayerFrom('newPlayer');$('newPlayer').onkeydown=e=>{if(e.key==='Enter')$('addPlayer').click()};$('setupAddPlayer').onclick=()=>addPlayerFrom('setupNewPlayer');$('setupNewPlayer').onkeydown=e=>{if(e.key==='Enter')$('setupAddPlayer').click()};
 $('profileSelect').onchange=e=>{if(ruleDirty&&!confirm('Ungespeicherte Änderungen verwerfen?')){e.target.value=ruleDraft.id;return}loadRuleDraft(e.target.value)};['rName','rPlayers','rTeamSize','rLimit','rBommerl','rNormalPoints'].forEach(id=>$(id).oninput=()=>{syncRuleBasics();markDirty()});$('rScoreMode').onchange=()=>{syncRuleBasics();$('rLimitLabel').textContent=ruleDraft.scoreMode==='down'?'Startpunkte':'Punkteziel';markDirty()};$('saveProfile').onclick=saveProfile;$('newProfile').onclick=newProfile;$('duplicateProfile').onclick=duplicateProfile;$('deleteProfile').onclick=deleteProfile;$('addModifier').onclick=()=>{syncRuleBasics();ruleDraft.modifiers.push({id:'m_'+uid(),name:'Neue Wertung',operation:'multiply',value:2,rounding:'none'});markDirty();renderRuleEditor()};$('addAnnouncement').onclick=()=>{syncRuleBasics();ruleDraft.announcements.push({name:'Neue Ansage',points:1,allowedModifierIds:ruleDraft.modifiers.map(m=>m.id)});markDirty();renderRuleEditor()};
 $('exportBackup').onclick=exportBackup;$('importBackup').onclick=()=>$('backupFile').click();$('backupFile').onchange=e=>{const f=e.target.files?.[0];if(f)importBackupFile(f);e.target.value=''};$('exportCsv').onclick=exportCsv;$('resetAll').onclick=()=>{if(!confirm('Wirklich alle Spieler, Verläufe und eigenen Regelprofile löschen?'))return;removeSaved();data=fresh();save();ruleDraft=null;selectedGame='__normal';selectedModifier='base';selectedDeclarer=null;selectedFlecker=null;selectedDoubleFlecker=null;selectedHalver=null;data.roundDraft=null;renderAll();loadRuleDraft(data.activeProfileId)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGameMenu()});window.addEventListener('beforeunload',e=>{if(!ruleDirty)return;e.preventDefault();e.returnValue=''});
 document.addEventListener('beforeappupdate',e=>{if(ruleDirty&&!confirm('Ungespeicherte Regeländerungen verwerfen und die App aktualisieren?')){e.preventDefault();return}if(!save()){e.preventDefault();return}ruleDirty=false});
}

window.StatsEditor.init({getState:statsEditorState,commit:commitStatistics,roundPoints,playerPoints:playerRoundPoints});
bind();renderAll();
})();
