const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
  let p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'}),errors=[];
  p.on('pageerror',err=>{errors.push(err.message);console.error(err)});
  await p.goto(url);p.setDefaultTimeout(3500);
  const ui=q=>p.locator(q),click=q=>ui(q).click(),get=()=>p.evaluate(()=>structuredClone(D)),change=async(q,t)=>{await ui(q).fill(String(t));await ui(q).press('Enter')};
  const old=await p.evaluate(()=>{let prev=JSON.parse(project());delete prev.data.grid;return restore(prev).grid});
  assert.equal(old.step,.5);assert.equal(old.enabled,false);
  await click('#snapToggle');assert.equal((await get()).grid.linked,true);
  await click('#precision');await click('#linkY');await click('#ok');await change('#radiusNum',42);
  assert.equal((await get()).r,42);
  assert.equal(await ui('#radius').inputValue(),'15');
  assert.ok(await ui('#radiusBlock .electric').isVisible());assert.equal(await p.evaluate(()=>document.querySelector('#radiusBlock .electric').getAnimations({subtree:true}).length),3);
  await change('#y','80.74');let d=await get();
  assert.equal(d.p[18][1],80.5);assert.notEqual(d.p[0][1],16);assert.notEqual(d.p[17][1]*2%1,0);
  await p.mouse.move(0,0);await p.waitForSelector('#toast',{state:'hidden'});
  await p.screenshot({path:'dev/expanded.png',fullPage:true});
  await p.reload();assert.equal((await get()).r,42);assert.equal((await get()).grid.enabled,true);
  await ui('#radius').click({position:{x:60,y:3}});assert.ok(!await ui('#radiusBlock .electric').isVisible());
  assert.equal(Number(await ui('#radiusNum').inputValue()),(await get()).r);
  await change('#radiusNum',15);assert.ok(!await ui('#radiusBlock .electric').isVisible());await change('#radiusNum',16);assert.ok(await ui('#radiusBlock .electric').isVisible());
  await change('#radiusNum',0);assert.equal((await get()).r,16);await change('#radiusNum',4);
  await click('#incY');assert.equal((await get()).p[18][1],81);await p.keyboard.press('ArrowDown');assert.equal((await get()).p[18][1],80.5);
  await click('#precision');await ui('#stepY').fill('0');await click('#ok');assert.match(await ui('#error').innerText(),/大于/);
  await click('[data-step="0.25"]');await click('#linkY');await ui('#digits').selectOption('3');await p.locator('#dialog').screenshot({path:'dev/precision.png'});await click('#ok');
  await change('#y','76.37');d=await get();assert.equal(d.p[18][1],76.25);assert.ok(d.p.slice(14,23).every(([x,y])=>Number.isInteger(y*4)));
  assert.equal(await ui('.col.active div:last-child').textContent(),'76.250');
  console.log('V1 settings, persistent radius, lightning, grid nudges, typed Y, linked Y pass');
  const coord=()=>p.evaluate(()=>{let r=plot.getBoundingClientRect();return [r.x+geom.X(D.p[D.idx][0]),r.y+geom.Y(D.p[D.idx][1])]});
  const drag=async dy=>{let [x,y]=await coord();await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+1,y+dy,{steps:6});await p.mouse.up()};
  await drag(32);d=await get();assert.ok(d.p[18][1]<76);assert.ok(d.p.slice(14,23).every(([x,y])=>Number.isInteger(y*4)));
  await p.keyboard.down('Alt');await drag(13);await p.keyboard.up('Alt');assert.ok(!Number.isInteger((await get()).p[18][1]*4));
  await click('[data-mode="0"]');await click('#precision');await ui('#stepY').fill('0.1');await ui('#baseY').fill('0.05');await ui('#stepX').fill('0.2');await click('#ok');
  await change('#y','-0.2');assert.equal((await get()).p[18][1],-0.25);
  await click('#incY');assert.equal((await get()).p[18][1],-0.15);
  await click('#fix');await change('#x','18.13');assert.equal((await get()).p[18][0],18.2);
  await click('[data-tool="add"]');await ui('#plot').click({position:{x:291,y:114}});
  d=await get();assert.equal(d.p.length,32);assert.ok(Math.abs(d.p[d.idx][1]*20%2)===1);
  await click('#undo');await click('#reset');await click('#ok');await click('#analyse');
  await click('.summaryGrid button:last-child');assert.equal((await get()).idx,18);
  await p.keyboard.press('t');assert.equal((await get()).idx,23);
  await click('#batch');await click('#wholeRange');await ui('#op').selectOption('ends');await click('#ok');
  d=await get();assert.ok(d.locked[0]&&d.locked.at(-1));
  await click('#batch');await ui('#op').selectOption('grid');await click('#ok');d=await get();
  assert.equal(d.p[0][1],16);assert.equal(d.p[1][1],21.05);assert.equal(d.p.at(-1)[1],81);
  await click('#batch');await ui('#op').selectOption('mirror');await ui('#val').fill('0');await click('#ok');
  assert.equal((await get()).p[1][1],-21.05);await click('#undo');assert.equal((await get()).p[1][1],21.05);
  console.log('drag, Alt, custom origin and step, X, point insert, peak/valley, batch and undo pass');
  assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
