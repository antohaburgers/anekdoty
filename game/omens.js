import {add,clamp,log,pick,rand} from './config.js';
import {citizen,story} from './citizens.js';
import {events} from './events.js';
import {signal,lifeBalance} from './life.js';

const parse = rows => rows.trim().split('\n').map(line=>line.split('|'));
const background=[
  ...events.map(([title,key,n])=>[title,key,Math.sign(Number(n))]),
  ...parse(`На крыше спорят вороны|ведение|1
По реке приплыла щепка с руной|вера|2
Кот стащил вяленого карася|пища|-1
Рыбаки поделились наживкой|пища|2
Дети сложили каменного ящера|камень|-1
Часовой поймал собственную тень|дух|1`)
];
const notable=parse(`Лещ пошёл против течения|пища|16
Болото вернуло железный котёл|железо|5
Ледоход унёс рыбацкие сети|пища|-9
Плотина бобров затопила поленницу|древесина|-9
Медовик спас вечерний сход|дух|8
Тёплый ветер подсушил дрова|древесина|12
Лесничий нашёл красную руду|железо|8
Ремесленники обменяли узоры|ведение|7
Целебная трава пробилась у амбара|здоровье|8
Гости раздали костяные обереги|вера|7
На рассвете провели общий обряд|вера|12
Щиты покрылись плесенью|дух|-6
Дружинники устроили учебный бой|опыт|4
Скоморох вернул долг деревне|золото|12
Родня привезла бочку молодого кваса|квас|8`);
const legendary=parse(`Предки зажгли северное сияние|вера|60
На берег выбросило клад древних русов|золото|45
Луна осветила забытый железный рудник|железо|35
Через деревню прошёл последний богатырь|богатырь|1
Колокол под землёй отозвался волхвам|ведение|55
Стая журавлей принесла семена предков|пища|80
Гром обжёг дуб и исцелил заболевших|здоровье|28
Квасное озеро забило из-под земли|квас|50
Стужа отступила от родового огня|дух|22
Великий лес открыл тайную делянку|древесина|75`);
const specs=parse(`bear|Медведь начал ведать|В лесу нашли медведя, который рассуждает о небесах.|Принять мудреца|Медведь поселится у капища|bear:1|Поставить воеводой|Дружина получит сильного воина|bearWar:1|Оставить в лесу|Медведь может вернуться с даром|chainBear:1
kvass|Великое квасное открытие|Новая бочка гудит так, будто внутри гроза.|Устроить пир|Настроение поднимется|дух:17|Угостить дружину|Боевой дух вырастет|war:1|Продать купцам|Казна получит 24 золота|золото:24
lizard|Ящер-перебежчик|К воротам пришёл ящер с половником. Просится к квасоварам.|Принять ящера|В деревне поселится новый ремесленник|lizard:1|Расспросить о дозоре|Часть врагов уйдёт из следующего отряда|scout:2|Дать гостинец|Пища уйдёт, слух о щедрости останется|gift:1
sky|Волхв переведал|Волхв утверждает, что берёзы знают больше людей.|Изучить берёзы|Потратьте 8 золота и получите 18 ведения|learn:18|Отправить спать|Участник восстановит силы|rest:1|Назначить ведуном|Участник получит прозвище и навык|sage:1
ruins|Трактор предков|Из-под старой избы торчит рычаг. Земля рядом слегка дрожит.|Изучить устройство|Поселение получит 24 ведения|ведение:24|Разобрать|В закрома поступит железо|железо:15|Завести|Машина даст урожай или сломается|tractor:1
kvass|Квасный бунт|Русы собрались у костра и стучат пустыми кружками.|Раскупорить запас|Потратьте 6 кваса и поднимите настроение|feast:6|Найти рецепт|Ремесленники усовершенствуют квасоварение|recipe:1
sky|Перун не берёт трубку|Капище молчит, хотя приношение разложено по правилам.|Исправить обряд|Капище получит 18 веры|вера:18|Отложить гадание|Жители получат 12 ведения|ведение:12
forest|Берёза предсказала будущее|На бересте проступили следы отряда, которого ещё никто не видел.|Послать дозор|Враг придёт меньшим отрядом|scout:1|Прочесть руны|Волхвы получат 15 ведения|ведение:15
river|Бобр требует мостовую пошлину|На мосту появились сырые ветки и счёт на четыре бревна.|Заплатить|Получить рыбу за 4 древесины|tradeFish:1|Перенести переправу|Привезти камень с дальнего берега|камень:12
forge|Горн запел басом|Каждый удар молота слышно за рекой.|Ковать щиты|Дружина получит снаряжение|gear:1|Продать угли|Казна получит 11 золота|золото:11
field|Репа с печатью рода|На клубне вырезано имя местного жителя.|Сохранить семена|На следующий день будет урожай|chainFood:1|Поделить репу|В амбар поступит 24 пищи|пища:24
ruins|Сундук без дна|Крышка есть, замок есть, дно кто-то вынес из летописи.|Опустить верёвку|В закрома поступит 12 железа|железо:12|Закрыть камнем|Волхвы получат 12 веры|вера:12
forest|Часовой и говорящий пень|Дозорный уверяет, что пень приказал усилить ворота.|Прислушаться|Следующий набег будет слабее|scout:1|Усадить у костра|Дозорный отдохнёт|rest:1
river|Щука просит вернуть икру|Из сети донеслось вполне внятное возражение.|Отпустить|Через день в реке станет больше рыбы|chainFood:1|Накормить соседей|Амбар получит 16 пищи|пища:16
field|Гуси заняли амбар|Птицы требуют считать себя отдельной дружиной.|Вывести на дозор|Дружина получит боевой дух|war:1|Открыть заднюю дверь|Русы спасут 12 пищи|пища:12
sky|Солнечный спор|Два ведуна поделили полдень пополам и зовут свидетеля.|Позвать жителей|Общий обряд принесёт 19 веры|вера:19|Сверить счёт дней|Оба научатся вести календарь|ведение:17
forge|Молот выбрал хозяина|Рукоять сама повернулась к одному из жителей.|Оставить мастеру|Дружинники получат оружие|gear:1|Сдать в кузню|В закромах появится 9 железа|железо:9
ruins|Обратная карта предков|Тропы сходятся к месту, которого на карте ещё нет.|Идти по меткам|Через день путники принесут припасы|chainFood:1|Расшифровать знаки|Поселение получит 21 ведение|ведение:21
forest|Леший потерял зимний тулуп|Просит две охапки веток и обещает подарок.|Помочь|Потратьте древесину и получите рыбу|tradeFish:1|Попросить присмотреть за дорогой|Дозор оттеснит часть отряда|scout:1
kvass|В бочке поселилось эхо|Любой приказ повторяется в кружке басом.|Петь с эхом|Жители получат 10 настроения|дух:10|Записать обряд|Поселение получит 14 веры|вера:14
lizard|Ящер потерял шлем|У околицы найден шлем, на котором выбито «вернуть владельцу».|Оставить на столбе|Следующий набег ослабеет|scout:1|Перековать|Дружина получит снаряжение|gear:1
field|Поле запросило выходной|Возле каждой борозды появился колышек с надписью «устал».|Дать земле отдохнуть|Урожай придёт через день|chainFood:1|Устроить обряд|Амбар и капище получат припасы|tractor:1
river|Гонец шёл по воде|Гонец принёс мокрое письмо и сухой мешочек.|Сушить письмо|Поселение получит 11 ведения|ведение:11|Вскрыть мешочек|Казна получит 18 золота|золото:18
forge|Наковальня требует имени|Ремесленники спорят, как величать третью наковальню.|Назвать в честь мастера|Участник получит прозвище и навык|sage:1|Выковать подарок|Дружинник получит снаряжение|gear:1
sky|Предки зовут на сход|Костёр сложил дым в фамильный знак.|Собрать родню|Семьи получат 14 настроения|дух:14|Принести зерно|Обряд обменяет пищу на веру|gift:1`);

export const omenCounts = [background.length,specs.length,notable.length,legendary.length];
function record(w,text,cat,p,important=true){
  log(w,text,cat,{pid:p?.id,important});
  if(p) signal(w,p,text.split(' · ')[0].slice(0,50),cat==='Легенды'?'rare':'omen');
}
function effect(w, p, code, n) {
  if(Object.hasOwn(w.res,code)){add(w,code,n);return code+' '+(n>0?'+':'')+n}
  if(code==='дух'||code==='здоровье'||code==='опыт') {
    for(const a of w.people){
      if(code==='дух')a.mood=clamp(a.mood+n);
      if(code==='здоровье')a.hp=clamp(a.hp+n,1);
      if(code==='опыт'&&a.job==='Дружинник')a.xp+=n;
    }
    return code+' '+n;
  }
  if(['bear','bearWar','lizard','богатырь','гость'].includes(code)){
    const guest=citizen(w);
    if(code==='bear'||code==='bearWar'){guest.name='Медведь Ведающий';guest.first='Медведь';guest.special=code==='bear'?'bear':'bearWar'}
    if(code==='lizard'){guest.name='Ящер Бочкин';guest.first='Бочкин';guest.special='lizard';guest.job='Квасовар';w.chains.push({type:'lizardTrust',at:w.time+120,pid:guest.id})}
    if(code==='bearWar'||code==='богатырь'){guest.job='Дружинник';guest.strength+=25;guest.xp=28}
    if(code==='bear')guest.job='Ведун';
    if(w.land){guest.x=77;guest.y=56}
    story(w,guest,'Поселился в деревне после божественного решения');
    return 'К поселению присоединился '+guest.name;
  }
  if(code==='scout'){w.scout=(w.scout||0)+n;return 'Дозор оттеснил часть вражеского отряда'}
  if(code==='gear'){const a=w.people.find(a=>a.job==='Дружинник'&&a.inventory.length<2);if(a){a.inventory.push(a.inventory.length?'Броня':'Оружие');story(w,a,'Получил снаряжение на сходе');return 'Снаряжение получил '+a.name}add(w,'железо',4);return 'Запас железа +4'}
  if(code==='rest'&&p){p.hp=clamp(p.hp+15);p.energy=100;return p.first+' восстановил силы'}
  if(code==='sage'&&p){p.nickname=p.nickname||'Берёзовый мудрец';p.knowledge+=10;p.skill=(p.skill||0)+5;story(w,p,'Признан мудрецом на сходе');return 'Сход признал мудрость '+p.first}
  if(code==='war'){w.buffs.push({god:'Ярило',power:1,end:w.time+180});return 'Дружина воодушевлена'}
  if(code==='recipe'){w.kvassRecipe=true;return 'Квасовары освоили новый рецепт'}
  if(code==='chainBear'||code==='chainFood'){w.chains.push({type:code,at:w.time+90,pid:p?.id});return 'История продолжится через несколько дней'}
  if(code==='gift'){add(w,'пища',-Math.min(5,w.res.пища));add(w,'вера',15);return 'Подношение принесло 15 веры'}
  if(code==='learn'){add(w,'золото',-Math.min(8,w.res.золото));add(w,'ведение',n);return 'Ведение +'+n}
  if(code==='feast'){add(w,'квас',-Math.min(n,w.res.квас));return effect(w,p,'дух',13)}
  if(code==='tradeFish'){add(w,'древесина',-Math.min(4,w.res.древесина));add(w,'пища',13);return 'Рыба доставлена в амбар'}
  if(code==='tractor'){const good=rand(w)<.75;add(w,good?'пища':'железо',good?32:5);return good?'Трактор распахал пойму':'Рычаг отломился. Собрано 5 железа'}
  if(code==='сила'&&p)p.strength+=n;
  if(code==='мудрость'&&p)p.knowledge+=n;
  return p?.name||'Предки одобряют';
}
function scenario(index){
  const [theme,title,description,...rest]=specs[index];
  const options=[];
  for(let i=0;i<rest.length;i+=3){
    const [code,n]=rest[i+2].split(':');
    options.push({label:rest[i],hint:rest[i+1],code,n:Number(n)});
  }
  return {index,theme,title,description,options};
}
function choice(w, key, list, predicate=()=>true){
  const recent=w.omenHistory[key]||[];
  const fresh=list.map((_,i)=>i).filter(i=>!recent.includes(i)&&predicate(list[i]));
  const options=fresh.length?fresh:list.map((_,i)=>i).filter(i=>predicate(list[i]));
  if(!options.length)return -1;
  const index=pick(w,options);
  w.omenHistory[key]=[...recent,index].slice(-Math.ceil(list.length*.65));
  return index;
}
export function omens(w,dt,allow=true){
  w.chains??=[];w.omenHistory??={};w.nextOmen??=[...lifeBalance.activity];
  for(const c of w.chains.filter(c=>c.at<=w.time)){
    const p=w.people.find(p=>p.id===c.pid);
    if(c.type==='lizardTrust'&&p){p.mood=clamp(p.mood+15);story(w,p,'Русы доверили ящеру бочки');record(w,'Ящеру доверили бочки','События',p);w.chains.push({type:'lizardRecipe',at:w.time+120,pid:p.id})}
    if(c.type==='lizardRecipe'&&p){w.kvassRecipe=true;w.scout=(w.scout||0)+2;story(w,p,'Изобрёл болотный квас и уговорил знакомых отступить');p.nickname='Болотный квасовар';record(w,'Бочкин придумал болотный квас','Легенды',p)}
    if(c.type==='chainBear'){add(w,'вера',22);record(w,'Медведь оставил у капища рунический камень · вера +22','События',p)}
    if(c.type==='chainFood'){add(w,'пища',25);record(w,'Должок вернулся в амбар · пища +25','События',p)}
  }
  w.chains=w.chains.filter(c=>c.at>w.time);
  if(!allow||!w.people.length)return;
  const p=pick(w,w.people);
  for(let j=0;j<2;j++){
    if(w.nextOmen[j]>w.time)continue;
    w.nextOmen[j]=w.time+(j?20+rand(w)*20:5+rand(w)*10);
    const rare=j&&w.time>180&&rand(w)<.07;
    const list=rare?legendary:j?notable:background;
    const index=choice(w,rare?'legend':j?'notable':'background',list,([,key,n])=>!Object.hasOwn(w.res,key)||Number(n)>=0||w.res[key]>0);
    if(index<0)continue;
    const [title,code,n]=list[index];
    const detail=effect(w,p,code,Number(n));
    record(w,title+' · '+detail,rare?'Легенды':j?'События':'Быт',p,!!j);
  }
  if(w.pendingOmen||w.activeSeconds<w.nextOmen[2])return;
  const index=choice(w,'dilemmas',specs,([theme])=>theme!=='lizard'||w.time>90);
  w.pendingOmen={...scenario(index),pid:p.id};
  w.nextOmen[2]=w.activeSeconds+45+rand(w)*45;
  w.revision++;
}
export function resolveOmen(w,index){
  const entry=w.pendingOmen,option=entry?.options[index];
  if(!option)return null;
  const p=w.people.find(p=>p.id===entry.pid);
  const result=effect(w,p,option.code,option.n);
  w.pendingOmen=null;
  record(w,entry.title+' · '+result,'Божественные события',p);
  if(p)story(w,p,'Сход: '+entry.title+'. '+option.label);
  return result;
}
