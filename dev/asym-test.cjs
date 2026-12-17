const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(3000);await p.goto(url);
 const get=()=>p.evaluate(()=>structuredClone(D)),click=q=>p.locator(q).click(),set=async(q,v)=>{await p.fill(q,String(v));await p.press(q,'Enter')};
 const xy=i=>p.evaluate(i=>{const r=plot.getBoundingClientRect();return [r.x+geom.X(D.p[i][0]),r.y+geom.Y(D.p[i][1])]},i);
 const handle=async(key,idx,val,abort=false)=>{
  const old=await get(),r=await p.locator('[data-handle="'+key+'"]').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  await p.mouse.move(x,y);await p.mouse.down();
  assert.equal(await p.evaluate(()=>drag?.handle?.key),key);
  await p.mouse.move((await xy(idx))[0],y,{steps:6});
  let target={...old.asym,[key]:val};
  assert.deepEqual((await get()).asym,target);
  if(abort)await p.keyboard.press('Escape');
  await p.mouse.up();const d=await get();assert.deepEqual(d.asym,abort?old.asym:target);
  assert.deepEqual(d.p,old.p);assert.equal(d.idx,old.idx);
 };
 const drag=async(i,dy)=>{
  const [x,y]=await xy(i);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy,{steps:6});
  const live=await get();await p.mouse.up();await p.mouse.move(0,0);
  assert.equal(live.idx,i);let d=await get();assert.deepEqual(d.p,live.p);return d
 };
 await click('#asymMode');assert.ok(await p.isHidden('#followPoint'));assert.ok(await p.isHidden('#scope'));const orig=await get();
 await handle('leftInner',15,3);await handle('leftOuter',10,5);
 await handle('rightInner',20,2);await handle('rightOuter',22,2);
 await handle('rightOuter',25,5,true);
 let d=await drag(18,33);
 let delta=d.p[18][1]-orig.p[18][1];assert.ok(delta<0);
 d.p.forEach((v,i)=>{let n=Math.abs(i-18),inner=i<18?3:2,outer=i<18?5:2;
  let w=n<=inner?1:n<=inner+outer?(1+Math.cos(Math.PI*(n-inner)/(outer+1)))/2:0;
  assert.ok(Math.abs(v[1]-orig.p[i][1]-w*delta)<1e-8)
 });
 for(const [width,height] of [[1440,900],[1280,720],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(150);await p.screenshot({path:__dirname+'/asym'+width+'.png',fullPage:true});
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 const cdp=await p.context().newCDPSession(p);
 const mobileHandle=await p.locator('[data-handle="rightOuter"]').boundingBox();
 const touch=async(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:mobileHandle.y+mobileHandle.height/2}]});
 await touch('touchStart',mobileHandle.x+mobileHandle.width/2);
 await touch('touchMove',(await xy(26))[0]);await touch('touchEnd');
 await p.waitForTimeout(100);assert.equal((await get()).asym.rightOuter,6);
 assert.deepEqual((await get()).p,d.p);
 await set('#asymrightOuter',2);
 await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(120);
 await click('#undo');assert.deepEqual((await get()).p,orig.p);await click('#redo');assert.deepEqual((await get()).p,d.p);
 await p.keyboard.press('b');assert.equal((await get()).mode,6);await p.keyboard.press('Shift+b');assert.deepEqual((await get()).asym,d.asym);
 await handle('rightOuter',20,0);await handle('leftOuter',15,0);
 await handle('leftInner',18,0);await handle('rightInner',18,0);
 assert.equal(await p.locator('[data-handle]').count(),4);
 await handle('rightInner',21,3);await handle('rightOuter',24,3);
 await set('#asymleftOuter',4);await set('#asymrightOuter',0);await set('#asymleftInner',0);await set('#asymrightInner',0);
 await click('#afterMove');let f=await drag(10,-22);assert.deepEqual(f.p.slice(11),d.p.slice(11));assert.deepEqual(f.p.slice(0,6),d.p.slice(0,6));
 await click('#lock');assert.equal(await p.locator('[data-handle]').count(),0);
 await set('#asymleftInner',3);await set('#asymrightOuter',6);await click('#snapToggle');let g=await drag(12,29);
 assert.deepEqual(g.p.slice(0,11),f.p.slice(0,11));assert.ok(Number.isInteger(g.p[12][1]*2));
 await handle('leftInner',3,3);
 await p.waitForTimeout(500);await p.reload();assert.deepEqual((await get()).asym,g.asym);assert.equal((await get()).mode,7);
 assert.ok(await p.evaluate(()=>{let x=JSON.parse(project());delete x.data.asym;x.data.mode=6;return restore(x).asym.leftInner===2}));
 assert.ok(await p.evaluate(()=>!draw(true).includes('data-handle')));
 await click('#load');await p.fill('#paste','x,A,B\n'+Array.from({length:21},(_,i)=>[20-i,2,4].join(',')).join('\n'));await click('#ok');
 await click('#asymMode');await handle('leftInner',14,4);await handle('rightOuter',4,5);
 await click('#cross');await p.fill('[data-follower="1"] input[type=number]','200');await click('#ok');await set('#y',2.24);
 const lines=await p.evaluate(()=>structuredClone(book.lines));
 assert.equal(lines[0].p[10][1],2);assert.equal(lines[1].p[14][1],4.5);
 assert.equal(lines[1].p[5][1],4);assert.equal(lines[1].asym.leftInner,2);
 assert.deepEqual(errors,[]);console.log('Asymmetric handles, zero widths, preview, locks, smoothing, undo, snap, cross-line, descending X, persistence passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
