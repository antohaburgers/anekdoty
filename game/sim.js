import {cfg,log,day,rand,legacies,balance} from './config.js';
import {citizen,familyDay} from './citizens.js';
import {seedVillage,development} from './buildings.js';
import {assign} from './economy.js';
import {liveTick,terrain,lifeBalance} from './life.js';
import {omens} from './omens.js';
import {startRaid,battleStep,raidPlan,beginBattle} from './combat.js';
export function world(seed,legacy={points:0,up:[0,0,0,0,0,0]}){const w={version:1,seed:seed>>>0,rng:seed>>>0,next:1,time:0,speed:1,stage:0,priority:'Равновесие',res:{...cfg.start},people:[],buildings:[],archive:{},tech:[],buffs:[],powers:[],lastSpin:null,spins:0,revision:0,log:[],raids:0,wins:0,nextRaid:lifeBalance.firstRaid,battle:null,dead:false,legacy:structuredClone(legacy),settings:{audio:false,short:false},saved:Date.now()};
 seedVillage(w);for(let i=0;i<20+legacy.up[0]*2;i++)citizen(w);for(const k of ['древесина','камень','пища'])w.res[k]+=15*legacy.up[1];assign(w);for(const p of w.people.filter(p=>p.job==='Дружинник'))p.strength+=4*legacy.up[2];if(legacy.up[3])w.powers.push({id:w.next++,god:'Чернобог',count:Math.min(3,legacy.up[3])});if(legacy.up[4]){w.tech.push('Память предков');w.res.ведение+=40*legacy.up[4]}
 hydrate(w);
 log(w,'Основано поселение. Русы ведают.','Основание');return w}
export function endWorld(w){if(!w.people.length&&!w.dead){w.dead=true;w.battle=null;w.legacy.points+=1+w.stage+w.wins;log(w,'Русы недостаточно ведали. Род оставил наследие.','Наследие')}}
export function hydrate(w){
 terrain(w);w.chains??=[];w.omenHistory??={};w.activeSeconds??=0;
 w.settings.quality??='high';
 if(w.battle){w.battle.speed??=1;w.battle.fx??=[];w.battle.used??=[]}
 return w;
}
export function advance(w,seconds,offline=false,interactive=false,allowOmens=interactive){
 if(w.dead||interactive&&w.pendingOmen)return;
 hydrate(w);
 let remaining=seconds;
 while(remaining>1e-6&&!w.dead){
   if(w.battle){
     if(offline||w.battle.awaiting||interactive)break;
     if(w.battle.ready)beginBattle(w);
     const dt=Math.min(.25,remaining);
     battleStep(w,dt);remaining-=dt;endWorld(w);continue;
   }
   const quantum=lifeBalance.step;
   const boundary=(Math.floor(w.time/quantum)+1)*quantum;
   const dt=Math.min(remaining,boundary-w.time);
   w.time+=dt;remaining-=dt;
   if(w.time!==boundary)continue;
   liveTick(w,quantum,offline);
   w.buffs=w.buffs.filter(b=>b.end>w.time);
   const until=w.nextRaid*cfg.day-w.time;
   if(until<=lifeBalance.warning&&!w.raidIntel){
     const intel=raidPlan(w);
     log(w,'Дозор заметил врага · '+intel.foe+', около '+intel.count,'Дозор',{important:true});
   }
   if(w.time%cfg.day===0){
     const first=w.log.length,previous=w.people.length;
     familyDay(w,offline);development(w);assign(w);
     const entries=w.log.slice(first).map(e=>e.msg);
     log(w,'Жителей '+w.people.length+' ('+(w.people.length-previous)+'), пищи '+Math.floor(w.res.пища)+'. '+entries.join(' '),'Итоги дня');
   }
   omens(w,quantum,allowOmens&&!offline);
   endWorld(w);
   if(!w.dead&&!w.pendingOmen&&until<=0){startRaid(w);if(offline)w.battle.awaiting=true}
   if(interactive&&w.pendingOmen)break;
 }
}
export function away(w,now=Date.now()){const delta=Math.max(0,Math.min(cfg.offline,(now-w.saved)/1000));if(!w.pendingOmen&&w.speed&&delta>1)advance(w,delta*w.speed,true);w.saved=now;return delta}
export function upgrade(w,i){if(!w.dead||!legacies[i]||w.legacy.points<1+w.legacy.up[i])return false;w.legacy.points-=1+w.legacy.up[i];w.legacy.up[i]++;return true}

