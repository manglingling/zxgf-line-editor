const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(3000);await p.goto(url);
 const data=()=>p.evaluate(()=>structuredClone(D)),click=q=>p.locator(q).click(),read=()=>p.evaluate(()=>view.slice());
 const center=async q=>{const box=await p.locator(q).boundingBox();return [box.x+box.width/2,box.y+box.height/2]};
 const xy=i=>p.evaluate(i=>{const r=plot.getBoundingClientRect();return [r.x+geom.X(D.p[i][0]),r.y+geom.Y(D.p[i][1])]},i);
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,JSON.stringify({a,b}));
 const handle=async(key,target,abort=false)=>{
  const old=await data(),[x,y]=await center('[data-handle="'+key+'"]');
  await p.mouse.move(x,y);await p.mouse.down();
  await p.mouse.move((await xy(target))[0],y,{steps:5});
  const d=await data(),k=key.endsWith('Inner')?'inner':'outer',n=Math.abs(d.idx-target)-(k==='outer'?d.followPoint.inner:0);
  assert.equal(d.followPoint[k],n);assert.equal(await p.inputValue('#'+k+'Count'),String(n));
  const mirror=key.startsWith('left')?'right':'left',q=mirror+(k==='inner'?'Inner':'Outer');
  const other=await center('[data-handle="'+q+'"]');
  assert.ok(Math.abs(other[0]-(await xy(2*d.idx-target))[0])<0.01);
  if(abort)await p.keyboard.press('Escape');
  await p.mouse.up();
  assert.deepEqual((await data()).p,old.p);
  assert.deepEqual((await data()).followPoint,abort?old.followPoint:d.followPoint)
 };
 const track=(a,part)=>'[data-axis="'+a+'"] [data-part="'+part+'"]';
 const shift=async(a,part,delta,abort=false)=>{
  const [x,y]=await center(track(a,part)),old=await read(),i=a==='x'?0:2;
  await p.mouse.move(x,y);await p.mouse.down();
  assert.equal(await p.evaluate(()=>drag?.part),part);
  await p.mouse.move(x+(i?0:delta),y-(i?delta:0),{steps:6});
  const now=await read();assert.deepEqual(now.slice(2-i,4-i),old.slice(2-i,4-i));
  if(part!=='max')assert.ok((now[i]-old[i])*delta>0);else close(now[i],old[i]);
  if(part!=='min')assert.ok((now[i+1]-old[i+1])*delta>0);else close(now[i+1],old[i+1]);
  if(part==='window')close(now[i+1]-now[i],old[i+1]-old[i]);
  if(abort)await p.keyboard.press('Escape');
  await p.mouse.up();assert.deepEqual(await read(),abort?old:now)
 };
 await click('#followMode');const initial=await data(),full=await read();
 await handle('leftInner',14);await handle('rightOuter',25);await handle('leftOuter',9);await handle('rightInner',21);await handle('leftInner',16,true);
 assert.deepEqual((await data()).followPoint,{inner:3,outer:5});
 console.log('four mirrored handles and Esc passed');
 await shift('x','min',140);await shift('x','max',-92);await shift('x','window',36);
 await shift('y','min',36);await shift('y','max',-23);await shift('y','window',-14);await shift('x','min',90,true);
 const zoomed=await read();assert.deepEqual((await data()).p,initial.p);
 assert.equal(await p.evaluate(()=>undo.length),0);
 assert.ok(await p.evaluate(()=>!draw(true).includes('data-axis')));
 const [wx,wy]=await center(track('x','window'));
 await p.mouse.move(wx,wy);await p.mouse.wheel(0,-80);await p.waitForTimeout(160);
 const after=await read();assert.ok(after[0]>zoomed[0]);assert.deepEqual(after.slice(2),zoomed.slice(2));
 await p.mouse.dblclick(...await center(track('x','window')));await p.waitForTimeout(80);assert.deepEqual(await read(),[...full.slice(0,2),...zoomed.slice(2)]);
 await p.keyboard.press('f');assert.deepEqual(await read(),full);
 await shift('x','min',980);
 const tight=await read();assert.ok(tight[1]>tight[0]&&tight[1]-tight[0]<.01);
 await shift('x','window',-200);
 const [jumpX,jumpY]=await p.evaluate(()=>{const rect=plot.getBoundingClientRect(),r=geom.rails[0];return [rect.x+r.x+75,rect.y+r.y]});
 await p.mouse.click(jumpX,jumpY);assert.ok((await read())[1]<6);
 await p.keyboard.press('f');assert.deepEqual(await read(),full);
 console.log('axis grips, pan, independent wheel, double click, fit, image export passed');
 await click('#axes');await p.fill('#xmin','35');await click('#ok');assert.ok(await p.isVisible('#error'));await click('#resetViewBounds');
 await p.fill('#xmin','4');await p.fill('#xmax','29');await p.fill('#ymin','10');await p.fill('#ymax','95');await click('#ok');
 assert.deepEqual(await read(),[4,29,10,95]);assert.equal(await p.evaluate(()=>undo.length),0);
 await p.mouse.move(0,0);
 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(180);
  await p.screenshot({path:__dirname+'/ranges'+width+'.png',fullPage:true});
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&geom.B-geom.T>100&&$('canvas').clientWidth===$('canvas').scrollWidth),'overflow '+width)
 }
 const cdp=await p.context().newCDPSession(p),[tx,ty]=await center(track('y','max'));
 const touch=async(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:tx,y}]});
 await touch('touchStart',ty);await touch('touchMove',ty+22);await touch('touchEnd');await p.waitForTimeout(120);
 assert.ok((await read())[3]<95);assert.deepEqual((await data()).p,initial.p);
 await p.keyboard.press('f');await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(150);
 await click('#load');await p.fill('#paste','x,A\n'+Array.from({length:31},(_,i)=>[30-i,2+i].join(',')).join('\n'));await click('#ok');
 await click('#followMode');await handle('leftInner',18);await shift('x','min',175);assert.ok((await read())[0]>0);
 await shift('y','max',-30);assert.deepEqual(errors,[]);console.log('manual bounds, layout, touch and descending axes passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
