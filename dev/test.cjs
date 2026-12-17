const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,fs=require('fs'),assert=require('assert/strict');
(async()=>{
let browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
try{
 let p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 await p.goto(url);p.setDefaultTimeout(20000);
 const ui=q=>p.locator(q),click=q=>ui(q).click(),get=()=>p.evaluate(()=>structuredClone(D)),drag=async(i,dx,dy)=>{
 let [x,y]=await p.evaluate(i=>{let t=plot.getBoundingClientRect();return [t.x+geom.X(D.p[i][0]),t.y+geom.Y(D.p[i][1])]},i);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:7});await p.mouse.up()
 };
 let orig=await get();
 await drag(18,10,45);
 let d=await get();assert.ok(d.p[18][1]<84);assert.equal(d.p[18][0],18);assert.equal(d.p.filter(([x,y],i)=>y!==orig.p[i][1]).length,9);assert.deepEqual(d.orig,orig.p);
 await click('#undo');assert.deepEqual((await get()).p,orig.p);
 await click('#redo');assert.deepEqual((await get()).p,d.p);
 await click('#undo');console.log('drag, link, history ok');
 const change=async(q,t)=>{await ui(q).fill(String(t));await ui(q).press('Enter')};
 await click('[data-mode="2"]');await click('[data-dir="1"]');await change('#y',94);
 d=await get();assert.deepEqual(d.p.slice(17,24).map(a=>a[1]),[71,94,86,70,65,51,44]);
 await click('#undo');await click('[data-mode="3"]');await click('#next');await click('#lock');await click('#prev');await change('#y',94);d=await get();
 assert.equal(d.p[20][1],64);assert.equal(d.p[19][1],78);assert.equal(d.p[18][1],94);
 await click('[data-mode="5"]');await change('#y',95);d=await get();assert.equal(d.p[19][1],78);assert.equal(d.p[20][1],65);assert.equal(d.p[0][1],17);
 await click('#reset');await click('#ok');assert.deepEqual((await get()).p,orig.p);
 await click('#fix');await change('#x',19);assert.ok(await p.evaluate(()=>D.p.at(-1)[0]===31&&view[1]>=31));await click('#undo');await click('#fix');
 console.log('direction, linear, lock, whole and restore ok');
 await click('[data-tool="select"]');await drag(10,105,17);d=await get();console.log(d.lo,d.hi,d.idx);assert.equal(d.mode,4);assert.ok(d.hi>d.lo);
 await drag(d.idx,0,25);let dd=await get();assert.equal(dd.p.filter(([x,y],i)=>y!==orig.p[i][1]).length,d.hi-d.lo+1);
 await click('#batch');await ui('#op').selectOption('flat');await ui('#val').fill('25');await click('#ok');assert.equal((await get()).p[d.lo][1],25);
 await click('#batch');await ui('#op').selectOption('line');await click('#ok');await click('#batch');await click('#ok');
 console.log('range selection, drag, batch ok');
 let sample=fs.readFileSync('折线图坐标输出规范.txt','utf8').split(/\r?\n\r?\n/).find(s=>/^x,y\r?\n/.test(s)).trim();
 await click('#load');await ui('#paste').fill('x,y\n0,1\n0,4');await click('#ok');assert.match(await ui('#error').innerText(),/重复/);
 await ui('#paste').fill(sample);await click('#ok');d=await get();assert.equal(d.p.length,5);
 await click('[data-mode="0"]');await click('#fix');await change('#x',1.2);await change('#x',3);
 assert.equal((await get()).p[2][0],1.2);await click('[data-tool="add"]');await ui('#plot').click({position:{x:200,y:113}});
 assert.equal((await get()).p.length,6);await click('#remove');assert.equal((await get()).p.length,5);
 console.log('txt spec, malformed rejection, add/delete, X bounds ok');
 const download=async k=>{
  await click('#export');let downloading=p.waitForEvent('download');await click('[data-out="'+k+'"]');let file=await downloading;return fs.readFileSync(await file.path())
 };
 let raw=(await download('raw')).toString().replaceAll('\r','');assert.equal(raw,sample.replaceAll('\r',''));
 let modified=(await download('csv')).toString();assert.ok(modified.includes('1.2,1.75'));
 let png=await download('png');assert.equal(png.readUInt32BE(0),0x89504e47);
 let svg=(await download('svg')).toString();assert.ok(svg.includes('polyline'));
 let project=(await download('json')).toString();d=await get();await p.reload();assert.deepEqual((await get()).p,d.p);
 await click('#load');await ui('#paste').fill('x,y\n3,4\n2,-3e-5\n1,5');await click('#ok');assert.equal((await get()).p[1][1],-.00003);
 await click('#load');await ui('#paste').fill(project);await click('#ok');assert.deepEqual(await get(),d);
 console.log('all downloads, autosave, descending input, project roundtrip ok');
 let big=Array.from({length:50000},(_,i)=>i+','+Math.round(100*Math.sin(i*.001))).join('\n');
 await click('#load');await ui('#file').setInputFiles({name:'big.csv',mimeType:'text/csv',buffer:Buffer.from(big)});await p.waitForFunction(()=>$('info').textContent.includes('50000'));await click('#ok');assert.equal(await p.evaluate(()=>D.p.length),50000);
 assert.ok((await download('csv')).toString().replaceAll('\r','')==='x,y\n'+big);
 await click('#undo');await click('#load');await ui('#paste').evaluate((el,s)=>{let data=new DataTransfer();data.setData('text/plain',s);el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true,bubbles:true}))},big);await click('#ok');assert.equal(await p.evaluate(()=>D.p.length),50000);
 await click('#plus');await click('#fit');await click('#undo');assert.deepEqual((await get()).p,d.p);console.log('large input ok');
 assert.deepEqual(errors,[]);console.log('PASS')
}finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,400));process.exitCode=1})
