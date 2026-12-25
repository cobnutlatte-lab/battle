/* sound.js — 소리
   - SFX: 효과음. 파일 없이 WebAudio로 합성함([통학열차]의 sound.js를 줄인 것). SFX.hit() 식으로 부름, SFX.on()이 false면 안 남.
   - SFX.cry: 포켓몬 울음소리 mp3. BGM: 배경 음악(HTMLAudio). 둘 다 assets 아래 파일을 씀. */
const SFX = (() => {
  let ctx, out, buf; const api = {on:() => true};
  const ready = () => { try { if (!ctx) { ctx = new (window.AudioContext||window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); } if (ctx.state==='suspended') ctx.resume(); return true; } catch { return false; } };
  addEventListener('pointerdown', ready, true);
  const env = (g,t,v,a,d) => { g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+d); };
  const tone = (type,f0,f1,dur,vol,at=0) => { const t = ctx.currentTime+at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0*(.98+Math.random()*.04),t); if (f1!==f0) o.frequency.exponentialRampToValueAtTime(f1,t+dur); env(g,t,vol,.005,dur); o.connect(g).connect(out); o.start(t); o.stop(t+dur+.02); };
  const noise = (dur,vol,filter,f0,f1=f0,q=1,at=0) => { if (!buf) { buf = ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate); const d = buf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; }
    const t = ctx.currentTime+at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; b.type = filter; b.Q.value = q; b.frequency.setValueAtTime(f0,t); if (f1!==f0) b.frequency.exponentialRampToValueAtTime(f1,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t+dur+.02); };
  const R = {
    ok:()=>tone('square',900,700,.04,.12), no:()=>tone('square',190,140,.12,.12), move:()=>tone('square',1800,1800,.02,.08),
    pick:()=>{noise(.05,.35,'highpass',2500);tone('triangle',1300,1300,.07,.18,.02)}, wipe:()=>noise(.22,.25,'bandpass',500,2600,1.2), vs:()=>{tone('sine',659,659,.4,.28);tone('sine',523,523,.6,.28,.25)},
    send:()=>{noise(.08,.3,'highpass',2200);tone('triangle',420,1100,.18,.2,.03)}, shot:()=>noise(.2,.25,'bandpass',500,2400,1.5),
    weak:()=>{noise(.07,.25,'lowpass',900,300);tone('sine',140,70,.08,.25)}, hit:()=>{noise(.09,.5,'lowpass',1800,300);tone('sine',160,60,.1,.4)},
    strong:()=>{noise(.2,.6,'lowpass',1400,120);tone('sine',120,40,.22,.5);tone('triangle',1600,900,.12,.12,.01)},
    guard:()=>{tone('square',1250,1100,.12,.12);tone('triangle',2100,2100,.18,.1);noise(.05,.25,'highpass',4000)}, dodge:()=>noise(.22,.35,'bandpass',600,3000,1.5),
    ko:()=>{noise(.35,.55,'lowpass',1000,80);tone('sine',200,35,.5,.5)}, cut:()=>{tone('sawtooth',220,880,.35,.14);noise(.35,.25,'bandpass',400,4000);tone('square',1320,1320,.25,.1,.33)},
    up:()=>[523,784].forEach((f,i)=>tone('triangle',f,f,.1,.15,i*.07)), down:()=>[523,349].forEach((f,i)=>tone('triangle',f,f,.1,.15,i*.07)), heal:()=>[523,659,784].forEach((f,i)=>tone('triangle',f,f,.18,.16,i*.07)),
    halt:()=>{tone('sawtooth',330,40,.45,.16);noise(.12,.3,'lowpass',900,120)}, tick:()=>{noise(.025,.35,'highpass',3000);tone('square',2400,2400,.015,.05)},
    beep:()=>tone('sine',988,988,.14,.18), reel:()=>{for(let i=0;i<14;i++)noise(.02,.18,'highpass',2600,2600,1,i*.055)}, thud:()=>{tone('sine',90,38,.5,.45);noise(.25,.35,'lowpass',500,60)},
    gush:()=>{noise(.6,.4,'lowpass',200,1400,1);noise(.6,.25,'bandpass',300,900,.8,.5);tone('sine',70,50,1,.3)}, bub:()=>tone('sine',500+Math.random()*500,1400+Math.random()*600,.07,.1),
    rain:()=>{for(let i=0;i<10;i++)noise(.3,.12,'highpass',3500,3500,1,i*.12)},
    knock:()=>{tone('sine',110,70,.12,.45);noise(.06,.4,'lowpass',700,200)}, crack:()=>{noise(.35,.35,'highpass',1800,600,1);tone('triangle',900,300,.3,.08)},
    clunk:()=>{tone('square',320,110,.12,.16);noise(.08,.35,'bandpass',1500,500,2)}, shutter:()=>{noise(1.0,.22,'bandpass',300,1400,1.5);for(let i=0;i<10;i++)noise(.03,.12,'highpass',2500,2500,1,i*.09)},
    musicbox:()=>[1568,1319,1175,1319,1047,880].forEach((f,i)=>{tone('sine',f,f,.5,.09,i*.22);tone('sine',f*2,f*2,.25,.03,i*.22)}),
    creak:()=>{tone('sawtooth',90,140,.9,.07);tone('sawtooth',130,95,.7,.05,.25);noise(.9,.12,'bandpass',300,600,6)},
    tag:()=>{tone('triangle',1046,1046,.07,.13);tone('triangle',1568,1568,.1,.13,.06)},
    // 히든 짝 연출용: 무당 방울, 종이 뒤집기, 낙인(쿵 + 지글), 돌도장 미끄러짐, 도장 찍기, 철교 열차(웅웅 + 덜컹덜컹), 신문 펄럭임
    bell:()=>{[2093,2637,3136,2349,2794].forEach((f,i)=>tone('sine',f,f*.995,.45,.05,i*.025));noise(.08,.12,'highpass',6000)},
    flip:()=>{noise(.07,.3,'bandpass',1800,900,2);noise(.06,.2,'bandpass',2600,1300,2,.1)},
    // 낙인: 달군 쇠가 종이에 닿는 둔한 소리 → '치이익' 하고 점점 잦아드는 지글거림 → 사이사이 탁탁 튀는 소리. 쿵 하는 저음은 짧고 약하게
    brand:()=>{tone('sine',100,52,.18,.28);noise(.05,.25,'bandpass',1600,800,2);[.16,.13,.09,.06].forEach((v,i)=>noise(.6,v,'bandpass',5600-i*600,4200-i*500,1.4,.04+i*.32));for(let i=0;i<12;i++)noise(.012,.06+Math.random()*.12,'highpass',2800+Math.random()*3200,2800,1,.1+Math.random()*1.1)},
    slide:()=>{noise(.45,.25,'bandpass',450,1100,3);noise(.45,.18,'bandpass',500,1200,3,.05)},
    stamp:()=>{tone('sine',115,48,.32,.5);noise(.12,.4,'lowpass',900,150)},
    train:()=>{for(let i=0;i<6;i++)noise(.55,.3,'lowpass',320,240,1,i*.24);tone('sine',55,48,1.4,.2);for(let i=0;i<5;i++){noise(.04,.4,'bandpass',900,600,3,.1+i*.28);noise(.04,.35,'bandpass',800,550,3,.19+i*.28)}},
    paper:()=>{for(let i=0;i<7;i++)noise(.05,.14,'bandpass',1600+Math.random()*1400,1100,2,i*.065)},
    win:()=>[523,659,784,1046].forEach((f,i)=>tone('square',f,f,i===3?.45:.12,.12,i*.11)), lose:()=>[392,349,311,262].forEach((f,i)=>tone('triangle',f,f,i===3?.6:.18,.16,i*.16)),
  };
  for (const k in R) api[k] = () => { if (api.on() && ready()) try { R[k](); } catch {} };
  /* 포켓몬 울음소리: assets/cries/도감번호.mp3. 한 번 받아 두고 다시 씀. 기절할 때는 낮게(rate) */
  const cries = {};
  const load = dex => cries[dex] || (cries[dex] = fetch(`assets/cries/${dex}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => null));
  api.preload = list => { if (!ready()) return; for (const d of list) load(d); };
  api.cry = async (dex, rate = 1) => { if (!api.on() || !ready()) return; const b = await load(dex); if (!b) return; try { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = .55; s.connect(g); g.connect(out); s.start(); } catch {} };
  return api;
})();

/* 배경 음악: 곡 끝이 페이드아웃이라 end초에 이르면 back초로 되돌아가 끊김 없이 반복. once는 한 번만.
   곡을 바꾸면 end·back을 파형 보고 다시 맞춰야 함(같은 소절 시작점) */
const BGM = (() => {
  const T = { title:{v:.30}, battle:{v:.32, end:185, back:95.475}, last:{v:.34, end:62.95, back:58.196}, win:{v:.34, once:true}, lose:{v:.30, end:64.6, back:61.95} };
  const els = {}; let cur = null, want = null; const api = {on:() => true};
  const el = k => { if (els[k]) return els[k]; const t = T[k], a = new Audio(`assets/music/${k}.mp3`); a.preload = 'auto'; a.volume = t.v; a.loop = !t.end && !t.once;
    if (t.end) a.addEventListener('timeupdate', () => { if (a.currentTime >= t.end) a.currentTime -= t.back; });
    if (t.end) a.addEventListener('ended', () => { a.currentTime = t.end - t.back; if (want===k) a.play().catch(() => {}); });
    return els[k] = a; };
  const start = () => { if (!want || !api.on()) return; const a = el(want); if (cur && cur!==a) cur.pause(); cur = a; if (a.paused) a.play().catch(() => {}); };
  api.play = k => { if (want===k && cur && !cur.paused) return; want = k; const a = el(k); if (cur && cur!==a) cur.pause(); a.currentTime = 0; cur = a; if (api.on()) a.play().catch(() => {}); };
  api.stop = () => { want = null; if (cur) cur.pause(); };
  api.sync = () => { if (want && api.on()) start(); else if (cur) cur.pause(); };
  // 브라우저는 사용자가 처음 누르기 전에는 소리를 막으므로 첫 입력 때 다시 시도함
  addEventListener('pointerdown', () => { if (want && cur && cur.paused && api.on()) start(); }, true);
  addEventListener('keydown', () => { if (want && cur && cur.paused && api.on()) start(); }, true);
  return api;
})();
