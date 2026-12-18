window.S25D=(function(){
 'use strict';
 const KEY25='line-workbench-25d-v1',MAX_AXIS=1024,MAX_CELLS=262144,MAX_SURFACES=12,MAX_TOTAL_CELLS=1048576;
 const PALETTE=['#325fee','#e17330','#0c9984','#9251cd','#d14374','#138dbb','#8b7826','#577643','#a9423c','#496076','#5d3caa','#158692'];
 const pal=()=>typeof palette!=='undefined'?palette:PALETTE;
 const zStatCache=new WeakMap();
 let wCache=null;
 function fastRound(x){
  if(x===0)return 0;
  const a=x<0?-x:x;
  let r;
  if(a>=1&&a<1e4)r=Math.round(x*1e10)/1e10;
  else if(a>=1e4&&a<1e8)r=Math.round(x*1e6)/1e6;
  else if(a>=1e-4&&a<1)r=Math.round(x*1e14)/1e14;
  else return round(x);
  return r===0?0:r;
 }
 function fastNum(s,where){
  const t=s.trim();
  const len=t.length;
  if(len){
   const c0=t.charCodeAt(0),c1=len>1?t.charCodeAt(1):0;
   if((c0>=48&&c0<=57||c0===45||c0===43||c0===46)&&c1!==120&&c1!==88&&c1!==98&&c1!==66&&c1!==111&&c1!==79){
    const n=+t;
    if(Number.isFinite(n)&&valid(n)&&(n!==0||t==='0'||t==='0.0'||t==='-0'))return n===0?0:n;
   }
  }
  return numeric(s,where);
 }
 function cloneSurfMeta(sf){
  return {
   ...sf,
   snap:{...sf.snap},
   smooth:{...sf.smooth},
   cross:{on:sf.cross.on,match:sf.cross.match,targets:sf.cross.targets.map(t=>({i:t.i,pct:t.pct}))}
  };
 }
 function snapBook25(book){
  return {active:book.active,surfaces:book.surfaces.map(cloneSurfMeta)};
 }
 const GUIDE=/*AI_GUIDE_25D*/null;
 const SHAPES=[
  ['ellipse','椭圆'],
  ['rect','矩形'],
  ['squircle','圆角'],
  ['diamond','菱形'],
  ['hex','六边'],
  ['triangle','三角'],
  ['cross','十字'],
  ['ring','环形']
 ];
 const SMOOTH_MODES={
  laplacian:['邻点平均（四邻域）','按真实 XY 间距取上下左右平均，保持倾斜平面。'],
  gaussian:['高斯加权（3×3）','八邻域高斯核加权，消除斜向锯齿，曲面更顺滑。'],
  round:['圆滑过渡（保峰修肩）','多轮轻度平滑；勾选保中心时固定峰高并修圆两侧。'],
  bilateral:['双边保边（去噪保陡坡）','平坦处柔化去噪，遇到陡坎/台阶自动减弱权重。'],
  median:['中值滤波（去噪点）','3×3 中值混合，有效抹除孤立坏点而不压低缓坡。'],
  despike:['去孤立尖峰（只修毛刺）','仅修正明显突出的单点尖峰/深坑，保留宽峰与平滑区。']
 };
 const POLY_SHAPES=[
  ['radial','径向'],
  ['x','沿 X'],
  ['y','沿 Y'],
  ['both','X+Y 碗形'],
  ['saddle','X−Y 马鞍'],
  ['twist','交叉扭曲']
 ];
 const WHEEL_MODES=[
  ['deform','叠加形变'],
  ['detrend','去基底'],
  ['tofit','向拟合靠拢']
 ];
 const DEFAULTS={
  xlabel:'X',ylabel:'Y',zlabel:'Z',fixXY:true,
  mode:'follow',scope:'surface',linkXY:true,shape:'ellipse',angle:0,
  innerX:1,innerY:1,outerX:3,outerY:3,rx:3,ry:3,boxFade:2,
  curve:'cosine',strength:100,brushDir:1,brushStep:25,
  snap:{on:false,step:0.5},
  smooth:{auto:false,method:'laplacian',scope:'affected',power:50,keepCenter:true,keepEdge:true},
  compare:true,wire:true,adj:true,delta:false,cmap:'ocean'
 };
 const MAPS={
  ocean:[[24,52,128],[40,114,205],[45,178,176],[140,222,162],[247,232,126]],
  warm:[[52,32,96],[142,46,120],[214,82,92],[246,158,76],[252,238,158]],
  viridis:[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]],
  ice:[[23,44,89],[47,96,178],[92,158,228],[172,216,248],[242,249,255]],
  gray:[[36,42,54],[92,102,118],[154,164,178],[208,214,224],[246,248,252]],
  diff:[[38,94,218],[122,166,244],[248,250,253],[247,164,102],[214,78,38]]
 };
 function sampleMap(name,t){
  const stops=MAPS[name]||MAPS.ocean;
  const u=clamp(t,0,1)*(stops.length-1),i=Math.min(stops.length-2,Math.floor(u)),f=u-i;
  const a=stops[i],b=stops[i+1];
  return [(a[0]+(b[0]-a[0])*f)|0,(a[1]+(b[1]-a[1])*f)|0,(a[2]+(b[2]-a[2])*f)|0];
 }
 const rgbCss=(c,lit=1)=>'rgb('+clamp((c[0]*lit)|0,0,255)+','+clamp((c[1]*lit)|0,0,255)+','+clamp((c[2]*lit)|0,0,255)+')';
 function checkAxis(arr,label){
  check(Array.isArray(arr)&&arr.length>=2&&arr.length<=MAX_AXIS,label+' 轴点数需在 2 至 '+MAX_AXIS+' 之间');
  let sign=0;
  for(let i=0;i<arr.length;i++){
   check(valid(arr[i]),label+' 轴第 '+(i+1)+' 个值无效');
   if(i){
    const d=Math.sign(arr[i]-arr[i-1]);
    check(d!==0,label+' 轴存在重复坐标 '+arr[i]);
    if(!sign)sign=d;
    check(d===sign,label+' 轴必须全程严格递增或递减');
   }
  }
  return arr;
 }
 function checkSurfName(v){
  const name=String(v??'').trim();
  check(name&&name.length<=60&&!/[,，;；"\x00-\x1f]/.test(name)&&!/^[@=+\-]/.test(name),'曲面名称需为 1 至 60 个字符，不能含逗号、分号、双引号或制表符，不能以 = + - @ 开头');
  return name;
 }
 function uniqueSurfName(raw,list){
  let name=String(raw??'').trim().replace(/[,，;；"\x00-\x1f]/g,'_').slice(0,60)||'曲面';
  if(/^[@=+\-]/.test(name))name=('曲面 '+name).slice(0,60);
  let v=name,i=2;
  while(list.some(s=>s.name===v))v=name.slice(0,54)+' ('+(i++)+')';
  return v;
 }
 function prepareSurface(s,i=0){
  const colors=pal();
  if(!/^#[0-9a-f]{6}$/i.test(s.color||''))s.color=colors[i%colors.length];
  if(typeof s.visible!=='boolean')s.visible=true;
  s.viewOffset=(typeof s.viewOffset==='number'&&Number.isFinite(s.viewOffset)&&valid(s.viewOffset))?s.viewOffset:null;
  if(!s.cross||typeof s.cross!=='object')s.cross={on:false,match:'exact',targets:[]};
  if(typeof s.cross.on!=='boolean')s.cross.on=false;
  if(!['exact','interp','index'].includes(s.cross.match))s.cross.match='exact';
  if(!Array.isArray(s.cross.targets))s.cross.targets=[];
  return s;
 }
 function capacity25(surfaces){
  check(Array.isArray(surfaces)&&surfaces.length>=1&&surfaces.length<=MAX_SURFACES,'每个项目支持 1 至 '+MAX_SURFACES+' 张曲面');
  let sum=0;for(const s of surfaces)sum+=s.z.length;
  check(sum<=MAX_TOTAL_CELLS,'多曲面总点数 '+sum+' 超过上限 '+MAX_TOTAL_CELLS);
 }
 function makeSurface(x,y,z,name='示例曲面'){
  checkAxis(x,'X');checkAxis(y,'Y');
  const nx=x.length,ny=y.length,n=nx*ny;
  check(n<=MAX_CELLS,'总点数 '+n+' 超过上限 '+MAX_CELLS);
  check(Array.isArray(z)&&z.length===n&&z.every(valid),'Z 值数量或数值无效');
  const ix=Math.floor(nx/2),iy=Math.floor(ny/2);
  const rx=Math.max(1,Math.min(3,Math.floor(nx/4))),ry=Math.max(1,Math.min(3,Math.floor(ny/4)));
  const s=clone(DEFAULTS);
  const zCopy=z.slice();
  Object.assign(s,{
   name:String(name||'曲面').slice(0,60),
   x:x.slice(),y:y.slice(),z:zCopy,orig:zCopy,locked:new Array(n).fill(false),
   ix,iy,rx,ry,
   innerX:Math.min(1,Math.max(0,rx-1)),innerY:Math.min(1,Math.max(0,ry-1)),
   outerX:rx,outerY:ry,
   x0:Math.max(0,ix-rx),x1:Math.min(nx-1,ix+rx),
   y0:Math.max(0,iy-ry),y1:Math.min(ny-1,iy+ry),
   boxFade:Math.min(2,rx)
  });
  return prepareSurface(s,0);
 }
 function linspace(a,b,n){
  return Array.from({length:n},(_,i)=>i===0?a:i===n-1?b:round(a+(b-a)*(i/(n-1))));
 }
 function demoSurface(nx=17,ny=17,xMin=0,xMax=16,yMin=0,yMax=16,flat=false){
  const x=linspace(xMin,xMax,nx),y=linspace(yMin,yMax,ny),z=[];
  for(let j=0;j<ny;j++){
   const v=j/(ny-1);
   for(let i=0;i<nx;i++){
    const u=i/(nx-1);
    if(flat){z.push(0);continue}
    const p1=62*Math.exp(-((u-.52)**2/.045+(v-.48)**2/.055));
    const p2=30*Math.exp(-((u-.22)**2/.03+(v-.76)**2/.035));
    const v1=-22*Math.exp(-((u-.78)**2/.04+(v-.24)**2/.04));
    const ridge=12*Math.sin(u*Math.PI*2)*Math.cos(v*Math.PI*1.5)*.45;
    z.push(fastRound(28+p1+p2+v1+ridge));
   }
  }
  return makeSurface(x,y,z,flat?'空白规则网格':'示例曲面');
 }
 function restore25D(obj){
  check(obj?.format==='LineWorkbench25D1'&&obj.data,'无法识别此 2.5D 项目文件');
  const d=obj.data;
  const s=makeSurface(d.x,d.y,d.z,d.name||'导入曲面');
  if(Array.isArray(d.orig)&&d.orig.length===s.z.length&&d.orig.every(valid))s.orig=d.orig.slice();
  if(Array.isArray(d.locked)&&d.locked.length===s.z.length)s.locked=d.locked.map(Boolean);
  for(const k of ['xlabel','ylabel','zlabel'])if(typeof d[k]==='string'&&d[k].trim())s[k]=d[k].trim().slice(0,24);
  const nx=s.x.length,ny=s.y.length;
  s.ix=Number.isInteger(d.ix)?clamp(d.ix,0,nx-1):s.ix;
  s.iy=Number.isInteger(d.iy)?clamp(d.iy,0,ny-1):s.iy;
  if(['follow','single','smooth','linear','box','all'].includes(d.mode))s.mode=d.mode;
  if(['surface','slice'].includes(d.scope))s.scope=d.scope;
  if(SHAPES.some(([k])=>k===d.shape))s.shape=d.shape;
  if(Number.isInteger(d.angle))s.angle=clamp(d.angle,-180,180);
  if(Object.hasOwn(falloffs,d.curve))s.curve=d.curve;
  if(Object.hasOwn(MAPS,d.cmap))s.cmap=d.cmap;
  for(const k of ['fixXY','linkXY','compare','wire','adj','delta'])if(typeof d[k]==='boolean')s[k]=d[k];
  for(const [k,lo,hi] of [['innerX',0,MAX_AXIS],['innerY',0,MAX_AXIS],['outerX',0,MAX_AXIS],['outerY',0,MAX_AXIS],['rx',1,MAX_AXIS],['ry',1,MAX_AXIS],['boxFade',0,MAX_AXIS],['strength',0,100],['brushStep',1,100],['x0',0,nx-1],['x1',0,nx-1],['y0',0,ny-1],['y1',0,ny-1]]){
   if(Number.isInteger(d[k]))s[k]=clamp(d[k],lo,hi);
  }
  if(s.x0>s.x1)[s.x0,s.x1]=[s.x1,s.x0];
  if(s.y0>s.y1)[s.y0,s.y1]=[s.y1,s.y0];
  if(d.brushDir===-1||d.brushDir===1)s.brushDir=d.brushDir;
  if(d.snap){
   if(typeof d.snap.on==='boolean')s.snap.on=d.snap.on;
   if(valid(d.snap.step)&&d.snap.step>0)s.snap.step=d.snap.step;
  }
  if(d.smooth){
   for(const k of ['auto','keepCenter','keepEdge'])if(typeof d.smooth[k]==='boolean')s.smooth[k]=d.smooth[k];
   if(Object.hasOwn(SMOOTH_MODES,d.smooth.method))s.smooth.method=d.smooth.method;
   if(['affected','slice','all'].includes(d.smooth.scope))s.smooth.scope=d.smooth.scope;
   if(Number.isInteger(d.smooth.power))s.smooth.power=clamp(d.smooth.power,0,100);
  }
  if(/^#[0-9a-f]{6}$/i.test(d.color||''))s.color=d.color;
  if(typeof d.visible==='boolean')s.visible=d.visible;
  if(typeof d.viewOffset==='number'&&Number.isFinite(d.viewOffset)&&valid(d.viewOffset))s.viewOffset=d.viewOffset;
  if(d.cross&&typeof d.cross==='object')s.cross=clone(d.cross);
  return prepareSurface(s,0);
 }
 function restoreBook25D(obj){
  if(obj?.format==='LineWorkbench25D1'){
   const s=restore25D(obj);
   s.name=uniqueSurfName(s.name,[]);s.visible=true;s.cross={on:false,match:'exact',targets:[]};
   return {active:0,surfaces:[prepareSurface(s,0)]};
  }
  check(obj?.format==='LineWorkbench25D2'&&Array.isArray(obj.data?.surfaces),'无法识别此 2.5D 项目文件');
  const {active,surfaces:raw}=obj.data;
  check(raw.length>=1&&raw.length<=MAX_SURFACES,'每个项目支持 1 至 '+MAX_SURFACES+' 张曲面');
  check(Number.isInteger(active)&&active>=0&&active<raw.length,'当前曲面序号无效');
  const names=new Set();
  const surfaces=raw.map((item,i)=>{
   const s=restore25D({format:'LineWorkbench25D1',data:item});
   s.name=checkSurfName(s.name);
   check(!names.has(s.name),'项目包含重复曲面名称：'+s.name);names.add(s.name);
   if(!/^#[0-9a-f]{6}$/i.test(item.color||''))s.color=pal()[i%pal().length];
   s.visible=typeof item.visible==='boolean'?item.visible:true;
   const c=item.cross;
   const targets=[],seen=new Set();
   if(c&&typeof c==='object'){
    check(typeof c.on==='boolean'&&['exact','interp','index'].includes(c.match)&&Array.isArray(c.targets),'跨面联动设置无效');
    for(const t of c.targets){
     check(Number.isInteger(t.i)&&t.i>=0&&t.i<raw.length&&t.i!==i&&!seen.has(t.i)&&Number.isFinite(t.pct)&&t.pct!==0&&Math.abs(t.pct)<=500,'跨面联动目标或比例无效');
     seen.add(t.i);targets.push({i:t.i,pct:t.pct});
    }
    s.cross={on:c.on&&targets.length>0,match:c.match,targets};
   }else s.cross={on:false,match:'exact',targets:[]};
   return s;
  });
  capacity25(surfaces);
  surfaces[active].visible=true;
  return {active,surfaces};
 }
 function isNumStr(v){return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())}
 function monotonicOrSort(arr){
  let asc=true,desc=true;
  for(let i=1;i<arr.length;i++){
   if(arr[i]<=arr[i-1])asc=false;
   if(arr[i]>=arr[i-1])desc=false;
  }
  return asc||desc?arr:arr.slice().sort((a,b)=>a-b);
 }
 function splitLineFast(l,useComma){
  if(useComma)return l.split(',');
  return l.split(/[,，;；\t]/.test(l)?/[,，;；\t]/:/\s+/);
 }
 function parseSurface(text,name='导入曲面'){
  let raw=String(text||'').trim().replace(/^```[^\n]*\n/,'').replace(/\s*```$/,'').trim();
  check(raw,'请粘贴 XYZ 坐标、矩阵表或选择文件');
  if(raw.startsWith('{'))return restore25D(JSON.parse(raw));
  const rawLines=raw.split(/\r\n?|\n/),lines=[];
  for(let i=0;i<rawLines.length;i++){const t=rawLines[i].trim();if(t)lines.push(t)}
  check(lines.length>=3,'数据行数过少，至少需要 2 × 2 网格');
  const headComma=lines[0].indexOf(',')>=0&&!/[，;；\t]/.test(lines[0]);
  const first=splitLineFast(lines[0],headComma).map(v=>v.trim());
  const isXyzHead=first.length===3&&first.join(',').toLowerCase()==='x,y,z';
  const isMatrix=!isXyzHead&&first.length>=3&&(first[0]===''||/^(y[\\/]x|yx|x|y|z|row|grid)$/i.test(first[0]))&&first.slice(1).every(isNumStr);
  if(isMatrix){
   const xs=first.slice(1).map((v,i)=>fastNum(v,'表头第 '+(i+1)+' 个 X'));
   checkAxis(xs,'X');
   const ys=[],z=[];
   for(let r=1;r<lines.length;r++){
    const l=lines[r],cols=splitLineFast(l,l.indexOf(',')>=0&&!/[，;；\t]/.test(l));
    check(cols.length===xs.length+1,'第 '+(r+1)+' 行列数为 '+cols.length+'，应为 '+(xs.length+1)+'（1 个 Y + '+xs.length+' 个 Z）');
    ys.push(fastNum(cols[0],'第 '+(r+1)+' 行 Y'));
    for(let c=1;c<cols.length;c++)z.push(fastNum(cols[c],'第 '+(r+1)+' 行第 '+c+' 列 Z'));
   }
   checkAxis(ys,'Y');
   return makeSurface(xs,ys,z,name);
  }
  const start=isXyzHead?1:0;
  const pts=[];
  const xSet=new Set(),ySet=new Set();
  for(let r=start;r<lines.length;r++){
   const l=lines[r],cols=splitLineFast(l,headComma&&l.indexOf(',')>=0);
   check(cols.length===3,'第 '+(r+1)+' 行需要 3 列（x, y, z），当前为 '+cols.length+' 列');
   const xv=fastNum(cols[0],'第 '+(r+1)+' 行 X');
   const yv=fastNum(cols[1],'第 '+(r+1)+' 行 Y');
   const zv=fastNum(cols[2],'第 '+(r+1)+' 行 Z');
   pts.push([xv,yv,zv]);xSet.add(xv);ySet.add(yv);
  }
  const xs=monotonicOrSort(Array.from(xSet)),ys=monotonicOrSort(Array.from(ySet));
  checkAxis(xs,'X');checkAxis(ys,'Y');
  const nx=xs.length,ny=ys.length,n=nx*ny;
  check(n<=MAX_CELLS,'网格规模 '+nx+' × '+ny+' = '+n+' 超过上限 '+MAX_CELLS);
  const xi=new Map(xs.map((v,i)=>[v,i])),yi=new Map(ys.map((v,i)=>[v,i]));
  const z=new Array(n),seen=new Uint8Array(n);
  for(const [xv,yv,zv] of pts){
   const k=yi.get(yv)*nx+xi.get(xv);
   check(!seen[k],'发现重复的网格坐标 ('+xv+', '+yv+')，每对 (x, y) 只能出现一次');
   seen[k]=1;z[k]=zv;
  }
  if(pts.length<n){
   let miss='';
   for(let j=0;j<ny&&!miss;j++)for(let i=0;i<nx;i++)if(!seen[j*nx+i]){miss='('+xs[i]+', '+ys[j]+')';break}
   throw Error('不是完整规则网格（'+nx+' × '+ny+' 应有 '+n+' 点，当前 '+pts.length+' 点，缺少 '+(n-pts.length)+' 点，例如 '+miss+'）');
  }
  return makeSurface(xs,ys,z,name);
 }
 function buildGridPts(pts,name){
  check(pts.length>=4,'「'+name+'」点数过少，至少需要 2 × 2 网格');
  const xSet=new Set(),ySet=new Set();
  for(const [xv,yv] of pts){xSet.add(xv);ySet.add(yv)}
  const xs=monotonicOrSort(Array.from(xSet)),ys=monotonicOrSort(Array.from(ySet));
  checkAxis(xs,'X');checkAxis(ys,'Y');
  const nx=xs.length,ny=ys.length,n=nx*ny;
  check(n<=MAX_CELLS,'「'+name+'」网格规模 '+nx+' × '+ny+' = '+n+' 超过上限 '+MAX_CELLS);
  const xi=new Map(xs.map((v,i)=>[v,i])),yi=new Map(ys.map((v,i)=>[v,i]));
  const z=new Array(n),seen=new Uint8Array(n);
  for(const [xv,yv,zv] of pts){
   const k=yi.get(yv)*nx+xi.get(xv);
   check(!seen[k],'「'+name+'」发现重复的网格坐标 ('+xv+', '+yv+')');
   seen[k]=1;z[k]=zv;
  }
  if(pts.length<n){
   let miss='';
   for(let j=0;j<ny&&!miss;j++)for(let i=0;i<nx;i++)if(!seen[j*nx+i]){miss='('+xs[i]+', '+ys[j]+')';break}
   throw Error('「'+name+'」不是完整规则网格（'+nx+' × '+ny+' 应有 '+n+' 点，当前 '+pts.length+' 点，缺少 '+(n-pts.length)+' 点，例如 '+miss+'）');
  }
  return makeSurface(xs,ys,z,name);
 }
 function parseSurfaces(text,name='导入曲面'){
  let raw=String(text||'').trim().replace(/^```[^\n]*\n/,'').replace(/\s*```$/,'').trim();
  check(raw,'请粘贴 XYZ 坐标、矩阵表或选择文件');
  if(raw.startsWith('{'))return restoreBook25D(JSON.parse(raw));
  const rawLines=raw.split(/\r\n?|\n/),lines=[];
  for(let i=0;i<rawLines.length;i++){const t=rawLines[i].trim();if(t)lines.push(t)}
  check(lines.length>=3,'数据行数过少，至少需要 2 × 2 网格');
  const headComma=lines[0].indexOf(',')>=0&&!/[，;；\t]/.test(lines[0]);
  const first=splitLineFast(lines[0],headComma).map(v=>v.trim().toLowerCase());
  const isMulti=first.length===4&&['series','surface','name','group'].includes(first[0])&&first.slice(1).join(',')==='x,y,z';
  if(isMulti){
   const groups=new Map();
   for(let r=1;r<lines.length;r++){
    const l=lines[r],cols=splitLineFast(l,headComma&&l.indexOf(',')>=0);
    check(cols.length===4,'第 '+(r+1)+' 行需要 4 列（series, x, y, z），当前为 '+cols.length+' 列');
    const sn=cols[0].trim();
    let arr=groups.get(sn);
    if(!arr){
     checkSurfName(sn);
     check(groups.size<MAX_SURFACES,'每个项目最多 '+MAX_SURFACES+' 张曲面');
     arr=[];groups.set(sn,arr);
    }
    arr.push([fastNum(cols[1],'第 '+(r+1)+' 行 X'),fastNum(cols[2],'第 '+(r+1)+' 行 Y'),fastNum(cols[3],'第 '+(r+1)+' 行 Z')]);
   }
   check(groups.size>=1,'未找到有效曲面数据行');
   const surfaces=[];
   let idx=0;
   for(const [sn,pts] of groups)surfaces.push(prepareSurface(buildGridPts(pts,sn),idx++));
   capacity25(surfaces);
   return {active:0,surfaces};
  }
  const s=parseSurface(raw,name);
  s.name=uniqueSurfName(s.name,[]);
  return {active:0,surfaces:[prepareSurface(s,0)]};
 }
 function appendBook25(base,extra){
  const out={active:base.active,surfaces:base.surfaces.slice()};
  const offset=out.surfaces.length,colors=pal();
  capacity25([...out.surfaces,...extra.surfaces]);
  for(const s of extra.surfaces){
   s.name=uniqueSurfName(s.name,out.surfaces);
   if(out.surfaces.some(v=>v.color===s.color))s.color=colors.find(c=>!out.surfaces.some(v=>v.color===c))||colors[out.surfaces.length%colors.length];
   if(s.cross?.targets)for(const t of s.cross.targets)t.i+=offset;
   if(out.surfaces[0]){s.xlabel=out.surfaces[0].xlabel;s.ylabel=out.surfaces[0].ylabel;s.zlabel=out.surfaces[0].zlabel;s.compare=out.surfaces[0].compare}
   out.surfaces.push(prepareSurface(s,out.surfaces.length));
  }
  out.active=offset+(extra.active||0);
  out.surfaces[out.active].visible=true;
  return out;
 }
 function followers25(book){
  if(!book)return [];
  const c=book.surfaces[book.active]?.cross;
  return c?.on?c.targets.filter(t=>book.surfaces[t.i]?.visible):[];
 }
 function axisBracket(arr,v){
  const n=arr.length,asc=arr[n-1]>arr[0];
  if(asc?(v<arr[0]||v>arr[n-1]):(v>arr[0]||v<arr[n-1]))return null;
  if(v===arr[0])return [0,0,0];
  if(v===arr[n-1])return [n-1,n-1,0];
  let lo=0,hi=n-1;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(asc?arr[mid]<=v:arr[mid]>=v)lo=mid;else hi=mid;
  }
  const den=arr[hi]-arr[lo];
  return [lo,hi,den?(v-arr[lo])/den:0];
 }
 // Always compute follower Z from the pre-edit book snapshot (no live-drag drift, no recursion).
 function propagate25(beforeBook,nextBook,bypass=false){
  const targets=followers25(nextBook);
  if(!targets.length)return;
  const srcOld=beforeBook.surfaces[beforeBook.active],srcNew=nextBook.surfaces[nextBook.active];
  if(!srcOld||!srcNew||srcOld.z===srcNew.z||srcOld.z.length!==srcNew.z.length)return;
  const snx=srcOld.x.length,sny=srcOld.y.length,method=srcNew.cross.match;
  const delta=new Float64Array(srcOld.z.length);
  let srcChanged=0;
  for(let i=0;i<delta.length;i++){
   const d=srcNew.z[i]-srcOld.z[i];
   if(d!==0){delta[i]=d;srcChanged++}
  }
  if(!srcChanged)return;
  const xMap=method==='exact'?new Map(srcOld.x.map((v,i)=>[v,i])):null;
  const yMap=method==='exact'?new Map(srcOld.y.map((v,j)=>[v,j])):null;
  const snapper=(!bypass&&srcNew.snap.on)?makeSnapper(srcNew.snap.step):null;
  for(const {i,pct} of targets){
   const fOld=beforeBook.surfaces[i],fNew=nextBook.surfaces[i];
   if(!fOld||!fNew)continue;
   const fnx=fOld.x.length,fny=fOld.y.length,scale=pct/100;
   const sameGrid=fnx===snx&&fny===sny&&sameArr(srcOld.x,fOld.x)&&sameArr(srcOld.y,fOld.y);
   let out=null;
   if(method==='index'||(method==='exact'&&sameGrid)){
    const mx=Math.min(fnx,snx),my=Math.min(fny,sny);
    if(sameGrid){
     for(let k=0;k<delta.length;k++){
      const d0=delta[k];if(!d0||fOld.locked[k])continue;
      let nv=fastRound(fOld.z[k]+d0*scale);
      check(valid(nv),'「'+fNew.name+'」联动后超出数值范围，本次调整已取消');
      if(snapper)nv=snapper(nv);
      if(nv!==fOld.z[k]){if(!out)out=fOld.z.slice();out[k]=nv}
     }
    }else{
     for(let tj=0;tj<my;tj++){
      const fb=tj*fnx,sb=tj*snx;
      for(let ti=0;ti<mx;ti++){
       const d0=delta[sb+ti],k=fb+ti;if(!d0||fOld.locked[k])continue;
       let nv=fastRound(fOld.z[k]+d0*scale);
       check(valid(nv),'「'+fNew.name+'」联动后超出数值范围，本次调整已取消');
       if(snapper)nv=snapper(nv);
       if(nv!==fOld.z[k]){if(!out)out=fOld.z.slice();out[k]=nv}
      }
     }
    }
   }else if(method==='exact'){
    const xIdx=new Int32Array(fnx),yIdx=new Int32Array(fny);
    for(let ti=0;ti<fnx;ti++){const s=xMap.get(fOld.x[ti]);xIdx[ti]=s===undefined?-1:s}
    for(let tj=0;tj<fny;tj++){const s=yMap.get(fOld.y[tj]);yIdx[tj]=s===undefined?-1:s}
    for(let tj=0;tj<fny;tj++){
     const sj=yIdx[tj];if(sj<0)continue;
     const fb=tj*fnx,sb=sj*snx;
     for(let ti=0;ti<fnx;ti++){
      const si=xIdx[ti];if(si<0)continue;
      const d0=delta[sb+si],k=fb+ti;if(!d0||fOld.locked[k])continue;
      let nv=fastRound(fOld.z[k]+d0*scale);
      check(valid(nv),'「'+fNew.name+'」联动后超出数值范围，本次调整已取消');
      if(snapper)nv=snapper(nv);
      if(nv!==fOld.z[k]){if(!out)out=fOld.z.slice();out[k]=nv}
     }
    }
   }else{
    const xBr=fOld.x.map(v=>axisBracket(srcOld.x,v));
    const yBr=fOld.y.map(v=>axisBracket(srcOld.y,v));
    for(let tj=0;tj<fny;tj++){
     const by=yBr[tj];if(!by)continue;
     const [j0,j1,ty]=by,wy0=1-ty,sb0=j0*snx,sb1=j1*snx,fb=tj*fnx;
     for(let ti=0;ti<fnx;ti++){
      const bx=xBr[ti],k=fb+ti;if(!bx||fOld.locked[k])continue;
      const [i0,i1,tx]=bx,wx0=1-tx;
      const d0=(delta[sb0+i0]*wx0+delta[sb0+i1]*tx)*wy0+(delta[sb1+i0]*wx0+delta[sb1+i1]*tx)*ty;
      if(!d0)continue;
      let nv=fastRound(fOld.z[k]+d0*scale);
      check(valid(nv),'「'+fNew.name+'」联动后超出数值范围，本次调整已取消');
      if(snapper)nv=snapper(nv);
      if(nv!==fOld.z[k]){if(!out)out=fOld.z.slice();out[k]=nv}
     }
    }
   }
   fNew.z=out||fOld.z;
  }
 }
 function zStats(s){
  const cached=zStatCache.get(s.z);
  if(cached&&cached.orig===s.orig&&cached.compare===s.compare)return cached.res;
  let zmin=Infinity,zmax=-Infinity,omin=Infinity,omax=-Infinity,dmax=0,changed=0;
  const z=s.z,o=s.orig,same=z===o;
  for(let i=0;i<z.length;i++){
   const v=z[i];
   if(v<zmin)zmin=v;if(v>zmax)zmax=v;
   if(!same){
    const ov=o[i];
    if(ov<omin)omin=ov;if(ov>omax)omax=ov;
    const d=v>ov?v-ov:ov-v;
    if(d>0){changed++;if(d>dmax)dmax=d}
   }
  }
  if(!same&&s.compare){if(omin<zmin)zmin=omin;if(omax>zmax)zmax=omax}
  const res={zmin,zmax,dmax,changed};
  zStatCache.set(z,{orig:o,compare:s.compare,res});
  return res;
 }
 function visibleSurfaces25(book,mode='stack'){
  if(!book||!book.surfaces.length)return [];
  const act=book.surfaces[book.active];
  if(mode==='solo')return act?[act]:[];
  const out=book.surfaces.filter(v=>v.visible);
  return out.length?out:(act?[act]:[]);
 }
 function bookZStats(book,mode='stack'){
  if(!book||!book.surfaces.length)return {zmin:0,zmax:1,dmax:0,changed:0};
  const vis=visibleSurfaces25(book,mode);
  let zmin=Infinity,zmax=-Infinity,dmax=0,changed=0;
  for(const s of vis){
   const st=zStats(s);
   if(st.zmin<zmin)zmin=st.zmin;if(st.zmax>zmax)zmax=st.zmax;
   if(st.dmax>dmax)dmax=st.dmax;changed+=st.changed;
  }
  if(!Number.isFinite(zmin))return zStats(book.surfaces[book.active]);
  return {zmin,zmax,dmax,changed};
 }
 function spreadGap25(book,pct=40){
  const st=bookZStats(book,'stack');
  const span=st.zmax-st.zmin||Math.abs(st.zmin)*.3||2;
  return fastRound(span*clamp(pct,0,500)/100);
 }
 // Display-only vertical Z offset relative to active surface (active is always anchored at 0).
 function surfViewOffset(sf,vis,active,gap,mode='stack'){
  if(mode!=='spread'||vis.length<=1||sf===active)return 0;
  const raw=(s,idx)=>(s.viewOffset!==null&&Number.isFinite(s.viewOffset))?s.viewOffset:idx*gap;
  const vi=vis.indexOf(sf),ai=vis.indexOf(active);
  if(vi<0||ai<0)return 0;
  return fastRound(raw(sf,vi)-raw(active,ai));
 }
 function displayZStats(book,mode='stack',pct=40){
  if(mode!=='spread'||!book||book.surfaces.length<=1)return bookZStats(book,mode);
  const vis=visibleSurfaces25(book,mode),act=book.surfaces[book.active];
  if(vis.length<=1)return bookZStats(book,mode);
  const gap=spreadGap25(book,pct);
  let zmin=Infinity,zmax=-Infinity,dmax=0,changed=0;
  for(const sf of vis){
   const st=zStats(sf),off=surfViewOffset(sf,vis,act,gap,mode);
   if(st.zmin+off<zmin)zmin=st.zmin+off;
   if(st.zmax+off>zmax)zmax=st.zmax+off;
   if(st.dmax>dmax)dmax=st.dmax;changed+=st.changed;
  }
  return Number.isFinite(zmin)?{zmin,zmax,dmax,changed}:bookZStats(book,mode);
 }
 function shapeMetric(shape,ux,uy){
  const ax=Math.abs(ux),ay=Math.abs(uy);
  if(shape==='rect')return Math.max(ax,ay);
  if(shape==='squircle')return Math.pow(ax*ax*ax*ax+ay*ay*ay*ay,.25);
  if(shape==='diamond')return ax+ay;
  if(shape==='hex')return Math.max(ay,ax+ay*.5);
  if(shape==='triangle')return Math.max(-uy,.8660254037844386*ax+.5*uy)/.5;
  if(shape==='cross')return Math.min(Math.max(ax,ay/.36),Math.max(ay,ax/.36));
  return Math.hypot(ax,ay);
 }
 function shapeBound(shape,a,b,cu,su){
  if((a<=0&&Math.abs(cu)>1e-9)||(b<=0&&Math.abs(su)>1e-9))return 0;
  const m=shapeMetric(shape,a>0?cu/a:0,b>0?su/b:0);
  return m>0?1/m:0;
 }
 function shapeContour(shape,rx,ry){
  if(rx<.25&&ry<.25)return [];
  if(shape==='rect')return [[-rx,-ry],[rx,-ry],[rx,ry],[-rx,ry]];
  if(shape==='diamond')return [[0,ry],[rx,0],[0,-ry],[-rx,0]];
  if(shape==='hex'){
   return [[rx,0],[rx*.5,ry],[-rx*.5,ry],[-rx,0],[-rx*.5,-ry],[rx*.5,-ry]];
  }
  if(shape==='triangle'){
   const s=.8660254037844386;
   return [[0,ry],[s*rx,-.5*ry],[-s*rx,-.5*ry]];
  }
  if(shape==='cross'){
   const c=.36,wx=rx*c,wy=ry*c;
   return [[-wx,ry],[wx,ry],[wx,wy],[rx,wy],[rx,-wy],[wx,-wy],[wx,-ry],[-wx,-ry],[-wx,-wy],[-rx,-wy],[-rx,wy],[-wx,wy]];
  }
  const n=96,pts=[];
  for(let k=0;k<n;k++){
   const th=(k/n)*Math.PI*2,cu=Math.cos(th),su=Math.sin(th);
   const m=shapeMetric(shape,cu,su);
   pts.push([(cu/m)*rx,(su/m)*ry]);
  }
  return pts;
 }
 function computeWeights(s,axis=null){
  const nx=s.x.length,ny=s.y.length,w=new Float64Array(nx*ny);
  const cx=s.ix,cy=s.iy,ck=cy*nx+cx;
  if(s.mode!=='box'&&s.mode!=='all'&&s.locked[ck])return w;
  if(s.mode==='single'){w[ck]=1;return w}
  const sliceOnly=s.scope==='slice'&&(axis==='x'||axis==='y');
  const ixIn=s.innerX,iyIn=s.linkXY?s.innerX:s.innerY;
  const oxIn=s.outerX,oyIn=s.linkXY?s.outerX:s.outerY;
  const rx=s.rx,ry=s.linkXY?s.rx:s.ry;
  const str=s.strength/100;
  const fn=falloffs[s.mode==='linear'?'linear':s.curve][1];
  const ang=-(s.angle||0)*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang);
  const sh=s.shape||'ellipse';
  let j0=0,j1=ny-1,i0=0,i1=nx-1;
  if(s.mode==='box'){
   const bf=str>0?s.boxFade:0;
   i0=Math.max(0,s.x0-bf);i1=Math.min(nx-1,s.x1+bf);
   j0=Math.max(0,s.y0-bf);j1=Math.min(ny-1,s.y1+bf);
  }else if(s.mode!=='all'){
   const mx=s.mode==='follow'?ixIn+(str>0&&oxIn>0?oxIn+1:0):rx+1;
   const my=s.mode==='follow'?iyIn+(str>0&&oyIn>0?oyIn+1:0):ry+1;
   const br=Math.ceil(Math.hypot(mx,my))+2;
   i0=Math.max(0,cx-br);i1=Math.min(nx-1,cx+br);
   j0=Math.max(0,cy-br);j1=Math.min(ny-1,cy+br);
  }
  if(sliceOnly&&axis==='x'){j0=cy;j1=cy}
  if(sliceOnly&&axis==='y'){i0=cx;i1=cx}
  for(let j=j0;j<=j1;j++){
   const rowOff=j*nx;
   for(let i=i0;i<=i1;i++){
    const k=rowOff+i;
    if(s.locked[k])continue;
    if(s.mode==='all'){w[k]=1;continue}
    if(s.mode==='box'){
     if(i>=s.x0&&i<=s.x1&&j>=s.y0&&j<=s.y1){w[k]=1;continue}
     if(s.boxFade>0&&str>0){
      const ex=Math.max(0,s.x0-i,i-s.x1),ey=Math.max(0,s.y0-j,j-s.y1);
      const t=(sh==='rect'?Math.max(ex,ey):Math.hypot(ex,ey))/(s.boxFade+1);
      if(t<1)w[k]=str*fn(t);
     }
     continue;
    }
    const dx=i-cx,dy=j-cy;
    const lx=dx*ca-dy*sa,ly=dx*sa+dy*ca;
    if(sh==='ring'){
     if(s.mode==='follow'){
      const axIn=ixIn,ayIn=iyIn,axOut=ixIn+oxIn,ayOut=iyIn+oyIn;
      const r=Math.hypot(lx,ly);
      if(r===0){if(axIn===0&&ayIn===0&&axOut===0&&ayOut===0)w[k]=1;continue}
      const cu=lx/r,su=ly/r;
      const rIn=shapeBound('ellipse',axIn,ayIn,cu,su);
      const rOut=shapeBound('ellipse',axOut,ayOut,cu,su);
      if(rOut<=rIn+1e-9){if(Math.abs(r-rIn)<=.55)w[k]=1;continue}
      if(r>=rIn-1e-9&&r<=rOut+1e-9){
       const mid=(rIn+rOut)*.5,half=(rOut-rIn)*.5;
       const t=clamp(Math.abs(r-mid)/half,0,1);
       w[k]=str*fn(t);
      }
     }else if(str>0){
      const rn=Math.hypot(lx/(rx+.5),ly/(ry+.5));
      if(rn>=.35&&rn<=1){
       const t=clamp(Math.abs(rn-.675)/.325,0,1);
       w[k]=str*fn(t);
      }
     }
     continue;
    }
    const r=Math.hypot(lx,ly);
    if(r===0){w[k]=1;continue}
    if(s.mode==='follow'){
     const cu=lx/r,su=ly/r;
     const rIn=shapeBound(sh,ixIn,iyIn,cu,su);
     if(r<=rIn+1e-12){w[k]=1;continue}
     if(str>0&&(oxIn>0||oyIn>0)){
      const rOut=shapeBound(sh,ixIn+oxIn+(oxIn>0?1:0),iyIn+oyIn+(oyIn>0?1:0),cu,su);
      if(rOut>rIn+1e-12&&r<rOut-1e-12)w[k]=str*fn((r-rIn)/(rOut-rIn));
     }
    }else if(str>0){
     const t=shapeMetric(sh,lx/(rx+1),ly/(ry+1));
     if(t<1)w[k]=str*fn(t);
    }
   }
  }
  return w;
 }
 function cachedWeights(s,axis=null){
  const key=[s.x.length,s.y.length,s.ix,s.iy,s.mode,s.scope,s.linkXY,s.shape,s.angle,s.innerX,s.innerY,s.outerX,s.outerY,s.rx,s.ry,s.x0,s.x1,s.y0,s.y1,s.boxFade,s.curve,s.strength,axis||''].join('|');
  if(wCache&&wCache.key===key&&wCache.locked===s.locked)return wCache.w;
  const w=computeWeights(s,axis);
  wCache={key,locked:s.locked,w};
  return w;
 }
 function smoothMask25(s,w,axis=null){
  const nx=s.x.length,ny=s.y.length,mask=new Uint8Array(nx*ny);
  const sc=s.smooth.scope;
  for(let j=0;j<ny;j++){
   for(let i=0;i<nx;i++){
    const k=j*nx+i;
    if(s.locked[k])continue;
    if(s.smooth.keepCenter&&i===s.ix&&j===s.iy)continue;
    if(s.smooth.keepEdge&&(i===0||i===nx-1||j===0||j===ny-1))continue;
    if(sc==='affected'&&!(w[k]>0))continue;
    if(sc==='slice'&&!(j===s.iy||i===s.ix))continue;
    if(axis&&s.scope==='slice'&&sc==='affected'&&((axis==='x'&&j!==s.iy)||(axis==='y'&&i!==s.ix)))continue;
    mask[k]=1;
   }
  }
  return mask;
 }
 function laplacianPass(src,s,mask,amt){
  const nx=s.x.length,ny=s.y.length,out=src.slice();
  for(let j=0;j<ny;j++){
   for(let i=0;i<nx;i++){
    const k=j*nx+i;if(!mask[k])continue;
    let sum=0,cnt=0;
    if(i>0&&i<nx-1){
     const t=(s.x[i]-s.x[i-1])/(s.x[i+1]-s.x[i-1]);
     sum+=src[k-1]+(src[k+1]-src[k-1])*t;cnt++;
    }
    if(j>0&&j<ny-1){
     const t=(s.y[j]-s.y[j-1])/(s.y[j+1]-s.y[j-1]);
     sum+=src[k-nx]+(src[k+nx]-src[k-nx])*t;cnt++;
    }
    if(!cnt)continue;
    const target=sum/cnt;
    out[k]=fastRound(src[k]+(target-src[k])*amt);
   }
  }
  return out;
 }
 function smoothZ(z,s,w,axis=null){
  const pow=s.smooth.power;
  if(!pow)return z.slice();
  const nx=s.x.length,ny=s.y.length,mask=smoothMask25(s,w,axis);
  const method=s.smooth.method||'laplacian';
  if(method==='laplacian'){
   let cur=z.slice();
   for(let rem=pow;rem>0;rem-=50)cur=laplacianPass(cur,s,mask,Math.min(50,rem)/100);
   return cur;
  }
  if(method==='round'){
   const str=pow/100;
   let cur=z.slice();
   for(let p=0;p<3;p++)cur=laplacianPass(cur,s,mask,.45*str);
   if(s.smooth.keepCenter&&!s.locked[s.iy*nx+s.ix]){
    const cx=s.ix,cy=s.iy,ck=cy*nx+cx,zc=z[ck];
    let hi=0,lo=0;
    for(const [di,dj] of [[-1,0],[1,0],[0,-1],[0,1]]){
     const ni=cx+di,nj=cy+dj;if(ni<0||ni>=nx||nj<0||nj>=ny)continue;
     const d=zc-z[nj*nx+ni];if(d>0)hi++;else if(d<0)lo++;
    }
    const sign=hi&&!lo?1:lo&&!hi?-1:0;
    if(sign){
     // Gently lift/drop immediate editable shoulders toward pinned peak so no needle tip forms.
     const blend=str*(2-str)*.55;
     for(const [di,dj] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
      const ni=cx+di,nj=cy+dj;if(ni<0||ni>=nx||nj<0||nj>=ny)continue;
      const nk=nj*nx+ni;if(!mask[nk])continue;
      const oi=cx+di*2,oj=cy+dj*2;
      const hasOut=oi>=0&&oi<nx&&oj>=0&&oj<ny;
      const zo=hasOut?cur[oj*nx+oi]:cur[nk];
      const diag=di&&dj?.72:.86;
      const target=zo+(zc-zo)*diag;
      if(sign*(target-cur[nk])>0)cur[nk]=round(cur[nk]+(target-cur[nk])*blend);
     }
    }
   }
   return cur;
  }
  if(method==='gaussian'){
   let cur=z.slice();
   const kw=[1,2,1,2,4,2,1,2,1];
   for(let rem=pow;rem>0;rem-=50){
    const amt=Math.min(50,rem)/100,src=cur.slice();
    for(let j=0;j<ny;j++){
     for(let i=0;i<nx;i++){
      const k=j*nx+i;if(!mask[k])continue;
      let sum=0,ws=0;
      for(let dj=-1;dj<=1;dj++){
       const nj=j+dj;if(nj<0||nj>=ny)continue;
       for(let di=-1;di<=1;di++){
        const ni=i+di;if(ni<0||ni>=nx)continue;
        const wk=kw[(dj+1)*3+di+1];
        sum+=src[nj*nx+ni]*wk;ws+=wk;
       }
      }
      if(ws>0)cur[k]=fastRound(src[k]+(sum/ws-src[k])*amt);
     }
    }
   }
   return cur;
  }
  if(method==='bilateral'){
   let zmin=Infinity,zmax=-Infinity;
   for(let i=0;i<z.length;i++){if(z[i]<zmin)zmin=z[i];if(z[i]>zmax)zmax=z[i]}
   const sigmaR=Math.max((zmax-zmin)*.12,1e-9),inv2R=1/(2*sigmaR*sigmaR);
   let cur=z.slice();
   const kw=[.5,1,.5,1,2,1,.5,1,.5];
   for(let rem=pow;rem>0;rem-=50){
    const amt=Math.min(50,rem)/100,src=cur.slice();
    for(let j=0;j<ny;j++){
     for(let i=0;i<nx;i++){
      const k=j*nx+i;if(!mask[k])continue;
      const zc=src[k];let sum=0,ws=0;
      for(let dj=-1;dj<=1;dj++){
       const nj=j+dj;if(nj<0||nj>=ny)continue;
       for(let di=-1;di<=1;di++){
        const ni=i+di;if(ni<0||ni>=nx)continue;
        const zn=src[nj*nx+ni],dz=zn-zc;
        const wk=kw[(dj+1)*3+di+1]*Math.exp(-dz*dz*inv2R);
        sum+=zn*wk;ws+=wk;
       }
      }
      if(ws>0)cur[k]=fastRound(zc+(sum/ws-zc)*amt);
     }
    }
   }
   return cur;
  }
  if(method==='median'){
   const amt=pow/100,out=z.slice(),buf=new Float64Array(9);
   for(let j=0;j<ny;j++){
    const jMin=j>0?j-1:0,jMax=j<ny-1?j+1:ny-1;
    for(let i=0;i<nx;i++){
     const k=j*nx+i;if(!mask[k])continue;
     const iMin=i>0?i-1:0,iMax=i<nx-1?i+1:nx-1;
     let m=0;
     for(let nj=jMin;nj<=jMax;nj++){
      const ro=nj*nx;
      for(let ni=iMin;ni<=iMax;ni++){
       const v=z[ro+ni];let p=m++;
       while(p>0&&buf[p-1]>v){buf[p]=buf[p-1];p--}
       buf[p]=v;
      }
     }
     const mid=m>>1,med=(m&1)?buf[mid]:(buf[mid-1]+buf[mid])*.5;
     out[k]=fastRound(z[k]+(med-z[k])*amt);
    }
   }
   return out;
  }
  if(method==='despike'){
   const amt=pow/100,out=z.slice();
   for(let j=1;j<ny-1;j++){
    for(let i=1;i<nx-1;i++){
     const k=j*nx+i;if(!mask[k])continue;
     const zc=z[k],zl=z[k-1],zr=z[k+1],zd=z[k-nx],zu=z[k+nx];
     const isPeak=zc>zl&&zc>zr&&zc>zd&&zc>zu,isPit=zc<zl&&zc<zr&&zc<zd&&zc<zu;
     if(!isPeak&&!isPit)continue;
     const nMin=Math.min(zl,zr,zd,zu),nMax=Math.max(zl,zr,zd,zu);
     const avg=(zl+zr+zd+zu)*.25,jump=Math.abs(zc-avg);
     let outer=nMax-nMin;
     if(i>1)outer=Math.max(outer,Math.abs(zl-z[k-2]));
     if(i<nx-2)outer=Math.max(outer,Math.abs(zr-z[k+2]));
     if(j>1)outer=Math.max(outer,Math.abs(zd-z[k-2*nx]));
     if(j<ny-2)outer=Math.max(outer,Math.abs(zu-z[k+2*nx]));
     if(jump<=1.6*outer)continue;
     out[k]=fastRound(zc+(avg-zc)*amt);
    }
   }
   return out;
  }
  return z.slice();
 }
 // --- 2D Orthogonal Legendre Polynomials (orders 1..6) for fast whole-surface fitting & wheel deformation ---
 function normAxis25(arr){
  const n=arr.length,out=new Float64Array(n);
  const lo=Math.min(arr[0],arr[n-1]),hi=Math.max(arr[0],arr[n-1]),span=hi-lo;
  if(!span)return out;
  const inv=2/span;
  for(let i=0;i<n;i++)out[i]=(arr[i]-lo)*inv-1;
  return out;
 }
 function legendreTable(u,maxDeg){
  const n=u.length,tbl=[];
  const p0=new Float64Array(n);p0.fill(1);tbl.push(p0);
  if(maxDeg>=1)tbl.push(u.slice());
  for(let k=2;k<=maxDeg;k++){
   const pk=new Float64Array(n),a=tbl[k-1],b=tbl[k-2],c1=(2*k-1)/k,c2=(k-1)/k;
   for(let i=0;i<n;i++)pk[i]=c1*u[i]*a[i]-c2*b[i];
   tbl.push(pk);
  }
  return tbl;
 }
 function polyBasisGrid25(s,order,shape){
  const d=clamp(Math.round(order)||1,1,6),nx=s.x.length,ny=s.y.length,out=new Float64Array(nx*ny);
  const u=normAxis25(s.x),v=normAxis25(s.y);
  if(shape==='radial'){
   for(let j=0;j<ny;j++){
    const v2=v[j]*v[j],ro=j*nx;
    for(let i=0;i<nx;i++){
     const r2=(u[i]*u[i]+v2)*.5;
     let val;
     if(d===1)val=2*Math.sqrt(r2)-1;
     else if(d===2)val=2*r2-1;
     else if(d===3){const r=Math.sqrt(r2);val=4*r*r2-3*r}
     else if(d===4)val=6*r2*r2-6*r2+1;
     else if(d===5){const r=Math.sqrt(r2);val=16*r*r2*r2-20*r*r2+5*r}
     else val=20*r2*r2*r2-30*r2*r2+12*r2-1;
     out[ro+i]=val;
    }
   }
   return out;
  }
  const Pu=legendreTable(u,d),Pv=legendreTable(v,d);
  if(shape==='x'){
   const px=Pu[d];
   for(let j=0;j<ny;j++)out.set(px,j*nx);
  }else if(shape==='y'){
   const py=Pv[d];
   for(let j=0;j<ny;j++)out.fill(py[j],j*nx,j*nx+nx);
  }else if(shape==='both'||shape==='saddle'){
   const px=Pu[d],py=Pv[d],sgn=shape==='both'?.5:-.5;
   for(let j=0;j<ny;j++){
    const vy=py[j]*sgn,ro=j*nx;
    for(let i=0;i<nx;i++)out[ro+i]=px[i]*.5+vy;
   }
  }else{
   // twist / cross mode
   if(d===1){
    for(let j=0;j<ny;j++){
     const vy=v[j]*.5,ro=j*nx;
     for(let i=0;i<nx;i++)out[ro+i]=u[i]*.5+vy;
    }
   }else{
    const p=Math.ceil(d/2),q=d-p,px=Pu[p],py=Pv[q];
    for(let j=0;j<ny;j++){
     const vy=py[j],ro=j*nx;
     for(let i=0;i<nx;i++)out[ro+i]=px[i]*vy;
    }
   }
  }
  return out;
 }
 function solveLinear(A,b,m){
  const M=new Float64Array(A),rhs=new Float64Array(b);
  let maxDiag=0;
  for(let i=0;i<m;i++){const d=Math.abs(M[i*m+i]);if(d>maxDiag)maxDiag=d}
  const ridge=maxDiag*1e-12+1e-24;
  for(let i=0;i<m;i++)M[i*m+i]+=ridge;
  for(let col=0;col<m;col++){
   let piv=col,best=Math.abs(M[col*m+col]);
   for(let r=col+1;r<m;r++){const v=Math.abs(M[r*m+col]);if(v>best){best=v;piv=r}}
   if(best<1e-20)continue;
   if(piv!==col){
    for(let c=col;c<m;c++){const tmp=M[col*m+c];M[col*m+c]=M[piv*m+c];M[piv*m+c]=tmp}
    const tr=rhs[col];rhs[col]=rhs[piv];rhs[piv]=tr;
   }
   const diag=M[col*m+col];
   for(let r=col+1;r<m;r++){
    const f=M[r*m+col]/diag;
    if(!f)continue;
    for(let c=col+1;c<m;c++)M[r*m+c]-=f*M[col*m+c];
    rhs[r]-=f*rhs[col];
   }
  }
  const x=new Float64Array(m);
  for(let r=m-1;r>=0;r--){
   let sum=rhs[r];
   for(let c=r+1;c<m;c++)sum-=M[r*m+c]*x[c];
   const d=M[r*m+r];
   x[r]=Math.abs(d)>1e-20?sum/d:0;
  }
  return x;
 }
 function polyFit25(s,order){
  const d=clamp(Math.round(order)||1,1,6),nx=s.x.length,ny=s.y.length,n=nx*ny,z=s.z,lk=s.locked;
  let lockedCnt=0;for(let i=0;i<n;i++)if(lk[i])lockedCnt++;
  const unlocked=n-lockedCnt;
  if(!unlocked)return {fit:Float64Array.from(z),rmse:0,r2:1,mean:0,fitMean:0,coeffs:new Float64Array(0),terms:[],unlocked:0,order:d};
  const maxP=Math.min(d,nx-1),maxQ=Math.min(d,ny-1);
  const terms=[];
  for(let deg=0;deg<=d;deg++){
   for(let p=Math.min(deg,maxP);p>=0;p--){
    const q=deg-p;if(q<=maxQ)terms.push([p,q]);
   }
  }
  const m=terms.length,u=normAxis25(s.x),v=normAxis25(s.y);
  const Pu=legendreTable(u,maxP),Pv=legendreTable(v,maxQ);
  const G=new Float64Array(m*m),rhs=new Float64Array(m);
  if(lockedCnt<=n*.25){
   // Separable Kronecker product O(n * (maxP+1)) + downdate for locked nodes
   const Dp=maxP+1,Dq=maxQ+1;
   const Ax=new Float64Array(Dp*Dp),By=new Float64Array(Dq*Dq);
   for(let p1=0;p1<Dp;p1++)for(let p2=p1;p2<Dp;p2++){
    let sum=0;const a=Pu[p1],b=Pu[p2];for(let i=0;i<nx;i++)sum+=a[i]*b[i];
    Ax[p1*Dp+p2]=Ax[p2*Dp+p1]=sum;
   }
   for(let q1=0;q1<Dq;q1++)for(let q2=q1;q2<Dq;q2++){
    let sum=0;const a=Pv[q1],b=Pv[q2];for(let j=0;j<ny;j++)sum+=a[j]*b[j];
    By[q1*Dq+q2]=By[q2*Dq+q1]=sum;
   }
   for(let a=0;a<m;a++){
    const [p1,q1]=terms[a];
    for(let b=a;b<m;b++){
     const [p2,q2]=terms[b];
     const val=Ax[p1*Dp+p2]*By[q1*Dq+q2];
     G[a*m+b]=G[b*m+a]=val;
    }
   }
   const rowP=new Float64Array(Dp);
   for(let j=0;j<ny;j++){
    const ro=j*nx;
    for(let p=0;p<Dp;p++){
     let sum=0;const px=Pu[p];
     for(let i=0;i<nx;i++)sum+=z[ro+i]*px[i];
     rowP[p]=sum;
    }
    for(let a=0;a<m;a++)rhs[a]+=rowP[terms[a][0]]*Pv[terms[a][1]][j];
   }
   if(lockedCnt){
    const phi=new Float64Array(m);
    for(let j=0;j<ny;j++){
     const ro=j*nx;
     for(let i=0;i<nx;i++){
      const k=ro+i;if(!lk[k])continue;
      const zk=z[k];
      for(let a=0;a<m;a++)phi[a]=Pu[terms[a][0]][i]*Pv[terms[a][1]][j];
      for(let a=0;a<m;a++){
       const pa=phi[a];rhs[a]-=zk*pa;
       for(let b=a;b<m;b++)G[a*m+b]-=pa*phi[b];
      }
     }
    }
    for(let a=0;a<m;a++)for(let b=a+1;b<m;b++)G[b*m+a]=G[a*m+b];
   }
  }else{
   const phi=new Float64Array(m);
   for(let j=0;j<ny;j++){
    const ro=j*nx;
    for(let i=0;i<nx;i++){
     const k=ro+i;if(lk[k])continue;
     const zk=z[k];
     for(let a=0;a<m;a++)phi[a]=Pu[terms[a][0]][i]*Pv[terms[a][1]][j];
     for(let a=0;a<m;a++){
      const pa=phi[a];rhs[a]+=zk*pa;
      for(let b=a;b<m;b++)G[a*m+b]+=pa*phi[b];
     }
    }
   }
   for(let a=0;a<m;a++)for(let b=a+1;b<m;b++)G[b*m+a]=G[a*m+b];
  }
  const coeffs=solveLinear(G,rhs,m);
  // Separable evaluation O(n * (maxQ+1))
  const Dq=maxQ+1,Ex=[];
  for(let q=0;q<Dq;q++)Ex.push(new Float64Array(nx));
  for(let a=0;a<m;a++){
   const c=coeffs[a];if(!c)continue;
   const [p,q]=terms[a],px=Pu[p],eq=Ex[q];
   for(let i=0;i<nx;i++)eq[i]+=c*px[i];
  }
  const fit=new Float64Array(n);
  let sumZ=0,sumF=0;
  for(let j=0;j<ny;j++){
   const ro=j*nx;
   for(let q=0;q<Dq;q++){
    const vy=Pv[q][j];if(!vy)continue;
    const eq=Ex[q];
    for(let i=0;i<nx;i++)fit[ro+i]+=eq[i]*vy;
   }
  }
  for(let i=0;i<n;i++)if(!lk[i]){sumZ+=z[i];sumF+=fit[i]}
  const mean=sumZ/unlocked,fitMean=sumF/unlocked;
  let ssRes=0,ssTot=0;
  for(let i=0;i<n;i++)if(!lk[i]){const r=z[i]-fit[i],t=z[i]-mean;ssRes+=r*r;ssTot+=t*t}
  const rmse=Math.sqrt(ssRes/unlocked),r2=ssTot>1e-24?1-ssRes/ssTot:(ssRes<1e-24?1:0);
  return {fit,rmse,r2,mean,fitMean,coeffs,terms,unlocked,order:d};
 }
 function applyPolyShape25(s,order,shape,amp){
  const n=s.z.length,out=s.z.slice(),lk=s.locked;
  if(!amp)return out;
  const basis=polyBasisGrid25(s,order,shape);
  for(let i=0;i<n;i++)if(!lk[i])out[i]=fastRound(out[i]+amp*basis[i]);
  return out;
 }
 function applyPolyFitOp25(s,fitRes,kind,strengthPct,keepMean=true){
  const n=s.z.length,out=s.z.slice(),lk=s.locked,fit=fitRes.fit,t=strengthPct/100;
  if(!t)return out;
  const shift=kind==='detrend'&&keepMean?fitRes.fitMean*t:0;
  for(let i=0;i<n;i++){
   if(lk[i])continue;
   const nv=kind==='detrend'?(out[i]-fit[i]*t+shift):(out[i]+(fit[i]-out[i])*t);
   out[i]=fastRound(nv);
  }
  return out;
 }
 function applyTilt25(s,dz0,dzX,dzY,anchor='center'){
  const nx=s.x.length,ny=s.y.length,out=s.z.slice(),lk=s.locked;
  const u=normAxis25(s.x),v=normAxis25(s.y);
  const u0=anchor==='node'?u[s.ix]:anchor==='origin'?-1:0;
  const v0=anchor==='node'?v[s.iy]:anchor==='origin'?-1:0;
  const sx=dzX*.5,sy=dzY*.5;
  for(let j=0;j<ny;j++){
   const dy=(v[j]-v0)*sy+dz0,ro=j*nx;
   for(let i=0;i<nx;i++){
    const k=ro+i;if(lk[k])continue;
    out[k]=fastRound(out[k]+dy+(u[i]-u0)*sx);
   }
  }
  return out;
 }
 function applyLevel25(s,mode){
  const n=s.z.length,out=s.z.slice(),lk=s.locked,z=s.z;
  let ref=0;
  if(mode==='node'){ref=z[s.iy*s.x.length+s.ix]}
  else if(mode==='min'){
   ref=Infinity;for(let i=0;i<n;i++)if(!lk[i]&&z[i]<ref)ref=z[i];
   if(!Number.isFinite(ref))return out;
  }else{
   let sum=0,cnt=0;for(let i=0;i<n;i++)if(!lk[i]){sum+=z[i];cnt++}
   if(!cnt)return out;ref=sum/cnt;
  }
  if(!ref)return out;
  for(let i=0;i<n;i++)if(!lk[i])out[i]=fastRound(out[i]-ref);
  return out;
 }
 function makeSnapper(step){
  const rule={step,origin:0,list:null,rule:'nearest'};
  const [ms,es]=String(step).split('e');
  const n=Math.max(0,(ms.split('.')[1]||'').length-Number(es||0));
  const m=n<=12?10**n:0,stepInt=m?Math.round(step*m):0;
  const maxSafe=m?Number.MAX_SAFE_INTEGER/(2*Math.max(1,stepInt)):0;
  return v=>{
   const pos=v/step,nearest=Math.round(pos);
   check(Number.isSafeInteger(nearest),'网格步长过小，无法准确区分相邻网格，请增大步长');
   if(m&&Math.abs(nearest)<maxSafe){
    const eps=Math.min(1e-7,Number.EPSILON*4*Math.max(1,Math.abs(pos)));
    const k=Math.abs(pos-nearest)<=eps?nearest:(pos<0?-Math.floor(-pos+.5+eps):Math.floor(pos+.5+eps));
    const r=(stepInt*k)/m;
    return r===0?0:r;
   }
   return alignValue(v,rule);
  };
 }
 function snapZVal(v,s,bypass){
  if(bypass||!s.snap.on)return v;
  return alignValue(v,{step:s.snap.step,origin:0,list:null,rule:'nearest'});
 }
 function applySnapZ(z,base,s,bypass){
  if(bypass||!s.snap.on)return z;
  const snap=makeSnapper(s.snap.step);
  let out=null;
  for(let i=0;i<z.length;i++){
   if(!s.locked[i]&&z[i]!==base[i]){
    const nv=snap(z[i]);
    if(nv!==z[i]){if(!out)out=z.slice();out[i]=nv}
   }
  }
  return out||z;
 }
 function snapAllZ(s){
  if(!s.snap.on)return 0;
  const snap=makeSnapper(s.snap.step),z=s.z;
  let out=null,changed=0;
  for(let i=0;i<z.length;i++){
   if(s.locked[i])continue;
   const nv=snap(z[i]);
   if(nv!==z[i]){if(!out)out=z.slice();out[i]=nv;changed++}
  }
  if(out)s.z=out;
  return changed;
 }
 function sameArr(a,b){if(a===b)return true;if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
 function toXYZ(s,raw=false){
  const arr=raw?s.orig:s.z,nx=s.x.length,ny=s.y.length,rows=['x,y,z'];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)rows.push(s.x[i]+','+s.y[j]+','+arr[j*nx+i]);
  return rows.join('\r\n');
 }
 function toMatrix(s,raw=false){
  const arr=raw?s.orig:s.z,nx=s.x.length,ny=s.y.length,rows=['y\\x,'+s.x.join(',')];
  for(let j=0;j<ny;j++)rows.push(s.y[j]+','+arr.slice(j*nx,(j+1)*nx).join(','));
  return rows.join('\r\n');
 }
 function toSlice(s,axis){
  const nx=s.x.length,ny=s.y.length;
  if(axis==='x')return 'x,z\r\n'+s.x.map((xv,i)=>xv+','+s.z[s.iy*nx+i]).join('\r\n');
  return 'y,z\r\n'+s.y.map((yv,j)=>yv+','+s.z[j*nx+s.ix]).join('\r\n');
 }
 function allXYZ(book,raw=false){
  const rows=['series,x,y,z'];
  for(const s of book.surfaces){
   const arr=raw?s.orig:s.z,nx=s.x.length,ny=s.y.length;
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)rows.push(s.name+','+s.x[i]+','+s.y[j]+','+arr[j*nx+i]);
  }
  return rows.join('\r\n');
 }
 function packSurf(s,local){
  const o={...s};
  if(!local){delete o.viewOffset;return o}
  if(o.viewOffset===null||o.viewOffset===undefined)delete o.viewOffset;
  if(sameArr(s.z,s.orig))delete o.orig;
  let anyLock=false;for(let i=0;i<s.locked.length;i++)if(s.locked[i]){anyLock=true;break}
  if(!anyLock)delete o.locked;
  return o;
 }
 function toJSON(s,local=false,zLock=null){
  const obj={format:'LineWorkbench25D1',data:packSurf(s,local)};
  if(local&&zLock)obj.zLock=zLock;
  return JSON.stringify(obj);
 }
 function toBookJSON(book,local=false,zLock=null,viewMode=null){
  const data=book.surfaces.length===1?packSurf(book.surfaces[0],local):{active:book.active,surfaces:book.surfaces.map(sf=>packSurf(sf,local))};
  const obj={format:book.surfaces.length===1?'LineWorkbench25D1':'LineWorkbench25D2',data};
  if(local&&zLock)obj.zLock=zLock;
  if(local&&viewMode)obj.viewMode=viewMode;
  return JSON.stringify(obj);
 }
 return {
  KEY25,MAX_AXIS,MAX_CELLS,MAX_SURFACES,MAX_TOTAL_CELLS,GUIDE,SHAPES,SMOOTH_MODES,POLY_SHAPES,WHEEL_MODES,DEFAULTS,MAPS,
  pal,fastRound,cloneSurfMeta,snapBook25,sampleMap,rgbCss,checkAxis,checkSurfName,uniqueSurfName,prepareSurface,capacity25,
  makeSurface,linspace,demoSurface,restore25D,restoreBook25D,parseSurface,parseSurfaces,appendBook25,
  followers25,axisBracket,propagate25,visibleSurfaces25,spreadGap25,surfViewOffset,displayZStats,
  shapeMetric,shapeBound,shapeContour,
  zStats,bookZStats,computeWeights,cachedWeights,smoothMask25,smoothZ,
  normAxis25,polyBasisGrid25,polyFit25,applyPolyShape25,applyPolyFitOp25,applyTilt25,applyLevel25,
  makeSnapper,snapZVal,applySnapZ,snapAllZ,sameArr,
  toXYZ,allXYZ,toMatrix,toSlice,toJSON,toBookJSON,
  book:null,S:null,undo:[],redo:[],cam:{az:-0.68,el:0.56,zoom:1},zView:null,zLock:null,
  stackMode:'stack',spreadPct:40,wheel:{order:2,shape:'radial',mode:'deform',step:null},
  smHover:false,smPin:false,smDragging:false,zRev:0,smCache:null,
  tool:'edit',layout:'quad',lastAxis:'x',hover:null,hoverHandle:null,drag:null,
  geom:{'3d':null,xy:null,xz:null,yz:null}
 };
})();
