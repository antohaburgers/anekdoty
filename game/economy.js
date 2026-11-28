import {jobs,pick,rand,age,clamp,buff,has,add,level} from './config.js';
import {death} from './citizens.js';
import {project} from './buildings.js';
export function assign(w){
 const adults=w.people.filter(p=>age(w,p)>=18),slots=[],n=adults.length;
 const soldiers=Math.min(n,Math.max(3,Math.ceil(n*(w.priority==='Дружина'?.3:.14))));
 const ranked=[...adults].sort((a,b)=>(b.xp+(b.job==='Дружинник'?30:0)+b.strength)-(a.xp+(a.job==='Дружинник'?30:0)+a.strength));
 ranked.splice(0,soldiers).forEach(p=>p.job='Дружинник');
 const hungry=w.res.пища<n*3||w.priority==='Пропитание';
 const feasible=['Земледелец','Лесоруб','Каменотёс','Волхв','Строитель','Охотник','Рыбак','Ведун','Лекарь',...(has(w,'Кузница')?['Кузнец']:[]),...(has(w,'Квасоварня')?['Квасовар']:[])];
 while(slots.length<ranked.length)slots.push(...feasible,...(hungry?['Земледелец','Рыбак','Охотник']:[]),...(w.priority==='Зодчество'?['Лесоруб','Строитель']:[]),...(w.priority==='Ведение'?['Ведун','Волхв']:[]));
 for(const p of ranked){if(p.special==='bear'){p.job='Ведун';continue}if(p.special==='lizard'){p.job='Квасовар';continue}let index=p.traits.includes('Потомственный кузнец')?slots.indexOf('Кузнец'):-1;if(index<0)index=slots.slice(0,ranked.length).indexOf(p.job);if(index<0)index=0;p.job=slots.splice(index,1)[0]}
}
const destinations={Земледелец:[70,65],Охотник:[23,32],Рыбак:[80,57],Лесоруб:[28,35],Каменотёс:[32,70],Кузнец:[55,42],Строитель:[41,53],Квасовар:[58,49],Дружинник:[57,68],Ведун:[50,48],Волхв:[50,48],Лекарь:[42,50]};
const acts=['Возделывает поле','На охоте','Ловит рыбу','Рубит лес','Добывает камень','Куёт оружие','Строит','Варит квас','Тренируется','Ведает','Молится','Лечит'];
export function economy(w,dt=5,safe=false){
 const scale=dt/5,daylight=(w.time%60)/60,tool=1+w.stage*.13+Math.min(.5,w.res.ведение/5000);
 const facilities=Object.fromEntries([...new Set(w.buildings.map(b=>b.type))].map(t=>[t,level(w,t)]));
 const civic=1+w.buildings.reduce((sum,b)=>sum+((b.level||1)-1)*.012,0);
 const injured=w.people.find(p=>p.hp<95),low=w.res.пища<w.people.length;
 for(const p of [...w.people]){
 const t=p.traits,hasT=s=>t.includes(s);p.food=clamp(p.food-1.8*scale);p.energy=clamp(p.energy-(1.65-p.stamina*.025)*scale);
 let a,loc=[48,56];const years=age(w,p),child=years<18;
 if(p.food<12&&p.hp<70)p.sick=true;if(p.hp>85&&p.food>55)p.sick=false;
 const eff=scale*civic*tool*(p.sick?.65:1)*(years>65?.8:1)*(.6+p.mood/170)*(p.hp/150+.34)*(1+p.strength/100)*(hasT('Трудолюбивый')?1.25:hasT('Ленивый')?.78:1)*(p.blessed>w.time?1.65:1);
 if(p.job==='Дружинник'&&w.nextRaid*60-w.time<=40){a='Собирается на оборону';loc=[61,67]}
 else if(p.food<62&&w.res.пища>=.8){a='Ест';add(w,'пища',-.8);p.food=clamp(p.food+26)}
 else if((p.sick&&p.food>55&&p.hp<65)||p.energy<25||(daylight>.84&&p.energy<(hasT('Любитель поспать')?88:70))){a='Спит';p.energy=clamp(p.energy+15*scale);p.hp=clamp(p.hp+.4*scale);loc=[40,44]}
 else if(p.mood<(hasT('Любитель кваса')?72:52)&&w.res.квас>=1){a='Пьёт квас';add(w,'квас',-1);p.mood=clamp(p.mood+25)}
 else if(child||p.energy<34||p.mood<48){a=child||p.mood<48?'Общается':'Отдыхает';p.energy=clamp(p.energy+(4+(facilities['Костёр']||0))*scale);p.mood=clamp(p.mood+3*scale);p.knowledge+=.015*scale;add(w,'ведение',.015*scale)}
 else{
 let j=p.job;if(low&&!['Дружинник','Волхв','Ведун'].includes(j)&&p.id%2===0)j='Земледелец';
 a=acts[jobs.indexOf(j)]||'Ведает';loc=destinations[j]||loc;
 if(['Земледелец','Охотник','Рыбак'].includes(j))add(w,'пища',eff*(j==='Земледелец'?1.45:1)*(1+.5*buff(w,'Даждьбог')));
 if(j==='Лесоруб')add(w,'древесина',eff*(hasT('Медвежья сила')?1.6:1));
 if(j==='Каменотёс'){add(w,'камень',eff*.75);add(w,'железо',eff*.19)}
 if(j==='Квасовар'&&w.res.пища<eff)a='Ждёт зерно';
 if(j==='Квасовар'&&w.res.пища>=eff){add(w,'пища',-eff);add(w,'квас',eff*.85)}
 if(j==='Кузнец'&&(w.res.железо<2||w.res.древесина<1))a='Ждёт поставку руды';
 if(j==='Кузнец'&&w.res.железо>=2&&w.res.древесина>=1){const soldier=w.people.find(i=>i.job==='Дружинник'&&i.inventory.length<2);if(soldier){add(w,'железо',-2);add(w,'древесина',-1);soldier.inventory.push(soldier.inventory.length?'Броня':'Оружие')}}
 if(j==='Строитель'&&!project(w)){a='Заготавливает брёвна';add(w,'древесина',eff*.64)}
 if(j==='Ведун'||j==='Волхв'){const k=eff*.18*(1+(facilities['Академия ведания']||0)*.28)*(hasT('Великий ведун')||hasT('Великий мыслитель')?1.7:1)*(1+(w.legacy.up[5]||0)*.2);p.knowledge+=k;add(w,'ведение',k);add(w,'вера',eff*(1+(facilities['Великое капище']||0)*.3)*(1+(facilities['Капище']-1||0)*.1)*(j==='Волхв'?.66:.22)*(1+Math.min(.8,p.knowledge/200)))}
 if(j==='Лекарь'&&injured)injured.hp=clamp(injured.hp+eff*1.2);
 if(j==='Дружинник')p.xp+=eff*.045*(1+(facilities['Казармы']||0)*.45);
 p.mood=clamp(p.mood-(hasT('Неуязвимый оптимист')?.02:.18)*scale)
 }
 if(p.food<=1){p.hp=clamp(p.hp-3*scale,safe?1:0);p.mood=clamp(p.mood-2*scale)}
 if(!p.hp){death(w,p,'погиб от истощения');continue}
 if(p.action!==a||Math.hypot(p.tx-p.x,p.ty-p.y)<1){p.tx=loc[0]+rand(w)*8-4;p.ty=loc[1]+rand(w)*8-4}
 p.action=a;const dx=p.tx-p.x,dy=p.ty-p.y,step=Math.min(1,dt*.66/(Math.hypot(dx,dy)||1));p.x+=dx*step;p.y+=dy*step
 }
 if(has(w,'Торжище')&&w.res.пища>w.people.length*4){add(w,'пища',-2);add(w,'золото',1)}
}

