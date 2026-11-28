import {jobs,traits,rand,pick,age,day,log,cfg,clamp,capacity} from './config.js';
const names=[['Святозар','Добромир','Велемудр','Яромир','Громослав','Богдан','Ратибор','Светогор'],['Забава','Любава','Ведана','Милена','Ярослава','Рада','Лада','Береслава']];
const roots=['Квасослав','Медвед','Дубослав','Ведослав','Солнцеслав','Берёз','Святослав','Ратибор'];
export function citizen(w,parents=null){
 const gender=rand(w)<.5?0:1,id=w.next++,root=parents?parents[0].first:pick(w,roots),first=pick(w,names[gender]);
 const p={id,first,name:first+' '+root+(gender?'овна':'ович'),sex:gender?'Ж':'М',born:w.time-(parents?0:18+Math.floor(rand(w)*25))*cfg.year*cfg.day,job:parents?'Дитя':pick(w,jobs),strength:parents?Math.round((parents[0].strength+parents[1].strength)/2+rand(w)*4):8+Math.floor(rand(w)*10),stamina:parents?Math.round((parents[0].stamina+parents[1].stamina)/2):10+Math.floor(rand(w)*10),hp:100,sick:false,food:65+rand(w)*30,energy:65+rand(w)*30,mood:75,knowledge:0,xp:0,traits:[...new Set(Array.from({length:1+Math.floor(rand(w)*3)},()=>pick(w,traits)))],parents:parents?parents.map(p=>p.id):[],partner:null,children:[],dynasty:parents?parents[0].dynasty:root,inventory:[],action:'Отдыхает',x:40+rand(w)*20,y:40+rand(w)*20,tx:50,ty:50,story:[{d:day(w),msg:parents?'Рождение':'Прибытие в поселение'}],blessed:0};
 w.people.push(p);return p
}
export function story(w,p,msg){p.story.push({d:day(w),msg});if(p.story.length>60)p.story.splice(1,1)}
export function death(w,p,reason){story(w,p,reason);log(w,p.name+' — '+reason,'Род');w.archive[p.id]={...p,died:day(w)};if(p.nickname||p.favorite){log(w,'Ушёл великий рус · '+p.name+(p.nickname?' — '+p.nickname:''),'Легенды',{pid:p.id,important:true});for(const k of w.people.filter(k=>k.id===p.partner||p.children.includes(k.id)||p.parents.includes(k.id)))k.mood=clamp(k.mood-15)}w.people=w.people.filter(i=>i.id!==p.id);const mate=w.people.find(i=>i.id===p.partner);if(mate)mate.partner=null}
export function familyDay(w,safe=false){
 const adults=w.people.filter(p=>age(w,p)>=18),singles=adults.filter(p=>!p.partner);
 if(singles.length>1){const a=pick(w,singles),b=singles.find(b=>b.sex!==a.sex&&a.dynasty!==b.dynasty&&!a.children.includes(b.id)&&!b.children.includes(a.id)&&!b.parents.some(id=>a.parents.includes(id)));if(b){a.partner=b.id;b.partner=a.id;for(const [p,m] of [[a,b],[b,a]])story(w,p,'Свадьба · '+m.name);log(w,a.first+' и '+b.first+' сыграли свадьбу.','Род',{pid:a.id,important:true})}}
 const homes=capacity(w);
 if(w.people.length<homes&&w.res.пища>w.people.length&&rand(w)<.45){const mothers=adults.filter(p=>p.sex==='Ж'&&age(w,p)<49&&p.partner&&w.time-(p.lastBirth??-1e6)>600);if(mothers.length){const m=pick(w,mothers),f=adults.find(p=>p.id===m.partner);if(f){const c=citizen(w,[f,m]);m.lastBirth=w.time;for(const p of [m,f]){p.children.push(c.id);story(w,p,'Родился ребёнок · '+c.name)}log(w,'В роду '+c.dynasty+' родился ребёнок — '+c.name+'.','Род',{pid:c.id,important:true})}}}
 for(const p of [...w.people]){if(age(w,p)>=18&&p.job==='Дитя'){p.job='Земледелец';story(w,p,'Совершеннолетие');log(w,p.name+' вступает во взрослую жизнь.','Род')}if((!safe||w.people.length>1)&&age(w,p)>=cfg.maxAge&&rand(w)<.06)death(w,p,'смерть от старости')}
}

