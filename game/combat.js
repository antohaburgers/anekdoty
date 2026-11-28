import {enemies,unitKinds,age,rand,pick,log,add,buff,clamp,cfg,level,balance} from './config.js';
import {death,story} from './citizens.js';

const profiles=[[66,7,1,2.2,2.9,5],[92,10,3,1.9,3.1,5],[65,8,1,2.3,3,25],[120,13,6,2.5,2.7,5],[160,18,7,2.2,3.3,7],[85,15,3,2.4,2.8,28]];
export const formations=['Стена щитов','Яростный натиск','Оборона поселения'];
export const formationDetails=['Броня +3, шаг медленнее','Урон +25%, броня −2','Дальнобойность, укрытия и укрепления'];
export const battleBalance={speeds:[0,1,2,4],firstContact:2.5,normalLimit:90,bossLimit:120,quarter:.25};
const eligible=w=>w.people.filter(p=>age(w,p)>=18);
export function raidPlan(w){
  if(w.raidIntel)return w.raidIntel;
  const army=eligible(w), trained=army.filter(p=>p.job==='Дружинник').length;
  const boss=w.raids>0&&w.raids%5===4;
  const foe=boss?enemies.at(-1):pick(w,enemies.slice(0,Math.min(7,2+w.raids+w.stage)));
  const count=Math.min(40,3+Math.floor(w.raids*.46)+(w.raids?w.stage*2:0)+(boss?3:0));
  w.raidIntel={foe,count,boss,trained};
  return w.raidIntel;
}

function unit(w,side,kind,index,p,scaling=1){
  const [hp,atk,armor,delay,speed,range]=profiles[index],gear=p?.inventory.length||0;
  const max=hp*1.15*scaling*(p?(.56+p.hp/230):1);
  return {id:w.next++,pid:p?.id??0,name:p?.name||kind,side,kind,max,hp:max,
    x:side?82+rand(w)*7:11+rand(w)*7,y:24+rand(w)*52,
    atk:(atk+gear*1.5+(p?.strength||0)*.16)*scaling,armor:armor+gear,
    delay:delay*1.8,speed:speed*.64,range,cool:rand(w),morale:p?.mood??60,xp:p?.xp||0,hit:0,fled:false,damage:0};
}
export function startRaid(w){
  const intel=raidPlan(w),army=eligible(w),trained=army.filter(p=>p.job==='Дружинник');
  const militia=army.filter(p=>p.job!=='Дружинник').slice(0,Math.max(1,Math.ceil(army.length*.12)));
  const units=[];
  for(const p of [...trained,...militia]){
    const i=p.job==='Дружинник'?(w.stage>=2&&p.xp>30?4:p.inventory.length===2?3:p.id%3===0?2:1):w.stage>=2&&p.job==='Ведун'?5:0;
    const u=unit(w,0,unitKinds[i],i,p);
    u.atk+=level(w,'Оружейная предков')*3+level(w,'Гиперборейская кузница')*2;
    u.speed+=level(w,'Мастерская колесниц')*.7;u.range+=level(w,'Сторожевая башня');
    u.armor+=level(w,'Частокол')+level(w,'Каменные укрепления');
    if(p.traits.includes('Избранник Перуна'))u.atk*=1.2;
    units.push(u);
  }
  for(let i=0;i<Math.max(2,intel.count-(w.scout||0));i++){
    const boss=intel.boss&&i===0, index=boss?4:i%4===2?2:0;
    const power=Math.min(2.3,.95+w.stage*.12+w.raids*.023);
    const enemy=unit(w,1,boss?'Князь Чешуя':intel.foe,index,null,power);
    if(intel.boss){enemy.delay*=1.26;enemy.speed*=.77;enemy.max*=1.3;enemy.hp=enemy.max}
    units.push(enemy);
  }
  w.scout=0;
  w.battle={...intel,units,elapsed:0,speed:1,ready:true,formation:0,fx:[],used:[]};
  log(w,intel.foe+' у границ поселения!','Набеги',{important:true});
}
export function beginBattle(w,formation=w.battle?.formation||0){
  const b=w.battle;if(!b?.ready&&!b?.awaiting)return false;
  b.ready=false;b.awaiting=false;b.formation=formation;b.speed=1;
  const allies=b.units.filter(u=>!u.side);
  allies.forEach((u,i)=>{
    const rear=u.range>12;
    u.x=(rear?12:22)+(formation===1?3:formation===2?-3:0);
    u.y=24+i*52/Math.max(1,allies.length-1);
    if(formation===0){u.armor+=3;u.speed*=.83}
    if(formation===1){u.armor=Math.max(0,u.armor-2);u.atk*=1.25}
    if(formation===2){u.armor+=level(w,'Частокол')+level(w,'Каменные укрепления')+1;if(rear)u.range+=7}
  });
  w.revision++;
  return true;
}
export function finish(w,win){
  const b=w.battle;if(!b)return;
  const results={win,foe:b.foe,lost:[],wounded:[],gains:{},foes:b.units.filter(u=>u.side&&u.hp<=0).length,used:b.used||[],xp:win?5:2,elapsed:b.elapsed};
  const own=b.units.filter(u=>!u.side);
  const hero=[...own].sort((a,b)=>(b.damage||0)-(a.damage||0))[0];
  if(hero?.damage>0)results.hero={id:hero.pid,name:hero.name,damage:Math.floor(hero.damage)};
  for(const u of own){
    const p=w.people.find(p=>p.id===u.pid);if(!p)continue;
    if(u.hp<=0){results.lost.push(p.name);death(w,p,'пал в бою');continue}
    if(u.hp/u.max<.75)results.wounded.push(p.name);
    p.hp=clamp(u.hp/u.max*100,5);p.xp+=results.xp;p.battles=(p.battles||0)+1;
    story(w,p,win?'Выжил и победил в бою с отрядом «'+b.foe+'»':'Пережил набег «'+b.foe+'»');
    if(!p.battleTitle&&(p.battles>=3||win&&u===hero&&u.damage>=65)){
      p.battleTitle=p.battles>=3?'Переживший три набега':'Гроза болот';p.nickname=p.battleTitle;
      story(w,p,'Получил прозвище «'+p.nickname+'»');log(w,p.name+' — '+p.nickname,'Русы',{pid:p.id,important:true});
    }
  }
  if(win){
    for(const [k,n] of Object.entries(balance.raidReward)){results.gains[k]=n*(1+w.stage*.5);add(w,k,results.gains[k])}
    w.wins++;
  }else{
    for(const k of ['пища','древесина','камень','золото','квас']){results.gains[k]=-.25*w.res[k];add(w,k,results.gains[k])}
    const house=w.buildings.find(b=>b.type==='Изба'&&!b.damage);if(house)house.damage=1;
    if(w.raids>=3&&w.people.length>1&&own.every(u=>u.hp<=0)){const victim=w.people.find(p=>p.hp<25);if(victim){results.lost.push(victim.name);death(w,victim,'погиб при набеге')}}
  }
  w.raids++;w.nextRaid=Math.floor(w.time/60)+cfg.raidMin+Math.floor(rand(w)*(1+cfg.raidMax-cfg.raidMin));
  w.battle=null;w.raidIntel=null;w.aiming=null;w.lastBattle=results;
  log(w,(win?'Победа над отрядом «':'Дружина отступила от отряда «')+b.foe+'»','Набеги',{important:true,pid:results.hero?.id});
}
export const living=u=>u.hp>0&&!u.fled;
export function battleStep(w,dt){
  const b=w.battle;
  if(!b||b.ready||b.awaiting)return;
  b.elapsed+=dt;b.fx=(b.fx||[]).filter(f=>f.at+1.15>b.elapsed);
  const fast=buff(w,'Стрибог'),forge=buff(w,'Сварог'),sun=buff(w,'Ярило');
  const sides=[0,1].map(s=>b.units.filter(u=>u.side===s&&living(u)));
  if(!sides[0].length||!sides[1].length){finish(w,sides[0].length>0);return}
  for(const u of b.units){
    if(u.hp<=0)continue;
    if(u.fled){u.x=clamp(u.x+(u.side?1:-1)*u.speed*dt*2,1,99);continue}
    u.hit=Math.max(0,u.hit-dt*3);u.swing=Math.max(0,(u.swing||0)-dt*3);
    u.buff=!u.side&&(fast||forge||sun);
    const foes=sides[1-u.side];
    let target,distance=Infinity,score=Infinity;
    for(const enemy of foes){
      if(!living(enemy))continue;
      const d=Math.hypot(enemy.x-u.x,enemy.y-u.y);
      const weighted=d-(enemy.armor>=5?3:0);
      if(weighted<score){target=enemy;distance=d;score=weighted}
    }
    if(!target)continue;
    const haste=1+(u.side?0:fast*.25);u.cool-=dt*haste;
    if(distance>u.range){
      const step=Math.min(1,dt*u.speed*haste/distance);
      u.x+=(target.x-u.x)*step;u.y+=(target.y-u.y)*step;
    }else if(u.cool<=0&&b.elapsed>=battleBalance.firstContact){
      const critical=rand(w)<.076,block=rand(w)<Math.min(.28,target.armor*.03);
      const morale=(.79+u.morale/250)*(1+(u.side?0:sun*.12));
      const attack=(u.atk+Math.min(4,u.xp*.035))*morale*(critical?1.55:1)*(1+(u.side?0:forge*.18));
      const damage=Math.min(target.hp,Math.max(1.5,attack*(block?.55:1)-target.armor*.48));
      target.hp-=damage;target.hit=1;u.cool=u.delay;u.swing=1;u.damage=(u.damage||0)+damage;
      if(b.fx.length<28)b.fx.push({x:target.x,y:target.y,at:b.elapsed,kind:block?'block':critical?'crit':'hit',text:(block?'Щит · ':'')+Math.ceil(damage)});
      if(target.hp>0&&target.hp/target.max<.13&&rand(w)<.12*(1-target.morale/125)&&!(!target.side&&sun)&&b.elapsed>24)target.fled=true;
    }
  }
  if(b.elapsed>(b.boss?battleBalance.bossLimit:battleBalance.normalLimit)){
    const power=army=>army.reduce((n,u)=>n+(living(u)?u.hp:0),0);
    finish(w,power(sides[0])>power(sides[1]));
  }
}
export function resolveBattle(w){
  if(!w.battle)return;
  beginBattle(w);
  for(let i=0;i<500&&w.battle;i++)battleStep(w,battleBalance.quarter);
}
