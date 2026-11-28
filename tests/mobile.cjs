const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ru-RU'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://localhost:8173/anekdoty/';
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rusy.world.v1')));
  const click=k=>page.locator('[data-act="'+k+'"]').first().click();
  await page.goto(base);await page.waitForSelector('canvas');
  assert.equal(await page.locator('nav button').count(),4);
  for(const [width,height] of [[390,844],[375,667],[430,932]]){
   await page.setViewportSize({width,height});
   const box=await page.locator('canvas').boundingBox(), nav=await page.locator('nav').boundingBox();
   assert.ok(box.height>=height*.55,`Карта ${box.height}px при ${width}×${height}`);
   assert.ok((await page.locator('.oracle').boundingBox()).y+45<=nav.y);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setViewportSize({width:390,height:844});
  await click('resources');assert.equal(await page.locator('.stat').count(),8);
  await page.locator('[data-act="speed"][data-n="0"]').click();await page.locator('#close').click();
  const startFaith=(await saved()).res.вера;await click('visit');await page.locator('#spin').click();
  const rolled=await saved();assert.equal(rolled.res.вера,startFaith-10);
  await page.reload();await click('visit');assert.deepEqual(await page.locator('.stone small').allTextContents(),rolled.lastSpin);
  await page.locator('[data-name="Русы"]').click();await page.locator('.listbtn').first().click();
  await click('favorite');await page.getByText('Убрать из любимых').waitFor();
  await page.getByText('Благословить · 5 веры').click();await page.getByText('Благословение действует').waitFor();await page.locator('#close').click();
  await page.locator('[data-name="Летопись"]').click();await page.locator('#chron li').first().waitFor();
  await page.locator('#options').click();await page.getByText('Короткое вращение').waitFor();await page.locator('#close').click();
  await page.addInitScript(()=>{const s=localStorage.getItem('test.fixture');if(s){localStorage.removeItem('test.fixture');localStorage.setItem('rusy.world.v1',s)}});
  await page.evaluate(async()=>{
   const {world,advance}=await import('./game/sim.js');const {omens}=await import('./game/omens.js');
   const w=world(79);w.activeSeconds=64;omens(w,1);
   localStorage.setItem('test.fixture',JSON.stringify(w));
  });
  await page.reload();await page.waitForSelector('.choices button');
  await click('decision');await page.getByText('После решения').waitFor();assert.equal((await saved()).pendingOmen,null);
  await page.evaluate(async()=>{const {world,advance}=await import('./game/sim.js');const w=world(202);advance(w,240);w.speed=10;w.powers.push({id:w.next++,god:'Перун',count:1});localStorage.setItem('test.fixture',JSON.stringify(w))});
  await page.reload();await page.getByRole('heading',{name:'Поле боя'}).waitFor();
  await page.locator('#formation').selectOption('1');await click('fight');
  let b=await saved();assert.equal(b.battle.formation,1);assert.equal(b.battle.speed,1);const faith=b.res.вера;
  await page.locator('#spin').click();b=await saved();assert.equal(b.spins,1);assert.equal(b.res.вера,faith-10);
  await page.waitForFunction(()=>!document.querySelector('#spin').disabled);
  await page.locator('#quickpowers button').filter({hasText:'Перун'}).click();
  const c=await page.locator('canvas').boundingBox();
  const target=(await saved()).battle.units.find(u=>u.side);
  const factor=Math.min(c.width/512,c.height/344);
  await page.mouse.click(c.x+c.width/2+((8+target.x*4.96)-256)*factor,c.y+c.height/2+((8+target.y*3.28)-165.12)*factor);
  assert.ok((await saved()).battle.used.length);
  await click('auto');await page.locator('#dlg[open]').waitFor();assert.ok((await saved()).raids>0);
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  if(process.env.GAME_HTTP_PID)process.kill(Number(process.env.GAME_HTTP_PID),'SIGTERM');else await context.setOffline(true);
  await page.goto(base+'?offline=1');await page.locator('canvas').waitFor();await click('visit');await page.locator('#spin').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS: 375/390/430 px, мир, рулетка/перезагрузка, дилемма, строй, боевая руна, Перун, итог, PWA.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
