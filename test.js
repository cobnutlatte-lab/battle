const fs=require('fs');const src=fs.readFileSync('data.js','utf8')+fs.readFileSync('engine.js','utf8');
new Function('assert',src+`
let seed=1;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(const t of TRAINERS){assert(t.hidden.every(n=>STYLES[n])&&t.party.length===6,t.id);for(const P of [t.party,t.party2,...Object.values(t.partyWith||{})].filter(Boolean)){assert(P.length===6,t.id);const it=P.map(m=>m.item).filter(Boolean);assert(new Set(it).size===it.length,'도구 중복 '+t.id)}}
for(const w of Object.values(MOVES).map(m=>m.name).concat(Object.values(ITEMS).map(x=>x[0])))josa(w,'을/를');
const all=TRAINERS.flatMap(t=>t.party),S=(sp,o)=>({...all.find(x=>x.sp===sp),...o});const me={s:0,k:0},en={s:1,k:0};
const at=(a,b,rest)=>{const B=new Battle([['kim'],['joo']],R);B.fixedLead=true;const z=S('snorl')||S('umbreon');B.sides[0][0].party=[makeMon(a),...(rest||[S('umbreon')]).map(x=>makeMon(x))];B.sides[1][0].party=[makeMon(b),makeMon(S('houndoom'))];B.log=B.start();return B};
const T=(b,i,j)=>b.turn([{p:me,type:'move',i,target:en},{p:en,type:'move',i:j,target:me}]);const M_=b=>b.mon(me),E=b=>b.mon(en);let b,ev;
b=at(S('greninja'),S('umbreon'));T(b,1,3);assert(M_(b).hp===M_(b).max,'방어된 공격엔 생구 반동 없음');T(b,1,1);assert(M_(b).hp<M_(b).max,'생명의구슬');
b=at(S('froslass'),S('chandelure'));E(b).stats.spa=999;T(b,1,1);assert(M_(b).hp===1&&!M_(b).item,'기합의띠');
b=at(S('chandelure',{item:'choiceScarf'}),S('umbreon'));T(b,1,1);assert(b.usable(me).length===1,'구애 고정');
b=at(S('wishiwashi'),S('umbreon'));assert(M_(b).alt&&M_(b).stats.def>140,'어군');M_(b).hp=10;E(b).item='';b.turn([]);assert(!M_(b).alt,'어군 풀림');
b=at(S('minior'),S('umbreon'));assert(!b.canStatus(M_(b),'tox'),'리밋실드');M_(b).hp=20;M_(b).item='';b.turn([]);assert(M_(b).alt&&b.canStatus(M_(b),'tox'),'코어');
b=at(mon('zorua','illusion','timid',['darkPulse','sludgeBomb','nastyPlot','uTurn'],'lifeOrb'),S('umbreon'),[S('kingdra')]);assert(b.label(me)==='킹드라'&&b.log.some(e=>e.t==='send'&&e.look.name==='킹드라'),'일루전');E(b).stats.atk=1;T(b,2,1);assert(b.label(me)==='조로아'||M_(b).hp<=0,'일루전 풀림');
b=at(S('mimikyu'),S('umbreon'));T(b,3,1);assert(M_(b).busted&&M_(b).hp===M_(b).max-Math.floor(M_(b).max/8),'탈');
b=at(S('pelipper',{item:'dampRock'}),S('chandelure'));assert(b.rain===8,'잔비');const f=b.damage(en,me,MOVES.flamethrower,1,false).dmg;b.rain=0;assert(b.damage(en,me,MOVES.flamethrower,1,false).dmg>f*1.8,'비 불꽃 약화');
b=at(S('umbreon'),S('umbreon'));b.sun=5;{const k=b.damage(me,en,MOVES.willOWisp.pow?MOVES.flamethrower:MOVES.flamethrower,1,false).dmg;b.sun=0;assert(k>b.damage(me,en,MOVES.flamethrower,1,false).dmg*1.4,'쾌청 불꽃 강화');}

b=at(S('marowakA'),S('umbreon'));{const k=b.damage(me,en,MOVES.shadowBone,1,false).dmg;M_(b).item='';assert(k>b.damage(me,en,MOVES.shadowBone,1,false).dmg*1.8,'굵은뼈');M_(b).item='thickClub';T(b,0,1);assert(M_(b).hp===M_(b).max||b.log.every(e=>!/반동/.test(e.text||'')),'돌머리');}
b=at(S('typhlosionH'),S('umbreon'));{const k=b.damage(me,en,MOVES.eruption,1,false).dmg;M_(b).hp=Math.floor(M_(b).max*.4);assert(b.damage(me,en,MOVES.eruption,1,false).dmg<k*.5,'분화 위력 감소');}
b=at(S('kingdra'),S('umbreon'));const s0=b.speed(me);b.rain=5;assert(b.speed(me)===s0*2,'쓱쓱');
b=at(S('lapras'),S('quagsire'));assert(b.effect(en,MOVES.surf)===0,'저수');assert(b.effect(en,MOVES.freezeDry)===4,'프리즈드라이 '+b.effect(en,MOVES.freezeDry));
b=at(S('golisopod'),S('talonflame'));assert(!b.blocked(M_(b),M_(b).moves[0]));T(b,2,0);if(b.pending){assert(b.pending.s===0,'위기회피');b.resume(1)}
b=at(S('golisopod'),S('umbreon'));T(b,0,3);assert(b.blocked(M_(b),M_(b).moves[0])[0]==='첫 턴만','만나자마자');
b=at(S('lunala'),S('dragonite'));E(b).stats.spd=E(b).stats.spd;T(b,0,1);assert(E(b).ability==='multiscale','섀도레이 뒤 특성 복구');
b=at(S('dragonite'),S('lunala'));T(b,1,1);assert(E(b).hp<E(b).max&&E(b).ability==='shadowShield','스펙터가드');
b=at(mon('cosmog','unaware','bold',['splash','teleport'],''),S('umbreon'));T(b,1,3);assert(b.pending,'순간이동');b.resume(1);assert(b.slot(me).active===1);
b=at(S('scraggy'),S('umbreon'));E(b).stats.spe=1;E(b).stats.def=999;T(b,0,1);assert(!E(b).item,'탁쳐서떨구기');
b=at(S('weavile'),S('scraggy',{moves:['drainPunch','taunt','knockOff','rockTomb']}));M_(b).stats.hp=999;M_(b).max=M_(b).hp=999;E(b).stats.def=999;T(b,1,0);assert(M_(b).item==='rockyHelmet','나쁜손버릇');
b=at(S('klefki'),S('umbreon'));T(b,2,1);assert(!E(b).status,'짓궂은마음 악타입');T(b,0,1);assert(b.screen[0].p===7,'빛의점토');
b=at(S('meloetta'),S('talonflame'));E(b).stats.atk=1;T(b,0,2);assert(M_(b).alt&&M_(b).types.includes('fighting'),'스텝폼');
b=at(S('corsola'),S('umbreon'));M_(b).hp=10;b.turn([{p:me,type:'switch',idx:1}]);assert(b.slot(me).party[0].hp>50,'재생력');
b=at(S('milotic'),S('scraggy'));assert(M_(b).stages.spa===2&&M_(b).stages.atk===-1,'승기');
b=at(S('drifblim',{item:'sitrus'}),S('umbreon'));M_(b).hp=60;b.berry(me);assert(M_(b).light&&!M_(b).item&&M_(b).hp>60,'곡예');
b=at(S('drifblim',{item:'sitrus'}),S('rookidee'));M_(b).hp=60;b.berry(me);assert(M_(b).item==='sitrus','긴장감');
assert(MOVES.throatChop.contact&&!MOVES.rockSlide.contact&&!MOVES.surf.contact);
b=at(S('primarina'),S('chandelure'));assert(b.adapt(M_(b),MOVES.hyperVoice).type==='water'&&b.damage(me,en,MOVES.hyperVoice,1,false).eff===2,'촉촉보이스');
let used={},abil={};
for(const mode of (typeof process!=="undefined"&&process.env.MODES?process.env.MODES.split(",").map(Number):[1,2])){let T=[],W=[0,0,0],by={};const pool=TRAINERS.filter(t=>mode===2||!t.secret).map(t=>t.id);
 for(let g=0;g<(+(typeof process!=="undefined"&&process.env.G)||4000);g++){const ids=[...pool].sort(()=>R()-.5);const s=mode===1?[[ids[0]],[ids[1]]]:[[ids[0],ids[1]],[ids[2],ids[3]]];
  const b=new Battle(s,R);let n=0;const chk=ev=>{for(const e of ev){assert(!('hp'in e)||(e.hp>=0&&Number.isInteger(e.hp)),'hp '+JSON.stringify(e));assert(!/undefined|NaN/.test(JSON.stringify(e)),JSON.stringify(e));if(e.t==='msg'){const m=e.text.match(/의 (.+)!$/);if(m)used[m[1]]=1}if(e.name)abil[e.name]=(abil[e.name]||0)+1}};chk(b.start());
  while(b.winner===null){assert(++n<600,'무한 전투 '+s);chk(b.turn([...AI.team(b,0),...AI.team(b,1)]));let z=0;while(b.pending){assert(++z<20);assert(b.alive(b.pending)&&b.bench(b.pending).length,'교체 불가 pending');chk(b.resume(AI.pick(b,b.pending)))}
   for(const p of b.positions()){const m=b.mon(p);assert(m.hp>=0&&m.hp<=m.max);assert(!m.item||ITEMS[m.item]);m.moves.forEach(x=>assert(x.pp>=0))}
   while(b.needReplace().length)chk(b.replace(b.needReplace().map(p=>({p,idx:AI.pick(b,p)}))));}
  T.push(n);W[b.winner<0?2:b.winner]++;s.forEach((x,i)=>x.forEach(id=>{(by[id]=by[id]||[0,0])[1]++;if(i===b.winner)by[id][0]++}));
 }
 T.sort((a,b)=>a-b);console.log(mode+'v'+mode,'턴',T[T.length>>1],'최대',T[T.length-1],W,Object.entries(by).map(([k,v])=>k+':'+(v[0]/v[1]*100).toFixed(0)).join(' '));
}
console.log('안 쓴 기술',[...new Set(all.flatMap(x=>x.moves))].filter(m=>!used[MOVES[m].name]).map(m=>MOVES[m].name).join());
console.log(Object.entries(abil).map(([k,v])=>k+v).join(' '));
`)((c,m)=>{if(!c)throw Error('실패: '+m)});
