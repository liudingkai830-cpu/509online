/* 509 —— 床、桌、柜、椅子和所有乱七八糟的日常物件。 */
(function(){
  const W=window.WORLD, M=W.mats, T=window.TEX;
  let S=null;
  const box=W.box, plane=W.plane, cyl=W.cyl, std=W.std;

  function pick(o,id,a){ W.pick(o,id,a); return o; }
  W.addSuitcase=addSuitcase;
  function numTex(n){
    const c=document.createElement('canvas'); c.width=128;c.height=128;
    const x=c.getContext('2d');
    x.clearRect(0,0,128,128);
    x.fillStyle='#2d6f9e'; x.beginPath(); x.arc(64,64,58,0,7); x.fill();
    x.strokeStyle='#e8eef2'; x.lineWidth=4; x.beginPath(); x.arc(64,64,52,0,7); x.stroke();
    x.fillStyle='#f4f7f8'; x.font='700 68px "Helvetica Neue",Arial'; x.textAlign='center'; x.fillText(String(n),64,88);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
  }
  function kbTex(){
    const c=document.createElement('canvas'); c.width=512;c.height=192;
    const x=c.getContext('2d'); x.fillStyle='#232528'; x.fillRect(0,0,512,192);
    for(let r=0;r<5;r++) for(let k=0;k<14;k++){
      const v=48+Math.random()*10|0;
      x.fillStyle=`rgb(${v},${v+2},${v+3})`;
      x.fillRect(8+k*36,12+r*35,30,26);
      x.fillStyle='rgba(210,210,205,.18)'; x.fillRect(9+k*36,13+r*35,28,4);
    }
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
  }
  const KB=kbTex();

  /* ================= 床 ================= */
  function buildBunk(cx,cz0,side,cfg){
    const S=W.scene;
    const g=new THREE.Group(); g.position.set(0,0,0); S.add(g);
    const cnt=0;
    const z0=cz0, z1=cz0+2.0;
    const x0=side<0?-1.70:0.78, x1=side<0?-0.78:1.70;
    const rail=M.steel;
    const post=0.042;
    // 立柱
    [[x0+0.03,z0+0.04],[x0+0.03,z1-0.04],[x1-0.03,z0+0.04],[x1-0.03,z1-0.04]].forEach(p=>{
      box(g,post,2.02,post,rail,p[0],1.01,p[1]);
    });
    // 横梁
    [0.40,1.66].forEach(y=>{
      box(g,x1-x0-0.02,0.035,0.035,rail,(x0+x1)/2,y,z0+0.04);
      box(g,x1-x0-0.02,0.035,0.035,rail,(x0+x1)/2,y,z1-0.04);
      box(g,0.035,0.035,2.0-0.06,rail,x0+0.03,y,(z0+z1)/2);
      box(g,0.035,0.035,2.0-0.06,rail,x1-0.03,y,(z0+z1)/2);
    });
    // 床板
    box(g,x1-x0-0.06,0.05,1.92,M.woodMid,(x0+x1)/2,1.655,(z0+z1)/2);
    box(g,x1-x0-0.06,0.05,1.92,M.woodMid,(x0+x1)/2,0.385,(z0+z1)/2);
    // 床垫
    const mx=(x0+x1)/2;
    box(g,x1-x0-0.08,0.10,1.88,M.mattress,mx,1.735,(z0+z1)/2);
    box(g,x1-x0-0.08,0.10,1.88,M.mattress,mx,0.465,(z0+z1)/2);
    // 上铺护栏
    box(g,0.03,0.30,1.60,M.steel,x1-0.03,1.86,z0+1.0);
    box(g,0.03,0.04,1.60,M.steel,x1-0.03,2.0,z0+1.0);
    // 原来每张床铺尾各有一把小爬梯；现在按用户要求改成同侧两床中间的一把公共直立梯（在 annex.js 中补），
    // 这里不再重复生成铺尾梯，避免一个床区出现两套梯子。

    // 铺上的被子 / 枕头
    const bedding=cfg.bedding;
    const topY=1.80, botY=0.53;
    const topBed=addBedding(g,mx,z0+0.95,topY,cfg.topColor,cfg.plaid,cfg.pillowTop);
    const botBed=addBedding(g,mx,z0+0.95,botY+0.01,cfg.botColor,cfg.plaid,cfg.pillowBot);
    W.refs.bedBedding=W.refs.bedBedding||{};
    W.refs.bedBedding[cfg.id+'_top']=topBed;
    W.refs.bedBedding[cfg.id+'_bot']=botBed;
    // 床帘：走道一侧 + 铺尾 + 顶
    const cg=new THREE.Group(); g.add(cg);
    const curtainMat=cfg.star? M.fabricStar : M.fabricGrey;
    const panelW=1.94;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(panelW,1.10,24,10),curtainMat);
    // 面板沿 z 展开，锚在床头，开门时向床头收
    panel.geometry.translate(panelW/2,0,0);
    panel.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    panel.position.set(side<0?x1-0.015:x0+0.015,1.12,z0+0.03);
    displaceCloth(panel,0.026,0.02); panel.castShadow=true; cg.add(panel);
    const panelTop=panel.clone(); panelTop.position.y=1.885; panelTop.scale.y=0.62; cg.add(panelTop);
    // 原来的白色床帘边条与帘面完全共面，会 z-fighting 成一条闪动的白杆，已取消
    // 铺尾帘
    const foot=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0-0.04,1.10,8,8),curtainMat);
    foot.position.set(mx,1.12,z1-0.03);
    displaceCloth(foot,0.02,0.018); foot.castShadow=true; cg.add(foot);
    const footTop=foot.clone(); footTop.position.y=1.885; footTop.scale.y=0.62; cg.add(footTop);
    // 顶篷
    const canopy=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0-0.04,1.96),curtainMat);
    canopy.rotation.x=-Math.PI/2; canopy.position.set(mx,2.025,z0+1.0); cg.add(canopy);
    // 拉链口（1号床开一条缝）
    if(cfg.openCurtain){
      panel.scale.x=0.55;
      panelTop.scale.x=0.55;
    }
    // 床帘拉绳
    box(cg,0.008,0.008,0.10,M.cream,side<0?x1+0.01:x0-0.01,1.55,z0+0.35);
    // 号码牌
    const numY=[cfg.botNum,cfg.topNum];
    [1.85,0.98].forEach((yy,i)=>{
      const mat=new THREE.MeshBasicMaterial({map:numTex(numY[i]),transparent:true});
      const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.085,0.085),mat);
      pl.position.set(side<0?x1+0.028:x0-0.028,yy,z1-0.08);
      pl.rotation.y=side<0?Math.PI/2:-Math.PI/2;
      g.add(pl);
    });
    // 床架上的毛巾、衣服
    if(cfg.towels){
      addHangingTowel(g,side<0?x1+0.02:x0-0.02,1.20,z0+0.55,side,M.towelG,0.22,0.55);
      addHangingTowel(g,side<0?x1+0.02:x0-0.02,1.20,z0+0.84,side,M.towelD,0.20,0.50);
    }
    if(cfg.clothes){
      addHangingShirt(g,side<0?x1+0.06:x0-0.06,1.50,z0+0.32,side,cfg.clothes,0.42,0.55);
    }
    // 床下：箱子、鞋、盆
    if(cfg.under){
      box(g,0.46,0.34,0.40,M.cardboard,x0+0.26,0.17,z0+0.55,0.06);
      box(g,0.38,0.26,0.34,M.cardboard,x0+0.25,0.13,z0+1.02,-0.08);
      if(cfg.under==='suitcase') addSuitcase(g,x0+0.30,0,z0+1.35,0.40,0.55,0.24,0x2b3036,0.1);
    }
    // 收纳篮 / 书本
    if(cfg.caddy){
      box(g,x1-x0-0.1,0.045,0.34,M.steelLight,mx,1.70,z0+0.22);
      box(g,0.26,0.16,0.08,std({color:0x2e3b50,roughness:.7}),mx-0.2,1.79,z0+0.22);
      cyl(g,0.035,0.035,0.09,10,std({color:0xd8d3c4,roughness:.5}),mx+0.24,1.755,z0+0.22);
    }
    // 牌子 / 挂钩
    box(g,0.02,0.06,0.02,M.cream,side<0?x1+0.02:x0-0.02,1.55,z0+0.10);

    W.solid(x0-0.02,x1+0.02,z0,z1);
    W.refs['bed_'+cfg.id]=g;
    W.refs['bedCurtain_'+cfg.id]=panel;
    W.refs['bedCurtainTop_'+cfg.id]=panelTop;
    W.refs['bedFootCurtain_'+cfg.id]=foot;
    W.refs['bedFootCurtainTop_'+cfg.id]=footTop;
    W.refs['bedPanelBase_'+cfg.id]={panel,panelTop,foot,footTop};
    pick(g,cfg.id,new THREE.Vector3(side<0?x1+0.12:x0-0.12,1.2,z0+1.0));
    // 床帘本身可以拉合
    pick(panel,'curtain_'+cfg.id,new THREE.Vector3(side<0?x1-0.02:x0+0.02,1.15,z0+1.02));
    return g;
  }
  function displaceCloth(mesh,amp,freq){
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i);
      p.setZ(i, Math.sin(x*freq*7+y*2)*amp + Math.cos(x*3.1)*amp*0.4);
    }
    p.needsUpdate=true; mesh.geometry.computeVertexNormals();
  }
  function addBedding(g,mx,z,y,color,plaid,pillow){
    const duvetMat=plaid?M.plaid:std({color:color,roughness:.95});
    const duvet=new THREE.Mesh(new THREE.BoxGeometry(0.86,0.075,1.34), duvetMat);
    duvet.position.set(mx,y+0.06,z+0.22); duvet.castShadow=true; duvet.receiveShadow=true; g.add(duvet);
    // 折角
    const fold=std({color:0xe7e2d5,roughness:.95});
    const foldMesh=box(g,0.87,0.045,0.28,fold,mx,y+0.105,z-0.42);
    if(pillow){
      const p=new THREE.Mesh(new THREE.BoxGeometry(0.58,0.12,0.30),std({color:0xe6e2d5,roughness:.95}));
      p.position.set(mx,y+0.09,z-0.66); p.rotation.z=0.02; p.castShadow=true; g.add(p);
      const p2=p.clone(); p2.position.y=y+0.14; p2.scale.set(0.94,0.7,0.92); g.add(p2);
    }
    // 被子自然垂一点
    const hang=new THREE.Mesh(new THREE.PlaneGeometry(0.86,0.18,6,2),duvetMat);
    hang.position.set(mx,y-0.02,z+0.89); g.add(hang);
    return {duvet:duvet,hang:hang,fold:foldMesh};
  }
  function addHangingTowel(g,x,y,z,side,mat,w,h){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,6,8),mat);
    const p=m.geometry.attributes.position;
    for(let i=0;i<p.count;i++) p.setZ(i, Math.sin(p.getY(i)*22)*0.008);
    m.geometry.computeVertexNormals();
    m.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    m.position.set(x,y-h/2,z); m.castShadow=true; g.add(m);
  }
  function addHangingShirt(g,x,y,z,side,color,w,h){
    const mat=std({color:color,roughness:.95,side:THREE.DoubleSide});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,6,6),mat);
    m.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    m.position.set(x,y-h/2,z); m.castShadow=true; g.add(m);
    const sleeve=new THREE.Mesh(new THREE.PlaneGeometry(0.12,h*0.45),mat);
    sleeve.rotation.y=m.rotation.y; sleeve.position.set(x,y-h*0.3,z+w*0.45); g.add(sleeve);
    const hg=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.004,4,10,Math.PI),M.steelLight);
    hg.position.set(x,y+0.02,z); hg.rotation.y=m.rotation.y; g.add(hg);
  }

  function buildBeds(){
    buildBunk(-1.24,-1.80,-1,{id:'bed1',botNum:1,topNum:5,bedding:'grey',star:false,topColor:0x8b8d8c,botColor:0x999b9a,plaid:true,pillowTop:true,pillowBot:true,towels:true,clothes:0x2a2c2e,under:'boxes',caddy:true,openCurtain:true});
    buildBunk(-1.24,-3.60,-1,{id:'bed2',botNum:2,topNum:6,bedding:'grey',star:false,topColor:0x9a9c9b,botColor:0x8f9190,plaid:true,pillowTop:true,pillowBot:true,towels:true,clothes:0x5a6670,under:'suitcase',caddy:false,openCurtain:false});
    buildBunk( 1.24,-1.80, 1,{id:'bed8',botNum:4,topNum:8,bedding:'navy',star:true,topColor:0x2b3444,botColor:0x2c3648,plaid:false,pillowTop:true,pillowBot:true,towels:false,clothes:0x1e2735,under:'boxes',caddy:true,openCurtain:false});
    buildBunk( 1.24,-3.60, 1,{id:'bed7',botNum:3,topNum:7,bedding:'navy',star:true,topColor:0x2a3140,botColor:0x232b39,plaid:false,pillowTop:true,pillowBot:false,towels:true,clothes:0x353c46,under:'suitcase',caddy:false,openCurtain:false});
  }

  /* ================= 书桌 ================= */
  function buildDesk(cx,zc,side,wood,id){
    const g=new THREE.Group(); S.add(g);
    const backX=side<0?-1.70:1.70;
    const frontX=backX-side*0.62;
    const midX=(backX+frontX)/2;
    const topMat=wood?M.woodLight:std({color:0xd6d3c6,roughness:.62});
    const frameMat=wood?std({color:0xc0a480,roughness:.6}):M.steelLight;
    // 桌面
    const top=box(g,0.62,0.035,1.15,topMat,midX,0.752,zc);
    top.receiveShadow=true;
    top.userData.pick='desk_'+id; W.pickables.push(top);
    W.anchors['desk_'+id]=new THREE.Vector3(midX,0.79,zc+0.34);
    // 桌面黑色垫子（键盘/鼠标区）
    const mat=box(g,0.46,0.004,0.82,std({color:0x22252a,roughness:.92}),frontX+side*0.26,0.7715,zc+0.32);
    mat.receiveShadow=true;
    // 桌腿
    const lx1=backX-side*0.05, lx2=frontX+side*0.05;
    [[lx1,zc-0.52],[lx1,zc+0.52],[lx2,zc-0.52],[lx2,zc+0.52]].forEach(p=>{
      box(g,0.035,0.73,0.035,frameMat,p[0],0.365,p[1]);
    });
    // 横撑
    box(g,0.035,0.035,1.10,frameMat,lx1,0.18,zc);
    box(g,0.035,0.035,1.10,frameMat,lx2,0.18,zc);
    box(g,0.55,0.02,0.03,frameMat,midX,0.36,zc-0.52);
    box(g,0.55,0.02,0.03,frameMat,midX,0.36,zc+0.52);
    // 抽屉
    const drawMat=wood?std({color:0xd8c3a2,roughness:.7}):std({color:0xd9d6c9,roughness:.65});
    box(g,0.045,0.15,1.02,drawMat,frontX-side*0.02,0.66,zc);
    box(g,0.02,0.04,0.12,M.steelLight,frontX-side*0.045,0.66,zc);
    // 背板（贴纸、插排）
    const board=std({color:0xe4e0d2,roughness:.9});
    box(g,0.02,0.50,1.12,board,backX-side*0.02,1.02,zc);
    // 吊柜（只有顶/底/侧/背，前面装门）
    const cabX=backX-side*0.17;
    const cabFront=backX-side*0.34;
    box(g,0.34,0.022,1.15,wood?std({color:0xd4bb98,roughness:.7}):M.cream,cabX,1.98,zc);
    box(g,0.34,0.022,1.15,wood?std({color:0xd4bb98,roughness:.7}):M.cream,cabX,1.30,zc);
    box(g,0.34,0.68,0.022,wood?std({color:0xd4bb98,roughness:.7}):M.cream,cabX,1.64,zc-0.566);
    box(g,0.34,0.68,0.022,wood?std({color:0xd4bb98,roughness:.7}):M.cream,cabX,1.64,zc+0.566);
    box(g,0.022,1.10,1.12,std({color:0x8c887c,roughness:.95}),backX-side*0.005,1.86,zc);
    // 四扇门，铰链在各自左沿
    const doorMat=wood?M.woodLight:M.cream;
    const doors=[];
    const dw=0.275, dh=1.10;
    const doorX=cabFront;
    for(let i=0;i<4;i++){
      const hingeZ=zc-0.56+i*0.28;
      const hinge=new THREE.Group(); hinge.position.set(doorX,1.86,hingeZ); g.add(hinge);
      box(hinge,0.018,dh,dw,doorMat,0,0,dw/2);
      box(hinge,0.004,dh-0.06,dw-0.06,doorMat,side<0?0.011:-0.011,0,dw/2);
      cyl(hinge,0.009,0.009,0.055,8,M.steelLight,side<0?0.026:-0.026,-0.46,dw-0.035,0,0,Math.PI/2);
      doors.push(hinge);
    }
    // 柜门之间的暗缝和上下收边
    for(let i=0;i<3;i++){
      box(g,0.006,1.11,0.008,std({color:0x6d695e,roughness:.9}),doorX+(side<0?0.010:-0.010),1.86,zc-0.28+i*0.28);
    }
    box(g,0.35,0.018,1.17,std({color:0xc7c2b4,roughness:.8}),cabX,2.44,zc);
    box(g,0.35,0.018,1.17,std({color:0xbdb8aa,roughness:.8}),cabX,1.292,zc);
    // 柜下开放格
    box(g,0.30,0.025,1.10,wood?std({color:0xcbb08c,roughness:.7}):M.cream2,backX-side*0.17,1.285,zc);
    box(g,0.28,0.16,1.06,std({color:0xb9b4a6,roughness:.9}),backX-side*0.16,1.36,zc);
    // 灯带
    const led=box(g,0.05,0.012,0.95,new THREE.MeshBasicMaterial({color:0xd9d6c8}),backX-side*0.30,1.26,zc);
    // 桌下背板
    box(g,0.02,0.42,1.06,std({color:0xc9c5b7,roughness:.9}),backX-side*0.10,0.50,zc);
    // 柜门上的挂钩 / 贴纸
    cyl(g,0.012,0.012,0.02,8,std({color:0xf0cc3d,roughness:.6}),doorX-side*0.025,1.70,zc-0.10,Math.PI/2,0,0);
    const smile=document.createElement('canvas'); smile.width=64;smile.height=64;
    const sx=smile.getContext('2d'); sx.fillStyle='#f0cc3d'; sx.beginPath(); sx.arc(32,32,28,0,7); sx.fill();
    sx.strokeStyle='#6b5410'; sx.lineWidth=3; sx.beginPath(); sx.arc(32,34,14,0.2,2.9); sx.stroke();
    sx.fillStyle='#6b5410'; sx.beginPath(); sx.arc(24,24,3.2,0,7); sx.fill(); sx.beginPath(); sx.arc(40,24,3.2,0,7); sx.fill();
    const st=new THREE.CanvasTexture(smile); st.colorSpace=THREE.SRGBColorSpace;
    const sm=new THREE.Mesh(new THREE.PlaneGeometry(0.055,0.055),new THREE.MeshBasicMaterial({map:st,transparent:true}));
    sm.position.set(doorX+(side<0?0.013:-0.013),2.15,zc+0.06); sm.rotation.y=side<0?Math.PI/2:-Math.PI/2; g.add(sm);
    // 插排
    box(g,0.035,0.045,0.34,M.white,backX-side*0.04,0.94,zc-0.30);
    for(let i=0;i<4;i++) box(g,0.004,0.018,0.035,std({color:0x555a5c,roughness:.6}),backX-side*0.06,0.94,zc-0.44+i*0.08);
    // 电线
    cable(g,[new THREE.Vector3(backX-side*0.05,0.92,zc-0.3),new THREE.Vector3(backX-side*0.12,0.83,zc-0.1),new THREE.Vector3(backX-side*0.30,0.79,zc+0.05)],0.004,0x2b2b2b);
    // 柜顶的箱子
    if(id==='L1') box(g,0.30,0.22,0.40,M.cardboard,cabX,2.55,zc-0.22,0.03);
    if(id==='R2') box(g,0.26,0.14,0.32,std({color:0xb03a32,roughness:.8}),cabX,2.51,zc+0.22,-0.04);

    W.solid(backX-side*0.64,backX,zc-0.58,zc+0.58);
    W.refs['desk_'+id]=g; W.refs['deskDoors_'+id]=doors;
    W.refs['deskCab_'+id]={doors,open:false};
    return g;
  }
  function cable(g,pts,r,color){
    const curve=new THREE.CatmullRomCurve3(pts);
    const m=new THREE.Mesh(new THREE.TubeGeometry(curve,20,r,5,false),std({color:color,roughness:.75}));
    g.add(m);
  }

  function addLaptop(g,x,y,z,rot,tex,silver){
    const lg=new THREE.Group(); lg.position.set(x,y,z); lg.rotation.y=rot; g.add(lg);
    box(lg,0.31,0.016,0.22,silver?M.steelLight:M.black,0,0.008,0);
    for(let i=0;i<5;i++) box(lg,0.26,0.002,0.008,std({color:0x45484a,roughness:.6}),0,0.018,-0.075+i*0.03);
    const lid=new THREE.Group(); lid.position.set(0,0.02,-0.11); lid.rotation.x=-0.20; lg.add(lid);
    box(lid,0.31,0.21,0.012,silver?M.steelLight:M.black,0,0.10,0.006);
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.285,0.185),new THREE.MeshBasicMaterial({map:tex}));
    scr.position.set(0,0.10,0.014); lid.add(scr);
    W.refs['laptop_'+Math.round(x*100)+'_'+Math.round(z*100)]={group:lg,lid,screen:scr};
    return {lg,lid,scr};
  }
  function addMonitor(g,x,y,z,rot,tex){
    const mg=new THREE.Group(); mg.position.set(x,y,z); mg.rotation.y=rot; g.add(mg);
    box(mg,0.16,0.02,0.14,M.black,0,0.01,0);
    box(mg,0.035,0.20,0.035,M.black,0,0.11,0);
    box(mg,0.50,0.31,0.025,M.black,0,0.32,0.02);
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.47,0.28),new THREE.MeshBasicMaterial({map:tex}));
    sc.position.set(0,0.32,0.034); mg.add(sc);
    return mg;
  }
  function addKeyboard(g,x,y,z,rot){
    const k=new THREE.Group(); k.position.set(x,y,z); k.rotation.y=rot; g.add(k);
    box(k,0.40,0.012,0.135,std({color:0x25272a,roughness:.55}),0,0.006,0);
    const p=new THREE.Mesh(new THREE.PlaneGeometry(0.39,0.125),new THREE.MeshBasicMaterial({map:KB}));
    p.rotation.x=-Math.PI/2; p.position.y=0.0135; k.add(p);
  }
  function addMouse(g,x,y,z,color){
    const m=new THREE.Mesh(new THREE.SphereGeometry(0.032,12,8),std({color:color||0x2c2e30,roughness:.4}));
    m.scale.set(1,0.5,1.35); m.position.set(x,y+0.012,z); g.add(m);
  }
  function addBottle(g,x,y,z,color,label){
    const bg=new THREE.Group(); bg.position.set(x,y,z); g.add(bg);
    const mat=std({color:color,roughness:.25,transparent:true,opacity:.86});
    cyl(bg,0.033,0.036,0.21,12,mat,0,0.105,0);
    cyl(bg,0.018,0.033,0.035,12,mat,0,0.228,0);
    cyl(bg,0.018,0.018,0.02,10,std({color:0xd9d9d2,roughness:.35}),0,0.255,0);
    if(label){
      const p=new THREE.Mesh(new THREE.PlaneGeometry(0.066,0.09),new THREE.MeshBasicMaterial({map:label,transparent:true}));
      p.position.set(0,0.10,0.037); bg.add(p);
    }
  }
  function addCup(g,x,y,z,color){
    cyl(g,0.035,0.030,0.09,12,std({color:color||0xe9e5d8,roughness:.5}),x,y+0.045,z);
    cyl(g,0.030,0.028,0.005,12,std({color:0x5b3a24,roughness:.3}),x,y+0.088,z);
  }
  function addBookStack(g,x,y,z,n,w,h,rot){
    let yy=y;
    for(let i=0;i<n;i++){
      const bw=w*(0.92+Math.random()*0.12), bh=h*(0.85+Math.random()*0.3), bd=0.16+Math.random()*0.04;
      const cols=[0x2f5e8c,0xe6e1d4,0x8b3a32,0x3d5f48,0xd4b45a,0x333a44];
      box(g,0.15,bh,bw,std({color:cols[(i+n)%cols.length],roughness:.8}),x,yy+bh/2,z,rot||0);
      yy+=bh+0.004;
    }
  }
  function addPaper(g,x,y,z,tex,rot,w,h){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w||0.21,h||0.29),new THREE.MeshBasicMaterial({map:tex}));
    m.rotation.x=-Math.PI/2; m.rotation.z=rot||0; m.position.set(x,y+0.002,z); g.add(m);
    return m;
  }
  function addHeadphones(g,x,y,z,rot){
    const hg=new THREE.Group(); hg.position.set(x,y,z); hg.rotation.y=rot||0; g.add(hg);
    const band=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.009,6,20,Math.PI),std({color:0x202124,roughness:.6}));
    band.rotation.z=0; hg.add(band);
    cyl(hg,0.028,0.028,0.022,10,std({color:0x26272a,roughness:.6}),-0.075,0,0,0,0,Math.PI/2);
    cyl(hg,0.028,0.028,0.022,10,std({color:0x26272a,roughness:.6}),0.075,0,0,0,0,Math.PI/2);
  }
  function addPowerStrip(g,x,y,z){
    box(g,0.30,0.035,0.07,M.white,x,y,z);
    for(let i=0;i<4;i++) box(g,0.045,0.006,0.035,std({color:0x6b6d6a,roughness:.7}),x-0.10+i*0.066,y+0.02,z);
  }
  function addTissue(g,x,y,z){
    box(g,0.14,0.07,0.11,std({color:0xe8e4d8,roughness:.9}),x,y+0.035,z);
    const t=new THREE.Mesh(new THREE.PlaneGeometry(0.07,0.10,4,4),std({color:0xf4f1e8,roughness:1,side:THREE.DoubleSide}));
    t.position.set(x,y+0.11,z); t.rotation.x=-0.3; g.add(t);
  }
  function addFan(g,x,y,z){
    const fg=new THREE.Group(); fg.position.set(x,y,z); g.add(fg);
    cyl(fg,0.055,0.055,0.10,12,M.cream,0,0.05,0);
    for(let i=0;i<3;i++){
      const b=box(fg,0.015,0.16,0.05,M.cream,0,0.15,0);
      b.rotation.z=i*2.1; b.position.y=0.15;
    }
    const cage=new THREE.Mesh(new THREE.TorusGeometry(0.10,0.005,4,18),M.steelLight);
    cage.position.y=0.16; cage.rotation.y=Math.PI/2; fg.add(cage);
  }

  function dressDeskL1(){
    const g=W.refs.desk_L1;
    const lap=addLaptop(g,-1.37,0.775,1.83,Math.PI/2,T.codeScreen,false);
    pick(lap.lg,'laptopL1',new THREE.Vector3(-1.37,0.92,1.83));
    addKeyboard(g,-1.16,0.775,1.80,Math.PI/2);
    addMouse(g,-1.13,0.775,1.98,0x2d2e31);
    addBottle(g,-1.15,0.775,2.27,0x8a5a2a,T.bottleBlue);
    addCup(g,-1.30,0.775,2.10,0xd8d3c5);
    addBookStack(g,-1.51,0.775,1.55,3,0.22,0.028,0.1);
    const hw=addPaper(g,-1.28,0.772,1.54,T.paperHomework,0.10,0.23,0.31);
    addPaper(g,-1.20,0.774,1.62,T.paperNote,-0.18,0.15,0.19);
    addTissue(g,-1.36,0.775,2.36);
    // 插排和线
    addPowerStrip(g,-1.44,0.79,2.02);
    cable(g,[new THREE.Vector3(-1.44,0.79,2.02),new THREE.Vector3(-1.25,0.80,2.12),new THREE.Vector3(-1.16,0.79,1.94)],0.003,0x232323);
    // 书立
    box(g,0.15,0.18,0.02,M.steelLight,-1.52,0.90,1.44);
    box(g,0.15,0.18,0.02,M.steelLight,-1.52,0.90,1.66);
    // 手机
    const ph=phoneMesh(); ph.position.set(-1.20,0.79,2.34); ph.rotation.y=0.4; g.add(ph);
    W.refs.deskPhone=ph;
    pick(ph,'phone',new THREE.Vector3(-1.2,0.86,2.34));
    pick(hw,'homework',new THREE.Vector3(-1.28,0.8,1.54));
  }
  function dressDeskL2(){
    const g=W.refs.desk_L2;
    const mon=addMonitor(g,-1.47,0.775,0.83,Math.PI/2,T.monitorScreen);
    pick(mon,'monitorL2',new THREE.Vector3(-1.47,1.1,0.83));
    addKeyboard(g,-1.20,0.775,0.83,Math.PI/2);
    addMouse(g,-1.16,0.775,1.01,0xd8d8d4);
    addBottle(g,-1.34,0.775,0.42,0x1e2224,null);
    addBottle(g,-1.16,0.775,0.33,0xd08a2a,null);
    addCup(g,-1.44,0.775,0.38,0xffffff);
    addBookStack(g,-1.52,0.775,1.10,4,0.22,0.026,0.0);
    addHeadphones(g,-1.38,0.79,0.56,0.6);
    // 台历
    const cal=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.22),new THREE.MeshBasicMaterial({map:T.calendar}));
    cal.position.set(-1.66,0.89,0.25); cal.rotation.y=Math.PI/2; g.add(cal);
  }
  function dressDeskR2(){
    const g=W.refs.desk_R2;
    const lap=addLaptop(g,1.36,0.775,0.92,-Math.PI/2,T.codeScreen,true);
    pick(lap.lg,'laptopR2',new THREE.Vector3(1.36,0.92,0.92));
    addKeyboard(g,1.16,0.775,0.88,-Math.PI/2);
    addMouse(g,1.13,0.775,1.06,0xb9c6d6);
    addBottle(g,1.21,0.775,1.26,0x8b9490,null);
    addCup(g,1.30,0.775,1.18,0xd86a3a);
    addBookStack(g,1.55,0.775,0.40,4,0.23,0.03,0.1);
    addPowerStrip(g,1.44,0.79,0.70);
    addHeadphones(g,1.15,0.79,1.22,-0.6);
    addPaper(g,1.33,0.772,0.70,T.paperNote,0.2,0.15,0.19);
    // 小风扇
    addFan(g,1.52,0.775,1.22);
    // 机器人小车零件
    const rg=new THREE.Group(); rg.position.set(1.10,0.79,0.40); g.add(rg);
    box(rg,0.18,0.03,0.13,M.steelDark,0,0,0);
    box(rg,0.14,0.02,0.10,std({color:0x2c6f8f,roughness:.5}),0,0.025,0);
    for(let i=0;i<4;i++) cyl(rg,0.025,0.025,0.012,10,M.rubber,-0.08+(i%2)*0.16,-0.02,-0.05+Math.floor(i/2)*0.10,0,0,Math.PI/2);
    box(rg,0.04,0.06,0.04,M.steelDark,0.02,0.06,0);
    // 小票/便签
    addPaper(g,1.20,0.773,0.55,T.paperNote,-0.5,0.10,0.13);
    // 键盘灯
    const kl=new THREE.PointLight(0xffd9a8,0,0.7,2); kl.position.set(1.22,1.05,0.9); g.add(kl);
    W.refs.rightDeskLight=kl;
  }
  function dressDeskR1(){
    const g=W.refs.desk_R1;
    const lap=addLaptop(g,1.35,0.775,1.82,-Math.PI/2,T.monitorScreen,false);
    pick(lap.lg,'laptopR1',new THREE.Vector3(1.35,0.92,1.82));
    addKeyboard(g,1.14,0.775,1.78,-Math.PI/2);
    addMouse(g,1.11,0.775,1.97,0x26282a);
    addBottle(g,1.26,0.775,2.26,0x1d5a2a,T.bottleBlue);
    addCup(g,1.46,0.775,2.18,0xffffff);
    addBookStack(g,1.51,0.775,2.36,2,0.21,0.03,0.0);
    addTissue(g,1.44,0.775,1.98);
    // 平板支架
    const tab=new THREE.Group(); tab.position.set(1.22,0.78,2.36); g.add(tab);
    box(tab,0.20,0.012,0.12,M.steelDark,0,0,0);
    const t2=box(tab,0.18,0.24,0.01,M.black,0,0.13,0.06); t2.rotation.x=-0.35;
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.21),new THREE.MeshBasicMaterial({map:T.monitorScreen}));
    sc.position.set(0,0.13,0.068); sc.rotation.x=-0.35; tab.add(sc);
    pick(tab,'tablet',new THREE.Vector3(1.22,0.95,2.36));
    // 随身杯
    addCup(g,1.42,0.775,2.05,0x89b6c8);
  }

  /* ================= 衣柜 ================= */
  function buildWardrobe(){
    const g=new THREE.Group(); S.add(g);
    const x0=-1.70,x1=-1.12,z0=2.56,z1=3.55,y0=0,y1=2.06;
    const mat=M.plastic;
    // 壳体
    box(g,0.58,0.02,0.99,mat,-1.41,0.01,(z0+z1)/2);
    box(g,0.58,0.02,0.99,mat,-1.41,2.05,(z0+z1)/2);
    box(g,0.02,2.04,0.99,mat,-1.69,1.03,(z0+z1)/2);
    box(g,0.58,2.06,0.02,mat,-1.41,1.03,z0+0.01);
    box(g,0.58,2.06,0.02,mat,-1.41,1.03,z1-0.01);
    // 内部：挂衣杆 + 衣服
    cyl(g,0.012,0.012,0.94,8,M.steelLight,-1.45,1.86,(z0+z1)/2,Math.PI/2,0,0);
    for(let i=0;i<5;i++){
      const hz=z0+0.19+i*0.15;
      addHangingShirt(g,-1.45,1.82,hz,1,[0x2b2f33,0x394150,0xdedbd2,0x3c4f63,0x24262a][i],0.38,0.62);
    }
    // 叠放衣服
    const stackY=0.35;
    for(let i=0;i<4;i++){
      box(g,0.34,0.055,0.30,std({color:[0xd8d5cb,0x596273,0xc9c3b5,0x3e4652][i],roughness:.95}),-1.43,stackY+i*0.058,z0+0.28);
    }
    // 内隔板
    box(g,0.50,0.02,0.96,M.cream2,-1.43,1.20,(z0+z1)/2);
    // 零食（彩蛋）
    const snack=new THREE.Group(); snack.position.set(-1.40,1.25,z0+0.72); g.add(snack);
    const bag=new THREE.Mesh(new THREE.PlaneGeometry(0.24,0.30),new THREE.MeshBasicMaterial({map:T.snack,side:THREE.DoubleSide}));
    bag.rotation.y=Math.PI/2; bag.position.y=0.15; snack.add(bag);
    pick(snack,'snack',new THREE.Vector3(-1.30,1.45,z0+0.72));
    // 柜门（两扇）
    const doors=[];
    [[z0+0.02,1],[z1-0.02,-1]].forEach(([hz,dir],i)=>{
      const h=new THREE.Group(); h.position.set(-1.12,0,hz); g.add(h);
      const leaf=box(h,0.025,1.98,0.48,M.cream,0,1.02,dir*0.24);
      box(h,0.006,1.88,0.42,M.cream,0.015,1.02,dir*0.24);
      cyl(h,0.007,0.007,0.08,8,M.steelLight,0.03,1.02,dir*0.44,0,0,Math.PI/2);
      doors.push({h,dir});
    });
    // 柜顶的纸箱与毯子
    box(g,0.44,0.28,0.34,M.cardboard,-1.42,2.20,3.02,0.05);
    const blanket=new THREE.Mesh(new THREE.BoxGeometry(0.38,0.12,0.5),M.plaid); blanket.position.set(-1.42,2.12,2.75); g.add(blanket);
    // 门缝、边框和底部通风孔
    box(g,0.012,1.99,0.008,std({color:0x8d897d,roughness:.9}),-1.104,1.02,3.055);
    box(g,0.03,0.03,0.99,std({color:0xc4bfb1,roughness:.8}),-1.105,2.045,(z0+z1)/2);
    box(g,0.03,0.03,0.99,std({color:0xc4bfb1,roughness:.8}),-1.105,0.03,(z0+z1)/2);
    for(let i=0;i<5;i++){
      box(g,0.006,0.012,0.055,std({color:0x7d796d,roughness:.9}),-1.103,0.16+i*0.045,3.06);
      box(g,0.006,0.012,0.055,std({color:0x7d796d,roughness:.9}),-1.103,0.16+i*0.045,2.96);
    }
    // 内侧的挂衣杆和抽屉沿
    box(g,0.50,0.02,0.94,std({color:0xb8b3a5,roughness:.85}),-1.43,0.68,(z0+z1)/2);
    // 侧面的挂钩
    cyl(g,0.01,0.01,0.06,6,M.steelLight,-1.10,1.6,3.4,Math.PI/2,0,0);

    W.refs.wardrobe=g; W.refs.wardrobeDoors=doors; W.refs.wardrobeOpen=false;
    pick(g,'wardrobe',new THREE.Vector3(-1.25,1.1,3.03));
    pick(snack,'snack',new THREE.Vector3(-1.30,1.45,z0+0.72));
    W.solid(-1.72,-1.10,2.53,3.57);
  }

  /* ================= 椅子 ================= */
  function buildMiniFridge(){
    const g=new THREE.Group(); g.position.set(-1.43,0,2.30); S.add(g);
    box(g,0.42,0.62,0.44,std({color:0xe8e6df,roughness:.42}),0,0.31,0);
    box(g,0.40,0.02,0.42,std({color:0x9c9c96,roughness:.5}),0,0.625,0);
    // 内胆与搁板
    box(g,0.015,0.50,0.36,std({color:0xd5dbdc,roughness:.6}),0.202,0.36,0);
    box(g,0.38,0.012,0.36,std({color:0xc9cfd0,roughness:.4}),0,0.44,0);
    box(g,0.38,0.012,0.36,std({color:0xc9cfd0,roughness:.4}),0,0.20,0);
    // 零食与饮料
    const chips=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.22),new THREE.MeshBasicMaterial({map:T.snack,side:THREE.DoubleSide}));
    chips.rotation.y=Math.PI/2; chips.position.set(0.20,0.55,-0.09); g.add(chips);
    cyl(g,0.032,0.035,0.18,10,std({color:0x6fa9c8,roughness:.3,transparent:true,opacity:.8}),0.18,0.30,0.11);
    cyl(g,0.035,0.035,0.08,10,std({color:0xe9e6dc,roughness:.6}),0.18,0.24,-0.10);
    // 门（铰链在靠里一侧）
    const h=new THREE.Group(); h.position.set(0.215,0.32,-0.215); g.add(h);
    box(h,0.025,0.56,0.42,M.white,0,0,0.21);
    box(h,0.006,0.50,0.36,std({color:0xf1efe8,roughness:.5}),0.014,0,0.21);
    cyl(h,0.007,0.007,0.20,8,M.steelLight,0.03,0.0,0.37,0,0,0);
    pick(g,'fridge',new THREE.Vector3(-1.18,0.42,2.30));
    W.refs.fridgeDoor=h;
    W.solid(-1.66,-1.20,2.06,2.53);
  }

  function buildChair(x,z,rot,type,id){
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; S.add(g);
    if(type==='gaming'){
      // 五星脚
      for(let i=0;i<5;i++){
        const a=i/5*Math.PI*2;
        const leg=box(g,0.05,0.035,0.30,M.black,Math.sin(a)*0.16,0.08,Math.cos(a)*0.16);
        leg.rotation.y=a;
        cyl(g,0.025,0.025,0.035,8,M.rubber,Math.sin(a)*0.31,0.035,Math.cos(a)*0.31,0,0,Math.PI/2);
      }
      cyl(g,0.035,0.035,0.30,10,M.steelDark,0,0.26,0);
      box(g,0.52,0.09,0.50,M.black,0,0.44,0);
      box(g,0.50,0.02,0.48,std({color:0xe8e6de,roughness:.8}),0,0.49,0);
      const back=box(g,0.52,0.75,0.10,M.black,0,0.86,-0.23); back.rotation.x=-0.08;
      box(g,0.10,0.68,0.06,std({color:0xe8e6de,roughness:.8}),-0.17,0.86,-0.22).rotation.x=-0.08;
      box(g,0.10,0.68,0.06,std({color:0xe8e6de,roughness:.8}), 0.17,0.86,-0.22).rotation.x=-0.08;
      // 头枕
      box(g,0.26,0.14,0.08,M.black,0,1.26,-0.26);
      // 椅背外侧的白色标记
      box(g,0.15,0.035,0.012,std({color:0xd9d7cf,roughness:.6}),0,0.98,-0.292);
      box(g,0.045,0.12,0.012,std({color:0xd9d7cf,roughness:.6}),0,1.07,-0.292);
      // 扶手
      box(g,0.08,0.05,0.34,M.black,-0.29,0.62,-0.02);
      box(g,0.08,0.05,0.34,M.black, 0.29,0.62,-0.02);
      box(g,0.05,0.18,0.05,M.steelDark,-0.29,0.53,-0.02);
      box(g,0.05,0.18,0.05,M.steelDark, 0.29,0.53,-0.02);
      pick(g,'chairGaming',new THREE.Vector3(x,0.7,z));
    } else if(type==='wood'){
      const wm=M.woodDark;
      [[-0.20,-0.19],[0.20,-0.19],[-0.20,0.19],[0.20,0.19]].forEach(p=>box(g,0.04,0.46,0.04,wm,p[0],0.23,p[1]));
      box(g,0.44,0.035,0.42,wm,0,0.47,0);
      box(g,0.42,0.30,0.03,wm,0,0.72,-0.19);
      box(g,0.40,0.03,0.03,wm,0,0.68,-0.19);
      box(g,0.40,0.03,0.03,wm,0,0.82,-0.19);
      box(g,0.03,0.30,0.03,wm,-0.20,0.72,-0.19);
      box(g,0.03,0.30,0.03,wm, 0.20,0.72,-0.19);
      pick(g,'chairWood',new THREE.Vector3(x,0.6,z));
    } else {
      const sm=std({color:0x9ea3a3,roughness:.55});
      const fm=M.steelLight;
      [[-0.19,-0.18],[0.19,-0.18],[-0.19,0.18],[0.19,0.18]].forEach(p=>box(g,0.025,0.45,0.025,fm,p[0],0.225,p[1]));
      box(g,0.42,0.035,0.40,sm,0,0.45,0);
      box(g,0.42,0.05,0.42,fm,0,0.42,0);
      // 靠背
      box(g,0.04,0.42,0.04,fm,-0.18,0.70,-0.18);
      box(g,0.04,0.42,0.04,fm, 0.18,0.70,-0.18);
      box(g,0.42,0.06,0.04,sm,0,0.88,-0.18);
      box(g,0.40,0.04,0.035,sm,0,0.76,-0.18);
      box(g,0.36,0.035,0.035,sm,0,0.65,-0.18);
      // 横撑
      box(g,0.40,0.02,0.02,fm,0,0.16,-0.18);
      box(g,0.40,0.02,0.02,fm,0,0.16,0.18);
      pick(g,id||'chair',new THREE.Vector3(x,0.6,z));
    }
    W.refs['chair_'+Math.round(x*100)+'_'+Math.round(z*100)]=g;
    W.solid(x-0.25,x+0.25,z-0.25,z+0.25);
    return g;
  }

  /* ================= 小物件 ================= */
  function phoneMesh(){
    const g=new THREE.Group();
    box(g,0.075,0.012,0.15,M.black,0,0,0);
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.068,0.138),new THREE.MeshBasicMaterial({map:T.phoneScreen}));
    sc.rotation.x=-Math.PI/2; sc.position.y=0.007; g.add(sc);
    return g;
  }
  function addSuitcase(parent,x,y,z,w,h,d,color,rot){
    const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=rot||0; parent.add(g);
    const m=std({color:color,roughness:.55,metalness:.08});
    box(g,w,h,d,m,0,h/2,0);
    // 竖棱
    for(let i=0;i<8;i++) box(g,0.012,h-0.04,0.006,std({color:0xffffff,roughness:.5}),-w/2+0.04+i*(w-0.08)/7,h/2,d/2+0.002);
    cyl(g,0.025,0.025,0.02,8,M.rubber,-w/2+0.05,0.02,d/2-0.02,0,0,Math.PI/2);
    cyl(g,0.025,0.025,0.02,8,M.rubber, w/2-0.05,0.02,d/2-0.02,0,0,Math.PI/2);
    box(g,0.10,0.03,0.02,M.steelDark,0,h-0.15,d/2+0.01);
  }
  function addBookPile(parent,x,y,z){
    const cols=[0x2f5e8c,0xe6e1d4,0x8b3a32,0x3d5f48,0xd4b45a];
    for(let i=0;i<5;i++) box(parent,0.20,0.026,0.15,std({color:cols[i%5],roughness:.8}),x,y+0.013+i*0.028,z,0.06*i);
  }
  function addBin(parent,x,z,color){
    cyl(parent,0.14,0.12,0.32,14,std({color:color||0x9a9a94,roughness:.7}),x,0.16,z);
    const bag=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.12,0.30,14,1,true),std({color:0xe7e5dc,roughness:.9,side:THREE.DoubleSide}));
    bag.position.set(x,0.17,z); parent.add(bag);
    // 纸团
    for(let i=0;i<3;i++){
      const p=new THREE.Mesh(new THREE.SphereGeometry(0.03,6,5),std({color:0xeeeadd,roughness:1}));
      p.position.set(x+(Math.random()-0.5)*0.12,0.33,z+(Math.random()-0.5)*0.12); parent.add(p);
    }
  }
  function addShoePair(parent,x,z,rot,colors){
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; parent.add(g);
    [ -0.07, 0.07 ].forEach((dx,i)=>{
      const sole=box(g,0.10,0.035,0.27,std({color:0xe8e4d8,roughness:.8}),dx,0.018,0);
      const up=box(g,0.095,0.07,0.22,std({color:colors[i%colors.length],roughness:.8}),dx,0.07,-0.01);
      const toe=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,6),std({color:colors[i%colors.length],roughness:.8}));
      toe.scale.set(0.9,0.6,1.2); toe.position.set(dx,0.065,0.10); g.add(toe);
      box(g,0.10,0.012,0.08,std({color:0xf1ede2,roughness:.8}),dx,0.108,-0.05);
    });
  }

  /* ================= 场景摆件 ================= */
  W.buildFurniture=function(scene){
    S=scene;
    buildBeds();
    if(W.buildEightDesks){
      W.buildEightDesks(S);
    } else {
      buildDesk(0,1.925,-1,false,'L1');
      buildDesk(0,0.775,-1,false,'L2');
      buildDesk(0,1.925, 1,false,'R1');
      buildDesk(0,0.775, 1,true ,'R2');
      dressDeskL1(); dressDeskL2(); dressDeskR1(); dressDeskR2();
    }
    buildWardrobe();
    buildMiniFridge();

    // 椅子：八人版给八张窄桌各配一把，门口木椅保留
    if(W.buildEightChairs){
      W.buildEightChairs(S);
      buildChair(1.34,3.12,-1.35,'wood','chairWood');
    } else {
      buildChair(-0.80,1.92,-Math.PI/2,'grey','chairL1');
      buildChair(-0.84,0.86,-Math.PI/2,'grey','chairL2');
      buildChair( 0.82,1.88, Math.PI/2,'gaming','chairGaming');
      buildChair( 0.86,0.80, Math.PI/2,'grey','chairR2');
      buildChair( 1.34,3.12,-1.35,'wood','chairWood');
      // 椅子上挂的衣服
      addChairCloth(-0.80,1.92,-Math.PI/2,0x9fb4c8,0.55);
      addChairCloth(-0.84,0.86,-Math.PI/2,0x22252a,0.62);
      addChairCloth(0.82,1.88,Math.PI/2,0x1c1d20,0.60);
      addChairCloth(0.86,0.80,Math.PI/2,0xbfc4c0,0.50);
    }
    // 木椅上的帆布袋
    const tote=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.36,0.10),std({color:0xe7e2d3,roughness:.95}));
    tote.position.set(1.30,0.62,3.02); tote.rotation.x=0.08; tote.rotation.y=-0.5; S.add(tote);
    box(S,0.02,0.30,0.02,std({color:0xd8d3c4,roughness:.9}),1.18,0.90,3.02);
    box(S,0.02,0.30,0.02,std({color:0xd8d3c4,roughness:.9}),1.41,0.90,3.02);

    // 床上的深色外套
    const jk=new THREE.Mesh(new THREE.PlaneGeometry(0.35,0.5,6,6),std({color:0x24262a,roughness:.95,side:THREE.DoubleSide}));
    jk.position.set(-0.72,0.92,-0.42); jk.rotation.y=1.2; jk.rotation.z=0.1; S.add(jk);

    // 饮水机
    buildWaterDispenser();
    // 原阳台角落的吉他只露出琴颈，远看像一根黑白条纹的杆子，已移除
    // 吊扇
    buildCeilingFan();
    // 门边的垃圾桶
    addBin(S,-0.55,3.02,0x8d8f8c);
    pick(S.children[S.children.length-1],'trash',new THREE.Vector3(-0.55,0.3,3.02));
    W.solid(-0.74,-0.36,2.84,3.20);
    // 书桌下的箱子与袋子
    addUnderDeskStuff();
    // 地上的鞋：全部靠床/桌边，给中间通道让路
    const shoeData=[
      [0.62,2.72,0.20,[0xe8e6de,0xe8e6de]],[-0.62,2.55,-0.25,[0x22242a,0x22242a]],
      [-0.66,2.35,0.5,[0xd8d4c8,0xd8d4c8]],[0.64,1.72,0.1,[0x2b2e33,0x2b2e33]],
      [-0.66,0.95,0.35,[0xf0ede2,0xf0ede2]],[0.62,0.55,-0.3,[0x8f9294,0x8f9294]],
      [-0.64,-0.55,0.15,[0xcfd8d8,0xcfd8d8]],[0.62,-0.95,0.4,[0xb8b4a8,0xb8b4a8]],
      [-0.64,-1.55,0.2,[0xe6e2d6,0xe6e2d6]],[0.64,-2.15,-0.25,[0x22242a,0x22242a]],
      [-0.66,-2.55,0.3,[0x1f2124,0x1f2124]]
    ];
    shoeData.forEach(s=>addShoePair(S,s[0],s[1],s[2],s[3]));
    // 拖鞋也贴边
    for(let i=0;i<3;i++){
      const x=(i%2?0.62:-0.62), z=1.45-i*1.1;
      box(S,0.10,0.02,0.24,std({color:0xd9d3c4,roughness:.9}),x,0.012,z,0.2);
      box(S,0.02,0.03,0.10,std({color:0xd9d3c4,roughness:.9}),x,0.03,z+0.06);
    }
    // 洗衣篮（阳台）
    buildLaundryBasket();
    // 海报、日历
    addWallStuff();
    // 阳台晾着的衣服
    addBalconyLaundry();
    addSinkBrush();
    // 门边的书和杂物
    box(S,0.18,0.10,0.26,M.cardboard,-0.68,0.05,-1.20,0.3);

    // 空的布草袋、纸箱堆
    box(S,0.50,0.42,0.50,M.cardboard,0.95,0.21,3.20,0.08);
    box(S,0.44,0.30,0.44,M.cardboard,0.92,0.57,3.22,-0.06);
    box(S,0.40,0.30,0.34,std({color:0xb03a32,roughness:.85}),-0.95,0.15,2.95,0.2);
    // 床帘/爬梯/八床床品等增量件，保持原房间不动，只补功能
    if(W.buildBedExtras) W.buildBedExtras(S);
  };

  function addChairCloth(x,z,rot,color,h){
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; S.add(g);
    const m=std({color:color,roughness:.96,side:THREE.DoubleSide});
    const back=new THREE.Mesh(new THREE.PlaneGeometry(0.44,0.55,6,6),m);
    back.position.set(0,0.72,-0.22); back.rotation.x=-0.10; g.add(back);
    const seat=new THREE.Mesh(new THREE.PlaneGeometry(0.40,0.34,4,4),m);
    seat.rotation.x=-Math.PI/2; seat.position.set(0,0.49,0.02); g.add(seat);
    const sleeve=new THREE.Mesh(new THREE.PlaneGeometry(0.12,0.34),m);
    sleeve.position.set(-0.24,0.60,0.0); sleeve.rotation.y=1.1; g.add(sleeve);
  }

  function addUnderDeskStuff(){
    const items=[
      [1.30,0.22,1.05,0.46,0.38,0.36,M.cardboard],[1.22,0.18,1.60,0.40,0.28,0.34,M.cardboard],
      [-1.30,0.18,0.55,0.42,0.30,0.34,M.cardboard],
      [0.95,0.22,2.20,0.40,0.40,0.30,std({color:0xb03a32,roughness:.85})],
      [-0.98,0.20,-0.95,0.42,0.34,0.30,std({color:0x2b2f33,roughness:.9})],
      [1.02,0.18,-1.35,0.46,0.32,0.34,std({color:0x2e3b50,roughness:.9})]
    ];
    items.forEach(it=>{
      box(S,it[3],it[4],it[5],it[6],it[0],it[1],it[2],(Math.random()-0.5)*0.2);
    });
    // 书堆
    addBookPile(S,-1.18,0.05,1.22);
    addBookPile(S,1.18,0.05,0.45);
    // 行李箱（床下）
    addSuitcase(S,1.22,0,-3.32,0.42,0.52,0.26,0x3d4752,0.25);
    // 蓝色的袋子
    const bag=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.42,0.12),std({color:0x24478f,roughness:.9}));
    bag.position.set(1.02,0.32,1.18); bag.rotation.y=0.2; S.add(bag);
    // 白色的帆布袋
    const tote=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.38,0.10),std({color:0xe8e3d5,roughness:.95}));
    tote.position.set(-0.72,0.34,1.35); tote.rotation.y=-0.3; S.add(tote);
  }

  function buildWaterDispenser(){
    const g=new THREE.Group(); g.position.set(1.36,0,3.17); S.add(g);
    box(g,0.28,0.84,0.30,M.white,0,0.42,0);
    box(g,0.24,0.09,0.02,std({color:0x2a2d2e,roughness:.5}),0,0.70,0.151);
    // 两个龙头
    box(g,0.045,0.026,0.045,std({color:0xd23b34,roughness:.5}),-0.055,0.58,0.16);
    box(g,0.045,0.026,0.045,std({color:0x3576c4,roughness:.5}),0.055,0.58,0.16);
    // 水桶
    const glassM=std({color:0xc2d8e4,roughness:.16,transparent:true,opacity:.52});
    const bottle=new THREE.Mesh(new THREE.CylinderGeometry(0.115,0.125,0.33,16,1,false),glassM);
    bottle.position.y=1.005; g.add(bottle);
    cyl(g,0.05,0.115,0.09,16,glassM,0,1.20,0);
    cyl(g,0.042,0.042,0.025,12,std({color:0x2f6fae,roughness:.4}),0,1.25,0);
    // 水桶上的塑料膜
    const wrap=new THREE.Mesh(new THREE.CylinderGeometry(0.128,0.128,0.31,16,1,true),std({color:0xe9eef0,roughness:.4,transparent:true,opacity:.16,side:THREE.DoubleSide}));
    wrap.position.y=1.005; g.add(wrap);
    pick(g,'dispenser',new THREE.Vector3(1.36,0.9,3.36));
    W.solid(1.21,1.51,3.01,3.33);
  }

  function buildGuitar(){
    const g=new THREE.Group(); g.position.set(2.24,0,-4.52); g.rotation.y=-1.30; g.rotation.z=0.06; g.scale.setScalar(0.82); S.add(g);
    // 琴身
    const bodyMat=std({color:0xd2a45e,roughness:.35,metalness:.02});
    const b1=new THREE.Mesh(new THREE.SphereGeometry(0.18,18,12),bodyMat); b1.scale.set(1,1.15,0.22); b1.position.y=0.55; g.add(b1);
    const b2=new THREE.Mesh(new THREE.SphereGeometry(0.14,16,10),bodyMat); b2.scale.set(1,1.05,0.22); b2.position.y=0.82; g.add(b2);
    const hole=cyl(g,0.055,0.055,0.008,20,std({color:0x1d1a16,roughness:1}),0,0.67,0.041,Math.PI/2,0,0);
    // 琴颈
    box(g,0.035,0.62,0.028,std({color:0x6b4a2c,roughness:.55}),0,1.18,0);
    box(g,0.045,0.12,0.035,std({color:0x2a2320,roughness:.5}),0,1.53,0);
    for(let i=0;i<6;i++) box(g,0.002,0.62,0.002,std({color:0xd8d4c8,roughness:.4}),-0.012+i*0.005,1.18,0.016);
    // 支架
    box(g,0.03,0.10,0.03,M.black,0,0.28,0.10);
    box(g,0.03,0.10,0.03,M.black,-0.15,0.18,0.10);
    box(g,0.30,0.025,0.03,M.black,0,0.14,0.10);
    pick(g,'guitar',new THREE.Vector3(2.24,0.9,-4.52));
    W.solid(2.04,2.40,-4.72,-4.32);
  }

  function buildCeilingFan(){
    const g=new THREE.Group(); g.position.set(0.2,2.64,-2.92); S.add(g);
    cyl(g,0.035,0.035,0.20,8,M.white,0,0.12,0);
    cyl(g,0.10,0.10,0.09,16,M.white,0,0.0,0);
    const blades=new THREE.Group(); g.add(blades);
    for(let i=0;i<3;i++){
      const b=box(blades,0.46,0.012,0.12,M.cream,0.28,0,0);
      b.rotation.y=i*Math.PI*2/3; b.position.x=Math.cos(i*Math.PI*2/3)*0.28; b.position.z=Math.sin(i*Math.PI*2/3)*0.28;
      b.rotation.y=-i*Math.PI*2/3;
    }
    // 灯泡
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.045,10,8),new THREE.MeshBasicMaterial({color:0x5a564c}));
    bulb.position.y=-0.10; g.add(bulb);
    const light=new THREE.PointLight(0xffe0b0,0,4,2); light.position.y=-0.15; g.add(light);
    // 拉绳
    cyl(g,0.004,0.004,0.22,6,M.cream,0.05,-0.2,0.02);
    W.refs.fan=g; W.refs.fanBlades=blades; W.refs.fanLight=light; W.refs.fanBulb=bulb;
    pick(g,'ceilingFan',new THREE.Vector3(0.2,2.45,-2.92));
  }

  function buildLaundryBasket(){
    const g=new THREE.Group(); g.position.set(1.45,0,-5.54); S.add(g);
    cyl(g,0.24,0.20,0.42,14,std({color:0x3f6f8a,roughness:.8}),0,0.21,0);
    const clothes=new THREE.Mesh(new THREE.SphereGeometry(0.20,10,8),std({color:0x323a44,roughness:.95}));
    clothes.scale.set(1,0.35,1); clothes.position.y=0.42; g.add(clothes);
    const c2=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,6),std({color:0xd8d3c6,roughness:.95}));
    c2.scale.set(1,0.35,1); c2.position.set(0.08,0.48,0.02); g.add(c2);
    pick(g,'laundry',new THREE.Vector3(1.45,0.5,-5.54));
  }

  function addWallStuff(){
    // 日历
    const cal=new THREE.Mesh(new THREE.PlaneGeometry(0.25,0.34),new THREE.MeshBasicMaterial({map:T.calendar}));
    cal.position.set(1.688,1.65,2.05); cal.rotation.y=-Math.PI/2; S.add(cal);
    // 墙面留白：宿舍的墙本来就没那么多装饰
    // 挂钩 + 钥匙
    cyl(S,0.01,0.01,0.04,6,M.steelLight,-1.2,1.55,3.585,Math.PI/2,0,0);
    // 墙上的电费单
    const bill=new THREE.Mesh(new THREE.PlaneGeometry(0.10,0.14),new THREE.MeshBasicMaterial({map:T.paperNote}));
    bill.position.set(1.687,1.35,-0.15); bill.rotation.y=-Math.PI/2; S.add(bill);
  }

  function addBalconyLaundry(){
    const rodY=2.44, rodZ=-5.00;
    const cols=[0x24262a,0x2f3540,0xd8d5c9,0x3d4a63,0x1f2226,0x8f9294];
    W.refs.balconyClothes=[];
    for(let i=0;i<6;i++){
      const x=2.00-i*0.32;
      const h=0.50+Math.random()*0.16;
      const g=new THREE.Group(); g.position.set(x,rodY,rodZ); S.add(g);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(0.34,h,5,6),std({color:cols[i%cols.length],roughness:.95,side:THREE.DoubleSide}));
      const p=m.geometry.attributes.position;
      for(let k=0;k<p.count;k++) p.setZ(k,Math.sin(p.getY(k)*9)*0.012);
      m.geometry.computeVertexNormals();
      m.position.y=-h/2; m.rotation.y=(i%2?0.18:-0.12); g.add(m);
      // 衣架
      const hg=new THREE.Mesh(new THREE.TorusGeometry(0.10,0.004,4,10,Math.PI),M.steelLight);
      hg.position.y=0.0; hg.rotation.x=0; g.add(hg);
      box(g,0.02,0.06,0.02,M.steelLight,0,0.02,0);
      W.refs.balconyClothes.push(g);
    }
    // 杆上的夹子
    for(let i=0;i<4;i++) box(S,0.02,0.05,0.02,std({color:0xd9c04a,roughness:.6}),0.55+i*0.42,2.39,rodZ);
    // 晾衣杆的可点区域（很淡，几乎看不见）
    const hit=new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.55),
      new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.0,depthWrite:false,side:THREE.DoubleSide}));
    hit.position.set(1.18,2.10,rodZ+0.02); S.add(hit);
    pick(hit,'laundryRod',new THREE.Vector3(1.18,2.20,rodZ));
  }

  function addSinkBrush(){
    const g=new THREE.Group(); g.position.set(0.22,1.29,-4.58); S.add(g);
    cyl(g,0.042,0.038,0.11,10,std({color:0xdfe0d8,roughness:.45}),0,0.055,0);
    cyl(g,0.036,0.036,0.008,10,std({color:0xe9e5d8,roughness:.4}),0,0.113,0);
    // 两支牙刷：加粗一点，避免远看像两根不清不楚的细杆
    for(let i=0;i<2;i++){
      const h=box(g,0.016,0.12,0.016,std({color:i?0x4f8fa8:0xd47a6a,roughness:.55}),-0.014+i*0.028,0.155,0);
      h.rotation.z=(i?0.16:-0.14);
      box(g,0.018,0.032,0.022,std({color:0xe8e4d8,roughness:.6}),-0.014+i*0.028+(i?0.021:-0.019),0.222,0.004);
    }
    pick(g,'brush',new THREE.Vector3(0.22,1.38,-4.58));
  }

  function buildFoldingChair(){
    const g=new THREE.Group(); g.position.set(-0.70,0,3.30); g.rotation.y=-1.1; S.add(g);
    box(g,0.36,0.03,0.34,M.steelLight,0,0.45,0);
    box(g,0.34,0.32,0.03,M.steelLight,0,0.72,-0.16);
    [[-0.16,-0.15],[0.16,-0.15],[-0.16,0.15],[0.16,0.15]].forEach(p=>box(g,0.025,0.45,0.025,M.steel,p[0],0.225,p[1]));
    // 上面搭着一件衣服
    const cl=new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.46),std({color:0x39424e,roughness:.95,side:THREE.DoubleSide}));
    cl.position.set(0,0.70,0.02); cl.rotation.x=-0.2; g.add(cl);
    W.solid(-0.90,-0.50,3.10,3.50);
  }

})();


