// 캐릭터별 선봉 비율: 각 캐릭터를 AI로 두고 다른 캐릭터들과 1대1을 붙여 첫 포켓몬을 셈. 실행: node tests/leads.js
const fs=require('fs');new Function(fs.readFileSync('data.js','utf8')+fs.readFileSync('engine.js','utf8')+`
let seed=5;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const ids=TRAINERS.filter(t=>!t.secret).map(t=>t.id);
for(const ai of ids){const c={};for(const me of ids){if(me===ai)continue;for(let g=0;g<20;g++){const B=new Battle([[me],[ai]],R);B.start();const m=B.mon({s:1,k:0}).name;c[m]=(c[m]||0)+1}}
 const t=TRAINERS.find(x=>x.id===ai);console.log(t.name.padEnd(6),t.hidden[0].padEnd(5),Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(100*v/Object.values(c).reduce((a,b)=>a+b,0))+'%').join(', '))}
`)();
