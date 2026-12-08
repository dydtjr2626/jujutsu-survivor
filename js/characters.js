/* =========================================================
   characters.js — 캐릭터 / 술식 진화 / 보스 보상 / 이벤트 / 업적·도감 /
               시부야 배경 / 난이도 / 홈 화면 / 일시정지 빌드 창
   (core.js 의 핵심 함수들을 래핑해서 기능을 덧붙인다)
   ========================================================= */

/* ---------- 세이브 확장 ---------- */
save.char = CHARS[save.char] ? save.char : 'gojo';
save.chars = save.chars || { gojo:1 }; save.chars.gojo = 1;
if (save.diff == null) save.diff = 1;
save.dex = save.dex || {}; save.ach = save.ach || {};
if (!(save.diff >= 0 && save.diff <= 3)) save.diff = 1;
save.stats = Object.assign({ runs:0, wins:0, kills:0, domains:0, events:0 }, save.stats || {});

const DIFFS = [
  { name:'쉬움',   hp:0.8, dmg:0.8, cnt:0.85, gold:0.8, col:'#8fe08f', need:1 },
  { name:'보통',   hp:1.0, dmg:1.0, cnt:1.0,  gold:1.0, col:'#7ec8ff', need:1 },
  { name:'어려움', hp:1.4, dmg:1.3, cnt:1.2,  gold:1.5, col:'#ffb060', need:2 },
  { name:'지옥',   hp:2.0, dmg:1.6, cnt:1.5,  gold:2.2, col:'#ff5060', need:4 },
];

/* ---------- 새 술식 / 패시브 / 진화 / 보스 보상 ---------- */
Object.assign(UPGRADES, {
  kokusen:   { name:'흑섬',               max:6, desc:l=>l===0?'주변에 충격파. 30% 확률로 흑섬(피해 2.5배)':'범위 / 피해 증가' },
  sukuna:    { name:'료멘 스쿠나의 힘',    max:5, desc:()=>'모든 피해 +15%' },
  shiki:     { name:'식신 「옥견」',       max:6, desc:l=>l===0?'적을 추적하는 식신 발사':'발사 수 / 피해 증가' },
  nue:       { name:'식신 「鵺」',         max:5, desc:l=>l===0?'적에게 벼락을 내림':'벼락 수 / 피해 증가' },
  nail:      { name:'망치와 못',           max:6, desc:l=>l===0?'부채꼴로 못 발사, 적중 시 폭발':'발사 수 / 피해 증가' },
  resonance: { name:'공명',               max:5, desc:()=>'못 폭발 범위·피해 증가' },
  ratio:     { name:'칠할삼분',            max:6, desc:l=>l===0?'전방에 직선 참격':'피해 증가' },
  overtime:  { name:'잔업',               max:5, desc:()=>'이동속도 +6%, 치명타 확률 +5%' },
  speech:    { name:'주언 「멈춰라」',     max:6, desc:l=>l===0?'주변 적을 잠시 정지시키고 피해':'범위 / 정지 시간 증가' },
  throat:    { name:'목약',               max:5, desc:()=>'모든 쿨타임 -8%' },
  power:     { name:'주력 강화',           max:5, desc:()=>'모든 피해 +8%' },
  rw_power:  { name:'주력 폭발',           max:1, reward:true, tag:'보스 보상', desc:()=>'이번 판 모든 피해 +25%' },
  rw_hp:     { name:'반전술식 완전 회복',  max:1, reward:true, tag:'보스 보상', desc:()=>'최대 체력 +40, 체력 전부 회복' },
  rw_lv:     { name:'술식 개화',           max:1, reward:true, tag:'보스 보상', desc:()=>'보유한 술식 하나를 +2레벨' },
  rw_gold:   { name:'특급 보수',           max:1, reward:true, tag:'보스 보상', desc:()=>'골드 +300 (스테이지 배율 적용)' },
  rw_xp:     { name:'주력 개방',           max:1, reward:true, tag:'보스 보상', desc:()=>'경험치를 대량으로 획득' },
  rw_cd:     { name:'술식 숙련',           max:1, reward:true, tag:'보스 보상', desc:()=>'모든 쿨타임 -15%' },
});
UPGRADES.evo = { get name(){ return '★ 진화: ' + CHARS[curChar].evo.name; }, max:1, tag:'진화!', desc:()=>CHARS[curChar].evo.desc };
const GENERICS = ['hp', 'spd', 'mag', 'power'];
const REWARD_KEYS = ['rw_power', 'rw_hp', 'rw_lv', 'rw_gold', 'rw_xp', 'rw_cd'];
const evoReady = () => { const r = CHARS[curChar].evoReq; return Object.keys(r).every(k => lv[k] >= r[k]); };

/* ---------- 업적 ---------- */
const ACH = [
  { id:'first_win', name:'첫 승리',            desc:'스테이지 1 클리어',              gold:300 },
  { id:'clear2',    name:'시부야 사변',        desc:'스테이지 2 클리어',              gold:500 },
  { id:'clear3',    name:'사멸회유의 생존자', desc:'스테이지 3 클리어',              gold:800 },
  { id:'b_jogo',    name:'화염을 꺼뜨리다',    desc:'조고 처치',                      gold:200 },
  { id:'b_mahito',  name:'영혼의 형태',        desc:'마히토 처치',                    gold:400 },
  { id:'b_sukuna',  name:'저주의 왕',          desc:'료멘 스쿠나 처치',               gold:600 },
  { id:'nohit',     name:'무하한',             desc:'보스를 한 대도 맞지 않고 처치',  gold:500 },
  { id:'k1000',     name:'주령 사냥꾼',        desc:'누적 1,000마리 처치',            gold:300 },
  { id:'k10000',    name:'특급 주술사',        desc:'누적 10,000마리 처치',           gold:1500 },
  { id:'dom10',     name:'영역의 주인',        desc:'무량공처 10회 발동',             gold:300 },
  { id:'evo',       name:'술식의 극의',        desc:'진화 술식 획득',                 gold:300 },
  { id:'ev3',       name:'해결사',             desc:'한 판에서 이벤트 3회 클리어',    gold:300 },
  { id:'hell',      name:'지옥을 걷다',        desc:'지옥 난이도 클리어',             gold:2000 },
  { id:'allchars',  name:'동기들',             desc:'모든 캐릭터 해금',               gold:1000 },
  { id:'clear4',    name:'신주쿠 결전',        desc:'스테이지 4 클리어',              gold:1000 },
  { id:'clear5',    name:'복마어주자를 넘어서', desc:'스테이지 5 클리어',              gold:1500 },
];
function unlock(id){
  if (save.ach[id]) return;
  const a = ACH.find(x => x.id === id); if (!a) return;
  save.ach[id] = 1; save.gold += a.gold; persist();
  if (X) X.toasts.push({ text:'업적 달성: ' + a.name + '  +' + a.gold + 'G', t:4 });
  sfx('level');
}
function checkAch(){
  const st = save.stats;
  if (st.kills >= 1000) unlock('k1000');
  if (st.kills >= 10000) unlock('k10000');
  if (st.domains >= 10) unlock('dom10');
  if (CHAR_ORDER.every(id => save.chars[id])) unlock('allchars');
  if (X && X.evDone >= 3) unlock('ev3');
  if (lv && lv.evo) unlock('evo');
}

/* ---------- 도감 데이터 ---------- */
const DEX = [
  { id:'grunt',  desc:'인간의 부정적인 감정에서 태어난 가장 흔한 주령.' },
  { id:'fly',    desc:'빠르게 날아다니며 무리를 짓는 파리머리 주령.' },
  { id:'doll',   desc:'거리를 유지하며 저주탄을 쏘는 인형 주령.' },
  { id:'brute',  desc:'느리지만 단단한 중급 주령. 돌발 이벤트에서는 정예로 나온다.' },
  { id:'jogo',   desc:'화산 두상의 특급 주령. 운석과 화염으로 거리를 벌려 싸운다. (5분)' },
  { id:'mahito', desc:'영혼을 일그러뜨리는 특급 주령. 돌진과 개조인간 소환. (10분)' },
  { id:'sukuna', desc:'저주의 왕. 참격과 화염, 영역전개 「伏魔御廚子」(영역 쟁탈 가능). (15분)' },
];

/* =========================================================
   런 상태(X) + 시작/종료 래핑
   ========================================================= */
let X = null;
function newX(){
  return { tm:{ kok:1, shiki:0.5, nue:2, nail:0.5, ratio:0.5, speech:4 }, nails:[], slashes:[], bolts:[], rings:[], toasts:[],
           evIdx:0, ev:null, evDone:0, reward:0, rwDmg:0, bossHit:false, bossSeen:false, castSeen:false, lastProjs:0, lastItems:0 };
}
function ringFx(x, y, r0, r1, col, max, w){ if (X) X.rings.push({ x, y, r0, r1, col, t:max||0.4, max:max||0.4, w:w||4 }); }

const _start = start;
start = function(){
  _start();
  const C = CHARS[save.char] || CHARS.gojo;
  curChar = C.id; X = newX(); levelUpTitle = null; SHAKE = 0;
  const D = DIFFS[save.diff] || DIFFS[1];
  stg.hp *= D.hp; stg.dmg *= D.dmg; stg.cnt *= D.cnt; stg.gold *= D.gold;
  for (const k in UPGRADES) lv[k] = 0;
  Object.assign(lv, C.startLv);
  S.maxhp = Math.round(S.maxhp * C.hp); P.maxhp = S.maxhp; P.hp = P.maxhp;
  S.spd *= C.spd; S.atk *= C.atk; S.mag *= C.mag; S.xp *= C.xp;
  P.bubble = { s:C.line, t:2.4 };
  say('스테이지 ' + stage + ' · ' + theme.name + '  [' + D.name + ']', '#fff');
};

const _endRun = endRun;
endRun = function(win){
  if (state !== 'play') return;
  _endRun(win);
  save.stats.runs++;
  if (win) {
    save.stats.wins++; unlock('first_win');
    if (stage >= 2) unlock('clear2'); if (stage >= 3) unlock('clear3');
    if (save.diff === 3) unlock('hell');
  }
  persist(); sfx(win ? 'win' : 'lose');
};

/* =========================================================
   피해 / 처치 / 피격 래핑
   ========================================================= */
const _hurt = hurt;
hurt = function(e, d, col, quiet){
  if (X) {
    let m = 1 + 0.15*(lv.sukuna||0) + 0.08*(lv.power||0) + X.rwDmg;
    if (curChar === 'nanami' && Math.random() < 0.10 + 0.05*(lv.overtime||0)) { m *= 1.8; col = '#ffd24a'; }
    d *= m;
  }
  _hurt(e, d, col, quiet);
  if (!quiet) sfx('hit');
};

const _killEnemy = killEnemy;
killEnemy = function(e){
  _killEnemy(e);
  if (!X) return;
  const T = TYPES[e.type];
  save.dex[e.type] = (save.dex[e.type] || 0) + 1; save.stats.kills++;
  sfx(T.boss ? 'purple' : 'kill');
  for (let i=0;i<4;i++) parts.push({ x:e.x + (Math.random()-0.5)*14, y:e.y, vx:(Math.random()-0.5)*24, vy:-30 - Math.random()*40, life:0.6 + Math.random()*0.4, col:Math.random() < 0.5 ? '#b9a6ff' : '#7ec8ff' });
  if (e.elite) { run.gold += 60*stg.gold; addGem(e.x, e.y, 8); if (Math.random() < 0.4) items.push({ x:e.x, y:e.y, type:'heal' }); }
  if (T.boss) {
    SHAKE = 12; ringFx(e.x, e.y, 20, 280, T.col, 0.8, 8); ringFx(e.x, e.y, 10, 160, '#fff', 0.5, 4);
    unlock('b_' + e.type);
    if (!X.bossHit) unlock('nohit');
    if (!T.final) X.reward++;
  }
  checkAch();
};

const _hitPlayer = hitPlayer;
hitPlayer = function(d){
  const hp0 = P.hp;
  _hitPlayer(d);
  if (P && P.hp < hp0) { sfx('pain'); if (X) X.bossHit = true; SHAKE = Math.max(SHAKE, 4); }
};

const _pick = pick;
pick = function(k){
  const U = UPGRADES[k];
  levelUpTitle = null;
  if (U.reward) { applyReward(k); state = 'play'; return; }
  _pick(k);
  if (k === 'evo') {
    if (curChar === 'gojo' && !lv.purple) lv.purple = 1;
    sfx('evo'); SHAKE = 8; ringFx(P.x, P.y, 10, 240, '#ffd24a', 0.8, 6);
    say('술식 진화 — ' + CHARS[curChar].evo.name, '#ffd24a'); checkAch();
  }
};

function applyReward(k){
  if (k === 'rw_power') { X.rwDmg += 0.25; say('주력 폭발 — 피해 +25%', '#ffb060'); }
  else if (k === 'rw_hp') { P.maxhp += 40; P.hp = P.maxhp; say('체력 완전 회복!', '#6f6'); }
  else if (k === 'rw_lv') {
    const c = CHARS[curChar].techs.filter(t => lv[t] > 0 && lv[t] < UPGRADES[t].max);
    if (c.length) { const t = c[Math.floor(Math.random()*c.length)]; lv[t] = Math.min(UPGRADES[t].max, lv[t] + 2); say(UPGRADES[t].name + ' +2레벨!', '#ffd24a'); }
  }
  else if (k === 'rw_gold') { run.gold += 300*stg.gold; say('골드 +' + Math.round(300*stg.gold), '#ffd86b'); }
  else if (k === 'rw_xp') { xp += need*1.6; say('주력 개방!', '#7ec8ff'); }
  else if (k === 'rw_cd') { S.cd = Math.max(0.5, S.cd*0.85); say('쿨타임 -15%', '#7ec8ff'); }
}

/* =========================================================
   돌발 이벤트
   ========================================================= */
const EVENT_PLAN = [
  { t:100, type:'swarm' }, { t:200, type:'storm' }, { t:380, type:'elite' }, { t:460, type:'swarm' },
  { t:540, type:'storm' }, { t:700, type:'elite' }, { t:780, type:'swarm' }, { t:840, type:'storm' },
];
const EVENTS = {
  swarm: { name:'주령 습격',       dur:25, col:'#ff8a50', sub:'25초간 몰려오는 주령을 버텨라!' },
  storm: { name:'저주의 폭풍',     dur:20, col:'#b05cff', sub:'하늘에서 떨어지는 저주를 피해라!' },
  elite: { name:'특급 주령 출현',  dur:45, col:'#ffd24a', sub:'금빛 고리의 정예 3체를 처치하라!' },
};
function startEvent(type){
  const d = EVENTS[type];
  X.ev = { type, name:d.name, col:d.col, dur:d.dur, t:d.dur, tick:0 };
  say('돌발 이벤트 — ' + d.name, d.col, d.sub); sfx('boss');
  if (type === 'elite') for (let i=0;i<3;i++) { spawnEnemy('brute'); const e = enemies[enemies.length-1]; e.elite = true; e.hp *= 3.5; e.maxhp = e.hp; e.dmg *= 1.3; }
}
function endEvent(ok){
  const ev = X.ev; X.ev = null;
  if (!ok) { say('이벤트 실패…', '#aaa'); return; }
  X.evDone++; save.stats.events++;
  if (ev.type === 'swarm') { run.gold += 120*stg.gold; items.push({ x:P.x+30, y:P.y, type:'magnet' }); }
  else if (ev.type === 'storm') { items.push({ x:P.x+30, y:P.y, type:'heal' }); for (let i=0;i<18;i++) addGem(P.x + (Math.random()-0.5)*200, P.y + (Math.random()-0.5)*200, 3); }
  else { run.gold += 200*stg.gold; items.push({ x:P.x+30, y:P.y, type:'magnet' }, { x:P.x-30, y:P.y, type:'heal' }); }
  say('이벤트 클리어! — 보상 획득', ev.col); sfx('level'); ringFx(P.x, P.y, 10, 200, ev.col, 0.6, 5); checkAch();
}
function updateEvents(dt){
  const plan = EVENT_PLAN[X.evIdx];
  if (!X.ev && plan && t >= plan.t) { startEvent(plan.type); X.evIdx++; }
  const ev = X.ev; if (!ev) return;
  ev.t -= dt; ev.tick -= dt;
  if (ev.type === 'swarm' && ev.tick <= 0) { ev.tick = 0.5; for (let i=0;i<4 && enemies.length < 430;i++) spawnEnemy(pickType()); }
  if (ev.type === 'storm' && ev.tick <= 0) { ev.tick = 0.45; const a = Math.random()*6.28, d = Math.random()*320; hazCircle(P.x + Math.cos(a)*d, P.y + Math.sin(a)*d, 62, 1.0, 12*stg.dmg*(1 + t/900), '#b05cff'); }
  if (ev.type === 'elite') { if (!enemies.some(e => e.elite && !e.dead)) { endEvent(true); return; } }
  if (ev.t <= 0) endEvent(ev.type !== 'elite');
}

/* =========================================================
   캐릭터별 무기 + 연출/사운드 훅
   ========================================================= */
const near2 = (a, b, r) => Math.hypot(a.x-b.x, a.y-b.y) < r;
const _update = update;
update = function(dt){
  _update(dt);
  if (state !== 'play' || !X) return;
  extrasUpdate(dt);
};

function nailBoom(x, y, EV){
  const res = lv.resonance || 0, R = 44 + lv.nail*3 + res*10, dmg = (10 + lv.nail*5) * (1 + 0.12*res) * EV;
  for (const e of enemies) if (!e.dead && Math.hypot(e.x-x, e.y-y) < R + TYPES[e.type].r) hurt(e, dmg, '#ffb040');
  ringFx(x, y, 6, R, '#ffb040', 0.3, 3); sfx('boom');
}

function extrasUpdate(dt){
  const EV = lv.evo ? 1.6 : 1, cdm = () => cdMul() * (lv.evo ? 0.75 : 1);
  SHAKE = Math.max(0, SHAKE - dt*16);

  // 이타도리: 흑섬
  if (lv.kokusen) {
    X.tm.kok -= dt;
    if (X.tm.kok <= 0) {
      X.tm.kok = cdm() * 1.5;
      const R = 78 + lv.kokusen*10, dmg = (16 + lv.kokusen*9) * EV, black = Math.random() < 0.3;
      for (const e of enemies) if (!e.dead && Math.hypot(e.x-P.x, e.y-P.y) < R + TYPES[e.type].r) hurt(e, black ? dmg*2.5 : dmg, black ? '#ffd24a' : '#ff7a7a');
      ringFx(P.x, P.y, 10, R, black ? '#111' : '#ff3a3a', 0.35, black ? 8 : 5); if (black) ringFx(P.x, P.y, 10, R*0.8, '#ffd24a', 0.3, 3);
      sfx('kok'); if (black) { bub('흑섬!', 0.9); SHAKE = Math.max(SHAKE, 7); }
    }
  }
  // 메구미: 옥견(추적) / 鵺(벼락)
  if (lv.shiki) {
    X.tm.shiki -= dt;
    if (X.tm.shiki <= 0) {
      if (nearest(P.x, P.y, 560)) {
        X.tm.shiki = cdm() * 1.3;
        const n = 1 + Math.floor(lv.shiki/2);
        for (let i=0;i<n;i++) { const a = Math.random()*6.28; projs.push({ x:P.x, y:P.y, vx:Math.cos(a)*340, vy:Math.sin(a)*340, life:2.2, pierce:2, dmg:(12 + lv.shiki*6)*EV, hit:new Set(), home:true, col:'#6a6aa8', rad:8 }); }
        sfx('shoot');
      } else X.tm.shiki = 0.3;
    }
  }
  if (lv.nue) {
    X.tm.nue -= dt;
    if (X.tm.nue <= 0) {
      const pool = enemies.filter(e => !e.dead && Math.hypot(e.x-P.x, e.y-P.y) < 460);
      if (pool.length) {
        X.tm.nue = cdm() * 2.2; pool.sort(() => Math.random() - 0.5);
        for (const tg of pool.slice(0, 1 + Math.floor(lv.nue/2))) {
          const dmg = (26 + lv.nue*12) * EV;
          for (const e of enemies) if (!e.dead && Math.hypot(e.x-tg.x, e.y-tg.y) < 48 + TYPES[e.type].r) hurt(e, dmg, '#e8f4ff');
          X.bolts.push({ x:tg.x, y:tg.y, t:0.25 }); ringFx(tg.x, tg.y, 6, 50, '#7ec8ff', 0.3, 3);
        }
        sfx('bolt'); SHAKE = Math.max(SHAKE, 3);
      } else X.tm.nue = 0.4;
    }
  }
  for (const p of projs) { // 옥견 호밍
    if (!p.home) continue;
    const tg = nearest(p.x, p.y, 520); if (!tg) continue;
    let cur = Math.atan2(p.vy, p.vx), d = Math.atan2(tg.y-p.y, tg.x-p.x) - cur;
    while (d > Math.PI) d -= 2*Math.PI; while (d < -Math.PI) d += 2*Math.PI;
    cur += Math.max(-7*dt, Math.min(7*dt, d)); const sp = Math.hypot(p.vx, p.vy);
    p.vx = Math.cos(cur)*sp; p.vy = Math.sin(cur)*sp;
  }
  // 노바라: 못
  if (lv.nail) {
    X.tm.nail -= dt;
    if (X.tm.nail <= 0) {
      const tg = nearest(P.x, P.y, 520);
      if (tg) {
        X.tm.nail = cdm() * 1.1;
        const n = 3 + Math.floor(lv.nail/2), base = Math.atan2(tg.y-P.y, tg.x-P.x);
        for (let i=0;i<n;i++) { const a = base + (i-(n-1)/2)*0.22; X.nails.push({ x:P.x, y:P.y, vx:Math.cos(a)*520, vy:Math.sin(a)*520, life:0.9 }); }
        sfx('shoot');
      } else X.tm.nail = 0.3;
    }
  }
  for (const nl of X.nails) {
    nl.x += nl.vx*dt; nl.y += nl.vy*dt; nl.life -= dt;
    const hit = enemies.find(e => !e.dead && Math.hypot(e.x-nl.x, e.y-nl.y) < TYPES[e.type].r + 7);
    if (hit || nl.life <= 0) { if (hit) nailBoom(nl.x, nl.y, EV); nl.life = -1; }
  }
  X.nails = X.nails.filter(n => n.life > 0);
  // 나나미: 칠할삼분
  if (lv.ratio) {
    X.tm.ratio -= dt;
    if (X.tm.ratio <= 0) {
      const tg = nearest(P.x, P.y, 480);
      if (tg) {
        X.tm.ratio = cdm() * 1.5;
        const a = Math.atan2(tg.y-P.y, tg.x-P.x), len = 420, w = 64, dmg = (22 + lv.ratio*11) * EV, c = Math.cos(a), s = Math.sin(a);
        for (const e of enemies) {
          if (e.dead) continue;
          const rx = e.x-P.x, ry = e.y-P.y, al = rx*c + ry*s, pp = -rx*s + ry*c;
          if (al > -10 && al < len && Math.abs(pp) < w/2 + TYPES[e.type].r) hurt(e, dmg, '#ffe28a');
        }
        X.slashes.push({ x:P.x, y:P.y, a, len, w, t:0.22, max:0.22 }); sfx('slash');
      } else X.tm.ratio = 0.3;
    }
  }
  // 이누마키: 주언
  if (lv.speech) {
    X.tm.speech -= dt;
    if (X.tm.speech <= 0) {
      X.tm.speech = cdm() * 7;
      const R = 360 + lv.speech*20, dur = 1.3 + 0.2*lv.speech, dmg = (14 + lv.speech*8) * EV;
      for (const e of enemies) if (!e.dead && Math.hypot(e.x-P.x, e.y-P.y) < R) { e.stun = Math.max(e.stun || 0, TYPES[e.type].boss ? dur*0.4 : dur); hurt(e, dmg, '#caa8ff'); }
      ringFx(P.x, P.y, 20, R, '#caa8ff', 0.6, 6); ringFx(P.x, P.y, 10, R*0.7, '#fff', 0.45, 3);
      bub('멈춰라', 1.1); sfx('speech'); SHAKE = Math.max(SHAKE, 4);
    }
  }

  // 연출 타이머
  for (const r of X.rings) r.t -= dt; X.rings = X.rings.filter(r => r.t > 0);
  for (const s of X.slashes) s.t -= dt; X.slashes = X.slashes.filter(s => s.t > 0);
  for (const b of X.bolts) b.t -= dt; X.bolts = X.bolts.filter(b => b.t > 0);
  for (const tt of X.toasts) tt.t -= dt; X.toasts = X.toasts.filter(tt => tt.t > 0);

  // 茈 연출 + 사운드
  for (const b of blasts) {
    if (b.wait > 0 && !b.snd) { b.snd = 1; sfx('charge'); }
    if (b.wait <= 0 && !b.fx) {
      b.fx = 1; sfx('purple'); SHAKE = Math.max(SHAKE, 7);
      ringFx(b.x, b.y, 10, b.r, '#c070ff', 0.45, 6); ringFx(b.x, b.y, 10, b.r*0.6, '#fff', 0.3, 3);
      for (let i=0;i<22;i++) parts.push({ x:b.x + (Math.random()-0.5)*b.r, y:b.y + (Math.random()-0.5)*b.r*0.6, vx:(Math.random()-0.5)*30, vy:-30 - Math.random()*40, life:0.8 + Math.random()*0.5, col:Math.random() < 0.5 ? '#b05cff' : '#e8d0ff' });
    }
  }
  // 사운드 감지
  if (projs.length > X.lastProjs && curChar === 'gojo') sfx('shoot'); X.lastProjs = projs.length;
  if (items.length < X.lastItems) { sfx('pickup'); ringFx(P.x, P.y, 6, 60, '#5ef0ff', 0.3, 3); } X.lastItems = items.length;
  if (P.cast > 0 && !X.castSeen) { X.castSeen = true; save.stats.domains++; sfx('domain'); checkAch(); } else if (P.cast <= 0) X.castSeen = false;
  const boss = enemies.find(e => TYPES[e.type].boss);
  if (boss && !X.bossSeen) { X.bossSeen = true; X.bossHit = false; } if (!boss) X.bossSeen = false;

  updateEvents(dt);
  if (X.reward > 0 && state === 'play') { X.reward--; openReward(); }
}

/* =========================================================
   월드 이펙트 그리기 (core draw 의 월드 변환 안에서 호출됨)
   ========================================================= */
function drawExtrasWorld(){
  if (!X) return;
  const now = performance.now()/1000;
  for (const e of enemies) { // 공격 예고: 원거리 주령의 조준선 / 보스 공격 직전 경고
    if (e.dead || e.frozen) continue;
    const T0 = TYPES[e.type], dP = Math.hypot(P.x - e.x, P.y - e.y);
    if (T0.ranged && e.at > 0 && e.at < 0.55 && dP < 520) {
      const a = Math.atan2(P.y - e.y, P.x - e.x), k = 1 - e.at/0.55;
      ctx.save(); ctx.globalAlpha = 0.25 + 0.5*k; ctx.strokeStyle = '#ff4060'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a)*340, e.y + Math.sin(a)*340); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#ff4060'; ctx.font = 'bold 18px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('!', e.x, e.y - T0.r - 8);
    } else if (T0.boss && e.at > 0 && e.at < 0.5 && !(e.wait > 0) && !(e.dash > 0)) {
      ctx.globalAlpha = 0.4 + 0.4*Math.sin(now*25); ctx.strokeStyle = T0.col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y, T0.r + 14 + (0.5 - e.at)*30, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = T0.col; ctx.font = 'bold 22px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('!', e.x, e.y - T0.r - 18);
    }
  }
  for (const e of enemies) if (e.elite) { ctx.strokeStyle = 'rgba(255,210,80,' + (0.6 + 0.3*Math.sin(now*6)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, TYPES[e.type].r + 8, 0, 7); ctx.stroke(); }
  for (const r of X.rings) { const k = 1 - r.t/r.max; ctx.globalAlpha = Math.max(0, 1-k); ctx.strokeStyle = r.col; ctx.lineWidth = r.w; ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1-r.r0)*k, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (const sl of X.slashes) {
    ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.a); ctx.globalAlpha = sl.t/sl.max;
    ctx.fillStyle = sl.col ? sl.col + '66' : 'rgba(255,226,138,0.35)'; ctx.fillRect(0, -sl.w/2, sl.len, sl.w);
    ctx.fillStyle = sl.col ? '#ffffff' : '#fff6cc'; ctx.fillRect(0, -3, sl.len, 6); ctx.restore();
  }
  for (const b of X.bolts) {
    ctx.globalAlpha = Math.min(1, b.t*6); ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x, b.y - 360);
    for (let i=1;i<=8;i++) ctx.lineTo(b.x + (i < 8 ? (hash(i, Math.floor(b.t*100)) - 0.5)*40 : 0), b.y - 360 + i*45);
    ctx.stroke(); ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 9; ctx.globalAlpha *= 0.4; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const nl of X.nails) { ctx.fillStyle = '#e8e8f0'; ctx.fillRect(nl.x-3, nl.y-3, 6, 6); ctx.fillStyle = '#ffb040'; ctx.fillRect(nl.x-1, nl.y-1, 2, 2); }
}

/* =========================================================
   시부야 배경 (스테이지 2): 아스팔트 / 횡단보도 / 네온 간판 / 건물 / 폐차 / 지하철 입구 / 비
   ========================================================= */
function pBuilding(x, y, tx, ty){
  const hg = 110 + Math.floor(hash(tx, ty+5)*70), w = 60;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x-w/2-4, y-4, w+8, 8);
  ctx.fillStyle = '#1a1c2e'; ctx.fillRect(x-w/2, y-hg, w, hg); ctx.fillStyle = '#252842'; ctx.fillRect(x-w/2, y-hg, w, 6);
  for (let r=0;r<Math.floor(hg/18)-1;r++) for (let c=0;c<4;c++) {
    const hv = hash(tx*3+c, ty*5+r); ctx.fillStyle = hv < 0.4 ? '#ffd86b' : hv < 0.55 ? '#6fd0ff' : '#10121e';
    ctx.fillRect(x-w/2+6+c*13, y-hg+14+r*18, 8, 10);
  }
  const neon = hash(tx, ty) < 0.5 ? '#ff3ea0' : '#2fe0ff';
  ctx.globalAlpha = 0.2; ctx.fillStyle = neon; ctx.fillRect(x+w/2-4, y-hg+8, 14, 52); ctx.globalAlpha = 1;
  ctx.fillStyle = neon; ctx.fillRect(x+w/2, y-hg+10, 5, 48);
}
function pNeon(x, y, hh){
  const col = hh < 0.45 ? '#ff3ea0' : '#2fe0ff';
  ctx.fillStyle = '#2a2c3a'; ctx.fillRect(x-3, y-70, 6, 70);
  ctx.globalAlpha = 0.25; ctx.fillStyle = col; ctx.fillRect(x-30, y-86, 60, 30); ctx.globalAlpha = 1;
  ctx.fillStyle = '#10121e'; ctx.fillRect(x-24, y-82, 48, 22); ctx.fillStyle = col; ctx.fillRect(x-21, y-79, 42, 4); ctx.fillRect(x-21, y-70, 28, 4);
}
function pLamp(x, y){
  ctx.fillStyle = '#3a3a48'; ctx.fillRect(x-2, y-80, 4, 80); ctx.fillRect(x-2, y-80, 18, 4);
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x+14, y-72, 38, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x+10, y-76, 10, 5);
}
function pCar(x, y){
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x-30, y-3, 60, 7);
  ctx.fillStyle = '#3a3f5a'; ctx.fillRect(x-28, y-20, 56, 18); ctx.fillStyle = '#2c3048'; ctx.fillRect(x-16, y-32, 32, 14);
  ctx.fillStyle = '#0a0a14'; ctx.fillRect(x-13, y-29, 11, 9); ctx.fillRect(x+2, y-29, 11, 9);
  ctx.fillStyle = '#111'; ctx.fillRect(x-22, y-6, 10, 8); ctx.fillRect(x+12, y-6, 10, 8);
  const f = 0.5 + 0.5*Math.sin(performance.now()/120 + x); ctx.globalAlpha = 0.6 + 0.3*f; ctx.fillStyle = '#ff7a30'; ctx.fillRect(x+16, y-26 - f*4, 6, 8 + f*4); ctx.globalAlpha = 1;
}
function pSubway(x, y){
  ctx.fillStyle = '#2a3034'; ctx.fillRect(x-30, y-44, 60, 44); ctx.fillStyle = '#0a0c10'; ctx.fillRect(x-22, y-36, 44, 36);
  ctx.fillStyle = '#1a1e22'; for (let i=0;i<5;i++) ctx.fillRect(x-22, y-34+i*7, 44, 3);
  ctx.fillStyle = '#2fd07a'; ctx.fillRect(x-10, y-62, 20, 16); ctx.fillStyle = '#fff'; ctx.fillRect(x-6, y-58, 12, 3); ctx.fillRect(x-6, y-52, 12, 3);
}

/* =========================================================
   HUD 추가 요소 / 일시정지 빌드 창
   ========================================================= */
const _draw = draw;
draw = function(){
  if (state === 'dex') { drawDex(); bgmUpdate(); return; }
  _draw();
  if (state !== 'home' && X) drawExtrasHUD();
  bgmUpdate();
};

function drawExtrasHUD(){
  const W = cv.width, H = cv.height;
  if (X.ev && state !== 'pause') { // 이벤트 바
    const ev = X.ev, bw = 300, bx = W/2 - bw/2, by = 108;
    ctx.fillStyle = '#000b'; ctx.fillRect(bx-4, by-4, bw+8, 34);
    ctx.fillStyle = '#222'; ctx.fillRect(bx, by+14, bw, 8);
    ctx.fillStyle = ev.col; ctx.fillRect(bx, by+14, bw*Math.max(0, ev.t/ev.dur), 8);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 12px ' + UI_FONT;
    ctx.fillText(ev.name + (ev.type === 'elite' ? '  (남은 정예 ' + enemies.filter(e => e.elite).length + ')' : '  ' + Math.ceil(ev.t) + 's'), W/2, by+10);
  }
  ctx.textAlign = 'right'; ctx.font = 'bold 13px ' + UI_FONT;
  X.toasts.forEach((tt, i) => { ctx.globalAlpha = Math.min(1, tt.t); ctx.fillStyle = '#000'; ctx.fillText(tt.text, W-9, 70 + i*20 + 1); ctx.fillStyle = '#ffd86b'; ctx.fillText(tt.text, W-10, 70 + i*20); });
  ctx.globalAlpha = 1;
  ctx.font = '11px ' + UI_FONT; ctx.fillStyle = '#8899aa'; ctx.fillText('[M] ' + (AU.muted ? '소리 켜기' : '소리 끄기'), W-10, H-10);

  if (state === 'pause') { // 빌드 정보
    const C = CHARS[curChar], pw = 340, ph = Math.min(H-60, 500), px = 24, py = H/2 - ph/2;
    ctx.fillStyle = '#0a0e22ee'; ctx.fillRect(px, py, pw, ph); ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, ph);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 18px ' + UI_FONT; ctx.fillText('빌드 정보', px+16, py+30);
    ctx.fillStyle = '#fff'; ctx.font = '13px ' + UI_FONT;
    const dmg = S.atk * (1 + 0.15*(lv.sukuna||0) + 0.08*(lv.power||0) + X.rwDmg);
    const lines = [C.name + '  /  난이도 ' + DIFFS[save.diff].name,
      'HP ' + Math.ceil(P.hp) + ' / ' + P.maxhp, '피해 배율 x' + dmg.toFixed(2),
      '이동속도 x' + (S.spd*(1 + 0.10*lv.spd)*(1 + 0.06*(lv.overtime||0))).toFixed(2), '쿨타임 x' + cdMul().toFixed(2), '레벨 ' + level + '   처치 ' + kills, '궁극기 ' + ULTS[curChar].name + '  ' + Math.floor(X.ult) + '%', '리롤 ' + X.rerolls + '  /  건너뛰기 ' + X.skips];
    lines.forEach((l, i) => ctx.fillText(l, px+16, py+58 + i*20));
    let y = py + 58 + lines.length*20 + 6;
    const evoReq = CHARS[curChar].evoReq;
    ctx.fillStyle = '#ffd24a'; ctx.textAlign = 'center';
    wrap(lv.evo ? '★ 진화 완료: ' + CHARS[curChar].evo.name : '★ 진화 조건: ' + Object.keys(evoReq).map(r => UPGRADES[r].name.replace(/[「」]/g, '') + ' ' + lv[r] + '/' + evoReq[r]).join(' · '), px + pw/2, y + 10, pw - 30, 16);
    ctx.textAlign = 'left'; y += 46;
    ctx.fillStyle = '#7ec8ff'; ctx.fillText('— 보유 술식 —', px+16, y); y += 20;
    ctx.fillStyle = '#cfe';
    for (const k in lv) if (lv[k] > 0 && UPGRADES[k] && !UPGRADES[k].reward) { ctx.fillText(UPGRADES[k].name + '  Lv' + lv[k], px+16, y); y += 18; }
    ctx.fillStyle = '#ff9a9a'; ctx.fillText('Q : 포기하고 홈으로', px+16, py+ph-16);
  }
}

/* =========================================================
   입력 추가: M 음소거 / 도감 닫기 / Q 포기
   ========================================================= */
addEventListener('keydown', e => {
  if (e.code === 'KeyM') setMuted(!AU.muted);
  if (state === 'dex' && (e.code === 'Escape' || e.code === 'Enter')) state = 'home';
  if (state === 'pause' && e.code === 'KeyQ') { state = 'play'; endRun(false); }
});
let dexOpenedAt = 0;
addEventListener('mousedown', e => {
  if (state !== 'dex' || performance.now() - dexOpenedAt < 80) return;
  const U = uiXform(), mx = (e.clientX - U.ox)/U.s, my = (e.clientY - U.oy)/U.s;
  for (let i = homeRects.length-1; i >= 0; i--) { const r = homeRects[i]; if (mx >= r.x && mx <= r.x+r.w && my >= r.y && my <= r.y+r.h) { r.fn(); break; } }
});

/* =========================================================
   홈 화면 (캐릭터 선택 / 스테이지 / 난이도 / 상점) + 도감·업적
   ========================================================= */
function uiXform(){ const s = Math.min(1, cv.width/700, cv.height/780); return { s, ox:(cv.width-700*s)/2, oy:(cv.height-780*s)/2 }; }

function homeBg(now){
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#080a18'; ctx.fillRect(0, 0, W, H);
  for (let i=0;i<90;i++) { ctx.fillStyle = hash(i,7) > 0.5 ? '#2b3556' : '#445'; ctx.fillRect(hash(i,1)*W, (hash(i,2)*H + now/40*(0.2 + hash(i,3))) % H, 3, 3); }
}

function drawHome(){
  const now = performance.now();
  homeBg(now);
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s;
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  homeRects = [];
  const button = makeButton(mx, my);

  if (!(typeof drawTitleEmblem === 'function' && drawTitleEmblem(350, 0, 280))) { ctx.textAlign = 'center'; ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 34px ' + TITLE_FONT; ctx.fillText('주술 서바이벌', 350, 40); }
  ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 18px ' + UI_FONT; ctx.textAlign = 'right'; ctx.fillText('골드 ' + save.gold, 688, 28);

  // 캐릭터
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('캐릭터 선택', 14, 78);
  CHAR_ORDER.forEach((id, i) => {
    const c = CHARS[id], x = 12 + i*114, y = 88, w = 106, h = 100, owned = save.chars[id], sel = save.char === id;
    button(x, y, w, h, null, () => {
      if (owned) { save.char = id; persist(); sfx('buy'); }
      else if (save.gold >= c.cost) { save.gold -= c.cost; save.chars[id] = 1; save.char = id; persist(); sfx('buy'); checkAch(); }
    }, sel ? '#ffd86b' : owned ? '#7ec8ff' : '#445');
    const sp = CHAR_SETS[id].n[sel ? Math.floor(now/350) % 2 : 0];
    ctx.globalAlpha = owned ? 1 : 0.4; ctx.drawImage(sp.n, x + w/2 - sp.w/2, y + 2); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 11px ' + UI_FONT; ctx.fillText(c.name, x + w/2, y + 82);
    ctx.fillStyle = sel ? '#ffd86b' : owned ? '#7ec8ff' : (save.gold >= c.cost ? '#ffd86b' : '#d66'); ctx.font = '11px ' + UI_FONT;
    ctx.fillText(sel ? '선택됨' : owned ? '선택' : c.cost + ' G', x + w/2, y + 95);
  });
  const SC = CHARS[save.char];
  ctx.textAlign = 'center'; ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText(SC.desc, 350, 201, 660); ctx.fillStyle = '#ffd86b'; ctx.fillText('궁극기 [' + ULTS[save.char].name + ']  ' + ULTS[save.char].desc, 350, 214, 660);

  // 스테이지
  const th = THEMES[(selStage-1) % THEMES.length];
  button(120, 218, 50, 38, '◀', () => { selStage = Math.max(1, selStage-1); }, null, selStage > 1);
  button(530, 218, 50, 38, '▶', () => { selStage = Math.min(save.unlocked, selStage+1); }, null, selStage < save.unlocked);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 20px ' + UI_FONT; ctx.fillText('스테이지 ' + selStage + ' · ' + th.name, 350, 242, 340);
  ctx.fillStyle = '#9ab'; ctx.font = '11px ' + UI_FONT;
  ctx.fillText('적 체력 x' + (1+0.7*(selStage-1)).toFixed(1) + ' · 적 수 x' + (1+0.3*(selStage-1)).toFixed(1) + ' · 피해 x' + (1+0.2*(selStage-1)).toFixed(1) + ' · 골드 x' + (1+0.3*(selStage-1)).toFixed(1), 350, 256);

  // 난이도
  DIFFS.forEach((d, i) => {
    const x = 35 + i*160, ok = save.unlocked >= d.need;
    const label = ok ? d.name + ' (골드 x' + d.gold + ')' : d.name + ' (S' + d.need + ' 해금)', sel = save.diff === i;
    if (typeof UI_BTN !== 'undefined' && UI_BTN.ok) {   // 버튼 틀 그림: 고른 난이도는 빛나는 틀 + 금색 글자, 잠긴 난이도는 어두운 틀
      UI_BTN.sel = sel; button(x, 266, 150, 30, label, () => { save.diff = i; persist(); sfx('buy'); }, sel ? '#ffd86b' : d.col, ok, 12); UI_BTN.sel = false;
    } else {
      button(x, 266, 150, 30, null, () => { save.diff = i; persist(); sfx('buy'); }, sel ? '#ffd86b' : d.col, ok);
      ctx.textAlign = 'center'; ctx.fillStyle = ok ? (sel ? '#ffd86b' : d.col) : '#556'; ctx.font = 'bold 13px ' + UI_FONT;
      ctx.fillText(label, x + 75, 286);
    }
  });

  // 상점
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('주술사 강화', 14, 320);
  SHOP.forEach((it, i) => {
    const x = 20 + (i%2)*340, y = 328 + Math.floor(i/2)*62, w = 320, h = 56;
    const l = shopLv(it.id), maxed = l >= it.max, cost = shopCost(it), can = !maxed && save.gold >= cost;
    button(x, y, w, h, null, () => { if (!maxed && save.gold >= cost) { save.gold -= cost; save.shop[it.id] = l+1; persist(); sfx('buy'); } }, maxed ? '#ffd86b' : can ? '#6fe08a' : '#445', !maxed);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText(it.name, x+10, y+21);
    ctx.fillStyle = '#9ab'; ctx.font = '11px ' + UI_FONT; ctx.fillText(it.desc, x+10, y+41);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 12px ' + UI_FONT; ctx.fillText('Lv ' + l + '/' + it.max, x+w-10, y+21);
    ctx.fillStyle = maxed || can ? '#ffd86b' : '#d66'; ctx.fillText(maxed ? 'MAX' : cost + ' G', x+w-10, y+43);
  });

  // 하단 버튼
  button(200, 648, 300, 56, '출격 (Enter)', () => { start(); }, '#ffd86b', true, 20);
  button(20, 654, 160, 44, '도감 / 업적', () => { state = 'dex'; dexOpenedAt = performance.now(); homeRects = []; }, '#7ec8ff', true, 15);
  button(520, 654, 160, 44, AU.muted ? '소리 켜기 (M)' : '소리 끄기 (M)', () => { setMuted(!AU.muted); audioInit(); }, '#7ec8ff', true, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT;
  ctx.fillText('이동 WASD / 방향키  ·  자동 공격  ·  궁극기 Space / E  ·  일시 정지 P / Esc', 350, 732, 660);
  ctx.fillText('5분마다 보스 등장 · 15분에 등장하는 최종 보스 처치 시 다음 스테이지 해금', 350, 752, 660);
  ctx.restore();
}

let dexTab = 0;
function drawDex(){
  const now = performance.now();
  homeBg(now);
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s;
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  homeRects = [];
  const button = makeButton(mx, my);
  ctx.textAlign = 'center'; ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 30px ' + UI_FONT; ctx.fillText('도감 / 업적', 350, 40);
  ['도감', '업적', '기록'].forEach((n, i) => button(60 + i*200, 56, 180, 36, n, () => { dexTab = i; sfx('buy'); }, dexTab === i ? '#ffd86b' : '#7ec8ff'));

  if (dexTab === 0) {
    const seen = DEX.filter(d => save.dex[d.id] > 0).length;
    ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText('발견 ' + seen + ' / ' + DEX.length, 350, 112);
    DEX.forEach((d, i) => {
      const x = 40, y = 124 + i*78, w = 620, h = 70, T = TYPES[d.id], kn = save.dex[d.id] || 0;
      ctx.fillStyle = '#10152e'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = kn ? (T.col || '#7ec8ff') : '#334'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      const sp = SPR[d.id], sc = Math.min(58/sp.w, 58/sp.h, 1);
      ctx.globalAlpha = kn ? 1 : 0.18; ctx.drawImage(kn ? sp.n : sp.f, x+10 + (58 - sp.w*sc)/2, y+6 + (58 - sp.h*sc)/2, sp.w*sc, sp.h*sc); ctx.globalAlpha = 1;
      ctx.textAlign = 'left'; ctx.fillStyle = kn ? '#fff' : '#667'; ctx.font = 'bold 15px ' + UI_FONT; ctx.fillText(kn ? T.name : '???', x+84, y+24);
      ctx.fillStyle = kn ? '#9ab' : '#556'; ctx.font = '12px ' + UI_FONT; ctx.fillText(kn ? d.desc : '아직 만나지 못한 주령이다.', x+84, y+46);
      ctx.fillStyle = '#ffd86b'; ctx.fillText(kn ? '처치 ' + kn + '  /  HP ' + T.hp + '  피해 ' + T.dmg : '', x+84, y+62);
    });
  } else if (dexTab === 1) {
    const got = ACH.filter(a => save.ach[a.id]).length;
    ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('달성 ' + got + ' / ' + ACH.length, 350, 112);
    ACH.forEach((a, i) => {
      const x = 20 + (i%2)*340, y = 122 + Math.floor(i/2)*74, w = 320, h = 68, ok = save.ach[a.id];
      ctx.fillStyle = ok ? '#1a2a1a' : '#10152e'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = ok ? '#6fe08a' : '#334'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.textAlign = 'left'; ctx.fillStyle = ok ? '#fff' : '#889'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText((ok ? '★ ' : '☆ ') + a.name, x+10, y+24);
      ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText(a.desc, x+10, y+45);
      ctx.fillStyle = ok ? '#6fe08a' : '#ffd86b'; ctx.textAlign = 'right'; ctx.fillText(ok ? '달성' : '+' + a.gold + ' G', x+w-10, y+62);
    });
  } else {
    const st = save.stats, rows = [
      ['플레이 횟수', st.runs], ['클리어 횟수', st.wins], ['누적 처치', st.kills], ['무량공처 발동', st.domains], ['이벤트 클리어', st.events],
      ['해금한 스테이지', save.unlocked], ['해금한 캐릭터', CHAR_ORDER.filter(id => save.chars[id]).length + ' / ' + CHAR_ORDER.length],
      ['보유 골드', save.gold], ['달성한 업적', ACH.filter(a => save.ach[a.id]).length + ' / ' + ACH.length],
    ];
    rows.forEach((r, i) => {
      const y = 130 + i*54;
      ctx.fillStyle = '#10152e'; ctx.fillRect(110, y, 480, 44); ctx.strokeStyle = '#334'; ctx.lineWidth = 2; ctx.strokeRect(110, y, 480, 44);
      ctx.textAlign = 'left'; ctx.fillStyle = '#9ab'; ctx.font = '14px ' + UI_FONT; ctx.fillText(r[0], 126, y+28);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText(String(r[1]), 574, y+28);
    });
  }
  button(250, 722, 200, 44, '돌아가기', () => { state = 'home'; sfx('buy'); }, '#ffd86b');
  ctx.restore();
}
