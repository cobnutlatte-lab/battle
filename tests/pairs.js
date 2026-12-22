// 2대2 짝 승률: 정한 짝을 다른 캐릭터 짝들과 붙여 봄(편은 번갈아). 실행: node tests/pairs.js
const fs=require('fs');const src=fs.readFileSync('data.js','utf8')+fs.readFileSync('engine.js','utf8');
new Function(src+`
eval(process.env.PATCH||"");let seed=+(process.env.SEED||3);const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const play=s=>{const b=new Battle(s,R);b.start();let n=0;while(b.winner===null&&++n<400){b.turn([...AI.team(b,0),...AI.team(b,1)]);while(b.pending)b.resume(AI.pick(b,b.pending));while(b.needReplace().length)b.replace(b.needReplace().map(p=>({p,idx:AI.pick(b,p)})))}return b.winner};
const PAIRS=process.env.PAIRS?process.env.PAIRS.split(',').map(x=>x.split('+')):[['isak','dalma'],['isak','gitak'],['dalma','gitak'],['shin','azuma'],['sunset','morning']];
const others=TRAINERS.map(t=>t.id).filter(id=>!['isak','dalma','gitak'].includes(id));
for(const pr of PAIRS){let w=0,N=0;for(let g=0;g<1200;g++){const o=others.filter(x=>!pr.includes(x)).sort(()=>R()-.5).slice(0,2);const side=g%2;const s=side?[o,pr]:[pr,o];const r=play(s);if(r===side)w++;N++}
 console.log(pr.join('+').padEnd(16),'승률',(100*w/N).toFixed(0)+'%')}
`)();
