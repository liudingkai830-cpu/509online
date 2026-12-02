/* 509 —— 房间结构、阳台、走廊、窗外、天空与光。 */
(function(){
  const W = window.WORLD = {};
  const T = window.TEX;

  const ROOM = W.ROOM = { x0:-1.7, x1:1.7, z0:-3.6, z1:3.6, h:2.85, t:0.12 };
  // 远端服务区整体加宽加深：卫生间 2.08×2.20，阳台 2.40×2.20
  const BAL  = W.BAL  = { x0:0.0, x1:2.4, z0:-5.86, z1:-3.6, h:2.85 };
  const SH   = W.SH   = { x0:-2.2, x1:-0.12, z0:-5.86, z1:-3.6, h:2.35 };
  // 门口改成开放平台，只保留 509 一间
  const COR  = W.COR  = { x0:-3.0, x1:3.0, z0:3.6, z1:7.8, h:2.85 };

  W.scene = null;
  W.refs = {};
  W.colliders = [];
  W.pickables = [];
  W.items = {};
  W.mats = {};

  /* ---------------- 基础材质 ---------------- */
  function std(opt){ return new THREE.MeshStandardMaterial(Object.assign({envMapIntensity:0.42}, opt)); }
  W.std = std;

  const M = W.mats;
  M.wall = std({map:T.wall, color:0xf7f0e2, roughness:0.96, metalness:0});
  M.ceiling = std({map:T.ceiling, color:0xf2efe7, roughness:0.98, metalness:0, emissive:0x1e1c18, emissiveIntensity:0.8});
  M.floor = std({map:T.floor, color:0xf3e2c7, roughness:0.78, metalness:0});
  M.pebble = std({map:T.pebble, color:0xffffff, roughness:0.9, metalness:0});
  M.tileWhite = std({map:T.tileWhite, color:0xffffff, roughness:0.78, metalness:0});
  M.woodLight = std({map:T.woodLight, color:0xffffff, roughness:0.8, metalness:0});
  M.woodMid = std({map:T.woodMid, color:0xffffff, roughness:0.8, metalness:0});
  M.woodDark = std({map:T.woodDark, color:0xffffff, roughness:0.78, metalness:0});
  M.steel = std({map:T.metal, color:0x9a9c98, roughness:0.58, metalness:0.35});
  M.steelLight = std({map:T.metal, color:0xc9cac6, roughness:0.58, metalness:0.22, envMapIntensity:0.45});
  M.steelDark = std({map:T.metal, color:0x55585a, roughness:0.60, metalness:0.25, envMapIntensity:0.4});
  M.white = std({color:0xe9e7df, roughness:0.70, metalness:0});
  M.cream = std({color:0xd6d2c5, roughness:0.80, metalness:0});
  M.cream2 = std({color:0xcac6b9, roughness:0.82, metalness:0});
  M.cabinet = std({map:T.plastic, color:0xe8e5da, roughness:0.82, metalness:0});
  M.counter = std({color:0xdcd9ce, roughness:0.76, metalness:0});
  M.black = std({color:0x1b1b1c, roughness:0.55, metalness:0.1});
  M.rubber = std({color:0x232324, roughness:0.9, metalness:0});
  M.glass = new THREE.MeshPhysicalMaterial({color:0xdfe9ea, transparent:true, opacity:0.16, roughness:0.08, metalness:0, transmission:0.0, side:THREE.DoubleSide, envMapIntensity:1.1, depthWrite:false});
  M.glassFrost = new THREE.MeshPhysicalMaterial({color:0xdfe7e4, transparent:true, opacity:0.62, roughness:0.75, metalness:0, side:THREE.DoubleSide, depthWrite:false});
  M.wire = std({color:0x2b2b2b, roughness:0.7});
  M.doorRed = std({map:T.doorRed, color:0xffffff, roughness:0.90, metalness:0, envMapIntensity:0.30});
  M.casing = std({color:0x513229, roughness:0.86, metalness:0});
  M.chrome = std({color:0xbfc2be, roughness:0.42, metalness:0.52, envMapIntensity:0.55});
  M.plastic = std({map:T.plastic, color:0xdcdcd6, roughness:0.55});
  M.cardboard = std({map:T.cardboard, color:0xffffff, roughness:0.92});
  M.cardboardEsports = std({map:T.cardboardEsports, color:0xffffff, roughness:0.92});
  M.fabricGrey = std({map:T.fabricGrey, color:0xc6c7c3, roughness:0.96, side:THREE.DoubleSide, emissive:0x101010, emissiveIntensity:0.6});
  M.fabricStar = std({map:T.fabricStar, color:0xffffff, roughness:0.95, side:THREE.DoubleSide, emissive:0x0a1020, emissiveIntensity:0.8});
  M.curtainWhite = std({color:0xe8e5da, roughness:0.96, side:THREE.DoubleSide});
  M.plaid = std({map:T.plaid, color:0xffffff, roughness:0.94});
  M.mattress = std({map:T.mattress, color:0xf3f0e7, roughness:0.92});
  M.towelG = std({map:T.towelGreen, color:0xffffff, roughness:0.96});
  M.towelD = std({map:T.towelGrey, color:0xffffff, roughness:0.96});
  M.blanketBlue = std({map:T.blanketBlue, color:0xffffff, roughness:0.95});
  M.paper = std({color:0xf4f1e6, roughness:0.9, side:THREE.DoubleSide});
  M.mirror = std({color:0xd8dee0, roughness:0.22, metalness:0.65, envMapIntensity:1.0});

  /* ---------------- 小工具 ---------------- */
  function box(parent,w,h,d,mat,x,y,z,ry){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
    m.position.set(x,y,z); if(ry) m.rotation.y=ry;
    // 太薄的压线、贴条不投影，避免移动时出现细碎闪影
    m.castShadow=Math.min(w,h,d)>=0.012;
    m.receiveShadow=true;
    parent.add(m); return m;
  }
  function plane(parent,w,h,mat,x,y,z,rx,ry,rz){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    m.position.set(x,y,z);
    if(rx!==undefined) m.rotation.x=rx;
    if(ry!==undefined) m.rotation.y=ry;
    if(rz!==undefined) m.rotation.z=rz;
    m.receiveShadow=true; parent.add(m); return m;
  }
  function cyl(parent,r1,r2,h,seg,mat,x,y,z,rx,ry,rz){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);
    m.position.set(x,y,z);
    if(rx) m.rotation.x=rx; if(ry) m.rotation.y=ry; if(rz) m.rotation.z=rz;
    // 细杆、龙头、挂钩不投影，消除自阴影条纹和移动时的闪烁
    m.castShadow=r1>0.025 && h>=0.04;
    m.receiveShadow=true;
    parent.add(m); return m;
  }
  W.box=box; W.plane=plane; W.cyl=cyl;

  W.solid = function(x0,x1,z0,z1){
    W.colliders.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1)});
  };

  W.pick = function(obj,id,anchors){
    W.items[id]=obj;
    obj.traverse(o=>{
      if(o.isMesh){ o.userData.pick=id; W.pickables.push(o); }
    });
    if(anchors){ obj.userData.anchor=anchors; W.anchors=W.anchors||{}; W.anchors[id]=anchors; }
    return obj;
  };

  function wallMat(w,h){
    const key='w'+Math.round(w*10)+'_'+Math.round(h*10);
    if(M[key]) return M[key];
    const tx=T.wall.clone(); tx.needsUpdate=true;
    tx.repeat.set(Math.max(0.6,w/2.6), Math.max(0.6,h/2.6));
    const m=std({map:tx, color:0xf7f0e2, roughness:0.97});
    M[key]=m; return m;
  }
  function wallBox(w,h,d,x,y,z,ry){
    const m=box(W.scene,w,h,d,wallMat(w,h),x,y,z,ry);
    return m;
  }

  W.build = function(scene, renderer){
    W.scene=scene;
    // 统一贴图过滤与各向异性，减少斜视墙面/台面的摩尔纹和闪烁
    try{
      const maxAniso=renderer&&renderer.capabilities?renderer.capabilities.getMaxAnisotropy():8;
      const tune=t=>{
        if(!t) return;
        t.anisotropy=Math.min(8,Math.max(1,maxAniso));
        t.magFilter=THREE.LinearFilter;
        t.minFilter=THREE.LinearMipmapLinearFilter;
        t.generateMipmaps=true;
        t.needsUpdate=true;
      };
      for(const k in M) if(M[k]&&M[k].map) tune(M[k].map);
      for(const k in T) tune(T[k]);
    }catch(e){}
    scene.fog = new THREE.FogExp2(0xc3c0b4, 0.0045);
    buildEnvironmentMap(scene, renderer);
    buildSky(scene);
    // 新版套间：外壳、双卫浴、八人间、走廊、邻居宿舍
    if(W.buildSuite){
      if(W.buildOutside) W.buildOutside(scene);
      W.buildSuite(scene, renderer);
      return;
    }
    buildRoom();
    buildEntry();
    buildFarWall();
    buildBalcony();
    buildShower();
    buildCorridor();
    buildOutside();
    buildLights();
    buildDust();
    if(W.buildFurniture) W.buildFurniture(scene);
    buildColliders();
  };

  /* ---------------- 静态碰撞体 ---------------- */
  function buildColliders(){
    // 房间两侧墙（到远端墙为止，服务区在远端墙外展开）
    W.solid(-1.84,-1.70,-3.60,3.72);          // 左墙
    W.solid( 1.70, 1.84,-3.60,3.72);          // 右墙
    // 入户墙（门洞 x -0.40..0.40 之外）
    W.solid(-1.72,-0.40,3.54,3.74);
    W.solid( 0.40, 1.72,3.54,3.74);
    // 远端墙：卫生间门 -0.78..-0.10，阳台门 0.00..0.78
    W.solid(-2.20,-0.78,-3.74,-3.54);
    W.solid(-0.10, 0.00,-3.74,-3.54);
    W.solid( 0.78, 2.40,-3.74,-3.54);
  }

  /* ---------------- 环境反射 ---------------- */
  function buildEnvironmentMap(scene, renderer){
    const c=document.createElement('canvas'); c.width=512; c.height=256;
    const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#a9c6e8'); g.addColorStop(.45,'#d8e2ea'); g.addColorStop(.52,'#b9b4a4'); g.addColorStop(1,'#6e6455');
    x.fillStyle=g; x.fillRect(0,0,512,256);
    const s=x.createRadialGradient(380,80,2,380,80,90);
    s.addColorStop(0,'rgba(255,244,222,1)'); s.addColorStop(.2,'rgba(255,238,205,.55)'); s.addColorStop(1,'rgba(255,238,205,0)');
    x.fillStyle=s; x.fillRect(0,0,512,256);
    const t=new THREE.CanvasTexture(c); t.mapping=THREE.EquirectangularReflectionMapping; t.colorSpace=THREE.SRGBColorSpace;
    const pm=new THREE.PMREMGenerator(renderer); pm.compileEquirectangularShader();
    scene.environment=pm.fromEquirectangular(t).texture;
    pm.dispose(); t.dispose();
  }

  /* ---------------- 天空 ---------------- */
  const skyUniforms = {
    uTop:{value:new THREE.Color(0x4e78ad)},
    uHorizon:{value:new THREE.Color(0xd9d5c7)},
    uSun:{value:new THREE.Color(0xffe6bd)},
    uSunDir:{value:new THREE.Vector3(0.5,0.3,-0.8)},
    uNight:{value:0},
    uHaze:{value:0.5}
  };
  function buildSky(scene){
    const geo=new THREE.SphereGeometry(90,32,20);
    const mat=new THREE.ShaderMaterial({
      uniforms:skyUniforms, side:THREE.BackSide, depthWrite:false, fog:false,
      vertexShader:`varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader:`
        uniform vec3 uTop,uHorizon,uSun,uSunDir; uniform float uNight,uHaze; varying vec3 vDir;
        void main(){
          float h=clamp(vDir.y*0.5+0.5,0.0,1.0);
          vec3 col=mix(uHorizon,uTop,pow(h,0.62));
          float sd=max(dot(normalize(vDir),normalize(uSunDir)),0.0);
          col+=uSun*pow(sd,900.0)*2.2*(1.0-uNight*0.97);
          col+=uSun*pow(sd,14.0)*0.12*(1.0-uNight*0.92);
          float band=exp(-abs(vDir.y)*8.0)*0.25*uHaze;
          col+=uHorizon*band;
          gl_FragColor=vec4(col,1.0);
        }`
    });
    const m=new THREE.Mesh(geo,mat); m.frustumCulled=false; scene.add(m);
    W.sky=m; W.skyUniforms=skyUniforms;

    // 星星
    const N=700, pos=new Float32Array(N*3), sizes=new Float32Array(N);
    let seed=5; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
    for(let i=0;i<N;i++){
      const a=rnd()*Math.PI*2, e=Math.asin(rnd()*0.95+0.03), r=82;
      pos[i*3]=Math.cos(a)*Math.cos(e)*r;
      pos[i*3+1]=Math.sin(e)*r;
      pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;
      sizes[i]=0.12+rnd()*0.3;
    }
    const sg=new THREE.BufferGeometry();
    sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
    sg.setAttribute('size',new THREE.BufferAttribute(sizes,1));
    const sm=new THREE.PointsMaterial({color:0xdfe6f2,size:0.22,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
    const stars=new THREE.Points(sg,sm); stars.frustumCulled=false; scene.add(stars);
    W.stars=stars;

    // 月亮
    const moon=new THREE.Mesh(new THREE.SphereGeometry(1.6,24,16), new THREE.MeshBasicMaterial({color:0xf4f0dd, transparent:true, opacity:0.9}));
    moon.position.set(25,30,-70); scene.add(moon); W.moon=moon;
  }

  /* ---------------- 房间壳体 ---------------- */
  function buildRoom(){
    const S=W.scene;
    // 地板
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(3.4,7.2), M.floor);
    floor.rotation.x=-Math.PI/2; floor.position.set(0,0.001,0); floor.receiveShadow=true; S.add(floor);
    box(S,3.64,0.12,7.44,M.ceiling?M.ceiling:M.white,0,-0.06,0);
    // 天花
    const ceil=new THREE.Mesh(new THREE.PlaneGeometry(3.4,7.2), M.ceiling);
    ceil.rotation.x=Math.PI/2; ceil.position.set(0,2.849,0); ceil.receiveShadow=true; S.add(ceil);
    // 屋面板（挡太阳，别让光从楼顶漏进来）
    box(S,3.66,0.14,7.46,M.ceiling,0,2.925,0);
    // 左右墙
    wallBox(0.12,2.85,7.44,-1.76,1.425,0);
    wallBox(0.12,2.85,7.44, 1.76,1.425,0);
    // 踢脚线
    box(S,0.022,0.095,7.2,M.cream2,-1.688,0.048,0);
    box(S,0.022,0.095,7.2,M.cream2, 1.688,0.048,0);
    box(S,3.38,0.095,0.022,M.cream2,0,0.048,3.588);
    // 梁
    box(S,3.4,0.16,0.14,M.ceiling,0,2.77,3.28);
    box(S,3.4,0.18,0.16,M.ceiling,0,2.76,-3.26);
    // 墙角的污渍（额外一层贴花）
    addGrime(S,-1.693,0.38,1.2,0.9,Math.PI/2);
    addGrime(S, 1.693,0.35,-0.4,1.0,-Math.PI/2);
    addGrime(S,-0.4,0.3,3.593,1.1,Math.PI);
  }
  function addGrime(parent,x,y,z,w,h,ry){
    const c=document.createElement('canvas'); c.width=256; c.height=256;
    const g=c.getContext('2d');
    const grd=g.createRadialGradient(128,160,10,128,160,120);
    grd.addColorStop(0,'rgba(92,82,64,.20)'); grd.addColorStop(.55,'rgba(92,82,64,.08)'); grd.addColorStop(1,'rgba(92,82,64,0)');
    g.fillStyle=grd; g.fillRect(0,0,256,256);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:0.85}));
    m.position.set(x,y,z); m.rotation.y=ry; parent.add(m);
  }

  /* ---------------- 入户墙：门 + 两扇铁栏窗 ---------------- */
  function buildEntry(){
    const S=W.scene, z=3.66;
    // 墙体分段
    wallBox(1.30,1.0,0.12,-1.05,0.5,z);      // 左窗下
    wallBox(1.30,1.0,0.12, 1.05,0.5,z);      // 右窗下
    wallBox(0.21,2.85,0.12,-1.595,1.425,z);
    wallBox(0.17,2.85,0.12,-0.485,1.425,z);
    wallBox(0.17,2.85,0.12, 0.485,1.425,z);
    wallBox(0.21,2.85,0.12, 1.595,1.425,z);
    wallBox(0.92,0.90,0.12,-1.03,2.40,z);
    wallBox(0.92,0.90,0.12, 1.03,2.40,z);
    wallBox(0.8,0.43,0.12,0,2.635,z);         // 门上过梁

    // 窗（左右各一）
    buildWindow(-1.035,1.0,0.92,0.95,1);
    buildWindow( 1.035,1.0,0.92,0.95,1);

    // 窗台
    box(S,0.98,0.055,0.1,M.cream,-1.035,1.0,z-0.06);
    box(S,0.98,0.055,0.1,M.cream, 1.035,1.0,z-0.06);

    // 门框：做成一圈厚实的哑光木门套，微微凸出墙面，避免和墙面共面闪烁
    const fm=M.casing;
    const casing=new THREE.Group(); casing.position.set(0,0,z+0.012); S.add(casing);
    const cL=box(casing,0.075,2.10,0.18,fm,-0.4375,1.05,0);
    const cR=box(casing,0.075,2.10,0.18,fm, 0.4375,1.05,0);
    const cT=box(casing,0.95,0.07,0.18,fm,0,2.085,0);
    [cL,cR,cT].forEach(m=>{ m.castShadow=false; m.receiveShadow=false; });
    // 门洞侧壁的窄门套内衬，盖住墙体切口的浅色边，避免近看出现一条发亮的白边
    const jL=box(casing,0.02,2.06,0.17,fm,-0.405,1.03,0);
    const jR=box(casing,0.02,2.06,0.17,fm, 0.405,1.03,0);
    const jT=box(casing,0.82,0.02,0.17,fm,0,2.04,0);
    [jL,jR,jT].forEach(m=>{ m.castShadow=false; m.receiveShadow=false; });
    // 门上亮窗
    const t1=box(S,0.8,0.04,0.08,fm,0,2.05,z); t1.castShadow=false;
    const t2=box(S,0.8,0.04,0.08,fm,0,2.46,z); t2.castShadow=false;
    plane(S,0.74,0.37,M.glass,0,2.255,z-0.01,0,0,0);

    // 门扇
    const door=new THREE.Group(); door.position.set(-0.4,0,z-0.02); S.add(door);
    const leaf=box(door,0.795,2.03,0.055,M.doorRed,0.3975,1.015,0);
    // 门面凹槽（两面）
    box(door,0.60,0.78,0.012,M.doorRed,0.39,1.42,0.034);
    box(door,0.60,0.55,0.012,M.doorRed,0.39,0.56,0.034);
    box(door,0.60,0.78,0.012,M.doorRed,0.39,1.42,-0.034);
    box(door,0.60,0.55,0.012,M.doorRed,0.39,0.56,-0.034);
    // 门板压线的暗缝，让两块钱板看得出凹进去
    const seamMat=std({color:0x6f231f,roughness:.75});
    for(const fz of [0.045,-0.045]){
      for(const pc of [[1.42,0.78],[0.56,0.55]]){
        const cy=pc[0], hh=pc[1];
        box(door,0.615,0.010,0.004,seamMat,0.39,cy+hh/2,fz);
        box(door,0.615,0.010,0.004,seamMat,0.39,cy-hh/2,fz);
        box(door,0.010,hh,0.004,seamMat,0.39-0.302,cy,fz);
        box(door,0.010,hh,0.004,seamMat,0.39+0.302,cy,fz);
      }
    }
    // 把手（走廊侧）
    const handle=new THREE.Group(); handle.position.set(0.68,0.98,0.05); door.add(handle);
    box(handle,0.035,0.16,0.03,M.black,0,0,0);
    box(handle,0.11,0.035,0.03,M.black,0.05,0.02,0.02);
    cyl(handle,0.012,0.012,0.03,10,M.chrome,0,0,0.025,Math.PI/2,0,0);
    // 门内侧的把手、插销和锁扣
    const handle2=new THREE.Group(); handle2.position.set(0.66,0.98,-0.05); door.add(handle2);
    box(handle2,0.04,0.14,0.03,M.black,0,0,0);
    box(handle2,0.12,0.035,0.03,M.black,-0.05,0.02,-0.02);
    box(door,0.10,0.035,0.02,M.steelDark,0.60,1.30,-0.042);
    box(door,0.03,0.07,0.01,M.steelLight,0.56,1.30,-0.05);
    box(door,0.05,0.05,0.012,M.steelLight,0.60,1.20,-0.043);
    // 门牌：509宿舍 / 证书 / 禁烟（贴在门扇上，开门时一起动）
    const signG=new THREE.Group(); signG.position.set(0.44,0,0.072); door.add(signG);
    const apple=new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.106), new THREE.MeshBasicMaterial({map:T.appleDorm}));
    apple.position.set(0,1.38,0.001); signG.add(apple);
    const n509=new THREE.Mesh(new THREE.PlaneGeometry(0.17,0.106), new THREE.MeshBasicMaterial({map:T.num509,transparent:true}));
    n509.position.set(0,1.27,0.002); signG.add(n509);
    const cert=new THREE.Mesh(new THREE.PlaneGeometry(0.30,0.215), new THREE.MeshBasicMaterial({map:T.cert}));
    cert.position.set(-0.01,1.66,0.001); signG.add(cert);
    const ns=new THREE.Mesh(new THREE.PlaneGeometry(0.10,0.062), new THREE.MeshBasicMaterial({map:T.noSmoke}));
    ns.position.set(0.21,1.87,0.002); signG.add(ns);
    // 门内：挂钩、开关、插座
    const sw1=box(S,0.085,0.085,0.015,M.white,0.56,1.28,z-0.13);
    const sw2=box(S,0.085,0.085,0.015,M.white,0.66,1.28,z-0.13);
    W.pick(sw1,'lightSwitch',new THREE.Vector3(0.56,1.28,3.47));
    W.pick(sw2,'fanSwitch',new THREE.Vector3(0.66,1.28,3.47));
    box(S,0.085,0.085,0.015,M.white,-1.12,1.22,z-0.13);
    box(S,0.085,0.085,0.015,M.cream2,-1.24,1.22,z-0.13);
    // 校园网盒子
    const net=new THREE.Group(); net.position.set(0.02,2.63,z-0.2); S.add(net);
    box(net,0.34,0.19,0.14,M.white,0,0,0);
    const netc=document.createElement('canvas'); netc.width=512; netc.height=256;
    const nx=netc.getContext('2d'); nx.fillStyle='#eceae3'; nx.fillRect(0,0,512,256);
    nx.fillStyle='#4a5a68'; nx.font='600 36px "PingFang SC",sans-serif'; nx.fillText('广西大学校园网',150,110);
    nx.font='26px "PingFang SC",sans-serif'; nx.fillText('0771-3236714',210,160);
    nx.strokeStyle='#8aa0ad'; nx.lineWidth=3;
    for(let i=0;i<4;i++){ nx.beginPath(); nx.moveTo(60+i*12,60); nx.lineTo(60+i*12,190); nx.stroke(); }
    const nt=new THREE.CanvasTexture(netc); nt.colorSpace=THREE.SRGBColorSpace;
    plane(net,0.33,0.17,new THREE.MeshBasicMaterial({map:nt}),0,0,0.071);
    // 原门框上方的细黄线取消：细管在近距离会闪烁，也容易看成不明杆子

    W.refs.roomDoor=door; W.refs.roomDoorLeaf=leaf;
    W.pick(door,'roomDoor',new THREE.Vector3(0,1.1,3.4));
    W.solid(-1.7,-0.4,3.55,3.72);
    W.solid(0.4,1.7,3.55,3.72);
    W.solid(-0.46,-0.4,3.55,3.72);
    W.solid(0.4,0.46,3.55,3.72);
  }

  function buildWindow(cx, y0, w, h, side){
    const S=W.scene, z=3.66;
    const g=new THREE.Group(); g.position.set(cx,y0+h/2,z); S.add(g);
    // 窗框
    const fm=M.steelLight;
    box(g,w+0.06,0.05,0.10,fm,0,h/2,0);
    box(g,w+0.06,0.05,0.10,fm,0,-h/2,0);
    box(g,0.05,h,0.10,fm,-w/2,0,0);
    box(g,0.05,h,0.10,fm, w/2,0,0);
    box(g,0.04,h,0.08,fm,0,0,0);
    // 两扇玻璃
    const s1=box(g,w/2-0.045,h-0.05,0.02,M.glass,-w/4+0.012,0,0.01);
    s1.castShadow=false;
    const s2=box(g,w/2-0.045,h-0.05,0.02,M.glass, w/4-0.012,0,-0.01);
    s2.castShadow=false;
    W.refs.winSashes=W.refs.winSashes||[]; W.refs.winSashes.push({mesh:s2,base:s2.position.x,open:s2.position.x-(w/2-0.05)});
    // 铁栏（稍微加粗，减少细杆在移动时的锯齿闪烁）
    const bm=M.steelDark;
    for(let i=0;i<5;i++){
      const bx=-w/2+0.12+i*(w-0.24)/4;
      cyl(g,0.012,0.012,h-0.02,12,bm,bx,0,0.055);
    }
    box(g,w-0.06,0.012,0.012,bm,0,0.03,0.055);
    box(g,w-0.06,0.012,0.012,bm,0,-0.30,0.055);
    // 窗把手
    box(g,0.05,0.016,0.018,M.steelLight,0.07,-0.05,0.062);
    W.refs['win'+(side)] = g;
    W.pick(g,'window'+side,new THREE.Vector3(cx,y0+h/2,z-0.1));
  }

  /* ---------------- 阳台墙：卫生间门 + 阳台门 ---------------- */
  function buildFarWall(){
    const S=W.scene, z=-3.66;
    // 墙段：卫生间门 -0.78~-0.10，阳台门 0.00~0.78
    wallBox(1.42,2.85,0.12,-1.49,1.425,z);    // 左段（床后，含卫生间左侧加宽）
    wallBox(0.10,2.85,0.12,-0.05,1.425,z);    // 两门之间
    wallBox(1.62,2.85,0.12, 1.59,1.425,z);    // 右段
    wallBox(0.68,0.83,0.12,-0.44,2.435,z);    // 卫生间门上方
    wallBox(0.78,0.79,0.12, 0.39,2.455,z);    // 阳台门上方

    // 阳台门：金属框玻璃门，铰链在右，向阳台打开
    box(S,0.06,2.08,0.16,M.steelLight,0.02,1.04,z);
    box(S,0.06,2.08,0.16,M.steelLight,0.76,1.04,z);
    box(S,0.80,0.06,0.16,M.steelLight,0.39,2.06,z);
    const bd=new THREE.Group(); bd.position.set(0.78,0,z-0.14); S.add(bd);
    const bfm=M.steelLight;
    box(bd,0.05,2.02,0.09,bfm,-0.74,1.01,0);
    box(bd,0.05,2.02,0.09,bfm,-0.02,1.01,0);
    box(bd,0.74,0.05,0.09,bfm,-0.38,2.00,0);
    box(bd,0.74,0.05,0.09,bfm,-0.38,0.03,0);
    box(bd,0.05,0.95,0.07,bfm,-0.38,0.53,0);
    const bg1=box(bd,0.66,0.98,0.015,M.glass,-0.38,1.42,0); bg1.castShadow=false;
    const bg2=box(bd,0.66,0.93,0.015,M.glass,-0.38,0.52,0); bg2.castShadow=false;
    box(bd,0.06,0.12,0.05,M.steelDark,-0.12,0.98,0.045);
    cyl(bd,0.012,0.012,0.11,8,M.chrome,-0.12,0.98,0.055,Math.PI/2,0,0);

    // 卫生间门：白门，铰链在左，向卫生间里开
    box(S,0.05,2.06,0.16,M.white,-0.775,1.03,z);
    box(S,0.05,2.06,0.16,M.white,-0.105,1.03,z);
    box(S,0.72,0.05,0.16,M.white,-0.44,2.04,z);
    const sd=new THREE.Group(); sd.position.set(-0.78,0,z+0.12); S.add(sd);
    box(sd,0.05,2.02,0.10,M.white,0.025,1.01,0);
    box(sd,0.05,2.02,0.10,M.white,0.645,1.01,0);
    box(sd,0.67,0.05,0.10,M.white,0.335,1.99,0);
    const sleaf=box(sd,0.64,1.96,0.045,M.white,0.335,0.99,0);
    box(sd,0.44,0.64,0.012,M.cream2,0.335,1.38,0.026);
    box(sd,0.44,0.48,0.012,M.cream2,0.335,0.55,0.026);
    cyl(sd,0.018,0.018,0.04,12,M.chrome,0.54,0.98,0.05,Math.PI/2,0,0);
    cyl(sd,0.008,0.008,0.06,8,M.chrome,0.54,0.98,0.08);
    box(sd,0.03,0.10,0.02,M.chrome,0.54,0.98,0.085);
    // 门上方的白色门套
    box(S,0.78,0.05,0.16,M.white,-0.44,2.07,z);
    box(S,0.78,0.05,0.16,M.white,-0.44,0.02,z);
    box(S,0.05,2.06,0.16,M.white,-0.805,1.03,z);
    box(S,0.05,2.06,0.16,M.white,-0.075,1.03,z);

    // 空调（挂机），挪到阳台门上方偏中
    const ac=new THREE.Group(); ac.position.set(0.42,2.53,z+0.16); S.add(ac);
    box(ac,0.82,0.27,0.21,M.white,0,0,0);
    box(ac,0.83,0.02,0.22,M.cream2,0,0.135,0);
    const louver=new THREE.Group(); louver.position.set(0,-0.115,0.11); ac.add(louver);
    const lv=box(louver,0.76,0.035,0.05,M.cream,0,0,0); lv.castShadow=false;
    const acDisp=box(ac,0.24,0.09,0.005,new THREE.MeshBasicMaterial({map:T.acDisplay,transparent:true}),0.24,0.02,0.108);
    W.refs.acDisplay=acDisp;
    const vent=box(ac,0.70,0.03,0.02,M.rubber,0,-0.135,0.075); vent.castShadow=false;
    // 墙上的管子
    const pipeCurve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.84,2.60,-3.55),new THREE.Vector3(1.05,2.68,-3.52),
      new THREE.Vector3(1.35,2.5,-3.51),new THREE.Vector3(1.55,2.2,-3.52)
    ]);
    const pipe=new THREE.Mesh(new THREE.TubeGeometry(pipeCurve,24,0.035,8,false), M.cream);
    S.add(pipe);
    // 遥控器挂架（卫生间门左边墙上）
    box(S,0.11,0.16,0.03,M.white,-0.96,1.32,z+0.09);
    const acRem=box(S,0.09,0.13,0.008,new THREE.MeshBasicMaterial({color:0xcfe3de}),-0.96,1.32,z+0.108);
    W.pick(acRem,'acRemote',new THREE.Vector3(-0.96,1.32,-3.4));

    W.refs.balconyDoor=bd; W.refs.showerDoor=sd;
    W.refs.ac=ac; W.refs.acLouver=louver;
    W.pick(bd,'balconyDoor',new THREE.Vector3(0.40,1.1,-3.3));
    W.pick(sd,'showerDoor',new THREE.Vector3(-0.44,1.1,-3.3));
    W.pick(ac,'ac',new THREE.Vector3(0.42,2.5,-3.3));
    W.solid(-0.10,0.00,-3.72,-3.55);
  }

  /* ---------------- 阳台（完整留出，中间一条直通道） ---------------- */
  function buildBalcony(){
    const S=W.scene;
    const x0=0.0, x1=2.4, z0=-5.86, z1=-3.66;
    const cx=(x0+x1)/2, cz=(z0+z1)/2;
    // 地面鹅卵石
    const f=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.2), M.pebble);
    f.rotation.x=-Math.PI/2; f.position.set(cx,0.003,cz); f.receiveShadow=true; S.add(f);
    // 门槛
    box(S,0.84,0.02,0.12,M.cream,0.39,0.01,-3.62);
    // 天花
    box(S,2.5,0.12,2.3,M.ceiling,cx,2.79,cz);
    // 左侧隔墙（与卫生间共用）
    wallBox(0.12,2.85,2.2,-0.06,1.425,cz);
    // 隔墙上的小磨砂窗（借卫生间的高窗光）
    plane(S,0.66,0.56,M.glassFrost,0.006,1.86,-4.28,0,Math.PI/2,0);
    // 窗框用深色哑光金属，做成完整一圈，避免几根浅色细条悬在半空
    const wf=M.steelDark;
    const wTop=box(S,0.06,0.06,0.78,wf,0.012,2.18,-4.28);
    const wBot=box(S,0.06,0.06,0.78,wf,0.012,1.55,-4.28);
    const wL=box(S,0.06,0.68,0.06,wf,0.012,1.86,-4.62);
    const wR=box(S,0.06,0.68,0.06,wf,0.012,1.86,-3.94);
    [wTop,wBot,wL,wR].forEach(m=>{ m.castShadow=false; });
    // 小窗台
    const sill=box(S,0.10,0.035,0.84,M.counter,0.035,1.515,-4.28);
    sill.castShadow=false;
    // 右侧女儿墙（低墙，上方开敞）
    wallBox(0.14,1.08,2.2,2.47,0.54,cz);
    box(S,0.20,0.05,2.26,M.cream2,2.47,1.10,cz);
    // 远端女儿墙
    wallBox(2.66,1.08,0.14,1.21,0.54,-5.93);
    box(S,2.72,0.05,0.20,M.cream2,1.21,1.10,-5.93);
    // 阳台顶角线
    box(S,2.4,0.05,0.05,M.cream2,cx,2.82,-5.82);

    // 晾衣杆（只保留远端一根，杆身更清楚，两端有固定座）
    const rodMat=M.steelLight;
    const dryRod=cyl(S,0.020,0.020,2.12,16,rodMat,1.20,2.44,-5.00,0,0,Math.PI/2);
    dryRod.castShadow=false;
    [0.16,2.24].forEach(rx=>{
      box(S,0.05,0.12,0.06,rodMat,rx,2.50,-5.00);
    });

    // 洗手台（靠左隔墙，往后挪，给门口留出转身空间）
    const cnt=new THREE.Group(); cnt.position.set(0.36,0,-4.86); S.add(cnt);
    // 柜体用哑光饰面板，不再把小瓷砖铺在柜子上，避免密集条纹产生摩尔纹
    box(cnt,0.58,0.80,0.92,M.cabinet,0,0.40,0);
    box(cnt,0.62,0.05,0.96,M.counter,0,0.825,0);
    // 两个下嵌式台盆：四周一圈陶瓷边，盆底浅灰，配两只龙头
    const ceramic=std({color:0xeeeae1,roughness:.42,metalness:0});
    const basinFloor=std({color:0xd6d2c7,roughness:.55,metalness:0});
    for(const bz of [-0.26,0.26]){
      box(cnt,0.42,0.025,0.36,ceramic,0,0.858,bz);
      box(cnt,0.35,0.010,0.29,basinFloor,0,0.852,bz);
      // 盆沿：前后、左右四条压边，让台盆有清楚的轮廓
      for(const zz of [-0.165,0.165]) box(cnt,0.42,0.028,0.030,ceramic,0,0.858,bz+zz);
      for(const xx of [-0.195,0.195]) box(cnt,0.030,0.028,0.30,ceramic,xx,0.858,bz);
      cyl(cnt,0.024,0.024,0.004,12,M.steelDark,0,0.875,bz);
    }
    // 柜门朝走道一侧（+x），两块门板加两个圆把手
    for(const pz of [-0.22,0.22]){
      const panel=box(cnt,0.012,0.56,0.34,M.cream,0.296,0.42,pz);
      panel.castShadow=false;
    }
    for(const pz of [-0.18,0.18]){
      const knob=cyl(cnt,0.018,0.018,0.025,12,M.steelLight,0.305,0.58,pz,0,0,Math.PI/2);
      knob.castShadow=false;
    }
    // 水龙头（墙上两个）：哑光细杆，出水量伸到盆心，不再悬在台面边缘
    for(let i=0;i<2;i++){
      const tz=-5.12+i*0.52;
      const grp=new THREE.Group(); grp.position.set(0.02,1.03,tz); S.add(grp);
      cyl(grp,0.042,0.048,0.02,14,M.steelLight,0.01,0,0,0,0,Math.PI/2);
      cyl(grp,0.024,0.024,0.27,12,M.steelLight,0.15,0,0,0,0,Math.PI/2);
      cyl(grp,0.016,0.016,0.10,12,M.steelLight,0.285,-0.05,0,0,0,0);
      cyl(grp,0.023,0.017,0.02,12,M.steelLight,0.285,-0.105,0,0,0,0);
      const lever=box(grp,0.06,0.020,0.03,M.steelLight,0.075,0.042,0);
      lever.castShadow=false;
      W.refs['tap'+i]=grp;
      W.pick(grp,'tap'+i,new THREE.Vector3(0.06,1.0,tz));
      grp.traverse(m=>{ if(m.isMesh) m.castShadow=false; });
    }
    // 台上瓶瓶罐罐
    box(S,0.14,0.03,0.82,M.counter,0.08,1.26,-4.86);
    addBottlesOnShelf(S,0.08,1.28,-4.86,0.78);
    // 洗手台下方的板子和洗涤剂
    box(S,0.50,0.03,0.82,M.counter,0.38,0.30,-4.86);
    box(S,0.24,0.28,0.15,std({color:0xf2f0e7,roughness:.7}),0.46,0.45,-5.18);
    // 台面不再放毛巾和塑料盆，保持洗漱区干净；毛巾收进柜内

    // 洗衣机（远端右侧）
    const wm=new THREE.Group(); wm.position.set(2.05,0,-5.28); S.add(wm);
    box(wm,0.58,0.86,0.58,M.white,0,0.43,0);
    box(wm,0.60,0.04,0.60,M.cream2,0,0.865,0);
    const lid=new THREE.Group(); lid.position.set(0,0.885,0.29); wm.add(lid);
    box(lid,0.54,0.025,0.54,M.cream,0,0,0.27);
    box(lid,0.30,0.008,0.20,std({color:0xbfc6c4,roughness:.25,metalness:.2}),0,0.016,0.24);
    box(wm,0.50,0.28,0.005,std({color:0xe8e6de,roughness:.5}),0,0.55,0.292);
    box(wm,0.50,0.07,0.01,std({color:0xd8d6cd,roughness:.5}),0,0.79,0.295);
    const kb=box(wm,0.07,0.03,0.015,std({color:0x6d8d8a,roughness:.4}),0.16,0.79,0.305);
    W.refs.washer=wm; W.refs.washerLid=lid;
    W.pick(wm,'washer',new THREE.Vector3(2.05,0.9,-5.06));
    // 洗衣液
    box(wm,0.18,0.30,0.12,std({color:0x3f9fb8,roughness:.5}),-0.12,1.02,0.0);

    // 桶、盆（远端左侧，不挡通道）
    addBucket(S,0.30,-5.55,0.32,0.36,0xc9dcb6);
    addBucket(S,0.66,-5.52,0.27,0.28,0xbfd6d6);
    addBasin(S,0.54,-5.34,0.24,0xcfdcd6,0.78);
    // 拖把桶（原来那根细拖把杆已移除，避免细杆自阴影变成条纹）
    addBucket(S,1.24,-5.58,0.26,0.28,0x8fa0a0);

    // 架子（门右侧，靠右女儿墙）
    buildCubeShelf(S,2.10,0.05,-4.02);

    // 阳台灯
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,8), new THREE.MeshBasicMaterial({color:0xfff0cc}));
    bulb.position.set(1.20,2.55,-4.60); S.add(bulb);
    const cord=cyl(S,0.004,0.004,0.25,6,M.wire,1.20,2.70,-4.60);
    W.refs.balconyBulb=bulb;
    W.pick(bulb,'balconyLight',new THREE.Vector3(1.20,2.55,-4.60));
    const pl=new THREE.PointLight(0xffd9a8,0,5.0,2); pl.position.set(1.20,2.50,-4.60); S.add(pl);
    W.refs.balconyLight=pl;
    // 阳台开关（门右侧墙面）
    box(S,0.07,0.07,0.01,M.white,0.92,1.25,-3.585);
    // 阳台固定家具碰撞体：左右两侧贴边，中间留 1.2m 通道
    W.solid(1.90,2.30,-4.24,-3.82);           // 方格架
    W.solid(1.74,2.36,-5.62,-5.00);           // 洗衣机
    W.solid(0.04,0.68,-5.34,-4.42);           // 洗手台
    W.solid(-0.12,0.00,-5.92,-3.54);          // 左隔墙
    W.solid(2.40,2.54,-5.92,-3.54);           // 右女儿墙
    W.solid(-0.12,2.54,-5.92,-5.80);          // 远端女儿墙
  }

  function addBucket(S,x,z,r,h,color){
    const m=std({color:color,roughness:.72});
    cyl(S,r,r*0.86,h,16,m,x,h/2,z);
    cyl(S,r*0.98,r*0.98,0.02,16,std({color:0xffffff,roughness:.7}),x,h,z);
    // 提手
    const t=new THREE.Mesh(new THREE.TorusGeometry(r*0.9,0.007,5,16,Math.PI),M.steelLight);
    t.position.set(x,h+0.02,z); t.rotation.z=Math.PI/2; S.add(t);
  }
  function addBasin(S,x,z,r,color,y){
    const m=std({color:color,roughness:.65,side:THREE.DoubleSide});
    cyl(S,r,r*0.78,0.10,18,m,x,(y||0.9),z);
    cyl(S,r*0.94,r*0.94,0.01,18,std({color:0xffffff,roughness:.7}),x,(y||0.9)+0.05,z);
  }
  function hangTowel(S,x,y,z,w,h,mat,ry){
    const g=new THREE.Group(); g.position.set(x,y,z); S.add(g);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,6,10),mat);
    const pos=m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const py=pos.getY(i), px=pos.getX(i);
      pos.setZ(i, Math.sin(py*16)*0.006 + Math.cos(px*8)*0.003);
    }
    m.geometry.computeVertexNormals(); m.rotation.y=ry!==undefined?ry:-Math.PI/2; m.castShadow=true; g.add(m);
  }
  function addBottlesOnShelf(S,x,y,zc,length){
    const cols=[0xd9d3c3,0x7ba9a0,0xd7c8b0,0xa9c4cf,0xe4e2d8,0xb8b0a5];
    for(let i=0;i<9;i++){
      const pz=zc + (i/8)*length*0.9 - length*0.45;
      const h=0.08+Math.random()*0.12;
      const m=std({color:cols[i%cols.length],roughness:.45});
      cyl(S,0.025,0.027,h,8,m,x,y+h/2,pz);
      cyl(S,0.012,0.012,0.02,6,M.white,x,y+h+0.01,pz);
    }
    // 牙刷杯
    cyl(S,0.035,0.030,0.09,10,std({color:0xe8e2d2,roughness:.5}),x+0.02,y+0.045,zc+0.34);
    for(let i=0;i<3;i++){
      const tz=zc+0.34, tx=x+0.0+i*0.01;
      cyl(S,0.004,0.004,0.16,5,std({color:[0x4f8fbe,0xd76f6f,0x6fae7a][i],roughness:.5}),tx,y+0.10,tz,0.2,0,0.2);
    }
  }
  function buildCubeShelf(S,x,y,z){
    const g=new THREE.Group(); g.position.set(x,y,z); S.add(g);
    const w=0.38,d=0.34,h=2.0;
    const mat=M.cabinet;
    box(g,0.045,h,0.045,mat,-w/2,h/2,0);
    box(g,0.045,h,0.045,mat, w/2,h/2,0);
    box(g,w,0.03,d,mat,0,h,0);
    box(g,w,0.03,d,mat,0,h/3,0);
    box(g,w,0.03,d,mat,0,2*h/3,0);
    box(g,w,0.03,d,mat,0,0.02,0);
    box(g,w,h,0.02,mat,0,h/2,-d/2);
    // 背板竖分隔
    box(g,0.03,h,0.03,mat,0,h/2,d/2);
    // 箱子、袋子（只放在架内，前方通道留空）
    box(g,0.30,0.22,0.20,M.cardboardEsports,0,1.88,0.02);
    box(g,0.24,0.30,0.16,std({color:0x2e3b33,roughness:.8}),0.02,1.50,0.02);
    box(g,0.26,0.24,0.20,std({color:0xd9d5c8,roughness:.8}),0,1.05,0.0);
  }

  /* ---------------- 卫生间（加宽到 2.08×2.20） ---------------- */
  function buildShower(){
    const S=W.scene;
    const x0=W.SH.x0, x1=W.SH.x1, z0=W.SH.z0, z1=W.SH.z1;
    const cx=(x0+x1)/2, cz=(z0+z1)/2;
    // 地面 / 天花
    const f=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,2.2),M.tileWhite);
    f.rotation.x=-Math.PI/2; f.position.set(cx,0.004,cz); f.receiveShadow=true; S.add(f);
    box(S,x1-x0+0.02,0.10,2.22,M.ceiling,cx,2.30,cz);
    // 内墙瓷砖
    plane(S,2.2,2.28,M.tileWhite,x0+0.006,1.14,cz,0,Math.PI/2,0);
    plane(S,x1-x0,2.28,M.tileWhite,cx,1.14,z0+0.006,0,0,0);
    plane(S,2.2,2.28,M.tileWhite,x1-0.006,1.14,cz,0,-Math.PI/2,0);
    // 左侧、后方与右侧隔墙
    wallBox(0.12,2.35,2.2,x0-0.06,1.175,cz);
    wallBox(x1-x0+0.12,2.35,0.12,cx-0.06,1.175,z0-0.06);
    box(S,x1-x0,2.35,0.12,M.tileWhite,cx,1.175,z0+0.06);
    // 入口内墙（门周围）
    plane(S,1.42,2.28,M.tileWhite,-1.49,1.14,z1-0.065,0,Math.PI,0);
    plane(S,0.10,2.28,M.tileWhite,-0.05,1.14,z1-0.065,0,Math.PI,0);
    // 地漏
    cyl(S,0.075,0.075,0.008,16,M.steelDark,-0.62,0.01,-5.06);
    // 淋浴顶喷（右侧）
    const arm=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18,2.12,-5.30),new THREE.Vector3(-0.38,2.20,-5.30),new THREE.Vector3(-0.58,2.16,-5.30)
    ]),18,0.014,6,false),M.steelDark); S.add(arm);
    const head=cyl(S,0.14,0.14,0.02,18,M.steelDark,-0.60,2.14,-5.30);
    // 手持花洒 + 滑杆 + 混水阀
    cyl(S,0.012,0.012,1.25,6,M.chrome,-0.17,1.35,-4.92);
    const hh=new THREE.Group(); hh.position.set(-0.17,1.55,-4.92); S.add(hh);
    cyl(hh,0.012,0.012,0.2,8,M.chrome,0.0,0.10,0,0,0,-0.2);
    const hhm=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.04,0.10,12),M.steelDark); hhm.position.set(0.03,0.22,0); hhm.rotation.z=-0.4; hh.add(hhm);
    const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15,1.50,-4.92),new THREE.Vector3(-0.08,1.10,-4.90),
      new THREE.Vector3(-0.02,0.95,-4.86),new THREE.Vector3(-0.04,0.85,-4.80)
    ]),20,0.007,6,false),M.steelDark); S.add(hose);
    box(S,0.16,0.10,0.10,M.chrome,-0.18,0.95,-4.72);
    const knob=cyl(S,0.035,0.035,0.06,10,M.chrome,-0.13,0.95,-4.72,0,0,Math.PI/2);
    // 置物架 + 瓶
    box(S,0.03,0.42,0.50,M.black,-0.16,1.55,-5.20);
    for(let i=0;i<6;i++){
      const bz=-5.36+i*0.07, bh=0.14+Math.random()*0.10;
      cyl(S,0.026,0.028,bh,8,std({color:[0xe8e4d8,0x9bb6a8,0xd8c9b4,0x8aa6bd][i%4],roughness:.4}),-0.12,1.76+bh/2,bz);
    }
    // 粉色浴球
    const puff=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),std({color:0xe8a0b4,roughness:1}));
    puff.scale.set(1,1.7,1); puff.position.set(-0.20,1.62,-4.55); S.add(puff);
    // 排水立管
    cyl(S,0.05,0.05,2.2,10,std({color:0xe4e1d6,roughness:.7}),-2.08,1.10,-3.78);
    cyl(S,0.06,0.06,0.10,10,M.white,-2.08,1.55,-3.78);
    // 水表
    box(S,0.10,0.08,0.10,M.white,-2.09,1.02,-4.35);
    box(S,0.04,0.03,0.01,std({color:0xcfe7e1,roughness:.3}),-2.03,1.02,-4.35);
    // 高窗（磨砂）
    plane(S,0.70,0.45,M.glassFrost,-1.05,1.83,z0+0.135,0,0,0);
    box(S,0.76,0.04,0.05,M.steelLight,-1.05,2.06,z0+0.15);
    box(S,0.76,0.04,0.05,M.steelLight,-1.05,1.60,z0+0.15);
    box(S,0.04,0.50,0.05,M.steelLight,-1.41,1.83,z0+0.15);
    box(S,0.04,0.50,0.05,M.steelLight,-0.69,1.83,z0+0.15);
    // 蹲便器（左侧）
    const toilet=new THREE.Group(); toilet.position.set(-1.78,0,-4.42); S.add(toilet);
    box(toilet,0.52,0.10,0.72,M.tileWhite,0,0.05,0);
    box(toilet,0.48,0.03,0.68,std({color:0xf2f0e8,roughness:.35}),0,0.105,0);
    const hole=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.085,0.05,16),std({color:0x3c3f3a,roughness:.8}));
    hole.position.set(0,0.115,-0.06); toilet.add(hole);
    box(toilet,0.10,0.02,0.18,std({color:0xe6e3d8,roughness:.5}),0.14,0.125,0.20);
    box(toilet,0.10,0.02,0.18,std({color:0xe6e3d8,roughness:.5}),-0.14,0.125,0.20);
    // 冲水阀
    box(S,0.10,0.12,0.06,M.chrome,-2.14,0.75,-4.42);
    cyl(S,0.012,0.012,0.55,6,M.steelDark,-2.09,0.55,-4.42,0,0,0.2);
    // 卫生间小洗手盆（门左）
    const bs=new THREE.Group(); bs.position.set(-1.95,0,-3.90); S.add(bs);
    box(bs,0.42,0.12,0.30,M.tileWhite,0,0.78,0);
    box(bs,0.36,0.05,0.25,std({color:0xf1eee5,roughness:.4}),0,0.72,0);
    cyl(bs,0.012,0.012,0.14,8,M.chrome,-0.10,0.90,0.0,0,0,Math.PI/2);
    box(bs,0.20,0.28,0.02,M.mirror,-0.10,1.18,-0.14);
    // 淋浴间灯
    const sl=new THREE.Mesh(new THREE.SphereGeometry(0.04,10,8),new THREE.MeshBasicMaterial({color:0xfff3d6}));
    sl.position.set(-1.10,2.22,-4.92); S.add(sl);
    const sll=new THREE.PointLight(0xffe3b8,0,3.8,2); sll.position.set(-1.10,2.10,-4.88); S.add(sll);
    W.refs.showerLight=sll; W.refs.showerBulb=sl;
    W.refs.showerValve=knob; W.refs.showerHead=head;
    W.pick(head,'shower',new THREE.Vector3(-0.60,2.10,-5.30));
    W.pick(knob,'showerValve',new THREE.Vector3(-0.13,0.95,-4.72));
    W.pick(sl,'showerLight',new THREE.Vector3(-1.10,2.20,-4.92));
    W.pick(toilet,'toilet',new THREE.Vector3(-1.78,0.4,-4.34));
    // 固定碰撞体
    W.solid(-2.32,-2.20,-5.92,-3.54);         // 左墙
    W.solid(-2.32,-0.06,-5.92,-5.80);         // 后墙
    W.solid(-0.12,0.00,-5.92,-3.54);          // 右隔墙
    W.solid(-2.04,-1.52,-4.78,-4.06);         // 蹲便器
    W.solid(-2.18,-1.72,-4.06,-3.74);         // 小洗手盆
  }

  /* ---------------- 509 门口的开放平台（只保留这一间） ---------------- */
  function buildCorridor(){
    const S=W.scene;
    // 平台地面 6.0×4.2
    const f=new THREE.Mesh(new THREE.PlaneGeometry(6.0,4.2),M.floor);
    f.rotation.x=-Math.PI/2; f.position.set(0,0.001,5.70); f.receiveShadow=true; S.add(f);
    // 509 两侧的空白外墙，隔壁宿舍已经拆掉
    wallBox(1.30,2.85,0.12,-2.35,1.425,3.66);
    wallBox(1.30,2.85,0.12, 2.35,1.425,3.66);
    // 外墙压顶
    box(S,6.0,0.06,0.18,M.cream2,0,2.87,3.66);
    // 女儿墙：左右 + 远端，围出一块开阔平台
    wallBox(0.14,1.08,4.2,-3.00,0.54,5.70);
    wallBox(0.14,1.08,4.2, 3.00,0.54,5.70);
    wallBox(6.0,1.08,0.14,0,0.54,7.80);
    box(S,0.20,0.05,4.26,M.cream2,-3.00,1.10,5.70);
    box(S,0.20,0.05,4.26,M.cream2, 3.00,1.10,5.70);
    box(S,6.06,0.05,0.20,M.cream2,0,1.10,7.80);
    // 门口壁灯（晚上开门时亮）
    const bracket=box(S,0.16,0.05,0.05,M.steelDark,0.90,2.30,3.55);
    const shade=box(S,0.16,0.10,0.14,M.cream,0.90,2.24,3.60);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),new THREE.MeshBasicMaterial({color:0x5a564c}));
    bulb.position.set(0.90,2.20,3.62); S.add(bulb);
    const pl=new THREE.PointLight(0xffd9a8,0,4.5,2); pl.position.set(0.90,2.16,3.70); S.add(pl);
    W.refs.corridorLight=pl; W.refs.corridorBulb=bulb;
    // 桶装水
    addWaterBottle(S,-2.40,4.60,0.20);
    addWaterBottle(S,-2.12,4.86,0.20);
    // 原门口斜靠的伞已移除：那根细杆在门外很突兀，也不是宿舍固定物件
    // 碰撞
    W.solid(-3.07,-2.93,3.58,7.94);
    W.solid( 2.93,3.07,3.58,7.94);
    W.solid(-3.07,3.07,7.73,7.94);
    W.solid(-3.00,-1.70,3.54,3.78);
    W.solid( 1.70,3.00,3.54,3.78);
    W.solid(-2.62,-1.92,4.38,5.08);
  }
  function addWaterBottle(S,x,z,r){
    const g=new THREE.Group(); g.position.set(x,0,z); S.add(g);
    cyl(g,r*0.85,r*0.95,0.46,14,std({color:0x95c5e2,roughness:.15,transparent:true,opacity:.72}),0,0.23,0);
    cyl(g,r*0.55,r*0.85,0.12,14,std({color:0x95c5e2,roughness:.15,transparent:true,opacity:.72}),0,0.52,0);
    cyl(g,r*0.55,r*0.55,0.02,14,std({color:0x2f78b6,roughness:.4}),0,0.585,0);
    cyl(g,r*0.2,r*0.2,0.06,10,std({color:0x2f78b6,roughness:.4}),0,0.62,0);
  }

  /* ---------------- 窗外 ---------------- */
  function buildOutside(){
    const S=W.scene;
    // 地面
    const g=new THREE.Mesh(new THREE.PlaneGeometry(120,120),M.floor && std({map:T.ground,color:0xffffff,roughness:1}));
    g.rotation.x=-Math.PI/2; g.position.y=-4.2; g.receiveShadow=true; S.add(g);
    // 对面楼
    const b=box(S,30,18,0.7,std({map:T.facade,color:0xffffff,roughness:.95}),0,4.2,-14.5);
    // 楼板线条
    for(let i=0;i<4;i++){
      box(S,30,0.18,1.0,std({color:0xd2ccbf,roughness:.9}),0,-1.5+i*4.5,-14.0);
    }
    // 阳台/晒衣
    for(let i=0;i<3;i++){
      const y=-0.6+i*4.5;
      box(S,12,0.06,0.7,std({color:0xcfcabd,roughness:.9}),-6,y,-13.95);
      for(let k=0;k<8;k++){
        const px=-11.5+k*1.5;
        if(Math.random()>0.55){
          const cm=std({color:[0x2d2d30,0xc9c5ba,0x5c6670,0x8d9297][k%4],roughness:.95,side:THREE.DoubleSide});
          const cl=new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.5,4,4),cm);
          cl.position.set(px,y-0.3,-13.8); cl.rotation.y=0.1*(k%3-1); S.add(cl);
        }
      }
    }
    // 远处的楼
    box(S,44,22,0.6,std({map:T.facadeFar,color:0xd8d3c7,roughness:.95}),-4,5,-30);
    box(S,26,16,0.6,std({map:T.facadeFar,color:0xcdc7ba,roughness:.95}),22,4,-22,0.2);
    // 棕榈
    // 棕榈：全部放到新宿舍楼立面之外，避免穿进 509 的加长房间
    addPalm(S,-18.4,-18.6,6.4);
    addPalm(S,-12.4,-19.4,5.8);
    addPalm(S, 16.3,-18.0,6.1);
    addPalm(S, 20.5,-20.5,5.2);
    // 509 门口平台外的楼与棕榈（把距离拉开，留出天空）
    box(S,18,14,0.5,std({map:T.facadeFar,color:0xd6d0c4,roughness:.95}),3,3,14.5);
    addPalm(S,-4.4,9.4,5.6);
    addPalm(S, 4.2,9.8,6.0);
    addPalm(S,-7.2,11.0,5.0);
  }
  W.buildOutside=buildOutside;
  function addPalm(S,x,z,height){
    const g=new THREE.Group(); g.position.set(x,-4.2,z); S.add(g);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.24,height,8),std({color:0x6e5a44,roughness:.95}));
    trunk.position.y=height/2; trunk.rotation.z=0.05; g.add(trunk);
    const crown=new THREE.Group(); crown.position.set(0.12*height/4,height,0); g.add(crown);
    const lm=new THREE.MeshStandardMaterial({map:T.palmLeaf,transparent:true,alphaTest:0.35,side:THREE.DoubleSide,roughness:.9});
    for(let i=0;i<9;i++){
      const leaf=new THREE.Mesh(new THREE.PlaneGeometry(0.55,1.9,1,6),lm);
      leaf.position.y=0.3; leaf.rotation.z=Math.PI/2; leaf.rotation.y=(i/9)*Math.PI*2;
      leaf.rotateX(-0.35);
      crown.add(leaf);
    }
    // 下垂一点
    crown.scale.set(1.3,1.1,1.3);
  }

  /* ---------------- 室内灯 ---------------- */
  function buildLights(){
    const S=W.scene;
    // 日光
    const sun=new THREE.DirectionalLight(0xfff1d8,2.4);
    sun.position.set(-6,10,-8); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-6; sun.shadow.camera.right=6;
    sun.shadow.camera.top=7; sun.shadow.camera.bottom=-7;
    sun.shadow.camera.near=0.5; sun.shadow.camera.far=40;
    sun.shadow.bias=-0.0008; sun.shadow.normalBias=0.035;
    S.add(sun); S.add(sun.target);
    W.sun=sun;
    W.sunTarget=sun.target;

    const hemi=new THREE.HemisphereLight(0xd6e3ef,0xc9beae,0.50);
    S.add(hemi); W.hemi=hemi;
    const amb=new THREE.AmbientLight(0xffe9d2,0.24); S.add(amb); W.amb=amb;
    // 天花板/墙面的暖色反弹，避免顶棚发黑
    const bounce=new THREE.PointLight(0xffe3c2,0.20,9,2);
    bounce.position.set(0,2.28,0.35); S.add(bounce); W.bounce=bounce;
    // 天花板方向的柔光（模拟墙面/地面反弹），避免顶棚发暗发褐
    W.ceilingBounce=[];
    [[-0.75,2.38,-1.85],[0.75,2.38,-1.85],[-0.75,2.38,1.85],[0.75,2.38,1.85]].forEach(p=>{
      const l=new THREE.PointLight(0xffe8cc,0.0,5.5,1.0);
      l.position.set(p[0],p[1],p[2]); S.add(l); W.ceilingBounce.push(l);
    });

    // 教室灯管
    const tubeG=new THREE.Group(); tubeG.position.set(0,2.79,1.65); S.add(tubeG);
    box(tubeG,1.28,0.055,0.10,std({color:0xd8d8d2,roughness:.5,emissive:0x000000}),0,0,0);
    const tube=new THREE.Mesh(new THREE.BoxGeometry(1.18,0.022,0.055),new THREE.MeshBasicMaterial({color:0x707269}));
    tube.position.set(0,-0.035,0); tubeG.add(tube);
    const tl=new THREE.PointLight(0xeaf2ff,0,14,1.2); tl.position.set(0,2.45,1.65); S.add(tl);
    W.refs.ceilingLight=tl; W.refs.ceilingTube=tube; W.refs.ceilingFixture=tubeG;
    W.pick(tubeG,'ceilingLight',new THREE.Vector3(0,2.6,1.65));

    // 台灯两盏
    W.refs.deskLights=[]; W.refs.deskLampHeads=[];
    [[-1.50,2.28,-1.05],[1.50,2.28,-1.05],[-1.50,0.44,-1.05],[1.50,0.44,-1.05]].forEach((p,i)=>{
      const g=new THREE.Group(); g.position.set(p[0],0.76,p[1]); S.add(g);
      // 夹式台灯
      box(g,0.08,0.05,0.08,M.white,0,0.01,0);
      const arm=new THREE.Group(); g.add(arm);
      const a1=box(arm,0.025,0.30,0.025,M.white,0.0,0.16,0.07); a1.rotation.x=-0.35;
      const a2=box(arm,0.025,0.28,0.025,M.white,0.0,0.39,-0.02); a2.rotation.x=0.75;
      const head=new THREE.Group(); head.position.set(0,0.53,-0.14); arm.add(head);
      const shade=box(head,0.16,0.05,0.10,M.white,0,0,0); shade.rotation.x=0.35;
      const lamp=new THREE.PointLight(0xffd6a0,0,1.8,2); lamp.position.set(0,-0.08,-0.03); head.add(lamp);
      W.refs.deskLights.push(lamp); W.refs.deskLampHeads.push(head);
      W.pick(head,'deskLamp'+i,new THREE.Vector3(p[0],1.25,p[1]));
    });

    // 床头夹灯
    const bl=new THREE.Group(); bl.position.set(-0.88,1.38,-1.55); S.add(bl);
    box(bl,0.06,0.11,0.09,M.steelDark,0,0,0);
    const blh=box(bl,0.16,0.05,0.10,M.white,0.02,-0.09,0.0); blh.rotation.z=0.25;
    const bll=new THREE.PointLight(0xffc98e,0,2.2,2); bll.position.set(0.02,-0.15,0.03); bl.add(bll);
    W.refs.bedLamp=bll; W.refs.bedLampHead=blh;
    W.pick(bl,'bedLamp',new THREE.Vector3(-0.82,1.3,-1.55));

    // 阳台灯、淋浴灯已建；床头手机光
    const phoneLight=new THREE.PointLight(0xbcd6ff,0,2.2,2); phoneLight.position.set(0,0,0); S.add(phoneLight);
    W.refs.phoneLight=phoneLight;

    // 窗口的冷光补光（让白天屋里不是死黑）
    const fill1=new THREE.PointLight(0xcfdce8,0.55,6.5,2); fill1.position.set(0,1.7,-3.0); S.add(fill1);
    const fill2=new THREE.PointLight(0xd8e2ea,0.35,5,2); fill2.position.set(0,1.5,3.2); S.add(fill2);
    W.refs.fill1=fill1; W.refs.fill2=fill2;

    // 阳台/淋浴的顶灯由开关控制
    W.refs.showerBulb.material.color.setHex(0x4a4842);
    W.refs.balconyBulb.material.color.setHex(0x4a4842);
  }

  /* ---------------- 灰尘 ---------------- */
  function buildDust(){
    const N=420, pos=new Float32Array(N*3), spd=new Float32Array(N);
    for(let i=0;i<N;i++){
      pos[i*3]=(Math.random()-0.5)*3.2;
      pos[i*3+1]=0.2+Math.random()*2.5;
      pos[i*3+2]=(Math.random()-0.5)*6.8;
      spd[i]=0.05+Math.random()*0.15;
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const c=document.createElement('canvas'); c.width=32;c.height=32;
    const x=c.getContext('2d'); const grd=x.createRadialGradient(16,16,0,16,16,16);
    grd.addColorStop(0,'rgba(255,255,255,.8)'); grd.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=grd; x.fillRect(0,0,32,32);
    const t=new THREE.CanvasTexture(c);
    const m=new THREE.PointsMaterial({map:t,size:0.018,transparent:true,opacity:0.35,depthWrite:false,color:0xfff6e4});
    const p=new THREE.Points(g,m); W.scene.add(p);
    W.dust={points:p,spd:spd,base:pos.slice(0)};
  }

  /* ---------------- 时间 / 天气 ---------------- */
  W.setTime = function(hours, rain){
    const t=Math.min(1,Math.max(0,(hours-7.0)/11.2));
    const el=Math.sin(Math.PI*t)*0.95 + 0.03;
    const az=(130-80*t)*Math.PI/180;
    const dir=new THREE.Vector3(Math.sin(az)*Math.cos(el), Math.sin(el), -Math.cos(az)*Math.cos(el)).normalize();
    // 夜间：太阳落下，换成月光
    const day=hours>6.2 && hours<18.6;
    const dawn=Math.max(0,Math.min(1,(hours-6.0)/1.5));
    const dusk=Math.max(0,Math.min(1,(18.7-hours)/1.6));
    const lightFactor=Math.max(0,Math.min(dawn,dusk));
    const sunDir=dir;
    W.skyUniforms.uSunDir.value.copy(sunDir);
    // 颜色
    const dayTop=new THREE.Color(0x4f7fb5), duskTop=new THREE.Color(0x6d5f7d), nightTop=new THREE.Color(0x070d18);
    const dayHor=new THREE.Color(0xd9d6c7), duskHor=new THREE.Color(0xe2a074), nightHor=new THREE.Color(0x1a2130);
    const top=new THREE.Color(), hor=new THREE.Color();
    if(hours>=7 && hours<=17.6){
      const k=Math.min(1,Math.abs(hours-12.3)/5.3);
      top.copy(dayTop).lerp(duskTop,k*0.85);
      hor.copy(dayHor).lerp(duskHor,k*0.9);
    } else {
      top.copy(nightTop); hor.copy(nightHor);
      if(hours>17.6 && hours<20) { hor.lerp(duskHor,Math.max(0,(20-hours)/2.4)); top.lerp(duskTop,Math.max(0,(20-hours)/2.4)); }
      if(hours>5 && hours<7.6) { hor.lerp(duskHor,Math.max(0,(hours-5)/2.6)); top.lerp(duskTop,Math.max(0,(hours-5)/2.6)); }
    }
    if(rain){
      top.lerp(new THREE.Color(0x5a6166),0.55);
      hor.lerp(new THREE.Color(0x8f928e),0.5);
    }
    W.skyUniforms.uTop.value.copy(top);
    W.skyUniforms.uHorizon.value.copy(hor);
    W.skyUniforms.uSun.value.setHex(rain?0xbfc6cc:(hours<8||hours>17?0xffb277:0xfff1d4));
    W.skyUniforms.uNight.value=day?0:1;
    W.skyUniforms.uHaze.value=rain?1.2:0.55;

    // 太阳光
    const sun=W.sun;
    const suiteSun=!!(sun.userData&&sun.userData.suite);
    const I=lightFactor*(rain?0.45:1)*1.9;
    if(suiteSun){
      // 套间版：室内光源固定，避免午后斜阳在门厅切出硬阴影/闪烁
      sun.position.set(-8,13,-14); sun.target.position.set(0,0,0);
      sun.intensity=day?Math.min(0.95,I*0.5):0.08;
      sun.color.setHex(hours<8.2||hours>17.2?0xffb277:0xfff4e0);
      sun.castShadow=false;
    } else {
      sun.position.copy(dir).multiplyScalar(16);
      sun.target.position.set(0,0,0);
      sun.intensity=I;
      sun.color.setHex(hours<8.2||hours>17.2?0xffae74:0xfff4e0);
      sun.castShadow=I>0.05;
      // 夜里月光
      if(!day){
        sun.position.set(12,14,-18); sun.intensity=0.12; sun.color.setHex(0x9fb6d8); sun.castShadow=false;
      }
    }
    W.hemi.intensity=day?0.50:0.08;
    W.hemi.color.setHex(rain?0xa6b0b5:(day?0xd6e3ef:0x30405a));
    W.hemi.groundColor.setHex(rain?0x8c8880:(day?0xc9beae:0x2c2a28));
    W.amb.intensity=day?0.24:0.035;
    W.amb.color.setHex(rain?0xb0b4b6:0xffe9d2);
    if(W.bounce) W.bounce.intensity=day?0.20:0.02;
    if(W.ceilingBounce) W.ceilingBounce.forEach(l=>{ l.intensity=day?0.20:0.01; });
    W.refs.fill1.intensity=day?0.90:0.05;
    W.refs.fill2.intensity=day?0.55:0.03;

    W.stars.material.opacity=day?0:(rain?0:Math.min(0.9,(hours>19||hours<5.4)?0.85:0.2));
    W.moon.visible=!day;
    W.moon.position.set(-24,26,-60);
    W.weatherRain=!!rain;
    if(W.scene.fog){
      W.scene.fog.color.copy(hor).lerp(new THREE.Color(0x8a8478),0.25);
      W.scene.fog.density=rain?0.008:(day?0.0045:0.006);
    }
    if(W.scene.background) W.scene.background=null;
  };

  W.animate = function(dt,time){
    // 灰尘
    const d=W.dust; if(d){
      const p=d.points.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        let y=p.getY(i)+d.spd[i]*dt*0.05;
        if(y>2.75) y=0.15;
        p.setY(i,y);
        p.setX(i,p.getX(i)+Math.sin(time*0.2+i)*dt*0.004);
      }
      p.needsUpdate=true;
      d.points.material.opacity=0.22+Math.sin(time*0.4)*0.05;
    }
  };

})();




