// 자료·파일 점검: 엔트리에 쓰인 포켓몬 그림(앞·뒤)·스티커·울음소리, 기술·특성·도구·성격 정의와 설명이 다 있는지. 실행: node tests/assets.js
const fs=require('fs');new Function('fs',fs.readFileSync('data.js','utf8')+`
const bad=[];const has=f=>fs.existsSync(f);
const FORM_DEX={681:10026,774:10136,746:10127,648:10018};
for(const t of TRAINERS){const sets=[t.party,t.party2,...Object.values(t.partyWith||{})].filter(Boolean);
 for(const P of sets)for(const m of P){const s=SPECIES[m.sp];if(!s){bad.push(t.id+' 종 없음 '+m.sp);continue}
  const ks=[s.dex+(m.g==='f'?'f':'')+(m.shiny?'s':'')];if(FORM_DEX[s.dex])ks.push(FORM_DEX[s.dex]+(m.g==='f'?'f':'')+(m.shiny?'s':''));if(s.dex===778)ks.push('10143'+(m.shiny?'s':''));
  for(const k of ks){for(const d of ['front','back'])if(!has('assets/sprites/'+d+'/'+k+'.png'))bad.push(t.id+' 그림 없음 '+d+'/'+k);}
  if(!has('assets/stickers/'+ks[0]+'.png')&&!has('assets/stickers/'+s.dex+'.png'))bad.push(t.id+' 스티커 없음 '+ks[0]);
  if(!has('assets/cries/'+s.dex+'.mp3'))bad.push(t.id+' 울음소리 없음 '+s.dex);
  if(!ABILITIES[m.ability])bad.push(t.id+' 특성 없음 '+m.ability);if(m.item&&!ITEMS[m.item])bad.push(t.id+' 도구 없음 '+m.item);if(!NATURES[m.nature])bad.push(t.id+' 성격 없음 '+m.nature);
  if((s.fewMoves?m.moves.length<1||m.moves.length>4:m.moves.length!==4)||new Set(m.moves).size!==m.moves.length)bad.push(t.id+' 기술 수·중복 '+s.name);
  for(const x of m.moves){const mv=MOVES[x];if(!mv)bad.push(t.id+' 기술 없음 '+x);else if(!mv.desc)bad.push('설명 없음 '+x)}}}
for(const [k,v] of Object.entries(ABILITIES))if(!v[1])bad.push('특성 설명 없음 '+k);
for(const [k,v] of Object.entries(ITEMS))if(!v[1])bad.push('도구 설명 없음 '+k);
console.log(bad.length?bad.join('\\n'):'빠진 것 없음');
`)(fs);
