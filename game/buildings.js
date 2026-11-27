import {gates,stages,tech,rand,log,has,add,balance,capacity} from './config.js';
export function build(w,type,x,y){const b={id:w.next++,type,x,y};w.buildings.push(b);return b}
export function seedVillage(w){for(const [type,x,y] of [['Изба',38,42],['Изба',48,34],['Изба',61,40],['Изба',64,57],['Изба',39,61],['Капище',52,50],['Костёр',49,60]])build(w,type,x+rand(w)*3,y+rand(w)*3)}
export function site(w){for(let i=0;i<60;i++){const x=23+rand(w)*53,y=23+rand(w)*55;if(w.buildings.every(b=>Math.hypot(x-b.x,y-b.y)>6))return [x,y]}return [25+rand(w)*50,25+rand(w)*50]}
export function project(w){
 const houses=w.buildings.filter(b=>b.type==='Изба').length;
 const plan=w.stage?tech.slice(0,w.stage).flat().find(t=>!has(w,t)):null;
 const type=w.people.length>=capacity(w)-2&&houses<135?'Изба':plan;
 if(!type||w.res.древесина<balance.houseWood||w.res.камень<balance.houseStone)return false;
 w.work=(w.work||0)+1;if(w.work>=balance.buildEffort){w.work=0;add(w,'древесина',-balance.houseWood);add(w,'камень',-balance.houseStone);build(w,type,...site(w));log(w,'Завершено строительство · '+type,'Зодчество')}return true
}
export function development(w){if(w.stage>=3)return;const [pop,k,wood,stone]=gates[w.stage];if(w.people.length>=pop&&w.res.ведение>=k&&w.res.древесина>=wood&&w.res.камень>=stone&&(!w.stage||tech[w.stage-1].every(t=>has(w,t)))){w.stage++;w.tech.push(...tech[w.stage-1]);log(w,'Началась новая эпоха · '+stages[w.stage]+'. Открыты '+tech[w.stage-1].join(', ')+'.','Открытия')}}


export function improve(w,id){
 const b=w.buildings.find(b=>b.id===id);if(!b)return false;
 const lv=b.level||1;if(lv>=3||w.res.золото<balance.upgradeGold*lv||w.res.древесина<balance.upgradeWood*lv)return false;
 add(w,'золото',-balance.upgradeGold*lv);add(w,'древесина',-balance.upgradeWood*lv);b.level=lv+1;log(w,b.type+' улучшено до уровня '+b.level,'Зодчество');return true
}
