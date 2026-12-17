const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
let browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
try{
 let p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 await p.goto(url);p.setDefaultTimeout(3300);
 const ui=q=>p.locator(q),click=q=>ui(q).click(),get=()=>p.evaluate(()=>structuredClone(D)),change=async(q,t)=>{await ui(q).fill(String(t));await ui(q).press('Enter');await ui(q).blur()};
 const range=()=>click('[data-mode="4"]'),side=v=>click('[data-side="'+v+'"]'),select=(q,v)=>ui(q).selectOption(v);
 const drag=async(i,dx,dy,handle=false)=>{
 let [x,y]=await p.evaluate(([i,h])=>{let t=plot.getBoundingClientRect();return [t.x+geom.X(D.p[i][0]),t.y+(h?geom.T-13:geom.Y(D.p[i][1]))]},[i,handle]);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:9});await p.mouse.up()
 };
 let orig=await get();
 assert.equal(await p.evaluate(()=>{let a=clone(D);delete a.smooth;delete a.edge;let l=restore({format:'LineWorkbench1',data:a});return l.edge.side==='none'&&!l.smooth.auto}),true);
 await range();await side('both');await select('#rightCurve','linear');await change('#leftSize',6);await change('#rightSize',5);
 await ui('#offsetY').fill('-16');await click('#applyShift');
 let d=await get();
 assert.equal(d.p[18][1],68);
 await click('#delta');assert.equal(await ui('.col.active div:last-child').textContent(),'-16');await click('#delta');
 assert.equal(await ui('.col.active div:last-child').textContent(),'68');
 for(let i=d.lo;i<=d.hi;i++)assert.equal(d.p[i][1],orig.p[i][1]-16);
 assert.ok(Math.abs(d.p[23][1]-(orig.p[23][1]-16*5/6))<1e-9);
 assert.equal(d.p[28][1],orig.p[28][1]);assert.equal(d.p[7][1],orig.p[7][1]);
 await click('#afterMove');await select('#scope','edges');await p.mouse.move(0,0);
 for(let [width,height] of [[1440,900],[1280,720],[1024,768],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(130);await p.screenshot({path:'dev/edges'+width+'.png',fullPage:true});
  console.log(width,await p.evaluate(()=>{let aside=document.querySelector('aside');return [aside.scrollHeight-aside.clientHeight,$('tools').offsetHeight,$('smoothOnce').getBoundingClientRect().bottom,$('canvas').scrollWidth-$('canvas').clientWidth]}))
 }
 await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(100);
 await click('#afterMove');await click('#undo');await side('left');await click('#applyShift');d=await get();assert.equal(d.p[23][1],orig.p[23][1]);assert.notEqual(d.p[13][1],orig.p[13][1]);
 await click('#undo');await side('right');await click('#applyShift');d=await get();assert.equal(d.p[13][1],orig.p[13][1]);assert.notEqual(d.p[23][1],orig.p[23][1]);
 await click('#undo');await side('both');d=await get();
 await drag(d.lo,60,0,true);assert.equal((await get()).lo,d.lo+2);
 await drag(d.hi,-60,0,true);assert.equal((await get()).hi,d.hi-2);
 console.log('interval, both, left, right and resize pass');
 let profiles=await p.evaluate(()=>Object.keys(falloffs).map(curve=>{
  let a=clone(D);a.edge.leftCurve=curve;a.locked[a.lo-4]=true;let w=weights(a);
  return w[a.lo]===1&&w[a.lo-1]<1&&w[a.lo-1]>w[a.lo-2]&&w[a.lo-2]>w[a.lo-3]&&w[a.lo-3]>0&&w[a.lo-4]===0&&w[a.lo-5]===0
 }));
 assert.ok(profiles.length===6&&profiles.every(Boolean));
 await select('#scope','selection');let a=await get();await ui('#smoothOnce').hover();assert.ok(await ui('#plot [stroke="#008b76"]').count());assert.deepEqual((await get()).p,a.p);
 await click('#smoothOnce');let b=await get();await click('#smoothOnce');let c=await get();assert.notDeepEqual(a.p,b.p);assert.notDeepEqual(b.p,c.p);
 for(let j=0;j<a.p.length;j++)if(j<=a.lo||j>=a.hi)assert.deepEqual(a.p[j],c.p[j]);
 await click('#undo');assert.deepEqual((await get()).p,b.p);await click('#undo');assert.deepEqual((await get()).p,a.p);
 console.log('locked stops, profiles, smooth preview, repeat and undo pass');
 await select('#scope','radius');await change('#smoothRadius',2);await click('#afterMove');await click('[data-mode="0"]');
 a=await get();await change('#y',60);b=await get();assert.equal(b.p[a.idx][1],60);assert.notEqual(b.p[a.idx+1][1],a.p[a.idx+1][1]);assert.equal(b.p[a.idx+3][1],a.p[a.idx+3][1]);
 await click('#undo');assert.deepEqual((await get()).p,a.p);
 await select('#scope','custom');await change('#smoothLo',6);await change('#smoothHi',10);
 await ui('#smoothPower').fill('25');a=await get();await drag(a.idx,0,24);b=await get();
 for(let i=0;i<a.p.length;i++)if(i!==a.idx&&(i<5||i>9))assert.deepEqual(a.p[i],b.p[i]);
 assert.notEqual(b.p[6][1],a.p[6][1]);assert.notEqual(b.p[a.idx][1],a.p[a.idx][1]);
 await click('#undo');assert.deepEqual((await get()).p,a.p);await p.reload();assert.deepEqual((await get()).smooth,a.smooth);
 console.log('automatic, typed, drag, custom range, settings persistence pass');
 await click('#load');await click('#example');await click('#ok');await click('#cross');await ui('[data-follower="1"] input[type=number]').fill('-50');await click('#ok');
 await range();await side('both');await select('#scope','edges');await click('#afterMove');
 let before=await p.evaluate(()=>structuredClone(book));await drag(before.lines[0].idx,0,29);let after=await p.evaluate(()=>structuredClone(book));
 assert.notDeepEqual(before.lines[0].p,after.lines[0].p);
 for(let i=0;i<before.lines[0].p.length;i++){
  let diff=j=>after.lines[j].p[i][1]-before.lines[j].p[i][1];assert.ok(Math.abs(diff(1)+diff(0)/2)<1e-8);assert.equal(diff(2),0)
 }
 await click('#undo');assert.deepEqual(await p.evaluate(()=>structuredClone(book)),before);
 console.log('cross-line auto smoothing + single undo pass');assert.deepEqual(errors,[])
}finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,400),err.stack.split('\n').at(-1));process.exitCode=1})
