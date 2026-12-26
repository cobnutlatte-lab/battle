/* ===================================================================
   engine.js — 전투 규칙. 화면(DOM)을 전혀 모름
   - Battle에 한 턴의 행동을 넣으면 사건(events) 배열이 나오고, ui.js가 그걸 순서대로 연출함.
   - 그래서 Node에서 그대로 돌려 테스트할 수 있음(tests/rules.js, test.js, tests/sync.js).
   - 규칙을 고친 뒤에는 rules.js(규칙)·sync.js(화면 표시와 실제 값 일치)·test.js(AI 대전 8000판)를 꼭 돌릴 것.
   - 무작위는 this.R()만 씀. 테스트에서 시드를 고정하려고 그렇게 해 둠.
   =================================================================== */
const STATS = ['hp','atk','def','spa','spd','spe'];
const STAT_NAME = {atk:'공격',def:'방어',spa:'특수공격',spd:'특수방어',spe:'스피드',acc:'명중률',eva:'회피율'};
const STATUS = {
  psn:['독','독에 걸렸다!'], tox:['맹독','맹독에 걸렸다!'], brn:['화상','화상을 입었다!'],
  par:['마비','마비되었다!'], slp:['잠듦','잠들어 버렸다!'], frz:['얼음','얼어붙었다!'],
};
/* 한국어 조사: josa('팬텀','은/는') → '팬텀은' */
function josa(w, pair) {
  const [a,b] = pair.split('/'), c = w.charCodeAt(w.length-1);
  let f = c>=0xAC00 && c<=0xD7A3 ? (c-0xAC00)%28 : (/[013678LMNR]$/i.test(w) ? 1 : 0);
  if (a==='으로' && f===8) f = 0;
  return w + (f ? a : b);
}
function typeEff(type, defTypes) {
  const c = CHART[type]; if (!c) return 1;
  return defTypes.reduce((m,t) => m*(c[0].includes(t)?2:c[1].includes(t)?.5:c[2].includes(t)?0:1), 1);
}
function calcStats(base, nature, L) {
  const [,up,down] = NATURES[nature], o = {};
  STATS.forEach((s,i) => { const v = Math.floor((base[i]*2+31)*L/100); o[s] = s==='hp' ? v+L+10 : Math.floor((v+5)*(s===up?1.1:s===down?.9:1)+1e-9); });
  return o;
}
function makeMon(set, level = CONFIG.level) {
  const sp = SPECIES[set.sp]; level += set.up||0;   // up: 그 포켓몬만 레벨을 더 올림(진화 전 포켓몬 보정, data.js mon의 {up:N})
  const stats = calcStats(sp.base, set.nature, level);
  return { id:set.sp, level, name:sp.name, dex:sp.dex, types:sp.types, nfe:sp.nfe, ability:set.ability, nature:set.nature, item:set.item, g:set.g, shiny:set.shiny, stats, max:stats.hp, hp:stats.hp, dealt:0, kos:0, alt:false, busted:false,
    moves:set.moves.map(m => ({id:m, pp:MOVES[m].pp, max:MOVES[m].pp, off:0})), status:null, tox:0, sleep:0, ...freshVol() };
}
/* 교체하면 사라지는 상태 */
function freshVol() { return { stages:{atk:0,def:0,spa:0,spd:0,spe:0,acc:0,eva:0}, flinch:false, protect:false, protectN:0, usedProtect:false,
  taunt:0, chop:0, bond:false, bonded:false, fire:false, as:null, roost:false, conf:0, lock:null, out:0, fresh:false, fake:null, light:false }; }
/* 지금 타입: 변환자재로 바뀐 타입, 날개쉬기로 잠시 빠진 비행 타입까지 반영함 */
function typesOf(m) { const t = m.as || m.types; if (!m.roost) return t; const n = t.filter(x => x!=='flying'); return n.length ? n : ['normal']; }

class Battle {
  /* sides: [[내 트레이너 id...], [상대 트레이너 id...]]. 트레이너 한 명이 자리 하나를 맡음(2대2면 편마다 둘) */
  constructor(sides, rng = Math.random) {
    Object.assign(this, {rng, turnNo:0, winner:null, ev:[], queue:[], pending:null, running:false, rain:0, sun:0, terrain:null, wind:[0,0], screen:[{p:0,s:0},{p:0,s:0}]});
    this.sides = sides.map(ts => ts.map(tid => {
      const tr = TRAINERS.find(t => t.id===tid), mate = ts.find(x => x!==tid);
      // down2: 2대2에서만 그 트레이너 포켓몬 레벨을 N만큼 낮춤(2대2만 너무 셀 때 쓰는 보정, data.js 트레이너의 down2)
      const dbl = sides[0].length>1, lv = (tr.level ?? CONFIG.level) - (dbl ? tr.down2||0 : 0);
      return { trainer:tr, party:partyFor(tr, dbl, mate).map(s => makeMon(s.oneOf ? s.oneOf[Math.floor(rng()*s.oneOf.length)] : s, lv)), active:0 };
    }));
  }
  /* 내 첫 번째 자리만 사람이 조종하고, 파트너와 상대는 AI가 맡음 */
  human(p) { return p.s===0 && p.k===0; }
  get double() { return this.sides[0].length > 1; }
  slot(p) { return this.sides[p.s][p.k]; }
  mon(p) { const sl = this.slot(p); return sl.party[sl.active]; }
  alive(p) { return this.mon(p).hp > 0; }
  positions() { return this.sides.flatMap((sd,s) => sd.map((_,k) => ({s,k}))); }
  foes(p) { return this.sides[1-p.s].map((_,k) => ({s:1-p.s,k})).filter(q => this.alive(q)); }
  shown(p) { const m = this.mon(p); return m.fake || m; }          // 일루전이면 화면에는 겉모습을 보냄
  label(p) { return (p.s ? '상대 ' : '') + this.shown(p).name; }
  chance(pct) { return this.rng()*100 < pct; }
  say(text) { this.ev.push({t:'msg',text}); }
  emit(t,p,o) { this.ev.push({t,p:p&&{...p},...o}); }
  flush() { const e = this.ev; this.ev = []; return e; }

  start() {
    /* 히든 보스 필드는 포켓몬이 나오기 전에 먼저 깔림(들어서자마자 필드 안내가 뜨게) */
    if (this.positions().some(p => this.slot(p).trainer.perk==='grassyField')) { this.terrain = 'grassy'; this.emit('weather', null, {terrain:'grassy', field:'그래스필드', desc:'풀 기술 강화 · 턴마다 조금 회복 · 지진 약해짐'}); this.say('개나리 정원에 그래스필드가 펼쳐져 있다!'); }
    if (this.positions().some(p => this.slot(p).trainer.perk==='psychicField')) { this.terrain = 'psychic'; this.emit('weather', null, {terrain:'psychic', field:'사이코필드', desc:'에스퍼 기술 강화 · 땅에 있는 포켓몬은 선공 기술을 받지 않음'}); this.say('극장에 사이코필드가 펼쳐져 있다!'); }
    if (this.positions().some(p => this.slot(p).trainer.perk==='rainField')) { this.rain = Infinity; this.rainLock = true; this.emit('weather', null, {rain:true, field:'그치지 않는 비', desc:'물 기술 강화 · 불꽃 기술 약해짐 · 비가 걷히지 않음'}); this.say('폐허에 그치지 않는 비가 내리고 있다…'); this.cast(); }
    for (const s of [1,0]) this.sides[s].forEach((_,k) => this.sendOut({s,k}, this.human({s,k}) || this.fixedLead ? 0 : AI.lead(this,{s,k})));   // AI 자리는 상대 엔트리·성격을 보고 선봉을 고름
    /* 필드 비: perk 'rainField'인 트레이너(SUNSET·MORNING)가 있으면 처음부터 비가 그치지 않음(rain=Infinity). 가뭄으로도 못 걷음 */
    /* 사이코필드(perk 'psychicField', 히든 이도현): 땅에 있는 포켓몬의 에스퍼 기술 1.3배, 땅에 있는 포켓몬은 상대의 선공 기술을 받지 않음. 계속 이어짐 */
    /* 그래스필드(perk 'grassyField', 흉터 남매): 땅에 있는 포켓몬의 풀 기술 1.3배, 턴 끝에 땅에 있는 포켓몬 모두 HP 1/16 회복, 지진은 절반. 계속 이어짐 */
    this.entryAbilities(this.positions());
    return this.flush();
  }
  /* 화학변화가스(스티그마의 낙인): 이 특성을 가진 포켓몬이 필드에 있는 동안 다른 포켓몬(같은 편 포함)의 특성이 없어짐.
     없앤 특성은 m.gassed에 맡겨 두고, 가스가 걷히거나 그 포켓몬이 물러나면 돌려줌. 모습이 바뀌는 특성(배틀스위치·탈·일루전·리밋실드)은 안 지움 */
  gas() { const on = this.positions().some(p => this.alive(p) && (this.mon(p).gassed ?? this.mon(p).ability)==='neutralizingGas');
    for (const p of this.positions()) { const m = this.mon(p); if (!m) continue;
      if (on && m.hp>0 && m.gassed===undefined && m.ability && m.ability!=='neutralizingGas' && !['stanceChange','disguise','illusion','shieldsDown'].includes(m.ability)) { m.gassed = m.ability; m.ability = ''; }
      else if ((!on || m.hp<=0) && m.gassed!==undefined) { m.ability = m.gassed; delete m.gassed; } } }
  sendOut(p, idx) {
    const sl = this.slot(p), old = this.mon(p); if (old.gassed!==undefined) { old.ability = old.gassed; delete old.gassed; } if (old.ability!=='shieldsDown') this.form(p, false, true);
    sl.active = idx; const m = sl.party[idx]; Object.assign(m, freshVol(), {tox:0, fresh:this.running, inTurn:this.turnNo}); m.moves.forEach(x => x.off = 0);
    if (m.ability==='shieldsDown') this.form(p, m.hp<=m.max/2, true);
    if (m.ability==='illusion') { const f = sl.party.filter(x => x!==m && x.hp>0).pop(); if (f) m.fake = {id:f.id,name:f.name,types:f.types,dex:f.dex,g:f.g,shiny:f.shiny,alt:f.alt}; }   // 둔갑 그림은 성별(426f 등)·이로치까지 따라야 맞는 파일을 찾음
    const s = this.shown(p), n = s.name, last = sl.party.length>1 && sl.party.filter(x => x.hp>0).length===1;
    this.gas();
    this.emit('send', p, {idx, last, look:{id:s.id,name:n,types:s.types,dex:s.dex,max:m.max,g:s.g,shiny:s.shiny,alt:s.alt,busted:s.busted}, text: p.s ? `${josa(sl.trainer.name,'은/는')} ${josa(n,'을/를')} 내보냈다!` : `가라! ${n}!`});
  }
  /* 모습 바뀜: SPECIES의 alt로 바꾸고 form 사건을 냄(화면이 그림을 갈아 끼움) */
  form(p, alt, quiet) {
    const m = this.mon(p), sp = SPECIES[m.id]; if (!sp.alt || m.alt===alt) return;
    m.alt = alt; m.stats = calcStats(alt?sp.alt.base:sp.base, m.nature, m.level); m.types = alt && sp.alt.types || sp.types; if (!m.fake) this.emit('form', p, {look:{dex:m.dex,name:m.name,types:m.types,g:m.g,shiny:m.shiny,alt:m.alt,busted:m.busted}}); if (quiet) return;
    const n = alt?sp.alt.on:sp.alt.off; this.emit('ability', p, {name:n}); this.say(`${josa(this.label(p),'은/는')} ${josa(n,'으로/로')} 바뀌었다!`);
  }
  /* 기분파(캐스퐁): 햇살이면 불꽃, 비면 물 타입·그림으로 바뀌고 날씨가 걷히면 돌아옴. 등장·날씨 시작·날씨 끝에서 부름 */
  cast() { for (const p of this.positions()) { const m = this.mon(p); if (!m || m.hp<=0 || m.ability!=='forecast') continue;
    const w = this.sun ? 'fire' : this.rain ? 'water' : null; if ((m.as ? m.as[0] : null)===w) continue;
    m.as = w ? [w] : null; const dex = w ? {fire:10013, water:10014}[w] : m.dex, nm = w ? {fire:'태양의 모습', water:'빗방울의 모습'}[w] : '평상시 모습';
    this.emit('ability', p, {name:ABILITIES.forecast[0]}); if (!m.fake) this.emit('form', p, {look:{id:m.id, dex, name:m.name, types:typesOf(m), g:m.g, shiny:m.shiny}}); this.say(`${josa(this.label(p),'은/는')} ${nm}이 되었다!`); } }
  autoForm(p) { const m = this.mon(p); if (m.hp<=0) return; if (m.ability==='shieldsDown') this.form(p, m.hp<=m.max/2); if (m.ability==='schooling') this.form(p, m.hp>m.max/4); }
  entryAbilities(ps) {
    ps = ps.filter(p => this.alive(p)).sort((a,b) => this.speed(b)-this.speed(a));
    for (const p of ps) {
      const m = this.mon(p), show = () => this.emit('ability', p, {name:ABILITIES[m.ability][0]});
      if (m.ability==='neutralizingGas') { show(); this.say('주변이 화학변화가스로 가득 찼다!'); }
      if (m.ability==='intimidate') { show();
        for (const q of this.foes(p)) {
          if (this.mon(q).ability==='innerFocus') this.say(`${josa(this.label(q),'은/는')} 정신력으로 겁먹지 않는다!`);
          else if (this.mon(q).ability==='scrappy') this.say(`${josa(this.label(q),'은/는')} 배짱으로 겁먹지 않는다!`);   // 배짱: 위협도 안 통함(8세대부터)
          else { this.stage(q, {atk:-1}, true); if (this.mon(q).ability==='rattled') { this.emit('ability', q, {name:ABILITIES.rattled[0]}); this.stage(q, {spe:1}, false); } }
        } }
      if (m.ability==='drizzle' && !this.rain) { show(); this.sun = 0; this.rain = m.item==='dampRock' ? 8 : 5; this.emit('weather', null, {rain:true}); this.say('비가 내리기 시작했다!'); }
      // 가뭄: 쾌청(햇살이 강함). 비와 둘 중 하나만 있음. 뜨거운바위면 8턴
      if (m.ability==='grassySurge' && this.terrain!=='grassy') { show(); this.terrain = 'grassy'; this.tleft = 5; this.emit('weather', null, {terrain:'grassy'}); this.say('발밑에 풀이 무성해졌다!'); }   // 그래스메이커: 5턴 그래스필드(흉터 perk 필드는 tleft 0 = 끝없음)
      if (m.ability==='drought' && !this.sun && !this.rainLock) { show(); this.rain = 0; this.sun = m.item==='heatRock' ? 8 : 5; this.emit('weather', null, {sun:true}); this.say('햇살이 강해졌다!'); }
      if (m.ability==='unnerve') { show(); this.say(`${p.s?'우리':'상대'} 편은 긴장해서 나무열매를 먹을 수 없다!`); }
      if (m.ability==='pressure') { show(); this.say(`${josa(this.label(p),'은/는')} 프레셔를 발산하고 있다!`); }
      this.autoForm(p);
    }
    this.cast();
  }
  /* 지금 이 기술을 고를 수 없는 이유. 쓸 수 있으면 null */
  blocked(m, x) {
    const mv = MOVES[x.id];
    return !x.pp ? ['PP 없음','PP가 남지 않았어요.'] : x.off ? ['봉인됨','지금은 봉인되어 쓸 수 없어요.'] : m.lock && m.lock!==x.id && m.moves.some(y => y.id===m.lock) ? ['고정됨',`${ITEMS[m.item]?ITEMS[m.item][0]:'도구'} 때문에 ${MOVES[m.lock].name}만 쓸 수 있어요.`]
      : m.taunt && mv.cat==='x' ? ['도발됨','도발당해서 공격 기술만 쓸 수 있어요.'] : m.item==='assaultVest' && mv.cat==='x' ? ['조끼','돌격조끼 때문에 공격 기술만 쓸 수 있어요.']
      : m.chop && mv.sound ? ['목 아픔','지옥찌르기 때문에 소리 기술을 쓸 수 없어요.'] : mv.first && m.out>0 ? ['첫 턴만','나온 첫 턴에만 쓸 수 있어요.'] : null;
  }
  /* 특성 때문에 바뀌는 기술 타입 */
  grounded(m) { return !typesOf(m).includes('flying') && m.ability!=='levitate'; }   // 땅에 있는지(필드 효과용)
  /* 배짱(scrappy): 노말·격투 기술이 고스트에게도 맞음. adapt 결과에 표시만 하고 effect에서 고스트를 뺌 */
  adapt(m, mv) { const r = this.adapt0(m, mv); return m.ability==='scrappy' && (r.type==='normal' || r.type==='fighting') ? {...r, scrappy:true} : r; }
  adapt0(m, mv) { if (mv.id==='ragingBull') return {...mv, type:{taurosB:'fire'}[m.id]||'fighting'};   // 레이징불: 켄타로스 모습에 따라 타입
    if (mv.id==='weatherBall' && (this.sun||this.rain)) return {...mv, type:this.sun?'fire':'water', wb:true}; if (m.ability==='liquidVoice' && mv.sound) return {...mv, type:'water'}; if (m.ability==='refrigerate' && mv.type==='normal') return {...mv, type:'ice', ate:true}; if (m.ability==='pixilate' && mv.type==='normal') return {...mv, type:'fairy', ate:true}; return mv; }   // 프리즈스킨: 노말 기술이 얼음 타입 + 1.2배
  priority(m, mv) { return mv.pri + (mv.id==='grassyGlide' && this.terrain==='grassy' && this.grounded(m) ? 1 : 0) + (m.ability==='galeWings' && mv.type==='flying' && m.hp===m.max ? 1 : 0) + (m.ability==='prankster' && mv.cat==='x' ? 1 : 0); }
  unnerved(p) { return this.foes(p).some(q => this.mon(q).ability==='unnerve'); }
  /* 상성과 특성을 함께 본 효과 배율. look이면 겉모습(일루전) 기준으로 계산함(AI가 속게 하려는 것) */
  effect(q, mv, look) {
    const d = this.mon(q), f = look && d.fake;
    if (!f && ((mv.type==='ground' && d.ability==='levitate') || (mv.type==='fire' && d.ability==='flashFire') || (mv.type==='water' && d.ability==='waterAbsorb') || (mv.type==='electric' && d.ability==='voltAbsorb'))) return 0;
    let t = f ? f.types : typesOf(d); if (mv.scrappy && t.includes('ghost')) t = t.filter(x => x!=='ghost'); if (!t.length) t = ['normal']; return typeEff(mv.type, t) * (mv.freezeDry && t.includes('water') ? 4 : 1);
  }
  /* 명중률: 의욕이면 물리 기술 0.8배, 광각렌즈면 1.1배 */
  acc(m, mv, d) { const st = n => n>=0 ? (3+n)/3 : 3/(3-n), ac = m.stages.acc||0, ev = d && m.ability!=='keenEye' ? (d.stages.eva||0) : 0;   // 명중·회피 단계. 날카로운눈은 상대 회피 변화를 무시(명중이 떨어지지 않는 건 stage()에서 막음)
    return mv.acc * (m.ability==='hustle' && mv.cat==='p' ? .8 : 1) * (m.item==='wideLens' ? 1.1 : 1) * st(Math.max(-6,Math.min(6,ac-ev))); }
  /* 발꿈치찍기처럼 빗나가거나 막히면 자기가 최대 HP의 절반을 잃는 기술 */
  crash(p) { const m = this.mon(p); if (m.hp<=0 || m.ability==='magicGuard') return; this.say(`${josa(this.label(p),'은/는')} 기세가 넘쳐 땅에 부딪혔다!`); this.hurt(p, Math.floor(m.max/2)); }
  stat(m, s, ignoreNeg, ignorePos) {
    let n = m.stages[s]; if (ignoreNeg && n<0) n = 0; if (ignorePos && n>0) n = 0;
    return m.stats[s] * (n>=0 ? (2+n)/2 : 2/(2-n));
  }
  speed(p) { const m = this.mon(p); return this.stat(m,'spe') * (m.status==='par' ? .5 : 1) * (this.wind[p.s] ? 2 : 1) * (m.ability==='swiftSwim' && this.rain ? 2 : 1) * (m.light ? 2 : 1) * (m.item==='choiceScarf' ? 1.5 : 1); }

  usable(p) { return this.mon(p).moves.filter(x => !this.blocked(this.mon(p), x)); }
  bench(p) { const sl = this.slot(p); return sl.party.map((m,i) => i).filter(i => i!==sl.active && sl.party[i].hp>0); }
  /* 기술 대상 후보. 고를 필요가 없으면 빈 배열 */
  targets(p, mv) {
    if (mv.allyHeal) { const al = this.allyOf(p); return mv.cat==='x' ? (al ? [al] : []) : [...this.foes(p), ...(al ? [al] : [])]; }   // 꽃가루경단·플로럴힐링: 같은 편도 고를 수 있음
    return mv.self || mv.spread ? [] : this.foes(p); }
  allyOf(p) { const k = 1-p.k; return this.sides[p.s].length>1 && this.alive({s:p.s,k}) ? {s:p.s,k} : null; }

  /* 피해량. roll·crit을 주면 고정 계산(AI 예측·테스트용) */
  damage(p, q, mv0, roll, crit, pow = mv0.pow) {
    const a = this.mon(p), d = this.mon(q), mv = this.adapt(a, mv0), eff = this.effect(q, mv); if (!eff) return {dmg:0, eff};
    if (mv.wb) pow *= 2;
    if (mv.id==='lastRespects') pow = 50 + 50*this.slot(p).party.filter(x => x.hp<=0).length;   // 성묘: 쓰러진 우리 편 한 마리마다 위력 +50   // 웨더볼: 햇살·비가 있으면 위력 2배(타입은 adapt에서 바뀜)
    if (mv.sound && d.ability==='soundproof' && a!==d) return {dmg:0, eff:0};
    if (mv0.fixed) return {dmg:a.level, eff:1};   // 지구던지기: 상성(고스트 무효)만 보고 레벨만큼 고정 피해
    const phy = mv.cat==='p', src = mv.useTargetAtk ? d : a, as = phy?'atk':'spa', ds = phy?'def':'spd';
    let A = d.ability==='unaware' ? src.stats[as] : this.stat(src, as, crit), D = a.ability==='unaware' || mv.ignoreStages ? d.stats[ds] : this.stat(d, ds, false, crit);   // 성스러운칼: 상대 방어 능력 변화 무시
    if (phy && a.ability==='hustle' && !mv.useTargetAtk) A *= 1.5;   // 의욕
    if (phy && a.ability==='hugePower') A *= 2; if (phy && a.item==='choiceBand') A *= 1.5;
    if (phy && a.item==='thickClub' && /^(cubone|marowak)/.test(a.id)) A *= 2;   // 굵은뼈: 탕구리·텅구리만 공격 2배
    if (!phy && d.item==='assaultVest') D *= 1.5; if (d.nfe && d.item==='eviolite') D *= 1.5;
    if (mv.id==='acrobatics' && !a.item) pow *= 2; if (mv.id==='knockOff' && d.item) pow *= 1.5;
    if (mv.eruption) pow = Math.max(1, Math.floor(mv.pow*a.hp/a.max));
    if (mv.bite && a.ability==='strongJaw') pow *= 1.5;   // 옹골찬턱   // 분화: 남은 HP 비율만큼
    if (a.helped) pow *= 1.5;   // 도우미
    if (a.ability==='technician' && pow<=60) pow *= 1.5; if (mv.ate) pow *= 1.2;   // 테크니션: 위력 60 이하 1.5배
    let x = Math.floor(Math.floor((Math.floor(2*a.level/5)+2)*pow*A/D)/50)+2;
    if (mv.spread && (this.many ?? this.hitList(p,mv).length>1)) x *= .75;
    if (this.rain) x *= mv.type==='water' ? 1.5 : mv.type==='fire' ? .5 : 1;
    if (this.sun) x *= mv.type==='fire' ? 1.5 : mv.type==='water' ? .5 : 1;
    if (this.terrain==='psychic' && mv.type==='psychic' && this.grounded(a)) x *= 1.3;
    if (this.terrain==='grassy' && mv.type==='grass' && this.grounded(a)) x *= 1.3;
    if (this.terrain==='grassy' && (mv0===MOVES.earthquake || mv0.name==='지진') && this.grounded(d)) x *= .5;
    if (crit) x *= a.ability==='sniper' ? 2.25 : 1.5;
    x = x*roll;
    if (a.ability==='protean' || typesOf(a).includes(mv.type)) x *= a.ability==='adaptability' ? 2 : 1.5;
    x *= eff;
    const pinch = {blaze:'fire',torrent:'water',overgrow:'grass',swarm:'bug'}[a.ability];
    if (pinch===mv.type && a.hp*3<=a.max) x *= 1.5;
    if (a.fire && mv.type==='fire') x *= 1.5;
    if (d.ability==='thickFat' && (mv.type==='fire'||mv.type==='ice')) x *= .5;
    if (a.ability==='waterBubble' && mv.type==='water') x *= 2; if (d.ability==='waterBubble' && mv.type==='fire') x *= .5;   // 수포: 내 물 기술 2배, 받는 불꽃 반감
    if ((d.ability==='multiscale' || d.ability==='shadowShield') && d.hp===d.max) x *= .5;
    if (phy && a.status==='brn' && a.ability!=='guts' && mv.id!=='facade') x *= .5;   // 근성·객기는 화상 반감 없음
    if (a.ability==='sheerForce' && (mv.sec||mv.sec2)) x *= 1.3; if (a.ability==='sharpness' && mv.slice) x *= 1.5; if (phy && a.ability==='guts' && a.status) x *= 1.5;
    if (mv.id==='facade' && a.status) x *= 2;
    if (!crit && this.screen[q.s][mv.cat]) x *= this.double ? 2/3 : .5;
    if (a.ability==='supremeOverlord') x *= 1 + .1*Math.min(5, this.slot(p).party.filter(z => z.hp<=0).length);   // 총대장: 쓰러진 같은 편 수
    if (mv.sound && a.ability==='punkRock') x *= 1.3; if (mv.sound && d.ability==='punkRock') x *= .5;
    if (a.item==='lifeOrb') x *= 1.3; if (a.item==='expertBelt' && eff>1) x *= 1.2; if (TYPE_ITEM[a.item]===mv.type) x *= 1.2;
    return {dmg:Math.max(1,Math.floor(x)), eff};
  }
  hitList(p, mv, target) {
    if (mv.allyHeal && target && target.s===p.s) return this.alive(target) ? [target] : [];
    if (mv.spread) return this.positions().filter(q => this.alive(q) && !(q.s===p.s && q.k===p.k) && (mv.spread==='all' || q.s!==p.s));
    const foes = this.foes(p), lure = foes.find(q => this.alive(q) && this.mon(q).follow && !(this.mon(q).follow==='powder' && typesOf(this.mon(p)).includes('grass')));   // 분노가루: 한 명을 노리는 공격을 끌어옴
    if (lure && target && target.s!==p.s) return [lure];
    return [foes.find(q => target && q.k===target.k) || foes[0]].filter(Boolean);
  }

  /* actions: [{p, type:'move', i, target} | {p, type:'switch', idx}]
     유턴처럼 도중에 교체가 필요하면 this.pending에 자리를 남기고 멈춤. resume(idx)로 이어 감 */
  turn(actions) {
    this.turnNo++; this.running = true;
    for (const p of this.positions()) { const m = this.mon(p); m.flinch = m.protect = m.usedProtect = m.follow = m.helped = false; }
    this.queue = actions.filter(a => this.alive(a.p) && a.type!=='pass').map(a => {
      const mv = a.type==='move' ? (a.i<0 ? MOVES.struggle : MOVES[this.mon(a.p).moves[a.i].id]) : null;
      return {...a, mv, pri: mv ? this.priority(this.mon(a.p), mv) : 9, tie:this.rng()};
    });
    return this.run();
  }
  // 교체 → 우선도 → 스피드 순. 스피드 변화가 턴 중에도 바로 반영되도록 한 명 움직일 때마다 다시 정렬함
  run() {
    const q = this.queue;
    while (q.length && this.winner===null) {
      q.sort((a,b) => b.pri-a.pri || this.speed(b.p)-this.speed(a.p) || a.tie-b.tie);
      const a = q.shift(); if (!this.alive(a.p)) continue;
      if (a.type==='switch') this.doSwitch(a.p, a.idx); else { this.useMove(a); this.afterMove(a.p); }
      this.checkEnd();
      if (this.pending && this.winner===null) return this.flush();
    }
    this.pending = null;
    if (this.winner===null) { this.endTurn(); this.checkEnd(); }
    this.running = false; return this.flush();
  }
  resume(idx) { const p = this.pending; this.pending = null; this.doSwitch(p, idx); return this.run(); }
  afterMove(p) {
    const m = this.mon(p); if (m.hp<=0) return;
    if (m.taunt && --m.taunt===0) this.say(`${josa(this.label(p),'은/는')} 도발의 효과가 풀렸다!`);
  }
  doSwitch(p, idx) {
    const m = this.mon(p), n = this.shown(p).name;
    if (m.hp>0 && m.ability==='naturalCure') m.status = null;
    if (m.hp>0 && m.ability==='regenerator') m.hp = Math.min(m.max, m.hp+Math.floor(m.max/3));
    this.emit('recall', p, {text: p.s ? `${josa(this.slot(p).trainer.name,'은/는')} ${josa(n,'을/를')} 넣어버렸다!` : `${n}, 돌아와!`});
    this.sendOut(p, idx); this.entryAbilities([p]);
  }
  /* ---------- 도구 ---------- */
  useItem(p, text) { const m = this.mon(p), n = ITEMS[m.item][0]; m.item = ''; if (m.ability==='unburden') m.light = true; this.emit('item', p, {name:n}); this.say(text || `${josa(this.label(p),'은/는')} ${josa(n,'을/를')} 썼다!`); }
  berry(p) {
    const m = this.mon(p); if (m.hp<=0 || this.unnerved(p)) return; const L = this.label(p);
    if (m.item==='sitrus' && m.hp<=m.max/2) { this.useItem(p, `${josa(L,'은/는')} 자뭉열매를 먹었다!`); this.heal(p, Math.floor(m.max/4)); }
    if (m.item==='lum' && (m.status || m.conf)) { this.useItem(p, `${josa(L,'은/는')} 리샘열매를 먹고 나았다!`); if (m.status) { m.status = null; this.emit('status', p, {status:null}); } m.conf = 0; }
  }
  useMove(a) {
    const p = a.p, m = this.mon(p), L = this.label(p), wasBonded = m.bonded; m.bond = m.bonded = false;
    if (m.status==='slp') {
      if (m.sleep-- <= 0) { m.status = null; this.emit('status', p, {status:null}); this.say(`${josa(L,'은/는')} 눈을 떴다!`); }
      else return this.say(`${josa(L,'은/는')} 쿨쿨 잠들어 있다.`);
    }
    if (m.status==='frz') {
      if (a.mv.thaws || this.chance(CONFIG.thaw) || ++m.frozen>=CONFIG.thawMax) { m.status = null; this.emit('status', p, {status:null}); this.say(`${L}의 얼음이 녹았다!`); }
      else return this.say(`${josa(L,'은/는')} 얼어붙어서 움직일 수 없다!`);
    }
    if (m.flinch) return this.say(`${josa(L,'은/는')} 풀이 죽어서 움직일 수 없다!`);
    if (m.conf) {
      if (--m.conf===0) this.say(`${josa(L,'은/는')} 혼란이 풀렸다!`);
      else { this.say(`${josa(L,'은/는')} 혼란에 빠져 있다!`); if (this.rng()<1/3) { this.say('영문도 모른 채 자신을 공격했다!'); this.hurt(p, this.plain(p,p,{pow:40},false).dmg); this.berry(p); return this.faintCheck(p); } }
    }
    if (m.status==='par' && this.chance(CONFIG.paraSkip)) return this.say(`${josa(L,'은/는')} 몸이 저려서 움직일 수 없다!`);
    const mv = this.adapt(m, a.mv), own = a.i>=0 ? m.moves[a.i] : null;
    if (own && this.blocked(m, own)) return this.say(`${josa(L,'은/는')} ${josa(mv.name,'을/를')} 쓸 수 없다!`);
    if (own) own.pp--;
    if (own && m.item.startsWith('choice')) m.lock = own.id;
    if (m.ability==='stanceChange') { if (mv.cat!=='x') this.form(p, true); else if (mv.protect==='king') this.form(p, false); }
    this.say(`${L}의 ${mv.name}!`);
    if (m.ability==='protean' && mv.type!=='none' && typesOf(m).join()!==mv.type) { m.as = [mv.type]; this.emit('ability', p, {name:ABILITIES.protean[0]}); this.say(`${josa(L,'은/는')} ${TYPES[mv.type][0]}타입이 되었다!`); }
    if (mv.self) return this.selfMove(p, m, mv, L, wasBonded);

    const list = this.hitList(p, mv, a.target);
    if (!list.length) return this.say('그러나 맞힐 상대가 없었다!');
    if (mv.allyHeal) { const q = list[0];   // 같은 편에게 쓰면 피해 대신 HP 절반 회복. 상대에게 쓰는 변화 기술(플로럴힐링)은 실패
      if (q && q.s===p.s) { const t = this.mon(q); if (t.hp>=t.max) return this.say('그러나 실패했다!'); this.heal(q, Math.floor(t.max/2)); return this.say(`${josa(this.label(q),'은/는')} 체력을 회복했다!`); }
      if (mv.cat==='x') return this.say('그러나 실패했다!'); }
    if (mv.sucker) { const q = list[0], ta = this.queue.find(x => x.p.s===q.s && x.p.k===q.k);   // 기습: 상대가 이번 턴 아직 안 움직였고 공격 기술을 고른 경우만
      if (!ta || ta.type!=='move' || ta.mv.cat==='x') { if (own) {} return this.say('그러나 실패했다!'); } }
    if (own) own.pp = Math.max(0, own.pp - list.filter(q => q.s!==p.s && this.mon(q).ability==='pressure').length);
    this.emit('attack', p, {to:list, type:mv.type, cat:mv.cat, pow:mv.pow, contact:mv.contact});
    let total = 0, landed = false; this.many = list.length>1;
    if (mv.breaks) { const f = list.find(q => q.s!==p.s); const sc = f && this.screen[f.s]; if (sc && (sc.p||sc.s) && this.effect(f, this.adapt(m, mv))) { sc.p = sc.s = 0; this.say('벽이 깨졌다!'); } }   // 레이징불: 맞기 전에 상대 편 리플렉터·빛의장막을 깸(효과 없는 상대면 안 깸)
    for (const q of list) { if (m.hp<=0) break; const n = this.strike(p, q, mv, own, list.length>1); if (n>=0) { landed = true; total += n; } }
    this.many = undefined;
    if (mv.drain && total && m.hp>0 && m.hp<m.max) { this.heal(p, Math.max(1,Math.floor(total*mv.drain))); this.say(`${josa(L,'은/는')} 체력을 흡수했다!`); }
    const back = mv.recoilMax ? m.max*mv.recoilMax : mv.recoil && m.ability!=='magicGuard' && m.ability!=='rockHead' ? total*mv.recoil : 0;
    if (back && total && m.hp>0) { this.hurt(p, Math.max(1,Math.floor(back))); this.say(`${josa(L,'은/는')} 반동으로 피해를 입었다!`); }
    if (mv.after && landed && m.hp>0) this.stage(p, mv.after, false);
    if (m.item==='lifeOrb' && total && m.hp>0 && m.ability!=='magicGuard' && !(m.ability==='sheerForce' && (mv.sec||mv.sec2))) { this.hurt(p, Math.max(1,Math.floor(m.max/10))); this.say(`${josa(L,'은/는')} 생명이 조금 깎였다!`); }
    this.faintCheck(p); this.berry(p);
    if (mv.dance && landed && m.hp>0) this.form(p, !m.alt);
    if (mv.clearTerrain && landed && this.terrain) { this.terrain = null; this.tleft = 0; this.emit('weather', null, {terrain:null}); this.say('필드가 사라졌다!'); }   // 아이스스피너: 필드를 없앰
    if (mv.pivot && landed && m.hp>0 && this.bench(p).length && !this.pending) this.pending = {...p};
  }
  /* 한 대상에게 기술을 맞힘. 준 피해를 돌려주고, 안 맞았으면 -1. strike는 특성 무시 기술(noAbil)을 위해 strike0을 감싼 것 */
  strike(p, q, mv, own, many) { if (mv.noAbil) { const t = this.mon(q), ab = t.ability; if (ab!=='shadowShield' || true) { t.ability = ''; try { return this.strike0(p, q, mv, own, many); } finally { if (t.ability==='') t.ability = ab; } } } return this.strike0(p, q, mv, own, many); }
  strike0(p, q, mv, own, many) {
    const m = this.mon(p), d = this.mon(q), L = this.label(p), T = this.label(q), foe = q.s!==p.s, before = d.hp;
    const no = () => { this.emit('miss', q, {text:'효과 없음'}); this.say(`${T}에게는 효과가 없는 것 같다…`); if (mv.crash) this.crash(p); return -1; };
    if (d.protect && !(d.protect==='king' && mv.cat==='x')) {
      this.emit('guard', q, {block:true}); this.say(`${josa(T,'은/는')} 공격으로부터 몸을 지켰다!`); if (d.protect==='king' && mv.contact) this.stage(p, {atk:-1}, foe); if (mv.crash) this.crash(p); return -1;
    }
    if (mv.cat==='x' && m.ability==='prankster' && foe && typesOf(d).includes('dark')) return no();
    if (foe && (mv.pri||0)>0 && this.positions().some(x => x.s===q.s && this.alive(x) && this.mon(x).ability==='queenlyMajesty')) { const qm = this.positions().find(x => x.s===q.s && this.alive(x) && this.mon(x).ability==='queenlyMajesty'); this.emit('ability', qm, {name:ABILITIES.queenlyMajesty[0]}); this.say(`여왕의위엄 때문에 ${mv.name}${josa(mv.name,'을/를').slice(mv.name.length)} 쓸 수 없다!`); return -1; }
    if (mv.cat==='x' && foe && d.ability==='magicBounce') { this.emit('ability', q, {name:ABILITIES.magicBounce[0]}); this.say(`${josa(T,'은/는')} 매직미러로 막아 냈다!`); return -1; }
    if (this.terrain==='psychic' && foe && (mv.pri||0)>0 && this.grounded(d)) { this.say(`${josa(T,'은/는')} 사이코필드에 지켜지고 있다!`); return -1; }
    if (mv.cat==='x' && foe && d.ability==='goodAsGold') return no();
    if (mv.sound && d.ability==='soundproof' && !(q.s===p.s && q.k===p.k)) { this.emit('ability', q, {name:ABILITIES.soundproof[0]}); return no(); }   // 방음: 소리 기술을 안 받음
    if (mv.type==='fire' && d.ability==='flashFire') { this.emit('ability', q, {name:ABILITIES.flashFire[0]}); this.say(d.fire ? `${T}에게는 효과가 없는 것 같다…` : `${T}의 불꽃 기술이 강해졌다!`); d.fire = true; return -1; }
    if (mv.type==='electric' && d.ability==='voltAbsorb') { this.emit('ability', q, {name:ABILITIES.voltAbsorb[0]}); if (d.hp<d.max) this.heal(q, Math.floor(d.max/4)); this.say(d.hp<d.max||before<d.max ? `${josa(T,'은/는')} 전기를 받아 회복했다!` : `${T}에게는 효과가 없는 것 같다…`); return -1; }
    if (mv.type==='water' && d.ability==='waterAbsorb') { this.emit('ability', q, {name:ABILITIES.waterAbsorb[0]}); if (d.hp<d.max) this.heal(q, Math.floor(d.max/4)); this.say(d.hp<d.max||before<d.max ? `${josa(T,'은/는')} 물을 빨아들여 회복했다!` : `${T}에게는 효과가 없는 것 같다…`); return -1; }
    // 변화 기술은 타입 상성 중 '효과 없음'만 봄(전기자석파 ↔ 땅)
    const eff = mv.type==='none' ? 1 : this.effect(q, mv);
    if (mv.cat!=='x' ? eff===0 : (mv.type==='electric' && eff===0) || (mv.powder && typesOf(d).includes('grass'))) return no();
    if (mv.acc && !(mv.rainSure && this.rain) && !this.chance(this.acc(m, mv, d))) { this.emit('miss', q); this.say(`${T}에게는 맞지 않았다!`); if (mv.crash) this.crash(p); return -1; }
    if (mv.taunt && [q, ...this.positions().filter(x => x.s===q.s && x.k!==q.k && this.alive(x))].some(x => this.mon(x).ability==='aromaVeil')) { this.emit('ability', q, {name:ABILITIES.aromaVeil[0]}); return no(); }   // 아로마베일: 자기와 같은 편은 도발 안 걸림
    if (mv.taunt) { if (d.taunt) this.say('그러나 실패했다!'); else { d.taunt = CONFIG.tauntTurns; this.emit('ability', q, {name:'도발'}); this.say(`${josa(T,'은/는')} 도발에 넘어가 버렸다!`); } return 0; }
    if (mv.cat==='x') { if (mv.drop) this.stage(q, mv.drop, foe); if (mv.status && !this.setStatus(q, mv.status, p)) this.say('그러나 실패했다!'); return 0; }

    const k = this.rng(), max = mv.axel ? 3 : mv.hits ? (k<.35?2:k<.7?3:k<.85?4:5) : 1; let dealt = 0, n = 0, crits = 0;
    const stage = (mv.highCrit||0)+(m.item==='scopeLens'?1:0)+(m.item==='leek' && m.id==='sirfetchd'?2:0),   // 대파: 창파나이트가 지니면 급소 2단계
          rate = mv.alwaysCrit ? 1 : [24,8,2,1][Math.min(3,stage)];
    while (n<max && d.hp>0) {
      if (mv.axel && n && !this.chance(this.acc(m, mv))) break;
      if (d.ability==='disguise' && !d.busted) { d.busted = true; n++; if (!d.fake) this.emit('form', q, {look:{dex:d.dex,name:d.name,types:d.types,g:d.g,shiny:d.shiny,alt:d.alt,busted:true}}); this.emit('guard', q, {block:true}); this.say(`${T}의 탈이 대신 맞았다!`); this.hurt(q, Math.floor(d.max/8)); continue; }
      const crit = this.rng()*rate < 1, r = mv.type==='none' ? this.plain(p,q,mv,crit) : this.damage(p, q, mv, (85+Math.floor(this.rng()*16))/100, crit, mv.axel ? mv.pow*(n+1) : mv.pow);
      let x = Math.min(d.hp, r.dmg); const sash = x>=d.hp && d.hp===d.max && (d.item==='focusSash' || d.ability==='sturdy'); if (sash) x--;   // 옹골참: HP가 가득일 때 한 번에 쓰러지지 않음(띠처럼)
      d.hp -= x; dealt += x; n++; crits += crit; if (foe) { m.dealt += x; if (d.hp<=0) m.kos++; }
      this.emit('hit', q, {hp:d.hp, dmg:x, eff, crit, quick:max>1});
      if (foe && d.hp<=0 && m.ability==='beastBoost' && m.hp>0) { const k = ['atk','def','spa','spd','spe'].reduce((a,b) => m.stats[b]>m.stats[a]?b:a); this.emit('ability', p, {name:ABILITIES.beastBoost[0]}); this.stage(p, {[k]:1}, false); }
      if (foe && d.hp<=0 && m.ability==='moxie' && m.hp>0) { this.emit('ability', p, {name:ABILITIES.moxie[0]}); this.stage(p, {atk:1}, false); }   // 자기과신: 쓰러뜨리면 공격 +1
      if (sash) { if (d.ability==='sturdy') { this.emit('ability', q, {name:ABILITIES.sturdy[0]}); this.say(`${josa(T,'은/는')} 옹골참으로 버텼다!`); } else this.useItem(q, `${josa(T,'은/는')} 기합의띠로 버텼다!`); }
      if (d.fake) { d.fake = null; this.emit('look', q, {look:{id:d.id,name:d.name,types:d.types,dex:d.dex,g:d.g,shiny:d.shiny,alt:d.alt,busted:d.busted}}); this.say(`${this.label(q)}의 일루전이 풀렸다!`); }
      if (mv.cat==='p' && d.ability==='weakArmor' && d.hp>0) { this.emit('ability', q, {name:ABILITIES.weakArmor[0]}); this.stage(q, {def:-1,spe:2}, false); }
    }
    const N = this.label(q);
    if (crits) this.say('급소에 맞았다!');
    if (dealt && eff>1) this.say(many ? `${N}에게 효과가 굉장했다!` : '효과가 굉장했다!');
    else if (dealt && eff<1) this.say(many ? `${N}에게는 효과가 별로인 듯하다…` : '효과가 별로인 듯하다…');
    if (max>1) this.say(`${n}번 맞았다!`);
    if (d.status==='frz' && (mv.type==='fire'||mv.thaws) && d.hp>0) { d.status = null; this.emit('status', q, {status:null}); this.say(`${N}의 얼음이 녹았다!`); }
    if (n && m.ability!=='sheerForce') for (const sec of [mv.sec, mv.sec2]) if (sec && d.hp>0 && this.chance(sec.ch*(m.ability==='sereneGrace'?2:1))) {
      if (sec.status) this.setStatus(q, sec.status, p);
      if (sec.drop) this.stage(q, sec.drop, foe);
      if (sec.conf) this.confuse(q);
      if (sec.self) this.stage(p, sec.self, false);   // 코멧펀치: 확률로 내 능력 상승
      if (sec.flinch && d.ability!=='innerFocus') d.flinch = true;
    }
    if (mv.chop && d.hp>0) d.chop = 2;
    if (dealt && d.hp>0) {
      if (d.ability==='rattled' && ['dark','ghost','bug'].includes(mv.type)) { this.emit('ability', q, {name:ABILITIES.rattled[0]}); this.stage(q, {spe:1}, false); }
      if (d.item==='weaknessPolicy' && eff>1) { this.useItem(q); this.stage(q, {atk:2,spa:2}, false); }
    }
    if (mv.contact && m.ability!=='longReach') {
      const st = {static:'par', poisonPoint:'psn', flameBody:'brn'}[d.ability];   // 불꽃몸: 접촉하면 30% 화상
      for (let i=0;i<n;i++) if (st && m.hp>0 && this.chance(30) && this.canStatus(m, st)) { this.emit('ability', q, {name:ABILITIES[d.ability][0]}); this.setStatus(p, st, q); }
      for (let i=0;i<n;i++) if (m.ability==='poisonTouch' && d.hp>0 && this.chance(30) && this.canStatus(d, 'psn', m)) { this.emit('ability', p, {name:ABILITIES.poisonTouch[0]}); this.setStatus(q, 'psn', p); }   // 독수: 접촉 공격으로 30% 독
      for (let i=0;i<n;i++) if (d.ability==='roughSkin' && m.hp>0 && m.ability!=='magicGuard') { this.emit('ability', q, {name:ABILITIES.roughSkin[0]}); this.hurt(p, Math.floor(m.max/8)); this.say(`${josa(L,'은/는')} 상처를 입었다!`); }   // 까칠한피부: 접촉하면 1/8
      if (d.ability==='gooey' && m.hp>0) { this.emit('ability', q, {name:ABILITIES.gooey[0]}); this.stage(p, {spe:-1}, true); }   // 미끈미끈: 접촉한 상대 스피드 1단계 하락(연속기여도 한 번)
      for (let i=0;i<n;i++) if (d.item==='rockyHelmet' && m.hp>0 && m.ability!=='magicGuard') { this.emit('item', q, {name:ITEMS.rockyHelmet[0]}); this.hurt(p, Math.floor(m.max/6)); this.say(`${josa(L,'은/는')} 울퉁불퉁멧에 다쳤다!`); }
      if (d.ability==='pickpocket' && d.hp>0 && !d.item && m.item) { const it = m.item; m.item = ''; d.item = it; m.lock = null; if (m.ability==='unburden') m.light = true; this.emit('ability', q, {name:ABILITIES.pickpocket[0]}); this.say(`${josa(N,'은/는')} ${L}의 ${josa(ITEMS[it][0],'을/를')} 훔쳤다!`); }
    }
    if (mv.id==='knockOff' && dealt && d.item) { const it = d.item; d.item = ''; d.lock = null; if (d.ability==='unburden') d.light = true; this.emit('item', q, {name:'떨어뜨림'}); this.say(`${josa(N,'은/는')} ${josa(ITEMS[it][0],'을/를')} 떨어뜨렸다!`); }
    if (dealt && d.ability==='cursedBody' && own && !own.off && this.chance(30)) {
      own.off = 4; this.emit('ability', q, {name:ABILITIES.cursedBody[0]}); this.say(`${L}의 ${josa(mv.name,'이/가')} 봉인되었다!`);
    }
    const bond = d.bond; this.faintCheck(q); this.berry(q);
    if (bond && d.hp<=0 && foe && m.hp>0) { this.say(`${josa(N,'은/는')} 상대를 길동무로 삼았다!`); this.hurt(p, m.hp); this.faintCheck(p); }
    if (d.ability==='emergencyExit' && d.hp>0 && before>d.max/2 && d.hp<=d.max/2 && !this.pending && this.bench(q).length) {
      this.emit('ability', q, {name:ABILITIES.emergencyExit[0]}); this.pending = {...q}; this.queue = this.queue.filter(x => x.p.s!==q.s || x.p.k!==q.k);
    }
    return dealt;
  }
  confuse(p) { const m = this.mon(p); if (m.conf || m.hp<=0) return; m.conf = 2+Math.floor(this.rng()*4); this.emit('ability', p, {name:'혼란'}); this.say(`${josa(this.label(p),'은/는')} 혼란에 빠졌다!`); this.berry(p); }
  /* 발버둥: PP가 다 떨어졌을 때 나감. 타입 상성 안 받음 */
  plain(p, q, mv, crit) { const A = this.stat(this.mon(p),'atk',crit), D = this.stat(this.mon(q),'def',false,crit); return {dmg:Math.max(1,Math.floor((Math.floor(Math.floor((Math.floor(2*this.mon(p).level/5)+2)*mv.pow*A/D)/50)+2)*(crit?1.5:1)*(.85+this.rng()*.15)*(this.mon(p).status==='brn'?.5:1)))}; }
  selfMove(p, m, mv, L, wasBonded) {
    if (mv.bond) { if (wasBonded) return this.say('그러나 실패했다!'); m.bond = m.bonded = true; this.emit('ability', p, {name:'길동무'}); return this.say(`${josa(L,'은/는')} 상대를 길동무로 삼으려 한다!`); }
    if (mv.wind) { if (this.wind[p.s]) return this.say('그러나 실패했다!'); this.wind[p.s] = 4; for (const q of this.positions()) if (q.s===p.s && this.alive(q)) this.emit('stage', q, {up:true}); return this.say(`${p.s?'상대':'우리'} 편에 순풍이 불기 시작했다!`); }
    if (mv.help) { const al = this.allyOf(p); if (!al) return this.say('그러나 실패했다!'); this.mon(al).helped = true; this.emit('stage', al, {up:true}); return this.say(`${josa(L,'은/는')} ${josa(this.label(al),'을/를')} 도와주려 한다!`); }   // 도우미: 그 턴 같은 편 기술 위력 1.5배
    if (mv.follow) { if (!this.double) return this.say('그러나 실패했다!'); m.follow = mv.follow; this.emit('guard', p); return this.say(`${josa(L,'은/는')} 주목의 대상이 되었다!`); }
    if (mv.nothing) return this.say('그러나 아무 일도 일어나지 않았다!');
    if (mv.pivot) { if (!this.bench(p).length) return this.say('그러나 실패했다!'); this.pending = {...p}; return; }
    if (mv.screen) { const sc = this.screen[p.s]; if (sc[mv.screen]) return this.say('그러나 실패했다!'); sc[mv.screen] = m.item==='lightClay' ? 8 : 5; this.emit('guard', p); return this.say(`${p.s?'상대':'우리'} 편이 ${mv.screen==='p'?'물리':'특수'} 공격에 강해졌다!`); }
    if (mv.protect) {
      m.usedProtect = true;
      if (this.rng() < Math.pow(1/3, m.protectN)) { m.protect = mv.protect; m.protectN++; this.emit('guard', p); return this.say(`${josa(L,'은/는')} 방어 태세에 들어갔다!`); }
      m.protectN = 0; return this.say('그러나 실패했다!');
    }
    if (mv.heal) {
      if (m.hp>=m.max) return this.say(`${L}의 HP는 이미 가득하다!`);
      this.heal(p, Math.ceil(m.max*(mv.sun && this.rain ? .25 : mv.sun && this.sun ? 2/3 : mv.heal))); if (mv.id==='roost') m.roost = true; return this.say(`${L}의 체력이 회복되었다!`);
    }
    if (mv.rest) {
      if (m.hp>=m.max) return this.say(`${L}의 HP는 이미 가득하다!`);
      m.status = 'slp'; m.sleep = 2; m.tox = 0; this.emit('status', p, {status:'slp'}); this.heal(p, m.max);
      return this.say(`${josa(L,'은/는')} 잠들어서 건강해졌다!`);
    }
    if (mv.drum) {   // 배북: HP 절반을 깎아 공격을 최대(6단계)로. HP가 절반 이하거나 이미 최대면 실패
      if (m.hp*2<=m.max || m.stages.atk>=6) return this.say('그러나 실패했다!');
      this.hurt(p, Math.floor(m.max/2)); m.stages.atk = 6; this.emit('stage', p, {up:true}); this.say(`${josa(L,'은/는')} 체력을 깎아서 공격을 최대로 올렸다!`); return this.berry(p);
    }
    if (mv.boost) this.stage(p, mv.boost, false);
  }
  heal(p, n) { const m = this.mon(p); m.hp = Math.min(m.max, m.hp+n); this.emit('hp', p, {hp:m.hp, up:true}); }
  hurt(p, n) { const m = this.mon(p); m.hp = Math.max(0, m.hp-n); this.emit('hp', p, {hp:m.hp}); }
  stage(p, obj, byFoe) {
    const m = this.mon(p);
    if (byFoe && typesOf(m).includes('grass') && Object.values(obj).some(v => v<0) && [p, this.allyOf(p)].some(x => x && this.mon(x).ability==='flowerVeil')) { this.emit('ability', p, {name:ABILITIES.flowerVeil[0]}); return this.say(`${L_(this,p)}의 능력은 떨어지지 않는다!`); }
    if (byFoe && m.ability==='clearBody' && Object.values(obj).some(v => v<0)) { this.emit('ability', p, {name:ABILITIES.clearBody[0]}); return this.say(`${L_(this,p)}의 능력은 떨어지지 않는다!`); }   // 클리어바디: 상대가 떨어뜨리는 능력 변화를 모두 막음
    if (m.ability==='contrary') obj = Object.fromEntries(Object.entries(obj).map(([k,v]) => [k,-v]));   // 심술꾸러기: 능력 변화가 거꾸로
    for (const s in obj) {
      if (s==='acc' && obj[s]<0 && byFoe && m.ability==='keenEye') { this.emit('ability', p, {name:ABILITIES.keenEye[0]}); this.say(`${L_(this,p)}의 명중률은 떨어지지 않는다!`); continue; }   // 날카로운눈
      const was = m.stages[s]||0, now = Math.max(-6, Math.min(6, was+obj[s])), up = obj[s]>0;
      m.stages[s] = now;
      if (was===now) { this.say(`${L_(this,p)}의 ${josa(STAT_NAME[s],'은/는')} 더 ${up?'오르지':'떨어지지'} 않는다!`); continue; }
      this.emit('stage', p, {up, stages:{...m.stages}});
      this.say(`${L_(this,p)}의 ${josa(STAT_NAME[s],'이/가')} ${Math.abs(obj[s])>2?'아주 크게 ':Math.abs(obj[s])>1?'크게 ':''}${up?'올라갔다!':'떨어졌다!'}`);
    }
    if (byFoe && m.ability==='competitive' && Object.values(obj).some(n => n<0)) { this.emit('ability', p, {name:ABILITIES.competitive[0]}); this.stage(p, {spa:2}, false); }
  }
  canStatus(m, st, src) {   // src: 거는 쪽 포켓몬. 부식이면 독·강철도 독에 걸림
    if (m.status || (m.ability==='shieldsDown' && !m.alt)) return false; const t = x => typesOf(m).includes(x);
    if (st==='brn' && m.ability==='waterBubble') return false;   // 수포: 화상에 안 걸림
    if ((st==='psn'||st==='tox') && (m.ability==='pastelVeil' || this.positions().some(p => { const o = this.mon(p); return o!==m && o.hp>0 && o.ability==='pastelVeil' && this.positions().find(q => this.mon(q)===m)?.s===p.s; }))) return false;   // 파스텔베일: 나와 같은 편은 독에 안 걸림
    return !((st==='brn'&&t('fire')) || (st==='par'&&t('electric')) || (st==='frz'&&(t('ice')||this.sun))||(this.sun&&m.ability==='leafGuard') || ((st==='psn'||st==='tox')&&(t('poison')||t('steel'))&&!(src&&src.ability==='corrosion')));
  }
  setStatus(p, st, from) {
    const m = this.mon(p); if (!this.canStatus(m, st, from && this.mon(from))) return false;
    m.status = st; m.tox = 0; if (st==='slp') m.sleep = CONFIG.sleepTurns[Math.floor(this.rng()*CONFIG.sleepTurns.length)]; m.frozen = 0;
    this.emit('status', p, {status:st}); this.say(`${josa(this.label(p),'은/는')} ${STATUS[st][1]}`);
    if (m.ability==='synchronize' && from && ['brn','par','psn','tox'].includes(st) && this.alive(from) && this.canStatus(this.mon(from), st)) { this.emit('ability', p, {name:ABILITIES.synchronize[0]}); this.setStatus(from, st); }
    this.berry(p); return true;
  }
  faintCheck(p) { const m = this.mon(p); if (m.hp<=0 && !m.gone) { m.gone = true; m.status = null; this.emit('faint', p, {text:`${josa(this.label(p),'은/는')} 쓰러졌다!`});  const gasOut = m.ability==='neutralizingGas'; this.gas(); if (gasOut && !this.positions().some(x => this.alive(x) && this.mon(x).ability==='neutralizingGas')) this.say('화학변화가스가 걷혔다!'); } }
  endTurn() {
    [0,1].forEach(s => { if (this.wind[s] && --this.wind[s]===0) this.say(`${s?'상대':'우리'} 편의 순풍이 멎었다.`);
      for (const k of ['p','s']) if (this.screen[s][k] && --this.screen[s][k]===0) this.say(`${s?'상대':'우리'} 편의 ${k==='p'?'리플렉터가':'빛의장막이'} 사라졌다.`); });
    if (this.rain && --this.rain===0) { this.emit('weather', null, {rain:false}); this.say('비가 그쳤다.'); this.cast(); }
    if (this.tleft && --this.tleft===0) { this.terrain = null; this.emit('weather', null, {terrain:null}); this.say('발밑의 풀이 사라졌다.'); }
    if (this.terrain==='grassy') for (const p of this.positions()) { if (!this.alive(p)) continue; const m = this.mon(p); if (m.hp<m.max && this.grounded(m)) { this.heal(p, Math.max(1, Math.floor(m.max/16))); this.say(`${josa(this.label(p),'은/는')} 그래스필드로 체력이 회복되었다!`); } }
    if (this.sun && --this.sun===0) { this.emit('weather', null, {sun:false}); this.say('햇살이 원래대로 돌아왔다.'); this.cast(); }
    /* 약사(이삭의 2대2 특기): 이삭이 있는 편은 턴이 끝날 때 나와 있는 포켓몬이 모두 HP를 조금(MEDIC) 회복하고, 가끔 상태 이상이 나음 */
    if (this.double) [0,1].forEach(s => { if (!this.sides[s].some(sl => sl.trainer.perk==='medic' && sl.party.some(m => m.hp>0))) return; let said = false;
      for (const p of this.positions().filter(x => x.s===s && this.alive(x))) { const m = this.mon(p), n = Math.floor(m.max*CONFIG.medic.heal);
        if (m.hp<m.max || (m.status && this.chance(CONFIG.medic.cure))) { if (!said) { this.say(`${this.sides[s].find(sl => sl.trainer.perk==='medic').trainer.name}의 약이 듣는다!`); said = true; }
          if (m.hp<m.max) this.heal(p, Math.max(1,n)); if (m.status && m.status!=='slp' && this.chance(CONFIG.medic.cure)) { m.status = null; m.tox = 0; this.emit('status', p, {status:null}); } } } });
    for (const p of this.positions().sort((a,b) => this.speed(b)-this.speed(a))) {
      const m = this.mon(p); if (m.hp<=0) continue; const L = this.label(p); m.roost = false; if (m.chop) m.chop--; if (m.fresh) m.fresh = false; else m.out++;
      if (m.item==='blackSludge') { if (typesOf(m).includes('poison')) { if (m.hp<m.max) { this.heal(p, Math.max(1,Math.floor(m.max/16))); this.say(`${josa(L,'은/는')} 검은진흙으로 조금 회복했다.`); } } else if (m.ability!=='magicGuard') { this.hurt(p, Math.max(1,Math.floor(m.max/8))); this.say(`${josa(L,'은/는')} 검은진흙 때문에 피해를 입었다!`); } }
      if (m.item==='leftovers' && m.hp<m.max) { this.heal(p, Math.max(1,Math.floor(m.max/16))); this.say(`${josa(L,'은/는')} 먹다남은음식으로 조금 회복했다.`); }
      const safe = m.ability==='magicGuard';
      if (m.status==='brn' && !safe) { this.hurt(p, Math.max(1,Math.floor(m.max/16))); this.say(`${josa(L,'은/는')} 화상 때문에 피해를 입었다!`); }
      if ((m.status==='psn' || m.status==='tox') && m.ability==='poisonHeal') { if (m.hp<m.max) { this.emit('ability', p, {name:ABILITIES.poisonHeal[0]}); this.heal(p, Math.max(1,Math.floor(m.max/8))); } }
      else if (!safe && (m.status==='psn' || m.status==='tox')) {
        m.tox = Math.min(15, m.tox+1);
        this.hurt(p, Math.max(1,Math.floor(m.status==='tox' ? m.max*m.tox/16 : m.max/8))); this.say(`${josa(L,'은/는')} 독 때문에 피해를 입었다!`);
      }
      this.faintCheck(p); this.berry(p); this.autoForm(p);
      if (m.hp>0 && m.item==='flameOrb' && !m.status && this.canStatus(m,'brn')) { this.emit('item', p, {name:ITEMS.flameOrb[0]}); this.setStatus(p, 'brn'); }   // 화염구슬: 턴 끝에 스스로 화상
      if (m.hp>0 && m.item==='toxicOrb' && !m.status && this.canStatus(m,'tox')) { this.emit('item', p, {name:ITEMS.toxicOrb[0]}); this.setStatus(p, 'tox'); }   // 맹독구슬: 턴 끝에 스스로 맹독
      if (!m.usedProtect) m.protectN = 0;
      for (const x of m.moves) if (x.off && --x.off===0) this.say(`${L}의 ${josa(MOVES[x.id].name,'을/를')} 다시 쓸 수 있다!`);
      if (this.sides.some(sd => sd.every(sl => sl.party.every(x => x.hp<=0)))) break;
    }
  }
  checkEnd() {
    if (this.winner!==null) return;
    const out = this.sides.map(sd => sd.every(sl => sl.party.every(m => m.hp<=0)));
    if (out[0]||out[1]) this.winner = out[0]&&out[1] ? -1 : out[0] ? 1 : 0;
  }
  /* 쓰러진 자리 중 내보낼 포켓몬이 남은 곳 */
  needReplace() { return this.winner!==null ? [] : this.positions().filter(p => !this.alive(p) && this.bench(p).length); }
  replace(list) { for (const r of list) this.sendOut(r.p, r.idx); this.entryAbilities(list.map(r => r.p)); return this.flush(); }
}
const L_ = (b,p) => b.label(p);

/* ---------- AI (파트너와 상대) ----------
   외부 서비스 없음. 할 수 있는 행동마다 점수를 매겨 가장 높은 것을 고르는 계산식임.
   점수에 data.js STYLES 성향을 곱함. 밸런스를 바꾸면 test.js로 승률을 다시 볼 것 */
const AI = {
  style(b, p) {   // 숨은 성향이 여러 개면 평균을 냄
    const l = b.slot(p).trainer.hidden.map(n => STYLES[n]).filter(Boolean); if (!l.length) return STYLES['균형'];
    const o = {}; for (const k in l[0]) o[k] = l.reduce((n,s) => n+s[k],0)/l.length; return o;
  },
  /* ally: 같은 편이 이번 턴에 이미 정한 행동(협공·광역기 피하기에 씀) */
  score(b, p, mv, q, S, ally) {
    const m = b.mon(p), hp = m.hp/m.max, foes = b.foes(p);
    if (mv.allyHeal && q && q.s===p.s) { const d = b.mon(q), r = d.hp/d.max; return r<.6 ? (1.1-r)*1.4*S.heal*Math.min(2,S.ally) : -1; }   // 같은 편 회복: 많이 깎였을 때만
    if (mv.allyHeal && mv.cat==='x') return -1;
    if (mv.cat!=='x') {
      let v = 0, out = 0;
      for (const t of b.hitList(p, mv, q)) {
        const d = b.mon(t), dmg = b.damage(p, t, mv, .92, false).dmg*(mv.aiMul||1), pc = Math.min(1, dmg/d.hp); let w = pc>=1 ? 1.6 : pc; out += Math.min(d.hp,dmg);
        if (t.s!==p.s && ally && ally.type==='move' && ally.i>=0 && ally.target && ally.target.k===t.k) {   // 파트너가 노리는 상대
          const am = MOVES[b.mon(ally.p).moves[ally.i].id], ad = am.cat==='x' ? 0 : b.damage(ally.p, t, am, .9, false).dmg*(am.aiMul||1);
          if (ad>=d.hp) w *= .3; else if (ad+dmg>=d.hp) w += S.focus+.3; else w += S.focus*.5;
        }
        v += t.s===p.s ? -S.ally*w : w;
        if (t.s!==p.s && mv.sec && mv.sec.ch===100 && pc<1 && dmg) v += (mv.sec.status ? (b.canStatus(d,mv.sec.status,m)?.3:0) : .1)*S.status;
      }
      v *= S.hit;
      if (mv.sucker && q && q.s!==p.s && !b.sim) { const d = b.mon(q), dS = STYLES['균형']; let best = null, bv = -1e9;   // 기습: 상대가 공격할 때만 성공. 상대 쪽 최선 수가 변화·방어면 거의 실패로 봄
        d.moves.forEach(x => { if (b.blocked(d,x)) return; const om = MOVES[x.id], ts = b.targets(q, om); for (const t of ts.length ? ts : [null]) { const w = om.sucker ? 0 : this.score(b, q, om, t, dS); if (w>bv) { bv = w; best = om; } } });
        if (best && best.cat==='x') v *= .2; else if (d.moves.some(x => MOVES[x.id].protect) && !d.protectN) v *= .75; }
      if (m.ability==='protean') v += .02;
      if (b.priority(m,mv)>0 && v>=1.5) v += .3;
      if (mv.pow>=110) v += S.show*(v>0);
      if (mv.after) v -= .14*S.risk;
      if (mv.recoil && m.ability!=='magicGuard' && m.ability!=='rockHead') v -= S.risk*.6*Math.min(1, out*mv.recoil/m.hp);
      if (mv.pivot && b.bench(p).length && v>0) v += this.matchup(b,p,b.slot(p).active)<0 ? .25*S.swap : .03;
      return v * (mv.acc && !(mv.rainSure && b.rain) ? Math.min(100,b.acc(m,mv))/100 : 1) - (mv.crash && mv.acc ? (1-Math.min(100,b.acc(m,mv))/100)*.5*S.risk : 0);
    }
    if (mv.status) { const d = b.mon(q); if (!b.canStatus(d, mv.status, m) || (mv.powder&&typesOf(d).includes('grass')) || (['electric','fire'].includes(mv.type)&&!b.effect(q,mv))) return -1; return (.55*(d.hp/d.max)*(mv.acc/100)+.12)*S.status; }
    if (q && m.ability==='prankster' && typesOf(b.mon(q)).includes('dark')) return -1;
    if (mv.nothing) return -.5;
    if (mv.help) { const al = b.positions().find(x => x.s===p.s && x.k!==p.k && b.alive(x)); if (!b.double || !al) return -1; const atk = ally && ally.p.k===al.k ? (ally.type==='move' && ally.i>=0 && MOVES[b.mon(al).moves[ally.i].id].cat!=='x') : true; return atk ? (.3+.35*Math.min(1,b.mon(al).stats.atk/120))*S.ally*(hp>.3?1:.5) : -1; }   // 도우미: 같은 편이 공격할 때만
    if (mv.follow) { const al = b.positions().find(x => x.s===p.s && x.k!==p.k && b.alive(x)); return b.double && al ? (.35+.4*(b.mon(al).hp/b.mon(al).max))*S.ally*(hp>.4?1:.4) : -1; }   // 분노가루: 같은 편이 멀쩡할수록 끌어올 가치가 큼
    if (mv.pivot) return b.bench(p).length ? .3 : -1;
    if (mv.drop) { const d = b.mon(q); return d.stages.atk<=-2 || d.stats.atk<d.stats.spa ? -.2 : .4*S.status*(d.hp/d.max); }
    if (mv.screen) return b.screen[p.s][mv.screen] ? -1 : .5*S.status*(foes.some(f => b.mon(f).stats[mv.screen==='p'?'atk':'spa'] > b.mon(f).stats[mv.screen==='p'?'spa':'atk']) ? 1.2 : .6);
    if (mv.taunt) { const d = b.mon(q), n = d.moves.filter(x => MOVES[x.id].cat==='x').length; if (b.positions().some(x => x.s===q.s && b.alive(x) && b.mon(x).ability==='aromaVeil')) return -1; return d.taunt || !n ? -1 : (.16+.13*n)*S.status*(d.hp/d.max); }
    if (mv.wind) return b.wind[p.s] ? -1 : (b.double ? .6 : .35)*S.status;
    if (mv.bond) return m.bonded ? -1 : hp<.4 && foes.some(f => b.speed(f)<b.speed(p)) ? .75*S.status : .04;
    if (mv.heal || mv.rest) return (hp<.45 ? .9 : hp<.65 ? .4 : -1)*(hp<.65 ? S.heal : 1);
    if (mv.protect) return m.protectN ? -1 : S.guard*(m.blade ? .4 : foes.some(f => ['tox','psn','brn'].includes(b.mon(f).status)) ? .36 : .08);
    if (mv.boost) { const s = Object.keys(mv.boost)[0]; return m.stages[s]<2 && hp>.7 ? (s==='def' ? .3 : mv.boost.spe===2 ? .7 : .5)*S.boost : -1; }
    return 0;
  },
  /* 쓰면 확실히 아무 일도 안 일어나는 수인지(2026-12 점검에서 추가).
     공격: 맞힐 상대 모두에게 피해 0(무효 타입·흡수 특성·부유), 방음에 막힘, 선공기가 사이코필드·여왕의위엄에 막힘
     변화: 상대에게 쓰는데 매직미러·황금몸, 짓궂은마음+악타입, 방음에 막힘. 같은 편만 맞는 공격은 따로 점수(score)에서 깎음 */
  blockedOn(b, p, mv, t) {
    const d = b.mon(t); if (mv.sound && d.ability==='soundproof') return true;
    if ((mv.pri||0)>0 && t.s!==p.s && ((b.terrain==='psychic' && b.grounded(d)) || b.positions().some(x => x.s===t.s && b.alive(x) && b.mon(x).ability==='queenlyMajesty'))) return true;
    return false;
  },
  useless(b, p, mv, q) {
    const m = b.mon(p);
    if (mv.cat!=='x') { const ts = b.hitList(p, mv, q).filter(t => t.s!==p.s); return ts.length>0 && ts.every(t => this.blockedOn(b,p,mv,t) || b.damage(p, t, mv, .92, false).dmg<=0); }
    if (mv.pivot && mv.self && !b.bench(p).length) return true;
    if (q && q.s!==p.s) { const d = b.mon(q); if (d.ability==='magicBounce' || d.ability==='goodAsGold' || (mv.sound && d.ability==='soundproof')) return true; if (m.ability==='prankster' && typesOf(d).includes('dark')) return true; }
    return false;
  },
  /* 헛손질(useless)이나 점수가 '안 됨'(-0.5 이하)인 수를 뺌. 다 빠지면 원래 목록을 그대로 씀(발버둥 대신 뭐라도 하게) */
  sane(b, p, o) { const m = b.mon(p), ok = o.filter(x => x.type!=='move' || x.i<0 || (x.v>-.45 && !this.useless(b, p, MOVES[m.moves[x.i].id], x.target))); return ok.length ? ok : o.slice(); },   // 새 배열로 돌려줌(부르는 쪽이 원래 배열을 비우고 다시 채우므로)
  act(b, p, ally) {
    const m = b.mon(p), S = this.style(b,p), opts = [];
    m.moves.forEach((x,i) => {
      if (b.blocked(m,x)) return; const mv = MOVES[x.id], ts = b.targets(p, mv);
      for (const q of ts.length ? ts : [null]) opts.push({p, type:'move', i, target:q, v:this.score(b,p,mv,q,S,ally)+b.rng()*S.whim});
    });
    if (!opts.length) return {p, type:'move', i:-1, target:b.foes(p)[0]};
    { const ok = this.sane(b, p, opts); opts.length = 0; opts.push(...ok); }
    /* 쓸 수 있는 기술이 전부 헛수(무효·실패)면 기술 대신 교체함. 예: 구애스카프로 섀도볼에 묶였는데 상대가 노말 타입 */
    if (b.bench(p).length && opts.every(o => o.v<=-.45 || this.useless(b, p, MOVES[m.moves[o.i].id], o.target))) return {p, type:'switch', idx:this.pick(b,p)};
    /* 포켓로그 '똑똑함' AI에서 가져온 규칙: 상대를 이번에 쓰러뜨릴 수 있는 공격이 있으면 그 기술들 중에서만 고름.
       (포켓로그는 성격 없이 이 규칙 + 효과 점수로 고르고, 우리는 그 뒤를 성격 가중치로 고름) */
    const ko = opts.filter(o => { const mv = MOVES[m.moves[o.i].id]; if (mv.cat==='x' || !o.target || o.target.s===p.s) return false; const d = b.mon(o.target); return b.damage(p, o.target, mv, .92, false).dmg*(mv.aiMul||1) >= d.hp && (mv.acc||100) >= 85; });
    if (ko.length) { opts.length = 0; opts.push(...ko); }
    /* 속도까지 보기(포켓로그에도 없는 부분): 나보다 먼저 움직이는 상대가 이번 턴에 나를 쓰러뜨릴 수 있으면 위험.
       그때는 방어·선공기 점수를 올리고, 상성이 나은 포켓몬이 있으면 교체도 고려함. 내가 먼저 쓰러뜨릴 수 있으면(ko) 그냥 침 */
    const danger = !ko.length && b.foes(p).some(f => { const fm = b.mon(f); return fm.moves.some(x => { const mv = MOVES[x.id]; if (mv.cat==='x' || b.blocked(fm,x)) return false;
      const first = b.priority(fm,mv) > 0 || b.speed(f) > b.speed(p); return first && b.damage(f, p, mv, .92, false).dmg*(mv.aiMul||1) >= m.hp; }); });
    if (danger) for (const o of opts) { const mv = MOVES[m.moves[o.i].id]; if (mv.protect && !m.protectN) o.v += .7*S.guard; else if (mv.cat!=='x' && b.priority(m,mv)>0 && o.target && o.target.s!==p.s) o.v += .4; }
    opts.sort((x,y) => y.v-x.v);
    if (this.deep && !b.sim) return this.search(b, p, opts, S, ally);
    /* 교체: 할 수 있는 게 거의 없을 때, 또는 먼저 움직이는 상대에게 쓰러질 위험이 있을 때. 횟수 제한 없이 그때그때 상성으로 판단함 */
    const stuck = opts[0].v<=.05;
    if ((stuck || danger || opts[0].v<.28*S.swap) && b.bench(p).length && b.chance(stuck?85:danger?Math.min(85,45*S.swap):60)) { const idx = this.pick(b,p); if (this.matchup(b,p,idx) > this.matchup(b,p,b.slot(p).active)+(stuck?-.5:.5)) return {p, type:'switch', idx}; }
    return opts[0];
  },
  /* ---------- 한 턴 앞 내다보기(2026-12 추가) ----------
     실전 대전 봇(Foul Play 등)처럼 '이 행동을 하면 상대가 어떻게 받아칠 때 판이 어떻게 되나'를 실제로 한 턴 굴려 보고 고름.
     - 후보: 점수 상위 기술(대상 포함) + 교체(2대2는 상성 좋은 둘만)
     - 상대 응수: 상대 자리마다 균형 성격으로 매긴 상위 기술 + 교체 1개. 사람 플레이어가 고를 만한 수를 본다는 뜻
     - 판 평가(value): 살아 있는 포켓몬 수·남은 HP·상태이상·능력 변화·순풍. 승패가 나면 크게
     - 응수들 중 최악과 평균을 섞어(최악 .55) 위험한 수를 피함. 명중률은 '빗나간 판'(행동 없음)과 섞어 반영
     - 기존 성격 점수(v)를 조금 더해 캐릭터 성격 차이를 남김. 시뮬레이션 안에서는 이 판단을 다시 하지 않음(b.sim) */
  deep: true, knob: {worst:.65, style:.2, swap:.08, threat:.35},
  clone(b) {
    const c = Object.create(Battle.prototype);
    for (const k of Object.keys(b)) { const v = b[k];
      if (k==='sides') c.sides = v.map(sd => sd.map(({trainer, ...rest}) => ({...structuredClone(rest), trainer})));
      else if (k==='ev') c.ev = [];
      else c[k] = v && typeof v==='object' ? structuredClone(v) : v; }
    c.rng = () => .5; c.sim = true; return c;
  },
  /* value: 판 평가. S(성격)를 주면 성격마다 중요하게 보는 게 달라짐(2026-12: AI를 하나로 통일하지 않고 캐릭터 성격대로 쓰게 함)
     - 내 HP(heal): 생존지향·소심은 내 체력을 더 아낌 / 쓰러뜨린 수(hit): 호전적·승부욕은 상대를 쓰러뜨리는 걸 더 높이 침
     - 상대 상태이상(status): 악당·변칙은 상대를 괴롭힌 걸 더 쳐줌 / 능력 변화(boost): 재미·승부욕은 쌓은 랭크를 더 쳐줌 */
  value(c, s, S) {
    if (c.winner===s) return 50; if (c.winner===1-s) return -50;
    let v = 0; const z = S || STYLES['균형'], wHp = Math.min(1.5,Math.max(.7,.75+.25*z.heal)), wKo = Math.min(1.4,Math.max(.8,.7+.3*z.hit)), wSt = Math.min(1.6,Math.max(.6,z.status)), wBo = Math.min(1.5,Math.max(.6,z.boost));
    for (const side of [0,1]) { const g = side===s ? 1 : -1;
      for (const sl of c.sides[side]) sl.party.forEach((m,i) => { if (m.hp<=0) return;
        let x = (g<0 ? .6*wKo : .6) + (g>0 ? wHp : 1)*m.hp/m.max;
        if (m.status) x -= (g<0 ? wSt : 1)*(({brn: m.stats.atk>m.stats.spa ? .35 : .1, par:.18, psn:.1, tox:.22, slp:.3, frz:.35})[m.status]||0);
        if (i===sl.active) { const t = m.stages; x += (g>0 ? wBo : 1)*.07*Math.max(-2,Math.min(4, Math.max(t.atk,t.spa) + .8*t.spe + .4*(t.def+t.spd)/2)); }
        v += g*x; });
      if (c.wind[side]) v += g*.07*c.wind[side];
      v += g*.04*((c.screen[side].p||0)+(c.screen[side].s||0)); }
    /* 다음 턴 위협(2026-12 상향): 판이 끝난 뒤 마주 선 포켓몬끼리 '누가 먼저 움직여서 누구를 쓰러뜨릴 수 있나'를 봄.
       한 턴만 내다봐도 그다음 턴에 맞아 쓰러질 자리로 들어가는 수를 피하게 됨(실전에서 말하는 속도 싸움·확정 1타 계산) */
    const W = c.double ? 0 : this.knob.threat||0;   // 2대2에서는 효과가 뚜렷하지 않아(시험 대국에서 차이 없음) 1대1에만 씀
    if (W) for (const a of c.positions()) { if (!c.alive(a)) continue; const am = c.mon(a);
      for (const d of c.foes(a)) { if (!c.alive(d)) continue; const dm = c.mon(d);
        const ko = am.moves.some(x => { const mv = MOVES[x.id]; if (mv.cat==='x' || c.blocked(am,x)) return false; const first = c.priority(am,mv)>0 || c.speed(a)>c.speed(d); return first && c.damage(a, d, mv, .92, false).dmg*(mv.aiMul||1) >= dm.hp; });
        if (ko) v += (a.s===s ? 1 : -1)*W/(c.double ? 2 : 1); } }
    return v;
  },
  play(b, acts) {   // 한 턴 굴리기. 유턴 등으로 도중 교체가 필요하면 상성으로 골라 이어 감
    const c = this.clone(b); try { c.turn(acts); let n = 0; while (c.pending && n++<6) c.resume(this.pick(c, c.pending)); } catch (e) { return null; } return c;
  },
  replies(b, q, n, foeTop) {   // 상대 자리 q가 할 만한 행동 n개 + 교체(균형 성격 기준). foeTop: [우리 자리, 우리가 가장 세게 칠 기술]
    const m = b.mon(q), S = STYLES['균형'], o = [];
    m.moves.forEach((x,i) => { if (b.blocked(m,x)) return; const mv = MOVES[x.id], ts = b.targets(q, mv); for (const t of ts.length ? ts : [null]) o.push({p:q, type:'move', i, target:t, v:this.score(b,q,mv,t,S)}); });
    { const ok = this.sane(b, q, o); o.length = 0; o.push(...ok); }
    o.sort((x,y) => y.v-x.v); const r = o.slice(0, n);
    /* 상위 선수들 원칙: 상대가 방어를 쓸 수 있으면(직전에 안 썼으면) 방어도 응수로 봄 → 방어 칠 자리에 큰 기술을 꽂지 않고, 다른 쪽을 치거나 준비함 */
    const pr = o.find(x => MOVES[m.moves[x.i].id].protect); if (pr && !m.protectN && !r.includes(pr)) r.push(pr);
    if (!r.length) r.push({p:q, type:'move', i:-1, target:b.foes(q)[0]});
    for (const x of r) x.w = x.type==='move' && x.i>=0 && MOVES[m.moves[x.i].id].protect ? .6 : 1;
    /* 교체 읽기(2026-12 상향): 사람은 지금 포켓몬이 불리하면 받아 낼 포켓몬으로 바꿈. 그래서 교체 응수를 둘까지 보고 무게를 둠
       - 상성 1등(pick), 그리고 '우리 쪽이 지금 가장 세게 칠 기술'을 무효·반감으로 받는 포켓몬
       - 무게: 지금 포켓몬이 불리할수록, 교체할 포켓몬이 유리할수록 큼(0.3~2.5). 이 무게로 평균을 내므로, 교체가 뻔할 땐 교체해 들어올 포켓몬에게도 듣는 수를 고름 */
    const bench = b.bench(q);
    if (bench.length) {
      const now = this.matchup(b, q, b.slot(q).active), sw = new Set([this.pick(b,q)]);
      if (foeTop) { const [fp, fmv] = foeTop; let lo = 1e9, who = null; for (const i of bench) { const sl = b.slot(q), old = sl.active; sl.active = i; const d = b.damage(fp, q, fmv, .92, false).dmg/Math.max(1,sl.party[i].hp); sl.active = old; if (d<lo) { lo = d; who = i; } } if (who!==null && lo<.25) sw.add(who); }
      for (const idx of sw) { const gain = this.matchup(b, q, idx) - now; r.push({p:q, type:'switch', idx, w: Math.max(.3, Math.min(2.5, .5 + 1.2*gain))}); }
    }
    return r;
  },
  search(b, p, opts, S, ally) {
    const m = b.mon(p), foes = b.foes(p), dbl = b.double;
    const cand = opts.slice(0, dbl ? 6 : 8).map(o => ({...o}));
    if (b.bench(p).length) b.bench(p).sort((x,y) => this.matchup(b,p,y)-this.matchup(b,p,x)).slice(0, dbl ? 2 : 3).forEach(idx => cand.push({p, type:'switch', idx, v:0}));
    /* 같은 편: 이미 정한 행동이 있으면 그대로, 없으면 그 자리의 성격 점수 1등 */
    const mates = b.positions().filter(x => x.s===p.s && x.k!==p.k && b.alive(x)).map(x => ally && ally.p.k===x.k ? ally : this.quick(b, x));
    /* 상대 응수 조합(2대2는 자리마다 2개씩 → 최대 9가지) */
    let combos = [[]];
    const top = cand.find(o => o.type==='move' && o.i>=0 && MOVES[m.moves[o.i].id].cat!=='x'), foeTop = top ? [p, MOVES[m.moves[top.i].id]] : null;
    for (const q of foes) { const r = this.replies(b, q, dbl ? 2 : 3, foeTop); combos = combos.flatMap(c => r.map(x => [...c, x])); }
    const wts = combos.map(c => c.reduce((n,x) => n*(x.w||1), 1)), wsum = wts.reduce((n,x) => n+x, 0);
    combos = combos.map(c => c.map(({w, ...x}) => x));
    const base = this.value(b, p.s, S);
    let best = null, bv = -1e9;
    for (const a of cand) {
      const mv = a.type==='move' && a.i>=0 ? MOVES[m.moves[a.i].id] : null, acc = mv && mv.acc && !(mv.rainSure && b.rain) ? Math.min(100, b.acc(m, mv))/100 : 1;
      const vals = combos.map(rs => {
        const c = this.play(b, [a, ...mates, ...rs]); if (!c) return base-5;
        let v = this.value(c, p.s, S);
        if (acc<1) { const z = this.play(b, [{p, type:'pass'}, ...mates, ...rs]); v = acc*v + (1-acc)*(z ? this.value(z, p.s, S) : base-5); }
        return v; });
      const worst = Math.min(...vals), mean = vals.reduce((n,x,k) => n+x*wts[k],0)/wsum;   // 응수마다 무게를 둔 평균(교체가 뻔하면 교체 쪽이 무거움)
      /* 성격별 손잡이: 위험(risk)을 싫어할수록 최악의 경우를 무겁게 봄(신중·소심·타산적), 과감·호전적은 평균(기대값)을 봄.
         교체를 좋아하는 성격(swap)은 교체 손해를 작게 봄. 성격 점수(style)의 몫도 키워 캐릭터마다 고르는 수가 갈리게 함 */
      const K = this.knob, kw = Math.min(.8, Math.max(.3, K.worst - .2 + .15*S.risk)), tempo = a.type==='switch' ? K.swap/Math.max(.3,S.swap)*(m.inTurn && b.turnNo-m.inTurn<=1 ? 2.5 : 1) : 0;   // 교체는 그 턴 공격을 포기하는 것. 연달아 바꾸면 더 손해로 봄
      const v = -tempo + (kw*worst + (1-kw)*mean - base) + K.style*(a.v||0) + b.rng()*S.whim*.5;
      if (v>bv) { bv = v; best = a; }
    }
    const {v, ...out} = best; return out;
  },
  quick(b, p) {   // 같은 편 자리의 대략적인 행동(성격 점수 1등). 내다보기 안에서 쓰는 가벼운 판단
    const m = b.mon(p), S = this.style(b,p), o = [];
    m.moves.forEach((x,i) => { if (b.blocked(m,x)) return; const mv = MOVES[x.id], ts = b.targets(p, mv); for (const t of ts.length ? ts : [null]) o.push({p, type:'move', i, target:t, v:this.score(b,p,mv,t,S)}); });
    if (!o.length) return {p, type:'move', i:-1, target:b.foes(p)[0]}; const ok = this.sane(b, p, o); ok.sort((x,y) => y.v-x.v); const {v, ...a} = ok[0]; return a;
  },
  /* 상성 판단. 깊은 판단을 켜면 실제 피해 계산으로 봄: 내가 상대에게 줄 수 있는 최대 피해(비율) − 상대가 나에게 줄 최대 피해, 빠른 쪽에 가산.
     예전 방식(타입 상성만)은 matchupType에 남김 */
  matchup(b, p, idx) {
    if (!this.deep) return this.matchupType(b, p, idx);
    const sl = b.slot(p), old = sl.active, mm = sl.party[idx]; let v = .35*mm.hp/mm.max;
    const keep = {...mm.stages}; sl.active = idx; mm.stages = {atk:0,def:0,spa:0,spd:0,spe:0,acc:0,eva:0};
    try { for (const q of b.foes(p)) { const d = b.mon(q);
        const mine = Math.max(0, ...mm.moves.map(x => { const mv = MOVES[x.id]; return mv.cat==='x' ? 0 : Math.min(1, b.damage(p,q,mv,.92,false).dmg*(mv.aiMul||1)/d.hp); }));
        const theirs = Math.max(0, ...d.moves.map(x => { const mv = MOVES[x.id]; return mv.cat==='x' ? 0 : Math.min(1, b.damage(q,p,mv,.92,false).dmg*(mv.aiMul||1)/Math.max(1,mm.hp)); }));
        const first = b.speed(p) > b.speed(q); v += mine*(first ? 1.25 : 1) - theirs*(first ? 1 : 1.25); }
    } finally { sl.active = old; mm.stages = keep; }
    return v;
  },
  matchupType(b, p, idx) {
    const m = b.slot(p).party[idx];
    return b.foes(p).reduce((v,q) => { const d = b.mon(q);
      return v + Math.max(0,...m.moves.map(x => MOVES[x.id].cat==='x' ? 0 : b.effect(q, b.adapt(m, MOVES[x.id])))) - Math.max(...typesOf(d).map(t => typeEff(t, m.types))); }, m.hp/m.max);
  },
  /* 선봉 고르기: 상대 편 엔트리 6마리를 다 보고(팀 미리보기처럼) 고름. 성격에 따라 보는 게 다름
     공격(hit): 내 기술이 상대들에게 잘 듣나 / 위험(risk): 상대 자속 기술에 약한가 / 2대2 지원(ally·status): 속이다·순풍·분노가루·바크아웃·위협
     교체(swap): 유턴 같은 교체 기술 / 강화(boost): 능력 올리기 기술 / 변덕(whim): 무작위. 엔트리 첫 번째에는 작은 가산점(짠 사람의 의도) */
  lead(b, p) {
    const S = this.style(b,p), sl = b.slot(p), foes = b.sides[1-p.s].flatMap(x => x.party), avgSpe = foes.reduce((n,f) => n+f.stats.spe,0)/foes.length;
    let best = 0, bv = -1e9;
    sl.party.forEach((m,i) => {
      const mv = m.moves.map(x => MOVES[x.id]), atk = mv.filter(x => x.cat!=='x');
      const off = foes.reduce((n,f) => n+Math.max(0,...atk.map(x => typeEff(x.type,f.types)*(m.types.includes(x.type)?1.5:1))),0)/foes.length;
      const def = foes.reduce((n,f) => n+Math.max(...f.types.map(t => typeEff(t,m.types))),0)/foes.length;
      let v = off*.6*S.hit - def*.35*(.5+S.risk*.5) + (m.stats.spe>avgSpe ? .2*S.hit : 0);
      if (b.double && (mv.some(x => x.first || x.wind || x.follow || (x.spread && x.sec && x.sec.drop)) || m.ability==='intimidate')) v += .45*(S.ally+S.status)/2;
      if (mv.some(x => x.pivot)) v += .12*S.swap;
      if (mv.some(x => x.boost && x.self)) v += .12*(S.boost-.8);
      if (i===0) v += .35;
      v += b.rng()*S.whim*4;
      if (v>bv) { bv = v; best = i; }
    });
    return best;
  },
  pick(b, p) { return b.bench(p).sort((x,y) => this.matchup(b,p,y)-this.matchup(b,p,x))[0]; },
  /* 한 편에서 AI가 맡은 자리의 행동을 모두 정함 */
  team(b, s, done = []) { const acts = [...done]; for (const p of b.positions()) if (p.s===s && b.alive(p) && !acts.some(a => a.p.k===p.k)) acts.push(this.act(b, p, acts[0])); return acts; },
};
