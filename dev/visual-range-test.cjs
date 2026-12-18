const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const get=()=>p.evaluate(()=>structuredClone(D)),click=q=>p.locator(q).click();
  const center=async q=>{const r=await p.locator(q).boundingBox();assert.ok(r,'missing '+q);return [r.x+r.width/2,r.y+r.height/2]};
  const xy=i=>p.evaluate(i=>{const r=plot.getBoundingClientRect();return [r.x+geom.X(D.p[i][0]),r.y+geom.Y(D.p[i][1])]},i);
  const dragHandle=async(key,toIdx,abort=false)=>{
   const [x,y]=await center('[data-handle="'+key+'"]');
   const [tx]=await xy(toIdx);
   await p.mouse.move(x,y);
   await p.mouse.down();
   await p.mouse.move(tx,y,{steps:8});
   if(abort)await p.keyboard.press('Escape');
   await p.mouse.up();
   await p.mouse.move(0,0);
  };
  const dragDual=async(host,part,frac)=>{
   const track=await p.locator(host+' .dualTrack').boundingBox();
   const [x,y]=await center(host+' [data-part="'+part+'"]');
   await p.mouse.move(x,y);await p.mouse.down();
   await p.mouse.move(track.x+track.width*frac,y,{steps:8});
   await p.mouse.up();
  };

  // 1. Modes 1-3 canvas radius handles & weight profile
  await p.waitForSelector('[data-handle="radiusRight"]',{state:'visible'});
  assert.equal(await p.locator('#radiusPreview').count(),1);
  assert.equal(await p.locator('[data-handle="radiusLeft"]').count(),1);
  assert.equal(await p.locator('[data-handle="radiusRight"]').count(),1);
  const [rx,ry]=await center('[data-handle="radiusRight"]');
  await p.mouse.move(rx,ry);
  assert.ok(await p.locator('#radiusNum.adjusting').count());
  await dragHandle('radiusRight',25);
  assert.equal((await get()).r,7);
  assert.equal(await p.inputValue('#radiusNum'),'7');
  assert.equal(await p.inputValue('#radius'),'7');
  await dragHandle('radiusLeft',16,true);
  assert.equal((await get()).r,7);
  await click('[data-dir="-1"]');
  assert.equal(await p.locator('[data-handle="radiusLeft"]').count(),1);
  assert.equal(await p.locator('[data-handle="radiusRight"]').count(),0);
  await click('[data-dir="1"]');
  assert.equal(await p.locator('[data-handle="radiusLeft"]').count(),0);
  assert.equal(await p.locator('[data-handle="radiusRight"]').count(),1);
  await click('[data-dir="0"]');
  await p.locator('#strength').fill('0');
  assert.equal(await p.locator('[data-handle="radiusRight"]').count(),1);
  await dragHandle('radiusRight',23);
  assert.equal((await get()).r,5);
  await p.locator('#strength').fill('100');
  await p.fill('#radiusNum','25');await p.press('#radiusNum','Enter');
  assert.equal((await get()).r,25);
  const [crx,cry]=await center('[data-handle="radiusRight"]');
  await p.mouse.click(crx,cry);
  assert.equal((await get()).r,25);
  await dragHandle('radiusRight',22);
  assert.equal((await get()).r,4);
  await click('#lock');
  assert.equal(await p.locator('[data-handle]').count(),0);
  await click('#lock');
  const undoBase=await p.evaluate(()=>undo.length);
  // Snapshot Mode 1 with smooth radius
  await p.selectOption('#scope','radius');
  await p.mouse.move(0,0);await p.waitForSelector('#toast',{state:'hidden'}).catch(()=>{});
  await p.screenshot({path:__dirname+'/vr-mode1.png'});
  console.log('1. Modes 1-3 radius handles passed');

  // 2. Smooth radius handles & slider
  assert.equal(await p.locator('[data-handle="smoothRadLeft"]').count(),1);
  assert.equal(await p.locator('[data-handle="smoothRadRight"]').count(),1);
  assert.ok(await p.isVisible('#smoothKey'));
  const [srx,sry]=await center('[data-handle="smoothRadRight"]');
  await p.mouse.move(srx,sry);await p.mouse.down();
  await p.mouse.move((await xy(24))[0],sry,{steps:6});
  assert.ok(await p.locator('#plot [stroke="#008b76"]').count(),'live smooth preview on radius drag');
  await p.mouse.up();await p.mouse.move(0,0);
  assert.equal((await get()).smooth.radius,6);
  assert.equal(await p.inputValue('#smoothRadius'),'6');
  await dragHandle('smoothRadLeft',16,true);
  assert.equal((await get()).smooth.radius,6);
  await p.locator('#smoothRadiusRange').fill('4');
  assert.equal((await get()).smooth.radius,4);
  await p.fill('#smoothRadius','20');await p.press('#smoothRadius','Enter');
  assert.ok(await p.locator('#smoothRadiusRow .trackWrap.charged').count());
  await p.fill('#smoothRadius','3');await p.press('#smoothRadius','Enter');
  console.log('2. Smooth radius handles & slider passed');

  // 3. Smooth custom handles, center move, sidebar dual slider, pickSmooth sweep
  await p.selectOption('#scope','custom');
  await p.fill('#smoothLo','8');await p.press('#smoothLo','Enter');
  await p.fill('#smoothHi','15');await p.press('#smoothHi','Enter');
  assert.equal(await p.locator('[data-handle="smoothLo"]').count(),1);
  assert.equal(await p.locator('[data-handle="smoothHi"]').count(),1);
  await dragHandle('smoothLo',5);
  assert.equal((await get()).smooth.start,5);
  await dragHandle('smoothHi',18,true);
  assert.equal((await get()).smooth.end,14);
  // Drag center smoothMove bar right by 3 points
  const smMid=await p.evaluate(()=>{const r=plot.getBoundingClientRect(),h=geom.handles.find(v=>v.key==='smoothMove');return [r.x+(h.x1+h.x2)/2,r.y+h.y]});
  const dx3=(await xy(13))[0]-(await xy(10))[0];
  await p.mouse.move(smMid[0],smMid[1]);await p.mouse.down();
  await p.mouse.move(smMid[0]+dx3,smMid[1],{steps:6});
  await p.screenshot({path:__dirname+'/vr-smooth.png'});
  await p.mouse.up();await p.mouse.move(0,0);
  let d=await get();assert.equal(d.smooth.end-d.smooth.start,9);assert.ok(d.smooth.start>5);
  // Sidebar dual slider
  await dragDual('#smoothRange','lo',0.1);
  d=await get();assert.ok(d.smooth.start<=4);
  // PickSmooth sweep tool
  await click('#pickSmooth');assert.equal(await p.evaluate(()=>tool),'smoothSelect');
  const [p6x]=await xy(6),[p12x]=await xy(12);
  const midY=await p.evaluate(()=>{const r=plot.getBoundingClientRect();return r.y+(geom.T+geom.B)/2});
  await p.mouse.move(p6x,midY);await p.mouse.down();await p.mouse.move(p12x,midY,{steps:6});await p.mouse.up();
  assert.equal(await p.evaluate(()=>tool),'edit');
  d=await get();assert.equal(d.smooth.start,6);assert.equal(d.smooth.end,12);
  // Clickable scopeHint quick action
  await p.selectOption('#scope','selection');
  assert.ok(await p.locator('#scopeHint.action').count());
  await click('#scopeHint');assert.equal(await p.evaluate(()=>tool),'select');
  await p.keyboard.press('Escape');
  console.log('3. Smooth custom handles, move, dual slider, sweep & scopeHint passed');

  // 4. Mode 4 interval handles, center move, edge-fade diamonds, sidebar sliders
  await click('[data-mode="4"]');
  await p.selectOption('#scope','edges');
  assert.ok(await p.locator('#scopeHint.action').count());
  await click('#scopeHint');
  assert.equal((await get()).edge.side,'both');
  assert.equal(await p.locator('[data-handle="edgeLeft"]').count(),1);
  assert.equal(await p.locator('[data-handle="edgeRight"]').count(),1);
  await dragHandle('edgeLeft',8);
  d=await get();assert.equal(d.edge.leftSize,d.lo-8);
  assert.equal(await p.inputValue('#leftSize'),String(d.edge.leftSize));
  await dragHandle('edgeRight',28,true);
  assert.equal((await get()).edge.rightSize,4);
  await p.locator('#rightSizeRange').fill('6');
  assert.equal((await get()).edge.rightSize,6);
  // Drag rangeMove center pill
  const beforeMove=await get();
  const [rmx,rmy]=await center('[data-handle="rangeMove"]');
  await p.mouse.move(rmx,rmy);await p.mouse.down();
  await p.mouse.move(rmx-dx3,rmy,{steps:6});await p.mouse.up();await p.mouse.move(0,0);
  d=await get();assert.equal(d.hi-d.lo,beforeMove.hi-beforeMove.lo);assert.ok(d.lo<beforeMove.lo);
  // Mode 4 single-point collapse then expand
  await p.fill('#from','15');await p.press('#from','Enter');
  await p.fill('#to','15');await p.press('#to','Enter');
  await p.fill('#from','15');await p.press('#from','Enter');
  assert.equal((await get()).lo,(await get()).hi);
  await dragHandle('rangeLo',18);
  assert.ok((await get()).hi>(await get()).lo,'single-point handle expands without sticking');
  // Sidebar dual slider on Mode 4
  await dragDual('#boundsRange','lo',0.3);
  await dragDual('#boundsRange','hi',0.7);
  d=await get();assert.ok(d.lo>=8&&d.lo<=11&&d.hi>=19&&d.hi<=23);
  await p.fill('#leftSize','20');await p.press('#leftSize','Enter');
  assert.ok(await p.locator('#leftRow .trackWrap.charged').count());
  await p.fill('#leftSize','5');await p.press('#leftSize','Enter');
  await p.selectOption('#scope','custom');
  await p.mouse.move(0,0);
  await p.screenshot({path:__dirname+'/vr-mode4.png'});
  await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(140);
  await p.screenshot({path:__dirname+'/vr-mode4-1280.png'});
  await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(120);
  console.log('4. Mode 4 handles, move, edge diamonds & sidebar sliders passed');

  // 5. Mode 7 asymmetric sliders
  await click('#asymMode');
  assert.equal(await p.locator('[data-handle]').count(),4,'follow/asym keeps exactly 4 handles');
  await p.locator('#asymleftInnerRange').fill('5');
  await p.locator('#asymrightOuterRange').fill('0');
  d=await get();assert.equal(d.asym.leftInner,5);assert.equal(d.asym.rightOuter,0);
  await p.fill('#asymleftOuter','19');await p.press('#asymleftOuter','Enter');
  assert.ok(await p.locator('#asymPanel .trackWrap.charged').count());
  await p.fill('#asymleftOuter','4');await p.press('#asymleftOuter','Enter');
  await p.mouse.move(0,0);
  await p.screenshot({path:__dirname+'/vr-mode7.png'});
  console.log('5. Mode 7 asymmetric sliders passed');

  // 5b. Follow-point & asymmetric transition curve and strength
  await click('#followMode');
  await p.selectOption('#followCurve','linear');
  await p.locator('#followStrength').fill('50');
  assert.equal(await p.locator('#followStrengthText').textContent(),'50%');
  await p.screenshot({path:__dirname+'/vr-mode6-fade.png'});
  const f0=await get();
  await p.fill('#y',String(f0.p[f0.idx][1]+20));await p.press('#y','Enter');
  const f1=await get();
  f1.p.forEach((v,i)=>{
   const k=Math.abs(i-f0.idx),{inner,outer}=f0.followPoint;
   const w=k<=inner?1:k<=inner+outer?0.5*(1-(k-inner)/(outer+1)):0;
   assert.ok(Math.abs(v[1]-f0.p[i][1]-20*w)<1e-8,'follow linear 50% at '+i);
  });
  await click('#undo');
  // 0% strength keeps outer handles at configured width and prevents outer points from moving
  await p.locator('#followStrength').fill('0');
  assert.equal(await p.locator('[data-handle="rightOuter"]').count(),1);
  await dragHandle('rightOuter',(await get()).idx+(await get()).followPoint.inner+5);
  assert.equal((await get()).followPoint.outer,5);
  await dragHandle('rightOuter',(await get()).idx+(await get()).followPoint.inner+4);
  assert.equal((await get()).followPoint.outer,4);
  const fz0=await get();
  await p.fill('#y',String(fz0.p[fz0.idx][1]+10));await p.press('#y','Enter');
  const fz1=await get();
  assert.equal(fz1.p[fz0.idx+fz0.followPoint.inner][1],fz0.p[fz0.idx+fz0.followPoint.inner][1]+10);
  assert.equal(fz1.p[fz0.idx+fz0.followPoint.inner+1][1],fz0.p[fz0.idx+fz0.followPoint.inner+1][1]);
  await click('#undo');
  await p.selectOption('#followCurve','cosine');
  await p.locator('#followStrength').fill('100');
  // Asymmetric independent curves & strengths
  await click('#asymMode');
  await p.fill('#asymleftOuter','4');await p.press('#asymleftOuter','Enter');
  await p.fill('#asymrightOuter','3');await p.press('#asymrightOuter','Enter');
  await p.selectOption('#asymleftCurve','fast');
  await p.selectOption('#asymrightCurve','slow');
  await p.locator('#asymleftStrength').fill('80');
  await p.locator('#asymrightStrength').fill('25');
  await p.mouse.move(0,0);
  await p.screenshot({path:__dirname+'/vr-mode7-fade.png'});
  await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(120);
  await p.screenshot({path:__dirname+'/vr-mode7-1280.png'});
  await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(100);
  const a0=await get();
  await p.fill('#y',String(a0.p[a0.idx][1]-16));await p.press('#y','Enter');
  const a1=await get();
  a1.p.forEach((v,i)=>{
   const k=Math.abs(i-a0.idx),isL=i<a0.idx;
   const inner=isL?a0.asym.leftInner:a0.asym.rightInner,outer=isL?a0.asym.leftOuter:a0.asym.rightOuter;
   const t=(k-inner)/(outer+1);
   const w=k<=inner?1:k<=inner+outer?(isL?0.8*(1-t)**2:0.25*(1-t*t)):0;
   assert.ok(Math.abs(v[1]-a0.p[i][1]+16*w)<1e-8,'asym fade at '+i);
  });
  await click('#undo');
  // Project persistence & migration & validation
  assert.ok(await p.evaluate(()=>{
   const saved=JSON.parse(project());
   const r1=restore(structuredClone(saved));
   if(r1.followFade.leftCurve!=='fast'||r1.followFade.rightStrength!==25)return false;
   const old=structuredClone(saved);delete old.data.followFade;
   const r2=restore(old);
   if(r2.followFade.curve!=='cosine'||r2.followFade.strength!==100)return false;
   let bad=false;
   try{const b=structuredClone(saved);b.data.followFade.curve='bogus';restore(b)}catch{bad=true}
   if(!bad)return false;
   bad=false;
   try{const b=structuredClone(saved);b.data.followFade.strength=101;restore(b)}catch{bad=true}
   return bad;
  }));
  await p.selectOption('#asymleftCurve','cosine');await p.selectOption('#asymrightCurve','cosine');
  await p.locator('#asymleftStrength').fill('100');await p.locator('#asymrightStrength').fill('100');
  console.log('5b. Follow & asymmetric transition curve/strength passed');

  // 6. Keyboard shortcuts [ and ]
  await click('[data-mode="1"]');await p.fill('#radiusNum','4');await p.press('#radiusNum','Enter');await p.locator('#radiusNum').blur();
  await p.keyboard.press(']');assert.equal((await get()).r,5);
  await p.keyboard.press('Shift+]');assert.equal((await get()).r,10);
  await p.keyboard.press('[');assert.equal((await get()).r,9);
  await click('[data-mode="6"]');const inner0=(await get()).followPoint.inner;
  await p.keyboard.press(']');assert.equal((await get()).followPoint.inner,inner0+1);
  console.log('6. Keyboard shortcuts [ ] passed');

  // 7. Batch dialog mini-curve & dual slider
  await click('[data-mode="4"]');
  await click('#batch');
  assert.equal(await p.locator('#batchPreview svg').count(),1);
  assert.ok(await p.locator('#batchPreview [stroke="#008b76"]').count(),'batch line preview visible');
  await dragDual('#batchSlider','lo',0.2);
  await dragDual('#batchSlider','hi',0.8);
  assert.ok(Number(await p.inputValue('#a'))<=8&&Number(await p.inputValue('#b'))>=22);
  await p.screenshot({path:__dirname+'/vr-batch.png'});
  await click('#wholeRange');
  assert.equal(await p.inputValue('#a'),'1');assert.equal(await p.inputValue('#b'),'31');
  await click('#cancel');
  console.log('7. Batch dialog visual range & preview passed');

  // 8. Axes dialog dual sliders
  await click('#axes');
  await dragDual('#axisSliderX','lo',0.35);
  const newXmin=Number(await p.inputValue('#xmin'));assert.ok(newXmin>0);
  await click('#pinX');
  assert.ok(await p.locator('#axisSliderX .dualRange.disabled').count());
  await click('#pinX');
  await p.screenshot({path:__dirname+'/vr-axes.png'});
  await click('#resetViewBounds');
  await click('#cancel');
  console.log('8. Axes dialog dual sliders passed');

  // 9. Analyse dialog dual slider & apply
  await click('#analyse');
  assert.equal(await p.locator('#analysePreview svg').count(),1);
  await dragDual('#analyseSlider','lo',0.15);
  await dragDual('#analyseSlider','hi',0.55);
  await p.screenshot({path:__dirname+'/vr-analyse.png'});
  await click('#analyseApply');
  d=await get();assert.equal(d.mode,4);assert.ok(d.lo>=3&&d.hi<=18);
  console.log('9. Analyse dialog visual range passed');

  assert.equal(await p.evaluate(()=>undo.length),undoBase,'range drags must not push undo entries');
  // 10. Descending X support in Mode 4 & smooth
  await click('#load');await p.fill('#paste','x,y\n'+Array.from({length:21},(_,i)=>[20-i,10+Math.sin(i*.5)*6].join(',')).join('\n'));await click('#ok');
  await click('[data-mode="4"]');await click('[data-side="both"]');
  const dBefore=await get();
  assert.equal(await p.locator('[data-handle="edgeLeft"]').count(),1);
  assert.equal(await p.locator('[data-handle="edgeRight"]').count(),1);
  await dragHandle('edgeLeft',2);
  assert.equal((await get()).edge.leftSize,dBefore.lo-2);
  await p.selectOption('#scope','custom');
  await dragHandle('smoothLo',4);
  assert.equal((await get()).smooth.start,4);
  console.log('10. Descending X Mode 4 & smooth handles passed');

  // 11. Touch drag on radiusRight and smoothLo
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(160);
  await click('[data-mode="1"]');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(100);
  const cdp=await p.context().newCDPSession(p);
  const touchDrag=async(key,toIdx)=>{
   const [x,y]=await center('[data-handle="'+key+'"]');
   const [tx]=await xy(toIdx);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForTimeout(80);
  };
  await touchDrag('radiusRight',16);
  assert.equal((await get()).r,6);
  await touchDrag('smoothLo',2);
  assert.equal((await get()).smooth.start,2);
  await click('[data-mode="4"]');await click('[data-side="both"]');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(100);
  await touchDrag('edgeRight',18);
  assert.equal((await get()).edge.rightSize,18-(await get()).hi);
  await p.screenshot({path:__dirname+'/vr-mobile.png',fullPage:true});
  console.log('11. Touch drag passed');

  // 12. Clean SVG export & responsive overflow & undo/project integrity
  for(const mode of [1,4,6,7]){
   await click('[data-mode="'+mode+'"]');
   const cleanSvg=await p.evaluate(()=>draw(true));
   assert.ok(!cleanSvg.includes('data-handle'),'clean export mode '+mode);
   assert.ok(!cleanSvg.includes('radiusPreview'),'clean export radiusPreview '+mode);
   assert.ok(!cleanSvg.includes('followPreview'),'clean export followPreview '+mode);
  }
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[390,844],[360,800]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(120);
   for(const mode of [1,4,6,7]){
    await click('[data-mode="'+mode+'"]');
    const ok=await p.evaluate(()=>({
     bw:document.body.scrollWidth,iw:innerWidth,
     cw:$('canvas').clientWidth,csw:$('canvas').scrollWidth,
     pw:$('smoothPanel').clientWidth,psw:$('smoothPanel').scrollWidth
    }));
    assert.ok(ok.bw<=ok.iw+1&&ok.csw<=ok.cw+1&&ok.psw<=ok.pw+1,'overflow '+width+' mode '+mode+' '+JSON.stringify(ok));
   }
  }
  assert.ok(await p.evaluate(()=>!!restore(JSON.parse(project()))));
  assert.deepEqual(errors,[]);
  console.log('ALL VISUAL RANGE TESTS PASSED');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
