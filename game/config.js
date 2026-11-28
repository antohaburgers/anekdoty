export const cfg={day:60,year:48,offline:28800,start:{пища:100,древесина:80,камень:30,железо:0,квас:20,вера:100,ведение:0,золото:0},spin:10,needsStep:5,raidMin:5,raidMax:10,firstRaid:7,maxAge:83,houseSize:4};
export const jobs='Земледелец Охотник Рыбак Лесоруб Каменотёс Кузнец Строитель Квасовар Дружинник Ведун Волхв Лекарь'.split(' ');
export const traits='Трудолюбивый|Ленивый|Великий ведун|Любитель кваса|Медвежья сила|Неуязвимый оптимист|Подозрительный|Великий мыслитель|Потомственный кузнец|Любитель поспать|Избранник Перуна'.split('|');
export const stages=['Деревня русов','Городище','Великий град','Гиперборея'];
export const tech=[['Частокол','Кузница','Квасоварня','Сторожевая башня','Казармы'],['Каменные укрепления','Торжище','Великое капище','Академия ведания'],['Мастерская колесниц','Гиперборейская кузница','Оружейная предков']];
export const gates=[[22,45,45,20],[32,150,100,65],[48,400,170,110]];
export const enemies=['Болотные ящеры','Степные ящеры','Пещерные ящеры','Ящеры-диверсанты','Гиперборейские ящеры','Печенежский дозор','Разбойники','Ящерский полководец'];
export const legacies=['Большой род','Полные закрома','Закалённая дружина','Дар богов','Знания предков','Ясный разум'];
export const priority=['Равновесие','Пропитание','Зодчество','Дружина','Ведение'];
export const unitKinds=['Ополченец','Дружинник','Лучник','Тяжёлый дружинник','Богатырь','Великий ведун'];
export function rand(w){w.rng=(Math.imul(1664525,w.rng)+1013904223)>>>0;return w.rng/4294967296}
export const pick=(w,a)=>a[Math.floor(rand(w)*a.length)];
export const clamp=(n,min=0,max=100)=>Math.min(max,Math.max(min,n));
export const day=w=>Math.floor(w.time/cfg.day)+1;
export function log(w,msg,cat='События',detail={}){w.log.push({d:day(w),msg,cat,...detail});if(w.log.length>1200)w.log.shift();w.revision++}
export function add(w,key,n){w.res[key]=Math.max(0,w.res[key]+n)}
export const has=(w,type)=>w.buildings.some(b=>b.type===type);
export const buff=(w,god)=>w.buffs.filter(b=>b.god===god&&b.end>w.time).reduce((a,b)=>Math.max(a,b.power),0);
export const age=(w,p)=>Math.floor((w.time-p.born)/(cfg.day*cfg.year));

export const balance={houseWood:18,houseStone:6,buildEffort:8,blessingFaith:5,blessingSeconds:120,upgradeGold:25,upgradeWood:12,offlineBatch:20,spinSeconds:120,legendSeconds:300,raidReward:{пища:18,железо:5,вера:16,ведение:7,золото:9}};
export function level(w,type){return w.buildings.reduce((n,b)=>b.type===type?Math.max(n,b.level||1):n,0)}
export function capacity(w){return w.buildings.reduce((n,b)=>n+(b.type==='Изба'?cfg.houseSize+(b.level||1)-1:0),0)}
