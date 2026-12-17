const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
try{
 const page=await b.newPage({viewport:{width:1366,height:768}});let errs=[];
 page.on('pageerror',e=>{errs.push(e.message);console.error(e)});await page.goto(url);page.setDefaultTimeout(4000);
 const get=()=>page.evaluate(()=>structuredClone(book)),ui=q=>page.locator(q),click=q=>ui(q).click(),set=(q,s)=>ui(q).fill(String(s)),pick=(q,s)=>ui(q).selectOption(s),
 edit=async(q,s)=>{await set(q,s);await ui(q).press('Enter')},grid=()=>click('#precision'),ok=()=>click('#ok'),
 load=async s=>{await click('#load');await set('#paste',s);await ok()},
 batch=async(op,val)=>{await click('#batch');await click('#wholeRange');await pick('#op',op);if(val!==undefined)await set('#val',val);await ok()};
 await load('x,A,B\n0,0,1\n1,0,1\n2,0,1\n3,0,1\n4,0,1');
 await click('[data-mode="0"]');await click('#cross');await set('[data-follower="1"] input[type=number]',200);await ok();await click('#snapToggle');
 let a=await get();await edit('#y',.24);let d=await get();assert.equal(d.lines[0].p[2][1],0);assert.equal(d.lines[1].p[2][1],1.5);
 await click('#undo');assert.deepEqual(await get(),a);
 await grid();await pick('#followSnap','off');await ok();await edit('#y',.24);d=await get();assert.equal(d.lines[1].p[2][1],1.48);await click('#undo');
 await click('[data-line="1"]');await grid();await set('#stepY',.2);await ok();await click('[data-line="0"]');await grid();await pick('#followSnap','own');await ok();await edit('#y',.24);d=await get();assert.equal(d.lines[1].p[2][1],1.4);
 console.log('raw 0.24 × 200% before final snap; source/own/off follower grids pass');
 await click('#undo');await grid();await pick('#followSnap','source');await ok();await click('#afterMove');
 const drag=async(alt=false,abort=false)=>{
  const before=await get(),[x,y]=await page.evaluate(()=>{const t=plot.getBoundingClientRect();return [t.x+geom.X(D.p[D.idx][0]),t.y+geom.Y(D.p[D.idx][1])]});
  if(alt)await page.keyboard.down('Alt');
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-53,{steps:8});
  let live=await get();if(abort)await page.keyboard.press('Escape');await page.mouse.up();
  if(alt)await page.keyboard.up('Alt');
  assert.deepEqual(await get(),abort?before:live);
  if(!abort){
   const snapped=live.lines.every(l=>l.p.every(v=>Number.isInteger(v[1]*2)));
   assert.equal(snapped,!alt);assert.notDeepEqual(live,before);await click('#undo');assert.deepEqual(await get(),before)
  }
 };
 await drag();await drag(true);await drag(false,true);
 console.log('drag preview equals release, Alt bypass and Escape rollback pass');
 await load('x,y\n0,0\n1,0\n2,0\n3,0\n4,0');
 await click('[data-mode="1"]');await edit('#radiusNum',1);await edit('#y',.47);
 assert.deepEqual((await get()).lines[0].p.map(v=>v[1]),[0,0,.5,0,0]);
 await click('#undo');await click('[data-mode="0"]');await click('#afterMove');await click('#keepAnchor');await edit('#y',.47);
 assert.deepEqual((await get()).lines[0].p.map(v=>v[1]),[0,0,0,0,0]);
 console.log('local falloff and auto smoothing see unrounded input');
 await load('x,y\n0,0.1\n1,2.1\n2,3.1\n3,4.1\n4,1.1\n5,0.3\n6,1.2');
 let orig=(await get()).lines[0].p;
 await click('[data-mode="4"]');await set('#from',3);await ui('#from').blur();await set('#to',5);await ui('#to').blur();
 await click('[data-side="both"]');await pick('#leftCurve','linear');await pick('#rightCurve','linear');await set('#leftSize',1);await ui('#leftSize').blur();await set('#rightSize',1);await ui('#rightSize').blur();
 await set('#offsetY',.71);await click('#applyShift');
 let values=(await get()).lines[0].p.map(v=>v[1]);assert.deepEqual(values,[.1,2.5,4,5,2,.5,1.2]);
 await click('#undo');await selectAllSmooth();
 async function selectAllSmooth(){await pick('#scope','all');await click('#smoothOnce')}
 let line=(await get()).lines[0];assert.ok(line.p.every((v,i)=>v[1]===orig[i][1]||Number.isInteger(v[1]*2)));assert.deepEqual(line.orig,orig);
 await click('#undo');
 for(const [op,n] of [['line'],['mirror',1.43],['scale',1.31],['add',.92],['flat',.81]]){
  await batch(op,n);let l=(await get()).lines[0];
  assert.ok(l.p.some((v,i)=>v[1]!==orig[i][1]),op);
  assert.ok(l.p.every((v,i)=>v[1]===orig[i][1]||Number.isInteger(v[1]*2)),op);
  await click('#undo');assert.deepEqual((await get()).lines[0].p,orig);
 }
 await batch('grid',.2);assert.ok((await get()).lines[0].p.every(v=>Number.isInteger(v[1]*5)));await click('#undo');
 console.log('interval shoulders, manual smoothing, batch, explicit step and history pass');
 await page.evaluate(()=>change(()=>{D.p[1][1]=3.212;D.p[2][1]=2.745}));
 line=(await get()).lines[0];assert.equal(line.p[1][1],3);assert.equal(line.p[2][1],2.5);assert.deepEqual(line.p[0],orig[0]);
 await click('#undo');
 await click('#lock');await grid();await set('#stepY',.25);await set('#baseY',.05);await pick('#ruleY','floor');await pick('#alignNow','line');await ok();
 line=(await get()).lines[0];assert.deepEqual(line.p.map(v=>v[1]),[.05,2.05,3.05,4.1,1.05,.3,1.05]);assert.deepEqual(line.orig,orig);
 await click('#undo');await click('#lock');
 await grid();await pick('#kindY','list');await set('#listY','2, -1, 0, 0.2, 0.2, 4.35');await pick('#ruleY','ceil');await pick('#alignNow','range');await ok();
 line=(await get()).lines[0];assert.deepEqual(line.p.map(v=>v[1]),[.1,2.1,4.35,4.35,2,.3,1.2]);
 await click('[data-mode="0"]');await edit('#y',.15);assert.equal((await get()).lines[0].p[3][1],.2);
 await click('#incY');assert.equal((await get()).lines[0].p[3][1],2);await click('#decY');assert.equal((await get()).lines[0].p[3][1],.2);
 await page.reload();assert.deepEqual((await get()).lines[0].grid.yList,[-1,0,.2,2,4.35]);
 console.log('new unregistered edit, locked points, custom step, nonuniform list, manual apply, persistence pass');
 await click('#fix');await grid();await set('#stepX',2);await pick('#alignNow','line');await ok();assert.match(await ui('#error').innerText(),/重复|越过/);await click('#cancel');
 await grid();await set('#stepX',.25);await set('#baseX',.1);await pick('#ruleX','ceil');await ok();await edit('#x',3.2);assert.equal((await get()).lines[0].p[3][0],3.35);
 await click('[data-mode="5"]');await edit('#x',3.7);
 d=await get();assert.ok(d.lines[0].p.every(v=>Math.abs((v[0]-.1)*4-Math.round((v[0]-.1)*4))<1e-9));
 await click('#reset');await ok();assert.deepEqual((await get()).lines[0].p,orig);
 await click('[data-tool="add"]');await ui('#plot').click({position:{x:215,y:150}});
 line=(await get()).lines[0];assert.equal(line.p.length,8);assert.ok(line.grid.yList.includes(line.p[line.idx][1]));
 assert.deepEqual(line.p.filter((v,i)=>i!==line.idx),orig);
 await click('#remove');assert.deepEqual((await get()).lines[0].p,orig);
 console.log('X grid, invalid alignment rollback, whole-line, restore, insert/delete pass');
 await grid();await pshot(1366,768);await pshot(390,844);
 async function pshot(width,height){await page.setViewportSize({width,height});await page.waitForTimeout(120);await page.screenshot({path:'dev/snap'+width+'.png'});assert.ok(await ui('#dialog').evaluate(el=>el.scrollWidth===el.clientWidth))}
 assert.deepEqual(errs,[]);console.log('PASS')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,750),e.stack.split('\n').at(-1));process.exitCode=1})
