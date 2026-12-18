const fs=require('node:fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const url=require('url').pathToFileURL(require('path').resolve('折线工坊.html')).href;
const guide25=fs.readFileSync('折线图2.5D坐标输出规范.txt');

(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const click=q=>p.locator(q).click();
  const getS=()=>p.evaluate(()=>structuredClone(S25D.S));
  const get2D=()=>p.evaluate(()=>({p:structuredClone(D.p),undo:undo.length}));

  // 1. Brand switcher dropdown in 2D -> 2.5D -> 2D -> 2.5D
  const base2D=await get2D();
  assert.ok(await p.isVisible('#brandBtn'));
  assert.ok(await p.isHidden('#brandBadge'));
  assert.ok(await p.isHidden('#app25d'));
  await click('#brandBtn');
  assert.ok(await p.isVisible('#brandMenu'));
  await p.screenshot({path:__dirname+'/s25d-menu.png'});
  await click('#brandMenu [data-app="25d"]');
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>document.body.dataset.app),'25d');
  assert.ok(await p.isVisible('#brandBadge'));
  assert.ok(await p.isVisible('#app25d'));
  assert.ok(await p.isHidden('main[data-only="2d"]'));
  assert.equal(await p.evaluate(()=>location.hash),'#2.5d');
  await p.screenshot({path:__dirname+'/s25d-1440.png'});
  await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(180);
  await p.screenshot({path:__dirname+'/s25d-1280.png'});
  await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(150);
  // All 4 canvases have geometry & XY pixels are exact squares
  const xyCheck=await p.evaluate(()=>{
   const ok=['3d','xy','xz','yz'].every(k=>!!S25D.geom[k]);
   const g=S25D.geom.xy,nx=S25D.S.x.length,ny=S25D.S.y.length;
   return {ok,cw:(g.R-g.L)/nx,ch:(g.B-g.T)/ny,cell:g.cell,edgeOff:g.ixX(0)-g.L};
  });
  assert.ok(xyCheck.ok,'all 4 pane geometries populated');
  assert.ok(Math.abs(xyCheck.cw-xyCheck.ch)<1e-6,'XY cells are square: '+JSON.stringify(xyCheck));
  assert.ok(Math.abs(xyCheck.cw-xyCheck.cell)<1e-6,'XY cell matches width');
  assert.ok(Math.abs(xyCheck.edgeOff-xyCheck.cell*.5)<1e-6,'edge cell is full square');
  console.log('1. Brand switcher, quad-view & square XY pixels passed');

  // 2. Layout switching & camera presets
  for(const lay of ['3d','xy','xz','yz','quad']){
   await click('[data-s25view="'+lay+'"]');
   assert.equal(await p.evaluate(()=>$('app25d').dataset.layout),lay);
  }
  await click('[data-max="3d"]');assert.equal(await p.evaluate(()=>S25D.layout),'3d');
  await p.waitForTimeout(120);await p.screenshot({path:__dirname+'/s25d-3d.png'});
  await click('[data-cam="top"]');assert.ok(await p.evaluate(()=>S25D.cam.el>1.4));
  await click('[data-cam="iso"]');
  await click('[data-max="3d"]');assert.equal(await p.evaluate(()=>S25D.layout),'quad');
  await p.waitForTimeout(150);
  console.log('2. Layout switching & camera presets passed');

  // 3. X-Z drag (2D propagation) + Esc cancel + undo/redo
  const s0=await getS();
  const ptXZ=await p.evaluate(()=>{
   const r=$('cvXZ').getBoundingClientRect(),g=S25D.geom.xz,s=S25D.S;
   return [r.x+g.X(s.x[s.ix]),r.y+g.Y(s.z[s.iy*s.x.length+s.ix])];
  });
  await p.mouse.move(ptXZ[0],ptXZ[1]);await p.mouse.down();
  await p.mouse.move(ptXZ[0],ptXZ[1]-45,{steps:6});
  await p.keyboard.press('Escape');await p.mouse.up();
  assert.deepEqual((await getS()).z,s0.z,'Esc cancels XZ drag');

  await p.mouse.move(ptXZ[0],ptXZ[1]);await p.mouse.down();
  await p.mouse.move(ptXZ[0],ptXZ[1]-45,{steps:6});await p.mouse.up();
  const s1=await getS(),nx=s0.x.length,ck=s0.iy*nx+s0.ix;
  assert.ok(s1.z[ck]>s0.z[ck]+5,'center Z raised');
  assert.ok(s1.z[ck+nx]>s0.z[ck+nx]+5,'Y neighbor also raised in surface mode');
  await p.keyboard.press('Control+z');
  assert.deepEqual((await getS()).z,s0.z,'Ctrl+Z undo');
  await p.keyboard.press('Control+y');
  assert.deepEqual((await getS()).z,s1.z,'Ctrl+Y redo');
  await click('#s25Undo');
  console.log('3. XZ drag, Esc cancel, 2D propagation & undo/redo passed');

  // 4. Slice-only mode
  await click('[data-pscope="slice"]');
  await p.mouse.move(ptXZ[0],ptXZ[1]);await p.mouse.down();
  await p.mouse.move(ptXZ[0],ptXZ[1]+35,{steps:6});await p.mouse.up();
  const sSl=await getS();
  assert.ok(sSl.z[ck]<s0.z[ck]-3);
  assert.ok(sSl.z[ck+1]<s0.z[ck+1]-3,'X neighbor changed');
  assert.equal(sSl.z[ck+nx],s0.z[ck+nx],'Y neighbor untouched in slice-only mode');
  await click('#s25Undo');
  await click('[data-pscope="surface"]');
  console.log('4. Slice-only editing passed');

  // 5. Transition curve & strength exact weight check
  await p.selectOption('#s25Curve','linear');
  await p.locator('#s25Str').fill('50');
  const sb=await getS();
  await p.fill('#s25InZ',String(sb.z[ck]+20));await p.press('#s25InZ','Enter');
  const sa=await getS();
  assert.ok(Math.abs(sa.z[ck]-sb.z[ck]-20)<1e-8);
  assert.ok(Math.abs(sa.z[ck+1]-sb.z[ck+1]-20)<1e-8,'inner sync core = 1');
  // distance=2, inner=1, outer=3 => t=1/4, linear=0.75, *0.5 = 0.375 => +7.5
  assert.ok(Math.abs(sa.z[ck+2]-sb.z[ck+2]-7.5)<1e-8,'outer linear 50% X');
  assert.ok(Math.abs(sa.z[ck+2*nx]-sb.z[ck+2*nx]-7.5)<1e-8,'outer linear 50% Y');
  await click('#s25Undo');
  await p.locator('#s25Str').fill('0');
  await p.fill('#s25InZ',String(sb.z[ck]+10));await p.press('#s25InZ','Enter');
  const sz=await getS();
  assert.ok(Math.abs(sz.z[ck+1]-sb.z[ck+1]-10)<1e-8);
  assert.equal(sz.z[ck+2],sb.z[ck+2],'0% strength leaves outer untouched');
  await click('#s25Undo');
  await p.locator('#s25Str').fill('100');await p.selectOption('#s25Curve','cosine');
  console.log('5. Transition curve & strength passed');

  // 6. Visual range handles on XZ & XY
  const hXZ=await p.evaluate(()=>{
   const r=$('cvXZ').getBoundingClientRect(),g=S25D.geom.xz;
   const h=g.handles.find(v=>v.key==='xz_out1');
   return {x:r.x+h.x,y:r.y+h.y,tx:r.x+g.X(S25D.S.x[S25D.S.ix+S25D.S.innerX+5])};
  });
  await p.mouse.move(hXZ.x,hXZ.y);await p.mouse.down();
  await p.mouse.move(hXZ.tx,hXZ.y,{steps:6});await p.mouse.up();
  assert.equal((await getS()).outerX,5,'XZ handle updates outerX');
  assert.equal((await getS()).outerY,5,'linkXY syncs outerY');
  // Unlink XY and drag XY handle
  await click('#s25LinkXY');
  await p.waitForTimeout(80);
  const hXY=await p.evaluate(()=>{
   const r=$('cvXY').getBoundingClientRect(),g=S25D.geom.xy;
   const h=g.handles.find(v=>v.key==='xy_oy');
   return {x:r.x+h.x,y:r.y+h.y,ty:r.y+g.Y(S25D.S.y[S25D.S.iy+S25D.S.innerY+2])};
  });
  await p.mouse.move(hXY.x,hXY.y);await p.mouse.down();
  await p.mouse.move(hXY.x,hXY.ty,{steps:6});await p.mouse.up();
  assert.equal((await getS()).outerY,2,'XY handle updates outerY independently');
  assert.equal((await getS()).outerX,5,'outerX unchanged');
  await click('#s25LinkXY');
  console.log('6. Visual range handles on XZ & XY passed');

  // 7. Unlock XY grid and edit X coordinate
  await click('#s25FixXY');
  const oldX=(await getS()).x[s0.ix];
  await p.fill('#s25InX',String(oldX+0.3));await p.press('#s25InX','Enter');
  assert.equal((await getS()).x[s0.ix],oldX+0.3);
  await p.fill('#s25InX',String(oldX+5));await p.press('#s25InX','Enter');
  assert.equal((await getS()).x[s0.ix],oldX+0.3,'rejects crossing neighbor X');
  await click('#s25Undo');await click('#s25FixXY');
  console.log('7. XY grid coordinate edit & monotonicity passed');

  // 8. 3D orbit direction (direct object-grabbing) & vertical Z drag
  await p.evaluate(()=>{S25D.cam={az:0,el:0.5,zoom:1};S25D.renderAll()});
  const front0=await p.evaluate(()=>{
   const s=S25D.S,g=S25D.geom['3d'],mx=s.x[s.ix],zm=(g.zLo+g.zHi)*.5;
   return {az:S25D.cam.az,el:S25D.cam.el,fp:g.projPt(mx,s.y[0],zm),tp:g.projPt(mx,s.y[s.iy],g.zHi)};
  });
  const r3=await p.locator('#cv3d').boundingBox();
  await p.mouse.move(r3.x+20,r3.y+20);await p.mouse.down();
  await p.mouse.move(r3.x+95,r3.y+20,{steps:5});await p.mouse.up();
  await p.waitForTimeout(50);
  const frontR=await p.evaluate(()=>{
   const s=S25D.S,g=S25D.geom['3d'],mx=s.x[s.ix],zm=(g.zLo+g.zHi)*.5;
   return {az:S25D.cam.az,fp:g.projPt(mx,s.y[0],zm)};
  });
  assert.ok(frontR.az>front0.az,'drag right increases az');
  assert.ok(frontR.fp[0]>front0.fp[0],'drag right moves front right');
  await p.mouse.move(r3.x+20,r3.y+20);await p.mouse.down();
  await p.mouse.move(r3.x+20,r3.y+70,{steps:5});await p.mouse.up();
  await p.waitForTimeout(50);
  const frontD=await p.evaluate(()=>{
   const s=S25D.S,g=S25D.geom['3d'],mx=s.x[s.ix];
   return {el:S25D.cam.el,tp:g.projPt(mx,s.y[s.iy],g.zHi)};
  });
  assert.ok(frontD.el>front0.el,'drag down increases el');
  assert.ok(frontD.tp[1]>front0.tp[1],'drag down moves top down');
  await click('[data-cam="iso"]');await p.waitForTimeout(80);
  const pt3=await p.evaluate(()=>{
   const r=$('cv3d').getBoundingClientRect(),g=S25D.geom['3d'],s=S25D.S;
   const [px,py]=g.projPt(s.x[s.ix],s.y[s.iy],s.z[s.iy*s.x.length+s.ix]);
   return [r.x+px,r.y+py];
  });
  await p.mouse.move(pt3[0],pt3[1]);await p.mouse.down();
  await p.mouse.move(pt3[0],pt3[1]-40,{steps:6});await p.mouse.up();
  assert.ok((await getS()).z[ck]>s0.z[ck]+5,'3D vertical Z drag');
  await click('#s25Undo');
  console.log('8. 3D orbit direction & vertical Z drag passed');

  // 8b. All 8 brush shapes & rotation angle
  assert.equal(await p.locator('#s25ShapeGrid button').count(),8);
  assert.ok(await p.isHidden('#s25AngleRow'),'pure circle hides angle row');
  for(const [k] of await p.evaluate(()=>S25D.SHAPES)){
   await click('#s25ShapeGrid [data-shape="'+k+'"]');
   assert.equal((await getS()).shape,k);
  }
  await click('#s25ShapeGrid [data-shape="diamond"]');
  assert.ok(await p.isVisible('#s25AngleRow'),'diamond shows angle row');
  await p.evaluate(()=>{S25D.S.innerX=S25D.S.innerY=2;S25D.S.outerX=S25D.S.outerY=0;S25D.S.angle=0;S25D.renderAll()});
  let wChk=await p.evaluate(()=>{const w=S25D.computeWeights(S25D.S),nx=S25D.S.x.length,cx=S25D.S.ix,cy=S25D.S.iy;return [w[(cy+1)*nx+cx+1],w[(cy+2)*nx+cx+2]]});
  assert.equal(wChk[0],1,'diamond (1,1) inside');assert.equal(wChk[1],0,'diamond (2,2) outside');
  await p.fill('#s25InIX','2');await p.fill('#s25InOX','2');await p.waitForTimeout(60);
  await p.screenshot({path:__dirname+'/s25d-shape-diamond.png'});
  await click('#s25ShapeGrid [data-shape="cross"]');
  await p.evaluate(()=>{S25D.S.innerX=S25D.S.innerY=4;S25D.S.outerX=S25D.S.outerY=0;S25D.S.angle=0});
  wChk=await p.evaluate(()=>{const w=S25D.computeWeights(S25D.S),nx=S25D.S.x.length,cx=S25D.S.ix,cy=S25D.S.iy;return [w[cy*nx+cx+3],w[(cy+3)*nx+cx],w[(cy+2)*nx+cx+2]]});
  assert.deepEqual(wChk,[1,1,0],'cross 0 deg arms');
  await p.locator('#s25Angle').fill('45');
  assert.equal((await getS()).angle,45);
  await p.waitForTimeout(80);
  await p.screenshot({path:__dirname+'/s25d-shape-cross.png'});
  wChk=await p.evaluate(()=>{const w=S25D.computeWeights(S25D.S),nx=S25D.S.x.length,cx=S25D.S.ix,cy=S25D.S.iy;return [w[(cy+2)*nx+cx+2],w[cy*nx+cx+3]]});
  assert.deepEqual(wChk,[1,0],'cross 45 deg rotated arms');
  await click('#s25ShapeGrid [data-shape="ring"]');
  await p.evaluate(()=>{S25D.S.innerX=S25D.S.innerY=2;S25D.S.outerX=S25D.S.outerY=2;S25D.S.angle=0});
  await p.fill('#s25InIX','2');await p.fill('#s25InOX','2');await p.waitForTimeout(80);
  wChk=await p.evaluate(()=>{const w=S25D.computeWeights(S25D.S),nx=S25D.S.x.length,cx=S25D.S.ix,cy=S25D.S.iy;return [w[cy*nx+cx],w[cy*nx+cx+3],w[cy*nx+cx+5]]});
  assert.equal(wChk[0],0,'ring hollow center');assert.ok(wChk[1]>0,'ring rim active');assert.equal(wChk[2],0,'ring outside 0');
  await p.screenshot({path:__dirname+'/s25d-shape-ring.png'});
  await p.evaluate(()=>{const j=JSON.parse(S25D.toJSON(S25D.S));j.data.angle=35;const r=S25D.restore25D(j);if(r.shape!=='ring'||r.angle!==35)throw Error('bad roundtrip');delete j.data.angle;if(S25D.restore25D(j).angle!==0)throw Error('bad default angle')});
  await click('#s25ShapeGrid [data-shape="ellipse"]');
  await p.fill('#s25InIX','1');await p.fill('#s25InOX','3');await p.locator('#s25InOX').blur();
  console.log('8b. All 8 brush shapes & rotation angle passed');

  // 9. Brush tool & Box selection + Batch dialog
  await p.keyboard.press('b');assert.equal(await p.evaluate(()=>S25D.tool),'brush');
  const rXY=await p.locator('#cvXY').boundingBox();
  await p.mouse.move(rXY.x+rXY.width*.35,rXY.y+rXY.height*.4);await p.mouse.down();
  await p.mouse.move(rXY.x+rXY.width*.55,rXY.y+rXY.height*.6,{steps:8});await p.mouse.up();
  assert.notDeepEqual((await getS()).z,s0.z,'brush painted Z');
  await click('#s25Undo');
  assert.deepEqual((await getS()).z,s0.z,'brush is single undo');
  await p.keyboard.press('s');
  await p.mouse.move(rXY.x+rXY.width*.3,rXY.y+rXY.height*.3);await p.mouse.down();
  await p.mouse.move(rXY.x+rXY.width*.65,rXY.y+rXY.height*.65,{steps:6});await p.mouse.up();
  const sbox=await getS();assert.equal(sbox.mode,'box');assert.ok(sbox.x1>sbox.x0&&sbox.y1>sbox.y0);
  await p.screenshot({path:__dirname+'/s25d-box.png'});
  await click('#s25Batch');await p.selectOption('#bOp','flat');await p.fill('#bVal','42');await click('#ok');
  assert.equal((await getS()).z[sbox.y0*nx+sbox.x0],42,'batch flat applied');
  await click('#s25Undo');
  console.log('9. Brush, box selection & batch passed');

  // 10. Smoothing (all 6 modes + live preview & plot overlay)
  await click('[data-s25mode="all"]');await p.selectOption('#s25SmScope','all');
  const modeOpts=await p.locator('#s25SmMode option').evaluateAll(els=>els.map(e=>e.value));
  assert.deepEqual(modeOpts,['laplacian','gaussian','round','bilateral','median','despike']);
  let prevHint='';
  for(const m of modeOpts){
   await p.selectOption('#s25SmMode',m);
   const h=await p.locator('#s25SmHint').innerText();
   assert.ok(h.length>6,'mode hint present: '+m);
   assert.notEqual(h,prevHint,'mode hint changes: '+m);
   prevHint=h;
   assert.equal(await p.locator('#s25SmGraph path').count(),2,'mode icon has 2 paths');
  }
  await p.selectOption('#s25SmMode','laplacian');
  await p.waitForTimeout(80);
  assert.equal(await p.locator('#s25SmPrevSvg polyline').count(),2,'mini preview has before/after polylines');
  assert.ok((await p.locator('#s25SmPrevTag').innerText()).trim().length>0,'mini preview tag shown');
  assert.match(await p.locator('#s25SmPrevTxt').innerText(),/预计改 \d+ 点/);
  await p.hover('#s25SmOnce');await p.waitForTimeout(50);
  assert.equal(await p.evaluate(()=>S25D.smHover),true,'hover activates smHover');
  assert.ok(await p.locator('#s25SmPrev').evaluate(el=>el.classList.contains('live')));
  await p.mouse.move(10,10);await p.waitForTimeout(50);
  assert.equal(await p.evaluate(()=>S25D.smHover),false,'leave clears smHover');
  await click('#s25SmPin');await p.waitForTimeout(80);
  assert.equal(await p.evaluate(()=>S25D.smPin),true,'pin toggles smPin');
  // Verify #008b76 teal preview pixels appear on cvXZ
  const hasTeal=await p.evaluate(()=>{
   const cv=$('cvXZ'),ctx=cv.getContext('2d'),d=ctx.getImageData(0,0,cv.width,cv.height).data;
   let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<25&&d[i+1]>115&&d[i+1]<160&&d[i+2]>95&&d[i+2]<140)n++;
   return n;
  });
  assert.ok(hasTeal>20,'pinned smooth draws teal overlay on XZ: '+hasTeal);
  await p.locator('#s25SmPow').fill('0');await p.waitForTimeout(50);
  assert.match(await p.locator('#s25SmPrevTxt').innerText(),/强度为 0%/);
  await p.locator('#s25SmPow').fill('50');await p.locator('#s25SmPow').blur();await p.waitForTimeout(50);
  const sSm0=await getS();
  await p.keyboard.press('m');
  const sSm1=await getS();
  assert.notDeepEqual(sSm1.z,sSm0.z,'smooth changed interior');
  assert.equal(sSm1.z[0],sSm0.z[0],'keepEdge preserved corner');
  assert.equal(sSm1.z[sSm0.iy*nx+sSm0.ix],sSm0.z[sSm0.iy*nx+sSm0.ix],'keepCenter preserved');
  await click('#s25Undo');
  await click('#s25SmPin');
  // Algorithm differentiation & JSON roundtrip
  const algRes=await p.evaluate(()=>{
   const mk=fn=>S25D.makeSurface([0,1,2,3,4,5,6],[0,1,2,3,4,5,6],Array.from({length:49},(_,k)=>fn(k%7,(k/7)|0)),'t');
   const run=(s,method,power,keepCenter)=>{s.smooth.method=method;s.smooth.power=power;s.smooth.keepCenter=keepCenter;s.smooth.scope='all';s.mode='all';return S25D.smoothZ(s.z,s,S25D.computeWeights(s))};
   // Isolated spike
   const sp=mk((i,j)=>i===3&&j===3?80:20);
   const spDesp=run(sp,'despike',100,false),spMed=run(sp,'median',100,false);
   // Step plateau
   const stp=mk(i=>i<3?10:90);
   const stBil=run(stp,'bilateral',100,false),stLap=run(stp,'laplacian',100,false),stGau=run(stp,'gaussian',100,false);
   // Round with keepCenter on centered peak
   const pk=mk((i,j)=>i===3&&j===3?90:20);
   const pkRnd=run(pk,'round',80,true);
   // Roundtrip + backward compat default
   const j=JSON.parse(S25D.toJSON(sp));j.data.smooth.method='bilateral';
   const r1=S25D.restore25D(j).smooth.method;
   delete j.data.smooth.method;
   const r0=S25D.restore25D(j).smooth.method;
   return {spDespCtr:spDesp[24],spDespSide:spDesp[25],spMedCtr:spMed[24],stBilEdge:stBil[21+2],stLapEdge:stLap[21+2],stGauEdge:stGau[21+2],pkCtr:pkRnd[24],pkSh:pkRnd[25],r1,r0};
  });
  assert.equal(algRes.spDespCtr,20,'despike removes isolated spike');
  assert.equal(algRes.spDespSide,20,'despike leaves flat neighbor untouched');
  assert.equal(algRes.spMedCtr,20,'median removes isolated spike');
  assert.ok(Math.abs(algRes.stBilEdge-10)<1,'bilateral preserves sharp step edge');
  assert.ok(Math.abs(algRes.stLapEdge-10)>15,'laplacian blurs step edge');
  assert.ok(Math.abs(algRes.stGauEdge-10)>10,'gaussian blurs step edge');
  assert.equal(algRes.pkCtr,90,'round keepCenter pins peak');
  assert.ok(algRes.pkSh>20&&algRes.pkSh<90,'round lifts immediate shoulder smoothly');
  assert.equal(algRes.r1,'bilateral','smooth.method roundtrips');
  assert.equal(algRes.r0,'laplacian','missing smooth.method defaults to laplacian');
  console.log('10. 2.5D smoothing (6 modes, preview & algorithms) passed');

  // 10b. X-Y Z-scale range rail, histogram, zoom/pan/reset, lock & Esc cancel
  const lockInit=await p.locator('#s25LockZ').innerText();
  assert.match(lockInit.trim(),/^固定 Z$/,'lock button renders initial label: '+JSON.stringify(lockInit));
  assert.equal(await p.locator('#s25LockZ').getAttribute('aria-pressed'),'false');
  assert.ok(await p.isHidden('#s25ResetZ'));
  const getRail=()=>p.evaluate(()=>{const r=$('cvXY').getBoundingClientRect(),g=S25D.geom.xy,rl=g.rail;return {rx:r.x,ry:r.y,rail:rl?{left:rl.left,right:rl.right,x:rl.x,y:rl.y,w:rl.w,length:rl.length,grip:rl.grip,lo:rl.lo,hi:rl.hi,min:rl.min,max:rl.max,full:rl.full}:null,zView:S25D.zView,zLock:S25D.zLock,g3:[S25D.geom['3d'].zLo,S25D.geom['3d'].zHi],gxz:S25D.geom.xz.uY(S25D.geom.xz.B),gxzHi:S25D.geom.xz.uY(S25D.geom.xz.T)}});
  let rl=await getRail();
  assert.ok(rl.rail&&rl.rail.length>80,'rail geometry exists');
  // Single click without drag does not trigger custom zView / reset button
  const midX=rl.rx+rl.rail.x,midY=rl.ry+rl.rail.y-(rl.rail.lo+rl.rail.hi)*.5;
  await p.mouse.click(midX,midY);await p.waitForTimeout(460);
  assert.equal((await getRail()).zView,null,'single click without drag keeps zView null');
  assert.ok(await p.isHidden('#s25ResetZ'));
  // Drag top (max) grip down and bottom (min) grip up
  const topY=rl.ry+rl.rail.y-rl.rail.hi+rl.rail.grip*.5;
  await p.mouse.move(midX,topY);await p.mouse.down();
  await p.mouse.move(midX,topY+45,{steps:5});await p.mouse.up();await p.waitForTimeout(80);
  const rl1=await getRail();
  assert.ok(rl1.zView&&rl1.zView[1]<rl.rail.full[1]-1,'dragging max grip down lowers zHi');
  assert.ok(await p.isVisible('#s25ResetZ'),'reset button visible when zView custom');
  assert.ok(Math.abs(rl1.g3[1]-rl1.zView[1])<1e-6&&Math.abs(rl1.gxzHi-rl1.zView[1])<1e-4,'3D & XZ sync to zView');
  // Esc cancels rail drag back to previous zView
  const botY=rl1.ry+rl1.rail.y-rl1.rail.lo-rl1.rail.grip*.5;
  await p.mouse.move(midX,botY);await p.mouse.down();
  await p.mouse.move(midX,botY-40,{steps:5});await p.keyboard.press('Escape');await p.mouse.up();await p.waitForTimeout(60);
  assert.deepEqual((await getRail()).zView,rl1.zView,'Esc cancels zrail drag');
  // Commit bottom (min) grip drag up
  await p.mouse.move(midX,botY);await p.mouse.down();
  await p.mouse.move(midX,botY-40,{steps:5});await p.mouse.up();await p.waitForTimeout(80);
  const rl2=await getRail();
  assert.ok(rl2.zView[0]>rl1.zView[0]+1,'dragging min grip up raises zLo');
  const span2=rl2.zView[1]-rl2.zView[0];
  // Drag center window down to pan preserving span
  const winY=rl2.ry+rl2.rail.y-(rl2.rail.lo+rl2.rail.hi)*.5;
  await p.mouse.move(midX,winY);await p.mouse.down();
  await p.mouse.move(midX,winY+20,{steps:4});await p.mouse.up();await p.waitForTimeout(80);
  const rl3=await getRail();
  assert.ok(Math.abs((rl3.zView[1]-rl3.zView[0])-span2)<1e-6,'window pan preserves Z span');
  assert.ok(rl3.zView[0]<rl2.zView[0]-.5,'window pan shifts Z down');
  // Wheel zoom in on rail
  const span3=rl3.zView[1]-rl3.zView[0];
  await p.mouse.move(midX,rl3.ry+rl3.rail.y-(rl3.rail.lo+rl3.rail.hi)*.5);
  await p.mouse.wheel(0,-120);await p.waitForTimeout(80);
  const rl4=await getRail();
  assert.ok((rl4.zView[1]-rl4.zView[0])<span3*.95,'wheel zooms Z in');
  // Screenshot: zoomed Z rail + histogram + pinned smooth preview + smooth mode card
  await p.selectOption('#s25SmMode','gaussian');
  await p.locator('#s25SmPow').fill('80');await p.locator('#s25SmPow').blur();
  await click('#s25SmPin');
  await p.evaluate(()=>{$('s25Aside').scrollTop=$('s25Aside').scrollHeight});
  await p.waitForTimeout(100);
  await p.screenshot({path:__dirname+'/s25d-zrail.png'});
  await click('#s25SmPin');
  await p.evaluate(()=>{$('s25Aside').scrollTop=0});
  // Lock Z blocks drag, wheel, and F reset
  await click('#s25LockZ');await p.waitForTimeout(60);
  assert.match((await p.locator('#s25LockZ').innerText()).trim(),/^已固定 Z$/);
  assert.equal(await p.locator('#s25LockZ').getAttribute('aria-pressed'),'true');
  assert.ok(await p.isHidden('#s25ResetZ'),'reset hidden while locked');
  const lockedPair=(await getRail()).zLock.slice();
  const topY4=rl4.ry+rl4.rail.y-rl4.rail.hi+rl4.rail.grip*.5;
  await p.mouse.move(midX,topY4);await p.mouse.down();await p.mouse.move(midX,topY4+30,{steps:3});await p.mouse.up();
  await p.mouse.wheel(0,240);
  await p.keyboard.press('f');await p.waitForTimeout(80);
  assert.deepEqual((await getRail()).zView,lockedPair,'locked Z blocks drag, wheel & F reset');
  // Screenshot: fullscreen XY with Z rail, histogram & locked Z
  await click('[data-s25view="xy"]');await p.waitForTimeout(120);
  await p.screenshot({path:__dirname+'/s25d-xy-rail.png'});
  await click('[data-s25view="quad"]');await p.waitForTimeout(120);
  // Rename Z label refreshes lock button
  await click('#s25Axes');await p.fill('#axZ','高度');await click('#ok');await p.waitForTimeout(60);
  assert.match((await p.locator('#s25LockZ').innerText()).trim(),/^已固定 高度$/,'lock button updates on Z rename');
  await click('#s25Undo');await p.waitForTimeout(60);
  // Unlock + reset via button + double-click reset
  await click('#s25LockZ');await p.waitForTimeout(60);
  assert.equal((await getRail()).zLock,null);
  assert.ok(await p.isVisible('#s25ResetZ'));
  await click('#s25ResetZ');await p.waitForTimeout(60);
  assert.equal((await getRail()).zView,null,'#s25ResetZ clears zView');
  rl=await getRail();
  await p.mouse.move(midX,rl.ry+rl.rail.y-rl.rail.hi+rl.rail.grip*.5);await p.mouse.down();
  await p.mouse.move(midX,rl.ry+rl.rail.y-rl.rail.hi+rl.rail.grip*.5+35,{steps:4});await p.mouse.up();await p.waitForTimeout(60);
  assert.ok((await getRail()).zView!==null);
  await p.mouse.dblclick(midX,rl.ry+rl.rail.y-rl.rail.length*.5);await p.waitForTimeout(80);
  assert.equal((await getRail()).zView,null,'double-click on rail resets zView');
  await p.selectOption('#s25SmMode','laplacian');await p.locator('#s25SmPow').fill('50');await p.locator('#s25SmPow').blur();
  await click('[data-s25mode="follow"]');await p.selectOption('#s25SmScope','affected');
  console.log('10b. X-Y Z-scale rail, histogram, reset & lock passed');

  // 10c. Bottom slice charts show all modification-scope polylines (light in front, dark in back)
  await p.waitForTimeout(80);
  // Default demo 17x17, follow mode inner=1, outer=3, center=(ix,iy) -> span is 9 slices in both X-Z and Y-Z (clamped to grid)
  const sc0=await p.evaluate(()=>{
   const s=S25D.S;s.ix=8;s.iy=8;S25D.renderAll();
   return {xz:S25D.geom.xz.scopeCount,xzF:S25D.geom.xz.scopeFront,xzB:S25D.geom.xz.scopeBack,yz:S25D.geom.yz.scopeCount,yzF:S25D.geom.yz.scopeFront,yzB:S25D.geom.yz.scopeBack};
  });
  assert.equal(sc0.xz,9,'XZ shows 9 slices in follow(1,3) scope: '+JSON.stringify(sc0));
  assert.equal(sc0.xzF,4,'XZ front slice is y=4');assert.equal(sc0.xzB,12,'XZ back slice is y=12');
  assert.equal(sc0.yz,9,'YZ shows 9 slices in follow(1,3) scope');
  assert.equal(sc0.yzF,4,'YZ front slice is x=4');assert.equal(sc0.yzB,12,'YZ back slice is x=12');
  // Single-point mode & slice-only scope show no extra scope fan
  await click('[data-s25mode="single"]');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.geom.xz.scopeCount),0,'single mode hides scope fan');
  await click('[data-s25mode="follow"]');await click('[data-pscope="slice"]');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.geom.xz.scopeCount),0,'slice-only mode hides scope fan');
  await click('[data-pscope="surface"]');
  // Unchecking #s25Adj hides scope fan
  await click('#s25Adj');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.geom.xz.scopeCount),0,'unchecking #s25Adj hides scope fan');
  await click('#s25Adj');
  // Verify painter's order pixel check: on a surface where front slice (y=0) and back slice (y=2) cross at (x=1, z=50),
  // front light blue overwrites back dark blue (light in front, dark in back).
  const crossPx=await p.evaluate(()=>{
   const saved=structuredClone(S25D.book);
   const s=S25D.makeSurface([0,1,2],[0,1,2],[0,50,100, 10,10,10, 100,50,0],'cross');
   s.ix=0;s.iy=1;s.mode='all';s.compare=false;s.adj=true;
   S25D.book={active:0,surfaces:[s]};S25D.S=s;S25D.renderAll();
   const g=S25D.geom.xz,cv=$('cvXZ'),dpr=cv.width/cv.getBoundingClientRect().width;
   const px=Math.round(g.X(1)*dpr),py=Math.round(g.Y(50)*dpr);
   const d=cv.getContext('2d').getImageData(px,py,1,1).data;
   // Also sample pure back (x=0, z=100) and pure front (x=2, z=100)
   const pb=cv.getContext('2d').getImageData(Math.round(g.X(0.2)*dpr),Math.round(g.Y(90)*dpr),1,1).data;
   const pf=cv.getContext('2d').getImageData(Math.round(g.X(1.8)*dpr),Math.round(g.Y(90)*dpr),1,1).data;
   S25D.book=saved;S25D.S=saved.surfaces[saved.active];S25D.renderAll();
   return {mid:[d[0],d[1],d[2]],back:[pb[0],pb[1],pb[2]],front:[pf[0],pf[1],pf[2]]};
  });
  // Light front has much higher R/G luminance than dark back; crossing pixel must be light (front on top)
  assert.ok(crossPx.front[0]>crossPx.back[0]+60,'front slice is lighter than back slice: '+JSON.stringify(crossPx));
  assert.ok(crossPx.mid[0]>120&&crossPx.mid[1]>140,'crossing pixel shows light front on top of dark back: '+JSON.stringify(crossPx));
  await p.waitForTimeout(80);
  await p.screenshot({path:__dirname+'/s25d-scope-slices.png'});
  console.log('10c. Scope slice polylines (light in front, dark in back) passed');

  // 10d. Enabling Z snap immediately snaps all unlocked points (and is undoable)
  const preSnap=await getS();
  assert.ok(preSnap.z.some(v=>!Number.isInteger(v*2)),'demo surface starts with non-0.5-snapped points');
  // Lock corner (0,0) to verify locked point is preserved
  await p.evaluate(()=>{S25D.S.locked[0]=true;S25D.zRev++});
  const cornerOrig=preSnap.z[0];
  await click('#s25SnapToggle');await p.waitForTimeout(60);
  const postSnap=await getS();
  assert.equal(postSnap.snap.on,true,'snap enabled');
  assert.equal(postSnap.z[0],cornerOrig,'locked point untouched by snap-all');
  assert.ok(postSnap.z.slice(1).every(v=>Math.abs(v*2-Math.round(v*2))<1e-9),'all unlocked points snapped to 0.5');
  assert.deepEqual(postSnap.orig,preSnap.orig,'orig untouched by snap-all');
  await click('#s25Undo');await p.waitForTimeout(60);
  const undoneSnap=await getS();
  assert.equal(undoneSnap.snap.on,false,'undo restores snap.on=false');
  assert.deepEqual(undoneSnap.z,preSnap.z,'undo restores exact unsnapped Z');
  // Step dialog snaps all unlocked points to new step (2)
  await click('#s25SnapCfg');await p.fill('#spZ','2');await click('#ok');await p.waitForTimeout(60);
  const postStep2=await getS();
  assert.equal(postStep2.snap.step,2);assert.equal(postStep2.snap.on,true);
  assert.equal(postStep2.z[0],cornerOrig,'locked corner untouched by step change');
  assert.ok(postStep2.z.slice(1).every(v=>Math.abs(v/2-Math.round(v/2))<1e-9),'all unlocked points snapped to 2');
  await click('#s25Undo');
  await p.evaluate(()=>{S25D.S.locked[0]=false;S25D.zRev++});
  console.log('10d. Z snap-all on enable & step change passed');

  // 10e. Multi-surface editing (bar, duplicate, append series CSV, manage, cross-surface linkage, export)
  assert.equal(await p.locator('#s25SurfList button').count(),1);
  assert.ok(await p.locator('[data-s25out="allxyz"]').isHidden(),'multi export hidden for 1 surface');
  // Duplicate via manager
  await click('#s25ManageSurf');await click('#s25DupSurf');await p.waitForTimeout(80);
  assert.equal(await p.locator('#s25SurfList button').count(),2,'duplicated to 2 surfaces');
  assert.equal(await p.evaluate(()=>S25D.book.active),1,'switches to duplicated surface');
  assert.notEqual(await p.evaluate(()=>S25D.book.surfaces[0].color),await p.evaluate(()=>S25D.book.surfaces[1].color),'distinct colors');
  // Shift surface 2 up by +22 so both surfaces are clearly separated in 3D & slice screenshot
  await click('[data-s25mode="all"]');
  const s2Ck=await p.evaluate(()=>S25D.S.z[8*17+8]);
  await p.fill('#s25InZ',String(s2Ck+22));await p.press('#s25InZ','Enter');await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>S25D.geom['3d'].visCount),2,'3D renders 2 visible surfaces');
  await p.screenshot({path:__dirname+'/s25d-multi.png'});
  // Anti-stacking: quick eye toggle, 叠合 / 错层 / 仅当前, 间距 slider, O shortcut & custom viewOffset
  const realZ0=await p.evaluate(()=>S25D.book.surfaces.map(v=>v.z.slice()));
  assert.ok(await p.isVisible('#s25ViewGrp'),'stack mode toggle visible for 2 surfaces');
  assert.ok(await p.isHidden('#s25SpreadWrap'),'spread slider hidden in stack mode');
  assert.ok(await p.isHidden('#s25ViewPill'));
  assert.deepEqual(await p.evaluate(()=>S25D.geom['3d'].offsets),[0,0],'stack mode has 0 offsets');
  // Eye icon hides non-active surface 0 with 1 click & is undoable
  await click('#s25SurfList [data-surf-vis="0"]');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces[0].visible),false,'eye icon hides surface 0');
  assert.equal(await p.evaluate(()=>S25D.geom['3d'].visCount),1);
  await click('#s25SurfList [data-surf-vis="0"]');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces[0].visible),true,'eye icon restores surface 0');
  // Switch to 错层 (spread): active surface (index 1) stays at 0, surface 0 shifts down by -gap; real Z untouched!
  await click('#s25StackMode [data-smode="spread"]');await p.waitForTimeout(80);
  assert.ok(await p.isVisible('#s25SpreadWrap'));
  assert.ok(await p.isVisible('#s25ViewPill'));
  const offSpr=await p.evaluate(()=>({offs:S25D.geom['3d'].offsets,zLo:S25D.geom['3d'].zLo,zHi:S25D.geom['3d'].zHi}));
  assert.equal(offSpr.offs[1],0,'active surface anchored at offset 0');
  assert.ok(offSpr.offs[0]<-10,'surface 0 shifted below active in spread mode: '+JSON.stringify(offSpr));
  // Adjust 间距 slider to 80%
  await p.locator('#s25SpreadPct').fill('80');await p.locator('#s25SpreadPct').blur();await p.waitForTimeout(80);
  const off80=await p.evaluate(()=>S25D.geom['3d'].offsets);
  assert.ok(off80[0]<offSpr.offs[0]*1.5,'larger spreadPct widens offset: '+JSON.stringify(off80));
  assert.deepEqual(await p.evaluate(()=>S25D.book.surfaces.map(v=>v.z)),realZ0,'spread does not mutate real Z');
  await p.screenshot({path:__dirname+'/s25d-spread.png'});
  // Switch active to surface 0: surface 0 becomes 0, surface 1 becomes +gap (same relative order)
  await click('#s25SurfList [data-surf="0"]');await p.waitForTimeout(60);
  const offSw=await p.evaluate(()=>S25D.geom['3d'].offsets);
  assert.equal(offSw[0],0);assert.ok(Math.abs(offSw[1]-Math.abs(off80[0]))<1e-6,'switching active preserves relative separation');
  // Solo mode (仅当前) hides other surfaces in view without mutating sf.visible
  await click('#s25StackMode [data-smode="solo"]');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.geom['3d'].visCount),1,'solo shows only active');
  assert.equal(await p.evaluate(()=>S25D.book.surfaces[1].visible),true,'solo preserves sf.visible=true');
  // O shortcut toggles back to spread, O again toggles back to stack (0 offsets)
  await p.keyboard.press('o');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.stackMode),'spread','O switches solo -> spread');
  await p.keyboard.press('o');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.stackMode),'stack','O toggles spread -> stack');
  assert.deepEqual(await p.evaluate(()=>S25D.geom['3d'].offsets),[0,0],'stack resets offsets to 0');
  // Custom per-surface viewOffset in manager -> auto switches to spread, omitted from export JSON, stack ignores it
  await click('#s25ManageSurf');
  await p.fill('.manageRow[data-row="1"] .s25OffIn','55');
  await click('#ok');await p.waitForTimeout(80);
  assert.equal(await p.evaluate(()=>S25D.stackMode),'spread','setting custom offset switches to spread');
  assert.deepEqual(await p.evaluate(()=>S25D.geom['3d'].offsets),[0,55],'custom offset +55 applied');
  const expNoOff=await p.evaluate(()=>JSON.parse(S25D.toBookJSON(S25D.book,false)));
  assert.ok(!('viewMode' in expNoOff)&&expNoOff.data.surfaces.every(v=>!('viewOffset' in v)),'export JSON omits viewMode/viewOffset');
  // 1-click pill returns to stack
  await click('#s25ViewPill');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.stackMode),'stack');
  assert.deepEqual(await p.evaluate(()=>S25D.geom['3d'].offsets),[0,0]);
  // Renaming in manager without touching offset stays in stack mode
  await click('#s25ManageSurf');await p.fill('.manageRow[data-row="1"] .lineTitle','示例副本2');await click('#ok');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.stackMode),'stack','renaming without editing offset stays in stack');
  await p.locator('#s25SpreadPct').evaluate(el=>{S25D.spreadPct=40;S25D.book.surfaces[1].viewOffset=null;S25D.renderAll()});
  assert.deepEqual(await p.evaluate(()=>S25D.book.surfaces.map(v=>v.z)),realZ0,'all view controls kept real Z untouched');
  // Cross-surface linkage: enable surface 1 (index 0) -> drives surface 2 (index 1) at -50%
  await click('#s25SurfList [data-surf="0"]');await p.waitForTimeout(60);
  await click('[data-s25mode="single"]');
  await click('#s25CrossSurf');
  await click('.follower[data-follower="1"] input[type="checkbox"]');
  await p.fill('.follower[data-follower="1"] input[type="number"]','-50');
  await click('#ok');await p.waitForTimeout(60);
  assert.match(await p.locator('#s25CrossLabel').innerText(),/联动 1 张/);
  const beforeCross=await p.evaluate(()=>[S25D.book.surfaces[0].z[8*17+8],S25D.book.surfaces[1].z[8*17+8]]);
  // Edit surface 0 at (8,8) by +10 -> surface 1 should drop by -5
  await p.fill('#s25InZ',String(beforeCross[0]+10));await p.press('#s25InZ','Enter');await p.waitForTimeout(60);
  const afterCross=await p.evaluate(()=>[S25D.book.surfaces[0].z[8*17+8],S25D.book.surfaces[1].z[8*17+8]]);
  assert.ok(Math.abs((afterCross[0]-beforeCross[0])-10)<1e-6);
  assert.ok(Math.abs((afterCross[1]-beforeCross[1])+5)<1e-6,'cross-surface -50% propagation exact');
  await click('#s25Undo');await p.waitForTimeout(60);
  const undoneCross=await p.evaluate(()=>[S25D.book.surfaces[0].z[8*17+8],S25D.book.surfaces[1].z[8*17+8]]);
  assert.deepEqual(undoneCross,beforeCross,'undo reverts both source and follower');
  // Interp & index cross-surface unit check
  const crossModes=await p.evaluate(()=>{
   const a=S25D.makeSurface([0,10],[0,10],[0,0,0,0],'A');
   const b=S25D.makeSurface([5,15],[5,15],[1,1,1,1],'B');
   const bk0={active:0,surfaces:[a,b]};
   const bk1=structuredClone(bk0);
   bk1.surfaces[0].cross={on:true,match:'interp',targets:[{i:1,pct:100}]};
   bk1.surfaces[0].z=[0,10,0,10]; // at (5,5) bilinear = 5; at (15,15) outside -> 0
   S25D.propagate25(bk0,bk1,false);
   const interpRes=bk1.surfaces[1].z.slice();
   const bk2=structuredClone(bk0);
   bk2.surfaces[0].cross={on:true,match:'index',targets:[{i:1,pct:50}]};
   bk2.surfaces[0].z=[10,0,0,0];
   S25D.propagate25(bk0,bk2,false);
   return {interpRes,indexRes:bk2.surfaces[1].z.slice()};
  });
  assert.deepEqual(crossModes.interpRes,[6,1,1,1],'bilinear interp propagation works');
  assert.deepEqual(crossModes.indexRes,[6,1,1,1],'index propagation works');
  // Append multi-surface series,x,y,z CSV
  await click('#s25AddSurf');
  await p.fill('#s25Paste','series,x,y,z\n面A,0,0,1\n面A,1,0,2\n面A,0,1,3\n面A,1,1,4\n面B,0,0,10\n面B,1,0,20\n面B,0,1,30\n面B,1,1,40');
  await click('#ok');await p.waitForTimeout(80);
  assert.equal(await p.locator('#s25SurfList button').count(),4,'appended 2 surfaces from series CSV -> 4 total');
  // Rename, hide & delete via manager + undo
  await click('#s25ManageSurf');
  await p.fill('.manageRow[data-row="2"] .lineTitle','面A改');
  await click('.manageRow[data-row="1"] .visible'); // hide surface 1
  await click('.manageRow[data-row="3"] .dropLine'); // mark surface 3 removed
  await click('#ok');await p.waitForTimeout(80);
  const mg=await p.evaluate(()=>({len:S25D.book.surfaces.length,vis1:S25D.book.surfaces[1].visible,names:S25D.book.surfaces.map(v=>v.name)}));
  assert.equal(mg.len,3,'removed 1 surface');
  assert.equal(mg.vis1,false,'hid surface 1');
  assert.ok(mg.names.includes('面A改'),'renamed surface 2');
  // Multi-surface exports: allxyz CSV, split ZIP, LineWorkbench25D2 JSON roundtrip
  const dlM=async k=>{await click('#s25Export');const w=p.waitForEvent('download');await click('[data-s25out="'+k+'"]');return fs.readFileSync(await (await w).path())};
  assert.ok((await dlM('allxyz')).toString().startsWith('series,x,y,z\r\n'));
  const zipBuf=await dlM('split');
  assert.equal(zipBuf.readUInt32BE(0),0x504b0304,'split export is valid ZIP');
  const mj=JSON.parse((await dlM('json')).toString());
  assert.equal(mj.format,'LineWorkbench25D2','multi-surface JSON uses LineWorkbench25D2');
  assert.equal(await p.evaluate(j=>S25D.restoreBook25D(j).surfaces.length,mj),3,'LineWorkbench25D2 roundtrips');
  await click('#s25Undo');await p.waitForTimeout(60);
  assert.equal(await p.locator('#s25SurfList button').count(),4,'undo restores removed surface');
  console.log('10e. Multi-surface editing, cross linkage & exports passed');

  // 10f. High-density 256x256 (65536 pts/surface) multi-surface limits, COW, undo, storage & perf
  const hd=await p.evaluate(()=>{
   const ms=fn=>{const a=performance.now();const r=fn();return {ms:performance.now()-a,r}};
   const s0=S25D.demoSurface(256,256,0,255,0,255,false);
   if(s0.z.length!==65536)throw Error('bad 256x256 size');
   // Fast CSV parse for 65536 rows
   const csv=S25D.toXYZ(s0);
   const parsed=ms(()=>S25D.parseSurfaces(csv,'hd'));
   if(parsed.r.surfaces[0].z.length!==65536)throw Error('bad parsed 65k');
   // Compact local JSON omits unchanged orig & all-false locked
   const locObj=JSON.parse(S25D.toBookJSON({active:0,surfaces:[s0]},true));
   const expObj=JSON.parse(S25D.toBookJSON({active:0,surfaces:[s0]},false));
   if('orig' in locObj.data||'locked' in locObj.data)throw Error('local JSON should omit unchanged orig/locked');
   if(!Array.isArray(expObj.data.orig)||!Array.isArray(expObj.data.locked))throw Error('export JSON should keep orig/locked');
   // 12 x 65536 = 786,432 accepted; 13 rejected
   const mkN=n=>Array.from({length:n},(_,i)=>{
    const sf=S25D.cloneSurfMeta(s0);
    sf.name='面'+(i+1);sf.color=S25D.pal()[i%12];
    sf.x=s0.x;sf.y=s0.y;sf.z=s0.z;sf.orig=s0.z;sf.locked=s0.locked;
    return sf;
   });
   const s12=mkN(12);
   S25D.capacity25(s12);
   let rej13=false;try{S25D.capacity25(mkN(13))}catch{rej13=true}
   if(!rej13)throw Error('13 surfaces should be rejected');
   const b12={active:0,surfaces:s12};
   const snap12=ms(()=>S25D.snapBook25(b12));
   // Verify structural sharing: snapBook25 shares array refs
   if(snap12.r.surfaces[0].z!==s0.z||snap12.r.surfaces[5].orig!==s0.z)throw Error('snapBook25 did not share arrays');
   // Mount 4 x 65536 = 262,144 and render cold + warm + orbit + propagate
   const b4={active:0,surfaces:mkN(4)};
   b4.surfaces[0].mode='all';
   b4.surfaces[0].cross={on:true,match:'exact',targets:[{i:1,pct:100},{i:2,pct:-50}]};
   S25D.book=b4;S25D.S=b4.surfaces[0];S25D.zRev++;
   const rCold=ms(()=>S25D.renderAll());
   const rWarm=ms(()=>S25D.renderAll());
   S25D.drag={kind:'orbit'};
   const rOrbit=ms(()=>S25D.renderAll());
   S25D.drag=null;
   // Propagate across 4x65k (exact same-grid fast path)
   const bb=S25D.snapBook25(b4);
   const nextZ=b4.surfaces[0].z.map(v=>S25D.fastRound(v+5));
   b4.surfaces[0].z=nextZ;
   const prop=ms(()=>S25D.propagate25(bb,b4,false));
   if(Math.abs(b4.surfaces[1].z[0]-(s0.z[0]+5))>1e-8)throw Error('hd prop +100% failed');
   if(Math.abs(b4.surfaces[2].z[0]-(s0.z[0]-2.5))>1e-8)throw Error('hd prop -50% failed');
   if(b4.surfaces[3].z!==bb.surfaces[3].z)throw Error('unlinked surface should keep shared array ref');
   if(b4.surfaces[1].orig!==s0.z)throw Error('orig should remain shared ref');
   // Snap all 65536 points
   const st=S25D.cloneSurfMeta(s0);st.z=s0.z.slice();st.snap={on:true,step:0.5};
   const snapAll=ms(()=>S25D.snapAllZ(st));
   if(!st.z.every(v=>Math.abs(v*2-Math.round(v*2))<1e-9))throw Error('hd snapAll failed');
   // All 6 smooth modes on 65536 points (scope=all)
   const smMs={};
   st.mode='all';st.smooth.scope='all';st.smooth.power=60;
   const wAll=S25D.computeWeights(st);
   for(const m of Object.keys(S25D.SMOOTH_MODES)){
    st.smooth.method=m;
    smMs[m]=Number(ms(()=>S25D.smoothZ(st.z,st,wAll)).ms.toFixed(1));
   }
   // LineWorkbench25D2 JSON & allXYZ on 2x65k
   const s0b=S25D.cloneSurfMeta(b4.surfaces[0]);s0b.cross={on:true,match:'exact',targets:[{i:1,pct:100}]};
   const b2={active:0,surfaces:[s0b,b4.surfaces[1]]};
   const j2=S25D.toBookJSON(b2,false);
   const r2=S25D.restoreBook25D(JSON.parse(j2));
   if(r2.surfaces.length!==2||r2.surfaces[0].z.length!==65536)throw Error('hd json roundtrip failed');
   return {
    parseMs:+parsed.ms.toFixed(1),snap12Ms:+snap12.ms.toFixed(2),
    rColdMs:+rCold.ms.toFixed(1),rWarmMs:+rWarm.ms.toFixed(1),rOrbitMs:+rOrbit.ms.toFixed(1),
    propMs:+prop.ms.toFixed(1),snapAllMs:+snapAll.ms.toFixed(1),smMs,
    locMB:+(JSON.stringify(locObj).length/1048576).toFixed(2),
    expMB:+(JSON.stringify(expObj).length/1048576).toFixed(2)
   };
  });
  console.log('10f. 65536-pt multi-surface perf:',JSON.stringify(hd));
  assert.ok(hd.snap12Ms<25,'snapBook25 on 12x65k fast: '+hd.snap12Ms);
  assert.ok(hd.rOrbitMs<60,'orbit on 4x65k fast: '+hd.rOrbitMs);
  assert.ok(hd.propMs<120,'propagate on 4x65k fast: '+hd.propMs);
  assert.ok(hd.snapAllMs<120,'snapAllZ on 65k fast: '+hd.snapAllMs);
  // Trigger save25 via UI action on 4x65k (>260k cells) -> graceful pause without crash
  await click('#s25AddSurf');await click('#s25ImpDup');await p.waitForTimeout(80); // now 5x65k = 327,680
  assert.match(await p.locator('#s25Save').innerText(),/导出 JSON/,'5x65k pauses localStorage autosave with prompt');
  assert.equal(await p.evaluate(()=>S25D.book.surfaces.length),5);
  await click('#s25Undo');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces.length),4,'undo works cleanly on 65k multi-surface');
  console.log('10f. 65536-pt x 12 multi-surface limits, COW, undo & storage guard passed');

  // 10g. Whole-surface wheel deformation (1..6 order) & plane fitting/tilt modal
  const polyChk=await p.evaluate(()=>{
   const ms=fn=>{const a=performance.now();const r=fn();return {ms:performance.now()-a,r}};
   // Exactness check: construct a known degree-4 polynomial on 15x15 non-uniform descending X grid + 1 locked outlier
   const xs=Array.from({length:15},(_,i)=>20-i*i*.08),ys=Array.from({length:15},(_,j)=>j*1.5);
   const z=[];
   for(let j=0;j<15;j++)for(let i=0;i<15;i++){
    const u=(xs[i]-10)/10,v=(ys[j]-10.5)/10.5;
    z.push(5+3*u-2*v+1.5*u*u-u*v+0.8*v*v*v-0.4*u*u*u*u+0.2*u*u*v*v);
   }
   const s=S25D.makeSurface(xs,ys,z,'p');
   const lk=s.locked.slice();lk[0]=true;s.locked=lk;
   const zOut=s.z.slice();zOut[0]=9999;s.z=zOut; // locked outlier ignored by fit
   const f1=S25D.polyFit25(s,1),f4=S25D.polyFit25(s,4),f6=S25D.polyFit25(s,6);
   const det4=S25D.applyPolyFitOp25(s,f4,'detrend',100,false);
   let maxRes4=0;for(let k=1;k<det4.length;k++)maxRes4=Math.max(maxRes4,Math.abs(det4[k]));
   // 2x2 grid with order 6 must not NaN
   const s2=S25D.makeSurface([0,1],[0,1],[1,2,3,4],'tiny');
   const fTiny=S25D.polyFit25(s2,6);
   if(!Array.from(fTiny.fit).every(Number.isFinite))throw Error('2x2 order 6 produced NaN');
   // Performance on 256x256 = 65536 at order 6
   const hd=S25D.demoSurface(256,256);
   const hdFit6=ms(()=>S25D.polyFit25(hd,6));
   const hdBas6=ms(()=>S25D.polyBasisGrid25(hd,6,'radial'));
   // Tilt check
   const flat=S25D.makeSurface([0,10],[0,10],[0,0,0,0],'f');
   const tilted=S25D.applyTilt25(flat,5,20,10,'center'); // center u0=0,v0=0 => corners: 5-10-5=-10, 5+10-5=10, 5-10+5=0, 5+10+5=20
   // Level check
   const lvl=S25D.applyLevel25(S25D.makeSurface([0,1],[0,1],[2,4,6,8],'l'),'mean');
   return {r2_1:f1.r2,r2_4:f4.r2,r2_6:f6.r2,maxRes4,outPreserved:det4[0],hdFit6Ms:+hdFit6.ms.toFixed(1),hdBas6Ms:+hdBas6.ms.toFixed(1),tilted,lvl};
  });
  console.log('10g. polyFit25 exactness & 65k perf:',JSON.stringify(polyChk));
  assert.ok(polyChk.r2_4>0.9999999,'degree-4 fit exact ignoring locked outlier: '+polyChk.r2_4);
  assert.ok(polyChk.maxRes4<1e-6,'degree-4 detrend wipes degree-4 poly: '+polyChk.maxRes4);
  assert.equal(polyChk.outPreserved,9999,'locked outlier untouched by detrend');
  assert.ok(polyChk.r2_1<0.99,'degree-1 has lower R2');
  assert.deepEqual(polyChk.tilted,[-10,10,0,20],'tilt plane exact');
  assert.deepEqual(polyChk.lvl,[-3,-1,1,3],'level mean exact');
  assert.ok(polyChk.hdFit6Ms<120,'65k order-6 fit fast: '+polyChk.hdFit6Ms);

  // Switch back to clean 17x17 demo surface for UI wheel & plane-modal tests + screenshots
  await p.evaluate(()=>{
   const d=S25D.demoSurface(17,17);S25D.book={active:0,surfaces:[d]};S25D.S=d;S25D.zRev++;S25D.stackMode='stack';S25D.undo=[];S25D.redo=[];S25D.renderAll();
  });
  await click('[data-s25tool="wheel"]');await p.waitForTimeout(80);
  assert.ok(await p.isVisible('#s25WheelBar'),'wheel bar visible');
  assert.equal(await p.locator('#s25WhOrder button').count(),6,'1..6 order buttons');
  await click('#s25WhOrder [data-word="4"]');
  await p.selectOption('#s25WhShape','radial');
  await p.fill('#s25WhStep','10');await p.press('#s25WhStep','Enter');await p.locator('#s25WhStep').blur();
  const zPreW=await p.evaluate(()=>S25D.S.z.slice()),camPreW=await p.evaluate(()=>S25D.cam.zoom);
  const bXZ=await p.locator('#cvXZ').boundingBox();
  // Scroll wheel UP twice over XZ pane -> +20 * radial4; Esc aborts active burst
  await p.mouse.move(bXZ.x+bXZ.width*.5,bXZ.y+bXZ.height*.5);
  await p.mouse.wheel(0,-120);await p.mouse.wheel(0,-120);await p.waitForTimeout(40);
  assert.notDeepEqual(await p.evaluate(()=>S25D.S.z),zPreW,'wheel deformed whole surface');
  assert.match(await p.locator('#s25WhAcc').innerText(),/4阶/);
  await p.keyboard.press('Escape');await p.waitForTimeout(40);
  assert.deepEqual(await p.evaluate(()=>S25D.S.z),zPreW,'Esc aborts active wheel burst');
  // Now scroll twice, take screenshot, and wait >450ms for single-step undo flush
  await p.mouse.wheel(0,-120);await p.mouse.wheel(0,-120);await p.waitForTimeout(60);
  await p.screenshot({path:__dirname+'/s25d-wheel.png'});
  await p.waitForTimeout(550);
  assert.equal(await p.evaluate(()=>S25D.undo.length),1,'burst collapsed into 1 undo step');
  await click('#s25Undo');await p.waitForTimeout(60);
  assert.deepEqual(await p.evaluate(()=>S25D.S.z),zPreW,'single undo reverts entire wheel burst');
  // Ctrl+wheel over 3D still zooms 3D camera without deforming surface
  const b3d=await p.locator('#cv3d').boundingBox();
  await p.mouse.move(b3d.x+b3d.width*.5,b3d.y+b3d.height*.5);
  await p.keyboard.down('Control');await p.mouse.wheel(0,-120);await p.keyboard.up('Control');await p.waitForTimeout(60);
  assert.ok((await p.evaluate(()=>S25D.cam.zoom))>camPreW,'Ctrl+wheel still zooms 3D in wheel tool');
  assert.deepEqual(await p.evaluate(()=>S25D.S.z),zPreW,'Ctrl+wheel did not deform surface');
  await p.keyboard.press('f');
  await click('[data-s25tool="edit"]');
  // Open 整面拟合 modal, test 3-order fit output as new surface & undo
  await p.keyboard.press('p');await p.waitForTimeout(80);
  assert.ok(await p.isVisible('#dialog'));
  await p.selectOption('#pOp','fit');
  await click('#pOrdSeg [data-pord="3"]');await p.waitForTimeout(60);
  assert.equal(await p.locator('#s25FitSvg polyline').count(),3,'fit modal shows raw/fit/result polylines');
  await click('#pAsNew');
  await p.locator('#dialog').screenshot({path:__dirname+'/s25d-plane-modal.png'});
  await click('#ok');await p.waitForTimeout(80);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces.length),2,'fit as new surface appended');
  await click('#s25Undo');await p.waitForTimeout(60);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces.length),1,'undo removes generated fit surface');
  console.log('10g. Whole-surface wheel deformation (1..6) & plane fitting modal passed');

  // 11. AI guide download (both entry points) + Import/Export + validation
  for(const [open,btn] of [['#s25Load','#s25GuideBtn'],['#s25Export','[data-s25out="guide"]']]){
   await click(open);
   if(open==='#s25Load')await p.screenshot({path:__dirname+'/s25d-import.png'});
   const [file]=await Promise.all([p.waitForEvent('download'),click(btn)]);
   assert.equal(file.suggestedFilename(),'折线图2.5D坐标输出规范.txt');
   assert.deepEqual(fs.readFileSync(await file.path()),guide25,'2.5D guide byte-for-byte');
   if(open==='#s25Load')await click('#cancel');
  }
  await click('#s25Load');
  // Incomplete grid rejected
  await p.fill('#s25Paste','x,y,z\n0,0,1\n1,0,2\n0,1,3');await click('#ok');
  assert.match(await p.locator('#error').innerText(),/缺少/);
  // Duplicate (x,y) rejected
  await p.fill('#s25Paste','x,y,z\n0,0,1\n0,0,9\n1,0,2\n0,1,3\n1,1,4');await click('#ok');
  assert.match(await p.locator('#error').innerText(),/重复/);
  // 2x2 matrix accepted
  await p.fill('#s25Paste','y\\x,0,10\n5,1.5,2.5\n15,3.5,4.5');await click('#ok');
  let sm=await getS();assert.deepEqual(sm.x,[0,10]);assert.deepEqual(sm.y,[5,15]);assert.deepEqual(sm.z,[1.5,2.5,3.5,4.5]);
  // Shuffled XYZ + descending X preserved when monotonic
  await click('#s25Load');
  await p.fill('#s25Paste','x,y,z\n2,10,1\n1,10,2\n0,10,3\n2,20,4\n1,20,5\n0,20,6');await click('#ok');
  await p.waitForTimeout(100);
  sm=await getS();assert.deepEqual(sm.x,[2,1,0]);assert.deepEqual(sm.y,[10,20]);assert.deepEqual(sm.z,[1,2,3,4,5,6]);
  const rectSq=await p.evaluate(()=>{const g=S25D.geom.xy;return [(g.R-g.L)/3,(g.B-g.T)/2]});
  assert.ok(Math.abs(rectSq[0]-rectSq[1])<1e-6,'3x2 rectangular grid still has square XY pixels');
  // Exports
  const dl=async k=>{await click('#s25Export');const w=p.waitForEvent('download');await click('[data-s25out="'+k+'"]');return fs.readFileSync(await (await w).path())};
  assert.ok((await dl('xyz')).toString().startsWith('x,y,z\r\n2,10,1'));
  assert.ok((await dl('matrix')).toString().includes('y\\x,2,1,0'));
  assert.equal((await dl('png')).readUInt32BE(0),0x89504e47);
  const j=JSON.parse((await dl('json')).toString());
  assert.equal(j.format,'LineWorkbench25D1');
  assert.ok(!('zLock' in j),'exported JSON does not include zLock');
  assert.ok(await p.evaluate(j=>!!S25D.restore25D(j),j));
  console.log('11. AI guide, import validation, matrix & exports passed');

  // 12. Reload stays in 2.5D & persists data + zLock; exported JSON still omits zLock; switch back to 2D untouched
  await p.evaluate(()=>{S25D.zView=[1.5,5.5];S25D.renderAll()});
  await click('#s25LockZ');await p.waitForTimeout(450);
  const jLocked=JSON.parse((await dl('json')).toString());
  assert.ok(!('zLock' in jLocked),'exported JSON omits zLock even when locked');
  await p.reload();await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>document.body.dataset.app),'25d');
  assert.deepEqual((await getS()).z,[1,2,3,4,5,6]);
  assert.deepEqual(await p.evaluate(()=>S25D.zLock),[1.5,5.5],'zLock persisted across reload');
  await click('#s25LockZ');await p.waitForTimeout(60);
  // Also verify multi-surface & viewMode persist across reload & mobile screenshot
  await click('#s25ManageSurf');await click('#s25DupSurf');
  await click('#s25StackMode [data-smode="spread"]');await p.locator('#s25SpreadPct').fill('65');await p.locator('#s25SpreadPct').dispatchEvent('change');
  await p.waitForTimeout(420);
  await p.reload();await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>S25D.book.surfaces.length),2,'multi-surface book persists across reload');
  assert.deepEqual(await p.evaluate(()=>[S25D.stackMode,S25D.spreadPct]),['spread',65],'viewMode persists across reload');
  await click('#brandBtn');await click('#brandMenu [data-app="2d"]');
  await p.waitForTimeout(120);
  assert.deepEqual(await get2D(),base2D,'2D workspace completely untouched');
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(120);
  await p.screenshot({path:__dirname+'/s25d-2d-390.png'});

  // 13. Mobile 2.5D layout & overflow checks across viewports
  await click('#brandBtn');await click('#brandMenu [data-app="25d"]');
  await p.waitForTimeout(180);
  assert.equal(await p.evaluate(()=>S25D.layout),'3d','mobile auto-switches off quad');
  await p.screenshot({path:__dirname+'/s25d-390.png',fullPage:true});
  for(const [w,h] of [[1440,900],[1280,720],[1024,768],[390,844],[360,800]]){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);
   const ok=await p.evaluate(()=>({bw:document.body.scrollWidth,iw:innerWidth}));
   assert.ok(ok.bw<=ok.iw+1,'2.5D overflow '+w+' '+JSON.stringify(ok));
  }
  assert.deepEqual(errors,[]);
  console.log('ALL 2.5D TESTS PASSED');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
