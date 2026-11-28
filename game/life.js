import {add,age,buff,cfg,clamp,log,rand} from './config.js';
import {build,site} from './buildings.js';
import {death,story} from './citizens.js';

export const lifeBalance = {
  step: 1, walk: 7, regrow: 105, ripen: 13,
  rates: {Земледелец: 3.7, Охотник: 2.9, Рыбак: 3.1, Лесоруб: 4, Каменотёс: 2.5},
  firstRaid: 4, warning: 58, activity: [8, 29, 63]
};

export function terrain(w) {
  w.land ??= {
    store: {x: 53, y: 57},
    trees: Array.from({length: 28}, (_,i) => ({x: 14+i%7*3, y: 23+Math.floor(i/7)*9, cutUntil: 0})),
    fields: Array.from({length: 8}, (_,i) => ({x: 28+i%4*3, y: 65+Math.floor(i/4)*4, stage: i%3===0?3:0, ready:0})),
    site: null, paths: []
  };
  w.signals ??= [];
  return w.land;
}

export function signal(w, p, text, kind='life') {
  if (!text) return;
  w.signals ??= [];
  w.signals.push({x:p.x,y:p.y,at:w.time,real:Date.now(),text,kind});
  if (w.signals.length>12) w.signals.shift();
}
const A = (x,y,label) => ({x,y,label});
const byType = (w,type) => w.buildings.find(b=>b.type===type&&!b.damage);
const station = (b,label) => A(b.x,b.y+2,label);
const foodJobs = ['Земледелец','Охотник','Рыбак'];

function planBuild(w) {
  if(w.land.site) return;
  const damaged=w.buildings.find(b=>b.damage);
  const pending=w.memorial;
  const type=damaged?.type || (pending?'Памятник':projectType(w));
  if (!type||w.res.древесина<18||w.res.камень<6) return;
  add(w,'древесина',-18); add(w,'камень',-6);
  const [x,y]=damaged?[damaged.x,damaged.y]:site(w);
  w.land.site={x,y,type,progress:0,repair:damaged?.id,memorial:pending};
}
import {capacity,tech} from './config.js';
function projectType(w) {
  if(w.people.length>=capacity(w)-2&&w.buildings.filter(b=>b.type==='Изба').length<135) return 'Изба';
  return tech.slice(0,w.stage).flat().find(t=>!w.buildings.some(b=>b.type===t));
}

function choose(w,p,i) {
  const land=w.land, store=land.store, hour=w.time%60, home=w.homes[i%w.homes.length]||store;
  const hearth=byType(w,'Костёр')||store, shrine=byType(w,'Капище')||store;
  const homeGoal=station(home,'родная изба');
  const job=p.job;
  if(p.food<65&&w.res.пища>=1.35) return ['Еда',station(store,'амбар'),1,'Нужно поесть'];
  if(p.food<28&&!w.res.пища&&w.time%5===0) signal(w,p,'Голоден');
  if(p.energy<27||hour>=52&&job!=='Дружинник'&&p.energy<90) return ['Сон',homeGoal,5,'Отдых до рассвета'];
  if(p.mood<67&&w.res.квас>=1) return ['Квас',station(hearth,'костёр'),2,'Хочет кваса'];
  if(p.energy<40) return ['Отдых',homeGoal,3,'Нужно набраться сил'];
  if(job==='Дружинник'&&(hour>=52||w.nextRaid*60-w.time<lifeBalance.warning)) return ['Дозор',A(68,49,'ворота'),4,'Следит за дорогой'];
  if(p.special==='bear') return ['Ведун',station(shrine,'капище'),3,'Ведает по-медвежьи'];
  if(hour>=40&&hour<52||job==='Дитя') return ['Общение',A(hearth.x+(i%3-1)*1.7,hearth.y+3,'круг у костра'),4,'Хочет побыть с другими русами'];
  let task=job;
  if(w.res.пища<w.people.length*1.2&&i%2===0&&!foodJobs.includes(job)&&job!=='Дружинник') task='Рыбак';
  const goal = (name,x,y,t,label)=>[name,A(x,y,label),t,'Работа для поселения'];
  if(task==='Лесоруб') {
    const tree=land.trees.findIndex((tree,j)=>tree.cutUntil<=w.time&&!w.claims.has('tree'+j));
    if(tree>=0){w.claims.add('tree'+tree);return [...goal(task,land.trees[tree].x,land.trees[tree].y,3,'дерево'),tree]}
  }
  if(task==='Земледелец'){
    const field=land.fields.findIndex((f,j)=>(f.stage===0||f.stage===3)&&!w.claims.has('field'+j));
    if(field>=0){w.claims.add('field'+field);const f=land.fields[field];return [...goal(task,f.x,f.y,2,f.stage===3?'спелая нива':'пустая нива'),field]}
    task='Рыбак';
  }
  const targets={
    Рыбак:goal('Рыбак',78,48+i%6*2,3,'берег'),
    Охотник:goal('Охотник',21+i%8,42,4,'лесная опушка'),
    Каменотёс:goal('Каменотёс',32,73,3,'каменоломня'),
    Дружинник:goal('Дружинник',62,65,4,'площадка дружины'),
    Лекарь:['Лекарь',station(hearth,'костёр'),3,'Ухаживает за ранеными'],
    Ведун:['Ведун',station(shrine,'капище'),3,'Ищет мудрость'],
    Волхв:['Волхв',station(shrine,'капище'),3,'Совершает обряд']
  };
  if(task==='Строитель'){
    planBuild(w);
    if(land.site) return ['Строитель',station(store,'материалы на складе'),1,'Нужны материалы для стройки'];
  }
  const building=task==='Кузнец'?byType(w,'Кузница'):task==='Квасовар'?byType(w,'Квасоварня'):null;
  if(building) return [task,station(store,task==='Кузнец'?'руда и дрова':'зерно в амбаре'),1,'Забирает сырьё',building.id];
  return targets[task]||goal('Каменотёс',32,73,3,'каменоломня');
}

const verbs={Лесоруб:'Рубит дерево',Земледелец:'Работает на ниве',Охотник:'Охотится',Рыбак:'Ловит рыбу',Каменотёс:'Добывает руду',Кузнец:'Куёт оружие',Квасовар:'Варит квас',Строитель:'Строит',Ведун:'Ведает',Волхв:'Ведает',Лекарь:'Лечит',Дружинник:'Тренируется',Дозор:'Охраняет',Еда:'Ест',Сон:'Спит',Квас:'Пьёт квас',Общение:'Общается',Отдых:'Отдыхает'};

function send(p,task,goal,phase='walk'){
  task.phase=phase; task.x=goal.x; task.y=goal.y;task.goal=goal.label;
  p.action=phase==='carry'?'Несёт '+(task.cargo?.label||task.cargo?.key||'груз')+' · '+goal.label:'Идёт · '+goal.label;
}

function deliver(w,p,t) {
  const c=t.cargo;
  if(c.weapon){
    const owner=w.people.find(i=>i.id===c.weapon);
    if(owner&&owner.inventory.length<2){owner.inventory.push(owner.inventory.length?'Броня':'Оружие');story(w,owner,'Получил снаряжение из кузницы');signal(w,owner,'Новое снаряжение','forge')}
    else {add(w,'железо',2);add(w,'древесина',1)}
  }else {
    add(w,c.key,c.amount);
    if(c.iron) add(w,'железо',c.iron);
    p.skill=(p.skill||0)+1;
    if(p.skill>=24&&!p.nickname){p.nickname=t.kind==='Квасовар'?'Великий квасовар':'Мастер своего дела';story(w,p,'Получил прозвище «'+p.nickname+'»');log(w,p.name+' — '+p.nickname,'Русы',{pid:p.id,important:true})}
    signal(w,p,'+'+Math.floor(c.amount)+' '+({пища:'пищи',древесина:'древесины',камень:'камня',квас:'кваса'})[c.key]);
  }
}

function work(w,p,t,people) {
  const kind=t.kind, land=w.land;
  const scale=(p.traits.includes('Трудолюбивый')?1.18:p.traits.includes('Ленивый')?.86:1)*(.78+p.mood/310)*(1+Math.min(.3,(p.skill||0)/300))*(p.blessed>w.time?1.45:1)*(p.sick?.75:1);
  const cargo=(key,amount,label,iron)=>{t.cargo={key,amount,label,iron};send(p,t,station(land.store,'склад'),'carry');return true};
  if(kind==='Лесоруб'){
    const tree=land.trees[t.ref];
    if(tree?.cutUntil<=w.time){tree.cutUntil=w.time+lifeBalance.regrow;signal(w,p,'Срублено','chop');return cargo('древесина',lifeBalance.rates[kind]*scale,'брёвна')}
  }
  if(kind==='Земледелец'){
    const f=land.fields[t.ref];
    if(f?.stage===0){f.stage=1;f.ready=w.time+lifeBalance.ripen/(1+buff(w,'Даждьбог')*.4);signal(w,p,'Нива засеяна')}
    else if(f?.stage===3){f.stage=0;return cargo('пища',lifeBalance.rates[kind]*scale*(1+buff(w,'Даждьбог')*.4),'урожай')}
  }
  if(kind==='Рыбак'||kind==='Охотник') return cargo('пища',lifeBalance.rates[kind]*scale*(1+buff(w,'Даждьбог')*.22),kind==='Рыбак'?'улов':'добычу');
  if(kind==='Каменотёс') return cargo('камень',lifeBalance.rates[kind]*scale,'камень',.7*scale);
  if(kind==='Строитель'&&land.site){
    if(!t.loaded){t.loaded=true;t.cargo={label:'доски'};send(p,t,station(land.site,'стройплощадка'),'walk');return true}
    land.site.progress=Math.min(1,land.site.progress+.25);
    signal(w,p,'Строит','build');
    if(land.site.progress>=1){
      const s=land.site;
      if(s.repair){const b=w.buildings.find(b=>b.id===s.repair);if(b)b.damage=0}
      else {const b=build(w,s.type,s.x,s.y);if(s.memorial){b.memorial=s.memorial;w.memorial=null}land.paths.push({x:b.x,y:b.y})}
      log(w,(s.repair?'Восстановлено · ':'Построено · ')+s.type,'Зодчество',{important:true});
      land.site=null;
    }
  }
  if(kind==='Кузнец'||kind==='Квасовар'){
    if(!t.loaded){
      const b=w.buildings.find(i=>i.id===t.ref&&!i.damage);
      const keys=kind==='Кузнец'?{железо:2,древесина:1}:{пища:2};
      if(!b||Object.entries(keys).some(([key,n])=>w.res[key]<n))return false;
      for(const [key,n] of Object.entries(keys)) add(w,key,-n);
      t.loaded=true;t.cargo={label:kind==='Кузнец'?'руду':'зерно'};send(p,t,station(b,b.type),'walk');return true;
    }
    if(kind==='Квасовар')return cargo('квас',3*scale*(w.kvassRecipe?1.5:1),'бочку кваса');
    const owner=w.people.find(i=>i.job==='Дружинник'&&i.inventory.length<2);
    if(owner){t.cargo={weapon:owner.id,label:'оружие'};signal(w,p,'Оружие выковано','forge');send(p,t,A(owner.x,owner.y,'дружинник '+owner.first),'carry');return true}
    add(w,'железо',2);add(w,'древесина',1);
  }
  if(kind==='Ведун'||kind==='Волхв'){
    const knowledge=scale*(p.traits.includes('Великий ведун')?1.6:1)*(1+.2*(w.legacy.up[5]||0));
    p.knowledge+=knowledge;add(w,'ведение',knowledge);add(w,'вера',p.special==='bear'?4:kind==='Волхв'?3:1.55);
    if(p.knowledge>24&&!p.nickname){p.nickname='Первоведатель';story(w,p,'Прославился своим веданием')}
    signal(w,p,p.id%2?'Ведает':'+1 веры','prayer');
  }
  if(kind==='Еда'&&w.res.пища>=1.35){add(w,'пища',-1.35);p.food=clamp(p.food+34)}
  if(kind==='Квас'&&w.res.квас>=1){add(w,'квас',-1);p.mood=clamp(p.mood+25);signal(w,p,'Квас!')}
  if(kind==='Сон'||kind==='Отдых'){p.energy=clamp(p.energy+(kind==='Сон'?37:16));p.hp=clamp(p.hp+3)}
  if(kind==='Лекарь'){const injured=people.find(i=>i.hp<95);if(injured)injured.hp=clamp(injured.hp+7)}
  if(kind==='Дружинник'||kind==='Дозор')p.xp+=.28*scale;
  if(kind==='Общение'){
    const other=people.find(i=>i!==p&&i.task?.kind===kind&&i.task.phase==='work'&&Math.hypot(i.x-p.x,i.y-p.y)<8);
    if(other){
      p.relations??={};const score=p.relations[other.id]||0;
      const dispute=rand(w)<.12; p.relations[other.id]=clamp(score+(dispute?-2:2),-15,40);
      p.mood=clamp(p.mood+(dispute?-3:4));if(age(w,p)<18&&age(w,other)>=18){p.knowledge+=.4;add(w,'ведение',.4)}
      if(p.partner===other.id&&score<10&&score+2>=10){story(w,p,'Сблизился с '+other.name);signal(w,p,'Родственная душа')}
      if(score<6&&p.relations[other.id]>=6){story(w,p,'Подружился с '+other.name);signal(w,p,'Подружились')}
      else if(dispute&&p.id%4===0)signal(w,p,'Поспорили');
    }else p.mood=clamp(p.mood+1);
  }
  return false;
}

export function liveTick(w,dt,safe=false) {
  const land=terrain(w);
  w.signals=w.signals.filter(s=>s.at+5>w.time);
  for(const f of land.fields) if(f.stage===1||f.stage===2)f.stage=w.time>=f.ready?3:w.time+6>=f.ready?2:1;
  w.homes=w.buildings.filter(b=>b.type==='Изба'&&!b.damage);
  w.claims=new Set(w.people.filter(p=>p.task?.phase!=='carry').flatMap(p=>p.task?.kind==='Лесоруб'?['tree'+p.task.ref]:p.task?.kind==='Земледелец'?['field'+p.task.ref]:[]));
  let i=0;
  for(const p of [...w.people]){
    i++;
    p.food=clamp(p.food-.52*dt);p.energy=clamp(p.energy-.52*dt);
    if(p.food<12){p.hp=clamp(p.hp-.52*dt,safe?1:0);p.sick=p.hp<65;p.mood=clamp(p.mood-.3*dt)}
    if(!p.hp){death(w,p,'погиб от истощения');continue}
    if(p.food<24&&w.res.пища>=1.35&&p.task&&!p.task.cargo&&p.task.kind!=='Еда')p.task=null;
    if(!p.task){
      const [kind,goal,duration,why,ref]=choose(w,p,i);
      p.task={kind,duration,why,ref,cargo:null};
      send(p,p.task,goal);
    }
    const t=p.task;
    if(t.phase==='walk'||t.phase==='carry'){
      const dx=t.x-p.x,dy=t.y-p.y;
      const travel=Math.min(1,lifeBalance.walk*dt/(Math.hypot(dx,dy)||1));
      p.x+=dx*travel;p.y+=dy*travel;
      if(travel===1){
        if(t.phase==='carry'){deliver(w,p,t);p.task=null}
        else {t.phase='work';t.left=t.duration;p.action=verbs[t.kind]}
      }
    }else{
      t.left-=dt;
      if(t.left<=0&&!work(w,p,t,w.people))p.task=null;
    }
  }
  delete w.homes;delete w.claims;
  if(w.time%10===0&&byType(w,'Торжище')&&w.res.пища>w.people.length*2){add(w,'пища',-3);add(w,'золото',2)}
}
