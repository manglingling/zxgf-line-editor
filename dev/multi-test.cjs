const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),err=[];
 p.on('pageerror',e=>{console.error(e);err.push(e.message)});p.setDefaultTimeout(4000);await p.goto(url);
 const ui=s=>p.locator(s),click=s=>ui(s).click(),get=()=>p.evaluate(()=>structuredClone(book)),
 paste=async(s,add=false)=>{await click(add?'#append':'#load');await ui('#paste').fill(s);await click('#ok')},
 edit=async y=>{await ui('#y').fill(String(y));await ui('#y').press('Enter')},
 select=i=>click('[data-line="'+i+'"]'),single=()=>click('[data-mode="0"]'),
 setLinks=async(method,pcts,shot=false)=>{
  await click('#cross');await ui('#match').selectOption(method);
  for(const [i,pct] of Object.entries(pcts))await ui('[data-follower="'+i+'"] input[type=number]').fill(String(pct));
  if(shot)await ui('#dialog').screenshot({path:'dev/linksetup.png'});
  await click('#ok')
 };
 let examples=fs.readFileSync('折线图坐标输出规范.txt','utf8').trim().split(/\r?\n\r?\n/).filter(x=>/^(x,|series,)/.test(x));
 assert.equal(examples.length,3);
 for(let [i,s] of examples.entries()){
  await paste(s);let d=await get();assert.equal(d.lines.length,i===0?1:2);assert.equal(d.lines.at(-1).p.length,[5,4,3][i])
 }
 console.log('doc examples pass');
 await single();await edit(5);let d=await get();assert.equal(d.lines[1].p[1][1],2.45);
 await click('#undo');await setLinks('exact',{1:50});await edit(4.1);
 d=await get();assert.equal(d.lines[1].p[1][1],3.45);
 await click('#undo');assert.equal((await get()).lines[1].p[1][1],2.45);
 await click('#redo');await select(1);await single();await edit(6);assert.equal((await get()).lines[0].p[1][1],4.1);
 await click('#lock');await select(0);await edit(8);assert.equal((await get()).lines[1].p[1][1],6);
 console.log('independent, 50% follow, undo redo, lock pass');
 await paste('series,x,y\nA,2,2\nA,1,5\nA,0,1\nB,-1,0\nB,0.5,8\nB,1.5,5\nB,3,9\nC,10,1\nC,15,3\nC,21,8');
 await single();await setLinks('interp',{1:-50});await edit(9);
 d=await get();assert.deepEqual(d.lines[1].p.map(v=>v[1]),[0,7,4,9]);
 await setLinks('index',{1:100,2:-200});await edit(12);d=await get();assert.equal(d.lines[1].p[1][1],10);assert.equal(d.lines[2].p[1][1],-3);
 await click('#manage');await ui('.visible').nth(1).uncheck();await click('#ok');await edit(13);d=await get();assert.equal(d.lines[1].p[1][1],10);assert.equal(d.lines[2].p[1][1],-5);
 await click('#manage');await ui('.dropLine').nth(1).click();await click('#ok');d=await get();assert.equal(d.lines.length,2);assert.deepEqual(d.lines[0].cross.targets,[{i:1,pct:-200}]);await click('#undo');
 await click('#manage');await click('#duplicate');assert.equal((await get()).lines.length,4);await click('#undo');
 console.log('descending interpolation, signed index, hide/remove/duplicate pass');
 const files=['sample.csv','new.txt'].map((name,i)=>({name,mimeType:'text/plain',buffer:Buffer.from('x,y\n0,1\n1,'+(3+i))}));
 await click('#load');await ui('#file').setInputFiles(files);await p.waitForFunction(()=>$('info').textContent.includes('new'));await click('#ok');
 await paste('x,y\n0,2\n1,7',true);d=await get();assert.equal(d.lines.length,3);assert.equal(d.active,2);
 await click('#load');await ui('#paste').fill('series,x,y\nA,0,2\nA,0,4');await click('#ok');assert.match(await ui('#error').innerText(),/重复/);await click('#cancel');
 await click('#load');await click('#example');await click('#ok');await setLinks('exact',{1:50,2:-75},true);
 const drag=async(cancel)=>{
  let [x,y]=await p.evaluate(()=>{let t=plot.getBoundingClientRect();return [t.x+geom.X(D.p[D.idx][0]),t.y+geom.Y(D.p[D.idx][1])]});
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-48,{steps:8});if(cancel)await p.keyboard.press('Escape');await p.mouse.up();await p.mouse.move(0,0)
 };
 let start=await get();await drag(true);assert.deepEqual(await get(),start);await drag(false);d=await get();
 for(let j=0;j<d.lines[0].p.length;j++){
  let dif=d.lines.map((l,i)=>l.p[j][1]-start.lines[i].p[j][1]);assert.ok(Math.abs(dif[1]-dif[0]*.5)<1e-9);assert.ok(Math.abs(dif[2]+dif[0]*.75)<1e-9)
 }
 assert.notDeepEqual(start,d);
 await click('#undo');assert.deepEqual(await get(),start);await click('#redo');assert.deepEqual(await get(),d);
 await click('#batch');await click('#wholeRange');await ui('#op').selectOption('add');await ui('#val').fill('4');await click('#ok');let batch=await get();assert.equal(batch.lines[1].p[0][1],d.lines[1].p[0][1]+2);await click('#undo');
 console.log('multi-file, append, live drag, cancel, batch pass');
 await p.waitForSelector('#toast',{state:'hidden'});await p.screenshot({path:'dev/multiple.png'});
 const download=async k=>{
  await click('#export');let waiting=p.waitForEvent('download');await click('[data-out="'+k+'"]');let file=await waiting;return fs.readFileSync(await file.path())
 };
 let csv=(await download('all')).toString(),svg=(await download('svg')).toString(),png=await download('png'),json=(await download('json')).toString();
 assert.ok(svg.includes('处理组 B')&&svg.includes('对照组'));assert.equal(png.readUInt32BE(0),0x89504e47);
 assert.ok(csv.includes('series,x,y'));await paste(csv);assert.deepEqual((await get()).lines.map(l=>l.p),d.lines.map(l=>l.p));await paste(json);
 assert.deepEqual(await get(),d);await p.reload();assert.deepEqual(await get(),d);
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);await p.screenshot({path:'dev/multiMobile.png',fullPage:true});
 assert.deepEqual(err,[]);console.log('CSV/JSON roundtrip, SVG/PNG, browser autosave pass')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,750),e.stack.split('\n').at(-1));process.exitCode=1})
