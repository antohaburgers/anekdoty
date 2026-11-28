import {rand,log,add,clamp,cfg,buff} from './config.js';
import {citizen} from './citizens.js';
import {gods} from './rune-config.js';export {gods};
export const godBy=n=>gods.find(g=>g[0]===n);
export function draw(w){let x=rand(w)*100;for(const g of gods){x-=g[1];if(x<0)return g[0]}return gods.at(-1)[0]}
export function award(w,result){for(const n of new Set(result)){const count=result.filter(r=>r===n).length;if(n!=='Ящер')w.powers.push({id:w.next++,god:n,count});if(count===3)log(w,'Легендарное знамение · '+godBy(n)[6],'Руны')}w.lastSpin=result;w.spins++;w.revision++;return result}
export function spin(w){if(w.dead||w.res.вера<cfg.spin)return null;const result=Array.from({length:3},()=>draw(w));add(w,'вера',-cfg.spin);return award(w,result)}
export function use(w,id,point){const p=w.powers.find(i=>i.id===id);if(!p)return false;const n=p.god;if(n==='Перун'&&!w.battle)return false;if(w.battle&&['Велес','Даждьбог','Род'].includes(n))return false;const legendary=p.count===3,k=(legendary?4:p.count)*(1+Math.min(.7,w.res.ведение/1800)),r=w.res;
 if(n==='Велес'){for(const [key,v] of Object.entries({пища:20,древесина:18,камень:10,железо:4}))add(w,key,v*k);if(legendary)add(w,'золото',100)}
 if(n==='Род'){for(let i=0;i<Math.floor(k*2)+(legendary?4:0);i++){const c=citizen(w);c.x=76-i%4;c.y=56;log(w,'Прибытие · '+c.name,'Русы',{pid:c.id,important:true})}}
 if(n==='Мокошь'){for(const c of w.people){c.hp=clamp(c.hp+32*k);c.sick=false}for(const u of w.battle?.units||[])if(!u.side&&u.hp>0){u.hp=Math.min(u.max,u.hp+32*k);if(legendary)u.fled=false}if(legendary)w.people.forEach(c=>c.energy=100)}
 if(['Сварог','Даждьбог','Стрибог','Ярило'].includes(n)){w.buffs.push({god:n,power:k,end:w.time+(legendary?300:120)});if(n==='Ярило')w.people.forEach(c=>c.mood=clamp(c.mood+18*k));if(legendary){if(n==='Сварог')w.people.filter(c=>c.job==='Дружинник').forEach(c=>c.inventory=['Оружие','Броня']);if(n==='Даждьбог')add(w,'пища',100);if(n==='Стрибог')w.battle?.units.filter(u=>!u.side).forEach(u=>u.cool=0);if(n==='Ярило')w.battle?.units.filter(u=>!u.side&&u.hp>0).forEach(u=>u.fled=false)}}
 if(n==='Перун'||n==='Чернобог'){const targets=w.battle?.units.filter(u=>u.side&&u.hp>0&&!u.fled)||[];const area=point?targets.filter(u=>Math.hypot(u.x-point.x,u.y-point.y)<22):targets;if(n==='Перун'&&!legendary&&!area.length)return false;for(const u of (legendary?targets:area.slice(0,Math.ceil(2*k)))){u.hp=Math.max(0,u.hp-26*k);u.hit=1}if(n==='Чернобог'){add(w,'золото',25*k);const resource=rand(w)<.5?'пища':'квас';add(w,resource,-Math.min(r[resource]*.2,20));if(legendary)add(w,'ведение',50)}}
 w.divineFx={god:n,x:point?.x??55,y:point?.y??49,at:Date.now(),legend:legendary};if(w.battle)(w.battle.used??=[]).push(godBy(n)[legendary?6:3]);
 w.powers=w.powers.filter(i=>i.id!==id);log(w,'Применено · '+godBy(n)[legendary?6:3],'Руны');return true
}

