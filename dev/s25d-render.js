(function(M){
 'use strict';
 const FONT='11px "Segoe UI","Microsoft YaHei UI",sans-serif';
 const FONT_B='600 11px "Segoe UI","Microsoft YaHei UI",sans-serif';
 let offCv=null,xyCache=null,histCache=null,lutCache={name:'',arr:null};
 function getLut(name){
  if(lutCache.name===name&&lutCache.arr)return lutCache.arr;
  const arr=new Uint8Array(256*3);
  for(let i=0;i<256;i++){const c=M.sampleMap(name,i/255);arr[i*3]=c[0];arr[i*3+1]=c[1];arr[i*3+2]=c[2]}
  lutCache={name,arr};return arr;
 }
 function hexRgb(hex){
  const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex||'');
  return m?[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]:[50,95,238];
 }
 function visibleSurfaces(){
  return M.book?M.visibleSurfaces25(M.book,M.stackMode):(M.S?[M.S]:[]);
 }
 function scopeRamp(isX,t){
  const c0=isX?[172,198,253]:[146,222,210]; // front = light
  const c1=isX?[76,118,232]:[26,152,136];   // mid
  const c2=isX?[16,42,122]:[0,68,58];       // back = dark
  const u=clamp(t,0,1);
  const [a,b,f]=u<.5?[c0,c1,u*2]:[c1,c2,(u-.5)*2];
  return [Math.round(a[0]+(b[0]-a[0])*f),Math.round(a[1]+(b[1]-a[1])*f),Math.round(a[2]+(b[2]-a[2])*f)];
 }

 function prep(id){
  const cv=$(id);
  if(!cv)return null;
  const r=cv.getBoundingClientRect();
  if(r.width<24||r.height<24)return null;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const pw=Math.round(r.width*dpr),ph=Math.round(r.height*dpr);
  if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  const ctx=cv.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,r.width,r.height);
  return {ctx,W:r.width,H:r.height,cv};
 }
 function niceZBounds(st){
  const span=st.zmax-st.zmin||Math.abs(st.zmin)*.3||2;
  const h=stepFor(span,5);
  return [Math.floor((st.zmin-span*.1)/h)*h,Math.ceil((st.zmax+span*.12)/h)*h];
 }
 function zBounds(st){
  if(M.drag?.zRange)return M.drag.zRange;
  if(M.zLock)return M.zLock;
  if(M.zView)return M.zView;
  return niceZBounds(st);
 }
 M.niceZBounds=niceZBounds;
 M.zBounds=zBounds;
 function getSmoothPreview(s,w,axis){
  const allUnpinned=!s.smooth.keepCenter&&(s.smooth.scope==='all'||(s.smooth.scope==='affected'&&s.mode==='all'));
  const key=[M.book?.active??0,allUnpinned?-1:s.ix,allUnpinned?-1:s.iy,s.mode,s.scope,s.linkXY,s.shape,s.angle,s.innerX,s.innerY,s.outerX,s.outerY,s.rx,s.ry,s.x0,s.x1,s.y0,s.y1,s.boxFade,s.smooth.method,s.smooth.scope,s.smooth.power,s.smooth.keepCenter,s.smooth.keepEdge,s.snap.on,s.snap.step,axis||''].join('|');
  if(M.smCache&&M.smCache.key===key&&M.smCache.z===s.z&&M.smCache.locked===s.locked)return M.smCache;
  const mask=M.smoothMask25(s,w,axis);
  const next=s.smooth.power?M.applySnapZ(M.smoothZ(s.z,s,w,axis),s.z,s,false):s.z.slice();
  let changed=0,maxD=0,maxIdx=-1,sumSq=0;
  for(let i=0;i<s.z.length;i++){
   const d=Math.abs(next[i]-s.z[i]);
   if(d>0){changed++;sumSq+=d*d;if(d>maxD){maxD=d;maxIdx=i}}
  }
  const rms=changed?Math.sqrt(sumSq/changed):0;
  return M.smCache={key,z:s.z,locked:s.locked,next,mask,changed,maxD,maxIdx,rms};
 }
 M.getSmoothPreview=getSmoothPreview;
 function smoothIconSvg(method,keep){
  const p=method==='round'&&keep?'M2 20 C16 20 17 4 30 4 S44 20 58 20'
   :method==='round'?'M2 20 C15 20 21 10 30 10 S45 20 58 20'
   :method==='despike'?'M2 20 Q30 15 58 20'
   :method==='median'?'M2 20 L18 18 30 17 42 18 58 20'
   :method==='bilateral'?'M2 20 H18 C22 20 22 6 30 6 C38 6 38 20 42 20 H58'
   :method==='gaussian'?'M2 20 C12 20 18 9 30 9 C42 9 48 20 58 20'
   :'M2 20 L18 17 30 9 42 17 58 20';
  return '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M2 20L18 18 30 4 42 18 58 20" stroke="#98a6be" stroke-width="1.4" stroke-dasharray="3 2.5"/><path d="'+p+'" stroke="#008b76" stroke-width="2"/></g>';
 }
 M.smoothIconSvg=smoothIconSvg;
 function renderSmoothMini(s,info){
  const svg=$('s25SmPrevSvg'),txt=$('s25SmPrevTxt'),gSvg=$('s25SmGraph'),hint=$('s25SmHint');
  const mInfo=M.SMOOTH_MODES[s.smooth.method]||M.SMOOTH_MODES.laplacian;
  if(hint)hint.textContent=mInfo[1];
  if(gSvg)gSvg.innerHTML=smoothIconSvg(s.smooth.method,s.smooth.keepCenter);
  if(!svg||!txt)return;
  if(!s.smooth.power){txt.textContent='强度为 0%，不会产生变化'}
  else if(!info.changed){txt.textContent=s.smooth.method==='despike'?'未检测到可处理的孤立尖峰':'当前参数下无变化'}
  else{txt.textContent='预计改 '+info.changed+' 点 · 最大 Δ'+fmt(info.maxD,4)}
  const nx=s.x.length,ny=s.y.length;
  // Pick active slice; if no change there, show the slice with largest predicted change.
  let isX=M.lastAxis!=='y',row=s.iy,col=s.ix;
  const hasChange=(useX,r,c)=>{
   if(useX){for(let i=0;i<nx;i++)if(info.next[r*nx+i]!==s.z[r*nx+i])return true}
   else{for(let j=0;j<ny;j++)if(info.next[j*nx+c]!==s.z[j*nx+c])return true}
   return false;
  };
  let tag='';
  if(info.changed&&!hasChange(isX,row,col)&&info.maxIdx>=0){
   isX=true;row=Math.floor(info.maxIdx/nx);
   tag=s.ylabel+'='+fmt(s.y[row],4);
  }else{
   tag=isX?s.xlabel+'-'+s.zlabel:s.ylabel+'-'+s.zlabel;
  }
  const n=isX?nx:ny,kAt=i=>isX?row*nx+i:i*nx+col;
  const W=280,H=46,px=6,py=6;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<n;i++){
   const k=kAt(i),a=s.z[k],b=info.next[k];
   if(a<lo)lo=a;if(a>hi)hi=a;if(b<lo)lo=b;if(b>hi)hi=b;
  }
  const span=hi-lo||1,den=Math.max(1,n-1);
  const X=i=>px+(W-2*px)*(i/den),Y=v=>H-py-(H-2*py)*((v-lo)/span);
  const step=Math.max(1,Math.floor(n/220));
  const curPts=[],newPts=[];
  for(let i=0;i<n;i+=step){const k=kAt(i),x=X(i).toFixed(1);curPts.push(x+','+Y(s.z[k]).toFixed(1));newPts.push(x+','+Y(info.next[k]).toFixed(1))}
  if((n-1)%step!==0){const k=kAt(n-1),x=X(n-1).toFixed(1);curPts.push(x+','+Y(s.z[k]).toFixed(1));newPts.push(x+','+Y(info.next[k]).toFixed(1))}
  let out='';
  if(info.changed){
   out+='<polygon points="'+curPts.join(' ')+' '+newPts.slice().reverse().join(' ')+'" fill="#008b76" fill-opacity=".14"/>';
  }
  out+='<polyline points="'+curPts.join(' ')+'" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 2.5" stroke-linejoin="round"/>';
  out+='<polyline points="'+newPts.join(' ')+'" fill="none" stroke="#008b76" stroke-width="1.8" stroke-linejoin="round"/>';
  svg.innerHTML=out;
  const tagEl=$('s25SmPrevTag');
  if(tagEl)tagEl.textContent=tag;
 }
 function rrect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
 }
 function pill(ctx,x,y,text,bg,W,H,minX=4){
  ctx.font=FONT_B;
  const tw=Math.min(W-8,ctx.measureText(text).width+16),th=21;
  const tx=clamp(x,tw/2+minX,W-tw/2-4),ty=clamp(y,th/2+3,H-th/2-3);
  ctx.fillStyle=bg;rrect(ctx,tx-tw/2,ty-th/2,tw,th,6);ctx.fill();
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,tx,ty+.5);
 }
 function drawHandle(ctx,x,y,color,shape,lit,active){
  ctx.save();ctx.translate(x,y);
  if(lit){ctx.fillStyle=color+(active?'38':'22');ctx.beginPath();ctx.arc(0,0,shape==='diamond'?9.5:10,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle=color;ctx.strokeStyle='white';ctx.lineWidth=1.4;
  if(shape==='diamond'){
   ctx.rotate(Math.PI/4);rrect(ctx,-5.2,-5.2,10.4,10.4,2);ctx.fill();ctx.stroke();ctx.rotate(-Math.PI/4);
  }else if(shape==='square'){
   rrect(ctx,-6,-6,12,12,3);ctx.fill();ctx.stroke();
  }else if(shape==='hbar'){
   rrect(ctx,-7.5,-4.5,15,9,3);ctx.fill();ctx.stroke();
  }else{
   rrect(ctx,-5,-7.5,10,15,3);ctx.fill();ctx.stroke();
  }
  ctx.strokeStyle='white';ctx.lineWidth=1.2;ctx.lineCap='round';ctx.beginPath();
  if(shape==='hbar'){ctx.moveTo(-2.6,0);ctx.lineTo(2.6,0)}
  else{ctx.moveTo(-1.3,-2.3);ctx.lineTo(-1.3,2.3);ctx.moveTo(1.3,-2.3);ctx.lineTo(1.3,2.3)}
  ctx.stroke();ctx.restore();
 }
 function colorFor(s,val,orig,zLo,zHi,dmax){
  if(s.delta){
   const d=Math.max(dmax,1e-9);
   return M.sampleMap('diff',.5+(val-orig)/(2*d));
  }
  return M.sampleMap(s.cmap,(val-zLo)/(zHi-zLo||1));
 }
 function render3D(s,st,w,target,smZ){
  const p=target||prep('cv3d');
  if(!p)return;
  const {ctx,W,H}=p,clean=!!target;
  ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
  const nx=s.x.length,ny=s.y.length;
  const vis=visibleSurfaces(),multi=vis.length>1;
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
  for(const sf of vis){
   xmin=Math.min(xmin,sf.x[0],sf.x[sf.x.length-1]);xmax=Math.max(xmax,sf.x[0],sf.x[sf.x.length-1]);
   ymin=Math.min(ymin,sf.y[0],sf.y[sf.y.length-1]);ymax=Math.max(ymax,sf.y[0],sf.y[sf.y.length-1]);
  }
  const [zLo,zHi]=zBounds(st);
  const {az,el,zoom}=M.cam;
  const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
  const scale=Math.min(W,H)*.38*zoom,cx=W*.5,cy=H*.53,zAmp=.58;
  const nu=xv=>((xv-xmin)/(xmax-xmin||1))*2-1;
  const nv=yv=>((yv-ymin)/(ymax-ymin||1))*2-1;
  const nh=zv=>((zv-zLo)/(zHi-zLo||1))*2*zAmp-zAmp;
  const proj=(u,v,h)=>{
   const xr=u*ca-v*sa,yr=u*sa+v*ca;
   return [cx+xr*scale,cy-(yr*se+h*ce)*scale];
  };
  const projPt=(xv,yv,zv)=>proj(nu(xv),nv(yv),nh(zv));

  // Floor & bounding cage
  const floor=zLo;
  const c00=proj(-1,-1,-zAmp),c10=proj(1,-1,-zAmp),c11=proj(1,1,-zAmp),c01=proj(-1,1,-zAmp);
  ctx.fillStyle='#f6f8fc';
  ctx.beginPath();ctx.moveTo(...c00);ctx.lineTo(...c10);ctx.lineTo(...c11);ctx.lineTo(...c01);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#e1e7f2';ctx.lineWidth=1;
  for(let k=0;k<=4;k++){
   const t=-1+k*.5;
   ctx.beginPath();ctx.moveTo(...proj(t,-1,-zAmp));ctx.lineTo(...proj(t,1,-zAmp));
   ctx.moveTo(...proj(-1,t,-zAmp));ctx.lineTo(...proj(1,t,-zAmp));ctx.stroke();
  }
  // Vertical back pillars
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  let farIdx=0,farD=-Infinity;
  corners.forEach(([u,v],idx)=>{const d=u*sa+v*ca;if(d>farD){farD=d;farIdx=idx}});
  const [fu,fv]=corners[farIdx];
  ctx.strokeStyle='#cfd7e6';ctx.lineWidth=1;
  for(const [u,v] of corners){
   if(u===fu&&v===fv||u===fu||v===fv){
    ctx.beginPath();ctx.moveTo(...proj(u,v,-zAmp));ctx.lineTo(...proj(u,v,zAmp));ctx.stroke();
   }
  }
  ctx.strokeStyle='#e5eaf3';
  for(let k=1;k<=3;k++){
   const hz=-zAmp+k*(2*zAmp/4);
   ctx.beginPath();
   ctx.moveTo(...proj(-fu,fv,hz));ctx.lineTo(...proj(fu,fv,hz));ctx.lineTo(...proj(fu,-fv,hz));
   ctx.stroke();
  }

  // Subsample stride for ultra-dense surfaces (or multi-surface depth sorting)
  const stride=Math.max(1,Math.ceil(Math.max(nx,ny)/(multi?Math.max(14,Math.floor(54/Math.sqrt(vis.length))):80)));
  const makeIdxList=(len,st0)=>{
   const out=[];for(let i=0;i<len;i+=st0)out.push(i);
   if(out.at(-1)!==len-1)out.push(len-1);
   return out;
  };
  const ixList=makeIdxList(nx,stride),iyList=makeIdxList(ny,stride);
  const ux=s.x.map(nu),vy=s.y.map(nv);
  const xAsc=s.x[nx-1]>s.x[0],yAsc=s.y[ny-1]>s.y[0];
  const revI=(sa>=0)===xAsc,revJ=(ca>=0)===yAsc;
  const showWire=s.wire&&ixList.length*iyList.length<=2500;
  ctx.lineJoin='round';
  const sDmax=s.delta?M.zStats(s).dmax:st.dmax;

  if(!multi){
   for(let jj=0;jj<iyList.length-1;jj++){
    const bj=revJ?iyList.length-2-jj:jj;
    const j0=iyList[bj],j1=iyList[bj+1];
    for(let ii=0;ii<ixList.length-1;ii++){
     const bi=revI?ixList.length-2-ii:ii;
     const i0=ixList[bi],i1=ixList[bi+1];
     const k00=j0*nx+i0,k10=j0*nx+i1,k11=j1*nx+i1,k01=j1*nx+i0;
     const h00=nh(s.z[k00]),h10=nh(s.z[k10]),h11=nh(s.z[k11]),h01=nh(s.z[k01]);
     const p00=proj(ux[i0],vy[j0],h00),p10=proj(ux[i1],vy[j0],h10);
     const p11=proj(ux[i1],vy[j1],h11),p01=proj(ux[i0],vy[j1],h01);
     const zm=(s.z[k00]+s.z[k10]+s.z[k11]+s.z[k01])*.25;
     const om=(s.orig[k00]+s.orig[k10]+s.orig[k11]+s.orig[k01])*.25;
     const du=Math.abs(ux[i1]-ux[i0])||1e-4,dv=Math.abs(vy[j1]-vy[j0])||1e-4;
     const dzdu=((h10-h00)+(h11-h01))/(2*du)*(xAsc?1:-1);
     const dzdv=((h01-h00)+(h11-h10))/(2*dv)*(yAsc?1:-1);
     const nLen=Math.hypot(dzdu,dzdv,1);
     const lit=.76+.3*(.42*dzdu-.35*dzdv+1)/nLen;
     ctx.fillStyle=M.rgbCss(colorFor(s,zm,om,zLo,zHi,sDmax),lit);
     ctx.beginPath();ctx.moveTo(...p00);ctx.lineTo(...p10);ctx.lineTo(...p11);ctx.lineTo(...p01);ctx.closePath();
     ctx.fill();
     if(showWire){ctx.strokeStyle='rgba(20,34,62,.17)';ctx.lineWidth=.7;ctx.stroke()}
    }
   }
  }else{
   const quads=[];
   const capPer=Math.max(12,Math.floor(48/Math.sqrt(vis.length)));
   const gap=M.stackMode==='spread'?M.spreadGap25(M.book,M.spreadPct):0;
   for(const sf of vis){
    const act=sf===s,fnx=sf.x.length,fny=sf.y.length;
    const off=M.surfViewOffset(sf,vis,s,gap,M.stackMode);
    const fSt=act?stride:Math.max(1,Math.ceil(Math.max(fnx,fny)/capPer));
    const fix=act?ixList:makeIdxList(fnx,fSt),fiy=act?iyList:makeIdxList(fny,fSt);
    const fux=act?ux:sf.x.map(nu),fvy=act?vy:sf.y.map(nv);
    const fxA=sf.x[fnx-1]>sf.x[0],fyA=sf.y[fny-1]>sf.y[0];
    const baseRgb=act?null:hexRgb(sf.color);
    const wireCol=act?(showWire?'rgba(20,34,62,.18)':''):'rgba('+baseRgb[0]+','+baseRgb[1]+','+baseRgb[2]+',.66)';
    for(let jj=0;jj<fiy.length-1;jj++){
     const j0=fiy[jj],j1=fiy[jj+1];
     for(let ii=0;ii<fix.length-1;ii++){
      const i0=fix[ii],i1=fix[ii+1];
      const k00=j0*fnx+i0,k10=j0*fnx+i1,k11=j1*fnx+i1,k01=j1*fnx+i0;
      const h00=nh(sf.z[k00]+off),h10=nh(sf.z[k10]+off),h11=nh(sf.z[k11]+off),h01=nh(sf.z[k01]+off);
      const um=(fux[i0]+fux[i1])*.5,vm=(fvy[j0]+fvy[j1])*.5,hm=(h00+h10+h11+h01)*.25;
      const yr=um*sa+vm*ca;
      const camZ=-yr*ce+hm*se;
      const du=Math.abs(fux[i1]-fux[i0])||1e-4,dv=Math.abs(fvy[j1]-fvy[j0])||1e-4;
      const dzdu=((h10-h00)+(h11-h01))/(2*du)*(fxA?1:-1);
      const dzdv=((h01-h00)+(h11-h10))/(2*dv)*(fyA?1:-1);
      const lit=.76+.3*(.42*dzdu-.35*dzdv+1)/Math.hypot(dzdu,dzdv,1);
      let fill;
      if(act){
       const zm=(sf.z[k00]+sf.z[k10]+sf.z[k11]+sf.z[k01])*.25;
       const om=(sf.orig[k00]+sf.orig[k10]+sf.orig[k11]+sf.orig[k01])*.25;
       fill=M.rgbCss(colorFor(sf,zm,om,zLo,zHi,sDmax),lit);
      }else{
       fill='rgba('+clamp((baseRgb[0]*lit)|0,0,255)+','+clamp((baseRgb[1]*lit)|0,0,255)+','+clamp((baseRgb[2]*lit)|0,0,255)+',.32)';
      }
      quads.push({camZ,act,p00:proj(fux[i0],fvy[j0],h00),p10:proj(fux[i1],fvy[j0],h10),p11:proj(fux[i1],fvy[j1],h11),p01:proj(fux[i0],fvy[j1],h01),fill,wireCol,lw:act?.7:.85});
     }
    }
   }
   quads.sort((a,b)=>(a.camZ-b.camZ)||((a.act?1:0)-(b.act?1:0)));
   for(const q of quads){
    ctx.fillStyle=q.fill;
    ctx.beginPath();ctx.moveTo(...q.p00);ctx.lineTo(...q.p10);ctx.lineTo(...q.p11);ctx.lineTo(...q.p01);ctx.closePath();
    ctx.fill();
    if(q.wireCol){ctx.strokeStyle=q.wireCol;ctx.lineWidth=q.lw;ctx.stroke()}
   }
  }

  // Original surface ghost wireframe when changed
  if(s.compare&&st.changed>0){
   ctx.save();ctx.strokeStyle='rgba(92,108,136,.32)';ctx.lineWidth=.9;ctx.setLineDash([3,3]);
   const gs=Math.max(stride,Math.ceil(Math.max(nx,ny)/18));
   for(let j=0;j<ny;j+=gs){
    ctx.beginPath();
    for(let i=0;i<nx;i+=stride){
     const q=proj(ux[i],vy[j],nh(s.orig[j*nx+i]));
     if(i===0)ctx.moveTo(...q);else ctx.lineTo(...q);
    }
    ctx.stroke();
   }
   for(let i=0;i<nx;i+=gs){
    ctx.beginPath();
    for(let j=0;j<ny;j+=stride){
     const q=proj(ux[i],vy[j],nh(s.orig[j*nx+i]));
     if(j===0)ctx.moveTo(...q);else ctx.lineTo(...q);
    }
    ctx.stroke();
   }
   ctx.restore();
  }

  // Active X-Z (blue) and Y-Z (teal) slice ribbons
  const drawRibbon=(pts,col)=>{
   ctx.save();ctx.strokeStyle='white';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.stroke();
   ctx.strokeStyle=col;ctx.lineWidth=2.2;ctx.stroke();ctx.restore();
  };
  if(!clean){
   drawRibbon(ixList.map(i=>proj(ux[i],vy[s.iy],nh(s.z[s.iy*nx+i]))),'#2a57eb');
   drawRibbon(iyList.map(j=>proj(ux[s.ix],vy[j],nh(s.z[j*nx+s.ix]))),'#008575');
   if(smZ){
    const drawPred=pts=>{
     ctx.save();ctx.strokeStyle='#008b76';ctx.lineWidth=2;ctx.setLineDash([5,3]);
     ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.stroke();ctx.restore();
    };
    drawPred(ixList.map(i=>proj(ux[i],vy[s.iy],nh(smZ[s.iy*nx+i]))));
    drawPred(iyList.map(j=>proj(ux[s.ix],vy[j],nh(smZ[j*nx+s.ix]))));
   }
  }

  // Affected footprint markers & locked nodes
  if(!clean&&ixList.length*iyList.length<=1600){
   const showDots=s.mode!=='all';
   for(const j of iyList)for(const i of ixList){
    const k=j*nx+i;
    if(s.locked[k]){
     const [px,py]=proj(ux[i],vy[j],nh(s.z[k]));
     ctx.fillStyle='#df922b';ctx.strokeStyle='white';ctx.lineWidth=1;
     ctx.fillRect(px-3,py-3,6,6);ctx.strokeRect(px-3,py-3,6,6);
    }else if(showDots&&w[k]>0&&!(i===s.ix&&j===s.iy)){
     const [px,py]=proj(ux[i],vy[j],nh(s.z[k]));
     ctx.fillStyle='rgba(42,87,235,'+(.25+.65*w[k])+')';
     ctx.beginPath();ctx.arc(px,py,w[k]===1?3.1:2.2,0,Math.PI*2);ctx.fill();
     if(w[k]===1){ctx.strokeStyle='white';ctx.lineWidth=1;ctx.stroke()}
    }
   }
  }

  // Axis labels on front edges
  ctx.font=FONT_B;ctx.fillStyle='#4b5b76';ctx.textAlign='center';ctx.textBaseline='middle';
  const [lx,ly]=proj(0,-fv*1.16,-zAmp);ctx.fillText(s.xlabel+' ('+fmt(xmin,4)+'–'+fmt(xmax,4)+')',lx,ly+6);
  const [mx,my]=proj(-fu*1.16,0,-zAmp);ctx.fillText(s.ylabel+' ('+fmt(ymin,4)+'–'+fmt(ymax,4)+')',mx,my+6);
  const [zx,zy]=proj(-fu,fv,zAmp+.1);ctx.fillText(s.zlabel,zx,zy-6);
  ctx.font=FONT;ctx.fillStyle='#728098';
  const [zbx,zby]=proj(-fu,fv,-zAmp);ctx.textAlign=zbx<cx?'right':'left';ctx.fillText(fmt(zLo,5),zbx+(zbx<cx?-6:6),zby);
  const [ztx,zty]=proj(-fu,fv,zAmp);ctx.fillText(fmt(zHi,5),ztx+(ztx<cx?-6:6),zty);

  // Selected node pin + drop line
  const ak=s.iy*nx+s.ix;
  if(!clean){
   const [ax,ay]=proj(ux[s.ix],vy[s.iy],nh(s.z[ak]));
   const [fx,fy]=proj(ux[s.ix],vy[s.iy],-zAmp);
   ctx.save();ctx.strokeStyle='rgba(36,78,220,.5)';ctx.lineWidth=1.2;ctx.setLineDash([3,3]);
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(fx,fy);ctx.stroke();ctx.restore();
   ctx.fillStyle='rgba(36,78,220,.22)';ctx.beginPath();ctx.arc(ax,ay,9.5,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=s.locked[ak]?'#ca8122':'#2a57eb';ctx.strokeStyle='white';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(ax,ay,5.2,0,Math.PI*2);ctx.fill();ctx.stroke();

   const hv=M.hover;
   if(hv&&!(hv.ix===s.ix&&hv.iy===s.iy)){
    const [hx,hy]=proj(ux[hv.ix],vy[hv.iy],nh(s.z[hv.iy*nx+hv.ix]));
    ctx.fillStyle='#1f2f4d';ctx.strokeStyle='white';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(hx,hy,4.5,0,Math.PI*2);ctx.fill();ctx.stroke();
   }
   const show=M.drag?.pane==='3d'&&M.drag.kind==='z'?{ix:s.ix,iy:s.iy}:hv?.pane==='3d'?hv:null;
   if(show){
    const sk=show.iy*nx+show.ix,[px,py]=proj(ux[show.ix],vy[show.iy],nh(s.z[sk]));
    const dz=round(s.z[sk]-s.orig[sk]);
    pill(ctx,px,py-20,s.xlabel+' '+fmt(s.x[show.ix],5)+' · '+s.ylabel+' '+fmt(s.y[show.iy],5)+' · '+s.zlabel+' '+fmt(s.z[sk],6)+(dz?' ('+(dz>0?'+':'')+fmt(dz,5)+')':''),'#1f2f4d',W,H);
   }
   const gap3=multi&&M.stackMode==='spread'?M.spreadGap25(M.book,M.spreadPct):0;
   M.geom['3d']={projPt,ixList,iyList,zLo,zHi,dzPerPx:(zHi-zLo)/(2*zAmp*Math.max(.22,ce)*scale),W,H,visCount:vis.length,offsets:vis.map(sf=>M.surfViewOffset(sf,vis,s,gap3,M.stackMode))};
  }
  if(multi&&W>180){
   const gapL=M.stackMode==='spread'?M.spreadGap25(M.book,M.spreadPct):0;
   ctx.save();
   let lx0=8,ly0=8;
   for(const sf of vis){
    const act=sf===s,off=M.surfViewOffset(sf,vis,s,gapL,M.stackMode);
    const offTxt=off?' ('+(off>0?'+':'')+fmt(off,4)+')':'';
    const baseName=sf.name.length>12?sf.name.slice(0,11)+'…':sf.name;
    const lbl=baseName+offTxt;
    ctx.font=act?'600 10.5px "Segoe UI","Microsoft YaHei UI",sans-serif':'10.5px "Segoe UI","Microsoft YaHei UI",sans-serif';
    const bw=ctx.measureText(lbl).width+20;
    if(lx0+bw>W-8&&lx0>8){lx0=8;ly0+=20}
    if(ly0>H*.45)break;
    ctx.fillStyle='rgba(255,255,255,.88)';ctx.strokeStyle=act?sf.color:'#dce3f1';ctx.lineWidth=1;
    rrect(ctx,lx0,ly0,bw,17,5);ctx.fill();ctx.stroke();
    ctx.fillStyle=sf.color;rrect(ctx,lx0+5,ly0+4.5,8,8,2.5);ctx.fill();
    ctx.fillStyle=act?'#19243c':'#54637d';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText(lbl,lx0+16,ly0+9);
    lx0+=bw+5;
   }
   ctx.restore();
  }
 }

 function axisMapper(arr,idxToPx){
  const n=arr.length,asc=arr[n-1]>arr[0];
  return v=>{
   if(asc?v<=arr[0]:v>=arr[0])return idxToPx(0);
   if(asc?v>=arr[n-1]:v<=arr[n-1])return idxToPx(n-1);
   let lo=0,hi=n-1;
   while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(asc?arr[mid]<=v:arr[mid]>=v)lo=mid;else hi=mid;
   }
   const t=(v-arr[lo])/(arr[hi]-arr[lo]||1);
   return idxToPx(lo)+(idxToPx(hi)-idxToPx(lo))*t;
  };
 }

 function renderXY(s,st,w){
  const p=prep('cvXY');
  if(!p)return;
  const {ctx,W,H}=p,nx=s.x.length,ny=s.y.length;
  const compact=W<340;
  const padL=40,padR=compact?84:102,padT=20,padB=28;
  const availW=W-padL-padR,availH=H-padT-padB;
  if(availW<24||availH<24)return;
  // Exact square cell per grid node (pixel) so every (i, j) renders 1:1.
  const cell=Math.min(availW/nx,availH/ny);
  const plotW=cell*nx,plotH=cell*ny;
  const L=padL+(availW-plotW)*.5,R=L+plotW;
  const T=padT+(availH-plotH)*.5,B=T+plotH;
  const xAsc=s.x[nx-1]>s.x[0],yAsc=s.y[ny-1]>s.y[0];
  const ixX=i=>L+((xAsc?i:nx-1-i)+.5)*cell;
  const iyY=j=>B-((yAsc?j:ny-1-j)+.5)*cell;
  const X=axisMapper(s.x,ixX),Y=axisMapper(s.y,iyY);
  const [zLo,zHi]=zBounds(st);
  const sDmax=s.delta?M.zStats(s).dmax:st.dmax;
  const handles=[];
  const hk=M.drag?.handle?.key||M.hoverHandle||'';

  // Soft outer backdrop so the centered square heatmap stands out cleanly
  ctx.fillStyle='#f8faff';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='white';ctx.fillRect(L-1,T-1,plotW+2,plotH+2);

  // Square-pixel heatmap fill (cached offscreen LUT ImageData for >= 4096 cells)
  if(nx*ny<=4096){
   const sz=cell+.35;
   for(let j=0;j<ny;j++){
    const py=B-((yAsc?j:ny-1-j)+1)*cell;
    for(let i=0;i<nx;i++){
     const px=L+(xAsc?i:nx-1-i)*cell,k=j*nx+i;
     ctx.fillStyle=M.rgbCss(colorFor(s,s.z[k],s.orig[k],zLo,zHi,sDmax));
     ctx.fillRect(px,py,sz,sz);
    }
   }
  }else{
   if(!offCv)offCv=document.createElement('canvas');
   const hit=xyCache&&xyCache.z===s.z&&xyCache.orig===s.orig&&xyCache.cmap===s.cmap&&xyCache.delta===s.delta&&xyCache.zLo===zLo&&xyCache.zHi===zHi&&xyCache.sDmax===sDmax&&xyCache.xAsc===xAsc&&xyCache.yAsc===yAsc&&xyCache.nx===nx&&xyCache.ny===ny;
   if(!hit){
    offCv.width=nx;offCv.height=ny;
    const octx=offCv.getContext('2d'),img=octx.createImageData(nx,ny),d=img.data;
    const lut=getLut(s.delta?'diff':s.cmap),z=s.z,orig=s.orig;
    const invSpan=s.delta?1/(2*Math.max(sDmax,1e-9)):1/(zHi-zLo||1);
    for(let j=0;j<ny;j++){
     const py=(yAsc?ny-1-j:j)*nx,rowOff=j*nx;
     for(let i=0;i<nx;i++){
      const px=xAsc?i:nx-1-i,k=rowOff+i,o=(py+px)<<2;
      let t=s.delta?.5+(z[k]-orig[k])*invSpan:(z[k]-zLo)*invSpan;
      const li=(t<=0?0:t>=1?255:(t*255)|0)*3;
      d[o]=lut[li];d[o+1]=lut[li+1];d[o+2]=lut[li+2];d[o+3]=255;
     }
    }
    octx.putImageData(img,0,0);
    xyCache={z,orig,cmap:s.cmap,delta:s.delta,zLo,zHi,sDmax,xAsc,yAsc,nx,ny};
   }
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(offCv,L,T,plotW,plotH);
   ctx.imageSmoothingEnabled=true;
  }

  // Crisp pixel-border gridlines
  if(s.wire&&nx<=60&&ny<=60&&cell>=4){
   ctx.strokeStyle='rgba(255,255,255,.26)';ctx.lineWidth=.75;
   ctx.beginPath();
   for(let i=1;i<nx;i++){const x=L+i*cell;ctx.moveTo(x,T);ctx.lineTo(x,B)}
   for(let j=1;j<ny;j++){const y=T+j*cell;ctx.moveTo(L,y);ctx.lineTo(R,y)}
   ctx.stroke();
  }

  // Subtle highlight on affected pixels for non-box shapes so exact discrete mask is obvious
  if((s.mode==='follow'||s.mode==='smooth'||s.mode==='linear')&&nx*ny<=2500&&cell>=5&&s.shape!=='ellipse'){
   ctx.save();
   for(let j=0;j<ny;j++){
    const py=B-((yAsc?j:ny-1-j)+1)*cell;
    for(let i=0;i<nx;i++){
     const wi=w[j*nx+i];if(wi<=0)continue;
     const px=L+(xAsc?i:nx-1-i)*cell;
     ctx.fillStyle='rgba(255,255,255,'+(.12+.22*wi).toFixed(3)+')';
     ctx.fillRect(px+.5,py+.5,Math.max(1,cell-1),Math.max(1,cell-1));
    }
   }
   ctx.restore();
  }

  // Frame
  ctx.strokeStyle='#b9c5d8';ctx.lineWidth=1;ctx.strokeRect(L,T,plotW,plotH);

  // Footprint contour overlay (exact shape + rotation)
  const cx=ixX(s.ix),cy=iyY(s.iy);
  const xOrd=xAsc?1:-1,yOrd=yAsc?1:-1;
  const ang=(s.angle||0)*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang);
  const toScr=(lx,ly)=>[cx+(lx*ca-ly*sa)*cell*xOrd,cy-(lx*sa+ly*ca)*cell*yOrd];
  const tracePoly=pts=>{
   if(!pts.length)return false;
   const [x0,y0]=toScr(pts[0][0],pts[0][1]);
   ctx.moveTo(x0,y0);
   for(let k=1;k<pts.length;k++){const [px,py]=toScr(pts[k][0],pts[k][1]);ctx.lineTo(px,py)}
   ctx.closePath();return true;
  };
  const strokeShape=(sh,rx,ry,col,dash,fillCol)=>{
   const pts=M.shapeContour(sh,rx,ry);if(!pts.length)return;
   ctx.save();ctx.beginPath();tracePoly(pts);
   if(fillCol){ctx.fillStyle=fillCol;ctx.fill()}
   ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=2.6;
   if(dash)ctx.setLineDash(dash);ctx.stroke();
   ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  };
  const sh=s.shape||'ellipse';
  ctx.save();ctx.beginPath();ctx.rect(L,T,plotW,plotH);ctx.clip();
  if(s.mode==='follow'){
   const ix=s.innerX,iy=s.linkXY?s.innerX:s.innerY,ox=s.outerX,oy=s.linkXY?s.outerX:s.outerY;
   if(sh==='ring'){
    const outPts=M.shapeContour('ellipse',ix+ox,iy+oy),inPts=M.shapeContour('ellipse',ix,iy);
    if(outPts.length){
     ctx.save();ctx.beginPath();tracePoly(outPts);if(inPts.length)tracePoly(inPts);
     ctx.fillStyle='rgba(0,133,117,.16)';ctx.fill('evenodd');ctx.restore();
    }
    strokeShape('ellipse',ix+ox,iy+oy,'#008575',[5,3]);
    strokeShape('ellipse',ix,iy,'#2a57eb',null);
   }else{
    strokeShape(sh,ix+ox,iy+oy,'#008575',[5,3]);
    strokeShape(sh,ix,iy,'#2a57eb',null,'rgba(42,87,235,.08)');
   }
  }else if(s.mode==='smooth'||s.mode==='linear'){
   const rx=s.rx,ry=s.linkXY?s.rx:s.ry;
   if(sh==='ring'){
    const outPts=M.shapeContour('ellipse',rx,ry),inPts=M.shapeContour('ellipse',rx*.35,ry*.35);
    if(outPts.length){
     ctx.save();ctx.beginPath();tracePoly(outPts);if(inPts.length)tracePoly(inPts);
     ctx.fillStyle='rgba(42,87,235,.14)';ctx.fill('evenodd');ctx.restore();
    }
    strokeShape('ellipse',rx,ry,'#2a57eb',[4,3]);
    strokeShape('ellipse',rx*.35,ry*.35,'#2a57eb',[4,3]);
   }else{
    strokeShape(sh,rx,ry,'#2a57eb',[4,3],'rgba(42,87,235,.07)');
   }
  }else if(s.mode==='box'){
   const bx0=ixX(s.x0),bx1=ixX(s.x1),by0=iyY(s.y0),by1=iyY(s.y1);
   const xl=Math.min(bx0,bx1)-cell*.5,xr=Math.max(bx0,bx1)+cell*.5;
   const yt=Math.min(by0,by1)-cell*.5,yb=Math.max(by0,by1)+cell*.5;
   if(s.boxFade>0){
    const fx0=ixX(clamp(s.x0-s.boxFade,0,nx-1)),fx1=ixX(clamp(s.x1+s.boxFade,0,nx-1));
    const fy0=iyY(clamp(s.y0-s.boxFade,0,ny-1)),fy1=iyY(clamp(s.y1+s.boxFade,0,ny-1));
    const fl=Math.min(fx0,fx1)-cell*.5,fr=Math.max(fx0,fx1)+cell*.5;
    const ft=Math.min(fy0,fy1)-cell*.5,fb=Math.max(fy0,fy1)+cell*.5;
    ctx.save();ctx.strokeStyle='#008575';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);
    ctx.strokeRect(fl,ft,fr-fl,fb-ft);ctx.restore();
   }
   ctx.fillStyle='rgba(42,87,235,.16)';ctx.fillRect(xl,yt,xr-xl,yb-yt);
   ctx.strokeStyle='white';ctx.lineWidth=2.6;ctx.strokeRect(xl,yt,xr-xl,yb-yt);
   ctx.strokeStyle='#2a57eb';ctx.lineWidth=1.6;ctx.strokeRect(xl,yt,xr-xl,yb-yt);
  }
  ctx.restore();

  // Crosshair slice lines (X-Z blue horizontal, Y-Z teal vertical)
  ctx.save();ctx.setLineDash([4,3]);
  ctx.strokeStyle='rgba(255,255,255,.78)';ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(L,cy);ctx.lineTo(R,cy);ctx.moveTo(cx,T);ctx.lineTo(cx,B);ctx.stroke();
  ctx.lineWidth=1.4;
  ctx.strokeStyle='#2a57eb';ctx.beginPath();ctx.moveTo(L,cy);ctx.lineTo(R,cy);ctx.stroke();
  ctx.strokeStyle='#008575';ctx.beginPath();ctx.moveTo(cx,T);ctx.lineTo(cx,B);ctx.stroke();
  ctx.restore();

  // Locked nodes
  if(nx*ny<=2500){
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(s.locked[j*nx+i]){
    ctx.fillStyle='#df922b';ctx.strokeStyle='white';ctx.lineWidth=1;
    const lx=ixX(i),ly=iyY(j);
    ctx.fillRect(lx-3,ly-3,6,6);ctx.strokeRect(lx-3,ly-3,6,6);
   }
  }

  // Active node marker
  ctx.fillStyle=s.locked[s.iy*nx+s.ix]?'#ca8122':'#2a57eb';
  ctx.strokeStyle='white';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(cx,cy,4.6,0,Math.PI*2);ctx.fill();ctx.stroke();

  // Draggable handles in X-Y (only in edit/box tools)
  if(M.tool==='edit'||M.tool==='box'){
   const addH=(h,col,shape)=>{
    if(h.x<L-14||h.x>R+14||h.y<T-14||h.y>B+14)return;
    handles.push(h);
    drawHandle(ctx,h.x,h.y,col,shape,hk===h.key,M.drag?.handle?.key===h.key);
   };
   const stepX=s.ix<nx-1?1:-1,stepY=s.iy<ny-1?1:-1;
   const uxVec=[ca*xOrd,-sa*yOrd],uyVec=[-sa*xOrd,-ca*yOrd];
   const curX=Math.abs(uxVec[0])>=Math.abs(uxVec[1])?'ew-resize':'ns-resize';
   const curY=Math.abs(uyVec[1])>=Math.abs(uyVec[0])?'ns-resize':'ew-resize';
   const place=(rCells,vec,stp,minPx)=>{
    const d=Math.max(minPx,rCells*cell);
    return [cx+vec[0]*stp*d,cy+vec[1]*stp*d];
   };
   if(s.mode==='follow'){
    const ix=s.innerX,iy=s.linkXY?s.innerX:s.innerY,ox=s.outerX,oy=s.linkXY?s.outerX:s.outerY;
    const pIX=place(ix,uxVec,stepX,ix===0?12:0);
    const pOX=place(ix+ox,uxVec,stepX,Math.max(ix*cell,ix===0?12:0)+(ox*cell<14?14:0));
    addH({key:'xy_ix',kind:'innerX',axis:'x',step:stepX,vec:uxVec,x:pIX[0],y:pIX[1],cursor:curX},'#2a57eb','square');
    addH({key:'xy_ox',kind:'outerX',axis:'x',step:stepX,vec:uxVec,x:pOX[0],y:pOX[1],cursor:curX},'#008575','diamond');
    if(!s.linkXY){
     const pIY=place(iy,uyVec,stepY,iy===0?12:0);
     const pOY=place(iy+oy,uyVec,stepY,Math.max(iy*cell,iy===0?12:0)+(oy*cell<14?14:0));
     addH({key:'xy_iy',kind:'innerY',axis:'y',step:stepY,vec:uyVec,x:pIY[0],y:pIY[1],cursor:curY},'#2a57eb','square');
     addH({key:'xy_oy',kind:'outerY',axis:'y',step:stepY,vec:uyVec,x:pOY[0],y:pOY[1],cursor:curY},'#008575','diamond');
    }
   }else if(s.mode==='smooth'||s.mode==='linear'){
    const rx=s.rx,ry=s.linkXY?s.rx:s.ry;
    const pRX=place(rx,uxVec,stepX,10);
    addH({key:'xy_rx',kind:'rx',axis:'x',step:stepX,vec:uxVec,x:pRX[0],y:pRX[1],cursor:curX},'#2a57eb','square');
    if(!s.linkXY){
     const pRY=place(ry,uyVec,stepY,10);
     addH({key:'xy_ry',kind:'ry',axis:'y',step:stepY,vec:uyVec,x:pRY[0],y:pRY[1],cursor:curY},'#2a57eb','square');
    }
   }else if(s.mode==='box'){
    const bx0=ixX(s.x0),bx1=ixX(s.x1),by0=iyY(s.y0),by1=iyY(s.y1);
    const mx=(bx0+bx1)*.5,my=(by0+by1)*.5;
    addH({key:'xy_x0',kind:'boxX0',axis:'x',x:bx0,y:my,cursor:'ew-resize'},'#2a57eb','vbar');
    addH({key:'xy_x1',kind:'boxX1',axis:'x',x:bx1,y:my,cursor:'ew-resize'},'#2a57eb','vbar');
    addH({key:'xy_y0',kind:'boxY0',axis:'y',x:mx,y:by0,cursor:'ns-resize'},'#2a57eb','hbar');
    addH({key:'xy_y1',kind:'boxY1',axis:'y',x:mx,y:by1,cursor:'ns-resize'},'#2a57eb','hbar');
   }
  }

  // Slice locator triangles on top (X) & right (Y)
  ctx.fillStyle='#008575';ctx.beginPath();ctx.moveTo(cx-4,T-7);ctx.lineTo(cx+4,T-7);ctx.lineTo(cx,T-1);ctx.closePath();ctx.fill();
  ctx.fillStyle='#2a57eb';ctx.beginPath();ctx.moveTo(R+6.5,cy-4);ctx.lineTo(R+6.5,cy+4);ctx.lineTo(R+1,cy);ctx.closePath();ctx.fill();
  handles.push({key:'sl_x',kind:'sliceX',axis:'x',x:cx,y:T-5,cursor:'ew-resize',rx:9,ry:7});
  handles.push({key:'sl_y',kind:'sliceY',axis:'y',x:R+4,y:cy,cursor:'ns-resize',rx:4,ry:9});

  // 2D-style interactive Z-scale range rail + side point-distribution histogram
  const fullZ=niceZBounds(st);
  const curZ=[zLo,zHi];
  const fSpan=fullZ[1]-fullZ[0]||2,fPad=fSpan*.05;
  const frozen=M.drag?.kind==='zrail'?M.drag.rail:null;
  const rMin=frozen?.min??Math.min(fullZ[0]-fPad,curZ[0]);
  const rMax=frozen?.max??Math.max(fullZ[1]+fPad,curZ[1]);
  const rLen=plotH,rW=compact?16:20,rLeft=R+12,rX=rLeft+rW*.5;
  const grip=rLen<120?9:11,room=2*grip+Math.min(18,rLen*.16);
  const rScale=(rLen-2*grip)/Math.max(1e-12,rMax-rMin);
  const projZ=v=>grip+clamp((v-rMin)*rScale,0,rLen-2*grip);
  const pLow=projZ(curZ[0]),pHigh=projZ(curZ[1]);
  const rSize=Math.min(rLen,Math.max(room,pHigh-pLow+2*grip));
  const rLo=clamp((pLow+pHigh-rSize)*.5,0,rLen-rSize),rHi=rLo+rSize;
  const rCol=M.zLock?'#8796af':M.drag?.kind==='zrail'?'#1747d6':'#426eee';
  const histX=rLeft+rW+4,histW=compact?16:24;
  const rail={left:rLeft,right:histX+histW,x:rX,y:B,w:rW,length:rLen,grip,lo:rLo,hi:rHi,min:rMin,max:rMax,span:fSpan,scale:rScale,project:projZ,full:fullZ};

  // Track background & colormap gradient inside rail
  ctx.save();rrect(ctx,rLeft,T,rW,rLen,5);ctx.clip();
  for(let py=0;py<rLen;py++){
   const pos=rLen-py,zv=rMin+(pos-grip)/rScale;
   const t=(zv-curZ[0])/(curZ[1]-curZ[0]||1);
   ctx.fillStyle=M.rgbCss(M.sampleMap(s.delta?'diff':s.cmap,t));
   ctx.fillRect(rLeft,T+py,rW,1.5);
  }
  // Dim outside active [rLo, rHi] window
  ctx.fillStyle='rgba(232,239,249,.74)';
  const yHi=B-rHi,yLo=B-rLo;
  if(yHi>T)ctx.fillRect(rLeft,T,rW,yHi-T);
  if(B>yLo)ctx.fillRect(rLeft,yLo,rW,B-yLo);
  ctx.restore();
  ctx.strokeStyle='#cfd9ea';ctx.lineWidth=1;rrect(ctx,rLeft,T,rW,rLen,5);ctx.stroke();

  // Active node Z marker across rail
  const mY=B-projZ(s.z[s.iy*nx+s.ix]);
  ctx.strokeStyle='#1b3f9c';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(rLeft-1,mY);ctx.lineTo(rLeft+rW+1,mY);ctx.stroke();
  ctx.fillStyle='#1b3f9c';ctx.beginPath();ctx.moveTo(rLeft-3.5,mY-3);ctx.lineTo(rLeft-3.5,mY+3);ctx.lineTo(rLeft+.5,mY);ctx.closePath();ctx.fill();

  // Draggable window outline & top/bottom grips
  ctx.strokeStyle=rCol;ctx.lineWidth=1.6;rrect(ctx,rLeft,yHi,rW,yLo-yHi,4);ctx.stroke();
  for(const gy of [yHi,yLo-grip]){
   ctx.fillStyle=rCol;rrect(ctx,rLeft-1,gy,rW+2,grip,3.5);ctx.fill();
   ctx.strokeStyle='white';ctx.lineWidth=1.3;ctx.lineCap='round';ctx.beginPath();
   const midY=gy+grip*.5;
   ctx.moveTo(rX-3.5,midY-1.4);ctx.lineTo(rX+3.5,midY-1.4);
   ctx.moveTo(rX-3.5,midY+1.4);ctx.lineTo(rX+3.5,midY+1.4);ctx.stroke();
  }

  // Side point-distribution histogram (sqrt-scaled, cached by z array reference)
  const hTop=T+grip,hLen=Math.max(10,rLen-2*grip);
  const nBins=Math.max(8,Math.min(56,Math.floor(hLen/3.5)));
  const bw=(rMax-rMin)/nBins||1;
  let bins,peak;
  if(histCache&&histCache.z===s.z&&histCache.rMin===rMin&&histCache.rMax===rMax&&histCache.nBins===nBins){
   bins=histCache.bins;peak=histCache.peak;
  }else{
   bins=new Uint32Array(nBins);
   const invBw=1/bw,z=s.z;
   for(let i=0;i<z.length;i++){
    const bi=clamp(((z[i]-rMin)*invBw)|0,0,nBins-1);
    bins[bi]++;
   }
   peak=1;for(let b=0;b<nBins;b++)if(bins[b]>peak)peak=bins[b];
   histCache={z,rMin,rMax,nBins,bins,peak};
  }
  ctx.strokeStyle='#dce4f1';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(histX-.5,hTop);ctx.lineTo(histX-.5,hTop+hLen);ctx.stroke();
  const bh=hLen/nBins;
  for(let b=0;b<nBins;b++){
   if(!bins[b])continue;
   const zMid=rMin+(b+.5)*bw,inside=zMid>=curZ[0]&&zMid<=curZ[1];
   const bl=Math.max(2,histW*Math.sqrt(bins[b]/peak));
   const by=B-grip-(b+1)*bh;
   ctx.fillStyle=inside?(M.zLock?'#93a2ba':'#5d87e2'):'#cbd6ea';
   ctx.fillRect(histX,by+.4,bl,Math.max(1.2,bh-.8));
  }

  // Z labels next to histogram (active window bounds + optional full bounds without overlap)
  const lblX=histX+histW+3,lblMax=Math.max(24,W-lblX-3);
  const isCustom=!!(M.zView||M.zLock);
  let lyHi=clamp(yHi+grip*.5,T+5,B-16),lyLo=clamp(yLo-grip*.5,T+16,B-5);
  if(lyLo-lyHi<13){const mid=(lyHi+lyLo)*.5;lyHi=clamp(mid-6.5,T+5,B-18);lyLo=lyHi+13}
  ctx.font=isCustom?'600 10px "Segoe UI",sans-serif':'10px "Segoe UI",sans-serif';
  ctx.fillStyle=M.zLock?'#5e6d87':isCustom?'#1d4ed8':'#5a6882';
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(fmt(curZ[1],4),lblX,lyHi,lblMax);
  ctx.fillText(fmt(curZ[0],4),lblX,lyLo,lblMax);
  ctx.font='9.5px "Segoe UI",sans-serif';ctx.fillStyle='#94a3b8';
  if(isCustom&&lyHi>T+17)ctx.fillText(fmt(fullZ[1],4),lblX,T+4,lblMax);
  if(isCustom&&lyLo<B-17)ctx.fillText(fmt(fullZ[0],4),lblX,B-4,lblMax);

  // Ticks aligned to real grid cell centers
  ctx.font=FONT;ctx.fillStyle='#728098';
  ctx.textAlign='center';ctx.textBaseline='top';
  const sxStride=Math.max(1,Math.ceil(40/Math.max(1,cell)));
  for(let i=0;i<nx;i+=sxStride)ctx.fillText(fmt(s.x[i],4),ixX(i),B+4);
  if((nx-1)%sxStride!==0&&Math.abs(ixX(nx-1)-ixX(Math.floor((nx-1)/sxStride)*sxStride))>26)ctx.fillText(fmt(s.x[nx-1],4),ixX(nx-1),B+4);
  ctx.textAlign='right';ctx.textBaseline='middle';
  const syStride=Math.max(1,Math.ceil(24/Math.max(1,cell)));
  for(let j=0;j<ny;j+=syStride)ctx.fillText(fmt(s.y[j],4),L-5,iyY(j));
  if((ny-1)%syStride!==0&&Math.abs(iyY(ny-1)-iyY(Math.floor((ny-1)/syStride)*syStride))>16)ctx.fillText(fmt(s.y[ny-1],4),L-5,iyY(ny-1));
  ctx.font=FONT_B;ctx.fillStyle='#4b5b76';
  ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(s.xlabel,R+4,B+4);
  ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(s.ylabel,L-5,T-4);

  // Hover pill
  const hv=M.hover?.pane==='xy'?M.hover:null;
  if(hv&&!M.drag){
   const k=hv.iy*nx+hv.ix,dz=round(s.z[k]-s.orig[k]);
   const hx=ixX(hv.ix),hy=iyY(hv.iy);
   const hs=Math.max(2.5,cell*.42);
   ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(hx-hs,hy-hs,hs*2,hs*2);
   ctx.strokeStyle='#19243c';ctx.lineWidth=1;ctx.strokeRect(hx-hs,hy-hs,hs*2,hs*2);
   pill(ctx,hx,hy<T+30?hy+20:hy-20,fmt(s.x[hv.ix],4)+', '+fmt(s.y[hv.iy],4)+' · '+s.zlabel+' '+fmt(s.z[k],5)+(dz?' ('+(dz>0?'+':'')+fmt(dz,4)+')':''),'#1f2f4d',W,H,4);
  }
  M.geom.xy={L,R,T,B,cell,ixX,iyY,X,Y,xAsc,yAsc,handles,rail,W,H};
 }

 function sampleOtherSlice(other,isX,coord){
  const perp=isX?other.y:other.x,along=isX?other.x:other.y,onx=other.x.length;
  const br=M.axisBracket(perp,coord);
  if(!br)return null;
  const [j0,j1,t]=br,pts=[];
  for(let i=0;i<along.length;i++){
   const z0=other.z[isX?j0*onx+i:i*onx+j0];
   const zv=j0===j1?z0:z0+(other.z[isX?j1*onx+i:i*onx+j1]-z0)*t;
   pts.push([along[i],zv]);
  }
  return pts;
 }
 function renderSlice(kind,s,st,w,smInfo){
  const isX=kind==='xz',p=prep(isX?'cvXZ':'cvYZ');
  if(!p)return;
  const {ctx,W,H}=p,nx=s.x.length,ny=s.y.length;
  const arr=isX?s.x:s.y,n=arr.length,idx=isX?s.ix:s.iy;
  const otherArr=isX?s.y:s.x,fixed=isX?s.iy:s.ix,fMax=isX?ny:nx;
  const vis=visibleSurfaces(),multi=vis.length>1;
  const accent=isX?'#305bee':'#008575';
  const hasStrip=s.mode==='follow'||s.mode==='smooth'||s.mode==='linear'||s.mode==='box';
  const L=42,R=W-14,T=hasStrip?38:14,B=H-26;
  if(R-L<30||B-T<30)return;
  let amin=Infinity,amax=-Infinity;
  for(const sf of vis){
   const sa=isX?sf.x:sf.y;
   amin=Math.min(amin,sa[0],sa[sa.length-1]);amax=Math.max(amax,sa[0],sa[sa.length-1]);
  }
  const [zLo,zHi]=zBounds(st);
  const X=v=>L+(R-L)*((v-amin)/(amax-amin||1));
  const Y=v=>B-(B-T)*((v-zLo)/(zHi-zLo||1));
  const uY=py=>zLo+(B-py)/(B-T)*(zHi-zLo);
  const uX=px=>amin+(px-L)/(R-L)*(amax-amin);
  const kAt=i=>isX?s.iy*nx+i:i*nx+s.ix;
  const handles=[];
  const hk=M.drag?.handle?.key||M.hoverHandle||'';

  // Gridlines
  ctx.strokeStyle='#e8edf5';ctx.lineWidth=1;
  ctx.font=FONT;ctx.fillStyle='#728098';
  for(const [v,t] of ticks(zLo,zHi,Math.max(2,Math.floor((B-T)/36)))){
   const y=Y(v);
   ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(R,y);ctx.stroke();
   ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText(t,L-6,y);
  }
  ctx.save();ctx.setLineDash([3,3]);ctx.strokeStyle='#edf1f7';
  for(const [v,t] of ticks(amin,amax,Math.max(2,Math.floor((R-L)/65)))){
   const x=X(v);
   ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,B);ctx.stroke();
   ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(t,clamp(x,L+8,R-8),B+4);
  }
  ctx.restore();
  ctx.strokeStyle='#c5cfdf';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(L,T);ctx.lineTo(L,B);ctx.lineTo(R,B);ctx.stroke();

  // Shading band for affected range along this slice
  const inR=s.mode==='follow'?(isX?s.innerX:(s.linkXY?s.innerX:s.innerY)):0;
  const outR=s.mode==='follow'?(isX?s.outerX:(s.linkXY?s.outerX:s.outerY)):s.mode==='box'?s.boxFade:(isX?s.rx:(s.linkXY?s.rx:s.ry));
  const loCore=s.mode==='box'?(isX?s.x0:s.y0):clamp(idx-inR,0,n-1);
  const hiCore=s.mode==='box'?(isX?s.x1:s.y1):clamp(idx+inR,0,n-1);
  const loOut=s.mode==='follow'||s.mode==='box'?clamp(loCore-outR,0,n-1):clamp(idx-outR,0,n-1);
  const hiOut=s.mode==='follow'||s.mode==='box'?clamp(hiCore+outR,0,n-1):clamp(idx+outR,0,n-1);
  if(hasStrip){
   const xol=Math.min(X(arr[loOut]),X(arr[hiOut])),xor=Math.max(X(arr[loOut]),X(arr[hiOut]));
   ctx.fillStyle=isX?'rgba(48,91,238,.06)':'rgba(0,133,117,.06)';
   ctx.fillRect(xol,T,xor-xol,B-T);
   if(s.mode==='follow'||s.mode==='box'){
    const xcl=Math.min(X(arr[loCore]),X(arr[hiCore])),xcr=Math.max(X(arr[loCore]),X(arr[hiCore]));
    ctx.fillStyle=isX?'rgba(48,91,238,.1)':'rgba(0,133,117,.1)';
    ctx.fillRect(xcl,T,xcr-xcl,B-T);
   }
  }

  // Clip curve area so zoomed Z ranges never spill into handles or ticks
  ctx.save();ctx.beginPath();ctx.rect(L-5,T-5,R-L+10,B-T+10);ctx.clip();

  // Collect all slices included in current modification range, sorted front (light) -> back (dark)
  const scopeAll=[];
  if(s.adj&&s.scope!=='slice'&&s.mode!=='single'){
   for(let fj=0;fj<fMax;fj++){
    let iFirst=n,iLast=-1;
    for(let i=0;i<n;i++){
     const k=isX?fj*nx+i:i*nx+fj;
     if(w[k]>0){if(i<iFirst)iFirst=i;if(i>iLast)iLast=i}
    }
    if(iFirst<=iLast)scopeAll.push({fj,iFirst,iLast,coord:otherArr[fj]});
   }
   scopeAll.sort((a,b)=>a.coord-b.coord);
  }
  const hasScopeFan=scopeAll.length>1;

  // Main polyline + soft fill prep
  const ghostAuto=!!(M.drag?.rawZ&&s.smooth.auto&&s.smooth.power&&!M.sameArr(M.drag.rawZ,s.z));
  const mainZ=ghostAuto?M.drag.rawZ:s.z;
  const grad=ctx.createLinearGradient(0,T,0,B);
  grad.addColorStop(0,accent+(hasScopeFan||multi?'14':'28'));grad.addColorStop(1,accent+'02');
  ctx.fillStyle=grad;ctx.beginPath();
  ctx.moveTo(X(arr[0]),B);
  for(let i=0;i<n;i++)ctx.lineTo(X(arr[i]),Y(mainZ[kAt(i)]));
  ctx.lineTo(X(arr[n-1]),B);ctx.closePath();ctx.fill();

  // Other visible surfaces' slices at active coordinate (with display-only spread offset if active)
  const sliceTags=[];
  if(multi){
   const targetCoord=otherArr[fixed];
   const gapS=M.stackMode==='spread'?M.spreadGap25(M.book,M.spreadPct):0;
   ctx.save();ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=.78;
   for(const sf of vis){
    if(sf===s)continue;
    const pts=sampleOtherSlice(sf,isX,targetCoord);
    if(!pts||pts.length<2)continue;
    const off=M.surfViewOffset(sf,vis,s,gapS,M.stackMode);
    ctx.strokeStyle=sf.color;ctx.beginPath();
    let endX=0,endY=0;
    for(let i=0;i<pts.length;i++){
     const px=X(pts[i][0]),py=Y(pts[i][1]+off);
     if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
     endX=px;endY=py;
    }
    ctx.stroke();
    if(off)sliceTags.push({col:sf.color,txt:(off>0?'+':'')+fmt(off,4),x:endX,y:endY});
   }
   ctx.restore();
  }

  // Modification-scope slices: draw back (dark) first, front (light) on top (浅色在前，深色在后)
  if(hasScopeFan){
   const maxDraw=M.drag?28:48,total=scopeAll.length;
   const pStep=Math.max(1,Math.ceil(n/(M.drag?128:220)));
   const drawIdx=[];
   if(total<=maxDraw){for(let m=0;m<total;m++)drawIdx.push(m)}
   else{
    for(let m=0;m<maxDraw;m++)drawIdx.push(Math.round(m*(total-1)/(maxDraw-1)));
   }
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
   for(let di=drawIdx.length-1;di>=0;di--){
    const rank=drawIdx[di],item=scopeAll[rank];
    if(item.fj===fixed)continue;
    const t=rank/(total-1); // 0 = front (light), 1 = back (dark)
    const [cr,cg,cb]=scopeRamp(isX,t);
    const kOf=i=>isX?item.fj*nx+i:i*nx+item.fj;
    // Full polyline slightly softer outside affected segment
    ctx.strokeStyle='rgba('+cr+','+cg+','+cb+',.46)';ctx.lineWidth=1.1;
    ctx.beginPath();
    for(let i=0;i<n;i+=pStep){const px=X(arr[i]),py=Y(s.z[kOf(i)]);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
    if((n-1)%pStep!==0)ctx.lineTo(X(arr[n-1]),Y(s.z[kOf(n-1)]));
    ctx.stroke();
    // Emphasize affected segment with strong alpha so front (light) visibly overlays back (dark)
    const a0=Math.max(0,item.iFirst-1),a1=Math.min(n-1,item.iLast+1);
    ctx.strokeStyle='rgba('+cr+','+cg+','+cb+',.94)';ctx.lineWidth=1.65;
    ctx.beginPath();
    for(let i=a0;i<=a1;i+=pStep){const px=X(arr[i]),py=Y(s.z[kOf(i)]);if(i===a0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
    if((a1-a0)%pStep!==0)ctx.lineTo(X(arr[a1]),Y(s.z[kOf(a1)]));
    ctx.stroke();
   }
   ctx.restore();
  }

  // Original curve dashed
  if(s.compare){
   let diff=false;
   for(let i=0;i<n;i++)if(s.z[kAt(i)]!==s.orig[kAt(i)]){diff=true;break}
   if(diff){
    ctx.save();ctx.strokeStyle='rgba(126,142,168,.62)';ctx.lineWidth=1.6;ctx.setLineDash([5,4]);
    ctx.beginPath();
    for(let i=0;i<n;i++){const px=X(arr[i]),py=Y(s.orig[kAt(i)]);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
    ctx.stroke();ctx.restore();
   }
  }

  // Active center vertical guide
  const cx=X(arr[idx]),cy=Y(s.z[kAt(idx)]);
  ctx.save();ctx.strokeStyle=accent+'88';ctx.lineWidth=1;ctx.setLineDash([3,3]);
  ctx.beginPath();ctx.moveTo(cx,T);ctx.lineTo(cx,B);ctx.stroke();ctx.restore();

  // Active slice stroke (with white halo when overlaid with scope fan or other surfaces)
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  for(let i=0;i<n;i++){const px=X(arr[i]),py=Y(mainZ[kAt(i)]);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
  if(hasScopeFan||multi){ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=4.2;ctx.stroke()}
  ctx.strokeStyle=accent;ctx.lineWidth=2.3;ctx.stroke();

  // Predicted smoothed polyline (teal dashed) + changed-point dots
  const predZ=ghostAuto?s.z:(smInfo&&smInfo.changed?smInfo.next:null);
  if(predZ){
   ctx.save();ctx.strokeStyle='#008b76';ctx.lineWidth=2.2;ctx.setLineDash([5,3]);
   ctx.beginPath();
   for(let i=0;i<n;i++){const px=X(arr[i]),py=Y(predZ[kAt(i)]);if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
   ctx.stroke();ctx.restore();
   if(n<=160){
    for(let i=0;i<n;i++){
     const k=kAt(i);if(predZ[k]===mainZ[k])continue;
     ctx.fillStyle='white';ctx.strokeStyle='#008b76';ctx.lineWidth=1.5;
     ctx.beginPath();ctx.arc(X(arr[i]),Y(predZ[k]),3,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
   }
  }

  // Points
  let prevX=-99;
  for(let i=0;i<n;i++){
   const k=kAt(i),px=X(arr[i]),py=Y(mainZ[k]);
   if(i===idx)continue;
   if(Math.abs(px-prevX)<8&&!s.locked[k])continue;
   prevX=px;
   if(s.locked[k]){
    ctx.fillStyle='#df922b';ctx.strokeStyle='white';ctx.lineWidth=1;
    ctx.fillRect(px-3.5,py-3.5,7,7);ctx.strokeRect(px-3.5,py-3.5,7,7);
   }else{
    const wi=w[k];
    ctx.fillStyle=wi>0?accent:'white';ctx.strokeStyle=accent;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(px,py,3.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(wi>0&&wi<1){ctx.fillStyle='rgba(255,255,255,'+(1-wi)+')';ctx.beginPath();ctx.arc(px,py,2.4,0,Math.PI*2);ctx.fill()}
   }
  }
  // Active point
  const ak=kAt(idx);
  const acy=Y(mainZ[ak]);
  ctx.fillStyle=(s.locked[ak]?'#ca8122':accent)+'26';ctx.beginPath();ctx.arc(cx,acy,9.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=s.locked[ak]?'#ca8122':accent;ctx.strokeStyle='white';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(cx,acy,5,0,Math.PI*2);ctx.fill();ctx.stroke();

  ctx.restore(); // end curve clip

  // Display-only offset tags on other surfaces' slices when spread is active
  if(sliceTags.length&&R-L>180){
   ctx.save();ctx.font='600 9.5px "Segoe UI","Microsoft YaHei UI",sans-serif';
   ctx.textAlign='right';ctx.textBaseline='middle';
   const usedY=[];
   const minY=T+(hasScopeFan?24:8),maxY=B-8;
   for(const tg of sliceTags){
    let ty=clamp(tg.y,minY,maxY);
    while(usedY.some(uy=>Math.abs(uy-ty)<12)&&ty-12>=minY)ty-=12;
    while(usedY.some(uy=>Math.abs(uy-ty)<12)&&ty+12<=maxY)ty+=12;
    usedY.push(ty);
    const tw=ctx.measureText(tg.txt).width+8;
    const tx=clamp(tg.x-2,L+tw+2,R-2);
    ctx.fillStyle='rgba(255,255,255,.88)';rrect(ctx,tx-tw,ty-6.5,tw,13,3);ctx.fill();
    ctx.fillStyle=tg.col;ctx.fillText(tg.txt,tx-4,ty+.4);
   }
   ctx.restore();
  }

  // Compact depth legend for scope slices (浅色在前，深色在后)
  if(hasScopeFan&&R-L>165){
   const oLbl=isX?s.ylabel:s.xlabel;
   const leftTxt='浅 '+oLbl+'='+fmt(scopeAll[0].coord,4);
   const rightTxt=fmt(scopeAll.at(-1).coord,4)+' 深 · '+scopeAll.length+'条';
   const barW=26;
   ctx.save();ctx.font='10px "Segoe UI","Microsoft YaHei UI",sans-serif';
   const lw1=ctx.measureText(leftTxt).width,lw2=ctx.measureText(rightTxt).width;
   const pw=lw1+barW+lw2+18,ph=16,px=R-pw-4,py=T+4;
   ctx.fillStyle='rgba(255,255,255,.86)';ctx.strokeStyle='#dce4f1';ctx.lineWidth=.8;
   rrect(ctx,px,py,pw,ph,4);ctx.fill();ctx.stroke();
   ctx.fillStyle='#52617d';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.fillText(leftTxt,px+5,py+8.5);
   const bx=px+5+lw1+4,lg=ctx.createLinearGradient(bx,0,bx+barW,0);
   lg.addColorStop(0,'rgb('+scopeRamp(isX,0).join(',')+')');
   lg.addColorStop(.5,'rgb('+scopeRamp(isX,.5).join(',')+')');
   lg.addColorStop(1,'rgb('+scopeRamp(isX,1).join(',')+')');
   ctx.fillStyle=lg;rrect(ctx,bx,py+5.5,barW,5,2);ctx.fill();
   ctx.fillStyle='#2a3854';ctx.fillText(rightTxt,bx+barW+4,py+8.5);
   ctx.restore();
  }

  // Bottom teal smooth-scope bar along this slice when smoothing is auto or previewed
  if((smInfo||s.smooth.auto)&&s.smooth.power){
   const mask=smInfo?smInfo.mask:M.smoothMask25(s,w,M.scopeAxis||M.lastAxis);
   let run=-1;
   ctx.save();ctx.strokeStyle='#079983';ctx.lineWidth=2.8;ctx.lineCap='round';
   for(let i=0;i<=n;i++){
    const on=i<n&&mask[kAt(i)];
    if(on&&run<0)run=i;
    if(!on&&run>=0){
     let x1=X(arr[run]),x2=X(arr[i-1]);if(x1>x2)[x1,x2]=[x2,x1];
     ctx.beginPath();ctx.moveTo(clamp(x1-2,L,R),B-1.5);ctx.lineTo(clamp(x2+2,L,R),B-1.5);ctx.stroke();
     run=-1;
    }
   }
   ctx.restore();
  }

  // Top weight profile strip & visual range handles
  if(hasStrip){
   const yTop=T-26,yBot=T-4,yMid=T-14;
   ctx.fillStyle=isX?'#e5ecff':'#e1f5f1';
   ctx.beginPath();ctx.moveTo(X(arr[loOut]),yBot);
   for(let i=loOut;i<=hiOut;i++)ctx.lineTo(X(arr[i]),yBot-w[kAt(i)]*(yBot-yTop));
   ctx.lineTo(X(arr[hiOut]),yBot);ctx.closePath();ctx.fill();
   ctx.strokeStyle=isX?'#7699fa':'#52b5a6';ctx.lineWidth=1.5;
   ctx.beginPath();
   for(let i=loOut;i<=hiOut;i++){const px=X(arr[i]),py=yBot-w[kAt(i)]*(yBot-yTop);if(i===loOut)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
   ctx.stroke();
   const addH=(h,col,shape)=>{
    handles.push(h);
    drawHandle(ctx,h.x,h.y,col,shape,hk===h.key,M.drag?.handle?.key===h.key);
   };
   const ord=Math.sign(arr[n-1]-arr[0])||1;
   const ax=isX?'x':'y';
   if(s.mode==='follow'){
    ctx.strokeStyle=accent;ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(X(arr[loCore]),yTop);ctx.lineTo(X(arr[hiCore]),yTop);ctx.stroke();
    const gap=Math.abs(X(arr[hiCore])-X(arr[loCore])),pad=Math.max(0,(18-gap)/2);
    for(const stp of [-1,1]){
     const iIn=stp<0?loCore:hiCore,iOut=stp<0?loOut:hiOut;
     const sd=stp*ord;
     addH({key:kind+'_in'+stp,kind:isX?'innerX':'innerY',axis:ax,step:stp,x:X(arr[iIn])+sd*pad,y:yTop,cursor:'ew-resize'},'#2a57eb','square');
     addH({key:kind+'_out'+stp,kind:isX?'outerX':'outerY',axis:ax,step:stp,x:X(arr[iOut])+sd*Math.max(0,12-Math.abs(X(arr[iOut])-X(arr[iIn])))*(iOut===iIn?1:0),y:yBot-1,cursor:'ew-resize'},'#008575','diamond');
    }
   }else if(s.mode==='smooth'||s.mode==='linear'){
    for(const stp of [-1,1]){
     const iOut=stp<0?loOut:hiOut;if(iOut===idx)continue;
     addH({key:kind+'_r'+stp,kind:isX?'rx':'ry',axis:ax,step:stp,x:X(arr[iOut]),y:yMid,cursor:'ew-resize'},accent,'vbar');
    }
   }else if(s.mode==='box'){
    const xl=X(arr[loCore]),xr=X(arr[hiCore]);
    ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(xl,yMid);ctx.lineTo(xr,yMid);ctx.stroke();
    addH({key:kind+'_b0',kind:isX?'boxX0':'boxY0',axis:ax,x:xl,y:yMid,cursor:'ew-resize'},accent,'vbar');
    addH({key:kind+'_b1',kind:isX?'boxX1':'boxY1',axis:ax,x:xr,y:yMid,cursor:'ew-resize'},accent,'vbar');
    for(const stp of [-1,1]){
     const iOut=stp<0?loOut:hiOut,bx=stp<0?xl:xr,sd=stp*ord;
     addH({key:kind+'_bf'+stp,kind:'boxFade',axis:ax,step:stp,bound:stp<0?loCore:hiCore,x:X(arr[iOut])+(Math.abs(X(arr[iOut])-bx)<14?sd*14:0),y:yBot-1,cursor:'ew-resize'},'#008575','diamond');
    }
    const bl=Math.min(xl,xr),br=Math.max(xl,xr);
    if(br-bl>20)handles.push({key:kind+'_bm',kind:isX?'boxMoveX':'boxMoveY',axis:ax,x1:bl+9,x2:br-9,y:yMid,ry:9,cursor:'grab'});
   }
  }

  // Axis name
  ctx.font=FONT_B;ctx.fillStyle='#4b5b76';
  ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(isX?s.xlabel:s.ylabel,R,H-1);
  ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(s.zlabel,4,3);

  // Hover/drag pill
  const hv=M.hover?.pane===kind?M.hover:null;
  const activeDrag=M.drag?.pane===kind&&M.drag.kind==='pt';
  if(activeDrag||hv){
   const si=activeDrag?idx:(isX?hv.ix:hv.iy),sk=kAt(si);
   const px=X(arr[si]),py=Y(s.z[sk]),dz=round(s.z[sk]-s.orig[sk]);
   if(!activeDrag&&si!==idx){ctx.fillStyle='#1f2f4d';ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px,py,4.4,0,Math.PI*2);ctx.fill();ctx.stroke()}
   pill(ctx,px,py<T+30?py+22:py-22,(isX?s.xlabel:s.ylabel)+' '+fmt(arr[si],5)+' · '+s.zlabel+' '+fmt(s.z[sk],6)+(dz?' ('+(dz>0?'+':'')+fmt(dz,5)+')':''),activeDrag?accent:'#1f2f4d',W,H,L);
  }
  M.geom[kind]={L,R,T,B,X,Y,uX,uY,handles,W,H,scopeCount:scopeAll.length,scopeFront:scopeAll[0]?.coord??null,scopeBack:scopeAll.at(-1)?.coord??null,scopeOrder:scopeAll.map(e=>e.fj)};
 }

 M.renderAll=function(){
  const s=M.S;if(!s)return;
  const lay=$('app25d')?.dataset.layout||'quad';
  const baseSt=M.book?M.bookZStats(M.book,M.stackMode):M.zStats(s);
  const dispSt=M.book?M.displayZStats(M.book,M.stackMode,M.spreadPct):baseSt;
  const ax=M.scopeAxis||M.lastAxis,w=M.cachedWeights(s,ax);
  // Fast path: orbiting only affects 3D view
  if(M.drag?.kind==='orbit'){
   if(lay==='quad'||lay==='3d')render3D(s,dispSt,w,null,null);
   return;
  }
  const wantPlotSm=(M.smHover||M.smPin)&&!M.drag&&!(M.smDragging&&s.z.length>16000);
  const skipMini=!!(s.z.length>4000&&((M.drag&&['z','pt','brush'].includes(M.drag.kind))||(M.smDragging&&s.z.length>16000)));
  if(skipMini){
   const txt=$('s25SmPrevTxt');if(txt&&M.smDragging)txt.textContent='松开滑条后更新预测…';
  }else{
   const smInfo=getSmoothPreview(s,w,ax);
   renderSmoothMini(s,smInfo);
   if(lay==='quad'||lay==='3d')render3D(s,dispSt,w,null,wantPlotSm&&smInfo.changed?smInfo.next:null);
   if(lay==='quad'||lay==='xy')renderXY(s,baseSt,w);
   if(lay==='quad'||lay==='xz')renderSlice('xz',s,dispSt,w,wantPlotSm?smInfo:null);
   if(lay==='quad'||lay==='yz')renderSlice('yz',s,dispSt,w,wantPlotSm?smInfo:null);
   return;
  }
  if(lay==='quad'||lay==='3d')render3D(s,dispSt,w,null,null);
  if(lay==='quad'||lay==='xy')renderXY(s,baseSt,w);
  if(lay==='quad'||lay==='xz')renderSlice('xz',s,dispSt,w,null);
  if(lay==='quad'||lay==='yz')renderSlice('yz',s,dispSt,w,null);
 };
 M.render3DExport=function(){
  const s=M.S,st=M.book?M.displayZStats(M.book,M.stackMode,M.spreadPct):M.zStats(s),w=M.computeWeights(s);
  const cv=document.createElement('canvas'),W=1200,H=860,dpr=2;
  cv.width=W*dpr;cv.height=H*dpr;
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  render3D(s,st,w,{ctx,W,H,cv});
  return cv;
 };
})(window.S25D);
