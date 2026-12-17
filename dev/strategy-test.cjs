const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(4000);await p.goto(url);
 const click=q=>p.locator(q).click(),data=()=>p.evaluate(()=>structuredClone(D)),set=async(q,v)=>{await p.fill(q,String(v));await p.press(q,'Enter');await p.locator(q).blur()};
 const load=async text=>{await click('#load');await p.fill('#paste',text);await click('#ok')};
 const strategy=v=>p.selectOption('#strategy',v);
 const trials=await p.evaluate(()=>{
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  let count=0;
  for(const descending of [false,true])for(const sign of [1,-1])for(const radius of [1,2,3,4,5,8,14])for(const strength of [15,60,100])for(const power of [0,25,50,100]){
    const a=fresh(Array.from({length:35},(_,i)=>[(descending?-1:1)*(i+i*i*.02),0]),'试验');
    a.r=radius;a.strength=strength;a.smooth.power=power;a.smooth.auto=true;
    const w=weights(a),i=a.idx;
    const raw=moved(a.p,w,i,a.p[i][0],sign*10);
    let cur=raw;
    for(let t=0;t<6;t++){
     const next=smoothPoints(cur,a,t===0,w);
     check(next[i][1]===sign*10,'center moved');
     for(let j=0;j<a.p.length;j++){
      check(next[j][0]===raw[j][0],'X moved');
      if(!w[j]||!power)check(next[j][1]===raw[j][1],'outside changed');
      if(j!==i)check(sign*(next[j][1]-next[j+Math.sign(i-j)][1])<=1e-10,'new extremum at '+[radius,strength,power,t,j])
     }
     for(let s of [-1,1])check(sign*(next[i+s][1]-cur[i+s][1])>=-1e-10,'peak got sharper');
     cur=next
    }
    count++
  }
  const a=fresh([1,1,1,1,1,1,1,1,1].map((y,x)=>[x,y]),'sample');
  a.p[4][1]=12;a.locked[6]=true;
  const q=smoothPoints(a.p,a,true);check(q[6][1]===1&&q[7][1]===1,'lock crossed');
  a.smooth.strategy='despike';a.smooth.power=100;
  check(smoothPoints(a.p,a,true)[4][1]===12,'ignored preserved anchor');
  check(smoothPoints(a.p,a,false)[4][1]===12,'manual ignored preserved anchor');
  a.smooth.includeAnchor=true;
  check(smoothPoints(a.p,a,false)[4][1]===1,'failed to remove spike');
  a.smooth.scope='all';
  a.p=[0,1,4,7,8,7,4,1,0].map((y,x)=>[x,y]);a.locked.fill(false);
  check(same(smoothPoints(a.p,a),a.p),'broad peak flattened');
  const line=fresh([0,.02,.07,1,1.8,3,9].map(x=>[x,x*3+7]),'straight');
  for(const method of ['round','despike','average']){
   line.smooth.strategy=method;
   check(same(line.p,smoothPoints(line.p,line)),'straight line changed')
  }
  let file=JSON.parse(project());delete file.data.smooth.strategy;
  check(restore(file).smooth.strategy==='average','old file');
  return count
 });
 console.log(trials+' peak / valley trials, irregular and reversed X, lock, spike, broad peak, straight line and old projects passed');
 await load('x,y\n'+Array.from({length:17},(_,i)=>[i,0].join(',')).join('\n'));
 await p.locator('#strength').fill('60');await click('#afterMove');
 const compare={};
 for(const v of ['average','round']){
  await strategy(v);const a=await data();await set('#y',10);
  const d=await data();compare[v]=d.p.map(pt=>pt[1]);assert.equal(d.p[8][1],10);
  if(v==='round'){
   await p.locator('#smoothOnce').hover();
   assert.ok(await p.locator('#plot [stroke="#008b76"]').count());assert.deepEqual((await data()).p,d.p);
   await click('#smoothOnce');assert.ok((await data()).p[7][1]>d.p[7][1]);await click('#undo');
  }
  await click('#undo');assert.deepEqual((await data()).p,a.p)
 }
 assert.ok(compare.round[7]>8&&compare.average[7]<6.2);
 await load('x,y\n'+[0,0,1,2,3,4,2,1,12,1,2,3,2,1,0,0,0].map((v,i)=>[i,v].join(',')).join('\n'));
 await strategy('despike');await click('#includeAnchor');await p.locator('#smoothPower').fill('100');
 const orig=await data();await click('#smoothOnce');const corrected=await data();
 assert.equal(corrected.p[8][1],1);assert.deepEqual(corrected.p.filter((v,i)=>i!==8),orig.p.filter((v,i)=>i!==8));await click('#undo');assert.deepEqual((await data()).p,orig.p);
 await p.waitForTimeout(370);await p.reload();assert.equal((await data()).smooth.strategy,'despike');
 await load('x,A,B\n'+Array.from({length:19},(_,i)=>[i,1,2].join(',')).join('\n'));
 await click('#cross');await p.fill('[data-follower="1"] input[type=number]','50');await click('#ok');await click('#afterMove');await click('#snapToggle');
 await p.locator('#strength').fill('60');await set('#y',10.21);
 const d=await p.evaluate(()=>structuredClone(book));
 assert.ok(d.lines.every(l=>l.p.every(v=>Number.isInteger(v[1]*2))));assert.equal(d.lines[0].p[9][1],10);assert.equal(d.lines[1].p[9][1],6.5);
 await click('[data-line="1"]');await strategy('despike');await click('[data-line="0"]');assert.equal((await data()).smooth.strategy,'round');
 assert.deepEqual(errors,[]);console.log('strategy controls, preview and manual, undo, auto, single and multi-line, snap and persistence passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
