/* ===================================================================
   skin.js — 겉모습. B 컷 앤 페이스트(전체) + D 만화 칸(대결 화면)
   - 모든 판·글자·아이콘을 캔버스에 화면 칸 단위로 그림. 색은 INK, 장소는 PLACES만 고치면 됨.
   - 장소 그림(assets/places)은 tools/render의 자작 3D 렌더러(C)로 만든 것. 새 장소도 같은 방식으로 만들기로 함(방법은 tools/render/README).
     파일 한 벌: <키>.png(그림) / _g1·_g2(빛 깜빡임용) / _d(깊이 지도, 전투 진입 시점 이동용)
   - 작은 글씨(배율 1)는 프리텐다드로 부드럽게, 큰 글씨는 갈무리 도트로 찍음(SMOOTH).
   =================================================================== */
const INK = { nv:'#0c1440', pp:'#f7f3e6', lm:'#ffe93b', cb:'#2447e8', cb2:'#3b62ff', sk:'#7fd0ff', rd:'#ff5d73', off:'#8f97bd', offt:'#30376a' };
/* 장소: 파일 키: [화면에 쓰는 이름, 보여줄 중심 x, y]. 그림은 720×405, 바닥선은 y 308 */
const PLACES = {
  city:['밤 도시',360,150], revel:['지하도시',360,190], sea:['심해',360,170], ruin:['종말 뒤의 학교',360,180], house:['우리집',360,195], room:['우리집 거실',360,180], plane:['비행기 객실',360,190],
  floaty:['떠다니는 교실',330,170], cinema:['우주로 열린 극장 로비',420,200], train:['노을 지는 통학열차',360,205], temple:['연등 켜진 백악사',360,215], undead:['한밤의 폐허',380,190], fog:['구름 사이 허공',360,220], asadal:['해와 달과 다섯 봉우리',360,180], bamboo:['대나무 숲 저택',360,190],
};
/* 캐릭터에 place가 없으면 소속 장소를 씀 */
const GROUP_PLACE = { 'REVEL HEART':'revel', '이방의 묵시록':'ruin', '까투리사냥':'plane', '비밀 내레이터 클럽':'floaty', '살아있는 시체들의 밤':'undead', '아사달의 계승자들':'asadal', '통학열차':'train', '백악사':'temple', '흉터':'bamboo' };
const placeOf = t => PLACES[t.place] ? t.place : GROUP_PLACE[t.group] || 'city';

const SK = (() => {
let view = null;
const G = {c:null, W:640, H:360}, rnd = Math.round, img = {}, D8 = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]];
/** 캔버스를 만들고 그 위에 그리기 */
/* 캔버스는 기기 화소로 만들고(R배), 그리는 좌표는 화면 칸 단위. 도트는 또렷하게, 작은 글씨는 부드럽게 나옴 */
let R = 1; const setR = r => { R = Math.max(1, r|0); };
function on(cv, w, h, f) { if (cv.width!==w*R||cv.height!==h*R) { cv.width = w*R; cv.height = h*R; } if (cv.style.width!==w+'px') { cv.style.width = w+'px'; cv.style.height = h+'px'; } const o = {...G}; G.c = cv.getContext('2d'); G.W = w; G.H = h; G.c.setTransform(R,0,0,R,0,0); G.c.imageSmoothingEnabled = false; G.c.clearRect(0,0,w,h); f(w,h); Object.assign(G,o); return cv; }
const rect = (x,y,w,h,c) => { G.c.fillStyle = c; G.c.fillRect(rnd(x),rnd(y),rnd(w),rnd(h)); };
function spans(p, cb) {
  let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = Math.min(y0,q[1]); y1 = Math.max(y1,q[1]); } y0 = Math.max(0,Math.floor(y0)); y1 = Math.min(G.H,Math.ceil(y1));
  for (let y=y0;y<y1;y++) { const xs = [], m = y+.5; for (let i=0;i<p.length;i++) { const a = p[i], b = p[(i+1)%p.length]; if ((a[1]<=m)!==(b[1]<=m)) xs.push(a[0]+(m-a[1])/(b[1]-a[1])*(b[0]-a[0])); }
    xs.sort((a,b) => a-b); for (let i=0;i+1<xs.length;i+=2) { const a = Math.max(0,rnd(xs[i])), b = Math.min(G.W,rnd(xs[i+1])); if (b>a) cb(a,b,y); } } }
function poly(p, col, pat) { G.c.fillStyle = col; spans(p, (a,b,y) => { if (!pat) return G.c.fillRect(a,y,b-a,1); let s = -1; for (let x=a;x<=b;x++) { const v = x<b && pat(x,y); if (v) { if (s<0) s = x; } else if (s>=0) { G.c.fillRect(s,y,x-s,1); s = -1; } } }); }
const move = (p,dx,dy) => p.map(([x,y]) => [x+dx,y+dy]), lean = (p,cx,cy,ky) => p.map(([x,y]) => [x,y+(x-cx)*ky]);
const grow = (p,n,c) => { for (let k=1;k<=n;k++) for (const [dx,dy] of D8) if (k===n||n<3) poly(move(p,dx*k*(dx&&dy?.75:1),dy*k*(dx&&dy?.75:1)),c); };
const par = (x,y,w,h,k=.28) => [[x+h*k,y],[x+w+h*k,y],[x+w,y+h],[x,y+h]];
const star = (x,y,r,n,k,a=0) => Array.from({length:n*2},(_,i) => { const t = a+i*Math.PI/n, q = i%2?r*k:r; return [x+Math.cos(t)*q,y+Math.sin(t)*q]; });
const burst = (x,y,rx,ry,n) => Array.from({length:n*2},(_,i) => { const t = i*Math.PI/n+.13, k = i%2?.70+.1*Math.sin(i):.94+.10*Math.sin(i*2.3); return [x+Math.cos(t)*rx*k,y+Math.sin(t)*ry*k]; });
const dots = (s,f) => (x,y) => { const r = f(x,y); if (r<=0) return false; const k = (Math.floor(y/s)&1)*s/2, u = ((x+k)%s)-s/2+.5, v = (y%s)-s/2+.5; return u*u+v*v<r*r; };
const mix = (a,b,t) => '#'+[1,3,5].map(i => rnd(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');

/* 글자: 갈무리 글꼴을 한 번 찍어 도트로 외워 둠(캐시). 처음 쓰는 글자도 저절로 됨 */
const cache = {}, tmp = document.createElement('canvas'); tmp.width = 24; tmp.height = 20; const tc = tmp.getContext('2d',{willReadFrequently:true});
function glyph(ch, f) { const k = f+ch; if (cache[k]) return cache[k]; tc.clearRect(0,0,24,20); tc.font = `${f==='r'?400:700} 12px G`; tc.fillStyle = '#000'; tc.fillText(ch,3,14); const d = tc.getImageData(0,0,24,20).data, runs = [];
  for (let y=0;y<20;y++) for (let x=0;x<24;x++) if (d[(y*24+x)*4+3]>110) { let e = x+1; while (e<24 && d[(y*24+e)*4+3]>110) e++; runs.push([x-3,y-3,e-x]); x = e; } return cache[k] = {w:rnd(tc.measureText(ch).width), runs}; }
const SMOOTH = true, sfont = o => `${(o.f||'b')==='r'?500:700} ${o.fs||12.5*(o.s||1)}px P, G, sans-serif`;
const width = (s,o={}) => { if (SMOOTH && (o.s||1)===1) { tc.font = sfont(o); return rnd(tc.measureText(s).width); } let w = 0; for (const c of s) w += glyph(c,o.f||'b').w; return w*(o.s||1); };
const fit = (s,max,k) => { while (k>1 && width(s,{s:k})>max) k--; return k; };
/** s배율 f굵기('b','r') fs부드러운 글씨 크기(px) a정렬 kx·ky기울기 ol테두리색 on두께 sh그림자 */
function text(s, x, y, col, o={}) {
  if (SMOOTH && (o.s||1)===1) { const c = G.c, W = width(s,o), kx = o.kx||0, yb = y+Math.round((o.fs||12.5)*.88); let X = x-W*(o.a||0); c.save(); c.font = sfont(o); c.textBaseline = 'alphabetic'; c.transform(1,0,-kx,1,kx*yb,0); c.lineJoin = 'round';
    if (o.sh) { c.fillStyle = o.sh[2]; if (o.on) { c.strokeStyle = o.sh[2]; c.lineWidth = o.on*2; c.strokeText(s,X+o.sh[0],yb+o.sh[1]); } c.fillText(s,X+o.sh[0],yb+o.sh[1]); }
    if (o.on) { c.strokeStyle = o.ol; c.lineWidth = o.on*2; c.strokeText(s,X,yb); } c.fillStyle = col; c.fillText(s,X,yb); c.restore(); return; }
  const k = o.s||1, f = o.f||'b', kx = o.kx||0, ky = o.ky||0, W = width(s,o), H = 12*k; x = rnd(x-W*(o.a||0)); y = rnd(y); const mid = x+W/2;
  const pass = (dx,dy,c) => { G.c.fillStyle = c; let px = x; for (const ch of s) { const g = glyph(ch,f); for (const [gx,gy,n] of g.runs) { const X = px+gx*k+dx, Y = y+gy*k+dy;
      if (!kx && !ky) G.c.fillRect(X,Y,n*k,k); else if (!ky) for (let q=0;q<k;q++) G.c.fillRect(X+rnd((H-gy*k-q)*kx),Y+q,n*k,1); else for (let q=0;q<n*k;q++) G.c.fillRect(X+q,Y+rnd((X+q-mid)*ky),1,k); } px += g.w*k; } };
  const n = o.on||0; if (o.sh) { if (n) for (const [dx,dy] of D8) pass(dx*n+o.sh[0],dy*n+o.sh[1],o.sh[2]); pass(...o.sh); }
  if (n) for (let q=n;q>0;q=q>2?q-2:q-1) for (const [dx,dy] of D8) pass(dx*q,dy*q,o.ol); pass(0,0,col); }

/* 오려 붙인 이름 글자 */
const LC = [['pp','nv'],['lm','nv'],['nv','pp'],['sk','nv']], LK = [-.10,.08,-.05,.12];
const lettersW = (s,z) => { let w = 0; [...s].forEach((c,i) => w += glyph(c,'b').w*(z+(i%2&&z>2?1:0))+6); return w+4; };
const lettersFit = (s,max,z) => { while (z>1 && lettersW(s,z)>max) z--; return z; };
function letters(s, x, y, z0, seed=0) { let X = x; [...s].forEach((c,i) => { const q = (i+seed)%4, z = z0+(i%2&&z0>2?1:0), w = glyph(c,'b').w*z+10, h = 12*z+10, dy = i%2?-z0*2:Math.floor(z0*.8), k = LK[q]*(z0<3?.6:1); const p = lean([[X,y+dy+3],[X+w,y+dy],[X+w-3,y+dy+h],[X+2,y+dy+h-3]],X+w/2,0,k), sh = z0<3?2:4;
  poly(move(p,sh,sh+1),'#091036'); poly(p,INK[LC[q][0]]); text(c,X+w/2,y+dy+5,INK[LC[q][1]],{s:z,a:.5,ky:k}); X += w-4; }); }

/* 타입 문양 13×13 */
const ICON = {
 water:'......#......|.....###.....|.....###.....|....#####....|...#######...|..#########..|..#########..|.###########.|.##.########.|.##.########.|..##.######..|...#######...|.....###.....',
 dark:'.....####....|...####......|..####.......|.####........|.###.........|####.........|####.......#.|#####......#.|.#####...###.|.###########.|..#########..|...#######...|.....###.....',
 poison:'...#######...|..#########..|.###########.|.##..###..##.|.##..###..##.|.###########.|..####.####..|...#######...|...#.#.#.#...|.............|.##.......##.|...##.#.##...|.....###.....',
 ice:'......#......|...#..#..#...|....#.#.#....|.#...###...#.|..##..#..##..|....#####....|####.###.####|....#####....|..##..#..##..|.#...###...#.|....#.#.#....|...#..#..#...|......#......',
 ghost:'....#####....|..#########..|.###########.|.##..###..##.|.##..###..##.|.###########.|.###########.|.####...####.|.###########.|.###########.|.###########.|.###.###.###.|..#...#...#..',
 fire:'......#......|.....##......|.....###.....|...#.####....|..##.#####...|..#########..|.###########.|.#####.#####.|.####...####.|.###.....###.|..##.....##..|..###...###..|....#####....',
 flying:'.............|.........####|......######.|....########.|..#########..|.##########..|.########....|########.....|.##..####....|.#...###.....|.....##......|....##.......|....#........',
 normal:'.....###.....|...#######...|..#########..|.###.....###.|.##.......##.|###.......###|###.......###|###.......###|.##.......##.|.###.....###.|..#########..|...#######...|.....###.....',
 electric:'.......####..|......####...|.....####....|....####.....|...####......|..#########..|.#########...|.....####....|....####.....|...####......|...###.......|..##.........|..#..........',
 grass:'..........###|......######.|....########.|...#######.#.|..######.##..|..#####.###..|.#####.####..|.####.#####..|.###.#####...|.##.#####....|.#.####......|.##..........|#............',
 fighting:'..##.##.##...|.##.##.##.##.|.##.##.##.##.|.##.##.##.##.|.###########.|.###########.|.####....###.|.###.######..|.###########.|..#########..|..########...|...#######...|...#######...',
 ground:'.............|.....###.....|....#####....|...#######...|...##.####...|..##.######..|..#.#######..|.#.#########.|.............|.###########.|.............|#############.|.............',
 psychic:'.............|....#####....|..#########..|.###.....###.|##..#####..##|#..##...##..#|...##.#.##...|#..##...##..#|##..#####..##|.###.....###.|..#########..|....#####....|.............',
 bug:'..#.......#..|...#.....#...|....#####....|...#######...|.#...###...#.|.###..#..###.|.####.#.####.|.####.#.####.|.####.#.####.|.####.#.####.|..###.#.###..|...##.#.##...|.....#.#.....',
 rock:'.............|.....####....|....#####.#..|...#####.###.|..#####.####.|..####.#####.|.####.######.|.###.#######.|###.########.|##.##########|.############|.###########.|.............',
 dragon:'#...........#|##.........##|.###.....###.|.####.#.####.|.###########.|..#########..|..#.#####.#..|..#########..|...#######...|...#######...|....#.#.#....|....#####....|.....###.....',
 steel:'....#####....|...#######...|..#########..|.####...####.|.###.....###.|####.....####|####.....####|.###.....###.|.####...####.|..#########..|...#######...|....#####....|.............',
 fairy:'......#......|.....###.....|.....###.....|#...#####...#|.###########.|..#########..|...#######...|..#########..|.###########.|#...#####...#|.....###.....|.....###.....|......#......'};
const IC = {}; for (const k in ICON) IC[k] = ICON[k].split('|');
function icon(k, x, y, s, c) { const g = IC[k]; if (!g) return; G.c.fillStyle = c; x = rnd(x-6.5*s); y = rnd(y-6.5*s); g.forEach((r,j) => { for (let i=0;i<13;i++) if (r[i]==='#') { let q = i; while (r[q]==='#') q++; G.c.fillRect(x+i*s,y+j*s,(q-i)*s,s); i = q; } }); }
const TC = {normal:'#8d8a80',electric:'#f0b400',grass:'#3fae4a',fighting:'#d8434a',ground:'#b9823a',psychic:'#f0508c',bug:'#86a81e',rock:'#a08a4a',dragon:'#6450e6',steel:'#6d8798',fairy:'#ee6fb6',water:'#2f8cf0',dark:'#5a4668',poison:'#a24ad0',ice:'#22b8cc',ghost:'#6a56c8',fire:'#ff6a2e',flying:'#6f8df0'};      // 판과 표식에 쓰는 밝은 타입 색(data.js TYPES의 색은 글자용 어두운 색)
const tcol = t => TC[t] || TYPES[t][1];

/* 배경 */
// 빛이 하나도 없는(전부 투명) 빛 레이어는 파일을 두지 않음: 게임 파일 수 한도(512개) 때문. 여기 적힌 것은 불러오지 않음
const NOGLOW = new Set(['asadal_g1','floaty_g1','floaty_g2','fog_g1','fog_g2','room_g1','temple_g1','temple_g2']);
const load = () => Promise.all(Object.keys(PLACES).flatMap(k => [k, k+'_g1', k+'_g2', k+'_d']).filter(k => !NOGLOW.has(k)).map(k => new Promise(r => { const i = new Image(); i.onload = () => { img[k] = i; r(); }; i.onerror = r; i.src = `assets/places/${k}.png`; })));
/** 다각형 안에 장소 그림 */
function pic(p, k, cx, cy) { const im = img[k]; if (!im) return poly(p,INK.cb); let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (const [x,y] of p) { x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y); } x0 = Math.max(0,x0); y0 = Math.max(0,y0); x1 = Math.min(G.W,x1); y1 = Math.min(G.H,y1);
  const z = Math.max(1,Math.ceil(Math.max((x1-x0)/720,(y1-y0)/405))), cl = (v,a,b) => Math.max(a,Math.min(b,v)), ox = rnd(cl(PLACES[k][1]*z-cx,-x0,720*z-x1)), oy = rnd(cl(PLACES[k][2]*z-cy,-y0,405*z-y1)); spans(p,(a,b,y) => G.c.drawImage(im,Math.floor((a+ox)/z),Math.floor((y+oy)/z),Math.max(1,(b-a)/z),1,a,y,b-a,1)); }
/** 전투 배경: 바닥선을 hz에 맞추고, 모자란 바닥은 아래 띠를 거울로 이어 채움 */
/* 시점 이동: 깊이 지도대로 가까운 곳일수록 많이 옮김(가장 먼 곳은 고정). 그림 칸 단위로 거꾸로 찾아 그려 구멍이 안 생김.
   file://로 열면 캔버스가 막혀 실패하는데, 그때는 그냥 원본을 씀 */
const warpC = {};
function warped(k, A) {
  const im = img[k], dm = img[k+'_d']; if (!im || !dm || !A || warpC[k]===false) return im; try {
  let c = warpC[k]; if (!c) { const rd = i => { const t = document.createElement('canvas'); t.width = 720; t.height = 405; const x = t.getContext('2d', {willReadFrequently:true}); x.drawImage(i,0,0); return x.getImageData(0,0,720,405); };
    const s = rd(im), d = rd(dm), D = new Uint8Array(720*405); for (let i=0;i<D.length;i++) D[i] = d.data[i*4];
    const out = document.createElement('canvas'); out.width = 720; out.height = 405; const ox = out.getContext('2d'); c = warpC[k] = {S:new Uint32Array(s.data.buffer), D, out, ox, buf:ox.createImageData(720,405)}; }
  const {S, D, out, ox, buf} = c, O = new Uint32Array(buf.data.buffer), a = A/255;
  for (let y=0, r=0; y<405; y++, r+=720) for (let x=0; x<720; x++) { let s = Math.round(x-a*D[r+x]); s = s<0?0:s>719?719:s; s = Math.round(x-a*D[r+s]); s = s<0?0:s>719?719:s; O[r+x] = S[r+s]; }
  ox.putImageData(buf,0,0); return out; } catch { warpC[k] = false; return im; }
}
function place(cv, W, H, k, hz, dx = 0) { on(cv,W,H,() => { const im = warped(k, Math.round(dx)); if (!im) return rect(0,0,W,H,INK.cb); const z = Math.max(1,Math.ceil(W/720)), oy = Math.min(0,rnd(hz-308*z)), ox = -rnd((720*z-W)/2); view = {k,z,ox,oy,W,H}; G.c.drawImage(im,ox,oy,720*z,405*z); let y = 405*z+oy, flip = true;
  // 그림 아래가 모자라면 바닥 띠(아래 85줄)를 거울처럼 번갈아 이어 붙임 — 늘려서 번지지 않게
  while (y<H) { const h = 85*z; G.c.save(); if (flip) { G.c.translate(0,y+h); G.c.scale(1,-1); G.c.drawImage(im,0,320,720,85,ox,0,720*z,h); } else G.c.drawImage(im,0,320,720,85,ox,y,720*z,h); G.c.restore(); y += h; flip = !flip; } }); }


/* 가로 자르기는 늘 그림 가운데 기준(창 폭을 줄이면 양쪽이 같이 잘림). 예전엔 장소마다 초점 x로 맞췄는데, 초점이 가운데가 아니면 한쪽 끝에 붙어서 한쪽만 잘려 나갔음.
   PLACES의 두 번째 값(초점 x)은 이제 배경 입자 위치 계산 등에서만 씀 */
/* ---------- 배경 움직임: 빛 깜빡임 + 장소별 작은 입자 (그림 좌표 720×405, 그림 한 칸 단위로 움직임) ---------- */
const FXP = {
  city:   {glow:'twinkle', p:[{t:'blink',n:14,box:[0,0,720,140],c:['#fff6d0','#c8d8ff'],s:1,v:.05}]},
  revel:  {glow:'neon', p:[{t:'fall',n:12,box:[120,0,600,320],c:['#c8b0ff','#8ae8ff'],s:1,h:3,v:5},{t:'mote',n:8,box:[150,150,570,300],c:['#ff9ad8'],s:1,v:.15}]},
  sea:    {glow:'pulse', p:[{t:'rise',n:18,box:[0,40,720,330],c:['#d8f8ff','#9ae0ff'],s:2,v:.7,sw:1.2},{t:'fish',n:7,box:[0,40,720,170],c:['#1a3a78','#24508e'],s:1,v:.5},{t:'mote',n:10,box:[0,0,720,260],c:['#bff0ff'],s:1,v:.12}]},
  ruin:   {p:[{t:'rise',n:30,box:[0,120,720,400],c:['#ffb070','#ffd890','#ff8a5a'],s:2,h:1,v:.6,sw:1.5,dx:.45},{t:'fall',n:8,box:[0,0,720,330],c:['#8a6a78'],s:1,h:1,v:.35,sw:1.2}]},
  plane:  {glow:'pulse', p:[{t:'mote',n:22,box:[360,60,720,330],c:['#fff4d8','#ffe8b0'],s:1,v:.12}]},
  floaty: {p:[{t:'mote',n:16,box:[0,0,720,300],c:['#fff8f0'],s:1,v:.12},{t:'rise',n:10,box:[0,60,720,320],c:['#ffffff','#f0e8ff'],s:3,h:2,v:.25,sw:2}]},
  cinema: {glow:'neon', p:[{t:'mote',n:26,box:[120,150,420,405],c:['#e8f4ff','#c8e0ff'],s:1,v:.1}]},
  undead: {glow:'neon', p:[{t:'drift',n:4,box:[0,230,720,330],c:['#cfe8d8'],v:.25},{t:'blink',n:9,box:[0,220,720,330],c:['#d8ff8a'],s:2,v:.25}]},
  fog:    {p:[{t:'drift',n:3,box:[0,150,720,250],c:['#f4f0ff'],v:.18},{t:'mote',n:14,box:[60,0,700,300],c:['#ffe8b0'],s:1,v:.1}]},
  asadal: {p:[{t:'fall',n:16,box:[0,0,720,330],c:['#ffb8d0','#ffd8e4'],s:2,h:1,v:.55,sw:2.2},{t:'blink',n:12,box:[0,245,720,285],c:['#f4fcff'],s:1,v:0}]},
  train:  {glow:'pulse', p:[{t:'mote',n:20,box:[0,170,720,380],c:['#fff0d0','#ffd8a0'],s:1,v:.12},{t:'blink',n:10,box:[0,190,250,300],c:['#ffe8a0'],s:1,v:.2}]},   // 햇빛 속 먼지와 창밖 불빛
  temple: {glow:'pulse', p:[{t:'fall',n:10,box:[0,0,720,330],c:['#ffb8d0','#ffd8a0'],s:2,h:1,v:.4,sw:2},{t:'mote',n:12,box:[60,60,660,300],c:['#fff0c0'],s:1,v:.1}]},   // 꽃잎과 연등 불빛 먼지
  room:   {glow:'pulse', p:[{t:'mote',n:26,box:[120,40,460,300],c:['#fff8e0','#fff0c0'],s:1,v:.1}]},   // 창으로 드는 햇살 속 먼지
  house:  {glow:'pulse', p:[{t:'fall',n:12,box:[60,140,360,340],c:['#ffe04a','#fff27a'],s:2,h:1,v:.35,sw:2},{t:'mote',n:14,box:[0,60,720,320],c:['#fff8e0'],s:1,v:.1}]},   // 개나리 꽃잎과 햇빛 먼지
  bamboo: {glow:'pulse', p:[{t:'blink',n:16,box:[0,150,720,340],c:['#e8ff7a','#c8ff8a'],s:2,v:.3},{t:'fall',n:5,box:[0,0,720,320],c:['#7ab84a','#a8d060'],s:2,h:1,v:.4,sw:2.5}]},
};
const fxState = {k:null, P:[], t:0, a:[0,0]};
function fxReset(k) { const cf = FXP[k]||{p:[]}, R = (a,b) => a+Math.random()*(b-a); fxState.k = k; fxState.P = []; fxState.t = 0;
  for (const e of cf.p) for (let i=0;i<e.n;i++) { const [x0,y0,x1,y1] = e.box; fxState.P.push({e, x:R(x0,x1), y:R(y0,y1), ph:Math.random()*6.283, c:e.c[i%e.c.length], d:Math.random()<.5?-1:1, w:e.t==='drift'?R(110,220):0}); } }
function fxStep(cv) { const v = view; if (!v) return; if (fxState.k!==v.k) fxReset(v.k);
  const cf = FXP[v.k]||{p:[]}, S = fxState, t = ++S.t;
  on(cv, v.W, v.H, () => { const c = G.c, z = v.z, X = x => v.ox+Math.round(x)*z, Y = y => v.oy+Math.round(y)*z;
    // 빛 깜빡임: 어둡게 한 빛 그림을 겹쳐 잠깐 꺼지는 것처럼
    if (cf.glow) for (const g of [1,2]) { const im = img[v.k+'_g'+g]; if (!im) continue; let a = 0;
      if (cf.glow==='pulse') a = .22+.22*Math.sin(t*.13+g*2.1);
      else if (cf.glow==='twinkle') a = (Math.sin(t*.05*g+g)>.85 ? .7 : 0);
      else a = ((t+g*17)%53<3 || (t+g*29)%97<2) ? .85 : 0;
      if (a>0) { c.globalAlpha = a; c.drawImage(im,v.ox,v.oy,720*z,405*z); } }
    c.globalAlpha = 1;
    for (const p of S.P) { const e = p.e, [x0,y0,x1,y1] = e.box, s = (e.s||1)*z;
      if (e.t==='fall') { p.y += e.v; p.x += Math.sin(t*.08+p.ph)*(e.sw||0)*.3; if (p.y>y1) { p.y = y0; p.x = x0+Math.random()*(x1-x0); } c.fillStyle = p.c; c.fillRect(X(p.x),Y(p.y),s,(e.h||1)*z); }
      else if (e.t==='rise') { p.y -= e.v; p.x += (e.dx||0)+Math.sin(t*.07+p.ph)*(e.sw||0)*.3; if (p.y<y0||p.x>x1) { p.y = y1; p.x = x0+Math.random()*(x1-x0); } c.fillStyle = p.c; c.fillRect(X(p.x),Y(p.y),s,(e.h||e.s||1)*z); }
      else if (e.t==='mote') { p.x += Math.sin(t*.03+p.ph)*e.v; p.y += Math.cos(t*.025+p.ph*1.3)*e.v; const on_ = Math.sin(t*.06+p.ph*3)>-.3; if (on_) { c.fillStyle = p.c; c.globalAlpha = .75; c.fillRect(X(p.x),Y(p.y),s,s); c.globalAlpha = 1; } }
      else if (e.t==='blink') { p.x += Math.sin(t*.02+p.ph)*(e.v||0); p.y += Math.cos(t*.017+p.ph)*(e.v||0)*.6; const b = Math.sin(t*.09+p.ph*5); if (b>.3) { c.fillStyle = p.c; c.fillRect(X(p.x),Y(p.y),s,s); if (b>.8) { c.globalAlpha = .45; c.fillRect(X(p.x-1),Y(p.y),s,s); c.fillRect(X(p.x+1),Y(p.y),s,s); c.fillRect(X(p.x),Y(p.y-1),s,s); c.fillRect(X(p.x),Y(p.y+1),s,s); c.globalAlpha = 1; } } }
      else if (e.t==='fish') { p.x += e.v*p.d; p.y += Math.sin(t*.05+p.ph)*.15; if (p.x<x0-10) p.x = x1+8; if (p.x>x1+10) p.x = x0-8; c.fillStyle = p.c; const fx_ = X(p.x), fy = Y(p.y); c.fillRect(fx_,fy,4*z,z*2); c.fillRect(fx_+(p.d>0?-z:4*z),fy-z,z,z*4); }
      else if (e.t==='drift') { p.x += e.v; if (p.x>x1+p.w) p.x = x0-p.w; c.fillStyle = p.c; for (let j=0;j<10;j++) { const yy = p.y+j, half = p.w*.5*Math.sqrt(Math.max(0,1-((j-4.5)/5)**2)); for (let i=-half;i<half;i+=2) if (((Math.round(p.x+i)>>1)+j)&1) { c.globalAlpha = .18; c.fillRect(X(p.x+i),Y(yy),2*z,z); } } c.globalAlpha = 1; } }
  }); }

/* ---------- B 스타일 부품 ---------- */
const B = {
  /** 판 하나. st: idle·cur·press·off */
  plate(x, y, w, h, st, off) { const p = par(x,y,w,h); if (st) { poly([[x-12,y+h+6],[x+3,y-7],[x+w+h*.28+16,y-3],[x+w+6,y+h+4]],off?INK.off:INK.lm); poly(p,off?INK.offt:INK.nv); } else { poly(move(p,4,4),INK.nv); poly(p,off?INK.off:INK.pp); } return p; },
  token(m, r, x, y) { const ty = m.types, c = tcol(ty[0]), c2 = tcol(ty[1]||ty[0]), P = k => [[x-r*k,y-r*.55*k],[x+r*.35*k,y-r*1.05*k],[x+r*1.05*k,y-r*.10*k],[x+r*.55*k,y+r*k],[x-r*.75*k,y+r*.72*k]], sh = Math.max(3,rnd(r*.1));
    poly(move(P(1.16),sh,sh+1),INK.nv); poly(P(1.16),INK.pp); poly(P(1),c); poly(P(1),mix(c,INK.nv,.35),dots(r>40?7:5,(X,Y) => ((X-x)+(Y-y)+r*.3)/r*(r>40?3:2))); poly([[x+r*.55,y+r],[x+r*1.05,y-r*.1],[x+r*.2,y+r*.9]],c2); icon(ty[0],x,y,Math.max(1,Math.floor(r/9)),INK.pp); if (m.shiny) poly(star(x-r*.72,y-r*.72,Math.max(6,r*.24),4,.35),INK.lm); },
  slab(p, c, y0, k, c2) { poly(p,INK.nv); const q = p.inner; poly(q,c); poly(q,c2||mix(c,'#ffffff',.18),dots(9,(x,y) => (y-y0)/k)); },
  /** 화면 전환. t 0→1 덮기, 1→2 걷기 */
  wipe(W, H, t) { const s = H/4, X = q => -s*2.4+(W+s*4.4)*q, C = [INK.lm,INK.pp,INK.sk,INK.nv], cut = (l,r,c) => poly([[l+s,0],[r+s,0],[r-s,H],[l-s,H]],c), q = t<=1?t:t-1, e = [0,.115,.23,.345].map(d => X(Math.max(0,Math.min(1,q*1.35-d)))); if (t<=1) C.forEach((c,i) => cut(-W,e[i],c)); else { cut(e[0],W*2,INK.nv); cut(e[1],e[0],INK.sk); cut(e[2],e[1],INK.pp); cut(e[3],e[2],INK.lm); } },
};
/* ---------- D 만화 칸: 대결 화면 ---------- */
const K = '#17131f', PW = '#fffdf6', PY = '#ffd93b', PR = '#ff4f45', PC = '#2fb8e6';
const edge = (p,n) => { for (let i=0;i<p.length;i++) { const a = p[i], b = p[(i+1)%p.length], dx = b[0]-a[0], dy = b[1]-a[1], s = Math.max(1,Math.ceil(Math.hypot(dx,dy))); G.c.fillStyle = K; for (let j=0;j<=s;j++) G.c.fillRect(rnd(a[0]+dx*j/s-n/2),rnd(a[1]+dy*j/s-n/2),n,n); } };
const cap = (s,x,y,c,a) => { const w = width(s)+16; x -= a?w:0; rect(x-2,y-2,w+4,23,K); rect(x,y,w,19,c); text(s,x+8,y+4,K); };
/** us, foe: 캐릭터 목록. a, b: 두 칸이 들어온 정도 0..1, v: VS 크기 0..1 */
function versus(W, H, us, foe, a, b, v, says = ['','']) {
  rect(0,0,W,H,PW); const m = 8, hi = H*.32, lo = H*.64, A = [[m,m],[W-m,m],[W-m,hi],[m,lo]].map(([x,y]) => [x-(1-a)*W,y]), Z = [[m,lo+12],[W-m,hi+12],[W-m,H-m],[m,H-m]].map(([x,y]) => [x+(1-b)*W,y]);
  const near = us[us.length-1]; if (a>.02) { pic(A,placeOf(us[0]),W*.62,H*.22); edge(A,4); } if (b>.02) { pic(Z,placeOf(foe[0]),W*.35,H*.80); edge(Z,4); }
  const names = (l,right,dx) => { const two = l.length>1, mx = W*(W>500?(two?.5:.48):(two?.62:.82)), z = Math.min(...l.map(t => fit(t.name,mx,two?(W>500?4:3):(W>500?7:5)))), step = 12*z+(two?26:0); l.forEach((t,i) => { const x = right?W-26:26, y = right ? H-(l.length-i)*(step+4)-(two?6:34) : 34+i*(step+4); text(t.name,x+dx,y+(two?0:0),PW,{s:z,a:right?1:0,ky:two?0:-.07,ol:K,on:z>3?5:3,sh:[z>3?5:3,z>3?6:3,right?PC:PR]}); if (two) text(t.group,x+dx,y+12*z+7,PW,{a:right?1:0,ol:K,on:2}); }); return right ? H-l.length*(step+4)-(two?6:34) : 34+l.length*(step+4); };
  const uy = names(us,false,-(1-a)*W), fy = names(foe,true,(1-b)*W), side = W>500; if (us.length<2) cap(us[0].group,18-(1-a)*W,16,PY); if (foe.length<2) cap(foe[0].group,W-20+(1-b)*W,H-36,PY,1);
  const say = (s,x,y,al,up,notail) => { const mx = Math.min(W*(W<=500?.78:notail?.44:.27),300), ls = ['']; for (const w of s.split(' ')) { const t = ls[ls.length-1], n = t?t+' '+w:w; if (t && width(n)>mx) ls.push(w); else ls[ls.length-1] = n; } const w = Math.max(...ls.map(l => width(l)))+22, h = ls.length*15+9; x -= al?w:0; y -= up?h:0;
    const p = [[x+6,y],[x+w-6,y],[x+w,y+6],[x+w,y+h-6],[x+w-6,y+h],[x+6,y+h],[x,y+h-6],[x,y+6]], tx = al?x+w-34:x+20, tail = up?[[tx,y+h-1],[tx+12,y+h-1],[tx+(al?14:-2),y+h+9]]:[[tx,y+1],[tx+12,y+1],[tx+(al?14:-2),y-8]]; grow(p,2,K); if (!notail) grow(tail,2,K); poly(p,PW); if (!notail) poly(tail,PW); ls.forEach((l,i) => text(l,x+11,y+6+i*15,K)); };
  if (v>=1) { const [s0,s1] = says.map(x => x && x.text ? x : {text:x||''}), tag = (l,s) => l.length>1 && s.who ? s.who+': '+s.text : s.text;
    if (s0.text) side && us.length>1 ? say(tag(us,s0),W-24,18,1,0,1) : say(tag(us,s0),24,uy+(us.length>1?8:20)); if (s1.text) side && foe.length>1 ? say(tag(foe,s1),24,H-20,0,1,1) : say(tag(foe,s1),W-24,fy-(foe.length>1?12:16),1,1); }
  if (v>0) { const r = Math.min(W*.17,H*.19,68)*v, p = burst(W/2,H*.49,r*1.35,r,13); grow(p,3,K); poly(p,PR); const z = r>50?5:4; text('VS',W/2+1,H*.49-6*z,PW,{s:z,a:.5,ky:-.08,ol:K,on:3}); } }
return { setR, fxStep, on, G, rect, poly, move, lean, grow, par, star, burst, dots, mix, text, width, fit, letters, lettersW, lettersFit, icon, tcol, pic, place, load, B, versus };
})();
