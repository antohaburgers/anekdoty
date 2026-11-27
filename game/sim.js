import {cfg,log,day,rand,legacies,balance} from './config.js';
import {citizen,familyDay} from './citizens.js';
import {seedVillage,development} from './buildings.js';
import {assign,economy} from './economy.js';
import {event} from './events.js';
import {startRaid,battleStep} from './combat.js';
export function world(seed,legacy={points:0,up:[0,0,0,0,0,0]}){const w={version:1,seed:seed>>>0,rng:seed>>>0,next:1,time:0,speed:1,stage:0,priority:'Равновесие',res:{...cfg.start},people:[],buildings:[],archive:{},tech:[],buffs:[],powers:[],lastSpin:null,spins:0,revision:0,log:[],raids:0,wins:0,nextRaid:cfg.firstRaid,battle:null,dead:false,legacy:structuredClone(legacy),settings:{audio:false,short:false},saved:Date.now()};
 seedVillage(w);for(let i=0;i<20+legacy.up[0]*2;i++)citizen(w);for(const k of ['древесина','камень','пища'])w.res[k]+=15*legacy.up[1];assign(w);for(const p of w.people.filter(p=>p.job==='Дружинник'))p.strength+=4*legacy.up[2];if(legacy.up[3])w.powers.push({id:w.next++,god:'Чернобог',count:Math.min(3,legacy.up[3])});if(legacy.up[4]){w.tech.push('Память предков');w.res.ведение+=40*legacy.up[4]}
 log(w,'Основано поселение. Русы ведают.','Основание');return w}
export function endWorld(w){if(!w.people.length&&!w.dead){w.dead=true;w.battle=null;w.legacy.points+=1+w.stage+w.wins;log(w,'Русы недостаточно ведали. Род оставил наследие.','Наследие')}}
export function advance(w,seconds,offline=false){if(w.dead)return;let remaining=seconds;
 while(remaining>.000001&&!w.dead){if(w.battle){if(offline||w.battle.awaiting)break;const dt=Math.min(.25,remaining);battleStep(w,dt);remaining-=dt;endWorld(w);continue}
 const quantum=offline?balance.offlineBatch:cfg.needsStep;
 const start=w.time,boundary=(Math.floor(start/quantum)+1)*quantum,dt=Math.min(remaining,boundary-start);w.time+=dt;remaining-=dt;
 const worked=(Math.floor(w.time/cfg.needsStep)-Math.floor(start/cfg.needsStep))*cfg.needsStep;
 if(worked>0){economy(w,worked,offline);w.buffs=w.buffs.filter(b=>b.end>w.time);if(w.time%60===0){const before=w.people.length;familyDay(w,offline);if(rand(w)<.65)event(w);development(w);assign(w);log(w,'В поселении '+w.people.length+' душ ('+(w.people.length-before>=0?'+':'')+(w.people.length-before)+'), пищи '+Math.floor(w.res.пища)+', ведения '+Math.floor(w.res.ведение)+'.','Итоги дня');if(w.time/60===w.nextRaid-1)log(w,'Дозор заметил следы. До набега один день.','Дозор')}
 endWorld(w);if(!w.dead&&w.time>=w.nextRaid*60){startRaid(w);if(offline)w.battle.awaiting=true}}
 }}
export function away(w,now=Date.now()){const delta=Math.max(0,Math.min(cfg.offline,(now-w.saved)/1000));if(w.speed&&delta>1)advance(w,delta*w.speed,true);w.saved=now;return delta}
export function upgrade(w,i){if(!w.dead||!legacies[i]||w.legacy.points<1+w.legacy.up[i])return false;w.legacy.points-=1+w.legacy.up[i];w.legacy.up[i]++;return true}

