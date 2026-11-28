import {omens,resolveOmen,omenCounts} from '../game/omens.js';
import test from 'node:test';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
import {world,advance,away,upgrade,endWorld} from '../game/sim.js';import {cfg,age,buff} from '../game/config.js';import {spin,use,draw,gods,award} from '../game/runes.js';import {citizen,familyDay,death} from '../game/citizens.js';import {assign,economy} from '../game/economy.js';import {startRaid,finish,resolveBattle} from '../game/combat.js';import {events,event} from '../game/events.js';import {decode,load,save} from '../game/save.js';import {build,development} from '../game/buildings.js';import {tech} from '../game/config.js';
test('Генерация из seed, стартовые запасы и население',()=>{const a=world(91),b=world(91);assert.deepEqual(a.people,b.people);assert.deepEqual(a.buildings,b.buildings);assert.equal(a.people.length,20);assert.equal(a.buildings.length,7);assert.equal(a.people.filter(p=>p.job==='Дружинник').length,3);assert.deepEqual(a.res,cfg.start);assert.notDeepEqual(world(92).people,a.people)});
test('Житель идёт к амбару и ест, лесоруб сдаёт груз после рубки',()=>{
 const w=world(3),p=w.people[0],l=w.people.find(i=>i.job==='Лесоруб');
 p.food=20;
 const wood=w.res.древесина;
 advance(w,1);assert.equal(p.task.kind,'Еда');
 for(let n=0;n<18&&!l.task?.cargo;n++)advance(w,1);
 assert.equal(l.task.cargo.key,'древесина');
 assert.ok(w.land.trees.some(t=>t.cutUntil>w.time));
 const before=w.res.древесина;
 for(let n=0;n<18&&l.task?.cargo;n++)advance(w,1);
 assert.ok(w.res.древесина>before);
 assert.ok(p.food>30);
});
test('Вероятности десяти рун на 200000 извлечений',()=>{const w=world(19),freq={};for(let i=0;i<200000;i++){let n=draw(w);freq[n]=(freq[n]||0)+1}for(const [g,p] of gods)assert.ok(Math.abs(freq[g]/2000-p)<.4,g)});
test('Результат и списание переживают перезагрузку, пустые и двойные руны',()=>{const w=world(2),s=new Map;globalThis.localStorage={setItem:(k,v)=>s.set(k,v),getItem:k=>s.get(k)};const result=spin(w);save(w);const b=load();assert.deepEqual(b.lastSpin,result);assert.equal(b.res.вера,90);assert.deepEqual(w.powers,b.powers);w.powers=[];award(w,['Перун','Ящер','Перун']);assert.equal(w.powers[0].count,2);award(w,['Ящер','Ящер','Ящер']);assert.equal(w.powers.length,1);w.res.вера=0;assert.equal(spin(w),null);assert.throws(()=>decode('{}'))});
test('Эффект каждой божественной силы в трёх редкостях',()=>{for(const [g] of gods.slice(1))for(const count of [1,2,3]){const w=world(42);if(!['Велес','Даждьбог','Род'].includes(g))startRaid(w);w.people[0].hp=20;const enemies=w.battle?.units.filter(u=>u.side),hp=enemies?.[0].hp,num=w.people.length;w.powers.push({id:777,god:g,count});assert.ok(use(w,777));assert.equal(w.powers.length,0);if(g==='Род')assert.ok(w.people.length>num);else if(g==='Велес')assert.ok(w.res.железо>0);else if(g==='Мокошь')assert.ok(w.people[0].hp>20);else if(['Перун','Чернобог'].includes(g))assert.ok(enemies[0].hp<hp);else assert.ok(buff(w,g)>=count)}});
test('Первый набег спустя четыре дня, подготовка и перенос итогов',()=>{
 const w=world(4);advance(w,239);assert.ok(w.raidIntel);assert.ok(!w.battle);advance(w,1);assert.ok(w.battle.ready);
 advance(w,4,false,true);assert.equal(w.battle.elapsed,0);
 const gold=w.res.золото;resolveBattle(w);assert.equal(w.raids,1);assert.ok(w.res.золото>gold);
 assert.ok(w.lastBattle.elapsed>=30&&w.lastBattle.elapsed<=60);
 startRaid(w);finish(w,false);assert.ok(w.buildings.some(b=>b.damage));
});
test('Семейные связи, наследование, возраст и смерть',()=>{const w=world(2);for(let i=0;i<8;i++)build(w,'Изба',30+i,20);for(let i=0;i<40&&!w.people.some(c=>c.parents.length);i++)familyDay(w);let c=w.people.find(c=>c.parents.length);assert.ok(c);assert.equal(c.job,'Дитя');const [f,m]=c.parents.map(id=>w.people.find(p=>p.id===id));assert.ok(f.children.includes(c.id)&&m.children.includes(c.id));assert.equal(c.dynasty,f.dynasty);c.born-=18*48*60;familyDay(w);assert.notEqual(c.job,'Дитя');c.born-=90*48*60;for(let i=0;i<300&&!w.archive[c.id];i++)familyDay(w);assert.ok(w.archive[c.id])});
test('Восемь часов офлайн, остановка у боя и пауза',()=>{const w=world(11);w.saved=1;away(w,1+99*3600000);assert.equal(w.time,240);assert.ok(w.battle);const before=JSON.stringify(w.battle);advance(w,100);assert.equal(w.battle.awaiting,true);assert.equal(JSON.stringify(w.battle),before);away(w,w.saved+8*3600000);assert.equal(JSON.stringify(w.battle),before);const p=world(3);p.speed=0;away(p,p.saved+240000);assert.equal(p.time,0)});
test('Развитие, события и наследие',()=>{const w=world(5);assert.ok(events.length>=40);while(w.people.length<55)citizen(w);for(const k in w.res)w.res[k]=1000;for(let i=0;i<3;i++){development(w);assert.equal(w.stage,i+1);tech[i].forEach(t=>build(w,t,30,40))}event(w);for(const p of [...w.people])death(w,p,'Конец');endWorld(w);assert.ok(w.dead);assert.ok(upgrade(w,0));assert.equal(world(6,w.legacy).people.length,22)});
test('1000 суток с автономными боями и возрождением при гибели',()=>{let w=world(701),days=0,raids=0,worlds=1;while(days<1000){let before=Math.floor(w.time/60);advance(w,60);days+=Math.floor(w.time/60)-before;assert.ok(Object.values(w.res).every(n=>Number.isFinite(n)&&n>=0));if(w.dead){raids+=w.raids;w=world(701+worlds++,w.legacy)}}console.log('1000 игровых суток, миров:',worlds,'набегов:',raids+w.raids);assert.ok(raids+w.raids>80)});
test('Симуляция 200 и 500 жителей',()=>{for(const n of [200,500]){const w=world(9);while(w.people.length<n)citizen(w);w.res.пища=10000;assign(w);const start=performance.now();advance(w,300);const t=performance.now()-start;console.log(n,'жителей, 5 дней:',t.toFixed(1),'мс');assert.ok(t<4000);assert.ok(w.people.every(p=>Number.isFinite(p.x)))}});

test('Один мир доживает до 1000 суток с помощью накопленных даров',()=>{
let w=world(202),start=Date.now(),days=0;while(!w.dead&&w.time<60000&&Date.now()-start<30000){
 if(w.battle){
   for(const p of [...w.powers]){
    if(['Перун','Чернобог'].includes(p.god)&&w.battle.units.some(u=>u.side&&u.hp>0&&!u.fled))use(w,p.id);
    else if(p.god==='Род'&&w.people.length<70)use(w,p.id);
    else if(p.god==='Мокошь'&&w.battle.units.some(u=>!u.side&&u.hp<u.max*.7))use(w,p.id);
   }
   advance(w,1);
 }else{
   if(Math.floor(w.time/60)!==days){
    days=Math.floor(w.time/60);
    let budget=12;while(budget-->0&&w.res.вера>=10&&w.powers.filter(p=>p.god==='Перун').length<120&&w.spins<30000){
      const i=w.powers.length;spin(w);for(const p of w.powers.slice(i)){if(!['Перун','Чернобог'].includes(p.god)&&(p.god!=='Род'||w.people.length<65))use(w,p.id)}
    }
   }advance(w,5)
 }
 if(w.people.length>800)break

}
assert.ok(!w.dead&&w.time>=60000);
assert.equal(w.stage,3);
assert.ok(w.raids>=100);
assert.ok(Object.values(w.res).every(v=>Number.isFinite(v)&&v>=0));
assert.deepEqual(decode(JSON.stringify(w)).res,w.res);
console.log('Один мир, 1000 суток:',w.raids,'набегов,',w.wins,'побед,',w.people.length,'жителей, эпоха IV');
});

test('25 дилемм, сохранение выбора и продолжение истории перебежчика',()=>{
 assert.deepEqual(omenCounts,[50,25,15,10]);
 const w=world(81);w.activeSeconds=1e4;w.time=101;w.omenHistory={dilemmas:Array.from({length:25},(_,i)=>i).filter(i=>i!==2)};
 omens(w,1);assert.equal(w.pendingOmen.title,'Ящер-перебежчик');
 assert.equal(decode(JSON.stringify(w)).pendingOmen.index,2);
 const x=w.time;advance(w,40,false,true);assert.equal(w.time,x);
 resolveOmen(w,0);const guest=w.people.find(p=>p.special==='lizard');assert.ok(guest);
 const restored=decode(JSON.stringify(w));restored.nextRaid=99;advance(restored,245);
 assert.ok(restored.kvassRecipe);assert.ok(restored.scout>=2);assert.ok(restored.people.find(p=>p.id===guest.id).nickname);
});
test('Честная оценка времени первого боя на 24 seed',()=>{
 let wins=0;
 for(let seed=1;seed<=24;seed++){
  const w=world(seed);advance(w,240);resolveBattle(w);wins+=Number(w.lastBattle.win);
  assert.ok(w.lastBattle.elapsed>=30&&w.lastBattle.elapsed<=60,seed+': '+w.lastBattle.elapsed);
 }
 assert.ok(wins>=20);
});
test('Старый мир получает карту и настройки без потери запасов',()=>{
 const old=world(159);delete old.land;delete old.chains;delete old.activeSeconds;
 old.time=170;old.nextRaid=7;
 const migrated=decode(JSON.stringify(old));assert.equal(migrated.time,170);
 assert.equal(migrated.nextRaid,7);assert.deepEqual(migrated.res,old.res);assert.ok(migrated.land.trees.length);
});
