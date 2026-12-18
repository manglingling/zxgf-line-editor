// Keep the range input usable even when a larger radius is entered manually.
const radiusField=$('radiusNum');
radiusField.oninput=()=>{
 const r=radiusField.valueAsNumber;
 if(Number.isInteger(r)&&r>=1&&r<=LIMIT){D.r=r;update();save()}
};
radiusField.onblur=()=>{
 if(!radiusField.value||!radiusField.validity.valid)notify('半径需为 1 至 50000 的整数，已保留有效值');
 radiusField.value=D.r
};
radiusField.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')radiusField.blur()};
$('radius').addEventListener('pointerdown',e=>{
 if(D.r>sliderMax&&e.clientX>e.target.getBoundingClientRect().right-9){
  D.r=sliderMax;update();save()
 }
});
function nudgeY(direction,fast=false){
 const [x,y]=D.p[D.idx],r=axisRule(D.grid,'y'),count=fast?10:1;
 let target=y+direction*count*(r.on?r.step:(view[3]-view[2])*.001);
 if(r.on&&r.list){
  const i=lowerBound(r.list,y),next=direction<0?i-count:i+count-(r.list[i]===y?0:1);
  target=r.list[clamp(next,0,r.list.length-1)]
 }
 if(target===y)return notify(r.list&&r.on?'已到吸附值列表边界':'当前步长过小，请增大步长');
 moveTo(x,target)
}
$('incY').onclick=e=>nudgeY(1,e.shiftKey);
$('decY').onclick=e=>nudgeY(-1,e.shiftKey);
$('snapToggle').onclick=()=>{
 D.grid.enabled=!D.grid.enabled;update();save();
 notify(D.grid.enabled?'已开启 '+gridLabel(D.grid,'y')+' 吸附 · 按住 Alt 拖动可跳过':'已关闭 Y 吸附')
};
const checkbox=(id,label,value)=>'<label class="checkline"><input type="checkbox" id="'+id+'" '+(value?'checked':'')+'>'+label+'</label>';
function axisPanel(axis,g){
 const letter=axis.toUpperCase(),r=axisRule(g,axis);
 return '<section class="axisPanel" id="panel'+letter+'"><div class="row">'+
  checkbox('enable'+letter,letter+' 轴吸附',r.on)+'<div class="grow"></div><select aria-label="'+letter+' 吸附类型" id="kind'+letter+'"><option value="step">等距网格</option><option value="list">指定数值</option></select>'+
  '<select aria-label="'+letter+' 取值方向" id="rule'+letter+'"><option value="nearest">最近值</option><option value="floor">向下取值</option><option value="ceil">向上取值</option></select></div>'+
  '<div id="steps'+letter+'"><div class="pair">'+field('step'+letter,letter+' 步长',r.step)+field('base'+letter,letter+' 网格起点',r.origin)+'</div>'+
  (axis==='y'?'<div id="quick">'+[.001,.01,.1,.25,.5,1,5].map(v=>'<button type="button" class="border" data-step="'+v+'">'+v+'</button>').join('')+'</div>':'')+'</div>'+
  '<div id="levels'+letter+'"><label>允许的 '+letter+' 值（用逗号或空格分隔）<textarea rows="2" spellcheck="false" id="list'+letter+'" placeholder="例如 -1, 0, 0.25, 0.8, 2">'+esc(g[axis+'List'].join(', '))+'</textarea></label><div class="sub">自动排序、去重，超出范围时取列表端值。</div></div></section>'
}
function parseLevels(value){
 if(!value.trim())return [];
 const list=value.trim().split(/[，,;；\s]+/).map((v,i)=>numeric(v,'第 '+(i+1)+' 个吸附值'));
 return [...new Set(list)].sort((a,b)=>a-b)
}
$('precision').onclick=()=>{
 const g=D.grid;
 modal('吸附与精度','<div id="snapSettings">'+
  '<div class="sub" id="gridIntro">先完成移动、衰减、平滑与跨线联动，最后对齐改动的坐标。</div>'+
  axisPanel('y',g)+axisPanel('x',g)+
  '<div class="gridOptions">'+checkbox('linkY','同线所有改动点都吸附',g.linked)+
  '<div class="sub">取消勾选时，同一条线只对齐当前点或新增点。</div>'+
  '<div class="row settingLine"><label for="followSnap">跨线跟随点</label><select id="followSnap"><option value="source">使用当前线的网格</option><option value="own">使用各跟随线的设置</option><option value="off">保留联动计算值</option></select></div>'+
  '<div class="row settingLine">'+checkbox('showLines','显示辅助线',g.lines)+'<div class="grow"></div><label for="digits">Y 显示</label><select id="digits">'+Array.from({length:12},(_,i)=>'<option value="'+(i-1)+'" '+(g.digits===i-1?'selected':'')+'>'+(i===0?'自动':i-1+' 位小数')+'</option>').join('')+'</select></div>'+
  (book.lines.length>1?checkbox('syncAllGrids','将这套设置复制到所有折线',false):'')+'</div>'+
  '<div class="row settingLine"><label for="alignNow">已有坐标</label><select id="alignNow"><option value="none">保持原值</option><option value="point">立即对齐当前点</option><option value="range" '+(D.mode===4?'':'disabled')+'>立即对齐当前选区</option><option value="line">立即对齐当前整条线</option></select></div>'+
  '<p id="snapPreview" class="sub" aria-live="polite"></p></div>','应用',()=>{
   const {config,force}=readGrid();
   const apply=()=>{
    D.grid=config;
    if($('syncAllGrids')?.checked)for(let l of book.lines)l.grid=clone(config)
   };
   if(force){
    change(apply,false,false,{force});notify('已对齐当前线中的指定范围，可撤销')
   }else{apply();update();save()}
  });
 function readGrid(){
  let config={...g,linked:$('linkY').checked,crossGrid:$('followSnap').value,lines:$('showLines').checked,digits:+$('digits').value};
  for(let a of ['Y','X']){
   let x=a==='X',k=a.toLowerCase(),kind=$('kind'+a).value;
   config[x?'xOn':'enabled']=$('enable'+a).checked;
   config[k+'Rule']=$('rule'+a).value;
   config[k+'Kind']=kind;
   if(kind==='list')config[k+'List']=parseLevels($('list'+a).value);
   else{
    config[x?'xStep':'step']=numeric($('step'+a).value,a+' 步长');
    config[x?'xOrigin':'origin']=numeric($('base'+a).value,a+' 网格起点')
   }
  }
  validateGrid(config);
  const bounds={none:null,point:[D.idx,D.idx],range:[D.lo,D.hi],line:[0,last()]}[$('alignNow').value];
  let force=bounds?{lo:bounds[0],hi:bounds[1],x:config.xOn&&!D.fix,y:config.enabled}:null;
  if(force)check(force.x||force.y,'请先开启 Y 吸附，或解除固定 X 后开启 X 吸附');
  return {config,force}
 }
 function sync(){
  $('error').textContent='';
  for(let a of ['Y','X']){
   let list=$('kind'+a).value==='list';
   $('steps'+a).hidden=list;$('levels'+a).hidden=!list;
   $('step'+a).disabled=$('base'+a).disabled=list;
   $('panel'+a).classList.toggle('enabled',$('enable'+a).checked)
  }
  all('[data-step]').forEach(b=>b.classList.toggle('on',+b.dataset.step===+$('stepY').value&&$('enableY').checked));
  try{
   const {config,force}=readGrid();
   const sample=force||{lo:D.idx,hi:D.idx,x:config.xOn&&!D.fix,y:config.enabled};
   const result=finalizeEdit(book,book,{force:sample,grid:config});
   const current=D.p[D.idx],after=result.next.lines[book.active].p[D.idx];
   let text=force?'本次将改变 '+result.changed+' 个点，仅对当前线生效。':'';
   if(D.idx>=sample.lo&&D.idx<=sample.hi)text+='当前点示例　('+current.join(', ')+') → ('+after.join(', ')+')';
   if(config.xOn&&D.fix)text+='　X 已固定，仅加点时对齐 X。';
   $('snapPreview').textContent=text
  }catch(e){$('snapPreview').textContent='';$('error').textContent=e.message}
 }
 $('followSnap').value=g.crossGrid;
 for(let a of ['Y','X']){
  $('kind'+a).value=g[a.toLowerCase()+'Kind'];$('rule'+a).value=g[a.toLowerCase()+'Rule'];
  for(let field of ['step','base','kind','rule','list'])$(field+a).oninput=()=>{$('enable'+a).checked=true}
 }
 for(const b of all('[data-step]'))b.onclick=()=>{$('stepY').value=b.dataset.step;$('enableY').checked=true;sync()};
 $('snapSettings').oninput=sync;sync()
};
function summarize(lo,hi){
 let min=lo,max=lo,sum=0,peaks=[],valleys=[];
 for(let i=lo;i<=hi;i++){
  let y=D.p[i][1];sum+=y;
  if(y<D.p[min][1])min=i;
  if(y>D.p[max][1])max=i;
 }
 // For a flat summit or trough use its central sample.
 for(let i=lo+1;i<hi;i++){
  let first=i,y=D.p[i][1];
  while(i<hi&&D.p[i+1][1]===y)i++;
  if(i>=hi)break;
  let mid=Math.floor((i+first)/2),left=D.p[first-1][1],right=D.p[i+1][1];
  if(y>left&&y>right)peaks.push(mid);
  if(y<left&&y<right)valleys.push(mid)
 }
 return {min,max,mean:sum/(hi-lo+1),peaks,valleys}
}
$('analyse').onclick=()=>{
 let lo=D.mode===4?D.lo:0,hi=D.mode===4?D.hi:last();
 const card=(label,i)=>'<button class="border" type="button" data-jump="'+i+'">'+label+'<strong>'+fmt(D.p[i][1],9)+'</strong><small>第 '+(i+1)+' 点 · X '+fmt(D.p[i][0])+'</small></button>';
 const nav=(label,set,dir)=>{
  let i=dir<0?(set.findLast(j=>j<D.idx)??set.at(-1)):(set.find(j=>j>D.idx)??set[0]);
  return '<button class="border" type="button" '+(i===undefined?'disabled':'data-jump="'+i+'"')+'>'+label+'</button>'
 };
 modal('统计与峰谷定位',
 '<div class="miniBox"><div class="miniHead"><span id="analyseLabel"></span><strong id="analyseRange"></strong></div><div id="analysePreview"></div><div id="analyseSlider" class="dualHost" aria-label="统计范围滑条"></div><div class="miniActions"><button type="button" class="small" id="analyseAll">整条折线</button>'+(D.mode===4?'<button type="button" class="small" id="analyseSel">当前选区</button>':'')+'<button type="button" class="small" id="analyseApply">设为编辑区间</button></div></div>'+
 '<div id="analyseBody"></div>'+
 '<p class="sub">拖动滑条可实时切换统计范围。红点为峰，绿点为谷。点击数值卡片或按钮定位，也可按 P / T 跳到下一峰或下一谷（Shift 反向）。</p>','关闭');
 const analyseDual=mountDualRange($('analyseSlider'),{
  step:1,labelLo:'统计起点滑条',labelHi:'统计终点滑条',
  onChange(a,b){lo=a;hi=b;renderAnalyse()}
 });
 function renderAnalyse(){
  const {min,max,mean,peaks,valleys}=summarize(lo,hi);
  const isAll=lo===0&&hi===last(),isSel=D.mode===4&&lo===D.lo&&hi===D.hi;
  $('analyseLabel').textContent=isAll?'整条折线':isSel?'已选区间':'自定义范围';
  $('analyseRange').textContent='第 '+(lo+1)+' – '+(hi+1)+' 点（'+(hi-lo+1)+' 点）';
  analyseDual.set(0,last(),lo,hi);
  $('analysePreview').innerHTML=miniCurveSvg(D.p,lo,hi,{peaks,valleys});
  $('analyseBody').innerHTML='<div class="summaryGrid">'+card('最低 Y',min)+card('最高 Y',max)+'</div>'+
   '<p>平均 Y　'+fmt(mean,9)+'　　 极差　'+fmt(D.p[max][1]-D.p[min][1],9)+'</p><hr>'+
   '<p>局部峰值 '+peaks.length+' 个，谷值 '+valleys.length+' 个</p><div class="peakNav">'+nav('上一峰',peaks,-1)+nav('下一峰',peaks,1)+nav('上一谷',valleys,-1)+nav('下一谷',valleys,1)+'</div>';
  all('#analyseBody [data-jump]').forEach(b=>b.onclick=()=>{$('dialog').close();tool='edit';selectPoint(+b.dataset.jump)});
 }
 $('analyseAll').onclick=()=>{lo=0;hi=last();renderAnalyse()};
 if($('analyseSel'))$('analyseSel').onclick=()=>{lo=D.lo;hi=D.hi;renderAnalyse()};
 $('analyseApply').onclick=()=>{D.mode=4;D.lo=lo;D.hi=hi;D.idx=clamp(D.idx,lo,hi);$('dialog').close();tool='edit';reveal();update(true);save()};
 renderAnalyse();
};
function jumpTurningPoint(peak,back){
 const s=D.mode===4?summarize(D.lo,D.hi):summarize(0,last());
 let list=peak?s.peaks:s.valleys;
 if(!list.length)return notify(peak?'当前范围内没有局部峰值':'当前范围内没有局部谷值');
 let i=back?(list.findLast(j=>j<D.idx)??list.at(-1)):(list.find(j=>j>D.idx)??list[0]);
 tool='edit';selectPoint(i)
}
