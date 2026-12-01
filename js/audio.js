/* 509 —— 全部声音用 WebAudio 现场合成，没有配乐。 */
(function(){
  const A = {
    ctx:null, master:null, amb:null, sfx:null,
    started:false, noiseBuf:null,
    loops:{}, muted:false
  };

  function now(){ return A.ctx.currentTime; }

  A.init = function(){
    if(A.ctx) return;
    const C = window.AudioContext||window.webkitAudioContext;
    A.ctx = new C();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.85; A.master.connect(A.ctx.destination);
    A.amb = A.ctx.createGain(); A.amb.gain.value = 0.9; A.amb.connect(A.master);
    A.sfx = A.ctx.createGain(); A.sfx.gain.value = 1.0; A.sfx.connect(A.master);

    const len = A.ctx.sampleRate*2;
    const buf = A.ctx.createBuffer(1,len,A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last=0;
    for(let i=0;i<len;i++){
      const w = Math.random()*2-1;
      last = (last + 0.02*w)/1.02;
      d[i] = last*3.2;
    }
    A.noiseBuf = buf;

    // 房间底噪
    const n = A.ctx.createBufferSource(); n.buffer=buf; n.loop=true;
    const lp = A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=320; lp.Q.value=.4;
    const g = A.ctx.createGain(); g.gain.value=0.026;
    n.connect(lp).connect(g).connect(A.amb); n.start();
    A.loops.room = {g};

    // 白天/夜晚的远处环境
    const o = A.ctx.createBufferSource(); o.buffer=buf; o.loop=true;
    const bp = A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=900; bp.Q.value=.5;
    const og = A.ctx.createGain(); og.gain.value=0.0;
    o.connect(bp).connect(og).connect(A.amb); o.start();
    A.loops.outside = {g:og, filter:bp};

    A.started = true;
  };

  A.resume = function(){
    if(!A.ctx) A.init();
    if(A.ctx.state==='suspended') A.ctx.resume();
  };

  function env(g,t0,a,d,peak){
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.linearRampToValueAtTime(peak,t0+a);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+a+d);
  }

  function noiseSrc(){
    const s=A.ctx.createBufferSource(); s.buffer=A.noiseBuf; s.loop=true;
    s.start(0,Math.random()*1.8);
    return s;
  }

  function pan(v){ const p=A.ctx.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,v||0)); return p; }

  A.click = function(vol){
    if(!A.started) return;
    const t=now(), s=noiseSrc();
    const hp=A.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1400;
    const g=A.ctx.createGain(); env(g,t,0.001,0.035,(vol||0.16));
    s.connect(hp).connect(g).connect(A.sfx); s.stop(t+0.09);
    const o=A.ctx.createOscillator(), og=A.ctx.createGain(); o.type='square'; o.frequency.value=1900+Math.random()*500;
    env(og,t,0.001,0.02,0.03); o.connect(og).connect(A.sfx); o.start(t); o.stop(t+0.05);
  };

  A.switchOn = function(){
    A.click(0.2);
    if(!A.started) return;
    const t=now(), o=A.ctx.createOscillator(), g=A.ctx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(260,t+0.05);
    env(g,t,0.002,0.08,0.06); o.connect(g).connect(A.sfx); o.start(t); o.stop(t+0.14);
  };

  A.lightHum = function(on, vol){
    if(!A.started) return;
    let L=A.loops.light;
    if(on){
      if(!L){
        const o=A.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=100;
        const f=A.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420;
        const g=A.ctx.createGain(); g.gain.value=0.0001;
        o.connect(f).connect(g).connect(A.amb); o.start();
        L=A.loops.light={o,g}; 
      }
      L.g.gain.cancelScheduledValues(now()); L.g.gain.setTargetAtTime(vol===undefined?0.012:vol,now(),0.08);
    } else if(L){
      L.g.gain.setTargetAtTime(0.0001,now(),0.1);
    }
  };

  A.door = function(open, vol){
    if(!A.started) return;
    const t=now(), p=pan(vol&&vol.pan||0);
    // 合页的干涩吱声
    const s=noiseSrc();
    const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.setValueAtTime(780,t); bp.frequency.linearRampToValueAtTime(1500,t+0.42); bp.Q.value=9;
    const g=A.ctx.createGain(); env(g,t,0.02,0.46,0.09);
    s.connect(bp).connect(g).connect(p).connect(A.sfx); s.stop(t+0.55);
    if(!open){
      const o=A.ctx.createOscillator(), og=A.ctx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(92,t+0.30); o.frequency.exponentialRampToValueAtTime(46,t+0.52);
      env(og,t+0.30,0.004,0.22,0.20); o.connect(og).connect(p).connect(A.sfx); o.start(t+0.30); o.stop(t+0.60);
      const s2=noiseSrc(); const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=300;
      const g2=A.ctx.createGain(); env(g2,t+0.30,0.002,0.13,0.12); s2.connect(lp).connect(g2).connect(p).connect(A.sfx); s2.stop(t+0.46);
    }
  };

  A.drawer = function(){
    if(!A.started) return; const t=now(), s=noiseSrc();
    const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=520; bp.Q.value=1.2;
    const g=A.ctx.createGain(); env(g,t,0.01,0.22,0.07);
    s.connect(bp).connect(g).connect(A.sfx); s.stop(t+0.3);
  };

  A.fabric = function(){
    if(!A.started) return; const t=now(), s=noiseSrc();
    const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1900;
    const g=A.ctx.createGain(); env(g,t,0.01,0.20,0.05);
    s.connect(lp).connect(g).connect(A.sfx); s.stop(t+0.26);
  };

  A.paper = function(){
    if(!A.started) return; const t=now(), s=noiseSrc();
    const hp=A.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=2200;
    const g=A.ctx.createGain(); env(g,t,0.005,0.16,0.06);
    s.connect(hp).connect(g).connect(A.sfx); s.stop(t+0.22);
  };

  A.step = function(run){
    if(!A.started) return; const t=now(), s=noiseSrc();
    const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=run?260:190;
    const g=A.ctx.createGain(); env(g,t,0.004,0.09,run?0.05:0.035);
    s.connect(lp).connect(g).connect(A.sfx); s.stop(t+0.16);
  };

  A.typing = function(){
    if(!A.started) return; const t=now(), s=noiseSrc();
    const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800+Math.random()*1800; bp.Q.value=1.8;
    const g=A.ctx.createGain(); env(g,t,0.001,0.03,0.06);
    s.connect(bp).connect(g).connect(A.sfx); s.stop(t+0.06);
  };

  A.notify = function(){
    if(!A.started) return; const t=now();
    [880,1174].forEach((f,i)=>{
      const o=A.ctx.createOscillator(), g=A.ctx.createGain(); o.type='sine'; o.frequency.value=f;
      env(g,t+i*0.12,0.004,0.16,0.035); o.connect(g).connect(A.sfx); o.start(t+i*0.12); o.stop(t+i*0.12+0.2);
    });
  };

  A.gulp = function(){
    if(!A.started) return; const t=now();
    for(let i=0;i<3;i++){
      const o=A.ctx.createOscillator(), g=A.ctx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(420-i*40,t+i*0.22); o.frequency.exponentialRampToValueAtTime(160,t+i*0.22+0.12);
      env(g,t+i*0.22,0.005,0.10,0.055); o.connect(g).connect(A.sfx); o.start(t+i*0.22); o.stop(t+i*0.22+0.16);
    }
  };

  A.crunch = function(){
    if(!A.started) return; const t=now();
    for(let i=0;i<4;i++){
      const s=noiseSrc(), bp=A.ctx.createBiquadFilter(), g=A.ctx.createGain();
      bp.type='bandpass'; bp.frequency.value=1200+Math.random()*1600; bp.Q.value=.8;
      env(g,t+i*0.09,0.002,0.07,0.07); s.connect(bp).connect(g).connect(A.sfx); s.stop(t+i*0.09+0.12);
    }
  };

  A.guitar = function(){
    if(!A.started) return; const t=now();
    const notes=[196,247,294,392,294,247];
    notes.forEach((f,i)=>{
      const o=A.ctx.createOscillator(), o2=A.ctx.createOscillator(), g=A.ctx.createGain(), g2=A.ctx.createGain();
      o.type='triangle'; o.frequency.value=f; o2.type='sine'; o2.frequency.value=f*2.01;
      const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2600;
      env(g,t+i*0.18,0.008,1.5,0.085); env(g2,t+i*0.18,0.004,0.5,0.02);
      o.connect(g).connect(lp).connect(A.sfx); o2.connect(g2).connect(lp);
      o.start(t+i*0.18); o.stop(t+i*0.18+1.7); o2.start(t+i*0.18); o2.stop(t+i*0.18+0.7);
    });
  };

  /* ---- 常驻声：水、淋浴、空调、风扇、雨、洗衣机 ---- */
  function makeLoop(name, build){
    if(A.loops[name]) return A.loops[name];
    const L=build(); L.g.gain.value=0.0001; A.loops[name]=L; return L;
  }
  A.water = function(on, vol){
    if(!A.started) return;
    const L=makeLoop('water',()=>{
      const s=noiseSrc();
      const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1350; bp.Q.value=.8;
      const hp=A.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=600;
      const g=A.ctx.createGain();
      s.connect(bp).connect(hp).connect(g).connect(A.sfx);
      return {g,s};
    });
    L.g.gain.setTargetAtTime(on?(vol||0.055):0.0001, now(), on?0.06:0.12);
    if(on){
      if(!L.timer) L.timer=setInterval(()=>{
        if(L.g.gain.value<0.005) return;
        const t=now(), o=A.ctx.createOscillator(), g=A.ctx.createGain();
        o.type='sine'; o.frequency.value=900+Math.random()*900;
        env(g,t,0.002,0.05,0.012); o.connect(g).connect(A.sfx); o.start(t); o.stop(t+0.08);
      },170);
    }
  };

  A.shower = function(on){
    if(!A.started) return;
    const L=makeLoop('shower',()=>{
      const s=noiseSrc();
      const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=2100; bp.Q.value=.4;
      const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=5200;
      const g=A.ctx.createGain();
      s.connect(bp).connect(lp).connect(g).connect(A.sfx);
      return {g,s};
    });
    L.g.gain.setTargetAtTime(on?0.09:0.0001, now(), 0.15);
  };

  A.ac = function(on, fan){
    if(!A.started) return;
    const L=makeLoop('ac',()=>{
      const o=A.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=50;
      const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=220;
      const s=noiseSrc();
      const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=620; bp.Q.value=.7;
      const g=A.ctx.createGain(); const g2=A.ctx.createGain(); g2.gain.value=.5;
      o.connect(lp).connect(g).connect(A.amb); s.connect(bp).connect(g2).connect(g);
      return {g,o,s};
    });
    const v = on ? (0.018 + (fan||1)*0.010) : 0.0001;
    L.g.gain.setTargetAtTime(v, now(), on?0.3:0.2);
  };

  A.fan = function(on, speed){
    if(!A.started) return;
    const L=makeLoop('fan',()=>{
      const s=noiseSrc();
      const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=380; bp.Q.value=.6;
      const g=A.ctx.createGain(); s.connect(bp).connect(g).connect(A.amb);
      const o=A.ctx.createOscillator(); o.type='sine'; o.frequency.value=26;
      const og=A.ctx.createGain(); og.gain.value=.35; o.connect(og).connect(g); o.start();
      return {g,s};
    });
    L.g.gain.setTargetAtTime(on?(0.02+(speed||1)*0.008):0.0001, now(), .4);
  };

  A.rain = function(on, intensity){
    if(!A.started) return;
    const L=makeLoop('rain',()=>{
      const s=noiseSrc();
      const hp=A.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1100;
      const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=7000;
      const g=A.ctx.createGain(); s.connect(hp).connect(lp).connect(g).connect(A.amb);
      return {g,s};
    });
    L.g.gain.setTargetAtTime(on?0.035*(intensity||1):0.0001, now(), on?1.2:1.5);
    if(on && !L.timer) L.timer=setInterval(()=>{
      if(L.g.gain.value<0.004) return;
      const t=now(), s=noiseSrc(), bp=A.ctx.createBiquadFilter(), g=A.ctx.createGain();
      bp.type='bandpass'; bp.frequency.value=2200+Math.random()*2000; bp.Q.value=4;
      env(g,t,0.001,0.05,0.008); s.connect(bp).connect(g).connect(A.amb); s.stop(t+0.08);
    },90);
  };

  A.washer = function(on){
    if(!A.started) return;
    const L=makeLoop('washer',()=>{
      const o=A.ctx.createOscillator(); o.type='triangle'; o.frequency.value=58;
      const lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=380;
      const g=A.ctx.createGain(); o.connect(lp).connect(g).connect(A.amb);
      const s=noiseSrc(); const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=500; bp.Q.value=.8;
      const g2=A.ctx.createGain(); g2.gain.value=.35; s.connect(bp).connect(g2).connect(g);
      return {g,o,s};
    });
    L.g.gain.setTargetAtTime(on?0.045:0.0001, now(), 0.4);
  };

  A.mosquito = function(on, panv){
    if(!A.started) return;
    let L=A.loops.mosq;
    if(on){
      if(!L){
        const o=A.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=520;
        const lfo=A.ctx.createOscillator(); lfo.frequency.value=6.5;
        const lg=A.ctx.createGain(); lg.gain.value=70; lfo.connect(lg).connect(o.frequency);
        const bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=600; bp.Q.value=4;
        const g=A.ctx.createGain(); g.gain.value=0.0001;
        const p=pan(panv||0);
        o.connect(bp).connect(g).connect(p).connect(A.sfx);
        o.start(); lfo.start();
        L=A.loops.mosq={o,g,p,lfo};
      }
      L.g.gain.setTargetAtTime(0.025,now(),.3);
      if(panv!==undefined) L.p.pan.setTargetAtTime(panv,now(),.2);
    } else if(L){
      L.g.gain.setTargetAtTime(0.0001,now(),.15);
    }
  };

  A.bird = function(){
    if(!A.started) return;
    const t=now(), base=2400+Math.random()*1400;
    for(let i=0;i<3;i++){
      const o=A.ctx.createOscillator(), g=A.ctx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(base+i*120,t+i*0.09);
      o.frequency.exponentialRampToValueAtTime(base*1.25+i*120,t+i*0.09+0.07);
      env(g,t+i*0.09,0.006,0.08,0.012); o.connect(g).connect(A.amb); o.start(t+i*0.09); o.stop(t+i*0.09+0.12);
    }
  };

  A.ambienceLevel = function(day, outsideOpen, rain){
    if(!A.started) return;
    const L=A.loops.outside;
    if(!L) return;
    const v = (day?0.008:0.003) * (outsideOpen?2.0:0.7) + (rain?0.0:0);
    L.g.gain.setTargetAtTime(v, now(), 0.8);
    L.filter.frequency.setTargetAtTime(day?900:520, now(), 1.0);
  };

  A.setMaster = function(v){ if(A.master) A.master.gain.setTargetAtTime(v,now(),.2); };

  window.SFX = A;
})();
