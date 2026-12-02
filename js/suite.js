/* 509 —— 八人套间、双独立卫浴、双人洗漱台、共享走廊与邻居宿舍。
   这一版把原来单间宿舍扩成 509 套间，并铺出 5F 走廊。 */
(function(){
  const W=window.WORLD, M=W.mats, T=window.TEX;
  const std=W.std, box=W.box, plane=W.plane, cyl=W.cyl;
  let S=null;

  W.ROOM = { x0:-3.4, x1:3.4, z0:-10.2, z1:-0.2, h:3.4 };
  W.VEST = { x0:-3.4, x1:3.4, z0:-0.2, z1:3.2, h:2.85 };
  W.COR  = { x0:-14.0, x1:14.0, z0:3.2, z1:7.4, h:2.85 };
  W.BATHS = [
    {id:'bathA', x0:-5.35, x1:-3.4, z0:1.55, z1:3.10, doorZ0:2.00, doorZ1:2.84},
    {id:'bathB', x0:-5.35, x1:-3.4, z0:-0.05, z1:1.40, doorZ0:0.30, doorZ1:1.14}
  ];
  W.BOUNDS = { x0:-13.82, x1:13.82, z0:-10.05, z1:7.22 };
  W.NEIGHBORS = [
    {id:'room508', label:'508宿舍', capacity:4, x0:-10.00, x1:-5.50, z0:-4.40, z1:3.2, doorX:-7.45, tint:0x718b7b},
    {id:'room510', label:'510宿舍', capacity:6, x0:3.52, x1:9.00, z0:-5.00, z1:3.2, doorX:6.20, tint:0x9c7d68},
    {id:'room511', label:'511宿舍', capacity:4, x0:9.12, x1:13.90, z0:-4.40, z1:3.2, doorX:11.50, tint:0x7c839d}
  ];

  /* 每种床帘/被子都是独立颜色；8 张床没有一套重复 */
  const CURTAIN = [
    std({color:0x74899b, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0x8c9c7e, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0xb07b62, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0xc3a25f, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0x7f6b83, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0x4f8b8a, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0x777d80, roughness:0.96, side:THREE.DoubleSide}),
    std({color:0x9b6860, roughness:0.96, side:THREE.DoubleSide})
  ];
  const BEDDING = [
    std({color:0xe6dcc8, roughness:0.95}),
    std({color:0x8fae9b, roughness:0.95}),
    std({color:0xd9a08e, roughness:0.95}),
    std({color:0xd8b56e, roughness:0.95}),
    std({color:0xa89ab8, roughness:0.95}),
    std({color:0x8fbfc1, roughness:0.95}),
    std({color:0xb9b9b0, roughness:0.95}),
    std({color:0xc98f86, roughness:0.95})
  ];
  const SKIN=[0xd9b08c,0xc99575,0xe0bea0,0xc88f72];
  const HAIR=[0x211a16,0x30231b,0x171717,0x3b2a20];
  const SHIRT=[0x596b82,0x815e53,0x647a66,0x6d657e,0x8a775d,0x4f7271];
  const PANTS=[0x30363d,0x4a4540,0x34424a,0x2f3338];

  function tiled(tex,rx,ry,color,rough){
    const t=tex.clone(); t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(Math.max(0.6,rx),Math.max(0.6,ry));
    t.anisotropy=8; t.generateMipmaps=true; t.needsUpdate=true;
    return std({map:t,color:color===undefined?0xffffff:color,roughness:rough===undefined?0.92:rough,metalness:0});
  }
  function wall(w,h,d,x,y,z,ry){
    const m=box(S,w,h,d,tiled(T.wall,Math.max(1,w/2.6),Math.max(1,h/2.6),0xf5eddf,0.96),x,y,z,ry);
    return m;
  }
  function floorBox(w,d,x,z,mat){
    const m=plane(S,w,d,mat||tiled(T.floor,Math.max(1,w/1.8),Math.max(1,d/1.8),0xf0dfc5,0.8),x,0.002,z,-Math.PI/2,0,0);
    m.receiveShadow=true; return m;
  }
  function roof(w,d,x,z,y){
    box(S,w,0.14,d,M.ceiling,x,y+0.08,z);
  }
  function ceilingPlane(w,d,x,z,y){
    const m=plane(S,w,d,M.ceiling,x,y,z,Math.PI/2,0,0);
    m.receiveShadow=true; return m;
  }
  function label(text,sub,fg,bg,w,h){
    const c=document.createElement('canvas'); c.width=512; c.height=256;
    const x=c.getContext('2d');
    x.fillStyle=bg||'#f3efdf'; x.fillRect(0,0,512,256);
    x.strokeStyle='rgba(70,56,40,.38)'; x.lineWidth=6; x.strokeRect(8,8,496,240);
    x.fillStyle=fg||'#3f352b'; x.textAlign='center';
    x.font='700 62px "Songti SC","Noto Serif SC",serif';
    x.fillText(text,256,sub?115:150);
    if(sub){ x.font='28px "PingFang SC",Arial'; x.fillStyle='rgba(63,53,43,.72)'; x.fillText(sub,256,175); }
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
    return new THREE.MeshBasicMaterial({map:t});
  }
  function doorFrame(x,z,width,colorMat){
    const g=new THREE.Group(); g.position.set(0,0,0); S.add(g);
    const fm=colorMat||M.casing;
    const side=.075, topH=.07, depth=.17;
    const l=box(g,side,2.16,depth,fm,x-width/2-side/2,1.08,z+0.005);
    const r=box(g,side,2.16,depth,fm,x+width/2+side/2,1.08,z+0.005);
    const t=box(g,width+side*2,topH,depth,fm,x,2.16,z+0.005);
    const jl=box(g,0.02,2.08,depth-.02,fm,x-width/2+0.005,1.04,z+0.005);
    const jr=box(g,0.02,2.08,depth-.02,fm,x+width/2-0.005,1.04,z+0.005);
    [l,r,t,jl,jr].forEach(m=>{m.castShadow=false;m.receiveShadow=false;});
    return g;
  }
  function makeDoor(cfg){
    const {id,x,z,width=1.0,height=2.06,color=0x8d2a2d,open=-1.45,labelText,labelSub}=cfg;
    const fm=cfg.frame||M.casing;
    doorFrame(x,z,width,fm);
    const hinge=new THREE.Group(); hinge.position.set(x-width/2,0,z-0.005); S.add(hinge);
    const leaf=box(hinge,width,height,0.055,std({color:color,roughness:0.86,metalness:0}),width/2,height/2,0);
    // 门芯压线只做外凸，不和门板共面
    const inset=std({color:new THREE.Color(color).multiplyScalar(0.78),roughness:0.9});
    box(hinge,width*0.72,height*0.30,0.012,inset,width/2,height*0.70,0.034);
    box(hinge,width*0.72,height*0.26,0.012,inset,width/2,height*0.31,0.034);
    // 门把手
    box(hinge,0.035,0.15,0.028,M.steelDark,width-0.12,0.98,0.045);
    box(hinge,0.10,0.032,0.028,M.steelLight,width-0.07,1.00,0.047);
    // 门牌：统一在走廊侧
    if(labelText){
      const mat=label(labelText,labelSub,'#3b3025','#f3efdf');
      const plaque=new THREE.Mesh(new THREE.BoxGeometry(0.68,0.36,0.022),std({color:0xd7c9ac,roughness:0.7}));
      plaque.position.set(width/2,1.53,0.038); hinge.add(plaque);
      const s=new THREE.Mesh(new THREE.PlaneGeometry(0.63,0.32),mat);
      s.position.set(width/2,1.53,0.052); hinge.add(s);
    }
    W.refs.doors=W.refs.doors||{};
    W.refs.doors[id]={type:'hinge',pivot:hinge,closed:0,open:open,state:false};
    W.pick(hinge,id,new THREE.Vector3(x,1.2,z+0.15));
    return hinge;
  }
  function makeBathDoor(b){
    const id='door_'+b.id;
    const zc=(b.doorZ0+b.doorZ1)/2;
    const w=b.doorZ1-b.doorZ0;
    // 门套贴着 x=-3.4 的墙，开口上下做厚套
    const casingMat=std({color:0xcbb99b,roughness:0.66,metalness:0.02});
    box(S,0.07,2.10,0.07,casingMat,-3.325,1.05,b.doorZ0-0.035);
    box(S,0.07,2.10,0.07,casingMat,-3.325,1.05,b.doorZ1+0.035);
    box(S,0.07,0.08,w+0.14,casingMat,-3.325,2.10,zc);
    const panel=box(S,0.045,2.0,w-0.035,std({color:0xd7cdb9,roughness:0.84}),-3.365,1.0,zc);
    // 磨砂玻璃芯：让浅色推拉门一眼看出是卫浴门
    const frostMat=std({color:0xaec7c2,transparent:true,opacity:0.62,roughness:0.22,metalness:0.04});
    const frost=new THREE.Mesh(new THREE.BoxGeometry(0.012,1.30,w*0.55),frostMat);
    frost.position.set(0.024,0.10,0); panel.add(frost);
    // 推拉门把手
    box(S,0.035,0.13,0.025,M.steelLight,-3.337,1.02,zc-w/2+0.14);
    W.refs.doors=W.refs.doors||{};
    W.refs.doors[id]={type:'slideZ',mesh:panel,closedZ:zc,openZ:zc+w*0.86,state:false};
    W.pick(panel,id,new THREE.Vector3(-3.33,1.1,zc));
  }

  /* ---------- 套间外壳 ---------- */
  function shell509(){
    const r=W.ROOM, v=W.VEST;
    floorBox(6.8,10.0,0,-5.2,tiled(T.woodLight,3.8,5.4,0xead8bd,0.82));
    floorBox(6.8,3.4,0,1.5,tiled(T.tileWhite,3.4,2.2,0xf2eee2,0.62));
    roof(6.8,10.0,0,-5.2,3.4);
    ceilingPlane(6.8,3.4,0,1.5,2.84);
    // 后墙 + 采光窗
    wall(2.0,0.9,0.14,0,0.45,-10.2);
    wall(6.8,1.1,0.14,0,2.85,-10.2);
    wall(2.0,1.4,0.14,-2.4,1.6,-10.2);
    wall(2.0,1.4,0.14,2.4,1.6,-10.2);
    const wm=std({color:0xbfe3df,transparent:true,opacity:0.28,roughness:0.1,metalness:0,side:THREE.DoubleSide});
    plane(S,2.8,1.4,wm,0,1.6,-10.185,0,0,0);
    box(S,2.9,0.055,0.10,M.aluminum,0,0.90,-10.15);
    box(S,2.9,0.055,0.10,M.aluminum,0,2.30,-10.15);
    box(S,0.055,1.45,0.10,M.aluminum,-1.40,1.60,-10.15);
    box(S,0.055,1.45,0.10,M.aluminum,1.40,1.60,-10.15);
    box(S,0.045,1.40,0.06,M.aluminum,0,1.60,-10.14);
    // 侧墙
    wall(0.14,3.4,10.0,-3.4,1.7,-5.2);
    wall(0.14,3.4,10.0,3.4,1.7,-5.2);
    // 前室右侧墙；左侧墙只在卫浴门洞之间留墙垛
    wall(0.14,2.85,3.4,3.4,1.425,1.5);
    // 前室内墙 z=-0.2，中间留内门
    wall(2.9,3.4,0.14,-1.95,1.7,-0.2);
    wall(2.9,3.4,0.14,1.95,1.7,-0.2);
    wall(1.0,1.3,0.14,0,2.75,-0.2);
    // 卫浴口墙垛（只在门洞两侧做整墙，门洞上方单独做过梁）
    const segs=[[-0.2,0.30],[1.14,2.00],[2.84,3.2]];
    segs.forEach(([a,b])=>{
      wall(0.14,2.85,b-a,-3.4,1.425,(a+b)/2);
    });
    // 两个门洞上方的过梁
    wall(0.14,0.75,0.84,-3.4,2.475,0.72);
    wall(0.14,0.75,0.84,-3.4,2.475,2.42);
    // 门
    makeDoor({id:'door_509',x:0,z:3.20,width:1.0,color:0x8d2a2d,open:-1.47,labelText:'509宿舍',labelSub:'八人间 · 独立卫浴'});
    makeDoor({id:'door_inner',x:0,z:-0.20,width:1.0,color:0x8d2a2d,open:1.47,labelText:'509',labelSub:'套间内门'});
    makeBathDoor(W.BATHS[0]);
    makeBathDoor(W.BATHS[1]);
    // 前室：鞋凳、挂钩、提示牌
    box(S,1.15,0.10,0.38,std({color:0x8a6b4c,roughness:0.8}),2.55,0.30,2.72);
    [-0.38,0,0.38].forEach(z=>box(S,0.035,0.46,0.035,M.steelDark,2.55,0.08,z+2.72));
    box(S,0.02,0.34,1.35,std({color:0x6a5748,roughness:0.9}),3.315,1.42,2.18);
    const hook=label('出门带伞','509 前室','#4a3b2c','#e9dfc7');
    plane(S,0.55,0.28,hook,3.325,1.85,2.18,0,-Math.PI/2,0);
    // 卫浴门上方小牌由每间卫浴自己生成，避免两个牌子叠在门 A 上方
    // 静态碰撞：后墙、侧墙、前室、内墙、外墙
    W.C.push({x0:-3.55,x1:-3.25,z0:-10.2,z1:-0.2,minY:0,maxY:3.1});
    W.C.push({x0:3.25,x1:3.55,z0:-10.2,z1:3.2,minY:0,maxY:3.1});
    W.C.push({x0:-3.4,x1:3.4,z0:-10.35,z1:-10.05,minY:0,maxY:3.1});
    W.C.push({x0:-3.4,x1:-0.5,z0:-0.27,z1:-0.13,minY:0,maxY:2.9});
    W.C.push({x0:0.5,x1:3.4,z0:-0.27,z1:-0.13,minY:0,maxY:2.9});
    W.C.push({x0:-3.4,x1:-0.5,z0:3.13,z1:3.27,minY:0,maxY:2.9});
    W.C.push({x0:0.5,x1:3.4,z0:3.13,z1:3.27,minY:0,maxY:2.9});
    W.C.push({x0:-3.4,x1:-3.25,z0:-0.2,z1:0.43,minY:0,maxY:3.1});
    W.C.push({x0:-3.4,x1:-3.25,z0:1.07,z1:2.02,minY:0,maxY:3.1});
    W.C.push({x0:-3.4,x1:-3.25,z0:2.66,z1:3.2,minY:0,maxY:3.1});
    // 鞋凳
    W.C.push({x0:1.95,x1:3.15,z0:2.5,z1:2.95,minY:0,maxY:0.55});
  }

  /* ---------- 八人间的 8 张床 ---------- */
  W.BED_DEFS = [
    {id:'bed1',side:-1,z:-9.00,level:'bottom',curtain:0,bedding:0},
    {id:'bed5',side:-1,z:-9.00,level:'top',curtain:1,bedding:1},
    {id:'bed2',side:-1,z:-6.60,level:'bottom',curtain:2,bedding:2},
    {id:'bed6',side:-1,z:-6.60,level:'top',curtain:3,bedding:3},
    {id:'bed4',side: 1,z:-9.00,level:'bottom',curtain:4,bedding:4},
    {id:'bed8',side: 1,z:-9.00,level:'top',curtain:5,bedding:5},
    {id:'bed3',side: 1,z:-6.60,level:'bottom',curtain:6,bedding:6},
    {id:'bed7',side: 1,z:-6.60,level:'top',curtain:7,bedding:7}
  ];
  W.CURTAIN_DEFAULT={bed1:true,bed2:true,bed3:true,bed4:true,bed5:true,bed6:true,bed7:true,bed8:true};
  function duvetFor(def,y,x,z){
    const g=new THREE.Group(); g.position.set(x,0,z); S.add(g);
    const top=y+0.075;
    // 床单/被子/枕头分层，近看不是一块平板
    box(g,0.92,0.025,1.96,std({color:0xefe9dc,roughness:0.97}),0,top+0.012,0);
    const duvet=box(g,0.86,0.15,1.28,BEDDING[def.bedding],0,top+0.095,0.24);
    // 被头翻边，避免看起来像一块平板
    const fold=box(g,0.88,0.18,0.16,BEDDING[def.bedding],0,top+0.10,-0.42);
    g.userData.duvet=[duvet,fold];
    // 枕头
    box(g,0.54,0.16,0.32,std({color:0xe7e1d2,roughness:0.96}),0,top+0.10,-0.79);
    box(g,0.46,0.055,0.25,std({color:0xf1ebdc,roughness:0.96}),0,top+0.195,-0.79);
    // 床尾叠被
    box(g,0.68,0.09,0.26,BEDDING[def.bedding],0,top+0.19,0.68);
    // 被子沿内沿自然垂下一截，从走道看不会像光板床
    const drop=box(g,0.045,0.34,1.76,BEDDING[def.bedding],-def.side*0.44,top-0.10,0.04);
    g.userData.duvet=[duvet,fold,drop];
    return g;
  }
  function curtainFor(def){
    const y=def.level==='top'?2.18:0.82;
    const z=def.z;
    const mat=def.curtain===7?
      std({color:0x9b6860,roughness:0.97,side:THREE.DoubleSide}) :
      CURTAIN[def.curtain];
    const geo=new THREE.PlaneGeometry(1.86,0.92,16,5);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), yy=pos.getY(i);
      pos.setZ(i, 0.035*Math.sin(x*11.0)+0.016*Math.sin(x*24.0+yy*7.0));
    }
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,mat); mesh.rotation.y=Math.PI/2;
    mesh.position.set(def.side*2.365,y,z);
    mesh.castShadow=false; mesh.receiveShadow=true; S.add(mesh);
    // 上方横杆：哑光木色，和床架区分
    box(S,0.030,0.035,1.92,std({color:0x8d7b63,roughness:0.82}),def.side*2.37,y+0.47,z);
    W.refs.curtains=W.refs.curtains||{};
    const isOpen=W.CURTAIN_DEFAULT[def.id]!==false;
    W.refs.curtains[def.id]={mesh:mesh,closedZ:z,openZ:z-0.62,state:isOpen};
    if(isOpen){ mesh.position.z=z-0.62; mesh.scale.x=0.18; }
    W.pick(mesh,'curtain_'+def.id,new THREE.Vector3(def.side*2.48,y,isOpen?z-0.62:z));
    return mesh;
  }
  function buildBunkUnit(side,z,low,high){
    const x=side*2.90, w=0.98, d=2.10;
    const g=new THREE.Group(); S.add(g);
    const frame=std({color:0x3c4349,roughness:0.54,metalness:0.5});
    const wood=std({color:0x9b7852,roughness:0.82});
    // 四角方管，脚垫落地
    [[-0.43,-0.97],[-0.43,0.97],[0.43,-0.97],[0.43,0.97]].forEach(([xx,zz])=>{
      box(g,0.065,2.05,0.065,frame,x+xx,1.025,z+zz);
      box(g,0.085,0.04,0.085,M.steelDark,x+xx,0.02,z+zz);
    });
    // 底部柜/床下收纳
    box(g,0.76,0.36,1.64,std({color:0x8b7358,roughness:0.85}),x,0.22,z);
    box(g,0.68,0.03,1.46,std({color:0xbea681,roughness:0.8}),x,0.41,z);
    // 下铺床板
    box(g,w,0.11,d,wood,x,0.53,z);
    box(g,0.90,0.10,1.95,std({color:0xddd5c4,roughness:0.96}),x,0.62,z);
    // 上铺床板
    box(g,w,0.11,d,wood,x,1.58,z);
    box(g,0.90,0.10,1.95,std({color:0xddd5c4,roughness:0.96}),x,1.67,z);
    // 床头板：让床架有完整结构，不只是一排黑管
    box(g,1.00,0.36,0.045,wood,x,0.85,z-1.02);
    box(g,1.00,0.36,0.045,wood,x,1.90,z-1.02);
    // 上铺防坠栏
    box(g,0.055,0.42,0.055,frame,x+side*0.42,1.86,z-0.82);
    box(g,0.055,0.42,0.055,frame,x+side*0.42,1.86,z+0.82);
    box(g,0.045,0.055,1.62,frame,x+side*0.42,1.82,z);
    // 床牌
    const number=(low.id.match(/\d+/)||[''])[0];
    const plate=label(number,'', '#efe6d2','#4b3b2c');
    plane(g,0.25,0.16,plate,x-side*0.505,0.67,z-0.99,0,side<0?Math.PI/2:-Math.PI/2,0);
    // 被褥
    const lowBedding=duvetFor(low,0.67,x,z);
    const highBedding=duvetFor(high,1.72,x,z);
    W.refs.bedBlankets=W.refs.bedBlankets||{};
    W.refs.bedBlankets[low.id]=lowBedding;
    W.refs.bedBlankets[high.id]=highBedding;
    // 独立床帘
    curtainFor(low); curtainFor(high);
    // 可交互床垫（上下各一个锚点）
    W.refs.beds=W.refs.beds||{};
    W.refs.beds[low.id]={def:low,baseY:0.68};
    W.refs.beds[high.id]={def:high,baseY:1.73};
    // 每床锚点：靠近走道一侧，便于射线命中
    W.pick(g,low.id,new THREE.Vector3(side*2.56,0.92,z));
    W.pick(g,high.id,new THREE.Vector3(side*2.56,1.94,z));
    // 床体碰撞；梯子/平台在另一处，不占床位
    W.C.push({x0:side<0?-3.38:2.42,x1:side<0?-2.42:3.38,z0:z-1.04,z1:z+1.04,minY:0,maxY:2.1});
    // 床头小置物板，和床架一体
    box(g,0.34,0.035,0.22,wood,x-side*0.30,1.28,z-0.83);
    return g;
  }
  function buildLadder(side,backId,frontId){
    const x=side*2.34,z=-7.80;
    const g=new THREE.Group(); S.add(g);
    const rail=std({color:0x646b70,roughness:0.46,metalness:0.55});
    const tread=std({color:0xa08a6b,roughness:0.72,metalness:0.05});
    // 两根竖轨 + 横踏步，垂直于走道，站上铺可正面攀爬
    box(g,0.045,2.02,0.045,rail,x,1.01,z-0.29);
    box(g,0.045,2.02,0.045,rail,x,1.01,z+0.29);
    for(let i=0;i<8;i++){
      box(g,0.055,0.038,0.58,tread,x,0.28+i*0.235,z);
      // 踏板前沿做一点厚度，避免细白线
      box(g,0.06,0.026,0.06,rail,x+side*0.007,0.30+i*0.235,z-0.30);
    }
    // 顶部不再做过道高度的悬空连接平台
    const id=side<0?'ladderL':'ladderR';
    W.refs.ladders=W.refs.ladders||{};
    W.refs.ladders[id]={x:x,z:z,side:side};
    W.pick(g,id,new THREE.Vector3(x+side*0.10,1.10,z));
    W.C.push({x0:x-0.16,x1:x+0.10,z0:z-0.34,z1:z+0.34,minY:0,maxY:2.2});
    return g;
  }
  function woodPlate(){ return std({color:0xa88b64,roughness:0.82}); }
  function buildRoomDecor(){
    // 中央地毯：只铺地面，不占通道，给大面积木地板一点温度
    plane(S,2.05,4.55,std({color:0xcbb79a,roughness:0.98}),0,0.006,-6.45,-Math.PI/2,0,0);
    plane(S,1.82,4.32,std({color:0x8e6558,roughness:0.98}),0,0.010,-6.45,-Math.PI/2,0,0);
    [-7.75,-6.45,-5.15].forEach(z=>{
      plane(S,1.50,0.055,std({color:0xd8c7a8,roughness:0.95}),0,0.014,z,-Math.PI/2,0,0);
    });
    // 后窗窗帘：两侧收拢，不遮采光
    const winMat=std({color:0xc9b79d,roughness:0.98,side:THREE.DoubleSide});
    [-1.58,1.58].forEach(x=>{
      plane(S,0.52,1.52,winMat,x,1.62,-10.08,0,0,0);
      box(S,0.045,0.045,0.10,M.steelDark,x,2.42,-10.07);
    });
    box(S,3.22,0.035,0.035,M.steelDark,0,2.42,-10.07);
    // 靠门一侧的软木公告板，给大白墙一点生活气
    box(S,0.035,0.66,0.90,std({color:0x8b6b4f,roughness:0.8}),-3.315,1.62,-1.45);
    box(S,0.020,0.56,0.80,std({color:0xb98a62,roughness:0.98}),-3.292,1.62,-1.45);
    [[-0.28,0xe9dfc7],[0.02,0xd8c0bd],[0.28,0xcdd7c8]].forEach(([dz,col])=>{
      box(S,0.006,0.19,0.15,std({color:col,roughness:0.96}),-3.280,1.68,-1.45+dz);
    });
    const bd=label('509','生活角','#4a3b2c','#e9dfc7');
    plane(S,0.34,0.13,bd,-3.279,1.88,-1.45,0,Math.PI/2,0);
  }
  function buildBeds(){
    buildBunkUnit(-1,-9.00,W.BED_DEFS[0],W.BED_DEFS[1]);
    buildBunkUnit(-1,-6.60,W.BED_DEFS[2],W.BED_DEFS[3]);
    buildBunkUnit( 1,-9.00,W.BED_DEFS[4],W.BED_DEFS[5]);
    buildBunkUnit( 1,-6.60,W.BED_DEFS[6],W.BED_DEFS[7]);
    buildLadder(-1,'bed5','bed6');
    buildLadder( 1,'bed8','bed7');
  }

  /* ---------- 8 桌 8 椅 ---------- */
  function buildDesk(id,x,z,side,idx){
    const g=new THREE.Group(); S.add(g);
    const wood=std({color:idx%2?0xa68b69:0x947d5f,roughness:0.77});
    const topY=0.76;
    box(g,0.58,0.055,0.92,wood,x,topY,z);
    // 桌腿：粗方腿，落地
    [[-0.24,-0.38],[0.24,-0.38],[-0.24,0.38],[0.24,0.38]].forEach(([a,b])=>box(g,0.045,0.72,0.045,M.steelDark,x+a,0.36,z+b));
    // 桌下抽屉
    box(g,0.50,0.16,0.72,std({color:0x80684f,roughness:0.85}),x,0.62,z+0.05);
    box(g,0.46,0.025,0.68,std({color:0xb49a76,roughness:0.78}),x,0.705,z+0.05);
    // 书立与小台灯（不用细杆；台灯用短粗臂）
    const book=std({color:[0x6c7a69,0x8c6b59,0x68788a,0x9a8761][idx%4],roughness:0.9});
    box(g,0.17,0.22,0.24,book,x-0.10,0.92,z-0.22);
    box(g,0.15,0.18,0.22,book,x+0.09,0.90,z-0.20);
    box(g,0.12,0.03,0.12,std({color:0xd9c7a2,roughness:0.8}),x+0.14,0.82,z+0.20);
    // 台灯座、粗颈、灯罩
    box(g,0.15,0.035,0.15,M.steelDark,x+0.12,0.80,z+0.25);
    box(g,0.035,0.24,0.035,M.steelDark,x+0.12,0.93,z+0.25);
    const shade=cyl(g,0.11,0.16,0.14,14,std({color:0xd8c39b,roughness:0.82}),x+0.12,1.07,z+0.25);
    // 桌面外缘做圆角感的厚边
    box(g,0.60,0.018,0.94,std({color:0xc0a37b,roughness:0.7}),x,topY+0.037,z);
    W.refs.desks=W.refs.desks||{};
    W.refs.desks[id]={x:x,z:z,side:side};
    W.pick(g,id,new THREE.Vector3(x,0.95,z));
    W.C.push({x0:x-0.31,x1:x+0.31,z0:z-0.48,z1:z+0.48,minY:0,maxY:0.85});
    // 椅子：坐垫、靠背、四腿；不放细扶手
    const chairId='chair'+id.replace('desk','');
    const cx=x-side*0.58;
    const cg=new THREE.Group(); S.add(cg);
    const seat=std({color:idx%2?0x6c5d50:0x54645f,roughness:0.9});
    box(cg,0.44,0.06,0.42,seat,cx,0.45,z);
    box(cg,0.42,0.035,0.32,seat,cx,0.50,z-0.01);
    box(cg,0.40,0.52,0.045,seat,cx,0.72,z-0.20);
    [[-0.18,-0.16],[0.18,-0.16],[-0.18,0.16],[0.18,0.16]].forEach(([a,b])=>box(cg,0.04,0.44,0.04,M.steelDark,cx+a,0.22,z+b));
    W.refs.chairs=W.refs.chairs||{};
    W.refs.chairs[chairId]={x:cx,z:z,yaw:side<0?Math.PI/2:-Math.PI/2,desk:id};
    W.pick(cg,chairId,new THREE.Vector3(cx,0.80,z));
    W.C.push({x0:cx-0.25,x1:cx+0.25,z0:z-0.24,z1:z+0.24,minY:0,maxY:0.9});
  }
  function buildDesks(){
    const zs=[-4.95,-4.02,-3.09,-2.16];
    zs.forEach((z,i)=>{
      buildDesk('deskL'+(i+1),-3.02,z,-1,i);
      buildDesk('deskR'+(i+1), 3.02,z, 1,i+4);
    });
  }

  /* ---------- 内门右侧的双人洗漱台 ---------- */
  function buildWashbasin(){
    const g=new THREE.Group(); S.add(g);
    const x=3.10,z=-0.98,w=1.36,d=0.55;
    const cabinet=std({color:0x7c6650,roughness:0.78});
    const top=std({color:0xd8d0c1,roughness:0.36,metalness:0.02});
    box(g,d,0.76,w,cabinet,x,0.38,z);
    box(g,d+0.035,0.055,w+0.035,top,x,0.78,z);
    // 两扇下柜门，门缝是深色凹槽，不是亮线
    [-0.33,0.33].forEach(dz=>{
      box(g,0.035,0.64,w*0.42,std({color:0x8d765d,roughness:0.8}),x-d/2-0.02,0.40,z+dz);
      box(g,0.022,0.15,w*0.30,std({color:0x665344,roughness:0.8}),x-d/2-0.04,0.52,z+dz);
    });
    // 双台下嵌盆
    [-0.33,0.33].forEach(dz=>{
      const basin=cyl(g,0.19,0.16,0.09,20,std({color:0xf0ece4,roughness:0.22}),x-0.02,0.81,z+dz);
      const inner=cyl(g,0.15,0.12,0.075,20,std({color:0xb9b3a7,roughness:0.28}),x-0.02,0.833,z+dz);
      // 龙头：短粗弯颈，出水口朝台盆中心
      box(g,0.045,0.16,0.045,M.steelLight,x+0.18,0.89,z+dz);
      box(g,0.17,0.045,0.045,M.steelLight,x+0.10,0.965,z+dz);
      box(g,0.035,0.07,0.035,M.steelLight,x+0.025,0.93,z+dz);
      // 排水口
      cyl(g,0.025,0.025,0.012,12,M.steelDark,x-0.02,0.872,z+dz);
    });
    // 镜子：贴在后墙，不留悬浮白边
    const mirror=std({color:0xc5dfdc,roughness:0.05,metalness:0.78});
    plane(g,1.05,0.82,mirror,x+0.19,1.62,z,0,-Math.PI/2,0);
    box(g,0.04,0.88,1.11,std({color:0x6d5b49,roughness:0.7}),x+0.215,1.62,z);
    // 镜前灯：一条面光，不用细灯管
    box(g,0.05,0.055,1.05,std({color:0xf5e4bd,emissive:0xffd9a0,emissiveIntensity:0.55,roughness:0.5}),x+0.19,2.10,z);
    W.refs.washbasin={x:x,z:z,standX:2.28,standZ:z};
    W.pick(g,'washbasin',new THREE.Vector3(x,1.05,z));
    W.C.push({x0:2.82,x1:3.38,z0:-1.67,z1:-0.29,minY:0,maxY:0.86});
  }

  /* ---------- 走廊与邻居宿舍 ---------- */
  function corridorShell(){
    const c=W.COR;
    floorBox(c.x1-c.x0,c.z1-c.z0,(c.x0+c.x1)/2,(c.z0+c.z1)/2,tiled(T.woodMid,c.x1-c.x0,c.z1-c.z0,0xe6d3b8,0.8));
    // 走廊尽头墙
    wall(c.x1-c.x0,2.85,0.14,0,1.425,c.z1+0.07);
    wall(0.14,2.85,c.z1-c.z0,c.x0-0.07,1.425,(c.z0+c.z1)/2);
    wall(0.14,2.85,c.z1-c.z0,c.x1+0.07,1.425,(c.z0+c.z1)/2);
    ceilingPlane(c.x1-c.x0,c.z1-c.z0,0,(c.z0+c.z1)/2,2.84);
    roof(c.x1-c.x0,c.z1-c.z0,0,(c.z0+c.z1)/2,2.84);
    // 走廊外墙 z=3.2：按每个门留洞，门套和门在上方
    const doors=[{x:-7.45,w:0.95},{x:0,w:1.0},{x:6.20,w:0.95},{x:11.50,w:0.95}];
    const cuts=[];
    doors.forEach(d=>cuts.push([d.x-d.w/2,d.x+d.w/2]));
    cuts.sort((a,b)=>a[0]-b[0]);
    let cursor=c.x0;
    cuts.forEach(([a,b])=>{
      if(a>cursor) wall(a-cursor,2.85,0.14,(cursor+a)/2,1.425,c.z0);
      cursor=b;
    });
    if(cursor<c.x1) wall(c.x1-cursor,2.85,0.14,(cursor+c.x1)/2,1.425,c.z0);
    wall(c.x1-c.x0,0.75,0.14,0,2.475,c.z0);
    // 走廊层牌：给大白墙一点信息，不挡路
    const dir=label('5F','508 · 509 · 510 · 511','#efe5d0','#3b3328');
    box(S,0.96,0.54,0.03,std({color:0x8d765a,roughness:0.78}),1.62,1.62,3.275);
    plane(S,0.88,0.46,dir,1.62,1.62,3.292,0,0,0);
    // 走廊地面导向带：宽、哑光，不闪烁
    box(S,0.12,0.006,c.z1-c.z0-0.8,std({color:0xc3b07f,roughness:0.9}),0,0.008,(c.z0+c.z1)/2);
    // 天花灯带：不是细灯管，而是宽面光
    [-8,-2,4,10].forEach(x=>{
      box(S,1.05,0.035,0.30,std({color:0xf6e4bd,emissive:0xffd9a0,emissiveIntensity:0.45,roughness:0.6}),x,2.78,5.35);
    });
    W.refs.corridorLights=[];
    [-6,3.5].forEach(x=>{
      const pl=new THREE.PointLight(0xffdca8,0.46,10,2); pl.position.set(x,2.55,5.35); S.add(pl);
      W.refs.corridorLights.push(pl);
    });
    W.C.push({x0:c.x0,x1:c.x1,z0:c.z1,z1:c.z1+0.2,minY:0,maxY:3.1});
    W.C.push({x0:c.x0-0.2,x1:c.x0,z0:c.z0,z1:c.z1,minY:0,maxY:3.1});
    W.C.push({x0:c.x1,x1:c.x1+0.2,z0:c.z0,z1:c.z1,minY:0,maxY:3.1});
  }

  function neighborShell(n){
    const w=n.x1-n.x0,d=n.z1-n.z0,cx=(n.x0+n.x1)/2,cz=(n.z0+n.z1)/2;
    floorBox(w,d,cx,cz,tiled(T.woodMid,w,d,0xdbc7ac,0.8));
    // 宿舍中间的一块地毯，避免进门看到一大片空地板
    box(S,w*0.52,0.012,1.35,std({color:n.tint,roughness:0.98}),cx,0.014,cz+1.35);
    box(S,w*0.52-0.18,0.014,1.17,std({color:0xe6dccb,roughness:0.98}),cx,0.022,cz+1.35);
    box(S,1.0,0.035,0.30,std({color:0xfff2d2,emissive:0xffd9a0,emissiveIntensity:0.7,roughness:0.55}),cx,2.80,cz);
    // 靠门一侧的衣柜，补足宿舍的收纳感
    const wx=n.x0+0.34, wz=n.z1-2.10;
    box(S,0.50,1.92,1.30,std({color:0x8e7c66,roughness:0.82}),wx,0.96,wz);
    [-0.31,0.31].forEach(dz=>{
      box(S,0.025,1.78,0.58,std({color:0xa5937c,roughness:0.8}),wx+0.265,0.98,wz+dz);
      box(S,0.03,0.12,0.035,M.steelDark,wx+0.30,1.02,wz+dz+0.18);
    });
    W.C.push({x0:wx-0.28,x1:wx+0.30,z0:wz-0.68,z1:wz+0.68,minY:0,maxY:2.0});
    ceilingPlane(w,d,cx,cz,2.84);
    roof(w,d,cx,cz,2.84);
    wall(0.14,3.0,d,n.x0,1.5,cz);
    wall(0.14,3.0,d,n.x1,1.5,cz);
    wall(w,3.0,0.14,cx,1.5,n.z0);
    // 前墙和门洞由走廊统一砌筑，房间这边不再重复
    const dw=0.95;
    // 内墙细节：后窗、侧墙
    plane(S,1.4,1.05,std({color:0xcfe5e2,transparent:true,opacity:0.28,roughness:0.1}),cx,1.55,n.z0+0.02,0,0,0);
    box(S,1.5,0.05,0.08,M.aluminum,cx,1.02,n.z0+0.05);
    box(S,1.5,0.05,0.08,M.aluminum,cx,2.08,n.z0+0.05);
    // 门与门牌
    makeDoor({id:'door_'+n.id,x:n.doorX,z:3.2,width:dw,color:n.capacity===8?0x8d2a2d:0x665443,open:-1.45,labelText:n.label,labelSub:(n.capacity)+'人间'});
    // 按人数排下对应的上下铺（4 人两铺、6 人三铺、8 人四铺）
    const bunkCount=Math.max(1,Math.round(n.capacity/2));
    const spacing=Math.min(1.15,(w-1.45)/Math.max(1,bunkCount-1));
    for(let i=0;i<bunkCount;i++){
      const bx=cx+(i-(bunkCount-1)/2)*spacing;
      neighborBunk(bx,n.z0+1.38,n.tint,n.capacity);
    }
    // 邻居书桌：按人数沿侧墙排开，让空房间看起来更真实
    const count=n.capacity;
    for(let i=0;i<count;i++){
      const zz=n.z0+1.4+i*0.92;
      neighborDesk(n.x1-0.42,zz);
    }
    // 顶灯
    const pl=new THREE.PointLight(0xffddb0,0.34,6,2); pl.position.set(cx,2.5,cz); S.add(pl);
    W.refs.neighborLights=W.refs.neighborLights||[]; W.refs.neighborLights.push(pl);
  }
  function neighborBunk(x,z,tint,cap){
    const g=new THREE.Group(); S.add(g);
    const frame=std({color:0x4b5054,roughness:0.55,metalness:0.45});
    [[-0.42,-0.95],[0.42,-0.95],[-0.42,0.95],[0.42,0.95]].forEach(([a,b])=>box(g,0.06,2.0,0.06,frame,x+a,1.0,z+b));
    box(g,0.9,0.10,1.9,std({color:0x9b7f5f,roughness:0.82}),x,0.52,z);
    box(g,0.9,0.10,1.9,std({color:0x9b7f5f,roughness:0.82}),x,1.54,z);
    box(g,0.82,0.10,1.7,std({color:0xd9d1c2,roughness:0.95}),x,0.62,z);
    box(g,0.82,0.10,1.7,std({color:0xd9d1c2,roughness:0.95}),x,1.64,z);
    // 被子与枕头；邻居床也看起来能睡，只是不接睡眠交互
    box(g,0.78,0.09,1.08,std({color:tint,roughness:0.96}),x,0.70,z-0.12);
    box(g,0.78,0.09,1.08,std({color:tint,roughness:0.96}),x,1.72,z-0.12);
    box(g,0.52,0.09,0.30,std({color:0xf1ece0,roughness:0.96}),x,0.73,z+0.68);
    box(g,0.52,0.09,0.30,std({color:0xf1ece0,roughness:0.96}),x,1.75,z+0.68);
    box(g,0.10,0.10,1.7,std({color:tint,roughness:0.95}),x-0.36,0.80,z);
    box(g,0.10,0.10,1.7,std({color:tint,roughness:0.95}),x-0.36,1.82,z);
    // 简梯：宽踏板，深色
    for(let i=0;i<5;i++) box(g,0.42,0.035,0.06,frame,x-0.06,0.65+i*0.25,z+1.02);
    W.C.push({x0:x-0.48,x1:x+0.48,z0:z-1.0,z1:z+1.0,minY:0,maxY:2.05});
    return g;
  }
  function neighborDesk(x,z){
    box(S,0.5,0.05,0.82,std({color:0x8e765b,roughness:0.8}),x,0.75,z);
    [[-0.20,-0.32],[0.20,-0.32],[-0.20,0.32],[0.20,0.32]].forEach(([a,b])=>box(S,0.04,0.73,0.04,M.steelDark,x+a,0.37,z+b));
    box(S,0.4,0.04,0.4,std({color:0x5f6e64,roughness:0.9}),x-0.55,0.46,z);
  }

  function toilet(x,z,rot){
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot; S.add(g);
    const por=std({color:0xf1ede2,roughness:0.26,metalness:0.02});
    box(g,0.42,0.16,0.62,por,0,0.14,0);
    box(g,0.34,0.35,0.18,por,0,0.35,-0.25);
    box(g,0.34,0.08,0.54,por,0,0.27,0.02);
    W.C.push({x0:x-0.28,x1:x+0.28,z0:z-0.36,z1:z+0.36,minY:0,maxY:0.55});
  }
  function shower(x,z,wallX){
    const g=new THREE.Group(); g.position.set(x,0,z); S.add(g);
    const head=cyl(g,0.11,0.11,0.045,18,M.steelLight,0,2.08,0);
    const arm=box(g,0.035,0.035,0.34,M.steelLight,0,2.10,-0.15);
    // 立管与混水阀，让花洒有明确落点，不再悬空
    cyl(g,0.022,0.026,1.02,12,M.steelLight,0,1.55,0.02);
    box(g,0.10,0.12,0.05,M.steelDark,0,1.05,0.06);
    box(g,0.18,0.02,0.18,M.steelDark,-0.05,2.14,0.06);
    // 墙排：粗管贴墙，不做细亮线
    box(g,0.045,0.72,0.045,M.steelDark,-0.46,1.71,0.10);
    const drain=cyl(g,0.10,0.10,0.012,20,M.steelDark,0.22,0.008,0.30);
    const glass=std({color:0xc7dedb,transparent:true,opacity:0.16,roughness:0.08,metalness:0,side:THREE.DoubleSide});
    plane(g,0.62,1.9,glass,0.16,0.95,0.28,0,0,0);
  }
  function buildBaths(){
    // 两间卫浴中间的实墙只建一次，避免两面墙贴在一起闪烁
    wall(2.02,2.85,0.15,-4.375,1.425,1.475);
    W.BATHS.forEach((b,i)=>{
      const w=b.x1-b.x0,d=b.z1-b.z0,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
      floorBox(w,d,cx,cz,tiled(T.tileWhite,Math.max(1,w/1.2),Math.max(1,d/1.2),0xf0ece1,0.58));
      ceilingPlane(w,d,cx,cz,2.82);
      roof(w,d,cx,cz,2.82);
      // 瓷砖墙：在房间里侧贴一层，厚度很小但不与主板共面
      const tileMat=tiled(T.tileWhite,2.2,2.2,0xf1eee6,0.52);
      const inner=1.48;
      box(S,w,inner,0.025,tileMat,cx,inner/2,b.z0+0.03);
      box(S,w,inner,0.025,tileMat,cx,inner/2,b.z1-0.03);
      box(S,0.025,inner,d,tileMat,b.x0+0.03,inner/2,cz);
      // 外墙和隔墙；中间隔墙已经单独建好
      wall(0.14,2.85,d,b.x0-0.05,1.425,cz);
      if(i===0) wall(w+0.14,2.85,0.14,cx,1.425,b.z1+0.05);
      else wall(w+0.14,2.85,0.14,cx,1.425,b.z0-0.05);
      const doorW=b.doorZ1-b.doorZ0,doorC=(b.doorZ0+b.doorZ1)/2;
      // 门内挡水/门槛，不做高亮细条
      box(S,0.14,0.018,doorW,std({color:0xb9b2a3,roughness:0.8}),-3.38,0.01,doorC);
      // 洁具：靠窗端马桶，靠内墙淋浴
      toilet(b.x0+0.42,b.z0+0.38,Math.PI/2);
      shower(b.x0+0.38,b.z1-0.20,b.x0);
      // 镜子+小灯+置物台
      const mir=std({color:0xc7d8da,roughness:0.08,metalness:0.55});
      box(S,0.035,0.80,0.62,std({color:0xd8c8a8,roughness:0.55,metalness:0.08}),b.x0+0.025,1.62,cz);
      plane(S,0.52,0.68,mir,b.x0+0.06,1.62,cz,0,Math.PI/2,0);
      box(S,0.16,0.035,0.54,std({color:0xd8c8a8,roughness:0.6}),b.x0+0.13,1.30,cz);
      [-0.16,0.16].forEach((dz,k)=>{
        cyl(S,0.028,0.032,0.12,12,std({color:k?0xc7d8d2:0xd9c49a,roughness:0.45}),b.x0+0.13,1.38,cz+dz);
        cyl(S,0.014,0.014,0.025,10,M.steelLight,b.x0+0.13,1.45,cz+dz);
      });
      const bulb=cyl(S,0.055,0.055,0.045,14,std({color:0xfff1cd,emissive:0xffd9a0,emissiveIntensity:0.9}),b.x0+0.16,2.18,cz);
      const pl=new THREE.PointLight(0xffe4bc,0.34,3.2,2.0); pl.position.set(b.x0+0.55,2.15,cz); S.add(pl);
      W.refs.bathLights=W.refs.bathLights||[]; W.refs.bathLights.push(pl);
      // 门旁小牌
      const lm=label(i===0?'卫浴 A':'卫浴 B',i===0?'淋浴 · 马桶':'淋浴 · 马桶','#3d3328','#f0e7d5');
      plane(S,0.52,0.24,lm,-3.325,2.34,cz,0,Math.PI/2,0);
      W.C.push({x0:b.x0-0.30,x1:b.x0+0.22,z0:b.z0-0.15,z1:b.z1+0.15,minY:0,maxY:2.9});
      W.C.push({x0:b.x0-0.10,x1:b.x1+0.08,z0:b.z0-0.22,z1:b.z0+0.05,minY:0,maxY:2.9});
      W.C.push({x0:b.x0-0.10,x1:b.x1+0.08,z0:b.z1-0.05,z1:b.z1+0.22,minY:0,maxY:2.9});
    });
  }

  /* ---------- 室友人物 ---------- */
  function makePerson(cfg){
    const g=new THREE.Group(); g.position.set(cfg.x,0,cfg.z); g.rotation.y=cfg.rot||0; S.add(g);
    const skin=std({color:cfg.skin||SKIN[0],roughness:0.78});
    const shirt=std({color:cfg.shirt||SHIRT[0],roughness:0.92});
    const pants=std({color:cfg.pants||PANTS[0],roughness:0.94});
    const hairMat=std({color:cfg.hair||HAIR[0],roughness:0.9});
    const shoe=std({color:0x303234,roughness:0.82});
    const sit=cfg.pose==='sit';
    function head(y){
      const h=new THREE.Mesh(new THREE.SphereGeometry(0.137,16,12),skin); h.position.set(0,y,0); h.castShadow=true; g.add(h);
      cyl(g,0.052,0.060,0.11,12,skin,0,y-0.15,0);
      // 头发：后脑和顶部，不做贴脸面具
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.144,16,10,0,Math.PI*2,0,Math.PI*0.62),hairMat);
      cap.position.set(0,y+0.025,-0.005); cap.castShadow=true; g.add(cap);
      box(g,0.055,0.16,0.055,hairMat,-0.14,y-0.03,-0.06);
      box(g,0.055,0.16,0.055,hairMat,0.14,y-0.03,-0.06);
      // 眼睛、鼻梁、嘴：小体块，不勉强贴五官
      const eye=std({color:0x1d1a17,roughness:0.5});
      box(g,0.026,0.023,0.012,eye,-0.052,y+0.028,0.126);
      box(g,0.026,0.023,0.012,eye,0.052,y+0.028,0.126);
      box(g,0.025,0.05,0.035,std({color:new THREE.Color(cfg.skin||SKIN[0]).multiplyScalar(0.92),roughness:0.8}),0,y-0.008,0.133);
      box(g,0.06,0.012,0.01,std({color:0x8f5e52,roughness:0.8}),0,y-0.068,0.126);
      // 耳朵
      box(g,0.025,0.055,0.04,skin,-0.137,y,0);
      box(g,0.025,0.055,0.04,skin,0.137,y,0);
      return h;
    }
    if(sit){
      // 坐在椅子上，腿向前
      box(g,0.42,0.54,0.26,shirt,0,0.91,0);
      box(g,0.46,0.10,0.28,std({color:new THREE.Color(cfg.shirt||SHIRT[0]).multiplyScalar(0.9),roughness:0.9}),0,0.66,0);
      // 大腿、小腿、鞋
      [-0.11,0.11].forEach(x=>{
        box(g,0.14,0.14,0.42,pants,x,0.53,0.18);
        box(g,0.11,0.42,0.11,pants,x,0.29,0.37);
        box(g,0.15,0.075,0.26,shoe,x,0.045,0.48);
      });
      // 手臂：放在大腿上，前臂略向前
      [-0.255,0.255].forEach(x=>{
        box(g,0.09,0.36,0.10,shirt,x,0.92,0.01);
        box(g,0.075,0.30,0.085,shirt,x*0.92,0.71,0.14);
        box(g,0.08,0.085,0.10,skin,x*0.88,0.58,0.22);
      });
      head(1.36);
      // 衣领
      box(g,0.20,0.035,0.035,std({color:0xe7e1d2,roughness:0.9}),0,1.19,0.12);
    } else {
      // 站立
      [-0.10,0.10].forEach(x=>{
        cyl(g,0.073,0.082,0.76,10,pants,x,0.40,0);
        box(g,0.13,0.065,0.25,shoe,x,0.04,0.06);
      });
      box(g,0.44,0.56,0.26,shirt,0,1.08,0);
      box(g,0.46,0.09,0.28,std({color:new THREE.Color(cfg.shirt||SHIRT[0]).multiplyScalar(0.9),roughness:0.9}),0,0.82,0);
      [-0.25,0.25].forEach(x=>{
        box(g,0.095,0.50,0.10,shirt,x,1.05,0);
        box(g,0.085,0.10,0.09,skin,x,0.77,0.005);
      });
      head(1.50);
      box(g,0.20,0.035,0.035,std({color:0xe7e1d2,roughness:0.9}),0,1.32,0.12);
    }
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
    W.refs.people=W.refs.people||[]; W.refs.people.push(g);
    return g;
  }

  function buildPeople(){
    // 509：两人在桌前，一人窗边，一人靠柜边；都是普通室友，不挡主通道
    makePerson({x:-2.44,z:-4.02,rot:-Math.PI/2,pose:'sit',shirt:SHIRT[0],pants:PANTS[0],skin:SKIN[0],hair:HAIR[0]});
    makePerson({x:2.44,z:-4.95,rot:Math.PI/2,pose:'sit',shirt:SHIRT[1],pants:PANTS[1],skin:SKIN[1],hair:HAIR[1]});
    makePerson({x:0.70,z:-9.55,rot:Math.PI,pose:'stand',shirt:SHIRT[2],pants:PANTS[2],skin:SKIN[2],hair:HAIR[2]});
    makePerson({x:-2.18,z:-5.28,rot:2.35,pose:'stand',shirt:SHIRT[3],pants:PANTS[3],skin:SKIN[3],hair:HAIR[3]});
    // 邻居宿舍各一人，坐在自己桌前或站在床边
    makePerson({x:-6.47,z:-1.16,rot:-Math.PI/2,pose:'sit',shirt:SHIRT[4],pants:PANTS[0],skin:SKIN[0],hair:HAIR[2]});
    makePerson({x:8.03,z:-1.76,rot:Math.PI/2,pose:'sit',shirt:SHIRT[5],pants:PANTS[2],skin:SKIN[1],hair:HAIR[3]});
    makePerson({x:11.90,z:-2.60,rot:2.0,pose:'stand',shirt:SHIRT[0],pants:PANTS[1],skin:SKIN[2],hair:HAIR[0]});
  }

  /* ---------- 空调、灯光 ---------- */
  function buildAC(){
    const ac=std({color:0xe4e1d6,roughness:0.68});
    const g=new THREE.Group(); S.add(g);
    box(g,0.23,0.52,0.86,ac,-3.28,2.32,-2.05);
    box(g,0.025,0.44,0.78,std({color:0xd2cfc5,roughness:0.76}),-3.405,2.32,-2.05);
    // 出风口：宽百叶，不做细亮条
    for(let i=0;i<4;i++) box(g,0.025,0.035,0.72,std({color:0xb8b5ab,roughness:0.7}),-3.16,2.11+i*0.035,-2.05);
    const disp=label('26°','COOL','#39443d','#d7dfce');
    plane(g,0.18,0.09,disp,-3.155,2.40,-1.82,0,Math.PI/2,0);
    W.refs.ac={mesh:g,mode:1};
    W.pick(g,'ac',new THREE.Vector3(-3.10,2.20,-2.05));
  }
  function buildLights(){
    const hemi=new THREE.HemisphereLight(0xd6e3ef,0xc9beae,0.62);
    S.add(hemi); W.hemi=hemi;
    const amb=new THREE.AmbientLight(0xffe9d2,0.26); S.add(amb); W.amb=amb;
    const sun=new THREE.DirectionalLight(0xfff4e0,0.95);
    sun.position.set(-8,13,-14); sun.castShadow=false; sun.userData.suite=true;
    S.add(sun); S.add(sun.target); W.sun=sun; W.sunTarget=sun.target;
    const fill1=new THREE.PointLight(0xffe1b3,0.85,9,2); fill1.position.set(-0.4,2.35,-5.4); S.add(fill1);
    const fill2=new THREE.PointLight(0xffe1b3,0.55,8,2); fill2.position.set(0.4,2.30,4.7); S.add(fill2);
    W.refs.fill1=fill1; W.refs.fill2=fill2;
    const bounce=new THREE.PointLight(0xffe3b0,0.20,6,2); bounce.position.set(0,1.8,-1.0); S.add(bounce); W.bounce=bounce;
    W.ceilingBounce=[];
    // 509 顶灯：宽面光，暗藏灯槽
    const tubeMat=std({color:0xfff2d2,emissive:0xffd9a0,emissiveIntensity:0.75,roughness:0.55});
    const tube=box(S,1.55,0.035,0.28,tubeMat,0,2.90,-5.12);
    const tl=new THREE.PointLight(0xffe5bd,0.82,9,2); tl.position.set(0,2.63,-5.12); S.add(tl);
    W.refs.ceilingLight=tl; W.refs.ceilingTube=tube;
    // 桌前小灯（只做局部补光）
    W.refs.deskLights=[];
    [[-2.9,-3.1],[2.9,-3.1]].forEach(([x,z])=>{
      const l=new THREE.PointLight(0xffd9a8,0.16,3.5,2); l.position.set(x,1.2,z); S.add(l); W.refs.deskLights.push(l);
    });
    // 走廊已有两盏；再补顶部面光反射
    const cb=new THREE.PointLight(0xffe1b0,0.26,16,2); cb.position.set(0,2.5,5.2); S.add(cb); W.refs.corridorCentrepiece=cb;
  }

  /* ---------- 总装 ---------- */
  W.buildSuite=function(scene,renderer){
    S=scene;
    W.refs=W.refs||{};
    W.C=W.colliders=W.colliders||[];
    shell509();
    buildBaths();
    buildBeds();
    buildRoomDecor();
    buildDesks();
    buildWashbasin();
    buildAC();
    corridorShell();
    W.NEIGHBORS.forEach(n=>neighborShell(n));
    buildPeople();
    buildLights();
  };
})();

