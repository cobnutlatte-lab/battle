/* ===================================================================
   ui.js — 화면 흐름과 입력. 타이틀 → 캐릭터 선택 → 대결 컷 → 전투 → 결과
   - 전투 중에는 engine.js가 준 사건을 하나씩 연출하고(show), 사람 입력을 행동으로 바꿔 돌려줌.
   - 모든 화면은 고정 논리 크기(W×H, 가로형 560×300 기준 / 세로형 320×560 기준)로 그리고 fit()이 통째로 확대함.
   - 버튼은 진짜 <button>이고 글자는 스크린 리더용으로 남겨 둠. 보이는 모양은 skin()이 버튼 안 캔버스에 그림.
   - 도트 그림은 정수 배율일 때만 또렷하므로 확대 배율을 건드릴 때는 fit()의 dev 계산을 같이 볼 것.
   =================================================================== */
{
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html!=null) e.innerHTML = html; return e; };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 설정 ---------- */
const opt = {fast:false, sound:true, shake:!still, motion:!still};
try { Object.assign(opt, JSON.parse(localStorage.getItem('duel-opt')||'{}')); } catch {}
const saveOpt = () => { try { localStorage.setItem('duel-opt', JSON.stringify(opt)); } catch {} };
/* 전적·뱃지 기록(이 브라우저에만 남음). me[내 캐릭터 id] = {1:{w,l,d}, 2:{w,l,d}, vs:{상대 id:{w,l,d}}}, met = 만난 상대, badge[id] = {at, by, mate} */
let REC = {}; try { REC = JSON.parse(localStorage.getItem('duel-rec')||'{}')||{}; } catch {} REC.me = REC.me||{}; REC.met = REC.met||{}; REC.badge = REC.badge||{};
const saveRec = () => { try { localStorage.setItem('duel-rec', JSON.stringify(REC)); } catch {} };
/* 한 판 끝날 때 부름. w: 0 내가 이김, 1 짐(포기 포함), <0 무승부. 새로 얻은 뱃지 목록을 돌려줌 */
function record(w) {
  const me = B.sides[0][0].trainer, mate = B.sides[0][1] && B.sides[0][1].trainer, foes = B.sides[1].map(s => s.trainer), k = w<0 ? 'd' : w===0 ? 'w' : 'l', md = B.double ? 2 : 1;
  const r = REC.me[me.id] = REC.me[me.id] || {vs:{}}; r[md] = r[md] || {w:0,l:0,d:0}; r[md][k]++;
  for (const f of foes) { const v = r.vs[f.id] = r.vs[f.id] || {w:0,l:0,d:0}; v[k]++; REC.met[f.id] = 1; }
  const got = k==='w' ? BADGES.filter(bg => !REC.badge[bg.id] && bg.need.every(id => foes.some(f => f.id===id))) : [];
  for (const bg of got) REC.badge[bg.id] = {at:Date.now(), by:me.id, mate:mate ? mate.id : null};
  saveRec(); return got;
}
const OPTS = [['sound','소리'],['shake','흔들림'],['motion','배경 움직임']]; SFX.on = () => opt.sound; BGM.on = () => opt.sound;

/* ---------- 화면 크기: 창을 가득 채우고, 가로형·세로형 배치를 고름 ---------- */
let W = 560, H = 300, wide = true;
let dev = 1;   // 그림 한 칸 = 기기 화소 dev 칸(정수)
function fit() {
  const vw = innerWidth, vh = innerHeight; wide = vw/vh > 1.15;
  const dpr = devicePixelRatio || 1; let s = Math.min(vw/(wide?560:320), vh/(wide?300:560)); if (s>=2) s = Math.floor(s*2)/2;
  // 계단 현상 방지: 그림 한 칸이 기기 화소 정수 칸에 딱 떨어지도록 배율을 내림
  if (s*dpr >= 1) s = Math.floor(s*dpr+1e-6)/dpr; dev = Math.round(s*dpr); SK.setR(dev);
  W = Math.ceil(vw/s); H = Math.ceil(vh/s); const st = $('#stage'); st.style.cssText = `width:${W}px;height:${H}px;transform:scale(${s})`; st.classList.toggle('tall', H>480); st.classList.toggle('port', !wide);
  if (V) { scenery(); place(); redraw && redraw(); } if (repaint) repaint();
}
let repaint = null;      // 타이틀·선택 화면을 창 크기에 맞춰 다시 그리기
/* 배경 움직임(입자·빛 깜빡임): 전투 화면에서만 돌림. 설정의 '배경 움직임'이나 움직임 줄이기면 끔 */
setInterval(() => { const cv = $('#fx'); if (!cv) return; $('#stage').classList.toggle('calm', !opt.motion); if (!opt.motion || $('#battle').hidden) { if (cv.width) cv.width = 0; return; } SK.fxStep(cv); }, 83);
const scenery = (dx = 0) => SK.place($('#bg'), W, H, placeOf(B.sides[1][0].trainer), Math.round(H*(wide?.74:.44)), dx);
/* 전투 들어갈 때: 깊이 지도대로 가까운 곳만 옆에서 제자리로 미끄러져 들어옴(먼 곳은 고정) */
const slide = () => { if (!opt.motion) return; const id = runId; tween(1300, t => { if (id===runId && !$('#battle').hidden) scenery(22*(1-t)**3); }); };
let V = null, redraw = null, focusKey = null, phase = null, T = null;
addEventListener('resize', fit);

/* ---------- 입력 기다리기 ---------- */
let skip = null, runId = 0, paused = null, unpause = null;      // skip: 대사 넘기기
/* 모든 기다림은 여기를 지남. 일시 정지 중이면 풀릴 때까지, 이미 나간 판이면 영원히 멈춤(남은 연출이 새 판을 건드리지 않게) */
const gate = async id => { while (paused) await paused; if (id!==runId) await new Promise(() => {}); };
const rate = () => opt.fast ? .5 : 1;
const wait = async ms => { const id = runId; await new Promise(r => { const t = setTimeout(done, ms*rate()); function done(){ clearTimeout(t); skip = null; r(); } skip = done; }); await gate(id); };
const pause = async ms => { const id = runId; await new Promise(r => setTimeout(r, ms*rate())); await gate(id); };   // 넘길 수 없는 짧은 연출
$('#battle').addEventListener('click', ev => { if (skip && !paused && !ev.target.closest('button')) skip(); });
let cancel = null;
function buttons() { return [...document.querySelectorAll(paused ? '#pause button' : '.scr:not([hidden]) button:not(#top *)')].filter(b => b.offsetParent); }
addEventListener('keydown', e => {
  if (e.key==='Escape' || e.key==='Backspace') { e.preventDefault(); if (paused) resume(); else if (cancel) cancel(); else if (e.key==='Escape') pauseGame(); return; }
  if (e.key==='p' && B && !paused) return pauseGame();
  if (skip && !paused && document.activeElement.tagName!=='BUTTON' && ['Enter',' ','z'].includes(e.key)) { e.preventDefault(); if (!e.repeat) skip(); return; }
  const d = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]; if (!d) return;
  e.preventDefault(); const bs = buttons(); if (!bs.length) return;
  const cur = document.activeElement; if (!bs.includes(cur)) return bs[0].focus();
  const c = r => [r.x+r.width/2, r.y+r.height/2], [x,y] = c(cur.getBoundingClientRect()); let best, bv = 1e9;
  for (const b of bs) { if (b===cur) continue; const [u,v] = c(b.getBoundingClientRect()), a = (u-x)*d[0]+(v-y)*d[1], o = Math.abs((u-x)*d[1])+Math.abs((v-y)*d[0]); if (a>2 && a+o*2<bv) { bv = a+o*2; best = b; } }
  if (best) { best.focus(); SFX.move(); }
});
let keyMode = false, lastPT = 'mouse'; addEventListener('keydown', () => keyMode = true, true); addEventListener('pointerdown', e => lastPT = e.pointerType, true);   // lastPT: 마지막 입력이 터치인지(기술 두 번 누르기에 씀) addEventListener('pointerdown', () => keyMode = false, true);
const focusFirst = root => { const b = root.querySelector('button:not([aria-disabled=true])'); if (b && keyMode) b.focus(); };
const show = id => { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id!==id; };
/* 화면 전환: 판이 덮고 → 화면을 바꾸고 → 판이 빠짐 */
let wiping = false;
const tween = (ms, f) => still ? (f(1), Promise.resolve()) : new Promise(r => { const t0 = performance.now(); const go = () => { const t = Math.min(1,(performance.now()-t0)/ms); f(t); t<1 ? requestAnimationFrame(go) : r(); }; go(); });
async function wipe(f) {
  if (wiping) return; if (still) return f(); wiping = true; const w = $('#wipe'); w.hidden = false; SFX.wipe(); const d = a => t => SK.on(w,W,H,() => SK.B.wipe(W,H,a+t));
  await tween(300,d(0)); f(); await tween(340,d(1)); w.hidden = true; wiping = false;
}
/* ---------- 종이 판 버튼 ----------
   글자는 스크린 리더용으로 남기고(투명), 보이는 모양은 버튼 안 캔버스에 그림. 묶음(grp)마다 하나가 '고른 판'으로 튀어나옴.
   draw(x,y,w,h,q,o): q=지금 고른 판인지, o=눌 수 없는 판인지 */
const L = 16, TP = 12;      // 판 바깥 여백(왼쪽·위)
function skin(b, w, h, draw, group, cur) {
  const c = document.createElement('canvas'); c.className = 'sk'; c.style.cssText = `left:${-L}px;top:${-TP}px`; b.append(c); b.classList.add('skd');
  b.paint = () => { const q = group && group.cur===b, press = b.matches(':active'), o = b.getAttribute('aria-disabled')==='true'; c.style.transform = q && !press ? 'translateX(-8px)' : press ? 'translateX(4px)' : ''; SK.on(c, w+L+28, h+TP*2, () => draw(L, TP, w, h, q, o)); };
  const pickMe = () => { if (group && group.cur!==b) { const p = group.cur; group.cur = b; if (p && p.isConnected) p.paint(); if (!still) c.animate([{translate:'10px 0'},{translate:'0 0'}],{duration:130,easing:'cubic-bezier(.2,1.6,.5,1)'}); if (group.on) group.on(b); } b.paint(); };
  b.addEventListener('pointerenter',pickMe); b.addEventListener('focus',pickMe); for (const e of ['pointerdown','pointerup','pointerleave']) b.addEventListener(e,() => setTimeout(b.paint)); if (cur && group) group.cur = b; b.paint(); return b;
}
const label = (s, z) => (x,y,w,h,q,o) => { SK.B.plate(x,y,w,h,q,o); SK.text(s,x+h*.28+8,y+h/2-6*z,q?INK.lm:o?INK.offt:INK.nv,{s:z,kx:.2}); if (q && h>28) SK.poly(SK.star(x+w-h*.3,y+h/2,h*.3,4,.35,.4),INK.lm); };

/* ---------- 포켓몬 그림: 그림 파일이 없으면 타입 색 표식(SK.B.token)으로 대신함 ---------- */
const grad = m => { const c = m.types.map(t => TYPES[t][1]); return `linear-gradient(135deg,${c[0]} 50%,${c[1]||c[0]} 50%)`; };
const sex = m => m.g ? `<i class="sx ${m.g}">${m.g==='f'?'♀':'♂'}</i>` : '', star = m => m.shiny ? '<i class="sx s">★</i>' : '';
const dot = m => `<span class="dot" style="background:${grad(m)}"></span>`;
/* 그림 파일 이름: 폼은 FORM_DEX 번호로, 암컷은 female/, 이로치는 shiny/ 폴더 */
const spriteK = (s, back) => Math.min(3, Math.max(1, back ? Math.round(s*2.4/96) : Math.ceil(s*1.7/96)));
const FORM_DEX = {681:10026, 774:10136, 746:10127, 648:10018};
const ART = {toxtricity:10184};   // 모습이 성격으로 정해지는 포켓몬: 스트린더는 조심(로우한 모습)이라 파란 그림
const spriteKey = m => ((m.busted && m.dex===778) ? 10143 : (m.alt && FORM_DEX[m.dex]) || ART[m.id] || m.dex) + (m.g==='f'?'f':'') + (m.shiny?'s':'');
/* 선택 화면 스티커: 흰 테두리를 두른 앞모습(assets/stickers). 처음 부르면 불러오고, 다 오면 then으로 다시 그림 */
/* 스프라이트 한 벌(앞·뒤)이 파일 하나(192x96: 왼쪽 앞, 오른쪽 뒤). 한 번 받아서 반쪽을 잘라 data URL로 돌려줌(키·방향별로 기억).
   예전처럼 front/·back/ 따로 두면 파일 수가 두 배라 아티팩트 한도(512개)를 넘음 → tools/sheets.py로 만듦 */
const sheetC = {}, halfC = {};
const spriteSrc = (key, back) => halfC[key+(back?'b':'f')] || (halfC[key+(back?'b':'f')] = (sheetC[key] || (sheetC[key] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `${CONFIG.spriteDir}/${key}.png`; })))
  .then(im => { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(im, back?96:0, 0, 96, 96, 0, 0, 96, 96); return c.toDataURL(); }));
const stickerC = {};
function sticker(m, then) { if (!CONFIG.spriteDir) return null; const key = spriteKey(m); const c = stickerC[key]; if (c) return c.ok ? c.im : (c.wait.push(then), null);
  /* 스티커는 파일 대신 앞모습 그림에서 바로 만듦(tools/sticker.py와 같은 결과): 그림을 잘라 크림색 테두리(반지름 3)·남색 외곽선(1칸)·남색 그림자(1,2칸 아래)를 두름.
     파일 수를 줄이려고(아티팩트 파일 수 한도) 2026-12에 바꿈 */
  const src = new Image(), e = stickerC[key] = {im:null, ok:false, wait:[then]}, done = () => { e.wait.forEach(f => f && f()); e.wait = []; };
  src.onload = () => { try { e.im = makeSticker(src); e.ok = true; } catch (err) { e.bad = true; } done(); }; src.onerror = () => { e.bad = true; done(); }; spriteSrc(key, false).then(u => src.src = u, () => src.onerror()); return null; }
function makeSticker(img) {
  const w0 = img.naturalWidth, h0 = img.naturalHeight, c0 = document.createElement('canvas'); c0.width = w0; c0.height = h0; const g0 = c0.getContext('2d'); g0.drawImage(img,0,0); const d0 = g0.getImageData(0,0,w0,h0).data;
  let x1 = w0, y1 = h0, x2 = -1, y2 = -1; for (let y=0;y<h0;y++) for (let x=0;x<w0;x++) if (d0[(y*w0+x)*4+3]>0) { if (x<x1) x1 = x; if (x>x2) x2 = x; if (y<y1) y1 = y; if (y>y2) y2 = y; }
  const w = x2-x1+1, h = y2-y1+1, W = w+12, H = h+12, pad = 5, r = 3, m = new Uint8Array(W*H); for (let y=0;y<h;y++) for (let x=0;x<w;x++) if (d0[((y+y1)*w0+x+x1)*4+3]>0) m[(y+pad)*W+x+pad] = 1;
  const dil = (ok) => { const o = new Uint8Array(W*H); for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (m[y*W+x]) for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++) { const X = x+dx, Y = y+dy; if (X>=0&&Y>=0&&X<W&&Y<H&&ok(dx,dy)) o[Y*W+X] = 1; } return o; };
  const cream = dil((dx,dy) => Math.abs(dx) <= [3,3,2,0][Math.abs(dy)]), navy = dil((dx,dy) => Math.abs(dx)<=1&&Math.abs(dy)<=1);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), out = g.createImageData(W,H), o = out.data, put = (i,R,G,B,A) => { o[i*4]=R; o[i*4+1]=G; o[i*4+2]=B; o[i*4+3]=A; };
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) { const i = y*W+x; if (y>=2 && x>=1 && cream[(y-2)*W+x-1]) put(i,26,31,74,150); if (cream[i]) put(i,250,248,240,255); if (navy[i]) put(i,26,31,74,255);
    const sx = x-pad, sy = y-pad; if (sx>=0&&sy>=0&&sx<w&&sy<h) { const j = ((sy+y1)*w0+sx+x1)*4; if (d0[j+3]>0) put(i,d0[j],d0[j+1],d0[j+2],255); } }
  g.putImageData(out,0,0); return c;
}
/* 스티커 파일이 없을 때(공개 저장소처럼 그림 폴더를 뺀 경우) true. 그러면 타입 색 표식으로 대신함 */
const stickerBad = m => !!(stickerC[spriteKey(m)]||{}).bad;
/* 발 맞추기: 그림마다 아래 빈 줄 수가 달라서(5~35줄) 한 값으로 내리면 어떤 건 그림자에서 뜨고 어떤 건 파묻힘.
   그림을 읽을 때 맨 아래 칠해진 줄을 찾아 그만큼 내려 발이 그림자 가운데에 닿게 함.
   FLOATS는 원래 떠 있는 포켓몬(토게키스·엘풍·삼삼드래·로토무·샹델라·메테노·코스모그·루나아라·드래펄트)이라 예전처럼 띄워 둠 */
const FLOATS = new Set([468,547,635,10009,609,774,10136,789,792,887]), gapC = {};
function footGap(i) { if (i.src in gapC) return gapC[i.src]; try { const c = document.createElement('canvas'), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, g = c.getContext('2d'); g.drawImage(i,0,0); const d = g.getImageData(0,0,w,h).data;
  for (let y=h-1; y>=0; y--) for (let x=0; x<w; x++) if (d[(y*w+x)*4+3]>0) return gapC[i.src] = h-1-y; } catch (e) {} return gapC[i.src] = null; }
function sprite(m, back, size) {
  const d = el('div','sp'), c = document.createElement('canvas'); d.append(c); d.fit = s => { s = Math.round(s); SK.on(c,s,s,() => SK.B.token(m,s/2.62,s/2-1,s/2-1)); }; d.fit(size||88);
  if (CONFIG.spriteDir) { const i = new Image(); i.alt = m.name; const dl = (Math.random()*1.6).toFixed(2), fit = s => { const k = spriteK(s, back), lift = FLOATS.has(m.dex) || i.gap==null ? 10*k : i.gap*96*k/(i.naturalHeight||96)+1; i.style.cssText = `position:absolute;left:50%;bottom:${-lift}px;width:${96*k}px;height:${96*k}px;transform:translateX(-50%);--k:${k};animation-delay:-${dl}s;animation-duration:${back?1.8:1.5}s`; }; i.onload = () => { i.gap = footGap(i); d.replaceChildren(i); d.fit = fit; fit(size||88); }; spriteSrc(spriteKey(m), back).then(u => i.src = u, () => {}); }
  return d;
}

/* ---------- 도감: 전적·뱃지 ---------- */
/* 뱃지 그림(SVG). 팔각 메달 + 물결·비늘 무늬. own=false면 실루엣과 ?만 */
function badgeSVG(bg, own, s) {
  if (bg.img) { const k = Math.max(1, Math.ceil(s/48)), z = 48*k, n = bg.frames||1;
    return `<span class="bdgw" style="width:${z}px;height:${z}px"><span class="bdgi${own?'':' lock'}" style="background-image:url(assets/badges/${bg.img});background-size:${z*n}px ${z}px;--bw:${-z*n}px;animation-duration:${n*(bg.ms||110)/1000}s;animation-timing-function:steps(${n})"></span>${own?'':'<b>?</b>'}</span>`; }
  const c = own ? bg.col : '#2a3270', e = own ? '#0c1440' : '#151c52', hi = own ? '#ffffffaa' : '#3a4388', p = [];
  for (let i=0;i<8;i++) { const a = Math.PI/8 + i*Math.PI/4; p.push(`${(20+19*Math.cos(a)).toFixed(1)},${(20+19*Math.sin(a)).toFixed(1)}`); }
  const inner = own ? `<path d="M9 23 q5.5-6 11 0 t11 0" fill="none" stroke="#0c1440" stroke-width="2.6"/><path d="M9 29 q5.5-6 11 0 t11 0" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M14 16 l6-6 6 6 -6 4z" fill="#ffe93b" stroke="#0c1440" stroke-width="1.6"/>`
    : `<text x="20" y="27" text-anchor="middle" font-family="G" font-weight="700" font-size="17" fill="#5a63a8">?</text>`;
  return `<svg class="bdg" viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><polygon points="${p.join(' ')}" transform="translate(2 2)" fill="#0c1440"/><polygon points="${p.join(' ')}" fill="${c}" stroke="${e}" stroke-width="2.4"/><polygon points="${p.join(' ')}" fill="none" stroke="${hi}" stroke-width="1" transform="translate(20 20) scale(.8) translate(-20 -20)"/>${inner}</svg>`;
}
function dex(tab = 'rec') {
  cancel = $('#dexback').onclick = async () => { SFX.no(); cancel = null; while (wiping) await new Promise(r => setTimeout(r,30)); wipe(title); };
  show('dex'); const sc = $('#dex'), body = $('#dexbody'), tabs = $('#dextabs'), gc = t => (GROUP_COL[t.group]||'#ffe93b');
  SK.on($('#dex canvas'), W, H, () => { SK.poly([[0,0],[W,0],[W,H],[0,H]], INK.nv); SK.poly([[0,H*.86],[W,H*.62],[W,H*.68],[0,H*.92]], '#1a2466'); SK.poly([[0,H*.93],[W,H*.71],[W,H*.73],[0,H*.95]], INK.lm); });
  const tot = {w:0,l:0,d:0}; for (const id in REC.me) for (const md of [1,2]) { const x = REC.me[id][md]; if (x) for (const k of ['w','l','d']) tot[k] += x[k]; }
  const n = tot.w+tot.l+tot.d, nb = BADGES.filter(bg => REC.badge[bg.id]).length, pct = (w,all) => all ? Math.round(w/all*100)+'%' : '–';
  $('#dexsum').innerHTML = `<span>${n}판</span><span>${tot.w}승 ${tot.l}패${tot.d?` ${tot.d}무`:''}</span><span>승률 ${pct(tot.w,n)}</span><span>뱃지 ${nb}/${BADGES.length}</span>`;
  tabs.innerHTML = ''; for (const [k,s] of [['rec','전적'],['badge','뱃지']]) { const b = el('button','bt',s); b.setAttribute('role','tab'); b.setAttribute('aria-selected', k===tab); b.onclick = () => { if (k===tab) return; SFX.move(); dex(k); }; tabs.append(b); }
  body.innerHTML = ''; body.scrollTop = 0;
  if (tab==='rec') {
    const pool = TRAINERS.filter(t => !t.secret), name = id => { const t = TRAINERS.find(x => x.id===id); return t ? (t.secret && !REC.met[id] ? '???' : t.name) : id; };
    pool.sort((a,b) => { const g = r => r ? [1,2].reduce((s,md) => s+(r[md]?r[md].w+r[md].l+r[md].d:0),0) : 0; return g(REC.me[b.id])-g(REC.me[a.id]); });
    for (const t of pool) {
      const r = REC.me[t.id], m1 = r&&r[1]||{w:0,l:0,d:0}, m2 = r&&r[2]||{w:0,l:0,d:0}, all = m1.w+m1.l+m1.d+m2.w+m2.l+m2.d, ww = m1.w+m2.w;
      const row = el('button','dxr'+(all?'':' none'), `<i style="background:${gc(t)}"></i><b>${t.name}</b><small>${t.group}</small><span class="m">1대1 <em>${m1.w}승 ${m1.l}패</em></span><span class="m">2대2 <em>${m2.w}승 ${m2.l}패</em></span><span class="pc"><span class="bar"><i style="transform:scaleX(${all?ww/all:0})"></i></span>${all?pct(ww,all):'아직 안 해 봄'}</span>`);
      row.setAttribute('aria-expanded','false');
      row.onclick = () => { if (!all) return SFX.no(); SFX.move(); const open = row.getAttribute('aria-expanded')==='true'; body.querySelectorAll('.dxr[aria-expanded=true]').forEach(x => { x.setAttribute('aria-expanded','false'); x.nextSibling && x.nextSibling.classList.contains('dxv') && x.nextSibling.remove(); }); if (open) return;
        row.setAttribute('aria-expanded','true'); const vs = Object.entries(r.vs).sort((a,b) => (b[1].w+b[1].l+b[1].d)-(a[1].w+a[1].l+a[1].d));
        const v = el('div','dxv', vs.map(([id,x]) => { const o = TRAINERS.find(y => y.id===id)||{group:''}; return `<span class="chip" style="--gc:${gc(o)}"><b>${name(id)}</b> ${x.w}승 ${x.l}패${x.d?` ${x.d}무`:''}</span>`; }).join('') || '<span class="chip">기록 없음</span>'); row.after(v); };
      body.append(row);
    }
    const clr = el('button','bt dxclr','기록 지우기'); let sure = false; clr.onclick = () => { if (!sure) { sure = true; SFX.no(); clr.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; return; } REC = {me:{}, met:{}, badge:{}}; saveRec(); SFX.ok(); dex('rec'); };
    body.append(clr);
  } else {
    const grid = el('div','dxb'); body.append(grid);
    for (const bg of BADGES) { const got = REC.badge[bg.id], met = bg.need.some(id => REC.met[id]), who = id => (TRAINERS.find(t => t.id===id)||{}).name || '';
      const d = got ? new Date(got.at) : null, when = d ? `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}` : '';
      grid.append(el('div','dxbd'+(got?' got':''), `${badgeSVG(bg, !!got, 64)}<b>${got||met ? bg.name : '???'}</b><small>${got ? `${when} · ${who(got.by)}${got.mate?` & ${who(got.mate)}`:''}` : met ? `${bg.group} · 만났지만 아직 못 이겼어요` : bg.hint}</small>`)); }
    grid.append(el('div','dxbd soon', `<svg class="bdg" viewBox="0 0 40 40" width="64" height="64" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#3a4388" stroke-width="2" stroke-dasharray="4 3"/></svg><b>더 늘어날 예정</b><small>새 히든 보스가 생기면 여기에 뱃지 자리가 생겨요</small>`));
  }
  repaint = () => dex(tab); focusFirst(sc);
}

/* ---------- 타이틀 ---------- */
let mode = 1, lastPick = null, B = null, log;
function title() {
  BGM.play('title');
  cancel = null; show('title'); const n = $('#title nav'), g = {}; let first = true;
  const lab = () => `소리 ${opt.sound?'켜짐':'꺼짐'}`, items = [['1대1','go',() => wipe(() => pick(1))],['2대2','',() => wipe(() => pick(2))],['도감','',() => wipe(dex)],[lab,'set',b => { opt.sound = !opt.sound; saveOpt(); BGM.sync(); draw(); }]];
  const draw = () => { const at = g.cur ? [...n.children].indexOf(g.cur) : 0; n.innerHTML = ''; items.forEach(([s,c,f],i) => { const t = typeof s==='function'?s():s, z = [3,3,2,2][i], w = wide?[Math.min(230,W*.36),Math.min(206,W*.32),Math.min(176,W*.28),150][i]:[W*.66,W*.58,W*.48,150][i], h = wide?[54,44,38,32][i]:[54,48,44,40][i]; const b = el('button','pl '+c,`<span>${t}</span>`); b.style.cssText = `width:${w}px;height:${h}px;margin-right:${wide?i*21:i*14}px`; b.onclick = () => { SFX.ok(); f(b); }; n.append(b); skin(b,w,h,label(t,z),g,i===at);
      if (first && !still) b.animate([{translate:'120% 0'},{translate:'0 0'}],{duration:260,delay:160+i*60,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'backwards'}); }); };
  const art = () => { const cv = $('#title canvas'); SK.on(cv,W,H,() => { SK.pic([[0,0],[W,0],[W,H],[0,H]],'city',W*.72,H*.34); const x1 = wide?W*.64:W*1.3, x2 = wide?W*.41:W*1.0, hh = wide?H:H*.60, p = wide ? [[0,0],[x1+12,0],[x2+12,H],[0,H]] : [[0,0],[W,0],[W,hh-46],[0,hh+10]]; p.inner = wide ? [[0,0],[x1,0],[x2,H],[0,H]] : [[0,0],[W,0],[W,hh-58],[0,hh-4]]; SK.B.slab(p,INK.cb,H*.12,42,INK.cb2);
      const by = wide?H*.83:hh-30; SK.poly([[0,by],[W,by-(wide?H*.24:52)],[W,by-(wide?H*.18:40)],[0,by+(wide?H*.085:14)]],INK.lm); });
    // 글씨 위치는 left/top만 따로 넣음. style.cssText로 덮으면 SK.on이 넣은 width/height가 지워져 고해상도 화면(PC)에서 글씨가 배로 커졌음
    const l = $('#title .lt'), z = Math.max(4,Math.min(wide?8:7,Math.floor(Math.min(wide?W*.40:W*.62,(wide?H:hh2())*.72)/27))); l.innerHTML = ''; [['단판',0],['승부',2]].forEach(([s,seed],i) => { const c = document.createElement('canvas'), w = SK.lettersW(s,z)+30, h = 12*z+z*3+44; SK.on(c,w,h,() => SK.letters(s,8,z*2+10,z,seed)); c.style.left = `${(wide?W*.045:W*.10)+i*z*7}px`; c.style.top = `${(wide?H*.055:50)+i*(13.5*z+8)}px`; l.append(c); if (first && !still) c.animate([{translate:'-120% 0'},{translate:'0 0'}],{duration:320,delay:60+i*110,easing:'cubic-bezier(.2,1.3,.4,1)',fill:'backwards'}); }); };
  const hh2 = () => H*.60; repaint = () => { art(); draw(); first = false; }; repaint(); focusFirst(n);
}

/* ---------- 캐릭터 선택 ----------
   카드를 누르면 빈 자리부터 채우고, 고른 카드를 다시 누르면 취소함.
   slots: 1대1 [나, 상대] / 2대2 [나, 파트너, 상대1, 상대2]. 앞을 비워도 뒤가 당겨지지 않음(파트너가 저절로 '나'가 되면 헷갈림). */
let slots = [], lastFoes = '';
/* 선택 화면 뒤 배경을 흐리고 어둡게 함. 카드·이름판이 먼저 읽히게 하려는 것. 캔버스 픽셀 단위로 처리하므로 기기 배율(R)만큼 흐림 폭을 키움 */
const soften = c => { const k = c.canvas.width/W; c.save(); c.setTransform(1,0,0,1,0,0); c.filter = `blur(${Math.round(2*k)}px)`; c.drawImage(c.canvas,0,0); c.filter = 'none'; c.fillStyle = 'rgba(10,14,46,.45)'; c.fillRect(0,0,c.canvas.width,c.canvas.height); c.restore(); };
/* 상대 자리 채우기. 2대2는 같은 소속 둘을 먼저 찾고(사용자 요청), 없으면 아무나. 짝이 여럿이면 직전과 다른 짝이 나오게 함 */
function foePick(left, s, half) {
  const g = id => TRAINERS.find(t => t.id===id).group, rnd = a => a[Math.floor(Math.random()*a.length)], fixed = s.slice(half).find(Boolean);
  if (s.length-half===1) { const o = left.filter(i => i!==lastFoes); s[half] = rnd(o.length?o:left); lastFoes = s[half]; return; }
  if (fixed) { const same = left.filter(i => g(i)===g(fixed)); s[s.indexOf(null,half)] = rnd(same.length?same:left); return; }
  const pairs = left.flatMap((a,i) => left.slice(i+1).filter(b => g(a)===g(b)).map(b => [a,b])), all = pairs.length ? pairs : left.flatMap((a,i) => left.slice(i+1).map(b => [a,b])), fresh = all.filter(p => p.slice().sort().join()!==lastFoes), p = rnd(fresh.length?fresh:all);
  lastFoes = p.slice().sort().join(); if (Math.random()<.5) p.reverse(); s[half] = p[0]; s[half+1] = p[1];
}
/* 대사 고르기. 특정 상대에게 하는 말(to)이 있으면 그걸 먼저 쓰고, 여러 개 적어 두면 무작위로 하나 */
function lineOf(t, k, others = []) { const l = t.lines||{}; if (B && B.double && l[k+'2']) k += '2';   // win2처럼 뒤에 2가 붙은 대사는 2대2에서 먼저 씀
  const hit = others.map(o => l.to && l.to[o.id] && l.to[o.id][k]).find(Boolean), v = hit || l[k]; return Array.isArray(v) ? v[Math.floor(Math.random()*v.length)] : v || ''; }
function pick(m, keep) {
  BGM.play('title');   // 전투 중 일시 정지·결과 화면에서 넘어와도 배틀 음악이 이어지지 않게 선택 화면은 늘 타이틀 음악(타이틀에서 오면 끊김 없이 이어짐)
  mode = m; show('select'); if (!keep) slots = Array(m===1?2:4).fill(null);
  const names = m===1 ? ['나','상대'] : ['나','파트너','상대 1','상대 2'], half = slots.length/2;
  // 들어오는 전환(0.64초)이 끝나기 전에 뒤로·Esc를 누르면 예전엔 cancel만 지워지고 전환은 무시돼서 그 뒤로 Esc가 안 먹었음. 전환이 끝날 때까지 기다렸다가 나감
  cancel = $('#back').onclick = async () => { SFX.no(); cancel = null; while (wiping) await new Promise(r => setTimeout(r,30)); wipe(title); };
  const box = $('#cards'); let rolling = false; const grp = {on:b => info(TRAINERS.find(t => t.id===b.dataset.id))};
  /* 도장 찍히는 움직임: 위에서 크게(1.45배) 내려와 0.11초에 닿고, 0.94까지 살짝 눌렸다가 1로 돌아옴. 다 해서 0.2초.
     inked에 '누가 몇 번째 자리로 찍혔나'를 기억해서, 탭을 바꿔 카드를 다시 그려도 또 찍히지 않음. 움직임 줄이기면 바로 찍힘 */
  const inked = {}, inkK = (id, at, b) => { if (inked[id]?.at !== at) inked[id] = {at, t0: performance.now()}; const e = still ? 1e9 : performance.now()-inked[id].t0;
    if (e >= 200) return {s:1, a:1}; requestAnimationFrame(() => b.isConnected && b.paint());
    if (e < 110) { const u = e/110; return {s:1.45-.51*u*u, a:Math.min(1,u*2.2)}; } const u = (e-110)/90; return {s:.94+.06*Math.sin(u*Math.PI/2), a:1}; };
  const pool = TRAINERS.filter(t => !t.secret);      // 숨은 캐릭터(secret)는 카드로 안 보임. 2대2 상대 무작위에서만 나옴
  const showPick = {};
  const info = t => { const cv = $('#select>canvas'), n = partyFor(t, mode===2); SK.on(cv,W,H,() => { SK.pic([[0,0],[W,0],[W,H],[0,H]],placeOf(t),W*.8,H*.4); soften(SK.G.c);
    const R = wide?W*.56:W, x2 = wide?W*.40:W, h = wide?H:Math.max(158,H*.37), a = wide?[[0,0],[R,0],[x2,H],[0,H]]:[[0,0],[W,0],[W,h-26],[0,h]], yb = wide?H*.40:h*.44; SK.poly(SK.move(a,wide?12:0,wide?0:10),INK.nv); SK.poly(SK.move(a,wide?6:0,wide?0:5),INK.lm); SK.pic(a,placeOf(t),wide?W*.24:W*.5,wide?H*.24:h*.3);
    const e = y => wide?R+(x2-R)*y/H:W, lo = wide?[[0,yb+24],[e(yb-6),yb-6],[x2,H],[0,H]]:[[0,yb+14],[W,yb-10],[W,h-26],[0,h]]; SK.poly(lo,INK.nv); SK.poly(lo,'#24308a',SK.dots(9,(x,y) => (y-yb)/(wide?46:60)));
    const z = SK.lettersFit(t.name,wide?W*.38:W*.52,wide?(H>330?5:4):3), y = yb-(wide?z*4:z*3); SK.letters(t.name,wide?18:12,y,z); const y2 = y+12*z+(wide?24:16), pt = PLACES[placeOf(t)][0];
    SK.text(t.group,18,y2,INK.lm,{kx:.2}); if (wide) SK.text(pt,18,y2+17,INK.pp,{f:'r',kx:.2}); const c0 = 18, cw = wide?Math.min(116,W*.18):Math.floor((W-24)/3), cn = wide?2:3, y3 = wide?y2+40:y2+20;
    n.forEach((q,i) => { const s = SPECIES[q.sp], X = c0+(i%cn)*cw, Y = y3+Math.floor(i/cn)*(wide?19:18); SK.poly(SK.par(X-3,Y-2,16,15),SK.tcol(s.types[0])); SK.icon(s.types[0],X+7,Y+5.5,1,INK.pp); SK.text(s.name+(q.shiny?'★':''),X+18,Y,q.shiny?INK.lm:INK.pp,{f:'r'}); });
    // 엔트리 중 하나를 무작위로 골라 판 오른쪽에 스티커로 붙임. 캐릭터마다 이 화면에 있는 동안은 고정(showPick)
    const q = n[showPick[t.id] ??= Math.floor(Math.random()*n.length)], sp = SPECIES[q.sp], im = sticker({dex:sp.dex,g:q.g,shiny:q.shiny}, () => { if (box.dataset.t===t.id) info(t); });
    if (im) { const room = wide ? Math.min(H*.5, e(yb)-c0-SK.lettersW(t.name,z)-30) : Math.min(h*.62, W*.4), zz = Math.max(1, Math.min(2, Math.floor(room/Math.max(im.width,im.height*.9)))), iw = im.width*zz, ih = im.height*zz,
        bx = Math.round(wide ? e(y2)-iw-16 : W-iw-12), by = Math.round((wide ? y2+14 : y3-4)-ih); SK.G.c.imageSmoothingEnabled = false; SK.G.c.drawImage(im, bx, Math.max(wide?34:40, by), iw, ih); }
    else if (stickerBad({dex:sp.dex,g:q.g,shiny:q.shiny})) { const r = wide?20:18; SK.B.token({types:sp.types}, r, Math.round(wide ? e(y2)-r*1.2-10 : W-r*1.3-12), Math.round(Math.max(wide?34:40, (wide ? y2-20 : y3-4)-r*2.4)+r*1.2)); } }); box.dataset.t = t.id; };
  let tab = '전체';
  /* 트레이너의 주/보조 타입: 직접 적은 types가 있으면 그것, 없으면 엔트리에서 많이 나온 순(포켓몬의 첫 타입 2점, 둘째 1점) */
  const trainerTypes = t => { if (t.types) return t.types; const n = {}; for (const m of partyFor(t, mode===2)) SPECIES[m.sp].types.forEach((ty,i) => n[ty] = (n[ty]||0)+(i?1:2)); return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,2); };
  /* 소개 줄바꿈: 직접 넣은 \n은 그대로 지키고, 나머지는 띄어쓰기 단위로만 끊음(한국어 어절이 중간에서 안 잘리게).
     한 어절이 칸보다 길 때만 글자 단위로 끊음 */
  const wrapW = (s,max,o) => { const out = []; for (const para of String(s).split('\n')) { let cur = ''; for (let wd of para.split(' ')) {
      while (SK.width(wd,o) > max) { let k = wd.length; while (k > 1 && SK.width(wd.slice(0,k),o) > max) k--; if (cur) { out.push(cur); cur = ''; } out.push(wd.slice(0,k)); wd = wd.slice(k); }
      const nx = cur ? cur+' '+wd : wd; if (cur && SK.width(nx,o) > max) { out.push(cur); cur = wd; } else cur = nx; }
    out.push(cur); } return out; };
  // 칸에 들어가는 줄 수를 넘으면 마지막 줄 끝을 '…'로 줄임
  const clip = (ls,n,max,o) => { if (ls.length <= n) return ls; const r = ls.slice(0,n); let t = r[n-1]; while (t && SK.width(t+'…',o) > max) t = t.slice(0,-1); r[n-1] = t.replace(/\s+$/,'')+'…'; return r; };
  /* 넘길 것이 더 있으면 탭은 오른쪽, 카드는 아래쪽을 흐리게 해서 알려 줌. 마우스 휠로 탭을 옆으로 넘김 */
  /* 소속 탭이 넘칠 때: 양 끝 화살표(‹ ›) 버튼, 마우스로 끌어서 넘기기, 휠. 끈 거리가 6px을 넘으면 그 클릭은 탭 선택으로 치지 않음 */
  const edges = () => { const tb = $('#tabs'), cd = box; if (!tb) return; const S = $('#select');
    let L = $('#tabL'), Rb = $('#tabR'); if (!L) { L = el('button','bt tabarrow','‹'); L.id = 'tabL'; Rb = el('button','bt tabarrow','›'); Rb.id = 'tabR'; L.setAttribute('aria-label','앞 소속'); Rb.setAttribute('aria-label','뒤 소속'); S.append(L, Rb); }
    const step = d => { SFX.move(); tb.scrollBy({left:d*tb.clientWidth*.7, behavior: still ? 'auto' : 'smooth'}); };
    L.onclick = () => step(-1); Rb.onclick = () => step(1);
    const f = () => { const more = tb.scrollLeft+tb.clientWidth < tb.scrollWidth-2, less = tb.scrollLeft > 2; tb.classList.toggle('more', more); tb.classList.toggle('less', less); cd.classList.toggle('more', cd.scrollTop+cd.clientHeight < cd.scrollHeight-2);
      const r = tb.getBoundingClientRect(), sr = S.getBoundingClientRect(), k = sr.width/S.offsetWidth || 1, top = (r.top-sr.top)/k, h = r.height/k;
      L.hidden = !less; Rb.hidden = !more; L.style.cssText = `top:${top}px;height:${h}px;left:${(r.left-sr.left)/k-2}px`; Rb.style.cssText = `top:${top}px;height:${h}px;left:${(r.right-sr.left)/k-24}px`; };
    tb.onscroll = cd.onscroll = f; tb.onwheel = e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tb.scrollLeft += e.deltaY; e.preventDefault(); } };
    let drag = null; tb.onpointerdown = e => { if (e.pointerType!=='mouse' || e.button) return; drag = {x:e.clientX, s:tb.scrollLeft, moved:false}; };
    tb.onpointermove = e => { if (!drag) return; const dx = e.clientX-drag.x; if (Math.abs(dx)>6) drag.moved = true; if (drag.moved) { const k = S.getBoundingClientRect().width/S.offsetWidth || 1; tb.scrollLeft = drag.s - dx/k; } };
    tb.onpointerup = tb.onpointerleave = () => { if (drag && drag.moved) { tb.dataset.dragged = '1'; setTimeout(() => delete tb.dataset.dragged, 0); } drag = null; };
    tb.addEventListener('click', e => { if (tb.dataset.dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
    const s = tb.querySelector('[aria-selected=true]'); if (s) s.scrollIntoView({inline:'nearest', block:'nearest'}); f(); };
  const build = () => { requestAnimationFrame(edges); box.innerHTML = ''; const cols = 2, cw = wide ? Math.floor((W*.58-56)/cols) : Math.floor((W-40)/cols), ch = wide ? 76 : 84;
  box.style.gridTemplateColumns = `repeat(${cols},${cw}px)`;
  // 소속 탭
  let tabs = $('#tabs'); if (!tabs) { tabs = el('div',''); tabs.id = 'tabs'; tabs.setAttribute('role','tablist'); $('#select').insertBefore(tabs, box); }
  const groups = ['전체', ...new Set(pool.map(t => t.group))]; tabs.innerHTML = '';
  for (const g of groups) { const b = el('button','bt tab', g); if (GROUP_COL[g]) b.style.setProperty('--gc', GROUP_COL[g]); b.setAttribute('role','tab'); b.setAttribute('aria-selected', g===tab); b.onclick = () => { tab = g; SFX.move(); b.scrollIntoView({inline:'center', block:'nearest', behavior: still ? 'auto' : 'smooth'}); for (const x of tabs.children) x.setAttribute('aria-selected', x.textContent===tab); for (const c of box.children) c.hidden = tab!=='전체' && c.dataset.g!==tab; }; tabs.append(b); }
  pool.forEach((t,i) => {
    const b = el('button','card tile', `<b>${t.name}</b><small>${t.group}</small><span class="tag"></span>`); b.dataset.id = t.id; b.dataset.g = t.group; b.hidden = tab!=='전체' && t.group!==tab; b.style.cssText = `width:${cw}px;height:${ch}px`; b.setAttribute('aria-description', t.party.map(p => SPECIES[p.sp].name).join(', '));
    b.onclick = () => { if (rolling) return; bump(b); const at = slots.indexOf(t.id), free = slots.indexOf(null);
      if (at>=0) { slots[at] = null; SFX.no(); } else if (free<0) return SFX.no(); else { slots[free] = t.id; SFX.pick(); if (!still) b.animate([{translate:'0 0'},{translate:'0 -6px'},{translate:'0 0'}],{duration:200,easing:'ease-out'}); } draw(); };
    const m0 = partyFor(t, mode===2)[0], s0 = SPECIES[m0.sp];
    box.append(b); skin(b,cw,ch,(x,y,w,h,q) => { const at = slots.indexOf(t.id), c = at<0?null:at<half?INK.sk:INK.rd, gc = GROUP_COL[t.group]||INK.pp;
      /* 승차권 카드(2026-12): 왼쪽 좁은 쪽지(소속 색)에 세로로 TRAINER PASS + 코드, 둥근 점 절취선, 위아래 반원 홈, 양 끝 우표 톱니. 본문은 크림색.
         코드 = 소속 이름+캐릭터 이름 글자마다 문자 코드 값을 더한 수. 이름(크게) 옆에 소속·별명 두 줄, 별명이 길어 안 들어가면 소속만 이름 옆·별명은 아랫줄.
         타입 스티커는 오른쪽 아래. 고르면 본문 안쪽에 팀 색 테두리 + 기울어진 도장, 글자는 연하게 */
      const X0 = x, Wc = x+w+Math.round(h*.28)-27-X0, R = (a,b,c2,d) => [[a,b],[a+c2,b],[a+c2,b+d],[a,b+d]], g = SK.G.c, SW = 24, nr = 2.2, kf = wide?1:1.08;
      const tc = c ? (c===INK.sk?'#2b6fd6':'#e0304f') : null; if (!tc) delete inked[t.id];
      const lum = (() => { const v = parseInt(gc.slice(1),16); return (.299*(v>>16&255)+.587*(v>>8&255)+.114*(v&255))/255; })(), ink = lum < .62 ? '#fff' : INK.nv;
      /* 표 모양(2026-12 개편): 우표처럼 짧은 두 변(왼쪽·오른쪽)에 반원 톱니, 절취선 위아래에 큰 반원 홈. 구멍을 지우개로 뚫지 않고
         테두리 경로 자체에 넣어서, 마우스를 올렸을 때 노란 테두리도 같은 모양을 따라감(예전엔 사각 노란 테두리에 구멍이 뚫려 회색 점이 드러났음) */
      const rn = 4.2, rs = 2.4, sp = 8.5, ns = Math.max(3, Math.round((h-6)/sp)), st = (h-6)/ns;
      const tk = (dx, dy) => { const P = new Path2D(), a = X0+dx, b = y+dy, cx = a+SW, r = a+Wc;
        P.moveTo(a, b); P.arc(cx, b, rn, Math.PI, 0, true); P.lineTo(r, b);
        for (let k=0;k<ns;k++) { const c = b+3+st*(k+.5); P.lineTo(r, c-rs); P.arc(r, c, rs, -Math.PI/2, Math.PI/2, true); } P.lineTo(r, b+h);
        P.arc(cx, b+h, rn, 0, Math.PI, true); P.lineTo(a, b+h);
        for (let k=ns-1;k>=0;k--) { const c = b+3+st*(k+.5); P.lineTo(a, c+rs); P.arc(a, c, rs, Math.PI/2, -Math.PI/2, true); } P.closePath(); return P; };
      const shape = tk(0,0);
      // 그림자: 같은 모양을 오른쪽 아래로 밀고, 표의 홈·톱니 자리는 지움(안 지우면 구멍마다 남색 점이 박혀 보임)
      g.save(); g.fillStyle = INK.nv; g.fill(tk(3,3)); g.globalCompositeOperation = 'destination-out'; g.beginPath();
      for (const yy of [y, y+h]) { g.moveTo(X0+SW+rn+.6, yy); g.arc(X0+SW, yy, rn+.6, 0, Math.PI*2); }
      for (let k=0;k<ns;k++) { const c = y+3+st*(k+.5); for (const xx of [X0, X0+Wc]) { g.moveTo(xx+rs+.6, c); g.arc(xx, c, rs+.6, 0, Math.PI*2); } } g.fill(); g.restore();
      if (q) { g.save(); g.strokeStyle = INK.lm; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(shape); g.restore(); }   // 고를 수 있는 표 위에 올리면 표 모양 그대로 노란 테두리
      g.save(); g.clip(shape); SK.poly(R(X0,y,SW,h),gc); SK.poly(R(X0+SW,y,Wc-SW,h),q?'#fffbe8':'#f1ead6'); g.restore();
      // 절취선: 둥근 점선(참고: 영화표). 홈 사이만 그림
      g.save(); g.fillStyle = 'rgba(20,26,77,.42)'; for (let yy = y+rn+3; yy <= y+h-rn-3; yy += 3.4) { g.beginPath(); g.arc(X0+SW, yy, .75, 0, Math.PI*2); g.fill(); } g.restore();
      if (tc) { SK.poly(R(X0+SW+1,y+1,Wc-SW-2,2),tc); SK.poly(R(X0+SW+1,y+h-3,Wc-SW-2,2),tc); SK.poly(R(X0+SW+1,y+1,2,h-2),tc); SK.poly(R(X0+Wc-3,y+1,2,h-2),tc); }
      // 쪽지 글자: 아래에서 위로 읽는 세로쓰기 두 줄. TRAINER PASS는 숫자 길이에 맞춰 크기를 정함
      const code = String([...(t.group+t.name)].reduce((s,ch) => s+ch.codePointAt(0), 0));
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.font = `700 ${7.4*kf}px G`; g.letterSpacing = '1px'; const nW = g.measureText(code).width;
      g.translate(X0+SW/2+3.6, y+h/2); g.rotate(-Math.PI/2); g.fillText(code, 0, 0); g.restore();
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.globalAlpha = .72; g.font = '400 10px G'; g.letterSpacing = '0px'; const tW = g.measureText('TRAINER PASS').width; g.font = `400 ${10*nW/tW}px G`;
      g.translate(X0+SW/2-4, y+h/2); g.rotate(-Math.PI/2); g.fillText('TRAINER PASS', 0, 0); g.restore();
      // 이름·소속·별명. 별명이 없거나 아직 안 받았으면('') 그 줄을 비워 둠
      const L0 = X0+SW+7, Rm = X0+Wc-7, fn = 19*kf, nTop = y+8, nBase = nTop+fn*.88, fg = 6.4*kf, fa = 8.2*kf, fd = 8.4*kf, lh = 12*kf;
      const al = t.alias || null, cA = tc ? '#c9c3b1' : t.alias ? '#5c6396' : '#c9c0a8', cG = tc ? '#c9c3b1' : '#8a8169', cD = tc ? '#c9c3b1' : '#5a5444';
      SK.text(t.name, L0, nTop, INK.nv, {f:'b', fs:fn}); const nw = SK.width(t.name,{f:'b',fs:fn}), sx2 = L0+nw+5;
      const two = al !== null && sx2 + SK.width(al,{f:'r',fs:fa}) <= Rm;
      let dTop;
      if (two) { SK.text(al, sx2, nBase-fa*.88, cA, {f:'r', fs:fa}); SK.text(t.group, sx2, nBase-fa-.8-fg*.88, cG, {f:'r', fs:fg}); dTop = y+31*kf; }
      else { SK.text(t.group, sx2, nBase-fg*.88, cG, {f:'r', fs:fg}); if (al !== null) { const aw = Rm-L0, aL = clip(wrapW(al, aw, {f:'r', fs:fa}), 1, aw, {f:'r', fs:fa}); SK.text(aL[0], L0, y+29*kf, cA, {f:'r', fs:fa}); dTop = y+42*kf; } else dTop = y+31*kf; }
      // 타입 스티커: 오른쪽 아래. 설명은 스티커와 겹치지 않는 폭 안에서 칸에 들어가는 줄만큼
      const tt = trainerTypes(t); if (tt[1]) SK.B.token({types:[tt[1]]}, 7, X0+Wc-28, y+h-12); SK.B.token({types:[tt[0]]}, 9, X0+Wc-15, y+h-17);
      const dw = Wc-SW-7-28, dmax = Math.max(0, Math.floor((y+h-5-dTop)/lh)), lines = t.desc && dmax>0 ? clip(wrapW(t.desc, dw, {f:'r', fs:fd}), dmax, dw, {f:'r', fs:fd}) : [];
      lines.forEach((s,k) => SK.text(s, L0, dTop+k*lh, cD, {f:'r', fs:fd}));
      if (tc) { const s = names[at], fs = 14, sw = SK.width(s,{f:'b',fs})+16, sx = X0+SW+9, sy = y+33*kf, sh = fs+11, box = (a,b,w2,h2,t) => { SK.poly(R(a,b,w2,t),tc); SK.poly(R(a,b+h2-t,w2,t),tc); SK.poly(R(a,b,t,h2),tc); SK.poly(R(a+w2-t,b,t,h2),tc); }; const sd2 = [...t.id].reduce((a,ch)=>a*31+ch.charCodeAt(0)>>>0,3), ang = -(5 + sd2%7)*Math.PI/180, cx = sx+sw/2, cy = sy+sh/2; const k = inkK(t.id, at, b); g.save(); g.translate(cx,cy); g.rotate(ang); g.scale(k.s,k.s); g.translate(-cx,-cy); g.globalAlpha = .82*k.a; box(sx,sy,sw,sh,2); box(sx+3,sy+3,sw-6,sh-6,1); SK.text(s, sx+sw/2, sy+4, tc, {a:.5, f:'b', fs}); g.restore(); }   // 설명 칸 위에 찍은 도장. 속이 비어 설명이 비침. 기울기는 id로 고정(5~11도)
      }, grp, (box.dataset.t||pool[0].id)===t.id);
  }); if (!grp.cur) { grp.cur = box.firstChild; box.firstChild.paint(); } info(TRAINERS.find(t => t.id===grp.cur.dataset.id));
  for (const [id,s0] of [['back','뒤로'],['all','랜덤 매치'],['rand','상대 무작위'],['go','승부 시작']]) { const b = $('#'+id), lab = () => id==='rand' ? randLabel() : s0, s = s0, w = id==='back'?64:wide?Math.min(122,W*.2):W*.29, h = id==='back'?26:wide?34:42; b.innerHTML = `<span>${s}</span>`; b.style.width = w+'px'; b.style.height = h+'px'; const g = {}; skin(b,w,h,(x,y,w,h,q,o) => { const go = id==='go'&&!o; if (go) { SK.poly(SK.move(SK.par(x,y,w,h),4,4),INK.nv); SK.poly(SK.par(x,y,w,h),q?INK.lm:INK.rd); } else SK.B.plate(x,y,w,h,q&&!o,o); SK.text(lab(),x+w/2+h*.14,y+h/2-6,go?INK.nv:q&&!o?INK.lm:o?INK.offt:INK.nv,{a:.5,kx:.2}); },g); b.onpointerleave = b.onblur = () => { g.cur = null; b.paint(); }; } };
  const draw = () => {
    for (const b of box.children) { const i = slots.indexOf(b.dataset.id); b.dataset.s = i<0?'':i<half?'us':'foe'; b.setAttribute('aria-pressed',i>=0); b.querySelector('.tag').textContent = i<0?'':names[i]; b.paint(); }
    // 안내 문구는 넓은 화면에서 탭과 겹치지 않게 짧게 씀
    const free = slots.indexOf(null); $('#ask').textContent = free<0 ? (slots.some(id => (TRAINERS.find(t => t.id===id)||{}).secret) ? '상대는 비밀! 준비 완료' : '준비 완료!') : m===1 ? (free?'상대는 누구?':'누구로 할까?') : free ? `${names[free]}${['','는','은','는'][free]} 누구?` : '누구로 할까?';
    const rl = randLabel(); $('#rand').firstChild.textContent = rl; $('#rand').setAttribute('aria-disabled', partnerTurn() ? !slots[0] : slots.slice(0,half).includes(null)); $('#go').setAttribute('aria-disabled', free>=0); $('#rand').paint(); $('#go').paint();
  };
  // 카드를 누르면 살짝 눌렸다 튀어 오름(도장 찍는 느낌). 회전은 도트가 깨져서 안 씀. 움직임 줄이기면 생략
  const bump = b => { const c = b.querySelector('canvas.sk'); if (still || !c) return; c.animate([{translate:'0 0', scale:'1'},{translate:'2px 4px', scale:'.96'},{translate:'0 -3px', scale:'1.03'},{translate:'0 0', scale:'1'}],{duration:260, easing:'cubic-bezier(.3,1.4,.5,1)'}); };
  // 무작위 버튼: 2대2에서 파트너 자리가 비어 있으면 '파트너 무작위', 아니면 '상대 무작위'
  const partnerTurn = () => m===2 && !slots[1], randLabel = () => partnerTurn() ? '파트너 무작위' : '상대 무작위';
  // 카드 위로 하이라이트를 몇 번 돌려 고르는 느낌을 냄(움직임 줄이기 켜면 생략)
  const roll = async cards => { if (still || !cards.length) return; for (let i=0;i<9;i++) { const c = cards[i%cards.length], o = grp.cur; grp.cur = c; o.paint(); c.paint(); grp.on(c); SFX.move(); await new Promise(r => setTimeout(r,45+i*9)); } };
  $('#rand').onclick = async () => {
    if (rolling) return SFX.no();
    if (partnerTurn()) {                                                    // 2대2에서 '나'만 골랐으면 파트너부터 무작위로 정함
      if (!slots[0]) return SFX.no(); rolling = true; const left = pool.map(t => t.id).filter(i => !slots.includes(i)), cards = [...box.children].filter(b => left.includes(b.dataset.id));
      await roll(cards); slots[1] = left[Math.floor(Math.random()*left.length)]; rolling = false; SFX.pick(); if (!$('#select').hidden) draw(); return; }
    if (slots.slice(0,half).includes(null)) return SFX.no();
    const one = m===2 && slots.slice(half).filter(Boolean).length===1;      // 상대 한 명만 골라 뒀으면 그 사람은 두고 짝만 정함
    rolling = true; if (!one) slots.fill(null,half); draw(); const left = pool.map(t => t.id).filter(i => !slots.includes(i)), cards = [...box.children].filter(b => left.includes(b.dataset.id));
    await roll(cards);
    if (one || !secretFoe(m)) foePick(left, slots, half);
    rolling = false; SFX.pick(); if (!$('#select').hidden) draw();
  };
  /* 히든 보스를 상대로 넣어 봄. 2대2: 같은 소속 secret 둘(solo 아닌 것), 1대1: solo 보스 하나(내 캐릭터와 같은 사람이면 안 나옴). 넣었으면 true */
  /* 히든 보스를 상대로 넣어 봄. 2대2: 같은 소속 secret 둘(solo 아닌 것), 1대1: solo 보스 하나(내 캐릭터와 같은 사람이면 안 나옴). 넣었으면 true
     방금 나온 히든(lastHid)은 다른 히든이 나올 때까지 등장 확률이 CONFIG.repeatMul배로 내려감. 브라우저에 기억해 둬서 새로 켜도 이어짐 */
  const secretFoe = m => {
    let last = ''; try { last = localStorage.getItem('duel-lasthid')||''; } catch {}
    const hit = (key, rate) => Math.random() < rate*(key===last ? (CONFIG.repeatMul??.3) : 1), mark = key => { try { localStorage.setItem('duel-lasthid', key); } catch {} };
    // 2대2: 히든 짝마다 따로 확률을 굴림(CONFIG.pairRate[소속], 없으면 .base). 순서는 매번 섞어서 먼저 걸린 짝이 나옴
    if (m===2) { const hide = TRAINERS.filter(t => t.secret && !t.solo), gs = [...new Set(hide.map(t => t.group))].filter(g => hide.filter(t => t.group===g).length>=2).sort(() => Math.random()-.5);
      for (const gp of gs) { const pair = hide.filter(t => t.group===gp).map(t => t.id), key = pair.slice().sort().join(), PR = CONFIG.pairRate||{};
        if (hit(key, PR[gp] ?? PR.base ?? .1)) { const p = pair.sort(() => Math.random()-.5).slice(0,2); slots[half] = p[0]; slots[half+1] = p[1]; lastFoes = p.slice().sort().join(); mark(key); return true; } }
      return false; }
    const me = TRAINERS.find(t => t.id===slots[0])||{}, solo = TRAINERS.filter(t => t.secret && t.solo && t.name!==me.name);
    if (!solo.length) return false; const t = solo[Math.floor(Math.random()*solo.length)];
    if (hit(t.id, CONFIG.soloRate||0)) { slots[half] = t.id; lastFoes = t.id; mark(t.id); return true; } return false;
  };
  /* 랜덤 매치(완전 무작위): 나(와 파트너)부터 상대까지 전부 다시 뽑음. 상대 쪽은 '상대 무작위'와 같은 규칙(같은 소속 우선, 비밀 짝 확률 포함) */
  $('#all').onclick = async () => {
    if (rolling) return SFX.no();
    rolling = true; slots.fill(null); draw(); const ids = pool.map(t => t.id), cards = [...box.children];
    await roll(cards);
    for (let k=0;k<half;k++) { const left = ids.filter(i => !slots.includes(i)); slots[k] = left[Math.floor(Math.random()*left.length)]; }
    const left = ids.filter(i => !slots.includes(i));
    if (!secretFoe(m)) foePick(left, slots, half);
    rolling = false; SFX.pick(); if (!$('#select').hidden) { draw(); const me = [...box.children].find(b => b.dataset.id===slots[0]); if (me) { const o = grp.cur; grp.cur = me; o && o.paint(); me.paint(); grp.on(me); me.scrollIntoView({block:'nearest'}); } }
  };
  $('#go').onclick = () => { if (wiping || rolling || slots.includes(null)) return SFX.no(); SFX.ok(); cancel = null; repaint = null; lastPick = [slots.slice(0,half), slots.slice(half)]; wipe(() => run(lastPick)); };
  repaint = () => { build(); draw(); }; repaint(); focusFirst(box);
}

/* ---------- 배치 ----------
   평소(phase 없음): 모두 제자리에 섬.
   명령을 고를 때(cmd): 캐릭터 이름판이 앞에 서고 옆에 명령 4개가 펼쳐짐. 포켓몬은 뒤로 물러남.
   기술을 고를 때(move): 이름판이 빠지고 내 포켓몬이 앞으로 나와 옆에 기술 4개가 펼쳐짐.
   rows()가 자리 좌표를 계산함. 화면비별로 값이 달라서 배치를 바꾸면 가로·세로·2대2를 다 찍어 볼 것(look.py) */
const key = p => `${p.s}${p.k}`, v = p => V[key(p)];
const LH = () => wide?46:52;                                             // 아래 대사 띠 높이
const rows = () => { const base = H-LH()-10; if (wide) { const top = Math.max(92,base-(H>340?186:158)); return {top, h:(base-top)}; } const h = Math.min(4*48+30,base-H*.44), top = base-h; return {top, h}; };      // 판 4개가 들어갈 자리
function spots() {      // [가운데 x, 발 위치 y, 크기, 표 왼쪽 x, 표 위 y, 표 너비]
  /* 화면 비율 보정 z: 기준(가로 560×300, 세로 320×560)보다 화면이 높으면(정사각에 가까운 창) 포켓몬을 그만큼 키움.
     크기를 고정 px로 두면 높은 창에서 배경만 커지고 포켓몬이 작아 보였음. 상대 쪽은 멀리 있어 작아 보이니 조금 더 키움(×1.08) */
  const z = wide ? Math.max(1, Math.min(1.6, H/300)) : Math.max(1, Math.min(1.35, H/560, W/320*1.1));
  const o = {}, c = phase==='cmd', f = phase==='move', D = B.double, r = rows().top, tw = D?(wide?Math.min(112,W*.18):Math.min(140,W/2-8)):(wide?146:150);
  if (c || f) {
    if (wide) { const s = Math.min((D?70:104)*Math.min(z,1.3),r-14), y = Math.max(s+10, CONFIG.spriteDir ? spriteK(s,false)*64+14 : 0, Math.min(r-2,D?92:122));
      if (!D) o['10'] = [W*.83,y,s,W*.83-s/2-tw-8,Math.max(24,y-s+14),tw];
      else { o['11'] = [W*.93,y,s,W*.93-s/2-tw,24,tw]; o['10'] = [W*.62,y,s,W*.62-s/2-tw,40,tw]; o['01'] = [10+tw+34,102,Math.min(44,H*.15),10,52,tw]; }
      const s0 = Math.min(150,H*.42); o['00'] = [W*.19,c?-20:H-50,s0,12,H-53,Math.min(200,W*.31)];
    } else { const t = slabP().top, s = Math.min(D?64:100,t-(D?84:46)); if (!D) o['10'] = [W*.78,Math.min(t-2,H*.1+s+16),s,W*.78-s/2-tw-6,62,tw]; else { o['10'] = [W*.25,t-1,s,6,62,tw]; o['11'] = [W*.75,t-1,s,W-tw-10,62,tw]; }
      const q = slabP(), h = q.bot-q.top, s0 = Math.min(D?92:120,h-4); o['00'] = [W*.21,c?-20:q.bot-6,s0,W*.42,q.bot-44,W*.5]; if (D) { o['01'] = [-40,q.bot,40,W*.42,q.top+(h>96?18:8),W*.5]; } }
  } else if (!D) { o['10'] = wide?[W*.74,H*.80,92*z*1.08]:[W*.72,H*.50,96*z]; o['00'] = wide?[W*.27,H*.855,112*z]:[W*.30,H*.78,116*z]; }
  else { o['10'] = wide?[W*.60,H*.79,74*z*1.08]:[W*.27,H*.47,72*z]; o['11'] = wide?[W*.86,H*.82,78*z*1.08]:[W*.75,H*.52,74*z]; o['00'] = wide?[W*.14,H*.845,88*z]:[W*.28,H*.76,88*z]; o['01'] = wide?[W*.38,H*.86,82*z]:[W*.74,H*.80,80*z]; }
  for (const k in o) if (o[k].length<4) { const [x,y,s] = o[k], kk = CONFIG.spriteDir ? spriteK(s, k[0]==='0') : 0, top = kk ? y-kk*60 : y-s; o[k].push(Math.max(8,Math.min(W-tw-14,x-tw/2)),Math.max(wide?26:62,top-36),tw); }
  return o;
}
const slabP = () => { const r = rows().top, bot = r-10, h = Math.min(H>600?150:B.double?108:84,bot*.5); return {top:bot-h, bot}; };
/* 왼쪽 큰 종이: 명령 때는 이름(+소속 태그 옆에 별명), 기술 때는 고른 기술의 타입 색.
   세로 화면에서 별명이 포켓몬 이름표와 겹치면 큰 이름 위로 올림. 자리가 없으면 안 그림 */
let slabC = null;
function slab(c) {
  slabC = c || slabC || INK.cb; const cv = $('#slab'), T0 = B.sides[0][0].trainer, on1 = phase==='cmd'||phase==='move'; cv.toggleAttribute('data-on',on1); if (!on1) return;
  SK.on(cv,W,H,() => { const cmd = phase==='cmd', col = cmd?INK.cb:slabC; let p;
    if (wide) { const a = cmd?1:.86; p = [[0,H*.42],[W*.39*a,H*.21],[W*.515*(cmd?1:.91),H],[0,H]]; p.inner = [[0,H*.46],[W*.375*a,H*.255],[W*.487*(cmd?1:.905),H],[0,H]]; SK.B.slab(p,col,H*.42,40,cmd?INK.cb2:null); }
    else { const q = slabP(); p = [[0,q.top],[W,q.top-14],[W,q.bot-8],[0,q.bot+6]]; p.inner = [[0,q.top+7],[W,q.top-7],[W,q.bot-15],[0,q.bot-1]]; SK.B.slab(p,col,q.top-20,34,cmd?INK.cb2:null); }
    if (cmd && !T.img) { const q = wide?null:slabP(), mx = wide?W*.41:B.double?W*.38:W*.44, z = SK.lettersFit(T0.name,mx,wide?(H>330?5:4):3); if (wide) { const y = H-103; SK.poly(SK.par(12,y+16,SK.width(T0.group)+26,18),INK.pp); SK.text(T0.group,26,y+19,INK.nv,{kx:.2}); if (T0.alias) SK.text(T0.alias,SK.width(T0.group)+48,y+19,INK.lm,{kx:.2,f:'b'}); SK.letters(T0.name,20,y-12*z-6,z); } else { const y = (q.top+q.bot)/2-6*z-(q.bot-q.top>96?14:4); SK.letters(T0.name,10,y,z); if (q.bot-q.top>96 && SK.width(T0.group)<W*.42) { SK.text(T0.group,12,y+12*z+22,INK.lm,{kx:.2}); if (T0.alias && SK.width(T0.group)+26+SK.width(T0.alias,{f:'b'}) < W*.42-8) SK.text(T0.alias,SK.width(T0.group)+26,y+12*z+22,INK.pp,{kx:.2,f:'b'}); else if (T0.alias && y-16 > q.top+6) SK.text(T0.alias,12,y-16,INK.pp,{kx:.2,f:'b'}); } } } });
}
function place() {
  const o = spots();
  for (const k in V) { const q = V[k], [fx,fy,sz,tx,ty,tw] = o[k];
    q.x = Math.round(fx); q.feet = Math.round(fy); q.y = q.feet-sz/2; q.size = q.base = Math.round(sz); q.tagX = Math.round(tx); q.tagY = Math.round(ty); q.tw = Math.round(tw);
    q.mon.style.left = q.pad.style.left = q.x+'px'; q.mon.style.top = q.feet+'px'; q.pad.style.top = q.feet-3+'px'; q.mon.style.width = q.mon.style.height = q.size+'px'; q.pad.style.width = sz*1.1+'px'; const b = q.mon.firstChild; if (b && b.fit) b.fit(q.size); q.pad.style.opacity = phase && k==='00' ? 0 : 1; q.mon.style.opacity = phase==='cmd' && k==='00' ? 0 : 1;
    q.info.style.cssText = `width:${q.tw}px;left:${q.tagX}px;top:${q.tagY}px`; tag(q); q.info.querySelector('.pips').style.display = !wide && phase && k==='01' && H<=600 ? 'none' : ''; }
  if (T.img) T.img.style.cssText = `left:${wide?W*.04:8}px;top:${wide?H*.46:slabP().top}px;height:${wide?H*.4:slabP().bot-slabP().top}px;display:${phase==='cmd'?'block':'none'}`; slab();
  const l = $('#line'), side = wide && phase; l.style.cssText = `height:${LH()}px;left:${side?Math.round(W*(phase==='cmd'?.49:.445)):0}px`; const w = W-(side?Math.round(W*(phase==='cmd'?.49:.445)):0); SK.on(l.querySelector('canvas'),w,LH(),(w,h) => { SK.poly([[side?14:0,8],[w,2],[w,h],[0,h]],INK.lm); SK.poly([[side?14:0,11],[w,5],[w,h],[0,h]],INK.nv); });
}
/* 체력 표 */
function tag(q) {
  const cv = q.info.querySelector('.sk'), w = q.tw, h = 34, own = q.p.s===0 && q.p.k===0; SK.on(cv,w+30,h+34,() => { const x = 6, y = 20, p = SK.par(x,y,w-8,h), on = q.info.classList.contains('on'), al = q.p.s===0; SK.poly(SK.move(p,-4,4),al?INK.sk:INK.lm); SK.poly(p,INK.nv); const n = B.slot(q.p).trainer.name, lab = own?'':q.p.s?n:'파트너 '+n;
    const r = q.max?q.shown/q.max:1, num = q.max ? (q.p.s?Math.ceil(r*100)+'%':String(Math.round(q.shown))) : '', nm = q.info.querySelector('b').textContent, lw0 = lab?SK.width(lab)+30:0, z = SK.width(num,{s:2})+Math.max(SK.width(nm),lw0)<w-34?2:1;
    if (lab) { const lw = SK.width(lab)+16; SK.poly(SK.par(x+12,y-13,lw,16),al?INK.sk:INK.pp); SK.text(lab,x+22,y-11,INK.nv,{kx:.2}); }
    SK.text(nm,x+14,y+6,INK.pp,{kx:.2}); SK.text(num,x+w-6,y+(z>1?-3:6),r<=.2?INK.rd:INK.lm,{s:z,a:1,kx:.2,...(z>1?{ol:INK.nv,on:2}:{})}); const bw = w-28; SK.poly(SK.par(x+8,y+h-11,bw,6),'#33418f'); if (q.ghost>q.shown) SK.poly(SK.par(x+8,y+h-11,bw*q.ghost/q.max,6),INK.pp); SK.poly(SK.par(x+8,y+h-11,bw*r,6),r>.5?INK.sk:r>.2?INK.lm:INK.rd); }); }
function setFocus(k, ph = null) { if (focusKey===k && phase===ph) return; focusKey = k; phase = ph; for (const x in V) V[x].info.classList.toggle('on', x===k); place(); }
function setup() {
  const f = $('#field'); f.innerHTML = ''; $('#ui').innerHTML = ''; V = {}; log = []; focusKey = phase = null; scenery();
  const me = B.sides[0][0].trainer; T = {img:null};
  if (CONFIG.trainerDir) { const i = new Image(); i.alt = me.name; i.className = 'who'; i.onload = () => { T.img = i; f.append(i); place(); }; i.src = `${CONFIG.trainerDir}/${me.id}_back.png`; }
  for (const p of B.positions().sort((a,b) => b.s-a.s || a.k-b.k)) {
    const pad = el('div','pad move'), mon = el('div','mon move');
    const info = el('div','info move',`<canvas class="sk"></canvas><div class="n rd"><b></b><span class="num"></span></div><span class="pips"></span><span class="st" hidden></span>`); info.hidden = pad.hidden = true;
    f.append(pad, mon); V[key(p)] = {p, pad, mon, info, max:0, shown:0, ghost:0};
  }
  for (const k in V) f.append(V[k].info);
  place();
}
/* 체력: 줄어든 만큼 흰 자국(ghost)이 남았다가 따라옴 */
function setHp(q, hp) {
  const from = q.hp==null ? hp : q.shown, g0 = Math.max(q.ghost,from); q.hp = hp; q.info.querySelector('.num').textContent = q.p.s ? Math.ceil(hp/q.max*100)+'%' : `${hp}/${q.max}`; const id = q.tw_ = (q.tw_||0)+1;
  if (still || from===hp) { q.shown = q.ghost = hp; return tag(q); } const t0 = performance.now();
  const go = () => { if (q.tw_!==id || !V || !Object.values(V).includes(q)) return; const t = performance.now()-t0, a = Math.min(1,t/220), b = Math.min(1,Math.max(0,(t-340)/320)); q.shown = from+(hp-from)*a; q.ghost = hp>from ? q.shown : g0+(hp-g0)*b; tag(q); if (b<1) requestAnimationFrame(go); }; go();
}
function setStatus(q, st) { const e = q.info.querySelector('.st'); e.hidden = !st; if (st) e.textContent = STATUS[st][0]; }
const pipHtml = party => party.map(m => `<span class="pip ${m.hp>0?'':'x'}"></span>`).join('');
function setPips(q) { q.info.querySelector('.pips').innerHTML = pipHtml(B.slot(q.p).party); }
const anim = async (e, kf, o) => { if (still || !e) return; const id = runId; await e.animate(kf, {...o, duration:(o.duration||200)*rate()}).finished.catch(()=>{}); await gate(id); };

function bar(text, back) { const l = $('#line'); l.querySelector('p').textContent = text; l.querySelector('i').hidden = true; const u = $('#undo'); u.hidden = !back; u.onclick = e => { e.stopPropagation(); cancel && cancel(); }; }
function clear() { $('#ui').innerHTML = ''; redraw = null; cancel = null; }
async function say(text) {
  log.push(text); clear(); setFocus(null); bar('', false); const s = $('#line p'), i = $('#line i');
  if (!opt.fast && !still) { const id = runId; let done = false; for (let n=1; n<=text.length && !done; n+=2) { s.textContent = text.slice(0,n); await gate(id); await new Promise(r => { const t = setTimeout(() => { skip = null; r(); }, 28); skip = () => { clearTimeout(t); skip = null; done = true; r(); }; }); } }
  s.textContent = text; i.hidden = false; await wait(520+text.length*24);
}
function pop(q, text, color, big, size = 1, slow = 1) { const e = el('div','pop',text); e.style.cssText = `left:${q.x}px;top:${q.y-8}px;color:${color};${big?'':'font-size:12px'}`; $('#field').append(e);
  still ? setTimeout(() => e.remove(), 700) : e.animate([{transform:`translate(-50%,0) scale(.6)`,opacity:0},{transform:`translate(-50%,-70%) scale(${1.15*size})`,opacity:1,offset:.2},{transform:`translate(-50%,-95%) scale(${size})`,opacity:1,offset:.7},{transform:`translate(-50%,-150%) scale(${size})`,opacity:0}], {duration:850*slow*rate(),easing:'ease-out'}).onfinish = () => e.remove(); }
function burst(q, color, n) { if (still) return; for (let i=0;i<n;i++) { const e = el('div','fx'); e.style.cssText = `left:${q.x}px;top:${q.y}px;background:${color}`; $('#field').append(e); const a = i/n*6.28+Math.random()*.5, d = 24+Math.random()*30;
  e.animate([{transform:'none'},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.2)`}], {duration:300+Math.random()*160,easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish = () => e.remove(); } }

/* ---------- 때리는 연출 ([통학열차] 방식) ----------
   ① 눌림(힘 모으기) → ② 길쭉해지며 돌진 → ③ 번쩍+찌그러짐+숫자 → ④ 히트스톱 → ⑤ 튕기며 복귀
   막타면 전체가 느려지고 화면이 어두워짐. 위력·상성·급소에 따라 3단계로 세짐.
   돌진(lunge)은 접촉 기술 한 명 대상일 때만. 그 밖에는 제자리에서 번쩍임 */
const body = q => q.mon.firstChild, SPRING = 'cubic-bezier(.3,1.6,.5,1)';
const settle = q => { const b = body(q); if (b) b.getAnimations().forEach(a => a.cancel()); };      // 멈춰 둔 모양을 지우고 원래대로
let atk = null;      // 지금 공격 중인 쪽 {q, type, heavy, lunge}
const dim = on => $('#dim').style.opacity = on ? .3 : 0;
async function retreat() {      // ⑤ 공격한 쪽이 제자리로
  if (!atk) return; const {q,lunge} = atk; atk = null; dim(false);
  if (lunge) await anim(body(q), [{transform:lunge},{transform:'none'}], {duration:230,easing:SPRING,fill:'forwards'}); settle(q);
}
async function attack(e, q) {
  const t = v(e.to[0]), k = q.size/q.base, wide1 = e.contact && e.to.length===1; atk = {q, type:e.type, heavy:e.pow>=110, lunge:null};
  await anim(body(q), [{transform:'none'},{transform:'scale(1.16,.76)'}], {duration:atk.heavy?210:140,easing:'ease-out',fill:'forwards'});     // ①
  if (wide1) { atk.lunge = `translate(${(t.x-q.x)*.6/k}px,${(t.y-q.y)*.6/k}px) scale(.86,1.22)`; q.mon.style.zIndex = 2; await anim(body(q), [{transform:'scale(1.16,.76)'},{transform:atk.lunge}], {duration:85,easing:'ease-in',fill:'forwards'}); q.mon.style.zIndex = ''; }   // ②
  else {
    anim(body(q), [{transform:'scale(1.16,.76)'},{transform:'scale(.9,1.16)'},{transform:'none'}], {duration:260,easing:SPRING,fill:'forwards'}); SFX.shot(); if (still) return;
    const fall = e.cat==='p' && !e.contact && e.type==='rock';   // 스톤샤워·암석봉인: 상대 머리 위에서 돌이 쏟아짐
    for (const to of e.to) { const o = v(to), n = fall ? 6 : atk.heavy?7:4; for (let i=0;i<n;i++) { const sx = fall ? o.x+((i*37)%5-2)*9 : q.x, sy = fall ? o.y-120-(i%3)*14 : q.y, b = el('div','fx'); b.style.cssText = `left:${sx}px;top:${sy}px;background:${TYPES[e.type][1]}`; b.hidden = true; $('#field').append(b);
      setTimeout(() => { b.hidden = false; b.animate([{transform:fall?'scale(1.8)':'scale(2)'},{transform:`translate(${o.x-sx}px,${o.y-sy+(i%3-1)*9}px) scale(1.3)`}], {duration:(fall?260:220)*rate(),easing:fall?'cubic-bezier(.5,0,1,.6)':'ease-in'}).onfinish = () => b.remove(); }, i*(fall?55:32)*rate()); } }
    await pause(300);
  }
}
async function hit(e, q) {
  const lv = e.eff>1 || e.crit || (atk && atk.heavy) ? 2 : e.eff<1 ? 0 : 1, ko = e.hp<=0, slow = ko ? 2 : 1, a = atk, dx = a ? Math.sign(q.x-a.q.x)*[3,6,10][lv] : 0, dy = a ? Math.sign(q.y-a.q.y)*[2,3,5][lv] : 0, sq = `translate(${dx}px,${dy}px) scale(${[1.05,1.12,1.2][lv]},${[.95,.84,.74][lv]})`;
  if (ko) dim(true);
  anim(body(q), [{filter:'brightness(3) saturate(0)'},{filter:'none'}], {duration:170*slow});                                                  // ③
  anim(body(q), [{transform:'none'},{transform:sq}], {duration:30,fill:'forwards'});
  setHp(q,e.hp); pop(q, `${e.dmg}${e.crit?'!':''}`, e.crit?'#b06f00':lv===2?'#c0302b':'#222a45', true, lv===2?1.25:1, slow); burst(q, TYPES[a?a.type:'none'][1], [5,10,16][lv]); (ko?SFX.ko:[SFX.weak,SFX.hit,SFX.strong][lv])();
  if (opt.shake && lv===2) { anim($('#field'), [[0,0],[-6,4],[5,-3],[-2,2],[0,0]].map(([x,y]) => ({transform:`translate(${x}px,${y}px)`})), {duration:210}); try { navigator.vibrate && navigator.vibrate(ko?[40,30,80]:40); } catch {} }
  await pause(e.quick && !ko ? 60 : [70,95,150][lv]+(ko?240:0));                                                                                // ④
  await anim(body(q), [{transform:sq},{transform:'none'}], {duration:(e.quick?110:200)*slow,easing:SPRING,fill:'forwards'}); settle(q);          // ⑤
}
/* 소속(커뮤니티)별 색. 선택 화면 탭과 대사 말풍선 이름표가 같이 씀 */
const GROUP_COL = {'REVEL HEART':'#ff4f9a','이방의 묵시록':'#ff8a3d','까투리사냥':'#5ab8ff','비밀 내레이터 클럽':'#b68cff','살아있는 시체들의 밤':'#7ad06a','아사달의 계승자들':'#ffd23f','통학열차':'#2fd0b0','백악사':'#e8504a','흉터':'#c79a6b','THE STRANGE KIDS':'#c4ef3a','太平天下':'#ffb3a7'};
/* 대사 말풍선: 화면 위쪽에 트레이너 이름표 + 대사가 한 글자씩 찍힘. 우리 편은 왼쪽, 상대는 오른쪽에서 나옴
   누르면(또는 Enter) 글자를 다 보여 주고, 한 번 더 누르면 넘어감. 글자 수에 맞춰 기다렸다가 사라짐 */
async function talkBubble(t, text, s) {
  const id = runId, c = el('div','talk '+(s?'foe':''), `<b></b><p></p>`), p = c.lastChild; c.firstChild.textContent = t.name; c.firstChild.style.background = GROUP_COL[t.group]||'var(--lm)'; $('#field').append(c);
  await anim(c, [{transform:`translateY(-30px) rotate(${s?2:-2}deg)`,opacity:0},{transform:'none',opacity:1}], {duration:220,easing:SPRING,fill:'forwards'});
  let full = still; const chars = [...text];
  for (let i=1; i<=chars.length && !full; i++) { p.textContent = chars.slice(0,i).join(''); await new Promise(r => { const tm = setTimeout(done, 38*rate()); function done(){ clearTimeout(tm); if (skip===done) skip = null; r(); } skip = () => { full = true; done(); }; }); if (id!==runId) return c.remove(); }
  p.textContent = text; await wait(Math.max(1100, chars.length*55));
  await anim(c, [{opacity:1},{transform:'translateY(-12px)',opacity:0}], {duration:180,fill:'forwards'}); c.remove();
}
/* 필살기 컷인 대신, 마지막 포켓몬을 낼 때 띠가 지나감(BGM도 last로 바뀜). 대사가 있으면 먼저 말풍선으로 말하고 나서 띠가 지나감 */
async function cutIn(p, m) {
  BGM.play('last');
  const t = B.slot(p).trainer, talk = lineOf(t,'last',B.sides[1-p.s].map(x => x.trainer)); bar('', false);
  if (talk) await talkBubble(t, talk, p.s);
  const c = el('div','cut '+(p.s?'foe':''), `<b></b><span></span>`); c.firstChild.textContent = '마지막 포켓몬!'; c.lastChild.textContent = `${t.name} · ${m.name}`; $('#field').append(c); SFX.cut(); dim(true); bar('', false); const f = p.s ? 1 : -1;
  await anim(c, [{transform:`translateX(${f*110}%) skewY(-4deg)`},{transform:'translateX(0) skewY(-4deg)'}], {duration:230,easing:'cubic-bezier(.2,1.3,.5,1)',fill:'forwards'}); await wait(1000);
  await anim(c, [{transform:'translateX(0) skewY(-4deg)'},{transform:`translateX(${-f*120}%) skewY(-4deg)`}], {duration:240,easing:'ease-in',fill:'forwards'}); c.remove(); dim(false);
}
const gone = q => { q.mon.replaceChildren(); q.info.hidden = q.pad.hidden = true; };
async function play(events) {
  for (const e of events) {
    const q = e.p && v(e.p); if (!['hit','miss'].includes(e.t) && !(e.t==='guard' && e.block)) await retreat();
    switch (e.t) {
      case 'msg': await say(e.text); break;
      case 'send': {
        const m = e.look; if (e.last) await cutIn(e.p, m); q.max = m.max; q.hp = null; q.shown = q.ghost = e.hp0; q.tw_ = (q.tw_||0)+1;
        const s = say(e.text); await pause(220); SFX.send(); q.mon.replaceChildren(sprite(m, !e.p.s, q.size)); q.dex = m.dex; SFX.cry(m.dex); q.info.querySelector('b').textContent = m.name; setStatus(q, e.st0); setHp(q, e.hp0); setPips(q); q.info.hidden = q.pad.hidden = false;
        burst(q,'#f2b32a',10); anim(body(q), [{transform:'translateY(-60%) scale(.1)'},{transform:'translateY(0) scale(1.2,.72)',offset:.55},{transform:'scale(.92,1.1)',offset:.78},{transform:'none'}], {duration:380,easing:'ease-out'}); await s; break; }
      case 'look': q.dex = e.look.dex; q.mon.replaceChildren(sprite(e.look, !e.p.s, q.size)); q.info.querySelector('b').textContent = e.look.name; tag(q); SFX.tag(); burst(q,'#4f4038',12); await anim(body(q), [{transform:'scale(1.2)',filter:'brightness(2)'},{transform:'none',filter:'none'}], {duration:300}); break;
      case 'form': if (q && q.mon.firstChild) { q.mon.replaceChildren(sprite(e.look, !e.p.s, q.size)); burst(q,'#fff4c0',8); await anim(body(q), [{filter:'brightness(2.2)'},{filter:'none'}], {duration:260}); } break;
      case 'item': pop(q, e.name, '#24733b'); SFX.tag(); await pause(480); break;
      case 'weather': if ('rain' in e) $('#rain').hidden = !e.rain; if ('terrain' in e) { $('#terra').hidden = !e.terrain; $('#terra').dataset.t = e.terrain||''; } if (e.rain || e.terrain) SFX.shot(); if (e.field) await fieldBanner(e); else await pause(250); break;
      case 'recall': { const s = say(e.text); await pause(180); await anim(body(q), [{transform:'none'},{transform:'scale(1.15,.8)',offset:.35},{transform:'translateY(-30%) scale(.05)'}], {duration:240,easing:'ease-in',fill:'forwards'}); gone(q); await s; break; }
      case 'attack': await attack(e, q); break;
      case 'hit': await hit(e, q); break;
      case 'miss': { pop(q, e.text||'빗나감', '#5f667c'); if (!e.text) { SFX.dodge(); const d = q.p.k ? 30 : -30; anim(body(q), [{transform:'none',opacity:1},{transform:`translateX(${d}px) skewX(${-d/4}deg)`,opacity:.4,offset:.3},{transform:`translateX(${d}px)`,opacity:.4,offset:.65},{transform:'none',opacity:1}], {duration:620}); } await pause(320); break; }
      case 'guard': pop(q, '방어', '#2f66c4', true); SFX.guard(); await anim(body(q), [{transform:'none'},{transform:'scale(1.05,.95)'},{transform:'none'}], {duration:200}); break;
      case 'hp': { const n = Math.abs(e.hp-(q.hp||0)); setHp(q,e.hp); pop(q, (e.up?'+':'')+n, e.up?'#24733b':'#c0302b', true); if (e.up) SFX.heal(); else SFX.weak(); await anim(body(q), e.up ? [{transform:'none'},{transform:'scale(1.12)'},{transform:'none'}] : [{transform:'none'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}], {duration:e.up?340:220,easing:e.up?SPRING:'ease-out'}); await pause(120); break; }
      case 'ability': pop(q, e.name, '#8a4b00'); SFX.tag(); await pause(520); break;
      case 'stage': (e.up?SFX.up:SFX.down)(); pop(q, e.up?'▲':'▼', e.up?'#24733b':'#c0302b', true); anim(body(q), [{transform:'none'},{transform:e.up?'scale(.92,1.1)':'scale(1.08,.9)'},{transform:'none'}], {duration:260,easing:SPRING}); break;
      case 'status': setStatus(q,e.status); if (e.status) SFX.down(); await pause(120); break;
      case 'faint': SFX.cry(q.dex, .82); setStatus(q,null); setPips(q); await anim(body(q), [{transform:'none',opacity:1},{transform:'scale(1.4,.08)',opacity:.15}], {duration:520,easing:'ease-in',fill:'forwards'}); gone(q); dim(false); await say(e.text); break;
    }
  }
  await retreat();
}

/* ---------- 메뉴 ---------- */
/* 비스듬한 판 4개. 고른 판이 앞으로 튀어나오고, 설명은 아래 띠에 나옴 */
function plates(items) {
  const u = $('#ui'); u.innerHTML = ''; const cmd = phase==='cmd', {top,h} = rows(), gap = wide?8:10, ra = cmd?[48,36,31,29]:[1,1,1,1], sum = ra.reduce((a,b) => a+b), g = {on:b => { const it = items[[...u.children].indexOf(b.parentNode)]; if (it.tip) bar(it.tip,true); if (it.color) slab(it.color); }}; let y = top;
  const at = Math.max(0,items.findIndex(i => !i.off)); let armed = null;   // 두 번 누르기: 터치로 처음 누른 판은 설명만 띄우고 '장전'해 둠
  items.forEach((it,i) => { const ph = Math.floor((h-gap*3)*ra[i]/sum), x = Math.round(wide ? W*(cmd?[.52,.498,.478,.458][i]:.56-i*.02) : [26,20,14,8][i]), pw = Math.round(wide ? W*(cmd?[.385,.30,.265,.235][i]:.365) : W-(cmd?[62,92,112,132][i]:64)); const s = el('div','slot'), b = el('button','pl '+(it.cls||''), it.html); s.style.cssText = `left:${x}px;top:${y}px;width:${pw}px;height:${ph}px`; y += ph+gap;
    if (it.off) b.setAttribute('aria-disabled',true); b.onclick = () => { if (it.two && lastPT==='touch' && armed!==b && !it.off) { armed = b; if (it.tip) bar(it.tip+'  ▶ 한 번 더 누르면 사용', true); SFX.move(); return; } it.go(); }; s.append(b); u.append(s); skin(b,pw,ph,it.draw,g,i===at);
    if (!still) s.animate([{transform:'translateX(110%)'},{transform:'none'}], {duration:190,delay:i*35,easing:'cubic-bezier(.2,1,.4,1)',fill:'backwards'}); });
  g.on(g.cur); return u;
}
function sheet(html, w) { const u = $('#ui'); u.innerHTML = ''; const s = el('div','sheet',html); s.style.width = Math.min(W-12,w||360)+'px'; s.style.maxHeight = H-LH()-24+'px'; s.style.bottom = LH()+12+'px'; u.append(s); return s; }
const esc = f => () => { SFX.no(); f(); };
const effOf = (mv,q,me) => { if (mv.cat==='x') return null; const e = B.effect(q, B.adapt(me,mv), true); return e===0?['없음','no']:e>1?['굉장','up']:e<1?['별로','no']:null; };

/* 한 자리의 행동을 정함. 'back'이면 앞 자리로 돌아감 */
function command(p, canBack) { $('#turn').textContent = `턴 ${B.turnNo+1}`; return new Promise(res => {
  const m = B.mon(p), done = (x,quiet) => { clear(); if (!quiet) SFX.ok(); res(x); };
  const root = () => { setFocus(key(p),'cmd'); redraw = root; bar(`${m.name}에게 무엇을 시킬까?`, canBack); cancel = canBack ? esc(() => done('back',true)) : null;
    const P = (html,cls,go) => ({html:`<b>${html}</b>`, cls, go, draw:label(html,cls?3:2)}), u = plates([
      P('싸우기','big go',() => { SFX.ok(); B.usable(p).length ? moves() : done({p,type:'move',i:-1,target:B.foes(p)[0]}); }), P('포켓몬','',() => { SFX.ok(); party(p, root, idx => done({p,type:'switch',idx})); }),
      P('정보','',() => { SFX.ok(); field(root); }), P('항복','',() => { SFX.ok(); quit(); })]);
    focusFirst(u); };
  const quit = () => { redraw = quit; cancel = esc(root); bar('항복하면 바로 패배합니다. 항복할까요?', true); const s = sheet('<div class="two"><button class="bt">계속 싸우기</button><button class="bt">항복하기</button></div>',300), y = s.querySelectorAll('.bt'); y[0].onclick = root; y[1].onclick = () => done('quit'); focusFirst(s); };
  const moves = () => { slabC = SK.tcol(B.adapt(m,MOVES[m.moves[0].id]).type); setFocus(key(p),'move'); redraw = moves; cancel = esc(root); bar(lastPT==='touch' ? '기술을 누르면 설명, 한 번 더 누르면 사용해요.' : `${m.name}의 기술을 골라 주세요.`, true); const foes = B.foes(p);
    const u = plates(m.moves.map((x,i) => { const mv = B.adapt(m, MOVES[x.id]), why = B.blocked(m,x), off = !!why, ef = why ? [why[0],'no'] : foes.length===1&&!mv.self ? effOf(mv,foes[0],m) : null, col = SK.tcol(mv.type), pw = mv.pow?`위력 ${mv.pow}`:'변화', pp = `${x.pp}/${x.max}`, acc = +mv.acc && mv.acc<100 && mv.desc.length<25 ? `명중 ${mv.acc}%. ` : '', ally = !off && B.double && mv.spread==='all' && B.positions().some(o => o.s===p.s && o.k!==p.k && B.alive(o));   // 지진처럼 같은 편도 맞는 기술
      return { cls:'mv', two:true, off, color:col, tip: off ? why[1] : (ally?'같은 편도 맞아요. ':'')+acc+mv.desc, html:`<b>${mv.name}</b> ${TYPES[mv.type][0]} ${pw} PP ${pp} ${ef?'효과 '+ef[0]:''}${ally?' 같은 편도 맞음':''}`,
      draw:(X,Y,w,h,q) => { SK.B.plate(X,Y,w,h,q,off); const s = h*.28; SK.poly(SK.par(X,Y,h+4,h),off?'#5d6594':col); SK.icon(mv.type,X+(h+4)/2+s/2,Y+h/2,h>40?3:2,INK.pp); const tx = X+h+16, R = X+w-6, up = ef&&ef[1]==='up', z = q&&SK.width(mv.name,{s:2})+tx+62+(up?18:0)<R?2:1;
        SK.text(mv.name,tx,Y+h/2-6*z,q?INK.lm:off?INK.offt:INK.nv,{s:z,kx:.2});
        if (ally) { const lab = '같은 편도 맞음', lw = SK.width(lab)+10, ly = z>1 ? Y+h/2+8 : Y+h/2+5; SK.poly(SK.par(tx-2,ly,lw,11),INK.rd); SK.text(lab,tx+3,ly+1,INK.pp,{kx:.2}); } if (q && !off) { const rr = R-(ef?26:0); SK.text(pw,rr+3,Y+h/2-14,INK.pp,{f:'r',a:1,kx:.2}); SK.text(pp,rr,Y+h/2+1,INK.pp,{f:'r',a:1,kx:.2}); if (ef) { const bx = X+w+4, by = Y+h/2; if (up) SK.poly(SK.burst(bx,by,27,20,9),INK.rd); else SK.poly(SK.par(bx-20,by-9,34,18),INK.off); SK.text(ef[0],bx,by-6,up?INK.pp:INK.nv,{a:.5}); } }
        else { const t = off?why[0]:pp; SK.text(t,R,Y+h/2-6,q?INK.pp:off?INK.offt:INK.nv,{f:'r',a:1,kx:.2}); if (ef && !off) SK.text(ef[0],R-SK.width(t,{f:'r'})-12,Y+h/2-6,ef[1]==='up'?'#c4203c':'#666c92',{a:1,kx:.2}); } },
      go:() => { if (off) { SFX.no(); return bar(why[1], true); } const ts = B.targets(p,mv); if (ts.length<2) return done({p,type:'move',i,target:ts[0]||null}); SFX.ok(); aim(i,mv,ts); } }; }));
    focusFirst(u); };
  const aim = (i,mv,ts) => { redraw = () => aim(i,mv,ts); cancel = esc(moves); bar(`${josa(mv.name,'을/를')} 누구에게 쓸까?`, true); const u = $('#ui'); u.innerHTML = '';
    for (const t of ts) { const q = v(t), e = effOf(mv,t,m), b = el('button','aim',`<span>${e?'효과 '+e[0]:mv.cat==='x'?'선택':'효과 보통'}</span>`); b.setAttribute('aria-label', `${B.shown(t).name} ${e?e[0]:''}`); b.style.cssText = (() => { const x0 = Math.max(2,Math.min(q.tagX-6,q.x-q.size/2)), x1 = Math.min(W-2,Math.max(q.tagX+q.tw+6,q.x+q.size/2)), y0 = Math.min(q.tagY-16,q.feet-q.size); return `left:${x0}px;top:${y0}px;width:${x1-x0}px;height:${q.feet-y0+16}px`; })(); b.onclick = () => done({p,type:'move',i,target:t}); u.append(b); }
    focusFirst(u); };
  root();
}); }
function party(p, back, choose) {
  redraw = () => party(p, back, choose); const sl = B.slot(p); cancel = back ? esc(back) : null; bar(back?'누구로 바꿀까?':`${sl.trainer.name}: 다음 포켓몬을 골라 주세요.`, !!back);
  const SH = {atk:'공격',def:'방어',spa:'특공',spd:'특방',spe:'스핏',acc:'명중',eva:'회피'};
  const s = sheet(sl.party.map((m,i) => { const out = m.hp<=0, on = i===sl.active&&!out, r = m.hp/m.max, st = Object.entries(m.stages).filter(x => x[1]).map(([k,n]) => SH[k]+(n>0?'+':'')+n).join(' ');
    return `<button class="bt row${out?' out':''}" aria-disabled="${out||on}"${out?' aria-label="'+m.name+' 쓰러짐, 고를 수 없음"':''}>${dot(m)}<b>${m.name}</b><span class="bar ${r<=.2?'low':r<=.5?'mid':''}"><i style="transform:scaleX(0)"></i><i style="transform:scaleX(${r})"></i></span><span>${out?'':on?(st||'싸우는 중'):(m.status?STATUS[m.status][0]+' ':'')+m.hp+'/'+m.max}</span></button>`; }).join(''), wide?548:360); s.classList.toggle('c2', wide);
  s.querySelectorAll('.bt').forEach((b,i) => b.onclick = () => { if (sl.party[i].hp<=0) return SFX.no(); if (!back) return b.getAttribute('aria-disabled')==='true' ? SFX.no() : choose(i); SFX.ok(); detail(p, i, () => party(p, back, choose), choose); }); focusFirst(s);
  if (back) s.querySelectorAll('.bt').forEach((b,i) => b.setAttribute('aria-disabled', sl.party[i].hp<=0));   // 쓰러진 포켓몬은 꺼 둠(고를 수도, 자세히 볼 수도 없음)
}
/* 내 포켓몬 자세히 보기 + 교체 */
const types = m => typesOf(m).map(t => `<i class="ty" style="background:${TYPES[t][1]}">${TYPES[t][0]}</i>`).join('');
const NM = {atk:'공격',def:'방어',spa:'특공',spd:'특방',spe:'스피드',acc:'명중률',eva:'회피율'};
function detail(p, i, back, choose) {
  redraw = () => detail(p, i, back, choose); cancel = esc(back); const m = B.slot(p).party[i], out = m.hp<=0, on = i===B.slot(p).active, [ab,abt] = m.gassed!==undefined ? [ABILITIES[m.gassed][0]+'(가스로 막힘)', '화학변화가스 때문에 지금은 특성이 듣지 않는다.'] : ABILITIES[m.ability]; bar(m.item ? `${ITEMS[m.item][0]}: ${ITEMS[m.item][1]}` : `${ab}: ${abt}`, true);
  // 레벨은 화면에 안 보여 줌(2026-12 사용자 요청). 상세·필드 정보 모두
  const s = sheet(`<div class="dt"><b>${m.name}</b>${sex(m)}${star(m)} ${types(m)} <span>${out?'쓰러짐':`${m.hp}/${m.max}`}</span></div><div class="dt">${ab} · ${NATURES[m.nature][0]} · ${m.item?ITEMS[m.item][0]:'도구 없음'}</div><div class="st5">${Object.keys(NM).filter(k => k in m.stats).map(k => `<span>${NM[k]}<b>${m.stats[k]}</b></span>`).join('')}</div>
    <div class="mv4">${m.moves.map(x => { const v = MOVES[x.id]; return `<button class="bt" data-d="${v.desc}"><i class="ty" style="background:${TYPES[v.type][1]}">${TYPES[v.type][0]}</i><b>${v.name}</b><span>${v.pow||'변화'}</span><span>PP ${x.pp}</span></button>`; }).join('')}</div>
    <div class="${H<330?'two':'sheetrow'}"><div class="opt"><button class="bt hp" data-d="${ab}: ${abt}">특성 설명</button>${m.item?`<button class="bt hp" data-d="${ITEMS[m.item][0]}: ${ITEMS[m.item][1]}">도구 설명</button>`:''}</div>
    <button class="bt sw" aria-disabled="${out||on}">${out?'쓰러져서 나갈 수 없어요':on?'지금 싸우고 있어요':'교체하기'}</button></div>`, wide?500:360);
  s.querySelectorAll('[data-d]').forEach(b => b.onclick = b.onfocus = b.onmouseenter = () => bar(b.dataset.d, true)); const w = s.querySelector('.sw'); w.onclick = () => out||on ? SFX.no() : choose(i); if (keyMode) w.focus();
}
/* 전장 정보: 누가 어떤 상태인지 */
function field(back) {
  redraw = () => field(back); cancel = esc(back); bar(B.terrain==='grassy' ? '그래스필드가 펼쳐져 있어요 (땅에 있는 포켓몬의 풀 기술 강화, 턴마다 조금 회복, 지진 약화)' : B.terrain==='psychic' ? '사이코필드가 펼쳐져 있어요 (땅에 있는 포켓몬의 에스퍼 기술 강화, 선공 기술을 막음)' : B.rain===Infinity ? '그치지 않는 비가 내리고 있어요 (물 강화, 불꽃 약화)' : B.rain ? `비가 내리고 있어요. 앞으로 ${B.rain}턴 (물 강화, 불꽃 약화)` : '지금 전장에 있는 포켓몬이에요.', true);
  const s = sheet(B.positions().filter(q => B.alive(q)).map(q => { const m = B.mon(q), fx = Object.entries(m.stages).filter(x => x[1]).map(([k,n]) => `${NM[k]} ${n>0?'+':''}${n}`); if (m.status) fx.push(STATUS[m.status][0]); if (m.taunt) fx.push('도발'); if (m.chop) fx.push('소리 기술 봉인'); if (m.fire) fx.push('불꽃 강화'); if (m.conf) fx.push('혼란'); for (const [k,n] of [['p','리플렉터'],['s','빛의장막']]) if (B.screen[q.s][k]) fx.push(`${n} ${B.screen[q.s][k]}턴`); if (B.wind[q.s]) fx.push(`순풍 ${B.wind[q.s]}턴`);
    return `<div class="fd"><b>${q.s?'상대 ':q.k?'파트너 ':''}${B.shown(q).name}</b> ${types(q.s && m.fake ? m.fake : m)}<span>${fx.join(' · ')||'변화 없음'}</span></div>`; }).join(''), wide?500:360); s.tabIndex = 0;
}
/* ---------- 일시 정지 ---------- */
let halted = [];
function pauseGame() {
  if (paused || $('#battle').hidden || !B) return; paused = new Promise(r => unpause = r); halted = document.getAnimations().filter(a => a.playState==='running'); halted.forEach(a => a.pause());
  const w = $('#pause'); w.hidden = false; const draw = () => { w.innerHTML = `<div class="sheet"><b class="ttl">일시 정지</b><div id="log" tabindex="0"></div><div class="opt">${OPTS.map(([k,n]) => `<button class="bt" data-k="${k}" aria-pressed="${opt[k]}">${n} <b>${opt[k]?'켬':'끔'}</b></button>`).join('')}</div><div class="two"><button class="bt" data-g="sel">캐릭터 선택</button><button class="bt" data-g="go">계속하기</button></div></div>`;
    const l = w.querySelector('#log'); for (const t of log.slice(-60)) { const d = el('div'); d.textContent = t; l.append(d); } l.scrollTop = 1e6;
    w.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { opt[b.dataset.k] = !opt[b.dataset.k]; saveOpt(); draw(); SFX.ok(); BGM.sync(); });
    w.querySelector('[data-g=go]').onclick = resume; w.querySelector('[data-g=sel]').onclick = () => { SFX.ok(); leave(() => pick(mode)); }; if (keyMode) w.querySelector('[data-g=go]').focus(); };
  draw();
}
function resume() { if (!paused) return; $('#pause').hidden = true; halted.forEach(a => { try { a.play(); } catch {} }); halted = []; const u = unpause; paused = null; u(); SFX.ok(); }
/* 판에서 나가기: 판 번호(gen)를 바꿔 남은 연출을 멈춤 */
async function leave(to) { runId++; skip = null; resume(); while (wiping) await new Promise(r => setTimeout(r,30)); wipe(() => { clear(); V = null; B = null; atk = null; repaint = null; dim(false); document.querySelectorAll('.vsc').forEach(e => e.remove()); to(); }); }
addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
$('#halt').onclick = pauseGame;
const speed = () => $('#speed').textContent = `${opt.fast?2:1}배속`; speed(); $('#speed').onclick = () => { opt.fast = !opt.fast; saveOpt(); speed(); SFX.ok(); };

/* ---------- 한 판 ---------- */
async function intro() {
  const names = B.sides[1].map(s => s.trainer.name), last = names[names.length-1], cv = el('canvas','vsc'), id = runId; clear(); bar('', false); log.push('— 승부 시작 —'); $('#battle').append(cv);
  const us = B.sides[0].map(s => s.trainer), foe = B.sides[1].map(s => s.trainer), says = [[us,foe],[foe,us]].map(([a,b]) => a.map(t => ({who:t.name, text:lineOf(t,'vs',b)})).find(x => x.text)||''), k = t => 1-(1-Math.max(0,Math.min(1,t)))**3; let now = 0; const draw = t => { now = t; SK.on(cv,W,H-LH()+6,(w,h) => SK.versus(w,h,us,foe,k(t/.34),k((t-.2)/.34),t<.62?0:t<.86?1.5-(t-.62)/.24*.6:Math.min(1,.9+(t-.86)),says)); }; repaint = () => draw(now);
  setTimeout(() => { if (id===runId) SFX.vs(); },still?0:560); await tween(900,draw); await gate(id); draw(1); if (opt.shake) anim(cv,[[0,0],[-5,3],[4,-2],[0,0]].map(([x,y]) => ({transform:`translate(${x}px,${y}px)`})),{duration:160});
  await say(`${names.join(', ')}${josa(last,'이/가').slice(last.length)} 승부를 걸어왔다!`); await wait(500); while (wiping) await pause(30); await gate(id); repaint = null; await wipe(() => { cv.remove(); slide(); }); cv.remove();
}
/* 등장 순간의 HP·상태를 사건에 적어 둠(같은 턴에 이후 맞은 피해가 화면에 미리 보이지 않게) */
const rawSend = Battle.prototype.sendOut;
Battle.prototype.sendOut = function (p, idx) { const m = this.slot(p).party[idx]; rawSend.call(this,p,idx); Object.assign(this.ev[this.ev.length-1], {hp0:m.hp, st0:m.status}); };

/* 사건을 보여주고, 유턴으로 멈췄으면 교체할 포켓몬을 정해 이어 감 */
const choose = p => new Promise(r => { const b = B.bench(p); if (!B.human(p)) return r(AI.pick(B,p)); if (b.length===1) return r(b[0]); party(p, null, i => { SFX.ok(); clear(); r(i); }); });
async function playAll(ev) { await play(ev); while (B.pending) { const i = await choose(B.pending); await play(B.resume(i)); } }
/* 공통 별명(aliasPool): 같은 판에 같은 별명 묶음을 쓰는 트레이너끼리 별명을 겹치지 않게 무작위로 나눠 줌(오수환·오유영) */
function dealAliases(sides) {
  const ts = sides.flat().map(id => TRAINERS.find(t => t.id===id)).filter(t => t && t.aliasPool), seen = {};
  for (const t of ts) { const k = t.aliasPool.join('|'), left = seen[k] = seen[k] || t.aliasPool.slice().sort(() => Math.random()-.5); t.alias = left.length ? left.shift() : t.aliasPool[Math.floor(Math.random()*t.aliasPool.length)]; }
}
/* 히든 보스 등장 연출: 음악이 끊기고(공통) → 보스별 장면 → 실루엣과 별명·이름 공개 → 평소 VS로 넘어감.
   처음 만날 때만 길게 하고 두 번째부터는 짧게 줄임. 화면을 누르면 바로 끝남. 흔들림 설정과 동작 줄이기를 따름.
   장면은 BOSS_FX[트레이너 id]에 둠. 없는 보스는 공통 순서만 거침(지금은 voyager만 있음) */
const JAMO = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅎ','ㅏ','ㅓ','ㅗ','ㅜ','ㅣ'];   // 자물쇠 다이얼 글자
const BOSS_FACE = {voyager:'lunala', sunset:'greninja', morning:'primarina', ivyH:'gholdengo'};   // 실루엣으로 쓸 포켓몬. 없으면 파티 마지막(에이스) 포켓몬
const BOSS_FX = {
  voyager: async (o, go, long) => {   // 극장: 화면 비율이 좁아지고 필름 카운트다운
    o.dataset.fx = 'cinema'; SFX.reel(); o.classList.add('bars'); await go(450);
    if (long) for (const n of [3,2,1]) { o.querySelector('.cd').dataset.n = n; o.querySelector('.cd').classList.remove('run'); void o.offsetWidth; o.querySelector('.cd').classList.add('run'); SFX.beep(); await go(620); }
    o.querySelector('.cd').hidden = true; SFX.tick();
  },
  sunset: async (o, go, long) => {   // 인어의 폐허: 아래에서 물이 차올라 화면을 덮고, 그치지 않는 비로 이어짐(morning도 같은 장면)
    o.dataset.fx = 'sea'; o.style.setProperty('--fill', long ? '1.7s' : '.5s'); SFX.gush(); if (long) for (let i=0;i<6;i++) setTimeout(SFX.bub, 250+i*230);
    void o.offsetWidth; o.classList.add('flood'); await go(long ? 1800 : 550); o.classList.add('under'); await go(long ? 300 : 80);
  },
  /* 히든 이비(창고지기): 창고 쌍여닫이 문에 걸린 중국식 가로 자물쇠(도트 그림 assets/fx/ivy_fx.png, 60프레임).
     강철 다이얼 넷이 차례로 돌아 '順流流轉'에 맞춰지면 고리가 튀어 오르고 자물쇠가 떨어진 뒤 문이 안쪽으로 열림.
     프레임 구간: 0~4 대기, 5~36 다이얼(각 7칸 + 맞춤 1칸), 37~40 고리, 41~47 떨어짐, 48~59 문 열림 */
  ivyH: async (o, go, long) => {
    o.dataset.fx = 'door'; const P = await fxStrip(o, 'assets/fx/ivy_fx.png', 60, go);
    if (long) { await P.run(0, 4, 110); for (let k=0;k<4;k++) { const a = 5+k*8; for (let t=0;t<5;t++) setTimeout(SFX.tick, t*40); await P.run(a, a+6, 26); SFX.ok(); await P.run(a+7, a+7, 120); } }
    else await P.run(36, 36, 200);
    SFX.clunk(); await P.run(37, 40, 90); await P.run(41, 47, 55); SFX.thud(); SFX.creak(); o.classList.add('show'); await P.run(48, 59, long ? 85 : 45);   // 문이 열리기 시작하면 검은 안쪽으로 포켓몬이 바로 보임(사용자 요청) await go(long ? 300 : 100);
    o.classList.add('fxdim');
  },
  /* 오수환·오유영(우리집): 문 두드리는 소리 세 번 → 지금 배경(우리집 정원)에서 현관 쪽으로 다가가고, 현관문이 안쪽으로 열리며 따뜻한 빛이 쏟아짐
     → 문 안으로 들어가듯 확대되며 하얗게 → 배틀은 집 안 거실(room)에서 함. 프레임은 렌더러로 뽑은 720×405 12장(assets/fx/house_door.png) */
  suhwan: async (o, go, long) => {
    o.dataset.fx = 'doll';
    if (long) for (let i=0;i<3;i++) { SFX.knock(); if (opt.shake && !still) anim(o,[[0,0],[2,1],[-1,0],[0,0]].map(([x,y]) => ({transform:`translate(${x}px,${y}px)`})),{duration:120}); await go(i<2 ? 380 : 500); }
    else { SFX.knock(); await go(150); }
    const P = await fxStrip(o, 'assets/fx/house_door.png', 12, go, 720, 405);
    await P.run(0, 0, long ? 350 : 80); await P.run(1, 4, long ? 110 : 40); SFX.creak(); await P.run(5, 11, long ? 120 : 45); SFX.musicbox();
    o.classList.add('fxin'); await go(long ? 900 : 300);
  },
  /* 달장난(키리티·스티그마): 점괘 패가 뒤집혀 '大吉' → 달군 낙인 쇠가 내려와 '烙' 자국을 찍고 연기(방울 흔들기는 뺌).
     그림 assets/fx/dal_fx.png(18프레임, tools/fx/hidden3.py). 0~6 뒤집기, 7 멈춤, 8~10 쇠 내려옴, 11 찍힘, 12~17 자국과 연기 */
  kiriti: async (o, go, long) => {
    o.dataset.fx = 'dal'; const P = await fxStrip(o, 'assets/fx/dal_fx.png', 18, go);
    if (long) { await P.run(0, 0, 500); SFX.flip(); await P.run(1, 6, 55); await P.run(7, 7, 480); }
    else await P.run(7, 7, 150);
    await P.run(8, 10, long ? 60 : 35); SFX.brand(); jolt(o); await P.run(11, 11, long ? 130 : 60); await P.run(12, 17, long ? 120 : 45);
    o.classList.add('fxdim');
  },
  /* 약당(이달마·이삭): 배틀 배경(약당) 위에 검정을 깔고, 한지 한 장 위로 반쪽 돌도장 둘이 양옆에서 들어와 맞물림 → 눌렀다 들리면 한지에 인주로 찍힌 '鶴'(두루미 학, 글자와 테두리만 붉은 주문 인영)
     그림 assets/fx/yak_fx.png(17프레임, 바탕 투명). 0~6 들어옴, 7 맞물림, 8 누름, 9~13 들림, 14~16 인장 */
  dalmaH: async (o, go, long) => {
    o.dataset.fx = 'yak'; const P = await fxStrip(o, 'assets/fx/yak_fx.png', 17, go, 192, 108, false);
    if (long) await go(450);
    SFX.slide(); await P.run(0, 6, long ? 65 : 30); SFX.clunk(); SFX.tag(); await P.run(7, 7, long ? 300 : 100);
    await P.run(8, 8, long ? 140 : 60); SFX.stamp(); jolt(o); await P.run(9, 13, long ? 60 : 35); await P.run(14, 16, long ? 150 : 60);
    o.classList.add('fxdim');
  },
  /* 요도가와 철교(신유청·아즈마): 밤 철교 위로 열차가 지나가며 화면이 떨리고, 그 사이 호외 신문이 빙글 날아와 멈춤
     그림 assets/fx/bridge_fx.png(22프레임). 0 빈 다리, 1~20 열차(7부터 신문이 같이 날아옴), 21 열차가 지나간 뒤 신문만 */
  shinH: async (o, go, long) => {
    o.dataset.fx = 'rail'; const P = await fxStrip(o, 'assets/fx/bridge_fx.png', 22, go);
    if (long) { await P.run(0, 0, 380); SFX.train(); const sh = setInterval(() => jolt(o, 1), 150); await P.run(1, 6, 65); SFX.paper(); await P.run(7, 20, 65); clearInterval(sh); }
    await P.run(21, 21, long ? 300 : 120);
    o.classList.add('fxdim');
  },
};
BOSS_FX.morning = BOSS_FX.sunset; BOSS_FX.yuyoung = BOSS_FX.suhwan; BOSS_FX.stigma = BOSS_FX.kiriti; BOSS_FX.isakH = BOSS_FX.dalmaH; BOSS_FX.azumaH = BOSS_FX.shinH;
/* 연출용 화면 흔들림(설정에서 흔들림을 끄면 안 함). k: 세기 */
function jolt(o, k = 2) { if (opt.shake && !still) anim(o, [[0,0],[k,-k],[-k,k*.5],[0,0]].map(([x,y]) => ({transform:`translate(${x}px,${y}px)`})), {duration:120}); }
/* 필드 안내 띠: 히든 보스 필드(그치지 않는 비·사이코필드·그래스필드)가 깔릴 때 화면 가운데를 가로지르는 띠로 이름과 효과를 보여 줌. 누르면 넘어감 */
async function fieldBanner(e) {
  const o = el('div','fieldban'); o.dataset.t = e.rain ? 'rain' : e.terrain; o.innerHTML = `<b>${e.field}</b><span>${e.desc||''}</span>`; $('#battle').append(o);
  void o.offsetWidth; o.classList.add('in'); await wait(1700); o.classList.remove('in'); o.classList.add('out'); await new Promise(r => setTimeout(r, 260)); o.remove();
}
/* 도트 프레임 띠 재생: 192×108 프레임을 가로로 이은 PNG를 화면에 정수 배율로 꽉 차게(세로 화면은 가운데를 크게) 그림.
   run(a,b,ms): a~b 프레임을 한 칸에 ms씩. 화면을 누르면(go가 바로 끝나면) 마지막 칸으로 건너뜀 */
async function fxStrip(o, src, n, go, fw = 192, fh = 108, fill = true) {   // fill=false면 바탕을 칠하지 않음(투명 그림을 배경 위에 얹을 때)
  const cv = el('canvas','fxc'), im = new Image(); im.src = src; o.querySelector('.who').before(cv);
  await new Promise(r => { if (im.complete) r(); im.onload = r; im.onerror = r; });
  const draw = i => { const r = o.getBoundingClientRect(), d = devicePixelRatio||1; cv.width = Math.round(r.width*d); cv.height = Math.round(r.height*d);
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; if (fill) { c.fillStyle = '#06040a'; c.fillRect(0,0,cv.width,cv.height); }
    let k = Math.max(cv.width/fw, cv.height/fh); if (fw<=192) { if (cv.width < cv.height) k = cv.width/fw*1.5; k = Math.max(1, Math.floor(k)); }   // 작은 도트 그림은 정수 배율, 배경 크기 그림은 화면을 꽉 채움
    c.drawImage(im, i*fw, 0, fw, fh, Math.round((cv.width-fw*k)/2), Math.round((cv.height-fh*k)/2), fw*k, fh*k); };
  let cur = 0; draw(0);
  return { run: async (a, b, ms) => { for (let i=a; i<=b; i++) { cur = i; draw(i); await go(still ? 0 : ms); } }, last: () => draw(n-1) };
}
async function bossIntro() {
  const foes = B.sides[1].map(s => s.trainer).filter(t => t.secret); if (!foes.length) return;
  const id = runId, long = fxLong ?? foes.some(t => !REC.met[t.id]), faces = B.sides[1].filter(sl => sl.trainer.secret).map(sl => sl.party.find(m => m.id===BOSS_FACE[sl.trainer.id]) || sl.party[sl.party.length-1]), o = el('div','boss');
  let done = false, wake = null; const end = () => { done = true; if (wake) wake(); };
  const go = ms => done ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });
  o.innerHTML = `<i class="lb t"></i><i class="lb b"></i><i class="grain"></i><b class="cd" data-n="3"></b><i class="water"></i><i class="rainfx"></i><div class="who"><span class="faces">${faces.map(m => `<img data-k="${m.dex}" alt="">`).join('')}</span><p class="al"></p><p class="nm"></p></div><p class="sub"></p>`;
  o.querySelectorAll('.faces img').forEach(im => spriteSrc(im.dataset.k, false).then(u => im.src = u, () => {}));   // 보스 얼굴: 스프라이트 합본에서 앞모습
  o.addEventListener('pointerdown', end); $('#battle').append(o); if (still) o.classList.add('still');
  BGM.stop(); SFX.halt(); o.classList.add('cut'); if (opt.shake && !still) anim($('#battle'),[[0,0],[3,-2],[-2,1],[0,0]].map(([x,y]) => ({transform:`translate(${x}px,${y}px)`})),{duration:140});
  await go(long ? 520 : 160);
  const fx = foes.map(t => BOSS_FX[t.id]).find(Boolean); if (fx && !done) await fx(o, go, long);
  const al = o.querySelector('.al'), nm = o.querySelector('.nm'), sub = o.querySelector('.sub'), names = foes.map(t => t.name).join(' · '), alias = [...new Set(foes.map(t => t.alias).filter(Boolean))].join(' · ');   // 짝이 같은 별명을 나눠 가지면 한 번만
  o.classList.add('show'); SFX.thud(); await go(long ? 500 : 150);
  const type = async (p, txt, ms) => { if (!long || done) { p.textContent = txt; return; } for (let i=1; i<=txt.length && !done; i++) { p.textContent = txt.slice(0,i); if (txt[i-1]!==' ') SFX.tick(); await go(ms); } p.textContent = txt; };
  await type(al, alias, 70); await go(long ? 260 : 60);
  if (long) { nm.textContent = '???'; await go(520); nm.classList.add('flip'); }
  nm.textContent = names; o.classList.add('lit'); SFX.tag(); if (o.dataset.fx==='sea') SFX.rain();
  const said = foes.map(t => ({t, x:lineOf(t,'vs',B.sides[0].map(s => s.trainer))})).find(v => v.x);   // 자막은 '이름 : 대사'
  if (said && o.dataset.fx) { sub.textContent = `${said.t.name} : ${said.x}`; o.classList.add('subbed'); }
  await go(long ? 1500 : 700); if (id!==runId) return o.remove();
  o.classList.add('out'); await new Promise(r => setTimeout(r, done ? 0 : 260)); o.remove();
}
async function run(sides) {
  dealAliases(sides);
  const id = ++runId; clear(); B = new Battle(sides); atk = null; $('#line').hidden = $('#top').hidden = false; $('#turn').textContent = ''; $('#rain').hidden = $('#terra').hidden = true; show('battle'); setup();
  SFX.preload([...new Set(B.sides.flatMap(sd => sd.flatMap(sl => sl.party.map(m => m.dex))))]);
  await bossIntro(); if (id!==runId) return;
  // 히든 입장 확인: 대결이면 그대로, 항복이면 기록 없이(만남도 안 남김) 선택 화면으로 돌아가 내 쪽은 그대로 두고 상대만 다시 고름
  const hid = B.sides[1].map(s => s.trainer).filter(t => t.secret);
  if (hid.length && await hiddenAsk(hid)==='give') { if (id!==runId) return; ++runId; slots = [...sides[0], ...sides[1].map(() => null)]; $('#cards').dataset.t = ''; wipe(() => pick(mode, true)); return; }   // 미리보기 칸은 처음 들어올 때처럼(맨 앞 카드). 상대 무작위 때 훑던 카드가 남지 않게
  if (id!==runId) return; BGM.play('battle'); await intro(); await playAll(B.start()); let quit = false;
  while (B.winner===null && id===runId) {
    const me = {s:0,k:0}, mine = [];                       // 파트너는 AI가 알아서 움직임
    if (B.alive(me)) { const r = await command(me, false); if (r==='quit') { quit = true; break; } mine.push(r); }
    setFocus(null);
    await playAll(B.turn([...AI.team(B,0,mine), ...AI.team(B,1)]));
    while (B.needReplace().length) { const list = []; for (const p of B.needReplace()) list.push({p, idx: await choose(p)}); await play(B.replace(list)); }
  }
  if (id===runId) result(quit ? 1 : B.winner, quit);
}
async function result(w, quit) {
  const win = w===0; setFocus(null); for (const k in V) gone(V[k]); $('#top').hidden = true; const got = record(w);
  const nm = B.sides[1].map(s => s.trainer.name), last = nm[nm.length-1]; BGM.play(win ? 'win' : 'lose');
  await say(quit ? '승부를 포기했다…' : w<0 ? '양쪽 모두 쓰러졌다!' : win ? `${nm.join(', ')}${josa(last,'과/와').slice(last.length)}의 승부에서 이겼다!` : '눈앞이 캄캄해졌다…');
  $('#line').hidden = true; const side = B.sides[w<0?0:w], all = side.flatMap(s => s.party.map(m => ({m,t:s.trainer}))).sort((a,b) => b.m.dealt-a.m.dealt||b.m.kos-a.m.kos), mvp = all[0], us = B.sides.map(sd => sd.map(x => x.trainer)), talk = w<0 ? [] : [[mvp.t,lineOf(mvp.t,'win',us[1-w])], ...(t => [[t,t?lineOf(t,'lose',us[w]):'']])(w ? us[0][0] : us[1].find(t => lineOf(t,'lose',us[0])))].filter(x => x[1]);
  const rows = B.sides.flatMap((sd,s) => sd.map(sl => ({n:sl.trainer.name, s, d:sl.party.reduce((n,m) => n+m.dealt,0), k:sl.party.reduce((n,m) => n+m.kos,0), l:sl.party.filter(m => m.hp>0).length}))), top = Math.max(1,...rows.map(x => x.d));
  const s = sheet(`<div class="rh"><canvas></canvas><b class="rd">${w<0?'무승부':win?'승리':'패배'}</b><div>${B.turnNo}턴${w<0||!(mvp.m.dealt||mvp.m.kos)?'':`<br>최고 활약: ${mvp.t.name}의 ${mvp.m.name}<br>${mvp.m.dealt} 피해 · ${mvp.m.kos}마리 쓰러뜨림`}</div></div>${talk.map(([t,x]) => `<div class="dt"><b>${t.name}</b> “${x}”</div>`).join('')}${got.map(bg => `<div class="gotb">${badgeSVG(bg,true,34)}<div><b>뱃지 획득!</b><br>${bg.name} · 도감에서 볼 수 있어요</div></div>`).join('')}<div class="rl">${rows.map(x => `<div><b>${x.n}</b><span class="bar"><i style="transform:scaleX(0)"></i><i style="transform:scaleX(${x.d/top});background:${x.s?'var(--red)':'var(--sky)'}"></i></span><span>${x.d} 피해</span><span>${x.k}마리</span></div>`).join('')}</div><div class="three"><button class="bt">다시 하기</button><button class="bt">캐릭터 선택</button><button class="bt">처음으로</button></div>`, 420); s.style.bottom = wide?(H<340?'10px':'20px'):'22%'; s.style.maxHeight = (wide?H-24:H*.72)+'px'; { const t = w<0?'무승부':win?'승리':'패배', z = wide?4:3; SK.on(s.querySelector('canvas'),SK.lettersW(t,z)+14,12*z+z*2+30,() => SK.letters(t,5,z*2+4,z,win?1:2)); }
  anim(s, [{transform:'translateX(-50%) scale(.9)',opacity:0},{transform:'translateX(-50%)',opacity:1}], {duration:240,easing:SPRING});
  redraw = null; const b = s.querySelectorAll('.bt'), go = g => () => { SFX.ok(); leave(g); }; b[0].onclick = go(() => run(lastPick)); b[1].onclick = go(() => pick(mode)); b[2].onclick = go(title); focusFirst(s);
  // 캐릭터 선택은 고른 것을 다 풀고 처음부터(스크롤 아래에 고른 카드가 남아 있으면 헷갈린다는 의견). 예전엔 이 주석이 같은 줄 뒤쪽 코드(처음으로 버튼 연결)를 삼켜서 '처음으로'가 안 먹혔음
}
/* 연출 보기 도구(CONFIG.fxView가 켜진 판에서만 씀): 첫 화면 대신 히든 보스 목록을 보여 주고, 누르면 그 보스의 등장 장면만 틀어 줌.
   fxLong: null이면 평소대로(처음 만나면 긴 연출), true/false면 긴/짧은 연출로 고정 */
let fxLong = null;
/* 히든 입장 확인 창: 등장 장면이 끝난 뒤 '대결/항복'을 고르게 함(run에서 부름). 난이도 경고 포함. 항복은 기록 없이 상대 다시 고르기.
   고른 값('fight'|'give')을 돌려줌. Esc는 항복이 아니라 아무것도 안 함(실수로 지는 일 없게), Enter는 지금 포커스된 버튼 */
function hiddenAsk(foes) {
  return new Promise(done => {
    const col = GROUP_COL[foes[0].group] || '#f2c75a', al = [...new Set(foes.map(t => t.alias).filter(Boolean))].join(' · ');
    const o = el('div','hask'); o.style.setProperty('--gc', col);
    o.innerHTML = `<div class="hk" role="dialog" aria-modal="true" aria-labelledby="hkT"><b class="tg">HIDDEN BOSS</b><p class="hal"></p><h2 id="hkT"></h2>
      <div class="warn"><b>난이도가 높은 상대예요</b><span class="rt"></span></div>
      <div class="two"><button class="bt give">항복</button><button class="bt fight">대결</button></div><p class="hint">항복하면 기록 없이 캐릭터 선택창으로 돌아갑니다</p></div>`;
    o.querySelector('.hal').textContent = al; const rt = (CONFIG.bossRate||{})[foes[0].group]; o.querySelector('.rt').textContent = rt ? `상대 승률 ${rt}%` : ''; o.querySelector('h2').textContent = foes.map(t => t.name).join(' · ');
    const pick = v => () => { SFX.ok(); o.classList.add('out'); setTimeout(() => o.remove(), 180); done(v); };
    o.querySelector('.give').onclick = pick('give'); o.querySelector('.fight').onclick = pick('fight');
    $('#battle').append(o); void o.offsetWidth; o.classList.add('in'); SFX.tag(); o.querySelector('.fight').focus();
  });
}
function fxViewer() {
  const hid = TRAINERS.filter(t => t.secret), groups = [];
  for (const t of hid) { const g = t.solo ? [t] : hid.filter(x => !x.solo && x.group===t.group); if (!groups.some(x => x[0]===g[0])) groups.push(g); }
  const o = el('div','fxv'), al = g => [...new Set(g.map(t => t.alias).filter(Boolean))].join(' · ');
  o.innerHTML = `<h1>히든 보스 연출 보기</h1><p>누르면 등장 장면이 나와요. 장면 중에 화면을 누르면 건너뜀</p><label><input type="checkbox" checked> 처음 만남(긴 연출)</label> <label><input type="checkbox" class="ask" checked> 끝나면 입장 확인 창</label><div class="fl">${groups.map((g,i) => `<button data-i="${i}"><b>${g[0].group}${g.length<2?' · 1대1':''}</b><span>${g.map(t => t.name).join(' · ')}</span><i>${al(g)}</i></button>`).join('')}</div>`;
  document.body.append(o);
  o.querySelectorAll('button').forEach(b => b.onclick = async () => {
    const g = groups[b.dataset.i], me = TRAINERS.filter(t => !t.secret).slice(0, g.length).map(t => t.id), sides = [me, g.map(t => t.id)];
    fxLong = o.querySelector('input').checked; const ask = o.querySelector('.ask').checked; o.hidden = true; dealAliases(sides); ++runId; clear(); B = new Battle(sides); $('#line').hidden = $('#top').hidden = true; show('battle'); setup();
    try { await bossIntro(); if (ask) await hiddenAsk(g); } catch (e) { console.error(e); } BGM.stop(); o.hidden = false; });
}
Promise.all([document.fonts.load('700 12px G','가A'), document.fonts.load('400 12px G','가A'), SK.load()]).catch(() => {}).then(() => { fit(); CONFIG.fxView ? fxViewer() : title(); $('#boot').remove(); });
}
