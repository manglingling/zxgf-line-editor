// Locks are workspace display settings, outside the book and its undo stack.
const viewLocks={x:null,y:null};
function restoreViewLocks(saved){
 for(const axis of ['x','y']){
  const pair=saved?.[axis];
  if(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite)&&pair[1]>pair[0]&&Number.isFinite(pair[1]-pair[0]))viewLocks[axis]=pair
 }
}
function applyViewLocks(next){
 for(const [axis,i] of [['x',0],['y',2]])if(viewLocks[axis]){
  [next[i],next[i+1]]=viewLocks[axis]
 }
 return next
}
function renderViewLocks(){
 for(const axis of ['x','y']){
  const name=axis.toUpperCase(),button=$('lockView'+name),pair=viewLocks[axis];
  if(button.getAttribute('aria-pressed')!==String(!!pair))button.innerHTML=icon(pair?'lock':'unlock',14)+name;
  button.classList.toggle('on',!!pair);
  button.setAttribute('aria-pressed',!!pair);
  button.title=(pair?'解锁':'锁定')+name+' 轴显示范围'+(pair?' · '+pair.join(' 至 '):'')
 }
 const fixed=!!(viewLocks.x&&viewLocks.y);
 if(fixed&&['pan','box'].includes(tool))tool='edit';
 for(const button of [$('zoomBox'),$('plus'),$('minus'),document.querySelector('[data-tool="pan"]')])button.disabled=fixed;
 $('zoomBox').title=fixed?'请先解除至少一个轴的显示锁定':'框选放大 (Z)';
 $('fit').title='复位未锁定的坐标轴 (F)'
}
function changeViewLock(axis){
 if(drag)return;
 const i=axis==='x'?0:2;
 viewLocks[axis]=viewLocks[axis]?null:view.slice(i,i+2);
 update();save();
 notify(axis.toUpperCase()+' 轴显示范围已'+(viewLocks[axis]?'锁定':'解锁'))
}
$('lockViewX').onclick=()=>changeViewLock('x');
$('lockViewY').onclick=()=>changeViewLock('y');
function zoomBounds(x,y){
 const {g,x:x0,y:y0}=drag;
 const left=viewLocks.x?g.L:clamp(Math.min(x0,x),g.L,g.R);
 const right=viewLocks.x?g.R:clamp(Math.max(x0,x),g.L,g.R);
 const top=viewLocks.y?g.T:clamp(Math.min(y0,y),g.T,g.B);
 const bottom=viewLocks.y?g.B:clamp(Math.max(y0,y),g.T,g.B);
 const next=applyViewLocks([g.ux(left),g.ux(right),g.uy(bottom),g.uy(top)]);
 const valid=right-left>=5&&bottom-top>=5&&[0,2].every(i=>next[i+1]-next[i]>Math.max(Math.abs(next[i]),Math.abs(next[i+1]))*Number.EPSILON*16);
 return {left,right,top,bottom,next,valid}
}
function showZoomBounds(x,y){
 const box=drag.box=zoomBounds(x,y),{left,right,top,bottom,next}=box;
 let rect=$('zoomPreview');
 if(!rect){
  rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.id='zoomPreview';
  rect.setAttribute('fill','#325fee');rect.setAttribute('fill-opacity','.15');
  rect.setAttribute('stroke','#325fee');rect.setAttribute('stroke-dasharray','5 3');rect.setAttribute('stroke-width','1.6');
  plot.append(rect)
 }
 for(const [key,value] of Object.entries({x:left,y:top,width:right-left,height:bottom-top}))rect.setAttribute(key,value);
 $('tip').textContent='X '+fmt(next[0])+' 至 '+fmt(next[1])+'　Y '+fmt(next[2])+' 至 '+fmt(next[3])+'　·　Esc 取消'
}
// Both axes use a low-to-high horizontal coordinate. The Y rail is rotated upwards.
function axisRail(axis,g,full){
 const i=axis==='x'?0:2,vertical=i===2;
 const length=vertical?g.B-g.T:g.R-g.L;
 const x=vertical?g.W-(g.W<500?16:21):g.L,y=vertical?g.B:g.B+41;
 const span=full[i+1]-full[i],pad=.05*span;
 const frozen=drag?.rail?.axis===axis?drag.rail:null;
 const min=frozen?.min??Math.min(full[i]-pad,view[i]);
 const max=frozen?.max??Math.max(full[i+1]+pad,view[i+1]);
 // Reserve enough room for both grips and a draggable center even at high zoom.
 const grip=length<120?10:13,room=2*grip+Math.min(19,length*.18);
 const scale=(length-2*grip)/(max-min);
 const project=v=>grip+clamp((v-min)*scale,0,length-2*grip);
 const low=project(view[i]),high=project(view[i+1]);
 const size=Math.min(length,Math.max(room,high-low+2*grip));
 const lo=clamp((low+high-size)/2,0,length-size),hi=lo+size;
 return {axis,i,x,y,length,grip,lo,hi,min,max,span,scale,vertical,project}
}
function axisOverview(r,full){
 const {length,vertical,project}=r,n=Math.ceil(length);
 if(vertical){
  const bins=new Uint32Array(Math.ceil(n/4));
  for(const p of D.p)bins[Math.min(bins.length-1,Math.floor(project(p[1])/4))]++;
  const peak=bins.reduce((a,b)=>Math.max(a,b),1);
  let d='';
  bins.forEach((b,i)=>{if(b)d+='M'+(4*i+1)+' 7v-'+(2+12*Math.sqrt(b/peak)).toFixed(1)});
  return '<path d="'+d+'" fill="none" stroke="#7898da" stroke-width="2.7" stroke-linecap="round"/>'
 }
 const points=[];
 const add=([x,y])=>points.push(project(x).toFixed(1)+','+(8-16*(y-full[2])/(full[3]-full[2])).toFixed(1));
 // Keep narrow peaks visible in the overview even with many samples per pixel.
 if(D.p.length<=2*n)D.p.forEach(add);
 else{
  add(D.p[0]);
  for(let j=0;j<D.p.length;){
   const column=Math.floor(project(D.p[j][0]));
   let low=j,high=j;
   do{
    if(D.p[j][1]<D.p[low][1])low=j;
    if(D.p[j][1]>D.p[high][1])high=j;
    j++
   }while(j<D.p.length&&Math.floor(project(D.p[j][0]))===column);
   add(D.p[Math.min(low,high)]);
   if(low!==high)add(D.p[Math.max(low,high)])
  }
  add(D.p.at(-1))
 }
 return '<polyline points="'+points.join(' ')+'" fill="none" stroke="#638be6" stroke-width="1.6" stroke-linejoin="round"/>'
}
function renderRail(r,full){
 const {x,y,vertical,length,axis,lo,hi,grip,i}=r;
 const color=viewLocks[axis]?'#8796af':drag?.rail?.axis===axis?'#1747d6':'#426eee';
 const title=axis.toUpperCase()+' 轴　'+fmt(view[i],9)+' 至 '+fmt(view[i+1],9)+(viewLocks[axis]?'　显示范围已锁定':'　拖两端缩放，拖中间平移，双击复位');
 let s='<g data-axis="'+axis+'" transform="translate('+x+' '+y+')'+(vertical?' rotate(-90)':'')+'"><title>'+title+'</title>';
 s+='<rect x="0" y="-11" width="'+length+'" height="22" rx="5" fill="#eff3fa" stroke="#dce4f1"/>';
 s+=axisOverview(r,full);
 const mark=r.project(D.p[D.idx][vertical?1:0]);
 s+='<path d="M'+mark+' -9v18" stroke="#2249ac" opacity=".65"/><path d="M'+(mark-4)+' -10h8l-4 5z" fill="#2249ac"/>';
 for(const [start,w] of [[0,lo],[hi,length-hi]])if(w>0)s+='<rect x="'+start+'" y="-11" width="'+w+'" height="22" fill="#e6edf8" opacity=".67" rx="3"/>';
 s+='<rect data-part="window" x="'+lo+'" y="-11" width="'+(hi-lo)+'" height="22" rx="5" fill="#548aff" fill-opacity=".1" stroke="'+color+'" stroke-width="1.6"/>';
 for(const [pos,part] of [[lo,'min'],[hi-grip,'max']]){
  const mid=pos+grip/2;
  s+='<g data-part="'+part+'"><rect x="'+pos+'" y="-12" width="'+grip+'" height="24" fill="'+color+'" rx="4"/><path d="M'+(mid-1.6)+' -4v8M'+(mid+1.6)+' -4v8" stroke="white" stroke-width="1.4" stroke-linecap="round"/></g>'
 }
 return s+'</g>'
}
function railHit(x,y){
 for(const rail of geom.rails){
  const {vertical,lo,hi,grip,length}=rail;
  const pos=vertical?rail.y-y:x-rail.x,cross=vertical?x-rail.x:y-rail.y;
  if(Math.abs(cross)>15||pos< -5||pos>length+5)continue;
  const part=pos<lo-4||pos>hi+4?'jump':pos<=lo+grip+2?'min':pos>=hi-grip-2?'max':'window';
  return {rail,part,pos}
 }
}
function setAxisView(i,lo,hi){
 const tol=Math.max(Math.abs(lo),Math.abs(hi))*Number.EPSILON*16;
 if(!Number.isFinite(hi-lo)||hi-lo<=tol)return;
 view[i]=lo;view[i+1]=hi;hover=-1;draw()
}
function moveRail(x,y){
 const {rail:r,start,part}=drag;
 const {vertical,i,min,max,span,scale}=r;
 const delta=(vertical?drag.y-y:x-drag.x)/scale;
 const a=start[i],b=start[i+1],width=b-a;
 const smallest=Math.min(width,Math.max(span*.0001,Math.max(Math.abs(a),Math.abs(b))*Number.EPSILON*32));
 let lo=a,hi=b;
 if(part==='min')lo=clamp(a+delta,min,b-smallest);
 else if(part==='max')hi=clamp(b+delta,a+smallest,max);
 else{
  const left=part==='jump'?min+((vertical?r.y-y:x-r.x)-r.grip)/scale-width/2:a+delta;
  lo=clamp(left,min,max-width);hi=lo+width
 }
 setAxisView(i,lo,hi);
 plot.style.cursor=part==='window'||part==='jump'?'grabbing':vertical?'ns-resize':'ew-resize';
 $('tip').textContent=(vertical?'Y':'X')+' 轴　'+fmt(view[i],10)+' 至 '+fmt(view[i+1],10)+'　·　Esc 取消'
}
function wheelRail(hit,e){
 const {rail:r,pos}=hit,{i,span}=r,a=view[i],b=view[i+1];
 const factor=(e.deltaY||e.deltaX)>0?1.16:1/1.16;
 const width=clamp((b-a)*factor,Math.min(span*.0001,b-a),Math.max(span*5,b-a));
 const pivot=clamp((pos-r.project(a))/((b-a)*r.scale),0,1);
 const left=a+(b-a-width)*pivot;
 setAxisView(i,left,left+width)
}
