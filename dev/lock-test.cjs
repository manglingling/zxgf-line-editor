const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href,assert=require('assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(4000);await p.goto(url);
 const click=q=>p.locator(q).click(),read=()=>p.evaluate(()=>view.slice()),data=()=>p.evaluate(()=>structuredClone(book)),key=s=>p.keyboard.press(s);
 const edit=async(q,v)=>{await p.fill(q,String(v));await p.press(q,'Enter');await p.locator(q).blur()};
 const xy=(x,y)=>p.evaluate(([x,y])=>{const r=plot.getBoundingClientRect();return [r.x+geom.L+x*(geom.R-geom.L),r.y+geom.T+y*(geom.B-geom.T)]},[x,y]);
 const box=async(x,y,x1,y1,abort=false,screenshot='')=>{
  const old=await read(),before=await data();
  await key('z');assert.equal(await p.evaluate(()=>tool),'box');
  await p.mouse.move(...await xy(x,y));await p.mouse.down();const [px,py]=await xy(x1,y1);await p.mouse.move(px,py,{steps:6});
  assert.ok(await p.isVisible('#zoomPreview'));assert.deepEqual(await read(),old);
  if(screenshot)await p.screenshot({path:__dirname+'/'+screenshot+'.png'});
  if(abort)await key('Escape');await p.mouse.up();
  assert.equal(await p.evaluate(()=>tool),'edit');assert.deepEqual(await data(),before);
  if(abort)assert.deepEqual(await read(),old);
  return read()
 };
 const bounds=async values=>{await click('#axes');for(const [i,id] of ['xmin','xmax','ymin','ymax'].entries())await p.fill('#'+id,String(values[i]));await click('#ok');assert.deepEqual(await read(),values)};
 const full=await read();
 await box(.9,.1,.3,.7,true);
 const zoom=await box(.9,.1,.3,.7,false,'zoom-preview');assert.ok(zoom[0]>8.9&&zoom[1]<27.1&&zoom[2]>29.5&&zoom[3]<90.5);
 await click('#lockViewX');const narrow=await box(.5,.3,.5,.7);assert.deepEqual(narrow.slice(0,2),zoom.slice(0,2));assert.ok(narrow[2]>zoom[2]);
 await click('#fit');assert.deepEqual(await read(),[...zoom.slice(0,2),...full.slice(2)]);
 await click('#lockViewX');await click('#fit');assert.deepEqual(await read(),full);
 await click('#load');await click('#example');await click('#ok');await click('#followMode');await bounds([3,16,11,45]);
 await click('#lockViewX');await click('#lockViewY');assert.ok(await p.isDisabled('#zoomBox'));
 const locked=await read();
 await edit('#y',140);assert.deepEqual(await read(),locked);assert.equal((await data()).lines[0].p[10][1],140);
 for(const q of ['[data-line="1"]','#undo','#redo','#compare','#fit','#undo']){await click(q);assert.deepEqual(await read(),locked)}
 await p.mouse.move(...await xy(.5,.5));await p.mouse.wheel(0,80);await p.waitForTimeout(120);assert.deepEqual(await read(),locked);
 await p.waitForTimeout(400);await p.reload();assert.deepEqual(await read(),locked);
 await click('#axes');assert.ok(await p.isDisabled('#xmin'));assert.ok(await p.isDisabled('#ymax'));await click('#pinX');await click('#ok');
 const yOnly=await box(.2,.6,.75,.6);assert.deepEqual(yOnly.slice(2),locked.slice(2));assert.ok(yOnly[0]>locked[0]);
 await click('#fit');assert.deepEqual((await read()).slice(2),locked.slice(2));
 await click('#lockViewY');await click('#fit');
 await click('#rename');await p.fill('#newname','原始线');await click('#ok');assert.equal((await data()).lines[0].name,'原始线');
 await click('#manage');await p.locator('.lineTitle').nth(1).fill('处理/A');await p.locator('.lineTitle').nth(2).fill('处理:A');await click('#ok');
 const named=await data();assert.deepEqual(named.lines.map(l=>l.name),['原始线','处理/A','处理:A']);
 const download=async k=>{await click('#export');const event=p.waitForEvent('download');await click('[data-out="'+k+'"]');return fs.readFileSync(await (await event).path())};
 const zip=await download('split'),csv=(await download('all')).toString();
 assert.equal(zip.readUInt32LE(0),0x04034b50);fs.writeFileSync(__dirname+'/split-test.zip',zip);
 fs.writeFileSync(__dirname+'/split-expected.json',JSON.stringify(named.lines.map(l=>'x,y\r\n'+l.p.map(v=>v.join(',')).join('\r\n'))));
 await click('#load');await p.fill('#paste',csv);await click('#ok');assert.deepEqual((await data()).lines.map(l=>l.name),named.lines.map(l=>l.name));
 const files=['曲线 A.csv','曲线 B.txt'].map((name,i)=>({name,mimeType:'text/plain',buffer:Buffer.from('x,y\n0,1\n1,'+(3+i))}));
 await click('#append');await p.locator('#file').setInputFiles(files);await p.waitForFunction(()=>$('info').textContent.includes('曲线 B'));await click('#ok');
 assert.deepEqual((await data()).lines.slice(-2).map(l=>l.name),['曲线 A','曲线 B']);await click('#undo');
 await click('[data-line="0"]');await click('#followMode');await bounds([1,19,5,44]);await click('#lockViewY');await p.waitForTimeout(2900);
 await box(.14,.7,.79,.35,true,'locked-axis');
 for(const [width,height] of [[1280,720],[1024,768],[390,844],[360,800]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(150);
  await p.screenshot({path:__dirname+'/lock'+width+'.png',fullPage:true});
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&geom.B-geom.T>90&&$('canvas').clientWidth===$('canvas').scrollWidth),'overflow '+width)
 }
 const cdp=await p.context().newCDPSession(p);
 await click('#zoomBox');
 const touch=async(type,u,v)=>{const [x,y]=await xy(u,v);await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})};
 await touch('touchStart',.15,.4);await touch('touchMove',.7,.4);await touch('touchEnd',.7,.4);await p.waitForTimeout(100);
 assert.deepEqual((await read()).slice(2),[5,44]);assert.ok((await read())[0]>3);
 await click('#load');await p.fill('#paste','x,y\n1,3000\n2,3010');await click('#ok');
 assert.ok((await p.locator('#plot').textContent()).includes('数据在视图外'));await click('#lockViewY');await click('#fit');
 assert.ok((await read())[3]>3000);
 assert.deepEqual(errors,[]);console.log('lock X/Y, both, undo redo, switching, persistence, zoom rectangle, rename, multi-file, CSV/ZIP, touch and screen checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1})
