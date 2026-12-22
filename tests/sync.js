// 화면이 받는 사건만 따라가도 실제 HP·상태와 같은지 확인함(화면 표시가 틀리지 않는지)
const fs=require('fs');const u=fs.readFileSync('ui.js','utf8');const i=u.indexOf("let slots = [], lastFoes"),j=u.indexOf('/* 대사 고르기');
new Function('OUT',fs.readFileSync('data.js','utf8')+fs.readFileSync('engine.js','utf8')+u.slice(i,j)+String.raw`
const rs=Battle.prototype.sendOut;Battle.prototype.sendOut=function(p,idx){const m=this.slot(p).party[idx];rs.call(this,p,idx);Object.assign(this.ev[this.ev.length-1],{hp0:m.hp,st0:m.status})};
let bad={},n=0;const ids=TRAINERS.map(t=>t.id);
for(let g=0;g<3000;g++){const o=[...ids].sort(()=>Math.random()-.5),s=g%2?[[o[0],o[1]],[o[2],o[3]]]:[[o[0]],[o[1]]],b=new Battle(s),V={};
 const eat=ev=>{for(const e of ev){const k=e.p&&e.p.s+''+e.p.k;if(e.t==='send')V[k]={hp:e.hp0,st:e.st0,name:e.look.name};else if(e.t==='hit'||e.t==='hp')V[k].hp=e.hp;else if(e.t==='status')V[k].st=e.status;else if(e.t==='look')V[k].name=e.look.name;else if(e.t==='faint')V[k].st=null}};
 const chk=w=>{for(const p of b.positions()){const m=b.mon(p),v=V[p.s+''+p.k];n++;if(v.hp!==m.hp)bad['HP '+w]=(bad['HP '+w]||0)+1;if(m.hp>0&&(v.st||null)!==(m.status||null)){const q='상태 '+m.id+' '+v.st+'≠'+m.status;bad[q]=(bad[q]||0)+1}if(v.name!==b.shown(p).name)bad['이름 '+m.id]=1}};
 eat(b.start());chk('시작');let t=0;while(b.winner===null&&++t<200){eat(b.turn([...AI.team(b,0),...AI.team(b,1)]));while(b.pending)eat(b.resume(AI.pick(b,b.pending)));chk('턴');while(b.needReplace().length)eat(b.replace(b.needReplace().map(p=>({p,idx:AI.pick(b,p)}))))}}
OUT('화면 표시 대조',n,'번, 다른 곳',JSON.stringify(bad));
// 상대 고르기
const G=id=>TRAINERS.find(t=>t.id===id).group,c={};let rep=0,last='';
for(let i=0;i<20000;i++){const o=[...ids].sort(()=>Math.random()-.5),s=[o[0],o[1],null,null],left=ids.filter(x=>!s.includes(x));foePick(left,s,2);const can=left.some((a,i)=>left.some((b,j)=>j>i&&G(a)===G(b)));const same=G(s[2])===G(s[3]);if(new Set(s).size<4||s.includes(null)||s.includes(undefined))c.err=1;c[can?(same?'같은 소속':'놓침'):'짝이 없어 섞음']=(c[can?(same?'같은 소속':'놓침'):'짝이 없어 섞음']||0)+1}
OUT('2대2 상대',JSON.stringify(c));
const s=['kim','idan','ivy',null];foePick(ids.filter(x=>!s.includes(x)),s,2);OUT('상대 1을 이비로 골랐을 때 짝:',s[3]);
`)((...a)=>console.log(...a));
