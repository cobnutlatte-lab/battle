/* ===================================================================
   data.js — 게임 데이터(설정·캐릭터·엔트리·포켓몬·기술·도구·상성)
   - 캐릭터 추가, 엔트리 교체, 대사 넣기는 이 파일만 고치면 됨.
   - 수치는 PokéRogue 소스(tests/audit.mjs가 비교함)를 기준으로 맞춤. 바꾸면 audit에서 차이로 뜸.
   - 화면 문구(기술 설명 desc 등)도 여기 있음. 로직은 engine.js, 그리기는 ui.js·skin.js.
   =================================================================== */
const CONFIG = {
  medic: {heal:1/6, cure:30},   // 이삭 '약사' 특기: 2대2에서 턴마다 같은 편 회복 비율과 상태 이상 치료 확률(%)
  // 2대2 '상대 무작위'에서 히든 짝이 나올 확률(짝마다 따로). 예전엔 20%를 짝 둘이 나눠 가져 짝마다 약 10%였음
  pairRate: { base: .035, '달장난': .015 },   // 짝이 다섯이라 반쯤으로 낮춤(다 합쳐 약 15%). 달장난은 다른 짝보다 2%p 낮게
  repeatMul: .3,        // 방금 나온 히든은 다른 히든이 나올 때까지 등장 확률이 이 배수로 내려감
  // 히든 입장 확인 창에 보여 줄 히든 보스 승률(%). 일반 상대와 시뮬레이션으로 잰 값(2026-12-26, 1대1 2,200판·2대2 짝마다 300판). 엔트리를 바꾸면 다시 재서 고칠 것
  bossRate: { '비밀 내레이터 클럽':99, '아사달의 계승자들':97, '약당':95, '흉터':94, '달장난':93, 'REVEL HEART':92, '요도가와 철교':90 },
  soloRate: .15,        // 1대1 '상대 무작위'·'랜덤 매치'에서 1대1 히든 보스(solo:true)가 상대로 나올 확률      // 2대2 '상대 무작위'에서 숨은 캐릭터(secret) 둘이 상대로 나올 확률
  level: 50,
  // 포켓몬 그림 폴더. front/도감번호.png, back/도감번호.png로 찾음(폼·성별·이로치 규칙은 ui.js spriteKey). 비우면 타입 색 표식으로 대신함
  spriteDir: 'assets/sprites',
  // 캐릭터(트레이너) 뒷모습 그림 폴더. 지금은 그림을 빼기로 해서 비워 둠. 넣으면 <id>_back.png를 찾음
  trainerDir: '',
  tauntTurns: 4,         // 도발이 이어지는 행동 횟수(PokéRogue 기준)
  // 아래 상태이상 확률(%)·턴 수는 PokéRogue 수치에 맞춤. 본가와 다른 값은 옆에 본가 값을 적어 둠
  paraSkip: 12.5,        // 마비로 못 움직일 확률(본가 9세대 25)
  thaw: 25,              // 얼음이 풀릴 확률(본가 9세대 20)
  thawMax: 3,            // 늦어도 이 번째 행동에서는 풀림(본가 9세대는 제한 없음)
  sleepTurns: [1,2,2],   // 잠드는 턴 수, 이 중 하나를 무작위로 씀(본가 9세대 [1,2,3])
};

/* 엔트리 한 칸: mon(포켓몬 키, 특성 키, 성격 키, 기술 키 4개, 도구 키, {g:'m'|'f' 성별, shiny:이로치}). 도구 없으면 ''. 키는 아래 SPECIES·MOVES·ITEMS 등의 이름 */
const mon = (sp,ability,nature,moves,item='',o={}) => ({sp,ability,nature,moves,item,...o});
/* 2대2 전용 엔트리(party2)가 있으면 2대2에서는 그걸 씀. 파트너별 엔트리(partyWith[파트너 id])가 있으면 그게 먼저 */
const partyFor = (t, dbl, mate) => (dbl && mate && t.partyWith && t.partyWith[mate]) || (dbl && t.party2) || t.party;
/* 성격: [이름, 오르는 능력, 내리는 능력]. 무보정 성격은 이름만 */
const NATURES = { hardy:['노력'], timid:['겁쟁이','spe','atk'], careful:['신중','spd','spa'], impish:['장난꾸러기','def','spa'], jolly:['명랑','spe','spa'], modest:['조심','spa','atk'], adamant:['고집','atk','spa'], quiet:['냉정','spa','spe'],
  bold:['대담','def','atk'], calm:['차분','spd','atk'], relaxed:['무사태평','def','spe'], naive:['천진난만','spe','spd'], brave:['용감','atk','spe'] };

/* AI 전투 성향(engine.js의 AI 점수에 곱해짐). 숫자가 클수록 그 행동을 더 고름.
   hit 공격 · status 상태이상/방해 · heal 회복 · boost 능력 올리기 · guard 방어 · swap 교체
   risk 반동·능력 하락을 꺼리는 정도 · ally 같은 편을 휘말리게 하기 싫은 정도 · focus 파트너와 같은 상대 노리기 · whim 변덕(무작위 폭) · show 큰 기술 선호
   새 성향은 여기 한 줄 추가하고 트레이너 hidden에 이름을 넣으면 됨 */
const STYLES = {
  '균형': {hit:1,   status:1,   heal:1,   boost:1,   guard:1,   swap:1,   risk:1,   ally:1.3, focus:.1, whim:.12, show:0},
  '신중': {hit:.95, status:1.2, heal:1.4, boost:.8,  guard:1.8, swap:1.8, risk:2,   ally:2,   focus:.1, whim:.06, show:0},
  '과감': {hit:1.2, status:.6,  heal:.6,  boost:1.2, guard:.3,  swap:.3,  risk:0,   ally:.8,  focus:.1, whim:.1, show:0},
  '협력': {hit:1,   status:1.2, heal:1,   boost:.7,  guard:1,   swap:1,   risk:1,   ally:3,   focus:.4, whim:.08, show:0},
  '변칙': {hit:.9,  status:1.7, heal:1,   boost:1.2, guard:1.3, swap:1.3, risk:.5,  ally:1.2, focus:0,  whim:.4, show:0},
  '능숙':   {hit:1.05,status:1.1, heal:1.1, boost:1,   guard:1,   swap:1.4, risk:1,   ally:2,   focus:.3, whim:.02, show:0},   // 실수가 거의 없고 교체·협공을 잘함
  '승부욕': {hit:1.2, status:.7,  heal:.7,  boost:1.3, guard:.4,  swap:.4,  risk:.2,  ally:1,   focus:.2, whim:.06, show:.05}, // 물러서지 않고 끝장을 보려 함
  '타산적': {hit:1,   status:1.4, heal:1.1, boost:.9,  guard:1.2, swap:1.6, risk:2.2, ally:1.6, focus:.3, whim:.03, show:0},   // 손해 보는 기술을 싫어하고 유리한 쪽으로 갈아탐
  '호전적': {hit:1.3, status:.5,  heal:.5,  boost:1.1, guard:.3,  swap:.3,  risk:0,   ally:.9,  focus:.35,whim:.06, show:.08}, // 먼저 때리고 몰아붙임. 둘이서 한 상대를 노리는 편
  '승리지향':{hit:1.1, status:1.2, heal:1,   boost:1,   guard:1.2, swap:1.5, risk:1.6, ally:2.4, focus:.4, whim:.02, show:0},   // 이기는 수만 고름. 협공·교체·보조를 아끼지 않음
  '런앤히트':{hit:1.25,status:.8,  heal:.8,  boost:.7,  guard:.6,  swap:1.1, risk:.8,  ally:1.4, focus:.3, whim:.06, show:.02}, // 치고 빠짐. 유턴·볼트체인지 같은 교체 기술과 교체를 즐겨 씀
  '소심':{hit:.9,  status:1.2, heal:1.4, boost:.7,  guard:1.8, swap:1.8, risk:2.4, ally:2.2, focus:.2, whim:.05, show:0},   // 겁이 많아 위험하면 먼저 피함. 방어·교체·회복을 아끼지 않고 무리한 기술은 안 씀
  '심안':{hit:1.2, status:1.0, heal:.9,  boost:1.0, guard:1.0, swap:1.0, risk:1.2, ally:2.0, focus:.7, whim:0,   show:0},     // 꿰뚫어 봄. 변덕 없이 계산대로, 파트너와 같은 상대를 노려 확실히 쓰러뜨림
  '생존지향':{hit:.9,  status:1.3, heal:1.8, boost:.8,  guard:1.6, swap:1.3, risk:2.2, ally:2.6, focus:.2, whim:.03, show:0},   // 끝까지 살아남는 게 먼저. 회복·방어·같은 편 돌보기를 아끼지 않음
  '악당':   {hit:1.15,status:1.4, heal:.8,  boost:1.15,guard:.8,  swap:1.0, risk:.5,  ally:1.0, focus:.5, whim:.08, show:.12}, // 상대를 괴롭히고 약한 쪽을 끝까지 노림
  '신출귀몰':{hit:1,   status:1.3, heal:.8,  boost:1,   guard:1.2, swap:2.2, risk:.8,  ally:1.2, focus:.1, whim:.3,  show:.05}, // 나타났다 사라졌다 함. 교체가 잦고 수를 읽기 어려움
  '음침':   {hit:.9,  status:1.5, heal:1.2, boost:.8,  guard:1.3, swap:.8,  risk:.6,  ally:.9,  focus:.25, whim:.1,  show:0},    // 음침: 조용히 상태이상을 걸고 버티며 갉아먹음
  '재미':   {hit:1,   status:1.3, heal:.7,  boost:1.4, guard:.7,  swap:.9,  risk:0,   ally:1,   focus:.1, whim:.35, show:.25}, // 화려한 큰 기술과 뜻밖의 선택을 좋아함
};

/* 트레이너
   id    : 영문 고유 키. 저장·대사 to·짝 찾기에 씀. 바꾸면 기존 대사 연결이 끊김
   alias : 선택 카드의 별명. ''이면 아직 안 받은 것이라 연한 '별명' 자리 표시가 나오고, null이면 별명이 없는 캐릭터라 아무것도 안 나옴
   desc  : 선택 카드의 소개(최대 세 줄, 넘치면 …). 사용자가 준 문구만 넣음. 비우면 칸이 빔.
           띄어쓰기 단위로 자동 줄바꿈함. 원하는 자리에서 끊으려면 \n을 넣음(예: '편지 가방을 맨 트레이너.\n머리 위를 조심.')
   types : 선택 카드의 주/보조 타입 스티커를 직접 정할 때 ['dragon','flying']. 없으면 엔트리에서 자동 계산(ui.js trainerTypes)
   group : 소속. 탭·카드 색·2대2 상대 짝 찾기(같은 소속 우선)·장소에 씀
   place : 전투 장소(skin.js PLACES 키). 없으면 소속 장소
   hidden: 숨은 성향(STYLES 키). 화면에는 안 나오고 AI 행동으로만 드러남. ['신중','과감']처럼 섞으면 평균
   lines : 대사. 비워 두면 안 나옴. {vs:'등장', last:'마지막 포켓몬', win:'그 캐릭터가 이겼을 때', lose:'그 캐릭터가 졌을 때'}
           키 뒤에 2를 붙이면(win2 등) 2대2에서는 그 대사를 먼저 씀
           여러 개면 무작위: vs:['하나','둘'] / 특정 상대에게만: to:{ kim:{vs:'김평안에게 하는 말'} }
   level : 이 캐릭터만 레벨을 다르게 할 때. 없으면 CONFIG.level
   secret: true면 선택 화면에 안 나옴. 2대2에서 '상대 무작위'를 누르면 CONFIG.pairRate(짝마다) 확률로 같은 소속 둘이 상대로 깜짝 등장함
   party : 1~6마리. mon(...,{up:N})이면 그 포켓몬만 레벨 +N(진화 전 보정: 두 단계 남음 +10, 한 단계 남음 +6) */
const F = {g:'f'}, Ma = {g:'m'};
/* 히든 보스 뱃지. need에 든 트레이너가 모두 있는 판을 이기면 얻음(같은 판에서). 히든 보스가 늘면 여기에 한 줄씩 추가
   name·hint는 도감에 그대로 나옴. 만나기 전에는 이름이 ???로 가려짐 */
const BADGES = [
  { id:'revel', name:'폐허의 비늘', group:'REVEL HEART', need:['sunset','morning'], hint:'2대2에서 상대를 무작위로 고르면 가끔 나타나는 둘', col:'#ff4f9a', img:'revel.png', frames:16 },
  { id:'scar', name:'우리집', group:'흉터', need:['suhwan','yuyoung'], hint:'2대2에서 상대를 무작위로 고르면 가끔 나타나는 남매', col:'#c79a6b', img:'scar.png', frames:16 },
  { id:'ivy', name:'창고 자물쇠', group:'아사달의 계승자들', need:['ivyH'], hint:'1대1에서 상대를 무작위로 고르면 가끔 나타나는 창고지기', col:'#d8a838', img:'ivy.png', frames:32, ms:260 },
  { id:'voyager', name:'골든 레코드', group:'비밀 내레이터 클럽', need:['voyager'], hint:'1대1에서 상대를 무작위로 고르면 가끔 나타나는 누군가', col:'#b68cff', img:'voyager.png', frames:24 },
  // 아래 둘은 사용자가 준 GIF(328px, 6배 확대)를 48×48 띠로 바꾼 것. 이름은 사용자 지정(월면보행·나가세 역·죽마고우)
  { id:'dal', name:'월면보행', group:'달장난', need:['kiriti','stigma'], hint:'2대2에서 상대를 무작위로 고르면 가끔 나타나는 둘', col:'#e8603a', img:'dal.png', frames:13, ms:90 },
  { id:'bridge', name:'나가세 역', group:'요도가와 철교', need:['shinH','azumaH'], hint:'2대2에서 상대를 무작위로 고르면 가끔 나타나는 둘', col:'#ff7a3a', img:'bridge.png', frames:16, ms:80 },
  { id:'yak', name:'죽마고우', group:'약당', need:['dalmaH','isakH'], hint:'2대2에서 상대를 무작위로 고르면 가끔 나타나는 둘', col:'#d8a838', img:'yak.png', frames:8, ms:1440 },   // GIF 그대로 한 칸 1.44초
];
const TRAINERS = [
  { id:'kim', alias:'Boogie Man in the Closet', desc:'', name:'김평안', group:'이방의 묵시록', place:'ruin', hidden:['신중'], lines:{vs:'당신의 하루는 평안하십니까?', last:'기쁨 희망 소생 소생!', win:'괜찮아 나의 하루는 평안해', lose:'너의 하루는 평안해서 다행이야'}, party:[
    mon('greninja','protean','timid',['waterShuriken','darkPulse','sludgeWave','iceBeam'],'lifeOrb'),
    mon('umbreon','innerFocus','careful',['snarl','foulPlay','moonlight','protect'],'leftovers'),
    mon('hydreigon','levitate','timid',['darkPulse','dracoMeteor','flamethrower','flashCannon'],'choiceScarf'),
    mon('scraggy','intimidate','impish',['knockOff','drainPunch','taunt','rockTomb'],'rockyHelmet'),
    mon('weavile','pickpocket','jolly',['tripleAxel','iceSpinner','throatChop','poisonJab'],''),      // 나쁜손버릇은 빈손이어야 상대 도구를 훔치므로 도구 없음
    mon('rookidee','unnerve','careful',['roost','taunt','uTurn','braveBird'],'eviolite'),
  ]},
  { id:'joo', alias:'요괴 사냥꾼 협회 상급 사냥꾼', desc:'', name:'주해원', group:'아사달의 계승자들', place:'asadal', hidden:['신중'], lines:{vs:'요괴 사냥꾼 협회 한국지부 소속 주해원입니다', last:'그래도 상급 사냥꾼인데 질 순 없잖아?', win:'역시 같이 싸울 수 있어서 즐거웠지?', lose:'축하해! 내일을 향해 나아갈 시간이야'}, party:[
    mon('chandelure','flashFire','modest',['overheat','shadowBall','energyBall','willOWisp'],'expertBelt'),
    mon('talonflame','galeWings','jolly',['braveBird','flareBlitz','tailwind','uTurn'],'sharpBeak'),
    mon('houndoom','flashFire','timid',['flamethrower','darkPulse','nastyPlot','sludgeBomb'],'lifeOrb'),
    mon('ceruledge','weakArmor','adamant',['bitterBlade','shadowSneak','swordsDance','closeCombat'],'weaknessPolicy'),
    mon('aegislash','stanceChange','quiet',['kingsShield','shadowBall','flashCannon','shadowSneak'],'leftovers'),
    mon('froslass','cursedBody','timid',['icyWind','thunderWave','taunt','destinyBond'],'focusSash'),
  ]},
  { id:'dohyun', alias:'Voyager', desc:'', name:'이도현', group:'비밀 내레이터 클럽', level:52, hidden:['능숙'], lines:{}, party:[
    mon('minior','shieldsDown','jolly',['shellSmash','acrobatics','rockSlide','earthquake'],'sitrus'),
    mon('clefable','magicGuard','modest',['moonblast','flamethrower','calmMind','moonlight'],'lifeOrb'),
    mon('cosmoem','sturdy','bold',['cosmicPower','teleport'],'leftovers'),
    mon('beheeyem','synchronize','modest',['psychic','shadowBall','thunderbolt','nastyPlot'],'focusSash'),
    mon('eevee','adaptability','adamant',['doubleEdge','quickAttack','bite','charm'],'eviolite',{oneOf:[   // 판마다 진화형 중 하나가 무작위로 나옴(선택 화면에는 이브이로 표시)
      mon('vaporeon','waterAbsorb','bold',['scald','iceBeam','protect','toxic'],'rockyHelmet'),
      mon('jolteon','voltAbsorb','timid',['thunderbolt','voltSwitch','shadowBall','hyperVoice'],'choiceScarf'),
      mon('flareon','flashFire','adamant',['flareBlitz','facade','quickAttack','bite'],'choiceBand'),
      mon('espeon','synchronize','timid',['psychic','dazzlingGleam','shadowBall','calmMind'],'expertBelt'),
      mon('umbreon','synchronize','careful',['foulPlay','toxic','protect','moonlight'],'blackGlasses'),
      mon('leafeon','leafGuard','jolly',['leafBlade','swordsDance','quickAttack','knockOff'],'wideLens'),
      mon('glaceon','snowCloak','modest',['iceBeam','freezeDry','shadowBall','calmMind'],'expertBelt'),
      mon('sylveon','pixilate','modest',['hyperVoice','shadowBall','calmMind','protect'],'rockyHelmet')]}),
    mon('boltund','strongJaw','jolly',['thunderFang','psychicFangs','crunch','playRough'],'lum'),
  ]},
  /* 1대1 히든 보스 이도현(우주로 열린 극장). 예전 이도현 엔트리 그대로, 레벨 57. 선택 화면에는 안 나오고 1대1 무작위 상대로만 CONFIG.soloRate 확률로 나옴 */
  { id:'voyager', alias:'Voyager', desc:'', name:'이도현', group:'비밀 내레이터 클럽', place:'cinema', level:60, secret:true, solo:true, perk:'psychicField', hidden:['능숙'], lines:{vs:'위치에 스탠바이 완료~. 아. 자기 소개 시간이었나?', last:'맡길게.', win:'아, 아. 내레이션 종료. 수고했어, 너도.', lose:'와. 놀랐어.'}, party:[
    mon('minior','shieldsDown','jolly',['shellSmash','acrobatics','rockSlide','earthquake'],'sitrus'),
    mon('clefable','magicGuard','modest',['moonblast','flamethrower','calmMind','moonlight'],'lifeOrb'),
    mon('lunala','shadowShield','timid',['moongeistBeam','moonblast','calmMind','roost'],'leftovers'),
    mon('deoxys','pressure','naive',['psychoBoost','iceBeam','shadowBall','extremeSpeed'],'focusSash'),
    mon('eevee','adaptability','adamant',['doubleEdge','quickAttack','bite','charm'],'eviolite'),
    mon('boltund','strongJaw','jolly',['thunderFang','psychicFangs','crunch','playRough'],'lum'),
  ]},
  /* 비밀 내레이터 클럽 최완(시티라이트). 사용자가 준 후보 8마리 중 6마리(포챠나·모으령은 능력치가 낮아 뺌) */
  { id:'choiwan', alias:'시티라이트', desc:'', name:'최완', group:'비밀 내레이터 클럽', hidden:['승부욕'], lines:{vs:'...아, 자기소개 해야 돼?', last:'막상 진다고 생각하니까 존심 상하는데.'}, party:[
    mon('dusclops','pressure','relaxed',['nightShade','willOWisp','shadowSneak','protect'],'eviolite'),
    mon('hatterene','magicBounce','quiet',['psychic','dazzlingGleam','shadowBall','calmMind'],'lifeOrb'),
    mon('lunatone','levitate','modest',['psychic','powerGem','moonblast','earthPower'],'sitrus'),
    mon('darmanitan','sheerForce','jolly',['flareBlitz','rockSlide','earthquake','uTurn'],'choiceScarf'),
    mon('clodsire','waterAbsorb','careful',['earthquake','toxic','recover','protect'],'leftovers'),
    mon('marshadow','technician','jolly',['closeCombat','shadowSneak','shadowClaw','icePunch'],'focusSash'),
  ]},
  /* 흉터: 우리집(cobnutlatte-lab/_house_)의 신부 오수환·수녀 오유영. 2대2 히든 보스(둘이 짝으로만 나옴). 개나리 정원 → 그래스필드. 배경은 임시로 대나무 숲 저택 */
  { id:'suhwan', alias:'너를 파괴하며', aliasPool:['너를 파괴하며','너를 사랑하며'], desc:'', name:'오수환', group:'흉터', place:'room', level:56, secret:true, perk:'grassyField', hidden:['신중'], lines:{vs:'다 왔어요. 이제 무섭지 않죠?', last:'자매님, 조금만 기다려요.', win:'상심하지 마세요. 치료는 금방 끝납니다.', lose:'...어디서 실수한 거지?'}, party:[
    mon('chandelure','flashFire','modest',['shadowBall','flamethrower','energyBall','willOWisp'],'expertBelt'),
    mon('celebi','naturalCure','bold',['gigaDrain','psychic','recover','thunderWave'],'leftovers'),
    mon('nihilego','beastBoost','timid',['powerGem','sludgeBomb','thunderbolt','dazzlingGleam'],'focusSash'),
    mon('mimikyu','disguise','adamant',['swordsDance','playRough','shadowClaw','shadowSneak'],'lum'),
    mon('wigglytuff','competitive','modest',['dazzlingGleam','hyperVoice','flamethrower','protect'],'sitrus'),
    mon('jumpluff','leafGuard','jolly',['sleepPowder','uTurn','acrobatics','gigaDrain']),
  ]},
  { id:'yuyoung', alias:'너를 사랑하며', aliasPool:['너를 파괴하며','너를 사랑하며'], desc:'', name:'오유영', group:'흉터', place:'room', level:56, secret:true, perk:'grassyField', hidden:['타산적'], lines:{vs:'왔구나. 손 씻고 와.', last:'……오빠.', win:'여기가 집이야.', lose:'부러진 건 부러진 거야.'}, party:[
    mon('decidueye','longReach','adamant',['leafBlade','shadowClaw','braveBird','swordsDance'],'wideLens'),
    mon('ariados','sniper','adamant',['crossPoison','leechLife','suckerPunch','knockOff'],'scopeLens'),   // 실을 뽑는 저격수. 크로스포이즌·초점렌즈로 급소를 노리고 스나이퍼로 급소 피해를 키움
    mon('tsareena','queenlyMajesty','jolly',['tropKick','knockOff','uTurn','protect'],'sitrus'),
    mon('primarina','liquidVoice','modest',['hyperVoice','moonblast','iceBeam','calmMind'],'leftovers'),
    mon('noctowl','keenEye','bold',['airSlash','hypnosis','roost','nightShade'],'rockyHelmet'),
    mon('gothitelle','competitive','calm',['psychic','shadowBall','thunderbolt','calmMind'],'focusSash'),
  ]},
  { id:'idan', alias:'', desc:'', name:'이단', group:'까투리사냥', place:'plane', hidden:['승부욕'], lines:{}, party:[
    mon('drifblim','unburden','timid',['shadowBall','thunderbolt','willOWisp','destinyBond'],'sitrus',F),
    mon('emolga','static','naive',['acrobatics','voltSwitch','tailwind','thunderbolt'],'',Ma),   // 애크러뱃은 도구가 없으면 위력 2배라 일부러 빈손. 물리·특수를 섞어서 성격은 천진(스피드↑ 특수방어↓),
    mon('corviknight','pressure','impish',['braveBird','uTurn','roost','taunt'],'rockyHelmet',Ma),
    mon('zoroark','illusion','timid',['sludgeBomb','nastyPlot','uTurn','flamethrower'],'lifeOrb',Ma),
    mon('ampharos','static','modest',['thunderbolt','dragonPulse','powerGem','focusBlast'],'assaultVest',F),
    mon('mimikyu','disguise','adamant',['playRough','shadowSneak','shadowClaw','swordsDance'],'lum',Ma),
  ]},
  /* 살아있는 시체들의 밤 — 예류잔: 타산적. 하이에나 무리(그라에나)·매사냥(워글)·검은 말(만마드)·바느질(모아머)·실(아리아도스)·노란 빛과 양(전룡). 힘4 민첩2라 물리 위주. 배경은 소속 기본(undead) */
  { id:'yeryu', alias:'', desc:'', name:'예류잔', group:'살아있는 시체들의 밤', hidden:['타산적'], lines:{vs:'같이 즐거운 시간을 만들어 볼까?', win:'좋은 승부였어. 넌 어때? 다음에는 나를 꺾어 볼래?', lose:'좋은 승부였어. 더 넓은 세상으로 나아가.'}, party:[
    mon('mightyena','intimidate','adamant',['crunch','suckerPunch','playRough','protect'],'blackGlasses',Ma),
    mon('braviary','sheerForce','adamant',['braveBird','closeCombat','rockSlide','tailwind'],'lifeOrb',Ma),
    mon('mudsdale','innerFocus','adamant',['highHorsepower','rockSlide','closeCombat','protect'],'lum',Ma),
    mon('leavanny','swarm','jolly',['leafBlade','xScissor','knockOff','swordsDance'],'focusSash',Ma),
    mon('ariados','sniper','adamant',['crossPoison','suckerPunch','leechLife','knockOff'],'scopeLens',Ma),
    mon('ampharos','static','modest',['thunderbolt','dragonPulse','voltSwitch','thunderWave'],'sitrus',F),
  ]},
  /* 까투리사냥 — 백조. 성향 균형(사용자 확인).
     나몰빼미(1단계, 레벨 +10)·치라미(1단계, +6)는 진화 전이라 레벨을 올림. 치라미는 테크니션으로 스위프뺨치기·트리플악셀을 키움 */
  { id:'baekjo', alias:'', desc:'', name:'백조', group:'까투리사냥', place:'plane', hidden:['균형'], lines:{}, party:[
    mon('hydreigon','levitate','modest',['darkPulse','dragonPulse','flamethrower','nastyPlot'],'lifeOrb',Ma),
    mon('zoroark','illusion','timid',['darkPulse','sludgeBomb','focusBlast','uTurn'],'focusSash',Ma),
    mon('rowlet','longReach','adamant',['leafBlade','braveBird','roost','shadowSneak'],'sharpBeak',{g:'m',up:10}),
    mon('minccino','technician','jolly',['tailSlap','tripleAxel','knockOff','uTurn'],'eviolite',{g:'m',up:6}),
    mon('haxorus','unnerve','jolly',['dragonDance','dragonClaw','earthquake','poisonJab'],'lum',Ma),
    mon('gardevoir','synchronize','modest',['moonblast','psychic','mysticalFire','protect'],'sitrus',F),
  ]},

  { id:'ivy', alias:'창고지기', desc:'', name:'이비', group:'아사달의 계승자들', hidden:['타산적'], lines:{vs:'요괴 사냥ㄲ……. 하아.', last:'그래 그래.', win:'점수 미달입니다.', lose:'축하해. 뱃지는 없지만.'}, party:[
    mon('klefki','prankster','calm',['reflect','lightScreen','thunderWave','foulPlay'],'lightClay',Ma),
    mon('banette','cursedBody','adamant',['shadowClaw','shadowSneak','knockOff','willOWisp'],'choiceBand',Ma),
    mon('bronzong','levitate','relaxed',['flashCannon','psychic','earthquake','reflect'],'rockyHelmet'),
    mon('chandelure','flashFire','timid',['flamethrower','shadowBall','energyBall','psychic'],'choiceScarf',F),
    mon('gholdengo','goodAsGold','modest',['makeItRain','shadowBall','nastyPlot','recover'],'leftovers'),
    mon('gardevoir','synchronize','modest',['moonblast','psychic','thunderbolt','shadowBall'],'sitrus',F),
  ]},
  /* 1대1 히든 보스 이비(예전 이비 배경인 대나무숲 저택). 선택 화면에 안 나오고 1대1 무작위 상대로만 CONFIG.soloRate 확률로 나옴(히든 이도현과 나눠 가짐).
     창고지기답게 열쇠·금·검처럼 강철 고스트 위주. 빛의장막·리플렉터로 시작해 강하게 밀어붙임 */
  { id:'ivyH', alias:'창고지기', desc:'', name:'이비', group:'아사달의 계승자들', place:'bamboo', level:57, secret:true, solo:true, hidden:['타산적'], lines:{vs:'빨리 끝내죠. 피차 바쁜데.', win:'불합. 내년에 다시 오세요.', lose:'뱃지 여기요. …? 왜. 아, 축하합니다?'}, party:[
    mon('klefki','prankster','calm',['reflect','lightScreen','thunderWave','foulPlay'],'lightClay',Ma),
    mon('gholdengo','goodAsGold','timid',['makeItRain','shadowBall','nastyPlot','recover'],'leftovers'),
    mon('aegislash','stanceChange','quiet',['kingsShield','shadowBall','flashCannon','shadowSneak'],'weaknessPolicy',Ma),
    mon('kingambit','supremeOverlord','adamant',['swordsDance','kowtowCleave','suckerPunch','ironHead'],'blackGlasses',Ma),
    mon('dragapult','cursedBody','timid',['dracoMeteor','shadowBall','flamethrower','uTurn'],'lifeOrb'),
    mon('bronzong','levitate','relaxed',['flashCannon','psychic','earthquake','reflect'],'rockyHelmet'),
  ]},
  { id:'cheongryu', alias:'편지배달부', desc:'편지 가방을 맨 트레이너.\n머리 위를 조심.', name:'이청류', group:'살아있는 시체들의 밤', place:'fog', hidden:['승부욕'], lines:{vs:'앗, 왓, 머리 조심해…!', win:'…! 해냈다!', lose:'아야야…. 아, 맞다, 편지!'}, party:[
    mon('altaria','naturalCure','calm',['dragonPulse','moonblast','cottonGuard','roost'],'leftovers'),
    mon('chatot','keenEye','timid',['chatter','hyperVoice','heatWave','nastyPlot'],'focusSash'),
    mon('lapras','waterAbsorb','modest',['surf','freezeDry','thunderbolt','iceShard'],'assaultVest'),
    mon('meloetta','sereneGrace','timid',['relicSong','hyperVoice','closeCombat','shadowBall'],'expertBelt'),   // 노래 둘(옛노래·하이퍼보이스)로 특수 공격, 옛노래로 스텝폼이 되면 인파이트. 도구는 여러 타입을 치는 달인의띠
    mon('dragonite','multiscale','adamant',['dragonDance','dragonClaw','extremeSpeed','earthquake'],'weaknessPolicy'),
    mon('togekiss','sereneGrace','timid',['airSlash','dazzlingGleam','nastyPlot','roost'],'sitrus',{g:'f',shiny:true}),
  ]},
  { id:'sunset', alias:'인어의 폐허', desc:'', name:'SUNSET', group:'REVEL HEART', place:'sea', level:53, secret:true, perk:'rainField', hidden:['재미'], lines:{vs:['맛있어 보이네요.','잘 부탁드려요.','물 속에서 시체가 아니신 분은 오랜만이네요.'], win:['…부러졌나요?','생각보다 맛있진 않았네요.','잘 먹겠습니다.']}, party:[
    mon('pelipper','drizzle','modest',['hurricane','scald','tailwind','protect'],'sitrus',F),
    mon('swampert','torrent','adamant',['waterfall','earthquake','icePunch','rockSlide'],'assaultVest',Ma),
    mon('greninja','torrent','timid',['waterShuriken','iceBeam','darkPulse','protect'],'lifeOrb',Ma),
    mon('quagsire','waterAbsorb','relaxed',['earthquake','scald','recover','toxic'],'leftovers',F),
    mon('golisopod','emergencyExit','adamant',['firstImpression','aquaJet','leechLife','poisonJab'],'rockyHelmet',Ma),
    mon('azumarill','hugePower','adamant',['aquaJet','playRough','waterfall','knockOff'],'choiceBand',F),
  ]},
  { id:'shin', alias:'확성기', desc:'', name:'신유청', group:'통학열차', place:'train', hidden:['호전적'], lines:{vs:'아앙? 여긴 조고 전용칸이야', win:'지는 쪽은 내리는 거다...', lose:'지는 쪽은 내리는 거다...'}, party:[
    mon('lucario','innerFocus','timid',['auraSphere','flashCannon','darkPulse','nastyPlot'],'lifeOrb'),
    mon('coalossal','flashFire','quiet',['heatWave','rockSlide','willOWisp','protect'],'sitrus'),
    mon('gengar','cursedBody','timid',['shadowBall','sludgeBomb','thunderbolt','destinyBond'],'focusSash'),
    mon('arcanineH','intimidate','adamant',['flareBlitz','rockSlide','extremeSpeed','closeCombat'],'choiceBand'),
    mon('umbreon','synchronize','bold',['foulPlay','toxic','moonlight','protect'],'leftovers'),
    mon('salamence','intimidate','jolly',['dragonDance','dragonClaw','earthquake','roost'],'lum'),
  ]},
  /* 아즈마: 신유청의 2대2 파트너를 상정한 짜임. 신유청 쪽 약점(물·땅·얼음·페어리)을 메우고 순풍으로 속도를 받쳐 줌.
     저수·부유로 아군 범위기를 받아 낼 수 있고, 어흥염의 위협·유턴으로 판을 돌림. 혼자일 때도 굴러가게 공격 범위를 넓게 잡음.
     초전설·준전설은 캐릭터 작가들에게 자제를 부탁하는 중이라 쓰지 않음(이도현만 예외) */
  { id:'azuma', alias:null, desc:'', name:'아즈마 유타카', group:'통학열차', place:'train', hidden:['승리지향'], lines:{}, party:[
    mon('whimsicott','prankster','timid',['tailwind','moonblast','energyBall','taunt'],'focusSash'),
    mon('gyarados','intimidate','adamant',['waterfall','iceFang','dragonDance','protect'],'sitrus'),
    mon('seismitoad','waterAbsorb','modest',['scald','earthPower','sludgeBomb','protect'],'leftovers'),
    mon('incineroar','intimidate','careful',['flareBlitz','knockOff','uTurn','closeCombat'],'assaultVest'),
    mon('rotomWash','levitate','bold',['hydroPump','thunderbolt','voltSwitch','willOWisp'],'lum'),
    mon('mamoswine','thickFat','adamant',['earthquake','iceShard','rockSlide','iceFang'],'lifeOrb'),
  ]},
  /* 이토 슈이치: 공업지대 굴뚝 연기 속에서 자란 고교 일짱. 불·고스트 위주. 냐오히트(위협·속이다·유턴, 진화의휘석)가 판을 열고 나머지가 불꽃으로 몰아침.
     불 타입이 몰려 있어 물·땅·바위에 약함(의도). 부유 또도가스가 땅을 받고 혼란·화상으로 버팀. 오염을 빨아들이는 또도가스는 천식 설정과 이어 둠
     에이스는 알로라 텅구리(굵은뼈 + 돌머리로 반동 없는 플레어드라이브). 동생을 지키는 뼈몽둥이 싸움꾼 이미지 */
  { id:'shuichi', alias:'アカイライオン', desc:'', name:'이토 슈이치', group:'통학열차', place:'train', hidden:['호전적'], lines:{}, party:[
    mon('torracat','intimidate','jolly',['fakeOut','flareBlitz','uTurn','crunch'],'eviolite'),   // 냐오히트. 진화의휘석으로 버팀
    mon('marowakA','rockHead','adamant',['flareBlitz','shadowBone','earthquake','swordsDance'],'thickClub'),
    mon('typhlosionH','blaze','modest',['eruption','shadowBall','focusBlast','heatWave'],'choiceScarf'),
    mon('weezingG','levitate','bold',['strangeSteam','sludgeBomb','willOWisp','protect'],'leftovers'),
    mon('chandelure','flashFire','modest',['heatWave','shadowBall','energyBall','protect'],'expertBelt'),
    mon('houndoom','flashFire','timid',['darkPulse','flamethrower','nastyPlot','protect'],'focusSash'),
  ]},
  { id:'yeonung', alias:'더 노토리어스', desc:'', name:'주연웅', group:'비밀 내레이터 클럽', hidden:['악당'], lines:{}, party:[
    mon('kingambit','supremeOverlord','adamant',['swordsDance','kowtowCleave','suckerPunch','ironHead'],'blackGlasses'),
    mon('gholdengo','goodAsGold','timid',['makeItRain','shadowBall','thunderbolt','dazzlingGleam'],'assaultVest'),
    mon('gliscor','poisonHeal','impish',['earthquake','knockOff','protect','toxic'],'toxicOrb'),
    mon('dragapult','cursedBody','timid',['dracoMeteor','shadowBall','flamethrower','uTurn'],'lifeOrb'),
    mon('toxtricity','punkRock','modest',['overdrive','boomburst','sludgeBomb','voltSwitch'],'expertBelt'),
    mon('tyranitar','unnerve','jolly',['dragonDance','rockSlide','crunch','earthquake'],'weaknessPolicy'),
  ]},
  /* 백악사(절). 이삭은 달마·원기탁을 받쳐 주는 엔트리로 짬: 같은 편 회복(꽃가루경단·플로럴힐링), 버섯포자로 재우기, 맹독·포이즌힐로 '독을 약으로' */
  // 이달마·신유청 엔딩 대사는 이기든 지든 같음(사용자 지정)
  { id:'dalma', alias:'아금강역사', desc:'', name:'이달마', group:'백악사', hidden:['승리지향'], lines:{vs:'달마야 놀자 해 빨리!', win:'다음에 또 놀자! 인생이 너무 짧아', lose:'다음에 또 놀자! 인생이 너무 짧아'}, party:[
    mon('darmanitan','sheerForce','jolly',['flareBlitz','rockSlide','earthquake','uTurn'],'weaknessPolicy'),
    mon('hariyama','thickFat','adamant',['fakeOut','closeCombat','knockOff','icePunch'],'assaultVest'),
    mon('gallade','sharpness','jolly',['protect','psychoCut','sacredSword','leafBlade'],'lum'),
    mon('ursaluna','guts','adamant',['facade','earthquake','crunch','protect'],'flameOrb'),   // 다투곰(링곰 아님). 근성은 화염구슬로 켬
    mon('lycanroc','keenEye','jolly',['accelerock','rockSlide','closeCombat','swordsDance'],'sitrus'),
    mon('sirfetchd','scrappy','adamant',['closeCombat','braveBird','leafBlade','swordsDance'],'leek'),   // 창파나이트(파라블레이즈 아님)
  ]},
  { id:'isak', alias:'약사', desc:'약과 독은 통한다.', name:'이삭', group:'백악사', hidden:['생존지향'], perk:'medic', lines:{vs:'싸우는 건 특기가 아니지만….', last:'너무 무리하진 마.', win:'뭐, 어떻게든 되는 법이네.', win2:'만족스러웠어?', lose:'평범하게 불운하네~. 수고했어.'}, party:[
    mon('blissey','naturalCure','bold',['seismicToss','softBoiled','toxic','flamethrower'],'leftovers'),
    mon('swanna','keenEye','timid',['hurricane','scald','roost','tailwind'],'sharpBeak'),      // 두루미(학) 모티브: 십장생의 학처럼 오래 버티며 순풍으로 백악사 공격수를 밀어 줌
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),   // 히스이 드레디어. 의욕으로 빗나가기 쉬운 걸 광각렌즈로 메움
    mon('clodsire','unaware','careful',['poisonJab','earthquake','recover','protect'],'rockyHelmet'),
    mon('florges','flowerVeil','calm',['moonblast','calmMind','dazzlingGleam','synthesis'],'lum'),
    mon('roserade','naturalCure','timid',['sludgeBomb','gigaDrain','sleepPowder','shadowBall'],'focusSash'),
  ], party2:[      // 2대2 전용: 이달마·원기탁 공격수를 받치는 지원형. 분노가루로 공격을 끌어오고, 순풍·포자·플로럴힐링으로 돕고, 드레디어가 마무리
    mon('amoonguss','regenerator','calm',['ragePowder','spore','pollenPuff','protect'],'rockyHelmet'),
    mon('swanna','keenEye','timid',['tailwind','scald','hurricane','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['floralHealing','moonblast','dazzlingGleam','protect'],'sitrus'),
    mon('blissey','naturalCure','bold',['seismicToss','softBoiled','toxic','protect'],'leftovers'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),
  ], partyWith:{ gitak:[      // 원기탁과 짝일 때: 원기탁은 끝내는 힘이 이달마보다 약해서 이삭도 같이 깎음. 뽀록나 오물폭탄, 플라제스 명상, 해피너스 대신 독개굴(속이다)
    mon('amoonguss','regenerator','calm',['ragePowder','spore','sludgeBomb','protect'],'rockyHelmet'),
    mon('toxicroak','poisonTouch','adamant',['fakeOut','drainPunch','poisonJab','suckerPunch'],'leftovers'),
    mon('swanna','keenEye','timid',['tailwind','scald','hurricane','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['moonblast','dazzlingGleam','calmMind','protect'],'sitrus'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),
  ], saije:[      // 사이제와 짝일 때: 사이제가 독개굴 속이다로 판을 열고 선공기로 마무리하니, 이삭은 분노가루·순풍·포자로 받치면서 로즈레이드·플라제스도 같이 깎음 (짝 승률 61% → 63%)
    mon('amoonguss','regenerator','calm',['ragePowder','spore','pollenPuff','protect'],'rockyHelmet'),
    mon('swanna','keenEye','timid',['tailwind','scald','hurricane','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['moonblast','dazzlingGleam','calmMind','protect'],'sitrus'),
    mon('blissey','naturalCure','bold',['seismicToss','softBoiled','toxic','protect'],'leftovers'),
    mon('roserade','naturalCure','timid',['sludgeBomb','gigaDrain','shadowBall','protect'],'focusSash'),
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),
  ], dalma:[      // 이달마와 짝일 때: 해피너스 대신 독개굴(속이다)로 첫 턴을 열어 이달마 공격수가 먼저 치게 함
    mon('amoonguss','regenerator','calm',['ragePowder','spore','pollenPuff','protect'],'rockyHelmet'),
    mon('swanna','keenEye','timid',['tailwind','scald','hurricane','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['floralHealing','moonblast','dazzlingGleam','protect'],'sitrus'),
    mon('toxicroak','poisonTouch','adamant',['fakeOut','drainPunch','poisonJab','suckerPunch'],'leftovers'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),
  ], dansul:[      // 한단설과 짝일 때: 한단설이 벽(리플렉터·빛의장막)을 치고 버티는 동안 이삭이 깎음. 독개굴 속이다로 벽 칠 틈을 열고, 드레디어·플라제스는 벽 뒤에서 능력을 올림. 로즈레이드는 수면가루로 상대를 묶음
    mon('toxicroak','poisonTouch','adamant',['fakeOut','drainPunch','poisonJab','suckerPunch'],'leftovers'),
    mon('lilligantH','hustle','jolly',['victoryDance','tripleAxel','axeKick','drainPunch'],'wideLens'),
    mon('amoonguss','regenerator','calm',['ragePowder','spore','sludgeBomb','protect'],'rockyHelmet'),
    mon('swanna','keenEye','timid',['tailwind','scald','hurricane','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['calmMind','moonblast','dazzlingGleam','protect'],'sitrus'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
  ], eungyeol:[      // 이은결과 짝일 때: 이은결은 물리 공격수 위주(핫삼 칼춤, 채키몽 그래스필드). 독개굴 속이다·뽀록나 분노가루로 칼춤 틈을 벌고 플라제스 도우미로 한 방을 키움. 메타그로스·켄타로스 지진은 고니(비행)가 안 맞음
    mon('toxicroak','poisonTouch','adamant',['fakeOut','drainPunch','poisonJab','suckerPunch'],'leftovers'),
    mon('amoonguss','regenerator','calm',['ragePowder','spore','pollenPuff','protect'],'rockyHelmet'),
    mon('swanna','keenEye','timid',['tailwind','hurricane','scald','protect'],'sharpBeak'),
    mon('florges','flowerVeil','calm',['helpingHand','moonblast','dazzlingGleam','protect'],'sitrus'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
    mon('sneasler','poisonTouch','jolly',['closeCombat','poisonJab','uTurn','protect'],'lifeOrb'),   // 드레디어(히스이) 대신 포푸니크: 고릴타→채키몽으로 이은결이 약해진 만큼 빠른 마무리를 보탬(이은결+이삭 89%, 이은결+사이제 85%, 2026-12-26 450판)
  ]}},
  /* 원기탁: 어른들 때문에 잘못된 길로 들어선 아이, 영원히 떠도는 까마귀.
     니로우(아이)와 그를 이끈 돈크로우(어른)를 함께 데리고 다님. 히스이 조로아크는 떠도는 원혼, 아머까오는 쉬지 않고 나는 까마귀.
     런앤히트: 거의 모두가 유턴을 들고 치고 빠짐.
     어태커로 바꿈(2대2 짝 시험에서 이삭과 붙으면 17%로 둘 다 지원형이라 끝을 못 냈음). 니로우의 장난꾸러기 순풍만 남기고 나머지는 모두 공격수.
     저승갓숭은 죽어서도 식지 않는 분노, 파이어로는 쉬지 않고 나는 새. 2대2에서는 이삭(분노가루·순풍)이 받쳐 줌 */
  { id:'gitak', alias:'훔금강역사', desc:'', name:'원기탁', group:'백악사', hidden:['런앤히트'], lines:{}, party:[
    mon('murkrow','prankster','careful',['tailwind','foulPlay','uTurn','taunt'],'eviolite'),
    mon('honchkrow','moxie','adamant',['braveBird','suckerPunch','nightSlash','uTurn'],'lifeOrb'),
    mon('annihilape','innerFocus','jolly',['closeCombat','shadowClaw','uTurn','icePunch'],'choiceBand'),   // 저승갓숭: 죽어서도 식지 않는 분노 — 떠도는 원혼
    mon('talonflame','galeWings','jolly',['braveBird','flareBlitz','uTurn','protect'],'sharpBeak'),
    mon('zoroarkH','illusion','timid',['shadowBall','hyperVoice','flamethrower','uTurn'],'choiceScarf'),
    mon('corviknight','pressure','adamant',['braveBird','ironHead','uTurn','roost'],'sitrus'),
  ], party2:[      // 2대2 전용: 포켓몬은 같고 기술만 이삭(분노가루·순풍)에 맞춤. 유턴을 줄이고 방어와 상대 전체 공격을 늘려 이삭이 버는 턴에 피해를 쌓음
    mon('annihilape','innerFocus','jolly',['closeCombat','shadowClaw','rockSlide','icePunch'],'choiceBand'),
    mon('talonflame','galeWings','jolly',['braveBird','heatWave','tailwind','protect'],'sharpBeak'),
    mon('murkrow','prankster','careful',['tailwind','snarl','foulPlay','protect'],'eviolite'),
    mon('honchkrow','moxie','adamant',['braveBird','suckerPunch','nightSlash','protect'],'lifeOrb'),
    mon('zoroarkH','illusion','timid',['hyperVoice','shadowBall','snarl','flamethrower'],'choiceScarf'),
    mon('corviknight','pressure','adamant',['braveBird','ironHead','roost','protect'],'sitrus'),
  ]},
  /* 한단설: 소심. 눈·얼음 포켓몬과 치유형으로 버티며, 벽(리플렉터·빛의장막)과 도깨비불로 상대를 약하게 만든 뒤 프리즈스킨 하이퍼보이스로 깎음 */
  { id:'dansul', alias:'', desc:'', name:'한단설', group:'백악사', hidden:['소심'], lines:{}, party:[
    mon('chimecho','levitate','calm',['reflect','lightScreen','psychic','protect'],'lightClay'),
    mon('aurorus','refrigerate','modest',['hyperVoice','freezeDry','earthPower','calmMind'],'sitrus'),
    mon('aromatisse','aromaVeil','calm',['moonblast','psychic','calmMind','protect'],'leftovers'),
    mon('audino','regenerator','bold',['knockOff','hyperVoice','thunderWave','protect'],'rockyHelmet'),
    mon('froslass','cursedBody','timid',['iceBeam','shadowBall','willOWisp','destinyBond'],'focusSash'),
    mon('abomasnow','soundproof','modest',['gigaDrain','iceBeam','iceShard','protect'],'expertBelt'),
  ]},
  /* 사이제(流轉): 심안. 악·격투·고스트 물리 공격수로 몰아침. 독개굴 속이다로 판을 열고, 기습·야습·얼음뭉치 같은 선공기로 마무리 */
  { id:'saije', alias:'流轉', desc:'', name:'사이제', group:'백악사', hidden:['심안'], down2:1, lines:{}, party:[   // down2:1 = 2대2에서만 레벨 -1(이은결 짝이 이삭보다 사이제와 더 세지지 않게, 사용자 요청)
    mon('toxicroak','poisonTouch','adamant',['fakeOut','drainPunch','poisonJab','suckerPunch'],'sitrus'),
    mon('marshadow','technician','jolly',['closeCombat','shadowSneak','shadowClaw','icePunch'],'lifeOrb'),
    mon('garchomp','roughSkin','jolly',['earthquake','dragonClaw','rockSlide','ironHead'],'choiceScarf'),
    mon('kingambit','supremeOverlord','adamant',['kowtowCleave','suckerPunch','ironHead','swordsDance'],'blackGlasses'),
    mon('raticateA','thickFat','adamant',['knockOff','suckerPunch','doubleEdge','uTurn'],'choiceBand'),
    mon('zoroark','illusion','timid',['darkPulse','sludgeBomb','flamethrower','nastyPlot'],'focusSash'),
  ]},
  /* THE STRANGE KIDS — 포니: 신출귀몰. 진화 전 포켓몬이 많아 진화의휘석은 한 마리(불켜미)만 듦. 조로아는 마지막이라 고라파덕으로 둔갑함 */
  /* 백악사 — 이은결: 신중. 고릴타 그래스메이커로 필드를 깔고 그래스슬라이더를 선공으로 씀 */
  { id:'eungyeol', alias:null, desc:'', name:'이은결', group:'백악사', hidden:['신중'], lines:{}, party:[
    mon('sirfetchd','scrappy','adamant',['closeCombat','braveBird','leafBlade','firstImpression'],'leek'),
    mon('scizor','technician','adamant',['bulletPunch','uTurn','knockOff','swordsDance'],'lifeOrb'),
    mon('metagross','clearBody','adamant',['meteorMash','earthquake','bulletPunch','icePunch'],'assaultVest'),
    mon('taurosB','intimidate','jolly',['ragingBull','closeCombat','earthquake','ironHead'],'choiceScarf',Ma),
    mon('grookey','grassySurge','adamant',['grassyGlide','woodHammer','knockOff','uTurn'],'eviolite',{g:'m',up:10}),   // 고릴타 대신 채키몽(사용자 요청). 진화 전이라 레벨 +10, 그래스메이커로 그래스필드는 그대로
    mon('aegislash','stanceChange','adamant',['kingsShield','shadowClaw','ironHead','shadowSneak'],'leftovers'),
  ]},
  /* 백악사 — 동화: 음침. 독·화상으로 조용히 갉아먹고 버팀. 날쌩마 파스텔베일로 짝까지 독을 막음 */
  { id:'donghwa', alias:null, desc:'', name:'동화', group:'백악사', hidden:['음침'], lines:{}, party:[
    mon('rapidashG','pastelVeil','jolly',['playRough','psychoCut','quickAttack','swordsDance'],'lifeOrb'),
    mon('trevenant','naturalCure','careful',['woodHammer','shadowClaw','willOWisp','protect'],'sitrus'),
    mon('araquanid','waterBubble','adamant',['waterfall','leechLife','icyWind','protect'],'leftovers'),
    mon('toxapex','regenerator','bold',['scald','toxic','recover','protect'],'blackSludge'),
    mon('glimmora','corrosion','modest',['powerGem','sludgeBomb','earthPower','energyBall'],'focusSash'),
    mon('cursola','weakArmor','modest',['shadowBall','earthPower','hydroPump','icyWind'],'expertBelt'),
  ]},
  { id:'pony', alias:null, desc:'', name:'포니', group:'THE STRANGE KIDS', hidden:['신출귀몰'], lines:{}, party:[
    mon('froslass','cursedBody','timid',['shadowBall','iceBeam','willOWisp','taunt'],'focusSash',F),
    mon('cubone','rockHead','adamant',['doubleEdge','earthquake','rockSlide','knockOff'],'thickClub',{g:'m',up:6}),
    mon('espeon','magicBounce','timid',['psychic','dazzlingGleam','shadowBall','calmMind'],'lifeOrb',Ma),
    mon('litwick','flashFire','modest',['flamethrower','shadowBall','energyBall','willOWisp'],'eviolite',{g:'f',up:10}),
    mon('psyduck','swiftSwim','modest',['scald','iceBeam','psychic','calmMind'],'mysticWater',{g:'m',up:6}),
    mon('zorua','illusion','timid',['darkPulse','uTurn','nastyPlot','shadowBall'],'sitrus',{g:'f',up:6}),
  ]},
  /* THE STRANGE KIDS — 에블린 킴: 변칙. 냐스퍼가 속이다·벽을 깔고, 나루림은 배북 뒤 자뭉열매를 먹으면 곡예로 스피드 2배 */
  { id:'evelyn', alias:null, desc:'', name:'에블린 킴', group:'THE STRANGE KIDS', hidden:['변칙'], lines:{}, party:[
    mon('espurr','keenEye','timid',['fakeOut','psychic','reflect','lightScreen'],'lightClay',{g:'f',up:6}),
    mon('slowbro','regenerator','bold',['scald','psychic','slackOff','thunderWave'],'leftovers',Ma),
    mon('slurpuff','unburden','adamant',['bellyDrum','playRough','drainPunch','protect'],'sitrus',F),
    mon('reuniclus','magicGuard','quiet',['psychic','focusBlast','shadowBall','calmMind'],'lifeOrb',F),
    mon('kirlia','synchronize','timid',['psychic','dazzlingGleam','calmMind','thunderbolt'],'eviolite',{g:'m',up:6}),
    mon('elgyem','synchronize','modest',['psychic','thunderbolt','shadowBall','nastyPlot'],'expertBelt',{g:'m',up:6}),
  ]},
  /* 太平天下 — 졸린 토끼: 신중. 코터스 가뭄 햇살로 불꽃 기술과 캐스퐁 웨더볼을 키움. 염버니는 도구 없이 애크러뱃(위력 2배) */
  { id:'bunny', alias:null, desc:'', name:'졸린 토끼', group:'太平天下', types:['fire'], hidden:['신중'], lines:{}, party:[
    mon('scorbunny','blaze','jolly',['flareBlitz','acrobatics','uTurn','quickAttack'],'',{g:'m',up:10}),
    mon('castform','forecast','modest',['weatherBall','energyBall','thunderbolt','icyWind'],'expertBelt',F),
    mon('magby','flameBody','modest',['flamethrower','overheat','willOWisp','protect'],'eviolite',{g:'m',up:10}),
    mon('torkoal','drought','bold',['heatWave','earthPower','willOWisp','protect'],'heatRock',Ma),
    mon('shuckle','sturdy','careful',['toxic','knockOff','rockSlide','protect'],'rockyHelmet',Ma),
    mon('azumarill','hugePower','adamant',['playRough','waterfall','knockOff','icePunch'],'choiceBand',{g:'f',shiny:true}),
  ]},
  /* 太平天下 — 남겨진 자라: 과감. 드래곤 타입 위주로 밀어붙임 */
  { id:'jara', alias:null, desc:'', name:'남겨진 자라', group:'太平天下', types:['dragon'], hidden:['과감'], lines:{}, party:[
    mon('dragalge','adaptability','modest',['sludgeBomb','dragonPulse','focusBlast','toxic'],'blackSludge',Ma),
    mon('hydreigon','levitate','modest',['darkPulse','dracoMeteor','flamethrower','uTurn'],'choiceScarf',F),
    mon('salamence','intimidate','jolly',['dragonDance','dragonClaw','earthquake','fireFang'],'lum',F),
    mon('gabite','roughSkin','jolly',['earthquake','dragonClaw','rockSlide','swordsDance'],'eviolite',{g:'f',up:6}),
    mon('goomy','gooey','modest',['dragonPulse','sludgeBomb','thunderbolt','protect'],'leftovers',{g:'m',up:10}),
    mon('gengar','cursedBody','timid',['shadowBall','sludgeBomb','focusBlast','nastyPlot'],'lifeOrb',{g:'m',shiny:true}),
  ]},
  { id:'morning', alias:'폐허의 인어', desc:'', name:'MORNING', group:'REVEL HEART', place:'sea', level:53, secret:true, perk:'rainField', hidden:['재미'], lines:{vs:['에~ 왜 나까지?','지금은 배부르니까 봐줄게.','아, 선셋! 이상한 거 주워오지 말라니까~!'], win:['이것 봐, 망가졌잖아~','정리는 선셋이 해~','(쿡쿡)']}, party:[
    mon('wishiwashi','schooling','quiet',['scald','iceBeam','earthquake','uTurn'],'',Ma),
    mon('corsola','regenerator','bold',['scald','powerGem','recover','lightScreen'],'leftovers',{g:'m',shiny:true}),
    mon('primarina','liquidVoice','modest',['hyperVoice','moonblast','psychic','protect'],'mysticWater',F),
    mon('inteleon','sniper','timid',['snipeShot','iceBeam','darkPulse','uTurn'],'scopeLens',Ma),
    mon('milotic','competitive','calm',['scald','iceBeam','recover','toxic'],'sitrus',F),        // 추천
    mon('kingdra','swiftSwim','modest',['hydroPump','dracoMeteor','iceBeam','protect'],'lifeOrb',Ma),   // 추천: SUNSET의 비와 잘 맞음
  ]},
];

/* 만들어만 두고 아직 게임에 안 넣은 트레이너(2026-12, 사용자 요청). 넣을 때: 이 목록에서 TRAINERS로 옮기고,
   배경 'dal'(달동네 언덕의 밤) 그림을 src_assets/places_draft에서 assets/places로 옮긴 뒤 skin.js PLACES에 dal을 추가함 */
const DRAFT_TRAINERS = [
  /* 2대2 히든 보스 짝: 달장난(키리티·스티그마). 선택 화면에 안 나오고 2대2 '상대 무작위'로만 CONFIG.pairRate['달장난'](다른 두 짝보다 2%p 낮음) 확률로 나옴.
     스티그마의 화학변화가스(낙인)는 같은 편 키리티의 특성까지 막음 — 스티그마 곁에서는 키리티도 영혼의 빛깔이 안 보이는 설정을 그대로 옮김 */
  /* 키리티 — 왕관 씌우는 자. 무당·궁수·사기꾼, 모티브 울프우드(트라이건)·안안리(리버스 1999). 못의 신을 쏘아 죽이고 섬을 떠난 무녀 */
  { id:'kiriti', alias:'왕관 씌우는 자', desc:'', name:'키리티', group:'달장난', place:'dal', secret:true, level:55, hidden:['신출귀몰'], lines:{vs:['어데, 관 하나 남는 거 있는데 써 볼래?','야아, 네 운세 오늘 아~주 좋다.'], last:['됐다, 내 혼자 해도 된다.'], win:['잘~ 보내드렸습니데이.'], lose:['하하, 니 억수 씩씩하네.']}, party:[
    mon('decidueye','longReach','adamant',['leafBlade','shadowSneak','braveBird','swordsDance'],'lifeOrb'),            // 궁수: 멀리서 쏨(원격 — 접촉하지 않음)
    mon('mismagius','levitate','timid',['shadowBall','mysticalFire','nastyPlot','protect'],'focusSash',F),            // 무당
    mon('basculegion','adaptability','adamant',['waveCrash','lastRespects','aquaJet','psychicFangs'],'choiceBand',Ma),  // 못의 신(물고기 신)과 죽은 넋 — 쓰러진 편이 늘수록 성묘가 세짐
    mon('grimmsnarl','prankster','careful',['reflect','lightScreen','spiritBreak','thunderWave'],'lightClay',Ma),      // 사기꾼
    mon('slowkingG','regenerator','calm',['helpingHand','sludgeBomb','psychic','flamethrower'],'leftovers'),          // 왕관: 짝에게 도우미로 관을 씌워 줌
    mon('spiritomb','pressure','careful',['foulPlay','willOWisp','shadowSneak','protect'],'sitrus'),                  // 넋을 보고 넋에 간섭함
  ]},
  /* 스티그마(예원수) — 낙인 효과. 스파이·배신자, 모티브 동조자(비엣 타인 응우옌)·오가타(골든카무이). 남의 이능력을 지움 */
  { id:'stigma', alias:'낙인', desc:'', name:'스티그마', group:'달장난', place:'dal', secret:true, level:55, hidden:['변칙'], lines:{vs:['뭘 봐. 네 능력, 여기선 안 통해.'], last:['끝까지 남는 건 나야. 익숙해.'], win:['표시해 뒀어. 다음엔 피해서 가.'], lose:['…그래. 이번엔 네 편 들어줄게.']}, party:[
    mon('weezingG','neutralizingGas','bold',['strangeSteam','sludgeBomb','willOWisp','protect'],'blackSludge'),       // 낙인: 필드의 특성을 모두 지움
    mon('inteleon','sniper','timid',['snipeShot','darkPulse','iceBeam','uTurn'],'scopeLens',F),                     // 스파이·저격수(오가타)
    mon('meowscarada','protean','jolly',['flowerTrick','knockOff','uTurn','suckerPunch'],'choiceScarf',F),            // 숨어드는 도둑
    mon('mimikyu','disguise','jolly',['playRough','shadowClaw','shadowSneak','swordsDance'],'lum'),                 // 탈을 쓴 정체
    mon('malamar','contrary','adamant',['superpower','knockOff','psychoCut','protect'],'leftovers',Ma),              // 뒤집는 자(배신): 엄청난힘으로 오히려 세짐
    mon('houndoom','flashFire','timid',['darkPulse','flamethrower','nastyPlot','protect'],'focusSash',F),            // 검은 겉옷, 붉은 안감
  ]},
  /* 2대2 히든 짝: 약당(이달마·이삭). 함께 두루미 도장을 이은 둘. 배경 'yak'(약당 뒷방, 밤). 이삭은 약사 특기 그대로,
     포푸니크 독수로 독을 퍼뜨리고 회복은 이삭 쪽이 맡음. 이달마의 지진은 이삭 쪽 고니(비행)가 안 맞음 */
  // 짝 별명은 둘이 하나를 나눠 씀(사용자 지정). 友情의 驛舍: '역사'가 歷史(역사)이자 驛舍(역 건물)
  { id:'dalmaH', alias:'도장을 나눠 쥔 손', desc:'', name:'이달마', group:'약당', place:'yak', secret:true, level:53, hidden:['승리지향'], lines:{}, party:[
    mon('darmanitan','sheerForce','jolly',['flareBlitz','rockSlide','uTurn','earthquake'],'choiceScarf'),
    mon('hariyama','thickFat','adamant',['fakeOut','closeCombat','knockOff','icePunch'],'assaultVest'),
    mon('gallade','sharpness','jolly',['sacredSword','psychoCut','leafBlade','swordsDance'],'lifeOrb'),
    mon('ursaluna','guts','adamant',['facade','earthquake','crunch','protect'],'flameOrb'),
    mon('lycanroc','keenEye','jolly',['accelerock','rockSlide','closeCombat','swordsDance'],'focusSash'),
    mon('sirfetchd','scrappy','adamant',['closeCombat','braveBird','leafBlade','firstImpression'],'leek'),
  ]},
  { id:'isakH', alias:'도장을 나눠 쥔 손', desc:'', name:'이삭', group:'약당', place:'yak', secret:true, level:53, hidden:['생존지향'], perk:'medic', lines:{}, party:[
    mon('amoonguss','regenerator','calm',['ragePowder','spore','pollenPuff','protect'],'rockyHelmet'),
    mon('sneasler','poisonTouch','jolly',['closeCombat','poisonJab','uTurn','protect'],'lifeOrb'),   // 독을 약으로: 닿으면 독이 퍼짐
    mon('swanna','keenEye','timid',['tailwind','hurricane','scald','protect'],'sharpBeak'),
    mon('blissey','naturalCure','bold',['helpingHand','softBoiled','seismicToss','protect'],'leftovers'),
    mon('clodsire','unaware','careful',['poisonJab','toxic','recover','protect'],'blackSludge'),
    mon('roserade','naturalCure','timid',['sleepPowder','sludgeBomb','gigaDrain','protect'],'focusSash'),
  ]},
  /* 2대2 히든 짝: 요도가와 철교(신유청·아즈마). 1988년 오사카, 밤의 철교 밑 강변. 배경 'bridge'.
     신유청 엔트리는 일반과 같음(석탄산 유지). 아즈마는 순풍·도우미로 받쳐 줌 */
  { id:'shinH', alias:'友情의 驛舍', desc:'', name:'신유청', group:'요도가와 철교', place:'bridge', secret:true, level:54, hidden:['호전적'], lines:{}, party:[
    mon('lucario','innerFocus','timid',['auraSphere','flashCannon','darkPulse','nastyPlot'],'lifeOrb'),
    mon('coalossal','flashFire','quiet',['heatWave','rockSlide','willOWisp','protect'],'sitrus'),
    mon('gengar','cursedBody','timid',['shadowBall','sludgeBomb','thunderbolt','protect'],'focusSash'),
    mon('arcanineH','intimidate','adamant',['flareBlitz','rockSlide','extremeSpeed','closeCombat'],'choiceBand'),
    mon('umbreon','synchronize','bold',['foulPlay','toxic','moonlight','protect'],'leftovers'),
    mon('salamence','intimidate','jolly',['dragonDance','dragonClaw','earthquake','roost'],'lum'),
  ]},
  { id:'azumaH', alias:'友情의 驛舍', desc:'', name:'아즈마 유타카', group:'요도가와 철교', place:'bridge', secret:true, level:54, hidden:['승리지향'], lines:{}, party:[
    mon('whimsicott','prankster','timid',['tailwind','helpingHand','moonblast','taunt'],'focusSash'),
    mon('gyarados','intimidate','adamant',['waterfall','iceFang','dragonDance','protect'],'sitrus'),
    mon('seismitoad','waterAbsorb','modest',['scald','earthPower','sludgeBomb','protect'],'leftovers'),
    mon('incineroar','intimidate','careful',['flareBlitz','knockOff','uTurn','closeCombat'],'assaultVest'),
    mon('rotomWash','levitate','bold',['hydroPump','thunderbolt','voltSwitch','willOWisp'],'lum'),
    mon('mamoswine','thickFat','adamant',['earthquake','iceShard','rockSlide','iceFang'],'lifeOrb'),
  ]},
];


/* 도구: [이름, 설명]. 효과 처리는 engine.js 도구 부분. PokéRogue에 같은 도구가 없어 본가 효과를 따름 */
const ITEMS = {
  flameOrb:['화염구슬','턴이 끝날 때 지닌 포켓몬을 화상 상태로 만든다.'], blackSludge:['검은진흙','독 타입이면 매 턴 조금 회복, 아니면 피해를 입는다.'],
  blackGlasses:['검은안경','악 기술의 위력이 1.2배가 된다.'], toxicOrb:['맹독구슬','턴이 끝날 때 지닌 포켓몬을 맹독 상태로 만든다.'],
  wideLens:['광각렌즈','기술의 명중률이 1.1배가 된다.'], lifeOrb:['생명의구슬','위력이 1.3배, 쓸 때마다 HP 1/10 감소.'], leftovers:['먹다남은음식','턴이 끝날 때 HP를 1/16 회복한다.'],
  focusSash:['기합의띠','HP가 가득할 때 한 번만 HP 1로 버틴다.'], sitrus:['자뭉열매','HP가 절반 이하가 되면 1/4을 회복한다.'],
  lum:['리샘열매','상태이상과 혼란을 한 번 회복한다.'], choiceScarf:['구애스카프','스피드가 1.5배, 같은 기술만 쓸 수 있다.'], choiceBand:['구애머리띠','공격이 1.5배, 같은 기술만 쓸 수 있다.'],
  assaultVest:['돌격조끼','특방이 1.5배, 변화 기술은 쓸 수 없다.'], eviolite:['진화의휘석','진화 전이면 방어와 특방이 1.5배가 된다.'],
  rockyHelmet:['울퉁불퉁멧','접촉한 상대가 HP를 1/6 잃는다.'], weaknessPolicy:['약점보험','효과 굉장에 맞으면 공격·특공이 크게 오른다.'],
  expertBelt:['달인의띠','효과 굉장인 기술의 위력이 1.2배가 된다.'], sharpBeak:['예리한부리','비행 기술의 위력이 1.2배가 된다.'], mysticWater:['신비의물방울','물 기술의 위력이 1.2배가 된다.'],
  scopeLens:['초점렌즈','급소에 맞히기 쉬워진다.'], leek:['대파','창파나이트가 지니면 급소에 아주 잘 맞는다.'], thickClub:['굵은뼈','탕구리·텅구리가 지니면 공격이 2배가 된다.'], heatRock:['뜨거운바위','쾌청이 8턴 이어진다.'], lightClay:['빛의점토','리플렉터와 빛의장막이 8턴 이어진다.'], dampRock:['축축한바위','비가 8턴 이어진다.'],
};
const TYPE_ITEM = {sharpBeak:'flying', mysticWater:'water', blackGlasses:'dark'};

/* 포켓몬: 도감번호, 이름, 타입, 종족값[HP,공,방,특공,특방,스피드]. alt는 폼 변화(메테노·따라큐 등). 도감번호는 그림·울음소리 파일 이름도 됨 */
const SPECIES = {
  ursaluna:  { dex:901, name:'다투곰',       types:['ground','normal'],  base:[130,140,105,45,80,50] },
  sneasler:  { dex:903, name:'포푸니크',     types:['fighting','poison'],base:[80,130,60,40,80,120] },
  exploud:   { dex:295, name:'폭음룡',       types:['normal'],           base:[104,91,63,91,73,68] },
  rapidashG: { dex:10163, name:'날쌩마',       types:['psychic','fairy'],  base:[65,100,70,80,80,105], ref:'GALAR_RAPIDASH' },   // 가라르 모습. 그림·울음소리 번호가 10163
  trevenant: { dex:709, name:'대로트',         types:['ghost','grass'],    base:[85,110,76,65,82,56] },
  araquanid: { dex:752, name:'깨비물거미',     types:['water','bug'],      base:[68,70,92,50,132,42] },
  glimmora:  { dex:970, name:'키라플로르',     types:['rock','poison'],    base:[83,55,90,130,81,86] },
  cursola:   { dex:864, name:'산호르곤',       types:['ghost'],            base:[60,95,50,145,130,30] },
  mismagius: { dex:429, name:'무우마직',     types:['ghost'],            base:[60,60,60,105,105,105] },
  basculegion:{ dex:902, name:'대쓰여너',    types:['water','ghost'],    base:[120,112,65,80,75,78] },   // 수컷 모습
  slowkingG: { dex:10172, name:'야도킹',     types:['poison','psychic'], base:[95,65,80,110,110,30], ref:'GALAR_SLOWKING' },   // 가라르 모습. 그림·울음소리 번호가 10172
  meowscarada:{ dex:908, name:'마스카나',    types:['grass','dark'],     base:[76,110,70,81,70,123] },
  malamar:   { dex:687, name:'칼라마네로',   types:['dark','psychic'],   base:[86,92,88,68,75,73] },
  sirfetchd: { dex:865, name:'창파나이트',   types:['fighting'],         base:[62,135,95,68,82,65] },
  scizor:    { dex:212, name:'핫삼',         types:['bug','steel'],      base:[70,130,100,55,80,65] },
  metagross: { dex:376, name:'메타그로스',   types:['steel','psychic'],  base:[80,135,130,95,90,70] },
  grookey:   { dex:810, name:'채키몽',       types:['grass'],            base:[50,65,50,40,40,65], nfe:true },
  rillaboom: { dex:812, name:'고릴타',       types:['grass'],            base:[100,125,90,60,70,85] },
  taurosB:   { dex:10251, name:'켄타로스',   types:['fighting','fire'],  base:[75,110,105,30,70,100], ref:'PALDEA_TAUROS', form:'blaze' },   // 팔데아 블레이즈종. 그림·울음소리 번호가 10251
  cubone:    { dex:104, name:'탕구리',       types:['ground'],           base:[50,50,95,40,50,35], nfe:true },
  mightyena: { dex:262, name:'그라에나',     types:['dark'],             base:[70,90,70,60,60,70] },
  braviary:  { dex:628, name:'워글',         types:['normal','flying'],  base:[100,123,75,57,75,80] },
  mudsdale:  { dex:750, name:'만마드',       types:['ground'],           base:[100,125,100,55,85,35] },
  leavanny:  { dex:542, name:'모아머',       types:['bug','grass'],      base:[75,103,80,70,80,92] },
  rowlet:    { dex:722, name:'나몰빼미',     types:['grass','flying'],   base:[68,55,55,50,50,42], nfe:true },
  minccino:  { dex:572, name:'치라미',       types:['normal'],           base:[55,50,40,40,40,75], nfe:true },
  haxorus:   { dex:612, name:'액스라이즈',   types:['dragon'],           base:[76,147,90,60,70,97] },
  litwick:   { dex:607, name:'불켜미',       types:['ghost','fire'],     base:[50,30,55,65,55,20], nfe:true },
  psyduck:   { dex:54,  name:'고라파덕',     types:['water'],            base:[50,52,48,65,50,55], nfe:true },
  espurr:    { dex:677, name:'냐스퍼',       types:['psychic'],          base:[62,48,54,63,60,68], nfe:true },
  slowbro:   { dex:80,  name:'야도란',       types:['water','psychic'],  base:[95,75,110,100,80,30] },
  slurpuff:  { dex:685, name:'나루림',       types:['fairy'],            base:[82,80,86,85,75,72] },
  reuniclus: { dex:579, name:'란쿨루스',     types:['psychic'],          base:[110,65,75,125,85,30] },
  kirlia:    { dex:281, name:'킬리아',       types:['psychic','fairy'],  base:[38,35,35,65,55,50], nfe:true },
  elgyem:    { dex:605, name:'리그레',       types:['psychic'],          base:[55,55,55,85,55,30], nfe:true },
  scorbunny: { dex:813, name:'염버니',       types:['fire'],             base:[50,71,40,40,40,69], nfe:true },
  castform:  { dex:351, name:'캐스퐁',       types:['normal'],           base:[70,70,70,70,70,70] },   // 기분파: 날씨에 따라 10013(태양)·10014(빗방울) 그림으로 바뀜(engine.js cast)
  magby:     { dex:240, name:'마그비',       types:['fire'],             base:[45,75,37,70,55,83], nfe:true },
  torkoal:   { dex:324, name:'코터스',       types:['fire'],             base:[70,85,140,85,70,20] },
  shuckle:   { dex:213, name:'단단지',       types:['bug','rock'],       base:[20,10,230,10,230,5] },
  dragalge:  { dex:691, name:'드래캄',       types:['poison','dragon'],  base:[65,75,90,97,123,44] },
  gabite:    { dex:444, name:'한바이트',     types:['dragon','ground'],  base:[68,90,65,50,55,82], nfe:true },
  goomy:     { dex:704, name:'미끄메라',     types:['dragon'],           base:[45,50,35,55,75,40], nfe:true },
  lucario:   { dex:448, name:'루카리오',   types:['fighting','steel'],   base:[70,110,70,115,70,90] },
  coalossal: { dex:839, name:'석탄산',     types:['rock','fire'],        base:[110,80,120,80,90,30] },
  gengar:    { dex:94,  name:'팬텀',       types:['ghost','poison'],     base:[60,65,60,130,75,110] },
  arcanineH: { dex:10230, name:'윈디',     types:['fire','rock'],        base:[95,115,80,95,80,90], ref:'HISUI_ARCANINE' },   // 히스이 모습. 그림·울음소리 번호가 10230
  salamence: { dex:373, name:'보만다',     types:['dragon','flying'],    base:[95,135,80,110,80,100] },
  whimsicott:{ dex:547, name:'엘풍',       types:['grass','fairy'],      base:[60,67,85,77,75,116] },
  gyarados:  { dex:130, name:'갸라도스',   types:['water','flying'],     base:[95,125,79,60,100,81] },
  seismitoad:{ dex:537, name:'두빅굴',     types:['water','ground'],     base:[105,95,75,85,75,74] },
  incineroar:{ dex:727, name:'어흥염',     types:['fire','dark'],        base:[95,115,90,80,90,60] },
  rotomWash: { dex:10009, name:'워시로토무', types:['electric','water'], base:[50,65,107,105,107,86], ref:'ROTOM', form:'wash' },   // 그림·울음소리 번호가 10009
  mamoswine: { dex:473, name:'맘모꾸리',   types:['ice','ground'],       base:[110,130,80,70,60,80] },
  kingambit: { dex:983, name:'대도각참',   types:['dark','steel'],       base:[100,135,120,60,85,50] },
  gliscor:   { dex:472, name:'글라이온',   types:['ground','flying'],    base:[75,95,125,45,75,95] },
  dragapult: { dex:887, name:'드래펄트',   types:['dragon','ghost'],     base:[88,120,75,100,75,142] },
  toxtricity:{ dex:849, name:'스트린더',   types:['electric','poison'],  base:[75,98,70,114,70,75] },
  tyranitar: { dex:248, name:'마기라스',   types:['rock','dark'],        base:[100,134,110,95,100,61] },
  darmanitan:{ dex:555, name:'불비달마',   types:['fire'],               base:[105,140,55,30,55,95] },
  hariyama:  { dex:297, name:'하리뭉',     types:['fighting'],           base:[144,120,60,40,60,50] },
  gallade:   { dex:475, name:'엘레이드',   types:['psychic','fighting'], base:[68,125,65,65,115,80] },
  ursaring:  { dex:217, name:'링곰',       types:['normal'],             base:[90,130,75,75,75,55], nfe:true },
  lycanroc:  { dex:745, name:'루가루암',   types:['rock'],               base:[75,115,65,55,65,112] },   // 한낮의 모습
  amoonguss: { dex:591, name:'뽀록나',     types:['grass','poison'],     base:[114,85,70,85,80,30] },
  breloom:   { dex:286, name:'버섯모',     types:['grass','fighting'],   base:[60,130,80,60,60,70] },
  toxapex:   { dex:748, name:'더시마사리', types:['poison','water'],     base:[50,63,152,53,142,35] },
  clodsire:  { dex:980, name:'토오',       types:['poison','ground'],    base:[130,75,60,45,100,20] },
  florges:   { dex:671, name:'플라제스',   types:['fairy'],              base:[78,65,68,112,154,75] },
  roserade:  { dex:407, name:'로즈레이드', types:['grass','poison'],     base:[60,70,65,125,105,90] },
  dusclops:  { dex:356, name:'미라몽',       types:['ghost'],            base:[40,70,130,60,130,25], nfe:true },
  hatterene: { dex:858, name:'브리무음',     types:['psychic','fairy'],  base:[57,90,95,136,103,29] },
  lunatone:  { dex:337, name:'루나톤',       types:['rock','psychic'],   base:[90,55,65,95,85,70] },
  celebi:    { dex:251, name:'세레비',       types:['psychic','grass'],  base:[100,100,100,100,100,100] },
  nihilego:  { dex:793, name:'텅비드',       types:['rock','poison'],    base:[109,53,47,127,131,103] },
  wigglytuff:{ dex:40,  name:'푸크린',       types:['normal','fairy'],   base:[140,70,45,85,50,45] },
  jumpluff:  { dex:189, name:'솜솜코',       types:['grass','flying'],   base:[75,55,70,55,95,110] },
  decidueye: { dex:724, name:'모크나이퍼',   types:['grass','ghost'],    base:[78,107,75,100,100,70] },
  ariados:   { dex:168, name:'아리아도스',   types:['bug','poison'],     base:[70,90,70,60,70,40] },
  octillery: { dex:224, name:'대포무노',     types:['water'],            base:[75,105,75,105,75,45] },
  tsareena:  { dex:763, name:'달코퀸',       types:['grass'],            base:[72,120,98,50,98,72] },
  noctowl:   { dex:164, name:'야부엉',       types:['normal','flying'],  base:[100,50,50,86,96,70] },
  gothitelle:{ dex:576, name:'고디모아젤',   types:['psychic'],          base:[70,55,95,95,110,65] },
  boltund:   { dex:836, name:'펄스멍',       types:['electric'],         base:[69,90,60,90,60,121] },
  vaporeon:  { dex:134, name:'샤미드',       types:['water'],            base:[130,65,60,110,95,65] },
  jolteon:   { dex:135, name:'쥬피썬더',     types:['electric'],         base:[65,65,60,110,95,130] },
  flareon:   { dex:136, name:'부스터',       types:['fire'],             base:[65,130,60,95,110,65] },
  espeon:    { dex:196, name:'에브이',       types:['psychic'],          base:[65,65,60,130,95,110] },
  leafeon:   { dex:470, name:'리피아',       types:['grass'],            base:[65,110,130,60,65,95] },
  glaceon:   { dex:471, name:'글레이시아',   types:['ice'],              base:[65,60,110,130,95,65] },
  sylveon:   { dex:700, name:'님피아',       types:['fairy'],            base:[95,65,65,110,130,60] },
  umbreon:  { dex:197, name:'블래키',   types:['dark'],              base:[95,65,110,60,130,65] },
  ampharos: { dex:181, name:'전룡',     types:['electric'],          base:[90,75,85,115,90,55] },
  greninja:  { dex:658, name:'개굴닌자',     types:['water','dark'],     base:[72,95,67,103,71,122] },
  hydreigon: { dex:635, name:'삼삼드래',     types:['dark','dragon'],    base:[92,105,90,125,90,98] },
  lilligantH:{ dex:10237, name:'드레디어', types:['grass','fighting'], base:[70,105,75,50,75,105], ref:'HISUI_LILLIGANT' },   // 히스이 모습. 그림·울음소리 번호가 10237
  aromatisse:{ dex:683, name:'프레프티르',   types:['fairy'],            base:[101,72,72,99,89,29] },
  audino:    { dex:531, name:'다부니',       types:['normal'],           base:[103,60,86,60,86,50] },
  aurorus:   { dex:699, name:'아마루르가',   types:['rock','ice'],       base:[123,77,72,99,92,58] },
  abomasnow: { dex:460, name:'눈설왕',       types:['grass','ice'],      base:[90,92,75,92,85,60] },
  marshadow: { dex:802, name:'마샤도',       types:['fighting','ghost'], base:[90,125,80,90,90,125] },
  garchomp:  { dex:445, name:'한카리아스',   types:['dragon','ground'],  base:[108,130,95,80,85,102] },
  raticateA: { dex:10092, name:'레트라',     types:['dark','normal'],    base:[75,71,70,40,80,77], ref:'ALOLA_RATICATE' },   // 알로라 모습. 그림·울음소리 번호가 10092
  toxicroak: { dex:454, name:'독개굴',       types:['poison','fighting'],base:[83,106,65,86,65,85] },
  annihilape:{ dex:979, name:'저승갓숭',     types:['fighting','ghost'], base:[110,115,80,50,90,90] },
  salazzle:  { dex:758, name:'엔니괴네',     types:['poison','fire'],    base:[68,64,60,111,60,117] },
  blissey:   { dex:242, name:'해피너스',     types:['normal'],           base:[255,10,10,75,135,55] },
  swanna:    { dex:581, name:'스완나',       types:['water','flying'],   base:[75,87,63,87,63,98] },
  murkrow:   { dex:198, name:'니로우',       types:['dark','flying'],    base:[60,85,42,85,42,91], nfe:true },
  honchkrow: { dex:430, name:'돈크로우',     types:['dark','flying'],    base:[100,125,52,105,52,71] },
  grimmsnarl:{ dex:861, name:'오롱털',       types:['dark','fairy'],     base:[95,120,65,95,75,60] },
  spiritomb: { dex:442, name:'화강돌',       types:['ghost','dark'],     base:[50,92,108,92,108,35] },
  zoroarkH:  { dex:10239, name:'조로아크',   types:['normal','ghost'],   base:[55,100,60,125,60,110], ref:'HISUI_ZOROARK' },   // 히스이 모습. 그림·울음소리 번호가 10239
  scraggy:   { dex:559, name:'곤율랭',       types:['dark','fighting'],  base:[50,75,70,35,70,48], nfe:true },   // 곤율랭은 559번(Scraggy). 예전엔 675번 부란다 자료를 잘못 붙였었음
  weavile:   { dex:461, name:'포푸니라',     types:['dark','ice'],       base:[70,120,65,45,85,125] },
  rookidee:  { dex:821, name:'파라꼬',       types:['flying'],           base:[38,47,35,33,35,57], nfe:true },
  chandelure:{ dex:609, name:'샹델라',       types:['ghost','fire'],     base:[60,55,90,145,90,80] },
  talonflame:{ dex:663, name:'파이어로',     types:['fire','flying'],    base:[78,81,71,74,69,126] },
  torracat:  { dex:726, name:'냐오히트',     types:['fire'],             base:[65,85,50,80,50,90], nfe:true },
  marowakA:  { dex:10115, name:'텅구리',     types:['fire','ghost'],     base:[60,80,110,50,80,45], ref:'ALOLA_MAROWAK' },   // 알로라 모습. 그림·울음소리 번호가 10115
  weezingG:  { dex:10167, name:'또도가스',   types:['poison','fairy'],   base:[65,90,120,85,70,60], ref:'GALAR_WEEZING' },   // 갈라르 모습. 번호 10167
  typhlosionH:{ dex:10233, name:'블레이범',  types:['fire','ghost'],     base:[73,84,78,119,85,95], ref:'HISUI_TYPHLOSION' },   // 히스이 모습. 번호 10233
  houndoom:  { dex:229, name:'헬가',         types:['dark','fire'],      base:[75,90,50,110,80,95] },
  ceruledge: { dex:937, name:'파라블레이즈', types:['fire','ghost'],     base:[75,125,80,60,100,85] },
  aegislash: { dex:681, name:'킬가르도',     types:['steel','ghost'],    base:[60,50,140,50,140,60], alt:{base:[60,140,50,140,50,60],on:'블레이드폼',off:'실드폼'} },
  froslass:  { dex:478, name:'눈여아',       types:['ice','ghost'],      base:[70,80,70,80,70,110] },
  minior:    { dex:774, name:'메테노',       types:['rock','flying'],    base:[60,60,100,60,100,60], alt:{base:[60,100,60,100,60,120],on:'코어의모습',off:'유성의모습'} },
  clefable:  { dex:36,  name:'픽시',         types:['fairy'],            base:[95,70,73,95,90,60] },
  cosmog:    { dex:789, name:'코스모그',     types:['psychic'],          base:[43,29,31,29,31,37], nfe:true },
  bronzong:  { dex:437, name:'동탁군',       types:['steel','psychic'],  base:[67,89,116,79,116,33] },
  gholdengo: { dex:1000, name:'타부자고',     types:['steel','ghost'],    base:[87,60,95,133,91,84] },
  corviknight:{ dex:823, name:'아머까오',     types:['flying','steel'],   base:[98,87,105,53,85,67] },
  zoroark:   { dex:571, name:'조로아크',     types:['dark'],             base:[60,105,60,120,60,105] },
  cosmoem:   { dex:790, name:'코스모움',     types:['psychic'],          base:[43,29,131,29,131,37], nfe:true, fewMoves:true },   // 실제로 배우는 기술이 코스믹파워·순간이동(코스모그 때 튀어오르기)뿐이라 4개 미만 허용
  beheeyem:  { dex:606, name:'벰크',         types:['psychic'],          base:[75,75,75,125,95,40] },
  lunala:    { dex:792, name:'루나아라',     types:['psychic','ghost'],  base:[137,113,89,137,107,97] },
  deoxys:    { dex:386, name:'테오키스',     types:['psychic'],          base:[50,150,50,150,50,150] },
  eevee:     { dex:133, name:'이브이',       types:['normal'],           base:[55,55,50,45,65,55], nfe:true },
  yamper:    { dex:835, name:'멍파치',       types:['electric'],         base:[59,45,50,40,50,26], nfe:true },
  drifblim:  { dex:426, name:'둥실라이드',     types:['ghost','flying'],   base:[150,80,44,90,54,80] },
  emolga:    { dex:587, name:'에몽가',       types:['electric','flying'],base:[55,75,60,75,60,103] },
  corvisquire:{ dex:822, name:'파크로우',    types:['flying'],           base:[68,67,55,43,55,77], nfe:true },
  zorua:     { dex:570, name:'조로아',       types:['dark'],             base:[40,65,40,80,40,65], nfe:true },
  mimikyu:   { dex:778, name:'따라큐',       types:['ghost','fairy'],    base:[55,90,80,50,105,96] },
  klefki:    { dex:707, name:'클레피',       types:['steel','fairy'],    base:[57,80,91,80,87,75] },
  banette:   { dex:354, name:'다크펫',       types:['ghost'],            base:[64,115,65,83,63,65] },
  chimecho:  { dex:358, name:'치렁',         types:['psychic'],          base:[75,50,80,95,90,65] },
  gimmighoul:{ dex:999, name:'모으령',       types:['ghost'],            base:[45,30,70,75,70,10], nfe:true },
  gardevoir: { dex:282, name:'가디안',       types:['psychic','fairy'],  base:[68,65,65,125,115,80] },
  altaria:   { dex:334, name:'파비코리',     types:['dragon','flying'],  base:[75,70,90,70,105,80] },
  chatot:    { dex:441, name:'페라페',       types:['normal','flying'],  base:[76,65,45,92,42,91] },
  lapras:    { dex:131, name:'라프라스',     types:['water','ice'],      base:[130,85,80,85,95,60] },
  meloetta:  { dex:648, name:'메로엣타',     types:['normal','psychic'], base:[100,77,77,128,128,90], alt:{base:[100,128,90,77,77,128],types:['normal','fighting'],on:'스텝폼',off:'보이스폼'} },
  dragonite: { dex:149, name:'망나뇽',       types:['dragon','flying'],  base:[91,134,95,100,100,80] },
  togekiss:  { dex:468, name:'토게키스',     types:['fairy','flying'],   base:[85,50,95,120,115,80] },
  pelipper:  { dex:279, name:'패리퍼',       types:['water','flying'],   base:[60,50,100,95,70,65] },
  swampert:  { dex:260, name:'대짱이',       types:['water','ground'],   base:[100,110,90,85,90,60] },
  quagsire:  { dex:195, name:'누오',         types:['water','ground'],   base:[95,85,85,65,65,35] },
  golisopod: { dex:768, name:'갑주무사',     types:['bug','water'],      base:[75,125,140,60,90,40] },
  azumarill: { dex:184, name:'마릴리',       types:['water','fairy'],    base:[100,50,80,60,80,50] },
  wishiwashi:{ dex:746, name:'약어리',       types:['water'],            base:[45,20,20,25,25,40], alt:{base:[45,140,130,140,135,30],on:'군집의모습',off:'단독의모습'} },
  corsola:   { dex:222, name:'코산호',       types:['water','rock'],     base:[65,55,95,65,95,35] },
  primarina: { dex:730, name:'누리레느',     types:['water','fairy'],    base:[80,74,74,126,116,60] },
  inteleon:  { dex:818, name:'인텔리레온',   types:['water'],            base:[70,85,65,125,65,120] },
  milotic:   { dex:350, name:'밀로틱',       types:['water'],            base:[95,60,79,100,125,81] },
  kingdra:   { dex:230, name:'킹드라',       types:['water','dragon'],   base:[75,95,95,95,95,85] },
};

/* 기술: cat p=물리 s=특수 x=변화 / acc 0=반드시 명중 / spread foes=상대 전체, all=아군 포함 / desc는 선택 화면 아래 띠에 나오는 설명 */
const M = (name,type,cat,pow,acc,pp,extra) => Object.assign({name,type,cat,pow,acc,pp,pri:0},extra);
const MOVES = {
  foulPlay:    M('속임수','dark','p',95,100,15,{useTargetAtk:true,desc:'상대의 공격력으로 때린다.'}),
  toxic:       M('맹독','poison','x',0,90,10,{status:'tox',desc:'맹독에 걸리게 한다. 턴마다 피해가 커진다.'}),
  moonlight:   M('달의불빛','fairy','x',0,0,5,{heal:.5,sun:true,self:true,desc:'HP를 절반 회복한다. 비가 오면 1/4만 회복한다.'}),
  synthesis:   M('광합성','grass','x',0,0,5,{heal:.5,sun:true,self:true,desc:'HP를 절반 회복한다. 비가 오면 1/4만 회복한다.'}),
  roost:       M('날개쉬기','flying','x',0,0,5,{heal:.5,self:true,desc:'HP를 절반 회복한다.'}),
  rest:        M('잠자기','psychic','x',0,0,5,{rest:true,self:true,desc:'HP와 상태이상을 모두 회복하고 2턴 동안 잔다.'}),
  protect:     M('방어','normal','x',0,0,5,{protect:true,self:true,pri:4,desc:'그 턴의 공격을 막는다. 연달아 쓰면 실패하기 쉽다.'}),
  dragonDance: M('용의춤','dragon','x',0,0,20,{self:true,boost:{atk:1,spe:1},desc:'공격과 스피드가 오른다.'}),
  willOWisp:   M('도깨비불','fire','x',0,85,15,{status:'brn',desc:'화상을 입힌다. 물리 피해가 절반이 된다.'}),
  thunderWave: M('전기자석파','electric','x',0,90,20,{status:'par',desc:'마비시킨다. 스피드가 절반이 된다.'}),
  sleepPowder: M('수면가루','grass','x',0,75,15,{status:'slp',powder:true,desc:'잠들게 한다. 풀타입에게는 효과가 없다.'}),
  shadowBall:  M('섀도볼','ghost','s',80,100,15,{sec:{ch:20,drop:{spd:-1}},desc:'가끔 특수방어를 떨어뜨린다.'}),
  sludgeBomb:  M('오물폭탄','poison','s',90,100,10,{sec:{ch:30,status:'psn'},desc:'가끔 독에 걸리게 한다.'}),
  thunderbolt: M('10만볼트','electric','s',90,100,15,{sec:{ch:10,status:'par'},desc:'가끔 마비시킨다.'}),
  auraSphere:  M('파동탄','fighting','s',80,0,20,{desc:'반드시 명중한다.'}),
  flashCannon: M('러스터캐논','steel','s',80,100,10,{sec:{ch:10,drop:{spd:-1}},desc:'가끔 특수방어를 떨어뜨린다.'}),
  darkPulse:   M('악의파동','dark','s',80,100,15,{sec:{ch:20,flinch:true},desc:'가끔 풀죽게 한다.'}),
  extremeSpeed:M('신속','normal','p',80,100,5,{pri:2,desc:'반드시 먼저 공격하기 쉽다.'}),
  quickAttack: M('전광석화','normal','p',40,100,30,{pri:1,desc:'먼저 공격하기 쉽다.'}),
  flamethrower:M('화염방사','fire','s',90,100,15,{sec:{ch:10,status:'brn'},desc:'가끔 화상을 입힌다.'}),
  heatWave:    M('열풍','fire','s',95,90,10,{thaws:true,spread:'foes',sec:{ch:10,status:'brn'},desc:'상대 모두를 공격한다. 가끔 화상을 입힌다.'}),
  airSlash:    M('에어슬래시','flying','s',75,95,15,{slice:true,sec:{ch:30,flinch:true},desc:'가끔 풀죽게 한다.'}),
  dragonPulse: M('용의파동','dragon','s',85,100,10,{desc:'강한 충격파로 공격한다.'}),
  waterfall:   M('폭포오르기','water','p',80,100,15,{contact:true,sec:{ch:20,flinch:true},desc:'가끔 풀죽게 한다.'}),
  iceFang:     M('얼음엄니','ice','p',65,95,15,{contact:true,sec:{ch:10,status:'frz'},sec2:{ch:10,flinch:true},desc:'가끔 얼리거나 풀죽게 한다.'}),
  earthquake:  M('지진','ground','p',100,100,10,{spread:'all',desc:'2대2에서는 같은 편도 맞는다.'}),
  powerGem:    M('파워젬','rock','s',80,100,20,{desc:'보석 같은 빛으로 공격한다.'}),
  gigaDrain:   M('기가드레인','grass','s',75,100,10,{drain:.5,desc:'준 피해의 절반만큼 회복한다.'}),
  bodySlam:    M('누르기','normal','p',85,100,15,{contact:true,sec:{ch:30,status:'par'},desc:'가끔 마비시킨다.'}),
  crunch:      M('깨물어부수기','dark','p',80,100,15,{contact:true,bite:true,sec:{ch:20,drop:{def:-1}},desc:'가끔 방어를 떨어뜨린다.'}),
  dragonClaw:  M('드래곤클로','dragon','p',80,100,15,{slice:true,contact:true,desc:'날카로운 발톱으로 공격한다.'}),
  aerialAce:   M('제비반환','flying','p',60,0,20,{contact:true,desc:'반드시 명중한다.'}),
  surf:        M('파도타기','water','s',90,100,15,{spread:'all',desc:'2대2에서는 같은 편도 맞는다.'}),
  iceBeam:     M('냉동빔','ice','s',90,100,10,{sec:{ch:10,status:'frz'},desc:'가끔 얼린다.'}),
  earthPower:  M('대지의힘','ground','s',90,100,10,{sec:{ch:10,drop:{spd:-1}},desc:'가끔 특수방어를 떨어뜨린다.'}),
  waterShuriken:M('물수리검','water','s',15,100,20,{pri:1,hits:[2,5],aiMul:3,desc:'먼저 공격하기 쉽고, 2~5번 연달아 맞힌다.'}),
  sludgeWave:  M('오물웨이브','poison','s',95,100,10,{spread:'all',sec:{ch:10,status:'psn'},desc:'2대2에서는 같은 편도 맞는다. 가끔 독에 걸리게 한다.'}),
  snarl:       M('바크아웃','dark','s',55,95,15,{spread:'foes',sound:true,sec:{ch:100,drop:{spa:-1}},desc:'상대 모두를 공격하고 특수공격을 떨어뜨린다.'}),
  dracoMeteor: M('용성군','dragon','s',130,90,5,{after:{spa:-2},desc:'강력하지만 쓰고 나면 특수공격이 크게 떨어진다.'}),
  makeItRain:  M('골드러시','steel','s',120,95,5,{spread:'foes',after:{spa:-2},desc:'상대 모두를 공격한다. 쓰고 나면 특수공격이 크게 떨어진다.'}),
  overheat:    M('오버히트','fire','s',130,90,5,{thaws:true,after:{spa:-2},desc:'강력하지만 쓰고 나면 특수공격이 크게 떨어진다.'}),
  knockOff:    M('탁쳐서떨구기','dark','p',65,100,20,{desc:'도구를 가진 상대에게 1.5배. 도구를 떨어뜨린다.'}),
  drainPunch:  M('드레인펀치','fighting','p',75,100,10,{drain:.5,desc:'준 피해의 절반만큼 회복한다.'}),
  bitterBlade: M('원념의칼','fire','p',90,100,10,{slice:true,drain:.5,desc:'준 피해의 절반만큼 회복한다.'}),
  taunt:       M('도발','dark','x',0,100,20,{taunt:true,desc:'한동안 공격 기술만 쓰게 만든다.'}),
  rockTomb:    M('암석봉인','rock','p',60,95,15,{sec:{ch:100,drop:{spe:-1}},desc:'상대의 스피드를 떨어뜨린다.'}),
  highHorsepower: M('10만마력','ground','p',95,95,10,{contact:true,desc:'온몸의 힘으로 들이받는다.'}),
  xScissor:    M('시저크로스','bug','p',80,100,15,{contact:true,slice:true,desc:'낫을 가위처럼 교차해 벤다.'}),
  tailSlap:    M('스위프뺨치기','normal','p',25,85,10,{contact:true,hits:[2,5],desc:'2~5번 연달아 꼬리로 때린다.'}),
  tripleAxel:  M('트리플악셀','ice','p',20,90,10,{axel:true,aiMul:5.4,desc:'3번 연달아 찬다. 맞을수록 강해지고, 빗나가면 멈춘다.'}),
  iceShard:    M('얼음뭉치','ice','p',40,100,30,{pri:1,desc:'보통 기술보다 먼저 공격한다.'}),
  iceSpinner:  M('아이스스피너','ice','p',80,100,15,{contact:true,clearTerrain:true,desc:'필드를 없앤다.'}),
  shadowSneak: M('야습','ghost','p',40,100,30,{pri:1,desc:'보통 기술보다 먼저 공격한다.'}),
  throatChop:  M('지옥찌르기','dark','p',80,100,15,{chop:true,desc:'맞은 상대는 2턴 동안 소리 기술을 쓸 수 없다.'}),
  poisonJab:   M('독찌르기','poison','p',80,100,20,{sec:{ch:30,status:'psn'},desc:'가끔 독에 걸리게 한다.'}),
  nightShade:  M('나이트헤드','ghost','s',-1,100,15,{fixed:true,desc:'자기 레벨만큼 피해를 준다.'}),
  tropKick:    M('트로피컬킥','grass','p',85,100,15,{contact:true,sec:{ch:100,drop:{atk:-1}},desc:'상대의 공격을 떨어뜨린다.'}),
  hypnosis:    M('최면술','psychic','x',0,60,20,{status:'slp',desc:'잠들게 한다.'}),
  seismicToss: M('지구던지기','fighting','p',-1,100,20,{contact:true,fixed:true,desc:'자기 레벨만큼 피해를 준다. 상대가 단단해도 똑같다.'}),
  softBoiled:  M('알낳기','normal','x',0,0,5,{heal:.5,self:true,desc:'HP를 절반 회복한다.'}),
  axeKick:     M('발꿈치찍기','fighting','p',120,90,10,{contact:true,crash:true,sec:{ch:30,conf:true},desc:'가끔 혼란에 빠뜨린다. 빗나가면 자기가 최대 HP의 절반을 잃는다.'}),
  victoryDance:M('승리의춤','fighting','x',0,0,10,{self:true,boost:{atk:1,def:1,spe:1},desc:'공격·방어·스피드가 오른다.'}),
  helpingHand: M('도우미','normal','x',0,0,20,{self:true,help:true,pri:5,desc:'2대2에서 그 턴 같은 편 기술의 위력을 1.5배로 올린다.'}),
  ragePowder:  M('분노가루','bug','x',0,0,20,{self:true,follow:'powder',powder:true,pri:2,desc:'2대2에서 그 턴의 상대 공격을 자기에게 끌어온다. 풀 타입의 공격은 끌어오지 못한다.'}),
  crossPoison: M('크로스포이즌','poison','p',70,100,20,{slice:true,contact:true,highCrit:1,sec:{ch:10,status:'psn'},desc:'급소에 맞기 쉽다. 가끔 독에 걸리게 한다.'}),
  nightSlash:  M('깜짝베기','dark','p',70,100,20,{slice:true,contact:true,highCrit:1,desc:'급소에 맞기 쉽다.'}),
  partingShot: M('막말내뱉기','dark','x',0,100,20,{sound:true,drop:{atk:-1,spa:-1},pivot:true,desc:'상대의 공격과 특수공격을 떨어뜨리고 다른 포켓몬과 교체한다.'}),
  uTurn:       M('유턴','bug','p',70,100,20,{pivot:true,desc:'공격한 뒤 다른 포켓몬과 교체한다.'}),
  braveBird:   M('브레이브버드','flying','p',120,100,15,{recoil:.33,desc:'강력하지만 준 피해의 1/3을 반동으로 받는다.'}),
  shadowBone:  M('섀도본','ghost','p',85,100,10,{sec:{ch:20,drop:{def:-1}},desc:'가끔 방어를 떨어뜨린다.'}),
  strangeSteam:M('원더스팀','fairy','s',90,95,10,{sec:{ch:20,conf:true},desc:'가끔 혼란에 빠뜨린다.'}),
  eruption:    M('분화','fire','s',150,100,5,{eruption:true,spread:'foes',desc:'상대 모두를 공격한다. 자기 HP가 적을수록 위력이 떨어진다.'}),
  focusBlast:  M('기합구슬','fighting','s',120,70,5,{sec:{ch:10,drop:{spd:-1}},desc:'잘 빗나가지만 강하다. 가끔 특수방어를 떨어뜨린다.'}),
  flareBlitz:  M('플레어드라이브','fire','p',120,100,15,{thaws:true,recoil:.33,sec:{ch:10,status:'brn'},desc:'강력하지만 준 피해의 1/3을 반동으로 받는다. 10% 확률로 화상.'}),
  closeCombat: M('인파이트','fighting','p',120,100,5,{after:{def:-1,spd:-1},desc:'강력하지만 방어와 특수방어가 떨어진다.'}),
  energyBall:  M('에너지볼','grass','s',90,100,10,{sec:{ch:10,drop:{spd:-1}},desc:'가끔 특수방어를 떨어뜨린다.'}),
  icyWind:     M('얼다바람','ice','s',55,95,15,{spread:'foes',sec:{ch:100,drop:{spe:-1}},desc:'상대 모두를 공격하고 스피드를 떨어뜨린다.'}),
  tailwind:    M('순풍','flying','x',0,0,15,{self:true,wind:true,desc:'4턴 동안 우리 편의 스피드가 2배가 된다.'}),
  nastyPlot:   M('나쁜음모','dark','x',0,0,20,{self:true,boost:{spa:2},desc:'특수공격이 크게 오른다.'}),
  swordsDance: M('칼춤','normal','x',0,0,20,{self:true,boost:{atk:2},desc:'공격이 크게 오른다.'}),
  kingsShield: M('킹실드','steel','x',0,0,5,{protect:'king',self:true,pri:4,desc:'공격 기술을 막는다. 접촉한 상대는 공격이 떨어진다.'}),
  destinyBond: M('길동무','ghost','x',0,0,5,{self:true,bond:true,desc:'다음 행동 전에 쓰러지면 쓰러뜨린 상대도 함께 쓰러진다.'}),
  shellSmash:  M('껍질깨기','normal','x',0,0,15,{self:true,boost:{atk:2,spa:2,spe:2,def:-1,spd:-1},desc:'공격·특공·스피드가 크게 오르고 방어·특방이 떨어진다.'}),
  acrobatics:  M('애크러뱃','flying','p',55,100,15,{desc:'도구가 없으면 위력이 2배가 된다.'}),
  rockSlide:   M('스톤샤워','rock','p',75,95,10,{spread:'foes',sec:{ch:20,flinch:true},desc:'상대 모두를 공격한다. 가끔 풀죽게 한다.'}),
  moongeistBeam: M('섀도레이','ghost','s',100,100,5,{noAbil:true,desc:'상대의 특성을 무시하고 공격한다.'}),
  moonblast:   M('문포스','fairy','s',95,100,15,{sec:{ch:10,drop:{spa:-1}},desc:'가끔 특수공격을 떨어뜨린다.'}),
  cosmicPower: M('코스믹파워','psychic','x',0,0,20,{self:true,boost:{def:1,spd:1},desc:'방어와 특수방어가 오른다.'}),
  calmMind:    M('명상','psychic','x',0,0,20,{self:true,boost:{spa:1,spd:1},desc:'특수공격과 특수방어가 오른다.'}),
  splash:      M('튀어오르기','normal','x',0,0,40,{self:true,nothing:true,desc:'튀어오른다. 아무 일도 일어나지 않는다.'}),
  teleport:    M('순간이동','psychic','x',0,0,20,{self:true,pivot:true,pri:-6,desc:'턴 마지막에 다른 포켓몬과 교체한다.'}),
  psychoBoost: M('사이코부스트','psychic','s',140,90,5,{after:{spa:-2},desc:'강력하지만 쓰고 나면 특수공격이 크게 떨어진다.'}),
  doubleEdge:  M('이판사판태클','normal','p',120,100,15,{recoil:.33,desc:'강력하지만 준 피해의 1/3을 반동으로 받는다.'}),
  bite:        M('물기','dark','p',60,100,25,{bite:true,sec:{ch:30,flinch:true},desc:'가끔 풀죽게 한다.'}),
  charm:       M('애교부리기','fairy','x',0,100,20,{drop:{atk:-2},desc:'상대의 공격을 크게 떨어뜨린다.'}),
  spark:       M('스파크','electric','p',65,100,20,{sec:{ch:30,status:'par'},desc:'가끔 마비시킨다.'}),
  thunderFang: M('번개엄니','electric','p',65,95,15,{contact:true,bite:true,sec:{ch:10,status:'par',flinch:true},desc:'가끔 마비시키거나 풀죽게 한다.'}),
  fireFang:    M('불꽃엄니','fire','p',65,95,15,{contact:true,bite:true,sec:{ch:10,status:'brn',flinch:true},desc:'가끔 화상을 입히거나 풀죽게 한다.'}),
  psychicFangs:M('사이코팽','psychic','p',85,100,10,{contact:true,bite:true,desc:'단단한 이빨로 문다.'}),
  nuzzle:      M('볼부비부비','electric','p',20,100,20,{sec:{ch:100,status:'par'},desc:'반드시 마비시킨다.'}),
  playRough:   M('치근거리기','fairy','p',90,90,10,{sec:{ch:10,drop:{atk:-1}},desc:'가끔 공격을 떨어뜨린다.'}),
  voltSwitch:  M('볼트체인지','electric','s',70,100,20,{pivot:true,desc:'공격한 뒤 다른 포켓몬과 교체한다.'}),
  cottonGuard: M('코튼가드','grass','x',0,0,10,{self:true,boost:{def:3},desc:'방어가 아주 크게 오른다.'}),
  shadowClaw:  M('섀도크루','ghost','p',70,100,15,{slice:true,highCrit:1,desc:'급소에 맞기 쉽다.'}),
  reflect:     M('리플렉터','psychic','x',0,0,20,{self:true,screen:'p',desc:'5턴 동안 우리 편이 받는 물리 피해를 줄인다.'}),
  lightScreen: M('빛의장막','psychic','x',0,0,30,{self:true,screen:'s',desc:'5턴 동안 우리 편이 받는 특수 피해를 줄인다.'}),
  dazzlingGleam:M('매지컬샤인','fairy','s',80,100,10,{spread:'foes',desc:'상대 모두를 공격한다.'}),
  psychic:     M('사이코키네시스','psychic','s',90,100,10,{sec:{ch:10,drop:{spd:-1}},desc:'가끔 특수방어를 떨어뜨린다.'}),
  astonish:    M('놀래키기','ghost','p',30,100,15,{sec:{ch:30,flinch:true},desc:'가끔 풀죽게 한다.'}),
  chatter:     M('수다','flying','s',65,100,20,{sound:true,sec:{ch:100,conf:true},desc:'맞은 상대를 혼란에 빠뜨린다.'}),
  kowtowCleave:M('엎드려베기','dark','p',85,0,10,{slice:true,contact:true,desc:'반드시 맞는다.'}),
  suckerPunch: M('기습','dark','p',70,100,5,{contact:true,pri:1,sucker:true,desc:'먼저 공격한다. 상대가 공격하려 할 때만 성공한다.'}),
  ironHead:    M('아이언헤드','steel','p',80,100,15,{contact:true,sec:{ch:20,flinch:true},desc:'가끔 상대를 풀죽게 한다.'}),
  overdrive:   M('오버드라이브','electric','s',80,100,10,{sound:true,spread:'foes',desc:'상대 모두를 공격하는 소리 기술.'}),
  boomburst:   M('폭음파','normal','s',140,100,10,{sound:true,spread:'all',desc:'자기 말고 모두를 공격하는 강한 소리 기술.'}),
  fakeOut:     M('속이다','normal','p',40,100,10,{contact:true,pri:3,first:true,sec:{ch:100,flinch:true},desc:'먼저 공격해 풀죽게 한다. 나온 첫 턴에만 쓸 수 있다.'}),
  psychoCut:   M('사이코커터','psychic','p',70,100,20,{highCrit:1,slice:true,desc:'급소에 맞기 쉽다.'}),
  sacredSword: M('성스러운칼','fighting','p',90,100,15,{contact:true,slice:true,ignoreStages:true,desc:'상대의 방어 능력 변화를 무시하고 벤다.'}),
  leafBlade:   M('리프블레이드','grass','p',90,100,15,{contact:true,highCrit:1,slice:true,desc:'급소에 맞기 쉽다.'}),
  facade:      M('객기','normal','p',70,100,20,{contact:true,desc:'독·마비·화상 상태면 위력이 두 배. 화상이어도 약해지지 않는다.'}),
  accelerock:  M('엑셀록','rock','p',40,100,20,{contact:true,pri:1,desc:'먼저 공격한다.'}),
  spore:       M('버섯포자','grass','x',0,100,15,{status:'slp',powder:true,desc:'상대를 반드시 잠들게 한다. 풀 타입에게는 안 통한다.'}),
  seedBomb:    M('씨폭탄','grass','p',80,100,15,{desc:'씨앗을 터뜨려 공격한다.'}),
  machPunch:   M('마하펀치','fighting','p',40,100,30,{contact:true,pri:1,desc:'먼저 공격한다.'}),
  pollenPuff:  M('꽃가루경단','bug','s',90,100,15,{allyHeal:true,desc:'상대에게는 공격, 같은 편에게 쓰면 HP를 절반 회복시킨다.'}),
  floralHealing:M('플로럴힐링','fairy','x',0,0,10,{allyHeal:true,desc:'같은 편의 HP를 절반 회복시킨다.'}),
  hyperVoice:  M('하이퍼보이스','normal','s',90,100,10,{sound:true,spread:'foes',desc:'상대 모두를 공격하는 소리 기술.'}),
  freezeDry:   M('프리즈드라이','ice','s',70,100,20,{freezeDry:true,desc:'물타입에게도 효과가 굉장하다.'}),
  relicSong:   M('옛노래','normal','s',75,100,10,{sound:true,spread:'foes',sec:{ch:10,status:'slp'},dance:true,desc:'상대 모두를 공격한다. 10% 확률로 잠듦. 메로엣타의 모습이 바뀐다.'}),
  hurricane:   M('폭풍','flying','s',110,70,10,{rainSure:true,sec:{ch:30,conf:true},desc:'비가 오면 반드시 맞는다. 가끔 혼란에 빠뜨린다.'}),
  scald:       M('열탕','water','s',80,100,15,{thaws:true,sec:{ch:30,status:'brn'},desc:'가끔 화상을 입힌다.'}),
  icePunch:    M('냉동펀치','ice','p',75,100,15,{sec:{ch:10,status:'frz'},desc:'가끔 얼린다.'}),
  mysticalFire:M('매지컬플레임','fire','s',75,100,10,{sec:{ch:100,drop:{spa:-1}},desc:'상대의 특수공격을 떨어뜨린다.'}),
  spiritBreak: M('소울크래시','fairy','p',75,100,15,{contact:true,sec:{ch:100,drop:{spa:-1}},desc:'상대의 특수공격을 떨어뜨린다.'}),
  waveCrash:   M('웨이브태클','water','p',120,100,10,{contact:true,recoil:.33,desc:'강력하지만 준 피해의 1/3을 반동으로 받는다.'}),
  lastRespects:M('성묘','ghost','p',50,100,10,{desc:'쓰러진 우리 편 한 마리마다 위력이 50씩 오른다.'}),
  flowerTrick: M('트릭플라워','grass','p',70,0,10,{alwaysCrit:true,desc:'반드시 명중하고 반드시 급소에 맞는다.'}),
  superpower:  M('엄청난힘','fighting','p',120,100,5,{contact:true,after:{atk:-1,def:-1},desc:'강력하지만 내 공격과 방어가 떨어진다.'}),
  bulletPunch: M('불릿펀치','steel','p',40,100,30,{pri:1,contact:true,punch:true,desc:'보통 기술보다 먼저 공격한다.'}),
  meteorMash:  M('코멧펀치','steel','p',90,90,10,{contact:true,punch:true,sec:{ch:20,self:{atk:1}},desc:'20% 확률로 내 공격이 1단계 올라간다.'}),
  ragingBull:  M('레이징불','normal','p',90,100,10,{contact:true,breaks:true,desc:'켄타로스의 모습에 따라 타입이 바뀐다(블레이즈종은 불꽃). 리플렉터·빛의장막을 깬다.'}),
  woodHammer:  M('우드해머','grass','p',120,100,15,{contact:true,recoil:.33,desc:'강력하지만 준 피해의 1/3을 반동으로 받는다.'}),
  grassyGlide: M('그래스슬라이더','grass','p',55,100,20,{contact:true,desc:'그래스필드에서는 보통 기술보다 먼저 공격한다.'}),
  slackOff:    M('태만함','normal','x',0,0,5,{heal:.5,self:true,desc:'HP를 절반 회복한다.'}),
  bellyDrum:   M('배북','normal','x',0,0,10,{self:true,drum:true,boost:{atk:6},desc:'HP를 절반 깎아 공격을 최대로 올린다. HP가 절반 이하면 실패한다.'}),
  weatherBall: M('웨더볼','normal','s',50,100,10,{desc:'햇살이면 불꽃 타입, 비면 물 타입이 되고 위력이 2배가 된다.'}),
  recover:     M('HP회복','normal','x',0,0,5,{heal:.5,self:true,desc:'HP를 절반 회복한다.'}),
  firstImpression:M('만나자마자','bug','p',100,100,10,{pri:2,first:true,desc:'먼저 공격한다. 나온 첫 턴에만 쓸 수 있다.'}),
  aquaJet:     M('아쿠아제트','water','p',40,100,20,{pri:1,desc:'보통 기술보다 먼저 공격한다.'}),
  leechLife:   M('흡혈','bug','p',80,100,10,{drain:.5,desc:'준 피해의 절반만큼 회복한다.'}),
  snipeShot:   M('노려맞히기','water','s',85,100,15,{highCrit:1,desc:'급소에 맞기 쉽다.'}),
  hydroPump:   M('하이드로펌프','water','s',110,80,5,{desc:'강력하지만 빗나가기 쉽다.'}),
  struggle:    M('발버둥','none','p',50,0,1,{contact:true,recoilMax:.25,desc:'쓸 수 있는 기술이 없을 때 나온다.'}),
};
// 물리 기술은 아래 목록만 빼고 모두 접촉 기술로 처리함(접촉 여부로 특성·도구 발동과 돌진 연출이 갈림)
for (const k in MOVES) { MOVES[k].id = k; MOVES[k].contact = MOVES[k].cat==='p' && !['earthquake','rockTomb','iceShard','rockSlide','psychoCut','seedBomb','shadowBone'].includes(k); }
MOVES.extremeSpeed.desc = '대부분의 기술보다 먼저 공격한다.';
MOVES.quickAttack.desc = '보통 기술보다 먼저 공격한다.';

const ABILITIES = {
  sheerForce:['우격다짐','추가 효과가 있는 기술이 1.3배 세지는 대신 추가 효과가 없어진다.'],
  sharpness:['예리함','베는 기술이 1.5배 세진다.'],
  guts:['근성','상태 이상이면 공격이 1.5배. 화상이어도 약해지지 않는다.'],
  flowerVeil:['플라워베일','같은 편 풀 타입의 능력이 상대 때문에 떨어지지 않는다.'],
  technician:['테크니션','위력 60 이하 기술의 위력이 1.5배가 된다.'],
  roughSkin:['까칠한피부','접촉 공격을 한 상대에게 최대 HP의 1/8 피해를 준다.'],
  poisonTouch:['독수','접촉 공격을 하면 30% 확률로 상대를 독 상태로 만든다.'],
  aromaVeil:['아로마베일','자기와 같은 편이 도발에 걸리지 않는다.'],
  refrigerate:['프리즈스킨','노말 타입 기술이 얼음 타입이 되고 위력이 1.2배가 된다.'],
  soundproof:['방음','소리 기술을 받지 않는다.'],
  hustle:['의욕','공격이 1.5배가 되지만 물리 기술의 명중률이 0.8배가 된다.'],
  corrosion:['부식','독·강철 타입 포켓몬도 독 상태로 만들 수 있다.'],
  moxie:['자기과신','상대를 쓰러뜨리면 공격이 오른다.'], beastBoost:['비스트부스트','상대를 쓰러뜨리면 가장 높은 능력이 오른다.'], magicBounce:['매직미러','상대가 거는 변화 기술을 막는다.'], queenlyMajesty:['여왕의위엄','상대의 선공 기술을 받지 않는다(같은 편도).'], longReach:['원격','접촉하지 않고 공격한다.'],
  supremeOverlord:['총대장','쓰러진 같은 편 수만큼(최대 5) 기술 위력이 10%씩 오른다.'],
  poisonHeal:['포이즌힐','독 상태면 매 턴 끝에 HP를 1/8 회복한다.'],
  punkRock:['펑크록','소리 기술이 1.3배 세지고, 소리 기술에 맞으면 피해가 반으로 준다.'],
  innerFocus:['정신력','풀죽지 않고, 위협도 통하지 않는다.'],
  cursedBody:['저주받은바디','맞으면 30%로 그 기술을 잠시 봉인한다.'],
  blaze:['맹화','HP가 1/3 이하일 때 불꽃 기술이 강해진다.'],
  torrent:['급류','HP가 1/3 이하일 때 물 기술이 강해진다.'],
  overgrow:['심록','HP가 1/3 이하일 때 풀 기술이 강해진다.'], swarm:['벌레의알림','HP가 1/3 이하일 때 벌레 기술이 강해진다.'],
  intimidate:['위협','등장할 때 상대의 공격을 떨어뜨린다.'],
  static:['정전기','접촉한 상대를 30% 확률로 마비시킨다.'],
  poisonPoint:['독가시','접촉한 상대를 30% 확률로 독에 걸리게 한다.'],
  thickFat:['두꺼운지방','불꽃·얼음 기술의 피해가 절반이 된다.'],
  protean:['변환자재','쓰는 기술과 같은 타입으로 변한다.'],
  levitate:['부유','땅 기술에 맞지 않는다.'], strongJaw:['옹골찬턱','무는 기술의 위력이 1.5배가 된다.'], voltAbsorb:['축전','전기 기술을 맞으면 피해 대신 회복한다.'], pixilate:['페어리스킨','노말 기술이 페어리 타입이 되고 위력이 1.2배가 된다.'], leafGuard:['리프가드','햇살이 강할 때 상태이상에 걸리지 않는다.'], snowCloak:['스노클록','싸라기눈일 때 회피율이 오른다(이 게임에는 싸라기눈이 없음).'], sturdy:['옹골참','HP가 가득 찬 상태에서는 한 번에 쓰러지지 않는다.'],
  pickpocket:['나쁜손버릇','빈손일 때 접촉한 상대의 도구를 훔친다.'],
  unnerve:['긴장감','상대가 나무열매를 먹지 못한다.'],
  flashFire:['타오르는불꽃','불꽃 기술을 흡수해 자기 불꽃이 강해진다.'],
  galeWings:['질풍날개','HP가 가득하면 비행 기술을 먼저 쓴다.'],
  weakArmor:['깨어진갑옷','물리에 맞으면 방어는 내리고 스피드가 오른다.'],
  stanceChange:['배틀스위치','공격하면 칼, 킹실드를 쓰면 방패가 된다.'],
  shieldsDown:['리밋실드','HP가 절반이 되면 껍질이 깨져 빨라진다.'], magicGuard:['매직가드','공격 말고는 피해를 받지 않는다.'],
  unaware:['천진','상대의 능력 변화를 무시한다.'], pressure:['프레셔','상대가 쓰는 기술의 PP가 더 줄어든다.'], adaptability:['적응력','자신과 같은 타입 기술이 더 강해진다.'],
  rattled:['주눅','악·고스트·벌레 기술이나 위협을 받으면 스피드가 오른다.'], unburden:['곡예','도구가 없어지면 스피드가 2배가 된다.'], illusion:['일루전','맨 뒤 포켓몬으로 둔갑한다. 맞으면 풀린다.'],
  disguise:['탈','공격을 한 번 막아 준다.'], prankster:['짓궂은마음','변화 기술이 먼저 나간다. 악타입엔 안 통한다.'], synchronize:['싱크로','독·마비·화상을 상대에게도 옮긴다.'],
  naturalCure:['자연회복','교체하면 상태이상이 낫는다.'], waterAbsorb:['저수','물 기술을 맞으면 피해 대신 회복한다.'], sereneGrace:['하늘의은총','기술의 추가 효과가 2배로 잘 나온다.'],
  drought:['가뭄','나오면 5턴 동안 햇살이 강해진다(불꽃 강화, 물 약화).'], rockHead:['돌머리','반동 피해를 받지 않는다.'],
  multiscale:['멀티스케일','HP가 가득할 때 받는 피해가 절반이 된다.'], goodAsGold:['황금몸','상대의 변화 기술을 받지 않는다.'], shadowShield:['스펙터가드','HP가 가득할 때 받는 피해가 절반이 된다.'], drizzle:['잔비','등장하면 비가 내린다.'], emergencyExit:['위기회피','HP가 절반 이하가 되면 물러난다.'],
  hugePower:['천하장사','물리 공격력이 2배가 된다.'], schooling:['어군','HP가 1/4보다 많으면 무리를 지어 강해진다.'], regenerator:['재생력','교체하면 HP를 1/3 회복한다.'],
  liquidVoice:['촉촉보이스','소리 기술이 물타입이 된다.'], sniper:['스나이퍼','급소에 맞히면 더 큰 피해를 준다.'], competitive:['승기','상대가 능력을 낮추면 특공이 크게 오른다.'], swiftSwim:['쓱쓱','비가 오면 스피드가 2배가 된다.'],
  waterBubble:['수포','물 기술 위력 2배, 받는 불꽃 기술 피해 반감, 화상에 걸리지 않는다.'], pastelVeil:['파스텔베일','나와 같은 편 포켓몬이 독에 걸리지 않는다.'],
  neutralizingGas:['화학변화가스','필드에 있는 동안 다른 포켓몬(같은 편 포함)의 특성이 듣지 않는다.'], contrary:['심술꾸러기','능력 변화가 거꾸로 일어난다.'],
  scrappy:['배짱','노말·격투 기술이 고스트 타입에게도 맞는다. 위협에 걸리지 않는다.'],
  grassySurge:['그래스메이커','등장하면 5턴 동안 그래스필드를 만든다.'], clearBody:['클리어바디','상대가 능력을 떨어뜨리지 못한다.'],
  forecast:['기분파','햇살이면 불꽃 타입, 비면 물 타입으로 모습이 바뀐다.'], flameBody:['불꽃몸','접촉한 상대를 30% 확률로 화상 입힌다.'], gooey:['미끈미끈','접촉한 상대의 스피드를 1단계 떨어뜨린다.'],
  keenEye:['날카로운눈','명중률이 떨어지지 않고, 상대의 회피율 변화를 무시한다.'],
};

const TYPES = {
  none:['무속성','#6d6a63'], normal:['노말','#77756a'], fire:['불꽃','#c2461c'], water:['물','#2f66c4'], electric:['전기','#8a6a00'],
  grass:['풀','#3b7d2c'], ice:['얼음','#23808a'], fighting:['격투','#a82f35'], poison:['독','#8a3f9c'], ground:['땅','#8f6420'],
  flying:['비행','#5a6fb8'], psychic:['에스퍼','#c23a6b'], bug:['벌레','#687a10'], rock:['바위','#7d6c34'], ghost:['고스트','#5b4a87'],
  dragon:['드래곤','#5038c0'], dark:['악','#4f4038'], steel:['강철','#5d6b7c'], fairy:['페어리','#b34a86'],
};
/* 상성표: 공격 타입 → [효과 굉장, 효과 별로, 효과 없음] */
const CHART = {
  normal:[[],['rock','steel'],['ghost']],
  fire:[['grass','ice','bug','steel'],['fire','water','rock','dragon'],[]],
  water:[['fire','ground','rock'],['water','grass','dragon'],[]],
  electric:[['water','flying'],['electric','grass','dragon'],['ground']],
  grass:[['water','ground','rock'],['fire','grass','poison','flying','bug','dragon','steel'],[]],
  ice:[['grass','ground','flying','dragon'],['fire','water','ice','steel'],[]],
  fighting:[['normal','ice','rock','dark','steel'],['poison','flying','psychic','bug','fairy'],['ghost']],
  poison:[['grass','fairy'],['poison','ground','rock','ghost'],['steel']],
  ground:[['fire','electric','poison','rock','steel'],['grass','bug'],['flying']],
  flying:[['grass','fighting','bug'],['electric','rock','steel'],[]],
  psychic:[['fighting','poison'],['psychic','steel'],['dark']],
  bug:[['grass','psychic','dark'],['fire','fighting','poison','flying','ghost','steel','fairy'],[]],
  rock:[['fire','ice','flying','bug'],['fighting','ground','steel'],[]],
  ghost:[['psychic','ghost'],['dark'],['normal']],
  dragon:[['dragon'],['steel'],['fairy']],
  dark:[['psychic','ghost'],['fighting','dark','fairy'],[]],
  steel:[['ice','rock','fairy'],['fire','water','electric','steel'],[]],
  fairy:[['fighting','dragon','dark'],['fire','poison','steel'],[]],
};

// 히든 짝 셋(달장난·약당·요도가와 철교)을 본 게임에 넣음. 확률은 CONFIG.pairRate(달장난 .05, 나머지 base .07)
TRAINERS.push(...DRAFT_TRAINERS);
