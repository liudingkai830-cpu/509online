/* 509 —— 套间交互：双卫浴、双人洗漱台、8 床睡眠、共享爬梯、被子和床帘。 */
(function(){
  const W=window.WORLD;
  const SFX=window.SFX||{};
  const S={
    mode:'walk', sleeping:false, sleepPending:false, pendingAt:0,
    lieBed:null, lieTop:false, stand:null,
    sitChair:null, wash:false, upperSide:null, cloth:true,
    blanket:{}, curtains:{}, doors:{}, lights:{main:true,corridor:true,desk:true,bath:true},
    ac:1, time:0, lastHint:0
  };
  const IX={state:S};
  W.IX=IX;
  let camera=null, P=null, fade=null;
  const BED={};
  (W.BED_DEFS||[]).forEach(b=>BED[b.id]=b);

  function toast(text,ms){
    if(window.HINT) window.HINT.show(text,ms||1900);
  }
  function emit(){
    try{ window.dispatchEvent(new Event('ixchange')); }catch(e){}
  }
  function setFade(opacity,ms){
    if(!fade) fade=document.getElementById('fade');
    if(!fade) return;
    fade.style.transition='opacity '+(ms||450)+'ms ease';
    fade.style.opacity=String(opacity);
  }
  function modeWalk(x,z,eye,yaw,pitch){
    S.mode='walk'; S.sleeping=false; S.sleepPending=false; S.wash=false; S.sitChair=null; S.upperSide=null;
    if(P){
      P.mode='walk'; P.locked=false; P.pos.x=x; P.pos.z=z;
      P.eye=eye===undefined?1.62:eye;
      if(yaw!==undefined) P.yaw=yaw;
      if(pitch!==undefined) P.pitch=pitch;
      P.jumpY=0; P.jumpVy=0; P.jumpGround=true;
    }
    setFade(0,260);
    emit();
  }
  function refDoor(id){ return W.refs.doors && W.refs.doors[id]; }
  function refCurtain(id){ return W.refs.curtains && W.refs.curtains[id]; }
  function bedById(id){ return W.refs.beds && W.refs.beds[id]; }

  function toggleDoor(id){
    const d=refDoor(id); if(!d) return;
    d.state=!d.state;
    S.doors[id]=d.state;
    toast(d.state?'门开了':'门关上了',1300);
    try{ if(SFX.paper) SFX.paper(); }catch(e){}
    emit();
  }
  function setCurtain(id,open){
    const c=refCurtain(id); if(!c) return;
    c.state=open!==undefined?!!open:!c.state;
    S.curtains[id]=c.state;
    toast(c.state?'床帘拉开了一点':'床帘拉上了',1200);
    emit();
  }
  function toggleBlanket(id){
    const g=W.refs.bedBlankets && W.refs.bedBlankets[id];
    if(!g) return;
    const covered=S.blanket[id]!==false;
    S.blanket[id]=!covered;
    const list=g.userData.duvet||[];
    list.forEach(m=>{ m.visible=!covered; });
    toast(!covered?'被子盖好了':'被子掀到脚边了',1500);
    emit();
  }

  function lieBed(id){
    const d=bedById(id); if(!d) return;
    const def=d.def;
    if(def.level==='top' && S.mode!=='upper'){
      toast('上铺要走到同侧两床中间的梯子，按 G 爬上去',2300);
      return;
    }
    S.lieBed=id; S.lieTop=def.level==='top'; S.sleeping=false; S.sleepPending=false;
    S.mode='lie'; S.sitChair=null; S.wash=false;
    const side=def.side, zc=def.z;
    P.mode='lie'; P.locked=true;
    P.pos.x=side*2.90; P.pos.z=zc-0.56;
    P.eye=(def.level==='top'?1.73:0.68)+0.30;
    P.yaw=Math.PI;
    P.pitch=-0.08;
    if(S.blanket[id]===false) toggleBlanket(id);
    toast('躺下了 · Z 睡觉 · B 盖/掀被 · C 床帘 · X 起身',2600);
    emit();
  }

  function sleepNow(){
    if(!S.lieBed) return;
    S.sleepPending=false; S.sleeping=true; S.mode='lie'; P.locked=true;
    P.pitch=1.28; P.eye=(S.lieTop?1.73:0.68)+0.28;
    setFade(1,850);
    toast('睡了 · 按 X 立即醒',3000);
    try{ if(SFX.fan) SFX.fan(true); }catch(e){}
    emit();
  }

  function wake(){
    if(S.sleeping){
      S.sleeping=false; S.sleepPending=false;
      setFade(0,150);
      const side=S.lieTop? (S.lieBed&&BED[S.lieBed]?BED[S.lieBed].side:1):1;
      if(S.lieTop){
        S.mode='upper'; P.mode='upper'; P.locked=true;
        P.pos.x=side*2.54; P.pos.z=-7.80; P.eye=2.36;
        P.yaw=0; P.pitch=-0.08;
        toast('醒了 · 转向前/后上铺，或按 G 下梯',2200);
      } else {
        const d=S.lieBed&&BED[S.lieBed]; 
        modeWalk(d?d.side*1.92:0, d?d.z:0, 1.62, d&&d.side<0?-Math.PI/2:Math.PI/2, 0);
        toast('醒了 · 早上好',1800);
      }
      W.forceHour=7.05;
      try{ if(SFX.fan) SFX.fan(false); }catch(e){}
      emit();
      return;
    }
    if(S.sleepPending){ S.sleepPending=false; toast('取消睡觉，继续躺着',1300); emit(); return; }
    if(S.mode==='lie'){ standFromLie(); return; }
    if(S.mode==='sit' || S.mode==='wash' || S.mode==='upper'){ IX.escape(); return; }
  }

  function standFromLie(){
    const d=S.lieBed&&BED[S.lieBed];
    if(!d){ modeWalk(0,3.0); return; }
    if(S.lieTop){
      S.mode='upper'; P.mode='upper'; P.locked=true;
      P.pos.x=d.side*2.54; P.pos.z=-7.80; P.eye=2.36;
      P.yaw=0; P.pitch=-0.08;
      toast('在上铺平台 · 转向前/后上铺按 Z，G 下梯',2000);
    } else {
      modeWalk(d.side*1.92,d.z,1.62,d.side<0?-Math.PI/2:Math.PI/2,0);
      toast('起来了',1000);
    }
    S.lieBed=null; S.lieTop=false;
    emit();
  }

  function climb(id){
    const side=id==='ladderL'?-1:1;
    S.mode='upper'; S.upperSide=side; S.lieBed=null; S.sleeping=false;
    P.mode='upper'; P.locked=true; P.pos.x=side*2.54; P.pos.z=-7.80; P.eye=2.36;
    P.yaw=0; P.pitch=-0.08;
    toast('上来了 · 转向前/后上铺按 Z，G 下梯',2800);
    try{ if(SFX.step) SFX.step(true); }catch(e){}
    emit();
  }
  function descendLadder(){
    const side=S.upperSide||1;
    modeWalk(side*1.88,-7.80,1.62,side<0?-Math.PI/2:Math.PI/2,0);
    toast('下梯了',1200);
  }

  function sitChair(id){
    const c=W.refs.chairs && W.refs.chairs[id]; if(!c) return;
    S.mode='sit'; S.sitChair=id; S.sleeping=false; S.sleepPending=false;
    P.mode='sit'; P.locked=true; P.pos.x=c.x; P.pos.z=c.z; P.eye=1.24;
    P.yaw=c.yaw; P.pitch=-0.03;
    toast('坐下了 · C 或 X 起身',1600);
    emit();
  }
  function standChair(){
    const c=S.sitChair&&W.refs.chairs[S.sitChair];
    if(c){ modeWalk(c.x+(c.x<0?0.55:-0.55),c.z,1.62,c.yaw,0); }
    else modeWalk(0,1.5);
    toast('起来了',900);
  }
  function startWash(){
    S.mode='wash'; S.wash=true;
    P.mode='wash'; P.locked=true; P.pos.x=2.25; P.pos.z=-0.96; P.eye=1.62;
    P.yaw=-Math.PI/2; P.pitch=-0.34;
    toast('双人洗漱台 · X 离开',1900);
    emit();
  }
  function stopWash(){
    S.mode='walk'; S.wash=false;
    modeWalk(2.26,-0.96,1.62,-Math.PI/2,0);
    toast('洗好了',1000);
  }
  function toggleAC(){
    S.ac=(S.ac+1)%3;
    toast(S.ac===0?'空调关掉了':('空调 '+ (S.ac===1?'26° 制冷':'24° 除湿')),1500);
    emit();
  }
  function toggleLight(kind){
    if(kind==='1'){
      S.lights.main=!S.lights.main;
      if(W.refs.ceilingLight) W.refs.ceilingLight.intensity=S.lights.main?0.82:0.02;
      if(W.refs.ceilingTube) W.refs.ceilingTube.material.emissiveIntensity=S.lights.main?0.75:0.02;
      toast(S.lights.main?'顶灯打开了':'顶灯关掉了',1100);
    } else if(kind==='2'){
      S.lights.corridor=!S.lights.corridor;
      (W.refs.corridorLights||[]).forEach(l=>l.intensity=S.lights.corridor?0.46:0.02);
      if(W.refs.corridorCentrepiece) W.refs.corridorCentrepiece.intensity=S.lights.corridor?0.26:0.01;
      toast(S.lights.corridor?'走廊灯打开了':'走廊灯关掉了',1100);
    } else if(kind==='3'){
      S.lights.desk=!S.lights.desk;
      (W.refs.deskLights||[]).forEach(l=>l.intensity=S.lights.desk?0.16:0.01);
      toast(S.lights.desk?'台灯打开了':'台灯关掉了',1100);
    } else if(kind==='4'){
      S.lights.bath=!S.lights.bath;
      (W.refs.bathLights||[]).forEach(l=>l.intensity=S.lights.bath?0.34:0.01);
      toast(S.lights.bath?'卫浴灯打开了':'卫浴灯关掉了',1100);
    } else if(kind==='5') toggleAC();
    emit();
  }

  IX.init=function(cam,p){
    camera=cam; P=p; fade=document.getElementById('fade');
    if(W.refs.doors){
      for(const id in W.refs.doors){
        const d=W.refs.doors[id];
        d.state=false;
        if(d.type==='hinge') d.pivot.rotation.y=d.closed;
        else if(d.type==='slideZ') d.mesh.position.z=d.closedZ;
        S.doors[id]=false;
      }
    }
    if(W.refs.curtains){
      for(const id in W.refs.curtains) S.curtains[id]=!!W.refs.curtains[id].state;
    }
    (W.BED_DEFS||[]).forEach(b=>S.blanket[b.id]=true);
    if(W.refs.bedBlankets){
      for(const id in W.refs.bedBlankets){
        const list=W.refs.bedBlankets[id].userData.duvet||[];
        list.forEach(m=>m.visible=true);
      }
    }
    setFade(0,1);
  };

  IX.escape=function(){
    if(S.sleeping){ wake(); return; }
    if(S.mode==='lie'){ standFromLie(); return; }
    if(S.mode==='sit'){ standChair(); return; }
    if(S.mode==='wash'){ stopWash(); return; }
    if(S.mode==='upper'){ descendLadder(); return; }
    if(S.mode==='sleepPending'){ S.sleepPending=false; emit(); }
  };

  IX.wake=wake;
  IX.sleep=sleepNow;
  IX.go=undefined;

  IX.tick=function(dt,t){
    S.time=t;
    if(S.sleepPending && t-S.pendingAt>1.45){
      S.sleepPending=false; toast('没有按 Z 确认，继续躺着',1500); emit();
    }
    if(W.refs.doors){
      for(const id in W.refs.doors){
        const d=W.refs.doors[id];
        if(d.type==='hinge'){
          const target=d.state?d.open:d.closed;
          d.pivot.rotation.y += (target-d.pivot.rotation.y)*Math.min(1,dt*5.2);
        } else if(d.type==='slideZ'){
          const target=d.state?d.openZ:d.closedZ;
          d.mesh.position.z += (target-d.mesh.position.z)*Math.min(1,dt*7);
        }
      }
    }
    if(W.refs.curtains){
      for(const id in W.refs.curtains){
        const c=W.refs.curtains[id];
        const target=c.state?c.openZ:c.closedZ;
        c.mesh.position.z += (target-c.mesh.position.z)*Math.min(1,dt*5.5);
        const s=c.state?0.18:1;
        c.mesh.scale.x += (s-c.mesh.scale.x)*Math.min(1,dt*6);
      }
    }
  };

  IX.blocks=function(){
    const out=[];
    function blockDoor(id,x0,x1,z0,z1){
      const d=refDoor(id);
      if(d && !d.state) out.push({x0:x0,x1:x1,z0:z0,z1:z1,minY:0,maxY:2.2});
    }
    blockDoor('door_509',-0.5,0.5,3.14,3.28);
    blockDoor('door_inner',-0.5,0.5,-0.28,-0.12);
    (W.NEIGHBORS||[]).forEach(n=>blockDoor('door_'+n.id,n.doorX-0.48,n.doorX+0.48,3.14,3.28));
    W.BATHS.forEach(b=>blockDoor('door_'+b.id,-3.44,-3.30,b.doorZ0-0.02,b.doorZ1+0.02));
    return out;
  };

  function action(k,label,sub,fn){ return {key:k,label:label,sub:sub,fn:fn}; }

  IX.actions=function(id){
    const list=[];
    if(S.sleeping){
      return [action('X','立即醒','马上起身',wake)];
    }
    if(S.sleepPending){
      list.push(action('Z','确认睡觉','按第二下才睡',sleepNow));
      list.push(action('X','不睡了','取消',wake));
      if(S.lieBed) list.push(action('B',S.blanket[S.lieBed]===false?'盖被子':'掀被子','B 被',()=>toggleBlanket(S.lieBed)));
      if(S.lieBed) list.push(action('C',S.curtains[S.lieBed]?'拉床帘':'收床帘','C 床帘',()=>setCurtain(S.lieBed)));
      return list;
    }
    if(S.mode==='lie'){
      const b=S.lieBed;
      list.push(action('Z','睡觉','只有 Z 会睡',()=>{ S.sleepPending=true; S.pendingAt=S.time; toast('再按一次 Z 确认睡觉（X 随时取消）',2200); emit(); }));
      list.push(action('B',S.blanket[b]===false?'盖被子':'掀被子','B 被',()=>toggleBlanket(b)));
      list.push(action('C',S.curtains[b]?'拉床帘':'收床帘','C 床帘',()=>setCurtain(b)));
      list.push(action('X','起身','退出躺姿',wake));
      return list;
    }
    if(S.mode==='sit'){
      list.push(action('C','站起来','离开椅子',standChair));
      list.push(action('X','站起来','离开椅子',standChair));
      return list;
    }
    if(S.mode==='wash'){
      list.push(action('X','离开洗漱台','',stopWash));
      return list;
    }
    if(S.mode==='upper'){
      const side=S.upperSide||1;
      const rear=(W.BED_DEFS||[]).find(b=>b.side===side && b.level==='top' && b.z<-8);
      const front=(W.BED_DEFS||[]).find(b=>b.side===side && b.level==='top' && b.z>-8);
      const facingRear=Math.cos(P?P.yaw:0)>0;
      const target=facingRear?rear:front;
      if(target) list.push(action('Z','躺'+(facingRear?'后':'前')+'侧上铺','上铺',()=>lieBed(target.id)));
      list.push(action('G','下梯','回到地面',descendLadder));
      return list;
    }
    // 普通第一人称：目标物件
    if(id){
      if(BED[id]){
        const b=BED[id];
        if(b.level==='bottom'){
          list.push(action('Z','躺下','下铺',()=>lieBed(id)));
          list.push(action('C',S.curtains[id]?'拉床帘':'收床帘','C 床帘',()=>setCurtain(id)));
        } else {
          list.push(action('G','爬梯','上铺',()=>climb(id.startsWith('bed')?'ladder'+(b.side<0?'L':'R'):'ladderR')));
          list.push(action('C',S.curtains[id]?'拉床帘':'收床帘','C 床帘',()=>setCurtain(id)));
        }
        return list;
      }
      if(id.indexOf('curtain_')===0){
        const bid=id.slice(8);
        list.push(action('C',S.curtains[bid]?'拉床帘':'收床帘','C 床帘',()=>setCurtain(bid)));
        return list;
      }
      if(id.indexOf('door_')===0){
        const d=refDoor(id);
        list.push(action('F',d&&d.state?'关门':'开门','F 门',()=>toggleDoor(id)));
        return list;
      }
      if(id==='ladderL'||id==='ladderR'){
        list.push(action('G','爬梯','爬到上铺平台',()=>climb(id)));
        return list;
      }
      if(id==='washbasin'){
        list.push(action('F','洗手','双人台盆',startWash));
        return list;
      }
      if(id==='ac'){
        list.push(action('F','调空调',S.ac===0?'关':'26°',toggleAC));
        return list;
      }
      if(id.indexOf('chair')===0){
        list.push(action('C','坐下','C 坐椅',()=>sitChair(id)));
        return list;
      }
      if(id.indexOf('desk')===0){
        const chair='chair'+id.slice(4);
        list.push(action('C','坐下学习','书桌',()=>sitChair(chair)));
        return list;
      }
    }
    return list.concat(lightActions());
  };

  function lightActions(){
    return [
      action('1',S.lights.main?'关顶灯':'开顶灯','灯',()=>toggleLight('1')),
      action('2',S.lights.corridor?'关走廊灯':'开走廊灯','灯',()=>toggleLight('2')),
      action('3',S.lights.desk?'关台灯':'开台灯','灯',()=>toggleLight('3')),
      action('4',S.lights.bath?'关卫浴灯':'开卫浴灯','灯',()=>toggleLight('4')),
      action('5','空调','26°/关',toggleLight)
    ];
  }

  IX.use=function(id){
    if(!id) return;
    if(S.sleeping){ wake(); return; }
    if(BED[id]){ lieBed(id); return; }
    if(id.indexOf('curtain_')===0){ setCurtain(id.slice(8)); return; }
    if(id.indexOf('door_')===0){ toggleDoor(id); return; }
    if(id==='ladderL'||id==='ladderR'){ climb(id); return; }
    if(id==='washbasin'){ startWash(); return; }
    if(id==='ac'){ toggleAC(); return; }
    if(id.indexOf('chair')===0){ sitChair(id); return; }
    if(id.indexOf('desk')===0){ sitChair('chair'+id.slice(4)); return; }
  };

})();

