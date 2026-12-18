const plot=$('plot');
let space=false;
let lastRailTap;
function mouse(e){const rect=plot.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
function nearest(x,y,onlyX=false,threshold=15){
 let best=-1,dist=onlyX?Infinity:threshold*threshold;
 D.p.forEach(([u,v],i)=>{
  let d=(geom.X(u)-x)**2+(onlyX?0:(geom.Y(v)-y)**2);
  if(d<dist){best=i;dist=d}
 });
 return best;
}
function handleAt(x,y,touch=false){
 if(tool!=='edit'||!geom?.handles)return null;
 const pad=touch?6:0;
 for(const h of geom.handles){
  if(h.part==='move'){
   if(x>=h.x1&&x<=h.x2&&Math.abs(y-h.y)<=(h.ry||10)+pad)return h;
  }else if(Math.abs(x-h.x)<=(h.rx||11.5)+pad&&Math.abs(y-h.y)<=(h.ry||11.5)+pad)return h;
 }
 return null;
}
function resizeHandle(x){
 const {handle:h,before,limit}=drag;
 if(h.kind==='follow'){
  const {field,group}=drag;
  const distance=(nearest(x-drag.x+h.x,0,true)-before.idx)*h.dir;
  const inner=h.inner?0:before.mode===FOLLOW_POINT?before.followPoint.inner:before.asym[h.key.replace('Outer','Inner')];
  const count=clamp(distance,0,limit);
  // A click or a return to the starting point keeps untruncated settings.
  const value=Math.abs(x-drag.x)<2||count===Math.abs(h.i-before.idx)
   ?before[group][field]:Math.max(before.mode===FOLLOW_POINT?1:0,count-inner);
  if(D[group][field]!==value){D[group][field]=value;update()}
 }else if(h.kind==='radius'){
  const distance=(nearest(x-drag.x+h.x,0,true)-before.idx)*h.step;
  const count=clamp(distance,1,limit);
  const value=Math.abs(x-drag.x)<2||count===Math.abs(h.i-before.idx)?before.r:count;
  if(D.r!==value){D.r=value;update()}
 }else if(h.kind==='edge'){
  const key=h.side+'Size';
  const distance=(nearest(x-drag.x+h.x,0,true)-h.bound)*h.dir;
  const count=clamp(distance,1,limit);
  const value=Math.abs(x-drag.x)<2||count===Math.abs(h.i-h.bound)?before.edge[key]:count;
  if(D.edge[key]!==value){D.edge[key]=value;update()}
 }else if(h.kind==='range'){
  if(h.part==='move'){
   const d=nearest(x,0,true)-drag.startAnchor,span=before.hi-before.lo;
   const lo=clamp(before.lo+d,0,last()-span),hi=lo+span;
   if(lo!==D.lo||hi!==D.hi){D.lo=lo;D.hi=hi;D.idx=clamp(before.idx+(lo-before.lo),lo,hi);update(true)}
  }else{
   let sub=drag.sub||h.part;
   if(sub==='auto'){
    if(Math.abs(x-drag.x)<2)sub=null;
    else sub=drag.sub=(x-drag.x)*order()<0?'lo':'hi';
   }
   if(sub&&Math.abs(x-drag.x)>=1){
    const i=nearest(x,0,true);
    const lo=sub==='lo'?Math.min(i,D.hi):D.lo,hi=sub==='hi'?Math.max(i,D.lo):D.hi;
    if(lo!==D.lo||hi!==D.hi){D.lo=lo;D.hi=hi;D.idx=clamp(D.idx,lo,hi);update(true)}
   }
  }
 }else if(h.kind==='smooth'){
  if(h.part==='radius'){
   const distance=(nearest(x-drag.x+h.x,0,true)-before.idx)*h.step;
   const count=clamp(distance,1,limit);
   const value=Math.abs(x-drag.x)<2||count===Math.abs(h.i-before.idx)?before.smooth.radius:count;
   if(D.smooth.radius!==value){D.smooth.radius=value;update()}
  }else if(h.part==='move'){
   const d=nearest(x,0,true)-drag.startAnchor,span=before.smooth.end-before.smooth.start;
   const lo=clamp(before.smooth.start+d,0,last()-span),hi=lo+span;
   if(lo!==D.smooth.start||hi!==D.smooth.end){D.smooth.start=lo;D.smooth.end=hi;update()}
  }else{
   let sub=drag.sub||h.part;
   if(sub==='auto'){
    if(Math.abs(x-drag.x)<2)sub=null;
    else sub=drag.sub=(x-drag.x)*order()<0?'lo':'hi';
   }
   if(sub&&Math.abs(x-drag.x)>=1){
    const i=nearest(x,0,true);
    const lo=sub==='lo'?Math.min(i,D.smooth.end):D.smooth.start,hi=sub==='hi'?Math.max(i,D.smooth.start):D.smooth.end;
    if(lo!==D.smooth.start||hi!==D.smooth.end){D.smooth.start=lo;D.smooth.end=hi;update()}
   }
  }
 }
 plot.style.cursor=h.part==='move'?'grabbing':'ew-resize';
 $('tip').textContent=handleReadout(h)+' · 松开确定 · Esc 取消';
}
plot.onpointerdown=e=>{
 if(drag||e.button>1)return;
 let [x,y]=mouse(e),kind=space||e.button===1?'pan':tool;
 const hit=railHit(x,y);
 const previous=lastRailTap;lastRailTap=null;
 if(hit){
  e.preventDefault();hover=-1;
  if(viewLocks[hit.rail.axis]){notify(hit.rail.axis.toUpperCase()+' 轴显示范围已锁定');return}
  // The SVG children are replaced on redraw, so recognize two taps on the same rail here.
  if(previous?.axis===hit.rail.axis&&e.timeStamp-previous.time<420&&Math.hypot(previous.x-x,previous.y-y)<6){
   const i=hit.rail.i,full=extent();
   setAxisView(i,full[i],full[i+1]);return
  }
  plot.setPointerCapture(e.pointerId);
  drag={kind:'rail',x,y,id:e.pointerId,start:view.slice(),...hit};
  moveRail(x,y);return
 }
 let {L,R,T,B,ux,uy}=geom;
 if(kind==='box'){
  if(x<L-6||x>R+6||y<T-6||y>B+6)return;
  e.preventDefault();hover=-1;plot.setPointerCapture(e.pointerId);
  drag={kind,x,y,id:e.pointerId,start:view.slice(),g:geom};
  showZoomBounds(x,y);return
 }
 const handle=kind==='edit'?handleAt(x,y,e.pointerType==='touch'):null;
 if(handle)kind='handle';
 if(!['pan','handle'].includes(kind)&&(x<L-12||x>R+12||y<T-12||y>B+12))return;
 e.preventDefault();hover=-1;hoverHandle=handle?.key||null;
 if(kind==='add'){
  let a=ux(x),b=uy(y);
  let i=D.p.findIndex(p=>(p[0]-a)*order()>0);
  if(i<0)i=D.p.length;
  try{change(()=>{D.p.splice(i,0,[a,b]);D.locked.splice(i,0,false);D.idx=i;resetRange()},false,false,{bypass:e.altKey})}catch(err){notify(err.message)}
  return
 }
 if(kind==='edit'){
  let i=nearest(x,y,false,e.pointerType==='touch'?24:15);
  if(i<0)return;
  selectPoint(i);
  if(D.locked[i]){notify('这个点已锁定');return}
 }
 plot.setPointerCapture(e.pointerId);
 const snapshot=clone(book);
 drag={kind,x,y,id:e.pointerId,start:view.slice(),snapshot,before:snapshot.lines[book.active],w:weights(D),anchor:nearest(x,y,true),g:geom};
 if(handle){
  drag.handle=handle;drag.limit=0;
  if(handle.kind==='follow'){
   drag.group=D.mode===FOLLOW_POINT?'followPoint':'asym';
   drag.field=D.mode===FOLLOW_POINT?(handle.inner?'inner':'outer'):handle.key;
   drag.limit=Math.abs(reachIndex(D.idx,handle.dir,LIMIT)-D.idx);
  }else if(handle.kind==='radius'){
   drag.limit=Math.abs(reachIndex(D.idx,handle.step,LIMIT)-D.idx);
  }else if(handle.kind==='edge'){
   drag.limit=Math.abs(reachIndex(handle.bound,handle.dir,LIMIT)-handle.bound);
  }else if(handle.kind==='range'){
   if(handle.part==='move')drag.startAnchor=drag.anchor;
   else if(D.lo===D.hi)drag.sub=D.lo===0?'hi':D.hi===last()?'lo':'auto';
  }else if(handle.kind==='smooth'){
   if(handle.part==='radius')drag.limit=handle.step<0?D.idx:last()-D.idx;
   else if(handle.part==='move')drag.startAnchor=drag.anchor;
   else if(D.smooth.start===D.smooth.end)drag.sub=D.smooth.start===0?'hi':D.smooth.end===last()?'lo':'auto';
  }
  update();resizeHandle(x)
 }
 if(kind==='pan')plot.style.cursor='grabbing';
 if(kind==='select'){D.mode=4;D.idx=D.lo=D.hi=drag.anchor;update()}
 if(kind==='smoothSelect'){D.smooth.scope='custom';D.smooth.start=D.smooth.end=drag.anchor;update()}
};
plot.onpointermove=e=>{
 let [x,y]=mouse(e);
 if(!drag){
  const hit=railHit(x,y);
  if(hit){
   if(hover!==-1||hoverHandle){const had=hoverHandle;hover=-1;hoverHandle=null;if(had)update();else draw()}
   if(viewLocks[hit.rail.axis]){plot.style.cursor='not-allowed';return}
   plot.style.cursor=hit.part==='window'?'grab':hit.part==='jump'?'pointer':hit.rail.vertical?'ns-resize':'ew-resize';
   return
  }
  const h=tool==='edit'&&!space?handleAt(x,y,e.pointerType==='touch'):null;
  const nextKey=h?.key||null;
  if(h){
   if(hover!==-1||hoverHandle!==nextKey){hover=-1;hoverHandle=nextKey;syncHandleHighlight();draw()}
   plot.style.cursor=h.part==='move'?'grab':'ew-resize';
   return
  }
  if(hoverHandle){hoverHandle=null;syncHandleHighlight();update()}
  let k=tool==='edit'&&!space&&(!isFollow(D.mode)||y>=geom.T-1)?nearest(x,y):-1;
  if(k!==hover){hover=k;draw()}
  plot.style.cursor=space||tool==='pan'?'grab':tool==='edit'?(k<0?'default':D.locked[k]?'pointer':D.fix?'ns-resize':'move'):'crosshair';
  return
 }
 if(drag.id!==e.pointerId)return;
 if(drag.kind==='box'){showZoomBounds(x,y);return}
 if(drag.kind==='rail'){moveRail(x,y);return}
 let {g,kind,start,before,w}=drag,[a,b,c,d]=start;
 if(kind==='handle'){resizeHandle(x);return}
 if(kind==='pan'){
  let dx=(x-drag.x)*(b-a)/(g.R-g.L),dy=(y-drag.y)*(d-c)/(g.B-g.T);
  view=[a-dx,b-dx,c+dy,d+dy];draw();return
 }
 if(kind==='select'){
  let i=nearest(x,y,true);D.lo=Math.min(i,drag.anchor);D.hi=Math.max(i,drag.anchor);
  D.idx=Math.floor((D.lo+D.hi)/2);update(true);return
 }
 if(kind==='smoothSelect'){
  let i=nearest(x,y,true);D.smooth.start=Math.min(i,drag.anchor);D.smooth.end=Math.max(i,drag.anchor);
  update();return
 }
 let [u,v]=before.p[before.idx],sx=(b-a)/(g.R-g.L),sy=(d-c)/(g.B-g.T);
 let rawX=u+(x-drag.x)*sx,rawY=v-(y-drag.y)*sy;
 let tx=D.fix||Math.abs(x-drag.x)<2?u:rawX,ty=Math.abs(y-drag.y)<2?v:rawY;
 // Every frame starts from the pointer-down snapshot, never a snapped preview.
 let raw;
 try{raw=moved(before.p,w,D.idx,tx,ty);drag.warn=false}
 catch{try{raw=moved(before.p,w,D.idx,u,ty);drag.warn=true}catch{return}}
 try{
  const changed=!same(raw,before.p);
  const pending=changed?postMove(raw):raw;
  const preview=previewEdit(pending,drag.snapshot,{follow:true,bypass:e.altKey});
  drag.raw=raw;drag.pending=pending;
  useBook(preview);drag.invalid=''
 }catch(err){
  drag.invalid=err.message;$('tip').textContent=err.message;return
 }
 drag.bypass=e.altKey;
 $('x').value=D.p[D.idx][0];$('y').value=D.p[D.idx][1];
 $('tip').textContent='ΔX  '+fmt(D.p[D.idx][0]-u)+'　 ΔY  '+fmt(D.p[D.idx][1]-v)+'　 ·　'+(e.altKey?'跳过吸附 · ':D.smooth.auto&&D.smooth.power?'绿虚线为最终值 · ':'')+'Esc 取消';
 draw();sheet()
};
function finish(cancel=false){
 if(!drag)return;
 let {before,kind,id,warn,start,snapshot,bypass,pending,invalid,box}=drag;drag=null;
 if(plot.hasPointerCapture(id))plot.releasePointerCapture(id);
 if(kind==='box'){
  view=cancel||!box?.valid?start:box.next;
  if(!cancel&&!box?.valid)notify('请在图内拖出更大的范围');
  tool='edit';update();return
 }
 if(kind==='rail'){if(cancel)view=start;update();return}
 if(cancel||invalid){useBook(snapshot);view=start;hoverHandle=null;if(kind==='smoothSelect')tool='edit';update(true);if(invalid&&!cancel)notify(invalid);return}
 if(kind==='handle'){hoverHandle=null;update();save();return}
 if(kind==='edit'&&pending&&!same(pending,before.p)){
  try{
   useBook({...snapshot,lines:snapshot.lines.map((l,i)=>i===snapshot.active?{...l,p:pending}:{...l})});
   commit(snapshot,false,{follow:true,bypass,skipEmpty:true})
  }
  catch(e){useBook(snapshot);view=start;notify(e.message)}
 }
 if(warn)notify('X 不能越过相邻点，已保留原横坐标');
 if(['select','smoothSelect'].includes(kind)){tool='edit';save()}
 update()
}
plot.onpointerup=e=>{
 if(e.pointerId!==drag?.id)return;
 if(drag.kind==='box')drag.box=zoomBounds(...mouse(e));
 if(drag.rail){
  const [x,y]=mouse(e);
  if(Math.hypot(x-drag.x,y-drag.y)<4)lastRailTap={x,y,axis:drag.rail.axis,time:e.timeStamp}
 }
 finish()
};
plot.onpointercancel=()=>finish(true);
plot.onlostpointercapture=()=>finish(true);
plot.onpointerleave=()=>{if(!drag&&(hover!==-1||hoverHandle)){const had=hoverHandle;hover=-1;hoverHandle=null;if(had)update();else draw()}};
plot.onwheel=e=>{
 e.preventDefault();if(drag)return;
 let [x,y]=mouse(e),{L,R,T,B}=geom;
 const hit=railHit(x,y);
 if(hit){if(!viewLocks[hit.rail.axis])wheelRail(hit,e);return}
 zoom((e.deltaY||e.deltaX)>0?1.16:1/1.16,clamp((x-L)/(R-L),0,1),clamp((B-y)/(B-T),0,1),e.shiftKey);
};
window.onkeydown=e=>{
 if(document.body.dataset.app==='25d'||$('dialog').open||e.target.matches('input,textarea,select,[contenteditable]'))return;
 let k=e.key.toLowerCase();
 if(k==='escape'){finish(true);tool='edit';$('menu').hidden=true;update();return}
 if(drag)return;
 if(e.ctrlKey||e.metaKey){
  if(['z','y'].includes(k)){e.preventDefault();historyStep(k==='z'&&!e.shiftKey)}
  return
 }
 if(e.altKey)return;
 if(k==='z'){if($('zoomBox').disabled)notify('请先解锁至少一个坐标轴');else $('zoomBox').click();return}
 if(k===' '){e.preventDefault();space=true;plot.style.cursor='grab';return}
 if(['arrowleft','arrowright','arrowup','arrowdown','delete'].includes(k))e.preventDefault();
 if(k==='arrowleft'||k==='arrowright')selectPoint(D.idx+(k==='arrowleft'?-1:1));
 if(k==='arrowup'||k==='arrowdown'){
  nudgeY(k==='arrowup'?1:-1,e.shiftKey)
 }
 if(k==='delete')$('remove').click();
 if(k==='f')$('fit').click();
 if(k==='b')modeSet(e.shiftKey?ASYM_FOLLOW:FOLLOW_POINT);
 if(k==='g')$('snapToggle').click();
 if(k==='m')$('smoothOnce').click();
 if(k==='p'||k==='t')jumpTurningPoint(k==='p',e.shiftKey);
 if(k==='['||k===']'){e.preventDefault();nudgeRange(k===']'?1:-1,e.shiftKey?5:1);return}
 if(['v','a','s','h'].includes(k)){tool=({v:'edit',a:'add',s:'select',h:'pan'})[k];hoverHandle=null;update()}
};
window.onkeyup=e=>{if(e.key===' '){space=false;if(!drag)plot.style.cursor=tool==='edit'?'default':tool==='pan'?'grab':'crosshair'}};
window.onblur=()=>{space=false;finish(true)};
