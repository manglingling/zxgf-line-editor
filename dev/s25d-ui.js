(function(M){
 'use strict';
 let inited=false,rafId=0,saveTimer25=0,storageBad=false,storageFailCells=Infinity,storageWarned=false;
 let dualX=null,dualY=null,lastBrushAt=0,lastZTap=null,wheelSess=null,prevDesktopLayout='quad';
 const is25=()=>document.body.dataset.app==='25d';
 const S=()=>M.S;
 function useBook25(b){M.book=b;M.S=b.surfaces[b.active];M.zRev++}
 function sameBook25(a,b){
  if(!a||!b||a.active!==b.active||a.surfaces.length!==b.surfaces.length)return false;
  for(let i=0;i<a.surfaces.length;i++){
   const sa=a.surfaces[i],sb=b.surfaces[i];
   if(!M.sameArr(sa.z,sb.z)||!M.sameArr(sa.x,sb.x)||!M.sameArr(sa.y,sb.y))return false;
  }
  return true;
 }
 function switchSurf(i){
  if(M.drag||!M.book||i===M.book.active||!M.book.surfaces[i])return;
  flushWheel25(false);
  M.book.active=i;M.S=M.book.surfaces[i];
  if(!M.S.visible)M.S.visible=true;
  M.zRev++;M.tool='edit';M.hover=null;M.hoverHandle=null;
  syncUI();save25();
 }
 function toggleSurfVis(i){
  if(M.drag||!M.book||i===M.book.active||!M.book.surfaces[i])return;
  if(M.stackMode==='solo'){
   M.stackMode='stack';
   if(!M.book.surfaces[i].visible){
    const bb=M.snapBook25(M.book);M.book.surfaces[i].visible=true;commit25(bb);
   }else{syncUI();save25()}
   notify('已退出仅当前模式');return;
  }
  const bb=M.snapBook25(M.book);
  M.book.surfaces[i].visible=!M.book.surfaces[i].visible;
  commit25(bb);
 }
 function setStackMode(mode,quiet=false){
  if(!['stack','spread','solo'].includes(mode))return;
  if(M.stackMode===mode)return;
  M.stackMode=mode;
  syncUI();save25();
  if(!quiet&&M.book?.surfaces.length>1){
   notify(mode==='spread'?'已切换为错层视图（仅偏移显示，不改数据）· 按 O 叠合对比':mode==='solo'?'已切换为仅看当前曲面 · 按 Shift+O 恢复':'已切换为叠合视图（真实 Z 高度对比）');
  }
 }

 // --- Brand workspace switcher ---
 const brandBtn=$('brandBtn'),brandMenu=$('brandMenu');
 function closeBrand(){brandMenu.hidden=true;brandBtn.setAttribute('aria-expanded','false')}
 brandBtn.onclick=e=>{
  e.stopPropagation();
  const open=brandMenu.hidden;
  $('menu').hidden=true;if($('s25Menu'))$('s25Menu').hidden=true;
  brandMenu.hidden=!open;brandBtn.setAttribute('aria-expanded',String(open));
 };
 all('#brandMenu [data-app]').forEach(b=>b.onclick=()=>{setApp(b.dataset.app);closeBrand()});
 document.addEventListener('click',e=>{
  if(!e.target.closest('.brandWrap'))closeBrand();
  if(!e.target.closest('#s25Export')&&!e.target.closest('#s25Menu')&&$('s25Menu'))$('s25Menu').hidden=true;
 });
 function setApp(app){
  const to25=app==='25d';
  if(to25&&is25())return;
  if(!to25&&!is25())return;
  if(typeof finish==='function')finish(true);
  flushWheel25(false);
  cancelDrag(true);
  $('menu').hidden=true;if($('s25Menu'))$('s25Menu').hidden=true;
  if($('dialog').open)$('dialog').close();
  if(to25){
   document.body.dataset.app='25d';
   $('brandBadge').hidden=false;
   if(!inited)init25();
   if(window.innerWidth<=560&&M.layout==='quad')setLayout('3d',false);
   syncUI();
   requestAnimationFrame(()=>M.renderAll());
   try{history.replaceState(null,'','#2.5d')}catch{location.hash='#2.5d'}
  }else{
   delete document.body.dataset.app;
   $('brandBadge').hidden=true;
   if(typeof update==='function')update(false);
   requestAnimationFrame(()=>{if(typeof draw==='function')draw()});
   try{history.replaceState(null,'',location.pathname+location.search)}catch{location.hash=''}
  }
  all('#brandMenu [data-app]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.app===app)));
 }
 M.setApp=setApp;

 function scheduleRender(){
  if(rafId)return;
  rafId=requestAnimationFrame(()=>{rafId=0;if(is25()&&M.S)M.renderAll()});
 }
 function bookCells25(b){let n=0;if(b)for(const sf of b.surfaces)n+=sf.z.length;return n}
 function save25(){
  clearTimeout(saveTimer25);
  if(!M.book)return;
  const cells=bookCells25(M.book);
  if(cells<storageFailCells)storageFailCells=Infinity;
  const tooBig=cells>260000||cells>=storageFailCells;
  if(tooBig){
   storageBad=true;
   if($('s25Save'))$('s25Save').textContent='数据较大 · 请导出 JSON 保存';
   if(!storageWarned){storageWarned=true;notify('当前曲面数据较大，已暂停自动保存，请及时导出 2.5D 项目 JSON 备份')}
   return;
  }
  storageWarned=false;
  const delay=cells>50000?1200:300;
  saveTimer25=setTimeout(()=>{
   if(M.drag||!M.book)return;
   const curCells=bookCells25(M.book);
   if(curCells>260000||curCells>=storageFailCells)return;
   try{
    localStorage.setItem(M.KEY25,M.toBookJSON(M.book,true,M.zLock,{mode:M.stackMode,pct:M.spreadPct,wheel:M.wheel}));storageBad=false;
    $('s25Save').innerHTML=icon('saved',15)+'已保存到本地';
   }catch{
    storageBad=true;storageFailCells=curCells;
    if(!storageWarned){storageWarned=true;notify('曲面数据超出浏览器自动保存上限，请导出 2.5D 项目 JSON 备份')}
    $('s25Save').textContent='数据较大 · 请导出 JSON 保存';
   }
  },delay);
 }
 function commit25(beforeBook){
  M.zRev++;
  M.undo.push(beforeBook);
  // Count unique array cells across undo stack (unchanged surfaces & orig are shared by reference).
  const seen=new Set();
  for(const sf of M.book.surfaces){seen.add(sf.z);seen.add(sf.orig);seen.add(sf.locked)}
  let sum=0;
  for(let i=M.undo.length-1;i>=0;i--){
   for(const sf of M.undo[i].surfaces){
    if(!seen.has(sf.z)){seen.add(sf.z);sum+=sf.z.length}
    if(!seen.has(sf.orig)){seen.add(sf.orig);sum+=sf.orig.length}
    if(!seen.has(sf.locked)){seen.add(sf.locked);sum+=sf.locked.length>>2}
   }
   if((sum>8000000&&i<M.undo.length-1)||M.undo.length-i>40){M.undo.splice(0,i+1);break}
  }
  M.redo=[];syncUI();save25();
 }
 function history25(back){
  flushWheel25(false);
  const src=back?M.undo:M.redo,dst=back?M.redo:M.undo;
  if(!src.length||M.drag)return;
  dst.push(M.snapBook25(M.book));useBook25(src.pop());M.hover=null;M.hoverHandle=null;M.tool='edit';
  syncUI();save25();
 }
 function downloadGuide25(){
  download(new Blob([M.GUIDE],{type:'text/plain;charset=utf-8'}),'.txt','折线图2.5D坐标输出规范');
 }

 function setLayout(lay,remember=true){
  if(window.innerWidth<=560&&lay==='quad')lay='3d';
  M.layout=lay;
  if(remember&&lay!=='quad')prevDesktopLayout=lay;
  $('app25d').dataset.layout=lay;
  all('#s25Layouts [data-s25view]').forEach(b=>b.classList.toggle('on',b.dataset.s25view===lay));
  all('[data-max]').forEach(b=>{
   const full=b.dataset.max===lay;
   b.innerHTML=icon(full?'shrink':'expand',13);
   b.title=full?'还原四视图':'放大当前视图';
  });
  scheduleRender();
 }

 function setCam(preset){
  if(preset==='iso')M.cam={az:-0.68,el:0.56,zoom:1};
  else if(preset==='top')M.cam={az:0,el:Math.PI/2-0.02,zoom:1.1};
  else if(preset==='front')M.cam={az:0,el:0.02,zoom:1.1};
  else if(preset==='side')M.cam={az:-Math.PI/2,el:0.02,zoom:1.1};
  scheduleRender();
 }

 function renderSurfBar(){
  const b=M.book;if(!b)return;
  const s=S(),tabs=$('s25SurfList'),targets=M.followers25(b),multi=b.surfaces.length>1,solo=multi&&M.stackMode==='solo';
  const pos=tabs.scrollLeft;
  const html=b.surfaces.map((sf,i)=>{
   const act=sf===s,cls=(act?'selected ':'')+(sf.visible?'':'muted ')+(solo&&!act&&sf.visible?'soloDim':'');
   const eye=multi&&!act?'<span class="s25Eye" role="button" tabindex="-1" data-surf-vis="'+i+'" title="'+(solo?'点击显示并退出仅当前':sf.visible?'点击隐藏此曲面':'点击显示此曲面')+'">'+icon(sf.visible?'eye':'eyeOff',13)+'</span>':'';
   return '<button type="button" data-surf="'+i+'" class="'+cls.trim()+'" style="--ink:'+sf.color+'" aria-pressed="'+act+'" title="'+esc(sf.name)+' · '+sf.x.length+'×'+sf.y.length+(sf.visible?'':' · 已隐藏')+'"><span class="swatch" style="--ink:'+sf.color+'"></span><span class="lineName">'+esc(sf.name)+'</span>'+(targets.some(t=>t.i===i)?icon('link',13):'')+eye+'</button>';
  }).join('');
  if(tabs.cache!==html){
   tabs.innerHTML=html;tabs.cache=html;tabs.scrollLeft=pos;
   const sel=tabs.querySelector('.selected');
   if(sel&&(sel.offsetLeft<pos||sel.offsetLeft+sel.offsetWidth>pos+tabs.clientWidth))tabs.scrollLeft=sel.offsetLeft-10;
  }
  $('s25CrossSurf').classList.toggle('on',s.cross.on&&targets.length>0);
  $('s25CrossLabel').textContent=s.cross.on&&targets.length?'联动 '+targets.length+' 张':'跨面联动';
  $('s25CrossSurf').title=s.cross.on&&targets.length?'当前曲面带动 '+targets.length+' 张可见曲面':'设置当前曲面的跟随联动对象';
  all('[data-s25multi]').forEach(el=>el.hidden=!multi);
  all('#s25StackMode [data-smode]').forEach(btn=>{
   const on=btn.dataset.smode===M.stackMode;
   btn.classList.toggle('on',on);btn.setAttribute('aria-checked',String(on));
  });
  const showSpread=multi&&M.stackMode==='spread';
  $('s25SpreadWrap').hidden=!showSpread;
  if(showSpread){
   $('s25SpreadPct').value=M.spreadPct;
   $('s25SpreadPct').style.setProperty('--val',((M.spreadPct-5)/145*100)+'%');
   $('s25SpreadTxt').textContent=M.spreadPct+'%';
   const gap=M.spreadGap25(b,M.spreadPct);
   $('s25SpreadWrap').title='错层视图间距：约 '+fmt(gap,4)+' '+s.zlabel+'（仅影响显示，不改实际数据）';
  }
  const pill=$('s25ViewPill');
  if(multi&&M.stackMode!=='stack'){
   pill.hidden=false;
   pill.textContent=M.stackMode==='spread'?'点此叠合':'显示全部';
   pill.title=M.stackMode==='spread'?'当前为错层视图（不改数据），点击切回真实 Z 叠合对比 (O)':'当前仅显示选中曲面，点击恢复全部显示 (Shift+O)';
  }else pill.hidden=true;
 }

 function syncUI(){
  const s=S();if(!s)return;
  renderSurfBar();
  const nx=s.x.length,ny=s.y.length,k=s.iy*nx+s.ix,locked=s.locked[k],multi=M.book.surfaces.length>1;
  $('s25Name').textContent=s.name;
  if(is25())document.title=s.name+' · 折线工坊 2.5D';
  $('s25Undo').disabled=!M.undo.length;$('s25Redo').disabled=!M.redo.length;
  all('[data-s25tool]').forEach(b=>b.classList.toggle('on',b.dataset.s25tool===M.tool));
  $('s25BrushBar').hidden=M.tool!=='brush';
  $('s25WheelBar').hidden=M.tool!=='wheel';
  if(M.tool==='wheel'){
   const wh=M.wheel;
   $('s25WhMode').value=wh.mode;
   all('#s25WhOrder [data-word]').forEach(b=>{const on=+b.dataset.word===wh.order;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});
   $('s25WhShape').value=wh.shape;
   $('s25WhShape').hidden=wh.mode!=='deform';
   const st0=M.zStats(s),sp0=st0.zmax-st0.zmin||Math.abs(st0.zmin)*.3||2;
   const autoLbl=wh.mode==='deform'?fmt(M.fastRound(sp0*.02),3):'10%';
   $('s25WhStepLbl').textContent=wh.mode==='deform'?'步长':'比例%';
   $('s25WhStep').placeholder=autoLbl;
   if(document.activeElement!==$('s25WhStep'))$('s25WhStep').value=wh.step??'';
   if(!wheelSess)$('s25WhAcc').textContent='整页滚轮上下调 · Shift 精调';
  }
  all('[data-bdir]').forEach(b=>b.classList.toggle('on',+b.dataset.bdir===s.brushDir));
  all('[data-s25mode]').forEach(b=>b.classList.toggle('on',b.dataset.s25mode===s.mode));
  all('[data-pscope]').forEach(b=>b.classList.toggle('on',b.dataset.pscope===s.scope));
  all('#s25ShapeGrid [data-shape]').forEach(b=>{const on=b.dataset.shape===s.shape;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});
  $('s25Compare').checked=s.compare;$('s25Wire').checked=s.wire;$('s25Adj').checked=s.adj;$('s25Delta').checked=s.delta;
  $('s25Cmap').value=s.cmap;
  $('s25SnapToggle').classList.toggle('on',s.snap.on);
  $('s25SnapLabel').textContent=s.zlabel+' '+s.snap.step;

  // Pane headers
  const visCnt=M.visibleSurfaces25(M.book,M.stackMode).length;
  $('s25Meta3d').textContent=(visCnt>1?visCnt+' 张'+(M.stackMode==='spread'?'·错层':'')+' · ':multi&&M.stackMode==='solo'?'仅当前 · ':'')+nx+' × '+ny+' · '+s.zlabel;
  $('s25MetaXY').textContent=(multi?s.name+' · ':'')+(s.delta?'Δ'+s.zlabel+' 分布':s.zlabel+' 热力图');
  const lb=$('s25LockZ'),lockedZ=!!M.zLock;
  const lblTxt=(lockedZ?'已固定 ':'固定 ')+s.zlabel;
  if(lb.dataset.lbl!==lblTxt){lb.dataset.lbl=lblTxt;lb.innerHTML=icon(lockedZ?'lock':'unlock',12)+esc(lblTxt)}
  lb.classList.toggle('on',lockedZ);lb.setAttribute('aria-pressed',String(lockedZ));
  lb.title=(lockedZ?'解锁':'固定')+' '+s.zlabel+' 坐标显示范围'+(lockedZ?' · '+fmt(M.zLock[0],6)+' 至 '+fmt(M.zLock[1],6):'');
  $('s25ResetZ').hidden=!M.zView||lockedZ;
  $('s25MetaXZ').textContent=s.ylabel+' = '+fmt(s.y[s.iy],6);
  $('s25MetaYZ').textContent=s.xlabel+' = '+fmt(s.x[s.ix],6);
  $('s25SliceY').textContent=(s.iy+1)+'/'+ny;$('s25SliceX').textContent=(s.ix+1)+'/'+nx;
  $('s25PrevY').disabled=s.iy===0;$('s25NextY').disabled=s.iy===ny-1;
  $('s25PrevX').disabled=s.ix===0;$('s25NextX').disabled=s.ix===nx-1;

  // Node card
  $('s25GridTag').textContent=nx+' × '+ny;
  $('s25CoordIdx').textContent='('+(s.ix+1)+', '+(s.iy+1)+')';
  $('s25LblX').textContent=s.xlabel;$('s25LblY').textContent=s.ylabel;$('s25LblZ').textContent=s.zlabel;
  if(document.activeElement!==$('s25InX'))$('s25InX').value=s.x[s.ix];
  if(document.activeElement!==$('s25InY'))$('s25InY').value=s.y[s.iy];
  if(document.activeElement!==$('s25InZ'))$('s25InZ').value=s.z[k];
  $('s25InX').disabled=s.fixXY;$('s25InY').disabled=s.fixXY;
  $('s25InX').title=s.fixXY?'取消「固定 XY 网格」后可修改该网格线坐标':'修改后同步更新整列 '+s.xlabel+' 坐标';
  $('s25InY').title=s.fixXY?'取消「固定 XY 网格」后可修改该网格线坐标':'修改后同步更新整行 '+s.ylabel+' 坐标';
  $('s25InZ').disabled=locked;$('s25DecZ').disabled=locked;$('s25IncZ').disabled=locked;
  $('s25FixXY').checked=s.fixXY;
  const dz=round(s.z[k]-s.orig[k]);
  $('s25DzTag').textContent=dz?'Δ'+(dz>0?'+':'')+fmt(dz,5):'';
  $('s25DzTag').style.color=dz>0?'#008575':'#c95a2b';
  $('s25Lock').innerHTML=icon(locked?'unlock':'lock',14)+(locked?'解锁':'锁定');
  $('s25Lock').classList.toggle('on',locked);

  // Mode controls
  const isF=s.mode==='follow',isR=s.mode==='smooth'||s.mode==='linear',isB=s.mode==='box';
  $('s25PlaneScope').hidden=s.mode==='single'||s.mode==='all';
  $('s25LinkRow').hidden=!(isF||isR);
  $('s25LinkXY').checked=s.linkXY;
  const shEntry=M.SHAPES.find(([k])=>k===s.shape)||M.SHAPES[0];
  $('s25ShapeLbl').textContent='范围形状 · '+shEntry[1];
  const canRot=(isF||isR)&&!(s.linkXY&&(s.shape==='ellipse'||s.shape==='ring'));
  $('s25AngleRow').hidden=!canRot;
  if(canRot){
   $('s25Angle').value=s.angle||0;
   $('s25Angle').style.setProperty('--val',((s.angle||0)+180)/3.6+'%');
   $('s25AngleTxt').textContent=(s.angle||0)+'°';
  }
  $('s25FollowBox').hidden=!isF;
  $('s25RadBox').hidden=!isR;
  $('s25BoxBox').hidden=!isB;
  $('s25FadeBox').hidden=!(isF||isR||isB);
  $('s25CurveRow').hidden=s.mode==='linear';
  $('s25BrushCfg').hidden=M.tool!=='brush';
  $('s25ModeDesc').hidden=!(s.mode==='single'||s.mode==='all');
  if(s.mode==='single')$('s25ModeDesc').textContent='仅移动当前单个节点的 '+s.zlabel+'，其他节点保持原位。';
  if(s.mode==='all')$('s25ModeDesc').textContent='整张曲面所有未锁定节点等量平移。';

  if(isF){
   $('s25RowIY').hidden=s.linkXY;$('s25RowOY').hidden=s.linkXY;
   const isRing=s.shape==='ring';
   $('s25InIX').previousElementSibling.previousElementSibling.textContent=isRing?(s.linkXY?'内环半径':'内环 X'):(s.linkXY?'同步半径':'同步 X');
   $('s25InIY').previousElementSibling.previousElementSibling.textContent=isRing?'内环 Y':'同步 Y';
   $('s25InOX').previousElementSibling.previousElementSibling.textContent=isRing?(s.linkXY?'环带宽度':'环带 X'):(s.linkXY?'过渡宽度':'过渡 X');
   $('s25InOY').previousElementSibling.previousElementSibling.textContent=isRing?'环带 Y':'过渡 Y';
   const iy=s.linkXY?s.innerX:s.innerY,oy=s.linkXY?s.outerX:s.outerY;
   for(const [rId,iId,v] of [['s25RngIX','s25InIX',s.innerX],['s25RngIY','s25InIY',iy],['s25RngOX','s25InOX',s.outerX],['s25RngOY','s25InOY',oy]]){
    syncSlider($(rId),v,0,sliderMax);if(document.activeElement!==$(iId))$(iId).value=v;
   }
  }
  if(isR){
   $('s25RowRY').hidden=s.linkXY;
   $('s25InRX').previousElementSibling.previousElementSibling.textContent=s.linkXY?'联动半径':'半径 X';
   const ry=s.linkXY?s.rx:s.ry;
   for(const [rId,iId,v] of [['s25RngRX','s25InRX',s.rx],['s25RngRY','s25InRY',ry]]){
    syncSlider($(rId),v,1,sliderMax);if(document.activeElement!==$(iId))$(iId).value=v;
   }
  }
  if(isB){
   $('s25BX0').max=$('s25BX1').max=nx;$('s25BY0').max=$('s25BY1').max=ny;
   if(document.activeElement!==$('s25BX0'))$('s25BX0').value=s.x0+1;
   if(document.activeElement!==$('s25BX1'))$('s25BX1').value=s.x1+1;
   if(document.activeElement!==$('s25BY0'))$('s25BY0').value=s.y0+1;
   if(document.activeElement!==$('s25BY1'))$('s25BY1').value=s.y1+1;
   dualX.set(0,nx-1,s.x0,s.x1);dualY.set(0,ny-1,s.y0,s.y1);
   syncSlider($('s25RngBF'),s.boxFade,0,sliderMax);
   if(document.activeElement!==$('s25InBF'))$('s25InBF').value=s.boxFade;
   $('s25PickBox').classList.toggle('on',M.tool==='box');
  }
  if(isF||isR||isB){
   $('s25Curve').value=s.curve;
   $('s25Str').value=s.strength;$('s25Str').style.setProperty('--val',s.strength+'%');
   $('s25StrTxt').textContent=s.strength+'%';
   const hasOuter=isF?s.outerX>0||(!s.linkXY&&s.outerY>0):isB?s.boxFade>0:true;
   const cvName=s.mode==='linear'?'linear':s.curve;
   $('s25Graph').innerHTML=followProfileSvg(cvName,cvName,s.strength/100,s.strength/100,hasOuter,hasOuter,72,22);
  }
  $('s25BStep').value=s.brushStep;$('s25BStep').style.setProperty('--val',s.brushStep+'%');
  $('s25BStepTxt').textContent=s.brushStep+'%';

  // Smooth
  const w=M.cachedWeights(s,M.scopeAxis||M.lastAxis);
  const mask=M.smoothMask25(s,w,M.scopeAxis||M.lastAxis);
  let smCnt=0,wCnt=0;
  for(let i=0;i<mask.length;i++){if(mask[i])smCnt++;if(w[i]>0)wCnt++}
  const smMethod=s.smooth.method||'laplacian',mInfo=M.SMOOTH_MODES[smMethod]||M.SMOOTH_MODES.laplacian;
  $('s25AutoSm').checked=s.smooth.auto;$('s25SmMode').value=smMethod;
  $('s25SmHint').textContent=mInfo[1];
  $('s25SmGraph').innerHTML=M.smoothIconSvg(smMethod,s.smooth.keepCenter);
  $('s25SmScope').value=s.smooth.scope;
  $('s25SmPow').value=s.smooth.power;$('s25SmPow').style.setProperty('--val',s.smooth.power+'%');
  $('s25SmPowTxt').textContent=s.smooth.power+'%';
  $('s25KeepCtr').checked=s.smooth.keepCenter;$('s25KeepEdge').checked=s.smooth.keepEdge;
  $('s25SmCnt').textContent=smCnt+' 点';
  $('s25SmOnce').disabled=!s.smooth.power||!smCnt;
  $('s25SmPin').checked=M.smPin;
  $('s25SmPrev').classList.toggle('live',M.smHover||M.smPin);

  $('s25Summary').innerHTML=locked&&!isB&&s.mode!=='all'?icon('lock',15)+'当前节点已锁定':icon('link',15)+'本次影响 <strong>'+wCnt+'</strong> 个节点'+(s.scope==='slice'&&!['single','all'].includes(s.mode)?'（仅当前剖面）':'');

  const st=M.zStats(s);
  $('s25Stats').textContent=s.zlabel+' '+fmt(st.zmin,5)+' – '+fmt(st.zmax,5)+(st.changed?' · 已改 '+st.changed+' 点（最大 Δ'+fmt(st.dmax,4)+'）':'');
  if(!M.drag){
   $('s25Tip').textContent={
    edit:'在 3D / X-Z / Y-Z 上下拖动改 '+s.zlabel+' · 3D 空白处拖动旋转 · 拖蓝/绿手柄调范围',
    brush:'在 X-Y 顶面按住涂抹'+(s.brushDir>0?'抬高':'压低')+' '+s.zlabel+'（按住 Shift 临时反向）· Esc 退出',
    box:'在 X-Y 顶面拖动框选矩形区域 · 松开后继续编辑 · Esc 取消',
    orbit:'拖动 3D 视图旋转视角 · 滚轮缩放 · 按 F 复位',
    wheel:'在任意视图滚动滚轮实时调节 '+M.wheel.order+' 阶'+({deform:'多项式形变',detrend:'去基底',tofit:'向拟合靠拢'})[M.wheel.mode]+' · Shift 精调 · Ctrl+滚轮缩放 3D · Esc 退出'
   }[M.tool];
  }
  syncHandleRing();
  scheduleRender();
 }

 function syncHandleRing(){
  const hk=M.drag?.handle?.kind||'';
  const s=S();if(!s)return;
  const ids={
   s25InIX:hk==='innerX',s25InIY:hk==='innerY'||(s.linkXY&&hk==='innerX'),
   s25InOX:hk==='outerX',s25InOY:hk==='outerY'||(s.linkXY&&hk==='outerX'),
   s25InRX:hk==='rx',s25InRY:hk==='ry'||(s.linkXY&&hk==='rx'),
   s25BX0:hk==='boxX0'||hk==='boxMoveX',s25BX1:hk==='boxX1'||hk==='boxMoveX',
   s25BY0:hk==='boxY0'||hk==='boxMoveY',s25BY1:hk==='boxY1'||hk==='boxMoveY',
   s25InBF:hk==='boxFade'
  };
  for(const [id,on] of Object.entries(ids))$(id)?.classList.toggle('adjusting',on);
 }

 // --- Coordinate helpers ---
 function posOf(cv,e){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function nearestIdx(arr,mapFn,px){
  let best=0,dist=Infinity;
  for(let i=0;i<arr.length;i++){const d=Math.abs(mapFn(arr[i])-px);if(d<dist){dist=d;best=i}}
  return best;
 }
 function hit25(handles,x,y,touch){
  if(!handles)return null;
  const pad=touch?6:0;
  for(const h of handles){
   if(h.x1!==undefined){if(x>=h.x1&&x<=h.x2&&Math.abs(y-h.y)<=(h.ry||9)+pad)return h}
   else if(Math.abs(x-h.x)<=(h.rx||10)+pad&&Math.abs(y-h.y)<=(h.ry||10)+pad)return h;
  }
  return null;
 }
 function nearest3D(x,y,thresh){
  const g=M.geom['3d'],s=S();if(!g||!s)return null;
  const nx=s.x.length;let best=null,dist=thresh*thresh;
  for(const j of g.iyList)for(const i of g.ixList){
   const [px,py]=g.projPt(s.x[i],s.y[j],s.z[j*nx+i]);
   const d=(px-x)**2+(py-y)**2;
   if(d<dist){dist=d;best={ix:i,iy:j}}
  }
  return best;
 }

 function applyHandle(h,x,y){
  const s=S(),b=M.drag.before,nx=s.x.length,ny=s.y.length;
  const g=M.geom[M.drag.pane];if(!g)return;
  const idxX=()=>nearestIdx(s.x,g.X,x);
  const idxY=()=>nearestIdx(s.y,M.drag.pane==='xy'?g.Y:g.X,M.drag.pane==='xy'?y:x);
  const distCells=isX=>{
   if(M.drag.pane==='xy'&&h.vec&&g.cell){
    const cx=g.ixX(b.ix),cy=g.iyY(b.iy);
    return Math.round(((x-cx)*h.vec[0]+(y-cy)*h.vec[1])/g.cell)*h.step;
   }
   const i=isX?idxX():idxY(),ctr=isX?b.ix:b.iy;
   return (i-ctr)*h.step;
  };
  const changed=()=>{syncUI()};
  if(h.kind==='innerX'||h.kind==='innerY'){
   const isX=h.kind==='innerX',v=clamp(distCells(isX),0,isX?nx-1:ny-1);
   if(s.linkXY){s.innerX=s.innerY=v}else if(isX)s.innerX=v;else s.innerY=v;
   changed();
  }else if(h.kind==='outerX'||h.kind==='outerY'){
   const isX=h.kind==='outerX',inR=isX?s.innerX:(s.linkXY?s.innerX:s.innerY);
   const v=clamp(distCells(isX)-inR,0,isX?nx-1:ny-1);
   if(s.linkXY){s.outerX=s.outerY=v}else if(isX)s.outerX=v;else s.outerY=v;
   changed();
  }else if(h.kind==='rx'||h.kind==='ry'){
   const isX=h.kind==='rx',v=clamp(distCells(isX),1,isX?nx-1:ny-1);
   if(s.linkXY){s.rx=s.ry=v}else if(isX)s.rx=v;else s.ry=v;
   changed();
  }else if(h.kind==='boxX0'){s.x0=Math.min(idxX(),s.x1);s.ix=clamp(s.ix,s.x0,s.x1);changed()}
  else if(h.kind==='boxX1'){s.x1=Math.max(idxX(),s.x0);s.ix=clamp(s.ix,s.x0,s.x1);changed()}
  else if(h.kind==='boxY0'){s.y0=Math.min(idxY(),s.y1);s.iy=clamp(s.iy,s.y0,s.y1);changed()}
  else if(h.kind==='boxY1'){s.y1=Math.max(idxY(),s.y0);s.iy=clamp(s.iy,s.y0,s.y1);changed()}
  else if(h.kind==='boxFade'){
   const i=h.axis==='x'?idxX():idxY(),lim=h.axis==='x'?nx-1:ny-1;
   s.boxFade=clamp((i-h.bound)*h.step,0,lim);changed();
  }else if(h.kind==='boxMoveX'){
   const d=idxX()-M.drag.anchor,span=b.x1-b.x0;
   s.x0=clamp(b.x0+d,0,nx-1-span);s.x1=s.x0+span;s.ix=clamp(b.ix+(s.x0-b.x0),s.x0,s.x1);changed();
  }else if(h.kind==='boxMoveY'){
   const d=idxY()-M.drag.anchor,span=b.y1-b.y0;
   s.y0=clamp(b.y0+d,0,ny-1-span);s.y1=s.y0+span;s.iy=clamp(b.iy+(s.y0-b.y0),s.y0,s.y1);changed();
  }else if(h.kind==='sliceX'){
   const i=idxX();if(i!==s.ix){s.ix=i;M.lastAxis='y';syncUI()}
  }else if(h.kind==='sliceY'){
   const j=idxY();if(j!==s.iy){s.iy=j;M.lastAxis='x';syncUI()}
  }
  $('s25Tip').textContent='拖动调整范围 · 松开确定 · Esc 取消';
 }

 function applyDeltaZ(beforeBook,w,dyZ,axis,bypass){
  const s=S(),bs=beforeBook.surfaces[beforeBook.active],next=bs.z.slice();
  if(dyZ){for(let i=0;i<next.length;i++)if(w[i]>0)next[i]=M.fastRound(next[i]+dyZ*w[i])}
  if(M.drag)M.drag.rawZ=next;
  const sm=s.smooth.auto?M.smoothZ(next,s,w,axis):next;
  s.z=sm;
  try{M.propagate25(beforeBook,M.book,bypass)}
  catch(e){useBook25(M.snapBook25(beforeBook));notify(e.message);return}
  s.z=M.applySnapZ(sm,bs.z,s,bypass);
  M.zRev++;
 }

 function railHit25(x,y,touch=false){
  const r=M.geom.xy?.rail;if(!r)return null;
  const pad=touch?6:0;
  if(x<r.left-2-pad||x>r.right+4+pad)return null;
  const pos=r.y-y;
  if(pos<-5-pad||pos>r.length+5+pad)return null;
  const part=pos<r.lo-4||pos>r.hi+4?'jump':pos<=r.lo+r.grip+2+pad?'min':pos>=r.hi-r.grip-2-pad?'max':'window';
  return {rail:r,part,pos};
 }
 function setZView25(lo,hi){
  const tol=Math.max(Math.abs(lo),Math.abs(hi))*Number.EPSILON*32;
  if(!Number.isFinite(hi-lo)||hi-lo<=tol)return;
  M.zView=[lo,hi];
  $('s25ResetZ').hidden=!!M.zLock;
  scheduleRender();
 }
 function moveZRail(y){
  const {rail:r,start,part}=M.drag,[a,b]=start,width=b-a;
  const delta=(M.drag.y-y)/r.scale;
  const smallest=Math.min(width,Math.max(r.span*.0005,Math.max(Math.abs(a),Math.abs(b))*Number.EPSILON*64));
  let lo=a,hi=b;
  if(part==='min')lo=clamp(a+delta,r.min,b-smallest);
  else if(part==='max')hi=clamp(b+delta,a+smallest,r.max);
  else{
   const left=part==='jump'?r.min+((r.y-y)-r.grip)/r.scale-width*.5:a+delta;
   lo=clamp(left,r.min,r.max-width);hi=lo+width;
  }
  setZView25(lo,hi);
  $('cvXY').style.cursor=part==='window'||part==='jump'?'grabbing':'ns-resize';
  $('s25Tip').textContent=S().zlabel+' 显示范围　'+fmt(lo,7)+' 至 '+fmt(hi,7)+'　·　Esc 取消';
 }
 function toggleZLock(){
  if(M.drag)return;
  const s=S();
  if(M.zLock){M.zLock=null;notify('已解锁 '+s.zlabel+' 轴显示范围')}
  else{
   const pair=(M.zView||M.niceZBounds(M.bookZStats(M.book,M.stackMode))).slice();
   M.zLock=pair;M.zView=pair.slice();
   notify(s.zlabel+' 轴显示范围已固定：'+fmt(pair[0],6)+' – '+fmt(pair[1],6));
  }
  syncUI();save25();
 }

 function cancelDrag(abort=false){
  const d=M.drag;if(!d)return;
  M.drag=null;M.scopeAxis=null;
  if(d.cv?.hasPointerCapture?.(d.id))d.cv.releasePointerCapture(d.id);
  if(abort){
   if(d.kind==='zrail'){M.zView=d.zStart;syncUI();return}
   if(d.beforeBook)useBook25(d.beforeBook);
   else if(d.before){M.book.surfaces[M.book.active]=d.before;useBook25(M.book)}
   if(d.cam)M.cam=d.cam;
   syncUI();return;
  }
  if(d.kind==='zrail'){syncUI();return}
  if(d.kind==='boxSel'){M.tool='edit';syncUI();save25();return}
  if(d.kind==='handle'){syncUI();save25();return}
  if(d.kind==='orbit'){scheduleRender();return}
  if(d.kind==='z'||d.kind==='pt'||d.kind==='brush'){
   if(d.beforeBook&&!sameBook25(d.beforeBook,M.book)){
    commit25(d.beforeBook);
   }else syncUI();
  }
 }

 function bind3D(){
  const cv=$('cv3d');
  cv.onpointerdown=e=>{
   if(M.drag||e.button>2)return;
   flushWheel25(false);
   const [x,y]=posOf(cv,e),touch=e.pointerType==='touch';
   const hit=(M.tool==='edit'&&e.button===0&&!e.shiftKey)?nearest3D(x,y,touch?20:13):null;
   e.preventDefault();cv.setPointerCapture(e.pointerId);
   const s=S();
   if(hit){
    s.ix=hit.ix;s.iy=hit.iy;M.hover=null;
    const beforeBook=M.snapBook25(M.book),before=beforeBook.surfaces[beforeBook.active];
    const st=M.displayZStats(M.book,M.stackMode,M.spreadPct);
    if(s.locked[s.iy*s.x.length+s.ix]&&s.mode!=='box'&&s.mode!=='all'){
     cv.releasePointerCapture(e.pointerId);syncUI();notify('该节点已锁定');return;
    }
    M.drag={pane:'3d',kind:'z',cv,id:e.pointerId,x,y,before,beforeBook,w:M.cachedWeights(s),zRange:M.zBounds(st),dzPerPx:M.geom['3d'].dzPerPx};
    cv.style.cursor='ns-resize';syncUI();
   }else{
    M.drag={pane:'3d',kind:'orbit',cv,id:e.pointerId,x,y,cam:{...M.cam}};
    cv.style.cursor='grabbing';
   }
  };
  cv.onpointermove=e=>{
   const [x,y]=posOf(cv,e),d=M.drag;
   if(!d){
    const hit=M.tool==='edit'&&!e.shiftKey?nearest3D(x,y,13):null;
    const prev=M.hover;
    M.hover=hit?{pane:'3d',ix:hit.ix,iy:hit.iy}:null;
    cv.style.cursor=hit?'ns-resize':'grab';
    if(prev?.pane!==M.hover?.pane||prev?.ix!==M.hover?.ix||prev?.iy!==M.hover?.iy)scheduleRender();
    return;
   }
   if(d.pane!=='3d'||d.id!==e.pointerId)return;
   if(d.kind==='orbit'){
    M.cam.az=d.cam.az+(x-d.x)*.0085;
    M.cam.el=clamp(d.cam.el+(y-d.y)*.0075,-0.12,Math.PI/2-0.02);
    scheduleRender();return;
   }
   if(d.kind==='z'){
    const dy=Math.abs(y-d.y)<2?0:(d.y-y)*d.dzPerPx;
    applyDeltaZ(d.beforeBook,d.w,dy,null,e.altKey);
    const s=S(),k=s.iy*s.x.length+s.ix;
    $('s25InZ').value=s.z[k];
    const shownDz=d.w[k]>0?s.z[k]-d.before.z[k]:dy;
    $('s25Tip').textContent='Δ'+s.zlabel+' '+fmt(shownDz,6)+' · '+(e.altKey?'跳过吸附 · ':'')+'Esc 取消';
    scheduleRender();
   }
  };
  cv.onpointerup=e=>{if(M.drag?.id===e.pointerId)cancelDrag(false)};
  cv.onpointercancel=()=>cancelDrag(true);
  cv.onlostpointercapture=()=>cancelDrag(true);
  cv.onpointerleave=()=>{if(!M.drag&&M.hover?.pane==='3d'){M.hover=null;scheduleRender()}};
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onwheel=e=>{
   if(M.tool==='wheel'&&!e.ctrlKey)return;
   e.preventDefault();if(M.drag)return;
   M.cam.zoom=clamp(M.cam.zoom*((e.deltaY||e.deltaX)>0?.9:1.11),.45,3.2);
   scheduleRender();
  };
 }

 function brushAt(x,y,shiftKey){
  const g=M.geom.xy,s=S();if(!g||!s)return;
  if(x<g.L||x>g.R||y<g.T||y>g.B)return;
  const now=performance.now();if(now-lastBrushAt<28)return;lastBrushAt=now;
  s.ix=nearestIdx(s.x,g.X,x);s.iy=nearestIdx(s.y,g.Y,y);
  const w=M.cachedWeights(s);
  const [zLo,zHi]=M.drag.zRange;
  const dir=s.brushDir*(shiftKey?-1:1);
  const step=dir*(zHi-zLo)*(s.brushStep/100)*.05;
  const curZ=s.z.slice();
  for(let i=0;i<curZ.length;i++)if(w[i]>0)curZ[i]=M.fastRound(curZ[i]+w[i]*step);
  const rawZ=s.smooth.auto?M.smoothZ(curZ,s,w):curZ;
  s.z=rawZ;
  try{M.propagate25(M.drag.beforeBook,M.book,false)}catch(e){useBook25(M.snapBook25(M.drag.beforeBook));notify(e.message);return}
  s.z=M.applySnapZ(rawZ,M.drag.before.z,s,false);
  M.zRev++;
  $('s25Tip').textContent='刷子'+(dir>0?'抬高':'压低')+' ('+(s.ix+1)+', '+(s.iy+1)+') · Esc 取消';
  scheduleRender();
 }

 function bindXY(){
  const cv=$('cvXY');
  cv.onpointerdown=e=>{
   if(M.drag||e.button>0)return;
   flushWheel25(false);
   const g=M.geom.xy,s=S();if(!g||!s)return;
   const [x,y]=posOf(cv,e),touch=e.pointerType==='touch';
   const rHit=railHit25(x,y,touch);
   const prevTap=lastZTap;lastZTap=null;
   if(rHit){
    e.preventDefault();M.hover=null;M.hoverHandle=null;
    if(M.zLock){notify(s.zlabel+' 轴显示范围已固定，请先解锁');return}
    if(prevTap&&e.timeStamp-prevTap.t<420&&Math.hypot(prevTap.x-x,prevTap.y-y)<6){
     M.zView=null;syncUI();return;
    }
    cv.setPointerCapture(e.pointerId);
    const cur=(M.zView||rHit.rail.full).slice();
    M.drag={pane:'xy',kind:'zrail',cv,id:e.pointerId,x,y,start:cur,zStart:M.zView?M.zView.slice():null,rail:rHit.rail,part:rHit.part};
    cv.style.cursor=rHit.part==='window'||rHit.part==='jump'?'grabbing':'ns-resize';
    if(rHit.part==='jump')moveZRail(y);
    return;
   }
   const h=(M.tool==='edit'||M.tool==='box')?hit25(g.handles,x,y,touch):null;
   if(h){
    e.preventDefault();cv.setPointerCapture(e.pointerId);M.hover=null;
    M.drag={pane:'xy',kind:'handle',handle:h,cv,id:e.pointerId,x,y,before:M.cloneSurfMeta(s)};
    syncHandleRing();scheduleRender();return;
   }
   if(x<g.L-6||x>g.R+6||y<g.T-6||y>g.B+6)return;
   e.preventDefault();cv.setPointerCapture(e.pointerId);M.hover=null;
   const ix=nearestIdx(s.x,g.X,x),iy=nearestIdx(s.y,g.Y,y);
   if(M.tool==='box'){
    const before=M.cloneSurfMeta(s);
    s.mode='box';s.x0=s.x1=s.ix=ix;s.y0=s.y1=s.iy=iy;
    M.drag={pane:'xy',kind:'boxSel',cv,id:e.pointerId,ax:ix,ay:iy,before};
    syncUI();return;
   }
   if(M.tool==='brush'){
    const beforeBook=M.snapBook25(M.book);
    M.drag={pane:'xy',kind:'brush',cv,id:e.pointerId,before:beforeBook.surfaces[beforeBook.active],beforeBook,zRange:M.zBounds(M.bookZStats(M.book,M.stackMode))};
    lastBrushAt=0;brushAt(x,y,e.shiftKey);return;
   }
   s.ix=ix;s.iy=iy;
   M.drag={pane:'xy',kind:'pick',cv,id:e.pointerId};
   syncUI();
  };
  cv.onpointermove=e=>{
   const g=M.geom.xy,s=S();if(!g||!s)return;
   const [x,y]=posOf(cv,e),d=M.drag;
   if(!d){
    const rHit=railHit25(x,y,false);
    if(rHit){
     if(M.hover||M.hoverHandle){M.hover=null;M.hoverHandle=null;scheduleRender()}
     cv.style.cursor=M.zLock?'not-allowed':rHit.part==='window'?'grab':rHit.part==='jump'?'pointer':'ns-resize';
     return;
    }
    const h=(M.tool==='edit'||M.tool==='box')?hit25(g.handles,x,y,false):null;
    if(h){
     if(M.hoverHandle!==h.key||M.hover){M.hoverHandle=h.key;M.hover=null;scheduleRender()}
     cv.style.cursor=h.cursor;return;
    }
    if(M.hoverHandle){M.hoverHandle=null;scheduleRender()}
    if(x>=g.L&&x<=g.R&&y>=g.T&&y<=g.B){
     const ix=nearestIdx(s.x,g.X,x),iy=nearestIdx(s.y,g.Y,y);
     if(M.hover?.pane!=='xy'||M.hover.ix!==ix||M.hover.iy!==iy){M.hover={pane:'xy',ix,iy};scheduleRender()}
     cv.style.cursor=M.tool==='brush'||M.tool==='box'?'crosshair':'pointer';
    }else{if(cv.style.cursor!=='default')cv.style.cursor='default';if(M.hover?.pane==='xy'){M.hover=null;scheduleRender()}}
    return;
   }
   if(d.pane!=='xy'||d.id!==e.pointerId)return;
   if(d.kind==='zrail'){moveZRail(y);return}
   if(d.kind==='handle'){applyHandle(d.handle,x,y);return}
   if(d.kind==='boxSel'){
    const ix=nearestIdx(s.x,g.X,x),iy=nearestIdx(s.y,g.Y,y);
    s.x0=Math.min(ix,d.ax);s.x1=Math.max(ix,d.ax);
    s.y0=Math.min(iy,d.ay);s.y1=Math.max(iy,d.ay);
    s.ix=Math.floor((s.x0+s.x1)/2);s.iy=Math.floor((s.y0+s.y1)/2);
    syncUI();return;
   }
   if(d.kind==='brush'){brushAt(x,y,e.shiftKey);return}
   if(d.kind==='pick'){
    const ix=nearestIdx(s.x,g.X,x),iy=nearestIdx(s.y,g.Y,y);
    if(ix!==s.ix||iy!==s.iy){s.ix=ix;s.iy=iy;syncUI()}
   }
  };
  cv.onpointerup=e=>{
   if(M.drag?.id!==e.pointerId)return;
   if(M.drag.kind==='zrail'){
    const [x,y]=posOf(cv,e);
    if(Math.hypot(x-M.drag.x,y-M.drag.y)<4)lastZTap={x,y,t:e.timeStamp};
   }
   cancelDrag(false);
  };
  cv.onwheel=e=>{
   const [x,y]=posOf(cv,e),rHit=railHit25(x,y,false);
   if(!rHit||M.drag)return;
   e.preventDefault();e.stopPropagation();
   if(M.zLock){notify(S().zlabel+' 轴显示范围已固定');return}
   const r=rHit.rail,cur=M.zView||r.full,a=cur[0],b=cur[1];
   const factor=(e.deltaY||e.deltaX)>0?1.16:1/1.16;
   const width=clamp((b-a)*factor,Math.min(r.span*.0005,b-a),Math.max(r.span*4,b-a));
   const pivot=clamp((rHit.pos-r.project(a))/Math.max(1e-6,(b-a)*r.scale),0,1);
   const left=a+(b-a-width)*pivot;
   setZView25(left,left+width);
  };
  cv.onpointercancel=()=>cancelDrag(true);
  cv.onlostpointercapture=()=>cancelDrag(true);
  cv.onpointerleave=()=>{if(!M.drag&&(M.hover?.pane==='xy'||M.hoverHandle)){M.hover=null;M.hoverHandle=null;scheduleRender()}};
 }

 function bindSlice(kind){
  const isX=kind==='xz',cv=$(isX?'cvXZ':'cvYZ'),axis=isX?'x':'y';
  cv.onpointerdown=e=>{
   if(M.drag||e.button>0)return;
   flushWheel25(false);
   const g=M.geom[kind],s=S();if(!g||!s)return;
   const [x,y]=posOf(cv,e),touch=e.pointerType==='touch';
   const arr=isX?s.x:s.y;
   M.lastAxis=axis;
   const h=hit25(g.handles,x,y,touch);
   if(h){
    e.preventDefault();cv.setPointerCapture(e.pointerId);M.hover=null;
    M.drag={pane:kind,kind:'handle',handle:h,cv,id:e.pointerId,x,y,anchor:nearestIdx(arr,g.X,x),before:M.cloneSurfMeta(s)};
    syncHandleRing();scheduleRender();return;
   }
   if(x<g.L-10||x>g.R+10||y<g.T-10||y>g.B+10)return;
   const i=nearestIdx(arr,g.X,x);
   if(Math.abs(g.X(arr[i])-x)>(touch?26:20))return;
   e.preventDefault();
   if(isX)s.ix=i;else s.iy=i;
   const k=s.iy*s.x.length+s.ix;
   if(s.locked[k]&&s.mode!=='box'&&s.mode!=='all'){syncUI();notify('该节点已锁定');return}
   cv.setPointerCapture(e.pointerId);M.hover=null;M.scopeAxis=axis;
   const beforeBook=M.snapBook25(M.book),before=beforeBook.surfaces[beforeBook.active],st=M.displayZStats(M.book,M.stackMode,M.spreadPct);
   M.drag={pane:kind,kind:'pt',cv,id:e.pointerId,x,y,i,before,beforeBook,w:M.cachedWeights(s,axis),zRange:M.zBounds(st),g};
   cv.style.cursor=s.fixXY?'ns-resize':'move';
   syncUI();
  };
  cv.onpointermove=e=>{
   const g=M.geom[kind],s=S();if(!g||!s)return;
   const [x,y]=posOf(cv,e),d=M.drag,arr=isX?s.x:s.y;
   if(!d){
    const h=hit25(g.handles,x,y,false);
    if(h){
     if(M.hoverHandle!==h.key||M.hover){M.hoverHandle=h.key;M.hover=null;scheduleRender()}
     cv.style.cursor=h.cursor;return;
    }
    if(M.hoverHandle){M.hoverHandle=null;scheduleRender()}
    if(x>=g.L-8&&x<=g.R+8&&y>=g.T-8&&y<=g.B+8){
     const i=nearestIdx(arr,g.X,x),k=isX?s.iy*s.x.length+i:i*s.x.length+s.ix;
     const near=Math.hypot(g.X(arr[i])-x,g.Y(s.z[k])-y)<22;
     const next=near?{pane:kind,ix:isX?i:s.ix,iy:isX?s.iy:i}:null;
     if(M.hover?.pane!==next?.pane||M.hover?.ix!==next?.ix||M.hover?.iy!==next?.iy){M.hover=next;scheduleRender()}
     cv.style.cursor=near?(s.locked[k]?'pointer':s.fixXY?'ns-resize':'move'):'default';
    }else{if(cv.style.cursor!=='default')cv.style.cursor='default';if(M.hover?.pane===kind){M.hover=null;scheduleRender()}}
    return;
   }
   if(d.pane!==kind||d.id!==e.pointerId)return;
   if(d.kind==='handle'){applyHandle(d.handle,x,y);return}
   if(d.kind==='pt'){
    const dyZ=Math.abs(y-d.y)<2?0:d.g.uY(y)-d.g.uY(d.y);
    applyDeltaZ(d.beforeBook,d.w,dyZ,axis,e.altKey);
    if(!s.fixXY&&Math.abs(x-d.x)>=2){
     const bArr=isX?d.before.x:d.before.y,ord=Math.sign(bArr.at(-1)-bArr[0])||1;
     let nxv=round(d.g.uX(x));
     const prev=d.i>0?bArr[d.i-1]:null,nxt=d.i<bArr.length-1?bArr[d.i+1]:null;
     const eps=Math.max(1e-9,Math.abs(bArr.at(-1)-bArr[0])*1e-6);
     if(prev!==null)nxv=ord>0?Math.max(prev+eps,nxv):Math.min(prev-eps,nxv);
     if(nxt!==null)nxv=ord>0?Math.min(nxt-eps,nxv):Math.max(nxt+eps,nxv);
     if(isX){s.x=bArr.slice();s.x[d.i]=nxv;$('s25InX').value=nxv}
     else{s.y=bArr.slice();s.y[d.i]=nxv;$('s25InY').value=nxv}
    }
    const k=s.iy*s.x.length+s.ix;
    $('s25InZ').value=s.z[k];
    const shownDz=d.w[k]>0?s.z[k]-d.before.z[k]:dyZ;
    $('s25Tip').textContent='Δ'+s.zlabel+' '+fmt(shownDz,6)+' · '+(e.altKey?'跳过吸附 · ':'')+'Esc 取消';
    scheduleRender();
   }
  };
  cv.onpointerup=e=>{if(M.drag?.id===e.pointerId)cancelDrag(false)};
  cv.onpointercancel=()=>cancelDrag(true);
  cv.onlostpointercapture=()=>cancelDrag(true);
  cv.onpointerleave=()=>{if(!M.drag&&(M.hover?.pane===kind||M.hoverHandle)){M.hover=null;M.hoverHandle=null;scheduleRender()}};
 }

 function duplicateCurrentSurf(){
  try{
   const s=S(),bb=M.snapBook25(M.book),copy=M.cloneSurfMeta(s);
   copy.x=s.x.slice();copy.y=s.y.slice();const zc=s.z.slice();copy.z=zc;copy.orig=zc;copy.locked=s.locked.slice();
   copy.cross={on:false,match:'exact',targets:[]};
   copy.viewOffset=null;
   copy.name=M.uniqueSurfName(s.name.slice(0,56)+' 副本',M.book.surfaces);
   copy.color=M.pal().find(c=>!M.book.surfaces.some(v=>v.color===c))||s.color;
   useBook25(M.appendBook25(M.book,{active:0,surfaces:[copy]}));
   commit25(bb);
   notify('已复制曲面「'+M.S.name+'」');
   return true;
  }catch(e){notify(e.message);return false}
 }
 function openManageSurf(){
  flushWheel25(false);
  const b=M.book,s=S(),multi=b.surfaces.length>1;
  modal('管理曲面（2.5D）','<div class="row managerHead"><span>显示</span><span>颜色</span><span>名称</span><div class="grow"></div>'+(multi?'<span class="s25OffHead">视图偏移</span>':'')+'</div><div id="managers">'+
   b.surfaces.map((sf,i)=>'<div class="manageRow" data-row="'+i+'"><input aria-label="显示 '+esc(sf.name)+'" type="checkbox" class="visible" '+(sf.visible?'checked ':'')+(sf===s?'disabled':'')+'><input type="color" class="color" aria-label="曲面颜色" value="'+sf.color+'"><input type="text" class="lineTitle" aria-label="曲面名称" maxlength="60" value="'+esc(sf.name)+'">'+(multi?'<input type="text" class="s25OffIn" inputmode="decimal" spellcheck="false" aria-label="视图偏移" placeholder="自动" title="错层模式下的自定义 Z 显示偏移（留空为自动间距，叠合模式始终为 0，不改实际数据）" value="'+(sf.viewOffset!==null&&sf.viewOffset!==undefined?sf.viewOffset:'')+'">':'')+'<span class="sub">'+(sf===s?'当前':sf.x.length+'×'+sf.y.length)+'</span><button type="button" title="移除或恢复曲面" class="icon dropLine">'+icon('trash',16)+'</button></div>').join('')+
   '</div><p class="sub">隐藏的曲面暂停跨面联动，仍保存在项目 JSON 与全部曲面 CSV 中。'+(multi?'视图偏移仅在「错层」模式生效，不改变实际 Z 数据（填 0 可与基准面贴合对比，切回「叠合」立即归零）。':'')+'移除在应用后生效，可撤销。</p><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" id="s25DupSurf" class="border">'+icon('copy',15)+'复制当前曲面</button>'+(multi&&b.surfaces.some(v=>v.viewOffset!==null)?'<button type="button" id="s25ClearOff" class="border small">清空自定义偏移</button>':'')+'</div>','应用',()=>{
    const rows=all('.manageRow:not(.dropped)');
    check(rows.length,'至少保留一张曲面');
    const names=rows.map(r=>M.checkSurfName(r.querySelector('.lineTitle').value));
    check(new Set(names).size===names.length,'曲面名称不能重复');
    const offsets=rows.map(r=>{
     const el=r.querySelector('.s25OffIn');if(!el)return null;
     const raw=el.value.trim();if(!raw)return null;
     return numeric(raw,'视图偏移');
    });
    const keep=rows.map(r=>+r.dataset.row),bb=M.snapBook25(M.book);
    let anyCustom=false,offsetChanged=false;
    const surfaces=rows.map((r,i)=>{
     const sf=M.cloneSurfMeta(M.book.surfaces[keep[i]]);
     sf.name=names[i];sf.visible=r.querySelector('.visible').checked;sf.color=r.querySelector('.color').value;
     if(offsets[i]!==sf.viewOffset)offsetChanged=true;
     sf.viewOffset=offsets[i];if(offsets[i]!==null)anyCustom=true;
     sf.cross.targets=sf.cross.targets.filter(t=>keep.includes(t.i)).map(t=>({i:keep.indexOf(t.i),pct:t.pct}));
     if(!sf.cross.targets.length)sf.cross.on=false;
     return sf;
    });
    let active=keep.indexOf(M.book.active);
    if(active<0)active=Math.max(0,surfaces.findIndex(v=>v.visible));
    surfaces[active].visible=true;
    if(offsetChanged&&anyCustom&&M.stackMode==='stack')M.stackMode='spread';
    useBook25({active,surfaces});M.hover=null;M.hoverHandle=null;M.tool='edit';
    commit25(bb);
   });
  all('.dropLine').forEach(btn=>btn.onclick=()=>{
   const row=btn.closest('.manageRow');row.classList.toggle('dropped');
   btn.innerHTML=icon(row.classList.contains('dropped')?'undo':'trash',16);
  });
  $('s25DupSurf').onclick=()=>{if(duplicateCurrentSurf())$('dialog').close()};
  if($('s25ClearOff'))$('s25ClearOff').onclick=()=>{all('.s25OffIn').forEach(el=>{el.value=''})};
 }
 function openCrossSurf(){
  flushWheel25(false);
  const b=M.book,s=S();
  if(b.surfaces.length===1){
   modal('跨面联动','<p>添加其他曲面后，可选择跟随当前曲面的对象、匹配方式和联动比例。</p>','添加曲面',()=>setTimeout(()=>openImport25(null,true),0));
   return;
  }
  const c=s.cross;
  modal('跨面联动','<div class="row sourceLine"><span class="swatch" style="--ink:'+s.color+'"></span><strong>'+esc(s.name)+'</strong><span class="sub">当前编辑曲面</span></div>'+
   '<label class="checkline"><input type="checkbox" id="s25CrossOn" '+(c.on?'checked':'')+'>编辑当前曲面时带动所选曲面</label>'+
   '<label>匹配方式<select id="s25CrossMatch"><option value="exact">相同 XY · 只匹配完全相等的 (X, Y) 坐标</option><option value="interp">按 XY 双线性插值 · 适合网格间距不同的曲面</option><option value="index">相同序号 · 按各自 (i, j) 网格序号对应</option></select></label>'+
   '<div class="row followerHeading"><span>跟随曲面</span><div class="grow"></div><span>Z 变化比例</span></div>'+
   b.surfaces.map((sf,i)=>{
    if(sf===s)return '';
    const t=c.targets.find(v=>v.i===i);
    return '<div class="follower" data-follower="'+i+'"><input type="checkbox" aria-label="跟随 '+esc(sf.name)+'" '+(t?'checked':'')+'><span class="swatch" style="--ink:'+sf.color+'"></span><span class="lineName" title="'+esc(sf.name)+'">'+esc(sf.name)+(sf.visible?'':'（隐藏）')+'</span><input type="number" aria-label="比例" min="-500" max="500" step="any" value="'+(t?.pct??100)+'">%</div>';
   }).join('')+
   '<p class="sub">100% 同向等量，−50% 反向一半。插值仅在当前曲面 XY 范围内进行。仅联动 Z 变化，跳过隐藏曲面与锁定点，不递归传递。</p><p class="sub">拖点、微调、刷子、平滑与区域运算都会联动。开启吸附对齐与还原曲面仅作用于当前曲面。</p>','应用',()=>{
    const targets=all('.follower').filter(r=>r.querySelector('input').checked).map(r=>{
     const pct=r.querySelector('[type=number]').valueAsNumber;
     check(Number.isFinite(pct)&&Math.abs(pct)<=500&&pct!==0,'请填写 −500 到 500 之间的非零比例');
     return {i:+r.dataset.follower,pct};
    });
    const on=$('s25CrossOn').checked;
    check(!on||targets.some(t=>M.book.surfaces[t.i].visible),'请至少选择一张可见的跟随曲面');
    const bb=M.snapBook25(M.book);
    s.cross={on,targets,match:$('s25CrossMatch').value};
    commit25(bb);
   });
  $('s25CrossMatch').value=c.match;
  for(const r of all('.follower')){
   const cb=r.querySelector('input');
   cb.onchange=()=>{$('s25CrossOn').checked=all('.follower input:checked').length>0};
   r.querySelector('input[type=number]').oninput=()=>{cb.checked=true;$('s25CrossOn').checked=true};
   r.querySelector('.lineName').onclick=()=>cb.click();
  }
 }

 // --- Whole-surface wheel deformation (1..6 order, debounced single undo step) ---
 function flushWheel25(abort=false){
  const ws=wheelSess;if(!ws)return;
  wheelSess=null;clearTimeout(ws.timer);
  if(abort){
   useBook25(ws.beforeBook);syncUI();
   notify('已取消本次滚轮调整');return;
  }
  if(!sameBook25(ws.beforeBook,M.book))commit25(ws.beforeBook);
  else syncUI();
 }
 function stepWheel25(dir,fine=false,bypass=false){
  if(M.drag||!M.book)return;
  const s=S(),wh=M.wheel;
  if(!wheelSess||wheelSess.mode!==wh.mode||wheelSess.order!==wh.order||wheelSess.shape!==wh.shape||wheelSess.active!==M.book.active){
   flushWheel25(false);
   const bb=M.snapBook25(M.book),bs=bb.surfaces[bb.active];
   wheelSess={
    beforeBook:bb,baseSurf:bs,active:M.book.active,mode:wh.mode,order:wh.order,shape:wh.shape,
    acc:0,timer:0,
    basis:wh.mode==='deform'?M.polyBasisGrid25(bs,wh.order,wh.shape):null,
    fitRes:wh.mode!=='deform'?M.polyFit25(bs,wh.order):null
   };
  }
  const ws=wheelSess,bs=ws.baseSurf;
  if(wh.mode==='deform'){
   const st=M.zStats(bs),span=st.zmax-st.zmin||Math.abs(st.zmin)*.3||2;
   const baseStep=(wh.step&&wh.step>0)?wh.step:span*.02;
   ws.acc=M.fastRound(ws.acc+dir*baseStep*(fine?.2:1));
  }else{
   const basePct=(wh.step&&wh.step>0)?wh.step:10;
   ws.acc=clamp(M.fastRound(ws.acc+dir*basePct*(fine?.2:1)),wh.mode==='detrend'?-100:0,wh.mode==='detrend'?200:100);
  }
  const n=bs.z.length,raw=bs.z.slice(),lk=bs.locked;
  if(wh.mode==='deform'){
   const b=ws.basis,amp=ws.acc;
   for(let i=0;i<n;i++)if(!lk[i])raw[i]=M.fastRound(raw[i]+amp*b[i]);
  }else{
   const fit=ws.fitRes.fit,t=ws.acc/100,isDet=wh.mode==='detrend';
   const shift=isDet?ws.fitRes.fitMean*t:0;
   for(let i=0;i<n;i++)if(!lk[i])raw[i]=M.fastRound(isDet?(raw[i]-fit[i]*t+shift):(raw[i]+(fit[i]-raw[i])*t));
  }
  s.z=raw;
  try{M.propagate25(ws.beforeBook,M.book,bypass)}
  catch(e){useBook25(M.snapBook25(ws.beforeBook));notify(e.message);return}
  s.z=M.applySnapZ(raw,bs.z,s,bypass);
  M.zRev++;
  const sign=ws.acc>0?'+':'';
  const shapeLbl=wh.mode==='deform'?' '+(M.POLY_SHAPES.find(([k])=>k===wh.shape)?.[1]||''):'';
  const modeLbl=({deform:'',detrend:'去基底 ',tofit:'向拟合靠拢 '})[wh.mode];
  const valTxt=wh.mode==='deform'?(sign+fmt(ws.acc,4)):(sign+fmt(ws.acc,3)+'%');
  const txt='累计 '+modeLbl+wh.order+'阶'+shapeLbl+' '+valTxt;
  if($('s25WhAcc'))$('s25WhAcc').textContent=txt;
  $('s25Tip').textContent=txt+' · 松开自动记录撤销 · Esc 取消';
  $('s25InZ').value=s.z[s.iy*s.x.length+s.ix];
  scheduleRender();
  clearTimeout(ws.timer);
  ws.timer=setTimeout(()=>flushWheel25(false),450);
 }

 function openPlaneOp25(){
  flushWheel25(false);
  const s=S(),nx=s.x.length,ny=s.y.length,st=M.zStats(s);
  const span=st.zmax-st.zmin||Math.abs(st.zmin)*.3||2;
  const lim=M.fastRound(span*1.2),defAmp=M.fastRound(span*.2);
  const canAppend=M.book.surfaces.length<M.MAX_SURFACES;
  let curOrder=M.wheel.order||2;
  const fitCache=new Map();
  const getFit=ord=>{if(!fitCache.has(ord))fitCache.set(ord,M.polyFit25(s,ord));return fitCache.get(ord)};
  const ordBtns=Array.from({length:6},(_,i)=>'<button type="button" data-pord="'+(i+1)+'" class="'+(i+1===curOrder?'on':'')+'">'+(i+1)+'阶</button>').join('');
  modal('整面倾斜与拟合（1–6 阶）',
   '<label>处理方式<select id="pOp"><option value="detrend">多项式去趋势 / 去基底（1–6 阶）</option><option value="fit">多项式拟合平滑 / 替换（1–6 阶）</option><option value="tilt">手动倾斜平面（X / Y 落差）</option><option value="polyAdd">叠加 1–6 阶多项式形变</option><option value="level">基准归零（去均值 / 去最小值 / 当前点）</option></select></label>'+
   '<div id="pOrdBox" style="margin-top:8px"><div class="sub" style="margin-bottom:4px">多项式阶数（1 阶=平面倾斜，2 阶=二次曲面，3–6 阶=高阶起伏）</div><div class="row segmented s25OrdSeg" id="pOrdSeg">'+ordBtns+'</div></div>'+
   '<div id="pFitBox" style="margin-top:8px">'+
    '<div class="s25SlRow teal"><label for="pStr">作用强度</label><div class="trackWrap slim"><input id="pStr" type="range" min="0" max="100" step="1" value="100"></div><output id="pStrTxt">100%</output></div>'+
    '<div class="row" style="gap:14px;margin-top:8px;flex-wrap:wrap"><label class="checkline" id="pKeepMeanLbl"><input type="checkbox" id="pKeepMean" checked>保留原平均高度</label><label class="checkline" title="'+(canAppend?'将结果追加为新曲面以便叠合/错层对比':'已达 12 张曲面上限')+'"><input type="checkbox" id="pAsNew" '+(canAppend?'':'disabled')+'>输出为新曲面（保留原面）</label></div>'+
   '</div>'+
   '<div id="pTiltBox" hidden style="margin-top:8px">'+
    '<div class="s25SlRow"><label for="pTx">X 落差</label><div class="trackWrap slim"><input id="pTxR" type="range" min="'+(-lim)+'" max="'+lim+'" step="any" value="0"></div><input id="pTx" type="number" step="any" value="0"></div>'+
    '<div class="s25SlRow"><label for="pTy">Y 落差</label><div class="trackWrap slim"><input id="pTyR" type="range" min="'+(-lim)+'" max="'+lim+'" step="any" value="0"></div><input id="pTy" type="number" step="any" value="0"></div>'+
    '<div class="pair" style="margin-top:6px">'+field('pT0','整体平移 ΔZ₀',0,16)+'<label>基准中心<select id="pTAnchor"><option value="center">曲面中心（保均值）</option><option value="node">当前节点</option><option value="origin">起点 (Xmin, Ymin)</option></select></label></div>'+
   '</div>'+
   '<div id="pAddBox" hidden style="margin-top:8px">'+
    '<label>形变形态<select id="pShape">'+M.POLY_SHAPES.map(([k,n])=>'<option value="'+k+'"'+(k===M.wheel.shape?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
    '<div class="s25SlRow teal" style="margin-top:6px"><label for="pAmp">幅值</label><div class="trackWrap slim"><input id="pAmpR" type="range" min="'+(-lim)+'" max="'+lim+'" step="any" value="'+defAmp+'"></div><input id="pAmp" type="number" step="any" value="'+defAmp+'"></div>'+
   '</div>'+
   '<div id="pLvlBox" hidden style="margin-top:8px"><label>归零方式<select id="pLvlMode"><option value="mean">去均值（平均高度归 0）</option><option value="min">去最小值（最低点归 0）</option><option value="node">当前节点归 0</option></select></label></div>'+
   '<div class="s25FitStats" id="pStats"></div>'+
   '<svg id="s25FitSvg" viewBox="0 0 320 70" preserveAspectRatio="none" aria-label="整面处理剖面预览"></svg>'+
   '<div class="s25FitLegend"><span><i class="raw"></i>原 '+esc(s.xlabel+'-'+s.zlabel)+'</span><span id="pLegFit"><i class="fit"></i>拟合基底</span><span><i></i>结果</span></div>'+
   '<p class="sub" style="margin-top:6px">跳过已锁定节点。支持 1–6 阶二维正交 Legendre 多项式最小二乘拟合（兼容不等距与高密度曲面），可 Ctrl+Z 撤销。</p>','应用',()=>{
    const res=compute();
    const bb=M.snapBook25(M.book);
    if(res.asNew){
     const tag=res.op==='detrend'?'去'+curOrder+'阶基底':curOrder+'阶拟合';
     const sf=M.makeSurface(s.x,s.y,res.next,M.uniqueSurfName(s.name.slice(0,50)+' '+tag,M.book.surfaces));
     sf.xlabel=s.xlabel;sf.ylabel=s.ylabel;sf.zlabel=s.zlabel;sf.compare=s.compare;sf.cmap=s.cmap;
     sf.color=M.pal().find(c=>!M.book.surfaces.some(v=>v.color===c))||s.color;
     useBook25(M.appendBook25(M.book,{active:0,surfaces:[sf]}));
     commit25(bb);notify('已生成新曲面「'+sf.name+'」');return;
    }
    s.z=res.next;
    try{M.propagate25(bb,M.book,false)}catch(e){useBook25(bb);throw e}
    s.z=M.applySnapZ(res.next,bb.surfaces[bb.active].z,s,false);
    commit25(bb);
    notify('已应用'+({detrend:curOrder+' 阶去趋势',fit:curOrder+' 阶拟合',tilt:'倾斜平面',polyAdd:curOrder+' 阶多项式形变',level:'基准归零'})[res.op]+'（Ctrl+Z 可撤销）');
   });
  function compute(){
   const op=$('pOp').value;
   const isFit=op==='detrend'||op==='fit';
   let next,fitRes=null;
   if(isFit){
    fitRes=getFit(curOrder);
    next=M.applyPolyFitOp25(s,fitRes,op,+$('pStr').value,$('pKeepMean').checked);
   }else if(op==='tilt'){
    const tx=numeric($('pTx').value||'0','X 落差'),ty=numeric($('pTy').value||'0','Y 落差'),t0=numeric($('pT0').value||'0','整体平移');
    next=M.applyTilt25(s,t0,tx,ty,$('pTAnchor').value);
   }else if(op==='polyAdd'){
    const amp=numeric($('pAmp').value||'0','幅值');
    next=M.applyPolyShape25(s,curOrder,$('pShape').value,amp);
   }else{
    next=M.applyLevel25(s,$('pLvlMode').value);
   }
   let maxD=0,changed=0;
   for(let i=0;i<next.length;i++){const d=Math.abs(next[i]-s.z[i]);if(d>0){changed++;if(d>maxD)maxD=d}}
   return {op,next,fitRes,maxD,changed,asNew:isFit&&$('pAsNew').checked};
  }
  function upd(){
   const op=$('pOp').value,isFit=op==='detrend'||op==='fit';
   $('pOrdBox').hidden=!(isFit||op==='polyAdd');
   $('pFitBox').hidden=!isFit;
   $('pKeepMeanLbl').hidden=op!=='detrend';
   $('pTiltBox').hidden=op!=='tilt';
   $('pAddBox').hidden=op!=='polyAdd';
   $('pLvlBox').hidden=op!=='level';
   $('pLegFit').hidden=!isFit;
   $('pStr').style.setProperty('--val',$('pStr').value+'%');
   $('pStrTxt').textContent=$('pStr').value+'%';
   $('error').textContent='';
   try{
    const {next,fitRes,maxD,changed}=compute();
    if(fitRes){
     $('pStats').innerHTML='<div class="s25FitStat"><small>拟合 RMSE</small><strong>'+fmt(fitRes.rmse,5)+'</strong></div><div class="s25FitStat"><small>决定系数 R²</small><strong>'+fitRes.r2.toFixed(5)+'</strong></div><div class="s25FitStat"><small>最大 Δ'+esc(s.zlabel)+'</small><strong>'+fmt(maxD,4)+'</strong></div>';
    }else{
     let lo=Infinity,hi=-Infinity;for(let i=0;i<next.length;i++){if(next[i]<lo)lo=next[i];if(next[i]>hi)hi=next[i]}
     $('pStats').innerHTML='<div class="s25FitStat"><small>最大 Δ'+esc(s.zlabel)+'</small><strong>'+fmt(maxD,4)+'</strong></div><div class="s25FitStat"><small>新范围</small><strong>'+fmt(lo,3)+'–'+fmt(hi,3)+'</strong></div><div class="s25FitStat"><small>影响点数</small><strong>'+changed+'</strong></div>';
    }
    const row=s.iy*nx,W=320,H=70,px=6,py=6,step=Math.max(1,Math.floor(nx/200));
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<nx;i+=step){
     const a=s.z[row+i],b=next[row+i];
     if(a<lo)lo=a;if(a>hi)hi=a;if(b<lo)lo=b;if(b>hi)hi=b;
     if(fitRes){const f=fitRes.fit[row+i];if(f<lo)lo=f;if(f>hi)hi=f}
    }
    const sp=hi-lo||1,den=Math.max(1,nx-1),X=i=>px+(W-2*px)*(i/den),Y=v=>H-py-(H-2*py)*((v-lo)/sp);
    const pts=arr=>{const out=[];for(let i=0;i<nx;i+=step)out.push(X(i).toFixed(1)+','+Y(arr[row+i]).toFixed(1));if((nx-1)%step!==0)out.push(X(nx-1).toFixed(1)+','+Y(arr[row+nx-1]).toFixed(1));return out.join(' ')};
    let svg='<polyline points="'+pts(s.z)+'" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 2.5"/>';
    if(fitRes)svg+='<polyline points="'+pts(fitRes.fit)+'" fill="none" stroke="#3b82f6" stroke-width="1.4" stroke-dasharray="2 2"/>';
    svg+='<polyline points="'+pts(next)+'" fill="none" stroke="#008b76" stroke-width="1.9" stroke-linejoin="round"/>';
    $('s25FitSvg').innerHTML=svg;
   }catch(e){$('error').textContent=e.message}
  }
  $('pOp').onchange=upd;
  all('#pOrdSeg [data-pord]').forEach(b=>b.onclick=()=>{
   curOrder=+b.dataset.pord;
   all('#pOrdSeg [data-pord]').forEach(x=>x.classList.toggle('on',+x.dataset.pord===curOrder));
   upd();
  });
  for(const [rId,iId] of [['pTxR','pTx'],['pTyR','pTy'],['pAmpR','pAmp']]){
   $(rId).oninput=()=>{$(iId).value=M.fastRound(+$(rId).value);$(rId).style.setProperty('--val',((+$(rId).value+lim)/(2*lim||1)*100)+'%');upd()};
   $(iId).oninput=()=>{const v=+$(iId).value;if(Number.isFinite(v)){$(rId).value=clamp(v,-lim,lim);$(rId).style.setProperty('--val',((clamp(v,-lim,lim)+lim)/(2*lim||1)*100)+'%')}upd()};
  }
  $('pAmpR').style.setProperty('--val',((defAmp+lim)/(2*lim||1)*100)+'%');
  $('pTxR').style.setProperty('--val','50%');$('pTyR').style.setProperty('--val','50%');
  for(const id of ['pStr','pKeepMean','pAsNew','pT0','pTAnchor','pShape','pLvlMode'])$(id).oninput=$(id).onchange=upd;
  upd();
 }

 // --- Dialogs ---
 function openImport25(files,append=false){
  flushWheel25(false);
  const sample='x,y,z\n0,0,1.2\n1,0,2.4\n2,0,1.8\n3,0,1.1\n0,10,2.1\n1,10,4.8\n2,10,3.5\n3,10,1.9\n0,20,1.5\n1,20,3.2\n2,20,2.6\n3,20,1.4';
  modal(append?'添加 2.5D 曲面':'导入 2.5D 曲面数据',
   '<div id="s25ImportModes" class="row segmented" style="margin-bottom:10px"><button type="button" data-imode="replace">替换全部曲面</button><button type="button" data-imode="append">追加为新曲面</button></div>'+
   '<div class="row" style="flex-wrap:wrap;gap:6px"><button type="button" class="border small" id="s25Browse">'+icon('file',15)+'选择文件（可多选）</button><input type="file" id="s25File" style="display:none" accept=".csv,.txt,.tsv,.json" multiple><button type="button" class="small border" id="s25Ex">示例曲面</button><button type="button" class="small border" id="s25NewGrid">新建规则网格</button><button type="button" class="small border" id="s25ImpDup">复制当前曲面</button></div>'+
   '<div class="guideBox"><div><strong>用 AI 整理 2.5D 坐标</strong><div class="sub">适用于 XY 规律网格、Z 为有意义值的数据。支持 x,y,z、series,x,y,z（多曲面）与 y\\x 二维矩阵。</div></div><button type="button" id="s25GuideBtn">'+icon('export',15)+'下载 2.5D AI 引导文件</button></div>'+
   '<div id="s25GridForm" hidden class="miniBox"><div class="pair">'+field('gNx','X 点数（2–1024）',17,4)+field('gNy','Y 点数（2–1024）',17,4)+'</div><div class="pair">'+field('gX0','X 起点',0,16)+field('gX1','X 终点',16,16)+'</div><div class="pair">'+field('gY0','Y 起点',0,16)+field('gY1','Y 终点',16,16)+'</div><div class="row" style="margin-top:8px"><button type="button" class="small border" id="gMakeFlat">生成平坦 Z=0</button><button type="button" class="small border" id="gMakeDemo">生成示例起伏</button></div></div>'+
   '<label>粘贴 x,y,z、series,x,y,z、y\\x 矩阵或 2.5D 项目 JSON<textarea id="s25Paste" spellcheck="false" rows="6" placeholder="x,y,z&#10;0,10,1.2&#10;1,10,2.4&#10;0,20,2.1&#10;1,20,4.5"></textarea></label>'+
   '<div class="sub" id="s25Info"></div><p class="sub">支持完整规则网格（2×2 至 1024×1024，单张 ≤ 262144 点，项目最多 12 张 / 1048576 点）。可用 Ctrl+Z 撤销。</p>',append?'追加':'导入',()=>{
    const extra=parsedBook||M.parseSurfaces(fullText||$('s25Paste').value,fname);
    const bb=M.snapBook25(M.book);
    const isApp=impMode==='append';
    const nextBook=isApp?M.appendBook25(M.book,extra):extra;
    useBook25(nextBook);
    if(!M.zLock)M.zView=null;
    M.tool='edit';M.hover=null;M.hoverHandle=null;
    if(!isApp)setCam('iso');
    commit25(bb);
    const cnt=extra.surfaces.length,tot=extra.surfaces.reduce((n,v)=>n+v.z.length,0);
    notify((isApp?'已追加 ':'已导入 ')+(cnt>1?cnt+' 张曲面':extra.surfaces[0].x.length+' × '+extra.surfaces[0].y.length+' 曲面')+'（共 '+tot+' 点）');
   });
  let impMode=append?'append':'replace',fname='导入曲面',fullText='',parsedBook=null;
  const area=$('s25Paste');
  const syncMode=()=>{
   all('#s25ImportModes [data-imode]').forEach(b=>b.classList.toggle('on',b.dataset.imode===impMode));
   $('ok').textContent=impMode==='append'?'追加':'导入';
  };
  all('#s25ImportModes [data-imode]').forEach(b=>b.onclick=()=>{impMode=b.dataset.imode;syncMode();preview()});
  syncMode();
  function showParsed(bk){
   const cnt=bk.surfaces.length,tot=bk.surfaces.reduce((n,v)=>n+v.z.length,0);
   $('s25Info').textContent='识别成功：'+(cnt>1?cnt+' 张曲面（'+bk.surfaces.map(v=>v.name).join('、').slice(0,60)+'），共 '+tot+' 点':bk.surfaces[0].x.length+' × '+bk.surfaces[0].y.length+' 网格（共 '+tot+' 点）');
   if(impMode==='append')M.capacity25([...M.book.surfaces,...bk.surfaces]);
   $('error').textContent='';
  }
  function preview(){
   if(parsedBook&&fullText==='__MULTI__'){try{showParsed(parsedBook)}catch(e){$('error').textContent=e.message}return}
   const txt=(fullText||area.value).trim();parsedBook=null;
   try{parsedBook=M.parseSurfaces(txt,fname);showParsed(parsedBook)}
   catch(e){$('s25Info').textContent='';$('error').textContent=txt?e.message:''}
  }
  function setTxt(t){
   fullText=t.length>30000?t:'';area.readOnly=!!fullText;parsedBook=null;
   area.value=fullText?t.slice(0,1200).split(/\r?\n/).slice(0,10).join('\n'):t;
   preview();
  }
  async function loadFileList(list){
   const arr=Array.from(list||[]);if(!arr.length)return;
   if(arr.length===1){
    fname=arr[0].name.replace(/\.[^.]+$/,'').slice(0,60)||'导入曲面';
    setTxt(await arr[0].text());return;
   }
   try{
    let combined=null;
    for(const f of arr){
     const fn=f.name.replace(/\.[^.]+$/,'').slice(0,60)||'导入曲面';
     const bk=M.parseSurfaces(await f.text(),fn);
     combined=combined?M.appendBook25(combined,bk):bk;
    }
    parsedBook=combined;fullText='__MULTI__';area.readOnly=true;
    area.value='已读取 '+arr.length+' 个文件，共 '+combined.surfaces.length+' 张曲面：'+combined.surfaces.map(v=>v.name).join('、');
    showParsed(combined);
   }catch(e){parsedBook=null;fullText='';area.readOnly=false;$('s25Info').textContent='';$('error').textContent=e.message}
  }
  area.oninput=()=>{if(fullText==='__MULTI__'){fullText='';parsedBook=null;area.readOnly=false}preview()};
  area.onpaste=e=>{const t=e.clipboardData.getData('text');if(area.readOnly||fullText||t.length>30000){e.preventDefault();setTxt(t)}};
  area.loadText=setTxt;
  $('s25GuideBtn').onclick=downloadGuide25;
  $('s25Ex').onclick=()=>{fname='示例曲面';setTxt(sample)};
  $('s25NewGrid').onclick=()=>{$('s25GridForm').hidden=!$('s25GridForm').hidden};
  $('s25ImpDup').onclick=()=>{if(duplicateCurrentSurf())$('dialog').close()};
  const makeGrid=flat=>{
   try{
    const nx=numeric($('gNx').value,'X 点数'),ny=numeric($('gNy').value,'Y 点数');
    check(Number.isInteger(nx)&&Number.isInteger(ny)&&nx>=2&&ny>=2&&nx<=M.MAX_AXIS&&ny<=M.MAX_AXIS&&nx*ny<=M.MAX_CELLS,'点数需为 2–'+M.MAX_AXIS+' 的整数且总点数 ≤ '+M.MAX_CELLS);
    const x0=numeric($('gX0').value,'X 起点'),x1=numeric($('gX1').value,'X 终点');
    const y0=numeric($('gY0').value,'Y 起点'),y1=numeric($('gY1').value,'Y 终点');
    check(x0!==x1&&y0!==y1,'起点与终点不能相同');
    const sf=M.demoSurface(nx,ny,x0,x1,y0,y1,flat);
    parsedBook={active:0,surfaces:[sf]};fullText='__MULTI__';area.readOnly=true;
    area.value='已生成 '+nx+' × '+ny+(flat?' 平坦':' 起伏')+'规则网格，点击「'+(impMode==='append'?'追加':'导入')+'」应用。';
    showParsed(parsedBook);
   }catch(e){$('error').textContent=e.message}
  };
  $('gMakeFlat').onclick=()=>makeGrid(true);$('gMakeDemo').onclick=()=>makeGrid(false);
  $('s25Browse').onclick=()=>$('s25File').click();
  $('s25File').onchange=e=>{const fs=e.target.files;loadFileList(fs);e.target.value=''};
  if(files?.length)loadFileList(files);
 }

 function openBatch25(){
  flushWheel25(false);
  const s=S(),nx=s.x.length,ny=s.y.length;
  let x0=s.mode==='box'?s.x0:0,x1=s.mode==='box'?s.x1:nx-1;
  let y0=s.mode==='box'?s.y0:0,y1=s.mode==='box'?s.y1:ny-1;
  modal('区域处理（2.5D）',
   '<div class="pair">'+field('bX0','X 起始序号',x0+1,5)+field('bX1','X 结束序号',x1+1,5)+'</div><div id="bDualX" class="dualHost"></div>'+
   '<div class="pair">'+field('bY0','Y 起始序号',y0+1,5)+field('bY1','Y 结束序号',y1+1,5)+'</div><div id="bDualY" class="dualHost teal"></div>'+
   '<div class="miniActions"><button type="button" class="small" id="bAll">选择全部</button><span class="sub" id="bCnt"></span></div>'+
   '<label>处理方式<select id="bOp"><option value="add">Z 整体偏移</option><option value="flat">设为同一 Z</option><option value="scale">Z 乘以系数</option><option value="mirror">上下翻转</option><option value="bilinear">按四角双线性拉平</option><option value="smooth">区域平滑一次</option><option value="lock">锁定区域</option><option value="unlock">解锁区域</option><option value="lockEdge">仅锁定区域四条边</option></select></label>'+
   '<div id="bArg"></div><p id="bExp" class="sub"></p>','应用',()=>{
    const a0=+$('bX0').value-1,a1=+$('bX1').value-1,c0=+$('bY0').value-1,c1=+$('bY1').value-1;
    check(Number.isInteger(a0)&&Number.isInteger(a1)&&a0>=0&&a1<nx&&a0<=a1,'X 序号范围无效');
    check(Number.isInteger(c0)&&Number.isInteger(c1)&&c0>=0&&c1<ny&&c0<=c1,'Y 序号范围无效');
    const op=$('bOp').value,val=$('bVal')?numeric($('bVal').value):0;
    if(op==='bilinear')check(a1-a0>=2||c1-c0>=2,'双线性拉平至少需要 3 个点的跨度');
    const beforeBook=M.snapBook25(M.book),before=beforeBook.surfaces[beforeBook.active];
    const z=s.z.slice(),isLockOp=['lock','unlock','lockEdge'].includes(op);
    if(op==='smooth'){
     const tmp={...s,mode:'box',x0:a0,x1:a1,y0:c0,y1:c1,boxFade:0,smooth:{...s.smooth,scope:'affected'}};
     s.z=M.smoothZ(z,tmp,M.computeWeights(tmp));
    }else if(op==='bilinear'){
     const z00=z[c0*nx+a0],z10=z[c0*nx+a1],z01=z[c1*nx+a0],z11=z[c1*nx+a1];
     const dx=s.x[a1]-s.x[a0]||1,dy=s.y[c1]-s.y[c0]||1;
     for(let j=c0;j<=c1;j++){
      const v=(s.y[j]-s.y[c0])/dy;
      for(let i=a0;i<=a1;i++){
       const k=j*nx+i;if(s.locked[k])continue;
       const u=(s.x[i]-s.x[a0])/dx;
       z[k]=M.fastRound(z00*(1-u)*(1-v)+z10*u*(1-v)+z01*(1-u)*v+z11*u*v);
      }
     }
     s.z=z;
    }else if(isLockOp){
     const lk=s.locked.slice();
     for(let j=c0;j<=c1;j++)for(let i=a0;i<=a1;i++){
      const k=j*nx+i;
      if(op==='lock'||op==='unlock')lk[k]=op==='lock';
      else if(i===a0||i===a1||j===c0||j===c1)lk[k]=true;
     }
     s.locked=lk;
    }else{
     for(let j=c0;j<=c1;j++)for(let i=a0;i<=a1;i++){
      const k=j*nx+i;if(s.locked[k])continue;
      if(op==='add')z[k]=M.fastRound(z[k]+val);
      else if(op==='flat')z[k]=val;
      else if(op==='scale')z[k]=M.fastRound(z[k]*val);
      else if(op==='mirror')z[k]=M.fastRound(2*val-z[k]);
     }
     s.z=z;
    }
    if(!isLockOp){
     const rawZ=s.z;
     try{M.propagate25(beforeBook,M.book,false)}catch(e){useBook25(beforeBook);throw e}
     s.z=M.applySnapZ(rawZ,before.z,s,false);
    }
    s.x0=a0;s.x1=a1;s.y0=c0;s.y1=c1;s.mode='box';
    commit25(beforeBook);
   });
  const dx=mountDualRange($('bDualX'),{step:1,onChange(a,b){$('bX0').value=a+1;$('bX1').value=b+1;upd()}});
  const dy=mountDualRange($('bDualY'),{step:1,onChange(a,b){$('bY0').value=a+1;$('bY1').value=b+1;upd()}});
  const upd=()=>{
   const a0=+$('bX0').value-1,a1=+$('bX1').value-1,c0=+$('bY0').value-1,c1=+$('bY1').value-1;
   if(Number.isInteger(a0)&&Number.isInteger(a1)&&a0>=0&&a1<nx&&a0<=a1)dx.set(0,nx-1,a0,a1);
   if(Number.isInteger(c0)&&Number.isInteger(c1)&&c0>=0&&c1<ny&&c0<=c1)dy.set(0,ny-1,c0,c1);
   $('bCnt').textContent='共 '+Math.max(0,a1-a0+1)+' × '+Math.max(0,c1-c0+1)+' 点';
  };
  for(const id of ['bX0','bX1','bY0','bY1'])$(id).oninput=upd;
  $('bAll').onclick=()=>{$('bX0').value=1;$('bX1').value=nx;$('bY0').value=1;$('bY1').value=ny;upd()};
  ($('bOp').onchange=()=>{
   const op=$('bOp').value,cz=s.z[s.iy*nx+s.ix];
   $('bArg').innerHTML=({add:field('bVal','偏移量 ΔZ',1),flat:field('bVal','目标 Z 值',cz),scale:field('bVal','乘以系数',1),mirror:field('bVal','对称面 Z',cz)})[op]||'';
   $('bExp').textContent=({bilinear:'以区域四个角点的 Z 值为基准，按实际 XY 间距双线性插值拉平内部。',smooth:'沿用右侧当前平滑模式、强度、保中心与保外边设置。',lockEdge:'仅锁定矩形四条边界，保留已有锁定。'})[op]||'跳过已锁定的节点。';
  })();
  upd();
 }

 function openAxes25(){
  flushWheel25(false);
  const s=S();
  modal('坐标轴与网格（2.5D）',
   '<div class="s25Tri" style="margin-bottom:10px">'+field('axX','X 轴名称',s.xlabel,24)+field('axY','Y 轴名称',s.ylabel,24)+field('axZ','Z 轴名称',s.zlabel,24)+'</div>'+
   '<div class="pair">'+field('axX0','X 起点',s.x[0],20)+field('axX1','X 终点',s.x.at(-1),20)+'</div>'+
   '<div class="pair">'+field('axY0','Y 起点',s.y[0],20)+field('axY1','Y 终点',s.y.at(-1),20)+'</div>'+
   '<label class="checkline" style="margin-top:8px"><input type="checkbox" id="axResample">按新起止范围均匀重排 X / Y 网格坐标（不改变 Z）</label>'+
   '<p class="sub">当前网格 '+s.x.length+' × '+s.y.length+'。若导入的是不等距网格，保持不勾选可保留原始 X/Y 间距。</p>','应用',()=>{
    const xl=$('axX').value.trim(),yl=$('axY').value.trim(),zl=$('axZ').value.trim();
    check(xl&&yl&&zl,'请填写三个坐标轴名称');
    const beforeBook=M.snapBook25(M.book);
    for(const sf of M.book.surfaces){sf.xlabel=xl;sf.ylabel=yl;sf.zlabel=zl}
    if($('axResample').checked){
     const x0=numeric($('axX0').value,'X 起点'),x1=numeric($('axX1').value,'X 终点');
     const y0=numeric($('axY0').value,'Y 起点'),y1=numeric($('axY1').value,'Y 终点');
     check(x0!==x1&&y0!==y1,'起点与终点不能相同');
     s.x=M.linspace(x0,x1,s.x.length);s.y=M.linspace(y0,y1,s.y.length);
    }
    commit25(beforeBook);
   });
 }

 async function doExport25(k){
  $('s25Menu').hidden=true;
  const s=S();
  try{
   if(k==='guide')return downloadGuide25();
   if(k==='copy'){
    const txt=M.toXYZ(s);
    try{await navigator.clipboard.writeText(txt);notify('已复制 '+s.z.length+' 个 XYZ 点')}
    catch{modal('复制 XYZ 坐标','<textarea id="m25" rows="9" readonly></textarea>','关闭');$('m25').value=txt;$('m25').select()}
    return;
   }
   if(k==='allxyz'||k==='allraw')return download(new Blob([M.allXYZ(M.book,k==='allraw')],{type:'text/csv;charset=utf-8'}),k==='allraw'?'_全部原始_xyz.csv':'_全部_xyz.csv',s.name);
   if(k==='split')return download(csvArchive(M.book.surfaces,sf=>M.toXYZ(sf)),'_全部曲面.zip',s.name);
   if(k==='xyz'||k==='raw')return download(new Blob([M.toXYZ(s,k==='raw')],{type:'text/csv;charset=utf-8'}),k==='raw'?'_原始_xyz.csv':'_xyz.csv',s.name);
   if(k==='matrix')return download(new Blob(['\uFEFF',M.toMatrix(s)],{type:'text/csv;charset=utf-8'}),'_矩阵.csv',s.name);
   if(k==='xz'||k==='yz')return download(new Blob([M.toSlice(s,k==='xz'?'x':'y')],{type:'text/csv;charset=utf-8'}),'_'+k.toUpperCase()+'剖面.csv',s.name);
   if(k==='json')return download(new Blob([M.toBookJSON(M.book)],{type:'application/json'}),'_2.5d.json',s.name);
   if(k==='png'){
    const cv=M.render3DExport();
    const blob=await new Promise(res=>cv.toBlob(res));
    check(blob,'图片生成失败');download(blob,'_3d.png',s.name);
   }
  }catch(e){notify(e.message)}
 }

 function nudgeZ(dir,fast){
  const s=S(),k=s.iy*s.x.length+s.ix;
  if(s.locked[k]&&s.mode!=='box'&&s.mode!=='all')return notify('该节点已锁定');
  const st=M.zStats(s),span=st.zmax-st.zmin||10;
  const step=(fast?10:1)*(s.snap.on?s.snap.step:round(span*.01));
   const beforeBook=M.snapBook25(M.book);
   applyDeltaZ(beforeBook,M.cachedWeights(s,M.lastAxis),dir*step,M.lastAxis,false);
  if(!sameBook25(beforeBook,M.book))commit25(beforeBook);
 }

 function nudgeRadius25(dir,step){
  const s=S(),d=dir*step;
  if(s.mode==='follow'){s.outerX=clamp(s.outerX+d,0,s.x.length-1);if(s.linkXY)s.outerY=s.outerX}
  else if(s.mode==='smooth'||s.mode==='linear'){s.rx=clamp(s.rx+d,1,s.x.length-1);if(s.linkXY)s.ry=s.rx}
  else return;
  syncUI();save25();
 }

 function init25(){
  inited=true;
  useBook25({active:0,surfaces:[M.demoSurface()]});
  try{
   const cached=localStorage.getItem(M.KEY25);
   if(cached){
    const obj=JSON.parse(cached);
    useBook25(M.restoreBook25D(obj));
    if(Array.isArray(obj.zLock)&&obj.zLock.length===2&&obj.zLock.every(Number.isFinite)&&obj.zLock[1]>obj.zLock[0]){
     M.zLock=obj.zLock.slice();M.zView=obj.zLock.slice();
    }
    if(obj.viewMode&&typeof obj.viewMode==='object'){
     if(['stack','spread','solo'].includes(obj.viewMode.mode))M.stackMode=obj.viewMode.mode;
     if(Number.isFinite(obj.viewMode.pct))M.spreadPct=clamp(Math.round(obj.viewMode.pct),5,150);
     const w=obj.viewMode.wheel;
     if(w&&typeof w==='object'){
      if(Number.isInteger(w.order))M.wheel.order=clamp(w.order,1,6);
      if(M.POLY_SHAPES.some(([k])=>k===w.shape))M.wheel.shape=w.shape;
      if(M.WHEEL_MODES.some(([k])=>k===w.mode))M.wheel.mode=w.mode;
      M.wheel.step=(typeof w.step==='number'&&Number.isFinite(w.step)&&w.step>0)?w.step:null;
     }
    }
   }
  }catch{storageBad=true}
  $('s25SmMode').innerHTML=Object.entries(M.SMOOTH_MODES).map(([k,[name]])=>'<option value="'+k+'">'+name+'</option>').join('');
  $('s25WhMode').innerHTML=M.WHEEL_MODES.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('');
  $('s25WhShape').innerHTML=M.POLY_SHAPES.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('');
  $('s25Curve').innerHTML=Object.entries(falloffs).map(([v,[name]])=>'<option value="'+v+'">'+name+'</option>').join('');
  const shIcons={
   ellipse:'<circle cx="8" cy="8" r="5.5"/>',
   rect:'<rect x="2.5" y="2.5" width="11" height="11" rx="1"/>',
   squircle:'<rect x="2.5" y="2.5" width="11" height="11" rx="3.4"/>',
   diamond:'<polygon points="8,2 14,8 8,14 2,8"/>',
   hex:'<polygon points="14,8 11,2.5 5,2.5 2,8 5,13.5 11,13.5"/>',
   triangle:'<polygon points="8,2.2 13.8,12.5 2.2,12.5"/>',
   cross:'<polygon points="6,2 10,2 10,6 14,6 14,10 10,10 10,14 6,14 6,10 2,10 2,6 6,6"/>',
   ring:'<circle cx="8" cy="8" r="5.6"/><circle cx="8" cy="8" r="2.5" fill="none"/>'
  };
  $('s25ShapeGrid').innerHTML=M.SHAPES.map(([k,label])=>'<button type="button" role="radio" aria-checked="false" data-shape="'+k+'" title="'+label+'"><svg viewBox="0 0 16 16" fill="currentColor" fill-opacity="'+(k==='ring'?'0':'.16')+'" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">'+shIcons[k]+'</svg><span>'+label+'</span></button>').join('');
  dualX=mountDualRange($('s25DualX'),{step:1,onChange(a,b,done){const s=S();s.x0=a;s.x1=b;s.ix=clamp(s.ix,a,b);syncUI();if(done)save25()}});
  dualY=mountDualRange($('s25DualY'),{step:1,onChange(a,b,done){const s=S();s.y0=a;s.y1=b;s.iy=clamp(s.iy,a,b);syncUI();if(done)save25()}});

  // Header & menu
  $('s25Rename').onclick=()=>modal('曲面名称',field('s25NewName','名称',S().name),'保存',()=>{
   const v=M.checkSurfName($('s25NewName').value);
   check(!M.book.surfaces.some(sf=>sf!==S()&&sf.name===v),'曲面名称已存在');
   const bb=M.snapBook25(M.book);S().name=v;commit25(bb);
  });
  $('s25Undo').onclick=()=>history25(true);$('s25Redo').onclick=()=>history25(false);
  $('s25Reset').onclick=()=>modal('恢复初始曲面','<p>将恢复当前曲面「'+esc(S().name)+'」所有节点的初始 Z 值并解除锁定，可撤销。</p>','恢复',()=>{
   const s=S(),bb=M.snapBook25(M.book);s.z=s.orig;s.locked=new Array(s.z.length).fill(false);commit25(bb);
  });
  $('s25Load').onclick=()=>openImport25(null,false);
  $('s25SurfList').onclick=e=>{
   const eye=e.target.closest('[data-surf-vis]');
   if(eye){e.stopPropagation();toggleSurfVis(+eye.dataset.surfVis);return}
   const b=e.target.closest('[data-surf]');if(b)switchSurf(+b.dataset.surf);
  };
  $('s25SurfList').onwheel=e=>{const el=$('s25SurfList');if(el.scrollWidth>el.clientWidth&&e.deltaY){el.scrollLeft+=e.deltaY;e.preventDefault()}};
  all('#s25StackMode [data-smode]').forEach(b=>b.onclick=()=>setStackMode(b.dataset.smode));
  $('s25SpreadPct').oninput=e=>{M.spreadPct=+e.target.value;renderSurfBar();scheduleRender()};
  $('s25SpreadPct').onchange=()=>save25();
  $('s25ViewPill').onclick=()=>setStackMode('stack');
  $('s25AddSurf').onclick=()=>openImport25(null,true);
  $('s25ManageSurf').onclick=openManageSurf;
  $('s25CrossSurf').onclick=openCrossSurf;
  $('s25Export').onclick=e=>{e.stopPropagation();$('s25Menu').hidden=!$('s25Menu').hidden};
  all('[data-s25out]').forEach(b=>b.onclick=()=>doExport25(b.dataset.s25out));

  // Toolbar & layouts
  all('[data-s25tool]').forEach(b=>b.onclick=()=>{flushWheel25(false);M.tool=b.dataset.s25tool;syncUI()});
  $('s25WhMode').onchange=e=>{flushWheel25(false);M.wheel.mode=e.target.value;M.wheel.step=null;syncUI();save25()};
  $('s25WhShape').onchange=e=>{flushWheel25(false);M.wheel.shape=e.target.value;syncUI();save25()};
  all('#s25WhOrder [data-word]').forEach(b=>b.onclick=()=>{flushWheel25(false);M.wheel.order=+b.dataset.word;syncUI();save25()});
  $('s25WhStep').onchange=()=>{
   const raw=$('s25WhStep').value.trim();
   if(!raw){M.wheel.step=null;syncUI();save25();return}
   const v=Number(raw);
   if(Number.isFinite(v)&&v>0){M.wheel.step=v;syncUI();save25()}
   else{notify('步长需为大于 0 的数字');syncUI()}
  };
  $('s25WhDec').onclick=e=>stepWheel25(-1,e.shiftKey,e.altKey);
  $('s25WhInc').onclick=e=>stepWheel25(1,e.shiftKey,e.altKey);
  $('s25WhMore').onclick=openPlaneOp25;
  $('s25PlaneOp').onclick=openPlaneOp25;
  $('app25d').addEventListener('wheel',e=>{
   if(!is25()||M.tool!=='wheel'||M.drag||$('dialog').open)return;
   if(e.target.closest('#s25Aside,#s25SurfList,input,select,textarea,button'))return;
   if(e.ctrlKey&&e.target.id==='cv3d')return;
   const d=e.deltaY||e.deltaX;if(!d)return;
   e.preventDefault();
   stepWheel25(d<0?1:-1,e.shiftKey,e.altKey);
  },{passive:false});
  all('[data-bdir]').forEach(b=>b.onclick=()=>{S().brushDir=+b.dataset.bdir;syncUI();save25()});
  all('[data-s25view]').forEach(b=>b.onclick=()=>setLayout(b.dataset.s25view));
  all('[data-max]').forEach(b=>b.onclick=()=>setLayout(M.layout===b.dataset.max?'quad':b.dataset.max));
  all('[data-cam]').forEach(b=>b.onclick=()=>setCam(b.dataset.cam));
  $('s25CamReset').onclick=()=>{setCam('iso');if(!M.zLock){M.zView=null;syncUI()}else notify(S().zlabel+' 轴显示范围已固定，已仅复位视角')};
  $('s25LockZ').onclick=toggleZLock;
  $('s25ResetZ').onclick=()=>{if(!M.zLock){M.zView=null;syncUI()}};
  $('s25Batch').onclick=openBatch25;
  $('s25Axes').onclick=openAxes25;

  // Legend toggles
  for(const [id,k] of [['s25Compare','compare'],['s25Wire','wire'],['s25Adj','adj'],['s25Delta','delta']]){
   $(id).onchange=e=>{S()[k]=e.target.checked;if(k==='compare')for(const sf of M.book.surfaces)sf.compare=e.target.checked;syncUI();save25()};
  }
  $('s25Cmap').onchange=e=>{S().cmap=e.target.value;syncUI();save25()};
  $('s25SnapToggle').onclick=()=>{
   const s=S();
   if(s.snap.on){s.snap.on=false;syncUI();save25();notify('已关闭 '+s.zlabel+' 吸附');return}
   const bb=M.snapBook25(M.book);s.snap.on=true;
   try{
    const n=M.snapAllZ(s);
    if(n>0){commit25(bb);notify('已开启 '+s.zlabel+' '+s.snap.step+' 吸附，已对齐 '+n+' 个点（Ctrl+Z 可撤销）')}
    else{syncUI();save25();notify('已开启 '+s.zlabel+' '+s.snap.step+' 吸附，全部未锁定点均已对齐')}
   }catch(e){useBook25(bb);syncUI();notify(e.message)}
  };
  $('s25SnapCfg').onclick=()=>{
   const multi=M.book.surfaces.length>1;
   modal('Z 吸附步长',field('spZ','步长（大于 0）',S().snap.step,16)+'<div id="quick">'+[.01,.1,.25,.5,1,5].map(v=>'<button type="button" class="border" data-spz="'+v+'">'+v+'</button>').join('')+'</div>'+(multi?'<label class="checkline" style="margin-top:8px"><input type="checkbox" id="spAll">同步步长并对齐全部曲面</label>':'')+'<p class="sub">应用后将开启吸附，并立即对齐所有未锁定点的 '+esc(S().zlabel)+' 坐标（可撤销）。</p>','应用',()=>{
    const v=numeric($('spZ').value,'步长');check(v>0,'步长必须大于 0');
    const bb=M.snapBook25(M.book),syncAll=!!$('spAll')?.checked;
    const targets=syncAll?M.book.surfaces:[S()];
    let total=0;
    try{for(const sf of targets){sf.snap.step=v;sf.snap.on=true;total+=M.snapAllZ(sf)}}
    catch(e){useBook25(bb);throw e}
    if(total>0){commit25(bb);notify('已设置步长 '+v+'，对齐 '+total+' 个点（Ctrl+Z 可撤销）')}
    else{syncUI();save25();notify('已开启 '+S().zlabel+' '+v+' 吸附，全部未锁定点均已对齐')}
   });
   all('[data-spz]').forEach(b=>b.onclick=()=>{$('spZ').value=b.dataset.spz});
  };

  // Slice steppers
  $('s25PrevY').onclick=()=>{S().iy=Math.max(0,S().iy-1);syncUI()};
  $('s25NextY').onclick=()=>{S().iy=Math.min(S().y.length-1,S().iy+1);syncUI()};
  $('s25PrevX').onclick=()=>{S().ix=Math.max(0,S().ix-1);syncUI()};
  $('s25NextX').onclick=()=>{S().ix=Math.min(S().x.length-1,S().ix+1);syncUI()};

  // Node inputs
  $('s25InZ').onchange=()=>{
   const s=S(),k=s.iy*s.x.length+s.ix;
   try{
    const v=numeric($('s25InZ').value,s.zlabel);
    const bb=M.snapBook25(M.book);applyDeltaZ(bb,M.cachedWeights(s,M.lastAxis),v-s.z[k],M.lastAxis,false);
    if(!sameBook25(bb,M.book))commit25(bb);else syncUI();
   }catch(e){notify(e.message);syncUI()}
  };
  for(const [id,isX] of [['s25InX',true],['s25InY',false]]){
   $(id).onchange=()=>{
    const s=S(),arr=isX?s.x:s.y,i=isX?s.ix:s.iy,lbl=isX?s.xlabel:s.ylabel;
    try{
     const v=numeric($(id).value,lbl),next=arr.slice();next[i]=v;
     M.checkAxis(next,lbl);
     const ord0=Math.sign(arr.at(-1)-arr[0]),ord1=Math.sign(next.at(-1)-next[0]);
     check(ord0===ord1,lbl+' 不能越过相邻网格线');
     const bb=M.snapBook25(M.book);if(isX)s.x=next;else s.y=next;commit25(bb);
    }catch(e){notify(e.message);syncUI()}
   };
   $(id).onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){syncUI();e.target.blur()}};
  }
  $('s25InZ').onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){syncUI();e.target.blur()}};
  $('s25DecZ').onclick=e=>nudgeZ(-1,e.shiftKey);$('s25IncZ').onclick=e=>nudgeZ(1,e.shiftKey);
  $('s25FixXY').onchange=e=>{S().fixXY=e.target.checked;syncUI();save25()};
  $('s25Lock').onclick=()=>{const s=S(),bb=M.snapBook25(M.book),lk=s.locked.slice(),k=s.iy*s.x.length+s.ix;lk[k]=!lk[k];s.locked=lk;commit25(bb)};

  // Modes & sliders
  all('[data-s25mode]').forEach(b=>b.onclick=()=>{S().mode=b.dataset.s25mode;syncUI();save25()});
  all('[data-pscope]').forEach(b=>b.onclick=()=>{S().scope=b.dataset.pscope;syncUI();save25()});
  all('#s25ShapeGrid [data-shape]').forEach(b=>b.onclick=()=>{S().shape=b.dataset.shape;syncUI();save25()});
  $('s25Angle').oninput=e=>{S().angle=+e.target.value;syncUI();save25()};
  $('s25AngleTxt').ondblclick=()=>{S().angle=0;syncUI();save25()};
  $('s25LinkXY').onchange=e=>{
   const s=S();s.linkXY=e.target.checked;
   if(s.linkXY){s.innerY=s.innerX;s.outerY=s.outerX;s.ry=s.rx}
   syncUI();save25();
  };
  const pairSl=(rId,iId,key,min,linkKey)=>{
   const r=$(rId),inp=$(iId);
   const set=v=>{const s=S();s[key]=v;if(linkKey&&s.linkXY)s[linkKey]=v;syncUI();save25()};
   bindChargeSlider(r,()=>S()[key],set,min,sliderMax);
   inp.oninput=()=>{const n=inp.valueAsNumber;if(Number.isInteger(n)&&n>=min&&n<=M.MAX_AXIS)set(n)};
   inp.onblur=()=>{if(!inp.value||!inp.validity.valid)notify('请输入 '+min+' 至 '+M.MAX_AXIS+' 的整数');syncUI()};
  };
  pairSl('s25RngIX','s25InIX','innerX',0,'innerY');
  pairSl('s25RngIY','s25InIY','innerY',0);
  pairSl('s25RngOX','s25InOX','outerX',0,'outerY');
  pairSl('s25RngOY','s25InOY','outerY',0);
  pairSl('s25RngRX','s25InRX','rx',1,'ry');
  pairSl('s25RngRY','s25InRY','ry',1);
  pairSl('s25RngBF','s25InBF','boxFade',0);

  for(const [id,k,lo,isX] of [['s25BX0','x0',true,true],['s25BX1','x1',false,true],['s25BY0','y0',true,false],['s25BY1','y1',false,false]]){
   $(id).onchange=()=>{
    const s=S(),lim=isX?s.x.length-1:s.y.length-1,n=+$(id).value-1;
    if(!Number.isInteger(n)||n<0||n>lim){notify('序号超出范围');syncUI();return}
    s[k]=n;
    if(isX){if(lo)s.x1=Math.max(s.x1,n);else s.x0=Math.min(s.x0,n);s.ix=clamp(s.ix,s.x0,s.x1)}
    else{if(lo)s.y1=Math.max(s.y1,n);else s.y0=Math.min(s.y0,n);s.iy=clamp(s.iy,s.y0,s.y1)}
    syncUI();save25();
   };
  }
  $('s25PickBox').onclick=()=>{M.tool=M.tool==='box'?'edit':'box';syncUI()};
  $('s25ApplyZ').onclick=()=>{
   try{
    const dz=numeric($('s25OffZ').value,'ΔZ');check(dz!==0,'请输入非零平移量');
    const s=S(),bb=M.snapBook25(M.book);applyDeltaZ(bb,M.cachedWeights(s),dz,null,false);
    if(!sameBook25(bb,M.book))commit25(bb);
   }catch(e){notify(e.message)}
  };
  $('s25Curve').onchange=e=>{S().curve=e.target.value;syncUI();save25()};
  $('s25Str').oninput=e=>{S().strength=+e.target.value;syncUI();save25()};
  $('s25BStep').oninput=e=>{S().brushStep=+e.target.value;syncUI();save25()};

  // Smooth
  $('s25AutoSm').onchange=e=>{S().smooth.auto=e.target.checked;syncUI();save25()};
  $('s25SmMode').onchange=e=>{S().smooth.method=e.target.value;syncUI();save25()};
  $('s25SmScope').onchange=e=>{S().smooth.scope=e.target.value;syncUI();save25()};
  $('s25SmPow').addEventListener('pointerdown',()=>{M.smDragging=true});
  const endSmDrag=()=>{if(M.smDragging){M.smDragging=false;scheduleRender()}};
  $('s25SmPow').addEventListener('pointerup',endSmDrag);
  $('s25SmPow').addEventListener('pointercancel',endSmDrag);
  $('s25SmPow').oninput=e=>{S().smooth.power=+e.target.value;M.smHover=true;syncUI();save25()};
  $('s25SmPow').onchange=()=>{M.smDragging=false;if(M.smHover){M.smHover=false;syncUI()}else scheduleRender()};
  $('s25SmPow').addEventListener('blur',()=>{M.smDragging=false;if(M.smHover){M.smHover=false;syncUI()}else scheduleRender()});
  $('s25KeepCtr').onchange=e=>{S().smooth.keepCenter=e.target.checked;syncUI();save25()};
  $('s25KeepEdge').onchange=e=>{S().smooth.keepEdge=e.target.checked;syncUI();save25()};
  $('s25SmPin').onchange=e=>{M.smPin=e.target.checked;syncUI()};
  for(const el of [$('s25SmOnce'),$('s25SmPrev'),$('s25SmPow')]){
   el.addEventListener('pointerenter',()=>{M.smHover=true;syncUI()});
   el.addEventListener('pointerleave',()=>{if(document.activeElement!==$('s25SmPow')){M.smHover=false;syncUI()}});
  }
  $('s25SmOnce').onclick=()=>{
   const s=S(),bb=M.snapBook25(M.book),bs=bb.surfaces[bb.active],w=M.cachedWeights(s,M.lastAxis);
   const rawNext=M.smoothZ(s.z,s,w,M.lastAxis);
   const next=M.applySnapZ(rawNext,bs.z,s,false);
   if(M.sameArr(next,s.z))return notify(s.smooth.method==='despike'?'未检测到可处理的孤立尖峰':'当前范围没有可平滑的变化');
   s.z=rawNext;
   try{M.propagate25(bb,M.book,false)}catch(e){useBook25(bb);syncUI();return notify(e.message)}
   s.z=next;
   commit25(bb);
  };

  // Help
  $('s25Help').onclick=()=>modal('折线工坊 2.5D 操作说明',
   '<p><strong>四视图与范围折线</strong><br>同时展示 3D 曲面（XYZ）、X-Y 顶面热力图、X-Z 剖面（蓝）与 Y-Z 剖面（绿）。勾选「范围折线」后，X-Z 与 Y-Z 会同步绘制当前修改范围内包含的所有折线，按<strong>浅色在前、深色在后</strong>叠加显示，当前编辑剖面以白边置顶。点击右上角按钮或按 1–5 可切换全屏单视图。</p>'+
   '<p><strong>多曲面编辑与跨面联动</strong><br>顶部曲面栏支持最多 12 张曲面（单张 ≤ 262144 点，总计 ≤ 1048576 点，支持 256×256 = 65536 等高密度曲面）。可点击「添加曲面」追加导入 CSV（含 series,x,y,z 多曲面表、多文件选择）或复制/新建曲面；在「曲面管理」中控制显示/隐藏、颜色、重命名、复制与移除；在「跨面联动」中设置跟随曲面、匹配方式（相同 XY、双线性插值、相同序号）与比例。可见曲面会在 3D 中按深度半透明叠加，并在 X-Z / Y-Z 中同步显示对应切片。</p>'+
   '<p><strong>直接编辑 XYZ</strong><br>默认勾选「固定 XY 网格」，因为 2.5D 数据通常 XY 规律排列、Z 为有意义值。在 3D / X-Z / Y-Z 中上下拖动节点即可调整 Z；在 3D 空白处拖动可旋转视角，滚轮缩放。取消勾选「固定 XY 网格」后，也可左右拖动或在右侧修改当前行/列的 X、Y 网格坐标。</p>'+
   '<p><strong>可视化范围与形状</strong><br>X-Y 顶面中每个网格点均为严格 1:1 正方形像素。支持 8 种修改范围形状（椭圆、矩形、圆角、菱形、六边形、三角形、十字、环形）及自由旋转角度（−180°–180°，双击角度复位）。X-Y 与 X-Z / Y-Z 均提供可拖动手柄（蓝方块/竖条调核心或内环，绿菱形调过渡宽度），与右侧滑条、6 种过渡曲线及过渡强度实时同步。</p>'+
   '<p><strong>刷子与区域处理</strong><br>按 B 切换刷子后在 X-Y 顶面按住涂抹抬高/压低 Z（按住 Shift 临时反向）。按 S 框选矩形区域，或点「区域处理」执行双线性拉平、偏移、翻转、平滑与锁定。</p>'+
   '<p><strong>Z 坐标标尺与点分布直方图</strong><br>X-Y 顶面右侧的竖向色标条支持与 2D 相同的交互：拖动上下手柄缩放 Z 显示范围，拖动中间窗口平移，点击灰色区域跳转，滚轮缩放，双击复位（同步联动 3D、X-Z 与 Y-Z 的 Z 轴范围）。标尺右侧实时显示各 Z 区间的点分布柱状图。点击 X-Y 标题栏「固定 Z」可锁定当前范围（编辑、导入与按 F 均保持不动）。</p>'+
   '<p><strong>曲面平滑与实时预测</strong><br>提供 6 种平滑模式：邻点平均（四邻域）、高斯加权（3×3）、圆滑过渡（保峰修肩）、双边保边（去噪保陡坡）、中值滤波（去噪点）与去孤立尖峰（只修毛刺）。下方预测区实时显示预计改动点数、最大 ΔZ 与平滑前后剖面对比；悬停「平滑一次」、拖动强度或勾选「图上预览」可在 X-Z / Y-Z / 3D 中同步查看绿色虚线预测。</p>'+
   '<p><strong>Z 吸附（全点对齐）</strong><br>点击工具栏 Z 吸附按钮（或按 G）开启后，会立即将当前曲面全部未锁定节点的 Z 对齐到步长网格（可 Ctrl+Z 撤销，原始数据保持不变）；后续编辑也会自动对齐，拖动时按住 Alt 可临时跳过。</p>'+
   '<p><strong>防堆叠（叠合 / 错层 / 仅当前 / 快捷隐藏）</strong><br>多张曲面高度接近时，点击非当前曲面标签右侧的眼睛图标可一键隐藏/显示；也可在曲面栏切换<strong>错层</strong>（仅在视图中竖向偏移其他曲面，当前曲面始终锚定真实 Z=0 偏移，支持拖「间距」滑条或在「曲面管理」填写自定义偏移，不改动任何真实数据或导出值）或<strong>仅当前</strong>（保留各面原有显示勾选）。随时点<strong>叠合</strong>（或 3D 标题栏「点此叠合」/ 按 <code>O</code>）即可一键回到真实高度对比。</p>'+
   '<p><strong>整面滚轮形变（1–6 阶）与整面拟合</strong><br>点击「滚轮形变」（或按 W）后，在页面任意视图（3D / X-Y / X-Z / Y-Z）滚动鼠标滚轮即可实时对整个曲面进行 1–6 阶二维正交多项式<strong>叠加形变</strong>（支持径向、沿 X、沿 Y、X+Y 碗形、X−Y 马鞍、交叉扭曲）、<strong>去基底</strong>或<strong>向拟合靠拢</strong>；按住 Shift 精调（0.2×），按住 Ctrl 在 3D 中仍可缩放视角，连续滚动自动合并为一步撤销（未落盘前按 Esc 可取消）。点击「整面拟合」（或按 P）可精确执行 1–6 阶多项式去趋势/拟合（实时显示 RMSE、R² 与剖面对比，并支持输出为新曲面对比）、手动 X/Y 倾斜平面与基准归零。</p>'+
   '<p><strong>快捷键</strong><br>← → ↑ ↓ 移动当前节点（Shift+↑/↓ 微调 Z），[ ] 缩扩过渡半径，W 滚轮形变，P 整面拟合，O 切换叠合/错层（Shift+O 切换仅当前），M 平滑一次，G 开关吸附，F 复位视角，1–5 切换布局，Ctrl+Z/Y 撤销重做，Esc 取消拖动/退出工具。</p>','知道了');

  // Bind 4 canvases & resize
  bind3D();bindXY();bindSlice('xz');bindSlice('yz');
  new ResizeObserver(()=>{if(is25()){if(window.innerWidth<=560&&M.layout==='quad')setLayout('3d',false);scheduleRender()}}).observe($('s25Grid'));
  if(storageBad)$('s25Save').textContent='请导出 JSON 保存';else save25();
 }

 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!brandMenu.hidden)closeBrand();
  if(!is25()||$('dialog').open)return;
  if(e.key==='Escape'&&M.drag){e.preventDefault();cancelDrag(true);return}
  if(e.key==='Escape'&&wheelSess){e.preventDefault();flushWheel25(true);return}
  if(e.target.matches('input,textarea,select,[contenteditable]'))return;
  const k=e.key.toLowerCase();
  if(k==='escape'){cancelDrag(true);M.tool='edit';if($('s25Menu'))$('s25Menu').hidden=true;syncUI();return}
  if(M.drag)return;
  if(e.ctrlKey||e.metaKey){
   if(['z','y'].includes(k)){e.preventDefault();history25(k==='z'&&!e.shiftKey)}
   return;
  }
  if(e.altKey)return;
  const s=S();if(!s)return;
  if(['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
   e.preventDefault();
   if(e.shiftKey&&(k==='arrowup'||k==='arrowdown'))return nudgeZ(k==='arrowup'?1:-1,false);
   if(k==='arrowleft')s.ix=Math.max(0,s.ix-1);
   if(k==='arrowright')s.ix=Math.min(s.x.length-1,s.ix+1);
   if(k==='arrowup')s.iy=Math.min(s.y.length-1,s.iy+1);
   if(k==='arrowdown')s.iy=Math.max(0,s.iy-1);
   syncUI();return;
  }
  if(k==='['||k===']'){e.preventDefault();nudgeRadius25(k===']'?1:-1,e.shiftKey?3:1);return}
  if(k==='o'&&M.book?.surfaces.length>1)setStackMode(e.shiftKey?(M.stackMode==='solo'?'stack':'solo'):(M.stackMode==='spread'?'stack':'spread'));
  if(k==='m')$('s25SmOnce').click();
  if(k==='g')$('s25SnapToggle').click();
  if(k==='f')$('s25CamReset').click();
  if(k==='v'){flushWheel25(false);M.tool='edit';syncUI()}
  if(k==='b'){flushWheel25(false);M.tool='brush';syncUI()}
  if(k==='s'){flushWheel25(false);M.tool='box';syncUI()}
  if(k==='h'){flushWheel25(false);M.tool='orbit';syncUI()}
  if(k==='w'){flushWheel25(false);M.tool=M.tool==='wheel'?'edit':'wheel';syncUI()}
  if(k==='p')openPlaneOp25();
  if(['1','2','3','4','5'].includes(k))setLayout(['quad','3d','xy','xz','yz'][+k-1]);
 });
 window.addEventListener('blur',()=>{flushWheel25(false);cancelDrag(true)});
 document.addEventListener('drop',e=>{
  if(!is25())return;
  const files=Array.from(e.dataTransfer.files||[]);
  if(files.length){if($('dialog').open)$('dialog').close();openImport25(files)}
 });
 document.addEventListener('paste',e=>{
  if(!is25()||$('dialog').open||e.target.matches('input,textarea'))return;
  const t=e.clipboardData?.getData('text');if(!t)return;
  e.preventDefault();openImport25();$('s25Paste')?.loadText?.(t);
 });
 window.addEventListener('pagehide',()=>{
  flushWheel25(false);
  try{if(inited&&!storageBad&&!M.drag&&M.book&&bookCells25(M.book)<=260000)localStorage.setItem(M.KEY25,M.toBookJSON(M.book,true,M.zLock,{mode:M.stackMode,pct:M.spreadPct,wheel:M.wheel}))}catch{}
 });

 if(location.hash.toLowerCase()==='#2.5d')setApp('25d');
})(window.S25D);
