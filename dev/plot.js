const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function fmt(v,n=7){return String(Number(v.toPrecision(n)))}
function stepFor(span,n){
 let rough=span/n,base=10**Math.floor(Math.log10(rough));
 return [1,2,2.5,5,10].find(t=>t*base>=rough*.999999)*base;
}
function extent(){
 let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
 for(let l of book.lines)if(l.visible)for(let p of D.compare?[l.p,l.orig]:[l.p])for(let [x,y] of p){
  xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);ymin=Math.min(y,ymin);ymax=Math.max(y,ymax)
 }
 let dy=ymax-ymin||Math.abs(ymin)*.3||2;
 let h=stepFor(dy,6);
 let a=Math.floor((ymin-dy*.10)/h)*h,b=Math.ceil((ymax+dy*.13)/h)*h;
 return [xmin,xmax,a,b]
}
function zoom(k,u=.5,v=.5,yOnly=false){
 const [a,b,c,d]=view;
 let full=extent(),f=(b-a)/(full[1]-full[0]),fy=(d-c)/(full[3]-full[2]);
 const dx=yOnly?0:(b-a)*(1-clamp(k,.0001/f,5/f)),dy=(d-c)*(1-clamp(k,.0001/fy,5/fy));
 if(a+dx*u>=b-dx*(1-u)||c+dy*v>=d-dy*(1-v))return;
 view=[a+dx*u,b-dx*(1-u),c+dy*v,d-dy*(1-v)];hover=-1;draw()
}
function ticks(a,b,n){
 const step=stepFor(b-a,n),res=[],base=Math.ceil(a/step-1e-8);
 for(let i=0;i<n+3;i++){
  let x=(base+i)*step;
  if(x>b+step*1e-8)break;
  res.push(x)
 }
 let digits=clamp(Math.ceil(Math.log10(Math.max(Math.abs(a),Math.abs(b))/step))+3,6,17);
 return res.map(t=>[t,fmt(t,digits)])
}
function draw(clean=false){
 let svg=$('plot'),W=Math.max(290,svg.clientWidth),H=Math.max(180,svg.clientHeight);
 view=applyViewLocks(view||extent());
 const [a,b,c,d]=view;
 let yt=ticks(c,d,Math.max(3,Math.floor(H/52))),L=Math.min(W*.27,Math.max(W<500?35:56,Math.max(...yt.map(t=>t[1].length))*7+18));
 const floating=!clean&&isFollow(D.mode);
 const neighborhood=!clean&&D.mode>=1&&D.mode<=3&&!D.locked[D.idx];
 const hasTop=floating||neighborhood||(!clean&&D.mode===4);
 const smoothCustom=!clean&&!floating&&D.smooth.scope==='custom';
 const smoothRad=!clean&&!floating&&D.smooth.scope==='radius';
 const smoothVisual=smoothCustom||smoothRad;
 const handles=[];
 let R=W-(clean?(W<500?23:44):W<500?40:54),T=floating?70:(!clean&&(D.mode===4||neighborhood))?50:32,B=H-(clean?44:69);
 const X=x=>L+(R-L)*((x-a)/(b-a)),Y=y=>B-(B-T)*((y-c)/(d-c));
 const ux=x=>a+(x-L)/(R-L)*(b-a),uy=y=>c+(B-y)/(B-T)*(d-c);
 const num=v=>clamp(v,-1e6,1e6).toFixed(3);
 let s='<defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#507bff" stop-opacity=".17"/><stop offset="1" stop-color="#507bff" stop-opacity=".015"/></linearGradient><clipPath id="frame"><rect x="'+(L-7)+'" y="'+(T-6)+'" width="'+(R-L+14)+'" height="'+(B-T+12)+'"/></clipPath></defs>';
 s+='<rect width="100%" height="100%" fill="white"/><g fill="#768399" font-size="12" font-family="Segoe UI, Microsoft YaHei, sans-serif">';
 const line=(x,y,u,v,col='#e6ebf3',extra='')=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+col+'" '+extra+'/>';
 const txt=(x,y,t,anchor='middle',ex='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+ex+'>'+esc(t)+'</text>';
 const dot=(x,y,r,fill,stroke='none',sw=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 if(!clean&&D.grid.lines){
  const guides=(low,high,step,base,size,fn)=>{
   const stride=Math.max(1,Math.ceil(9*(high-low)/(size*step)));
   const unit=stride*step,start=Math.ceil((low-base)/unit-1e-10);
   if(!Number.isSafeInteger(start)||!Number.isFinite(unit))return;
   for(let i=0;i<size/9+2;i++){
    let val=(start+i)*unit+base;if(val>high)break;
    if(val>=low)s+=fn(val)
   }
  };
  function drawGuides(axis,low,high,size,fn){
   const r=axisRule(D.grid,axis);
   if(!r.on)return;
   if(!r.list)return guides(low,high,r.step,r.origin,size,fn);
   let prev=-Infinity;
   for(let v of r.list)if(v>=low&&v<=high&&(v-prev)*size/(high-low)>=8){s+=fn(v);prev=v}
  }
  drawGuides('y',c,d,B-T,y=>line(L,Y(y),R,Y(y),'#edf1fc'));
  drawGuides('x',a,b,R-L,x=>line(X(x),T,X(x),B,'#eef3ff'))
 }
 for(let [y,t] of yt)s+=line(L,Y(y),R,Y(y))+txt(L-13,Y(y)+4,t,'end');
 let xt=ticks(a,b,Math.max(2,Math.floor((R-L)/60)));
 if(xt.length>1&&xt.some(t=>t[1].length*7+10>(R-L)/(xt.length-1)))xt=ticks(a,b,Math.max(2,Math.floor((R-L)/125)));
 for(let [x,t] of xt)s+=line(X(x),T,X(x),B,'#e9edf5','stroke-dasharray="4 4"')+txt(clamp(X(x),t.length*3.5+3,W-t.length*3.5-3),B+21,t);
 s+=line(L,T,L,B,'#c8d0dd')+line(L,B,R,B,'#c8d0dd');
 s+=txt(L,16,D.ylabel,'start','fill="#56647a" font-weight="600"')+txt(R+8,H-5,D.xlabel,'end','fill="#56647a" font-weight="600"');
 const previewCenter=floating&&hover>=0&&tool==='edit'&&!drag&&hover!==D.idx;
 const focus=previewCenter?{...D,idx:hover}:D;
 let w=weights(focus),idx=focus.idx,sel=D.p[idx],cx=X(sel[0]),cy=Y(sel[1]),blue=D.color;
 const points=p=>p.map(([x,y])=>num(X(x))+','+num(Y(y))).join(' ');
 const ghost=!clean&&drag?.kind==='edit'&&D.smooth.auto&&D.smooth.power&&drag.raw&&!same(drag.raw,D.p);
 const path=points(ghost?drag.raw:D.p);
 s+='<g clip-path="url(#frame)">';
 let first=w.findIndex(v=>v>0),end=w.findLastIndex(v=>v>0);
 const loCore=floating?w.indexOf(1):neighborhood?idx:D.lo,hiCore=floating?w.lastIndexOf(1):neighborhood?idx:D.hi;
 if(!clean&&(D.mode===4||floating||neighborhood)&&first>=0){
  for(let [lo,hi,rev] of [[first,loCore,false],[hiCore,end,true]]){
   if(hi<=lo)continue;
   if(order()<0)[lo,hi]=[hi,lo];
   const x0=X(D.p[lo][0]),x1=X(D.p[hi][0]);
   if(x1<L||x0>R||x1<=x0)continue;
   const id=rev?'fadeOut':'fadeIn';
   let stops='';
   for(let j=0;j<=16;j++){
    let i=lo+Math.round((hi-lo)*j/16);
    stops+='<stop offset="'+((X(D.p[i][0])-x0)/(x1-x0))+'" stop-color="#416bff" stop-opacity="'+(.016+.104*w[i])+'"/>'
   }
   s+='<defs><linearGradient id="'+id+'">'+stops+'</linearGradient></defs><rect x="'+x0+'" width="'+(x1-x0)+'" y="'+T+'" height="'+(B-T)+'" fill="url(#'+id+')"/>';
  }
 }
 if(!clean&&((first>=0&&end>first)||D.mode===4||drag?.kind==='select')){
  let i=D.mode===4||floating?loCore:first,j=D.mode===4||floating?hiCore:end;
  let l=clamp(X(D.p[i][0]),L,R),r=clamp(X(D.p[j][0]),L,R);
  if(l>r)[l,r]=[r,l];
  if(r>l&&!neighborhood)s+='<rect x="'+l+'" width="'+(r-l)+'" y="'+T+'" height="'+(B-T)+'" fill="#416bff" opacity="'+(D.mode===4||floating?'.12':'.06')+'"/>'+[l,r].map(x=>line(x,T,x,B,'#91abff','stroke-dasharray="4 4"')).join('');
 }
 const smoothDragging=drag?.handle?.kind==='smooth'||drag?.kind==='smoothSelect';
 const smoothActive=smoothHover||smoothDragging||tool==='smoothSelect'||(hoverHandle||'').startsWith('smooth')||rangeFocus==='smooth';
 if(smoothVisual&&smoothActive){
  const sa=smoothCustom?D.smooth.start:Math.max(0,D.idx-D.smooth.radius),sb=smoothCustom?D.smooth.end:Math.min(last(),D.idx+D.smooth.radius);
  let sl=clamp(X(D.p[sa][0]),L,R),sr=clamp(X(D.p[sb][0]),L,R);
  if(sl>sr)[sl,sr]=[sr,sl];
  if(sr>sl)s+='<rect x="'+sl+'" width="'+(sr-sl)+'" y="'+T+'" height="'+(B-T)+'" fill="#079983" opacity=".065"/>'+[sl,sr].map(x=>line(x,T,x,B,'#079983','opacity=".45" stroke-dasharray="3 4"')).join('');
 }
 const shown=book.lines.filter(l=>l.visible);
 if(shown.length===1){
  s=s.replaceAll('#507bff',D.color);
  s+='<polygon points="'+num(X(D.p[0][0]))+','+B+' '+path+' '+num(X(D.p[last()][0]))+','+B+'" fill="url(#fill)"/>';
 }
 for(let l of shown)if(D.compare&&!same(l.orig,l.p))s+='<polyline fill="none" stroke="'+(shown.length===1?'#94a2ba':l.color)+'" opacity=".56" stroke-width="1.8" stroke-dasharray="6 5" points="'+points(l.orig)+'"/>';
 for(let l of shown)if(l!==D){
  s+='<polyline fill="none" stroke="'+l.color+'" opacity="'+(clean?1:.84)+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(clean?2.6:2.1)+'" points="'+points(l.p)+'"/>';
  if(l.p.length<120)for(let [x,y] of l.p)if(x>=a&&x<=b&&y>=c&&y<=d)s+=dot(X(x),Y(y),clean?3.9:2.6,'white',l.color,clean?2:1.6)
 }
 if(!clean)s+=line(cx,T,cx,B,blue,'opacity=".6" stroke-dasharray="4 4"');
 if(!clean&&D.grid.enabled)s+=line(L,cy,R,cy,blue,'opacity=".6" stroke-dasharray="4 4"');
 if(!clean&&drag?.kind==='edit'&&!same(drag.before.p,D.p))s+='<polyline points="'+points(drag.before.p)+'" fill="none" stroke="#667799" opacity=".62" stroke-width="1.6" stroke-dasharray="3 4"/>';
 s+='<polyline fill="none" stroke="'+blue+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="'+path+'"/>';
 let dense=D.p.length>1500&&D.p.reduce((count,[x])=>count+(x>=a&&x<=b),0)>1500;
 let previous=-100;
 D.p.forEach(([x,y],i)=>{
  x=X(x);y=Y(y);if(x<L-5||x>R+5||y<T-5||y>B+5)return;
  if(!clean&&(i===idx||i===hover))return;
  if((dense||Math.abs(x-previous)<9)&&(clean||!D.locked[i]))return;
  previous=x;
  if(!clean&&D.locked[i])s+='<rect x="'+(x-4)+'" y="'+(y-4)+'" width="8" height="8" rx="2" fill="#df922b" stroke="white"/>';
  else if(!clean&&w[i]>0&&w[i]<1)s+=dot(x,y,3.9,blue,blue,1.5)+'<circle cx="'+x+'" cy="'+y+'" r="3.2" fill="white" fill-opacity="'+(1-w[i])+'"/>';
  else s+=dot(x,y,3.9,!clean&&w[i]?blue:'white',blue,2);
 });
 const preview=!clean&&(smoothHover||smoothDragging)&&!$('smoothOnce').disabled;
 if(preview||ghost){
  let next;
  try{next=ghost?D.p:previewEdit(smoothPoints(D.p,D,false,w),book,{follow:true}).lines[book.active].p}catch{next=D.p}
  s+='<polyline stroke="#008b76" fill="none" stroke-width="2.5" stroke-dasharray="6 4" points="'+points(next)+'"/>';
  if(next.length<250)next.forEach(([x,y],i)=>{if(y!==(ghost?drag.raw:D.p)[i][1])s+=dot(X(x),Y(y),3.5,'white','#008b76')})
 }
 s+='</g>';
 if(!clean){
  const hk=activeHandleKey();
  if(floating&&first>=0){
   const level=34,ff=focus.followFade||followFadeDefaults,isAsym=D.mode===ASYM_FOLLOW;
   const negKey=-order()<0?'left':'right',posKey=order()<0?'left':'right';
   const reachLo=reachIndex(idx,-1,isAsym?focus.asym[negKey+'Inner']+focus.asym[negKey+'Outer']:focus.followPoint.inner+focus.followPoint.outer);
   const reachHi=reachIndex(idx,1,isAsym?focus.asym[posKey+'Inner']+focus.asym[posKey+'Outer']:focus.followPoint.inner+focus.followPoint.outer);
   const strNeg=(isAsym?ff[negKey+'Strength']:ff.strength)/100,strPos=(isAsym?ff[posKey+'Strength']:ff.strength)/100;
   const strip=[];
   const pushSeg=(lo,hi)=>{
    const steps=Math.max(1,Math.min(hi-lo,100));
    for(let j=0;j<=steps;j++){
     const i=lo+Math.round((hi-lo)*j/steps);
     strip.push(clamp(X(D.p[i][0]),L,R)+','+(T-11-w[i]*23))
    }
   };
   if(reachLo<loCore){
    pushSeg(reachLo,loCore-1);
    strip.push(clamp(X(D.p[loCore][0]),L,R)+','+(T-11-strNeg*23));
   }
   pushSeg(loCore,hiCore);
   if(hiCore<reachHi){
    strip.push(clamp(X(D.p[hiCore][0]),L,R)+','+(T-11-strPos*23));
    pushSeg(hiCore+1,reachHi);
   }
   const x1=clamp(X(D.p[reachLo][0]),L,R),x2=clamp(X(D.p[reachHi][0]),L,R);
   if(x2!==x1)s+='<g id="followPreview" pointer-events="none"><polygon points="'+x1+','+T+' '+strip.join(' ')+' '+x2+','+T+'" fill="#e0e9ff"/><polyline fill="none" stroke="#7498fa" stroke-width="1.8" points="'+strip.join(' ')+'"/>'+line(clamp(X(D.p[loCore][0]),L,R),T-level,clamp(X(D.p[hiCore][0]),L,R),T-level,'#325fee','stroke-width="3" stroke-linecap="round"')+(cx>=L&&cx<=R?dot(cx,T-level,4,'#325fee','white',1.5):'')+'</g>';
   if(tool==='edit'){
    // Separate the two rows even when a side has zero width.
    for(const inner of [true,false]){
     let left=inner?loCore:reachLo,right=inner?hiCore:reachHi;
     if(order()<0)[left,right]=[right,left];
     const l=X(D.p[left][0]),r=X(D.p[right][0]),y=T-(inner?34:11);
     for(const dir of [-1,1]){
      const i=dir<0?left:right,anchor=dir<0?l:r;
      if(anchor<L-1||anchor>R+1)continue;
      const x=anchor+dir*Math.max(0,(26-(r-l))/2);
      const key=(dir<0?'left':'right')+(inner?'Inner':'Outer');
      const color=inner?'#325fee':'#008575';
      const active=drag?.handle?.kind==='follow'&&(D.mode===FOLLOW_POINT?drag.handle.inner===inner:drag.handle.key===key);
      const lit=active||(D.mode===FOLLOW_POINT?(hk.endsWith(inner?'Inner':'Outer')||rangeFocus===(inner?'followInner':'followOuter')):(hk===key||rangeFocus==='asym:'+key));
      if(!previewCenter)handles.push({kind:'follow',key,dir:dir*order(),inner,x,y,i,rx:12,ry:11.5});
      const jointY=T-11-23*w[i];
      s+=line(anchor,jointY,x,y,color,'stroke-width="1.5"');
      if(!inner)s+=line(anchor,T,anchor,B,color,'stroke-dasharray="3 5" opacity=".36"');
      if(lit)s+=line(anchor,T,anchor,B,color,'stroke-width="'+(active?1.6:1.2)+'" opacity="'+(active?1:.55)+'"');
      s+='<g data-handle="'+key+'" transform="translate('+x+' '+y+')" opacity="'+(previewCenter?'.6':'1')+'"><title>'+followLabel(key)+' · 拖动调整</title>';
      if(lit)s+=dot(0,0,11,color+(active?'33':'20'));
      s+=(inner?'<rect x="-8" y="-8" width="16" height="16" rx="4"':'<rect x="-7" y="-7" width="14" height="14" rx="3" transform="rotate(45)"')+' fill="'+color+'" stroke="white" stroke-width="1.5"/><path d="M-1.6 -3v6M1.6 -3v6" stroke="white" stroke-linecap="round" stroke-width="1.4"/></g>'
     }
    }
   }
  }
  if(neighborhood){
   const rLeft=D.dir<=0?reachIndex(idx,-1,D.r):idx,rRight=D.dir>=0?reachIndex(idx,1,D.r):idx;
   const strip=[];
   for(const [lo,hi] of [[rLeft,idx],[idx,rRight]]){
    const steps=Math.max(1,Math.min(hi-lo,100));
    for(let j=0;j<=steps;j++){
     const i=lo+Math.round((hi-lo)*j/steps);
     strip.push(clamp(X(D.p[i][0]),L,R)+','+(T-2-w[i]*24))
    }
   }
   const sx1=clamp(X(D.p[rLeft][0]),L,R),sx2=clamp(X(D.p[rRight][0]),L,R);
   if(sx2!==sx1)s+='<g id="radiusPreview" pointer-events="none"><polygon points="'+sx1+','+(T-1)+' '+strip.join(' ')+' '+sx2+','+(T-1)+'" fill="#e0e9ff"/><polyline fill="none" stroke="#7498fa" stroke-width="1.8" stroke-linejoin="round" points="'+strip.join(' ')+'"/>'+(cx>=L&&cx<=R?dot(cx,T-26,3.5,'#325fee','white',1.5):'')+'</g>';
   if(tool==='edit'){
    const active=drag?.handle?.kind==='radius';
    const lit=active||hk==='radiusLeft'||hk==='radiusRight'||rangeFocus==='radius';
    for(const step of [-1,1]){
     if(D.dir&&D.dir!==step)continue;
     const i=step<0?rLeft:rRight;
     if(i===idx)continue;
     const anchor=X(D.p[i][0]);
     if(anchor<L-1||anchor>R+1)continue;
     const screenDir=Math.sign(anchor-cx)||step*order();
     const x=anchor+screenDir*Math.max(0,11-Math.abs(anchor-cx));
     const y=T-13,key=step<0?'radiusLeft':'radiusRight';
     handles.push({kind:'radius',key,step,x,y,i,rx:11.5,ry:11.5});
     s+=line(anchor,T-2-w[i]*24,x,y,'#325fee','stroke-width="1.4" opacity=".8"');
     s+=line(anchor,T,anchor,B,'#325fee',lit?'stroke-width="'+(active?1.6:1.2)+'" opacity="'+(active?1:.55)+'"':'stroke-dasharray="4 4" opacity=".32"');
     s+='<g data-handle="'+key+'" transform="translate('+x+' '+y+')"><title>联动半径 '+D.r+' 点 · 拖动调整'+(D.dir===0?'（两侧同步）':'')+'</title>';
     if(lit)s+=dot(0,0,10.5,'#325fee'+(active?'33':'20'));
     s+='<rect x="-6.5" y="-8.5" width="13" height="17" rx="4" fill="#325fee" stroke="white" stroke-width="1.5"/><path d="M-1.5 -3v6M1.5 -3v6" stroke="white" stroke-linecap="round" stroke-width="1.3"/></g>'
    }
   }
  }
  if(D.mode===4){
   const y=T-13,x1=X(D.p[D.lo][0]),x2=X(D.p[D.hi][0]),loX=Math.min(x1,x2),hiX=Math.max(x1,x2);
   const l=clamp(loX,L,R),r=clamp(hiX,L,R);
   for(let [lo,hi] of [[first,D.lo],[D.hi,end]]){
    if(lo<0||hi<=lo)continue;
    const fx1=X(D.p[lo][0]),fx2=X(D.p[hi][0]);
    if(Math.max(fx1,fx2)<L||Math.min(fx1,fx2)>R)continue;
    let pts=[];
    for(let j=0;j<=Math.min(100,hi-lo);j++){
     let i=lo+Math.round((hi-lo)*j/Math.min(100,hi-lo));
     pts.push(clamp(X(D.p[i][0]),L,R)+','+(y+(1-w[i])*11))
    }
    s+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#829ef6" stroke-width="2"/>';
   }
   if(loX<=R&&hiX>=L){
    const moveActive=drag?.handle?.key==='rangeMove',moveLit=moveActive||hk==='rangeMove'||rangeFocus==='range';
    s+=line(l,y,r,y,moveLit?'#1e4be0':'#557bff','stroke-width="'+(moveLit?4:3)+'"');
    const tag=(D.lo+1)+' – '+(D.hi+1),tw=tag.length*7+16;
    if(r-l>tw+20){
     s+='<g data-handle="rangeMove" style="cursor:'+(moveActive?'grabbing':'grab')+'"><title>拖动整体平移区间</title><rect x="'+((r+l-tw)/2)+'" y="'+(y-10)+'" width="'+tw+'" height="20" fill="'+(moveLit?'#1e4be0':'#325fee')+'" rx="5"/>'+txt((r+l)/2,y+4,tag,'middle','fill="white" font-weight="600"')+'</g>';
    }
   }
   if(tool==='edit'){
    for(const [part,key,i,x] of [['lo','rangeLo',D.lo,x1],['hi','rangeHi',D.hi,x2]]){
     if(x<L-1||x>R+1)continue;
     handles.push({kind:'range',part,key,x,y,i,rx:11,ry:11});
     const active=drag?.handle?.key===key,lit=active||hk===key||hk==='rangeMove'||rangeFocus==='range';
     if(active)s+=line(x,T,x,B,'#325fee','stroke-width="1.6"');
     s+='<g data-handle="'+key+'" transform="translate('+x+' '+y+')"><title>拖动调整区间'+(part==='lo'?'起点':'终点')+'</title>';
     if(lit)s+=dot(0,0,11,'#325fee'+(active?'33':'1e'));
     s+='<rect x="-6" y="-9" width="12" height="18" fill="#325fee" rx="4" stroke="white" stroke-width="1.3"/><path d="M-1.4 -4v8M1.4 -4v8" stroke="white" stroke-width="1.3" stroke-linecap="round"/></g>';
    }
    for(const side of ['left','right']){
     if(!sideOn(D.edge,side))continue;
     const dir=side==='left'?-1:1,bound=dir<0?D.lo:D.hi;
     if(D.locked[bound])continue;
     const i=reachIndex(bound,dir,D.edge[side+'Size']);
     if(i===bound)continue;
     const anchor=X(D.p[i][0]),boundX=X(D.p[bound][0]);
     if(anchor<L-1||anchor>R+1)continue;
     const screenDir=Math.sign(anchor-boundX)||dir*order();
     const ex=anchor+screenDir*Math.max(0,18-Math.abs(anchor-boundX)),ey=T-2;
     const key=side==='left'?'edgeLeft':'edgeRight';
     handles.push({kind:'edge',side,dir,key,x:ex,y:ey,i,bound,rx:11,ry:11});
     const active=drag?.handle?.key===key,lit=active||hk===key||rangeFocus===key;
     s+=line(anchor,T-2,ex,ey,'#008575','stroke-width="1.4"');
     s+=line(anchor,T,anchor,B,'#008575',lit?'stroke-width="'+(active?1.6:1.2)+'" opacity="'+(active?1:.55)+'"':'stroke-dasharray="3 5" opacity=".35"');
     s+='<g data-handle="'+key+'" transform="translate('+ex+' '+ey+')"><title>'+(side==='left'?'左侧':'右侧')+'衰减 '+D.edge[side+'Size']+' 点 · 拖动调整</title>';
     if(lit)s+=dot(0,0,10,'#008575'+(active?'33':'20'));
     s+='<rect x="-6" y="-6" width="12" height="12" rx="2.5" transform="rotate(45)" fill="#008575" stroke="white" stroke-width="1.4"/><path d="M-1.3 -2.6v5.2M1.3 -2.6v5.2" stroke="white" stroke-linecap="round" stroke-width="1.2"/></g>';
    }
    if(loX<=R&&hiX>=L&&r-l>22){
     handles.push({kind:'range',part:'move',key:'rangeMove',x1:l+10,x2:r-10,y,ry:10});
    }
   }else if(loX<=R&&hiX>=L){
    for(let x of [x1,x2])if(x>=L&&x<=R)s+='<rect x="'+(x-6)+'" y="'+(y-9)+'" width="12" height="18" fill="#325fee" rx="4"/>'+line(x,y-4,x,y+4,'white','stroke-width="1.5"');
   }
  }
  if(preview||smoothVisual||(D.smooth.auto&&D.smooth.power)){
   const mask=smoothMask(focus,w,!preview&&D.smooth.auto);
   let lo=-1;
   for(let j=0;j<=mask.length;j++){
    if(mask[j]&&lo<0)lo=j;
    if(!mask[j]&&lo>=0){
     let x1=X(D.p[lo][0]),x2=X(D.p[j-1][0]);
     if(x1>x2)[x1,x2]=[x2,x1];
     if(x2>=L&&x1<=R)s+=line(clamp(x1-3,L,R),B-2,clamp(x2+3,L,R),B-2,'#079983','stroke-width="3" stroke-linecap="round"');
     lo=-1
    }
   }
  }
  if(smoothVisual&&tool==='edit'){
   const sy=B-3;
   if(smoothCustom){
    const sa=D.smooth.start,sb=D.smooth.end,xa=X(D.p[sa][0]),xb=X(D.p[sb][0]);
    const sLo=Math.min(xa,xb),sHi=Math.max(xa,xb),cl=clamp(sLo,L,R),cr=clamp(sHi,L,R);
    if(sLo<=R&&sHi>=L)s+=line(cl,sy,cr,sy,'#079983','stroke-width="'+(smoothActive?4:3)+'" opacity=".7" stroke-linecap="round"');
    const gap=sHi-sLo,pad=Math.max(0,(18-gap)/2);
    for(const [part,key,i,anchor,dir] of [['lo','smoothLo',sa,xa,-order()],['hi','smoothHi',sb,xb,order()]]){
     if(anchor<L-1||anchor>R+1)continue;
     const hx=anchor+dir*pad;
     handles.push({kind:'smooth',part,key,x:hx,y:sy,i,rx:11,ry:10});
     const active=drag?.handle?.key===key,lit=active||hk===key||hk==='smoothMove'||rangeFocus==='smooth';
     if(active)s+=line(anchor,T,anchor,B,'#079983','stroke-width="1.6"');
     s+='<g data-handle="'+key+'" transform="translate('+hx+' '+sy+')"><title>拖动调整平滑'+(part==='lo'?'起点':'终点')+'</title>';
     if(lit)s+=dot(0,0,9.5,'#079983'+(active?'33':'20'));
     s+='<rect x="-5.5" y="-7.5" width="11" height="15" rx="3.5" fill="#079983" stroke="white" stroke-width="1.3"/><path d="M-1.3 -3v6M1.3 -3v6" stroke="white" stroke-width="1.2" stroke-linecap="round"/></g>';
    }
    if(sLo<=R&&sHi>=L&&cr-cl>20){
     const tag=(sa+1)+' – '+(sb+1),tw=tag.length*7+14;
     if(smoothActive&&drag?.handle?.kind!=='smooth'&&cr-cl>tw+22)s+='<rect x="'+((cl+cr-tw)/2)+'" y="'+(sy-9)+'" width="'+tw+'" height="18" rx="5" fill="#079983" pointer-events="none"/>'+txt((cl+cr)/2,sy+4,tag,'middle','fill="white" font-size="11" font-weight="600" pointer-events="none"');
     handles.push({kind:'smooth',part:'move',key:'smoothMove',x1:cl+9,x2:cr-9,y:sy,ry:9});
    }
   }else if(smoothRad){
    const sa=Math.max(0,D.idx-D.smooth.radius),sb=Math.min(last(),D.idx+D.smooth.radius);
    const xa=X(D.p[sa][0]),xb=X(D.p[sb][0]),sLo=Math.min(xa,xb),sHi=Math.max(xa,xb);
    if(sLo<=R&&sHi>=L)s+=line(clamp(sLo,L,R),sy,clamp(sHi,L,R),sy,'#079983','stroke-width="'+(smoothActive?4:3)+'" opacity=".7" stroke-linecap="round"');
    if(cx>=L&&cx<=R)s+=dot(cx,sy,3,'#079983','white',1);
    const active=drag?.handle?.kind==='smooth'&&drag.handle.part==='radius';
    const lit=active||hk==='smoothRadLeft'||hk==='smoothRadRight'||rangeFocus==='smooth';
    for(const step of [-1,1]){
     const i=step<0?sa:sb;
     if(i===D.idx)continue;
     const anchor=X(D.p[i][0]);
     if(anchor<L-1||anchor>R+1)continue;
     const key=step<0?'smoothRadLeft':'smoothRadRight';
     handles.push({kind:'smooth',part:'radius',key,step,x:anchor,y:sy,i,rx:11,ry:10});
     if(active)s+=line(anchor,T,anchor,B,'#079983','stroke-width="1.6"');
     s+='<g data-handle="'+key+'" transform="translate('+anchor+' '+sy+')"><title>平滑半径 ±'+D.smooth.radius+' 点 · 拖动调整</title>';
     if(lit)s+=dot(0,0,9.5,'#079983'+(active?'33':'20'));
     s+='<rect x="-5.5" y="-5.5" width="11" height="11" rx="2.5" transform="rotate(45)" fill="#079983" stroke="white" stroke-width="1.3"/><path d="M-1.2 -2.4v4.8M1.2 -2.4v4.8" stroke="white" stroke-width="1.2" stroke-linecap="round"/></g>';
    }
   }
  }
  if(cx>=L-1&&cx<=R+1&&cy>=T-1&&cy<=B+1){
   let color=D.locked[idx]?'#ca8122':blue;
   s+=dot(cx,cy,13,color+'22')+dot(cx,cy,7.3,color,'white',2.5);
  }
  let k=hover>=0?hover:idx,[x,y]=D.p[k],px=X(x),py=Y(y);
  if(drag?.handle||drag?.kind==='select'||drag?.kind==='smoothSelect'){
   const h=drag.handle,live=h?handles.find(v=>v.key===h.key)||h:null;
   const t=h?handleReadout(h):drag.kind==='smoothSelect'?'平滑范围　'+(D.smooth.start+1)+' – '+(D.smooth.end+1)+' · '+(D.smooth.end-D.smooth.start+1)+' 点':'区间　'+(D.lo+1)+' – '+(D.hi+1)+' · '+(D.hi-D.lo+1)+' 点';
   const isTeal=h&&(h.kind==='edge'||h.kind==='smooth'||(h.kind==='follow'&&!h.inner))||drag.kind==='smoothSelect';
   const isBottom=h?.kind==='smooth';
   const tw=Math.min(W-8,textWidth(t)+22),th=22;
   const margin=isBottom?L:Math.min(W-tw-4,L+12+textWidth(D.ylabel));
   const refX=live?(live.part==='move'?(live.x1+live.x2)/2:live.x):(drag.kind==='smoothSelect'?(X(D.p[D.smooth.start][0])+X(D.p[D.smooth.end][0]))/2:(X(D.p[D.lo][0])+X(D.p[D.hi][0]))/2);
   const tx=clamp(refX,tw/2+margin,W-tw/2-4),ty=isBottom?Math.max(T+14,B-27):12;
   s+='<g fill="'+(isTeal?'#008575':blue)+'"><rect x="'+(tx-tw/2)+'" y="'+(ty-th/2)+'" width="'+tw+'" height="'+th+'" rx="7"/>'+txt(tx,ty+4,t,'middle','fill="white" font-weight="600"')+'</g>';
  }else if(px>=L-1&&px<=R+1&&py>=T-1&&py<=B+1){
   if(k!==idx)s+=dot(px,py,6.2,blue,'white');
   const t=(floating?'#'+(idx+1)+'　':'')+'X  '+fmt(x)+'　 Y  '+displayY(y,9);
   const tw=Math.min(W-8,t.length*7+21),th=floating?21:30;
   const margin=floating?Math.min(W-tw-4,L+12+D.ylabel.length*10):4;
   const tx=clamp(px,tw/2+margin,W-tw/2-4);
   const ty=floating?12:py<(hasTop?T+46:47)?py+31:py-31;
   s+='<g fill="'+(k===idx?blue:'#273752')+'"><rect x="'+(tx-tw/2)+'" y="'+(ty-th/2)+'" width="'+tw+'" height="'+th+'" rx="7"/>';
   if(!floating&&Math.abs(tx-px)<tw/2-9)s+='<path d="M'+(px-6)+' '+(ty+(ty>py?-14:14))+'h12l-6 '+(ty>py?-6:6)+'z"/>';
   s+=txt(tx,ty+4,t,'middle','fill="white" font-weight="600"')+'</g>';
  }
 }
 s+='</g>';
 if(clean){
  if(shown.length>1){
   let x=16,y=H+17;
   for(let l of shown){
    const width=Array.from(l.name).reduce((n,ch)=>n+(ch.charCodeAt(0)>127?13:9),0);
    const cell=Math.min(width+55,W-26);
    if(x+cell>W&&x>16){y+=25;x=16}
    s+=line(x,y-4,x+22,y-4,l.color,'stroke-width="3"')+txt(x+29,y,l.name,'start','font-size="12" font-family="Segoe UI, Microsoft YaHei, sans-serif" fill="#344369"'+(width>cell-55?' textLength="'+(cell-55)+'" lengthAdjust="spacingAndGlyphs"':''));
    x+=cell
   }
   H=y+15;
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+s+'</svg>'
 }
 const full=extent(),zx=(full[1]-full[0])/(b-a),zy=(full[3]-full[2])/(d-c);
 const outsideX=viewLocks.x&&(b<full[0]||a>full[1]);
 const outsideY=viewLocks.y&&(d<full[2]||c>full[3]);
 if(outsideX||outsideY){
  const axes=outsideX&&outsideY?'X、Y':outsideX?'X':'Y';
  s+=txt((L+R)/2,(T+B)/2,'数据在视图外，解锁 '+axes+' 轴后按 F 复位','middle','font-size="12" fill="#526079"')
 }
 geom={L,R,T,B,W,X,Y,ux,uy,handles};
 geom.rails=['x','y'].map(axis=>axisRail(axis,geom,full));
 svg.innerHTML=s+geom.rails.map(r=>renderRail(r,full)).join('');
 if(floating&&tool==='edit'&&!drag&&!smoothHover){
  const hint=D.mode===FOLLOW_POINT?'拖一侧，两侧同步':'拖方块调同步 · 拖菱形调衰减';
  $('tip').textContent=focus.locked[idx]?'第 '+(idx+1)+' 点已锁定，请拖动其他点':(previewCenter?'预览':'当前')+'第 '+(idx+1)+' 点 · 同步 '+(hiCore-loCore+1)+' 点 · 过渡 '+(loCore-first+end-hiCore)+' 点 · '+hint
 }
 if(hoverHandle&&!drag&&!smoothHover){
  const hh=handles.find(v=>v.key===hoverHandle);
  if(hh)$('tip').textContent=handleTip(hh);
 }
 const pct=z=>fmt(100*z,3)+'%';
 $('percent').textContent=Math.abs(zx-zy)<1e-6?pct(zx):Math.abs(zy-1)<1e-6?'X '+pct(zx):Math.abs(zx-1)<1e-6?'Y '+pct(zy):pct(zx)+' / '+pct(zy);
 $('percent').title='X '+pct(zx)+'　Y '+pct(zy);
 if(!D.smooth.auto)$('stats').textContent='X '+fmt(a,6)+' – '+fmt(b,6)+'　 Y '+fmt(c,6)+' – '+fmt(d,6);
}
function reveal(){
 if(!geom||!view)return;
 let [x,y]=D.p[D.idx],[a,b,c,d]=view;
 if((!viewLocks.x&&(x<a||x>b))||(!viewLocks.y&&(y<c||y>d)))view=null;
}
