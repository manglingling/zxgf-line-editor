// Interval shoulders and local smoothing are configured independently on every line.
const falloffs={
 cosine:['余弦',t=>(1+Math.cos(t*Math.PI))/2],
 linear:['线性',t=>1-t],
 gaussian:['高斯',t=>(Math.exp(-4*t*t)-Math.exp(-4))/(1-Math.exp(-4))],
 exponential:['指数',t=>(Math.exp(-4*t)-Math.exp(-4))/(1-Math.exp(-4))],
 slow:['先慢后快',t=>1-t*t],
 fast:['先快后慢',t=>(1-t)**2]
};
const smoothingStrategies={
 round:'圆滑过渡',
 despike:'去孤立尖峰',
 average:'邻点平均（原版）'
};
function shapeDefaults(n){
 return {edge:{side:'none',leftCurve:'cosine',rightCurve:'cosine',leftSize:4,rightSize:4},
 smooth:{auto:false,keep:true,includeSync:false,includeAnchor:false,strategy:'round',scope:'affected',power:50,radius:3,start:0,end:n-1}}
}
function restoreShape(l){
 const defaults=shapeDefaults(l.p.length);
 // Projects saved before strategy selection keep their original smoothing behavior.
 if(l.smooth&&l.smooth.strategy===undefined)defaults.smooth.strategy='average';
 // Migrate projects in which the center was explicitly unlocked.
 if(l.smooth?.keep===false)defaults.smooth.includeAnchor=true;
 const e=l.edge={...defaults.edge,...l.edge},s=l.smooth={...defaults.smooth,...l.smooth};
 check(Object.hasOwn(smoothingStrategies,s.strategy),'平滑策略无效');
 const ok=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 check(['none','left','right','both'].includes(e.side),'衰减方向无效');
 for(let side of ['left','right'])check(Object.hasOwn(falloffs,e[side+'Curve'])&&ok(e[side+'Size'],1,LIMIT),'衰减参数无效');
 check(['affected','radius','selection','edges','custom','all'].includes(s.scope)&&typeof s.includeSync==='boolean'&&typeof s.includeAnchor==='boolean'&&typeof s.keep==='boolean'&&typeof s.auto==='boolean'&&ok(s.power,0,100)&&ok(s.radius,1,LIMIT)&&ok(s.start,0,l.p.length-1)&&ok(s.end,s.start,l.p.length-1),'平滑参数无效')
}
const sideOn=(e,side)=>e.side==='both'||e.side===side;
function addFades(a,w){
 const e=a.edge;
 for(let side of ['left','right']){
  if(!sideOn(e,side))continue;
  const dir=side==='left'?-1:1,bound=dir===-1?a.lo:a.hi;
  if(a.locked[bound])continue;
  const width=e[side+'Size'],fn=falloffs[e[side+'Curve']][1];
  for(let j=1;j<=width;j++){
   let k=bound+dir*j;
   if(k<0||k>=w.length||a.locked[k])break;
   w[k]=fn(j/(width+1))
  }
 }
}
function intervalShift(dy){
 const pivot=D.p.findIndex((v,i)=>i>=D.lo&&i<=D.hi&&!D.locked[i]);
 check(pivot>=0,'区间中的点均已锁定');
 if(D.locked[D.idx])D.idx=pivot;
 const w=weights(D);
 let p=D.p.map(([x,y],i)=>w[i]?[x,round(y+w[i]*dy)]:[x,y]);
 if(!same(p,D.p))D.p=postMove(verify(p));
}
const isDecay=mode=>mode===1||mode===2;
function keepsCenter(a,automatic){
 if(isDecay(a.mode))return !a.smooth.includeAnchor;
 return a.smooth.keep&&(automatic||a.smooth.strategy==='round')&&!isFollow(a.mode)
}
function smoothMask(a,w,automatic=false){
 const s=a.smooth,n=a.p.length,mask=new Uint8Array(n);
 if(isFollow(a.mode)){
  // A single mask keeps the inner block and transitions in the same smoothing pass.
  for(let i=1;i<n-1;i++)if(w[i]>0&&(s.includeSync||w[i]<1)&&!a.locked[i])mask[i]=1;
  return mask
 }
 let lo=0,hi=n-1;
 if(s.scope==='custom'){lo=s.start;hi=s.end}
 if(s.scope==='radius'){lo=a.idx-s.radius;hi=a.idx+s.radius}
 if(s.scope==='selection'){
  if(a.mode!==4)return mask;
  lo=a.lo+1;hi=a.hi-1
 }
 if(s.scope==='edges'&&a.mode!==4)return mask;
 if(s.scope==='affected'&&a.mode===0){lo=a.idx-1;hi=a.idx+1}
 for(let i=Math.max(1,lo);i<=Math.min(n-2,hi);i++){
  if(a.locked[i]||(keepsCenter(a,automatic)&&i===a.idx))continue;
  if(s.scope==='affected'&&a.mode!==0&&!w[i])continue;
  if(s.scope==='edges'&&(!w[i]||(i>=a.lo&&i<=a.hi)))continue;
  mask[i]=1
 }
 return mask
}
// Use simultaneous updates and horizontal distances to preserve straight segments
// on irregular or descending samples. No pass has more than 50% neighbor weight.
function averageNeighbors(p,mask,power){
 if(!power)return p;
 let current=p;
 for(let rem=power;rem>0;rem-=50){
  const amount=Math.min(50,rem)/100,src=current;
  current=src.map((v,i)=>{
   if(!mask[i])return v;
   const [x,y]=v,[xl,yl]=src[i-1],[xr,yr]=src[i+1];
   const target=yl+(yr-yl)*((x-xl)/(xr-xl));
   const out=y+(target-y)*amount;
   if(Math.abs(target-y)<=Number.EPSILON*8*Math.max(Math.abs(y),Math.abs(yl),Math.abs(yr)))return v;
   return [x,round(out)]
  })
 }
 return current
}
function removeSpikes(p,mask,a){
 const amount=a.smooth.power/100;
 const slope=(u,v)=>Math.abs((v[1]-u[1])/(v[0]-u[0]));
 // Inspect a snapshot. A broad extremum has gradual slopes on both shoulders.
 return p.map((v,i)=>{
  if(!mask[i])return v;
  const left=p[i-1],right=p[i+1],y=v[1];
  if((y-left[1])*(y-right[1])<=0)return v;
  const before=i>1&&!a.locked[i-1]?slope(p[i-2],left):0;
  const after=i+2<p.length&&!a.locked[i+1]?slope(right,p[i+2]):0;
  if(Math.min(slope(left,v),slope(v,right))<=2*Math.max(before,after))return v;
  const target=left[1]+(right[1]-left[1])*((v[0]-left[0])/(right[0]-left[0]));
  return [v[0],round(y+(target-y)*amount)]
 })
}
function roundTransition(p,mask,a,automatic){
 const strength=a.smooth.power/100;
 // Three light, simultaneous passes soften free points without crossing a fixed boundary.
 let out=p;
 for(let j=0;j<3;j++)out=averageNeighbors(out,mask,50*strength);
 if(!keepsCenter(a,automatic)||a.locked[a.idx])return out;
 const center=a.idx,[x0,y0]=p[center];
 if(center===0||center===p.length-1)return out;
 const dl=y0-p[center-1][1],dr=y0-p[center+1][1];
 if(dl*dr<0)return out;
 if(!dl&&!dr){
  // A fixed point on a flat top must not become an isolated tip.
  for(const i of [center-1,center+1])out[i]=p[i];
  return out
 }
 const sign=Math.sign(dl||dr);
 // A pinned peak must have a horizontal tangent. Join each shoulder to the
 // surrounding curve with a monotone cubic, stopping at the next turn or fixed point.
 for(const dir of [-1,1]){
  let end=center;
  for(let j=1;j<=5;j++){
   const i=end+dir;
   if(i<0||i>=p.length||sign*(p[i][1]-p[end][1])>0)break;
   end=i;
   if(!mask[i])break
  }
  if(Math.abs(end-center)<2)continue;
  const [xe,ye]=out[end],dy=ye-y0;
  if(!dy||dy*sign>=0)continue;
  const next=out[end+dir];
  const slopeRatio=next&&!a.locked[end]?((next[1]-ye)/(next[0]-xe))/(dy/(xe-x0)):0;
  // With just one free sample, use a quadratic shoulder instead of a straight midpoint.
  const ratio=clamp(slopeRatio,Math.abs(end-center)===2?2:0,2);
  const blend=strength*(2-strength);
  for(let i=center+dir;i!==end;i+=dir){
   const [x,y]=p[i],t=(x-x0)/(xe-x0);
   const f=clamp(t*t*(3-2*t+ratio*(t-1)),0,1);
   const target=y0+dy*f;
   // Never pull an already rounded shoulder farther away from the fixed extremum.
   out[i]=i===center+dir&&sign*(target-y)<=0?p[i]:[x,round(y+(target-y)*blend)]
  }
 }
 return out
}
function smoothPoints(p,a,automatic=false,w=weights(a)){
 const s=a.smooth;
 if(!s.power)return p;
 const mask=smoothMask(a,w,automatic);
 if(s.strategy==='despike')return removeSpikes(p,mask,a);
 if(s.strategy==='round')return roundTransition(p,mask,a,automatic);
 return averageNeighbors(p,mask,s.power)
}
function postMove(p){
 return D.smooth.auto?verify(smoothPoints(p,D,true)):p
}
let smoothHover=false;
function manualSmooth(){
 try{
  const p=smoothPoints(D.p,D);
  if(same(D.p,p)){notify(D.smooth.strategy==='despike'?'当前范围未检测到可处理的孤立尖峰':'当前范围没有可平滑的变化');return}
  change(()=>{D.p=p},false,true,{skipEmpty:true})
 }catch(e){notify(e.message)}
}
function profile(e){
 const segment=(side,t)=>sideOn(e,side)?falloffs[e[side+'Curve']][1](t):0;
 let left=[],right=[];
 for(let j=0;j<=30;j++){
  left.push([4+32*j/30,21-16*segment('left',1-j/30)]);
  right.push([70+32*j/30,21-16*segment('right',j/30)])
 }
 const line=[...left,[36,5],[70,5],...right].map(([x,y])=>x+','+y.toFixed(2)).join(' ');
 return '<polygon points="4,21 '+line+' 102,21" fill="#e7edff"/><polyline points="'+line+'" fill="none" stroke="#325fee" stroke-width="1.7" stroke-linejoin="round"/><path d="M36 6V22M70 6V22" stroke="#9ab0f6" stroke-dasharray="2 2"/>'
}
function followProfileSvg(lc,rc,ls,rs,lOn,rOn,W,H){
 const pad=3,top=4,bot=H-3,mid=.34,p1=pad+(W-2*pad)*mid,p2=W-pad-(W-2*pad)*mid,span=bot-top;
 const seg=(curve,str,on,t)=>on?str*falloffs[curve][1](t):0;
 let left=[],right=[];
 for(let j=0;j<=24;j++){
  const u=j/24;
  left.push([pad+(p1-pad)*u,bot-span*seg(lc,ls,lOn,1-u)]);
  right.push([p2+(W-pad-p2)*u,bot-span*seg(rc,rs,rOn,u)]);
 }
 const pts=[...left,[p1,top],[p2,top],...right].map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
 const lp=left.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
 const rp=right.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
 return '<polygon points="'+pad+','+bot+' '+pts+' '+(W-pad)+','+bot+'" fill="#e6f5f2"/>'+
  '<rect x="'+p1.toFixed(1)+'" y="'+top+'" width="'+(p2-p1).toFixed(1)+'" height="'+span+'" fill="#e7edff"/>'+
  '<path d="M'+p1.toFixed(1)+' '+top+'V'+bot+'M'+p2.toFixed(1)+' '+top+'V'+bot+'" stroke="#9ab0f6" stroke-dasharray="2 2"/>'+
  '<polyline points="'+lp+'" fill="none" stroke="#008575" stroke-width="1.6" stroke-linejoin="round"/>'+
  '<polyline points="'+rp+'" fill="none" stroke="#008575" stroke-width="1.6" stroke-linejoin="round"/>'+
  '<line x1="'+p1.toFixed(1)+'" y1="'+top+'" x2="'+p2.toFixed(1)+'" y2="'+top+'" stroke="#325fee" stroke-width="2.2" stroke-linecap="round"/>';
}
function renderFollowFade(){
 const ff=D.followFade||followFadeDefaults;
 if(D.mode===FOLLOW_POINT){
  $('followCurve').value=ff.curve;
  $('followStrength').value=ff.strength;
  $('followStrength').style.setProperty('--val',ff.strength+'%');
  $('followStrengthText').textContent=ff.strength+'%';
  $('followGraph').innerHTML=followProfileSvg(ff.curve,ff.curve,ff.strength/100,ff.strength/100,D.followPoint.outer>0,D.followPoint.outer>0,76,24);
 }else if(D.mode===ASYM_FOLLOW){
  for(const side of ['left','right']){
   $('asym'+side+'Curve').value=ff[side+'Curve'];
   const sv=ff[side+'Strength'];
   $('asym'+side+'Strength').value=sv;
   $('asym'+side+'Strength').style.setProperty('--val',sv+'%');
   $('asym'+side+'StrengthText').textContent=sv+'%';
  }
  $('asymGraph').innerHTML=followProfileSvg(ff.leftCurve,ff.rightCurve,ff.leftStrength/100,ff.rightStrength/100,D.asym.leftOuter>0,D.asym.rightOuter>0,72,22);
 }
}
$('strategy').innerHTML=Object.entries(smoothingStrategies).map(([value,name])=>'<option value="'+value+'">'+name+'</option>').join('');
$('strategy').onchange=e=>{D.smooth.strategy=e.target.value;setShape()};
function strategyInfo(s,floating){
 const rounded=s.strategy==='round',spikes=s.strategy==='despike',pinned=keepsCenter(D,true);
 $('strategy').value=s.strategy;
 $('keepAnchor').disabled=!s.auto&&!rounded;
 $('keepText').textContent=rounded?'保留中心点':'保留拖动点';
 $('keepAnchor').parentElement.title=rounded?'手动和自动平滑都保留选中点的 Y 值':'仅在移动后自动平滑时保持拖动点的坐标';
 const hint=rounded
  ?floating?(s.includeSync?'同步区与过渡区一起平滑，中心高度可变。':'只平滑外圈，保持同步区原有形状。')
    :pinned?'固定中心高度，修圆峰顶或谷底两侧。':'柔化局部起伏，允许峰高变化。'
  :spikes?'只削弱孤立突起和凹陷，保留宽峰。':'按左右邻点取平均，减小局部起伏。';
 $('strategyHint').textContent=hint;
 const path=rounded&&pinned?'M2 22 C17 22 17 4 30 4 S43 22 58 22':spikes?'M2 22 Q30 16 58 22':rounded?'M2 22 C15 22 21 11 30 11 S45 22 58 22':'M2 22 L18 18 30 9 42 18 58 22';
 $('strategyGraph').innerHTML='<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M2 22L18 20 30 4 42 20 58 22" stroke="#98a6be" stroke-width="1.5" stroke-dasharray="3 3"/><path d="'+path+'" stroke="#008b76" stroke-width="2"/></g>'
}
function updateShape(w){
 let e=D.edge,s=D.smooth;
 const floating=isFollow(D.mode);
 if(floating)renderFollowFade();
 $('scope').parentElement.hidden=floating;
 $('keepAnchor').parentElement.hidden=floating||isDecay(D.mode);
 $('includeSync').parentElement.hidden=!floating;
 $('includeSync').checked=s.includeSync;
 $('includeAnchor').parentElement.hidden=!isDecay(D.mode);
 $('includeAnchor').checked=s.includeAnchor;
 $('outerHint').hidden=!floating;
 $('smoothLabel').textContent=floating?(s.includeSync?'整体平滑':'外圈平滑'):'平滑';
 all('[data-side]').forEach(b=>b.classList.toggle('on',b.dataset.side===e.side));
 $('edgeGraph').innerHTML=profile(e);
 for(let side of ['left','right']){
  $(side+'Row').hidden=!sideOn(e,side);
  $(side+'Curve').value=e[side+'Curve'];
  if(document.activeElement!==$(side+'Size'))$(side+'Size').value=e[side+'Size'];
  syncSlider($(side+'SizeRange'),e[side+'Size'],1,sliderMax);
 }
 $('from').max=$('to').max=$('smoothLo').max=$('smoothHi').max=D.p.length;
 $('afterMove').checked=s.auto;$('keepAnchor').checked=s.keep;
 strategyInfo(s,floating);
 $('scope').value=s.scope;$('smoothPower').value=s.power;
 $('powerText').textContent=s.power+'%';
 $('smoothPower').style.setProperty('--val',s.power+'%');
 if(document.activeElement!==$('smoothLo'))$('smoothLo').value=s.start+1;
 if(document.activeElement!==$('smoothHi'))$('smoothHi').value=s.end+1;
 if(document.activeElement!==$('smoothRadius'))$('smoothRadius').value=s.radius;
 syncSlider($('smoothRadiusRange'),s.radius,1,sliderMax);
 $('smoothCustom').hidden=floating||s.scope!=='custom';
 $('smoothRadiusRow').hidden=floating||s.scope!=='radius';
 if(!floating&&s.scope==='custom')smoothDual.set(0,last(),s.start,s.end);
 $('pickSmooth').classList.toggle('on',tool==='smoothSelect');
 const mask=smoothMask(D,w),count=mask.reduce((n,x)=>n+x,0);
 const autoCount=s.auto?smoothMask(D,w,true).reduce((n,x)=>n+x,0):0;
 const rangeOnly=['edges','selection'].includes(s.scope);
 const hintEl=$('scopeHint');
 if(rangeOnly&&D.mode!==4){
  hintEl.textContent='请先框选';hintEl.classList.add('action');hintEl.title='点击在图上框选区间';
  hintEl.onclick=()=>{tool='select';hover=-1;hoverHandle=null;update()};
 }else if(s.scope==='edges'&&e.side==='none'){
  hintEl.textContent='未开衰减';hintEl.classList.add('action');hintEl.title='点击开启双侧边缘衰减';
  hintEl.onclick=()=>{D.edge.side='both';setShape()};
 }else{
  hintEl.textContent=count+' 点';hintEl.classList.remove('action');hintEl.title='';hintEl.onclick=null;
 }
 $('smoothOnce').disabled=!s.power||!count;
 if(floating)$('outerHint').textContent=count+' 点';
 $('smoothPanel').classList.toggle('automatic',s.auto);
 $('smoothOnce').title=count?'悬停预览，点击一次执行一次 (M)':'范围内没有可调整的点，请改变范围或解除锁定';
 if(tool==='edit'&&D.mode===4)$('tip').textContent='蓝色区间等量移动'+(e.side==='none'?'':' · 绿菱形调衰减')+' · 拖上方手柄或标签调范围';
 if(tool==='edit'&&!floating&&(D.mode===0||D.mode===5)&&(s.scope==='custom'||s.scope==='radius'))$('tip').textContent='拖动圆点编辑 · 拖底部绿柄调平滑范围 · 滚轮缩放';
 if(s.auto&&tool==='edit')$('stats').textContent='移动后平滑 · '+(s.power?autoCount:0)+' 点';
 const smoothVisual=!floating&&(s.scope==='custom'||s.scope==='radius');
 $('smoothKey').hidden=!smoothVisual&&(!s.auto||!s.power||!autoCount);
 syncHandleHighlight();
 if(smoothHover&&!$('smoothOnce').disabled)$('tip').textContent='绿色虚线预览平滑结果 · 点击执行一次';
}
function setShape(){update();save()}
const curveOptions=Object.entries(falloffs).map(([v,[name]])=>'<option value="'+v+'">'+name+'</option>').join('');
for(const side of ['left','right']){
 const key=side+'Curve',sz=side+'Size';
 $(key).innerHTML=curveOptions;
 $(key).onchange=e=>{D.edge[key]=e.target.value;setShape()};
 bindChargeSlider($(sz+'Range'),()=>D.edge[sz],v=>{D.edge[sz]=v;setShape()},1,sliderMax,side==='left'?'edgeLeft':'edgeRight');
}
for(const [id,key,focusKey] of [['followCurve','curve','followOuter'],['asymleftCurve','leftCurve','asym:leftOuter'],['asymrightCurve','rightCurve','asym:rightOuter']]){
 const el=$(id);el.innerHTML=curveOptions;
 el.onchange=e=>{D.followFade[key]=e.target.value;setShape()};
 bindRangeFocus(el,focusKey);
}
for(const [id,key,focusKey] of [['followStrength','strength','followOuter'],['asymleftStrength','leftStrength','asym:leftOuter'],['asymrightStrength','rightStrength','asym:rightOuter']]){
 const el=$(id);
 el.oninput=e=>{D.followFade[key]=+e.target.value;setShape()};
 bindRangeFocus(el,focusKey);
}
bindChargeSlider($('smoothRadiusRange'),()=>D.smooth.radius,v=>{D.smooth.radius=v;setShape()},1,sliderMax,'smooth');
const smoothDual=mountDualRange($('smoothRange'),{
 step:1,labelLo:'平滑起点滑条',labelHi:'平滑终点滑条',
 onChange(lo,hi,done){D.smooth.start=lo;D.smooth.end=hi;update();if(done)save()},
 onActive(on){rangeFocus=on?'smooth':null;if(!on)draw()}
});
$('pickSmooth').onclick=()=>{tool=tool==='smoothSelect'?'edit':'smoothSelect';hover=-1;hoverHandle=null;update()};
all('[data-side]').forEach(b=>b.onclick=()=>{D.edge.side=b.dataset.side;setShape()});
for(const id of ['leftSize','rightSize','smoothRadius','smoothLo','smoothHi']){
 const el=$(id);
 bindRangeFocus(el,id==='leftSize'?'edgeLeft':id==='rightSize'?'edgeRight':'smooth');
 el.oninput=()=>{
  const n=el.valueAsNumber;
  if(!Number.isInteger(n)||n<1||n>+el.max)return;
  if(id==='smoothRadius'){D.smooth.radius=n;setShape()}
  else if(id==='smoothLo'&&n-1<=D.smooth.end){D.smooth.start=n-1;setShape()}
  else if(id==='smoothHi'&&n-1>=D.smooth.start){D.smooth.end=n-1;setShape()}
  else if(id==='leftSize'||id==='rightSize'){D.edge[id]=n;setShape()}
 };
 el.onchange=()=>{
  const n=el.valueAsNumber;
  if(!Number.isInteger(n)||n<1||n>+el.max){notify('请输入 1 到 '+el.max+' 的整数');update();return}
  if(id==='smoothRadius')D.smooth.radius=n;
  else if(id==='smoothLo'){D.smooth.start=n-1;D.smooth.end=Math.max(D.smooth.end,n-1)}
  else if(id==='smoothHi'){D.smooth.end=n-1;D.smooth.start=Math.min(D.smooth.start,n-1)}
  else D.edge[id]=n;
  setShape()
 };
 el.onkeydown=e=>{if(e.key==='Enter')el.blur();if(e.key==='Escape'){update();el.blur()}}
}
$('applyShift').onclick=()=>{
 try{
  const dy=numeric($('offsetY').value,'平移量');check(dy!==0,'请输入非零平移量');
  change(()=>intervalShift(dy),false,true)
 }catch(e){notify(e.message)}
};
$('offsetY').onkeydown=e=>{if(e.key==='Enter')$('applyShift').click()};
$('scope').onchange=e=>{D.smooth.scope=e.target.value;if(tool==='smoothSelect'&&D.smooth.scope!=='custom')tool='edit';setShape()};
$('smoothPower').oninput=e=>{D.smooth.power=+e.target.value;setShape()};
$('afterMove').onchange=e=>{D.smooth.auto=e.target.checked;setShape()};
$('keepAnchor').onchange=e=>{D.smooth.keep=e.target.checked;setShape()};
for(const id of ['includeSync','includeAnchor']){
 $(id).onchange=e=>{D.smooth[id]=e.target.checked;setShape()}
}
$('smoothOnce').onclick=manualSmooth;
$('smoothOnce').onmouseenter=()=>{
 if($('smoothOnce').disabled)return;
 smoothHover=true;$('tip').textContent='绿色虚线预览平滑结果 · 点击执行一次';draw()
};
$('smoothOnce').onmouseleave=()=>{
 if(!smoothHover)return;
 smoothHover=false;
 if(!drag)update()
};
