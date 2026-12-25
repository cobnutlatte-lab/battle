const fs=require('fs'); const D=process.argv[2]||'data.js',E=process.argv[3]||'engine.js';
new Function('OUT',fs.readFileSync(D,'utf8')+fs.readFileSync(E,'utf8')+String.raw`
let seed=7;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
Battle.prototype.fixedLead=true;   // 규칙 시험은 엔트리 첫 번째가 나오는 걸 전제로 함(선봉 고르기 시험만 따로 끔)
let ok=0,fail=[];const T=(n,c,info)=>{c?ok++:fail.push(n+(info!==undefined?' → '+JSON.stringify(info):''))};
const all=TRAINERS.flatMap(t=>t.party.map(m=>({...m})));const me={s:0,k:0},en={s:1,k:0};
// 아무 효과도 없는 허수아비: 특성·도구 없음, HP 많음
const mk=(sp,mv,o={})=>{const m=makeMon({sp,ability:o.ability||'keenEye',nature:'hardy',moves:mv,item:o.item||''});if(o.types)m.types=o.types;if(o.big){m.max=m.hp=5000;m.stats.hp=5000}if(o.stats)Object.assign(m.stats,o.stats);return m};
const bt=(a,b,rng=R,more={})=>{const B=new Battle(more.dbl?[['kim','joo'],['dohyun','idan']]:[['kim'],['dohyun']],rng);B.sides[0][0].party=[a,mk('eevee',['quickAttack'],{big:1})];B.sides[1][0].party=[b,mk('eevee',['quickAttack'],{big:1})];if(more.dbl){B.sides[0][1].party=[more.dbl[0]];B.sides[1][1].party=[more.dbl[1]]}B.log=B.start();return B};
const go=(B,i,j,o={})=>B.turn([{p:me,type:'move',i,target:en},{p:en,type:'move',i:j,target:me},...(o.extra||[])]);
const hi=()=>.999,lo=()=>0; // hi: 확률 효과 안 뜸 / lo: 전부 뜸
const dummy=(o={})=>mk('eevee',['splash'],{big:1,types:['normal'],...o});
const rate=(f,n=6000)=>{let c=0;for(let i=0;i<n;i++)c+=f()?1:0;return c/n*100};
const near=(a,b,t=2.2)=>Math.abs(a-b)<=t;
const N=m=>MOVES[m].name;
/* 1. 능력치 계산: 개체값 31, 노력치 0, 성격 보정 */
{const s=calcStats(SPECIES.dragonite.base,'adamant',50);T('망나뇽 Lv50 고집',[s.hp,s.atk,s.def,s.spa,s.spd,s.spe].join()==='166,169,115,108,120,100',s)}
for(const k in SPECIES){const b=SPECIES[k].base,s=calcStats(b,'hardy',50);T('능력치 '+k,s.hp===Math.floor((2*b[0]+31)/2)+60&&s.spe===Math.floor((2*b[5]+31)/2)+5)}
/* 2. 쓰는 기술 전부: 추가 효과가 확률대로, 정해진 만큼 */
const used=[...new Set(all.flatMap(m=>m.moves))];
for(const id of used){const mv=MOVES[id];const tgt=(o)=>dummy(o);
 const dt=mv.type==='normal'||mv.type==='fighting'?['normal']:mv.type==='electric'?['water']:['normal'];const types=typeEff(mv.type,dt)?dt:['water'];
 const run=(rng=R,o={},u={})=>{const a=mk('eevee',[id],{big:1,types:['normal'],...u}),b=tgt({types,...o});const B=bt(a,b,rng);if(u.pre)u.pre(B,a,b);const ev=go(B,0,0);return{B,a,b,ev}};
 if(mv.cat!=='x'){
  if(mv.sucker){const B1=bt(mk('eevee',[id],{big:1}),mk('eevee',['bodySlam'],{big:1}),R),e1=go(B1,0,0),B2=bt(mk('eevee',[id],{big:1}),dummy(),R),e2=go(B2,0,0);T(N(id)+' 상대가 공격할 때만 성공',e1.some(e=>e.t==='hit'&&e.p.s===1)&&!e2.some(e=>e.t==='hit'&&e.p.s===1));continue;}
  const acc=rate(()=>{const {ev}=run();return ev.some(e=>e.t==='hit'&&e.p.s===1)},3000);T(N(id)+' 명중 '+mv.acc,near(acc,mv.acc||100,3),acc.toFixed(1));
  if(mv.sec){const s=mv.sec,chk=x=>s.status?x.b.status===s.status:s.drop?Object.entries(s.drop).every(([k,n])=>x.b.stages[k]===n):s.flinch?x.b.flinch:s.conf?x.b.conf>0:s.self?Object.entries(s.self).every(([k,n])=>x.a.stages[k]===n):false;
   const hitOnly=rate(()=>{let x;do x=run();while(!x.ev.some(e=>e.t==='hit'&&e.p.s===1));return chk(x)},4000);T(N(id)+' 추가 효과 '+s.ch+'%',near(hitOnly,s.ch),hitOnly.toFixed(1));}
  if(mv.after){const x=run(()=>.5);T(N(id)+' 쓴 뒤 자기 능력',Object.entries(mv.after).every(([k,n])=>x.a.stages[k]===n),x.a.stages)}
  if(mv.drain){const x=run(()=>.5,{},{pre:(B,a)=>a.hp=1000});const dmg=5000-x.b.hp;T(N(id)+' 흡수',x.a.hp===1000+Math.floor(dmg*mv.drain),[dmg,x.a.hp])}
  if(mv.recoil){const x=run(()=>.5);const dmg=5000-x.b.hp;T(N(id)+' 반동',5000-x.a.hp===Math.floor(dmg*mv.recoil),[dmg,x.a.hp])}
  if(mv.pivot){const x=run(()=>.5);T(N(id)+' 뒤 교체',x.B.pending&&x.B.pending.s===0)}
 }else{
  const x=run(()=>.5);const a=x.a,b=x.b;
  if(mv.boost)T(N(id)+' 능력 변화',Object.entries(mv.boost).every(([k,n])=>a.stages[k]===n),a.stages);
  if(mv.drop)T(N(id)+' 상대 능력',Object.entries(mv.drop).every(([k,n])=>b.stages[k]===n),b.stages);
  if(mv.status){const r=rate(()=>run().b.status===mv.status,3000);T(N(id)+' 상태이상 '+mv.acc+'%',near(r,mv.acc,3),r)}
  if(mv.heal){const y=run(()=>.5,{},{pre:(B,a)=>a.hp=1000});T(N(id)+' 회복',y.a.hp===1000+2500,y.a.hp);const z=run(()=>.5,{},{pre:(B,a)=>{a.hp=1000;B.rain=5}});T(N(id)+' 비',z.a.hp===1000+(mv.sun?1250:2500),z.a.hp)}
  if(mv.screen)T(N(id)+' 5턴',x.B.screen[0][mv.screen]===4);
  if(mv.wind)T('순풍 4턴',x.B.wind[0]===3&&x.B.speed(me)===2*a.stats.spe);
  if(mv.taunt)T('도발',b.taunt>0&&x.B.blocked(b,b.moves[0])[0]==='도발됨');
  if(mv.bond){const y=run(()=>.5)}
 }}
/* 3. 바크아웃: 특수 피해가 실제로 줄어드는지 */
{const a=mk('umbreon',['snarl'],{big:1}),b=mk('hydreigon',['darkPulse'],{big:1,types:['normal']});const B=bt(a,b,()=>.5);const d0=B.damage(en,me,MOVES.darkPulse,1,false).dmg;go(B,0,0);const d1=B.damage(en,me,MOVES.darkPulse,1,false).dmg;T('바크아웃 뒤 특수 피해 2/3',b.stages.spa===-1&&near((d1-3)/(d0-3),2/3,.08),[d0,d1]);
 const p0=B.damage(en,me,MOVES.crunch,1,false).dmg;b.stages.spa=-6;T('바크아웃은 물리에 영향 없음',B.damage(en,me,MOVES.crunch,1,false).dmg===p0)}
{const a=mk('umbreon',['snarl'],{big:1}),x=dummy(),y=dummy(),z=dummy();const B=bt(a,x,()=>.5,{dbl:[z,y]});go(B,0,0);T('2대2 바크아웃 상대 둘만',x.stages.spa===-1&&y.stages.spa===-1&&z.stages.spa===0)}
/* 4. 상태이상 */
{const f=(st,o={})=>{const a=mk('eevee',['quickAttack','darkPulse'],{big:1,...o}),b=dummy();const B=bt(a,b,o.rng||hi);a.status=st;if(st==='slp')a.sleep=o.sleep;return{B,a,b}};
 let x=f('brn');const d0=(x.a.status=null,x.B.damage(me,en,MOVES.quickAttack,1,false).dmg),s0=x.B.damage(me,en,MOVES.darkPulse,1,false).dmg;x.a.status='brn';T('화상 물리 절반',near(x.B.damage(me,en,MOVES.quickAttack,1,false).dmg/d0,.5,.03));T('화상 특수 그대로',x.B.damage(me,en,MOVES.darkPulse,1,false).dmg===s0);x.B.turn([]);T('화상 턴 피해 1/16',x.a.hp===5000-312,x.a.hp);
 x=f('psn');x.B.turn([]);x.B.turn([]);T('독 턴 피해 1/8',x.a.hp===5000-1250,x.a.hp);
 x=f('tox');for(let i=0;i<4;i++)x.B.turn([]);T('맹독 1+2+3+4 /16',x.a.hp===5000-312-625-937-1250,x.a.hp);
 x.B.turn([{p:me,type:'switch',idx:1}]);x.B.turn([{p:me,type:'switch',idx:0}]);T('맹독 교체하면 처음부터',5000-312-625-937-1250-x.a.hp===312,x.a.hp);
 x=f('par');T('마비 스피드 절반',x.B.speed(me)===x.a.stats.spe/2);const r=rate(()=>{const y=f('par',{rng:R});go(y.B,0,0);return y.b.hp===5000});T('마비 못 움직임 12.5%',near(r,12.5,1.6),r);
 for(const n of [1,2]){x=f('slp',{sleep:n});let t=0;while(x.b.hp===5000&&t<9){go(x.B,0,0);t++}T('잠듦 '+n+'턴',t===n+1&&!x.a.status,t)}
 const c={};for(let i=0;i<9000;i++){const y=f(null,{rng:R});y.B.setStatus(me,'slp',en);c[y.a.sleep]=(c[y.a.sleep]||0)+1}T('잠 1턴 1/3 · 2턴 2/3',near(c[1]/90,33.3)&&near(c[2]/90,66.7),c);
 const z={};for(let i=0;i<8000;i++){const y=f('frz',{rng:R});y.a.frozen=0;let t=0;while(y.a.status&&t<9){go(y.B,0,0);t++}z[t]=(z[t]||0)+1}T('얼음 늦어도 세 번째에 녹음',Object.keys(z).join()==='1,2,3'&&near(z[1]/80,25),z);
 {const a=mk('talonflame',['flareBlitz'],{big:1}),b=dummy(),B=bt(a,b,hi);a.status='frz';a.frozen=0;go(B,0,0);T('플레어드라이브로 스스로 해동',!a.status&&b.hp<5000)}
 {const a=mk('houndoom',['flamethrower'],{big:1}),b=dummy(),B=bt(a,b,hi);b.status='frz';go(B,0,0);T('불꽃 맞으면 해동',!b.status)}
 for(const [st,t] of [['brn','fire'],['par','electric'],['frz','ice'],['psn','poison'],['psn','steel'],['tox','steel'],['tox','poison']])T(STATUS[st][0]+' 면역 '+t,!new Battle([['kim'],['joo']]).canStatus(mk('eevee',['bite'],{types:[t]}),st));
 {const b=dummy(),B=bt(mk('eevee',['toxic'],{big:1}),b,hi.bind()===0?hi:()=>.5);b.status='brn';go(B,0,0);T('상태이상은 하나만',b.status==='brn')}
 {const b=dummy({types:['ground']}),B=bt(mk('eevee',['thunderWave'],{big:1}),b,()=>.5);go(B,0,0);T('전기자석파 ↔ 땅',!b.status)}
 const h=rate(()=>{const y=f(null,{rng:R});y.a.conf=5;const hp=y.a.hp;go(y.B,0,0);return y.a.hp<hp});T('혼란 자해 1/3',near(h,33.3),h);
 {const cs={};for(let i=0;i<4000;i++){const y=f(null,{rng:R});y.B.confuse(me);cs[y.a.conf]=1}T('혼란 2~5',Object.keys(cs).join()==='2,3,4,5',cs)}
 {const a=mk('eevee',['darkPulse'],{big:1,stats:{spe:200}}),b=mk('eevee',['quickAttack'],{big:1,stats:{spe:1}});b.moves=[{id:'bite',pp:9,max:9,off:0}];const B=bt(a,b,lo);go(B,0,0);T('풀죽음',a.hp===5000)}
 {const y=f('brn');y.B.turn([{p:me,type:'switch',idx:1}]);T('상태이상은 교체해도 남음',y.B.sides[0][0].party[0].status==='brn')}
 {const a=mk('eevee',['shadowBall'],{big:1}),b=dummy();a.stages.atk=3;const B=bt(a,b,hi);a.stages.atk=3;B.turn([{p:me,type:'switch',idx:1}]);B.turn([{p:me,type:'switch',idx:0}]);T('능력 변화는 교체하면 사라짐',B.sides[0][0].party[0].stages.atk===0)}}
/* 5. 특수 규칙 기술 */
{let a,b,B;
 const cnt={};for(let i=0;i<8000;i++){a=mk('greninja',['waterShuriken'],{big:1});b=dummy();B=bt(a,b,R);const n=go(B,0,0).filter(e=>e.t==='hit').length;cnt[n]=(cnt[n]||0)+1}T('물수리검 35/35/15/15',near(cnt[2]/80,35)&&near(cnt[3]/80,35)&&near(cnt[4]/80,15)&&near(cnt[5]/80,15),cnt);
 a=mk('weavile',['tripleAxel'],{big:1});b=dummy();B=bt(a,b,()=>.5);const h=go(B,0,0).filter(e=>e.t==='hit').map(e=>e.dmg);T('트리플악셀 20→40→60',h.length===3&&near(h[1]/h[0],2,.15)&&near(h[2]/h[0],3,.2),h);
 a=mk('umbreon',['foulPlay'],{big:1});b=dummy();B=bt(a,b,hi);const f0=B.damage(me,en,MOVES.foulPlay,1,false).dmg;b.stages.atk=2;T('속임수 상대 공격력',near(B.damage(me,en,MOVES.foulPlay,1,false).dmg/f0,2,.05));
 b.item='leftovers';b.stages.atk=0;const k1=B.damage(me,en,MOVES.knockOff,1,false).dmg;b.item='';T('탁쳐서떨구기 1.5배',near(k1/B.damage(me,en,MOVES.knockOff,1,false).dmg,1.5,.05));
 a.item='';const q0=B.damage(me,en,MOVES.acrobatics,1,false).dmg;a.item='leftovers';T('애크러뱃 2배',near(q0/B.damage(me,en,MOVES.acrobatics,1,false).dmg,2,.2),q0);
 T('프리즈드라이 물 2배',B.effect.call({mon:()=>dummy({types:['water']})},en,MOVES.freezeDry)===2);
 a=mk('froslass',['destinyBond'],{big:1,stats:{spe:300}});a.hp=1;b=mk('eevee',['bite'],{big:1});B=bt(a,b,hi);go(B,0,0);T('길동무',a.hp===0&&b.hp===0);
 a=mk('aegislash',['kingsShield'],{big:1,ability:'stanceChange'});b=mk('eevee',['quickAttack'],{big:1});B=bt(a,b,hi);b.moves=[{id:'drainPunch',pp:9,max:9,off:0}];a.types=['normal'];go(B,0,0);T('킹실드 공격 -1',a.hp===5000&&b.stages.atk===-1);
 let r=rate(()=>{a=mk('umbreon',['protect'],{big:1});b=dummy();B=bt(a,b,R);go(B,0,0);const e=go(B,0,0);return e.some(x=>x.t==='guard')});T('방어 연속 1/3',near(r,33.3),r);
 a=mk('talonflame',['roost'],{big:1,types:['fire','flying'],stats:{spe:300}});a.hp=2000;b=mk('eevee',['earthquake'],{big:1});B=bt(a,b,hi);go(B,0,0);T('날개쉬기 중 땅 기술 맞음',a.hp<2000+2500);
 a=mk('weavile',['throatChop'],{big:1,stats:{spe:300}});b=mk('chatot',['chatter','bite'],{big:1,types:['normal']});B=bt(a,b,hi);go(B,0,1);T('지옥찌르기 다음 턴도 소리 봉인',!!B.blocked(b,b.moves[0]));go(B,0,1);B.turn([]);T('지옥찌르기 풀림',!B.blocked(b,b.moves[0]));
 a=mk('pelipper',['hurricane'],{big:1});T('폭풍 비 필중',rate(()=>{b=dummy();a=mk('pelipper',['hurricane'],{big:1});B=bt(a,b,R);B.rain=5;return go(B,0,0).some(e=>e.t==='hit')},1500)===100);
 // 급소율
 for(const [mv,it,w] of [['bite','',100/24],['shadowClaw','',12.5],['snipeShot','scopeLens',50]]){r=rate(()=>{a=mk('eevee',[mv],{big:1,item:it});b=dummy({types:['water']});B=bt(a,b,R);return go(B,0,0).some(e=>e.t==='hit'&&e.crit)},8000);T('급소율 '+N(mv)+' '+w.toFixed(1),near(r,w,1.6),r)}
 // 2대2 전체 공격 0.75배가 앞 대상이 쓰러져도 유지
 a=mk('gardevoir',['dazzlingGleam'],{big:1});b=dummy();const y=dummy();B=bt(a,b,()=>.5,{dbl:[dummy(),y]});const full=B.damage(me,en,{...MOVES.dazzlingGleam,spread:null},.92,false).dmg;b.hp=1;const e=go(B,0,0).filter(x=>x.t==='hit');T('전체 공격 0.75배 유지',near(e[1].dmg/full,.75,.03),[e[1].dmg,full]);
 // 지진은 같은 편도
 a=mk('swampert',['earthquake'],{big:1});b=dummy();const al=dummy();B=bt(a,b,()=>.5,{dbl:[al,dummy()]});go(B,0,0);T('지진 같은 편도 맞음',al.hp<5000);
 // 쓰러진 상대를 노리면 남은 상대로
 a=mk('eevee',['quickAttack'],{big:1});b=dummy();const c2=dummy();B=bt(a,b,()=>.5,{dbl:[dummy(),c2]});b.hp=0;B.turn([{p:me,type:'move',i:0,target:en}]);T('쓰러진 상대 대신 남은 상대',c2.hp<5000);
 // PP가 다 떨어지면 발버둥
 a=mk('eevee',['quickAttack'],{big:1});a.moves[0].pp=0;b=dummy();B=bt(a,b,()=>.5);T('PP 없음',!B.usable(me).length);B.turn([{p:me,type:'move',i:-1,target:en}]);T('발버둥 반동 1/4',a.hp===5000-1250,a.hp)}
/* 6. 특성 */
{let a,b,B,r;const D=(o,mv='bite')=>mk('eevee',[mv],{big:1,types:['normal'],...o});
 for(const [ab,want] of [['static','par'],['poisonPoint','psn']]){r=rate(()=>{a=D({});b=dummy({ability:ab});B=bt(a,b,R);go(B,0,0);return a.status===want},3000);T(ABILITIES[ab][0]+' 30%',near(r,30,2.8),r)}
 r=rate(()=>{a=D({});b=dummy({ability:'cursedBody'});B=bt(a,b,R);go(B,0,0);return a.moves[0].off>0},3000);T('저주받은바디 30%',near(r,30,2.8),r);
 a=D({});b=dummy({ability:'intimidate'});B=bt(a,b,hi);T('위협',a.stages.atk===-1);
 a=D({ability:'innerFocus'});B=bt(a,dummy({ability:'intimidate'}),hi);T('정신력 ↔ 위협',a.stages.atk===0);
 a=D({ability:'rattled'});B=bt(a,dummy({ability:'intimidate'}),hi);T('주눅 ↔ 위협',a.stages.atk===-1&&a.stages.spe===1);
 a=D({ability:'competitive'});B=bt(a,dummy({ability:'intimidate'}),hi);T('승기 ↔ 위협',a.stages.spa===2);
 b=dummy({ability:'rattled'});B=bt(D({}),b,hi);go(B,0,0);T('주눅 악 기술',b.stages.spe===1);
 b=dummy({ability:'synchronize'});a=D({},'thunderWave');B=bt(a,b,()=>.5);go(B,0,0);T('싱크로',a.status==='par'&&b.status==='par');
 b=dummy({ability:'multiscale'});a=D({});B=bt(a,b,hi);r=B.damage(me,en,MOVES.bite,1,false).dmg;b.hp--;T('멀티스케일',near(r/B.damage(me,en,MOVES.bite,1,false).dmg,.5,.03));
 b=dummy({ability:'weakArmor'});B=bt(D({}),b,hi);go(B,0,0);T('깨어진갑옷',b.stages.def===-1&&b.stages.spe===2);
 b=dummy({ability:'unaware'});a=D({});B=bt(a,b,hi);r=B.damage(me,en,MOVES.bite,1,false).dmg;a.stages.atk=6;T('천진',B.damage(me,en,MOVES.bite,1,false).dmg===r);
 b=dummy({ability:'magicGuard'});B=bt(D({}),b,hi);b.status='tox';B.turn([]);T('매직가드',b.hp===5000);
 b=dummy({ability:'pressure'});a=D({});B=bt(a,b,hi);r=a.moves[0].pp;go(B,0,0);T('프레셔 PP 2',a.moves[0].pp===r-2);
 a=D({ability:'adaptability'},'quickAttack');b=dummy();B=bt(a,b,hi);r=B.damage(me,en,MOVES.quickAttack,1,false).dmg;a.ability='keenEye';T('적응력 2/1.5',near(r/B.damage(me,en,MOVES.quickAttack,1,false).dmg,4/3,.05));
 a=D({ability:'hugePower'});B=bt(a,b,hi);r=B.damage(me,en,MOVES.bite,1,false).dmg;a.ability='keenEye';T('천하장사 2배',near(r/B.damage(me,en,MOVES.bite,1,false).dmg,2,.2));
 a=D({ability:'galeWings'},'braveBird');B=bt(a,b,hi);T('질풍날개',B.priority(a,MOVES.braveBird)===1&&(a.hp--,B.priority(a,MOVES.braveBird)===0));
 a=D({ability:'prankster'});T('짓궂은마음',B.priority(a,MOVES.reflect)===1);
 a=D({ability:'protean'},'iceBeam');b=dummy();B=bt(a,b,hi);go(B,0,0);T('변환자재',typesOf(a).join()==='ice');
 b=dummy({ability:'flashFire'});B=bt(D({},'flamethrower'),b,hi);go(B,0,0);T('타오르는불꽃',b.hp===5000&&b.fire);
 b=dummy({ability:'waterAbsorb'});b.hp=3000;B=bt(D({},'scald'),b,hi);b.hp=3000;go(B,0,0);T('저수 1/4',b.hp===4250,b.hp);
 b=dummy({ability:'levitate'});B=bt(D({},'earthquake'),b,hi);go(B,0,0);T('부유',b.hp===5000);
 a=D({ability:'torrent'},'scald');b=dummy();B=bt(a,b,hi);r=B.damage(me,en,MOVES.scald,1,false).dmg;a.hp=1600;T('급류 1.5배',near(B.damage(me,en,MOVES.scald,1,false).dmg/r,1.5,.03));
 a=D({ability:'naturalCure'});B=bt(a,b,hi);a.status='brn';B.turn([{p:me,type:'switch',idx:1}]);T('자연회복',!a.status);
 a=D({ability:'regenerator'});B=bt(a,b,hi);a.hp=1000;B.turn([{p:me,type:'switch',idx:1}]);T('재생력 1/3',a.hp===1000+1666);
 r=rate(()=>{a=D({ability:'sereneGrace'},'airSlash');b=dummy();B=bt(a,b,R);const e=go(B,0,0);return b.flinch},5000);T('하늘의은총 60%×명중 95%',near(r,57),r);
 a=D({ability:'sniper'});b=dummy();B=bt(a,b,hi);T('스나이퍼 2.25배',near(B.damage(me,en,MOVES.bite,1,true).dmg/B.damage(me,en,MOVES.bite,1,false).dmg,2.25,.06));
 b=mk('mimikyu',['splash'],{big:1,ability:'disguise',types:['fairy']});B=bt(D({},'nuzzle'),b,()=>.5);go(B,0,0);T('탈: 피해 1/8, 추가 효과는 들어감',b.hp===5000-625&&b.status==='par',[b.hp,b.status]);
 b=dummy({ability:'emergencyExit'});b.hp=2600;b.stats.def=5;B=bt(D({stats:{atk:300}}),b,hi);b.hp=2600;go(B,0,0);T('위기회피',B.pending&&B.pending.s===1,b.hp);
 a=D({ability:'swiftSwim'});B=bt(a,b=dummy(),hi);r=B.speed(me);B.rain=3;T('쓱쓱',B.speed(me)===r*2);
 a=D({});b=dummy({ability:'pickpocket'});a.item='leftovers';B=bt(a,b,hi);go(B,0,0);T('나쁜손버릇',b.item==='leftovers'&&!a.item);
 a=D({ability:'unburden'});a.item='sitrus';B=bt(a,dummy(),hi);r=B.speed(me);a.hp=2000;B.berry(me);T('곡예',B.speed(me)===r*2);
 b=dummy({ability:'thickFat'});B=bt(a=D({},'iceBeam'),b,hi);r=B.damage(me,en,MOVES.iceBeam,1,false).dmg;b.ability='keenEye';T('두꺼운지방',near(r/B.damage(me,en,MOVES.iceBeam,1,false).dmg,.5,.03))}
/* 7. 도구 */
{let a,b,B,r;const D=(o,mv='bite')=>mk('eevee',[mv],{big:1,types:['normal'],...o});const dm=(B,m,c=false)=>B.damage(me,en,MOVES[m],1,c).dmg;
 const ratio=(it,mv,w,o={})=>{a=D({item:it},mv);b=dummy(o);B=bt(a,b,hi);const x=dm(B,mv);a.item='sitrus';T(ITEMS[it][0]+' '+w+'배',near(x/dm(B,mv),w,.04),x/dm(B,mv))};
 ratio('lifeOrb','bite',1.3);ratio('choiceBand','bite',1.5);ratio('expertBelt','bite',1.2,{types:['ghost']});ratio('expertBelt','bite',1);ratio('sharpBeak','braveBird',1.2);ratio('mysticWater','scald',1.2);
 const def=(it,mv,w,nfe)=>{a=D({},mv);b=dummy({item:it});b.nfe=nfe;B=bt(a,b,hi);const x=dm(B,mv);b.item='';T(ITEMS[it][0]+' '+mv,near(x/dm(B,mv),w,.04),x/dm(B,mv))};
 def('assaultVest','darkPulse',2/3);def('assaultVest','crunch',1);def('eviolite','darkPulse',2/3,true);def('eviolite','bite',2/3,true);def('eviolite','bite',1,false);
 a=D({item:'lifeOrb'});B=bt(a,dummy(),hi);go(B,0,0);T('생명의구슬 1/10',a.hp===4500);
 a=D({item:'leftovers'});B=bt(a,dummy(),hi);a.hp=1000;B.turn([]);T('먹다남은음식 1/16',a.hp===1312);
 a=D({item:'rockyHelmet'},'splash');b=mk('weavile',['tripleAxel'],{big:1});B=bt(a,b,()=>.5);go(B,0,0);T('울퉁불퉁멧 맞은 횟수만큼',b.hp===5000-833*3,b.hp);
 a=D({item:'choiceScarf'});B=bt(a,dummy(),hi);T('구애스카프 1.5배',B.speed(me)===a.stats.spe*1.5);
 a=D({item:'lum'});B=bt(a,dummy(),hi);B.setStatus(me,'brn',en);T('리샘열매',!a.status&&!a.item);
 b=dummy({item:'weaknessPolicy',types:['ghost']});B=bt(D({}),b,hi);go(B,0,0);T('약점보험',b.stages.atk===2&&b.stages.spa===2&&!b.item);
 a=mk('klefki',['reflect'],{big:1,item:'lightClay'});B=bt(a,dummy(),hi);go(B,0,0);T('빛의점토 8턴',B.screen[0].p===7);
 b=mk('eevee',['splash'],{item:'focusSash',stats:{def:1}});B=bt(D({stats:{atk:900}}),b,hi);go(B,0,0);T('기합의띠',b.hp===1&&!b.item);
 a=D({},'reflect');b=dummy();B=bt(a,b,hi);B.screen[0].p=3;r=B.damage(en,me,MOVES.bite,1,false).dmg;const cr=B.damage(en,me,MOVES.bite,1,true).dmg;B.screen[0].p=0;T('리플렉터 절반',near(r/B.damage(en,me,MOVES.bite,1,false).dmg,.5,.04));T('급소는 벽 무시',cr===B.damage(en,me,MOVES.bite,1,true).dmg)}
/* 8. 순서 */
{const a=mk('eevee',['quickAttack','bite'],{big:1,stats:{spe:1}}),b=mk('eevee',['bite'],{big:1,stats:{spe:300}});let B=bt(a,b,()=>.5);let e=go(B,0,0).filter(x=>x.t==='attack');T('우선도가 스피드보다 먼저',e[0].p.s===0);e=go(B,1,0).filter(x=>x.t==='attack');T('빠른 쪽 먼저',e[0].p.s===1)}
/* 9. 알려진 피해 계산과 비교: Lv50 개굴닌자(C 103, 겁쟁이, 노력 0) 냉동빔 → 망나뇽(D 100, 고집) */
{const a=makeMon({sp:'greninja',ability:'keenEye',nature:'timid',moves:['iceBeam'],item:''}),b=makeMon({sp:'dragonite',ability:'keenEye',nature:'adamant',moves:['roost'],item:''});const B=bt(a,b,hi);const base=Math.floor(Math.floor(22*90*a.stats.spa/b.stats.spd)/50)+2;T('냉동빔 4배 피해',B.damage(me,en,MOVES.iceBeam,1,false).dmg===base*4,[B.damage(me,en,MOVES.iceBeam,1,false).dmg,base*4,a.stats.spa,b.stats.spd])}
/* 10. 주연웅 추가분: 총대장·펑크록·포이즌힐·맹독구슬 */
{const a=mk('kingambit',['kowtowCleave'],{ability:'supremeOverlord'}),B=bt(a,dummy(),()=>.5),x=B.damage(me,en,MOVES.kowtowCleave,1,false).dmg;const z=()=>Object.assign(mk('eevee',['splash']),{hp:0});B.slot(me).party.push(z(),z());const y=B.damage(me,en,MOVES.kowtowCleave,1,false).dmg;T('총대장 쓰러진 둘 → 1.2배',Math.abs(y/x-1.2)<.03,(y/x).toFixed(2))}
{const x=bt(mk('toxtricity',['boomburst'],{ability:'punkRock'}),dummy(),()=>.5).damage(me,en,MOVES.boomburst,1,false).dmg,y=bt(mk('toxtricity',['boomburst']),dummy(),()=>.5).damage(me,en,MOVES.boomburst,1,false).dmg;T('펑크록 소리 기술 1.3배',Math.abs(x/y-1.3)<.03,(x/y).toFixed(2))}
{const a=mk('gliscor',['protect'],{ability:'poisonHeal',item:'toxicOrb'}),B=bt(a,dummy(),R);go(B,0,0);T('맹독구슬로 맹독',a.status==='tox',a.status);a.hp=a.max-60;go(B,0,0);T('포이즌힐 1/8 회복',a.hp===Math.min(a.max,a.max-60+Math.floor(a.max/8)),a.hp+'/'+a.max)}
/* 11. 백악사 추가분: 우격다짐·예리함·근성·객기·화염구슬·검은진흙·플로럴힐링 */
{const r=(o,mv)=>bt(mk('darmanitan',[mv],o),dummy(),()=>.5).damage(me,en,MOVES[mv],1,false).dmg;T('우격다짐 추가효과 기술 1.3배',Math.abs(r({ability:'sheerForce'},'flareBlitz')/r({},'flareBlitz')-1.3)<.03);T('우격다짐 추가효과 없는 기술 그대로',r({ability:'sheerForce'},'uTurn')===r({},'uTurn'))}
{const r=o=>bt(mk('gallade',['psychoCut'],o),dummy(),()=>.5).damage(me,en,MOVES.psychoCut,1,false).dmg;T('예리함 베는 기술 1.5배',Math.abs(r({ability:'sharpness'})/r({})-1.5)<.03)}
{const a=mk('ursaring',['facade'],{ability:'guts',item:'flameOrb'}),B=bt(a,dummy(),()=>.5),x=B.damage(me,en,MOVES.facade,1,false).dmg;go(B,0,0);T('화염구슬로 화상',a.status==='brn',a.status);const y=B.damage(me,en,MOVES.facade,1,false).dmg;T('근성+객기 화상이면 3배',Math.abs(y/x-3)<.05,(y/x).toFixed(2))}
{const a=mk('toxapex',['protect'],{item:'blackSludge'}),B=bt(a,dummy(),R);a.hp=a.max-50;go(B,0,0);T('검은진흙 독 타입 회복',a.hp>a.max-50,a.hp);const c=mk('eevee',['protect'],{item:'blackSludge'}),B2=bt(c,dummy(),R);go(B2,0,0);T('검은진흙 다른 타입 피해',c.hp<c.max,c.hp)}
{const a=mk('florges',['floralHealing']),B=bt(a,dummy(),R);T('1대1에서 플로럴힐링은 대상 없음',B.targets(me,MOVES.floralHealing).length===0)}
/* 11. 원기탁 추가분: 자기과신·막말내뱉기 */
{const a=mk('honchkrow',['braveBird'],{ability:'moxie'}),b=mk('eevee',['splash']);b.hp=1;const B=bt(a,b,R);go(B,0,0);T('자기과신 쓰러뜨리면 공격 +1',a.stages.atk===1,a.stages.atk)}
{const a=mk('grimmsnarl',['partingShot']),b=dummy(),B=bt(a,b,R);go(B,0,0);T('막말내뱉기 공격·특수공격 -1',b.stages.atk===-1&&b.stages.spa===-1,b.stages.atk+','+b.stages.spa);T('막말내뱉기 뒤 교체 대기',!!B.pending||B.needReplace().length>0||B.slot(me).active!==a,'')}
/* 12. 분노가루·2대2 전용 엔트리·의욕·발꿈치찍기 */
{const B=new Battle([['isak','dalma'],['kim','joo']],R);B.start();T('2대2에서는 이삭 party2',B.slot({s:0,k:0}).party[0].id==='amoonguss',B.slot({s:0,k:0}).party[0].id);const B1=new Battle([['isak'],['kim']],R);T('1대1에서는 이삭 party',B1.slot({s:0,k:0}).party[0].id==='blissey',B1.slot({s:0,k:0}).party[0].id);
 B.mon({s:0,k:0}).follow='powder';const L=B.hitList({s:1,k:0},MOVES.darkPulse,{s:0,k:1});T('분노가루가 공격을 끌어옴',L.length===1&&L[0].k===0,JSON.stringify(L))}
{const a=mk('lilligantH',['axeKick'],{ability:'hustle'}),b=dummy(),B=bt(a,b,()=>.99);go(B,0,0);T('발꿈치찍기 빗나가면 최대 HP 절반 잃음',a.hp===a.max-Math.floor(a.max/2),a.hp+'/'+a.max);T('의욕 명중 0.8배',Math.abs(B.acc(a,MOVES.axeKick)-72)<.01,B.acc(a,MOVES.axeKick))}
{const B=new Battle([['isak','gitak'],['kim','joo']],R),B2=new Battle([['isak','dalma'],['kim','joo']],R);T('원기탁 짝이면 이삭 partyWith',B.slot({s:0,k:0}).party[0].moves.some(x=>x.id==='sludgeBomb')&&!B2.slot({s:0,k:0}).party[0].moves.some(x=>x.id==='sludgeBomb'),'')}
{const B=new Battle([['kim'],['dalma']],R);B.fixedLead=false;B.start();const i=B.slot({s:1,k:0}).active;T('AI 선봉 고르기는 엔트리 안에서',i>=0&&i<6,i);
 const n={};for(let g=0;g<40;g++){const C=new Battle([['kim'],[TRAINERS.filter(t=>!t.secret)[g%11].id]],R);C.fixedLead=false;C.start();n[C.slot({s:1,k:0}).active]=1}T('상대마다 선봉이 달라짐',Object.keys(n).length>1,n)}
/* 13. 한단설·사이제 특성 */
{const a=mk('marshadow',['shadowSneak'],{ability:'technician'}),B=bt(a,dummy({types:['water']}),()=>.5);const a2=mk('marshadow',['shadowSneak']),B2=bt(a2,dummy({types:['water']}),()=>.5);T('테크니션 1.5배',Math.abs(B.damage(me,en,MOVES.shadowSneak,1,false).dmg/B2.damage(me,en,MOVES.shadowSneak,1,false).dmg-1.5)<.06)}
{const a=mk('eevee',['quickAttack']),b=mk('garchomp',['splash'],{ability:'roughSkin',big:1}),B=bt(a,b,R);go(B,0,0);T('까칠한피부 1/8',a.hp===a.max-Math.floor(a.max/8),a.hp+'/'+a.max)}
/* 새 특성·기술: 미끈미끈·불꽃몸·웨더볼·기분파·배북 */
{const a=mk('araquanid',['waterfall'],{ability:'waterBubble',big:1}),b=dummy({types:['normal']}),B=bt(a,b,()=>.5);const k=B.damage(me,en,MOVES.waterfall,1,false).dmg;a.ability='keenEye';const n=B.damage(me,en,MOVES.waterfall,1,false).dmg;T('수포 물 기술 2배',near(k/n,2,.1),[k,n]);a.ability='waterBubble';T('수포 화상 안 걸림',!B.canStatus(a,'brn'))}
{const a=mk('rapidashG',['splash'],{ability:'pastelVeil',big:1}),b=dummy(),B=bt(a,b,R);T('파스텔베일 독 안 걸림',!B.canStatus(a,'psn'))}
{const a=mk('weezingG',['splash'],{ability:'neutralizingGas',big:1}),b=mk('garchomp',['splash'],{ability:'roughSkin',big:1}),B=bt(a,b,R);B.start();T('화학변화가스 상대 특성 지움',b.ability===''&&b.gassed==='roughSkin',[b.ability,b.gassed]);a.hp=0;B.faintCheck(me);T('가스 주인이 쓰러지면 특성 돌아옴',b.ability==='roughSkin'&&b.gassed===undefined,[b.ability,b.gassed])}
{const a=mk('malamar',['superpower'],{ability:'contrary',big:1}),b=dummy(),B=bt(a,b,()=>.5);go(B,0,0);T('심술꾸러기 엄청난힘으로 공격·방어 +1',a.stages.atk===1&&a.stages.def===1,a.stages)}
{const a=mk('basculegion',['lastRespects'],{big:1}),b=dummy({types:['water']}),B=bt(a,b,()=>.5);const k0=B.damage(me,en,MOVES.lastRespects,1,false).dmg;B.slot(me).party.push({...a,hp:0},{...a,hp:0});const k2=B.damage(me,en,MOVES.lastRespects,1,false).dmg;T('성묘 쓰러진 편 둘이면 위력 3배',near(k2/k0,3,.15),[k0,k2])}
{const r=rate(()=>{const a=mk('meowscarada',['flowerTrick'],{big:1}),b=dummy(),B=bt(a,b,R);return go(B,0,0).some(e=>e.t==='msg'&&/급소/.test(e.text||''))},500);T('트릭플라워 반드시 급소',r===100,r)}
{const a=mk('sirfetchd',['closeCombat'],{ability:'scrappy',big:1}),b=mk('gengar',['splash'],{big:1}),B=bt(a,b,()=>.5);T('배짱 격투 기술이 고스트에게 맞음',B.damage(me,en,MOVES.closeCombat,1,false).dmg>0);const c=mk('sirfetchd',['closeCombat'],{big:1}),B2=bt(c,b,()=>.5);T('배짱 없으면 고스트에 무효',B2.damage(me,en,MOVES.closeCombat,1,false).dmg===0)}
{const r=rate(()=>{const a=mk('sirfetchd',['leafBlade'],{item:'leek',big:1}),b=dummy(),B=bt(a,b,R);return go(B,0,0).some(e=>e.t==='msg'&&/급소/.test(e.text||''))},3000);T('대파 급소 2단계(리프블레이드 +1 → 3단계 100%)',r>95,r)}
{const a=mk('rillaboom',['grassyGlide'],{ability:'grassySurge',big:1}),b=dummy(),B=bt(a,b,()=>.5);B.start();T('그래스메이커 등장하면 그래스필드 5턴',B.terrain==='grassy'&&B.tleft===5,[B.terrain,B.tleft]);T('그래스슬라이더 그래스필드에서 선공',B.priority(a,MOVES.grassyGlide)===1);for(let i=0;i<5;i++)B.endTurn();T('그래스필드 5턴 뒤 사라짐',B.terrain===null,B.terrain)}
{const a=mk('taurosB',['ragingBull'],{big:1}),b=dummy(),B=bt(a,b,()=>.5);T('레이징불 블레이즈종은 불꽃',B.adapt(a,MOVES.ragingBull).type==='fire');B.screen[1].p=5;go(B,0,0);T('레이징불 리플렉터 깸',!B.screen[1].p,B.screen[1])}
{const a=mk('metagross',['splash'],{ability:'clearBody',big:1}),b=mk('eevee',['charm'],{big:1}),B=bt(a,b,R);go(B,0,0);T('클리어바디 상대가 능력을 못 떨어뜨림',a.stages.atk===0,a.stages)}
{const r=rate(()=>{const a=mk('metagross',['meteorMash'],{big:1}),b=dummy(),B=bt(a,b,R);go(B,0,0);return a.stages.atk===1},3000);T('코멧펀치 20% 공격 +1(명중 90 포함 18%)',near(r,18,3),r)}
{const a=mk('eevee',['quickAttack'],{big:1}),b=mk('goomy',['splash'],{ability:'gooey',big:1}),B=bt(a,b,R);go(B,0,0);T('미끈미끈 접촉하면 스피드 -1',a.stages.spe===-1,a.stages)}
{const r=rate(()=>{const a=mk('eevee',['quickAttack'],{big:1}),b=mk('magby',['splash'],{ability:'flameBody',big:1}),B=bt(a,b,R);go(B,0,0);return a.status==='brn'},3000);T('불꽃몸 30%',near(r,30,3),r)}
{const a=mk('castform',['weatherBall'],{big:1}),b=dummy(),B=bt(a,b,()=>.5);B.sun=5;const k=B.damage(me,en,MOVES.weatherBall,1,false).dmg,ty=B.adapt(a,MOVES.weatherBall).type;B.sun=0;const n=B.damage(me,en,MOVES.weatherBall,1,false).dmg;T('웨더볼 햇살이면 불꽃·위력 2배(노말 자속 1.5 대신 햇살 1.5)',ty==='fire'&&near(k/n,2,.1),[k,n,ty])}
{const a=mk('castform',['splash'],{ability:'forecast',big:1}),b=dummy(),B=bt(a,b,()=>.5);B.sun=5;B.cast();T('기분파 햇살이면 불꽃 타입',typesOf(a).join()==='fire');B.sun=0;B.cast();T('기분파 날씨가 걷히면 노말',typesOf(a).join()==='normal')}
{const a=mk('slurpuff',['bellyDrum'],{big:1}),b=dummy(),B=bt(a,b,()=>.5);go(B,0,0);T('배북 HP 절반·공격 최대',a.hp===a.max-Math.floor(a.max/2)&&a.stages.atk===6,[a.hp,a.stages.atk]);go(B,0,0);T('배북 HP 절반 이하면 실패',a.hp===a.max-Math.floor(a.max/2),a.hp)}
{const a=mk('aurorus',['hyperVoice'],{ability:'refrigerate'}),B=bt(a,dummy(),R);T('프리즈스킨 얼음',B.adapt(a,MOVES.hyperVoice).type==='ice')}
{const a=mk('eevee',['hyperVoice']),B=bt(a,mk('abomasnow',['splash'],{ability:'soundproof',big:1}),R);go(B,0,0);T('방음',B.mon(en).hp===B.mon(en).max)}
{const a=mk('murkrow',['taunt']),B=bt(a,mk('aromatisse',['splash'],{ability:'aromaVeil',big:1}),R);go(B,0,0);T('아로마베일 도발 막음',!B.mon(en).taunt)}
{const a=mk('toxicroak',['drainPunch'],{ability:'poisonTouch'}),B=bt(a,dummy(),()=>.01);go(B,0,0);T('독수',B.mon(en).status==='psn',B.mon(en).status)}
OUT(ok,fail);
`)((ok,f)=>{console.log('통과',ok,'· 실패',f.length);f.forEach(x=>console.log('  ✗',x))});
