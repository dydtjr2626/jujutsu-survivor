/* =========================================================
   gear-pet.js — 장비 / 캐릭터 성장·각성 / 펫 / 정예+보물상자 / 배속·자동이동 / 그래픽 보강
   ========================================================= */

/* ---------- 세이브 ---------- */
save.gear = save.gear || []; save.equipped = save.equipped || {}; save.gearSeq = save.gearSeq || 1;
save.charLv = save.charLv || {}; save.pets = save.pets || { panda:1 }; if (save.pet === undefined) save.pet = 'panda';
let GAME_SPEED = 1;

/* =========================================================
   그래픽 보강
   ========================================================= */
// 1) 모든 주령/보스 스프라이트에 어두운 외곽선 (치비와 같은 스타일)
function outlined(c, th, col){
  try {
    const o = document.createElement('canvas'); o.width = c.width + th*2; o.height = c.height + th*2;
    const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
    const tg = tmp.getContext('2d'); tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, c.width, c.height);
    const g = o.getContext('2d');
    for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]) g.drawImage(tmp, th + dx*th, th + dy*th);
    g.drawImage(c, th, th);
    return o;
  } catch (e) { return c; }
}
for (const k in SPR) { const s = SPR[k]; s.n = outlined(s.n, 2, '#0b0b14'); s.f = outlined(s.f, 2, '#ffffff'); s.w += 4; s.h += 4; }

// 2) 입체감 있는 패널/버튼
function uiPanel(x, y, w, h, col, hov){
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, hov ? '#2d3a78' : '#222c5c'); g.addColorStop(1, '#0e1432');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.fillStyle = col; for (const [cx, cy] of [[x,y],[x+w-6,y],[x,y+h-6],[x+w-6,y+h-6]]) ctx.fillRect(cx, cy, 6, 6);
}
function makeButton(mx, my){
  return (x, y, w, h, label, fn, col, enabled = true, fs = 16) => {
    const hov = enabled && mx >= x && mx <= x+w && my >= y && my <= y+h, c = !enabled ? '#333' : (col || '#7ec8ff');
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (!enabled) { g.addColorStop(0, '#1c2036'); g.addColorStop(1, '#10131f'); }
    else { g.addColorStop(0, hov ? '#34478f' : '#26336a'); g.addColorStop(1, hov ? '#1c2860' : '#111a40'); }
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    if (enabled) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 3, y + 3, w - 6, Math.max(3, h*0.22)); }
    if (hov) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); }
    if (label) {
      ctx.textAlign = 'center'; ctx.font = 'bold ' + fs + 'px ' + UI_FONT;
      ctx.fillStyle = '#000'; ctx.fillText(label, x + w/2 + 1, y + h/2 + fs*0.35 + 1, w - 14);
      ctx.fillStyle = enabled ? '#fff' : '#667'; ctx.fillText(label, x + w/2, y + h/2 + fs*0.35, w - 14);
    }
    if (enabled) homeRects.push({ x, y, w, h, fn });
  };
}

// 3) 발광(가산 합성) 이펙트용 캐시
const GLOW = {};
function glowSprite(col){
  if (GLOW[col]) return GLOW[col];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  try { const g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 2, 32, 32, 32); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); } catch (e) {}
  return (GLOW[col] = c);
}
function drawGlows(){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of projs) { const r = (p.rad || 9)*3; ctx.globalAlpha = 0.5; ctx.drawImage(glowSprite(p.col || '#ff2a3a'), p.x - r, p.y - r, r*2, r*2); }
  for (const o of (P.orbs || [])) { ctx.globalAlpha = 0.55; ctx.drawImage(glowSprite('#3a8bff'), o.x - 40, o.y - 40, 80, 80); }
  for (const b of ebs) { const r = b.r*2.6; ctx.globalAlpha = 0.45; ctx.drawImage(glowSprite(b.col), b.x - r, b.y - r, r*2, r*2); }
  for (const g of gems) { ctx.globalAlpha = 0.35; ctx.drawImage(glowSprite(g.v >= 4 ? '#ff7ad9' : '#5ef0ff'), g.x - 16, g.y - 16, 32, 32); }
  for (const it of items) { ctx.globalAlpha = 0.45; ctx.drawImage(glowSprite(it.type === 'chest' ? '#ffd24a' : it.type === 'magnet' ? '#7ec8ff' : '#6fe08a'), it.x - 28, it.y - 28, 56, 56); }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawEliteBars(){
  for (const e of enemies) {
    if (!e.elite || e.dead) continue;
    const w = 44, y = e.y - TYPES[e.type].r - 18;
    ctx.fillStyle = '#000a'; ctx.fillRect(e.x - w/2 - 1, y - 1, w + 2, 7);
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(e.x - w/2, y, w*Math.max(0, e.hp/e.maxhp), 5);
    ctx.fillStyle = '#ffd24a'; ctx.font = 'bold 12px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('★ 정예', e.x, y - 4);
  }
}
function drawChest(x, y){
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 14, y + 8, 28, 5);
  ctx.fillStyle = '#6a3a1c'; ctx.fillRect(x - 13, y - 6, 26, 16); ctx.fillStyle = '#8a5028'; ctx.fillRect(x - 13, y - 12, 26, 8);
  ctx.fillStyle = '#ffd24a'; ctx.fillRect(x - 13, y - 6, 26, 3); ctx.fillRect(x - 3, y - 8, 6, 10); ctx.fillStyle = '#fff6cc'; ctx.fillRect(x - 1, y - 5, 2, 4);
  ctx.fillStyle = '#0b0b14'; ctx.fillRect(x - 14, y - 13, 28, 1); ctx.fillRect(x - 14, y + 10, 28, 1);
}
function drawHpBar(){
  const x = 10, y = 28, w = 210, h = 16, r = Math.max(0, P.hp / P.maxhp);
  const hi = r > 0.5 ? '#7be07b' : r > 0.25 ? '#f0c040' : '#f06060', lo = r > 0.5 ? '#2c8a3a' : r > 0.25 ? '#a07a10' : '#902020';
  ctx.fillStyle = '#000a'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, hi); g.addColorStop(1, lo);
  ctx.fillStyle = g; ctx.fillRect(x, y, w*r, h); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y, w*r, 4);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#000'; ctx.font = 'bold 11px ' + UI_FONT; ctx.textAlign = 'left'; ctx.fillText('HP ' + Math.ceil(P.hp) + ' / ' + P.maxhp, x + 7, y + 13);
  ctx.fillStyle = '#fff'; ctx.fillText('HP ' + Math.ceil(P.hp) + ' / ' + P.maxhp, x + 6, y + 12);
}

/* =========================================================
   장비
   ========================================================= */
const GRADES = [
  { n:'일반', col:'#bfc7d0', m:1.0 }, { n:'고급', col:'#6fe08a', m:1.6 }, { n:'희귀', col:'#7ec8ff', m:2.4 }, { n:'전설', col:'#ffb040', m:3.6 },
];
const SLOT_NAME = { weapon:'무기', armor:'방어구', charm:'부적' };
const GEAR_NAMES = {
  weapon: ['주구 · 흑철도', '천역모의 모조품', '영체 단검', '주술고전 목검', '저주 담금질 창'],
  armor:  ['주술고전 교복', '영체 갑옷', '특급 방호복', '흑섬의 외투'],
  charm:  ['주물 부적', '저주의 손가락 조각', '육안의 파편', '결계 부적', '주온 구슬'],
};
const CHARM_TYPES = [
  { k:'spd', label:'이동속도', base:0.04 }, { k:'xp', label:'경험치', base:0.06 }, { k:'cd', label:'쿨타임 감소', base:0.03 },
  { k:'gold', label:'골드 획득', base:0.08 }, { k:'mag', label:'흡수 범위', base:0.10 }, { k:'regen', label:'체력 재생', base:0.15 },
];
const ENH_MAX = 10, GEAR_CAP = 60, GACHA_COST = 500;
const GACHA_W = [60, 28, 10, 2], ELITE_W = [60, 30, 9, 1], CHEST_W = [0, 50, 40, 10];
const BOSS_W = { jogo:[0, 60, 35, 5], mahito:[0, 30, 55, 15], sukuna:[0, 0, 60, 40] };
const enhCost = g => Math.round(60 * (g.lv + 1) * (1 + g.grade*0.8));
const sellVal = g => Math.round(30 * GRADES[g.grade].m * (1 + g.lv*0.6));
function pickGrade(w){ let r = Math.random()*w.reduce((a, b) => a + b, 0); for (let i=0;i<w.length;i++) { if ((r -= w[i]) < 0) return i; } return 0; }
function gearStat(g){
  const m = GRADES[g.grade].m * (1 + 0.12*g.lv);
  if (g.slot === 'weapon') return { k:'atk', v:0.06*m, label:'피해' };
  if (g.slot === 'armor') return { k:'hp', v:0.10*m, label:'최대 체력' };
  const ct = CHARM_TYPES[g.ct]; return { k:ct.k, v:ct.base*m, label:ct.label, abs:ct.k === 'regen' };
}
const gearText = g => { const s = gearStat(g); return s.label + ' +' + (s.abs ? s.v.toFixed(2) + '/초' : (s.v*100).toFixed(1) + '%'); };
function addGear(g){
  if (save.gear.length >= GEAR_CAP) { // 가득 차면 가장 낮은 미장착 장비를 자동 분해
    const eq = Object.values(save.equipped), cand = save.gear.filter(q => !eq.includes(q.id)).sort((a, b) => sellVal(a) - sellVal(b))[0];
    if (cand) { save.gold += sellVal(cand); save.gear.splice(save.gear.indexOf(cand), 1); }
  }
  save.gear.push(g); persist();
}
function dropGear(w){
  const g = newGear(pickGrade(w)); addGear(g);
  if (X) { X.gears.push('[' + GRADES[g.grade].n + '] ' + g.name); X.toasts.push({ text:'장비 획득: [' + GRADES[g.grade].n + '] ' + g.name, t:4 }); }
  sfx('pickup'); return g;
}
const toggleEquip = g => { if (save.equipped[g.slot] === g.id) delete save.equipped[g.slot]; else save.equipped[g.slot] = g.id; persist(); sfx('buy'); };

/* =========================================================
   캐릭터 성장 / 각성
   ========================================================= */
const needXp = l => 120 + 60*l, AWK_COST = [1000, 2500, 5000, 9000, 15000];
function charInfo(id){
  const d = save.charLv[id] || (save.charLv[id] = { xp:0, awk:0 });
  let lvl = 1, rem = d.xp;
  while (lvl < 30 && rem >= needXp(lvl)) { rem -= needXp(lvl); lvl++; }
  return { lv:lvl, rem, need: lvl >= 30 ? 1 : needXp(lvl), awk:d.awk, max:lvl >= 30 };
}
const charMul = id => { const I = charInfo(id); return { hp:(1 + 0.015*(I.lv - 1))*(1 + 0.06*I.awk), atk:(1 + 0.01*(I.lv - 1))*(1 + 0.06*I.awk), ult:1 + 0.08*I.awk, ultDmg:I.awk >= 5 ? 1.5 : 1 }; };

/* =========================================================
   펫
   ========================================================= */
const PET_ORDER = ['panda', 'shiro', 'candy', 'ban'];
const PETS = {
  panda: { name:'판다',       cost:300,  desc:'적에게 돌진해 범위 피해를 준다' },
  shiro: { name:'시로',       cost:600,  desc:'적을 추적하는 탄환을 발사한다' },
  candy: { name:'캔디',       cost:800,  desc:'3갈래 저주탄을 발사한다' },
  ban:   { name:'반전 요정',  cost:1200, desc:'주기적으로 체력을 회복하고 충격파를 낸다' },
};
const PET_ROWS = {
  panda: ["kk......kk","kkwwwwwwkk",".wwwwwwww.",".wkkwwkkw.",".wkkwwkkw.",".wwwkkwww.",".wwwwwwww.","kkwwwwwwkk","kk.wwww.kk",".kk....kk."],
  shiro: [".kk....kk.","kkwwwwwwkk","kwwwwwwwwk",".wkwwwwkw.",".wwwwwwww.",".wwwkkwww.","..wwwwww..",".wwwwwwww.","..ww..ww..","..ww..ww.."],
  candy: ["..pppppp..",".pppppppp.","pppppppppp","ppwkppwkpp","ppwwppwwpp","pppppppppp","pppkkkkppp",".pppppppp.","p.pp..pp.p","..p....p.."],
  ban:   ["..yyyyyy..","...wwww...","..wwwwww..","gwwkwwkwwg","ggwwwwwwgg","gg.wwww.gg","g..wwww..g","...wwww...","....ww....",".........."],
};
const PET_PAL = { k:'#1a1a24', w:'#f4f4f8', p:'#ff7ad9', y:'#ffe14d', g:'#8fe8a8' };
const PET_SPR = {}, PET_BIG = {};
for (const id of PET_ORDER) { PET_SPR[id] = spriteSet(PET_ROWS[id], PET_PAL, 3); PET_BIG[id] = spriteSet(PET_ROWS[id], PET_PAL, 4); }
for (const id of PET_ORDER) { PET_SPR[id].n = outlined(PET_SPR[id].n, 2, '#0b0b14'); PET_SPR[id].w += 4; PET_SPR[id].h += 4; PET_BIG[id].n = outlined(PET_BIG[id].n, 2, '#0b0b14'); PET_BIG[id].w += 4; PET_BIG[id].h += 4; }

/* =========================================================
   정예 몬스터 + 보물 상자
   ========================================================= */
const CHEST_KEYS = ['rw_gear', 'rw_gold', 'rw_hp', 'rw_xp', 'rw_power', 'rw_cd', 'rw_lv'];
UPGRADES.rw_gear = { name:'장비 상자', max:1, reward:true, tag:'보물 상자', desc:() => '고급 이상 장비 1개를 얻는다' };
function makeChoices(reward){
  if (reward) {
    const keys = (X.rewardKind === 'chest') ? CHEST_KEYS : REWARD_KEYS;
    return shuffleArr(keys.filter(k => k !== 'rw_lv' || CHARS[curChar].techs.some(t => lv[t] > 0 && lv[t] < UPGRADES[t].max))).slice(0, 3);
  }
  const pool = shuffleArr(CHARS[curChar].techs.concat(GENERICS).filter(k => lv[k] < UPGRADES[k].max));
  return ((!lv.evo && evoReady()) ? ['evo'] : []).concat(pool).slice(0, 3);
}
const _openReward3 = openReward;
openReward = function(){ X.rewardKind = 'boss'; _openReward3(); };
const _applyReward3 = applyReward;
applyReward = function(k){
  if (k === 'rw_gear') { const g = dropGear(CHEST_W); say('장비 획득 — [' + GRADES[g.grade].n + '] ' + g.name, GRADES[g.grade].col); return; }
  _applyReward3(k);
};
function onChest(){ if (X) X.chest++; }
function openChest(){
  X.rewardMode = true; X.rewardKind = 'chest'; choices = makeChoices(true); levelUpTitle = '보물 상자!  보상을 선택하세요'; state = 'levelup'; sfx('level');
}
function spawnRandomElite(){
  const r = Math.random(), type = r < 0.5 ? 'brute' : r < 0.7 ? 'doll' : r < 0.85 ? 'fly' : 'grunt';
  spawnEnemy(type); const e = enemies[enemies.length - 1];
  e.elite = true; e.chest = true; e.hp *= type === 'brute' ? 3.5 : 6; e.maxhp = e.hp; e.dmg *= 1.25;
  X.toasts.push({ text:'정예 주령 출현!', t:3 }); bub('정예 주령이다!', 1.6); sfx('boss');
}

/* =========================================================
   배속 / 자동이동
   ========================================================= */
const AUTO = { on:false, injected:false };
const REALK = { KeyW:1, KeyA:1, KeyS:1, KeyD:1, ArrowUp:1, ArrowDown:1, ArrowLeft:1, ArrowRight:1 }, realKeys = {};
function cycleSpeed(){ GAME_SPEED = GAME_SPEED % 3 + 1; sfx('buy'); }
function toggleAuto(){ AUTO.on = !AUTO.on; sfx('buy'); }
addEventListener('keydown', e => {
  if (REALK[e.code]) realKeys[e.code] = true;
  if (state === 'play' || state === 'pause') { if (e.code === 'KeyF') cycleSpeed(); else if (e.code === 'KeyT') toggleAuto(); }
});
addEventListener('keyup', e => { if (REALK[e.code]) realKeys[e.code] = false; });
addEventListener('blur', () => { for (const k in realKeys) realKeys[k] = false; });
function autoDir(){
  let vx = 0, vy = 0;
  for (const e of enemies) { if (e.dead) continue; const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, R = TYPES[e.type].boss ? 420 : 230; if (d < R) { const w = (R - d)/R; vx += dx/d*w*w*3; vy += dy/d*w*w*3; } }
  for (const b of ebs) { const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 140) { const w = (140 - d)/140; vx += dx/d*w*2; vy += dy/d*w*2; } }
  for (const h of haz) { if (h.t > 0 && h.dmg > 0) { const dx = P.x - h.x, dy = P.y - h.y, d = Math.hypot(dx, dy) || 1, R = (h.k === 'c' ? h.r : Math.max(h.len, h.w)/2) + 60; if (d < R) { vx += dx/d*1.5; vy += dy/d*1.5; } } }
  if (Math.hypot(vx, vy) < 0.4) { // 안전하면 경험치/아이템을 주우러 이동
    let best = null, bd = 520;
    for (const g of gems) { const d = Math.hypot(g.x - P.x, g.y - P.y); if (d < bd) { bd = d; best = g; } }
    for (const it of items) { const d = Math.hypot(it.x - P.x, it.y - P.y) - 100; if (d < bd) { bd = d; best = it; } }
    if (best) { const dx = best.x - P.x, dy = best.y - P.y, d = Math.hypot(dx, dy) || 1; vx += dx/d*0.6; vy += dy/d*0.6; }
  }
  const m = Math.hypot(vx, vy); return m > 0.05 ? { x:vx/m, y:vy/m } : { x:0, y:0 };
}
function applyAuto(){
  const anyReal = Object.keys(realKeys).some(k => realKeys[k]);
  if (AUTO.on && !anyReal) {
    const d = autoDir();
    keys.KeyW = d.y < -0.3; keys.KeyS = d.y > 0.3; keys.KeyA = d.x < -0.3; keys.KeyD = d.x > 0.3;
    keys.ArrowUp = keys.ArrowDown = keys.ArrowLeft = keys.ArrowRight = false; AUTO.injected = true;
  } else if (AUTO.injected && !anyReal) { keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; AUTO.injected = false; }
}

/* =========================================================
   시작 / 업데이트 / 처치 / 종료 래핑
   ========================================================= */
const _start3 = start;
start = function(){
  _start3();
  const id = curChar, cm = charMul(id);
  S.maxhp = Math.round(S.maxhp * cm.hp); S.atk *= cm.atk;
  X.ultRate = cm.ult; X.ultBoostMul = cm.ultDmg; X.ultUntil = 0;
  for (const slot of ['weapon', 'armor', 'charm']) {
    const g = save.gear.find(q => q.id === save.equipped[slot]); if (!g) continue;
    const s = gearStat(g);
    if (s.k === 'atk') S.atk *= 1 + s.v; else if (s.k === 'hp') S.maxhp = Math.round(S.maxhp * (1 + s.v));
    else if (s.k === 'spd') S.spd *= 1 + s.v; else if (s.k === 'xp') S.xp *= 1 + s.v; else if (s.k === 'cd') S.cd *= Math.max(0.6, 1 - s.v);
    else if (s.k === 'gold') S.gold *= 1 + s.v; else if (s.k === 'mag') S.mag *= 1 + s.v; else if (s.k === 'regen') S.regen += s.v;
  }
  P.maxhp = S.maxhp; P.hp = P.maxhp;
  X.gears = []; X.chest = 0; X.eliteT = 55; X.result = null; X.rewardKind = 'boss';
  X.pet = (save.pet && save.pets[save.pet]) ? { id:save.pet, x:P.x - 30, y:P.y + 10, state:'follow', cd:2, tg:null } : null;
};

const _update3 = update;
update = function(dt){
  if (state === 'play' && X) applyAuto();
  const u0 = X ? X.ult : 0;
  _update3(dt);
  if (state !== 'play' || !X) return;
  if (X.ult > u0 && X.ultRate > 1) X.ult = Math.min(100, X.ult + (X.ult - u0)*(X.ultRate - 1));   // 각성: 궁극기 충전 속도
  updatePet(dt);
  X.eliteT -= dt;
  if (X.eliteT <= 0 && t > 50) { X.eliteT = Math.max(24, 40 - t/60); if (enemies.filter(e => e.elite && e.chest && !e.dead).length < 2) spawnRandomElite(); }
  if (X.chest > 0 && state === 'play') { X.chest--; openChest(); }
};

const _hurt3 = hurt;
hurt = function(e, d, col, quiet){
  if (X && X.ultBoostMul > 1 && t < X.ultUntil) d *= X.ultBoostMul;
  _hurt3(e, d, col, quiet);
  if (!quiet && parts.length < 180) for (let i=0;i<2;i++) parts.push({ x:e.x + (Math.random() - 0.5)*10, y:e.y + (Math.random() - 0.5)*10, vx:(Math.random() - 0.5)*140, vy:(Math.random() - 0.5)*140, life:0.22, col:'#ffffff' });
};
const _useUlt3 = useUlt;
useUlt = function(){ const ready = state === 'play' && X && X.ult >= 100; _useUlt3(); if (ready && X) X.ultUntil = t + 2.5; };

const _killEnemy3 = killEnemy;
killEnemy = function(e){
  _killEnemy3(e);
  if (!X) return;
  const T = TYPES[e.type];
  if (T.boss) dropGear(BOSS_W[e.type] || GACHA_W);
  else if (e.elite) { if (e.chest) items.push({ x:e.x, y:e.y, type:'chest' }); if (Math.random() < 0.25) dropGear(ELITE_W); }
};

const _endRun3 = endRun;
endRun = function(win){
  if (state !== 'play') return;
  const k0 = kills, t0 = t, id = curChar, before = charInfo(id).lv;
  _endRun3(win);
  const gain = Math.round(k0*0.6 + t0*0.25 + (win ? 300 : 0));
  charInfo(id); save.charLv[id].xp += gain; persist();
  if (X) X.result = { xp:gain, lvFrom:before, lvTo:charInfo(id).lv };
};

const _drawExtrasWorld3 = drawExtrasWorld;
drawExtrasWorld = function(){ _drawExtrasWorld3(); drawPet(); drawEliteBars(); drawGlows(); };

/* =========================================================
   HUD 추가 (배속/자동 버튼, HP 바, 결과 화면)
   ========================================================= */
let uiBtns = [];
function drawExtras3HUD(){
  const W = cv.width, H = cv.height;
  if (state === 'play' || state === 'pause') {
    drawHpBar();
    uiBtns = [];
    const mk = (y, label, fn, on) => {
      const x = 14, w = 140, h = 26;
      ctx.fillStyle = '#000b'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = on ? '#ffd86b' : '#7ec8ff'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText(label, x + w/2, y + 17); uiBtns.push({ x, y, w, h, fn });
    };
    mk(H - 64, '배속 x' + GAME_SPEED + '  [F]', cycleSpeed, GAME_SPEED > 1);
    mk(H - 34, '자동이동 ' + (AUTO.on ? 'ON' : 'OFF') + '  [T]', toggleAuto, AUTO.on);
  }
  if ((state === 'dead' || state === 'win') && X && X.result) {
    const r = X.result; let y = H/2 + 118;
    ctx.textAlign = 'center'; ctx.font = '16px ' + UI_FONT; ctx.fillStyle = '#ffd86b';
    ctx.fillText('캐릭터 경험치 +' + r.xp + (r.lvTo > r.lvFrom ? '   (Lv ' + r.lvFrom + ' → ' + r.lvTo + ' 상승!)' : ''), W/2, y);
    ctx.font = '13px ' + UI_FONT; ctx.fillStyle = '#cfe';
    X.gears.slice(0, 5).forEach((g, i) => ctx.fillText('획득 장비: ' + g, W/2, y + 24 + i*18));
  }
}
addEventListener('mousedown', e => {
  if (state !== 'play' && state !== 'pause') return;
  for (const b of uiBtns) if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) { b.fn(); break; }
});

const _draw3 = draw;
draw = function(){
  if (state === 'hub') { drawHub(); bgmUpdate(); return; }
  _draw3();
  if (X && state !== 'home' && state !== 'dex') drawExtras3HUD();
};

/* =========================================================
   홈 화면 추가 + 허브(장비 / 캐릭터 / 펫)
   ========================================================= */
let hubTab = 0, gearPage = 0, gearSel = null, hubChar = null, hubOpenedAt = 0;
const _drawHome3 = drawHome;
drawHome = function(){
  _drawHome3();
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s, button = makeButton(mx, my);
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  button(14, 6, 150, 30, '장비 · 성장 · 펫', () => { state = 'hub'; hubOpenedAt = performance.now(); homeRects = []; sfx('buy'); }, '#ffd86b', true, 13);
  CHAR_ORDER.forEach((id, i) => { const I = charInfo(id); ctx.textAlign = 'right'; ctx.font = 'bold 10px ' + UI_FONT; ctx.fillStyle = '#ffd86b'; ctx.fillText('Lv' + I.lv + (I.awk ? ' ★' + I.awk : ''), 12 + i*114 + 102, 100); });
  ctx.restore();
};
addEventListener('keydown', e => { if (state === 'hub' && (e.code === 'Escape' || e.code === 'Enter')) state = 'home'; });
addEventListener('mousedown', e => {
  if (state !== 'hub' || performance.now() - hubOpenedAt < 80) return;
  const U = uiXform(), mx = (e.clientX - U.ox)/U.s, my = (e.clientY - U.oy)/U.s;
  for (let i = homeRects.length - 1; i >= 0; i--) { const r = homeRects[i]; if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { r.fn(); break; } }
});

function hubChars(button){
  if (!hubChar) hubChar = save.char;
  CHAR_ORDER.forEach((id, i) => {
    const x = 12 + i*114, y = 92, w = 106, h = 92, own = save.chars[id], sel = hubChar === id;
    button(x, y, w, h, null, () => { hubChar = id; }, sel ? '#ffd86b' : own ? '#7ec8ff' : '#445');
    const sp = CHAR_SETS[id].n[0]; ctx.globalAlpha = own ? 1 : 0.4; ctx.drawImage(sp.n, x + w/2 - sp.w/2, y + 2); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 10px ' + UI_FONT; ctx.fillText('Lv' + charInfo(id).lv + (charInfo(id).awk ? ' ★' + charInfo(id).awk : ''), x + w/2, y + (own ? 86 : 76));
  });
  const id = hubChar, C = CHARS[id], I = charInfo(id), own = save.chars[id], M = charMul(id);
  const sp = CHAR_SETS[id].n[Math.floor(performance.now()/400) % 2]; ctx.globalAlpha = own ? 1 : 0.4;
  ctx.save(); ctx.translate(130, 380); ctx.scale(4, 4); ctx.drawImage(sp.n, -sp.w/2, -sp.h/2); ctx.restore(); ctx.globalAlpha = 1;
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 24px ' + UI_FONT; ctx.fillText(C.name, 260, 236);
  ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText('Lv ' + I.lv + (I.max ? ' (MAX)' : '') + '    각성 ' + '★'.repeat(I.awk) + '☆'.repeat(5 - I.awk), 260, 266);
  ctx.fillStyle = '#222'; ctx.fillRect(260, 278, 400, 14); ctx.fillStyle = '#5a9bff'; ctx.fillRect(260, 278, 400*(I.max ? 1 : I.rem/I.need), 14);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(260, 278, 400, 14);
  ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText(I.max ? '최대 레벨' : '경험치 ' + I.rem + ' / ' + I.need + '  (판이 끝나면 처치·생존 시간에 따라 획득)', 260, 310);
  ctx.fillStyle = '#cfe'; ctx.font = '13px ' + UI_FONT;
  [['체력', M.hp], ['피해', M.atk], ['궁극기 충전', M.ult]].forEach((r, i) => ctx.fillText(r[0] + '  x' + r[1].toFixed(2), 260, 340 + i*20));
  ctx.fillStyle = '#ffd86b'; ctx.fillText('궁극기: ' + ULTS[id].name + '  —  ' + ULTS[id].desc, 260, 410);
  ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('레벨마다 체력 +1.5% / 피해 +1%.  각성마다 체력·피해 +6%, 궁극기 충전 +8%.  5단계: 궁극기 피해 x1.5', 350, 680); ctx.textAlign = 'left';
  if (!own) { ctx.fillStyle = '#d66'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('아직 해금하지 않은 캐릭터입니다 (홈 화면에서 해금)', 260, 440); }
  const cost = AWK_COST[I.awk], need = 5*(I.awk + 1), can = own && I.awk < 5 && I.lv >= need && save.gold >= cost;
  button(260, 500, 300, 56, I.awk >= 5 ? '각성 완료' : '각성 ' + (I.awk + 1) + '단계 (' + cost + ' G)', () => { if (can) { save.gold -= cost; save.charLv[id].awk++; persist(); sfx('evo'); } }, '#ffd86b', can, 16);
  if (own && I.awk < 5) { ctx.textAlign = 'left'; ctx.fillStyle = I.lv >= need ? '#6fe08a' : '#d66'; ctx.font = '12px ' + UI_FONT; ctx.fillText('필요 레벨 ' + need + ' (현재 ' + I.lv + ')', 260, 576); }
  button(260, 596, 300, 48, save.char === id ? '현재 출격 캐릭터' : '이 캐릭터로 출격', () => { if (own) { save.char = id; persist(); sfx('buy'); } }, '#6fe08a', own && save.char !== id, 15);
}

function drawHub(){
  const now = performance.now(); homeBg(now);
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s;
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  homeRects = []; const button = makeButton(mx, my);
  ctx.textAlign = 'center'; ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 26px ' + UI_FONT; ctx.fillText('장비 · 성장 · 펫', 350, 34);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText('골드 ' + save.gold, 688, 30);
  ['장비', '캐릭터', '펫'].forEach((n, i) => button(30 + i*220, 46, 200, 34, n, () => { hubTab = i; sfx('buy'); }, hubTab === i ? '#ffd86b' : '#7ec8ff', true, 15));
  if (hubTab === 0) hubGear(button); else if (hubTab === 1) hubChars(button); else hubPets(button);
  button(250, 724, 200, 44, '돌아가기', () => { state = 'home'; sfx('buy'); }, '#ffd86b', true, 16);
  ctx.restore();
}
