'use strict';
const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),clone=structuredClone,round=x=>Number(x.toPrecision(14));
const LIMIT=50000, KEY='line-workbench-v1';
function check(ok,msg){if(!ok)throw Error(msg)}
function valid(n){return Number.isFinite(n)&&Math.abs(n)<=1e100&&(n===0||Math.abs(n)>=1e-100)}
function numeric(s,where='坐标'){
 s=s.trim();
 check(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s),where+' 需要填写一个数字');
 let n=Number(s);
 check(valid(n)&&(n!==0||!/[1-9]/.test(s.split(/e/i)[0])),where+' 超出可用数值范围');
 return n;
}
function verify(p){
 check(Array.isArray(p)&&p.length>=2&&p.length<=LIMIT,'每条折线需有 2 至 '+LIMIT+' 个点');
 let sign;
 p.forEach((a,i)=>{
  check(Array.isArray(a)&&a.length===2&&a.every(valid),'第 '+(i+1)+' 个点的坐标无效');
  if(i){
   let d=Math.sign(a[0]-p[i-1][0]);
   check(d!==0,'第 '+(i+1)+' 个点与前一点的 X 重复');
   if(i===1)sign=d;
   check(d===sign,'第 '+(i+1)+' 个点的 X 折返了，请保持同一方向');
  }
 });
 return p;
}
function parseText(s){
 s=s.trim().replace(/^```[^\n]*\n/,'').replace(/\s*```$/,'').trim();
 check(s,'请粘贴坐标或打开文件');
 let rows=s.split(/\r\n?|\n/),p=[];
 rows.forEach((row,i)=>{
  row=row.trim();
  if(!row)return;
  let parts=row.split(/[,，;；\t]/.test(row)?/[,，;；\t]/:/\s+/).map(v=>v.trim());
  if(!i&&parts.length===2&&parts.join(',').toLowerCase()==='x,y')return;
  check(parts.length===2,'第 '+(i+1)+' 行需要两列 X 和 Y');
  p.push(parts.map((v,j)=>numeric(v,'第 '+(i+1)+' 行的 '+(j?'Y':'X'))));
 });
 return verify(p);
}
function csv(p){return 'x,y\r\n'+p.map(v=>v.join(',')).join('\r\n')}
const modes=[
 ['单点编辑',[19,19,4,19,19],'仅移动当前点，其他点保持原位。'],
 ['平滑衰减',[19,12,4,12,19],'越靠近当前点，跟随幅度越大，边缘平缓过渡。'],
 ['线性衰减',[20,12,4,12,20],'每隔一个点，跟随幅度按相同步长减小。'],
 ['等量联动',[19,6,6,6,19],'半径内的邻点以相同幅度跟随当前点。'],
 ['区间平移',[19,8,8,8,19],'拖动选区内任一点，整段同步移动。'],
 ['整线平移',[9,9,9,9,9],'整条折线等量移动，已锁定的点保持原位。'],
 ['随点平移',[],'直接拖动任意点，近邻等量移动，外圈可调曲线与强度过渡。'],
 ['非对称随点平移',[],'任意点都能作中心，左右两侧的同步与衰减范围独立。']
];
const FOLLOW_POINT=6,ASYM_FOLLOW=7;
const isFollow=mode=>mode===FOLLOW_POINT||mode===ASYM_FOLLOW;
const followDefaults={inner:2,outer:4};
const asymDefaults={leftInner:2,leftOuter:4,rightInner:1,rightOuter:3};
const followFadeDefaults={curve:'cosine',strength:100,leftCurve:'cosine',rightCurve:'cosine',leftStrength:100,rightStrength:100};
const sliderMax=15;
const gridDefaults={enabled:false,step:0.5,origin:0,linked:true,lines:true,xOn:false,xStep:1,digits:-1,
 xOrigin:0,xRule:'nearest',yRule:'nearest',xList:[],yList:[],xKind:'step',yKind:'step',crossGrid:'source'};
function fresh(p,name){
 let idx=Math.floor(p.length/2),r=Math.min(4,p.length-1);
 return {name,p,orig:clone(p),locked:p.map(()=>false),idx,mode:1,dir:0,r,strength:100,lo:idx-r<0?0:idx-r,hi:Math.min(p.length-1,idx+r),fix:true,compare:true,xlabel:'X',ylabel:'Y',grid:{...gridDefaults},followPoint:{...followDefaults},asym:{...asymDefaults},followFade:{...followFadeDefaults},...shapeDefaults(p.length)};
}
function demo(){
 let a=fresh([16,21,19,26,37,43,39,47,62,68,59,46,42,35,40,51,55,71,84,78,64,61,49,44,51,60,58,65,76,72,81].map((y,i)=>[i,y]),'示例折线');
 a.idx=18;a.lo=14;a.hi=22;return a;
}
function restore(s){
 check(s?.format==='LineWorkbench1','无法识别此项目文件');
 let a=s.data;
 verify(a.p);verify(a.orig);
 check(['name','xlabel','ylabel'].every(k=>typeof a[k]==='string'&&a[k].length<=60),'名称或轴名无效');
 check(Array.isArray(a.locked)&&a.locked.length===a.p.length&&a.locked.every(x=>typeof x==='boolean'),'锁定信息不完整');
 a.followPoint={...followDefaults,...a.followPoint};
 a.asym={...asymDefaults,...a.asym};
 a.followFade={...followFadeDefaults,...a.followFade};
 for(const key of Object.keys(asymDefaults))check(Number.isInteger(a.asym[key])&&a.asym[key]>=0&&a.asym[key]<=LIMIT,'非对称随点平移范围无效');
 for(let key of ['inner','outer'])check(Number.isInteger(a.followPoint[key])&&a.followPoint[key]>=1&&a.followPoint[key]<=LIMIT,'随点平移范围无效');
 for(const key of ['curve','leftCurve','rightCurve'])check(Object.hasOwn(falloffs,a.followFade[key]),'随点平移过渡曲线无效');
 for(const key of ['strength','leftStrength','rightStrength'])check(Number.isInteger(a.followFade[key])&&a.followFade[key]>=0&&a.followFade[key]<=100,'随点平移过渡强度无效');
 for(let [k,min,max] of [['idx',0,a.p.length-1],['lo',0,a.p.length-1],['hi',a.lo,a.p.length-1],['mode',0,modes.length-1],['dir',-1,1],['r',1,LIMIT],['strength',0,100]]){
  check(Number.isInteger(a[k])&&a[k]>=min&&a[k]<=max,'项目参数无效');
 }
 check(typeof a.fix==='boolean'&&typeof a.compare==='boolean','项目选项无效');
 // Older projects only had a local-neighbor switch. Migrate to final snapping of every edited point.
 const legacyGrid=a.grid?.crossGrid===undefined;
 a.grid={...gridDefaults,...a.grid};
 if(legacyGrid)a.grid.linked=true;
 validateGrid(a.grid);
 restoreShape(a);
 return a;
}
function project(local=false){
 const file=book.lines.length===1?{format:'LineWorkbench1',data:D}:{format:'LineWorkbench3',data:book};
 if(local)file.viewLocks=viewLocks;
 return JSON.stringify(file)
}
let D,book,storageFailed=false;
let undo=[],redo=[],tool='edit',drag=null,view,geom,hover=-1,hoverHandle=null,rangeFocus=null,toastTimer,saveTimer;
const last=()=>D.p.length-1,order=()=>Math.sign(D.p[last()][0]-D.p[0][0]);
function weights(a){
 const {idx,mode,lo,hi,dir,r,strength}=a;
 const w=new Float64Array(a.p.length);
 if(a.locked[idx])return w;
 w[idx]=1;
 if(!mode)return w;
 if(isFollow(mode)){
  const ff=a.followFade||followFadeDefaults,asym=mode===ASYM_FOLLOW;
  for(const side of [-1,1]){
   const key=side*(a.p.at(-1)[0]-a.p[0][0])<0?'left':'right';
   const inner=asym?a.asym[key+'Inner']:a.followPoint.inner;
   const outer=asym?a.asym[key+'Outer']:a.followPoint.outer;
   const fn=falloffs[asym?ff[key+'Curve']:ff.curve][1];
   const str=(asym?ff[key+'Strength']:ff.strength)/100;
   for(let distance=1;distance<=inner+outer;distance++){
    const i=idx+side*distance;
    if(i<0||i>=w.length||a.locked[i])break;
    w[i]=distance<=inner?1:str*fn((distance-inner)/(outer+1))
   }
  }
 }else if(mode===4||mode===5){
  for(let j=0;j<w.length;j++)if(!a.locked[j]&&(mode===5||(j>=lo&&j<=hi)))w[j]=1;
  if(mode===4)addFades(a,w);
 }else{
  for(const step of [-1,1]){
   if(dir&&dir!==step)continue;
   for(let j=1;j<=r;j++){
    let k=idx+step*j;
    if(k<0||k>=w.length||a.locked[k])break;
    let t=j/(r+1);
    w[k]=strength/100*(mode===1?(1+Math.cos(Math.PI*t))/2:mode===2?1-t:1);
   }
  }
 }
 return w;
}
function validateGrid(g){
 check(['enabled','linked','lines','xOn'].every(k=>typeof g[k]==='boolean'),'吸附设置无效');
 check(valid(g.origin)&&valid(g.step)&&g.step>0&&valid(g.xStep)&&g.xStep>0,'网格步长必须大于 0');
 check(Number.isInteger(g.digits)&&g.digits>=-1&&g.digits<=10,'小数位数无效');
 check(valid(g.xOrigin)&&['source','own','off'].includes(g.crossGrid),'吸附参数无效');
 for(let axis of ['x','y']){
  let list=g[axis+'List'],kind=g[axis+'Kind'];
  check(['nearest','floor','ceil'].includes(g[axis+'Rule'])&&['step','list'].includes(kind),'吸附方式无效');
  check(Array.isArray(list)&&list.length<=50000&&list.every((v,i)=>valid(v)&&(!i||v>list[i-1])),'吸附值列表无效');
  check(kind!=='list'||list.length>0,axis.toUpperCase()+' 轴至少需要一个吸附值')
 }
}
function displayY(y,precision=9){return D.grid.digits<0?fmt(y,precision):y.toFixed(D.grid.digits)}
function moved(p,w,idx,x,y){
 let dx=x-p[idx][0],dy=y-p[idx][1];
 let out=p.map((v,i)=>{
  if(!w[i])return v;
  if(i===idx)return [x,y];
  let yy=dy?round(v[1]+dy*w[i]):v[1];
  return [dx?round(v[0]+dx*w[i]):v[0],yy]
 });
 if(Math.sign(out[1][0]-out[0][0])!==Math.sign(p[1][0]-p[0][0]))throw Error('X 不能越过相邻点');
 return verify(out);
}
function same(p,q){return p.length===q.length&&p.every(([x,y],i)=>x===q[i][0]&&y===q[i][1])}
function notify(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2750)}
function save(){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>{
  if(drag)return;
  try{localStorage.setItem(KEY,project(true));storageFailed=false;$('save').innerHTML=icon('saved',15)+'已保存到本地'}
  catch{if(!storageFailed)notify('浏览器无法保存，请导出项目 JSON 备份');storageFailed=true;$('save').textContent='请导出项目保存'}
 },250);
}
// Route every edit through change() or commit(). Leave proposed coordinates unquantized.
// Preserve is for importing/restoring exact data and managing lines, never for coordinate edits.
function commit(before,fit=false,options={}){
 const result=finalizeEdit(before,book,options);
 useBook(result.next);
 if(options.follow&&result.changed===0&&options.skipEmpty){update();return}
 if(result.message)notify(result.message);
 undo.push(before);
 let sum=0;
 for(let i=undo.length-1;i>=0;i--){
  sum+=undo[i].lines.reduce((s,l)=>s+l.p.length+l.orig.length,0);
  if((sum>800000&&i<undo.length-1)||undo.length-i>80){undo.splice(0,i+1);break}
 }
 redo=[];
 if(!fit&&view){
  const [a,b,c,d]=view,inFrame=([x,y])=>(viewLocks.x||x>=a&&x<=b)&&(viewLocks.y||y>=c&&y<=d);
  const inside=b=>b.lines.every(l=>!l.visible||l.p.every(inFrame));
  if(inside(before)&&!inside(book))fit=true;
 }
 if(fit)view=null;
 update(true);save()
}
function change(fn,fit=false,follow=false,options={}){
 const before=clone(book);
 try{fn();commit(before,fit,{...options,follow})}catch(e){useBook(before);update();throw e}
}
function historyStep(back){
 let a=back?undo:redo;if(!a.length||drag)return;
 (back?redo:undo).push(book);useBook(a.pop());view=null;tool='edit';hover=-1;hoverHandle=null;update(true);save()
}
