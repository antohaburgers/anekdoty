import {rand,log,add,clamp,cfg,buff} from './config.js';
import {citizen} from './citizens.js';
export const gods=[
 ['Ящер',20,'∅','Пустой камень','Пустая','Ящер утащил приношение.','Русы не ведали'],
 ['Велес',12,'ᛟ','Дары леса','Экономические','Пища, древесина, камень и железо поступают в закрома.','Несметные богатства'],
 ['Даждьбог',12,'☼','Щедрый урожай','Экономические','Урожайность и добыча пищи растут.','Вечное лето'],
 ['Мокошь',12,'ᛉ','Живая нить','Лечебные','Исцеляет жителей и союзников на поле боя.','Великое исцеление'],
 ['Сварог',10,'ᛏ','Небесная ковка','Защитные','Усиливает броню и урон дружины.','Оружие предков'],
 ['Перун',10,'ϟ','Громовой удар','Боевые','Молния поражает группу противников.','Гнев небес'],
 ['Стрибог',8,'ᛞ','Попутный ветер','Боевые','Ускоряет движение и атаки союзников.','Ураган предков'],
 ['Ярило',7,'ᛋ','Ярый дух','Боевые','Поднимает настроение и боевой дух.','Неугасимое солнце'],
 ['Род',6,'ᛝ','Зов рода','Демографические','Приводит взрослых поселенцев.','Возрождение русов'],
 ['Чернобог',3,'ᚷ','Чёрное знамение','Боевые','Обрушивает мор на врага или приносит золото, требуя случайную дань.','Чёрное солнце']];
export const godBy=n=>gods.find(g=>g[0]===n);
export function draw(w){let x=rand(w)*100;for(const g of gods){x-=g[1];if(x<0)return g[0]}return gods.at(-1)[0]}
export function award(w,result){for(const n of new Set(result)){const count=result.filter(r=>r===n).length;if(n!=='Ящер')w.powers.push({id:w.next++,god:n,count});if(count===3)log(w,'Легендарное знамение · '+godBy(n)[6],'Руны')}w.lastSpin=result;w.spins++;w.revision++;return result}
export function spin(w){if(w.dead||w.res.вера<cfg.spin)return null;const result=Array.from({length:3},()=>draw(w));add(w,'вера',-cfg.spin);return award(w,result)}
export function use(w,id){const p=w.powers.find(i=>i.id===id);if(!p)return false;const n=p.god;if(n==='Перун'&&!w.battle)return false;const legendary=p.count===3,k=(legendary?4:p.count)*(1+Math.min(.7,w.res.ведение/1800)),r=w.res;
 if(n==='Велес'){for(const [key,v] of Object.entries({пища:20,древесина:18,камень:10,железо:4}))add(w,key,v*k);if(legendary)add(w,'золото',100)}
 if(n==='Род'){for(let i=0;i<Math.floor(k*2)+(legendary?4:0);i++)citizen(w)}
 if(n==='Мокошь'){for(const c of w.people)c.hp=clamp(c.hp+32*k);for(const u of w.battle?.units||[])if(!u.side&&u.hp>0){u.hp=Math.min(u.max,u.hp+32*k);if(legendary)u.fled=false}if(legendary)w.people.forEach(c=>c.energy=100)}
 if(['Сварог','Даждьбог','Стрибог','Ярило'].includes(n)){w.buffs.push({god:n,power:k,end:w.time+(legendary?300:120)});if(n==='Ярило')w.people.forEach(c=>c.mood=clamp(c.mood+18*k));if(legendary){if(n==='Сварог')w.people.filter(c=>c.job==='Дружинник').forEach(c=>c.inventory=['Оружие','Броня']);if(n==='Даждьбог')add(w,'пища',100);if(n==='Стрибог')w.battle?.units.filter(u=>!u.side).forEach(u=>u.cool=0);if(n==='Ярило')w.battle?.units.filter(u=>!u.side&&u.hp>0).forEach(u=>u.fled=false)}}
 if(n==='Перун'||n==='Чернобог'){const targets=w.battle?.units.filter(u=>u.side&&u.hp>0&&!u.fled)||[];for(const u of (legendary?targets:targets.slice(0,Math.ceil(2*k)))){u.hp=Math.max(0,u.hp-26*k);u.hit=1}if(n==='Чернобог'){add(w,'золото',25*k);const resource=rand(w)<.5?'пища':'квас';add(w,resource,-Math.min(r[resource]*.2,20));if(legendary)add(w,'ведение',50)}}
 w.powers=w.powers.filter(i=>i.id!==id);log(w,'Применено · '+godBy(n)[legendary?6:3],'Руны');return true
}

