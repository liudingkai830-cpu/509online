/* 509 —— 程序化贴图。所有材质细节都在浏览器里画出来，不依赖外部图片。 */
(function(){
  const TX = {};

  function cv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
  function rnd(seed){ let s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
  function mk(canvas, rx, ry, srgb){
    const t=new THREE.CanvasTexture(canvas);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(rx||1, ry||1);
    t.anisotropy=8;
    if(srgb!==false) t.colorSpace=THREE.SRGBColorSpace;
    t.needsUpdate=true;
    return t;
  }
  function grain(ctx,w,h,amt,alpha,r){
    r = r || Math.random;
    const img=ctx.getImageData(0,0,w,h), d=img.data;
    for(let i=0;i<d.length;i+=4){
      const n=(r()-0.5)*amt;
      d[i]=Math.max(0,Math.min(255,d[i]+n));
      d[i+1]=Math.max(0,Math.min(255,d[i+1]+n));
      d[i+2]=Math.max(0,Math.min(255,d[i+2]+n));
      if(alpha!==undefined) d[i+3]=alpha;
    }
    ctx.putImageData(img,0,0);
  }
  function soft(ctx,x,y,r,c0,c1){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c0); g.addColorStop(1,c1);
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
  }

  /* ---------- 地砖：米黄 300x300，旧、有磨损 ---------- */
  TX.floor = (function(){
    const S=1024, c=cv(S,S), x=c.getContext('2d'), r=rnd(7);
    x.fillStyle='#b5a88f'; x.fillRect(0,0,S,S);
    const n=4, ts=S/n;
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){
      const px=i*ts, py=j*ts;
      const base=200+Math.floor(r()*18);
      x.fillStyle=`rgb(${base+12},${base+2},${base-20})`;
      x.fillRect(px+3,py+3,ts-6,ts-6);
      // 瓷面细微斑点和云纹
      for(let k=0;k<260;k++){
        const bx=px+4+r()*(ts-8), by=py+4+r()*(ts-8);
        const a=0.025+r()*0.05;
        x.fillStyle=r()>0.55?`rgba(120,108,88,${a})`:`rgba(255,250,235,${a*1.6})`;
        x.fillRect(bx,by,1+r()*2.5,1+r()*2);
      }
      // 边缘一点点脏
      const g=x.createLinearGradient(px,py,px,py+ts);
      g.addColorStop(0,'rgba(90,80,64,.055)'); g.addColorStop(.25,'rgba(90,80,64,0)');
      g.addColorStop(.8,'rgba(90,80,64,0)'); g.addColorStop(1,'rgba(90,80,64,.07)');
      x.fillStyle=g; x.fillRect(px+3,py+3,ts-6,ts-6);
    }
    // 几道拖痕与旧污
    for(let k=0;k<9;k++){
      x.strokeStyle=`rgba(96,86,70,${0.025+r()*0.04})`;
      x.lineWidth=1+r()*7; x.beginPath();
      const sx=r()*S, sy=r()*S;
      x.moveTo(sx,sy); x.bezierCurveTo(sx+r()*90,sy+r()*40,sx+r()*160,sy+r()*30,sx+r()*240,sy+r()*70); x.stroke();
    }
    for(let k=0;k<6;k++) soft(x,r()*S,r()*S,60+r()*120,'rgba(88,78,62,.07)','rgba(88,78,62,0)');
    grain(x,S,S,10);
    return mk(c,3.4/1.2,7.2/1.2);
  })();

  /* ---------- 阳台鹅卵石地砖 ---------- */
  TX.pebble = (function(){
    const S=1024,c=cv(S,S),x=c.getContext('2d'),r=rnd(31);
    x.fillStyle='#b9b6ac'; x.fillRect(0,0,S,S);
    for(let k=0;k<900;k++){
      const px=r()*S, py=r()*S, rx=10+r()*20, ry=8+r()*15, rot=r()*3.14;
      const v=185+Math.floor(r()*45);
      x.save(); x.translate(px,py); x.rotate(rot);
      const g=x.createLinearGradient(-rx,-ry,rx,ry);
      g.addColorStop(0,`rgb(${v+18},${v+14},${v+2})`);
      g.addColorStop(.6,`rgb(${v-6},${v-8},${v-18})`);
      g.addColorStop(1,`rgb(${v-28},${v-30},${v-34})`);
      x.fillStyle=g; x.beginPath(); x.ellipse(0,0,rx,ry,0,0,7); x.fill();
      x.strokeStyle='rgba(90,88,80,.30)'; x.lineWidth=1.5; x.stroke();
      x.restore();
    }
    // 砖缝
    x.strokeStyle='rgba(120,116,106,.55)'; x.lineWidth=3;
    for(let i=0;i<=4;i++){ const p=i*S/4; x.beginPath(); x.moveTo(p,0); x.lineTo(p,S); x.stroke(); x.beginPath(); x.moveTo(0,p); x.lineTo(S,p); x.stroke(); }
    for(let k=0;k<10;k++) soft(x,r()*S,r()*S,50+r()*100,'rgba(60,58,52,.10)','rgba(60,58,52,0)');
    grain(x,S,S,8);
    return mk(c,2.2,2.0);
  })();

  /* ---------- 墙面：旧白墙，细颗粒 ---------- */
  TX.wall = (function(){
    const S=1024,c=cv(S,S),x=c.getContext('2d'),r=rnd(101);
    x.fillStyle='#e8e5dc'; x.fillRect(0,0,S,S);
    for(let k=0;k<240;k++){
      soft(x,r()*S,r()*S,20+r()*150,`rgba(${190+r()*40|0},${188+r()*38|0},${176+r()*38|0},.07)`,'rgba(255,255,255,0)');
    }
    for(let k=0;k<16;k++){
      x.strokeStyle=`rgba(150,146,134,${0.025+r()*0.035})`; x.lineWidth=0.8+r()*2;
      x.beginPath(); const sx=r()*S,sy=r()*S; x.moveTo(sx,sy);
      x.bezierCurveTo(sx+r()*60,sy+r()*30,sx+r()*100,sy-r()*20,sx+r()*160,sy+r()*40); x.stroke();
    }
    grain(x,S,S,7);
    return mk(c,2,1.2);
  })();

  TX.ceiling = (function(){
    const S=1024,c=cv(S,S),x=c.getContext('2d'),r=rnd(55);
    x.fillStyle='#e3e1da'; x.fillRect(0,0,S,S);
    for(let k=0;k<40;k++) soft(x,r()*S,r()*S,60+r()*200,`rgba(${170+r()*40|0},${168+r()*40|0},${160+r()*38|0},.06)`,'rgba(255,255,255,0)');
    for(let k=0;k<5;k++) soft(x,r()*S,r()*S,80+r()*160,'rgba(120,110,92,.08)','rgba(120,110,92,0)');
    grain(x,S,S,9);
    return mk(c,2,4);
  })();

  /* ---------- 淋浴间小白砖 ---------- */
  TX.tileWhite = (function(){
    const S=1024,c=cv(S,S),x=c.getContext('2d'),r=rnd(77);
    x.fillStyle='#a9a79e'; x.fillRect(0,0,S,S);
    const n=5, ts=S/n;
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){
      const px=i*ts,py=j*ts, v=228+Math.floor(r()*18);
      x.fillStyle=`rgb(${v},${v-1},${v-6})`;
      x.fillRect(px+2,py+2,ts-4,ts-4);
      for(let k=0;k<40;k++){ x.fillStyle=`rgba(150,145,132,${r()*0.05})`; x.fillRect(px+4+r()*(ts-8),py+4+r()*(ts-8),1+r()*3,1+r()*2); }
      x.strokeStyle='rgba(160,155,142,.20)'; x.lineWidth=1; x.strokeRect(px+3.5,py+3.5,ts-7,ts-7);
    }
    for(let k=0;k<7;k++) soft(x,r()*S,r()*S,40+r()*80,'rgba(90,86,74,.10)','rgba(90,86,74,0)');
    grain(x,S,S,6);
    return mk(c,2.2,2.6);
  })();

  /* ---------- 木纹 ---------- */
  function wood(seed, base, dark, light){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(seed);
    x.fillStyle=base; x.fillRect(0,0,S,S);
    for(let k=0;k<70;k++){
      const y=r()*S;
      x.strokeStyle=`rgba(${dark[0]},${dark[1]},${dark[2]},${0.03+r()*0.09})`;
      x.lineWidth=0.6+r()*2.4; x.beginPath(); x.moveTo(0,y);
      x.bezierCurveTo(S*0.3,y+r()*8-4,S*0.55,y+r()*10-5,S,y+r()*6-3); x.stroke();
    }
    for(let k=0;k<18;k++){
      const y=r()*S;
      x.strokeStyle=`rgba(${light[0]},${light[1]},${light[2]},${0.05+r()*0.08})`;
      x.lineWidth=1+r()*4; x.beginPath(); x.moveTo(0,y);
      x.bezierCurveTo(S*0.4,y+r()*10-5,S*0.7,y+r()*12-6,S,y+r()*8-4); x.stroke();
    }
    grain(x,S,S,8);
    return mk(c,1,1);
  }
  TX.woodLight = wood(12,'#c9aa80',[90,62,38],[235,215,182]);
  TX.woodMid   = wood(13,'#a9855c',[70,48,30],[220,198,166]);
  TX.woodDark  = wood(14,'#6a3826',[35,16,10],[150,90,64]);

  /* ---------- 金属、塑料 ---------- */
  TX.metal = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d'),r=rnd(21);
    x.fillStyle='#b9bab6'; x.fillRect(0,0,S,S);
    for(let k=0;k<900;k++){ x.fillStyle=`rgba(${r()>.5?255:40},${r()>.5?255:40},${r()>.5?255:40},${r()*0.045})`; x.fillRect(r()*S,r()*S,1,1+r()*8); }
    grain(x,S,S,5);
    return mk(c,1,1);
  })();
  TX.plastic = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d'),r=rnd(22);
    x.fillStyle='#d9d9d3'; x.fillRect(0,0,S,S);
    for(let k=0;k<600;k++){ x.fillStyle=`rgba(120,120,114,${r()*0.03})`; x.fillRect(r()*S,r()*S,1+r()*3,1+r()*3); }
    grain(x,S,S,4);
    return mk(c,1,1);
  })();

  /* ---------- 布：灰色隐私帘 ---------- */
  TX.fabricGrey = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(41);
    x.fillStyle='#9b9d9c'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=2){ x.fillStyle=`rgba(255,255,255,${0.02+r()*0.025})`; x.fillRect(0,i,S,1); }
    for(let i=0;i<S;i+=3){ x.fillStyle=`rgba(60,62,62,${0.02+r()*0.03})`; x.fillRect(i,0,1,S); }
    for(let k=0;k<10;k++) soft(x,r()*S,r()*S,40+r()*90,'rgba(255,255,255,.05)','rgba(255,255,255,0)');
    // 竖向褶皱：宽一点的明暗带
    for(let k=0;k<5;k++){
      const px=k*S/5+S/10;
      const gg=x.createLinearGradient(px-34,0,px+34,0);
      gg.addColorStop(0,'rgba(255,255,255,0)'); gg.addColorStop(.42,'rgba(52,54,54,.10)');
      gg.addColorStop(.62,'rgba(235,235,235,.05)'); gg.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=gg; x.fillRect(px-34,0,68,S);
    }
    grain(x,S,S,6);
    return mk(c,2,3);
  })();

  /* ---------- 布：藏青星星帘 ---------- */
  TX.fabricStar = (function(){
    const S=512,H=1024,c=cv(S,H),x=c.getContext('2d'),r=rnd(43);
    const g=x.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#2a3854'); g.addColorStop(.55,'#202c47'); g.addColorStop(1,'#172038');
    x.fillStyle=g; x.fillRect(0,0,S,H);
    for(let i=0;i<S;i+=2){ x.fillStyle=`rgba(255,255,255,${0.012+r()*0.02})`; x.fillRect(0,i,S,1); }
    function star(cx,cy,rr,col){
      x.save(); x.translate(cx,cy); x.fillStyle=col; x.beginPath();
      for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rad=i%2?rr*0.42:rr; x.lineTo(Math.cos(a)*rad,Math.sin(a)*rad); }
      x.closePath(); x.fill(); x.restore();
    }
    for(let k=0;k<46;k++){
      star(r()*S,r()*H,2+r()*7,`rgba(232,206,120,${0.46+r()*0.34})`);
    }
    // 竖向的细亮线，像床帘的织线
    for(let k=0;k<26;k++){
      x.strokeStyle=`rgba(210,220,235,${0.02+r()*0.03})`; x.lineWidth=.6;
      const px=r()*S; x.beginPath(); x.moveTo(px,0); x.lineTo(px+r()*8-4,H); x.stroke();
    }
    // 宽褶皱阴影
    for(let k=0;k<5;k++){
      const px=k*S/5+S/10;
      const gg=x.createLinearGradient(px-38,0,px+38,0);
      gg.addColorStop(0,'rgba(2,5,12,0)'); gg.addColorStop(.45,'rgba(2,5,12,.32)');
      gg.addColorStop(.65,'rgba(60,80,110,.07)'); gg.addColorStop(1,'rgba(2,5,12,0)');
      x.fillStyle=gg; x.fillRect(px-38,0,76,H);
    }
    grain(x,S,H,4);
    return mk(c,1,1);
  })();

  /* ---------- 蚊帐网纱 ---------- */
  TX.mesh = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    x.strokeStyle='rgba(255,255,255,.55)'; x.lineWidth=1;
    for(let i=0;i<S;i+=7){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,S); x.stroke(); x.beginPath(); x.moveTo(0,i); x.lineTo(S,i); x.stroke(); }
    const t=mk(c,3,3); t.premultiplyAlpha=false; return t;
  })();

  /* ---------- 被子：灰色格纹 ---------- */
  TX.plaid = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(51);
    x.fillStyle='#a7a9a8'; x.fillRect(0,0,S,S);
    x.fillStyle='rgba(255,255,255,.16)'; for(let i=0;i<S;i+=128) x.fillRect(i,0,44,S);
    x.fillStyle='rgba(90,94,96,.12)'; for(let i=64;i<S;i+=128) x.fillRect(i,0,8,S);
    x.fillStyle='rgba(255,255,255,.11)'; for(let i=0;i<S;i+=128) x.fillRect(0,i,S,40);
    x.fillStyle='rgba(80,84,86,.09)'; for(let i=70;i<S;i+=128) x.fillRect(0,i,S,6);
    for(let i=0;i<S;i+=3){ x.fillStyle=`rgba(255,255,255,${0.015+r()*0.02})`; x.fillRect(0,i,S,1); }
    grain(x,S,S,5);
    return mk(c,2,2);
  })();

  TX.mattress = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(52);
    x.fillStyle='#e5e2d8'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=64){
      x.strokeStyle='rgba(160,156,144,.18)'; x.lineWidth=2; x.beginPath(); x.moveTo(i,0); x.lineTo(i,S); x.stroke();
      x.beginPath(); x.moveTo(0,i); x.lineTo(S,i); x.stroke();
    }
    for(let k=0;k<300;k++){ x.fillStyle=`rgba(150,146,132,${r()*0.04})`; x.fillRect(r()*S,r()*S,1+r()*2,1+r()*2); }
    grain(x,S,S,5);
    return mk(c,1,1);
  })();

  /* ---------- 毛巾：条纹 ---------- */
  TX.towelGreen = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d');
    x.fillStyle='#e7e6da'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=42){ x.fillStyle='rgba(130,160,130,.55)'; x.fillRect(0,i,S,13); }
    for(let i=0;i<S;i+=3){ x.fillStyle='rgba(120,120,110,.05)'; x.fillRect(0,i,S,1); }
    return mk(c,1,2);
  })();
  TX.towelGrey = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d');
    x.fillStyle='#8f9294'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=30){ x.fillStyle='rgba(225,225,220,.35)'; x.fillRect(0,i,S,6); }
    for(let i=0;i<S;i+=3){ x.fillStyle='rgba(60,60,60,.06)'; x.fillRect(0,i,S,1); }
    return mk(c,1,2);
  })();

  /* ---------- 毯子：蓝白------------ */
  TX.blanketBlue = (function(){
    const S=256,c=cv(S,S),x=c.getContext('2d');
    x.fillStyle='#7d94a8'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=24){ x.fillStyle='rgba(230,235,238,.30)'; x.fillRect(0,i,S,8); }
    for(let i=0;i<S;i+=3){ x.fillStyle='rgba(40,55,70,.05)'; x.fillRect(0,i,S,1); }
    return mk(c,1,2);
  })();

  /* ---------- 门板：暗红漆，旧 ---------- */
  TX.doorRed = (function(){
    const S=512,H=1024,c=cv(S,H),x=c.getContext('2d'),r=rnd(61);
    const g=x.createLinearGradient(0,0,S,H);
    g.addColorStop(0,'#7b2c25'); g.addColorStop(.4,'#6c241f'); g.addColorStop(1,'#5a1c18');
    x.fillStyle=g; x.fillRect(0,0,S,H);
    for(let k=0;k<180;k++){
      x.strokeStyle=`rgba(${r()>.5?200:30},${r()>.5?120:18},${r()>.5?100:14},${0.02+r()*0.04})`;
      x.lineWidth=0.5+r()*1.2; x.beginPath(); const sx=r()*S,sy=r()*H; x.moveTo(sx,sy); x.lineTo(sx+r()*30-15,sy+r()*120); x.stroke();
    }
    for(let k=0;k<14;k++) soft(x,r()*S,r()*H,30+r()*90,'rgba(255,220,200,.05)','rgba(255,220,200,0)');
    grain(x,S,H,7);
    return mk(c,1,1);
  })();

  /* ---------- 纸张 / 作业 ---------- */
  TX.paperHomework = (function(){
    const W=760,H=1040,c=cv(W,H),x=c.getContext('2d'),r=rnd(71);
    x.fillStyle='#f2efe6'; x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(80,110,170,.20)'; x.lineWidth=1;
    for(let y=150;y<H-40;y+=42){ x.beginPath(); x.moveTo(56,y); x.lineTo(W-46,y); x.stroke(); }
    x.fillStyle='rgba(40,40,45,.82)';
    x.font='700 30px "Kaiti SC","STKaiti","KaiTi",serif';
    x.fillText('第三章  多维随机变量及其分布', 74, 92);
    x.font='600 21px "Kaiti SC","STKaiti","KaiTi",serif';
    x.fillStyle='rgba(40,40,45,.7)';
    x.fillText('习题 3.2', 74, 128);
    x.font='24px "Kaiti SC","STKaiti","KaiTi",serif';
    const lines=[
      '设二维随机变量 (X,Y) 的联合分布函数为',
      'F(x,y) = (1 - e^{-2x})(1 - e^{-3y}),  x,y > 0.',
      '求 (1) 边缘分布函数； (2) P(X≤1, Y≤2).',
      '',
      '解： 由题设',
      '  F_X(x) = lim  F(x,y) = 1 - e^{-2x},  x > 0',
      '  F_Y(y) = 1 - e^{-3y},  y > 0',
      '  P(X≤1,Y≤2) = F(1,2)',
      '            = (1 - e^{-2})(1 - e^{-6})',
      '            ≈ 0.8600'
    ];
    let y=176;
    for(const s of lines){ x.fillStyle='rgba(38,42,52,.84)'; x.fillText(s, 78, y); y+=44; }
    // 划掉的一行、重写
    x.strokeStyle='rgba(40,42,48,.35)'; x.lineWidth=1.6;
    x.beginPath(); x.moveTo(76,536); x.lineTo(620,528); x.stroke();
    x.fillStyle='rgba(40,42,52,.62)';
    x.fillText('（这里写错了，重来）', 200, 566);
    // 铅笔在页边画的圈和问号
    x.strokeStyle='rgba(80,80,80,.35)'; x.lineWidth=2;
    x.beginPath(); x.arc(664,700,34,0.3,6.0); x.stroke();
    x.font='34px "Kaiti SC",serif'; x.fillText('?',650,714);
    // 咖啡杯印
    x.strokeStyle='rgba(150,110,60,.16)'; x.lineWidth=9;
    x.beginPath(); x.arc(642,320,54,0,7); x.stroke();
    x.fillStyle='rgba(160,120,70,.05)'; x.beginPath(); x.arc(642,320,54,0,7); x.fill();
    // 纸角折痕
    x.fillStyle='rgba(200,195,180,.55)'; x.beginPath(); x.moveTo(W-70,H); x.lineTo(W,H-70); x.lineTo(W,H); x.closePath(); x.fill();
    grain(x,W,H,5);
    return mk(c,1,1);
  })();

  TX.paperNote = (function(){
    const W=512,H=640,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#f4f1e8'; x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(85,115,175,.22)'; x.lineWidth=1;
    for(let y=60;y<H;y+=36){ x.beginPath(); x.moveTo(30,y); x.lineTo(W-24,y); x.stroke(); }
    x.fillStyle='rgba(40,45,55,.8)'; x.font='26px "Kaiti SC",serif';
    x.fillText('明天：',52,92); x.fillText('1. 交概率论作业',52,140); x.fillText('2. 买洗衣液',52,188);
    x.fillText('3. 给妈打电话',52,236);
    x.strokeStyle='rgba(50,55,65,.55)'; x.lineWidth=2; x.beginPath(); x.moveTo(46,256); x.lineTo(300,252); x.stroke();
    return mk(c,1,1);
  })();

  TX.bookCover = (function(){
    const W=512,H=720,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#e9e6dc'; x.fillRect(0,0,W,H);
    x.fillStyle='#2f5e8c'; x.fillRect(0,0,W,150);
    x.fillStyle='#f0ede4'; x.font='700 44px "Songti SC",serif';
    x.fillText('概率论与',44,70); x.fillText('数理统计',44,122);
    x.fillStyle='#4a4a46'; x.font='22px "Songti SC",serif'; x.fillText('第四版',44,196);
    x.strokeStyle='rgba(70,70,66,.2)'; x.lineWidth=1;
    for(let i=0;i<5;i++){ x.beginPath(); x.moveTo(44,250+i*34); x.lineTo(W-44,250+i*34); x.stroke(); }
    x.fillStyle='#2f5e8c'; x.beginPath(); x.arc(W-96,600,44,0,7); x.fill();
    x.fillStyle='#e9e6dc'; x.font='26px serif'; x.fillText('P',W-112,612);
    return mk(c,1,1);
  })();

  TX.codeScreen = (function(){
    const W=1024,H=640,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#12151b'; x.fillRect(0,0,W,H);
    x.fillStyle='#1b1f27'; x.fillRect(0,0,W,36);
    x.fillStyle='#8a93a3'; x.font='15px Consolas,monospace'; x.fillText('main.c  —  未保存', 16, 24);
    const cols=['#7aa2f7','#c0caf5','#9ece6a','#e0af68','#bb9af7','#7dcfff','#f7768e'];
    const code=[
      ['#include <stdio.h>','#7dcfff'],
      ['#include <string.h>','#7dcfff'],
      ['',''],
      ['typedef struct { int id; char name[32]; float score; } Stu;','#c0caf5'],
      ['',''],
      ['int main(void) {','#9ece6a'],
      ['    Stu a[5] = {','#c0caf5'],
      ['        {1, "陈默", 87.5},','#e0af68'],
      ['        {2, "李想", 91.0},','#e0af68'],
      ['        {3, "王浩", 78.5},','#e0af68'],
      ['    };','#c0caf5'],
      ['    float sum = 0;','#c0caf5'],
      ['    for (int i = 0; i < 3; i++)','#bb9af7'],
      ['        sum += a[i].score;','#c0caf5'],
      ['    printf("avg = %.2f\\n", sum / 3);','#9ece6a'],
      ['    return 0;','#9ece6a'],
      ['}','#9ece6a'],
    ];
    let y=72;
    code.forEach((ln,i)=>{
      x.fillStyle='#3a4150'; x.font='15px Consolas,monospace';
      x.fillText(String(i+1).padStart(2,' '), 14, y);
      x.fillStyle=ln[1]||'#c0caf5'; x.fillText(ln[0], 58, y);
      y+=31;
    });
    // 光标
    x.fillStyle='#c0caf5'; x.fillRect(58+8*8.4, y-31-16, 2, 20);
    x.fillStyle='#1b1f27'; x.fillRect(0,H-26,W,26);
    x.fillStyle='#5b6474'; x.font='13px Consolas,monospace'; x.fillText('Ln 14, Col 9    UTF-8    C', 16, H-8);
    return mk(c,1,1);
  })();

  TX.monitorScreen = (function(){
    const W=1024,H=640,c=cv(W,H),x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0f1520'); g.addColorStop(1,'#080b11');
    x.fillStyle=g; x.fillRect(0,0,W,H);
    x.fillStyle='#dbe4f3'; x.font='600 34px "Songti SC",serif'; x.fillText('第五章  假设检验',80,96);
    x.fillStyle='#8fa3c0'; x.font='21px "Songti SC",serif';
    const t=['原假设 H0：μ = μ0','备择假设 H1：μ ≠ μ0','检验统计量  Z = (X̄ - μ0) / (σ/√n)','拒绝域  |Z| > z(α/2)'];
    t.forEach((s,i)=>x.fillText(s,84,160+i*44));
    x.strokeStyle='rgba(120,160,220,.35)'; x.lineWidth=2;
    x.beginPath(); x.moveTo(720,150); x.lineTo(720,470); x.stroke();
    x.beginPath(); x.moveTo(620,470); x.lineTo(960,470); x.stroke();
    x.beginPath();
    for(let i=0;i<=240;i++){ const px=620+i, py=470-Math.exp(-Math.pow((i-120)/55,2))*220; i?x.lineTo(px,py):x.moveTo(px,py); }
    x.strokeStyle='#6f9bd8'; x.lineWidth=3; x.stroke();
    return mk(c,1,1);
  })();

  TX.phoneScreen = (function(){
    const W=512,H=1024,c=cv(W,H),x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#14202e'); g.addColorStop(.55,'#1c2a3a'); g.addColorStop(1,'#0c1118');
    x.fillStyle=g; x.fillRect(0,0,W,H);
    // 壁纸：很暗的窗与光斑
    for(let i=0;i<5;i++) soft(x,120+i*80,300+i*90,150,'rgba(120,160,200,.06)','rgba(120,160,200,0)');
    x.fillStyle='rgba(255,255,255,.82)'; x.textAlign='center';
    x.font='300 150px "Helvetica Neue",Arial'; x.fillText('23:47',W/2,300);
    x.font='300 25px "PingFang SC",sans-serif'; x.fillStyle='rgba(255,255,255,.55)';
    x.fillText('12月1日  星期二',W/2,350);
    // 通知
    x.textAlign='left';
    const box=(y,title,body)=>{
      x.fillStyle='rgba(255,255,255,.10)'; x.beginPath(); x.roundRect(36,y,W-72,110,22); x.fill();
      x.fillStyle='rgba(255,255,255,.86)'; x.font='600 25px "PingFang SC",sans-serif'; x.fillText(title,64,y+42);
      x.fillStyle='rgba(255,255,255,.55)'; x.font='21px "PingFang SC",sans-serif'; x.fillText(body,64,y+80);
    };
    box(430,'班级群','明天上午 8:00 交实验报告');
    box(560,'天气','南宁 18°C  夜间有雨');
    box(690,'宿舍群','谁把洗衣液用完了……');
    // 底部图标
    x.fillStyle='rgba(255,255,255,.28)';
    for(let i=0;i<4;i++){ x.beginPath(); x.arc(100+i*104,880,30,0,7); x.fill(); }
    x.textAlign='left';
    return mk(c,1,1);
  })();

  TX.cert = (function(){
    const W=640,H=460,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#efe7d2'; x.fillRect(0,0,W,H);
    x.strokeStyle='#b9a274'; x.lineWidth=2; x.strokeRect(18,18,W-36,H-36);
    x.textAlign='center'; x.fillStyle='#b8862f';
    x.font='700 52px "Songti SC",serif'; x.fillText('荣誉证书',W/2,104);
    x.fillStyle='#5a5348'; x.font='18px "Songti SC",serif';
    x.fillText('509 宿舍 全体同学：',W/2,164);
    x.fillText('在广西大学机械工程学院第十届宿舍文化',W/2,200);
    x.fillText('节宿舍装饰大赛中荣获',W/2,232);
    x.fillStyle='#a8792c'; x.font='700 30px "Songti SC",serif'; x.fillText('三 等 奖',W/2,286);
    x.fillStyle='#5a5348'; x.font='15px "Songti SC",serif'; x.fillText('特发此证，以资鼓励',W/2,326);
    x.textAlign='right'; x.fillText('广西大学机械工程学院',W-64,382); x.fillText('二〇二五年五月',W-64,408);
    x.fillStyle='rgba(180,60,50,.55)'; x.beginPath(); x.arc(W-140,380,48,0,7); x.fill();
    x.fillStyle='rgba(240,230,210,.6)'; x.font='13px serif'; x.textAlign='center'; x.fillText('学院',W-140,375); x.fillText('公章',W-140,392);
    return mk(c,1,1);
  })();

  TX.appleDorm = (function(){
    const W=640,H=200,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#e8d9a6'; x.fillRect(0,0,W,H);
    x.strokeStyle='#8a6a2c'; x.lineWidth=6; x.strokeRect(10,10,W-20,H-20);
    x.textAlign='center'; x.fillStyle='#3a2c12';
    x.font='700 84px "Songti SC",serif'; x.fillText('509宿舍',W/2,110);
    x.font='300 28px "Times New Roman",serif'; x.fillText('509 Dormitory',W/2,160);
    return mk(c,1,1);
  })();

  TX.num509 = (function(){
    const W=320,H=200,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#d9cba0'; x.beginPath(); x.ellipse(W/2,H/2,W/2-4,H/2-4,0,0,7); x.fill();
    x.strokeStyle='#5d4a22'; x.lineWidth=4; x.beginPath(); x.ellipse(W/2,H/2,W/2-12,H/2-12,0,0,7); x.stroke();
    x.textAlign='center'; x.fillStyle='#2b2416'; x.font='700 96px "Times New Roman",serif'; x.fillText('509',W/2,H/2+34);
    return mk(c,1,1);
  })();

  TX.noSmoke = (function(){
    const W=256,H=160,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#f4f2ea'; x.fillRect(0,0,W,H);
    x.strokeStyle='#b04a3c'; x.lineWidth=3; x.strokeRect(6,6,W-12,H-12);
    x.fillStyle='#b04a3c'; x.font='700 34px "PingFang SC",sans-serif'; x.textAlign='center';
    x.fillText('禁止吸烟',W/2,68);
    x.font='14px "PingFang SC",sans-serif'; x.fillStyle='#7c6a5a'; x.fillText('NO SMOKING',W/2,100);
    x.strokeStyle='#b04a3c'; x.lineWidth=5; x.beginPath(); x.moveTo(70,124); x.lineTo(186,124); x.stroke();
    return mk(c,1,1);
  })();

  /* ---------- 纸箱 ---------- */
  TX.cardboard = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(81);
    x.fillStyle='#b98f5f'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=5){ x.fillStyle=`rgba(90,60,30,${0.02+r()*0.03})`; x.fillRect(0,i,S,2); }
    x.strokeStyle='rgba(90,60,30,.25)'; x.lineWidth=2; x.strokeRect(0,0,S,S);
    // 封箱胶带
    x.fillStyle='rgba(225,205,165,.55)'; x.fillRect(0,236,S,34);
    x.fillStyle='rgba(70,55,40,.45)'; x.font='700 26px "PingFang SC",sans-serif'; x.fillText('轻放',44,110);
    x.font='16px "PingFang SC",sans-serif'; x.fillText('易碎',44,146);
    x.fillStyle='rgba(40,35,28,.35)'; x.fillRect(28,392,120,26); x.fillRect(28,430,84,14);
    return mk(c,1,1);
  })();
  TX.cardboardEsports = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(82);
    x.fillStyle='#b98f5f'; x.fillRect(0,0,S,S);
    for(let i=0;i<S;i+=5){ x.fillStyle=`rgba(90,60,30,${0.02+r()*0.03})`; x.fillRect(0,i,S,2); }
    x.strokeStyle='rgba(90,60,30,.25)'; x.lineWidth=2; x.strokeRect(0,0,S,S);
    x.fillStyle='rgba(60,45,30,.55)'; x.font='700 30px "PingFang SC",sans-serif';
    x.fillText('EDWARD',150,236); x.fillText('GAMING',150,276);
    x.font='16px "PingFang SC",sans-serif'; x.fillText('MAGNESIUM ALLOY',112,312);
    x.fillStyle='rgba(40,35,28,.4)'; x.fillRect(28,392,120,26); x.fillRect(28,430,84,14);
    return mk(c,1,1);
  })();

  TX.snack = (function(){
    const W=512,H=640,c=cv(W,H),x=c.getContext('2d'),r=rnd(82);
    const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#d8342a'); g.addColorStop(1,'#8f1b18');
    x.fillStyle=g; x.fillRect(0,0,W,H);
    x.fillStyle='#f2c94c'; x.beginPath(); x.moveTo(0,240); x.bezierCurveTo(160,180,320,300,512,220); x.lineTo(512,360); x.bezierCurveTo(340,420,160,320,0,380); x.fill();
    x.textAlign='center'; x.fillStyle='#fff3cf'; x.font='700 92px "PingFang SC",sans-serif'; x.fillText('薯片',W/2,320);
    x.font='300 34px "PingFang SC",sans-serif'; x.fillText('原味  大包装',W/2,380);
    x.strokeStyle='rgba(255,255,255,.65)'; x.lineWidth=6; x.beginPath(); x.arc(W/2,480,70,0,7); x.stroke();
    x.fillStyle='rgba(255,255,255,.9)'; x.font='600 26px "PingFang SC",sans-serif'; x.fillText('净含量 70g',W/2,490);
    // 锯齿封口
    x.fillStyle='#7d1714'; x.beginPath();
    for(let i=0;i<W;i+=24){ x.lineTo(i,0); x.lineTo(i+12,18); } x.lineTo(W,0); x.closePath(); x.fill();
    return mk(c,1,1);
  })();

  /* ---------- 饮料瓶标 ---------- */
  TX.bottleBlue = (function(){
    const W=256,H=256,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#2a6fd4'; x.fillRect(0,0,W,H);
    x.fillStyle='#eef5ff'; x.beginPath(); x.arc(W/2,H/2,74,0,7); x.fill();
    x.fillStyle='#2a6fd4'; x.font='700 30px "PingFang SC",sans-serif'; x.textAlign='center';
    x.fillText('饮用',W/2,H/2-4); x.fillText('天然水',W/2,H/2+32);
    return mk(c,1,1);
  })();

  /* ---------- 空调显示屏 ---------- */
  TX.acDisplay = (function(){
    const W=256,H=128,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#0b0f0e'; x.fillRect(0,0,W,H);
    x.fillStyle='#57e3b3'; x.font='300 74px "Helvetica Neue",Arial'; x.textAlign='center'; x.fillText('26',W/2-24,H-32);
    x.font='300 30px Arial'; x.fillText('°C',W/2+58,H-36);
    x.fillStyle='#57e3b3'; x.fillRect(W/2+40,20,26,3); x.fillRect(W/2+40,30,20,3); x.fillRect(W/2+40,40,26,3);
    return mk(c,1,1);
  })();

  /* ---------- 窗外：对面宿舍楼 ---------- */
  TX.facade = (function(){
    const W=1024,H=1024,c=cv(W,H),x=c.getContext('2d'),r=rnd(91);
    x.fillStyle='#cfc9bc'; x.fillRect(0,0,W,H);
    // 楼层分隔
    for(let fy=0; fy<4; fy++){
      const base=fy*256;
      x.fillStyle=fy%2?'#c6c0b2':'#d3cdc0'; x.fillRect(0,base,W,256);
      x.fillStyle='rgba(120,112,96,.25)'; x.fillRect(0,base,W,4);
      for(let fx=0; fx<5; fx++){
        const wx=fx*205+28, wy=base+52;
        // 窗洞
        x.fillStyle='#3b3f41'; x.fillRect(wx,wy,128,120);
        x.fillStyle='#5c6468'; x.fillRect(wx+4,wy+4,120,112);
        x.fillStyle='rgba(235,235,228,.75)'; x.fillRect(wx+8,wy+8,112,104);
        // 铁栏
        x.strokeStyle='rgba(120,120,115,.85)'; x.lineWidth=4;
        for(let i=0;i<4;i++){ x.beginPath(); x.moveTo(wx+16+i*28,wy+6); x.lineTo(wx+16+i*28,wy+118); x.stroke(); }
        x.lineWidth=6; x.beginPath(); x.moveTo(wx+6,wy+64); x.lineTo(wx+122,wy+64); x.stroke();
        // 挂的衣服
        if(r()>.45){
          const cols=['#2a2a2e','#57606a','#8a8f95','#c8c6be','#3d4a63'];
          for(let k=0;k<2;k++){
            x.fillStyle=cols[(r()*cols.length)|0];
            const cw=22+r()*16, ch=34+r()*26;
            x.fillRect(wx+24+k*38, wy+84, cw, ch);
          }
        }
        // 部分空调外机
        if(r()>.68){ x.fillStyle='#d8d7d0'; x.fillRect(wx+96,wy+128,64,42); x.strokeStyle='rgba(90,90,85,.5)'; x.strokeRect(wx+96,wy+128,64,42); x.beginPath(); x.arc(wx+128,wy+149,15,0,7); x.stroke(); }
      }
    }
    // 横向的旧水渍
    for(let k=0;k<26;k++){
      x.strokeStyle=`rgba(90,85,72,${0.03+r()*0.05})`; x.lineWidth=2+r()*10;
      const sy=r()*H; x.beginPath(); x.moveTo(0,sy); x.lineTo(W,sy+r()*12); x.stroke();
    }
    grain(x,W,H,10);
    return mk(c,1,1);
  })();

  TX.facadeFar = (function(){
    const W=1024,H=1024,c=cv(W,H),x=c.getContext('2d'),r=rnd(92);
    x.fillStyle='#c7c3b7'; x.fillRect(0,0,W,H);
    for(let fy=0;fy<5;fy++){
      for(let fx=0;fx<7;fx++){
        const wx=fx*146+18, wy=fy*200+30;
        x.fillStyle='#4b4f52'; x.fillRect(wx,wy,86,96);
        x.fillStyle='rgba(220,222,215,.7)'; x.fillRect(wx+4,wy+4,78,88);
        x.strokeStyle='rgba(90,90,88,.7)'; x.lineWidth=3;
        for(let i=0;i<3;i++){ x.beginPath(); x.moveTo(wx+14+i*24,wy+4); x.lineTo(wx+14+i*24,wy+92); x.stroke(); }
      }
      x.fillStyle='rgba(120,112,98,.2)'; x.fillRect(0,fy*200+190,W,3);
    }
    grain(x,W,H,10);
    return mk(c,1,1);
  })();

  /* ---------- 走廊对面 ---------- */
  TX.corridorWall = (function(){
    const W=1024,H=512,c=cv(W,H),x=c.getContext('2d'),r=rnd(95);
    x.fillStyle='#d8d2c5'; x.fillRect(0,0,W,H);
    for(let k=0;k<3;k++){
      const x0=80+k*330;
      x.fillStyle='#6e2b24'; x.fillRect(x0,70,170,340);
      x.strokeStyle='rgba(40,18,14,.6)'; x.lineWidth=4; x.strokeRect(x0,70,170,340);
      x.fillStyle='rgba(230,220,200,.5)'; x.fillRect(x0+30,120,110,90);
      x.fillStyle='#e8dfca'; x.fillRect(x0+52,240,66,44); // 门牌
      x.fillStyle='#333'; x.font='24px serif'; x.fillText('5'+(k+1)+'1',x0+64,270);
      x.fillStyle='#3b3f42'; x.fillRect(x0+140,255,10,26);
    }
    for(let k=0;k<10;k++) soft(x,r()*W,r()*H,40+r()*100,'rgba(100,92,78,.06)','rgba(100,92,78,0)');
    grain(x,W,H,8);
    return mk(c,1,1);
  })();

  /* ---------- 草坪 / 地面 ---------- */
  TX.ground = (function(){
    const S=512,c=cv(S,S),x=c.getContext('2d'),r=rnd(97);
    x.fillStyle='#6f7a64'; x.fillRect(0,0,S,S);
    for(let k=0;k<2400;k++){ x.fillStyle=`rgba(${60+r()*60|0},${80+r()*60|0},${50+r()*40|0},.25)`; x.fillRect(r()*S,r()*S,1+r()*2,1+r()*3); }
    return mk(c,6,6);
  })();

  TX.palmLeaf = (function(){
    const W=256,H=512,c=cv(W,H),x=c.getContext('2d');
    x.clearRect(0,0,W,H);
    x.strokeStyle='#3f5a34'; x.lineWidth=7; x.beginPath(); x.moveTo(W/2,H); x.lineTo(W/2,10); x.stroke();
    for(let i=0;i<26;i++){
      const y=480-i*17, len=40+Math.sin(i/26*Math.PI)*82;
      x.strokeStyle='#4e6b3c'; x.lineWidth=3;
      x.beginPath(); x.moveTo(W/2,y); x.quadraticCurveTo(W/2-len*.6,y-12,W/2-len,y-28); x.stroke();
      x.beginPath(); x.moveTo(W/2,y); x.quadraticCurveTo(W/2+len*.6,y-12,W/2+len,y-28); x.stroke();
    }
    return mk(c,1,1);
  })();

  TX.calendar = (function(){
    const W=320,H=440,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#f5f2e8'; x.fillRect(0,0,W,H);
    x.fillStyle='#a23a32'; x.fillRect(0,0,W,70);
    x.fillStyle='#fff'; x.font='600 30px "PingFang SC",sans-serif'; x.textAlign='center'; x.fillText('十二月',W/2,48);
    x.fillStyle='#333'; x.font='15px "PingFang SC",sans-serif';
    const days=['一','二','三','四','五','六','日'];
    for(let i=0;i<7;i++) x.fillText(days[i],30+i*40,100);
    x.font='17px "Helvetica Neue",Arial';
    for(let d=1;d<=31;d++){
      const i=d-1, col=i%7, row=Math.floor(i/7);
      x.fillStyle=(d===1)?'#a23a32':'#444';
      x.fillText(String(d),30+col*40,132+row*42);
    }
    x.strokeStyle='rgba(160,58,50,.6)'; x.lineWidth=2; x.beginPath(); x.arc(30,128,22,0,7); x.stroke();
    return mk(c,1,1);
  })();

  TX.poster = (function(){
    const W=420,H=600,c=cv(W,H),x=c.getContext('2d');
    x.fillStyle='#1c1f26'; x.fillRect(0,0,W,H);
    x.fillStyle='#e8e2d2'; x.font='700 44px "Songti SC",serif'; x.textAlign='center';
    x.fillText('别熬夜',W/2,110);
    x.fillStyle='#9aa3b2'; x.font='18px "PingFang SC",sans-serif';
    x.fillText('头发会记住的',W/2,150);
    x.strokeStyle='rgba(200,190,170,.6)'; x.lineWidth=2;
    x.beginPath(); x.arc(W/2,300,90,0,7); x.stroke();
    x.beginPath(); x.moveTo(W/2-70,300); x.quadraticCurveTo(W/2,230,W/2+70,300); x.stroke();
    x.beginPath(); x.moveTo(W/2-90,350); x.quadraticCurveTo(W/2,410,W/2+90,350); x.stroke();
    x.fillStyle='#6f7786'; x.font='15px "PingFang SC",sans-serif'; x.fillText('—— 509 宣',W/2,540);
    return mk(c,1,1);
  })();

  window.TEX = TX;
})();
