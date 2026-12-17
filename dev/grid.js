// One coordinate finalizer for edits, drag previews, and explicit realignment.
// All geometric operations, including propagation, work on the unquantized points.
function lowerBound(sorted,v){
 let lo=0,hi=sorted.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(sorted[mid]<v)lo=mid+1;else hi=mid}
 return lo
}
function gridValue(k,step,origin){
 const places=v=>{const [s,e]=String(v).split('e');return Math.max(0,(s.split('.')[1]||'').length-Number(e||0))};
 const n=Math.max(places(step),places(origin)),m=10**n;
 if(n<=15&&Math.max(Math.abs(k*step*m),Math.abs(origin*m))<Number.MAX_SAFE_INTEGER/2)
  return (Math.round(step*m)*k+Math.round(origin*m))/m;
 const value=k*step+origin;
 return n<=100&&Math.abs(value)<1e21?Number(value.toFixed(n)):round(value)
}
function axisRule(g,axis){
 const x=axis==='x';
 return {on:x?g.xOn:g.enabled,step:x?g.xStep:g.step,origin:x?g.xOrigin:g.origin,
  list:g[axis+'Kind']==='list'?g[axis+'List']:null,rule:g[axis+'Rule']}
}
function alignValue(v,{step,origin,list,rule}){
 if(list){
  const j=lowerBound(list,v);
  if(!j)return list[0];
  if(j===list.length)return list.at(-1);
  const a=list[j-1],b=list[j];
  const eps=4*Number.EPSILON*Math.max(Math.abs(v),Math.abs(a),Math.abs(b));
  if(v===b||Math.abs(v-b)<=Math.min(eps,(b-a)/4))return b;
  if(Math.abs(v-a)<=Math.min(eps,(b-a)/4))return a;
  return rule==='ceil'?b:rule==='floor'?a:v-a<b-v-eps?a:b
 }
 const pos=(v-origin)/step,nearest=Math.round(pos);
 check(Number.isSafeInteger(nearest),'网格步长过小，无法准确区分相邻网格，请增大步长');
 const eps=Math.min(1e-7,Number.EPSILON*4*Math.max(1,Math.abs(pos),Math.abs(v/step),Math.abs(origin/step)));
 const k=Math.abs(pos-nearest)<=eps?nearest:rule==='floor'?Math.floor(pos):rule==='ceil'?Math.ceil(pos):
  Math.sign(pos)*Math.floor(Math.abs(pos)+.5+eps);
 return gridValue(k,step,origin)
}
function gridLabel(g,axis){
 const a=axisRule(g,axis);
 return axis.toUpperCase()+' '+(a.list?a.list.length+' 档':a.step)
}
function finalizeEdit(before,raw,{preserve=false,bypass=false,follow=false,force=null,grid=null}={}){
 capacity(raw.lines);
 if(preserve)return {next:raw,changed:0};
 const next={active:raw.active,lines:raw.lines.map(l=>({...l}))};
 const source=next.lines[next.active],settings=grid||source.grid;
 if(follow)propagate(before,next);
 let changed=0,adjusted=0,linesChanged=0,otherPoints=0;
 for(const [li,l] of next.lines.entries()){
  const prior=before.lines[li],active=li===next.active;
  if(!prior)continue;
  const policy=active||settings.crossGrid!=='own'?settings:l.grid;
  const doSnap=!bypass&&(active||settings.crossGrid!=='off');
  const xRule=axisRule(policy,'x'),yRule=axisRule(policy,'y');
  const old=prior.p,resized=l.p.length!==old.length;
  // Match by the ordered X key on insertion/deletion, so later rows don't shift onto a grid.
  const byX=resized?new Map(old.map(v=>[v[0],v])):null;
  let out=null,count=0;
  for(let i=0;i<l.p.length;i++){
   const v=l.p[i],prev=resized?byX.get(v[0]):old[i];
   const request=force&&active&&i>=force.lo&&i<=force.hi;
   const editX=request?force.x:!prev||v[0]!==prev[0],editY=request?force.y:!prev||v[1]!==prev[1];
   if(!editX&&!editY)continue;
   let [x,y]=v;
   if(doSnap&&!l.locked[i]&&(request||!prev||!active||policy.linked||l.idx===i)){
    if(editX&&xRule.on)x=alignValue(x,xRule);
    if(editY&&yRule.on)y=alignValue(y,yRule)
   }
   if(x!==v[0]||y!==v[1]){
    if(!out)out=l.p.slice();
    out[i]=[x,y];adjusted++
   }
   if(!prev||x!==prev[0]||y!==prev[1])count++
  }
  if(out)l.p=out;
  if(active||count||resized){
   try{
    verify(l.p);
    check(Math.sign(l.p[1][0]-l.p[0][0])===Math.sign(old[1][0]-old[0][0]),'X 不能越过相邻点')
   }catch(e){
    throw Error('「'+l.name+'」'+e.message+(out&&xRule.on?'。请减小 X 步长或调整吸附值。':''))
   }
  }
  if(!active&&count){linesChanged++;otherPoints+=count}
  changed+=count
 }
 let message='';
 if(follow&&linesChanged)message='联动更新 '+linesChanged+' 条折线，共 '+otherPoints+' 个点';
 if(adjusted&&!changed)message='吸附后坐标不变，可减小步长';
 return {next,changed,adjusted,message}
}
function previewEdit(points,snapshot=book,opts={}){
 const raw={...book,lines:book.lines.map((l,i)=>i===book.active?{...l,p:points}:l)};
 return finalizeEdit(snapshot,raw,opts).next
}
