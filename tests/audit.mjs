import fs from 'fs'; import vm from 'vm';
const R=(process.env.PR_REF||'/home/claude/ref2/pokerogue-1.12.3.1')+'/src/data/', c={}; vm.createContext(c); vm.runInContext(fs.readFileSync('data.js','utf8')+';Object.assign(this,{SPECIES,MOVES,TRAINERS,CHART,ABILITIES,ITEMS,NATURES})',c);
const up=s=>s.replace(/([A-Z])/g,'_$1').toUpperCase();
let g=''; for(let i=1;i<=9;i++) g+=fs.readFileSync(R+`balance/species/generation-0${i}.ts`,'utf8');
let bad=0,n=0; const num=(b,k)=>+(b.match(new RegExp(k+': (\\d+)'))||[])[1];
const ty=b=>[b.slice(0,b.indexOf('baseTotal'))].flatMap(b=>[b.match(/type1: PokemonType\.(\w+)/),b.match(/type2: PokemonType\.(\w+)/)]).filter(Boolean).map(x=>x[1].toLowerCase()).filter(x=>x!=='none');
const block=k=>{const i=g.search(new RegExp(`SpeciesData\\[SpeciesId\\.${k}\\] = \\{`));if(i<0)return null;const j=g.indexOf('SpeciesData[SpeciesId.',i+25);return g.slice(i,j<0?undefined:j);};
for(const [k,s] of Object.entries(c.SPECIES)){const b=block(s.ref||up(k)); if(!b){console.log('없음',k);continue;} n++;
 const st=['baseHp','baseAtk','baseDef','baseSpatk','baseSpdef','baseSpd'].map(x=>num(b,x)),t=ty(b),ev=/evolutions: \[\s*new/.test(b);
 const p=[]; const fst=s.form?[...b.matchAll(/formKey: "(\w*)"[\s\S]*?type1: PokemonType\.(\w+),\s*type2: (?:PokemonType\.(\w+)|null)[\s\S]*?baseHp: (\d+),\s*baseAtk: (\d+),\s*baseDef: (\d+),\s*baseSpatk: (\d+),\s*baseSpdef: (\d+),\s*baseSpd: (\d+)/g)].find(m=>m[1]===s.form):null; if(fst){ st.splice(0,6,...fst.slice(4,10).map(Number)); t.splice(0,t.length,...[fst[2],fst[3]].filter(Boolean).map(x=>x.toLowerCase())); } if(st.join()!==s.base.join())p.push('종족값 '+s.base+' ↔ '+st); if(t.join()!==s.types.join())p.push('타입 '+s.types+' ↔ '+t); if(ev!==!!s.nfe)p.push('진화 전 '+!!s.nfe+' ↔ '+ev); const total=num(b,'baseTotal'); if(!s.form&&total!==s.base.reduce((a,b)=>a+b))p.push('총합 '+total);
 if(s.alt){const all=[...b.matchAll(/baseHp: (\d+),\s*baseAtk: (\d+),\s*baseDef: (\d+),\s*baseSpatk: (\d+),\s*baseSpdef: (\d+),\s*baseSpd: (\d+)/g)].map(m=>m.slice(1,7).join());if(!all.includes(s.alt.base.join()))p.push('다른 모습 '+s.alt.base+' ↔ '+all.join(' | '));}
 if(p.length){bad++;console.log(s.name,p.join(' / '));}
 for(const tr of c.TRAINERS)for(const m of [...tr.party,...(tr.party2||[]),...Object.values(tr.partyWith||{}).flat()])if(m.sp===k){const ab=[...b.matchAll(/ability(?:1|2|Hidden): AbilityId\.(\w+)/g)].map(x=>x[1]);if(!ab.includes(up(m.ability)))console.log('  특성이 원작과 다름:',tr.name,s.name,c.ABILITIES[m.ability][0],'↔',[...new Set(ab)].filter(x=>x!=='NONE')+'');}
}
console.log('포켓몬',n,'종 확인, 다른 곳',bad);
const used=[...new Set(c.TRAINERS.flatMap(t=>[...t.party,...(t.party2||[]),...Object.values(t.partyWith||{}).flat()].flatMap(p=>p.moves)))],mv=fs.readFileSync(R+'moves/move.ts','utf8'); let mb=0;
for(const k of used){const m=c.MOVES[k];const i=mv.search(new RegExp(`new \\w*Move\\(\\s*MoveId\\.${up(k)},`));if(i<0){console.log('기술 없음',k);continue;} const j=mv.indexOf('\n    new ',i+8);const d=mv.slice(i,j).replace(/\s+/g,' ');
 const cls=d.match(/new (\w+)\(/)[1],a=d.slice(d.indexOf('(')+1,d.indexOf(')')).split(',').map(x=>x.trim()); let o; const cat={PHYSICAL:'p',SPECIAL:'s'};
 if(cls==='AttackMove')o={type:a[1].split('.')[1].toLowerCase(),cat:cat[a[2].split('.')[1]],pow:+a[3],acc:+a[4],pp:+a[5],ch:+a[6],pri:+a[7]};
 else o={type:a[1].split('.')[1].toLowerCase(),cat:'x',pow:0,acc:+a[2],pp:+a[3],ch:+a[4],pri:+a[5]};
 const me={type:m.type,cat:m.cat,pow:m.pow,acc:m.acc||-1,pp:m.pp,pri:m.pri},p=[];for(const q in me)if(me[q]!==o[q])p.push(`${q} ${me[q]} ↔ ${o[q]}`); const ch=m.sec?m.sec.ch:-1; if(ch!==o.ch)p.push(`확률 ${ch} ↔ ${o.ch}`);
 const con=m.cat==='p'?!/makesContact\(false\)/.test(d):false; if(m.cat==='p'&&con!==m.contact)p.push('접촉 '+m.contact+' ↔ '+con); if(/soundBased/.test(d)!==!!m.sound)p.push('소리');
 const SN={ATK:'atk',DEF:'def',SPATK:'spa',SPDEF:'spd',SPD:'spe'},chg={foe:{},me:{}}; for(const x of d.matchAll(/StatStageChangeAttr, \[([^\]]+)\], (-?\d+)(, true)?/g)) for(const t of x[1].matchAll(/Stat\.(\w+)/g)) chg[x[3]?'me':'foe'][SN[t[1]]]=+x[2];
 if(/PartingShotAttr/.test(d)) Object.assign(chg.foe,{atk:-1,spa:-1});   // 막말내뱉기: 원작은 전용 속성 하나로 공격·특수공격 -1
 const J=o=>JSON.stringify(Object.entries(o||{}).sort()); if(J(chg.foe)!==J({...(m.sec||{}).drop,...m.drop}))p.push('상대 능력 '+J(m.sec&&m.sec.drop)+' ↔ '+J(chg.foe)); if(J(chg.me)!==J({...m.boost,...m.after}))p.push('자기 능력 ↔ '+J(chg.me));
 const SE={POISON:'psn',TOXIC:'tox',BURN:'brn',PARALYSIS:'par',FREEZE:'frz',SLEEP:'slp'},se=(d.match(/\.attr\(StatusEffectAttr, StatusEffect\.(\w+)/)||[])[1]; if((SE[se]||'')!==((m.sec&&m.sec.status)||m.status||''))p.push('상태이상 '+(m.status||m.sec&&m.sec.status)+' ↔ '+se);
 for(const [n,re,v] of [['풀죽음',/FlinchAttr/,!!((m.sec&&m.sec.flinch)||(m.sec2&&m.sec2.flinch))],['혼란',/ConfuseAttr/,m.sec&&m.sec.conf],['흡수',/HitHealAttr/,m.drain],['반동',/RecoilAttr/,m.recoil],['급소율',/HighCritAttr/,m.highCrit],['교체',/ForceSwitchOutAttr, true|PartingShotAttr/,m.pivot],['스스로 해동',/HealStatusEffectAttr, true, StatusEffect.FREEZE/,m.thaws],['상대 전체',/ALL_NEAR_ENEMIES/,m.spread==='foes'],['같은 편 포함',/ALL_NEAR_OTHERS/,m.spread==='all'],['날씨 회복',/sunnyHeal/,m.sun],['회복',/HealAttr, 0.5|sunnyHeal/,m.heal]]) if(re.test(d)!==!!v)p.push(n+' '+!!v+' ↔ '+re.test(d));
 if(p.length){mb++;console.log(m.name,p.join(' / '));} if(process.argv[2]) console.log('   ',m.name,d.slice(d.indexOf(')')+1,420).replace(/\/\/.*?(?=\.)/g,''),JSON.stringify({...m,name:0,desc:0}).slice(0,0));
}
console.log('기술',used.length,'개 확인, 숫자가 다른 곳',mb);
// 상성표: 참고 파일의 함수를 그대로 돌려 18×18칸 비교
let src=fs.readFileSync(R+'type.ts','utf8'); src=src.slice(src.indexOf('function getTypeChartMultiplier')); const T=Object.keys(c.CHART); const P={UNKNOWN:-1}; T.forEach(t=>P[t.toUpperCase()]=t);
let end=src.indexOf('\n}\n'); const fn=new Function('PokemonType',src.slice(0,end+3).replace(/: PokemonType/g,'').replace(/\): SingleTypeDamageMultiplier/,')')+';return getTypeChartMultiplier')(new Proxy(P,{get:(o,k)=>k in o?o[k]:'?'+String(k)}));
let tb=0; for(const a of T)for(const d of T){const [x,y,z]=c.CHART[a],m=x.includes(d)?2:y.includes(d)?.5:z.includes(d)?0:1; if(fn(a,d)!==m){tb++;console.log('상성',a,d,m,'↔',fn(a,d));}} console.log('상성',T.length*T.length,'칸 확인, 다른 곳',tb);
