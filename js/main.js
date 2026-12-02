/* 509 —— 走进去，住下来。 */
(function(){
  const W=window.WORLD, IX=W.IX, SFX=window.SFX;
  const app=document.getElementById('app');
  const startEl=document.getElementById('start');
  const fadeEl=document.getElementById('fade');
  const resumeEl=document.getElementById('resume');
  const hintEl=document.getElementById('hint');
  const dotEl=document.getElementById('dot');
  const loadingEl=document.getElementById('loading');
  const actionsEl=document.getElementById('actions');
  const helpEl=document.getElementById('help');

  let renderer, scene, camera, clock;
  let started=false, built=false, lastAct=0;
  let walkPhase=0, eyeBob=0, stepDist=0;
  let currentActions=[], actionsSig='';
  let actionsReady=false;
  const keys={};
  const vel=new THREE.Vector3();
  const P={pos:new THREE.Vector3(0.10,0,5.00),eye:1.62,mode:'walk',locked:false,yaw:0,pitch:0,jumpY:0,jumpVy:0,jumpGround:true};
  W.P=P;

  let gameTime=16.4, rain=false, rainState=false, timeAcc=0, birdT=18;
  let hoverId=null;
  let raycaster, centerNDC;

  /* ---------- 提示 ---------- */
  let hintTimer=null;
  window.HINT={
    show(text,ms){
      hintEl.textContent=text; hintEl.classList.add('on');
      clearTimeout(hintTimer);
      hintTimer=setTimeout(()=>hintEl.classList.remove('on'), ms||2000);
    },
    hide(){ hintEl.classList.remove('on'); }
  };

  /* ---------- 高亮光点 ---------- */
  let glow=null;
  function makeGlow(){
    const c=document.createElement('canvas'); c.width=64;c.height=64;
    const x=c.getContext('2d');
    const g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,244,214,.95)');
    g.addColorStop(.25,'rgba(255,238,196,.5)');
    g.addColorStop(1,'rgba(255,230,180,0)');
    x.fillStyle=g; x.fillRect(0,0,64,64);
    const t=new THREE.CanvasTexture(c);
    const m=new THREE.SpriteMaterial({map:t,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    glow=new THREE.Sprite(m); glow.scale.set(0.16,0.16,1); scene.add(glow);
  }

  /* ---------- 初始化 ---------- */
  function build(){
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
      renderer.setSize(window.innerWidth,window.innerHeight);
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.06;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      app.appendChild(renderer.domElement);

      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(74,window.innerWidth/window.innerHeight,0.04,180);
      camera.rotation.order='YXZ';
      scene.add(camera);
      W.scene=scene;

      raycaster=new THREE.Raycaster();
      centerNDC=new THREE.Vector2(0,0);

      W.build(scene,renderer);
      W.setTime(gameTime,false);
      W.timeHours=gameTime;
      IX.init(camera,P);
      makeGlow();
      built=true;
      loadingEl.classList.add('out');
      clock=new THREE.Clock();
      window.addEventListener('resize',onResize);
      requestAnimationFrame(loop);
    }catch(e){
      console.error(e);
      loadingEl.textContent='场景没有起来：'+e.message;
      loadingEl.style.color='#d09a88';
    }
  }

  function onResize(){
    if(!renderer) return;
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
  }

  /* ---------- 开始 ---------- */
  function start(){
    if(started) return;
    started=true;
    try{ SFX.init(); SFX.setMaster(0.9); }catch(e){}
    try{
      SFX.ambienceLevel(true,false,false);
      if(rain) SFX.rain(true,0.9);
    }catch(e){}
    startEl.classList.add('out');
    fadeEl.style.opacity='0';
    setTimeout(()=>{ startEl.style.display='none'; },1600);
    requestLock();
    setTimeout(()=>HINT.show('WASD 走 · 空格跳 · 鼠标看 · F 交互 · H 按键说明',5600),1200);
    setTimeout(()=>dotEl.classList.remove('hidden'),700);
    setTimeout(()=>{ actionsReady=true; renderActions(); if(actionsEl) actionsEl.classList.add('on'); },1750);
  }
  function requestLock(){
    const el=renderer.domElement;
    if(el.requestPointerLock) el.requestPointerLock();
  }
  startEl.addEventListener('click',start);

  document.addEventListener('pointerlockchange',()=>{
    if(!renderer) return;
    const locked=document.pointerLockElement===renderer.domElement;
    if(locked){ resumeEl.classList.remove('on'); }
    else if(started){ resumeEl.classList.add('on'); }
    if(!locked) dotEl.classList.add('hidden');
    else dotEl.classList.remove('hidden');
  });
  resumeEl.addEventListener('click',(e)=>{
    e.stopPropagation();
    requestLock();
    resumeEl.classList.remove('on');
  });

  /* ---------- 输入 ---------- */
  window.addEventListener('mousemove',(e)=>{
    if(!started) return;
    if(document.pointerLockElement!==renderer.domElement) return;
    P.yaw -= (e.movementX||0)*0.0021;
    P.pitch -= (e.movementY||0)*0.0021;
    const lim=P.mode==='lie'?[-0.12,1.52]:[-1.32,1.32];
    P.pitch=Math.max(lim[0],Math.min(lim[1],P.pitch));
  });
  window.addEventListener('keydown',(e)=>{
    keys[e.code]=true;
    if(!started) return;
    if(e.code==='Space'){
      e.preventDefault();
      jump();
      return;
    }
    if(e.code==='KeyH'){
      e.preventDefault();
      toggleHelp();
      return;
    }
    const kmap={
      KeyF:'F',KeyG:'G',KeyZ:'Z',KeyX:'X',KeyC:'C',KeyB:'B',
      Digit1:'1',Digit2:'2',Digit3:'3',Digit4:'4',Digit5:'5',
      Numpad1:'1',Numpad2:'2',Numpad3:'3',Numpad4:'4',Numpad5:'5'
    };
    if(kmap[e.code]){
      e.preventDefault();
      runAction(kmap[e.code]);
      return;
    }
    if(e.code==='Escape'){
      if(helpEl&&helpEl.classList.contains('on')){ helpEl.classList.remove('on'); return; }
      if(P.mode!=='walk'){ IX.escape(); }
    }
  });
  window.addEventListener('keyup',(e)=>{ keys[e.code]=false; });
  window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });

  document.addEventListener('mousedown',(e)=>{
    if(!started) return;
    if(e.button!==0) return;
    if(document.pointerLockElement!==renderer.domElement){
      if(!resumeEl.classList.contains('on')) resumeEl.classList.add('on');
      return;
    }
    runAction('F');
  });

  /* ---------- 交互判定 ---------- */
  function visibleChain(o){
    let p=o;
    while(p){ if(p.visible===false) return false; p=p.parent; }
    return true;
  }
  function findTarget(){
    if(!built||!scene) return null;
    raycaster.setFromCamera(centerNDC,camera);
    const hits=raycaster.intersectObjects(W.pickables,false);
    for(const h of hits){
      if(h.distance>2.5) break;
      if(!visibleChain(h.object)) continue;
      const id=h.object.userData.pick;
      if(!id) continue;
      return {id,point:h.point,distance:h.distance};
    }
    if(!P.locked){
      const f=new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
      let best=null,bd=1.4;
      for(const id in W.anchors){
        const a=W.anchors[id];
        const obj=W.items[id];
        if(obj&&!visibleChain(obj)) continue;
        const dx=a.x-P.pos.x, dz=a.z-P.pos.z;
        const d=Math.hypot(dx,dz);
        if(d>1.4||d<0.05) continue;
        const dot=(dx*f.x+dz*f.z)/(d||1);
        if(dot<0.45) continue;
        if(d<bd){ bd=d; best={id,point:a.clone(),distance:d}; }
      }
      if(best) return best;
    }
    return null;
  }

  function runAction(key){
    const now=performance.now();
    if(now-lastAct<90) return;
    lastAct=now;
    if(!built||!started) return;
    const a=(currentActions||[]).find(x=>x.key===key);
    if(a){ a.fn(); setTimeout(renderActions,0); return; }
    if(key==='X'){ IX.wake(); return; }
    if(key==='C' && IX.state && IX.state.mode==='sit'){ IX.escape(); return; }
    if(key==='F'){ HINT.show('走近一点，对准物件再按 F',1400); return; }
    if(key==='Z'){ HINT.show('走到床边的梯子按 G 上铺，或对准下铺按 Z',1800); return; }
    if(key==='B'){ HINT.show('躺下后才能按 B 盖被子',1400); return; }
  }

  function renderActions(){
    if(!built||!started||!actionsReady){ if(actionsEl) actionsEl.classList.remove('on'); return; }
    let list=IX.actions?IX.actions(hoverId):[];
    if(!list) list=[];
    const wakeOnly=!!(IX.state&&(IX.state.sleeping||IX.state.sleepPending))&&list.length===1&&list[0].key==='X';
    list=list.concat([{key:'H',label:'按键说明',sub:'全部按键',fn:toggleHelp}]);
    const sig=list.map(a=>a.key+'\u0001'+a.label+'\u0001'+a.sub).join('\u0002');
    if(sig!==actionsSig){
      actionsSig=sig; currentActions=list;
      if(actionsEl){
        actionsEl.innerHTML=list.map(a=>
          '<button class="act'+(wakeOnly&&a.key==='X'?' wake':'')+'" data-key="'+a.key+'" type="button">'+
            '<span class="k">'+a.key+'</span>'+
            '<span class="txt">'+a.label+(a.sub?'<em>'+a.sub+'</em>':'')+'</span>'+
          '</button>'
        ).join('');
      }
    }
    if(actionsEl) actionsEl.classList.add('on');
  }

  function jump(){
    if(!built||!started||P.mode!=='walk'||P.locked||!P.jumpGround) return;
    P.jumpVy=2.6; P.jumpGround=false;
    if(window.SFX) SFX.step(false);
  }

  function toggleHelp(){
    if(!helpEl) return;
    helpEl.classList.toggle('on');
    if(helpEl.classList.contains('on')) HINT.hide();
  }

  if(actionsEl){
    actionsEl.addEventListener('click',(e)=>{
      const b=e.target.closest('.act');
      if(b) runAction(b.dataset.key);
    });
  }
  window.addEventListener('ixchange',()=>{ actionsSig=''; renderActions(); });
  if(helpEl){
    helpEl.addEventListener('click',(e)=>{
      if(e.target.closest('[data-close]')) helpEl.classList.remove('on');
    });
  }

  /* ---------- 碰撞 ---------- */
  function blocked(x,z){
    const r=0.20;
    const dyn=IX.blocks?IX.blocks():[];
    const all=W.colliders.concat(dyn);
    for(let i=0;i<all.length;i++){
      const c=all[i];
      const x0=Array.isArray(c)?c[0]:c.x0, x1=Array.isArray(c)?c[1]:c.x1;
      const z0=Array.isArray(c)?c[2]:c.z0, z1=Array.isArray(c)?c[3]:c.z1;
      if(x+r>x0&&x-r<x1&&z+r>z0&&z-r<z1) return true;
    }
    return false;
  }

  /* ---------- 时间与天气 ---------- */
  function updateTime(dt){
    if(!started) return;
    // 睡醒后的天亮：从 5.85 慢慢推到 7.35
    if(W.dawn){
      const d=W.dawn; d.t+=dt;
      const k=Math.min(1,d.t/d.dur), e=k*k*(3-2*k);
      gameTime=d.from+(d.to-d.from)*e;
      W.setTime(gameTime,false);
      timeAcc=0;
      if(k>=1) W.dawn=null;
      return;
    }
    if(W.forceHour!==undefined&&W.forceHour!==null){
      gameTime=W.forceHour; W.forceHour=null;
      W.setTime(gameTime,false);
      timeAcc=1;
    }
    if(IX.state.sleeping) return;
    gameTime += dt*(2.2/60);
    if(gameTime>=24) gameTime-=24;
    W.timeHours=gameTime;
    const raining = gameTime>19.12 && gameTime<22.7;
    if(raining!==rainState){
      rainState=raining; rain=raining;
      if(window.SFX){ SFX.rain(raining,0.9); SFX.ambienceLevel(gameTime>6&&gameTime<18.8,IX.state.window,raining); }
    }
    timeAcc+=dt;
    if(timeAcc>0.22){
      timeAcc=0;
      W.setTime(gameTime,rain);
    }
    birdT-=dt;
    if(gameTime>5.4&&gameTime<8.9&&birdT<0){
      birdT=5+Math.random()*10; if(window.SFX) SFX.bird();
    }
  }

  /* ---------- 高亮 ---------- */
  function updateHover(){
    if(!built||!started){ if(glow) glow.material.opacity=0; dotEl.classList.add('hidden'); if(actionsEl) actionsEl.classList.remove('on'); return; }
    const t=findTarget();
    hoverId=t?t.id:null;
    if(t){
      dotEl.classList.add('hot'); dotEl.classList.remove('hidden');
      const a=W.anchors&&W.anchors[t.id];
      if(a){
        glow.position.copy(a);
        glow.position.y+=Math.sin(performance.now()*0.0022)*0.008;
        glow.material.opacity=0.42;
        glow.scale.setScalar(0.12+0.02*Math.sin(performance.now()*0.003));
      } else glow.material.opacity=0;
    } else {
      dotEl.classList.remove('hot');
      dotEl.classList.remove('hidden');
      if(glow) glow.material.opacity=Math.max(0,glow.material.opacity-0.08);
    }
    renderActions();
  }

  /* ---------- 移动 ---------- */
  function move(dt){
    if(!built) return;
    if(P.locked){ vel.set(0,0,0); return; }
    let ix=0,iz=0;
    if(keys['KeyW']||keys['ArrowUp']) iz-=1;
    if(keys['KeyS']||keys['ArrowDown']) iz+=1;
    if(keys['KeyA']||keys['ArrowLeft']) ix-=1;
    if(keys['KeyD']||keys['ArrowRight']) ix+=1;
    const len=Math.hypot(ix,iz)||1;
    ix/=len; iz/=len;
    const speed=(keys['ShiftLeft']||keys['ShiftRight'])?1.95:1.22;
    const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
    const rx=Math.cos(P.yaw), rz=-Math.sin(P.yaw);
    const tx=(fx*(-iz)+rx*ix)*speed;
    const tz=(fz*(-iz)+rz*ix)*speed;
    vel.x += (tx-vel.x)*Math.min(1,dt*11);
    vel.z += (tz-vel.z)*Math.min(1,dt*11);
    const nx=P.pos.x+vel.x*dt, nz=P.pos.z+vel.z*dt;
    if(!blocked(nx,P.pos.z)) P.pos.x=nx; else vel.x=0;
    if(!blocked(P.pos.x,nz)) P.pos.z=nz; else vel.z=0;
    P.pos.x=Math.max(W.BOUNDS?W.BOUNDS.x0:-13.8,Math.min(W.BOUNDS?W.BOUNDS.x1:13.8,P.pos.x));
    P.pos.z=Math.max(W.BOUNDS?W.BOUNDS.z0:-10.0,Math.min(W.BOUNDS?W.BOUNDS.z1:7.2,P.pos.z));
    const sp=Math.hypot(vel.x,vel.z);
    if(sp>0.25){
      walkPhase+=dt*sp*6.4;
      stepDist+=sp*dt;
      if(stepDist>0.62){ stepDist=0; if(window.SFX) SFX.step(sp>1.6); }
    } else {
      walkPhase*=0.9; stepDist=0;
    }
    eyeBob=Math.sin(walkPhase)*0.016*Math.min(1,sp/1.2);
  }

  /* ---------- 主循环 ---------- */
  function loop(){
    requestAnimationFrame(loop);
    const dt=Math.min(0.05,clock?clock.getDelta():0.016);
    const t=performance.now()*0.001;
    if(!built) return;
    move(dt);
    updateTime(dt);
    IX.tick(dt,t);
    updateHover();
    if(P.mode!=='walk'){
      P.jumpY=0; P.jumpVy=0; P.jumpGround=true;
    } else if(!P.jumpGround || P.jumpY>0){
      P.jumpVy-=9.8*dt;
      P.jumpY+=P.jumpVy*dt;
      if(P.jumpY<=0){ P.jumpY=0; P.jumpVy=0; P.jumpGround=true; if(window.SFX) SFX.step(true); }
    }
    camera.position.set(P.pos.x,P.eye+eyeBob+P.jumpY,P.pos.z);
    if(!P.locked){
      camera.position.y+=Math.sin(t*1.7)*0.004;
      camera.position.x+=Math.cos(t*1.1)*0.0025;
    }
    camera.rotation.set(P.pitch,P.yaw,0,'YXZ');
    W.animate(dt,t);
    renderer.render(scene,camera);
  }

  /* ---------- 启动 ---------- */
  let booted=false;
  function boot(){ if(booted) return; booted=true; setTimeout(build,60); }
  if(document.readyState==='complete') boot();
  else window.addEventListener('load',boot,{once:true});
  W.getTime=()=>gameTime;
  W.setTimeOfDay=(h)=>{ gameTime=h; W.setTime(h,rain); };
})();
