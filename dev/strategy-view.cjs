const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href;
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}});await p.goto(url);
 const result=await p.evaluate(()=>{
  const a=fresh(Array.from({length:17},(_,x)=>[x,0]),'示例折线');
  a.strength=60;a.smooth.auto=true;a.smooth.power=80;
  const raw=moved(a.p,weights(a),a.idx,8,10);
  const rounded=smoothPoints(raw,a,true);
  a.smooth.strategy='average';const old=smoothPoints(raw,a,true);
  const spike=fresh([0,0,1,3,5,6,5,3,1,1,9,1,2,2,1,0,0].map((y,x)=>[x,y]),'示例');
  spike.smooth.strategy='despike';spike.smooth.scope='all';spike.smooth.power=100;
  const corrected=smoothPoints(spike.p,spike);
  return {rounded,old,raw,spike:spike.p,corrected}
 });
 await p.click('#afterMove');await p.fill('#strength','60');await p.fill('#smoothPower','80');await p.locator('#smoothPower').blur();await p.mouse.move(0,0);
 for(const [width,height] of [[1440,900],[1280,720],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(145);
  await p.screenshot({path:__dirname+'/strategy'+width+'.png',fullPage:true})
 }
 const v=await b.newPage({viewport:{width:1040,height:360},deviceScaleFactor:1.5});
 const graph=(a,b,gray,green,idx)=>{
  const point=([i,y])=>[38+i*25.3,191-y*15.7];
  const lines=(data,col,dashed)=>'<polyline fill="none" points="'+data.map(point).join(' ')+'" stroke="'+col+'" stroke-linejoin="round" stroke-width="2.6" '+(dashed?'stroke-dasharray="6 5"':'')+'/>'+data.map(v=>'<circle cx="'+point(v)[0]+'" cy="'+point(v)[1]+'" r="3.1" fill="'+col+'"/>').join('');
  const note=(data,dx,col)=>{const [x,y]=point(data[idx]);return '<text x="'+(x+dx)+'" y="'+(y-8)+'" fill="'+col+'" font-size="14" font-weight="600" text-anchor="end">'+Number(data[idx][1].toFixed(2))+'</text>'};
  return '<svg viewBox="0 0 466 208">'+[0,2,4,6,8,10].map(y=>'<path d="M38 '+point([0,y])[1]+'h405" stroke="#e4ebf5"/><text x="24" text-anchor="end" y="'+(point([0,y])[1]+4)+'" font-size="12" fill="#718099">'+y+'</text>').join('')+lines(a,'#94a1b7',true)+lines(b,'#008774',false)+note(a,idx===7?-26:-9,'#64738a')+note(b,idx===7?-14:-9,'#007d6b')+'</svg><footer><i></i>'+gray+'<i></i>'+green+'</footer>'
 };
 await v.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#f4f7fc;margin:0;padding:14px;display:flex;gap:14px;color:#17304f;font:14px "Microsoft YaHei"}article{background:white;border:1px solid #d9e3f4;border-radius:16px;padding:18px 20px;flex:1}h2{font-size:19px;margin:0 0 7px}p{color:#62728c;font-size:13px;margin:0}svg{width:100%}footer{display:flex;align-items:center;justify-content:center;gap:9px;font-size:13px}i{width:25px;border-top:3px dashed #94a1b7}i+i,i:last-child{margin-left:20px;border-top:3px solid #008774}</style><article><h2>保留峰高，修圆两侧</h2><p>平滑衰减 · 半径 4 点 · 联动 60% · 移动后平滑 80%</p>'+graph(result.old,result.rounded,'邻点平均','圆滑过渡',7)+'</article><article><h2>去掉单点突起，保留宽峰</h2><p>整条折线 · 手动平滑一次 · 强度 100%</p>'+graph(result.spike,result.corrected,'处理前','去孤立尖峰',10)+'</article>');
 await v.screenshot({path:__dirname+'/smoothing-comparison.png'})
 }finally{await b.close()}
})()
