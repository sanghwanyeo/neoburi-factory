"use strict";
/* ===== 유틸: 결정론적 날짜 시드 ===== */
const $=id=>document.getElementById(id);
/* 표시용 리소스 헬퍼 — 유닛/재화는 실제 webp, 크롬 아이콘은 인라인 SVG */
const unitImg=(id,cls)=>`<img class="uimg${cls?" "+cls:""}" src="./assets/unit-${id}.webp" alt="" draggable="false">`;
const curImg=(name,cls)=>`<img class="cur${cls?" "+cls:""}" src="./assets/cur-${name}.webp" alt="" draggable="false">`;
const propImg=(name,cls)=>`<img class="${cls||""}" src="./assets/prop-${name}.webp" alt="" draggable="false">`;
const SVG_SPEAKER='<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a3.5 3.5 0 0 0-2-3.15v6.3a3.5 3.5 0 0 0 2-3.15zm-2-7.6v2.1a6 6 0 0 1 0 11v2.1a8 8 0 0 0 0-15.2z"/></svg>';
const SVG_MUTE='<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm14.6 3l2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4-2.7-2.7z"/></svg>';
/* 조사 헬퍼: 마지막 글자 받침 유무로 조사 선택 (예: 베디비어→가, 랜슬롯→이) */
function josa(word,withFinal,withoutFinal){
  const code=word.charCodeAt(word.length-1);
  const hasFinal=(code>=0xAC00&&code<=0xD7A3)?((code-0xAC00)%28!==0):false;
  return hasFinal?withFinal:withoutFinal;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function murmur(s){let h=0,i=0;
  function mix(k){k=Math.imul(k,0xcc9e2d51);k=(k<<15)|(k>>>17);return Math.imul(k,0x1b873593)}
  for(;i+4<=s.length;i+=4){h^=mix(s.charCodeAt(i)|(s.charCodeAt(i+1)<<8)|(s.charCodeAt(i+2)<<16)|(s.charCodeAt(i+3)<<24));
    h=(h<<13)|(h>>>19);h=(Math.imul(h,5)+0xe6546b64)|0}
  let k=0;for(let j=0;i+j<s.length;j++)k|=s.charCodeAt(i+j)<<(j*8);
  if(i<s.length)h^=mix(k);
  h^=s.length;h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0}
function rng(seed){return()=>{seed=(seed+0x6d2b79f5)|0;
  let z=Math.imul(seed^(seed>>>15),1|seed);z^=z+Math.imul(z^(z>>>7),61|z);
  return((z^(z>>>14))>>>0)/4294967296}}
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

/* ===== 사운드: Web Audio API만 사용 (외부 오디오 파일 없음) =====
   자동재생 정책: AudioContext는 첫 사용자 조작(pointerdown/keydown) 이후에만
   생성·재개하고, 그 전까지는 어떤 소리도 내지 않는다. */
const Sound=(()=>{
  let ctx=null,master=null,bgOsc=[],bgTimer=null;
  let muted=false;
  try{muted=localStorage.getItem("reverse-labyrinth.muted")==="1"}catch(e){muted=false}
  function ensure(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return false;
      ctx=new AC();
      master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination);
    }
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    return true;
  }
  function tone(o){
    if(muted||!ensure())return;
    const t0=ctx.currentTime+(o.delay||0);
    const osc=ctx.createOscillator(),g=ctx.createGain();
    osc.type=o.type||"sine";
    osc.frequency.setValueAtTime(o.freq,t0);
    if(o.freqEnd)osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.freqEnd),t0+(o.dur||.15));
    g.gain.setValueAtTime(0,t0);
    g.gain.linearRampToValueAtTime(o.vol||.12,t0+(o.attack||.008));
    g.gain.exponentialRampToValueAtTime(.0001,t0+(o.dur||.15));
    osc.connect(g);g.connect(master);
    osc.start(t0);osc.stop(t0+(o.dur||.15)+.05);
  }
  function noise(o){
    if(muted||!ensure())return;
    const t0=ctx.currentTime+(o.delay||0);
    const dur=o.dur||.2,len=Math.max(1,Math.floor(ctx.sampleRate*dur));
    const buf=ctx.createBuffer(1,len,ctx.sampleRate),ch=buf.getChannelData(0);
    for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*(1-i/len);
    const src=ctx.createBufferSource();src.buffer=buf;
    const f=ctx.createBiquadFilter();f.type=o.filterType||"lowpass";
    f.frequency.setValueAtTime(o.filterFreq||800,t0);
    if(o.filterEnd)f.frequency.exponentialRampToValueAtTime(Math.max(40,o.filterEnd),t0+dur);
    const g=ctx.createGain();
    g.gain.setValueAtTime(o.vol||.15,t0);
    g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    src.connect(f);f.connect(g);g.connect(master);
    src.start(t0);src.stop(t0+dur+.02);
  }
  const SFX={
    click(){tone({freq:660,freqEnd:520,dur:.06,type:"square",vol:.06})},
    select(){tone({freq:520,dur:.07,vol:.1});tone({freq:780,dur:.06,delay:.05,vol:.07})},
    place(){tone({freq:180,freqEnd:85,dur:.14,type:"triangle",vol:.22});noise({dur:.09,vol:.1,filterFreq:500})},
    refund(){tone({freq:420,freqEnd:640,dur:.1,type:"triangle",vol:.12})},
    error(){tone({freq:150,freqEnd:110,dur:.16,type:"sawtooth",vol:.08})},
    step(){tone({freq:300,freqEnd:240,dur:.05,vol:.05});noise({dur:.04,vol:.03,filterFreq:900})},
    trap(){tone({freq:220,freqEnd:110,dur:.18,type:"square",vol:.12});noise({dur:.16,vol:.14,filterFreq:2400,filterType:"highpass"})},
    hit(){noise({dur:.12,vol:.18,filterFreq:600});tone({freq:130,freqEnd:60,dur:.14,type:"triangle",vol:.2})},
    monsterAtk(){tone({freq:90,freqEnd:50,dur:.2,type:"sawtooth",vol:.14});noise({dur:.1,vol:.1,filterFreq:400})},
    poison(){tone({freq:320,freqEnd:140,dur:.3,type:"sawtooth",vol:.07});tone({freq:340,freqEnd:150,dur:.3,delay:.06,type:"sine",vol:.06})},
    potion(){[523,659,784].forEach((f,i)=>tone({freq:f,dur:.12,delay:i*.07,vol:.1}))},
    good(){tone({freq:587,dur:.1,vol:.11});tone({freq:880,dur:.16,delay:.09,vol:.11})},
    bad(){tone({freq:82,dur:.45,type:"sawtooth",vol:.12});tone({freq:77,dur:.5,delay:.05,type:"triangle",vol:.1})},
    whoosh(){noise({dur:.35,vol:.12,filterFreq:1800,filterEnd:200})},
    transition(){tone({freq:220,freqEnd:660,dur:.28,type:"triangle",vol:.12});tone({freq:440,freqEnd:880,dur:.28,delay:.08,vol:.06})},
    win(){[523,659,784,1047].forEach((f,i)=>tone({freq:f,dur:.22,delay:i*.11,vol:.13}));tone({freq:1319,dur:.5,delay:.48,vol:.1})},
    lose(){[392,330,262,196].forEach((f,i)=>tone({freq:f,dur:.3,delay:i*.16,type:"triangle",vol:.12}))},
  };
  function playEvent(e){
    if(!e)return;
    const t=e.text||"";
    if(t.includes("중독"))return SFX.poison();
    if(t.includes("회복약"))return SFX.potion();
    if(t.includes("넉백"))return SFX.whoosh();
    if(t.includes("회피"))return SFX.select();
    if(e.type==="enter")return SFX.step();
    if(e.type==="dmg")return t.includes("반격")?SFX.monsterAtk():SFX.hit();
    if(e.type==="good")return SFX.good();
    if(e.type==="bad")return SFX.bad();
    if(e.type==="info")return SFX.click();
  }
  /* 배경음: 낮은 드론(55Hz 디튠 2음) + 심장박동 톤 */
  function startBg(){
    if(muted||!ensure()||bgOsc.length)return;
    const g=ctx.createGain();g.gain.value=0;g.connect(master);
    g.gain.linearRampToValueAtTime(.035,ctx.currentTime+2);
    const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=220;
    f.connect(g);
    [55,55.7,110.3].forEach(fr=>{
      const o=ctx.createOscillator();o.type="sine";o.frequency.value=fr;
      o.connect(f);o.start();bgOsc.push(o);
    });
    bgOsc.push(g,f);
    const beat=()=>{
      if(muted||!ctx)return;
      tone({freq:52,freqEnd:38,dur:.16,type:"sine",vol:.16});
      tone({freq:48,freqEnd:36,dur:.13,delay:.18,type:"sine",vol:.1});
    };
    beat();bgTimer=setInterval(beat,1150);
  }
  function stopBg(){
    if(bgTimer){clearInterval(bgTimer);bgTimer=null}
    bgOsc.forEach(n=>{try{n.stop?n.stop():n.disconnect()}catch(e){}});
    bgOsc=[];
  }
  function initOnGesture(){
    if(!ensure())return;
    if(!muted)startBg();
  }
  function setMuted(m){
    muted=m;
    try{localStorage.setItem("reverse-labyrinth.muted",m?"1":"0")}catch(e){}
    const b=document.getElementById("btnMute");
    if(b){b.innerHTML=m?SVG_MUTE:SVG_SPEAKER;b.setAttribute("aria-pressed",String(!m))}
    if(m){stopBg();if(ctx)ctx.suspend().catch(()=>{})}
    else{if(ensure()){ctx.resume().catch(()=>{});startBg();SFX.select()}}
  }
  function syncButton(){
    const b=document.getElementById("btnMute");
    if(b){b.innerHTML=muted?SVG_MUTE:SVG_SPEAKER;b.setAttribute("aria-pressed",String(!muted))}
  }
  return {SFX,playEvent,initOnGesture,setMuted,syncButton,isMuted:()=>muted};
})();
/* 첫 조작 이후에만 오디오 시작 */
window.addEventListener("pointerdown",()=>Sound.initOnGesture(),{once:true});
window.addEventListener("keydown",()=>Sound.initOnGesture(),{once:true});

/* ===== 데이터 ===== */
const MONSTERS={
  slime:{kind:"monster",name:"슬라임",icon:"🟢",cost:40,hp:180,atk:16,desc:"HP 높음 · 용사 피해 25% 흡수",absorb:.25},
  skeleton:{kind:"monster",name:"스켈레톤",icon:"💀",cost:70,hp:100,atk:24,desc:"균형형 전사"},
  imp:{kind:"monster",name:"화염 임프",icon:"😈",cost:80,hp:80,atk:30,fire:true,desc:"화염 공격 · 화염저항에 약함"},
  golem:{kind:"monster",name:"골렘",icon:"🗿",cost:120,hp:300,atk:32,desc:"거대한 방벽 · HP 300 · 반격 32"}
};
const TRAPS={
  spike:{kind:"trap",name:"맹독 가시",icon:"🌵",cost:30,dmg:40,poison:3,desc:"40 피해 + 중독(칸마다 8)"},
  fire:{kind:"trap",name:"화염 함정",icon:"🔥",cost:50,dmg:75,fire:true,desc:"화염 75 피해"},
  totem:{kind:"trap",name:"공포 토템",icon:"🗿",cost:60,dmg:15,knock:2,once:true,desc:"15 피해 + 2칸 넉백(1회용)"}
};
const BASE_UNITS={...MONSTERS,...TRAPS};
const NEW_UNITS={
  bomb:{kind:"monster",name:"폭탄 고블린",icon:"💣",cost:60,hp:120,atk:10,explode:80,locked:true,unlockCost:100,desc:"죽을 때 폭발! 용사에게 80 피해."},
  frost:{kind:"monster",name:"서리 정령",icon:"❄️",cost:90,hp:150,atk:18,freeze:1,locked:true,unlockCost:150,desc:"교전 시작 시 용사 1턴 빙결."},
  bat:{kind:"monster",name:"흡혈 박쥐",icon:"🦇",cost:50,hp:120,atk:14,lifesteal:12,locked:true,unlockCost:120,desc:"반격할 때마다 HP 12 흡혈."},
  rewind:{kind:"trap",name:"되돌림 함정",icon:"⏪",cost:50,dmg:0,rewind:2,once:true,locked:true,unlockCost:100,desc:"한 번. 용사를 2칸 되돌림 (피해 없음)."},
  curse:{kind:"trap",name:"저주 거울",icon:"🪞",cost:70,dmg:10,curse:true,locked:true,unlockCost:150,desc:"10 피해 + 물약 회복량 절반 저주."}
};
const UNITS={...BASE_UNITS,...NEW_UNITS};
/* ===== 진화합성 (3단계): 기본 몬스터 4종 → 상위 형태. 비용은 보스 영혼 + 영혼, 요구 레벨 3 ===== */
const EVOLUTIONS={
  slime:{id:"king-slime",name:"킹 슬라임",icon:"👑",cost:60,hp:270,atk:24,absorb:.3,reqLevel:3,bossSouls:1,souls:100,desc:"슬라임의 왕. 단단하고 끈질기다."},
  skeleton:{id:"skeleton-knight",name:"스켈레톤 나이트",icon:"🛡️",cost:90,hp:190,atk:40,reqLevel:3,bossSouls:1,souls:100,desc:"죽음의 기사. 빠르고 날카롭다."},
  imp:{id:"hell-imp",name:"지옥 임프",icon:"👿",cost:100,hp:150,atk:48,fire:true,reqLevel:3,bossSouls:1,souls:100,desc:"지옥불 임프. 화염이 더 뜨겁다."},
  golem:{id:"ancient-golem",name:"고대 골렘",icon:"🏛️",cost:140,hp:480,atk:42,reqLevel:3,bossSouls:2,souls:150,desc:"고대의 방벽. 움직이는 성벽."}
};
const EVOLVED_UNITS={},EVOLVED_FROM={};
for(const base in EVOLUTIONS){
  const e=EVOLUTIONS[base];
  EVOLVED_UNITS[e.id]={kind:"monster",name:e.name,icon:e.icon,cost:e.cost,hp:e.hp,atk:e.atk,desc:e.desc,
    ...(e.absorb?{absorb:e.absorb}:{}),...(e.fire?{fire:true}:{})};
  EVOLVED_FROM[e.id]=base;
}
function unitDef(id){return UNITS[id]||EVOLVED_UNITS[id]}
/* ===== 리더 스킬 (3단계): 대표 몬스터 1기 지정 시 팀 전체 버프 (무한 스테이지 전용) ===== */
const LEADER_INFO={
  slime:{label:"슬라임 리더",desc:"모든 몬스터 HP +10%"},
  "king-slime":{label:"킹 슬라임 리더",desc:"모든 몬스터 HP +15%"},
  skeleton:{label:"스켈레톤 리더",desc:"모든 몬스터 공격력 +10%"},
  "skeleton-knight":{label:"스켈레톤 나이트 리더",desc:"모든 몬스터 공격력 +15%"},
  imp:{label:"임프 리더",desc:"화염 피해 +20%"},
  "hell-imp":{label:"지옥 임프 리더",desc:"화염 피해 +30%"},
  golem:{label:"골렘 리더",desc:"모든 몬스터 HP +15%"},
  "ancient-golem":{label:"고대 골렘 리더",desc:"모든 몬스터 HP +20%"},
  bomb:{label:"폭탄 고블린 리더",desc:"폭발 피해 +30%"},
  frost:{label:"서리 정령 리더",desc:"빙결 +1턴"},
  bat:{label:"흡혈 박쥐 리더",desc:"흡혈량 +6"}
};
const TRAITS={
  CAUTIOUS:{label:"신중함",cls:"cautious",desc:"함정 피해를 입으면 다음 함정을 1회 무조건 회피"},
  FIRE_RESIST:{label:"화염 저항",cls:"fire",desc:"화염 피해 40% 감소"},
  GREEDY_POTION:{label:"물약 낭비",cls:"greedy",desc:"HP 60% 이하에서 즉시 고급 회복약(+25%) 사용"},
  BERSERKER:{label:"광전사",cls:"berserk",desc:"HP 30% 미만에서 공격력 1.5배"},
  IRONWALL:{label:"철벽",cls:"iron",desc:"받는 피해 15% 감소"},
  VAMPIRIC_BLADE:{label:"흡혈검",cls:"vamp",desc:"몬스터 처치 시 최대 HP의 2% 회복"},
  FLYING:{label:"비행",cls:"fly",desc:"지면 함정(가시·되돌림) 무시 — 화염·토템·거울은 통함"},
  HEAVY_ARMOR:{label:"중갑",cls:"heavy",desc:"물리 피해 25% 감소, 화염 피해 50% 증가"},
  REGEN:{label:"재생",cls:"regen",desc:"칸 이동 시 최대 HP의 3% 회복"},
  ROGUE:{label:"도적",cls:"rogue",desc:"첫 번째 함정을 1회 회피 (함정은 소진되지 않음)"}
};
/* ===== 특성 카운터 표 (아이디어 5) =====
   각 특성의 카운터 유닛과 전술. 렌더링 시 특성 태그 아래에 "카운터" 줄로 표시하고,
   오늘의 추천 조합(아이디어 6)도 이 표에서 뽑는다. */
const TRAIT_COUNTERS={
  CAUTIOUS:{units:["slime","skeleton","golem"],text:"몬스터 위주로 잡기"},
  FIRE_RESIST:{units:["slime","skeleton","golem"],text:"화염 말고 물리·독으로"},
  GREEDY_POTION:{units:["curse"],text:"저주 거울로 물약 반감"},
  BERSERKER:{units:["golem","slime"],text:"고HP 몬스터로 버티기"},
  IRONWALL:{units:["fire","imp","spike"],text:"화염·독 고정 피해로"},
  VAMPIRIC_BLADE:{units:["spike","fire","totem"],text:"함정으로 잡기"},
  FLYING:{units:["slime","skeleton","fire"],text:"몬스터·화염 함정으로"},
  HEAVY_ARMOR:{units:["fire","imp"],text:"화염 함정·임프로"},
  REGEN:{units:["golem","bomb"],text:"단기 화력 집중"},
  ROGUE:{units:["spike","fire"],text:"함정 2개 연속 배치"}
};
const BOSS_TRAITS={
  RAGE:{label:"분노",cls:"boss",desc:"HP 50% 이하에서 공격력 1.3배 (광전사와 중첩 안 됨)"}
};
const BOSS_SUNDAY={label:"일요 강림",cls:"sunday",desc:"일요일 보스: HP·공격력 10% 추가"};
const HERO_NAMES=["랜슬롯","아서","가웨인","갈라하드","트리스탄","퍼시발","베디비어","이웨인"];
const MAX_MONSTER=3,MAX_TRAP=2;

/* ===== 데일리 조합 풀 (아이디어 1) =====
   매일의 퍼즐은 "영웅 1명"이 아니라 조합이다: 특성 성향 + 예산 + 보물 수호자 유무.
   풀은 고정 시드로 한 번 섞어 만든 90개 조합의 고정 배열 — 출시 후 다시 섞지 않는다.
   선택은 출시일(2026-12-10)로부터 경과 일수 mod 풀 길이. 날짜 기준은 현지 자정(KST). */
const LAUNCH_DATE="2026-12-10";
const POOL_LEN=90;
function daysSinceLaunch(ds){
  const a=new Date(LAUNCH_DATE+"T00:00:00"),b=new Date(ds+"T00:00:00");
  return Math.round((b-a)/86400000);
}
function buildDailyPool(){
  const r=rng(murmur("reverse-labyrinth:pool:v1"));
  const biases=["fire","def","greed","mixed"];
  const budgets=[300,310,320,330,340];
  const pool=[];
  for(let i=0;i<POOL_LEN;i++){
    pool.push({bias:biases[Math.floor(r()*biases.length)],
      budget:budgets[Math.floor(r()*budgets.length)],
      guardian:r()<0.3});
  }
  return pool;
}
const DAILY_POOL=buildDailyPool();
function poolEntry(ds){
  const i=((daysSinceLaunch(ds)%POOL_LEN)+POOL_LEN)%POOL_LEN;
  return DAILY_POOL[i];
}
/* ===== 요일 모디파이어 (아이디어 2, One Run식) =====
   요일마다 고정 규칙 1개. 데일리·아카이브·연습에 적용, 무한·주간에는 적용 안 됨. */
const WEEKDAY_MODS=[
  {id:"iron-will",name:"철의 의지",desc:"몬스터 공격력 +10%, 예산 -20G"},
  {id:"rich-vault",name:"풍족한 금고",desc:"예산 +30G"},
  {id:"thorn-field",name:"가시밭",desc:"모든 함정 피해 +10"},
  {id:"glass-heart",name:"유리 심장",desc:"영웅 HP 절반, 승리 점수 2배"},
  {id:"second-chance",name:"두 번째 기회",desc:"함정 슬롯 +1개"},
  {id:"greed",name:"탐욕",desc:"용사 물약 +1개, 승리 시 영혼 +10"},
  {id:"horde",name:"무리",desc:"용사 특성 +2개"}
];
function weekdayMod(ds){
  const d=new Date(ds+"T00:00:00");
  return WEEKDAY_MODS[d.getDay()];
}
function nextDateStr(ds){
  const d=new Date(ds+"T00:00:00");d.setDate(d.getDate()+1);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function prevDateStr(ds){
  const d=new Date(ds+"T00:00:00");d.setDate(d.getDate()-1);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
/* ===== 데일리 로테이션 금지 유닛 (아이디어 6) =====
   매일 기본 7종 중 1종이 "고장" 나서 사용 불가. 날짜 시드로 결정론적 선택. */
function dailyBan(ds){
  const r=rng(murmur("reverse-labyrinth:ban:"+ds));
  // 골렘은 탱커 backbone이라 금지 대상에서 제외 — 골렘이 빠지면 고공격력 용사 앞에서
  // 몬스터가 버티지 못해 화력이 붕괴한다 (솔버 검증). 나머지 6종 로테이션.
  const ids=Object.keys(BASE_UNITS).filter(id=>id!=="golem");
  return ids[Math.floor(r()*ids.length)];
}
/* 방어 특성은 최대 1개 — 방어 과다 시 클리어 불가 (v2 검증 기준, 도적 포함) */
const DEF_TRAITS=["FLYING","IRONWALL","HEAVY_ARMOR","REGEN","CAUTIOUS","ROGUE"];
/* 지속 특성(물약 낭비·흡혈검)은 최대 1개 — 둘이 겹치면 회복이 중첩돼 클리어 불가.
   금요일 탐욕 모디파이어(물약 +1개)와 물약 낭비 특성이 겹치는 것도 막는다. */
const SUSTAIN_TRAITS=["GREEDY_POTION","VAMPIRIC_BLADE"];
function drawTraits(r,bias,count,opts){
  opts=opts||{};
  const defCap=opts.defCap!=null?opts.defCap:1;
  const sustainCap=opts.sustainCap!=null?opts.sustainCap:1;
  const exclude=opts.exclude||[];
  const pool=Object.keys(TRAITS);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  const traits=[];let defCount=0,susCount=0;
  const want=[];
  if(bias==="fire")want.push("FIRE_RESIST");
  else if(bias==="def")want.push(DEF_TRAITS[Math.floor(r()*DEF_TRAITS.length)]);
  else if(bias==="greed")want.push("GREEDY_POTION");
  for(const t of want){
    if(exclude.includes(t))continue;
    if(!traits.includes(t)){
      traits.push(t);
      if(DEF_TRAITS.includes(t))defCount++;
      if(SUSTAIN_TRAITS.includes(t))susCount++;
    }
  }
  for(const t of pool){
    if(traits.length>=count)break;
    if(traits.includes(t)||exclude.includes(t))continue;
    if(DEF_TRAITS.includes(t)&&defCount>=defCap)continue;
    if(SUSTAIN_TRAITS.includes(t)&&susCount>=sustainCap)continue;
    if(DEF_TRAITS.includes(t))defCount++;
    if(SUSTAIN_TRAITS.includes(t))susCount++;
    traits.push(t);
  }
  // 토요일 무리: 기본 3개 이후 2개는 방어 상한만 무시하고 추가하되 지속 특성은 제외 —
  // 재생+흡혈검+물약 낭비 같은 회복 중첩은 클리어 불가. 가장 어려운 날, 예산 보상으로 상쇄.
  if(opts.extra){
    for(const t of pool){
      if(traits.length>=count+opts.extra)break;
      if(traits.includes(t)||exclude.includes(t))continue;
      if(SUSTAIN_TRAITS.includes(t))continue;
      traits.push(t);
    }
  }
  return traits;
}
/* ===== 오늘의 용사 (날짜 기반 결정론적 생성) ===== */
function makeHero(dateStr,entry,mod){
  entry=entry||poolEntry(dateStr);
  const r=rng(murmur("reverse-labyrinth:"+dateStr));
  const name=HERO_NAMES[Math.floor(r()*HERO_NAMES.length)];
  const maxHp=220+Math.floor(r()*41);             // 220~260
  const atk=36+Math.floor(r()*15);                // 36~50
  const potions=1; // 고정 1개
  // 금요일 탐욕(물약 +1개)과 물약 낭비 특성은 겹치지 않게 제외. 토요일 무리는 특성 +2개(상한 무시).
  const opts={};
  if(mod&&mod.id==="greed")opts.exclude=["GREEDY_POTION"];
  if(mod&&mod.id==="horde")opts.extra=2;
  const traits=drawTraits(r,entry.bias,3,opts);
  const budget=entry.budget;                      // 풀에서 결정 (290~330)
  const hero={date:dateStr,name,maxHp,atk,potions,traits,budget,bossTrait:"RAGE",isBoss:true,guardian:entry.guardian?"golem":null};
  const d=new Date(dateStr+"T00:00:00");
  if(d.getDay()===0){hero.isSunday=true;hero.maxHp=Math.round(hero.maxHp*1.1);hero.atk+=3}
  return hero;
}
/* ===== 모디파이어 적용 (데일리·연습 공통) ===== */
function applyModToHero(hero,mod){
  if(mod.id==="rich-vault")hero.budget+=30;
  if(mod.id==="iron-will")hero.budget-=20;
  if(mod.id==="glass-heart")hero.maxHp=Math.max(60,Math.round(hero.maxHp/2));
  if(mod.id==="greed")hero.potions+=1;
  if(mod.id==="horde")hero.budget+=60; // 무리(특성 +2개)에 대한 예산 보상
  hero.weekdayMod=mod.id;
}
/* ===== 데일리 퍼즐 전체 정의 (아이디어 1·2·6) =====
   한 날짜의 퍼즐 = 조합 풀 항목 + 요일 모디파이어 + 금지 유닛. 전부 날짜 시드로 결정론적.
   아카이브는 과거 날짜의 이 정의를 그대로 재생한다. */
function makeDaily(ds){
  const entry=poolEntry(ds);
  const mod=weekdayMod(ds);
  const hero=makeHero(ds,entry,mod);
  const ban=dailyBan(ds);
  applyModToHero(hero,mod);
  hero.ban=ban;
  return {hero,mod,ban,entry};
}
/* ===== 연습 퍼즐용 솔버 (아이디어 4·6) =====
   생성한 퍼즐이 기본 7종으로 클리어 가능한지 확인한다. 데일리 90일 조합은 이미
   검증됐지만, 연습은 풀·모디파이어·금지를 각각 무작위로 뽑아 검증되지 않은
   조합(예: 화염 저항+철벽+흡혈검에 가시 금지)이 나올 수 있기 때문이다. */
const SOLVER_LAYOUTS=[[1,2,3,4,5],[1,3,5,7,9],[1,2,8,9,7],[3,1,2,5,9],[2,1,4,6,8],[5,4,3,2,1]];
function solverMultisets(ids,k){
  if(k===0)return[[]];
  const out=[];
  (function rec(start,cur){
    if(cur.length===k){out.push([...cur]);return}
    for(let i=start;i<ids.length;i++){cur.push(ids[i]);rec(i,cur);cur.pop()}
  })(0,[]);
  return out;
}
function findWinningPlacement(hero,unitMap,ban){
  const MON_IDS=Object.keys(MONSTERS).filter(id=>id!==ban);
  const TRAP_IDS=Object.keys(TRAPS).filter(id=>id!==ban);
  const msets=[...solverMultisets(MON_IDS,3),...solverMultisets(MON_IDS,2),...solverMultisets(MON_IDS,1)];
  const tsets=[...solverMultisets(TRAP_IDS,2),...solverMultisets(TRAP_IDS,1),[]];
  for(const ms of msets)for(const ts of tsets){
    const cost=[...ms,...ts].reduce((a,id)=>a+unitMap[id].cost,0);
    if(cost>hero.budget||ms.length+ts.length===0)continue;
    for(const ids of [[...ms,...ts],[...ts,...ms]]){
      for(const lay of SOLVER_LAYOUTS){
        const pl={};let bad=false;
        ids.forEach((id,i)=>{if(lay[i]===9&&hero.guardian)bad=true;pl[lay[i]]=id});
        if(bad)continue;
        if(hero.guardian)pl[9]="golem";
        if(simulate(hero,pl,unitMap).win)return pl;
      }
    }
  }
  return null;
}
/* ===== 연습 퍼즐 (아이디어 4) =====
   임의 시드로 만든 데일리형 퍼즐. 풀 항목·요일 모디파이어·금지 유닛을 각각 무작위로 뽑는다.
   점수·스트릭·랭킹과 무관(연습 영혼 +5만). 날짜가 아니므로 일요일 보스 강화는 없음.
   클리어 불가 조합이면 다시 뽑는다 (최대 50회, 이후엔 검증된 데일리 정의를 폴백으로 사용). */
function makePractice(){
  for(let attempt=0;attempt<50;attempt++){
    const seed="practice:"+Date.now()+":"+Math.floor(Math.random()*1e9);
    const r=rng(murmur(seed));
    const entry=DAILY_POOL[Math.floor(r()*DAILY_POOL.length)];
    const mod=WEEKDAY_MODS[Math.floor(r()*WEEKDAY_MODS.length)];
    const hero=makeHero(seed,entry,mod);
    hero.date="연습";
    const ban=dailyBan(seed);
    applyModToHero(hero,mod);
    hero.ban=ban;
    if(findWinningPlacement(hero,dailyUnitMap(mod),ban))return {hero,mod,ban,entry,seed};
  }
  const fallback=makeDaily(LAUNCH_DATE);
  fallback.hero.date="연습";fallback.seed="practice:fallback";
  return fallback;
}
function yesterdayStr(){return prevDateStr(dateStr)}
/* ===== 주간 챌린지 + 어센션 (아이디어 8) =====
   주는 출시일(2026-12-10) 기준 7일 단위. 주간 퍼즐은 그 주의 첫날 데일리 정의에
   주간 규칙(4종 순환) + 어센션 디버프(주 시작 시점 스냅샷)를 얹은 것. 전원 동일 조건.
   승리(첫 시도)하면 어센션 +1 — 다음 주 주간 퍼즐에 디버프가 누적된다. */
const WEEKLY_RULES=[
  {id:"half-vault",name:"금고 절반",desc:"예산 -60G · 용사 HP -10%"},
  {id:"boss-week",name:"보스 주간",desc:"용사 HP +5% · 공격력 +5%"},
  {id:"trap-week",name:"함정 주간",desc:"함정 피해 +50% · 몬스터 비용 +10G"},
  {id:"reversal",name:"역전",desc:"용사 공격력 +15% · 예산 +50G"}
];
function weekIndex(ds){return Math.floor(daysSinceLaunch(ds)/7)}
function weekStartStr(w){
  const d=new Date(LAUNCH_DATE+"T00:00:00");d.setDate(d.getDate()+w*7);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function weeklyRule(w){return WEEKLY_RULES[((w%4)+4)%4]}
function makeWeekly(w,asc){
  const ds=weekStartStr(w);
  const entry=poolEntry(ds);
  const rule=weeklyRule(w);
  // 주간에는 요일 모디파이어·금지 유닛을 적용하지 않음 — 주간 규칙+어센션이 난이도이며,
  // 목요일 두 번째 기회(함정 슬롯 +1)나 금지까지 겹치면 의도한 난이도가 깨진다.
  // 함정 2개 기준 솔버 검증(향후 8주×어센션 0/5/10) 클리어 가능 확인 후 제거.
  const hero=makeHero(ds,entry,null);
  hero.ban=null;hero.weekdayMod=null;
  // 어센션 디버프 (주 시작 시점 스냅샷): HP +1%/랭크(최대 +10%). 공격력은 올리지 않음.
  const hpMul=1+Math.min(0.1,0.01*(asc||0));
  hero.maxHp=Math.round(hero.maxHp*hpMul);
  // 금고 절반: 예산 -60G, 대신 보물이 적어 방심한 용사 HP -10% (트레이드오프)
  if(rule.id==="half-vault"){hero.budget-=60;hero.maxHp=Math.round(hero.maxHp*0.9)}
  if(rule.id==="boss-week"){hero.maxHp=Math.round(hero.maxHp*1.05);hero.atk=Math.round(hero.atk*1.05)}
  if(rule.id==="reversal"){hero.atk=Math.round(hero.atk*1.15);hero.budget+=50}
  hero.weeklyRule=rule.id;hero.week=w;hero.ascension=asc||0;
  return {hero,mod:null,ban:null,entry,rule,w};
}

/* ===== 무한 스테이지 용사 (스테이지 시드 기반) =====
   곡선 (2026-12-12 결정 8건 시뮬레이션 조정): 완만한 지수 곡선.
   용사 HP ×1.055/스테이지, 공격력 ×1.04/스테이지, 유닛 버프 ×1.02/스테이지(endlessUnitMap).
   구 선형 곡선(HP +6%·공격 +3%·유닛 +4%)은 유닛 HP가 용사 공격력보다 빨리 커져
   몬스터 생존 라운드가 늘고 화력이 초선형으로 증가 — 중간 성장부터 사실상 무한이었다
   (봇 측정: 성장 없음 중앙값 14·분산 4~34, 중간/풀성장 60캡 도달).
   조정 후 봇 측정: 성장 없음 중앙값 12, 중간 23, 풀성장 44. */
function makeEndlessHero(stage,rankOverride){
  const r=rng(murmur("reverse-labyrinth:endless:"+dateStr+":"+stage));
  const name=HERO_NAMES[Math.floor(r()*HERO_NAMES.length)];
  const hpScale=Math.pow(1.055,stage-1),atkScale=Math.pow(1.04,stage-1);
  // 추첨 분산 축소: HP 205~230, 공격력 32~39 (구 200~260 / 35~55)
  const baseHp=205+Math.floor(r()*26);
  const baseAtk=32+Math.floor(r()*8);
  const isMiniBoss=stage%5===0&&stage%10!==0;
  const isBoss=stage%10===0;
  const maxHp=Math.round(baseHp*hpScale*(isMiniBoss?1.05:1)*(isBoss?1.1:1));
  const atk=Math.round(baseAtk*atkScale*(isMiniBoss?1.05:1)*(isBoss?1.05:1));
  const potions=1;
  const pool=Object.keys(TRAITS);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  const DEF=DEF_TRAITS;
  // 보스는 특성 최대 4개 — 5개면 지속(물약 낭비+흡혈검)·방어·광전사·분노가 겹쳐 솔버 상한으로도 클리어 불가.
  // 특성 증가 속도는 5스테이지당 +1로 완화(구 3스테이지당) — 5/10스테이지 벽 완화.
  // 지속 특성(물약 낭비·흡혈검)은 데일리와 동일하게 최대 1개 — 둘이 겹치면 회복 중첩으로 클리어 불가.
  const traitCount=Math.min(isBoss?4:5,2+Math.floor((stage-1)/5)+(isMiniBoss?1:0)+(isBoss?1:0));
  const traits=[];let defCount=0,susCount=0;
  for(const t of pool){
    if(traits.length>=traitCount)break;
    if(DEF.includes(t)&&defCount>=1)continue;
    if(SUSTAIN_TRAITS.includes(t)&&susCount>=1)continue;
    if(DEF.includes(t))defCount++;
    if(SUSTAIN_TRAITS.includes(t))susCount++;
    traits.push(t);
  }
  const rank=rankOverride!=null?rankOverride:keeperRank();
  const budget=280+Math.floor(r()*3)*10+rank*10; // 280~300 + 키퍼 랭크 보너스 (최대 +60 → 340~360)
  const h={date:dateStr,name,maxHp,atk,potions,traits,budget,stage,isMiniBoss,isBoss};
  if(isBoss)h.bossTrait="RAGE";
  return h;
}

/* ===== 유닛 실효 스탯 (무한 스테이지 전용) =====
   미궁의 기운: 무한 스테이지에서는 깊어질수록 미궁이 강해져 배치 유닛의
   HP·공격력·함정 피해가 스테이지당 ×1.02 (스테이지 10: ×1.20). 용사 HP(×1.055)·
   공격력(×1.04)보다 느리게 커져야 깊어질수록 압박이 쌓인다. 데일리에는 적용 안 됨. */
function endlessUnitMap(stage,unlockedIds){
  const buff=Math.pow(1.02,stage-1);
  const map={};
  const ids=unlockedIds||Object.keys(UNITS);
  for(const id of ids){
    const baseId=EVOLVED_FROM[id]||id;
    const u=unitDef(id);if(!u)continue;
    const c={...u};
    const lvMult=1+0.10*(profile.levels[baseId]||0);
    if(c.hp!=null)c.hp=Math.round(c.hp*lvMult*buff);
    if(c.atk!=null)c.atk=Math.round(c.atk*lvMult*buff);
    if(c.dmg)c.dmg=Math.round(c.dmg*lvMult*buff);
    if(c.explode)c.explode=Math.round(c.explode*lvMult*buff);
    map[id]=c;
  }
  applyLeaderBuffs(map);
  return map;
}
function applyLeaderBuffs(map){
  const leader=profile.leader;if(!leader||!LEADER_INFO[leader])return;
  const monsters=Object.keys(map).filter(id=>unitDef(id).kind==="monster");
  const fireUnits=Object.keys(map).filter(id=>map[id].fire);
  if(leader==="slime")monsters.forEach(id=>{map[id].hp=Math.round(map[id].hp*1.10)});
  else if(leader==="king-slime")monsters.forEach(id=>{map[id].hp=Math.round(map[id].hp*1.15)});
  else if(leader==="skeleton")monsters.forEach(id=>{map[id].atk=Math.round(map[id].atk*1.10)});
  else if(leader==="skeleton-knight")monsters.forEach(id=>{map[id].atk=Math.round(map[id].atk*1.15)});
  else if(leader==="imp")fireUnits.forEach(id=>{if(map[id].atk)map[id].atk=Math.round(map[id].atk*1.2);if(map[id].dmg)map[id].dmg=Math.round(map[id].dmg*1.2)});
  else if(leader==="hell-imp")fireUnits.forEach(id=>{if(map[id].atk)map[id].atk=Math.round(map[id].atk*1.3);if(map[id].dmg)map[id].dmg=Math.round(map[id].dmg*1.3)});
  else if(leader==="golem")monsters.forEach(id=>{map[id].hp=Math.round(map[id].hp*1.15)});
  else if(leader==="ancient-golem")monsters.forEach(id=>{map[id].hp=Math.round(map[id].hp*1.20)});
  else if(leader==="bomb")Object.keys(map).forEach(id=>{if(map[id].explode)map[id].explode=Math.round(map[id].explode*1.3)});
  else if(leader==="frost"){if(map.frost)map.frost.freeze=(map.frost.freeze||0)+1}
  else if(leader==="bat"){if(map.bat)map.bat.lifesteal=(map.bat.lifesteal||0)+6}
}
/* 데일리 유닛맵: 요일 모디파이어를 기본 7종에 반영 (화요일 함정 +10, 일요일 몬스터 공격력 +10%) */
function dailyUnitMap(mod){
  if(mod===undefined)mod=currentMod; // null은 "모디파이어 없음"(주간·무한)을 뜻하므로 폴백하지 않음
  const map={};
  for(const id of Object.keys(BASE_UNITS)){
    const u={...BASE_UNITS[id]};
    if(mod&&mod.id==="thorn-field"&&u.kind==="trap"&&u.dmg){u.dmg+=10;u.desc=u.desc+" · 오늘 +10"}
    if(mod&&mod.id==="iron-will"&&u.kind==="monster"&&u.atk){u.atk=Math.round(u.atk*1.1);u.desc=u.desc+" · 오늘 공격력 +10%"}
    map[id]=u;
  }
  return map;
}
/* 주간 유닛맵: 데일리 맵 + 함정 주간 규칙(함정 피해 +50%, 몬스터 비용 +10G) */
function weeklyUnitMap(rule,mod){
  if(rule===undefined)rule=currentWeeklyRule;
  const map=dailyUnitMap(mod);
  if(rule&&rule.id==="trap-week"){
    for(const id of Object.keys(map)){
      const u=map[id];
      if(u.kind==="trap"&&u.dmg){u.dmg=Math.round(u.dmg*1.5);u.desc=u.desc+" · 주간 +50%"}
      if(u.kind==="monster"){u.cost+=10;u.desc=u.desc+" · 주간 +10G"}
    }
  }
  return map;
}
function effectiveUnitMap(){
  if(mode==="endless")return endlessUnitMap(endlessStage,deckUnits());
  if(mode==="weekly")return weeklyUnitMap();
  return dailyUnitMap();
}
function effectiveUnit(id){
  return effectiveUnitMap()[id]||UNITS[id];
}

/* ===== 시뮬레이션 엔진 (순수 함수 · 결정론적) ===== */
function simulate(hero,placement,unitMap){
  unitMap=unitMap||UNITS;
  // placement: {tileNumber: unitId}  (1~9)
  const ev=[];const log=(type,text)=>ev.push({type,text});
  let hp=hero.maxHp,potions=hero.potions,poison=0,cautiousArmed=false,frozen=0,cursed=false,rogueDodged=false;
  let pos=0,turns=0,damageDealt=0,dead=false,monstersLost=0,guardianLost=false;
  const alive={};for(const t in placement){const u=unitMap[placement[t]];alive[t]={...u,hp:u.hp,maxHp:u.hp}}
  const usedOnce={};
  const fireDmg=(base)=>hero.traits.includes("FIRE_RESIST")?Math.round(base*0.6):base;
  const potionThreshold=hero.traits.includes("GREEDY_POTION")?.6:.3;
  const potionHeal=hero.traits.includes("GREEDY_POTION")?.25:.15;
  const heroAtk=()=>{
    // 분노와 광전사는 중첩되지 않고 큰 배율만 적용 (둘 다 곱하면 종반에 몬스터가 녹아 데일리 클리어 불가)
    let mult=1;
    if(hero.bossTrait==="RAGE"&&hp<hero.maxHp*.5)mult=Math.max(mult,1.3);
    if(hero.traits.includes("BERSERKER")&&hp<hero.maxHp*.3)mult=Math.max(mult,1.5);
    return Math.round(hero.atk*mult);
  };
  function hurt(amount,src,isFire){
    if(hero.traits.includes("IRONWALL"))amount=Math.round(amount*.85);
    if(hero.traits.includes("HEAVY_ARMOR"))amount=Math.round(amount*(isFire?1.5:.75));
    amount=Math.max(0,Math.round(amount));hp-=amount;damageDealt+=amount;
    return amount;
  }
  function tryPotion(){
    if(hp>0&&hp<=hero.maxHp*potionThreshold&&potions>0){
      potions--;const heal=Math.round(hero.maxHp*potionHeal*(cursed?.5:1));
      hp=Math.min(hero.maxHp,hp+heal);
      log("good",`회복약 사용! +${heal}${cursed?" (저주: 회복량 절반)":""} (남은 ${potions}개)`);
      return true;
    }return false;
  }
  function dieCheck(){if(hp<=0){hp=0;dead=true;return true}return false}
  function tickPoison(){
    if(poison<=0)return false;
    const d=hurt(8,"poison",false);
    log("dmg",`중독 피해 -${d} (남은 ${poison-1}칸)`);
    ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
    poison--;
    if(dieCheck()){log("good","용사가 중독으로 쓰러졌다!");return true}
    return false;
  }
  let guard=0;
  while(pos<10&&!dead&&guard++<60){
    if(frozen>0){
      frozen--;turns++;
      log("info",`용사가 빙결되어 움직이지 못함! (남은 ${frozen}턴)`);
      ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
      if(tickPoison())break;
      continue;
    }
    pos++;turns++;
    log("enter",`— ${pos}번 칸 진입 —`);
    ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
    if(pos===10){log("bad","용사가 보물상자에 도달했다… 미궁 함락!");break}
    if(hero.traits.includes("REGEN")&&hp>0&&hp<hero.maxHp){
      const h=Math.round(hero.maxHp*.03);hp=Math.min(hero.maxHp,hp+h);
      log("good",`재생: 용사 +${h} 회복 (HP ${hp})`);
      ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
    }
    if(tickPoison())break;
    const unit=alive[pos];
    if(!unit)continue;
    if(unit.kind==="trap"){
      const unitId=placement[pos];
      // 비행: 지면 함정(가시·되돌림)은 무시. 화염은 위로 치솟아 닿고, 토템·저주 거울도 통함.
      if(hero.traits.includes("FLYING")&&["spike","rewind"].includes(unitId)){
        log("info",`${hero.name}${josa(hero.name,"이","가")} 날아서 ${unit.name}${josa(unit.name,"을","를")} 무시하고 지나감`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        continue;
      }
      if(unit.once&&usedOnce[pos]){
        log("info",`${unit.name}${josa(unit.name,"은","는")} 이미 소진됨 — 그냥 지나간다`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        continue;
      }
      if(hero.traits.includes("ROGUE")&&!rogueDodged){
        rogueDodged=true;
        log("info",`${hero.name}${josa(hero.name,"이","가")} ${unit.name}${josa(unit.name,"을","를")} 그림자처럼 피했다! (도적 — 함정은 그대로 남음)`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        continue;
      }
      if(cautiousArmed){
        cautiousArmed=false;
        log("info",`${hero.name}${josa(hero.name,"이","가")} ${unit.name}${josa(unit.name,"을","를")} 보고 점프 회피! (신중함)`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        continue;
      }
      if(unit.once)usedOnce[pos]=true;
      if(unit.dmg>0){
        let d=unit.dmg;
        if(unit.fire)d=fireDmg(d);
        const dealt=hurt(d,"trap",unit.fire);
        log("dmg",`${unit.name} 발동! 용사 -${dealt}${unit.fire&&hero.traits.includes("FIRE_RESIST")?" (화염 저항 40%)":""}`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        if(unit.poison){poison=unit.poison;log("info",`중독 부여! 다음 ${unit.poison}칸 동안 칸마다 -8`)}
        if(dieCheck()){log("good",`용사가 ${unit.name}에 쓰러졌다!`);break}
        tryPotion();
      }
      if(hero.traits.includes("CAUTIOUS"))cautiousArmed=true;
      if(unit.curse&&!cursed){
        cursed=true;
        log("info","저주 거울! 용사의 물약 회복량이 절반으로 줄었다");
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
      }
      const kb=unit.knock||unit.rewind||0;
      if(kb){
        const back=Math.min(pos-1,kb);
        log("info",unit.knock?`공포 토템! 용사가 ${back}칸 뒤로 넉백 (→ ${pos-back}번 칸)`:`되돌림 함정! 용사가 ${back}칸 뒤로 (→ ${pos-back}번 칸)`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        pos-=(back+1); // 다음 루프의 pos++가 넉백 목적지 칸에 다시 들어가도록
      }
    }else{
      log("info",`${unit.name}(HP ${unit.hp})과 교전!`);
      if(unit.freeze){
        frozen=unit.freeze;
        log("info",`${unit.name}의 냉기! 용사가 ${frozen}턴 얼어붙음`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
      }
      let round=0;
      while(unit.hp>0&&hp>0&&round++<40){
        let ha=heroAtk();
        if(unit.absorb)ha=Math.round(ha*(1-unit.absorb));
        unit.hp-=ha;
        log("dmg",`용사 공격 -${ha} → ${unit.name} HP ${Math.max(0,unit.hp)}`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        if(unit.hp<=0){
          monstersLost++;
          if(hero.guardian&&pos===9)guardianLost=true; // 9번 칸 무료 수호자 사망은 퍼펙트 탈락 사유에서 제외 (보너스 절반)
          log("good",`${unit.name} 처치!`);
          if(unit.explode){
            const ed=hurt(unit.explode,"explode",false);
            log("dmg",`${unit.name} 폭발! 용사 -${ed}`);
            ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
            if(dieCheck()){log("good","용사가 폭발에 휩쓸려 쓰러졌다!");break}
          }
          if(hero.traits.includes("VAMPIRIC_BLADE")&&hp>0){
            const h=Math.round(hero.maxHp*.02);hp=Math.min(hero.maxHp,hp+h);
            log("good",`흡혈검: ${hero.name}${josa(hero.name,"이","가")} +${h} 회복`);
            ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
          }
          break;
        }
        let ma=unit.atk;
        if(unit.fire)ma=fireDmg(ma);
        const dealt=hurt(ma,"monster",unit.fire);
        log("dmg",`${unit.name} 반격 -${dealt} → 용사 HP ${Math.max(0,hp)}${unit.fire&&hero.traits.includes("FIRE_RESIST")?" (화염 저항 40%)":""}`);
        ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        if(unit.lifesteal){
          unit.hp=Math.min(unit.maxHp,unit.hp+unit.lifesteal);
          log("info",`${unit.name} 흡혈! HP ${unit.hp}로 회복`);
          ev[ev.length-1].pos=pos;ev[ev.length-1].hp=hp;ev[ev.length-1].potions=potions;
        }
        if(dieCheck()){log("good",`용사가 ${unit.name}에게 쓰러졌다!`);break}
        tryPotion();
        if(hero.bossTrait==="RAGE"&&hp<hero.maxHp*.5)
          log("info","분노 발동! 보스 공격력 1.3배!");
        if(hero.traits.includes("BERSERKER")&&hp<hero.maxHp*.3)
          log("info","광전사 발동! 용사 공격력 1.5배!");
      }
      if(unit.hp<=0)delete alive[pos];
    }
  }
  const win=dead;
  const deathTile=win?pos:10;
  let monstersLeftHp=0;
  // 잔존 HP는 플레이어가 배치한 몬스터만 — 무료 수호자(9번 칸) HP까지 세면 수호자 있는 날만 상한이 공짜로 찬다
  for(const t in alive)if(alive[t].kind==="monster"&&!(hero.guardian&&Number(t)===9))monstersLeftHp+=Math.max(0,alive[t].hp);
  const perfect=win&&(monstersLost-(guardianLost?1:0))===0;
  return {win,deathTile,turns,damageDealt,hpLeft:hp,potionsLeft:potions,events:ev,
    monstersLost,guardianLost,monstersLeftHp,perfect};
}
/* ===== 점수 내역 (아이디어 3) =====
   승리: 기본 1000 + 남은 골드×10 + 멈춘 타일 보너스(10-사망타일)×20 + 잔존 HP(상한 200) + 퍼펙트 200.
   수호자만 죽은 퍼펙트는 100으로 절반. 수요일 유리 심장 모디파이어는 승리 점수 ×2.
   패배: 입힌 피해 + 턴×20 (최대 999). */
function scoreBreakdown(hero,placement,result,mult){
  const map=effectiveUnitMap();
  const spentGold=Object.values(placement).reduce((a,id)=>a+(map[id]?map[id].cost:unitDef(id).cost),0);
  const remaining=hero.budget-spentGold;
  const goldPts=remaining*10;
  const tilePts=(10-result.deathTile)*20;
  const hpPts=result.win?Math.min(200,Math.max(0,result.monstersLeftHp||0)):0;
  const perfectPts=result.perfect?(result.guardianLost?100:200):0;
  let total;
  if(result.win)total=Math.round((1000+goldPts+tilePts+hpPts+perfectPts)*(mult||1));
  else total=Math.min(999,Math.round(result.damageDealt+result.turns*20));
  return {spentGold,remaining,goldPts,tilePts,hpPts,perfectPts,mult:mult||1,total};
}
function calcScore(hero,placement,result,mult){
  return scoreBreakdown(hero,placement,result,mult).total;
}
/* 데일리 승률 (퍼센트, 기록 없으면 null) */
function winRate(){const g=profile.wins+profile.losses;return g?Math.round(profile.wins/g*100):null}
/* 점수 내역 문구 (결과 시트 표시용) */
function scoreBreakdownText(sb,r){
  if(r.win){
    const parts=[`기본 1000`,`골드 ${sb.goldPts}`,`타일 ${sb.tilePts}`];
    if(sb.hpPts)parts.push(`잔존 HP ${sb.hpPts}`);
    if(sb.perfectPts)parts.push(`퍼펙트 ${sb.perfectPts}${r.guardianLost?" (수호자 사망 절반)":""}`);
    const sub=1000+sb.goldPts+sb.tilePts+(sb.hpPts||0)+sb.perfectPts;
    let t="내역: "+parts.join(" + ");
    if(sb.mult>1)t+=` = ${sub} ×${sb.mult} = <b>총 ${sb.total}점</b>`;
    else t+=` = <b>총 ${sb.total}점</b>`;
    return t;
  }
  const turnPts=r.turns*20;
  const capped=(r.damageDealt+turnPts)>999;
  return `내역: 입힌 피해 ${r.damageDealt} + 턴 ${turnPts} = <b>총 ${sb.total}점</b>${capped?" (최대 999점)":""}`;
}

/* ===== 상태 ===== */
let dateStr=todayStr();
let dailyCtx=makeDaily(dateStr);
let dailyHero=dailyCtx.hero;
/* 현재 퍼즐의 요일 모디파이어·금지 유닛 (데일리·아카이브·연습에서 설정, 무한·주간에서는 null) */
let currentMod=dailyCtx.mod,currentBan=dailyCtx.ban;
let currentWeeklyRule=null; // 주간 챌린지 규칙 (weekly 모드에서 설정)
function scoreMult(){return currentMod&&currentMod.id==="glass-heart"?2:1}
function effectiveMaxTrap(){return MAX_TRAP+(currentMod&&currentMod.id==="second-chance"?1:0)}
let hero=dailyHero;
let placement={};            // tile -> unitId
let selectedUnit=null,selectedTile=null;
let phase="place";           // place | sim | result
let predictUsed=false;
let speed=1,simTimer=null,simEvents=[],simIdx=0,simResult=null;
let best=0;
try{best=Number(JSON.parse(localStorage.getItem("reverse-labyrinth.best")||"0"))||0}catch(e){best=0}
/* 첫 턴 맥락 힌트: 한 번만 노출, 닫거나 첫 배치 시 다시 안 뜸 */
let hintSeen=false;
try{hintSeen=localStorage.getItem("reverse-labyrinth.hintSeen")==="1"}catch(e){hintSeen=false}
function showFirstHint(){
  if(!hintSeen&&!Object.keys(placement).length){
    if(currentBan==="spike"){
      const sp=$("firstHint").querySelector("span");
      if(sp)sp.innerHTML='<b>첫 수 추천:</b> 맹독 가시는 오늘 고장. 대신 1번 칸에 <b>화염 함정(50G)</b> — 밟으면 75 피해.';
      const hi=$("firstHint").querySelector("img");if(hi)hi.src="./assets/unit-fire.webp";
    }
    $("firstHint").hidden=false;
  }
}
function hideFirstHint(markSeen){
  $("firstHint").hidden=true;
  if(markSeen){hintSeen=true;try{localStorage.setItem("reverse-labyrinth.hintSeen","1")}catch(e){}}
}

/* ===== 프로필: 영혼 재화·스트릭·해금 (v2 1단계) =====
   데일리 보스판은 기본 7종만 사용. 해금한 유닛은 무한 스테이지(2단계)에서만 사용.
   저장은 localStorage + Neoburi.save 연동. */
let mode="daily"; // "daily" | "endless" | "archive" | "practice" | "weekly"
let currentFirstAttempt=true;
const PROFILE_KEY="reverse-labyrinth.profile.v2";
function DEFAULT_PROFILE(){
  return {souls:0,bossSouls:0,streak:0,bestStreak:0,lastStreakDate:"",updatedAt:0,wins:0,losses:0,totalClears:0,bestStage:0,perfects:0,ascension:0,
    farmDate:"",farmSouls:0,bossStageClaimed:0,archiveLog:{},
    unlocked:{},levels:{},evolved:{},leader:null,
    daily:{date:"",attempts:0,firstWin:false,firstScore:0},
    weekly:{week:-1,attempts:0,firstWin:false,firstScore:0,best:0,ascension:0}};
}
/* 저장된 프로필 병합 (신규 필드 기본값 유지, daily/weekly는 깊은 병합) */
function mergeProfileData(p){
  const d=DEFAULT_PROFILE();p=p||{};
  const m={...d,...p,daily:{...d.daily,...(p.daily||{})},weekly:{...d.weekly,...(p.weekly||{})}};
  if(!Number.isFinite(m.updatedAt))m.updatedAt=0;
  /* 결정 8건 신규 필드 마이그레이션 (구 프로필에 없으면 기본값, 깨진 값이면 기본값으로) */
  if(typeof m.farmDate!=="string")m.farmDate="";
  if(!Number.isFinite(m.farmSouls)||m.farmSouls<0)m.farmSouls=0;
  if(!Number.isFinite(m.bossStageClaimed)||m.bossStageClaimed<0)m.bossStageClaimed=0;
  if(!m.archiveLog||typeof m.archiveLog!=="object"||Array.isArray(m.archiveLog))m.archiveLog={};
  /* 구 프로필 마이그레이션: 마지막 스트릭 날짜가 없으면 첫 시도 승리한 데일리 날짜로 추정 */
  if(!m.lastStreakDate&&m.daily.firstWin&&m.daily.date)m.lastStreakDate=m.daily.date;
  return m;
}
/* 클라우드/동기 로드 프로필 채택 판정: 로컬보다 최신(updatedAt)일 때만 교체한다.
   로드 완료 전에 로컬 저장이 일어났으면(profileDirty) 교체 금지.
   updatedAt 없는 구 프로필(0)끼리는 실제 진행이 있는 쪽을 유지한다. */
let profileDirty=false;
function profileHasProgress(p){
  return !!(p&&(p.souls>0||p.bossSouls>0||p.totalClears>0||p.wins>0||p.losses>0||
    p.bestStage>0||p.streak>0||p.ascension>0||Object.keys(p.unlocked||{}).length||
    Object.keys(p.levels||{}).length||Object.keys(p.evolved||{}).length));
}
function shouldAdoptProfile(incoming){
  if(!incoming||profileDirty)return false;
  const inc=mergeProfileData(incoming);
  if(inc.updatedAt>profile.updatedAt)return true;
  if(inc.updatedAt<profile.updatedAt)return false;
  return !profileHasProgress(profile)&&profileHasProgress(inc);
}
function adoptProfile(incoming){
  profile=mergeProfileData(incoming);
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile))}catch(e){}
}
let profile=DEFAULT_PROFILE();
function loadProfile(){
  try{const raw=localStorage.getItem(PROFILE_KEY);if(raw){profile=mergeProfileData(JSON.parse(raw));return}}catch(e){}
  profile=DEFAULT_PROFILE();
}
function saveProfile(){
  profile.updatedAt=Date.now();profileDirty=true;
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile))}catch(e){}
  if(window.Neoburi){try{window.Neoburi.save({best,date:hero.date,profile},"default",{silent:true})}catch(e){console.warn(e)}}
}
function mergeProfile(){
  if(!window.Neoburi)return;
  try{const saved=window.Neoburi.loadLocal("default","reverse-labyrinth");
    if(saved&&saved.profile&&shouldAdoptProfile(saved.profile))adoptProfile(saved.profile)}catch(e){console.warn("profile loadLocal 실패",e)}
}
function renderProfile(){
  const st=$("soulText");if(st)st.textContent=profile.souls;
  const bt=$("bossSoulText");if(bt)bt.textContent=profile.bossSouls;
  const kt=$("streakText");if(kt)kt.textContent=profile.streak;
  const kr=$("keeperText");if(kr)kr.textContent=keeperRank();
  // 레일 빨간 뱃지: 살 수 있는 미해금 유닛이 있거나 이번 주 주간 챌린지를 아직 안 했을 때만 표시
  const sb=$("shopBadge");
  if(sb)sb.hidden=!SHOP_ITEMS.some(it=>!profile.unlocked[it.id]&&profile.souls>=it.price);
  const wb=$("weeklyBadge");
  if(wb){const w=weekIndex(dateStr);wb.hidden=profile.weekly.week===w&&profile.weekly.attempts>0}
}
/* ===== 연습 보상 하루 상한 (결정 8건 1번) =====
   연습/아카이브/데일리 재도전/주간 재도전의 +5와 무한 패배 위로금 +3은 하루 합산 30까지.
   데일리·주간 첫 시도 보상은 상한과 무관. 날짜가 바뀌면 누적 리셋. */
const FARM_CAP=30;
function claimFarmSouls(amount){
  const today=todayStr();
  if(profile.farmDate!==today){profile.farmDate=today;profile.farmSouls=0}
  const gain=Math.max(0,Math.min(amount,FARM_CAP-profile.farmSouls));
  profile.farmSouls+=gain;profile.souls+=gain;
  return {gain,capped:gain<amount};
}
/* 아카이브 달력용 기록: 날짜별 클리어 여부·최고 점수·플레이 수. 데일리 첫 시도와 아카이브 플레이만 쌓는다. */
function recordArchiveLog(ds,win,score){
  if(!ds||ds<LAUNCH_DATE)return;
  const cur=profile.archiveLog[ds]||{win:false,score:0,plays:0};
  cur.win=cur.win||!!win;cur.score=Math.max(cur.score||0,score||0);cur.plays=(cur.plays||0)+1;
  profile.archiveLog[ds]=cur;
}
function recordDailyAttempt(){
  if(mode!=="daily")return true;
  refreshDateContext(true);
  const ds=hero.date||dateStr; // 자정을 넘겨 시작한 판은 그 퍼즐 날짜로 기록
  if(profile.daily.date!==ds){
    profile.daily={date:ds,attempts:0,firstWin:false,firstScore:0};
  }
  profile.daily.attempts++;
  currentFirstAttempt=profile.daily.attempts===1;
  saveProfile();
  return currentFirstAttempt;
}
/* 무한 덱: 보유 몬스터·함정 + 진화형. 리더 지정·덱 팝업은 현재 mode와 무관하게 이 기준. */
function endlessDeckUnits(){
  const ids=Object.keys(BASE_UNITS).concat(Object.keys(NEW_UNITS).filter(id=>profile.unlocked[id]));
  return ids.map(id=>profile.evolved[id]?EVOLUTIONS[id].id:id);
}
function deckUnits(){
  if(mode==="endless")return endlessDeckUnits();
  return Object.keys(BASE_UNITS);
}
/* 자정/주간 경계 처리: 날짜가 바뀌면 오늘의 데일리를 재생성한다.
   시뮬레이션 진행 중이거나 아카이브·연습·무한·주간 플레이 중에는 현재 판을 건드리지 않고,
   데일리 배치 화면이면 새 데일리로 리셋한다. 허브에서는 호출한 showHub가 다시 그린다. */
function refreshDateContext(fromHub){
  const now=todayStr();
  if(now===dateStr)return false;
  dateStr=now;dailyCtx=makeDaily(dateStr);dailyHero=dailyCtx.hero;
  const ad=$("archiveDate");
  if(ad){ad.max=yesterdayStr();if(!ad.value||ad.value>=dateStr)ad.value=yesterdayStr()}
  renderProfile();
  if(phase==="sim"||fromHub)return true;
  if(document.body.classList.contains("hub")){showHub(hubView);return true}
  if(mode==="daily"&&phase==="place")startDaily();
  return true;
}
loadProfile();
let endlessStage=1,endlessRunSouls=0;
/* ===== 키퍼 랭크·강화·진화·리더 (3단계) =====
   키퍼 랭크: 누적 클리어 2회마다 +1, 최대 6랭크. 무한 예산 +10G/랭크 (최대 +60).
   강화: 영혼으로 유닛 레벨업. 상한 Lv 5, 레벨마다 HP·공격력(함정 피해·폭발 포함) +10%, 비용 점증 (50/100/150/200/250).
   진화: Lv 3 + 보스 영혼 + 영혼으로 상위 형태. 레벨은 유지, 리더가 진화하면 리더도 진화형으로 교체.
   리더: 몬스터 1기 지정, 팀 전체 버프. 모두 무한 스테이지 전용 (데일리는 기본 7종·무보정). */
const RANK_TITLES=["견습 키퍼","수습 키퍼","정식 키퍼","숙련 키퍼","고급 키퍼","명예 키퍼","미궁의 왕"];
function keeperRank(){return Math.min(6,Math.floor((profile.totalClears||0)/2))}
function enhanceCost(id){return 50*((profile.levels[id]||0)+1)}
function enhanceUnit(id){
  const owned=Object.keys(BASE_UNITS).includes(id)||!!profile.unlocked[id];
  if(!owned)return false;
  const lv=profile.levels[id]||0;
  if(lv>=5)return false;
  const cost=enhanceCost(id);
  if(profile.souls<cost){Sound.SFX.error();setStatus(`영혼이 부족해요. 보유 ${profile.souls} / 필요 ${cost}.`,true);return false}
  profile.souls-=cost;profile.levels[id]=lv+1;
  saveProfile();renderProfile();Sound.SFX.good();
  showShop();
  return true;
}
function evolveUnit(id){
  const ev=EVOLUTIONS[id];
  if(!ev||profile.evolved[id])return false;
  if((profile.levels[id]||0)<ev.reqLevel){Sound.SFX.error();setStatus(`${unitDef(id).name}${josa(unitDef(id).name,"은","는")} Lv ${ev.reqLevel} 이상이어야 진화할 수 있어요.`,true);return false}
  if(profile.bossSouls<ev.bossSouls){Sound.SFX.error();setStatus(`보스 영혼이 부족해요. 보유 ${profile.bossSouls} / 필요 ${ev.bossSouls}.`,true);return false}
  if(profile.souls<ev.souls){Sound.SFX.error();setStatus(`영혼이 부족해요. 보유 ${profile.souls} / 필요 ${ev.souls}.`,true);return false}
  profile.bossSouls-=ev.bossSouls;profile.souls-=ev.souls;profile.evolved[id]=true;
  if(profile.leader===id)profile.leader=ev.id;
  saveProfile();renderProfile();Sound.SFX.good();
  showShop();
  return true;
}
function setLeader(id){
  if(id&&!(endlessDeckUnits().includes(id)&&unitDef(id)&&unitDef(id).kind==="monster"))return false;
  profile.leader=(profile.leader===id)?null:id;
  saveProfile();Sound.SFX.select();
  showShop();
  return true;
}
/* 보물 수호자: 조합 풀에서 guardian이 나오면 9번 칸에 골렘이 무료로 서 있다.
   플레이어 배치가 아니므로 예산·슬롯에 안 들어가고, 회수·이동도 안 된다. */
function fullPlacement(){
  const pl={...placement};
  if(hero.guardian)pl[9]="golem";
  return pl;
}
function startDaily(){
  refreshDateContext(true);
  mode="daily";hero=dailyHero;currentMod=dailyCtx.mod;currentBan=dailyCtx.ban;currentWeeklyRule=null;currentFirstAttempt=true;
  $("sheet").hidden=true;
  $("dateChip").textContent=dateStr+" BOSS";
  resetRound();
}
function startEndless(){
  refreshDateContext(true);
  mode="endless";endlessStage=1;endlessRunSouls=0;currentMod=null;currentBan=null;currentWeeklyRule=null;hero=makeEndlessHero(1);
  $("sheet").hidden=true;
  $("dateChip").textContent="무한 스테이지 1";
  resetRound();
}
/* ===== 아카이브 + 연습 모드 (아이디어 4) =====
   아카이브: 과거 날짜의 데일리 정의를 그대로 재생. 스트릭·랭킹·보스 영혼 미반영(연습 영혼 +5만).
   연습: 임의 시드 퍼즐. 점수·스트릭과 무관. 둘 다 기본 7종만 사용. */
let archiveDate="";
function startArchive(ds){
  refreshDateContext(true);
  if(!ds||ds<LAUNCH_DATE||ds>=dateStr)return false;
  mode="archive";archiveDate=ds;
  const ctx=makeDaily(ds);hero=ctx.hero;currentMod=ctx.mod;currentBan=ctx.ban;currentFirstAttempt=false;
  $("sheet").hidden=true;
  $("dateChip").textContent=ds+" 아카이브";
  resetRound();
  return true;
}
function startPractice(){
  refreshDateContext(true);
  mode="practice";archiveDate="";
  const ctx=makePractice();hero=ctx.hero;currentMod=ctx.mod;currentBan=ctx.ban;currentFirstAttempt=false;
  $("sheet").hidden=true;
  $("dateChip").textContent="연습 퍼즐";
  resetRound();
}
/* ===== 주간 챌린지 (아이디어 8) =====
   주간 기록은 주가 바뀌면 초기화하고, 그때의 어센션을 스냅샷으로 저장한다.
   스냅샷 덕분에 이번 주 승리로 오른 어센션은 다음 주 퍼즐부터 적용된다. */
function resetWeeklyRecord(w){
  profile.weekly={week:w,attempts:0,firstWin:false,firstScore:0,best:0,ascension:profile.ascension};
  saveProfile();
}
function startWeekly(){
  refreshDateContext(true);
  mode="weekly";
  const w=weekIndex(dateStr);
  if(profile.weekly.week!==w)resetWeeklyRecord(w);
  const ctx=makeWeekly(w,profile.weekly.ascension);
  hero=ctx.hero;currentMod=ctx.mod;currentBan=ctx.ban;currentWeeklyRule=ctx.rule;currentFirstAttempt=false;
  $("sheet").hidden=true;
  $("dateChip").textContent=`주간 · ${weekStartStr(w).slice(5)} 시작`;
  resetRound();
}
function recordWeeklyAttempt(){
  if(mode!=="weekly")return false;
  refreshDateContext(true);
  const w=hero.week!=null?hero.week:weekIndex(dateStr); // 주 경계를 넘겨 시작한 판은 그 주 기록으로
  if(profile.weekly.week!==w)resetWeeklyRecord(w);
  profile.weekly.attempts++;
  saveProfile();
  return profile.weekly.attempts===1;
}

/* ===== 렌더링 ===== */
function spent(){return Object.values(placement).reduce((a,id)=>a+effectiveUnit(id).cost,0)}
function counts(){let m=0,t=0;for(const id of Object.values(placement))(unitDef(id).kind==="monster"?m++:t++);return{m,t}}
function renderHero(hp,potions,state){
  $("heroName").textContent="용사 "+hero.name;
  $("heroSub").textContent=`오늘의 침공자 · ${hero.date}`+(hero.bossTrait==="RAGE"?" · 분노 ×1.3":"")+(hero.traits.includes("BERSERKER")?" · 광전사 시 ×1.5":"");
  $("heroAtk").textContent=hero.atk;
  $("heroPot").textContent="×"+potions;
  const pct=clamp(hp/hero.maxHp*100,0,100);
  $("heroHpFill").style.width=pct+"%";
  $("heroHpText").textContent=`HP ${hp} / ${hero.maxHp}`;
  if(state)$("heroState").textContent=state;
}
/* 추천/카운터 유닛은 현재 mode에서 실제로 쓸 수 있는 것만 (금지 유닛 제외, 무한에서는 진화형으로 치환) */
function usableCounterUnits(c){
  const deck=deckUnits();
  const banApplies=mode==="daily"||mode==="archive"||mode==="practice";
  return c.units.map(id=>(mode==="endless"&&profile.evolved[id])?EVOLUTIONS[id].id:id)
    .filter(id=>deck.includes(id)&&!(banApplies&&id===currentBan));
}
function renderTraits(){
  let tags=hero.traits.map(t=>{
    const tr=TRAITS[t];
    return `<span class="tag ${tr.cls}" data-trait="${t}" role="button" tabindex="0" title="${tr.desc}">${tr.label}</span>`;
  }).join("");
  if(hero.bossTrait){
    const bt=BOSS_TRAITS[hero.bossTrait];
    tags+=`<span class="tag ${bt.cls}" data-boss="${hero.bossTrait}" role="button" tabindex="0" title="${bt.desc}">${bt.label}</span>`;
  }
  if(hero.isSunday)tags+=`<span class="tag ${BOSS_SUNDAY.cls}" data-sunday="1" role="button" tabindex="0" title="${BOSS_SUNDAY.desc}">${BOSS_SUNDAY.label}</span>`;
  $("heroTraits").innerHTML=tags;
  /* 특성 칩 탭 → 상세 설명 (1탭): 라벨·설명·카운터 문구를 카운터 줄(=traitCounters)에 펼친다 */
  document.querySelectorAll("#heroTraits .tag").forEach(el=>{
    attachTap(el,()=>{Sound.SFX.click();showTraitDetail(el)});
  });
  // 카운터 + 오늘의 추천 조합: 들어오는 적을 보고 고르는 것이 전략의 본질
  const counters=hero.traits.map(t=>{
    const c=TRAIT_COUNTERS[t];if(!c)return null;
    return `${TRAITS[t].label}→${c.text}`;
  }).filter(Boolean).join(" · ");
  const recIds=[];
  for(const t of hero.traits){
    const c=TRAIT_COUNTERS[t];if(!c)continue;
    for(const id of usableCounterUnits(c))if(!recIds.includes(id))recIds.push(id);
  }
  const rec=recIds.slice(0,3).map(id=>unitDef(id).name).join(" · ");
  const tc=$("traitCounters");
  if(tc)tc.textContent=(counters?`카운터: ${counters}`:"")+(rec?`  ·  오늘의 추천: ${rec}`:"");
  // 보스 배너 규칙 줄: 데일리는 요일 모디파이어 + 내일 예고 (+오늘 고장 유닛),
  // 주간은 요일 모디파이어 대신 주간 규칙, 무한은 비움.
  const hm=$("heroMod");
  if(hm){
    if(mode==="endless"){hm.textContent="";}
    else if(mode==="weekly"){
      hm.textContent=currentWeeklyRule?`주간 규칙: ${currentWeeklyRule.name} — ${currentWeeklyRule.desc} · 어센션 ${hero.ascension||0}`:"";
    }else{
      const tm=weekdayMod(nextDateStr(dateStr));
      const wd=["일","월","화","수","목","금","토"][new Date(nextDateStr(dateStr)+"T00:00:00").getDay()];
      hm.textContent=(currentMod?`오늘: ${currentMod.name} — ${currentMod.desc} · 내일(${wd}): ${tm.name}`:"")
        +(currentBan?` · 고장: ${unitDef(currentBan).name}`:"");
    }
  }
}
/* 특성 칩 상세: 카운터 줄을 펼치고 해당 특성의 설명·카운터 전술을 보여준다 */
function showTraitDetail(el){
  let title="",desc="",counterText="",counterIds=[];
  if(el.dataset.trait){
    const t=el.dataset.trait,tr=TRAITS[t],c=TRAIT_COUNTERS[t];
    title=tr.label;desc=tr.desc;
    if(c){counterText=c.text;counterIds=usableCounterUnits(c)}
  }else if(el.dataset.boss){
    const bt=BOSS_TRAITS[el.dataset.boss];title=bt.label;desc=bt.desc;
  }else if(el.dataset.sunday){
    title=BOSS_SUNDAY.label;desc=BOSS_SUNDAY.desc;
  }
  if(!title)return;
  /* 카운터 줄 오버레이는 띄우지 않는다 — 상세는 아래 팝업으로만 (칩·토글 가림 방지) */
  const box=$("unitSheetBox");
  box.innerHTML=`
    <div class="sheet-kicker">용사 특성</div>
    <h2>${title}</h2>
    <p>${desc}</p>
    ${counterText?`<p><b style="color:var(--teal)">카운터</b> · ${counterText}</p>`:""}
    ${counterIds.length?`<div class="trait-counter-units">${counterIds.map(id=>`<div class="cu">${unitImg(id)}${unitDef(id).name}</div>`).join("")}</div>`:""}
    <div class="actions"><button id="btnTraitClose" class="primary">확인</button></div>`;
  unitPopupId=null;
  $("unitSheet").hidden=false;Sound.SFX.click();
  $("btnTraitClose").onclick=()=>{Sound.SFX.click();closeUnitPopup()};
}
/* 탭 판정: pointerdown 위치를 기록하고 pointerup에서 이동 거리 10px 미만일 때만 실행한다.
   스와이프·스크롤 시작(pointercancel 포함)에는 선택·배치·회수가 발동하지 않는다.
   키보드 Enter/Space는 click(detail===0)으로 들어오므로 그 경우에만 click으로 처리해 중복 실행을 막는다. */
function attachTap(el,fn){
  let start=null;
  el.addEventListener("pointerdown",e=>{start={id:e.pointerId,x:e.clientX,y:e.clientY}});
  el.addEventListener("pointerup",e=>{
    if(!start||e.pointerId!==start.id)return;
    const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y);
    start=null;
    if(moved<10)fn(e);
  });
  el.addEventListener("pointercancel",()=>{start=null});
  el.addEventListener("click",e=>{if(e.detail===0)fn(e)});
}
function defaultStatus(){return "유닛을 고른 뒤 빈 칸을 탭하거나, 드래그해 배치하세요."}
function setStatus(msg,isErr){
  const el=$("placeStatus");if(!el)return;
  el.textContent=msg;el.classList.toggle("err",!!isErr);
}
/* 선택 표시만 부분 갱신 — 보드/덱 전체를 다시 그리지 않아 빠른 탭·드래그 중 노드가 사라지지 않는다 */
function updateSelection(){
  document.querySelectorAll("#board .tile").forEach(t=>t.classList.toggle("selected",Number(t.dataset.tile)===selectedTile));
  document.querySelectorAll("#deck .unit").forEach(u=>u.setAttribute("aria-pressed",String(u.dataset.unit===selectedUnit)));
}
/* 유닛을 새로 배치할 수 없는 사유 (null이면 배치 가능). 비활성화 대신 사유를 안내하기 위해 쓴다. */
function unitBlockReason(id){
  if(phase!=="place")return "지금은 배치할 수 없어요.";
  if(!deckUnits().includes(id))return "데일리 보스판에서는 기본 7종만 사용할 수 있어요.";
  if(mode!=="endless"&&mode!=="weekly"&&id===currentBan)return "오늘은 고장 나서 사용할 수 없어요. (일일 로테이션)";
  const u=effectiveUnit(id),c=counts();
  if(u.kind==="monster"&&c.m>=MAX_MONSTER)return "몬스터는 최대 3기까지예요.";
  if(u.kind==="trap"&&c.t>=effectiveMaxTrap())return `함정은 최대 ${effectiveMaxTrap()}개까지예요.`;
  if(spent()+u.cost>hero.budget)return `예산 부족: ${u.name}${josa(u.name,"은","는")} ${u.cost}G인데 남은 예산은 ${hero.budget-spent()}G예요.`;
  return null;
}
function failPlace(msg){Sound.SFX.error();logLine(msg,"bad");setStatus(msg,true)}
function renderBoard(heroPos){
  const b=$("board");b.innerHTML="";
  // 스네이크 배치: 위 1→5, 아래 10→6
  const order=[1,2,3,4,5,10,9,8,7,6];
  const arrow=n=>n<5?'<span class="path-arrow r">›</span>':n===5?'<span class="path-arrow d">›</span>':n<10?'<span class="path-arrow l">‹</span>':"";
  const heroToken=n=>heroPos===n?'<img class="hero-token" src="./assets/hero.webp" alt="용사">':"";
  for(const n of order){
    const d=document.createElement("button");
    d.className="tile"+(n===10?" treasure":"")+(selectedTile===n?" selected":"")+(heroPos===n?" hero":"")+
      (hero.guardian&&n===9?" guardian":"")+
      (placement[n]&&unitDef(placement[n]).kind==="monster"?" monster":"");
    d.setAttribute("role","gridcell");
    d.dataset.tile=n;
    if(n===10){
      d.innerHTML=`<span class="num">10</span>${propImg("chest","uimg")}<span class="nm">보물상자</span>${heroToken(n)}`;
      d.disabled=true;d.style.cursor="default";
    }else if(hero.guardian&&n===9){
      const g=effectiveUnit("golem");
      d.innerHTML=`<span class="num">9</span>${arrow(n)}<span class="shadow-oval"></span>${unitImg("golem")}<span class="nm">수호자 골렘</span><span class="hp-mini">${curImg("heart")}${g.hp}</span>${heroToken(n)}`;
      d.setAttribute("aria-disabled","true");d.style.cursor="default";d.title="보물 수호자 — 오늘의 조합 풀에서 나온 무료 수호자";
      attachTap(d,()=>setStatus("9번 칸은 보물 수호자 골렘이 지키고 있어요. 무료로 싸워줍니다.",false));
    }else{
      const id=placement[n];
      const u=id?effectiveUnit(id):null;
      d.innerHTML=`<span class="num">${n}</span>${arrow(n)}`+
        (u?`<span class="shadow-oval"></span>${unitImg(id)}<span class="nm">${u.name}</span>`+
            (u.kind==="monster"?`<span class="hp-mini">${curImg("heart")}${u.hp}</span>`:"")
          :`<span class="nm empty">빈 칸</span>`)+heroToken(n);
      attachTap(d,()=>onTile(n));
    }
    b.append(d);
  }
}
function renderDeck(){
  const deck=$("deck");deck.innerHTML="";
  const sp=spent();
  for(const id of deckUnits()){
    const u=effectiveUnit(id);
    const banned=mode!=="endless"&&mode!=="weekly"&&id===currentBan;
    const placedCount=Object.values(placement).filter(x=>x===id).length;
    // 배치 단계에서는 비활성화하지 않고 탭 시 사유를 안내한다 (무반응 탭이 "배치 실패"로 보이던 원인).
    // 시뮬레이션 중일 때만 완전히 비활성화한다.
    const reason=unitBlockReason(id);
    const d=document.createElement("button");
    /* 레어도 프레임: 비용 기준 — 100G+ 금색(희귀), 60G+ 파랑(고급), 그 외 기본 */
    const rar=u.cost>=100?" rar-rare":u.cost>=60?" rar-uncommon":"";
    d.className="unit"+(u.kind==="trap"?" trap":"")+(reason?" unavailable":"")+rar;
    d.dataset.unit=id;
    d.setAttribute("aria-pressed",String(selectedUnit===id));
    if(reason)d.setAttribute("aria-disabled","true");
    d.disabled=phase!=="place";
    d.innerHTML=`${banned?'<span class="banned-ribbon">고장</span>':""}${placedCount?`<span class="placed-badge">${placedCount}</span>`:""}${unitImg(id)}<b>${u.name}</b><small class="desc">${u.desc}</small><span class="cost">${curImg("gold")}${u.cost}G</span>`;
    attachTap(d,()=>onUnitTap(id));
    d.addEventListener("pointerdown",e=>dragStart(e,id));
    deck.append(d);
  }
}
function onUnitTap(id){
  if(phase!=="place")return;
  /* TFT식 탭-상세: 이미 열린 팝업의 카드를 다시 탭하면 팝업을 닫고 선택을 해제한다 */
  if(unitPopupId===id){closeUnitPopup();selectedUnit=null;setStatus(defaultStatus(),false);updateSelection();return}
  if(unitPopupId)closeUnitPopup();
  const reason=unitBlockReason(id);
  if(reason){failPlace(reason);return}
  /* 같은 카드를 다시 탭하면 상세 팝업 (선택은 유지 — 닫으면 빈 칸 탭으로 바로 배치) */
  if(selectedUnit===id){openUnitPopup(id);return}
  selectedUnit=id;Sound.SFX.select();
  if(selectedUnit){const u=unitDef(id);setStatus(`${u.name}(${u.cost}G) 선택됨 — 빈 칸을 탭하거나 드래그해 배치하세요.`,false)}
  else setStatus(defaultStatus(),false);
  updateSelection();
}
/* ===== 유닛 상세 팝업 (TFT식: 탭=선택, 다시 탭=상세) =====
   팝업이 열려 있어도 선택은 유지된다 — 닫으면 빈 칸 탭으로 바로 배치할 수 있다. */
let unitPopupId=null;
function openUnitPopup(id){
  /* 허브 덱 팝업은 직전 모드가 아닌 무한 스테이지 1 기준(강화·리더 반영) 스탯·예산으로 표시 */
  const inHub=document.body.classList.contains("hub");
  const u=inHub?(endlessUnitMap(1,endlessDeckUnits())[id]||unitDef(id)):effectiveUnit(id);
  const baseId=EVOLVED_FROM[id]||id;
  const lv=profile.levels[baseId]||0;
  const banned=!inHub&&mode!=="endless"&&mode!=="weekly"&&id===currentBan;
  const placedCount=inHub?0:Object.values(placement).filter(x=>x===id).length;
  const kindLabel=u.kind==="monster"?"몬스터":"함정";
  let stat="";
  if(u.kind==="monster"){
    stat=`HP ${u.hp} · 공격력 ${u.atk}`;
    if(u.absorb)stat+=` · 피해 흡수 ${Math.round(u.absorb*100)}%`;
    if(u.fire)stat+=` · 화염 공격`;
    if(u.explode)stat+=` · 처치 시 폭발 ${u.explode}`;
    if(u.freeze)stat+=` · 빙결 ${u.freeze}턴`;
    if(u.lifesteal)stat+=` · 흡혈 ${u.lifesteal}`;
  }else{
    stat=`피해 ${u.dmg}`;
    if(u.poison)stat+=` · 중독 ${u.poison}칸`;
    if(u.knock)stat+=` · 넉백 ${u.knock}칸 (1회용)`;
    if(u.rewind)stat+=` · 되돌림 ${u.rewind}칸 (1회용)`;
    if(u.curse)stat+=` · 물약 회복 절반 저주`;
    if(u.fire)stat+=` · 화염 피해`;
  }
  const box=$("unitSheetBox");
  box.innerHTML=`
    <div class="unit-detail-art"><span class="kind-chip">${kindLabel}${lv?` · Lv ${lv}`:""}${profile.evolved[baseId]?" · 진화형":""}</span>${unitImg(id)}</div>
    <h2>${u.name}</h2>
    <p>${u.desc}</p>
    <div class="stat-rows">
      <div class="stat-card"><div class="k">${u.kind==="monster"?"체력 / 공격력":"피해"}</div><div class="v">${u.kind==="monster"?`${u.hp} / ${u.atk}`:u.dmg}</div><div class="s">${stat}</div></div>
      <div class="stat-card"><div class="k">배치 비용</div><div class="v">${curImg("gold")} ${u.cost}G</div><div class="s">${inHub?`무한 예산 ${280+keeperRank()*10}~${300+keeperRank()*10}G`:`남은 예산 ${hero.budget-spent()}G${placedCount?` · 배치 ${placedCount}개`:""}`}</div></div>
    </div>
    ${inHub?`<p class="mini">스탯은 무한 스테이지 1 기준(강화·리더 반영)이며 스테이지마다 ×1.02 강해져요. 데일리 보스판에서는 기본 7종만 사용할 수 있어요.</p>`
    :`${banned?`<p style="color:#ff9a9a">오늘 고장 — 오늘은 사용할 수 없어요.</p>`:""}
    <p class="mini">선택된 상태로 유지돼요 — 팝업을 닫고 빈 칸을 탭하면 바로 배치됩니다.</p>`}
    <div class="actions">
      <button id="btnUnitClose" class="primary">닫기</button>
      <button id="btnUnitDeselect">선택 해제</button>
    </div>`;
  $("unitSheet").hidden=false;unitPopupId=id;
  Sound.SFX.select();
  $("btnUnitClose").onclick=()=>{Sound.SFX.click();closeUnitPopup()};
  $("btnUnitDeselect").onclick=()=>{Sound.SFX.click();closeUnitPopup();selectedUnit=null;setStatus(defaultStatus(),false);updateSelection()};
}
function closeUnitPopup(){
  const s=$("unitSheet");if(s)s.hidden=true;unitPopupId=null;
}
/* 배치 시도 (탭-탭 / 드래그 공용). 성공 시 true */
function tryPlace(n,unitId){
  if(hero.guardian&&n===9){failPlace("9번 칸은 보물 수호자 골렘이 지키고 있어요.");return false}
  if(placement[n]){failPlace(`${n}번 칸에는 이미 ${unitDef(placement[n]).name}${josa(unitDef(placement[n]).name,"이","가")} 있어요 — 탭하면 회수할 수 있어요.`);return false}
  const reason=unitBlockReason(unitId);
  if(reason){failPlace(reason);return false}
  const u=unitDef(unitId);
  placement[n]=unitId;
  closeUnitPopup(); // 배치 성공 시 상세 팝업은 닫는다 (팝업이 보드를 가리지 않게)
  Sound.SFX.place();
  logLine(`${n}번 칸에 ${u.name} 배치 (${u.cost}G)`,"good");
  hideFirstHint(true); // 첫 배치 완료 → 맥락 힌트 종료
  selectedUnit=null;selectedTile=null;
  renderAll();
  setStatus(`${n}번 칸에 ${u.name} 배치 완료 — 남은 예산 ${hero.budget-spent()}G.`,false);
  return true;
}
/* ===== 드래그 배치 (포인터 기반, 탭-탭 방식과 병행) =====
   pointerdown에서 유닛이 선택되고, 10px 이상 움직이면 고스트가 따라다니는 드래그로 전환.
   놓는 순간 elementFromPoint로 타일을 찾아 tryPlace로 배치한다. */
let drag=null; // {id,pointerId,x0,y0,active}
function dragStart(e,id){
  if(phase!=="place")return;
  if(unitBlockReason(id))return; // 배치 불가 유닛은 드래그 시작 안 함
  drag={id,pointerId:e.pointerId,x0:e.clientX,y0:e.clientY,active:false};
}
function dragGhostEl(){
  let g=$("dragGhost");
  if(!g){g=document.createElement("div");g.id="dragGhost";g.setAttribute("aria-hidden","true");g.hidden=true;document.body.append(g)}
  return g;
}
function markDropTiles(){
  document.querySelectorAll("#board .tile").forEach(t=>{
    const n=Number(t.dataset.tile);
    t.classList.add(n===10||placement[n]||(hero.guardian&&n===9)?"drop-no":"drop-ok");
  });
}
function markDropHover(x,y){
  const el=document.elementFromPoint(x,y);
  const tile=el&&el.closest?el.closest(".tile"):null;
  document.querySelectorAll("#board .tile.drop-hover").forEach(t=>t.classList.remove("drop-hover"));
  if(tile&&tile.classList.contains("drop-ok"))tile.classList.add("drop-hover");
}
function dragMove(e){
  if(!drag||e.pointerId!==drag.pointerId)return;
  if(!drag.active){
    if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<10)return;
    drag.active=true;
    selectedUnit=drag.id;updateSelection();
    closeUnitPopup(); // 드래그로 전환되면 상세 팝업은 닫는다 (탭-상세와 충돌 방지)
    const u=unitDef(drag.id),g=dragGhostEl();
    g.innerHTML=`${unitImg(drag.id)}<b>${u.name}</b><span class="cost">${u.cost}G</span>`;
    g.hidden=false;
    $("board").classList.add("dragging");
    markDropTiles();
    setStatus(`${u.name}${josa(u.name,"을","를")} 드래그 중 — 빈 칸 위에 놓으세요.`,false);
  }
  const g=$("dragGhost");
  if(g){g.style.left=e.clientX+"px";g.style.top=e.clientY+"px"}
  markDropHover(e.clientX,e.clientY);
}
function dragCleanup(){
  const g=$("dragGhost");if(g)g.hidden=true;
  $("board").classList.remove("dragging");
  document.querySelectorAll("#board .tile").forEach(t=>t.classList.remove("drop-ok","drop-no","drop-hover"));
}
function dragEnd(e){
  if(!drag||e.pointerId!==drag.pointerId)return;
  const d=drag;drag=null;dragCleanup();
  if(!d.active)return; // 탭이었던 경우: attachTap의 pointerup 판정에서 선택 처리됨
  const el=document.elementFromPoint(e.clientX,e.clientY);
  const tile=el&&el.closest?el.closest(".tile"):null;
  if(!tile||tile.dataset.tile==null||Number(tile.dataset.tile)===10){
    Sound.SFX.error();setStatus("보드에 놓지 않았어요 — 빈 칸 위에 유닛을 놓으세요.",true);updateSelection();return;
  }
  tryPlace(Number(tile.dataset.tile),d.id);
}
function dragCancel(e){
  if(!drag||e.pointerId!==drag.pointerId)return;
  const wasActive=drag.active;drag=null;dragCleanup();
  if(wasActive)setStatus("드래그가 취소됐어요 — 유닛을 다시 끌어 빈 칸에 놓으세요.",false);
}
document.addEventListener("pointermove",dragMove);
document.addEventListener("pointerup",dragEnd);
document.addEventListener("pointercancel",dragCancel);
function renderBudget(){
  const c=counts();
  $("goldText").textContent=`${spent()} / ${hero.budget} G`;
  $("slotText").textContent=`몬스터 ${c.m}/${MAX_MONSTER} · 함정 ${c.t}/${effectiveMaxTrap()}`;
  const fill=$("budgetFill");
  if(fill)fill.style.width=clamp(spent()/hero.budget*100,0,100)+"%";
  $("bestText").textContent=best>0?best+"점":"없음";
}
function renderAll(heroPos){renderHero(hero.maxHp,hero.potions);renderTraits();renderBoard(heroPos);renderDeck();renderBudget();renderProfile()}
function logLine(text,cls){
  if(cls==="bad")setLogOpen(true); // 오류 안내는 바로 보이게
  const p=document.createElement("p");if(cls)p.className=cls;p.textContent=text;
  const log=$("log");log.append(p);log.scrollTop=log.scrollHeight;
}
function logClear(){$("log").innerHTML=""}
/* 전투 로그 접기/펼치기 — 기본 접힘, 시뮬레이션 개시·오류 로그 시 자동 펼침 */
function setLogOpen(open){
  const w=$("logWrap");if(!w)return;
  w.classList.toggle("collapsed",!open);
  const t=$("btnLogToggle");
  if(t){t.setAttribute("aria-expanded",String(open));$("logToggleLabel").textContent=open?"접기 ▴":"펼치기 ▾"}
}
$("btnLogToggle").onclick=()=>{Sound.SFX.click();setLogOpen($("logWrap").classList.contains("collapsed"))};
/* 특성 카운터·추천은 1탭 뒤에: 보스 배너에는 특성 칩만, 상세는 토글 버튼으로 */
/* 카운터·추천은 팝업으로 연다 — 배너 위 오버레이가 특성 칩·토글을 덮던 결함 제거.
   설명은 팝업 뒤로 분리한다는 프레임 규칙과도 맞는다. */
$("btnCounters").onclick=()=>{Sound.SFX.click();
  const lines=hero.traits.map(t=>{const c=TRAIT_COUNTERS[t];if(!c)return "";
    return `<p><b>${TRAITS[t].label}</b> → ${c.text}</p>`}).join("");
  const recIds=[];
  for(const t of hero.traits){const c=TRAIT_COUNTERS[t];if(!c)continue;
    for(const id of usableCounterUnits(c))if(!recIds.includes(id))recIds.push(id);}
  const rec=recIds.slice(0,3);
  const box=$("unitSheetBox");
  box.innerHTML=`
    <div class="sheet-kicker">오늘의 보스</div>
    <h2>카운터 · 오늘의 추천</h2>
    <div class="counter-lines">${lines||"<p>특별한 카운터가 없어요.</p>"}</div>
    ${rec.length?`<p class="counter-rec">오늘의 추천</p>
    <div class="trait-counter-units">${rec.map(id=>`<div class="cu">${unitImg(id)}${unitDef(id).name}</div>`).join("")}</div>`:""}
    <div class="actions"><button id="btnCounterClose" class="primary">확인</button></div>`;
  unitPopupId=null;
  $("unitSheet").hidden=false;
  $("btnCounterClose").onclick=()=>{Sound.SFX.click();closeUnitPopup()}};

/* ===== 배치 상호작용 ===== */
function onTile(n){
  if(phase!=="place")return;
  if(hero.guardian&&n===9){Sound.SFX.select();setStatus("9번 칸은 보물 수호자 골렘이 지키고 있어요. 무료로 싸워줍니다.",false);return}
  if(placement[n]){ // 회수
    const u=unitDef(placement[n]);
    delete placement[n];selectedTile=null;
    Sound.SFX.refund();
    logLine(`${n}번 칸 ${u.name} 회수 (환불)`,"info");
    renderAll();
    setStatus(`${n}번 칸 ${u.name}${josa(u.name,"을","를")} 회수했어요 — 남은 예산 ${hero.budget-spent()}G.`,false);
    return;
  }
  if(selectedUnit){tryPlace(n,selectedUnit);return}
  // 유닛 미선택 탭: 예전에는 조용히 선택만 토글돼 "아무 일도 안 일어남"으로 보였음 → 상태바 안내
  selectedTile=selectedTile===n?null:n;Sound.SFX.select();
  if(selectedTile!=null)setStatus(`${n}번 칸을 선택했어요 — 아래 덱에서 배치할 유닛을 고르세요.`,false);
  else setStatus(defaultStatus(),false);
  updateSelection();
}

/* ===== 예측 시뮬레이터 (1회) ===== */
$("btnPredict").onclick=()=>{
  if(phase!=="place")return;
  if(predictUsed){logLine("예측은 판당 1회만 가능합니다.","bad");return}
  if(!Object.keys(placement).length){logLine("먼저 유닛을 배치하세요.","bad");return}
  predictUsed=true;
  Sound.SFX.transition();
  const r=simulate(hero,fullPlacement(),effectiveUnitMap());
  logLine(`예측: ${r.win?`승리! 용사가 ${r.deathTile}번 칸에서 쓰러집니다 (용사 남은 HP ${r.hpLeft})`:`패배 예상 — 용사가 보물상자에 도달합니다 (입힌 피해 ${r.damageDealt})`}`,r.win?"good":"bad");
  renderAll();
};

/* ===== 배치 초기화 ===== */
$("btnReset").onclick=()=>{
  if(phase!=="place")return;
  placement={};selectedUnit=null;selectedTile=null;
  Sound.SFX.click();
  logLine("배치를 초기화했습니다.","info");renderAll();setStatus(defaultStatus(),false);
};

/* ===== 시뮬레이션 재생 ===== */
$("btnStart").onclick=()=>{
  if(phase!=="place")return;
  if(mode==="daily"&&refreshDateContext()){setStatus("날짜가 바뀌어 새 데일리 보스로 교체됐어요 — 새 보스에 맞게 배치하세요.",false);return}
  if(!Object.keys(placement).length){logLine("먼저 유닛을 배치하세요.","bad");return}
  closeUnitPopup();
  phase="sim";simResult=simulate(hero,fullPlacement(),effectiveUnitMap());
  recordDailyAttempt();
  if(mode==="weekly")recordWeeklyAttempt();
  simEvents=simResult.events;simIdx=0;
  Sound.SFX.transition();
  logClear();setLogOpen(true);logLine("전투 개시!","info");document.body.classList.add("sim");
  $("board").classList.add("shudder","glow");
  setTimeout(()=>$("board").classList.remove("shudder"),600);
  $("btnStart").disabled=true;$("btnPredict").disabled=true;$("btnReset").disabled=true;
  $("speedRow").hidden=false;
  renderAll();
  const stepMs=()=>Math.round(650/speed);
  const step=()=>{
    if(simIdx>=simEvents.length){finishSim();return}
    const e=simEvents[simIdx++];
    logLine(e.text,e.type);
    Sound.playEvent(e);
    if(e.pos!=null)renderBoard(e.pos);
    if(e.hp!=null)renderHero(e.hp,e.potions,e.type==="enter"?`${e.pos}번 칸` :undefined);
    simTimer=setTimeout(step,stepMs());
  };
  step();
};
document.querySelectorAll("#speedRow button").forEach(b=>{
  b.onclick=()=>{speed=Number(b.dataset.speed);Sound.SFX.click();
    document.querySelectorAll("#speedRow button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))};
});

function finishSim(){
  clearTimeout(simTimer);phase="result";document.body.classList.remove("sim");
  closeUnitPopup();
  $("board").classList.remove("glow");
  const r=simResult;
  const score=calcScore(hero,placement,r,mode==="endless"?1:scoreMult());
  const sb=scoreBreakdown(hero,placement,r,mode==="endless"?1:scoreMult());
  if(r.win)Sound.SFX.win();else Sound.SFX.lose();
  const isBest=mode==="daily"&&score>best; // 최고 점수는 데일리 전용 (무한은 bestStage가 기록)
  if(isBest){best=score;try{localStorage.setItem("reverse-labyrinth.best",JSON.stringify(best))}catch(e){}}
  renderBoard(r.win?r.deathTile:10);
  renderHero(r.hpLeft,r.potionsLeft,r.win?"처치됨":"보물 도달");
  const spentGold=spent();
  const box=$("sheetBox");
  if(mode==="endless"){
    // 무한 스테이지: 스트릭·랭킹과 무관.
    // 클리어 보상 1+2×스테이지(+미니보스 5/보스 10) — 1스테이지 반복 수익 +3 수준으로 축소(구 10+5×스테이지).
    // 패배 위로금 +3은 가장 빠른 반복 파밍 경로라 연습 보상 하루 상한(30)에 합산한다.
    // 10스테이지 단위 보스 클리어 시 보스 영혼 +1 — 수령한 최고 스테이지를 기록해 같은 스테이지 반복 수령 방지.
    let soulGain=0,bossSoulGain=0,farmCapped=false;
    if(r.win){
      soulGain=1+endlessStage*2+(hero.isMiniBoss?5:0)+(hero.isBoss?10:0);
      profile.souls+=soulGain;profile.totalClears++;
      profile.bestStage=Math.max(profile.bestStage,endlessStage);
      if(endlessStage%10===0&&endlessStage>profile.bossStageClaimed){
        bossSoulGain=1;profile.bossSouls+=1;profile.bossStageClaimed=endlessStage;
      }
      endlessRunSouls+=soulGain;
      saveProfile();renderProfile();
    }else{
      const claim=claimFarmSouls(3);soulGain=claim.gain;farmCapped=claim.capped;
      endlessRunSouls+=soulGain;
      saveProfile();renderProfile();
    }
    if(window.Neoburi){
      try{window.Neoburi.save({best,date:hero.date,profile},"default",{silent:true})}catch(e){console.warn(e)}
    }
    const stageTag=hero.isBoss?" · 보스":hero.isMiniBoss?" · 미니보스":"";
    box.className="sheet-box result";
    box.innerHTML=`
      <div class="sheet-scroll">
      <div class="sheet-kicker" style="text-align:center">${hero.date} · ENDLESS · 스테이지 ${endlessStage}${stageTag}</div>
      ${resultHero(r)}
      <h2 style="text-align:center">${r.win?`스테이지 ${endlessStage} 클리어!`:`스테이지 ${endlessStage}에서 함락…`}</h2>
      <p class="big" style="text-align:center">${r.win?`용사 ${hero.name}${josa(hero.name,"이","가")} ${r.deathTile}번 칸에서 쓰러졌습니다.`:`용사 ${hero.name}${josa(hero.name,"이","가")} 보물상자에 도달했습니다.`}</p>
      <div class="result-rewards">
        <span class="reward-chip">${curImg("soul")} 영혼 <b>+${soulGain}</b><span class="reward-sub">(이번 런 누적 +${endlessRunSouls})</span></span>
        ${bossSoulGain?`<span class="reward-chip">${curImg("boss-soul")} 보스 영혼 <b>+${bossSoulGain}</b></span>`:""}
        ${farmCapped?`<span class="reward-chip">오늘 연습 보상 상한 도달</span>`:""}
        <span class="reward-chip">최고 스테이지 <b>${profile.bestStage}</b></span>
      </div>
      <p>사용 골드 <b>${spentGold}G</b> / 예산 ${hero.budget}G · 남은 골드 ${hero.budget-spentGold}G<br>
      진행 턴 ${r.turns} · 용사에게 입힌 피해 ${r.damageDealt} · 용사 남은 회복약 ${r.potionsLeft}개</p>
      <p class="result-score">점수 <b>${score}점</b>${isBest?" · 최고 기록!":""}</p>
      <details class="score-details"><summary>점수 내역 보기</summary><p class="mini">${scoreBreakdownText(sb,r)}</p></details>
      ${shareGridHtml(r)}
      <p class="mini">무한 스테이지는 데일리 스트릭·랭킹과 무관해요. 클리어할수록 영혼이 쌓입니다.${r.win?"":" 이번 런 종료"}</p>
      </div>
      <div class="actions">
        ${r.win?`<button id="btnNext" class="primary">다음 스테이지 (${endlessStage+1})</button>`:`<button id="btnRetryEndless" class="primary">처음부터 다시</button>`}
        <button id="btnShop2">상점</button>
        <button id="btnTitle">처음으로</button>
      </div>`;
    $("sheet").hidden=false;
    if(r.win)$("btnNext").onclick=()=>{Sound.SFX.click();$("sheet").hidden=true;endlessStage++;hero=makeEndlessHero(endlessStage);resetRound()};
    else $("btnRetryEndless").onclick=()=>{Sound.SFX.click();$("sheet").hidden=true;startEndless()};
    $("btnShop2").onclick=()=>{Sound.SFX.click();showShop()};
    $("btnTitle").onclick=()=>{$("sheet").hidden=true;showTitle()};
    return;
  }
  if(mode==="weekly"){
    // 주간 챌린지: 첫 시도만 어센션·주간 최고 기록. 재도전은 연습(영혼 +5만).
    // 주간 최고 점수는 첫 시도 점수 — 데일리 랭킹과 동일 원칙 (재도전으로 갱신 안 함).
    const isFirst=profile.weekly.attempts===1;
    let soulGain=0,ascGain=0,bossSoulGain=0,farmCapped=false;
    if(isFirst){
      profile.weekly.firstWin=r.win;profile.weekly.firstScore=score;profile.weekly.best=score;
      if(r.win){profile.ascension++;ascGain=1;profile.totalClears++;soulGain=50;bossSoulGain=1}
      else soulGain=5;
      profile.souls+=soulGain;profile.bossSouls+=bossSoulGain;
      saveProfile();renderProfile();
    }else{
      const claim=claimFarmSouls(5);soulGain=claim.gain;farmCapped=claim.capped;
      saveProfile();renderProfile();
    }
    if(window.Neoburi){
      try{window.Neoburi.save({best,date:hero.date,profile},"default",{silent:true})}catch(e){console.warn(e)}
    }
    const rule=currentWeeklyRule;
    box.className="sheet-box result";
    box.innerHTML=`
      <div class="sheet-scroll">
      <div class="sheet-kicker" style="text-align:center">WEEKLY · 주간 · ${weekStartStr(hero.week).slice(5)} 시작 · ${rule?rule.name:""}</div>
      ${resultHero(r)}
      <h2 style="text-align:center">${r.win?"주간 챌린지 클리어!":"주간 챌린지 함락…"}</h2>
      <p class="big" style="text-align:center">${r.win?`주간 보스 ${hero.name}${josa(hero.name,"이","가")} ${r.deathTile}번 칸에서 쓰러졌습니다.`:`주간 보스 ${hero.name}${josa(hero.name,"이","가")} 보물상자에 도달했습니다.`}</p>
      <div class="result-rewards">
        <span class="reward-chip">어센션 <b>${profile.ascension}</b>${ascGain?` (+1! 다음 주부터 용사 HP +1%/랭크(최대 +10%), 공격력 변화 없음)`:""}</span>
        <span class="reward-chip">주간 최고 <b>${profile.weekly.best}점</b></span>
        <span class="reward-chip">${curImg("soul")} 영혼 <b>+${soulGain}</b>${isFirst?"":" · 연습 (어센션·주간 기록 미반영)"}</span>
        ${bossSoulGain?`<span class="reward-chip">${curImg("boss-soul")} 보스 영혼 <b>+${bossSoulGain}</b></span>`:""}
        ${farmCapped?`<span class="reward-chip">오늘 연습 보상 상한 도달</span>`:""}
      </div>
      <p>${rule?`주간 규칙: ${rule.name} — ${rule.desc}<br>`:""}사용 골드 <b>${spentGold}G</b> / 예산 ${hero.budget}G · 남은 골드 ${hero.budget-spentGold}G<br>
      진행 턴 ${r.turns} · 용사에게 입힌 피해 ${r.damageDealt} · 용사 남은 회복약 ${r.potionsLeft}개</p>
      <p class="result-score">점수 <b>${score}점</b>${r.win&&isFirst?" · 주간 최고 기록!":""}</p>
      <details class="score-details"><summary>점수 내역 보기</summary><p class="mini">${scoreBreakdownText(sb,r)}</p></details>
      ${shareGridHtml(r)}
      <p class="mini">서버 리더보드가 없어 공유 그리드로 기록을 나눠요. 매주 새로운 규칙으로 도전!</p>
      </div>
      <div class="actions">
        <button id="btnShare">공유하기</button>
        <button id="btnRetry" class="primary">다시 도전 (연습)</button>
        <button id="btnShop2">상점</button>
        <button id="btnTitle">처음으로</button>
      </div>`;
    $("sheet").hidden=false;
    $("btnShare").onclick=()=>{
      const txt=shareText(r,score);
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(()=>setStatus("공유 문구를 복사했어요!",""),()=>{copyFallback(txt)})}
      else copyFallback(txt);
    };
    $("btnRetry").onclick=()=>{$("sheet").hidden=true;resetRound()};
    $("btnShop2").onclick=()=>{Sound.SFX.click();showShop()};
    $("btnTitle").onclick=()=>{$("sheet").hidden=true;showTitle()};
    return;
  }
  // 첫 시도만 스트릭·랭킹·보스 영혼 기록. 재도전·연습·아카이브는 영혼 +5(하루 상한 30 합산).
  let soulGain=0,bossSoulGain=0,farmCapped=false;
  if(currentFirstAttempt){
    const ds=hero.date||dateStr;
    if(r.win){
      /* 스트릭 연속성: 직전 기록이 어제일 때만 이어지고, 건너뛰었으면 1부터 */
      if(profile.lastStreakDate===prevDateStr(ds))profile.streak++;
      else if(profile.lastStreakDate!==ds)profile.streak=1;
      profile.lastStreakDate=ds;
      profile.bestStreak=Math.max(profile.bestStreak,profile.streak);
      profile.wins++;profile.totalClears++;
      if(r.perfect)profile.perfects++;
      profile.daily.firstWin=true;profile.daily.firstScore=score;
      soulGain=30+(currentMod&&currentMod.id==="greed"?10:0);bossSoulGain=1; // 금요일 탐욕: 승리 영혼 +10
    }else{
      profile.streak=0;profile.lastStreakDate="";profile.losses++;
      profile.daily.firstWin=false;profile.daily.firstScore=score;
      soulGain=5;
    }
    profile.souls+=soulGain;profile.bossSouls+=bossSoulGain;
    recordArchiveLog(hero.date||dateStr,r.win,score);
    saveProfile();renderProfile();
    if(window.Neoburi){
      try{window.Neoburi.submitScore(score,{date:hero.date,win:r.win,deathTile:r.deathTile,spent:spent(),hero:hero.name})}catch(e){console.warn(e)}
    }
  }else{
    const claim=claimFarmSouls(5);soulGain=claim.gain;farmCapped=claim.capped;
    if(mode==="archive")recordArchiveLog(archiveDate,r.win,score);
    saveProfile();renderProfile();
  }
  if(window.Neoburi){
    try{window.Neoburi.save({best,date:hero.date,profile},"default",{silent:true})}catch(e){console.warn(e)}
  }
  const modeTag=mode==="archive"?`${hero.date} · ARCHIVE`:mode==="practice"?"연습 퍼즐 · PRACTICE":`${hero.date} · DAILY BOSS`;
  const modeNote=mode==="archive"?"아카이브 풀이 — 스트릭·랭킹 미반영":mode==="practice"?"연습 퍼즐 — 점수·스트릭과 무관":"";
  /* 보상 행: 세그먼트를 배열로 모아 " · " 연결 — 빈 세그먼트가 남기는 trailing "·" 방지 */
  const rewardSegs=[];
  if(currentFirstAttempt)rewardSegs.push(`스트릭 <b>${profile.streak}일</b> (최고 ${profile.bestStreak}일)`);
  rewardSegs.push(`${curImg("soul")} 영혼 <b>+${soulGain}</b>`);
  if(currentFirstAttempt&&r.win&&currentMod&&currentMod.id==="greed")rewardSegs.push(`탐욕 보너스 영혼 +10 포함`);
  if(bossSoulGain)rewardSegs.push(`${curImg("boss-soul")} 보스 영혼 <b>+${bossSoulGain}</b>`);
  if(farmCapped)rewardSegs.push(`오늘 연습 보상 상한 도달`);
  if(!currentFirstAttempt&&modeNote)rewardSegs.push(modeNote);
  box.className="sheet-box result";
  box.innerHTML=`
    <div class="sheet-scroll">
    <div class="sheet-kicker" style="text-align:center">${modeTag}</div>
    ${resultHero(r)}
    <h2 style="text-align:center">${r.win?"보스 방어 성공!":"보물상자 함락…"}</h2>
    <p class="big" style="text-align:center">${r.win?`보스 용사 ${hero.name}${josa(hero.name,"이","가")} ${r.deathTile}번 칸에서 쓰러졌습니다.`:`보스 용사 ${hero.name}${josa(hero.name,"이","가")} 보물상자에 도달했습니다.`}</p>
    <div class="result-rewards">${rewardSegs.map(s=>`<span class="reward-chip">${s}</span>`).join("")}</div>
    <p>사용 골드 <b>${spentGold}G</b> / 예산 ${hero.budget}G · 남은 골드 ${hero.budget-spentGold}G<br>
    진행 턴 ${r.turns} · 용사에게 입힌 피해 ${r.damageDealt} · 용사 남은 회복약 ${r.potionsLeft}개</p>
    <p class="result-score">점수 <b>${score}점</b>${isBest?" · 최고 기록!":""}</p>
    <details class="score-details"><summary>점수 내역 보기</summary><p class="mini">${scoreBreakdownText(sb,r)}</p></details>
    ${shareGridHtml(r)}
    <p class="mini">데일리 최고 점수 ${best}점 · 승리하면 남은 골드가 점수가 됩니다. 더 싸게 막을수록 높은 점수!</p>
    </div>
    <div class="actions">
      <button id="btnShare">공유하기</button>
      <button id="btnRetry" class="primary">${currentFirstAttempt?"같은 보스 재도전 (연습)":"다시 도전"}</button>
      ${mode==="practice"?`<button id="btnNewPractice" class="primary">새 연습 퍼즐</button>`:""}
      ${mode==="archive"?`<button id="btnArchivePick">다른 날짜</button>`:""}
      <button id="btnShop2">상점</button>
      <button id="btnTitle">처음으로</button>
    </div>`;
  $("sheet").hidden=false;
  $("btnShare").onclick=()=>{
    const txt=shareText(r,score);
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(()=>setStatus("공유 문구를 복사했어요!",""),()=>{copyFallback(txt)})}
    else copyFallback(txt);
  };
  $("btnRetry").onclick=()=>{$("sheet").hidden=true;resetRound()};
  if(mode==="practice")$("btnNewPractice").onclick=()=>{Sound.SFX.click();$("sheet").hidden=true;startPractice()};
  if(mode==="archive")$("btnArchivePick").onclick=()=>{Sound.SFX.click();$("sheet").hidden=true;showHub("records")};
  $("btnShop2").onclick=()=>{Sound.SFX.click();showShop()};
  $("btnTitle").onclick=()=>{$("sheet").hidden=true;showTitle()};
}

function copyFallback(txt){
  const ta=document.createElement("textarea");ta.value=txt;document.body.append(ta);
  ta.select();try{document.execCommand("copy")}catch(e){}
  ta.remove();setStatus("공유 문구를 복사했어요!","");
}
/* ===== 결과 시트: 승리 팝업 문법 =====
   별: 완벽 승리 ★★★, 일반 승리 ★★☆, 패배 ☆☆☆ (표시만, 점수·보상 수치 불변) */
function resultHero(r){
  return `<div class="result-hero"><div class="result-rays"></div>${propImg(r.win?"trophy":"chest","trophy"+(r.win?"":" lose"))}</div>${resultStars(r)}`;
}
function resultStars(r){
  const n=r.win?(r.perfect?3:2):0;
  let s="";
  for(let i=0;i<3;i++)s+=`<span class="star${i<n?" on":""}">${i<n?"★":"☆"}</span>`;
  const label=r.win?(r.perfect?"완벽 승리, 별 3개":"승리, 별 2개"):"패배, 별 없음";
  return `<div class="result-stars" role="img" aria-label="${label}">${s}</div>`;
}
/* 스포일러 없는 공유 그리드: 9칸을 ⬛/🟩(처치 칸)/💎(보물 도달)으로 표시 */
function shareGridRows(r){
  const grid=[];
  for(let n=1;n<=9;n++)grid.push(r.win&&r.deathTile===n?"🟩":"⬛");
  return [grid.slice(0,5).join(""),grid.slice(5).join("")+"💎"];
}
function shareGridHtml(r){
  const rows=shareGridRows(r);
  const label=r.win?`용사를 ${r.deathTile}번 칸에서 처치`:"용사가 보물상자에 도달";
  return `<div class="share-grid" role="img" aria-label="공유 그리드: ${label}"><div>${rows[0]}</div><div>${rows[1]}</div></div>`;
}
function shareText(r,score){
  const rows=shareGridRows(r);
  if(mode==="weekly"){
    const rule=currentWeeklyRule;
    return `🏰 거꾸로 미궁 주간 챌린지 W${hero.week+1} (${rule?rule.name:""}) · 어센션 ${profile.ascension}\n${rows.join("\n")}\n${r.win?`보스 처치! ${score}점`:`보스에게 함락… ${score}점`} · 주간 최고 ${profile.weekly.best}점\nhttps://neoburi.racoon.workers.dev/proto/reverse-labyrinth/`;
  }
  return `🏰 거꾸로 미궁 ${hero.date}\n${rows.join("\n")}\n${r.win?`보스 처치! ${score}점`:`보스에게 함락… ${score}점`} · 🔥 ${profile.streak}일 연승\nhttps://neoburi.racoon.workers.dev/proto/reverse-labyrinth/`;
}

/* 데일리 첫 시도인 배치 화면에서만 전투 개시 버튼에 "첫 시도 기록" 서브라벨 표시.
   기록 시점은 현행대로 개시 시(recordDailyAttempt). 재도전·타 모드는 표시 없음. */
function isDailyFirstAttemptPending(){
  return mode==="daily"&&(profile.daily.date!==hero.date||!profile.daily.attempts);
}
function updateStartBadge(){
  const b=$("btnStart");if(!b)return;
  b.innerHTML=isDailyFirstAttemptPending()
    ?`<span class="start-main">전투 개시</span><span class="start-sub">첫 시도 기록</span>`
    :"전투 개시";
}
function resetRound(){
  closeUnitPopup();
  document.querySelectorAll(".legend-details[open]").forEach(d=>d.removeAttribute("open"));
  /* 배틀 화면으로 전환: 허브(재화 바·보스 배너·탭바) 숨기고 보드·덱·액션바 표시 */
  document.body.classList.remove("hub","hub-view-deck","hub-view-records","sim");
  document.body.classList.add("battle");
  /* 스티키 보스 바: sync()는 시트 hidden 변화에만 반응하므로, 허브에서 바로 배틀로 들어올 때는
     여기서 직접 켠다 (시트가 열리면 sync가 끄고, 닫히면 다시 켠다). */
  document.body.classList.add("placement");
  /* F1: 라운드 진입 시 용사 상태를 "대기 중"으로 초기화 (직전 시뮬레이션의 "처치됨"·"보물 도달" 잔상 제거) */
  $("heroState").textContent="대기 중";
  placement={};selectedUnit=null;selectedTile=null;phase="place";predictUsed=false;
  $("board").classList.remove("glow");
  $("btnStart").disabled=false;$("btnPredict").disabled=false;$("btnReset").disabled=false;
  $("speedRow").hidden=true;logClear();setLogOpen(false);setStatus(defaultStatus(),false);
  if(mode==="endless"){
    $("dateChip").textContent="무한 스테이지 "+endlessStage;
    const bm=$("battleMode");if(bm)bm.textContent="무한 스테이지 "+endlessStage;
    logLine(`스테이지 ${endlessStage} 용사${hero.isBoss?" 보스":hero.isMiniBoss?" 미니보스":""}: ${hero.name} (HP ${hero.maxHp} · 공격력 ${hero.atk} · 회복약 ×${hero.potions})`,"info");
  }else{
    const modLabel=mode==="weekly"&&currentWeeklyRule?` · 주간 규칙: ${currentWeeklyRule.name} — ${currentWeeklyRule.desc}`:currentMod?` · ${currentMod.name} — ${currentMod.desc}`:"";
    const chip=mode==="archive"?`${hero.date} 아카이브`:mode==="practice"?"연습 퍼즐":mode==="weekly"?`주간 · ${weekStartStr(hero.week).slice(5)} 시작`:hero.date+" BOSS";
    const who=mode==="archive"?"아카이브 보스 용사":mode==="practice"?"연습 용사":mode==="weekly"?"주간 보스 용사":"오늘의 보스 용사";
    $("dateChip").textContent=chip;
    const bm=$("battleMode");if(bm)bm.textContent=chip;
    logLine(`${who}: ${hero.name} (HP ${hero.maxHp} · 공격력 ${hero.atk} · 회복약 ×${hero.potions})${modLabel}`,"info");
    if(currentBan)logLine(`${mode==="weekly"?"이번 주":"오늘"} 고장: ${unitDef(currentBan).name} — ${mode==="weekly"?"이번 주는":"오늘은"} 사용할 수 없어요.`,"info");
    if(hero.guardian)logLine("보물 수호자 골렘이 9번 칸을 무료로 지키고 있어요.","info");
  }
  logLine("특성: "+hero.traits.map(t=>TRAITS[t].label+" — "+TRAITS[t].desc).join(" / ")+(hero.bossTrait?" / "+BOSS_TRAITS[hero.bossTrait].label+" — "+BOSS_TRAITS[hero.bossTrait].desc:"")+(hero.isSunday?" / "+BOSS_SUNDAY.label+" — "+BOSS_SUNDAY.desc:""),"info");
  logLine(`예산 ${hero.budget}G · 몬스터 최대 3기, 함정 최대 ${effectiveMaxTrap()}개. 싸게 막을수록 고득점!`,"info");
  renderAll();
  updateStartBadge();
  if(mode==="daily")showFirstHint();
}
/* ===== 영혼 상점 (확정 구매만 — 뽑기 없음) ===== */
const SHOP_ITEMS=[
  {id:"bomb",price:100},{id:"frost",price:150},{id:"bat",price:120},{id:"rewind",price:100},{id:"curse",price:150}
];
/* 상점 UI 상태 (로직 아님 — 탭·선택만 기억, 구매 시 showShop()이 다시 그리며 유지) */
let shopTab="unlock";
let shopSel=null; /* {tab, id} — 하단 구매 바에 표시되는 선택 항목 */
function shopRarity(price){return price>=150?["희귀","rar-rare"]:price>=120?["고급","rar-uncommon"]:["일반","rar-common"]}
function showShop(){
  const box=$("sheetBox");
  const rank=keeperRank();
  /* 선택 무효화: 구매로 상태가 바뀌어 더 이상 선택할 수 없으면 해제 */
  if(shopSel){
    if(shopSel.tab==="unlock"&&profile.unlocked[shopSel.id])shopSel=null;
    else if(shopSel.tab==="enhance"&&(profile.levels[shopSel.id]||0)>=5)shopSel=null;
    else if(shopSel.tab==="evolve"&&profile.evolved[shopSel.id])shopSel=null;
  }
  const unlockRows=SHOP_ITEMS.map(it=>{
    const u=UNITS[it.id];
    const owned=!!profile.unlocked[it.id];
    const afford=profile.souls>=it.price;
    const rar=shopRarity(it.price);
    const sel=shopSel&&shopSel.tab==="unlock"&&shopSel.id===it.id;
    return `<div class="shop-item ${rar[1]}${sel?" selected":""}" data-sel-id="${it.id}" role="button" tabindex="0" aria-pressed="${!!sel}">
      <span class="shop-ico">${unitImg(it.id)}</span>
      <div class="info"><b>${u.name}</b> <span class="rarity ${rar[1]}">${rar[0]}</span><small>${u.desc} · 배치 비용 ${u.cost}G</small>
      <small>${owned?"보유 중 — 무한 스테이지에서 사용 가능":`해금 비용 ${curImg("soul","sm")} ${it.price} 영혼`}</small></div>
      <button data-shop="${it.id}" ${owned||!afford?"disabled":""}>${owned?"✓ 보유 중":"해금하기"}</button>
    </div>`;
  }).join("");
  const ownedIds=Object.keys(BASE_UNITS).concat(Object.keys(NEW_UNITS).filter(id=>profile.unlocked[id]));
  const enhanceRows=ownedIds.map(baseId=>{
    const curId=profile.evolved[baseId]?EVOLUTIONS[baseId].id:baseId;
    const u=unitDef(curId);
    const lv=profile.levels[baseId]||0;
    const cost=enhanceCost(baseId);
    const maxed=lv>=5;
    const afford=profile.souls>=cost;
    const stat=u.kind==="monster"?`HP ${u.hp} · 공격력 ${u.atk}`:`피해 ${u.dmg}${u.explode?` · 폭발 ${u.explode}`:""}`;
    const rar=lv>=4?["희귀","rar-rare"]:lv>=2?["고급","rar-uncommon"]:["일반","rar-common"];
    const sel=shopSel&&shopSel.tab==="enhance"&&shopSel.id===baseId;
    return `<div class="shop-item ${rar[1]}${sel?" selected":""}" data-sel-id="${baseId}" role="button" tabindex="0" aria-pressed="${!!sel}">
      <span class="shop-ico">${unitImg(curId)}</span>
      <div class="info"><b>${u.name} <span style="color:var(--gold)">Lv ${lv}</span></b> <span class="rarity ${rar[1]}">${rar[0]}</span><small>${stat} · 다음 레벨 +10%</small>
      <small>${maxed?"최대 레벨 도달":`강화 비용 ${curImg("soul","sm")} ${cost} 영혼`}</small></div>
      <button data-enhance="${baseId}" ${maxed||!afford?"disabled":""}>${maxed?"✓ MAX":"강화하기"}</button>
    </div>`;
  }).join("");
  const lockedRows=Object.keys(NEW_UNITS).filter(id=>!profile.unlocked[id]).map(id=>{
    const u=UNITS[id];
    return `<div class="shop-item rar-common"><span class="shop-ico">${unitImg(id)}</span>
      <div class="info"><b>${u.name}</b> <span class="rarity rar-common">잠김</span><small>해금 후 강화할 수 있어요.</small></div>
      <button disabled>해금 필요</button></div>`;
  }).join("");
  const evolveRows=Object.keys(EVOLUTIONS).map(baseId=>{
    const ev=EVOLUTIONS[baseId];
    const base=UNITS[baseId];
    const done=!!profile.evolved[baseId];
    const lv=profile.levels[baseId]||0;
    const okLv=lv>=ev.reqLevel,okBoss=profile.bossSouls>=ev.bossSouls,okSoul=profile.souls>=ev.souls;
    const can=okLv&&okBoss&&okSoul;
    const need=!okLv?`Lv ${ev.reqLevel} 필요 (현재 Lv ${lv})`:!okBoss?`보스 영혼 ${ev.bossSouls}개 필요 (보유 ${profile.bossSouls})`:!okSoul?`영혼 ${ev.souls} 필요 (보유 ${profile.souls})`:"진화 가능!";
    const rar=ev.bossSouls>=2?["전설","rar-legend"]:["희귀","rar-rare"];
    const sel=shopSel&&shopSel.tab==="evolve"&&shopSel.id===baseId;
    return `<div class="shop-item ${rar[1]}${sel?" selected":""}" data-sel-id="${baseId}" role="button" tabindex="0" aria-pressed="${!!sel}">
      <span class="shop-ico evo">${unitImg(baseId)}<span class="evo-arrow">›</span>${unitImg(ev.id)}</span>
      <div class="info"><b>${base.name} → ${ev.name}</b> <span class="rarity ${rar[1]}">${rar[0]}</span><small>${ev.desc} · 배치 비용 ${ev.cost}G</small>
      <small>${done?"✓ 진화 완료 — 무한 스테이지에서 진화형으로 배치돼요":need}</small></div>
      <button data-evolve="${baseId}" ${done||!can?"disabled":""}>${done?"✓ 완료":"진화하기"}</button>
    </div>`;
  }).join("");
  const leaderRows=ownedIds.filter(id=>unitDef(id).kind==="monster").map(baseId=>{
    const curId=profile.evolved[baseId]?EVOLUTIONS[baseId].id:baseId;
    const u=unitDef(curId);
    const info=LEADER_INFO[curId];
    const isLeader=profile.leader===curId;
    const rar=profile.evolved[baseId]?["전설","rar-legend"]:["고급","rar-uncommon"];
    const sel=shopSel&&shopSel.tab==="leader"&&shopSel.id===curId;
    return `<div class="shop-item ${rar[1]}${sel?" selected":""}" data-sel-id="${curId}" role="button" tabindex="0" aria-pressed="${!!sel}">
      <span class="shop-ico">${unitImg(curId)}</span>
      <div class="info"><b>${u.name}${isLeader?' <span style="color:var(--gold)">· 리더</span>':""}</b> <span class="rarity ${rar[1]}">${rar[0]}</span><small>${info?info.label+" — "+info.desc:""}</small></div>
      <button data-leader="${curId}">${isLeader?"해제하기":"리더 지정"}</button>
    </div>`;
  }).join("");
  const ownedCount=SHOP_ITEMS.filter(it=>profile.unlocked[it.id]).length;
  const evolvedCount=Object.keys(EVOLUTIONS).filter(id=>profile.evolved[id]).length;
  const nextRankNeed=rank<6?(rank+1)*2-(profile.totalClears||0):0;
  const tabSections={
    unlock:`<p class="shop-sec-title">새 유닛 해금</p>${unlockRows}`,
    enhance:`<p class="shop-sec-title">강화합성 (최대 Lv 5)</p>${enhanceRows}${lockedRows}`,
    evolve:`<p class="shop-sec-title">진화합성 (Lv 3 + 보스 영혼)</p>${evolveRows}`,
    leader:`<p class="shop-sec-title">리더 스킬</p>
    <p class="mini">대표 몬스터 1기를 지정하면 팀 전체에 버프가 적용돼요. 현재 리더: <b>${profile.leader?unitDef(profile.leader).name+" — "+LEADER_INFO[profile.leader].desc:"없음"}</b></p>${leaderRows}`
  };
  /* 하단 구매 바 내용: 선택 항목·비용·구매 버튼 (카드 탭으로 선택, 카드 안 버튼은 바로 구매) */
  const selInfo=(()=>{
    if(!shopSel)return null;
    if(shopSel.tab==="unlock"){
      const it=SHOP_ITEMS.find(x=>x.id===shopSel.id);if(!it)return null;
      const u=UNITS[it.id],owned=!!profile.unlocked[it.id];
      return {name:u.name,cost:owned?"보유 중":`${curImg("soul","sm")} ${it.price} 영혼`,label:"해금하기",can:!owned&&profile.souls>=it.price,run:()=>buyShopItem(it.id)};
    }
    if(shopSel.tab==="enhance"){
      const u=unitDef(profile.evolved[shopSel.id]?EVOLUTIONS[shopSel.id].id:shopSel.id);
      const lv=profile.levels[shopSel.id]||0,maxed=lv>=5,cost=enhanceCost(shopSel.id);
      return {name:`${u.name} Lv ${lv}`,cost:maxed?"최대 레벨":`${curImg("soul","sm")} ${cost} 영혼`,label:"강화하기",can:!maxed&&profile.souls>=cost,run:()=>enhanceUnit(shopSel.id)};
    }
    if(shopSel.tab==="evolve"){
      const ev=EVOLUTIONS[shopSel.id];if(!ev)return null;
      const done=!!profile.evolved[shopSel.id];
      const lv=profile.levels[shopSel.id]||0;
      const can=lv>=ev.reqLevel&&profile.bossSouls>=ev.bossSouls&&profile.souls>=ev.souls;
      return {name:`${UNITS[shopSel.id].name} → ${ev.name}`,cost:done?"진화 완료":`${curImg("soul","sm")} ${ev.souls} 영혼 · ${curImg("boss-soul","sm")} 보스 영혼 ${ev.bossSouls}`,label:"진화하기",can:!done&&can,run:()=>evolveUnit(shopSel.id)};
    }
    if(shopSel.tab==="leader"){
      const u=unitDef(shopSel.id);if(!u)return null;
      const isLeader=profile.leader===shopSel.id;
      return {name:u.name,cost:isLeader?"현재 리더":"비용 없음",label:isLeader?"해제하기":"리더 지정",can:true,run:()=>setLeader(shopSel.id)};
    }
    return null;
  })();
  box.className="sheet-box shop";
  box.innerHTML=`
    <div class="shop-head">
      <div class="shop-head-row">
        <svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h2.2l2.3 11.2A2 2 0 0 0 9.5 17h8.3a2 2 0 0 0 2-1.6L21.5 8H6.1L5.7 6H3v-2zm6.5 15a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm8 0a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z" transform="scale(.95)"/></svg>
        <h2>영혼 상점</h2>
        <button id="btnShopClose" type="button" aria-label="상점 닫기">✕</button>
      </div>
      <div class="shop-wallet">
        <span class="pill">${curImg("soul")} 영혼 <b>${profile.souls}</b></span>
        <span class="pill">${curImg("boss-soul")} 보스 영혼 <b>${profile.bossSouls}</b></span>
        <span class="pill">키퍼 랭크 <b>${rank}</b></span>
      </div>
    </div>
    <div class="sheet-scroll">
    <div class="shop-rank">
      <div><b>키퍼 랭크 ${rank} · ${RANK_TITLES[rank]}</b></div>
      <div>누적 클리어 <b>${profile.totalClears}회</b> · 무한 예산 <b>+${rank*10}G</b>${rank<6?` · 다음 랭크까지 <b>${nextRankNeed}회</b>`:" · 최고 랭크"}</div>
      <div class="shop-rank-bar" aria-hidden="true"><i style="width:${rank<6?Math.min(100,((profile.totalClears||0)%2)/2*100):100}%"></i></div>
    </div>
    <p class="mini">데일리·주간 첫 시도 승리 시 보스 영혼 +1, 무한 10스테이지 단위 보스 클리어 시에도 보스 영혼 +1. 연습·재도전 영혼은 하루 합산 30까지. 해금·강화·진화는 확정 구매 — 뽑기 없음. 강화·진화·리더 효과는 <b>무한 스테이지에서만</b> 적용돼요.</p>
    <div class="shop-tabs" role="tablist" aria-label="상점 분류">
      <button class="shop-tab" role="tab" data-tab="unlock" aria-selected="${shopTab==="unlock"}">해금 <span>${ownedCount}/5</span></button>
      <button class="shop-tab" role="tab" data-tab="enhance" aria-selected="${shopTab==="enhance"}">강화</button>
      <button class="shop-tab" role="tab" data-tab="evolve" aria-selected="${shopTab==="evolve"}">진화 <span>${evolvedCount}/4</span></button>
      <button class="shop-tab" role="tab" data-tab="leader" aria-selected="${shopTab==="leader"}">리더</button>
    </div>
    <div class="shop-sec">${tabSections[shopTab]}</div>
    </div>
    <div class="shop-buybar" aria-live="polite">
      <div class="info"><b>${selInfo?selInfo.name:"카드를 탭해 고르세요"}</b><small>${selInfo?selInfo.cost:"선택한 항목의 비용이 여기에 보여요"}</small></div>
      <button id="btnShopBuy" class="primary" ${selInfo&&selInfo.can?"":"disabled"}>${selInfo?selInfo.label:"구매하기"}</button>
    </div>`;
  $("sheet").hidden=false;
  box.querySelectorAll("[data-shop]").forEach(b=>{b.onclick=()=>buyShopItem(b.dataset.shop)});
  box.querySelectorAll("[data-enhance]").forEach(b=>{b.onclick=()=>enhanceUnit(b.dataset.enhance)});
  box.querySelectorAll("[data-evolve]").forEach(b=>{b.onclick=()=>evolveUnit(b.dataset.evolve)});
  box.querySelectorAll("[data-leader]").forEach(b=>{b.onclick=()=>setLeader(b.dataset.leader)});
  box.querySelectorAll(".shop-tab").forEach(b=>{b.onclick=()=>{Sound.SFX.click();shopTab=b.dataset.tab;shopSel=null;showShop()}});
  box.querySelectorAll(".shop-item[data-sel-id]").forEach(el=>{
    const pick=()=>{Sound.SFX.select();
      shopSel=(shopSel&&shopSel.tab===shopTab&&shopSel.id===el.dataset.selId)?null:{tab:shopTab,id:el.dataset.selId};
      showShop();};
    el.onclick=e=>{if(e.target.closest("button"))return;pick()};
    el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();pick()}};
  });
  const buyBtn=$("btnShopBuy");
  if(buyBtn)buyBtn.onclick=()=>{if(selInfo&&selInfo.can)selInfo.run()};
  $("btnShopClose").onclick=()=>{Sound.SFX.click();$("sheet").hidden=true};
}

function buyShopItem(id){
  const it=SHOP_ITEMS.find(x=>x.id===id);
  if(!it||profile.unlocked[id])return false;
  if(profile.souls<it.price){Sound.SFX.error();setStatus(`영혼이 부족해요. 보유 ${profile.souls} / 필요 ${it.price}.`,true);return false}
  profile.souls-=it.price;profile.unlocked[id]=true;
  saveProfile();renderProfile();Sound.SFX.good();
  showShop();
  return true;
}
/* ===== 허브 화면 (진짜 화면 — 시트 팝업이 아님) =====
   허브: 풀스크린 던전 배경 + 상단 재화 바 + 오늘의 보스 배너 + 하단 탭바 5칸.
   하위 화면: "deck"(덱 — 연습전투 진입은 여기 안에만), "records"(전적 — 아카이브 진입은 여기 안에만).
   허브로 돌아오면 배너는 항상 오늘의 데일리 보스를 보여준다 (직전 배틀의 용사가 아님). */
let hubView="home";
function showHub(view){
  refreshDateContext(true);
  hubView=view||"home";
  /* 허브 배너용 오늘의 보스 컨텍스트로 복원 (직전 모드의 추천·규칙 표시가 새지 않게 mode도 데일리로) */
  mode="daily";hero=dailyHero;currentMod=dailyCtx.mod;currentBan=dailyCtx.ban;currentWeeklyRule=null;
  document.body.classList.remove("battle","placement");
  document.body.classList.add("hub");
  document.body.classList.toggle("hub-view-deck",hubView==="deck");
  document.body.classList.toggle("hub-view-records",hubView==="records");
  $("sheet").hidden=true;
  closeUnitPopup();
  $("deckView").hidden=hubView!=="deck";
  $("recordsView").hidden=hubView!=="records";
  if(hubView==="deck")renderDeckView();
  if(hubView==="records")renderRecordsView();
  renderAll();
  /* F1: 연습전투 승리 후 허브에 남던 "처치됨"·"연습 퍼즐" 잔상 제거 — 항상 오늘의 데일리 보스 상태로 되돌림 */
  $("heroState").textContent="대기 중";
  $("dateChip").textContent=dateStr+" BOSS";
}
/* 기존 호출부(결과 시트 "처음으로" 등) 유지용 별칭 */
function showTitle(){showHub("home")}
function renderDeckView(){
  const list=$("deckList");if(!list)return;
  const ownedIds=Object.keys(BASE_UNITS).concat(Object.keys(NEW_UNITS).filter(id=>profile.unlocked[id]));
  const rarCls=id=>EVOLVED_FROM[id]?" rar-legend":unitDef(id).cost>=90?" rar-rare":unitDef(id).cost>=60?" rar-uncommon":"";
  /* 카드 설명은 축약 문구 — 2줄 말줄임 잘림 방지. 전체 설명은 카드 탭 팝업·상점에 그대로 있다. */
  const DECK_SHORT={slime:"몬스터 · 흡수 25%",skeleton:"몬스터 · 균형형",imp:"몬스터 · 화염 공격",
    golem:"몬스터 · HP 300 방벽",spike:"함정 · 40 + 중독",fire:"함정 · 화염 75",totem:"함정 · 넉백 2칸",
    bomb:"몬스터 · 폭발 80",frost:"몬스터 · 빙결 1턴",bat:"몬스터 · 흡혈 12",
    rewind:"함정 · 2칸 되돌림",curse:"함정 · 회복 절반",
    "king-slime":"진화형 · 흡수 30%","skeleton-knight":"진화형 · 공격 40",
    "hell-imp":"진화형 · 화염 48","ancient-golem":"진화형 · HP 480 방벽"};
  const rows=ownedIds.map(baseId=>{
    const curId=profile.evolved[baseId]?EVOLUTIONS[baseId].id:baseId;
    const u=unitDef(curId);
    const lv=profile.levels[baseId]||0;
    return `<div class="deck-card${rarCls(curId)}" data-deck-id="${curId}" role="button" tabindex="0" aria-label="${u.name} 상세">
      ${unitImg(curId)}
      <b>${u.name}${lv?` <span class="lv">Lv ${lv}</span>`:""}</b>
      <small>${DECK_SHORT[curId]||u.desc}</small>
      <span class="cost-line">${curImg("gold")}${u.cost}G</span>
    </div>`;
  }).join("");
  const locked=Object.keys(NEW_UNITS).filter(id=>!profile.unlocked[id]).map(id=>{
    const u=UNITS[id];
    const it=SHOP_ITEMS.find(x=>x.id===id);
    return `<div class="deck-card locked" data-deck-locked="${id}" role="button" tabindex="0" aria-label="${u.name} 잠김 — 상점에서 해금">
      <span class="lock-badge"><svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3H9z"/></svg></span>
      ${unitImg(id)}
      <b>${u.name}</b>
      <small>잠김 · 상점 해금</small>
      <span class="cost-line">${curImg("soul")}${it?it.price:"?"} 영혼</span>
    </div>`;
  }).join("");
  list.innerHTML=rows+locked;
  list.querySelectorAll("[data-deck-id]").forEach(el=>{
    el.onclick=()=>openUnitPopup(el.dataset.deckId);
    el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();openUnitPopup(el.dataset.deckId)}};
  });
  list.querySelectorAll("[data-deck-locked]").forEach(el=>{
    el.onclick=()=>{Sound.SFX.click();showShop()};
    el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();Sound.SFX.click();showShop()}};
  });
}
/* ===== 아카이브 달력 (결정 8건 7번) =====
   월 이동 + 날짜 셀 클리어/도전 표시. 데이터는 archiveLog(새로 축적)와 기존 daily 기록으로
   알 수 있는 것만 — 없는 과거는 표시하지 않는다. 날짜 탭 → 아카이브 플레이, 미래·오늘·출시 전 선택 불가. */
let calMonth=""; // "YYYY-MM", 비어 있으면 이번 달
function archiveDayMark(ds){
  let win=false,played=false,score=0;
  const log=profile.archiveLog[ds];
  if(log){played=true;win=!!log.win;score=log.score||0}
  if(profile.daily.date===ds&&profile.daily.attempts>0){
    played=true;win=win||!!profile.daily.firstWin;score=Math.max(score,profile.daily.firstScore||0);
  }
  return played?{win,score}:null;
}
function renderArchiveCalendar(){
  const el=$("archiveCal");if(!el)return;
  const curMonth=dateStr.slice(0,7),launchMonth=LAUNCH_DATE.slice(0,7);
  if(!calMonth||calMonth>curMonth)calMonth=curMonth;
  if(calMonth<launchMonth)calMonth=launchMonth;
  const [y,m]=calMonth.split("-").map(Number);
  const firstDow=new Date(y,m-1,1).getDay();
  const daysInMonth=new Date(y,m,0).getDate();
  let cells="";
  for(let i=0;i<firstDow;i++)cells+=`<span class="cal-cell empty"></span>`;
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${calMonth}-${String(d).padStart(2,"0")}`;
    const mark=archiveDayMark(ds);
    const playable=ds>=LAUNCH_DATE&&ds<dateStr;
    const cls=["cal-cell",mark?(mark.win?"win":"tried"):"",ds===dateStr?"today":"",playable?"playable":"off"].join(" ");
    const sub=mark?(mark.win?"클리어":"도전"):ds===dateStr?"오늘":"";
    cells+=`<button type="button" class="${cls}" data-cal-date="${ds}" ${playable?"":"disabled"}
      aria-label="${ds}${mark?(mark.win?" 클리어":" 도전"):""}${playable?" 아카이브 플레이":""}"><b>${d}</b>${sub?`<small>${sub}</small>`:""}</button>`;
  }
  el.innerHTML=`
    <div class="cal-head">
      <button type="button" id="calPrev" ${calMonth<=launchMonth?"disabled":""} aria-label="이전 달">‹</button>
      <b>${y}년 ${m}월</b>
      <button type="button" id="calNext" ${calMonth>=curMonth?"disabled":""} aria-label="다음 달">›</button>
    </div>
    <div class="cal-grid cal-dow">${["일","월","화","수","목","금","토"].map(d=>`<span>${d}</span>`).join("")}</div>
    <div class="cal-grid">${cells}</div>`;
  const shift=delta=>{
    const dt=new Date(y,m-1+delta,1);
    calMonth=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0");
    Sound.SFX.click();renderArchiveCalendar();
  };
  const prev=$("calPrev"),next=$("calNext");
  if(prev)prev.onclick=()=>shift(-1);
  if(next)next.onclick=()=>shift(1);
  el.querySelectorAll("[data-cal-date]").forEach(cell=>{
    cell.onclick=()=>{
      const ds=cell.dataset.calDate;
      if(ds<LAUNCH_DATE||ds>=dateStr)return; // 미래·오늘 차단 (disabled와 이중 가드)
      Sound.SFX.click();
      const ad=$("archiveDate");if(ad)ad.value=ds;
      startArchive(ds);
    };
  });
}
function renderRecordsView(){
  const el=$("recordsBody");if(!el)return;
  const w=weekIndex(dateStr),wr=weeklyRule(w);
  const weeklyDone=profile.weekly.week===w;
  el.innerHTML=`
    <div class="stat-grid">
      <div class="stat-card"><div class="k">스트릭</div><div class="v"><b>${profile.streak}일</b></div><div class="s">최고 ${profile.bestStreak}일</div></div>
      <div class="stat-card"><div class="k">데일리 승률</div><div class="v"><b>${winRate()!=null?winRate()+"%":"—"}</b></div><div class="s">${profile.wins}승 ${profile.losses}패 · 퍼펙트 ${profile.perfects}회</div></div>
      <div class="stat-card"><div class="k">데일리 최고 점수</div><div class="v"><b>${best>0?best+"점":"없음"}</b></div><div class="s">첫 시도만 기록</div></div>
      <div class="stat-card"><div class="k">무한 최고 스테이지</div><div class="v"><b>${profile.bestStage}</b></div><div class="s">누적 클리어 ${profile.totalClears}회</div></div>
      <div class="stat-card wide"><div class="k">주간 챌린지 · ${weekStartStr(w).slice(5)} 시작</div>
        <div class="v">${wr.name} <b>${weeklyDone?profile.weekly.best+"점":"미도전"}</b></div>
        <div class="s">${wr.desc} · 어센션 ${profile.ascension}${weeklyDone?(profile.weekly.firstWin?" · 클리어":" · 도전 중"):" · 이번 주 미도전"}</div></div>
      <div class="stat-card wide"><div class="k">키퍼 랭크</div>
        <div class="v"><b>${keeperRank()}</b> ${RANK_TITLES[keeperRank()]}</div>
        <div class="s">무한 예산 +${keeperRank()*10}G · 데일리 승리 시 영혼 +30, 보스 영혼 +1</div></div>
    </div>`;
  renderArchiveCalendar();
}

/* 시트가 열려 있을 때 하단 액션바 숨김 (결과 시트와 겹침 방지) */
(function(){
  const sheet=$("sheet"),bar=$("actionBar");
  if(!sheet||!bar)return;
  const sync=()=>{
    const open=!sheet.hidden;
    document.body.classList.toggle("sheet-open",open);
    /* 배치 화면일 때만 스티키 보스 바 활성화 (허브·상점·결과 시트가 열리면 해제) */
    document.body.classList.toggle("placement",!open&&document.body.classList.contains("battle"));
    if(open)closeUnitPopup(); // 결과·상점 시트가 열리면 유닛 상세 팝업은 닫는다
    /* 허브 SDK 리더보드 엣지 탭(🏆)은 시트와 무관하게 화면 오른쪽에 떠 있어,
       시트가 열리면 시트 가장자리에 반 잘린 트로피처럼 보인다.
       SDK는 섀도우 DOM이라 게임에서 위치를 못 바꾸므로, 시트가 열려 있는 동안만
       SDK 루트를 숨기고 닫히면 되돌린다. (랭킹 모달·결과 배너는 시트와 무관) */
    const sdkRoot=document.getElementById("neoburi-sdk-root");
    if(sdkRoot)sdkRoot.style.display=open?"none":"";
  };
  new MutationObserver(sync).observe(sheet,{attributes:true,attributeFilter:["hidden"]});
  sync();
})();

/* ===== SDK 연동 (가드 포함) ===== */
if(window.Neoburi){
  try{
    const saved=window.Neoburi.loadLocal("default","reverse-labyrinth");
    if(saved&&Number.isFinite(saved.best)&&saved.best>best){
      best=saved.best;try{localStorage.setItem("reverse-labyrinth.best",JSON.stringify(best))}catch(e){}
    }
    mergeProfile();
  }catch(e){console.warn("loadLocal 실패",e)}
  window.Neoburi.init({
    gameId:"reverse-labyrinth",
    position:"top-right",
    onSaveReset:()=>{best=0;try{localStorage.removeItem("reverse-labyrinth.best")}catch(e){}profile=DEFAULT_PROFILE();saveProfile();renderProfile();renderBudget()}
  }).then(()=>window.Neoburi.load("default","reverse-labyrinth")).then(d=>{
    if(d&&Number.isFinite(d.best)&&d.best>best){best=d.best;renderBudget()}
    if(d&&d.profile&&shouldAdoptProfile(d.profile)){adoptProfile(d.profile);
      if(phase==="place"&&$("sheet").hidden)renderAll();else renderProfile()}
  }).catch(e=>console.warn("Neoburi init/load 실패",e));
}

/* ===== 시작 ===== */
$("dateChip").textContent=dateStr+" BOSS";
$("btnMute").onclick=()=>Sound.setMuted(!Sound.isMuted());
$("btnShop").onclick=()=>{Sound.SFX.click();showShop()};
/* 허브 탭바 + 보스 배너 + 덱/전적 화면 배선 (기존 모드 진입 함수 그대로 연결)
   탭바 5칸: [주간보스][덱][▶ 전투=무한스테이지, 중앙 돌출][전적][상점]. 설정은 하단에서 제외(상단 음소거만).
   보스 배너 탭 → 데일리 보스, 연습전투 진입은 덱 화면 안에만, 아카이브 진입은 전적 화면 안에만. */
$("tabWeekly").onclick=()=>{Sound.SFX.click();startWeekly()};
$("tabDeck").onclick=()=>{Sound.SFX.click();showHub("deck")};
$("tabShop").onclick=()=>{Sound.SFX.click();showShop()};
$("tabRecords").onclick=()=>{Sound.SFX.click();showHub("records")};
$("hubFight").onclick=()=>{Sound.SFX.click();startEndless()};
/* 보스 배너 탭 → 데일리 보스 도전 (특성 칩·카운터 토글 탭은 배너 진입이 아님) */
$("bossBanner").addEventListener("click",e=>{
  if(document.body.classList.contains("battle"))return; // 배치 중 보스 바 탭은 재시작이 아님
  if(e.target.closest(".tag,#btnCounters,#traitCounters"))return;
  Sound.SFX.click();startDaily();
});
/* 배치 화면 허브 복귀 (전 모드 공통 — 주간 포함). 시뮬레이션 중이면 타이머를 멈추고 나간다. */
$("btnHome").onclick=()=>{Sound.SFX.click();clearTimeout(simTimer);document.body.classList.remove("sim");phase="place";showHub("home")};
$("bossBanner").addEventListener("keydown",e=>{
  if(document.body.classList.contains("battle"))return;
  if((e.key==="Enter"||e.key===" ")&&e.target===$("bossBanner")){e.preventDefault();Sound.SFX.click();startDaily()}
});
document.querySelectorAll(".view-home").forEach(b=>{b.onclick=()=>{Sound.SFX.click();showHub("home")}});
$("btnDeckPractice").onclick=()=>{Sound.SFX.click();startPractice()};
$("btnDeckShop").onclick=()=>{Sound.SFX.click();showShop()};
/* 아카이브: 전적 화면 안에만 있음 */
$("archiveDate").max=yesterdayStr();
$("archiveDate").value=yesterdayStr();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshDateContext()});
$("btnPlayArchive").onclick=()=>{Sound.SFX.click();refreshDateContext(true);
  const ds=$("archiveDate").value;
  const err=$("archiveErr");
  if(!ds){if(err)err.textContent="날짜를 선택하세요.";return}
  if(ds<LAUNCH_DATE||ds>=dateStr){if(err)err.textContent=ds>=dateStr?"오늘 데일리는 데일리 보스로 플레이하세요.":"2026-12-10 이후 날짜만 가능해요.";return}
  startArchive(ds)};
/* 리더보드 진입: 전적 화면 안에만 있음 (SDK openLeaderboard가 없을 땐 안내 문구) */
$("btnLeaderboard").onclick=()=>{Sound.SFX.click();
  if(window.Neoburi&&typeof window.Neoburi.openLeaderboard==="function"){window.Neoburi.openLeaderboard("reverse-labyrinth","거꾸로 미궁")}
  else{const n=$("recordsNote");if(n)n.textContent="리더보드는 NEOBURI 허브에서 열 수 있어요."}};
Sound.syncButton();
$("btnHintClose").onclick=()=>{Sound.SFX.click();hideFirstHint(true)};
$("unitSheetBackdrop").onclick=()=>{Sound.SFX.click();closeUnitPopup()};
renderAll();
showTitle();
