import {enemies,unitKinds,age,rand,pick,log,add,buff,has,clamp,cfg,level,balance} from './config.js';
import {death,story} from './citizens.js';
const profiles=[[62,7,1,1.2,6,5],[95,10,3,1.05,7,5],[65,9,1,1.5,7,29],[130,14,7,1.5,5,5],[175,19,8,1.3,7,7],[90,18,3,1.6,6,32]];
function unit(w,side,kind,index,p,level=1){const [hp,atk,armor,delay,speed,range]=profiles[index],gear=p?.inventory.length||0;
 const max=hp*level*(p?(.5+p.hp/200):1);return {id:w.next++,pid:p?.id??0,side,kind,max,hp:max,x:side?83+rand(w)*9:8+rand(w)*10,y:22+rand(w)*54,atk:(atk+gear*1.8+(p?.strength||0)*.22)*level,armor:armor+gear,delay,speed,range,cool:rand(w),morale:p?.mood??60,xp:p?.xp||0,hit:0,fled:false}}
export function startRaid(w){const army=w.people.filter(p=>age(w,p)>=18),trained=army.filter(p=>p.job==='Дружинник'),militia=army.filter(p=>p.job!=='Дружинник').slice(0,Math.max(1,Math.ceil(army.length*.12))),units=[];for(const p of [...trained,...militia]){const i=p.job==='Дружинник'?(w.stage>=2&&p.xp>30?4:p.inventory.length===2?3:p.id%3===0?2:1):w.stage>=2&&p.job==='Ведун'?5:0;const u=unit(w,0,unitKinds[i],i,p);u.atk+=level(w,'Оружейная предков')*4+level(w,'Гиперборейская кузница')*3;u.speed+=level(w,'Мастерская колесниц')*1.5;u.range+=level(w,'Сторожевая башня');if(has(w,'Частокол'))u.armor+=2;if(has(w,'Каменные укрепления'))u.armor+=3;if(p.traits.includes('Избранник Перуна'))u.atk*=1.3;if(p.traits.includes('Подозрительный'))u.range+=2;units.push(u);p.action='Защищает поселение'}
 const foe=pick(w,enemies.slice(0,Math.min(8,2+w.raids+w.stage)));const count=Math.min(65,3+Math.floor(w.raids*.62)+w.stage*2);
 for(let i=0;i<count;i++)units.push(unit(w,1,foe,i%4===2?2:0,null,1+w.stage*.16+w.raids*.045));
 w.battle={foe,units,elapsed:0};log(w,foe+' у границ поселения!','Набеги')}
export function finish(w,win){const b=w.battle;if(!b)return;
 for(const u of b.units.filter(u=>!u.side)){const p=w.people.find(p=>p.id===u.pid);if(!p)continue;if(u.hp<=0){death(w,p,'пал в бою');continue}p.hp=clamp(u.hp/u.max*100,5);p.xp+=win?5:2;story(w,p,win?'Победа в набеге':'Пережил набег')}
 if(win){for(const [k,n] of Object.entries(balance.raidReward))add(w,k,n*(1+w.stage*.5));w.wins++}
 else{for(const k of ['пища','древесина','камень','золото','квас'])w.res[k]*=.65;const houses=w.buildings.filter(b=>b.type==='Изба');if(houses.length)w.buildings=w.buildings.filter(b=>b.id!==houses.at(-1).id);const victims=w.people.slice(0,Math.max(1,Math.ceil(w.people.length*.12)));for(const c of victims)death(w,c,'погиб при набеге')}
 w.raids++;w.nextRaid=Math.floor(w.time/60)+cfg.raidMin+Math.floor(rand(w)*(1+cfg.raidMax-cfg.raidMin));w.battle=null;w.lastBattle={win,foe:b.foe};log(w,(win?'Победа. Дружина принесла добычу.':'Поражение. Враги разграбили поселение.')+' '+b.foe,'Набеги')}
export function battleStep(w,dt){const b=w.battle;if(!b)return;const fast=buff(w,'Стрибог'),forge=buff(w,'Сварог'),sun=buff(w,'Ярило');b.elapsed+=dt;
 const sides=[0,1].map(s=>b.units.filter(u=>u.side===s&&u.hp>0&&!u.fled));if(!sides[0].length||!sides[1].length){finish(w,sides[0].length>0);return}
 for(const u of b.units){if(u.hp<=0||u.fled)continue;u.hit=Math.max(0,u.hit-dt*3);const targets=sides[1-u.side].filter(t=>t.hp>0&&!t.fled);if(!targets.length)continue;let t=targets[0],dist=Infinity;for(const q of targets){const d=Math.hypot(q.x-u.x,q.y-u.y);if(d<dist){t=q;dist=d}}
 const haste=1+(u.side?0:fast*.35);u.cool-=dt*haste;if(dist>u.range){const s=Math.min(1,dt*u.speed*haste/dist);u.x+=(t.x-u.x)*s;u.y+=(t.y-u.y)*s}
 else if(u.cool<=0){const damage=(u.atk+u.xp*.04)*(1+(u.side?0:forge*.3+sun*.12));t.hp=Math.max(0,t.hp-Math.max(2,damage-t.armor-(t.side?0:forge*2)));t.hit=1;u.cool=u.delay;u.xp+=.06;if(t.hp>0&&t.hp/t.max<.15&&rand(w)<.12*(1-t.morale/125)&&!(!t.side&&sun))t.fled=true}}
 if(b.elapsed>180)finish(w,sides[0].reduce((a,u)=>a+u.hp,0)>=sides[1].reduce((a,u)=>a+u.hp,0))
}

