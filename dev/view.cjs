const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href;
(async()=>{
 let b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 let p=await b.newPage();
 p.on('pageerror',e=>console.log(e));p.on('console',m=>console.log(m.text()));
 await p.goto(url);
 for(let [width,height] of [[1440,900],[1280,720],[390,844],[1024,768],[1152,864]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(300);
 console.log(width,await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,...['chain','canvas','plot','tools','data','summary'].map(id=>{let r=document.getElementById(id).getBoundingClientRect();return [id,r.y,r.height]})]));
 await p.screenshot({path:'dev/view'+width+'.png',fullPage:true});
 }
 await b.close()
})()
