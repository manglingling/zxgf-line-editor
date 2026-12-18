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
 chart:'M3 3v17h18M6 15l5-7 4 4 6-7',file:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6',
 cube:'M12 3 20 7.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5',
 grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 brush:'M18.4 2.6a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4zM9 15c-2.5 0-4.5 2-4.5 4.5 0 .8-.5 1.5-1.5 1.5h6a4 4 0 0 0 4-4c0-.8-.2-1.4-.5-2',
 rotate:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',
 expand:'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
 shrink:'M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7',
 eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
 eyeOff:'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-4.1 4.9M6.5 6.5A18 18 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.5',
 poly:'M3 16c2.5-7 5-7 7.5 0s5 7 7.5 0M19 5l2 2-2 2M15 7h6M5 9 3 7l2-2M3 7h6',
 plane:'M3 14.5 12 9.5l9 5-9 5-9-5zM4 9l8-4 8 4'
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
function syncSlider(range,value,min=1,max=sliderMax){
 const v=clamp(value,min,max);
 range.min=min;range.max=max;range.value=v;
 range.style.setProperty('--val',100*(v-min)/Math.max(1,max-min)+'%');
 range.parentElement.classList.toggle('charged',value>max);
}
function bindChargeSlider(range,get,set,min=1,max=sliderMax,focusKey){
 if(!range.parentElement.querySelector('.electric')){
  const tpl=document.querySelector('#radiusBlock .electric');
  if(tpl)range.parentElement.appendChild(tpl.cloneNode(true));
 }
 range.oninput=()=>set(+range.value);
 range.onpointerdown=e=>{
  if(get()>max&&e.clientX>range.getBoundingClientRect().right-9)set(max);
 };
 if(focusKey){
  range.addEventListener('pointerenter',()=>{if(!drag){rangeFocus=focusKey;draw()}});
  range.addEventListener('pointerleave',()=>{if(rangeFocus===focusKey&&document.activeElement!==range){rangeFocus=null;draw()}});
  range.addEventListener('focus',()=>{rangeFocus=focusKey;draw()});
  range.addEventListener('blur',()=>{if(rangeFocus===focusKey){rangeFocus=null;draw()}});
 }
}
function bindRangeFocus(el,key){
 el.addEventListener('focus',()=>{rangeFocus=key;draw()});
 el.addEventListener('blur',()=>{if(rangeFocus===key){rangeFocus=null;draw()}});
}
function mountDualRange(host,{step=0,minGap=0,labelLo='起点',labelHi='终点',onChange,onActive}={}){
 host.innerHTML='<div class="dualRange"><div class="dualTrack"></div><div class="dualFill" data-part="move" title="拖动整体平移范围"></div><button type="button" class="dualThumb" data-part="lo" aria-label="'+esc(labelLo)+'" role="slider"></button><button type="button" class="dualThumb" data-part="hi" aria-label="'+esc(labelHi)+'" role="slider"></button></div>';
 const root=host.firstElementChild,track=root.children[0],fill=root.children[1],tLo=root.children[2],tHi=root.children[3];
 const st={min:0,max:1,lo:0,hi:1,disabled:false};
 let act=null;
 const pct=v=>'calc(7px + (100% - 14px) * '+clamp((v-st.min)/(st.max-st.min||1),0,1).toFixed(6)+')';
 function render(){
  root.classList.toggle('disabled',st.disabled);
  const u0=clamp((st.lo-st.min)/(st.max-st.min||1),0,1),u1=clamp((st.hi-st.min)/(st.max-st.min||1),0,1);
  tLo.style.left=pct(st.lo);tHi.style.left=pct(st.hi);
  fill.style.left=pct(st.lo);
  fill.style.width='max(4px, calc((100% - 14px) * '+Math.max(0,u1-u0).toFixed(6)+'))';
  for(const [el,val] of [[tLo,st.lo],[tHi,st.hi]]){
   el.tabIndex=st.disabled?-1:0;
   el.setAttribute('aria-valuemin',st.min);el.setAttribute('aria-valuemax',st.max);el.setAttribute('aria-valuenow',step?val+1:Number(val.toPrecision(8)));
  }
  tLo.classList.toggle('active',act?.part==='lo');
  tHi.classList.toggle('active',act?.part==='hi');
  root.classList.toggle('dragging',!!act);
 }
 const snap=v=>step?st.min+Math.round((v-st.min)/step)*step:v;
 function valueAt(clientX){
  const r=track.getBoundingClientRect();
  return st.min+clamp((clientX-r.left)/Math.max(1,r.width),0,1)*(st.max-st.min);
 }
 function onKey(e){
  if(e.key==='Escape'&&act){e.preventDefault();e.stopPropagation();end(true)}
 }
 function end(cancel=false){
  if(!act)return;
  const {id,origLo,origHi}=act;act=null;
  window.removeEventListener('keydown',onKey,true);
  if(root.hasPointerCapture(id))root.releasePointerCapture(id);
  if(cancel){st.lo=origLo;st.hi=origHi;onChange(st.lo,st.hi,false)}
  else onChange(st.lo,st.hi,true);
  onActive?.(false);render();
 }
 root.onpointerdown=e=>{
  if(st.disabled||e.button>0||act)return;
  e.preventDefault();
  const rect=track.getBoundingClientRect(),origLo=st.lo,origHi=st.hi;
  let part=e.target.dataset?.part||'jump';
  if(part==='jump'){
   const v=snap(valueAt(e.clientX));
   part=Math.abs(v-st.lo)<=Math.abs(v-st.hi)?'lo':'hi';
   if(part==='lo')st.lo=clamp(v,st.min,st.hi-minGap);else st.hi=clamp(v,st.lo+minGap,st.max);
   onChange(st.lo,st.hi,false);
  }else if((part==='lo'||part==='hi')&&st.hi-st.lo<=minGap){
   part=st.lo<=st.min?'hi':st.hi>=st.max?'lo':'auto';
  }
  act={id:e.pointerId,part,x:e.clientX,w:Math.max(1,rect.width),startLo:st.lo,startHi:st.hi,origLo,origHi};
  root.setPointerCapture(e.pointerId);
  window.addEventListener('keydown',onKey,true);
  onActive?.(true);render();
 };
 root.onpointermove=e=>{
  if(!act||e.pointerId!==act.id)return;
  if(act.part==='auto'){
   if(Math.abs(e.clientX-act.x)<2)return;
   act.part=e.clientX<act.x?'lo':'hi';
  }
  let lo=act.startLo,hi=act.startHi;
  if(act.part==='move'){
   const span=hi-lo;
   let d=(e.clientX-act.x)/act.w*(st.max-st.min);
   if(step)d=Math.round(d/step)*step;
   lo=clamp(act.startLo+d,st.min,st.max-span);hi=lo+span;
  }else{
   const v=snap(valueAt(e.clientX));
   if(act.part==='lo')lo=clamp(v,st.min,st.hi-minGap);else hi=clamp(v,st.lo+minGap,st.max);
  }
  if(lo!==st.lo||hi!==st.hi){st.lo=lo;st.hi=hi;onChange(lo,hi,false)}
  render();
 };
 root.onpointerup=e=>{if(act&&e.pointerId===act.id)end(false)};
 root.onpointercancel=()=>end(true);
 root.onlostpointercapture=()=>end(true);
 for(const [el,isLo] of [[tLo,true],[tHi,false]]){
  el.onkeydown=e=>{
   if(st.disabled)return;
   const dir=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:e.key==='ArrowRight'||e.key==='ArrowUp'?1:0;
   if(!dir)return;
   e.preventDefault();
   const delta=dir*(e.shiftKey?10:1)*(step||(st.max-st.min)/100);
   if(isLo)st.lo=clamp(snap(st.lo+delta),st.min,st.hi-minGap);
   else st.hi=clamp(snap(st.hi+delta),st.lo+minGap,st.max);
   onChange(st.lo,st.hi,true);render();
  };
 }
 return {
  set(min,max,lo,hi,disabled=false){
   st.min=min;st.max=max;st.lo=lo;st.hi=hi;st.disabled=disabled;
   render();
  },
  isActive:()=>!!act
 };
}
function sampleSeries(p,from,to,px){
 const n=to-from+1,out=[];
 if(n<=0)return out;
 if(n<=px*2){for(let i=from;i<=to;i++)out.push(i);return out}
 for(let j=from;j<=to;){
  const col=Math.floor((j-from)/(n-1)*px);
  let lo=j,hi=j;
  do{if(p[j][1]<p[lo][1])lo=j;if(p[j][1]>p[hi][1])hi=j;j++}while(j<=to&&Math.floor((j-from)/(n-1)*px)===col);
  out.push(Math.min(lo,hi));if(lo!==hi)out.push(Math.max(lo,hi));
 }
 return out;
}
function miniCurveSvg(p,lo,hi,{preview=null,color='#325fee',peaks=null,valleys=null,locked=null}={}){
 const W=360,H=68,px=7,py=7,n=p.length,den=Math.max(1,n-1);
 let ymin=Infinity,ymax=-Infinity;
 const scan=arr=>{for(let i=0;i<arr.length;i++){const y=arr[i][1];if(y<ymin)ymin=y;if(y>ymax)ymax=y}};
 scan(p);if(preview)scan(preview);
 const span=ymax-ymin||1;
 const X=i=>px+(W-2*px)*(i/den),Y=y=>H-py-(H-2*py)*((y-ymin)/span);
 const poly=(arr,a,b)=>sampleSeries(arr,a,b,W-2*px).map(i=>X(i).toFixed(1)+','+Y(arr[i][1]).toFixed(1)).join(' ');
 const x0=X(lo),x1=X(hi);
 let s='<svg class="miniSvg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">';
 s+='<rect x="'+x0.toFixed(1)+'" y="0" width="'+Math.max(2,x1-x0).toFixed(1)+'" height="'+H+'" fill="'+color+'" fill-opacity=".12"/>';
 if(x0>px+.5)s+='<rect x="0" y="0" width="'+x0.toFixed(1)+'" height="'+H+'" fill="#eef2f8" fill-opacity=".6"/>';
 if(x1<W-px-.5)s+='<rect x="'+x1.toFixed(1)+'" y="0" width="'+(W-x1).toFixed(1)+'" height="'+H+'" fill="#eef2f8" fill-opacity=".6"/>';
 s+='<line x1="'+x0.toFixed(1)+'" y1="0" x2="'+x0.toFixed(1)+'" y2="'+H+'" stroke="'+color+'" stroke-opacity=".55" stroke-dasharray="3 2"/>';
 s+='<line x1="'+x1.toFixed(1)+'" y1="0" x2="'+x1.toFixed(1)+'" y2="'+H+'" stroke="'+color+'" stroke-opacity=".55" stroke-dasharray="3 2"/>';
 s+='<polyline fill="none" stroke="#a6b3ca" stroke-width="1.5" stroke-linejoin="round" points="'+poly(p,0,n-1)+'"/>';
 if(hi>lo)s+='<polyline fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" points="'+poly(p,lo,hi)+'"/>';
 else s+='<circle cx="'+x0.toFixed(1)+'" cy="'+Y(p[lo][1]).toFixed(1)+'" r="3" fill="'+color+'"/>';
 if(preview)s+='<polyline fill="none" stroke="#008b76" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round" points="'+poly(preview,0,n-1)+'"/>';
 if(locked&&n<=400)for(let i=0;i<n;i++)if(locked[i])s+='<rect x="'+(X(i)-2.2).toFixed(1)+'" y="'+(Y(p[i][1])-2.2).toFixed(1)+'" width="4.4" height="4.4" fill="#df922b"/>';
 if(peaks)for(const i of peaks.slice(0,80))s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p[i][1]).toFixed(1)+'" r="2.7" fill="#d9534f" stroke="white" stroke-width=".9"/>';
 if(valleys)for(const i of valleys.slice(0,80))s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p[i][1]).toFixed(1)+'" r="2.7" fill="#008575" stroke="white" stroke-width=".9"/>';
 return s+'</svg>';
}
function activeHandleKey(){return drag?.handle?.key||hoverHandle||''}
function syncHandleHighlight(){
 const hk=activeHandleKey(),h=drag?.handle;
 $('from').classList.toggle('adjusting',hk==='rangeLo'||hk==='rangeMove');
 $('to').classList.toggle('adjusting',hk==='rangeHi'||hk==='rangeMove');
 $('radiusNum').classList.toggle('adjusting',hk==='radiusLeft'||hk==='radiusRight');
 $('leftSize').classList.toggle('adjusting',hk==='edgeLeft');
 $('rightSize').classList.toggle('adjusting',hk==='edgeRight');
 $('smoothLo').classList.toggle('adjusting',hk==='smoothLo'||hk==='smoothMove');
 $('smoothHi').classList.toggle('adjusting',hk==='smoothHi'||hk==='smoothMove');
 $('smoothRadius').classList.toggle('adjusting',hk==='smoothRadLeft'||hk==='smoothRadRight');
 if(D.mode===FOLLOW_POINT)for(const k of ['inner','outer'])$(k+'Count').classList.toggle('adjusting',h?.kind==='follow'?h.inner===(k==='inner'):hk.endsWith(k==='inner'?'Inner':'Outer'));
 if(D.mode===ASYM_FOLLOW)for(const key of Object.keys(asymDefaults))$('asym'+key).classList.toggle('adjusting',hk===key);
}
function handleReadout(h){
 if(h.kind==='follow')return followLabel(h.key)+'　'+D[drag.group][drag.field]+' 点';
 if(h.kind==='radius')return '联动半径　'+D.r+' 点';
 if(h.kind==='range')return '区间　'+(D.lo+1)+' – '+(D.hi+1)+' · '+(D.hi-D.lo+1)+' 点';
 if(h.kind==='edge')return (h.side==='left'?'左侧':'右侧')+'衰减　'+D.edge[h.side+'Size']+' 点';
 if(h.kind==='smooth')return h.part==='radius'?'平滑半径　±'+D.smooth.radius+' 点':'平滑范围　'+(D.smooth.start+1)+' – '+(D.smooth.end+1)+' · '+(D.smooth.end-D.smooth.start+1)+' 点';
 return '';
}
function handleTip(h){
 if(h.kind==='follow')return followLabel(h.key)+' · 拖动调整'+(D.mode===FOLLOW_POINT?'（两侧同步）':'');
 if(h.kind==='radius')return '联动半径 '+D.r+' 点 · 拖动调整'+(D.dir===0?'（两侧同步）':'');
 if(h.kind==='range')return h.part==='move'?'区间 '+(D.lo+1)+' – '+(D.hi+1)+' · 拖动整体平移范围':'拖动调整区间'+(h.part==='lo'?'起点':'终点');
 if(h.kind==='edge')return (h.side==='left'?'左侧':'右侧')+'衰减 '+D.edge[h.side+'Size']+' 点 · 拖动调整';
 if(h.kind==='smooth')return h.part==='radius'?'平滑半径 ±'+D.smooth.radius+' 点 · 拖动调整（两侧同步）':h.part==='move'?'平滑范围 '+(D.smooth.start+1)+' – '+(D.smooth.end+1)+' · 拖动整体平移':'拖动调整平滑'+(h.part==='lo'?'起点':'终点');
 return '';
}
function reachIndex(start,step,count){
 let i=start;
 for(let j=1;j<=count;j++){
  const k=start+step*j;
  if(k<0||k>=D.p.length||D.locked[k])break;
  i=k;
 }
 return i;
}
function nudgeRange(dir,step){
 const d=dir*step;
 if(D.mode>=1&&D.mode<=3){D.r=clamp(D.r+d,1,LIMIT)}
 else if(D.mode===4){
  if(d<0&&D.hi-D.lo<=-2*d){const m=Math.floor((D.lo+D.hi)/2);D.lo=D.hi=m}
  else{D.lo=clamp(D.lo-d,0,D.hi);D.hi=clamp(D.hi+d,D.lo,last())}
  D.idx=clamp(D.idx,D.lo,D.hi);
 }else if(D.mode===FOLLOW_POINT){D.followPoint.inner=clamp(D.followPoint.inner+d,1,LIMIT)}
 else if((D.mode===0||D.mode===5)&&D.smooth.scope==='radius'){D.smooth.radius=clamp(D.smooth.radius+d,1,LIMIT)}
 else if((D.mode===0||D.mode===5)&&D.smooth.scope==='custom'){
  if(d<0&&D.smooth.end-D.smooth.start<=-2*d){const m=Math.floor((D.smooth.start+D.smooth.end)/2);D.smooth.start=D.smooth.end=m}
  else{D.smooth.start=clamp(D.smooth.start-d,0,D.smooth.end);D.smooth.end=clamp(D.smooth.end+d,D.smooth.start,last())}
 }else return;
 update();save();
}
function textWidth(s){
 return Array.from(String(s)).reduce((n,ch)=>n+(ch.charCodeAt(0)>127?12.2:7),0);
}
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
 D.idx=clamp(i,0,last());hover=-1;hoverHandle=null;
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
 $('plot').style.cursor=({edit:'default',pan:'grab',add:'crosshair',select:'crosshair',smoothSelect:'crosshair',box:'crosshair'})[tool];
 $('tip').textContent=({edit:'拖动圆点编辑 · 滚轮缩放 · 按住空格平移',add:'单击图中空白处添加点，按 Esc 退出',pan:'拖动画布平移视图，按 F 复位未锁定轴',select:'横向拖动框选连续点，松开后可整段移动',smoothSelect:'横向拖动框选平滑范围 · 松开后继续编辑 · Esc 取消',box:'拖动框选放大'+(viewLocks.x?' Y 轴':viewLocks.y?' X 轴':'')+' · 松开后继续编辑 · Esc 取消'})[tool];
 $('stats').textContent='X  '+fmt(D.p[0][0])+'  →  '+fmt(D.p[last()][0]);
 if(tool==='edit'&&mode>=1&&mode<=3&&!locked)$('tip').textContent='拖动圆点编辑 · 拖上方手柄调联动半径 · 滚轮缩放';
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
 if(document.activeElement!==$('from'))$('from').value=D.lo+1;
 if(document.activeElement!==$('to'))$('to').value=D.hi+1;
 if(mode===4)boundsDual.set(0,last(),D.lo,D.hi);
 const hk=activeHandleKey();
 $('from').classList.toggle('adjusting',hk==='rangeLo'||hk==='rangeMove');
 $('to').classList.toggle('adjusting',hk==='rangeHi'||hk==='rangeMove');
 $('radiusNum').classList.toggle('adjusting',hk==='radiusLeft'||hk==='radiusRight');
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
 tool='edit';hover=-1;hoverHandle=null;D.mode=m;
 if(m===4&&(D.idx<D.lo||D.idx>D.hi)){D.lo=Math.max(0,D.idx-D.r);D.hi=Math.min(last(),D.idx+D.r)}
 update();save()
}
all('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool==='box'&&tool==='box'?'edit':b.dataset.tool;hover=-1;hoverHandle=null;update()});
all('[data-mode]').forEach(b=>b.onclick=()=>modeSet(+b.dataset.mode));
for(let k of ['inner','outer']){
 const field=$(k+'Count'),range=$(k+'Range');
 bindChargeSlider(range,()=>D.followPoint[k],v=>{D.followPoint[k]=v;update();save()},1,sliderMax,k==='inner'?'followInner':'followOuter');
 field.oninput=()=>{
  if(field.value&&field.validity.valid){D.followPoint[k]=field.valueAsNumber;update();save()}
 };
 field.onblur=()=>{
  if(!field.value||!field.validity.valid)notify('请输入 1 到 50000 的整数');
  field.value=D.followPoint[k]
 };
 field.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')field.blur()};
 bindRangeFocus(field,k==='inner'?'followInner':'followOuter');
}
const asymLabels={leftInner:'左侧同步',rightInner:'右侧同步',leftOuter:'左侧衰减',rightOuter:'右侧衰减'};
function followLabel(key){
 return D.mode===FOLLOW_POINT?(key.endsWith('Inner')?'两侧同步半径':'两侧过渡宽度'):asymLabels[key]
}
for(const [key,label] of Object.entries(asymLabels)){
 const input=$('asym'+key),range=$('asym'+key+'Range');
 input.setAttribute('aria-label',label+'点数');
 bindChargeSlider(range,()=>D.asym[key],v=>{D.asym[key]=v;update();save()},0,sliderMax,'asym:'+key);
 input.oninput=()=>{
  if(input.value&&input.validity.valid){D.asym[key]=input.valueAsNumber;update();save()}
 };
 input.onblur=()=>{
  if(!input.value||!input.validity.valid)notify('请输入 0 到 '+LIMIT+' 的整数');
  input.value=D.asym[key]
 };
 input.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')input.blur()};
 bindRangeFocus(input,'asym:'+key);
}
function renderAsymControls(){
 const hk=activeHandleKey();
 for(const key of Object.keys(asymDefaults)){
  const field=$('asym'+key),range=$('asym'+key+'Range');
  if(document.activeElement!==field)field.value=D.asym[key];
  field.classList.toggle('adjusting',hk===key);
  syncSlider(range,D.asym[key],0,sliderMax);
 }
}
function renderFollowControls(){
 const hk=activeHandleKey();
 for(let k of ['inner','outer']){
  let v=D.followPoint[k],field=$(k+'Count'),range=$(k+'Range');
  const suffix=k==='inner'?'Inner':'Outer';
  field.classList.toggle('adjusting',hk.endsWith(suffix));
  if(document.activeElement!==field)field.value=v;
  syncSlider(range,v,1,sliderMax);
 }
 $('followHint').textContent='拖蓝色方块调同步，绿色菱形调过渡，左右同步。';
 if(tool==='edit')$('tip').textContent='悬停预览范围 · 拖任意点换中心 · B 切换到随点平移'
}
all('[data-dir]').forEach(b=>b.onclick=()=>{D.dir=+b.dataset.dir;update();save()});
for(let [id,key] of [['radius','r'],['strength','strength']])$(id).oninput=e=>{D[key]=+e.target.value;update();save()};
bindRangeFocus($('radiusNum'),'radius');
bindRangeFocus($('radius'),'radius');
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
const boundsDual=mountDualRange($('boundsRange'),{
 step:1,labelLo:'起始序号滑条',labelHi:'结束序号滑条',
 onChange(lo,hi,done){
  D.lo=lo;D.hi=hi;D.idx=clamp(D.idx,lo,hi);
  if(done){reveal();save()}
  update(done);
 },
 onActive(on){rangeFocus=on?'range':null;if(!on)draw()}
});
for(let id of ['from','to']){
 const el=$(id);
 bindRangeFocus(el,'range');
 el.oninput=()=>{
  let lo=$('from').valueAsNumber-1,hi=$('to').valueAsNumber-1;
  if(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>=0&&hi<=last()&&lo<=hi){
   D.lo=lo;D.hi=hi;D.idx=clamp(D.idx,lo,hi);update();save();
  }
 };
 el.onchange=()=>{
  let lo=+$('from').value-1,hi=+$('to').value-1;
  try{rangeCheck(lo,hi);D.lo=lo;D.hi=hi;selectPoint(clamp(D.idx,lo,hi))}catch(e){notify(e.message);update()}
 };
 el.onkeydown=e=>{if(e.key==='Enter')el.blur();if(e.key==='Escape'){update();el.blur()}};
}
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
