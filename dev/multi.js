const palette=['#325fee','#e17330','#0c9984','#9251cd','#d14374','#138dbb','#8b7826','#577643','#a9423c','#496076','#5d3caa','#158692'];
const totalLimit=200000;
function capacity(lines){
 check(lines.length>=1&&lines.length<=palette.length,'每个项目支持 1 至 12 条折线');
 check(lines.reduce((n,l)=>n+l.p.length,0)<=totalLimit,'项目总点数不能超过 200000')
}
function checkName(v){
 const name=v.trim();
 check(name&&name.length<=60&&!/[,，;；"\x00-\x1f]/.test(name)&&!/^[@=+\-]/.test(name),'线名需为 1 至 60 个字符，不能含逗号、分号、双引号或制表符，不能以 = + - @ 开头');
 return name
}
function uniqueName(s,lines){
 let name=s.trim().replace(/[,，;；"\x00-\x1f]/g,'_').slice(0,60)||'折线';
 if(/^[@=+\-]/.test(name))name=('线 '+name).slice(0,60);
 let v=name,i=2;while(lines.some(l=>l.name===v))v=name.slice(0,54)+' ('+(i++)+')';return v
}
function prepareLine(l,i){
 l.color??=palette[i%palette.length];l.visible??=true;
 l.cross??={on:false,match:'exact',targets:[]};
 return l
}
function loadBook(obj){
 if(obj?.format==='LineWorkbench1'){
  const line=restore(obj);
  line.name=uniqueName(line.name,[]);line.visible=true;delete line.cross;
  if(!/^#[0-9a-f]{6}$/i.test(line.color))delete line.color;
  return {active:0,lines:[prepareLine(line,0)]}
 }
 check(obj?.format==='LineWorkbench3'&&Array.isArray(obj.data?.lines),'无法识别此项目文件');
 let {active,lines}=obj.data;capacity(lines);
 check(Number.isInteger(active)&&!!lines[active],'项目当前线无效');
 let names=new Set();
 lines.forEach((l,i)=>{
  restore({format:'LineWorkbench1',data:l});
  l.name=checkName(l.name);check(!names.has(l.name),'项目包含重复线名');names.add(l.name);
  check(/^#[0-9a-f]{6}$/i.test(l.color)&&typeof l.visible==='boolean','折线颜色或显示设置无效');
  let c=l.cross;
  check(typeof c?.on==='boolean'&&['exact','interp','index'].includes(c.match)&&Array.isArray(c.targets),'联动设置无效');
  let seen=new Set();
  for(let t of c.targets){
   check(Number.isInteger(t.i)&&lines[t.i]&&t.i!==i&&!seen.has(t.i)&&Number.isFinite(t.pct)&&t.pct!==0&&Math.abs(t.pct)<=500,'联动目标或比例无效');seen.add(t.i)
  }
 });
 lines[active].visible=true;
 return {active,lines}
}
function useBook(b){book=b;D=b.lines[b.active]}
function switchLine(i){
 if(drag||i===book.active)return;
 book.active=i;D=book.lines[i];if(!D.visible){D.visible=true;view=null}
 tool='edit';hover=-1;hoverHandle=null;reveal();update(true);save()
}
function followers(state=book){
 const c=state.lines[state.active].cross;
 return c.on?c.targets.filter(t=>state.lines[t.i]?.visible):[]
}
// Always read both curves from the pre-edit snapshot. Only the source produces deltas.
function propagate(before,next){
 let targets=followers(next);
 if(!targets.length)return;
 const source=next.lines[next.active];
 const p=before.lines[before.active].p,delta=p.map((v,i)=>source.p[i][1]-v[1]),method=source.cross.match;
 const asc=p[0][0]<p.at(-1)[0],len=p.length;
 const keyed=method==='exact'?new Map(p.map(([x],i)=>[x,delta[i]])):null;
 function at(x,i){
  if(method==='index')return delta[i]??0;
  if(keyed)return keyed.get(x)??0;
  let lo=0,hi=len;
  while(lo<hi){
   let mid=(hi+lo)>>1;
   if(asc?p[mid][0]<x:p[mid][0]>x)lo=mid+1;else hi=mid
  }
  if(lo<len&&p[lo][0]===x)return delta[lo];
  if(!lo||lo===len)return 0;
  let t=(x-p[lo-1][0])/(p[lo][0]-p[lo-1][0]);
  return delta[lo-1]*(1-t)+delta[lo]*t
 }
 for(let {i,pct} of targets){
  const l=next.lines[i],old=before.lines[i];
  l.p=old.p.map((v,j)=>{
   if(old.locked[j])return v;
   const diff=at(v[0],j)*pct/100;
   if(!diff)return v;
   let y=round(v[1]+diff);
   check(valid(y),'「'+l.name+'」联动后超出数值范围，本次调整已取消');
   return [v[0],y]
  });
 }
}
function splitFields(row){return row.split(/[,，;；\t]/).map(v=>v.trim())}
function parseLines(s,filename){
 s=s.trim().replace(/^```[^\n]*\n/,'').replace(/\s*```$/,'').trim();
 check(s,'请粘贴坐标或打开文件');
 if(s.startsWith('{'))return loadBook(JSON.parse(s));
 const rows=s.split(/\r\n?|\n/),headers=splitFields(rows[0]),long=headers.join(',').toLowerCase()==='series,x,y';
 const wide=!long&&headers[0].toLowerCase()==='x'&&headers.length>=2&&!(headers.length===2&&headers[1].toLowerCase()==='y');
 let data=new Map();
 if(!wide&&!long)data.set(uniqueName(filename,[]),parseText(s));
 else{
  if(wide){
   check(headers.length<=13,'每个项目最多 12 条折线');
   for(let name of headers.slice(1)){checkName(name);check(!data.has(name),'表头中有重复线名');data.set(name,[])}
  }
  for(let r=1;r<rows.length;r++){
   if(!rows[r].trim())continue;
   const fields=splitFields(rows[r]),at='第 '+(r+1)+' 行';
   check(fields.length===headers.length,at+'列数与表头不同');
   if(long){
    let name=checkName(fields[0]);
    if(!data.has(name)){check(data.size<12,'每个项目最多 12 条折线');data.set(name,[])}
    data.get(name).push([numeric(fields[1],at+' X'),numeric(fields[2],at+' Y')])
   }else{
    let x=numeric(fields[0],at+' X');
    fields.slice(1).forEach((v,j)=>data.get(headers[j+1]).push([x,numeric(v,at+' '+headers[j+1])]))
   }
  }
 }
 const lines=Array.from(data,([name,p],i)=>{
  try{verify(p)}catch(e){throw Error('「'+name+'」'+e.message)}
  let l=prepareLine(fresh(p,name),i);l.grid=clone(D.grid);return l
 });
 capacity(lines);return {active:0,lines}
}
function appendBook(base,extra){
 let offset=base.lines.length;
 capacity([...base.lines,...extra.lines]);
 for(let line of extra.lines){
  line.name=uniqueName(line.name,base.lines);
  if(base.lines.some(l=>l.color===line.color))line.color=palette.find(c=>!base.lines.some(l=>l.color===c))||line.color;
  for(let target of line.cross.targets)target.i+=offset;
  line.xlabel=base.lines[0].xlabel;line.ylabel=base.lines[0].ylabel;line.compare=base.lines[0].compare;
  base.lines.push(line)
 }
 base.active=offset+extra.active;
 return base
}
function allCsv(raw=false){
 return 'series,x,y\r\n'+book.lines.map(l=>(raw?l.orig:l.p).map(v=>l.name+','+v.join(',')).join('\r\n')).join('\r\n')
}
const swatch=l=>'<span class="swatch" style="--ink:'+l.color+'"></span>';
function renderLines(){
 const tabs=$('lineList'),targets=followers();
 const pos=tabs.scrollLeft;
 const html=book.lines.map((l,i)=>'<button type="button" data-line="'+i+'" class="'+(l===D?'selected ':'')+(l.visible?'':'muted')+'" style="--ink:'+l.color+'" aria-pressed="'+(l===D)+'" title="'+esc(l.name)+' · '+l.p.length+' 点'+(l.visible?'':' · 已隐藏')+'">'+swatch(l)+'<span class="lineName">'+esc(l.name)+'</span>'+(targets.some(t=>t.i===i)?icon('link',14):'')+'</button>').join('');
 if(tabs.cache!==html){
  tabs.innerHTML=html;tabs.cache=html;tabs.scrollLeft=pos;
  const sel=tabs.querySelector('.selected');
  if(sel.offsetLeft<pos||sel.offsetLeft+sel.offsetWidth>pos+tabs.clientWidth)tabs.scrollLeft=sel.offsetLeft-10
 }
 $('canvas').style.setProperty('--ink',D.color);
 $('cross').classList.toggle('on',D.cross.on);
 $('crossLabel').textContent=D.cross.on?'联动 '+targets.length+' 条':'跨线联动';
 $('cross').title=D.cross.on?'当前线带动 '+targets.length+' 条可见折线':'设置当前线的跟随对象';
 $('singleLabel').textContent=book.lines.length>1?'当前线':'当前折线';
 all('[data-multi]').forEach(el=>el.hidden=book.lines.length===1);
 $('batch').title='区间处理 · '+D.name;
}
$('lineList').onclick=e=>{let b=e.target.closest('[data-line]');if(b)switchLine(+b.dataset.line)};
$('lineList').onwheel=e=>{let el=$('lineList');if(el.scrollWidth>el.clientWidth&&e.deltaY){el.scrollLeft+=e.deltaY;e.preventDefault()}};
$('append').onclick=()=>importDialog(null,true);
$('manage').onclick=()=>{
 modal('管理折线','<div class="row managerHead"><span>显示</span><span>颜色</span><span>名称</span></div><div id="managers">'+
 book.lines.map((l,i)=>'<div class="manageRow" data-row="'+i+'"><input aria-label="显示 '+esc(l.name)+'" type="checkbox" class="visible" '+(l.visible?'checked ':'')+(l===D?'disabled':'')+'><input type="color" class="color" aria-label="线条颜色" value="'+l.color+'"><input type="text" class="lineTitle" aria-label="折线名称" maxlength="60" value="'+esc(l.name)+'"><span class="sub">'+(l===D?'当前':l.p.length+' 点')+'</span><button type="button" title="移除或恢复折线" class="icon dropLine">'+icon('trash',16)+'</button></div>').join('')+
 '</div><p class="sub">隐藏的折线暂停联动，仍会保存在项目和全部坐标中。移除操作在应用后生效，可撤销。</p><button type="button" id="duplicate" class="border">'+icon('copy')+'复制当前折线</button>','应用',()=>{
  let rows=all('.manageRow:not(.dropped)'),names=rows.map(row=>checkName(row.querySelector('.lineTitle').value));
  check(rows.length,'至少保留一条折线');check(new Set(names).size===names.length,'折线名称不能重复');
  const keep=rows.map(r=>+r.dataset.row);
  change(()=>{
   let lines=rows.map((r,i)=>{
    let l=book.lines[keep[i]];
    l.name=names[i];l.visible=r.querySelector('.visible').checked;l.color=r.querySelector('.color').value;
    l.cross.targets=l.cross.targets.filter(t=>keep.includes(t.i)).map(t=>({i:keep.indexOf(t.i),pct:t.pct}));
    if(!l.cross.targets.length)l.cross.on=false;
    return l
   });
   let active=keep.indexOf(book.active);if(active<0)active=Math.max(0,lines.findIndex(l=>l.visible));
   lines[active].visible=true;useBook({active,lines});hover=-1;tool='edit'
  },true,false,{preserve:true})
 });
 all('.dropLine').forEach(b=>b.onclick=()=>{
  let row=b.closest('.manageRow');row.classList.toggle('dropped');b.innerHTML=icon(row.classList.contains('dropped')?'undo':'trash',16)
 });
 $('duplicate').onclick=()=>{
  try{
   let copy=clone(D);copy.cross={on:false,match:'exact',targets:[]};copy.name=D.name.slice(0,56)+' 副本';
   copy.orig=clone(copy.p);copy.color=palette.find(c=>!book.lines.some(l=>l.color===c))||D.color;
   change(()=>useBook(appendBook(book,{active:0,lines:[copy]})),true,false,{preserve:true});$('dialog').close()
  }catch(e){$('error').textContent=e.message}
 }
};
$('cross').onclick=()=>{
 if(book.lines.length===1){
  modal('跨线联动','<p>添加其他折线后，选择跟随当前线的对象、匹配方式和联动比例。</p>','添加折线',()=>setTimeout(()=>importDialog(null,true),0));return
 }
 let c=D.cross;
 modal('跨线联动','<div class="row sourceLine">'+swatch(D)+'<strong>'+esc(D.name)+'</strong><span class="sub">当前编辑线</span></div>'+
 checkbox('crossOn','编辑当前线时带动所选折线',c.on)+
 '<label>匹配方式<select id="match"><option value="exact">相同 X · 只匹配完全相等的横坐标</option><option value="interp">按 X 插值 · 适合采样位置不同的折线</option><option value="index">相同序号 · 从各自第一个点开始匹配</option></select></label>'+
 '<div class="row followerHeading"><span>跟随线</span><div class="grow"></div><span>Y 变化比例</span></div>'+
 book.lines.map((l,i)=>{
  if(l===D)return '';
  let t=c.targets.find(v=>v.i===i);
  return '<div class="follower" data-follower="'+i+'"><input type="checkbox" aria-label="跟随 '+esc(l.name)+'" '+(t?'checked':'')+'>'+swatch(l)+'<span class="lineName" title="'+esc(l.name)+'">'+esc(l.name)+(l.visible?'':'（隐藏）')+'</span><input type="number" aria-label="比例" min="-500" max="500" step="any" value="'+(t?.pct??100)+'">%</div>'
 }).join('')+
 '<p class="sub">100% 同向等量，−50% 反向一半。插值只在当前线 X 范围内进行。仅联动 Y 的变化，跳过隐藏线和锁定点，不递归传递。</p><p class="sub">拖点、微调、输入 Y 和区间运算都会联动。加点、删除和恢复原始数据仅作用于当前线。切换当前线后使用该线自己的设置。</p>','应用',()=>{
  let targets=all('.follower').filter(r=>r.querySelector('input').checked).map(r=>{
   let pct=r.querySelector('[type=number]').valueAsNumber;
   check(Number.isFinite(pct)&&Math.abs(pct)<=500&&pct!==0,'请填写 −500 到 500 之间的非零比例');
   return {i:+r.dataset.follower,pct}
  });
  let on=$('crossOn').checked;
  check(!on||targets.some(t=>book.lines[t.i].visible),'请至少选择一条可见的跟随线');
  change(()=>D.cross={on,targets,match:$('match').value})
 });
 $('match').value=c.match;
 for(let r of all('.follower')){
  let cb=r.querySelector('input');
  cb.onchange=()=>{$('crossOn').checked=all('.follower input:checked').length>0};
  r.querySelector('input[type=number]').oninput=()=>{cb.checked=true;$('crossOn').checked=true};
  r.querySelector('.lineName').onclick=()=>cb.click()
 }
};
