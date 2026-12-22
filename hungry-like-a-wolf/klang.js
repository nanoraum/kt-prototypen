// Platzhalter-Klang, komplett im Browser erzeugt. Keine fremde Musik.
(function(){
  let ctx, master, rev, dry, timer=null, mode=null, step=0, next=0;
  const K = window.KLANG = { beat:null, an:false };
  K.start = function(){
    if(!ctx){
      ctx = new (window.AudioContext||window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=5;
      master = ctx.createGain(); master.gain.value=.8; master.connect(comp); comp.connect(ctx.destination);
      dry = ctx.createGain(); dry.connect(master);
      const len = ctx.sampleRate*3.8, b = ctx.createBuffer(2,len,ctx.sampleRate);
      for(let c=0;c<2;c++){ const d=b.getChannelData(c); let lp=0; for(let i=0;i<len;i++){ const t=i/len; lp+=((Math.random()*2-1)-lp)*(.5-.42*t); d[i]=lp*Math.pow(1-t,2.6);} }
      const cv = ctx.createConvolver(); cv.buffer=b; rev=ctx.createGain(); rev.gain.value=.9; rev.connect(cv); cv.connect(master);
    }
    if(ctx.state!=='running') ctx.resume();
    return ctx;
  };
  K.ctx = ()=>ctx;
  const env=(g,t,a,p,d)=>{ g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(p,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); };
  function out(node,wet,pan){ const p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain(); if(p.pan)p.pan.value=pan||0; node.connect(p); p.connect(dry); const w=ctx.createGain(); w.gain.value=wet; p.connect(w); w.connect(rev); }
  function pluck(f,t,v,d,wet,pan,typ){ const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createBiquadFilter(); o.type=typ||'triangle'; o2.type='sine'; o.frequency.value=f; o2.frequency.value=f*2.003; l.type='lowpass'; l.frequency.setValueAtTime(f*7,t); l.frequency.exponentialRampToValueAtTime(f*1.4,t+d*.6); o.connect(l);o2.connect(l);l.connect(g); env(g,t,.004,v,d); out(g,wet,pan); o.start(t);o2.start(t);o.stop(t+d+.1);o2.stop(t+d+.1); }
  let nb; function noise(t,d,v,type,f,wet,pan){ if(!nb){ nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const x=nb.getChannelData(0); for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1; } const s=ctx.createBufferSource(); s.buffer=nb; s.loop=true; const b=ctx.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=.8; const g=ctx.createGain(); env(g,t,.003,v,d); s.connect(b); b.connect(g); out(g,wet||0,pan); s.start(t,Math.random()*.5); s.stop(t+d+.1); }
  K.rauschen=(d,v)=>{ if(ctx) noise(ctx.currentTime,d||.18,v||.09,'bandpass',1800+Math.random()*2500,.1,0); };
  K.stich=()=>{ if(ctx&&K.an){ noise(ctx.currentTime,.035,.05,'highpass',3800,.2,Math.random()-.5); } };
  const hz=m=>440*Math.pow(2,(m-69)/12);
  const M = {
    boro:{ d:.36, f(s,t){ const sc=[50,52,53,57,58,62,64,65,69,70]; if(s%16===0){ pluck(hz(38),t,.2,4,.5,0); } if([0,3,4,7,10,12,13].includes(s%16)&&Math.random()<.62){ pluck(hz(sc[Math.floor(Math.random()*sc.length)]),t+Math.random()*.03,.13,1.7,.7,Math.random()*1.2-.6);} if(s%8===6) noise(t,.05,.022,'highpass',5000,.3,.4); } },
    road:{ d:60/94/4, f(s,t){ const b=s%16, bar=Math.floor(s/16)%4, r=[40,40,45,43][bar]; const sw=b%2?.028:0; if(b%4===0&&K.beat){ const w=Math.max(0,(t-ctx.currentTime)*1000); setTimeout(()=>K.beat&&K.beat(s/4),w); }
        if([0,6,10].includes(b)) pluck(hz(r-12+(b===10?7:0)),t+sw,.36,.5,.05,0,'triangle');
        if(b===0||b===7){ const o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(42,t+.11); env(g,t,.002,.55,.2); o.connect(g); out(g,.03,0); o.start(t); o.stop(t+.3);}
        if(b===4||b===12) noise(t,.15,.16,'bandpass',1700,.18,.1); if(b%2===0) noise(t+sw,.04,.035,'highpass',7000,.05,-.3);
        const lick=[[0,64],[3,67],[6,69],[8,71],[11,69]]; if(bar!==3) lick.forEach(([p,m])=>{ if(p===b&&Math.random()<.75) pluck(hz(m+[0,0,5,3][bar]),t+sw,.085,1.5,.65,.35,'sawtooth'); }); } },
    rudel:{ d:.5, f(s,t){ if(s%16===0){ [33,40,45,52].forEach((m,i)=>{ const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createBiquadFilter(); o.type=o2.type='sawtooth'; const f=hz(m+[0,3,-2,0][Math.floor(s/16)%4]); o.frequency.value=f; o2.frequency.value=f*1.006; l.type='lowpass'; l.frequency.setValueAtTime(180,t); l.frequency.linearRampToValueAtTime(700,t+4); l.frequency.linearRampToValueAtTime(160,t+9); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.045,t+3); g.gain.linearRampToValueAtTime(.0001,t+9.5); o.connect(l);o2.connect(l);l.connect(g); out(g,.6,(i-1.5)*.4); o.start(t);o2.start(t);o.stop(t+10);o2.stop(t+10);}); } if(s%4===0){ const o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=48; env(g,t,.02,s%8?.12:.24,.45); o.connect(g); out(g,.2,0); o.start(t); o.stop(t+.7);} if(s%32===21) K.geheul({f:330+Math.random()*160,dur:2,fern:.93,pan:Math.random()*1.6-.8}); } }
  };
  function tick(){ const m=M[mode]; while(next<ctx.currentTime+.18){ m.f(step++,next); next+=m.d; } }
  K.spiel=function(m){ K.start(); if(K.an) K.stopp(); mode=m; step=0; next=ctx.currentTime+.08; timer=setInterval(tick,50); K.an=true; };
  K.stopp=function(){ clearInterval(timer); K.an=false; };
  // Wolfsstimme. Mit halten:true steuerbar über .ton(hz) .laut(0..1) .ende()
  K.geheul=function(o){
    K.start(); const t=ctx.currentTime+(o.in||0), f=o.f||380, far=o.fern||0, dur=o.dur||2;
    const a=ctx.createOscillator(),b=ctx.createOscillator(),vib=ctx.createOscillator(),vg=ctx.createGain(),mix=ctx.createGain(),g=ctx.createGain(); a.type='sawtooth'; b.type='triangle'; vib.frequency.value=5.3; vg.gain.value=0; vib.connect(vg); vg.connect(a.frequency); vg.connect(b.frequency);
    vg.gain.setValueAtTime(0,t+.5); vg.gain.linearRampToValueAtTime(f*.018,t+1.2);
    a.connect(mix); b.connect(mix); const fs=[[520,3,.55],[980,5,.32],[2500,6,.08*(1-far)]]; fs.forEach(([q,Q,v])=>{ const p=ctx.createBiquadFilter(); p.type='bandpass'; p.frequency.value=q; p.Q.value=Q; const h=ctx.createGain(); h.gain.value=v; mix.connect(p); p.connect(h); h.connect(g); });
    const pk=.75*(1-far*.72); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(pk,t+.28); out(g,.35+far*1.1,o.pan||0);
    const set=(x,y)=>{ a.frequency.linearRampToValueAtTime(x,y); b.frequency.linearRampToValueAtTime(x,y); };
    [a,b].forEach(z=>z.frequency.setValueAtTime(f*.52,t)); set(f*.96,t+.42); set(f,t+.8);
    [a,b,vib].forEach(z=>z.start(t));
    const end=(q)=>{ [a,b].forEach(z=>{ z.frequency.cancelScheduledValues(q); z.frequency.setTargetAtTime(f*.5,q,.35); }); g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(.0001,q,.22); [a,b,vib].forEach(z=>z.stop(q+1.8)); };
    if(!o.halten){ set(f*1.06,t+dur*.6); [a,b].forEach(z=>z.frequency.setTargetAtTime(f*.55,t+dur,.35)); g.gain.setTargetAtTime(.0001,t+dur,.3); [a,b,vib].forEach(z=>z.stop(t+dur+2)); return; }
    return { ton(x){ [a,b].forEach(z=>z.frequency.setTargetAtTime(x,ctx.currentTime,.09)); }, ende(){ end(ctx.currentTime); } };
  };
})();
