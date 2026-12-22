// 무작위 조작 전투: 사람 자리를 AI 대신 무작위로 고름(기술·대상·교체·발버둥 포함). 사건 값과 상태가 늘 올바른지 봄. 실행: node tests/fuzz.js [판수]
const fs=require('fs');new Function('N',fs.readFileSync('data.js','utf8')+fs.readFileSync('engine.js','utf8')+`
let seed=+(process.env.SEED||11);const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const ri=n=>Math.floor(R()*n);
const ids=TRAINERS.filter(t=>!t.secret).map(t=>t.id),all=TRAINERS.map(t=>t.id);let err=[],games=0,turns=0;
const chk=(ev,ctx)=>{for(const e of ev){const j=JSON.stringify(e);if(/undefined|NaN|null,"text"/.test(j))err.push(ctx+' 이상한 사건 '+j);if('hp' in e&&(e.hp<0||!Number.isInteger(e.hp)))err.push(ctx+' hp '+j);if(e.t==='msg'&&(!e.text||/undefined|NaN|\\$\\{/.test(e.text)))err.push(ctx+' 문장 '+e.text)}};
const randAct=(b,p)=>{const m=b.mon(p);if(R()<.12&&b.bench(p).length){const bb=b.bench(p);return {p,type:'switch',idx:bb[ri(bb.length)]}}
 const us=m.moves.map((x,i)=>i).filter(i=>!b.blocked(m,m.moves[i]));if(!us.length)return {p,type:'move',i:-1,target:b.foes(p)[0]};const i=us[ri(us.length)];const mv=MOVES[m.moves[i].id];const ts=b.targets(p,mv);return {p,type:'move',i,target:ts.length?ts[ri(ts.length)]:null}};
for(let g=0;g<N;g++){const dbl=g%2===1;let s;
 if(!dbl){const a=ids[ri(ids.length)];let o;do o=ids[ri(ids.length)];while(o===a);s=[[a],[o]]}
 else{const pool=[...all].sort(()=>R()-.5);s=[[pool[0],pool[1]],[pool[2],pool[3]]]}
 const ctx=s.map(x=>x.join('+')).join(' vs ');let b;
 try{b=new Battle(s,R);chk(b.start(),ctx);let n=0;
  while(b.winner===null){if(++n>500){err.push(ctx+' 무한 전투');break}
   const acts=[];for(const p of b.positions())if(p.s===0&&b.alive(p)&&b.human(p))acts.push(randAct(b,p));
   const ai=[...AI.team(b,0,acts),...AI.team(b,1)];chk(b.turn(ai),ctx);turns++;let z=0;
   while(b.pending){if(++z>20){err.push(ctx+' pending 반복');break}const p=b.pending;const bb=b.bench(p);chk(b.resume(b.human(p)?bb[ri(bb.length)]:AI.pick(b,p)),ctx)}
   while(b.needReplace().length)chk(b.replace(b.needReplace().map(p=>({p,idx:b.human(p)?b.bench(p)[ri(b.bench(p).length)]:AI.pick(b,p)}))),ctx);
   for(const p of b.positions()){const m=b.mon(p);if(m.hp<0||m.hp>m.max)err.push(ctx+' hp 범위 '+m.name);for(const k in m.stages)if(Math.abs(m.stages[k])>6)err.push(ctx+' 능력 단계 '+m.name+k);m.moves.forEach(x=>{if(x.pp<0)err.push(ctx+' pp '+m.name)});if(m.item&&!ITEMS[m.item])err.push(ctx+' 도구 '+m.item)}}
 }catch(e){err.push(ctx+' 예외 '+(e.stack||e).toString().split('\\n').slice(0,3).join(' | '))}
 games++;if(err.length>30)break}
const u=[...new Set(err)];console.log('판',games,'턴',turns,'문제',u.length);u.slice(0,30).forEach(x=>console.log(' ✗',x));
`)(+(process.argv[2]||3000));
