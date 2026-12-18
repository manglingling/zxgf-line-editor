function modal(title,html,ok,submit){
 $('ok').disabled=false;
 $('title').textContent=title;$('fields').innerHTML=html;$('ok').textContent=ok;
 $('error').textContent='';$('cancel').hidden=!submit;
 $('form').onsubmit=e=>{
  e.preventDefault();
  try{submit?.();$('dialog').close()}catch(err){$('error').textContent=err.message}
 };
 $('dialog').showModal()
}
$('cancel').onclick=$('close').onclick=()=>$('dialog').close();
const field=(id,label,value,n=60)=>'<label>'+label+'<input id="'+id+'" type="text" maxlength="'+n+'" value="'+esc(value)+'" required></label>';
$('rename').onclick=()=>modal('折线名称',field('newname','名称',D.name),'保存',()=>{
 let v=checkName($('newname').value);check(!book.lines.some(l=>l!==D&&l.name===v),'折线名称已存在');change(()=>D.name=v)
});
$('axes').onclick=()=>{
 const ids=['xmin','xmax','ymin','ymax'],full=extent();
 const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
 const limits=(axis,i)=>pair(field(ids[i],axis+' 最小值',view[i],32),field(ids[i+1],axis+' 最大值',view[i+1],32))+'<div class="axisSlider" id="axisSlider'+axis+'" aria-label="'+axis+' 轴显示范围滑条"></div>';
 modal('坐标轴',pair(field('xl','横轴名称与单位',D.xlabel,24),field('yl','纵轴名称与单位',D.ylabel,24))+
  limits('X',0)+limits('Y',2)+pair(...['X','Y'].map(a=>'<label class="checkline"><input id="pin'+a+'" type="checkbox">锁定 '+a+' 轴显示范围</label>'))+
  '<button class="small" type="button" id="resetViewBounds">填入完整范围</button><p class="sub">锁定范围对所有折线生效，按 F 仅复位未锁定的轴。取消勾选后可拖动滑条或输入范围。</p>','应用',()=>{
   const x=$('xl').value.trim(),y=$('yl').value.trim();check(x&&y,'请填写轴名');
   const next=ids.map(id=>numeric($(id).value,'坐标轴范围'));
   for(const i of [0,2]){
    const a=next[i],b=next[i+1],axis=i?'Y':'X';
    check(b>a,axis+' 轴最大值应大于最小值');
    check(b-a>Math.max(Math.abs(a),Math.abs(b))*Number.EPSILON*16,axis+' 轴范围太小，请扩大范围')
   }
   if(book.lines.some(l=>l.xlabel!==x||l.ylabel!==y))change(()=>{for(let l of book.lines){l.xlabel=x;l.ylabel=y}});
   viewLocks.x=$('pinX').checked?next.slice(0,2):null;
   viewLocks.y=$('pinY').checked?next.slice(2):null;
   view=next;hover=-1;update();save()
  });
 const axisRanges={};
 const axisBounds={};
 for(const [a,i] of [['X',0],['Y',2]]){
  const span=full[i+1]-full[i]||Math.abs(full[i])*.2||2,pad=span*.25;
  const sMin=Math.min(full[i]-pad,view[i]),sMax=Math.max(full[i+1]+pad,view[i+1]);
  axisBounds[a]=[sMin,sMax];
  axisRanges[a]=mountDualRange($('axisSlider'+a),{
   minGap:(sMax-sMin)*5e-4,labelLo:a+' 最小值滑条',labelHi:a+' 最大值滑条',
   onChange(lo,hi){
    const q=stepFor((axisBounds[a][1]-axisBounds[a][0])/250,1);
    const nice=v=>fmt(q?Math.round(v/q)*q:v,9);
    const lv=nice(lo),hv=nice(hi);
    $(ids[i]).value=Number(hv)>Number(lv)?lv:fmt(lo,9);
    $(ids[i+1]).value=Number(hv)>Number(lv)?hv:fmt(hi,9);
    $('error').textContent='';
   }
  });
 }
 const sync=()=>{
  ids.forEach((id,i)=>$(id).disabled=$(i<2?'pinX':'pinY').checked);
  $('resetViewBounds').disabled=$('pinX').checked&&$('pinY').checked;
  for(const [a,i] of [['X',0],['Y',2]]){
   const lo=Number($(ids[i]).value),hi=Number($(ids[i+1]).value);
   const pinned=$('pin'+a).checked;
   if(Number.isFinite(lo)&&Number.isFinite(hi)&&hi>lo){
    axisBounds[a][0]=Math.min(axisBounds[a][0],lo);
    axisBounds[a][1]=Math.max(axisBounds[a][1],hi);
    axisRanges[a].set(axisBounds[a][0],axisBounds[a][1],lo,hi,pinned);
   }else{
    axisRanges[a].set(axisBounds[a][0],axisBounds[a][1],view[i],view[i+1],pinned);
   }
  }
 };
 for(const id of ids)$(id).oninput=sync;
 for(const a of ['X','Y']){
  const pin=$('pin'+a);pin.checked=!!viewLocks[a.toLowerCase()];pin.onchange=sync
 }
 sync();
 $('resetViewBounds').onclick=()=>{ids.forEach((id,i)=>{if(!$(id).disabled)$(id).value=full[i]});sync()}
};
$('index').onclick=()=>modal('跳转到数据点',field('idx','序号（1 至 '+D.p.length+'）',D.idx+1,7),'定位',()=>{
 let i=+$('idx').value-1;rangeCheck(i,i);selectPoint(i)
});
$('reset').onclick=()=>modal('恢复当前折线','<p>仅恢复「'+esc(D.name)+'」导入时的所有点并解除锁定。可以撤销这次操作。</p>','恢复',()=>{
 change(()=>{D.p=clone(D.orig);D.idx=Math.min(D.idx,last());D.locked=D.p.map(()=>false);resetRange()},true,false,{preserve:true})
});
$('help').onclick=()=>modal('操作说明',
 '<p><strong>锁定显示范围</strong><br>在「坐标轴」旁点击 X、Y 小锁，固定当前轴的上下限。编辑、切换折线、撤销及缩放时都保留范围。若数据落在视图外，解锁后按 F 查看全图。锁定设置随本地会话保存，导出的项目不带这些视图设置。</p>'+
 '<p><strong>框选放大（Z）</strong><br>拖出矩形，松开后放大并回到编辑工具。只锁定一个轴时，框选只放大另一轴。Esc 取消。框选放大不会移动数据点。</p>'+
 '<p><strong>命名与批量文件</strong><br>点击顶部线名修改当前线，或在「折线管理」中一起改名。导入可多选文件，也能直接拖入。导出全部折线时，可选合并 CSV 或 ZIP 分文件，两者都包含隐藏折线。</p>'+
 '<p><strong>坐标轴范围条</strong><br>下方的横条显示当前折线缩略图，右侧的竖条显示各高度的点数分布。拖两端调整显示范围，拖中间平移，点灰色区域跳转。滚轮在条上只缩放该轴，双击条复位该轴，按 F 复位未锁定轴。范围条只改变视图，不改变坐标，也不会出现在导出的图片中。</p>'+
 '<p><strong>非对称随点平移（Shift + B）</strong><br>点一下折线上的点选定中心。拖图上方的蓝色方块或右侧同步滑条调同步点数，绿色菱形或衰减滑条调外侧衰减点数，并可分别为左右两侧选择过渡曲线（余弦、线性、高斯、指数、先慢后快、先快后慢）和过渡强度（0%–100%）。调整同步时保留衰减宽度，拖动手柄只改范围，按 Esc 可取消。两项都设为 0 可关闭一侧。左右按图中位置计算，遇到锁定点或线端会截短，换点后仍沿用设置。直接拖动其他点即可换中心并移动。</p>'+
 '<p><strong>随点平移（B）</strong><br>点选中心后，拖上方蓝色方块调整同步半径，拖绿色菱形调整过渡宽度，也可以拖动右侧滑条，并可调整过渡曲线类型与过渡强度（0%–100%，0% 表示外圈不跟随）。拖动任一侧，两侧按相同点数变化。按住任意未锁定点拖动即可换中心并移动。实心点与中心等量移动，两边浅色点按所选曲线与强度逐渐减弱，遇到锁定点或线端停止。默认只平滑过渡区。勾选「包含同步区」，两种随点平移都会同时平滑中心点、同步区和过渡区。启用吸附时，计算完成后逐点对齐网格，实际位移可能有舍入差异。</p>'+
 '<p><strong>框选平移</strong><br>横向框选连续点，拖动上方蓝色手柄可改范围，拖动中间蓝条或编号标签可整体平移选区。右侧双端滑条与图上同步。开启边缘衰减后，可拖动上方绿色菱形或右侧滑条调整左右衰减点数（遇到锁定点停止）。拖动区间内的点，或输入 ΔY 后点「平移区间」。</p>'+
 '<p><strong>连续平滑</strong><br>在联动设置中选择范围和强度。选择「指定序号」或「当前点两侧」时，图底部会显示绿色可拖动手柄（指定序号还可拖动中间绿条整体平移，或点「框选」直接在图上扫选），拖动时实时以绿虚线预览结果，按 Esc 取消。悬停「平滑一次」可预览，点击或按 M 重复处理。仅调整 Y，保留整条线的首尾和锁定点。「仅选区内部」还会保留选区两端。单点编辑时「跟随联动范围」包括左右各一邻点。</p>'+
 '<p><strong>平滑策略</strong><br>「圆滑过渡」适合平滑衰减后的峰顶和谷底。勾选「保留中心点」后，手动和自动平滑都会固定当前点。遇到峰谷时，在可编辑的两侧各用最多 4 个点修圆转折。取消勾选可让峰高一起变化。平滑衰减和线性衰减默认固定拖动点。勾选「包含拖动点」后，三种策略都可处理选定范围内的拖动点，峰高可能改变。</p>'+
 '<p><strong>去孤立尖峰</strong><br>仅对左右斜率绝对值都超过外侧斜率两倍的单点峰谷进行插值修正。强度 100% 时移动到两邻点的连线上。真实窄峰也可能符合条件，建议先悬停预览。已有项目沿用「邻点平均（原版）」，可自行切换。</p>'+
 '<p><strong>移动后平滑</strong><br>拖动、输入坐标、微调或平移区间后自动执行一次，和移动一起撤销。「包含同步区」和「包含拖动点」同时适用于手动与自动平滑。其他模式里的「保留拖动点」只对自动平滑生效。启用吸附时，最终对齐可能形成台阶，可减小步长或按 Alt 拖动对照。</p>'+
 '<p><strong>多条折线</strong><br>点顶部线名切换当前线，只有当前线可拖动。点 + 追加数据，点管理可改名、换色、隐藏、复制或移除。原始折线开关用于对照所有可见折线。</p>'+
 '<p><strong>跨线联动</strong><br>每条线可设置自己的跟随线。按 X 插值时，使用编辑前的横坐标在相邻点间线性插值 Y 变化量，不外推。联动以吸附前的变化量计算，最后再逐点对齐，最终变化比例可能因舍入略有不同。</p>'+
 '<p><strong>吸附与精度</strong><br>点击磁铁或按 G 开关 Y 吸附。「吸附设置」可分别指定 X、Y 的步长、起点或数值列表，选择最近值、向下或向上取值。默认在所有计算结束后对齐改动的坐标。按住 Alt 拖动或加点可临时跳过。若 X 吸附导致重复或折返，本次修改会取消。</p>'+
 '<p><strong>已有坐标</strong><br>导入、还原、撤销和重做均保留原值。要对齐已有点，在「吸附设置」中选择当前点、当前选区或整条线。此操作仅作用于当前线，跳过锁定点和固定的 X。显示小数位不改变导出数据。</p>'+
 '<p><strong>扩展半径</strong><br>滑条覆盖 1 到 15 点。输入更大整数时闪电条亮起，衰减仍按输入的半径计算。实际影响范围受折线端点和锁定点限制。</p>'+
 '<p><strong>拖动与精确调整</strong><br>拖动圆点或在右侧输入坐标，都会使用当前联动设置。默认固定 X，取消后可左右拖动，X 不能越过相邻点。</p>'+
 '<p><strong>联动范围</strong><br>平滑衰减、线性衰减和等量联动均在图上方显示权重曲线和蓝色半径手柄，拖动即可同步调整半径（按 Esc 取消）。半径按点数计算，强度只影响邻点。平滑衰减使用余弦权重。局部联动遇到锁定点就停止。区间和整线移动会跳过锁定点。</p>'+
 '<p><strong>区间处理</strong><br>用于拉直、翻转、缩放、锁定等操作。弹窗内提供缩略图双端滑条与实时效果预览。Y 整体偏移沿用区间平移的边缘及自动平滑设置。</p>'+
 '<p><strong>快捷键</strong><br>← → 切换点，↑ ↓ 微调 Y，[ ] 缩小或扩大当前范围（Shift 加快）。Delete 删除，Esc 退出工具或取消拖动，F 复位，Ctrl+Z 撤销，Ctrl+Y 重做。</p>'+
 '<p><strong>保存</strong><br>本机浏览器保留最近一次编辑。导出项目可保留原始数据、锁定点和联动参数。撤销历史仅本次打开有效。</p>','知道了');
$('batch').onclick=()=>{
 let a=D.mode===4?D.lo:D.mode===5?0:Math.max(0,D.idx-D.r),b=D.mode===4?D.hi:D.mode===5?last():Math.min(last(),D.idx+D.r);
 if(isFollow(D.mode)){const w=weights(D);if(w[D.idx]){a=w.indexOf(1);b=w.lastIndexOf(1)}else a=b=D.idx}
 modal('区间处理',(followers().length?'<div class="sub" id="batchFollowers">当前线 '+esc(D.name)+' · Y 变化将同步到 '+followers().length+' 条跟随线</div>':'')+'<div class="pair">'+field('a','起始序号',a+1,7)+field('b','结束序号',b+1,7)+'</div>'+
 '<div class="miniBox"><div class="miniHead"><span>范围与效果预览</span><strong id="batchCount"></strong></div><div id="batchPreview"></div><div id="batchSlider" class="dualHost" aria-label="区间处理范围滑条"></div><div class="miniActions"><button type="button" class="small" id="wholeRange">选择全部点</button>'+(D.mode===4?'<button type="button" class="small" id="curRange">当前选区</button>':'')+'<div class="grow"></div><span class="sub" id="batchLegend"></span></div></div>'+
 '<label>处理方式<select id="op"><option value="line">两端之间拉直</option><option value="grid">Y 网格对齐</option><option value="mirror">上下翻转</option><option value="add">Y 整体偏移</option><option value="scale">Y 乘以系数</option><option value="flat">设为同一 Y</option><option value="ends">只锁定两个端点，保留已有锁定</option><option value="lock">锁定区间</option><option value="unlock">解锁区间</option></select></label>'+
 '<div id="arg"></div><p id="explain"></p>','应用',()=>{
  let lo=+$('a').value-1,hi=+$('b').value-1;rangeCheck(lo,hi);
  let op=$('op').value,val=$('val')?numeric($('val').value):0;
  if(op==='line')check(hi-lo>=2,'拉直至少需要三个点');
  if(op==='grid')check(val>0,'Y 步长必须大于 0');
  change(()=>{
   let p=clone(D.p),anchor=lo;
   if(op==='add'){
    D.idx=clamp(D.idx,lo,hi);D.lo=lo;D.hi=hi;D.mode=4;intervalShift(val)
   }else if(op==='line'){
    for(let end=lo+1;end<=hi;end++)if(end===hi||D.locked[end]){
     for(let i=anchor+1;i<end;i++){
      let [x]=p[i],u=anchor,v=end;
      let yy=p[u][1]+(x-p[u][0])/(p[v][0]-p[u][0])*(p[v][1]-p[u][1]);
      D.p[i][1]=round(yy)
     }
     anchor=end;
    }
   }else for(let i=lo;i<=hi;i++){
    if(op==='ends'){if(i===lo||i===hi)D.locked[i]=true;continue}
    if(op==='lock'||op==='unlock'){D.locked[i]=op==='lock';continue}
    if(D.locked[i])continue;
    if(op==='grid')continue;
    if(op==='mirror'){D.p[i][1]=round(2*val-p[i][1]);continue}
    let y=p[i][1];D.p[i][1]=op==='flat'?val:round(y*val)
   }
   D.idx=clamp(D.idx,lo,hi);D.lo=lo;D.hi=hi;D.mode=4;tool='edit';
  },true,!['ends','lock','unlock','grid'].includes(op),op==='grid'?{force:{lo,hi,y:true,x:false},grid:{...D.grid,enabled:true,yKind:'step',step:val,yRule:'nearest'}}:{})
 });
 const batchDual=mountDualRange($('batchSlider'),{
  step:1,labelLo:'处理起点滑条',labelHi:'处理终点滑条',
  onChange(lo,hi){$('a').value=lo+1;$('b').value=hi+1;$('error').textContent='';renderBatch(lo,hi)}
 });
 function renderBatch(lo,hi){
  if(lo===undefined){
   const la=+$('a').value-1,lb=+$('b').value-1;
   if(!Number.isInteger(la)||!Number.isInteger(lb)||la<0||lb>last()||la>lb)return;
   lo=la;hi=lb;
  }
  batchDual.set(0,last(),lo,hi);
  $('batchCount').textContent='第 '+(lo+1)+' – '+(hi+1)+' 点（'+(hi-lo+1)+' / '+D.p.length+'）';
  const op=$('op').value,isLock=['ends','lock','unlock'].includes(op);
  let preview=null,locked=null,legend='';
  if(D.p.length>25000){legend='点数较多，仅预览范围'}
  else if(isLock){
   locked=D.locked.slice();
   for(let i=lo;i<=hi;i++){
    if(op==='ends'){if(i===lo||i===hi)locked[i]=true}
    else locked[i]=op==='lock';
   }
   legend='橙色方块为应用后的锁定点';
  }else{
   try{
    const val=$('val')?numeric($('val').value):0;
    if(op==='line'&&hi-lo>=2){
     preview=D.p.slice();let anchor=lo;
     for(let end=lo+1;end<=hi;end++)if(end===hi||D.locked[end]){
      for(let i=anchor+1;i<end;i++){
       const [x]=D.p[i];preview[i]=[x,round(D.p[anchor][1]+(x-D.p[anchor][0])/(D.p[end][0]-D.p[anchor][0])*(D.p[end][1]-D.p[anchor][1]))]
      }
      anchor=end;
     }
    }else if(op==='add'&&val!==0){
     const pivot=D.p.findIndex((_,i)=>i>=lo&&i<=hi&&!D.locked[i]);
     if(pivot>=0){
      const tmp={...D,lo,hi,mode:4,idx:clamp(D.locked[D.idx]?pivot:D.idx,lo,hi)};
      const w=weights(tmp);
      preview=D.p.map(([x,y],i)=>w[i]?[x,round(y+w[i]*val)]:[x,y]);
      if(D.smooth.auto)preview=smoothPoints(preview,tmp,true);
     }
    }else if(op==='grid'&&val>0){
     preview=finalizeEdit(book,book,{force:{lo,hi,y:true,x:false},grid:{...D.grid,enabled:true,yKind:'step',step:val,yRule:'nearest'}}).next.lines[book.active].p;
    }else if(['mirror','scale','flat'].includes(op)){
     preview=D.p.map(([x,y],i)=>i<lo||i>hi||D.locked[i]?[x,y]:[x,op==='mirror'?round(2*val-y):op==='flat'?val:round(y*val)]);
    }
    if(preview&&op!=='grid')preview=previewEdit(preview,book,{follow:false}).lines[book.active].p;
    if(preview&&same(preview,D.p))preview=null;
    legend=preview?'绿虚线为处理预览':'';
   }catch{}
  }
  $('batchLegend').textContent=legend;
  $('batchPreview').innerHTML=miniCurveSvg(D.p,lo,hi,{preview,locked});
 }
 for(const id of ['a','b'])$(id).oninput=()=>renderBatch();
 $('wholeRange').onclick=()=>{$('a').value=1;$('b').value=last()+1;renderBatch(0,last())};
 if($('curRange'))$('curRange').onclick=()=>{$('a').value=D.lo+1;$('b').value=D.hi+1;renderBatch(D.lo,D.hi)};
 ($('op').onchange=()=>{
  let op=$('op').value;
  if($('batchFollowers'))$('batchFollowers').hidden=['grid','ends','lock','unlock'].includes(op);
  $('arg').innerHTML=({grid:field('val','本次 Y 步长',D.grid.step),mirror:field('val','对称轴 Y',D.p[D.idx][1]),add:field('val','偏移量',0),scale:field('val','系数',1),flat:field('val','目标值',D.p[D.idx][1])})[op]||'';
  if($('val'))$('val').oninput=()=>renderBatch();
  $('explain').textContent=({grid:'仅对当前线生效。以 '+D.grid.origin+' 为起点，按本次步长对齐最近网格，跳过锁定点。',mirror:'未锁定的点将绕指定水平线翻转。',ends:'锁定所选区间的首尾点，不改变其他点。',add:'沿用区间平移设置。边缘衰减'+(D.edge.side==='none'?'已关闭':'已开启')+'，移动后平滑'+(D.smooth.auto?'已开启':'已关闭')+'。',line:'在端点和锁定点之间按 X 线性插值。连续平滑可在「联动设置」中操作。',lock:'锁定后无法移动或删除这些点。',unlock:'恢复区间内所有点的编辑权限。'})[op]||'只调整区间内未锁定的点。';
  renderBatch();
 })()
};
const sample='x,对照组,处理组 A,处理组 B\n'+[12,15,13,17,24,31,30,28,21,19,21,30,37,42,35,30,26,28,30,29,33].map((v,i)=>[i,v,round(v*.6+17+[1,3,-1,0][i%4]),round(v*.4+1+[0,-1,2][i%3])].join(',')).join('\n');
function importDialog(files,append=false){
 modal('导入数据','<div id="importModes" class="row segmented"><button type="button" id="replaceMode">替换全部</button><button type="button" id="appendMode">追加折线</button></div>'+
 '<div class="row"><button type="button" class="border" id="browse">'+icon('file')+'选择文件（可多选）</button><input type="file" multiple id="file" accept=".csv,.txt,.tsv,.json"><button type="button" id="example">多线示例</button></div>'+
 '<div class="guideBox"><div><strong>用 AI 整理坐标</strong><div class="sub">把引导文件和数据发给 AI，再粘贴返回的 CSV。</div></div><button type="button" id="guideDownload">'+icon('export',16)+'下载 AI 引导文件</button></div>'+
 '<label>粘贴坐标或项目 JSON<textarea id="paste" spellcheck="false" rows="7" placeholder="series,x,y&#10;A,0,1.2&#10;A,1,2.3&#10;B,0,2.4&#10;B,1,3.1"></textarea></label>'+
 '<div class="sub" id="info"></div><p class="sub" id="importHints">单线用 x,y。多线用 series,x,y，或共用 X 的宽表 x,A,B。每条线的 X 须严格递增或递减。最多 12 条，每条 50000 点，合计 200000 点。</p><p class="sub" id="impact"></p>','导入',()=>{
  let next=parsed||parseLines((fullText||$('paste').value).trim(),filename);
  const n=next.lines.length,points=next.lines.reduce((s,l)=>s+l.p.length,0);
  change(()=>{useBook(append?appendBook(book,next):next);tool='edit';hover=-1},true,false,{preserve:true});
  notify('已导入 '+n+' 条折线，共 '+points+' 个点')
 });
 $('guideDownload').onclick=downloadGuide;
 let filename='导入的折线',area=$('paste'),fullText='',parsed=null,readId=0;
 function setMode(v){
  append=v;$('replaceMode').classList.toggle('on',!v);$('appendMode').classList.toggle('on',v);
  $('impact').textContent=v?'保留现有折线，同名的新折线自动加序号。':'将替换当前项目中的全部折线，可用 Ctrl+Z 撤销。'
 }
 $('replaceMode').onclick=()=>setMode(false);$('appendMode').onclick=()=>setMode(true);setMode(append);
 function setText(s){
  fullText=s.length>30000?s:'';
  area.readOnly=!!fullText;
  area.value=fullText?s.slice(0,1200).split(/\r?\n/).slice(0,10).join('\n'):s;
  preview()
 }
 area.onpaste=e=>{
  let s=e.clipboardData.getData('text');
  if(area.readOnly||fullText||s.length>30000){e.preventDefault();readId++;$('ok').disabled=false;setText(s)}
 };
 area.loadText=setText;
 function info(){
  $('info').textContent=(fullText?'部分预览。':'')+'共 '+parsed.lines.length+' 条 · '+parsed.lines.map(l=>l.name+' '+l.p.length+' 点').join(' / ');$('error').textContent=''
 }
 function preview(){
  let s=(fullText||area.value).trim();parsed=null;
  try{parsed=parseLines(s,filename);info()}
  catch(e){$('info').textContent='';$('error').textContent=s?e.message:''}
 }
 async function read(list){
  if(!list?.length)return;
  let id=++readId;
  $('ok').disabled=true;parsed=null;area.value='';fullText='';area.readOnly=true;
  try{
   check(list.length<=12&&Array.from(list).reduce((n,f)=>n+f.size,0)<=48000000,'请一次选择最多 12 个文件，总大小不超过 48 MB');
   let data=null;
   for(let f of list){
    let s=await f.text();if(area!==$('paste')||id!==readId)return;
    filename=f.name.replace(/\.[^.]+$/,'').slice(0,60)||'导入的折线';
    if(list.length===1){setText(s);return}
    try{let b=parseLines(s,filename);data=data?appendBook(data,b):b}catch(e){throw Error(f.name+' · '+e.message)}
   }
   data.active=data.lines.findIndex(l=>l.visible);parsed=data;
   area.value=data.lines.map(l=>l.name+' · '+l.p.length+' 点').join('\n');info()
  }catch(e){if(area===$('paste')&&id===readId){$('error').textContent=e.message;$('info').textContent='';area.readOnly=false}}
  finally{if(area===$('paste')&&id===readId)$('ok').disabled=false}
 }
 $('browse').onclick=()=>$('file').click();
 $('file').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';read(files)};
 $('example').onclick=()=>{readId++;$('ok').disabled=false;filename='示例坐标';setText(sample)};
 area.oninput=preview;
 if(files)read(files);else area.focus()
}
$('load').onclick=()=>importDialog();
document.ondragover=e=>e.preventDefault();
document.ondrop=e=>{e.preventDefault();if(document.body.dataset.app==='25d')return;let files=Array.from(e.dataTransfer.files);if(!files.length)return;let append=$('dialog').open&&$('appendMode')?.classList.contains('on');if($('dialog').open)$('dialog').close();importDialog(files,append)};
document.onpaste=e=>{
 if(document.body.dataset.app==='25d'||$('dialog').open||e.target.matches('input,textarea'))return;
 let s=e.clipboardData.getData('text');if(!s)return;
 e.preventDefault();importDialog();$('paste').loadText(s)
};
const aiGuide=/*AI_GUIDE*/null;
function downloadGuide(){
 download(new Blob([aiGuide],{type:'text/plain;charset=utf-8'}),'.txt','折线图坐标输出规范')
}
function download(blob,ext,name=D.name){
 let url=URL.createObjectURL(blob),a=document.createElement('a');
 a.download=name.replace(/[<>:"/\\|?*]/g,'_')+ext;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
async function output(k){
 $('menu').hidden=true;
 try{
  if(k==='guide')return downloadGuide();
  if(k==='copy'){
   let s=csv(D.p);
   try{await navigator.clipboard.writeText(s);notify('已复制 '+D.p.length+' 个点')}
   catch{modal('复制坐标','<textarea id="manual" rows="9" readonly></textarea><p>按 Ctrl+C 复制所选内容。</p>','关闭');$('manual').value=s;$('manual').select()}
  }else if(k==='all'||k==='allraw')download(new Blob(['\uFEFF',allCsv(k==='allraw')],{type:'text/csv;charset=utf-8'}),k==='all'?'_全部.csv':'_全部原始.csv');
  else if(k==='split')download(csvArchive(book.lines),'_分折线.zip')
  else if(k==='json')download(new Blob([project()],{type:'application/json'}),'.json');
  else if(k==='csv'||k==='raw')download(new Blob([csv(k==='raw'?D.orig:D.p)],{type:'text/csv;charset=utf-8'}),k==='raw'?'_原始.csv':'.csv');
  else{
   let svg=new Blob([draw(true)],{type:'image/svg+xml;charset=utf-8'});
   if(k==='svg')return download(svg,'.svg');
   let url=URL.createObjectURL(svg),img=new Image();
   try{
    img.src=url;await img.decode();let canvas=document.createElement('canvas');
    canvas.width=img.width*3;canvas.height=img.height*3;
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    let blob=await new Promise(resolve=>canvas.toBlob(resolve));check(blob,'图片生成失败');download(blob,'.png')
   }finally{URL.revokeObjectURL(url)}
  }
 }catch(e){notify(e.message)}
}
$('copy').onclick=()=>output('copy');
$('export').onclick=()=>$('menu').hidden=!$('menu').hidden;
all('[data-out]').forEach(b=>b.onclick=()=>output(b.dataset.out));
document.addEventListener('click',e=>{if(!e.target.closest('.relative'))$('menu').hidden=true});
useBook({active:0,lines:[prepareLine(demo(),0)]});
try{let cached=localStorage.getItem(KEY);if(cached){const file=JSON.parse(cached);useBook(loadBook(file));restoreViewLocks(file.viewLocks)}}catch{storageFailed=true}
new ResizeObserver(()=>{draw();sheet()}).observe(plot);
update(true);
if(storageFailed)$('save').textContent='请导出项目保存';else save();
window.addEventListener('pagehide',()=>{try{if(!storageFailed&&!drag)localStorage.setItem(KEY,project(true))}catch{}});
