// 기술 판정 대조(audit.mjs 보충): 숫자 말고 '어떻게 작동하나'를 포켓로그 move.ts와 비교함
// 범위(상대 모두/주변 모두), 베기·가루·바람·춤, 반동·흡수 비율, 급소율, 연속기, 교체, 쓴 뒤 능력 하락,
// 상태이상·풀죽음·능력 하락 추가효과, 자기 강화, 회복, 방어, 상대 공격력 사용(속임수)까지 봄
// 실행: node tests/audit2.mjs  (다른 곳만 출력함)
// 우리 자료의 wind는 '순풍', dance는 '옛노래 폼 체인지' 표시라서 원작의 바람·춤 기술 분류와 뜻이 달라 대조하지 않음
import fs from 'fs'; import vm from 'vm';
const R = (process.env.PR_REF||'/home/claude/ref2/pokerogue-1.12.3.1')+'/src/data/', c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync('data.js','utf8')+';Object.assign(this,{MOVES,TRAINERS})', c);
const up = s => s.replace(/([A-Z])/g,'_$1').toUpperCase(), mv = fs.readFileSync(R+'moves/move.ts','utf8');
const ST = {ATK:'atk',DEF:'def',SPATK:'spa',SPDEF:'spd',SPD:'spe',ACC:'acc',EVA:'eva'}, SE = {BURN:'brn',PARALYSIS:'par',POISON:'psn',TOXIC:'tox',SLEEP:'slp',FREEZE:'frz'};
const used = [...new Set(c.TRAINERS.flatMap(t => [...t.party,...(t.party2||[]),...Object.values(t.partyWith||{}).flat()].flatMap(p => p.moves)))].sort(); let bad = 0;
const fmt = o => JSON.stringify(o||{}).replace(/"/g,'');
for (const k of used) {
  const m = c.MOVES[k], i = mv.search(new RegExp(`new \\w*Move\\(\\s*MoveId\\.${up(k)},`)); if (i<0) { console.log('기술 없음', k); continue; }
  let d = mv.slice(i, mv.indexOf('\n    new ', i+8)).replace(/\s+/g,' '), p = [], has = re => re.test(d), atk = m.cat!=='x';
  // 범위
  const sp = has(/MoveTarget\.ALL_NEAR_ENEMIES/) ? 'foes' : has(/MoveTarget\.ALL_NEAR_OTHERS/) ? 'all' : undefined;
  if (has(/CutHpStatStageBoostAttr/)) d += ' StatStageChangeAttr, [Stat.ATK], 6, true';   // 배북은 원작에서 'HP를 깎아 최대로' 전용 속성이라 우리 표시(자기 공격 +6)로 풀어서 비교
  if (has(/PartingShotAttr/)) d += ' StatStageChangeAttr, [Stat.ATK, Stat.SPATK], -1 ForceSwitchOutAttr, true';   // 막말내뱉기는 원작에서 전용 속성 하나로 묶여 있어 풀어서 비교
  if (atk && sp !== m.spread) p.push(`범위 ${m.spread} ↔ ${sp}`);
  // 성질
  for (const [f,re] of [['slice',/slicingMove/],['powder',/powderMove/],['highCrit',/HighCritAttr/],['pivot',/ForceSwitchOutAttr, true/],['protect',/ProtectAttr/],['useTargetAtk',/TargetAtkUserAtkAttr/]])
    if (!!m[f] !== has(re)) p.push(`${f} ${!!m[f]} ↔ ${has(re)}`);
  // 연속기
  if (has(/MultiHitAttr/) !== !!(m.hits||m.axel)) p.push('연속기');
  // 반동·흡수
  const rc = d.match(/RecoilAttr(?:, (?:true|false))?(?:, ([\d.]+))?\)/); if (!!rc !== !!m.recoil) p.push(`반동 ${m.recoil} ↔ ${rc&&(rc[1]||.25)}`); else if (rc && Math.abs((+rc[1]||.25)-m.recoil)>.01) p.push(`반동 ${m.recoil} ↔ ${rc[1]}`);
  const dr = d.match(/HitHealAttr(?:, ([\d.]+))?\)/); if (!!dr !== !!m.drain) p.push(`흡수 ${m.drain} ↔ ${dr&&(dr[1]||.5)}`); else if (dr && Math.abs((+dr[1]||.5)-m.drain)>.01) p.push(`흡수 ${m.drain} ↔ ${dr[1]}`);
  // 능력 변화: 자기(true) / 상대
  const self = {}, foe = {};
  for (const x of d.matchAll(/StatStageChangeAttr, \[([^\]]+)\], (-?\d+)(, true)?/g)) for (const s of x[1].split(',')) (x[3]?self:foe)[ST[s.trim().split('.')[1]]] = +x[2];
  const mySelf = atk ? (m.after||m.sec?.self) : (m.self ? m.boost : undefined), myFoe = atk ? (m.sec?.drop||m.sec2?.drop) : (!m.self ? (m.boost||m.drop) : undefined);
  if (fmt(self)!==fmt(mySelf) && Object.keys(self).length+Object.keys(mySelf||{}).length) p.push(`자기 능력 ${fmt(mySelf)} ↔ ${fmt(self)}`);
  if (fmt(foe)!==fmt(myFoe) && Object.keys(foe).length+Object.keys(myFoe||{}).length) p.push(`상대 능력 ${fmt(myFoe)} ↔ ${fmt(foe)}`);
  // 상태이상·풀죽음·혼란
  const se = (d.match(/StatusEffectAttr, StatusEffect\.(\w+)/)||[])[1], mine = atk ? (m.sec?.status||m.sec2?.status) : m.status;
  if ((se&&SE[se]) !== mine) p.push(`상태이상 ${mine} ↔ ${se&&SE[se]}`);
  if (has(/FlinchAttr/) !== !!(m.sec?.flinch||m.sec2?.flinch)) p.push('풀죽음');
  if (has(/ConfuseAttr/) !== !!(m.sec?.conf||m.conf)) p.push('혼란');
  // 회복
  if (!atk && has(/HealAttr|PlantHealAttr|SandHealAttr/) !== !!(m.heal||m.allyHeal||m.rest)) p.push(`회복 ${m.heal} ↔ ${has(/HealAttr/)}`);
  if (p.length) { bad++; console.log(m.name.padEnd(8), k.padEnd(14), p.join(' / ')); }
}
console.log(`기술 ${used.length}개 판정 대조, 다른 곳 ${bad}개`);
