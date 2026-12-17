const paths={
 zoomBox:'M8 3H3v5M3 12v4h4M12 3h4v4M15 10a5 5 0 1 0 0 10 5 5 0 0 0 0-10M15 13v4m-2-2h4m2 4 3 3',
 wave:'M2 17C7 17 6 6 12 6s5 11 10 11M2 9l4-3m12 0 4 3',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 magnet:'M4 4h5v10a3 3 0 0 0 6 0V4h5v10a8 8 0 0 1-16 0V4m0 5h5m6 0h5',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 pencil:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
 saved:'M20 12a8 8 0 1 1-5-7.5M8 11l4 4L21 5',
 undo:'M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6v2',redo:'M15 5l6 6-6 6M21 11H9a6 6 0 0 0-6 6v2',
 reset:'M3 5v6h6M4 10a8.5 8.5 0 1 1 1 7',
 import:'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',export:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
 down:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
 pointer:'M5 3l15 10-7 1-4 7z',add:'M12 8v8m-4-4h8M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 range:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M4 11v2m16-2v2M11 4h2m-2 16h2',
 hand:'M6 13V6a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 0 1 3.2 0v7-6a1.6 1.6 0 0 1 3.2 0v6-4a1.6 1.6 0 0 1 3.2 0v8a7 7 0 0 1-12 5l-4-6c-1.3-2 1.1-3 2.2-1.5l1 1.5',
 adjust:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 minus:'M5 12h14',plus:'M5 12h14m-7-7v14',fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 axes:'M5 3v16h16M9 14l4-5 3 3 4-6',mouse:'M5 10a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0zM12 7v3',
 table:'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 copy:'M8 8h12v13H8zM4 16H3V3h12v1',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 5v5m4-5v5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 8v2',
 link:'M9 8 7 8a5 5 0 0 0 0 10h3l3-3M15 16h2a5 5 0 0 0 0-10h-3l-3 3M8 12h8',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.01',
 close:'M6 6l12 12M18 6 6 18',image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1',
 chart:'M3 3v17h18M6 15l5-7 4 4 6-7',file:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6'
};
function icon(k,n=17){return '<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon,el.closest('.small')?15:17)));
$('modes').innerHTML=[FOLLOW_POINT,ASYM_FOLLOW,0,1,2,3,4,5].map(m=>{
 const [name,ys]=modes[m];
 if(isFollow(m)){
  const asym=m===ASYM_FOLLOW,lo=asym?23:16,hi=asym?38:40;
  const graph='<svg width="56" height="25" viewBox="0 0 56 25" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 20 C'+(lo-7)+' 20 '+(lo-8)+' 6 '+lo+' 6 H'+hi+' C'+(hi+6)+' 6 '+(hi+4)+' 20 53 20"/><g fill="white"><circle cx="3" cy="20" r="2.2"/><circle cx="53" cy="20" r="2.2"/></g><g fill="currentColor"><circle cx="'+lo+'" cy="6" r="2"/><circle cx="'+(asym?33:28)+'" cy="6" r="3"/><circle cx="'+hi+'" cy="6" r="2"/></g></svg>';
  return (asym?'':'<div class="followModes">')+'<button data-mode="'+m+'" id="'+(asym?'asymMode':'followMode')+'" title="'+modes[m][2]+(asym?' (Shift + B)':' (B)')+'">'+graph+name+'</button>'+(asym?'</div>':'')
 }
 let xs=[4,16,28,40,52],points=ys.map((y,i)=>xs[i]+','+y).join(' ');
 return '<button data-mode="'+m+'" title="'+modes[m][2]+'"><svg width="56" height="25" viewBox="0 0 56 25" stroke="currentColor" fill="none">'+(m===4?'<rect x="12" y="2" width="32" height="21" rx="3" fill="currentColor" fill-opacity=".08" stroke-dasharray="3 2"/>':'')+
 (m===1?'<path d="M4 19C16 19 17 4 28 4S40 19 52 19" stroke-width="1.6"/>':'<polyline points="'+points+'" stroke-width="1.6"/>')+
 ys.map((y,i)=>'<circle cx="'+xs[i]+'" cy="'+y+'" r="'+(i===2?3.1:2.25)+'" fill="'+(i===2?'currentColor':'white')+'" stroke-width="1.5"/>').join('')+'</svg>'+name+'</button>'
}).join('');
let deltaMode=false;
const rawLookup=new WeakMap();
$('delta').onclick=()=>{
 deltaMode=!deltaMode;
 $('delta').classList.toggle('on',deltaMode);
 $('delta').setAttribute('aria-pressed',deltaMode);
 $('delta').textContent=deltaMode?'显示 Y':'ΔY 差值';
 sheet()
};
function sheet(center=false){
 const el=$('sheet'),rail=$('rail');
 if(!rawLookup.has(D.orig))rawLookup.set(D.orig,new Map(D.orig));
 const raw=rawLookup.get(D.orig);
 rail.style.width=(66+D.p.length*94)+'px';
 if(center)el.scrollLeft=94*(D.idx+.5)-(el.clientWidth-66)/2;
 let start=Math.max(0,Math.floor(el.scrollLeft/94)-2);
 let html='<div class="col fixed"><div>序号</div><div>X</div><div>'+(deltaMode?'ΔY':'Y')+'</div></div>';
 for(let i=start;i<Math.min(D.p.length,start+Math.ceil(el.clientWidth/94)+5);i++){
  let [x,y]=D.p[i];
  const base=raw.get(x),diff=base===undefined?null:round(y-base);
  const desc=diff===null?'新 X':(diff>0?'+':'')+fmt(diff,9);
  const hint='Y '+y+(base===undefined?' · 无相同的原始 X':' · 原始 Y '+base+' · ΔY '+desc);
  const kind=diff===null?'inserted':diff>0?'raised':diff<0?'lowered':'';
  html+='<div class="col '+(i===D.idx?'active ':'')+kind+'" data-i="'+i+'" style="left:'+(66+94*i)+'px"><div>'+(i+1)+(D.locked[i]?icon('lock',13):'')+'</div><div title="'+x+'">'+fmt(x,9)+'</div><div title="'+hint+'">'+(deltaMode?desc:displayY(y))+'</div></div>'
 }
 rail.innerHTML=html;
}
$('sheet').onscroll=()=>sheet();
$('sheet').onwheel=e=>{if(e.deltaY&&$('sheet').scrollWidth>$('sheet').clientWidth){$('sheet').scrollLeft+=e.deltaY;e.preventDefault()}};
$('rail').onclick=e=>{let t=e.target.closest('[data-i]');if(t)selectPoint(+t.dataset.i,false)};
function selectPoint(i,center=true){
 D.idx=clamp(i,0,last());hover=-1;
 if(D.mode===4&&(D.idx<D.lo||D.idx>D.hi)){
  D.mode=0;notify('已离开选区，切换到单点编辑');
 }
 reveal();update(center);save()
}
function update(center=false){
 renderLines();
 let {idx,mode,r,strength}=D,locked=D.locked[idx],n=D.p.length;
 $('name').textContent=D.name;document.title=D.name+' · 折线工坊';
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('prev').disabled=!idx;$('next').disabled=idx===last();
 $('index').textContent=(idx+1)+' / '+n;
 $('fix').checked=D.fix;$('compare').checked=D.compare;
 $('x').disabled=locked||D.fix;$('y').disabled=locked;
 $('x').title=D.fix?'取消「固定点的 X」后可修改':'';
 $('x').value=D.p[idx][0];$('y').value=D.p[idx][1];
 $('lock').innerHTML=icon(locked?'unlock':'lock',15)+(locked?'解锁':'锁定');
 $('lock').classList.toggle('on',locked);
 $('remove').disabled=locked||n<=2;
 $('count').textContent=n;
 renderViewLocks();
 $('plot').style.cursor=({edit:'default',pan:'grab',add:'crosshair',select:'crosshair',box:'crosshair'})[tool];
 $('tip').textContent=({edit:'拖动圆点编辑 · 滚轮缩放 · 按住空格平移',add:'单击图中空白处添加点，按 Esc 退出',pan:'拖动画布平移视图，按 F 复位未锁定轴',select:'横向拖动框选连续点，松开后可整段移动',box:'拖动框选放大'+(viewLocks.x?' Y 轴':viewLocks.y?' X 轴':'')+' · 松开后继续编辑 · Esc 取消'})[tool];
 $('stats').textContent='X  '+fmt(D.p[0][0])+'  →  '+fmt(D.p[last()][0]);
 if(tool==='edit'&&(D.grid.enabled||D.grid.xOn))$('tip').textContent='吸附 · '+[D.grid.xOn&&gridLabel(D.grid,'x'),D.grid.enabled&&gridLabel(D.grid,'y')].filter(Boolean).join(' / ')+' · 按住 Alt 拖动可跳过';
 all('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===tool));
 all('[data-mode]').forEach(b=>{b.classList.toggle('on',+b.dataset.mode===mode);b.setAttribute('aria-pressed',+b.dataset.mode===mode)});
 all('[data-dir]').forEach(b=>b.classList.toggle('on',+b.dataset.dir===D.dir));
 $('description').textContent=modes[mode][2];
 const floating=isFollow(mode);
 $('followPoint').hidden=mode!==FOLLOW_POINT;
 $('asymPanel').hidden=mode!==ASYM_FOLLOW;
 $('description').hidden=floating;
 $('dragLabel').textContent=mode===ASYM_FOLLOW?'非对称平移':floating?'随点平移':'拖动点';
 if(mode===FOLLOW_POINT)renderFollowControls();
 if(mode===ASYM_FOLLOW)renderAsymControls();
 $('bounds').hidden=mode!==4;$('neighborhood').hidden=!mode||mode>3;
 $('from').value=D.lo+1;$('to').value=D.hi+1;
 $('snapToggle').classList.toggle('on',D.grid.enabled);
 $('snapToggle').setAttribute('aria-pressed',D.grid.enabled);
 $('snapLabel').textContent=gridLabel(D.grid,'y');
 $('snapToggle').title=(D.grid.enabled?'关闭':'开启')+' Y 吸附 (G) · '+gridLabel(D.grid,'y');
 $('precision').classList.toggle('on',D.grid.xOn);
 $('decY').disabled=$('incY').disabled=locked;
 $('radius').max=sliderMax;
 if(document.activeElement!==$('radiusNum'))$('radiusNum').value=r;
 $('radiusBlock').classList.toggle('charged',r>sliderMax);
 $('radiusMark').innerHTML=r>sliderMax?icon('bolt',14)+'扩展':'1 – '+sliderMax;
 $('radius').title='滑条 1 – '+sliderMax+'，输入框可扩展至 '+LIMIT+' 点';
 $('radius').value=r;$('strength').value=strength;
 $('stext').textContent=strength+'%';
 for(let el of [$('radius'),$('strength')])el.style.setProperty('--val',100*(el.value-el.min)/Math.max(1,el.max-el.min)+'%');
 let w=weights(D),num=w.filter(v=>v>0).length;
 updateShape(w);
 $('summary').innerHTML=locked?icon('lock',16)+'当前点已锁定':icon('link',17)+(followers().length?'当前线 <strong>'+num+'</strong> 点 · 跟随线 '+followers().length+' 条':'本次影响 <strong>'+num+'</strong> 个点（含当前点）');
 if(floating&&!locked){
  let core=w.filter(v=>v===1).length;
  $('summary').innerHTML=icon('link',16)+'同步 <strong>'+core+'</strong> 点 · 过渡 <strong>'+(num-core)+'</strong> 点'+(followers().length?' · 跟随 '+followers().length+' 条':'')
 }
 draw();sheet(center)
}
function modeSet(m){
 tool='edit';hover=-1;D.mode=m;
 if(m===4&&(D.idx<D.lo||D.idx>D.hi)){D.lo=Math.max(0,D.idx-D.r);D.hi=Math.min(last(),D.idx+D.r)}
 update();save()
}
all('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool==='box'&&tool==='box'?'edit':b.dataset.tool;hover=-1;update()});
all('[data-mode]').forEach(b=>b.onclick=()=>modeSet(+b.dataset.mode));
for(let k of ['inner','outer']){
 const field=$(k+'Count'),range=$(k+'Range');
 range.parentElement.appendChild(document.querySelector('#radiusBlock .electric').cloneNode(true));
 range.oninput=()=>{D.followPoint[k]=+range.value;update();save()};
 range.onpointerdown=e=>{if(D.followPoint[k]>sliderMax&&e.clientX>range.getBoundingClientRect().right-9){D.followPoint[k]=sliderMax;update();save()}};
 field.oninput=()=>{
  if(field.value&&field.validity.valid){D.followPoint[k]=field.valueAsNumber;update();save()}
 };
 field.onblur=()=>{
  if(!field.value||!field.validity.valid)notify('请输入 1 到 50000 的整数');
  field.value=D.followPoint[k]
 };
 field.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')field.blur()}
}
const asymLabels={leftInner:'左侧同步',rightInner:'右侧同步',leftOuter:'左侧衰减',rightOuter:'右侧衰减'};
function followLabel(key){
 return D.mode===FOLLOW_POINT?(key.endsWith('Inner')?'两侧同步半径':'两侧过渡宽度'):asymLabels[key]
}
for(const [key,label] of Object.entries(asymLabels)){
 const input=$('asym'+key);
 input.setAttribute('aria-label',label+'点数');
 input.oninput=()=>{
  if(input.value&&input.validity.valid){D.asym[key]=input.valueAsNumber;update();save()}
 };
 input.onblur=()=>{
  if(!input.value||!input.validity.valid)notify('请输入 0 到 '+LIMIT+' 的整数');
  input.value=D.asym[key]
 };
 input.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')input.blur()}
}
function renderAsymControls(){
 for(const key of Object.keys(asymDefaults)){
  const field=$('asym'+key);
  if(document.activeElement!==field)field.value=D.asym[key];
  field.classList.toggle('adjusting',drag?.handle?.key===key)
 }
}
function renderFollowControls(){
 for(let k of ['inner','outer']){
  let v=D.followPoint[k],field=$(k+'Count'),range=$(k+'Range');
  field.classList.toggle('adjusting',drag?.field===k);
  if(document.activeElement!==field)field.value=v;
  range.value=Math.min(v,sliderMax);
  range.style.setProperty('--val',100*(range.value-1)/(sliderMax-1)+'%');
  range.parentElement.classList.toggle('charged',v>sliderMax)
 }
 $('followHint').textContent='拖蓝色方块调同步，绿色菱形调过渡，左右同步。';
 if(tool==='edit')$('tip').textContent='悬停预览范围 · 拖任意点换中心 · B 切换到随点平移'
}
all('[data-dir]').forEach(b=>b.onclick=()=>{D.dir=+b.dataset.dir;update();save()});
for(let [id,key] of [['radius','r'],['strength','strength']])$(id).oninput=e=>{D[key]=+e.target.value;update();save()};
$('fix').onchange=e=>{D.fix=e.target.checked;update();save()};
$('compare').onchange=e=>{for(let l of book.lines)l.compare=e.target.checked;view=null;update();save()};
$('reselect').onclick=()=>{tool='select';update()};
$('next').onclick=()=>selectPoint(D.idx+1);
$('prev').onclick=()=>selectPoint(D.idx-1);
$('goto').onclick=()=>selectPoint(D.idx);
$('undo').onclick=()=>historyStep(true);$('redo').onclick=()=>historyStep(false);
$('plus').onclick=()=>zoom(.8);$('minus').onclick=()=>zoom(1.25);
$('fit').onclick=()=>{if(viewLocks.x&&viewLocks.y){notify('两轴显示范围都已锁定，请先解锁');return}view=null;draw()};
$('lock').onclick=()=>change(()=>D.locked[D.idx]=!D.locked[D.idx]);
function resetRange(){D.lo=Math.max(0,D.idx-D.r);D.hi=Math.min(last(),D.idx+D.r);D.smooth.start=Math.min(last(),D.smooth.start);D.smooth.end=Math.min(last(),D.smooth.end)}
$('remove').onclick=()=>change(()=>{
 D.p.splice(D.idx,1);D.locked.splice(D.idx,1);D.idx=Math.min(D.idx,last());resetRange();hover=-1;
});
function rangeCheck(lo,hi){
 check(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>=0&&hi<=last()&&lo<=hi,'请输入有效序号，起点不能大于终点')
}
for(let id of ['from','to'])$(id).onchange=()=>{
 let lo=+$('from').value-1,hi=+$('to').value-1;
 try{rangeCheck(lo,hi);D.lo=lo;D.hi=hi;selectPoint(clamp(D.idx,lo,hi))}catch(e){notify(e.message);update()}
};
function moveTo(x,y){
 if(D.locked[D.idx])return;
 try{
  let p=moved(D.p,weights(D),D.idx,x,y);
  if(!same(p,D.p))change(()=>{D.p=postMove(p)},false,true,{skipEmpty:true});else update()
 }catch(e){notify(e.message);update()}
}
for(let id of ['x','y']){
 $(id).onchange=()=>{try{
  let x=numeric($('x').value),y=numeric($('y').value);
  moveTo(x,y)
 }catch(e){notify(e.message);update()}};
 $(id).onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){update();e.target.blur()}}
}
