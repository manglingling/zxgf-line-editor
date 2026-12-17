const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(4000);await p.goto(url);
 const get=()=>p.evaluate(()=>structuredClone(D)),click=q=>p.locator(q).click(),edit=async(q,v)=>{await p.fill(q,String(v));await p.press(q,'Enter')};
 const drag=async(i,dy)=>{
  let old=await get();
  const [x,y]=await p.evaluate(i=>{let t=plot.getBoundingClientRect();return [t.x+geom.X(D.p[i][0]),t.y+geom.Y(D.p[i][1])]},i);
  await p.mouse.move(x,y);assert.equal(await p.evaluate(()=>hover),i);
  assert.equal((await get()).idx,old.idx);assert.equal(await p.locator('#followPreview').count(),1);
  await p.mouse.down();await p.mouse.move(x,y+dy,{steps:8});let preview=await get();await p.mouse.up();await p.mouse.move(0,0);
  let d=await get();assert.equal(d.idx,i);assert.equal(d.mode,6);assert.deepEqual(d.p,preview.p);assert.notDeepEqual(d.p,old.p);
  return d
 };
 function check(old,d,i,block=-1){
  const delta=d.p[i][1]-old.p[i][1],{inner,outer}=d.followPoint;
  d.p.forEach(([x,y],j)=>{
   const k=Math.abs(j-i);
   const w=block>=0&&((j-block)*(i-block)<=0)?0:k<=inner?1:k<=inner+outer?(1+Math.cos(Math.PI*(k-inner)/(outer+1)))/2:0;
   assert.equal(x,old.p[j][0]);assert.ok(Math.abs(y-old.p[j][1]-delta*w)<1e-8,'index '+j)
  })
 }
 await click('[data-mode="4"]');await click('#followMode');
 for(let q of ['#scope','#keepAnchor','#bounds','#neighborhood'])assert.ok(await p.isHidden(q),q);
 const orig=await get();assert.deepEqual(orig.followPoint,{inner:2,outer:4});
 let first=await drag(8,-42);check(orig,first,8);
 for(const [width,height] of [[1440,900],[1280,720],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(200);
  await p.screenshot({path:__dirname+'/follow'+width+'.png',fullPage:true});
  console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,$('smoothPanel').getBoundingClientRect().bottom]))
 }
 await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(150);
 const second=await drag(23,26);check(first,second,23);
 await click('#undo');assert.deepEqual((await get()).p,first.p);await click('#redo');assert.deepEqual((await get()).p,second.p);
 await click('#lock');const blocked=await drag(20,28);check(second,blocked,20,23);
 const edge=await drag(0,-22);check(blocked,edge,0);
 await click('[data-mode="1"]');await p.keyboard.press('b');assert.equal((await get()).mode,6);
 await edit('#outerCount',18);assert.equal((await get()).followPoint.outer,18);
 assert.ok(await p.isVisible('#followPoint .trackWrap.charged .electric'));
 await edit('#outerCount',3);await p.locator('#innerRange').press('ArrowRight');assert.equal((await get()).followPoint.inner,3);
 await p.evaluate(()=>{D.dir=-1;D.strength=0;D.smooth.scope='selection';update()});
 let next=await drag(13,-18);check(edge,next,13);
 await click('#afterMove');let sm=await drag(13,25);
 let dy=sm.p[13][1]-next.p[13][1];
 sm.p.forEach((v,i)=>{let k=Math.abs(i-13);if(k<=3||k>6)assert.ok(Math.abs(v[1]-next.p[i][1]-(k<=3?dy:0))<1e-8)});
 await click('#smoothOnce');let manual=await get();assert.deepEqual(manual.p.slice(10,17),sm.p.slice(10,17));assert.notDeepEqual(sm.p,manual.p);
 await click('#snapToggle');let snap=await drag(13,-31);for(let i=7;i<=19;i++)assert.ok(Number.isInteger(snap.p[i][1]*2));
 assert.ok(await p.evaluate(()=>{let x=JSON.parse(project());let d=restore(x);return d.mode===6&&d.followPoint.outer===3&&d.followPoint.inner===3}));
 assert.ok(await p.evaluate(()=>{let x=JSON.parse(project());delete x.data.followPoint;x.data.mode=4;return restore(x).followPoint.inner===2}));
 await click('#load');await p.fill('#paste','x,A,B\n'+Array.from({length:21},(_,i)=>[20-i,2,4].join(',')).join('\n'));await click('#ok');
 await click('#followMode');await click('#cross');await p.fill('[data-follower="1"] input[type=number]','200');await click('#ok');
 assert.ok((await get()).grid.enabled);await edit('#y',2.24);
 const lines=await p.evaluate(()=>structuredClone(book.lines));
 assert.equal(lines[0].p[10][1],2);assert.equal(lines[1].p[10][1],4.5);
 assert.equal(lines[1].p[13][1],4.5);assert.equal(lines[1].p[16][1],4);
 await click('[data-line="1"]');assert.equal((await get()).mode,1);
 await click('[data-line="0"]');assert.equal((await get()).mode,6);
 await p.waitForTimeout(700);await p.reload();assert.equal((await get()).mode,6);
 assert.deepEqual(errors,[]);console.log('follow point drag, preview, barriers, shortcuts, auto/manual smoothing, snap, cross-line and projects passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
