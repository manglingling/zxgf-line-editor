const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||require('node:url').pathToFileURL(require('node:path').resolve('折线工坊.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.goto(url);
  const click=q=>page.locator(q).click(),data=()=>page.evaluate(()=>structuredClone(D));
  const guide=fs.readFileSync('折线图坐标输出规范.txt');
  for(const width of [1440,360]){
   await page.setViewportSize({width,height:850});
   for(const [open,button] of [['#load','#guideDownload'],['#export','[data-out="guide"]']]){
    await click(open);
    const [file]=await Promise.all([page.waitForEvent('download'),click(button)]);
    assert.equal(file.suggestedFilename(),'折线图坐标输出规范.txt');
    assert.deepEqual(fs.readFileSync(await file.path()),guide);
    if(open==='#load'){assert.ok(await page.locator('#dialog').isVisible());await click('#cancel')}
   }
   for(const [mode,option] of [[1,'includeAnchor'],[2,'includeAnchor'],[6,'includeSync'],[7,'includeSync']]){
    await click('[data-mode="'+mode+'"]');
    const tick=page.locator('#'+option);
    assert.ok(await tick.isVisible());
    await tick.check();
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1 && $('smoothPanel').scrollWidth<=$('smoothPanel').clientWidth+1));
    await tick.uncheck()
   }
  }
  const cases=await page.evaluate(()=>{
   let count=0;
   for(const mode of [1,2,6,7])for(const order of [1,-1])for(const strategy of ['round','average','despike'])for(const automatic of [true,false])for(const enabled of [false,true]){
    const a=fresh(Array.from({length:17},(_,i)=>[order*(i+i*i*.03),i===8?20:i===10?2:0]),'A');
    a.mode=mode;a.locked[5]=true;a.smooth.strategy=strategy;a.smooth.power=100;
    a.smooth[isFollow(mode)?'includeSync':'includeAnchor']=enabled;
    const w=weights(a),mask=smoothMask(a,w,automatic),p=smoothPoints(a.p,a,automatic,w);
    check(!!mask[a.idx]===enabled,'center mask');
    check((p[8][1]<20)===enabled,'center value');
    for(let i=0;i<a.p.length;i++){
     check(p[i][0]===a.p[i][0],'X changed');
     if(i<=5||i===16||!w[i]||isFollow(mode)&&!enabled&&w[i]===1)
      check(!mask[i]&&p[i][1]===a.p[i][1],'protected point changed');
    }
    if(!isFollow(mode)){
     Object.assign(a.smooth,{scope:'custom',start:9,end:11});
     check(!smoothMask(a,w,automatic)[8],'custom range overruled')
    }
    count++
   }
   const old=JSON.parse(project());
   delete old.data.smooth.includeSync;delete old.data.smooth.includeAnchor;
   old.data.smooth.keep=false;
   const migrated=restore(old).smooth;
   check(migrated.includeAnchor&&!migrated.includeSync,'old project migration');
   return count
  });
  await page.setViewportSize({width:1440,height:900});
  for(const mode of [1,2,6,7]){
   const opt=mode<6?'#includeAnchor':'#includeSync';
   await click('[data-mode="'+mode+'"]');
   await page.locator(opt).check();
   const before=await data(),idx=before.idx;
   await page.locator('#smoothOnce').hover();
   assert.deepEqual((await data()).p,before.p);
   await click('#smoothOnce');
   assert.notEqual((await data()).p[idx][1],before.p[idx][1]);
   await click('#undo');assert.deepEqual((await data()).p,before.p);
   await page.locator('#afterMove').check();
   const [x,y]=await page.evaluate(()=>{const r=plot.getBoundingClientRect();return [r.x+geom.X(D.p[D.idx][0]),r.y+geom.Y(D.p[D.idx][1])]});
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+20,{steps:5});
   assert.ok(await page.evaluate(()=>!same(drag.raw,D.p)&&same(smoothPoints(drag.raw,drag.before,true),D.p)));
   const preview=await data();await page.mouse.up();
   assert.deepEqual((await data()).p,preview.p);
   await click('#undo');assert.deepEqual((await data()).p,before.p)
  }
  await page.reload();
  assert.equal((await data()).smooth.includeAnchor,true);
  assert.equal((await data()).smooth.includeSync,true);
  assert.deepEqual(errors,[]);
  console.log(cases+' smoothing combinations, guide content, mobile layout, drag preview, undo and persistence passed');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
