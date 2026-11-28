import {beginBattle,battleStep,formations,formationDetails,living,raidPlan,resolveBattle} from './combat.js';
import {omens,resolveOmen} from './omens.js';
import {portrait,tableau} from './portraits.js';
import {world,advance,away,upgrade,endWorld} from './sim.js';
import {cfg,day,age,stages,priority,legacies,log,gates,tech,add,balance} from './config.js';
import {spin,use,gods,godBy} from './runes.js';import {improve} from './buildings.js';import {assign} from './economy.js';import {story} from './citizens.js';
import {mountMap} from './art.js';import {icon} from './icons.js';import {ambience,setAudio,sound,setVolumes} from './audio.js';import {save,load,decode} from './save.js';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const tabs=['Мир','Русы','Дружина','Летопись'];let w,loadError,storing=true;
try{w=load()}catch(e){loadError=e.message;storing=false}if(!w)w=world(seed());else away(w);
let combatDebt=0;
let tab=w.battle?'Дружина':tabs[0],cleanup,spinning=false,filter='Все',modal=null,frame=0,last=performance.now(),lastPaint=0,toastTimer,rev=w.revision;
const elapsed=n=>Math.ceil(n/60)+' мин',dtxt=()=> 'Год '+(1+Math.floor(w.time/(48*60)))+' · День '+(1+Math.floor(w.time/60)%48),floor=Math.floor;
function persist(){if(!storing)return false;try{save(w);rev=w.revision;return true}catch{notify('Хранилище недоступно. Экспортируйте мир в настройках.');return false}}
function notify(msg){$('#toast').textContent=msg;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3300)}
function button(k,label,cl='',extra=''){return '<button data-act="'+k+'" class="'+cl+'" '+extra+'>'+label+'</button>'}
function section(title,graphic,extra=''){return '<div class="sectionHead"><h2 class="hstack">'+icon(graphic)+title+'</h2>'+extra+'</div>'}
function feed(items){return '<ul class="feed">'+items.slice().reverse().map(v=>'<li><b>День '+v.d+'</b><span class="'+(v.important?'important':'')+'">'+esc(v.msg)+(v.pid?button('person','К жителю','link','data-n="'+Number(v.pid)+'"'):'')+'</span></li>').join('')+'</ul>'}
function panel(content){return '<section class="panel">'+content+'</section>'}
function speed(){return '<div class="speeds">'+[0,1,2,5,10].map(n=>button('speed',n?'×'+n:'Ⅱ',n===w.speed?'sel':'','data-n="'+n+'" aria-label="'+(n?'Скорость '+n:'Пауза')+'"')).join('')+'</div>'}
function mapPanel(battle){return '<section class="mapcard">'+section(battle?'Поле боя':'Карта поселения',battle?'Дружина':'map','<small id="mapstatus"></small>')+'<div class="mapwrap"><canvas aria-label="Интерактивная карта"></canvas><span class="locator">'+(battle?'⚔ '+esc(w.battle.foe):'✧ Земли русов')+'</span><div class="tools">'+button('zoom','−','','data-n=".8" aria-label="Отдалить"')+button('zoom','+','','data-n="1.25" aria-label="Приблизить"')+button('zoom',icon('focus'),'','data-n="0" aria-label="Центрировать"')+'</div></div><div id="buffs"></div></section>'}
const colors=['#cfad60','#bf966b','#b4beb2','#9ab8bb','#e5b977','#e4bc71','#aacd93','#e9c15f'];
const stats=()=>'<div class="stats">'+Object.entries(w.res).map(([k,v],i)=>'<div class="stat" style="--tone:'+colors[i]+'">'+icon(k)+'<div><small>'+esc(k[0].toUpperCase()+k.slice(1))+'</small><strong>'+floor(v)+'</strong></div></div>').join('')+'</div>';
function raid(){const intel=w.raidIntel;const d=Math.max(0,w.nextRaid-w.time/60);return '<div class="hstack">'+icon('flag')+'<div><h3>'+(w.battle?'Идёт набег':'Дозор на рубеже')+'</h3><small>'+(w.battle?esc(w.battle.foe):intel?esc(intel.foe)+' · около '+intel.count+' · '+(intel.boss?'высокая угроза':'обычная угроза')+' · '+Math.ceil(d*60)+' с · дружина '+intel.trained:'До набега · '+Math.ceil(d)+' дн.')+'</small></div></div><div class="bar"><i style="width:'+Math.max(3,100-d*10)+'%"></i></div>'}
const opt=(n,s)=>'<option '+(n===s?'selected':'')+'>'+esc(n)+'</option>';
function overview(){const gate=gates[w.stage];return '<div class="row"><span>Население</span><strong>'+w.people.length+' душ</strong></div><div class="row"><label for="priority">Уклад</label><select id="priority">'+priority.map(n=>opt(n,w.priority)).join('')+'</select></div>'+(gate?'<p><small>До эпохи «'+stages[w.stage+1]+'» · жителей '+w.people.length+'/'+gate[0]+', ведения '+floor(w.res.ведение)+'/'+gate[1]+', древесины '+floor(w.res.древесина)+'/'+gate[2]+', камня '+floor(w.res.камень)+'/'+gate[3]+'.'+(w.stage?' Построить: '+tech[w.stage-1].filter(t=>!w.buildings.some(b=>b.type===t)).join(', '):'')+'</small></p>':'<p>Достигнута Гиперборея.</p>')}
function powerList(){if(!w.powers.length)return '<div class="empty">Запас сил пуст. Вращение в капище стоит 10 веры.</div>';
 const groups=new Map();for(const item of w.powers){const key=item.god+'-'+item.count;const stack=groups.get(key);if(stack)stack.qty++;else groups.set(key,{...item,qty:1})}
 return '<div class="grid padded">'+[...groups.values()].map(p=>{const g=godBy(p.god),legend=p.count===3,temp=['Сварог','Даждьбог','Стрибог','Ярило'].includes(p.god);return '<article class="tile entry"><small>'+g[0]+' · '+(legend?'Легендарные':g[4])+'</small><h3>'+g[legend?6:3]+(p.qty>1?' · '+p.qty+' шт.':'')+'</h3><p>'+g[5]+'</p><small>'+(legend?'Легендарная':p.count===2?'Усиленная ×2':'Обычная')+' · '+(temp?(legend?'5 мин':'2 мин'):'Мгновенно')+'</small>'+button('use',(p.god==='Перун'&&!w.battle||w.battle&&!battleGods.includes(p.god))?'Доступно в бою':'Применить','','data-n="'+p.id+'" '+((p.god==='Перун'&&!w.battle||w.battle&&!battleGods.includes(p.god))?'disabled':''))+'</article>'}).join('')+'</div>'}
function stones(){return (w.lastSpin||['Перун','Велес','Мокошь']).map((g,i)=>'<div class="stone" data-reel="'+i+'"><b>'+godBy(g)[2]+'</b><small>'+(w.lastSpin?g:'Руна')+'</small></div>').join('')}
function shrine(){return '<div class="reelsBox"><span class="over">БОЖЕСТВЕННЫЕ РУНЫ</span><div class="reels">'+stones()+'</div>'+button('spin','Вращать · 10 веры','gold','id="spin"')+'<p><small id="faith"></small></p></div><div class="lower">'+panel(section('Божественные силы','вера')+'<div id="powers">'+powerList()+'</div>')+'</div>'}
const battleGods=['Перун','Мокошь','Сварог','Стрибог','Ярило','Чернобог'];
function quickPowers(){
 const available=battleGods.map(g=>w.powers.filter(p=>p.god===g).sort((a,b)=>b.count-a.count)[0]).filter(Boolean);
 return available.map(p=>button('use',godBy(p.god)[2]+' '+p.god+(p.count>1?' ×'+p.count:''),'','data-n="'+p.id+'"')).join('');
}
function army(){
 const b=w.battle,list=w.people.filter(p=>p.job==='Дружинник');
 if(!b)return '<div class="layout">'+panel(section('Состав дружины','Дружина')+'<div class="padded">'+list.map(personButton).join('')+'</div>')+'<div class="panel raid" id="raid">'+raid()+'</div></div>'+(w.lastBattle?button('report','Последнее сражение'):'');
 const preparation=b.ready||b.awaiting;
 return '<div class="battle"><div class="combatHeader"><h2>Поле боя</h2><span id="battlecount"></span></div>'+mapPanel(true)
  +(preparation?'<div class="padded"><p>'+esc(b.foe)+' · '+b.units.filter(u=>u.side).length+' врагов</p><p>'+b.units.filter(u=>!u.side).slice(0,7).map(u=>esc(u.name)+' · '+esc(u.kind)+' · '+Math.floor(u.hp)+' ОЗ').join('<br>')+'</p><label for="formation">Построение</label><select id="formation">'+formations.map((f,i)=>'<option value="'+i+'" '+(i===b.formation?'selected':'')+'>'+f+'</option>').join('')+'</select><p id="formationHint">'+formationDetails[b.formation||0]+'</p><p>Вера '+floor(w.res.вера)+' · боевых даров '+w.powers.filter(p=>battleGods.includes(p.god)).length+'</p><div class="buttonline">'+button('fight','ЗА РУСОВ!','gold')+button('auto','Рассчитать бой')+'</div></div>':
   '<div class="fightControls"><div id="battleSpeeds">'+combatSpeed()+'</div><div class="combatRunes"><div class="reels">'+stones()+'</div><div>'+button('spin','Вращать · 10 веры','gold','id="spin"')+'<small id="faith"></small></div></div><div id="quickpowers" class="buttonline">'+quickPowers()+'</div><div class="buttonline">'+button('inventory','Все дары')+button('auto','Рассчитать бой')+'</div></div>')+'</div>';
}
function combatSpeed(){return '<div class="speeds">'+[0,1,2,4].map(n=>button('bspeed',n?'×'+n:'Ⅱ',n===w.battle?.speed?'sel':'','data-n="'+n+'" aria-label="'+(n?'Скорость боя '+n:'Пауза боя')+'"')).join('')+'</div>'}
function battleReport(){
 const b=w.lastBattle;if(!b)return;
 modal={type:'report'};
 show('<h2>'+(b.win?'Дружина выстояла':'Дружина отступила')+'</h2><p>'+esc(b.foe)+'</p><p>Бой · '+Math.round(b.elapsed||0)+' с · опыт выживших +'+(b.xp||0)+'</p><p>Потери · '+(b.lost?.length||0)+' русов, '+(b.foes||0)+' врагов</p><p>Погибли · '+(b.lost?.map(esc).join(', ')||'никто')+'</p><p>Ранены · '+(b.wounded?.map(esc).join(', ')||'никто')+'</p><p>Закрома · '+(Object.entries(b.gains||{}).map(([k,n])=>esc(k)+' '+Math.round(n)).join(', ')||'без изменений')+'</p><p>Дары · '+(b.used?.map(esc).join(', ')||'без вмешательства')+'</p>'+(b.hero?button('person','Герой боя · '+esc(b.hero.name)+' · '+b.hero.damage+' урона','link','data-n="'+b.hero.id+'"'):''));
}
function worldView(){return mapPanel(false)+'<div class="worldFoot"><div id="interest"></div>'+button('visit','ВЕДАТЬ','gold oracle')+'</div>'}
function dilemma(){
 const v=w.pendingOmen;if(!v)return;
 const p=w.people.find(p=>p.id===v.pid);
 modal={type:'omen'};
 show(tableau(v.theme)+'<h2>'+esc(v.title)+'</h2><p>'+esc(v.description)+'</p>'+(p?'<small>Участник · '+esc(p.name)+'</small>':'')+'<div class="choices">'+v.options.map((o,i)=>button('decision',esc(o.label)+'<small>'+esc(o.hint)+'</small>','','data-n="'+i+'"')).join('')+'</div>');
 $('#close').hidden=true;
}
function personButton(p){return button('person','<span class="portrait">'+portrait(p)+'</span><span>'+esc(p.name)+(p.favorite?' ★':'')+'<small>'+esc(p.job)+' · '+age(w,p)+' лет</small></span>','listbtn','data-n="'+p.id+'"')}
function peopleView(){return button('ancestors','Великие предки')+panel(section('Жители поселения','Русы','<select id="job" aria-label="Профессия">'+['Все',...new Set(w.people.map(p=>p.job))].map(n=>opt(n,filter)).join('')+'</select>')+'<div class="grid padded">'+w.people.filter(p=>filter==='Все'||p.job===filter).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)).map(personButton).join('')+'</div>')}
function fallen(){return panel('<div class="reelsBox"><span class="over">КОНЕЦ ЛЕТОПИСИ</span><h2>РУСЫ НЕ ВЕДАЛИ</h2><p>День '+day(w)+' · Отбито набегов '+w.wins+'</p><p>Наследие предков · '+w.legacy.points+'</p><div class="grid">'+legacies.map((s,i)=>button('upgrade',s+' · '+w.legacy.up[i]+'<br><small>Цена '+(1+w.legacy.up[i])+'</small>','','data-n="'+i+'" '+(w.legacy.points<=w.legacy.up[i]?'disabled':''))).join('')+'</div><p>'+button('rebirth','ВЕДАТЬ ЗАНОВО','gold')+'</p></div>')}
function render(){
 cleanup?.();cleanup=null;
 const mapMode=tab==='Мир'&&!w.dead;
 document.body.classList.toggle('worldMode',mapMode);
 $('#sound').innerHTML=icon(w.settings.audio?'sound':'mute');$('#options').innerHTML=icon('settings');
 $('nav').innerHTML=tabs.map(n=>button('tab',icon(n==='Мир'?'Поселение':n)+'<span>'+n+'</span>',n===tab?'sel':'','data-name="'+n+'"')).join('');
 $('#heading').innerHTML=mapMode?'<div class="worldHud"><strong>'+stages[w.stage]+'</strong><small id="date"></small>'+button('resources','<span id="hud"></span>','','aria-label="Ресурсы поселения"')+'</div>':'<div class="heading"><h1>'+(w.dead?'Наследие предков':tab)+'</h1><small id="date"></small></div>';
 $('#body').innerHTML=w.dead?fallen():mapMode?worldView():tab==='Капище'?shrine():tab==='Дружина'?army():tab==='Русы'?peopleView():panel(section('Записи летописца','Летопись','<select id="category" aria-label="Тип записи">'+['Все','Жители','Сражения','Божественные события','Экономика','Семьи','Легенды'].map(n=>opt(n,filter)).join('')+'</select>')+'<div id="chron"></div>');
 const canvas=$('canvas');if(canvas)cleanup=mountMap(canvas,()=>tab==='Мир'&&w.battle?{...w,battle:null,aiming:null}:w,openCard);update();
 if(w.pendingOmen&&!$('#dlg').open)dilemma();
}
function fill(id,html){const el=document.getElementById(id);if(el&&el.innerHTML!==html)el.innerHTML=html}
function update(){
 const intel=w.raidIntel;
 const significant=w.log.findLast(v=>v.important)||w.log[0];
 fill('hud',[[icon('Русы'),w.people.length,'Русы'],[icon('пища'),floor(w.res.пища),'Пища'],[icon('вера'),floor(w.res.вера),'Вера']].map(([i,n,title])=>'<span title="'+title+'">'+i+n+'</span>').join(''));
 fill('interest',w.pendingOmen?button('dilemma',esc(w.pendingOmen.title),'link'):w.battle?button('tab','Дружина ждёт знака','link','data-name="Дружина"'):intel?button('tab','Дозор · '+esc(intel.foe)+' · '+Math.ceil(w.nextRaid*60-w.time)+' с','alert','data-name="Дружина"'):!w.spins&&w.time<35?'<span>Капище ждёт. Нажми «ВЕДАТЬ», чтобы бросить руны.</span>':'<span>'+esc(significant?.msg||'')+'</span>');
 if(document.body.classList.contains('worldMode'))$('.worldHud strong').textContent=stages[w.stage];
 fill('battlecount',w.battle?[0,1].map(side=>w.battle.units.filter(u=>u.side===side&&living(u)).length).join(' : ')+' · '+(w.battle.ready?'Расстановка':w.battle.elapsed<11?'Сближение':w.aiming?'Укажите цель':'Столкновение'):'');
 if(!spinning)fill('quickpowers',quickPowers());
fill('date',dtxt());fill('stats',stats());fill('raid',raid());fill('mini',feed(w.log.slice(-3)));if($('#chron'))fill('chron',feed(w.log.filter(i=>filter==='Все'||({'Русы':'Жители','Набеги':'Сражения','Дозор':'Сражения','Руны':'Божественные события','Зодчество':'Экономика','Открытия':'Экономика','Род':'Семьи'}[i.cat]||i.cat)===filter)));fill('score','Побед · '+w.wins+'<br>Набегов · '+w.raids+(w.battle?'<p>В строю · '+[0,1].map(side=>w.battle.units.filter(u=>u.side===side&&u.hp>0&&!u.fled).length).join(' против ')+'</p>':''));
 fill('mapstatus',w.battle?'Бой':w.time%60>40?'Сумерки':'Светлый день');fill('buffs',w.buffs.map(b=>'<div class="activebuff">✧ '+esc(b.god)+' · '+Math.ceil(b.end-w.time)+' с</div>').join(''));fill('faith','Вера · '+floor(w.res.вера)+' &nbsp; | &nbsp; Вращений · '+w.spins);
 if($('#spin'))$('#spin').disabled=spinning||w.res.вера<10;if($('#overview')&&document.activeElement?.id!=='priority')fill('overview',overview())}
function show(html){$('#close').hidden=false;$('#sheet').innerHTML=html;if(!$('#dlg').open)$('#dlg').showModal()}
function biography(p){
 const year=Math.max(1,Math.floor(p.born/(cfg.day*cfg.year))+1);
 const opening=p.born<0?'Жил в поселении с момента его основания.':p.parents.length?'Родился в '+year+'-м году в роду '+p.dynasty+'.':'Прибыл в поселение на '+(p.story[0]?.d||1)+'-й день.';
 const feats=p.story.filter(e=>/прозвище|Прославился|Изобрёл|Признан|Подружился|выковал/.test(e.msg)).map(e=>e.msg+'.');
 return opening+' '+(p.battles?'Пережил сражений: '+p.battles+'. ':'')+feats.slice(-4).join(' ');
}
function openCard(type,id){if(type==='ground'){const n=w.aiming;w.aiming=null;if(n&&use(w,n,id)){sound('thunder');persist();update()}else {w.aiming=n;notify('Выберите область рядом с врагом')}return}modal={type,id};if(type==='building'){const b=w.buildings.find(v=>v.id===id);if(!b)return;show('<h2>'+esc(b.type)+'</h2><p>'+esc(({Изба:'Жильё для четырёх русов.',Капище:'Волхвы приносят веру. Здесь вращают каменные руны.',Костёр:'Здесь отдыхают и общаются жители.',Кузница:'Древесина и железо превращаются в оружие и броню.',Квасоварня:'Пища перерабатывается в квас.'})[b.type]||'Постройка эпохи «'+stages[w.stage]+'».')+'</p>'+(b.type==='Капище'?button('visit','Войти в капище','gold'):'')+ '<p>Уровень · '+(b.level||1)+'</p>'+((b.level||1)<3?button('improve','Улучшить · '+balance.upgradeGold*(b.level||1)+' золота, '+balance.upgradeWood*(b.level||1)+' древесины','','data-n="'+b.id+'" '+(w.res.золото<balance.upgradeGold*(b.level||1)||w.res.древесина<balance.upgradeWood*(b.level||1)?'disabled':'')):'')+'<br><small>Место · '+floor(b.x)+', '+floor(b.y)+'</small>');return}
 const p=w.people.find(i=>i.id===id)||w.archive[id];if(!p)return;const personLink=id=>{const c=w.people.find(i=>i.id===id)||w.archive[id];return c?button('person',esc(c.name),'link','data-n="'+id+'"'):''};show('<div class="personalPortrait">'+portrait(p)+'</div><span class="over">РОД '+esc(p.dynasty.toUpperCase())+'</span><h2>'+esc(p.name)+'</h2><p>'+esc(p.job)+' · '+(p.died?'Упокоен, день '+p.died:age(w,p)+' лет · '+esc(p.action)+(p.sick?' · Болен':''))+'</p>'+(p.nickname?'<strong>'+esc(p.nickname)+'</strong>':'')+(p.task&&!p.died?'<p>Цель · '+esc(p.task.goal)+'<br><small>'+esc(p.task.why)+'</small></p>':'')+'<p>Мастерство '+(p.skill||0)+' · Пережито боёв '+(p.battles||0)+'</p>'+button('favorite',p.favorite?'Убрать из любимых':'В любимые','','data-n="'+id+'"')+(p.died&&p.nickname?button('memorial','Возвести памятник','','data-n="'+id+'"'):'')+p.traits.map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'<div>'+Object.entries({'Здоровье':p.hp,'Сила':p.strength,'Выносливость':p.stamina,'Сытость':p.food,'Энергия':p.energy,'Настроение':p.mood,'Ведение':p.knowledge,'Боевой опыт':p.xp}).map(([k,v])=>'<div class="row">'+k+'<strong>'+floor(v)+'</strong></div>').join('')+'</div><h3>Родословная</h3><p>Родители · '+(p.parents.map(personLink).join(' ')||'Основатель рода')+'</p><p>Семья · '+([p.partner,...p.children].filter(Boolean).map(personLink).join(' ')||'Пока один')+'</p><p>Инвентарь · '+(p.inventory.map(esc).join(', ')||'Пусто')+'</p><h3>Биография</h3><p>'+esc(biography(p))+'</p><h3>Личная летопись</h3>'+feed(p.story)+(p.died?'':button('bless',p.blessed>w.time?'Благословение действует':'Благословить · 5 веры','gold','data-n="'+id+'" '+(w.res.вера<5||p.blessed>w.time?'disabled':''))))}
function settings(){modal={type:'settings'};show('<h2>Настройки мира</h2><p>Семя мира · '+w.seed+'</p><div class="row">Звуки'+button('audio',w.settings.audio?'Включены':'Выключены')+'</div><div class="row">Короткое вращение'+button('short',w.settings.short?'Включено':'Выключено')+'</div><h3>Звук и эффекты</h3>'+[['music','Музыка'],['ambient','Окружение'],['effects','Эффекты']].map(([id,title])=>'<label class="row">'+title+'<input type="range" min="0" max="1" step=".05" data-volume="'+id+'" value="'+(w.settings.volumes?.[id]??(id==='music'?.25:.8))+'"></label>').join('')+button('quality',w.settings.quality==='low'?'Качество · низкое':'Качество · высокое')+'<h3>Сохранение</h3><div class="buttonline">'+button('export','Экспорт JSON')+button('import','Импорт JSON')+button('reset','Новый мир','danger')+'</div><h3>Статистика</h3><p>Построек · '+w.buildings.length+' · Рождений в родах · '+[...w.people,...Object.values(w.archive)].filter(p=>p.parents.length).length+' · Вращений · '+w.spins+'</p><p>Открытия · '+(w.tech.map(esc).join(', ')||'Пока нет')+'</p><small>iPhone · в Safari откройте «Поделиться» → «На экран Домой».</small>')}
function changeTab(name){tab=name;filter='Все';render()}
function reset(legacy){const preferences={...w.settings};w=world(seed(),legacy);w.settings=preferences;storing=true;setAudio(w.settings.audio);persist();$('#dlg').close();changeTab('Мир')}
async function turn(){if(spinning)return;const before=structuredClone(w),result=spin(w);if(!result)return;if(!persist()){w=before;notify('Вращение отменено: сохранение недоступно.');return}
 spinning=true;sound('spin');update();const reels=[...document.querySelectorAll('.stone')],quick=w.settings.short||matchMedia('(prefers-reduced-motion: reduce)').matches;reels.forEach((e,i)=>{e.classList.add('turn');if(!quick)e.innerHTML='<div class="runewindow"><div class="strip">'+Array.from({length:7},(_,j)=>'<b>'+gods[(i+j)%gods.length][2]+'</b>').join('')+'</div></div><small>Вращение</small>'});for(let i=0;i<3;i++){await new Promise(r=>setTimeout(r,quick?35:i?325:520));const el=reels[i];if(el){el.innerHTML='<b>'+godBy(result[i])[2]+'</b><small>'+result[i]+'</small>';el.classList.remove('turn');if(result.every(s=>s===result[0]))el.classList.add('rare')}sound('stop')}
 spinning=false;fill('powers',powerList());update();notify(result.every(s=>s==='Ящер')?['Русы недостаточно ведали','Ящеры вмешались в обряд','Предки не одобрили','Капище временно недоступно','Велес ушёл за квасом'][w.spins%5]:result.every(s=>s===result[0])?godBy(result[0])[6]:result.join(' · '))}
function toggleAudio(){w.settings.audio=!w.settings.audio;setAudio(w.settings.audio);if(w.settings.audio)sound('power');persist();$('#sound').innerHTML=icon(w.settings.audio?'sound':'mute')}
$('#sound').onclick=toggleAudio;$('#options').onclick=settings;$('#close').onclick=()=>$('#dlg').close();$('#dlg').addEventListener('cancel',e=>{if(w.pendingOmen)e.preventDefault()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const k=b.dataset.act,n=Number(b.dataset.n);
 if(k==='tab')changeTab(b.dataset.name);if(k==='all')changeTab('Летопись');if(k==='zoom')$('canvas')?.dispatchEvent(new CustomEvent('mapzoom',{detail:n}));
 if(k==='fight'&&beginBattle(w)){sound('battle');persist();render()}
 if(k==='auto'&&w.battle){resolveBattle(w);endWorld(w);persist();render();battleReport()}
 if(k==='bspeed'&&w.battle){w.battle.speed=n;fill('battleSpeeds',combatSpeed());persist()}
 if(k==='report')battleReport();
 if(k==='resources'){modal={type:'resources'};show('<h2>Поселение</h2>'+stats()+'<div id="overview">'+overview()+'</div><h3>Время</h3><div id="speeds">'+speed()+'</div>')}
 if(k==='inventory'){modal={type:'inventory'};show('<h2>Дары богов</h2><div id="powers">'+powerList()+'</div>')}
 if(k==='dilemma')dilemma();
 if(k==='decision'){const result=resolveOmen(w,n);if(result){persist();show('<h2>После решения</h2><p>'+esc(result)+'</p>');update()}}
 if(k==='ancestors'){modal={type:'ancestors'};show('<h2>Великие предки</h2>'+Object.values(w.archive).filter(p=>p.nickname||p.favorite).map(personButton).join('')+'<p>Здесь хранится память об ушедших героях и любимых жителях.</p>')}
 if(k==='favorite'){const p=w.people.find(p=>p.id===n)||w.archive[n];if(p){p.favorite=!p.favorite;persist();openCard('person',n)}}
 if(k==='memorial'){const p=w.archive[n];if(p&&!w.buildings.some(b=>b.memorial===n)&&!w.memorial){w.memorial=n;persist();notify('Строители возведут памятник');$('#dlg').close()}}

 if(k==='speed'){w.speed=n;persist();fill('speeds',speed())}if(k==='spin')void turn();if(k==='use'&&!spinning){const god=w.powers.find(p=>p.id===n)?.god;if(god==='Перун'&&w.battle){w.aiming=n;$('#dlg').close();if(tab!=='Дружина')changeTab('Дружина');update();return}if(use(w,n)){sound('power');if(tab==='Капище'){const reels=$('.reelsBox');reels?.animate([{boxShadow:'inset 0 0 90px #e8bf7a86'},{boxShadow:'inset 0 0 0 transparent'}],{duration:w.settings.short?140:1000})}persist();fill('powers',powerList());update()}}
 if(k==='improve'&&improve(w,n)){persist();openCard('building',n)}
 if(k==='person')openCard('person',n);if(k==='visit'){$('#dlg').close();changeTab('Капище')}
 if(k==='bless'){const p=w.people.find(p=>p.id===n);if(p&&w.res.вера>=5&&p.blessed<=w.time){add(w,'вера',-5);p.blessed=w.time+120;story(w,p,'Божество благословило труды');log(w,p.name+' получил благословение.','Руны');persist();openCard('person',n)}}
 if(k==='quality'){w.settings.quality=w.settings.quality==='low'?'high':'low';persist();settings()}
 if(k==='audio'){toggleAudio();settings()}if(k==='short'){w.settings.short=!w.settings.short;persist();settings()}
 if(k==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(w)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='rusy-'+w.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 if(k==='import')$('#file').click();if(k==='reset')show('<h2>Начать новый мир?</h2><p>Текущее поселение и его наследие будут удалены.</p>'+button('confirmReset','Удалить и основать заново','danger'));if(k==='confirmReset')reset();if(k==='upgrade'&&upgrade(w,n)){persist();render()}if(k==='rebirth'&&w.dead)reset(w.legacy)
});
document.addEventListener('change',e=>{if(e.target.id==='formation'&&w.battle){w.battle.formation=Number(e.target.value);fill('formationHint',formationDetails[w.battle.formation]);persist()}if(e.target.dataset.volume){(w.settings.volumes??={})[e.target.dataset.volume]=Number(e.target.value);setVolumes(w.settings.volumes);persist()}if(e.target.id==='priority'){w.priority=e.target.value;assign(w);persist();update()}if(['job','category'].includes(e.target.id)){filter=e.target.value;render()}});
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const imported=decode(await f.text());if(confirm('Заменить текущий мир сохранением из файла?')){w=imported;storing=true;w.saved=Date.now();persist();setVolumes(w.settings.volumes||{});setAudio(w.settings.audio);$('#dlg').close();changeTab(w.battle?'Дружина':'Мир');notify('Мир восстановлен.')}}catch{notify('Файл сохранения повреждён или несовместим.')}e.target.value=''};
function loop(now){const dt=Math.max(0,Math.min(2,(now-last)/1000));last=now;if(!document.hidden){const battle=!!w.battle,dead=w.dead,oldDay=day(w);
 if(w.battle){
   combatDebt+=dt*w.battle.speed;
   while(w.battle&&combatDebt>=.1){battleStep(w,.1);combatDebt-=.1}
 }else if(!w.pendingOmen){
   combatDebt=0;
   if(w.speed&&!spinning&&(!$('#dlg').open||modal?.type==='inventory'))w.activeSeconds+=dt;
   advance(w,dt*w.speed,false,true,!spinning&&!$('#dlg').open);
 }
 if(w.pendingOmen&&!$('#dlg').open){sound('warning');dilemma()}
if(!battle&&w.battle){sound('warning');$('#dlg').close();changeTab('Дружина')}if(battle&&!w.battle){endWorld(w);sound(w.lastBattle?.win?'win':'lose');render();battleReport()}if(day(w)!==oldDay&&w.nextRaid*60-w.time<=60)sound('warning');if(dead!==w.dead||(day(w)!==oldDay&&['Русы','Дружина'].includes(tab)&&!w.battle))render();if(w.revision!==rev){persist();if($('#powers')&&!spinning)fill('powers',powerList())}if(now-lastPaint>750){update();ambience(w);lastPaint=now}}
 frame=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();else{away(w);last=performance.now();if(w.battle)tab='Дружина';render();persist()}});window.addEventListener('pagehide',persist);setInterval(()=>{if(!document.hidden)persist()},15000);
setVolumes(w.settings.volumes||{});setAudio(w.settings.audio);render();persist();if(loadError)notify('Сохранение не прочитано. Можно импортировать копию в настройках.');frame=requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notify('Офлайн-режим пока недоступен.'));

