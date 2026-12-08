/* =========================================================
   devmode.js — 개발자 모드 (모든 것이 해금된 샌드박스, 진행 기록은 저장하지 않음)
   ========================================================= */
const DEV = { on:false, god:true, full:true, ult:true, startT:0, backup:null };

// 샌드박스 동안에는 localStorage 에 아무것도 쓰지 않는다 → 끄면 원래 기록 그대로
const _persist7 = persist;
persist = function(){ if (DEV.on) return; _persist7(); };

function makeDevProfile(){
  const s = save;
  s.gold = 9999999; s.unlocked = 99;
  s.chars = {}; CHAR_ORDER.forEach(id => s.chars[id] = 1);
  s.shop = {}; SHOP.forEach(it => s.shop[it.id] = it.max);
  s.charLv = {}; CHAR_ORDER.forEach(id => s.charLv[id] = { xp:999999, awk:5 });
  s.pets = {}; s.petEvo = {}; PET_ORDER.forEach(id => { s.pets[id] = 5; s.petEvo[id] = true; });
  if (!s.pet) s.pet = 'panda';
  s.ach = {}; ACH.forEach(a => s.ach[a.id] = 1);
  s.dex = {}; DEX.forEach(d => s.dex[d.id] = 25);
  s.gear = []; s.equipped = {}; s.gearSeq = 1;
  SET_IDS.forEach((setId, si) => ['weapon', 'armor', 'charm'].forEach((sl, i) => {
    const g = newGear(3, sl); g.set = setId; g.name = SETS[setId].names[sl]; g.lv = 10;
    if (sl === 'charm') g.ct = (i + si*2) % CHARM_TYPES.length;
    s.gear.push(g);
  }));
  for (let gr = 0; gr < 3; gr++) ['weapon', 'armor', 'charm'].forEach(sl => s.gear.push(newGear(gr, sl)));
  ['weapon', 'armor', 'charm'].forEach(sl => { const g = s.gear.find(q => q.set === 'malev' && q.slot === sl); if (g) s.equipped[sl] = g.id; });
  s.stats = { runs:99, wins:50, kills:99999, domains:99, events:99 };
  gearSel = null; hubChar = null;
}
function devEnable(){
  if (DEV.on) return;
  DEV.backup = JSON.stringify(save); save = JSON.parse(DEV.backup); DEV.on = true; makeDevProfile(); sfx('evo');
}
function devDisable(){
  if (!DEV.on) return;
  save = JSON.parse(DEV.backup); DEV.on = false; DEV.backup = null; gearSel = null; hubChar = null; selStage = Math.min(selStage, save.unlocked); sfx('buy');
}

/* ---------- 시작할 때 적용 ---------- */
const _start7 = start;
start = function(){
  _start7();
  if (!DEV.on) return;
  if (DEV.full) {
    for (const k of CHARS[curChar].techs.concat(GENERICS)) lv[k] = UPGRADES[k].max;
    lv.evo = 1; P.maxhp += 25*lv.hp; P.hp = P.maxhp; level = 25; need = Math.floor(4 + level*level*0.9);
    P.domT = 2; P.sigT = 3;
  }
  if (DEV.ult) X.ult = 100;
  if (DEV.startT > 0) { t = DEV.startT; bossN = Math.floor(t/300); X.evIdx = EVENT_PLAN.filter(p => p.t < t).length; X.eliteT = 6; }
};
const _hitPlayer7 = hitPlayer;
hitPlayer = function(d){ if (DEV.on && DEV.god) return; _hitPlayer7(d); };

addEventListener('keydown', e => {
  if (!DEV.on || state !== 'play' || !X) return;
  if (e.code === 'Digit7') xp = need;
  else if (e.code === 'Digit8') { X.devBoss = X.devBoss || 0; spawnEnemy(BOSS_ORDER[X.devBoss % 3]); X.devBoss++; }
  else if (e.code === 'Digit9') X.ult = 100;
  else if (e.code === 'Digit0') { for (const en of enemies) if (!en.dead && !TYPES[en.type].boss) hurt(en, 1e12, '#ffffff', true); }
  else if (e.code === 'Equal') t += 60;
  else if (e.code === 'Minus') DEV.god = !DEV.god;
});

/* ---------- 홈 화면 버튼 + 개발자 화면 ---------- */
let devOpenedAt = 0;
const _drawHome7 = drawHome;
drawHome = function(){
  _drawHome7();
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s, button = makeButton(mx, my);
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  button(14, 40, 150, 26, DEV.on ? '개발자 모드 [ON]' : '개발자 모드', () => { state = 'dev'; devOpenedAt = performance.now(); homeRects = []; sfx('buy'); }, DEV.on ? '#ff6060' : '#ff8a8a', true, 12);
  if (DEV.on) { ctx.textAlign = 'center'; ctx.fillStyle = '#ff7070'; ctx.font = 'bold 12px ' + UI_FONT; ctx.fillText('DEV MODE — 모든 것이 해금된 임시 상태 (진행 기록은 저장되지 않음)', 350, 68); }
  ctx.restore();
};
addEventListener('keydown', e => { if (state === 'dev' && e.code === 'Escape') state = 'home'; });
addEventListener('mousedown', e => {
  if (state !== 'dev' || performance.now() - devOpenedAt < 80) return;
  const U = uiXform(), mx = (e.clientX - U.ox)/U.s, my = (e.clientY - U.oy)/U.s;
  for (let i = homeRects.length - 1; i >= 0; i--) { const r = homeRects[i]; if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { r.fn(); break; } }
});

function drawDev(){
  const now = performance.now(); homeBg(now);
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s;
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  homeRects = []; const button = makeButton(mx, my);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 28px ' + UI_FONT; ctx.fillText('개발자 모드', 350, 40);
  ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT;
  wrap('모든 캐릭터 · 장비 · 펫 · 업적 · 상점이 해금된 임시 상태로 체험합니다. 진행 기록은 저장되지 않고, 끄면 원래 기록으로 그대로 돌아옵니다.', 350, 66, 640, 18);
  button(100, 112, 500, 58, DEV.on ? '개발자 모드 : ON  (눌러서 끄기)' : '개발자 모드 : OFF  (눌러서 켜기)', () => { if (DEV.on) devDisable(); else devEnable(); }, DEV.on ? '#ff6060' : '#6fe08a', true, 18);

  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('— 시작 옵션 —', 20, 204);
  [['무적', 'god'], ['풀빌드 시작', 'full'], ['궁극기 100%로 시작', 'ult']].forEach((o, i) => {
    button(20 + i*226, 212, 214, 40, o[0] + ' : ' + (DEV[o[1]] ? 'ON' : 'OFF'), () => { DEV[o[1]] = !DEV[o[1]]; sfx('buy'); }, DEV[o[1]] ? '#ffd86b' : '#7ec8ff', true, 11);
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('— 시작 시간 —', 20, 282);
  [[0, '0:00 처음부터'], [290, '4:50 조고 직전'], [590, '9:50 마히토 직전'], [890, '14:50 스쿠나 직전']].forEach((o, i) => {
    button(20 + i*167, 290, 160, 40, o[1], () => { DEV.startT = o[0]; sfx('buy'); }, DEV.startT === o[0] ? '#ffd86b' : '#7ec8ff', true, 11);
  });
  const th = THEMES[(selStage - 1) % THEMES.length];
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('— 스테이지 —', 20, 358);
  button(160, 364, 50, 36, '◀', () => { selStage = Math.max(1, selStage - 1); }, null, selStage > 1, 14);
  button(490, 364, 50, 36, '▶', () => { selStage = Math.min(save.unlocked, selStage + 1); }, null, selStage < save.unlocked, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 18px ' + UI_FONT; ctx.fillText('스테이지 ' + selStage + ' · ' + th.name, 350, 389);

  ctx.fillStyle = '#10152e'; ctx.fillRect(20, 420, 660, 168); ctx.strokeStyle = '#334'; ctx.lineWidth = 2; ctx.strokeRect(20, 420, 660, 168);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 13px ' + UI_FONT; ctx.fillText('게임 중 단축키 (개발자 모드 ON)', 34, 444);
  ctx.fillStyle = '#cfe'; ctx.font = '13px ' + UI_FONT;
  ['7 : 즉시 레벨업        8 : 보스 소환 (조고 → 마히토 → 스쿠나 순환)', '9 : 궁극기 충전        0 : 일반 몬스터 전멸        = : 시간 +60초', '- : 무적 켜기/끄기   F : 배속   T : 자동이동   M : 음소거   P : 일시정지', 'Space/E : 궁극기   R/X : 레벨업 창 리롤/건너뛰기']
    .forEach((l, i) => ctx.fillText(l, 34, 472 + i*26));
  button(200, 604, 300, 56, '출격!', () => { start(); }, '#ffd86b', true, 20);
  button(250, 676, 200, 44, '돌아가기', () => { state = 'home'; sfx('buy'); }, '#7ec8ff', true, 15);
  ctx.restore();
}

const _draw7 = draw;
draw = function(){
  if (state === 'dev') { drawDev(); bgmUpdate(); return; }
  _draw7();
  if (DEV.on && X && (state === 'play' || state === 'pause' || state === 'levelup')) {
    const W = cv.width, H = cv.height; ctx.textAlign = 'right'; ctx.font = '11px ' + UI_FONT; ctx.fillStyle = '#ff7070';
    ctx.fillText('[DEV] 7 레벨업 · 8 보스 · 9 궁극기 · 0 전멸 · = +60초 · - 무적(' + (DEV.god ? 'ON' : 'OFF') + ')', W - 10, H - 26);
  }
};
