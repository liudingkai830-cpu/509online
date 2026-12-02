/* 509 —— 所有能碰的东西。开关、门、床、水、空调、洗衣机和一点小惊喜。 */
(function(){
  const W=window.WORLD, M=W.mats;
  const std=W.std, box=W.box;
  let S=null, P=null;
  const IX={};
  W.IX=IX;

  const st=IX.state={
    ceiling:false, lamps:[false,false,false,false], bedLamp:false,
    balcony:false, showerLight:false,
    fanMode:0, acOn:false, acTemp:26, acFan:1,
    door:false, balconyDoor:false, showerDoor:false,
    window:false, curtain:{bed1:true,bed2:false,bed8:false,bed7:false},
    curtain8:{bed1:true,bed2:true,bed3:true,bed4:true,bed5:true,bed6:true,bed7:true,bed8:true},
    blanket:{bed1:true,bed2:true,bed3:true,bed4:true,bed5:true,bed6:true,bed7:true,bed8:true},
    lieLevel:'bot',
    sitting:null, mode:'walk', sleeping:false, sleepPending:false, wokeAt:0,
    showerOn:false, tap:-1, washer:'idle', washerT:0,
    wardrobe:false, snack:false, coat:false, holding:false, fridge:false,
    clothesHanging:true, trashN:0, pc:null, phoneOn:false,
    temp:27.2, mosquito:false, mosquitoT:0, rain:false, rainT:0,
    timeSpeed:1
  };
  W.IX.state=st;

  /* ---------- 相机的姿势 ---------- */
  const pose={t:0,dur:0,active:false,f:{x:0,z:0,eye:0},to:{x:0,z:0,eye:0}};
  function go(o,dur){
    if(!P) return;
    pose.f={x:P.pos.x,z:P.pos.z,eye:P.eye};
    pose.to={x:o.x!==undefined?o.x:P.pos.x,z:o.z!==undefined?o.z:P.pos.z,eye:o.eye!==undefined?o.eye:P.eye};
    pose.t=0; pose.dur=dur||0.72; pose.active=true;
    if(o.yaw!==undefined) P.yaw=o.yaw;
    if(o.pitch!==undefined) P.pitch=o.pitch;
    P.mode=o.mode||'walk';
    P.locked=o.locked!==false;
    if(P.mode==='lie'){ document.getElementById('blanketEdge').style.opacity='0.62'; }
    else { document.getElementById('blanketEdge').style.opacity='0'; }
    refreshUI();
  }
  function stand(o){
    const p=o||{};
    pose.f={x:P.pos.x,z:P.pos.z,eye:P.eye};
    pose.to={x:p.x!==undefined?p.x:P.pos.x,z:p.z!==undefined?p.z:P.pos.z,eye:1.62};
    pose.t=0; pose.dur=0.55; pose.active=true;
    P.locked=false; P.mode='walk'; st.mode='walk'; st.sitting=null;
    if(p.yaw!==undefined) P.yaw=p.yaw;
    // 起身时把视角拉回水平；否则从床上起来还保持仰视/趴桌角度，会像镜头坏了
    P.pitch=(p.pitch!==undefined)?p.pitch:0;
    document.getElementById('blanketEdge').style.opacity='0';
    st.sleeping=false; st.sleepPending=false;
    refreshUI();
  }

  /* ---------- 提示 ---------- */
  let hinted={};
  function hint(t,ms){
    if(window.HINT) HINT.show(t,ms);
  }
  function once(key,t){
    if(hinted[key]) return; hinted[key]=1; hint(t,2600);
  }
  function refreshUI(){
    try{ window.dispatchEvent(new Event('ixchange')); }catch(e){}
  }

  /* ---------- 灯 ---------- */
  function setCeiling(on){
    st.ceiling=on;
    const ref=W.refs;
    if(ref.ceilingLight){ ref.ceilingLight.intensity=on?1.15:0; }
    if(ref.ceilingTube){ ref.ceilingTube.material.color.setHex(on?0xf4f7ea:0x707269); }
    if(window.SFX) SFX.switchOn();
    if(window.SFX) SFX.lightHum(on,0.16);
    if(on) once('light','顶灯亮了');
  }
  function setLamp(i,on){
    st.lamps[i]=on;
    if(W.refs.deskLights&&W.refs.deskLights[i]) W.refs.deskLights[i].intensity=on?0.95:0;
    if(window.SFX) SFX.click(.6);
  }
  function setBedLamp(on){
    st.bedLamp=on;
    if(W.refs.bedLamp) W.refs.bedLamp.intensity=on?0.85:0;
    if(window.SFX) SFX.click(.5);
  }
  function setBalcony(on){
    st.balcony=on;
    if(W.refs.balconyLight) W.refs.balconyLight.intensity=on?1.1:0;
    if(W.refs.balconyBulb) W.refs.balconyBulb.material.color.setHex(on?0xfff0cc:0x4a4842);
    if(window.SFX) SFX.switchOn();
  }
  function setShowerLight(on){
    st.showerLight=on;
    if(W.refs.showerLight) W.refs.showerLight.intensity=on?0.9:0;
    if(W.refs.showerBulb) W.refs.showerBulb.material.color.setHex(on?0xfff3d6:0x4a4842);
    if(window.SFX) SFX.switchOn();
  }

  /* ---------- 门 ---------- */
  const doorT={room:0,balcony:0,shower:0};
  function toggleAnnexDoor(id){
    const d=W.refs.annexDoors&&W.refs.annexDoors[id]; if(!d) return false;
    d.open=!d.open;
    if(window.SFX) SFX.door(d.open,0.5);
    hint(d.open?'门开了':'门关上了',1400);
    return true;
  }
  function toggleDoor(which){
    const on=!st[which==='room'?'door':which+'Door'];
    st[which==='room'?'door':which+'Door']=on;
    if(window.SFX) SFX.door(on,0.6);
    if(which==='room'&&W.refs.corridorLight) W.refs.corridorLight.intensity=on?0.55:0;
  }
  function updateDoors(dt){
    const targets={
      room:{grp:W.refs.roomDoor, open:st.door?-1.55:0},
      balcony:{grp:W.refs.balconyDoor, open:st.balconyDoor?-1.45:0},
      shower:{grp:W.refs.showerDoor, open:st.showerDoor?1.55:0}
    };
    for(const k in targets){
      const t=targets[k]; if(!t.grp) continue;
      if(k==='balcony'){
        // 阳台门改成推拉：向右滑到墙后，门口完整让开
        const tx=st.balconyDoor?1.54:0.78;
        t.grp.position.x += (tx-t.grp.position.x)*Math.min(1,dt*7);
        continue;
      }
      if(k==='shower'){
        // 洗手间门也改成推拉：向左滑到床脚墙后，不占洗手间门口
        const tx=st.showerDoor?-1.46:-0.78;
        t.grp.position.x += (tx-t.grp.position.x)*Math.min(1,dt*7);
        continue;
      }
      t.grp.rotation.y += (t.open-t.grp.rotation.y)*Math.min(1,dt*7);
    }
  }
  function blocks(){
    const b=[];
    if(!st.door) b.push([-0.42,0.42,3.54,3.76]);
    if(!st.balconyDoor) b.push([0.00,0.78,-3.76,-3.54]);
    if(!st.showerDoor) b.push([-0.78,-0.10,-3.76,-3.54]);
    if(W.refs.annexDoors){
      Object.keys(W.refs.annexDoors).forEach(k=>{
        const d=W.refs.annexDoors[k];
        if(d&&!d.open&&d.x!==undefined) b.push([d.x-0.46,d.x+0.46,3.54,3.78]);
      });
    }
    return b;
  }

  /* ---------- 窗帘 / 窗 ---------- */
  function toggleCurtain(id){
    if(!id) return;
    if(!st.curtain8[id]){
      // 兼容旧版按床架 id 调用：默认操作该架下铺
      const map={bed1:'bed1',bed2:'bed2',bed7:'bed3',bed8:'bed4'};
      id=map[id]||id;
    }
    if(!W.refs.curtains8||!W.refs.curtains8[id]) return;
    const open=!st.curtain8[id];
    st.curtain8[id]=open;
    if(window.SFX) SFX.fabric();
    hint(open?'拉开床帘':'拉上床帘',1200);
    refreshUI();
  }
  function updateCurtains(dt){
    if(!W.refs.curtains8) return;
    Object.keys(W.refs.curtains8).forEach(id=>{
      const c=W.refs.curtains8[id];
      if(!c||!c.panel) return;
      const target=st.curtain8[id]?0.16:1.0;
      c.panel.scale.x += (target-c.panel.scale.x)*Math.min(1,dt*5.5);
    });
  }
  function toggleWindow(){
    st.window=!st.window;
    if(window.SFX) SFX.door(st.window,0.4);
    if(window.SFX) SFX.ambienceLevel(true,st.window,st.rain);
    hint(st.window?'推开窗，走廊的风进来了':'关上窗',1600);
  }

  /* ---------- 空调 ---------- */
  let acTex=null, acCanvas=null;
  function acLabel(){
    if(!acCanvas){
      acCanvas=document.createElement('canvas'); acCanvas.width=256; acCanvas.height=96;
    }
    const c=acCanvas, x=c.getContext('2d');
    x.clearRect(0,0,256,96);
    x.fillStyle='rgba(10,20,18,.0)'; x.fillRect(0,0,256,96);
    x.fillStyle='#8fe3c8'; x.font='600 44px "PingFang SC",Arial'; x.textAlign='center';
    x.fillText(st.acOn?String(st.acTemp):'--',108,58);
    x.font='22px "PingFang SC",Arial'; x.fillText('°C',158,56);
    x.font='18px "PingFang SC",Arial'; x.fillStyle='#79c6b0';
    x.fillText(st.acOn?(st.acFan===1?'中':'强'):'OFF',108,84);
    if(!acTex){ acTex=new THREE.CanvasTexture(c); acTex.colorSpace=THREE.SRGBColorSpace; }
    else acTex.needsUpdate=true;
    if(W.refs.acDisplay){
      W.refs.acDisplay.material.map=acTex;
      W.refs.acDisplay.material.needsUpdate=true;
    }
  }
  function acCycle(){
    if(!st.acOn){ st.acOn=true; st.acTemp=26; st.acFan=1; }
    else if(st.acFan===1){ st.acFan=2; }
    else if(st.acTemp===26){ st.acTemp=24; }
    else if(st.acTemp===24){ st.acTemp=22; }
    else { st.acOn=false; st.acFan=1; }
    if(window.SFX){ SFX.click(.6); SFX.ac(st.acOn,st.acFan); }
    if(W.refs.acLouver) W.refs.acLouver.rotation.x=st.acOn?-0.55:0;
    acLabel();
    hint(st.acOn?('空调 '+st.acTemp+'°C · '+(st.acFan===2?'强风':'中风')):'关掉空调',2000);
  }

  /* ---------- 温度 ---------- */
  function updateTemp(dt){
    let target = st.acOn ? st.acTemp : (st.rain?24:28.5);
    if(st.acFan===2) target-=0.6;
    st.temp += (target-st.temp)*Math.min(1,dt*0.12);
    const cold=Math.max(0,Math.min(1,(23.6-st.temp)/2.6));
    const warm=Math.max(0,Math.min(1,(st.temp-29)/2));
    const lie=st.mode==='lie'?1:0;
    document.getElementById('coldTint').style.opacity=(cold*(lie?0.4:1)).toFixed(3);
    document.getElementById('warmTint').style.opacity=(warm*(lie?0.2:1)).toFixed(3);
  }

  /* ---------- 风扇 ---------- */
  function updateFan(dt,time){
    if(!W.refs.fanBlades) return;
    const sp=[0,2.6,5.4][st.fanMode];
    W.refs.fanBlades.rotation.y += dt*sp;
    if(window.SFX) SFX.fan(st.fanMode>0,st.fanMode);
  }

  /* ---------- 睡觉 ---------- */
  function bedDef(id){
    const all=W.BED_LOGICAL||{};
    return all[id]||null;
  }
  function lieBed(id,level){
    const d=bedDef(id);
    if(!d){ return; }
    const top=(level||d.level)==='top';
    const b={
      x:d.x+(d.x<0?0.30:-0.30), z:d.z,
      yaw:Math.PI,
      eye:top?1.96:0.82,
      pitch:0.01,
      stand:top?{x:d.x>0?0.52:-0.52,z:-1.68}:{x:d.x>0?0.48:-0.48,z:d.z+0.10}
    };
    st.mode='lie'; st.sitting=null; st.lieBedId=id; st.lieLevel=top?'top':'bot'; st.lieStand=b.stand;
    st.curtain8[id]=true; st.curtain[d.group]=true;
    go({x:b.x,z:b.z,eye:b.eye,yaw:b.yaw,pitch:b.pitch,mode:'lie',locked:true},0.85);
    if(window.SFX) SFX.fabric();
    setTimeout(()=>{ if(st.mode==='lie' && !st.sleeping) hint(top?'上铺 · Z 睡觉 · X 下床':'下铺 · Z 睡觉 · X 起身',2400); },900);
    refreshUI();
  }
  function climbTop(id){
    const d=bedDef(id);
    if(!d) return;
    // 先站到同侧两床中间的爬梯前，再进入上铺，避免直接“飘”上去
    const lx=d.x>0?0.52:-0.52;
    go({x:lx,z:-2.66,eye:1.62,yaw:d.x>0?-Math.PI/2:Math.PI/2,pitch:0.05,mode:'walk',locked:true},0.34);
    setTimeout(()=>{ if(st.mode==='walk') lieBed(id,'top'); },360);
  }
  function toggleBlanket(id){
    if(!id) return;
    if(!st.blanket[id]){
      const map={bed1:'bed1',bed2:'bed2',bed7:'bed3',bed8:'bed4'};
      id=map[id]||id;
    }
    st.blanket[id]=!st.blanket[id];
    const b=W.refs.bedBlankets&&W.refs.bedBlankets[id];
    if(b){
      if(b.duvet) b.duvet.visible=st.blanket[id];
      if(b.hang) b.hang.visible=st.blanket[id];
    }
    if(window.SFX) SFX.fabric();
    hint(st.blanket[id]?'盖好被子':'掀开被子',1100);
    refreshUI();
  }
  let sleepTimers=[];
  function clearSleepTimers(){
    sleepTimers.forEach(t=>clearTimeout(t)); sleepTimers=[];
  }
  function beginSleep(){
    if(st.sleeping || st.sleepPending) return;
    if(st.mode!=='lie'){ hint('先按 Z 躺下，再按 Z 睡觉',2200); return; }
    st.sleepPending=true;
    hint('1.2 秒后入睡 · 按 X 取消',2200);
    refreshUI();
    sleepTimers.push(setTimeout(()=>{
      if(st.sleepPending && st.mode==='lie'){ st.sleepPending=false; sleepNow(); }
    },1200));
  }
  function sleepNow(){
    if(st.sleeping) return;
    st.sleepPending=false;
    st.sleeping=true;
    if(window.HINT) HINT.hide();
    hint('睡着了 · 按 X 立即醒',2600);
    refreshUI();
    const fade=document.getElementById('sleepFade');
    fade.style.opacity='1';
    if(window.SFX){ SFX.lightHum(false); SFX.fan(false); }
    sleepTimers.push(setTimeout(()=>{
      W.setTimeOfDay(5.85);
      W.dawn={t:0,dur:5.2,from:5.85,to:7.35};
      st.temp=26.5;
      st.wokeAt=performance.now();
      // 睡前把灯都关掉；人还躺着，按 X 才起来
      st.ceiling=false; st.lamps=[false,false,false,false]; st.bedLamp=false; st.balcony=false; st.showerLight=false;
      if(W.refs.ceilingLight) W.refs.ceilingLight.intensity=0;
      if(W.refs.deskLights) W.refs.deskLights.forEach(l=>l.intensity=0);
      if(W.refs.bedLamp) W.refs.bedLamp.intensity=0;
      if(W.refs.balconyLight) W.refs.balconyLight.intensity=0;
      if(W.refs.showerLight) W.refs.showerLight.intensity=0;
      if(W.refs.ceilingTube) W.refs.ceilingTube.material.color.setHex(0x707269);
      if(window.SFX) SFX.lightHum(false);
    },2400));
    sleepTimers.push(setTimeout(()=>{ fade.style.opacity='0'; },3600));
    sleepTimers.push(setTimeout(()=>{ if(st.sleeping) hint('天亮了 · 按 X 起身',2600); },4200));
  }
  function wakeNow(){
    clearSleepTimers();
    const wasSleeping=st.sleeping || st.sleepPending;
    st.sleeping=false; st.sleepPending=false;
    const fade=document.getElementById('sleepFade');
    if(fade){
      // 立即醒：不等 1.55s 的睡前渐黑过渡
      const old=fade.style.transition;
      fade.style.transition='none';
      fade.style.opacity='0';
      void fade.offsetWidth;
      fade.style.transition=old||'opacity 1.55s ease';
    }
    if(P && P.mode!=='walk'){
      if(P.mode==='lie') stand(st.lieStand||{x:-0.48,z:-1.12});
      else if(P.mode==='sit') stand(st.sitStand||{x:P.pos.x,z:P.pos.z});
      else if(P.mode==='desk') stand(st.deskStand||{x:P.pos.x,z:P.pos.z});
      else if(P.mode==='pc') leavePC();
      else if(P.mode==='shower') leaveShower();
      else if(P.mode==='wash') leaveSink();
      else if(P.mode==='toilet') toiletStand();
      else stand({x:P.pos.x,z:P.pos.z});
    }
    document.getElementById('blanketEdge').style.opacity='0';
    if(wasSleeping) hint('醒了',1200);
    refreshUI();
  }

  /* ---------- 淋浴 / 洗手 / 厕所 ---------- */
  function enterShower(){
    go({x:-0.60,z:-4.82,eye:1.56,yaw:0,pitch:-0.03,mode:'shower',locked:true},0.8);
    st.showerOn=true; st.mode='shower';
    if(window.SFX) SFX.shower(true);
    if(!st.showerLight) setShowerLight(true);
    if(!st.showerDoor) toggleDoor('shower');
    once('shower','淋浴水开了');
  }
  function leaveShower(){
    st.showerOn=false; st.mode='walk';
    if(window.SFX) SFX.shower(false);
    stand({x:-0.55,z:-3.30,yaw:0,pitch:0});
  }
  function enterSink(brush){
    go({x:1.02,z:-4.52,eye:1.55,yaw:Math.PI/2,pitch:-0.30,mode:'wash',locked:true},0.75);
    st.mode='wash'; st.tap=0;
    if(window.SFX) SFX.water(true,0.05);
    if(!st.balcony) setBalcony(true);
    if(brush){
      showBrush(true);
      once('brush','牙刷在杯子里，挤了点牙膏');
      setTimeout(()=>{ if(st.mode==='wash'&&st.tap===0) showBrush(false); },9000);
    } else {
      once('sink','水有点凉');
    }
  }
  function leaveSink(){
    st.tap=-1; st.mode='walk'; showBrush(false);
    if(window.SFX) SFX.water(false);
    stand({x:0.95,z:-3.95,yaw:Math.PI,pitch:0});
  }
  function toiletSit(){
    go({x:-1.25,z:-4.42,eye:1.00,yaw:Math.PI/2,pitch:-0.32,mode:'toilet',locked:true},0.75);
    st.mode='toilet';
    if(!st.showerDoor) toggleDoor('shower');
    if(window.SFX) SFX.door(true,0.3);
    once('toilet','蹲便，冲水阀在左边');
  }
  function toiletStand(){
    st.mode='walk';
    if(window.SFX){ SFX.water(true,0.07); setTimeout(()=>SFX.water(false),1800); }
    stand({x:-0.55,z:-3.32,yaw:0,pitch:0});
  }
  let brushMesh=null;
  function showBrush(on){
    if(!brushMesh){
      const g=new THREE.Group();
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.008,0.16,8),std({color:0xd9d3c2,roughness:.4}));
      handle.rotation.z=0.5; handle.position.set(0.02,-0.03,-0.30); g.add(handle);
      const head=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.012,0.045),std({color:0xe8e4d8,roughness:.6}));
      head.position.set(-0.02,0.03,-0.37); g.add(head);
      for(let i=0;i<8;i++) box(g,0.004,0.012,0.004,std({color:0xdfe6e2,roughness:.5}),-0.03+i*0.008,0.036,-0.385);
      brushMesh=g; W.camera.add(g);
      g.position.set(0.16,-0.16,-0.30);
    }
    brushMesh.visible=on;
  }

  /* ---------- 洗衣机 / 晾衣 ---------- */
  function washerUse(){
    if(st.washer==='idle'){
      st.washer='open';
      if(W.refs.washerLid) W.refs.washerLid.rotation.x=-1.55;
      if(window.SFX) SFX.door(true,0.3);
      hint('把洗衣篮里的衣服放进去',2200);
    } else if(st.washer==='open'){
      st.washer='run'; st.washerT=0;
      if(W.refs.washerLid) W.refs.washerLid.rotation.x=0;
      const basket=W.items.laundry;
      if(basket) basket.visible=false;
      if(window.SFX){ SFX.door(false,0.25); setTimeout(()=>SFX.washer(true),400); }
      hint('洗衣机开始转了',1800);
    } else if(st.washer==='done'){
      st.washer='idle';
      if(W.refs.washerLid) W.refs.washerLid.rotation.x=-1.55;
      if(window.SFX){ SFX.washer(false); SFX.notify(); }
      hint('衣服洗好了，去阳台晾',2200);
      const rod=W.items.laundryRod;
      if(rod) st.clothesReady=true;
    }
  }
  function updateWasher(dt){
    if(st.washer!=='run') return;
    st.washerT+=dt;
    if(st.washerT>36){
      st.washer='done';
      if(window.SFX){ SFX.washer(false); SFX.notify(); }
      st.clothesReady=true;
    }
  }
  function toggleClothes(){
    st.clothesHanging=!st.clothesHanging;
    (W.refs.balconyClothes||[]).forEach(g=>g.visible=st.clothesHanging);
    if(window.SFX) SFX.fabric();
    hint(st.clothesHanging?'把衣服晾上去':'把干衣服收下来',1600);
  }

  /* ---------- 衣柜 ---------- */
  function wardrobeUse(){
    st.wardrobe=!st.wardrobe;
    if(window.SFX) SFX.door(st.wardrobe,0.35);
    if(!st.wardrobe) hint('关上衣柜',1200);
  }
  function fridgeUse(){
    st.fridge=!st.fridge;
    if(window.SFX) SFX.door(st.fridge,0.22);
    if(st.fridge){ once('fridge','冰箱里还有一罐冰可乐'); }
    else hint('关上冰箱门',1000);
  }

  /* ---------- 电脑 / 手机 / 作业 ---------- */
  function sitChair(id){
    const map={
      chairL1:{x:-0.80,z:1.92,yaw:Math.PI/2,stand:{x:-0.30,z:1.92}},
      chairL2:{x:-0.84,z:0.86,yaw:Math.PI/2,stand:{x:-0.34,z:0.86}},
      chairR2:{x:0.86,z:0.80,yaw:-Math.PI/2,stand:{x:0.36,z:0.80}},
      chairGaming:{x:0.82,z:1.88,yaw:-Math.PI/2,stand:{x:0.32,z:1.88}},
      chairWood:{x:1.34,z:3.12,yaw:Math.PI/2,stand:{x:0.82,z:3.12}}
    };
    const c=map[id]||(W.refs.chair8Positions&&W.refs.chair8Positions[id]);
    if(!c) return;
    if(st.sitting===id){ stand({x:c.stand.x,z:c.stand.z}); return; }
    st.sitting=id; st.mode='sit';
    st.sitStand={x:c.stand.x,z:c.stand.z};
    // 坐到座面前沿，避免第一人称被自己的椅背挡住
    const sx=c.x;
    go({x:sx,z:c.z,eye:1.10,yaw:c.yaw,pitch:-0.18,mode:'sit',locked:true},0.65);
    if(window.SFX) SFX.fabric();
  }
  function usePC(id){
    const map={
      laptopL1:{x:-0.80,z:1.92,yaw:Math.PI/2,chair:'chairL1'},
      laptopR2:{x:0.86,z:0.84,yaw:-Math.PI/2,chair:'chairR2'},
      laptopR1:{x:0.82,z:1.86,yaw:-Math.PI/2,chair:'chairGaming'}
    };
    const c=map[id]; if(!c) return;
    if(st.sitting!==c.chair){ st.sitting=c.chair; }
    st.mode='pc'; st.pc=id;
    go({x:c.x,z:c.z,eye:1.10,yaw:c.yaw,pitch:-0.30,mode:'pc',locked:true},0.65);
    if(window.SFX){ SFX.typing(); setTimeout(()=>SFX.typing(),900); setTimeout(()=>SFX.typing(),2100); }
    hint('代码还没跑通',1800);
  }
  function leavePC(){
    const pc=st.pc, sitting=st.sitting;
    st.mode='walk'; st.pc=null; st.sitting=null;
    let p={x:-0.30,z:1.92};
    if(pc==='laptopR2'||sitting==='chairR2') p={x:0.36,z:0.80};
    if(pc==='laptopR1'||sitting==='chairGaming') p={x:0.32,z:1.88};
    stand(p);
  }
  function deskNap(id){
    const map={
      desk_L1:{x:-0.80,z:1.92,yaw:Math.PI/2,stand:{x:-0.30,z:1.92}},
      desk_L2:{x:-0.84,z:0.86,yaw:Math.PI/2,stand:{x:-0.34,z:0.86}},
      desk_R1:{x:0.82,z:1.88,yaw:-Math.PI/2,stand:{x:0.32,z:1.88}},
      desk_R2:{x:0.86,z:0.80,yaw:-Math.PI/2,stand:{x:0.36,z:0.80}}
    };
    const c=map[id]; if(!c) return;
    st.sitting=null; st.mode='desk'; st.deskStand=c.stand;
    go({x:c.x,z:c.z,eye:0.92,yaw:c.yaw,pitch:-0.48,mode:'desk',locked:true},0.7);
    if(window.SFX) SFX.fabric();
    once('desknap','额头贴着桌面，凉凉的');
  }
  function phoneUse(){
    st.phoneOn=!st.phoneOn;
    if(W.refs.phoneLight){
      W.refs.phoneLight.intensity=st.phoneOn?0.30:0;
      W.refs.phoneLight.position.set(-1.20,0.92,2.34);
    }
    const ph=W.items.phone;
    if(ph) ph.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map===window.TEX.phoneScreen) o.material.color.setHex(st.phoneOn?0xffffff:0x6a6a6a); });
    if(window.SFX){ SFX.click(.35); if(st.phoneOn) SFX.notify(); }
    if(st.phoneOn) once('phone','手机屏幕亮了一下');
  }
  function homeworkUse(){
    if(window.SFX) SFX.paper();
    once('hw','概率论作业，写了一半');
  }

  /* ---------- 饮水机 / 垃圾 / 吉他 ---------- */
  function drink(){
    if(window.SFX){ SFX.water(true,0.05); setTimeout(()=>{SFX.water(false);SFX.gulp();},1400); }
    once('drink','接了一杯水');
  }
  function trashUse(){
    st.trashN++;
    if(window.SFX) SFX.paper();
    once('trash','扔了个纸团');
  }
  function guitarUse(){
    if(window.SFX) SFX.guitar();
    hint('随便拨了两下',1800);
  }
  function snackUse(){
    if(!st.wardrobe){ st.wardrobe=true; if(window.SFX) SFX.door(true,0.3); }
    st.snack=true;
    if(window.SFX){ SFX.paper(); setTimeout(()=>SFX.crunch(),500); }
    hint('衣柜深处还剩半包薯片',2400);
  }

  /* ---------- 蚊子 ---------- */
  let mosq=null, mosqHalo=null;
  function buildMosquito(){
    const g=new THREE.Group(); g.visible=false; S.add(g);
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.018,6,5),std({color:0x24211c,roughness:.9}));
    body.scale.set(1,0.7,2.0); g.add(body);
    const wingMat=std({color:0xcfd6d4,roughness:.5,transparent:true,opacity:.55,side:THREE.DoubleSide});
    for(let i=0;i<2;i++){
      const w=new THREE.Mesh(new THREE.PlaneGeometry(0.05,0.02),wingMat);
      w.position.set(i?0.02:-0.02,0.012,0); w.rotation.z=i?0.4:-0.4; g.add(w);
    }
    // 大一点的透明判定球，方便点中
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.075,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.001,depthWrite:false}));
    g.add(h);
    W.pick(g,'mosquito',new THREE.Vector3(0,0,0));
    mosq=g; W.items.mosquito=g;
  }
  function updateMosquito(dt,time){
    const h=W.timeHours||12;
    const night=h>21.5||h<4.5;
    if(!mosq) return;
    if(night&&!st.mosquitoDone&&!st.sleeping&&st.mode!=='lie'){
      if(!mosq.visible&&Math.random()<dt*0.03){ mosq.visible=true; st.mosquito=true; if(window.SFX) SFX.mosquito(true,0); }
      if(mosq.visible){
        const bx=P?P.pos.x:0, bz=P?P.pos.z:0;
        mosq.position.set(bx+Math.sin(time*1.7)*0.55, 1.55+Math.sin(time*2.3)*0.28, bz-0.6+Math.cos(time*1.3)*0.5);
        if(W.anchors&&W.anchors.mosquito) W.anchors.mosquito.copy(mosq.position);
        if(window.SFX) SFX.mosquito(true, Math.max(-0.8,Math.min(0.8,(mosq.position.x-bx))));
      }
    } else if(mosq.visible){ mosq.visible=false; st.mosquito=false; if(window.SFX) SFX.mosquito(false); }
  }
  function swat(){
    if(mosq) mosq.visible=false;
    st.mosquito=false; st.mosquitoDone=true;
    if(window.SFX){ SFX.mosquito(false); SFX.click(.5); }
    hint('打死了',1200);
  }

  /* ---------- 雨 / 蒸汽 / 冷气 ---------- */
  let rainObj=null,rainPos=null,steam=null,steamPos=null,coldAir=null;
  function buildWeatherFX(){
    // 阳台外雨
    const N=320, arr=new Float32Array(N*6);
    for(let i=0;i<N;i++){
      const x=-3.2+Math.random()*7.2, y=Math.random()*4.6, z=-6.6+Math.random()*1.3;
      arr[i*6]=x; arr[i*6+1]=y; arr[i*6+2]=z;
      arr[i*6+3]=x-0.03; arr[i*6+4]=y-0.26; arr[i*6+5]=z;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(arr,3));
    const m=new THREE.LineBasicMaterial({color:0xaebfc5,transparent:true,opacity:0.0});
    rainObj=new THREE.LineSegments(g,m); rainObj.frustumCulled=false; S.add(rainObj);
    rainPos=arr;
    // 淋浴蒸汽
    const SN=90, sp=new Float32Array(SN*3);
    for(let i=0;i<SN;i++){ sp[i*3]=-0.85+Math.random()*0.6; sp[i*3+1]=0.4+Math.random()*1.7; sp[i*3+2]=-5.45+Math.random()*0.6; }
    const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const sc=document.createElement('canvas'); sc.width=32; sc.height=32;
    const sx=sc.getContext('2d'); const gr=sx.createRadialGradient(16,16,0,16,16,16);
    gr.addColorStop(0,'rgba(255,255,255,.75)'); gr.addColorStop(1,'rgba(255,255,255,0)');
    sx.fillStyle=gr; sx.fillRect(0,0,32,32);
    const stx=new THREE.CanvasTexture(sc);
    const sm=new THREE.PointsMaterial({map:stx,size:0.16,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,color:0xe8eef0});
    steam=new THREE.Points(sg,sm); S.add(steam); steamPos=sp;
    // 空调冷气
    const CN=40, cp=new Float32Array(CN*3);
    for(let i=0;i<CN;i++){ cp[i*3]=0.5+(Math.random()-0.5)*0.7; cp[i*3+1]=2.38; cp[i*3+2]=-3.4-Math.random()*0.5; }
    const cg=new THREE.BufferGeometry(); cg.setAttribute('position',new THREE.BufferAttribute(cp,3));
    const cm=new THREE.PointsMaterial({map:stx,size:0.09,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,color:0xbcd8e8});
    coldAir=new THREE.Points(cg,cm); S.add(coldAir);
  }
  function updateWeatherFX(dt,time){
    if(!rainObj) return;
    const rain=!!W.weatherRain;
    rainObj.material.opacity += ((rain?0.38:0)-rainObj.material.opacity)*Math.min(1,dt*1.5);
    if(rain){
      for(let i=0;i<rainPos.length/6;i++){
        const k=i*6;
        rainPos[k+1]-=dt*7.2; rainPos[k+4]-=dt*7.2;
        if(rainPos[k+1]<0.1){ const y=4.4+Math.random()*0.6; rainPos[k+1]=y; rainPos[k+4]=y-0.26; }
      }
      rainObj.geometry.attributes.position.needsUpdate=true;
    }
    // 蒸汽
    if(steam){
      const on=st.showerOn;
      steam.material.opacity += ((on?0.16:0)-steam.material.opacity)*Math.min(1,dt*1.1);
      if(on){
        for(let i=0;i<steamPos.length/3;i++){
          steamPos[i*3+1]+=dt*0.22;
          if(steamPos[i*3+1]>2.1){ steamPos[i*3+1]=0.5; steamPos[i*3]=-0.85+Math.random()*0.6; }
        }
        steam.geometry.attributes.position.needsUpdate=true;
      }
    }
    if(coldAir){
      coldAir.material.opacity += ((st.acOn?0.18:0)-coldAir.material.opacity)*Math.min(1,dt*1.2);
      if(st.acOn){
        const p=coldAir.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          p.setY(i,2.38+Math.sin(time*0.8+i)*0.03);
          p.setZ(i,p.getZ(i)+dt*0.12);
          if(p.getZ(i)>-3.05) p.setZ(i,-3.85);
        }
        p.needsUpdate=true;
      }
    }
  }

  /* ---------- 主入口 ---------- */
  IX.init=function(camera,player){
    W.camera=camera;
    S=W.scene; P=player||W.P;
    buildMosquito();
    buildWeatherFX();
    acLabel();
    st.door=false;
    if(window.SFX){
      SFX.lightHum(false);
    }
  };

  IX.use=function(id){
    if(st.sleeping){ hint('按 X 立即醒',1400); return; }
    // 躺着时不再用“再按一次”误触睡觉：睡觉只走 Z，起身只走 X
    if(P&&P.mode==='lie'){
      hint('Z 睡觉 · X 起身',1400); return;
    }
    if(P&&P.mode==='desk' && (!id || id.indexOf('desk_')===0)){ stand(st.deskStand||{x:P.pos.x,z:P.pos.z}); return; }
    if(P&&P.mode==='shower'){ leaveShower(); return; }
    if(P&&P.mode==='toilet'){ toiletStand(); return; }
    if(P&&P.mode==='wash'){ leaveSink(); return; }
    if(P&&P.mode==='pc' && id!=='laptopL1'&&id!=='laptopR2'&&id!=='laptopR1'&&id!=='chairL1'&&id!=='chairL2'&&id!=='chairGaming'){ leavePC(); return; }
    if(!id) return;

    if(id==='ceilingLight'||id==='lightSwitch'){ setCeiling(!st.ceiling); return; }
    if(id&&id.startsWith('deskLamp')){ const i=+id.slice(8); setLamp(i,!st.lamps[i]); return; }
    if(id==='bedLamp'){ setBedLamp(!st.bedLamp); return; }
    if(id==='balconyLight'){ setBalcony(!st.balcony); return; }
    if(id==='showerLight'){ setShowerLight(!st.showerLight); return; }
    if(id==='ceilingFan'||id==='fanSwitch'){ st.fanMode=(st.fanMode+1)%3; if(window.SFX) SFX.click(.6); hint(['吊扇关了','吊扇一档','吊扇二档'][st.fanMode],1400); return; }
    if(id==='roomDoor'){ toggleDoor('room'); return; }
    if(id && W.refs.annexDoors && W.refs.annexDoors[id]){ toggleAnnexDoor(id); return; }
    if(id==='balconyDoor'){ toggleDoor('balcony'); return; }
    if(id==='showerDoor'){ toggleDoor('shower'); return; }
    if(id==='window1'||id==='window'){ toggleWindow(); return; }
    if(id==='ac'||id==='acRemote'){ acCycle(); return; }
    if(/^bed[1-8]$/.test(id||'') && W.BED_LOGICAL && W.BED_LOGICAL[id]){ lieBed(id,W.BED_LOGICAL[id].level); return; }
    if(id==='ladderL'){ climbTop('bed5'); return; }
    if(id==='ladderR'){ climbTop('bed8'); return; }
    if(id.indexOf('curtain_')===0){ toggleCurtain(id.slice(8)); return; }
    if(id==='wardrobe'){ wardrobeUse(); return; }
    if(id==='fridge'){ fridgeUse(); return; }
    if(id==='snack'){ snackUse(); return; }
    if(id==='washer'){ washerUse(); return; }
    if(id==='laundry'){ if(st.washer==='open'){ washerUse(); } else { if(window.SFX) SFX.fabric(); hint('把衣服放进洗衣机要先开盖',2000); } return; }
    if(id==='laundryRod'){ toggleClothes(); return; }
    if(id==='shower'||id==='showerValve'){ enterShower(); return; }
    if(id==='tap0'||id==='tap1'){ enterSink(false); return; }
    if(id==='brush'){ enterSink(true); return; }
    if(id==='toilet'){ toiletSit(); return; }
    if(id==='laptopL1'||id==='laptopR1'||id==='laptopR2'){ usePC(id); return; }
    if(id==='phone'){ phoneUse(); return; }
    if(id==='desk_L1'||id==='desk_L2'||id==='desk_R1'||id==='desk_R2'){ deskNap(id); return; }
    if(id==='homework'){ homeworkUse(); return; }
    if(id==='dispenser'){ drink(); return; }
    if(id==='trash'){ trashUse(); return; }
    if(id==='guitar'){ guitarUse(); return; }
    if(id==='chairL1'||id==='chairL2'||id==='chairR2'||id==='chairGaming'||id==='chairWood'||(id&&id.indexOf('chair8_')===0)){ sitChair(id); return; }
    if(id==='mosquito'){ swat(); return; }
  };

  IX.escape=function(){
    if(st.sleeping) return;
    if(P&&P.mode!=='walk'){
      if(P.mode==='shower') leaveShower();
      else if(P.mode==='toilet') toiletStand();
      else if(P.mode==='wash') leaveSink();
      else if(P.mode==='pc') leavePC();
      else if(P.mode==='desk') stand(st.deskStand||{x:P.pos.x,z:P.pos.z});
      else if(P.mode==='sit') stand(st.sitStand||{x:P.pos.x,z:P.pos.z});
      else if(P.mode==='lie'){ stand(st.lieStand||{x:-0.48,z:-1.12}); } else stand({x:P.pos.x,z:P.pos.z});
      return true;
    }
    return false;
  };

  /* ---------- 屏幕上的操作按钮 ---------- */
  IX.sleep=beginSleep;
  IX.wake=wakeNow;
  IX.actions=function(id){
    const a=[];
    const add=(key,label,sub,fn)=>a.push({key,label,sub:sub||'',fn});
    if(st.sleeping){
      add('X','立即醒','回到床边',wakeNow);
      return a;
    }
    if(st.sleepPending){
      add('X','取消睡觉','还没睡着',wakeNow);
      return a;
    }
    if(P&&P.mode==='lie'){
      add('Z','睡觉','1.2 秒后入睡',beginSleep);
      add('X','起身','回床边',wakeNow);
      add('C','拉 / 收床帘','当前床位',()=>toggleCurtain(st.lieBedId||'bed1'));
      add('B',st.blanket[st.lieBedId]?'掀开被子':'盖好被子','当前床位',()=>toggleBlanket(st.lieBedId||'bed1'));
      return a;
    }
    if(P&&P.mode!=='walk'){
      const labels={shower:'离开淋浴',toilet:'起身',wash:'离开洗手台',pc:'离开电脑',desk:'起身',sit:'起身'};
      add('X',labels[P.mode]||'起身','离开当前姿势',wakeNow);
    }
    const bedMap={bed1:{bot:'bed1',top:'bed5'},bed2:{bot:'bed2',top:'bed6'},bed7:{bot:'bed3',top:'bed7'},bed8:{bot:'bed4',top:'bed8'}};
    const bed=bedMap[id]||null;
    const chair=/^chair/.test(id||'');
    if(id==='ladderL'||id==='ladderR'){
      const front=id==='ladderL'?'bed5':'bed8', rear=id==='ladderL'?'bed6':'bed7';
      add('F','爬上铺（前）','同侧两床中间的爬梯',()=>climbTop(front));
      add('G','爬上铺（后）','同侧两床中间的爬梯',()=>climbTop(rear));
    } else if(id&&bed){
      add('Z','躺下铺','下铺',()=>lieBed(bed.bot,'bot'));
      add('F','爬上铺','上铺',()=>climbTop(bed.top));
      add('C','拉 / 收下铺床帘','下铺',()=>toggleCurtain(bed.bot));
      add('B',st.blanket[bed.bot]?'掀开下铺被子':'盖好下铺被子','下铺',()=>toggleBlanket(bed.bot));
      add('G',st.blanket[bed.top]?'掀开上铺被子':'盖好上铺被子','上铺',()=>toggleBlanket(bed.top));
    } else if(id&&id.indexOf('curtain_')===0){
      add('F','拉 / 收床帘','床帘',()=>toggleCurtain(id.slice(8)));
    } else if(id&&chair){
      const seated=P&&P.mode==='sit'&&st.sitting===id;
      add('C',seated?'站起':'坐下',seated?'离开椅子':'椅子',()=>sitChair(id));
    } else if(id==='toilet'){
      add('F','蹲下','蹲便器',()=>toiletSit());
    } else if(id==='shower'||id==='showerValve'){
      add('F','打开淋浴','顶喷 / 手持',()=>enterShower());
    } else if(id==='tap0'||id==='tap1'||id==='brush'){
      add('F','洗手','水龙头',()=>enterSink(false));
      add('G','刷牙','牙刷杯',()=>enterSink(true));
    } else if(id==='washer'){
      const wl=st.washer==='idle'?'打开洗衣机':(st.washer==='open'?'启动洗衣':'取出衣服');
      add('F',wl,'洗衣机',()=>washerUse());
      add('G','晾 / 收衣服','晾衣杆',()=>toggleClothes());
    } else if(id==='laundryRod'){
      add('F','晾 / 收衣服','晾衣杆',()=>toggleClothes());
    } else if(id==='laundry'){
      add('F','把衣服放进洗衣机','洗衣篮',()=>IX.use('laundry'));
    } else if(id==='monitorL2'){
      add('F','看显示器','停在报错那一行',()=>hint('代码还停在报错那一行',1800));
    } else if(id==='tablet'){
      add('F','拿起平板','只剩一点电',()=>hint('平板只剩 3% 电',1600));
    } else if(id==='roomDoor'||id==='balconyDoor'||id==='showerDoor'){
      add('F',id==='roomDoor'?(st.door?'关门':'开门'):(st[id.replace('Door','')+'Door']?'推回去':'推开'),'推拉 / 开合',()=>IX.use(id));
    } else if(id && W.refs.annexDoors && W.refs.annexDoors[id]){
      const d=W.refs.annexDoors[id];
      add('F',d.open?'关门':'开门','邻居宿舍门',()=>toggleAnnexDoor(id));
    } else if(id==='laptopL1'||id==='laptopR1'||id==='laptopR2'){
      add('F','用电脑','坐下写代码',()=>usePC(id));
    } else if(id==='desk_L1'||id==='desk_L2'||id==='desk_R1'||id==='desk_R2'){
      add('F','趴一会儿','桌面',()=>deskNap(id));
    } else if(id==='ceilingLight'||id==='lightSwitch'){
      add('F',st.ceiling?'关顶灯':'开顶灯','顶灯',()=>setCeiling(!st.ceiling));
    } else if(id==='bedLamp'){
      add('F',st.bedLamp?'关床头灯':'开床头灯','床头灯',()=>setBedLamp(!st.bedLamp));
    } else if(id&&id.indexOf('deskLamp')===0){
      const i=+id.slice(8);
      add('F',st.lamps[i]?'关台灯':'开台灯','台灯',()=>setLamp(i,!st.lamps[i]));
    } else if(id==='balconyLight'){
      add('F',st.balcony?'关阳台灯':'开阳台灯','阳台灯',()=>setBalcony(!st.balcony));
    } else if(id==='showerLight'){
      add('F',st.showerLight?'关卫浴灯':'开卫浴灯','洗手间灯',()=>setShowerLight(!st.showerLight));
    } else if(id==='ac'||id==='acRemote'){
      add('F',st.acOn?('空调 '+st.acTemp+'°C'):'开空调','循环切换',()=>acCycle());
    } else if(id==='ceilingFan'||id==='fanSwitch'){
      add('F','吊扇'+['关','一档','二档'][st.fanMode],'切换档位',()=>{ st.fanMode=(st.fanMode+1)%3; if(window.SFX) SFX.click(.6); hint(['吊扇关了','吊扇一档','吊扇二档'][st.fanMode],1400); });
    } else if(id==='window1'||id==='window'){
      add('F',st.window?'关窗':'开窗','推拉窗',()=>toggleWindow());
    } else if(id==='wardrobe'){ add('F','打开 / 关上衣柜','衣柜',()=>wardrobeUse()); }
    else if(id==='fridge'){ add('F','打开 / 关上冰箱','冰箱',()=>fridgeUse()); }
    else if(id==='snack'){ add('F','翻衣柜找吃的','零食',()=>snackUse()); }
    else if(id==='phone'){ add('F',st.phoneOn?'锁屏':'看手机','手机',()=>phoneUse()); }
    else if(id==='homework'){ add('F','看作业','概率论',()=>homeworkUse()); }
    else if(id==='dispenser'){ add('F','接一杯水','饮水机',()=>drink()); }
    else if(id==='trash'){ add('F','扔个纸团','垃圾桶',()=>trashUse()); }
    else if(id==='guitar'){ add('F','拨两下吉他','吉他',()=>guitarUse()); }
    else if(id==='mosquito'){ add('F','拍蚊子','蚊子',()=>swat()); }
    else if(id){
      add('F','使用','当前物件',()=>IX.use(id));
    }

    // 全局快捷按钮：每盏灯/风扇/空调都有自己的键，不用 F 一个键包办
    add('1',st.ceiling?'关顶灯':'开顶灯','顶灯',()=>setCeiling(!st.ceiling));
    add('2','吊扇'+['关','一档','二档'][st.fanMode],'换档',()=>{ st.fanMode=(st.fanMode+1)%3; if(window.SFX) SFX.click(.6); hint(['吊扇关了','吊扇一档','吊扇二档'][st.fanMode],1400); });
    add('3',st.acOn?('空调 '+st.acTemp+'°C'):'开空调','循环',()=>acCycle());
    add('4',st.balcony?'关阳台灯':'开阳台灯','阳台',()=>setBalcony(!st.balcony));
    add('5',st.showerLight?'关卫浴灯':'开卫浴灯','洗手间',()=>setShowerLight(!st.showerLight));
    return a;
  };

  IX.tick=function(dt,time){
    if(pose.active){
      pose.t+=dt;
      const k=Math.min(1,pose.t/pose.dur);
      const e=1-Math.pow(1-k,3);
      if(P){
        P.pos.x=pose.f.x+(pose.to.x-pose.f.x)*e;
        P.pos.z=pose.f.z+(pose.to.z-pose.f.z)*e;
        P.eye=pose.f.eye+(pose.to.eye-pose.f.eye)*e;
      }
      if(k>=1) pose.active=false;
    }
    updateDoors(dt);
    if(W.refs.annexDoors){
      Object.keys(W.refs.annexDoors).forEach(id=>{
        const d=W.refs.annexDoors[id];
        const target=d.open?d.dir*1.46:0;
        d.angle += (target-d.angle)*Math.min(1,dt*6.5);
        d.group.rotation.y=d.angle;
      });
    }
    updateCurtains(dt);
    updateFan(dt,time);
    updateTemp(dt);
    updateWasher(dt);
    updateWeatherFX(dt,time);
    updateMosquito(dt,time);
    // 衣柜门
    if(W.refs.wardrobeDoors){
      W.refs.wardrobeDoors.forEach((d,i)=>{
        const t=st.wardrobe?d.dir*1.5:0;
        d.h.rotation.y += (t-d.h.rotation.y)*Math.min(1,dt*6);
      });
    }
    if(W.refs.fridgeDoor){
      const t=st.fridge?-1.35:0;
      W.refs.fridgeDoor.rotation.y += (t-W.refs.fridgeDoor.rotation.y)*Math.min(1,dt*7);
    }
    // 推拉窗：开窗时右扇滑到左扇后面
    if(W.refs.winSashes){
      W.refs.winSashes.forEach(s=>{
        const t=st.window?s.open:s.base;
        s.mesh.position.x += (t-s.mesh.position.x)*Math.min(1,dt*6);
      });
    }
    // 灯管/灯泡的自发光
    if(W.refs.ceilingTube) W.refs.ceilingTube.material.color.setHex(st.ceiling?0xf4f7ea:0x707269);
    // 睡眠时房间更黑
    if(st.sleeping){
      if(W.refs.ceilingLight) W.refs.ceilingLight.intensity=Math.max(0,W.refs.ceilingLight.intensity-dt*2);
    }
    st.mode=P?P.mode:'walk';
  };

  IX.blocks=blocks;
  IX.go=go;
  IX.stand=stand;
  IX.acLabel=acLabel;
  IX.leaveAll=function(){
    st.showerOn=false;st.tap=-1;st.acOn=false;st.fanMode=0;
    if(window.SFX){SFX.shower(false);SFX.water(false);SFX.ac(false);SFX.fan(false);SFX.rain(false);}
  };
  IX.state=st;
})();

