/* =========================================================
   ultimate.js — 리롤/건너뛰기 · 진화 힌트 · 캐릭터 궁극기 · 데미지 숫자 개선
   ========================================================= */

/* ---------- 데미지 숫자: 크기 차등 / 합산 / 치명타 강조 ---------- */
function addText(x, y, s, col){
  col = col || '#fff';
  if (typeof s === 'number') {
    for (const t of texts) if (t.num && t.col === col && t.life > 0.3 && Math.abs(t.x - x) < 28 && Math.abs(t.y - y) < 34) {
      t.v += s; t.life = 0.65; t.max = 0.65; return;     // 같은 적에게 연속으로 들어간 피해는 합산
    }
    if (texts.length < 90) texts.push({ x, y, s, v:s, num:true, col, life:0.65, max:0.65 });
  } else if (texts.length < 90) texts.push({ x, y, s, col, life:0.9, max:0.9 });
}
function fmtNum(v){ v = Math.round(v); return v >= 10000 ? Math.round(v/1000) + 'k' : v >= 1000 ? (v/1000).toFixed(1) + 'k' : String(v); }
function drawTexts(){
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of texts) {
    const crit = t.col === '#ffd24a';
    let size = t.num ? 12 + Math.min(14, Math.sqrt(t.v)*0.9) : 15;
    if (crit) size *= 1.35;
    size *= 1 + 0.45*Math.max(0, 1 - (1 - t.life/t.max)*7);          // 튀어나오는 연출
    const label = t.num ? fmtNum(t.v) + (crit ? '!' : '') : t.s;
    ctx.font = 'bold ' + Math.round(size) + 'px ' + UI_FONT; ctx.globalAlpha = Math.min(1, t.life*3);
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(label, t.x, t.y);
    ctx.fillStyle = t.col; ctx.fillText(label, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------- 선택지 생성 / 리롤 / 건너뛰기 ---------- */
const shuffleArr = a => a.sort(() => Math.random() - 0.5);
function openLevelUp(){
  levelUpTitle = null; X.rewardMode = false; choices = makeChoices(false);
  state = choices.length ? 'levelup' : 'play';
  if (state === 'levelup') { sfx('level'); ringFx(P.x, P.y, 10, 120, '#ffd86b', 0.5, 4); }
}
function openReward(){
  X.rewardMode = true; choices = makeChoices(true); levelUpTitle = '보스 격파!  보상을 선택하세요';
  state = 'levelup'; sfx('level');
}
const _pick2 = pick;
pick = function(k){ if (X) X.rewardMode = false; _pick2(k); };
function doReroll(){
  if (state !== 'levelup' || !X || X.rerolls <= 0) return;
  X.rerolls--; choices = makeChoices(X.rewardMode); sfx('buy');
}
function doSkip(){
  if (state !== 'levelup' || !X || X.skips <= 0 || X.rewardMode) return;
  X.skips--; P.hp = Math.min(P.maxhp, P.hp + P.maxhp*0.1); levelUpTitle = null; state = 'play'; bub('다음 기회에', 1.2); sfx('buy');
}

/* ---------- 진화 힌트 ---------- */
function evoHint(k){
  const C = CHARS[curChar], req = C.evoReq;
  if (lv.evo || !(k in req)) return null;
  const parts = Object.keys(req).map(r => UPGRADES[r].name.replace(/[「」]/g, '') + ' ' + Math.min(req[r], lv[r] + (r === k ? 1 : 0)) + '/' + req[r]);
  const done = Object.keys(req).every(r => lv[r] + (r === k ? 1 : 0) >= req[r]);
  return (done ? '★ 이걸 고르면 진화 가능! ' : '★ 진화 조건: ') + parts.join(' · ');
}

let lvBtns = [];
function drawLevelUpExtras(){
  const W = cv.width, H = cv.height, by = H/2 + 150, bw = 210, bh = 40;
  lvBtns = [];
  choices.forEach((k, i) => {   // 카드 아래 진화 힌트
    const r = cardRects[i], h = evoHint(k); if (!r || !h) return;
    ctx.fillStyle = '#ffd24a'; ctx.font = '12px ' + UI_FONT; ctx.textAlign = 'center'; wrap(h, r.x + r.w/2, r.y + r.h + 18, r.w + 8, 15);
  });
  const mk = (x, label, en, fn, col) => {
    ctx.fillStyle = en ? '#1a2142' : '#161929'; ctx.fillRect(x, by, bw, bh);
    ctx.strokeStyle = en ? col : '#333'; ctx.lineWidth = 3; ctx.strokeRect(x, by, bw, bh);
    ctx.fillStyle = en ? '#fff' : '#667'; ctx.textAlign = 'center'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText(label, x + bw/2, by + 25);
    if (en) lvBtns.push({ x, y:by, w:bw, h:bh, fn });
  };
  if (X.rewardMode) mk(W/2 - bw/2, '리롤 [R]  남은 ' + X.rerolls, X.rerolls > 0, doReroll, '#7ec8ff');
  else { mk(W/2 - bw - 12, '리롤 [R]  남은 ' + X.rerolls, X.rerolls > 0, doReroll, '#7ec8ff'); mk(W/2 + 12, '건너뛰기 [X]  남은 ' + X.skips, X.skips > 0, doSkip, '#ffb060'); }
  if (!X.rewardMode) { ctx.fillStyle = '#8899aa'; ctx.font = '11px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('건너뛰면 체력 10% 회복', W/2, by + 58); }
}
addEventListener('mousedown', e => {
  if (state !== 'levelup') return;
  for (const b of lvBtns) if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) { b.fn(); break; }
});

/* ---------- 궁극기 ---------- */
const ULTS = {
  gojo:    { name:'茈 · 최대출력',     desc:'전방으로 거대한 광선을 발사',    col:'#c070ff' },
  itadori: { name:'흑섬 · 연쇄',       desc:'1.6초간 흑섬 8연타',            col:'#ffd24a' },
  megumi:  { name:'마허라 소환',       desc:'법륜이 돌수록 강해진다 (충전 느림)', col:'#8a8ad0' },
  nobara:  { name:'공명 · 대폭발',     desc:'주변 적에게 표식을 남기고 일제 폭발', col:'#ffb040' },
  nanami:  { name:'십수할 · 초과근무', desc:'10연속 참격',                   col:'#ffe28a' },
  inumaki: { name:'폭발해라',          desc:'화면 전체 적을 정지시키고 큰 피해', col:'#caa8ff' },
};
const lineHit = (a, len, w, dmg, col) => {
  const c = Math.cos(a), s = Math.sin(a);
  for (const e of enemies) {
    if (e.dead) continue;
    const rx = e.x - P.x, ry = e.y - P.y, al = rx*c + ry*s, pp = -rx*s + ry*c;
    if (al > -20 && al < len && Math.abs(pp) < w/2 + TYPES[e.type].r) hurt(e, dmg, col);
  }
};
const ULT_FN = {
  gojo(L){
    const tg = nearest(P.x, P.y, 900), a = tg ? Math.atan2(tg.y - P.y, tg.x - P.x) : (P.face > 0 ? 0 : Math.PI);
    X.slashes.push({ x:P.x, y:P.y, a, len:1000, w:12, t:0.6, max:0.6, col:'#9fd2ff' }); sfx('charge');
    X.later.push({ t:0.6, fn(){ lineHit(a, 1000, 170, 140 + 14*L, '#e8d0ff'); X.slashes.push({ x:P.x, y:P.y, a, len:1000, w:170, t:0.5, max:0.5, col:'#c070ff' }); SHAKE = 16; sfx('purple'); } });
  },
  itadori(L){
    X.ultSeq = { n:8, tick:0, int:0.2, fn(){
      const R = 120, dmg = 60 + 6*L;
      for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < R + TYPES[e.type].r) hurt(e, dmg, '#ffd24a');
      ringFx(P.x, P.y, 10, R, '#111', 0.3, 8); ringFx(P.x, P.y, 10, R*0.8, '#ffd24a', 0.3, 3); sfx('kok'); SHAKE = Math.max(SHAKE, 8);
    } };
  },
  megumi(L){ summonMahoraga(L); },          // mahoraga.js
  nobara(L){
    const targets = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 650).slice(0, 45);
    for (const e of targets) ringFx(e.x, e.y, 4, 30, '#ffb040', 0.9, 3);
    X.later.push({ t:0.9, fn(){
      for (const t of targets) {
        if (t.dead) continue;
        for (const e of enemies) if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) < 80 + TYPES[e.type].r) hurt(e, 90 + 8*L, '#ffb040', true);
        ringFx(t.x, t.y, 6, 80, '#ffb040', 0.35, 3);
      }
      SHAKE = 14; sfx('boom'); sfx('purple');
    } });
  },
  nanami(L){
    X.ultSeq = { n:10, tick:0, int:0.1, fn(){
      const pool = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 520), tg = pool.length ? pool[Math.floor(Math.random()*pool.length)] : null;
      if (!tg) return;
      const a = Math.atan2(tg.y - P.y, tg.x - P.x);
      lineHit(a, 480, 80, 50 + 5*L, '#ffe28a'); X.slashes.push({ x:P.x, y:P.y, a, len:480, w:80, t:0.2, max:0.2 }); sfx('slash'); SHAKE = Math.max(SHAKE, 3);
    } };
  },
  inumaki(L){
    for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 900) { e.stun = Math.max(e.stun || 0, TYPES[e.type].boss ? 1.2 : 3); hurt(e, 80 + 8*L, '#caa8ff'); }
    ringFx(P.x, P.y, 20, 900, '#caa8ff', 0.9, 8); ringFx(P.x, P.y, 10, 600, '#fff', 0.6, 4); sfx('speech');
  },
};
// 캐릭터별 궁극기 충전 속도 (적지 않으면 1)
const ULT_CHARGE = { megumi:0.5 };
const ultCharge = () => ULT_CHARGE[curChar] || 1;
function useUlt(){
  if (state !== 'play' || !X || X.ult < 100) return;
  const U = ULTS[curChar];
  X.ult = 0; X.ultReady = false; P.inv = Math.max(P.inv, 0.8);
  say(U.name, U.col, U.desc); sfx('evo'); SHAKE = Math.max(SHAKE, 12); ringFx(P.x, P.y, 10, 300, U.col, 0.7, 8);
  ULT_FN[curChar](level);
}
addEventListener('keydown', e => {
  if (state === 'play' && (e.code === 'Space' || e.code === 'KeyE')) useUlt();
  else if (state === 'levelup' && !e.repeat) { if (e.code === 'KeyR') doReroll(); else if (e.code === 'KeyX') doSkip(); }   // S 는 아래 이동키라서 쓰지 않는다
});
function drawUltHUD(){
  const W = cv.width, H = cv.height, U = ULTS[curChar], bw = 260, bx = W/2 - bw/2, by = H - 30, ready = X.ult >= 100;
  ctx.fillStyle = '#000a'; ctx.fillRect(bx - 4, by - 20, bw + 8, 38);
  ctx.fillStyle = '#222'; ctx.fillRect(bx, by, bw, 10);
  ctx.fillStyle = ready ? '#ffd86b' : U.col; ctx.globalAlpha = ready ? 0.7 + 0.3*Math.sin(performance.now()/120) : 1; ctx.fillRect(bx, by, bw*X.ult/100, 10); ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.font = 'bold 12px ' + UI_FONT; ctx.fillStyle = ready ? '#ffd86b' : '#cfe';
  ctx.fillText(ready ? '[Space / E]  ' + U.name + '  READY!' : '궁극기 ' + U.name + '  ' + Math.floor(X.ult) + '%', W/2, by - 6);
}

/* ---------- 시작/업데이트/그리기/처치 래핑 ---------- */
const _start2 = start;
start = function(){ _start2(); X.rerolls = 2; X.skips = 1; X.ult = 0; X.ultReady = false; X.later = []; X.ultSeq = null; X.rewardMode = false; };

const _update2 = update;
update = function(dt){
  _update2(dt);
  if (state !== 'play' || !X) return;
  X.ult = Math.min(100, X.ult + 0.5*dt*ultCharge());
  if (X.ult >= 100 && !X.ultReady) { X.ultReady = true; sfx('pickup'); bub('궁극기 준비 완료', 1.4); }
  for (const l of X.later) { l.t -= dt; if (l.t <= 0) { l.done = true; l.fn(); } }
  X.later = X.later.filter(l => !l.done);
  if (X.ultSeq) { const q = X.ultSeq; q.tick -= dt; if (q.tick <= 0) { q.tick = q.int; q.fn(); if (--q.n <= 0) X.ultSeq = null; } }
};

const _killEnemy2 = killEnemy;
killEnemy = function(e){
  _killEnemy2(e);
  if (X) X.ult = Math.min(100, X.ult + (e.elite ? 5 : TYPES[e.type].boss ? 30 : 0.8)*ultCharge());
};

const _draw2 = draw;
draw = function(){
  _draw2();
  if (!X || state === 'home' || state === 'dex') return;
  if (state === 'play' || state === 'pause') drawUltHUD();
  if (state === 'levelup') drawLevelUpExtras();
};
