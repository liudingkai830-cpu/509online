/* 509 原布局增量层：只加门外走廊、508/510/511 邻居和人物。
   509 室内、后部玻璃门、左侧卫浴、右侧阳台/洗衣区保持 world/furniture 原样。 */
(function(){
  const W=window.WORLD;
  if(!W) return;
  let S=W.scene;
  const M=W.mats;
  const box=W.box, cyl=W.cyl, plane=W.plane, std=W.std;

  const COR={x0:-14,x1:14,z0:3.60,z1:7.40,h:2.85};
  const ROOMS={
    r508:{x0:-10.0,x1:-5.50,z0:-4.60,z1:3.60,door:-7.85,label:'508宿舍 · 4人间',people:4},
    r510:{x0:3.52,x1:9.00,z0:-5.00,z1:3.60,door:6.25,label:'510宿舍 · 6人间',people:6},
    r511:{x0:9.12,x1:13.90,z0:-4.60,z1:3.60,door:11.45,label:'511宿舍 · 4人间',people:4}
  };
  W.COR=COR; W.ANNEX_ROOMS=ROOMS;

  function mat(color,rough,metal){ return std({color:color,roughness:rough==null?0.9:rough,metalness:metal||0}); }
  const wallMat=M.wall, ceilMat=M.ceiling, floorMat=M.floor;
  const trimMat=M.cream2, darkTrim=M.casing, metal=M.steelDark;

  function wall(x0,x1,z,y0,y1,material){
    const w=Math.max(0.01,x1-x0), h=Math.max(0.01,y1-y0);
    return box(S,w,h,0.16,material||wallMat,(x0+x1)/2,(y0+y1)/2,z);
  }
  function sideWall(x,z0,z1,material){
    const d=Math.max(0.01,z1-z0);
    return box(S,0.16,COR.h,d,material||wallMat,x,COR.h/2,(z0+z1)/2);
  }
  function ceiling(x0,x1,z0,z1){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),ceilMat);
    m.rotation.x=Math.PI/2; m.position.set((x0+x1)/2,COR.h-0.005,(z0+z1)/2); m.receiveShadow=true; S.add(m); return m;
  }
  function floor(x0,x1,z0,z1,material){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),material||floorMat);
    m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,0.002,(z0+z1)/2); m.receiveShadow=true; S.add(m); return m;
  }
  function labelTexture(text,w,h,fg,bg){
    const c=document.createElement('canvas'); c.width=w||512; c.height=h||128;
    const x=c.getContext('2d');
    x.fillStyle=bg||'#e8e2d4'; x.fillRect(0,0,c.width,c.height);
    x.strokeStyle='#7d7567'; x.lineWidth=6; x.strokeRect(5,5,c.width-10,c.height-10);
    x.fillStyle=fg||'#3f3a32'; x.textAlign='center'; x.textBaseline='middle';
    let size=52; const max=c.width-54;
    do{ x.font='600 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'; if(x.measureText(text).width<=max) break; size-=2; }while(size>22);
    x.fillText(text,c.width/2,c.height/2+2);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
  }
  function labelPlane(text,w,h,x,y,z,ry){
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelTexture(text)}));
    p.position.set(x,y,z); if(ry) p.rotation.y=ry; S.add(p); return p;
  }

  function buildCorridor(){
    floor(COR.x0,COR.x1,COR.z0,COR.z1,M.floor);
    ceiling(COR.x0,COR.x1,COR.z0,COR.z1);
    // 走廊两端和背墙
    sideWall(COR.x0-0.02,COR.z0,COR.z1,M.wall);
    sideWall(COR.x1+0.02,COR.z0,COR.z1,M.wall);
    box(S,COR.x1-COR.x0,2.85,0.16,M.wall,0,1.425,COR.z1);
    // 踢脚线
    box(S,COR.x1-COR.x0,0.09,0.03,darkTrim,0,0.045,COR.z1-0.105);
    box(S,0.03,0.09,COR.z1-COR.z0,darkTrim,COR.x0+0.105,0.045,(COR.z0+COR.z1)/2);
    box(S,0.03,0.09,COR.z1-COR.z0,darkTrim,COR.x1-0.105,0.045,(COR.z0+COR.z1)/2);
    // 前墙：509 原有立面保留在 x=-1.7..1.7，这里只补两侧与邻居门洞
    const z=3.66;
    const segs=[[COR.x0,-8.28],[-7.42,-1.70],[1.70,5.82],[6.68,10.98],[11.92,COR.x1]];
    segs.forEach(([a,b])=>{ if(b-a>0.02) wall(a,b,z,0,2.85,M.wall); });
    // 门洞上过梁
    [[-8.28,-7.42], [5.82,6.68], [10.98,11.92]].forEach(([a,b])=>{
      wall(a,b,z,2.10,2.85,M.wall);
    });
    // 509 入户门两侧的墙裙补齐
    box(S,0.04,2.85,0.19,M.cream2,-1.72,1.425,z);
    box(S,0.04,2.85,0.19,M.cream2, 1.72,1.425,z);
    // 天花板灯槽 + 点光
    const tubeMat=std({color:0xfff3d8,emissive:0xffdfae,emissiveIntensity:0.8,roughness:0.5});
    [-9.0,0,9.0].forEach(x=>{
      box(S,1.6,0.045,0.24,tubeMat,x,2.805,5.55);
      const l=new THREE.PointLight(0xffe1b4,0.62,11,2); l.position.set(x,2.62,5.55); l.castShadow=false; S.add(l);
    });
    // 走廊公告栏 / 消防栓 / 绿植，给走廊一点公共空间感
    const board=box(S,1.45,0.92,0.045,M.cork||M.cardboard,-4.3,1.60,7.29);
    labelPlane('5F · 宿舍公告栏',1.3,0.18,-4.3,1.93,7.25,Math.PI);
    for(let i=0;i<5;i++){
      const a=box(S,0.22,0.28,0.008,M.paper,-4.78+i*0.24,1.55,7.255);
      a.rotation.z=(i%3-1)*0.06;
    }
    const hyd=box(S,0.34,0.62,0.20,M.doorRed,10.4,0.80,7.28);
    box(S,0.26,0.05,0.02,M.steelLight,10.4,1.10,7.17);
    labelPlane('消防栓',0.36,0.11,10.4,0.45,7.17,Math.PI);
    // 走廊尽头窗，避免走廊像封闭盒子
    const winMat=std({color:0x9fb9bd,roughness:0.25,metalness:0.1,transparent:true,opacity:0.55});
    box(S,2.2,1.15,0.03,winMat,-13.86,1.60,5.45);
    box(S,2.3,0.07,0.10,M.cream,-13.82,2.20,5.45);
    box(S,0.07,1.25,0.10,M.cream,-13.82,1.60,4.36);
    box(S,0.07,1.25,0.10,M.cream,-13.82,1.60,6.54);
    // 门口壁灯（保留旧版门口暖光）
    box(S,0.16,0.05,0.05,M.steelDark,0.90,2.30,3.55);
    box(S,0.16,0.10,0.14,M.cream,0.90,2.24,3.60);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),new THREE.MeshBasicMaterial({color:0x5a564c}));
    bulb.position.set(0.90,2.20,3.62); S.add(bulb);
    const pl=new THREE.PointLight(0xffd9a8,0.45,4.5,2); pl.position.set(0.90,2.16,3.72); S.add(pl);
    W.refs.corridorLight=pl; W.refs.corridorBulb=bulb;
    // 碰撞：走廊外圈
    W.solid(COR.x0-0.16,COR.x0+0.04,COR.z0-0.1,COR.z1+0.1);
    W.solid(COR.x1-0.04,COR.x1+0.16,COR.z0-0.1,COR.z1+0.1);
    W.solid(COR.x0-0.1,COR.x1+0.1,COR.z1-0.04,COR.z1+0.16);
    // 前墙门洞两侧的碰撞（509 立面由旧版负责）
    segs.forEach(([a,b])=>{ if(b-a>0.02) W.solid(a,b,z-0.10,z+0.10); });
  }

  function makeDoor(x,label,id,side){
    const z=3.66;
    // 门套
    const casing=new THREE.Group(); casing.position.set(x,0,z+0.015); S.add(casing);
    box(casing,0.07,2.10,0.18,M.casing,-0.46,1.05,0);
    box(casing,0.07,2.10,0.18,M.casing, 0.46,1.05,0);
    box(casing,0.99,0.07,0.18,M.casing,0,2.075,0);
    box(casing,0.02,2.04,0.17,M.casing,-0.435,1.02,0);
    box(casing,0.02,2.04,0.17,M.casing, 0.435,1.02,0);
    const pivot=new THREE.Group(); pivot.position.set(x-0.435,0,z-0.02); S.add(pivot);
    const leaf=box(pivot,0.87,2.03,0.055,M.woodMid,0.435,1.015,0);
    box(pivot,0.66,0.42,0.012,M.woodDark,0.435,1.47,0.033);
    box(pivot,0.66,0.68,0.012,M.woodDark,0.435,0.72,0.033);
    box(pivot,0.66,0.42,0.012,M.woodDark,0.435,1.47,-0.033);
    box(pivot,0.66,0.68,0.012,M.woodDark,0.435,0.72,-0.033);
    box(pivot,0.025,0.16,0.035,M.chrome,0.79,1.02,0.05);
    box(pivot,0.09,0.025,0.035,M.chrome,0.84,1.04,0.05);
    // 门牌
    labelPlane(label,0.78,0.22,x,2.28,z+0.085,0);
    const state={group:pivot,open:false,dir:side==='left'?1:-1,angle:0,x:x};
    W.refs.annexDoors=W.refs.annexDoors||{};
    W.refs.annexDoors[id]=state;
    W.pick(pivot,id,new THREE.Vector3(x,1.1,z-0.20));
    return state;
  }

  function buildNeighbour(key,cfg){
    const {x0,x1,z0,z1,door,label}=cfg;
    const cx=(x0+x1)/2, w=x1-x0;
    floor(x0,x1,z0,z1,M.woodLight);
    ceiling(x0,x1,z0,z1);
    // 侧墙、后墙、前墙（除门洞）
    box(S,0.12,COR.h,z1-z0,M.wall,x0,COR.h/2,(z0+z1)/2);
    box(S,0.12,COR.h,z1-z0,M.wall,x1,COR.h/2,(z0+z1)/2);
    box(S,w,COR.h,0.12,M.wall,cx,COR.h/2,z0);
    // 前墙由走廊前墙承担；室内侧加一圈墙裙
    box(S,w,0.09,0.03,M.cream2,cx,0.045,z1-0.105);
    // 门
    makeDoor(door,label,key,door<cx?'left':'right');
    // 顶灯
    const tubeMat=std({color:0xfff3d8,emissive:0xffdfae,emissiveIntensity:0.7,roughness:0.5});
    box(S,1.0,0.035,0.22,tubeMat,cx,2.805,z1-2.6);
    const l=new THREE.PointLight(0xffe1b4,0.55,8,2); l.position.set(cx,2.55,z1-2.4); l.castShadow=false; S.add(l);
    // 窗（后墙），让邻居不是黑盒
    const winMat=std({color:0x9fb9bd,roughness:0.25,metalness:0.1,transparent:true,opacity:0.48});
    const ww=Math.min(1.8,w-0.8);
    box(S,ww,1.05,0.03,winMat,cx,1.62,z0+0.07);
    box(S,ww+0.10,0.06,0.10,M.cream,cx,2.18,z0+0.09);
    box(S,ww+0.10,0.06,0.10,M.cream,cx,1.06,z0+0.09);
    box(S,0.06,1.16,0.10,M.cream,cx-ww/2-0.03,1.62,z0+0.09);
    box(S,0.06,1.16,0.10,M.cream,cx+ww/2+0.03,1.62,z0+0.09);
    box(S,0.035,1.04,0.035,M.cream,cx,1.62,z0+0.1);
    box(S,ww,0.035,0.035,M.cream,cx,1.62,z0+0.1);
    // 两侧窗帘
    const curMat=std({color:key==='r510'?0x8b9b8f:0x9a8878,roughness:.95,side:THREE.DoubleSide});
    [cx-ww/2-0.20,cx+ww/2+0.20].forEach(x=>{
      const c=new THREE.Mesh(new THREE.PlaneGeometry(0.38,1.45,8,8),curMat);
      c.position.set(x,1.48,z0+0.14); c.castShadow=true; S.add(c);
    });
    // 中间地毯
    const rugMat=std({color:key==='r510'?0x687a70:0x7c6b5d,roughness:.98});
    const rug=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6,w-1.3),1.5),rugMat);
    rug.rotation.x=-Math.PI/2; rug.position.set(cx,0.010,(z0+z1)/2+0.2); rug.receiveShadow=true; S.add(rug);
    box(S,Math.min(2.7,w-1.2),0.025,0.025,std({color:0xd9d0bf,roughness:.95}),cx,0.022,(z0+z1)/2+0.95);

    // 家具
    buildNeighbourFurniture(key,cfg);
    // 碰撞：侧墙、后墙、门洞两侧
    W.solid(x0-0.08,x0+0.04,z0-0.08,z1);
    W.solid(x1-0.04,x1+0.08,z0-0.08,z1);
    W.solid(x0,x1,z0-0.08,z0+0.04);
    W.solid(x0,door-0.47,z1-0.10,z1+0.10);
    W.solid(door+0.47,x1,z1-0.10,z1+0.10);
  }

  function bunk(cx,cz,color,id){
    // 1.0m 宽、2.0m 长的上下铺，邻宿舍使用旧宿舍同款木架
    const g=new THREE.Group(); g.position.set(cx,0,cz); S.add(g);
    const frame=color||M.steelDark;
    const wood=M.woodMid;
    [[-0.48,-0.98],[0.48,-0.98],[-0.48,0.98],[0.48,0.98]].forEach(([x,z])=>{
      box(g,0.055,1.86,0.055,frame,x,0.93,z);
    });
    // 上下铺床板与床垫
    [0.42,1.52].forEach(y=>{
      box(g,0.94,0.065,1.92,wood,0,y,0);
      box(g,0.88,0.14,1.82,M.mattress,0,y+0.10,0);
      box(g,0.62,0.10,0.34,std({color:0xe7e2d5,roughness:0.95}),0,y+0.18,-0.68);
      box(g,0.84,0.10,1.25,id%2?M.blanketBlue:M.plaid,0,y+0.18,0.36);
    });
    // 侧护栏
    [1.92,2.12].forEach(y=>{
      box(g,0.04,0.04,1.9,frame,-0.48,y,0); box(g,0.04,0.04,1.9,frame,0.48,y,0);
    });
    for(let i=0;i<4;i++){ box(g,0.04,0.20,0.04,frame,-0.48,2.00,-0.75+i*0.48); box(g,0.04,0.20,0.04,frame,0.48,2.00,-0.75+i*0.48); }
    // 小爬梯
    [-0.20,0.20].forEach(x=>box(g,0.035,1.55,0.035,frame,x,0.78,1.02));
    for(let i=0;i<4;i++) box(g,0.44,0.035,0.045,frame,0,0.35+i*0.36,1.02);
    // 桌子（床尾）
    const dg=new THREE.Group(); dg.position.set(0,0,1.55); g.add(dg);
    box(dg,0.92,0.045,0.50,M.woodLight,0,0.74,0);
    box(dg,0.05,0.72,0.05,M.steelDark,-0.42,0.37,0.20); box(dg,0.05,0.72,0.05,M.steelDark,0.42,0.37,0.20);
    box(dg,0.46,0.60,0.035,M.cabinet,0,0.72,-0.22);
    // 桌前椅（朝书桌，背对门）
    const cg=new THREE.Group(); cg.position.set(0,0,2.02); g.add(cg);
    box(cg,0.40,0.045,0.36,M.fabricGrey,0,0.45,0);
    box(cg,0.38,0.40,0.045,M.fabricGrey,0,0.66,0.17);
    [[-0.16,0.14],[0.16,0.14],[-0.16,-0.14],[0.16,-0.14]].forEach(([x,z])=>box(cg,0.045,0.43,0.045,M.steelDark,x,0.22,z));
    return g;
  }

  function buildNeighbourFurniture(key,cfg){
    const {x0,x1,z0,z1,door}=cfg, cx=(x0+x1)/2, w=x1-x0;
    const backZ=z0+1.18;
    if(key==='r508'||key==='r511'){
      // 两架上下铺，靠左右墙，留出中间通道
      bunk(x0+0.62,backZ,key==='r508'?M.steelDark:M.steelLight,1);
      bunk(x1-0.62,backZ,key==='r508'?M.steelLight:M.steelDark,2);
      // 靠门前两张桌
      [[x0+0.78,z1-1.15],[x1-0.78,z1-1.15]].forEach(([x,z])=>{
        box(S,0.60,0.045,1.05,M.woodLight,x,0.74,z);
        box(S,0.05,0.72,0.05,M.steelDark,x-0.24,0.37,z-0.42);
        box(S,0.05,0.72,0.05,M.steelDark,x+0.24,0.37,z-0.42);
        box(S,0.44,0.54,0.035,M.cabinet,x,0.72,z+0.30);
        box(S,0.42,0.05,0.42,M.fabricGrey,x,0.46,z+0.55);
        W.solid(x-0.32,x+0.32,z-0.55,z+0.55);
      });
    } else {
      // 510 六人间：三架上下铺，左右各一架、后墙一架
      bunk(x0+0.62,z1-2.55,M.steelDark,1);
      bunk(x1-0.62,z1-2.55,M.steelLight,2);
      bunk(cx,z0+1.15,M.steelDark,3);
      // 一组公共长桌
      box(S,1.85,0.05,0.62,M.woodLight,cx,0.74,z1-1.55);
      box(S,0.06,0.72,0.06,M.steelDark,cx-0.82,0.37,z1-1.55);
      box(S,0.06,0.72,0.06,M.steelDark,cx+0.82,0.37,z1-1.55);
      box(S,1.70,0.08,0.04,M.cream2,cx,0.42,z1-1.55);
      W.solid(cx-0.95,cx+0.95,z1-1.9,z1-1.15);
    }
    // 衣柜
    const wx=key==='r510'?x0+0.42:(door<x0+w/2?x1-0.46:x0+0.46);
    box(S,0.58,1.95,0.62,M.woodMid,wx,0.975,z1-0.58);
    box(S,0.02,1.70,0.52,M.woodDark,wx+0.30,0.98,z1-0.58);
    box(S,0.025,0.16,0.025,M.chrome,wx+0.32,1.05,z1-0.34);
  }

  /* 人物：参考新套间的低多边形人物，但不抢 509 主通道 */
  const SKIN=[0xe0b08d,0xd6a07d,0xe8bf9e,0xc98d6c], SHIRT=[0x466b7b,0x7d8f6c,0xa85b4f,0x5a5f75,0xc09a58,0x7a6d91], PANTS=[0x3c414b,0x4b4238,0x2f4655], HAIR=[0x2b211c,0x3a2a1f,0x1e1a18,0x4a3527];
  function person(cfg){
    const g=new THREE.Group(); g.position.set(cfg.x,0,cfg.z); g.rotation.y=cfg.rot||0; S.add(g);
    const skin=std({color:cfg.skin||SKIN[0],roughness:0.78});
    const shirt=std({color:cfg.shirt||SHIRT[0],roughness:0.92});
    const pants=std({color:cfg.pants||PANTS[0],roughness:0.94});
    const hairMat=std({color:cfg.hair||HAIR[0],roughness:0.9});
    const shoe=std({color:0x303234,roughness:0.82});
    const sit=cfg.pose==='sit';
    function head(y){
      const h=new THREE.Mesh(new THREE.SphereGeometry(0.135,14,10),skin); h.position.set(0,y,0); h.castShadow=true; g.add(h);
      cyl(g,0.052,0.060,0.11,10,skin,0,y-0.15,0);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.142,14,8,0,Math.PI*2,0,Math.PI*0.62),hairMat);
      cap.position.set(0,y+0.025,-0.005); cap.castShadow=true; g.add(cap);
      box(g,0.052,0.15,0.052,hairMat,-0.138,y-0.03,-0.06);
      box(g,0.052,0.15,0.052,hairMat,0.138,y-0.03,-0.06);
      box(g,0.025,0.022,0.012,std({color:0x1d1a17,roughness:0.5}),-0.051,y+0.026,0.124);
      box(g,0.025,0.022,0.012,std({color:0x1d1a17,roughness:0.5}),0.051,y+0.026,0.124);
      box(g,0.024,0.048,0.032,std({color:new THREE.Color(cfg.skin||SKIN[0]).multiplyScalar(0.92),roughness:0.8}),0,y-0.008,0.132);
      box(g,0.058,0.012,0.01,std({color:0x8f5e52,roughness:0.8}),0,y-0.067,0.125);
      box(g,0.024,0.052,0.038,skin,-0.135,y,0); box(g,0.024,0.052,0.038,skin,0.135,y,0);
    }
    if(sit){
      box(g,0.42,0.54,0.26,shirt,0,0.91,0);
      box(g,0.46,0.10,0.28,std({color:new THREE.Color(cfg.shirt||SHIRT[0]).multiplyScalar(0.9),roughness:0.9}),0,0.66,0);
      [-0.11,0.11].forEach(x=>{ box(g,0.14,0.14,0.42,pants,x,0.53,0.18); box(g,0.11,0.42,0.11,pants,x,0.29,0.37); box(g,0.15,0.075,0.26,shoe,x,0.045,0.48); });
      [-0.255,0.255].forEach(x=>{ box(g,0.09,0.36,0.10,shirt,x,0.92,0.01); box(g,0.075,0.30,0.085,shirt,x*0.92,0.71,0.14); box(g,0.08,0.085,0.10,skin,x*0.88,0.58,0.22); });
      head(1.36);
    } else {
      [-0.10,0.10].forEach(x=>{ cyl(g,0.073,0.082,0.76,10,pants,x,0.40,0); box(g,0.13,0.065,0.25,shoe,x,0.04,0.06); });
      box(g,0.44,0.56,0.26,shirt,0,1.08,0);
      box(g,0.46,0.09,0.28,std({color:new THREE.Color(cfg.shirt||SHIRT[0]).multiplyScalar(0.9),roughness:0.9}),0,0.82,0);
      [-0.25,0.25].forEach(x=>{ box(g,0.095,0.50,0.10,shirt,x,1.05,0); box(g,0.085,0.10,0.09,skin,x,0.77,0.005); });
      head(1.50);
    }
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
    W.refs.people=W.refs.people||[]; W.refs.people.push(g); return g;
  }

  function buildPeople(){
    // 509：两人在门前书桌自习，一人在阳台，主通道和玻璃门前留空
    person({x:-0.93,z:0.55,rot:-Math.PI/2,pose:'sit',shirt:SHIRT[0],pants:PANTS[1],skin:SKIN[0],hair:HAIR[0]});
    person({x:0.93,z:0.55,rot:Math.PI/2,pose:'sit',shirt:SHIRT[2],pants:PANTS[0],skin:SKIN[1],hair:HAIR[1]});
    person({x:2.10,z:-4.35,rot:-Math.PI/2,pose:'stand',shirt:SHIRT[4],pants:PANTS[2],skin:SKIN[2],hair:HAIR[2]});
    // 邻居
    person({x:-9.05,z:0.05,rot:0,pose:'stand',shirt:SHIRT[3],pants:PANTS[0],skin:SKIN[0],hair:HAIR[3]});
    person({x:5.02,z:0.05,rot:0,pose:'sit',shirt:SHIRT[5],pants:PANTS[2],skin:SKIN[1],hair:HAIR[0]});
    person({x:7.92,z:-1.25,rot:Math.PI/2,pose:'stand',shirt:SHIRT[1],pants:PANTS[1],skin:SKIN[2],hair:HAIR[1]});
    person({x:12.35,z:0.05,rot:-Math.PI/2,pose:'stand',shirt:SHIRT[2],pants:PANTS[2],skin:SKIN[3],hair:HAIR[3]});
  }

  /* 八人版桌椅：原四张宽桌改为同两侧墙、同一前部区域的八张窄桌，
     书桌和椅子各八套；不占中间主通道。 */
  W.buildEightDesks=function(scene){
    S=scene;
    const tops=[M.woodLight,std({color:0xc9b79e,roughness:.72}),std({color:0xd7d2c5,roughness:.7})];
    const zs=[0.55,1.17,1.79,2.41];
    const deskIds=[];
    for(const side of [-1,1]){
      const backX=side<0?-1.70:1.70;
      const cx=backX-side*0.27;
      zs.forEach((z,i)=>{
        const id='desk8_'+(side<0?'L':'R')+(i+1);
        const g=new THREE.Group(); S.add(g);
        const topMat=tops[(i+(side<0?0:1))%tops.length];
        const top=box(g,0.54,0.035,0.55,topMat,cx,0.752,z); top.receiveShadow=true;
        W.solid(cx-0.27,cx+0.27,z-0.275,z+0.275);
        W.pick(top,id,new THREE.Vector3(cx,0.79,z));
        // 桌腿
        [[cx-0.24,z-0.24],[cx-0.24,z+0.24],[cx+0.24,z-0.24],[cx+0.24,z+0.24]].forEach(([x,zz])=>{
          box(g,0.032,0.73,0.032,M.steelDark,x,0.365,zz);
        });
        box(g,0.50,0.02,0.03,M.steelDark,cx,0.20,z-0.24);
        box(g,0.50,0.02,0.03,M.steelDark,cx,0.20,z+0.24);
        // 靠墙只留一条窄背板，避免八张桌连成一堵白墙
        box(g,0.015,0.18,0.50,std({color:0xded9cc,roughness:.9}),backX-side*0.045,0.92,z);
        // 桌前小挡板
        box(g,0.02,0.20,0.46,std({color:0xb9b4a6,roughness:.9}),cx-side*0.255,0.58,z);
        // 桌面物件：交替放笔记本/书/台灯/水杯
        if(i===1||i===2){
          const lg=new THREE.Group(); lg.position.set(cx,0.79,z); lg.rotation.y=side<0?Math.PI/2:-Math.PI/2; g.add(lg);
          box(lg,0.30,0.012,0.22,std({color:0x3c4148,roughness:.5}),0,0.008,0);
          const scr=box(lg,0.30,0.19,0.010,std({color:0x22262b,roughness:.35}),0,0.105,-0.115);
          scr.rotation.x=-0.18;
          box(lg,0.29,0.17,0.002,std({color:0x6d8b9d,emissive:0x2a3f4e,emissiveIntensity:.35,roughness:.4}),0,0.108,-0.108);
        } else if(i===0){
          box(g,0.24,0.05,0.16,std({color:0x7b4e42,roughness:.85}),cx-0.05,0.79,z+0.10,0.05);
          box(g,0.22,0.04,0.15,std({color:0xe7dfce,roughness:.9}),cx-0.04,0.83,z+0.10,-0.03);
        } else {
          const cup=cyl(g,0.035,0.030,0.10,12,std({color:0xe9e6dd,roughness:.5}),cx+0.12,0.81,z+0.13);
          const lamp=cyl(g,0.055,0.065,0.02,12,M.steelDark,cx-0.13,0.775,z-0.12);
          box(g,0.025,0.26,0.025,M.steelDark,cx-0.13,0.90,z-0.12);
          const shade=box(g,0.12,0.07,0.12,std({color:0xe8dfc8,roughness:.7}),cx-0.07,1.03,z-0.12);
          shade.rotation.z=0.2;
        }
        // 桌间隔板取消：八张桌已经够密，再做隔断会挡视线
        deskIds.push(id);
      });
    }
    W.refs.desk8Ids=deskIds;
  };

  W.buildEightChairs=function(scene){
    S=scene;
    const zs=[0.55,1.17,1.79,2.41];
    const chairCols=[0x5f6872,0x3d454d,0x7a6c58,0x596b62];
    W.refs.chair8Positions=W.refs.chair8Positions||{};
    for(const side of [-1,1]){
      zs.forEach((z,i)=>{
        const id='chair8_'+(side<0?'L':'R')+(i+1);
        const x=side*0.93;
        const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=side<0?Math.PI/2:-Math.PI/2; S.add(g);
        const col=std({color:chairCols[(i+(side<0?0:2))%chairCols.length],roughness:.92});
        box(g,0.42,0.05,0.38,col,0,0.45,0);
        box(g,0.38,0.22,0.050,col,0,0.54,-0.17);
        box(g,0.05,0.43,0.05,M.steelDark,-0.17,0.23,0.15);
        box(g,0.05,0.43,0.05,M.steelDark,0.17,0.23,0.15);
        box(g,0.05,0.43,0.05,M.steelDark,-0.17,0.23,-0.15);
        box(g,0.05,0.43,0.05,M.steelDark,0.17,0.23,-0.15);
        box(g,0.38,0.035,0.035,M.steelDark,0,0.24,0.15);
        W.pick(g,id,new THREE.Vector3(x,0.55,z));
        W.refs.chair8Positions[id]={x:x,z:z,yaw:side<0?Math.PI/2:-Math.PI/2,stand:{x:side*0.46,z:z}};
      });
    }
  };

  /* 原床增量：8 张独立床帘、同侧两床中间的直立爬梯、可掀盖被子 */
  const BED_GROUPS=[
    {group:'bed1',side:-1,z0:-1.80,front:'bed1',rear:null,top:'bed5'},
    {group:'bed2',side:-1,z0:-3.60,front:null,rear:'bed2',top:'bed6'},
    {group:'bed7',side: 1,z0:-3.60,front:null,rear:'bed7',top:'bed7'},
    {group:'bed8',side: 1,z0:-1.80,front:'bed8',rear:null,top:'bed8'}
  ];
  // 实际下铺编号：左前1、左后2、右前4、右后3；上铺：5、6、8、7
  const BED_LOGICAL={
    bed1:{group:'bed1',level:'bot',x:-1.24,z:-1.22,top:false},
    bed2:{group:'bed2',level:'bot',x:-1.24,z:-3.02,top:false},
    bed3:{group:'bed7',level:'bot',x:1.24,z:-3.02,top:false},
    bed4:{group:'bed8',level:'bot',x:1.24,z:-1.22,top:false},
    bed5:{group:'bed1',level:'top',x:-1.24,z:-1.22,top:true},
    bed6:{group:'bed2',level:'top',x:-1.24,z:-3.02,top:true},
    bed7:{group:'bed7',level:'top',x:1.24,z:-3.02,top:true},
    bed8:{group:'bed8',level:'top',x:1.24,z:-1.22,top:true}
  };
  W.BED_LOGICAL=BED_LOGICAL;

  W.buildBedExtras=function(scene){
    S=scene;
    W.refs.curtains8=W.refs.curtains8||{};
    const groupInfo={
      bed1:{side:-1,z0:-1.80,logicalTop:'bed5',logicalBot:'bed1'},
      bed2:{side:-1,z0:-3.60,logicalTop:'bed6',logicalBot:'bed2'},
      bed7:{side:1,z0:-3.60,logicalTop:'bed7',logicalBot:'bed3'},
      bed8:{side:1,z0:-1.80,logicalTop:'bed8',logicalBot:'bed4'}
    };
    const colors={bed1:0xa8aaa4,bed2:0x87917f,bed3:0xb0836f,bed4:0x6f8497,bed5:0x3b4c69,bed6:0xc3b49a,bed7:0x9d6a52,bed8:0x303b4d};
    const star={bed5:true,bed7:true,bed8:true};
    Object.keys(groupInfo).forEach(gid=>{
      const info=groupInfo[gid];
      // 旧版整幅床帘只保留顶篷，侧帘改为上下铺独立帘，8 张床各有颜色
      ['bedCurtain_','bedCurtainTop_','bedFootCurtain_','bedFootCurtainTop_'].forEach(pre=>{ const m=W.refs[pre+gid]; if(m) m.visible=false; });
      [info.logicalBot,info.logicalTop].forEach((lid,idx)=>{
        const top=idx===1, h=top?0.74:0.98, y=top?1.925:0.94;
        const mat=std({map:star[lid]?window.TEX.fabricStar:window.TEX.fabricGrey,color:colors[lid],roughness:0.95,side:THREE.DoubleSide});
        const w=1.90;
        const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h,18,4),mat);
        panel.geometry.translate(w/2,0,0);
        panel.rotation.y=info.side<0?Math.PI/2:-Math.PI/2;
        panel.position.set(info.side<0?-0.775:0.775,y,info.z0+0.035);
        panel.castShadow=true; panel.receiveShadow=true; S.add(panel);
        // 帘头
        box(S,0.035,0.055,1.92,std({color:colors[lid],roughness:0.9}),info.side<0?-0.79:0.79,top?2.255:1.40,info.z0+1.00);
        W.refs.curtains8[lid]={panel:panel,side:info.side,open:true};
      });
    });
    // 同侧两张上铺中间的直立爬梯：左、右各一部
    function ladder(x,z,id){
      const g=new THREE.Group(); g.position.set(x,0,z); S.add(g);
      [-0.24,0.24].forEach(dz=>box(g,0.035,2.06,0.035,M.steelLight,0,1.03,dz));
      for(let i=0;i<7;i++) box(g,0.035,0.032,0.52,M.steelLight,0,0.36+i*0.27,0);
      // 顶部挂钩，视觉上挂在上铺床沿
      box(g,0.32,0.045,0.045,M.steelLight,0,2.03,0.22);
      box(g,0.32,0.045,0.045,M.steelLight,0,2.03,-0.22);
      W.pick(g,id,new THREE.Vector3(x,1.05,z));
      W.refs[id]=g;
    }
    ladder(-0.60,-2.70,'ladderL');
    ladder( 0.60,-2.70,'ladderR');
    // 给床品加可交互标记，旧版没有被子开关
    W.refs.bedBlankets=W.refs.bedBlankets||{};
    Object.keys(BED_LOGICAL).forEach(id=>{
      const d=BED_LOGICAL[id], refs=W.refs.bedBedding&&W.refs.bedBedding[d.group+'_'+(d.top?'top':'bot')];
      if(refs) W.refs.bedBlankets[id]={duvet:refs.duvet,hang:refs.hang,on:true};
    });
  };

  W.buildAnnex=function(scene){
    S=scene;
    W.refs=W.refs||{};
    W.noSunShadow=true;
    buildCorridor();
    Object.keys(ROOMS).forEach(k=>buildNeighbour(k,ROOMS[k]));
    buildPeople();
    // 供交互/测试使用
    W.ANNEX={corridor:COR,rooms:ROOMS,doors:W.refs.annexDoors};
  };
})();
