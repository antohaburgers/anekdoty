import {hydrate} from './sim.js';
import {cfg} from './config.js';import {godBy} from './runes.js';
const key='rusy.world.v1';
export function decode(raw){const w=JSON.parse(raw);const num=n=>typeof n==='number'&&Number.isFinite(n),arr=Array.isArray;
 if(w?.version!==1||![w.time,w.next,w.seed,w.rng,w.saved,w.nextRaid,w.spins,w.revision,w.raids,w.wins].every(num)||!Number.isInteger(w.stage)||w.stage<0||w.stage>3||![0,1,2,5,10].includes(w.speed)||!w.settings||!w.archive||!w.legacy||!arr(w.legacy.up)||w.legacy.up.length!==6||!w.legacy.up.every(num)||!num(w.legacy.points)||!['people','buildings','log','tech','buffs','powers'].every(k=>arr(w[k]))||!Object.keys(cfg.start).every(k=>num(w.res?.[k])&&w.res[k]>=0))throw Error('Неизвестный формат мира');
 const person=p=>p&&['id','x','y','tx','ty','hp','food','mood','strength','stamina','born','energy','xp','knowledge'].every(k=>num(p[k]))&&['name','job','action'].every(k=>typeof p[k]==='string')&&['traits','story','children','parents','inventory'].every(k=>arr(p[k]));
 if(!w.people.every(person)||!Object.values(w.archive).every(person)||!w.buildings.every(b=>num(b.x)&&num(b.y)&&typeof b.type==='string')||!w.powers.every(p=>godBy(p.god)&&[1,2,3].includes(p.count)&&num(p.id))||(w.lastSpin&&(!arr(w.lastSpin)||w.lastSpin.length!==3||!w.lastSpin.every(godBy)))||(w.battle&&(!arr(w.battle.units)||!w.battle.units.every(u=>['hp','max','x','y','atk','armor','delay','speed','range','cool','morale','xp'].every(k=>num(u[k]))))))throw Error('Повреждены данные мира');return hydrate(w)}
export function save(w){w.saved=Date.now();localStorage.setItem(key,JSON.stringify(w))}
export function load(){const s=localStorage.getItem(key);return s?decode(s):null}

