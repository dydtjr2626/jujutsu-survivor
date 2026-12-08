/* =========================================================
   shikigami.js — 메구미 전용 「십종영법」 소환수 레벨업
   - 시작: 옥견만 보유. 레벨업 카드에 소환수 카드가 섞여 나온다 (처음 = 해금, 다시 = 레벨업, 최대 5)
   - 동시에 부릴 수 있는 소환수는 4종까지 (4종을 가지면 새 소환수 카드는 더 안 나온다)
   - 부지정저(不知井底)는 누에·두꺼비가 둘 다 3레벨 이상이면 열리는 합체 소환수.
     얻으면 누에·두꺼비의 공격이 합체 공격으로 바뀐다 (두꺼비의 긴급 구출은 유지) → 4종 제한을 넘지 않는다
   - 그림: assets/<이름>.png 시트(3x2 6프레임: 1 대기, 2·3 이동, 4 준비, 5 공격, 6 특수)가 있으면 그걸 쓰고,
     없으면 코드로 그린 임시 도트를 쓴다. 이름: nue, dattou, gama, orochi, manzou, fuchisei
   다른 캐릭터에는 영향 없음 (모두 curChar === 'megumi' 일 때만 동작)
   ========================================================= */
const SUMMON_KEYS = ['shiki', 'nue', 'dattou', 'gama', 'orochi', 'manzou'];
const SUMMON_MAX = 4;

UPGRADES.shiki.max = 5;
UPGRADES.shiki.desc = l => l === 0 ? '적을 추적해 무는 흰·검은 옥견' : l === 4 ? '★ 옥견·혼으로 진화: 크고 강한 개 1마리' : '옥견 수 / 피해 증가';
UPGRADES.nue.desc = l => l === 0 ? '하늘에서 벼락을 두르고 일직선으로 돌진' : '돌진 피해 / 횟수 증가';
Object.assign(UPGRADES, {
  dattou:   { name:'식신 「탈토」',     max:5, desc:l => l === 0 ? '하얀 토끼 떼를 풀어 주령이 토끼를 쫓게 한다' : '토끼 수 / 유지 시간 증가' },
  gama:     { name:'식신 「두꺼비」',   max:5, desc:l => l === 0 ? '멀리 있는 적을 혀로 끌어온다. 위기 땐 메구미를 빼낸다' : '끌어오는 수 / 거리 증가' },
  orochi:   { name:'식신 「대사」',     max:5, desc:l => l === 0 ? '땅에서 솟아 주변 적을 물고 묶는다' : '묶는 시간 / 범위 증가' },
  manzou:   { name:'식신 「만상」',     max:5, desc:l => l === 0 ? '하늘에서 떨어져 광역 내리찍기 + 물보라 (쿨타임 김)' : '피해 / 범위 증가' },
  fuchisei: { name:'식신 「부지정저」', max:5, tag:'합체!', desc:l => l === 0 ? '누에+두꺼비 합체. 날면서 적을 끌어와 벤다 (둘의 공격을 대체)' : '피해 / 횟수 증가' },
});
{
  const C = CHARS.megumi, rest = C.techs.filter(t => t !== 'shiki' && t !== 'nue');
  C.techs = SUMMON_KEYS.concat(['fuchisei'], rest);
  C.desc = '식신을 부리는 소환형. 옥견으로 시작해 레벨업마다 식신을 해금·강화한다 (동시 4종).';
  C.evo.name = '십종영법 · 숙달';
}

// 레벨업 카드: 메구미일 때 소환수 제한·합체 조건을 반영
const _mcShiki = makeChoices;
makeChoices = function(reward){
  if (curChar !== 'megumi' || reward) return _mcShiki(reward);
  const C = CHARS.megumi, keep = C.techs, owned = SUMMON_KEYS.filter(k => lv[k] > 0).length;
  C.techs = keep.filter(k => {
    if (k === 'fuchisei') return lv.nue >= 3 && lv.gama >= 3;
    if (SUMMON_KEYS.includes(k) && !lv[k]) return owned < SUMMON_MAX;
    return true;
  });
  try { return _mcShiki(reward); } finally { C.techs = keep; }
};

/* ---------- 도우미 ---------- */
const smEV = () => lv.evo ? 1.6 : 1, smCd = () => cdMul() * (lv.evo ? 0.75 : 1);
const smAlive = () => enemies.filter(e => !e.dead);
function segDist(px, py, x0, y0, x1, y1){
  const dx = x1 - x0, dy = y1 - y0, L = dx*dx + dy*dy || 1, k = Math.max(0, Math.min(1, ((px - x0)*dx + (py - y0)*dy)/L));
  return Math.hypot(px - x0 - dx*k, py - y0 - dy*k);
}
// 반경 안 적이 가장 많이 모인 곳 (최대 24마리 표본)
function smCluster(maxD, r){
  const pool = smAlive().filter(e => Math.hypot(e.x - P.x, e.y - P.y) < maxD);
  if (!pool.length) return null;
  let best = pool[0], bn = -1;
  for (const c of pool.slice(0, 24)) { let n = 0; for (const e of pool) if (Math.hypot(e.x - c.x, e.y - c.y) < r) n++; if (n > bn) { bn = n; best = c; } }
  return { x:best.x, y:best.y };
}
// 끌어당기기 (0.25초에 걸쳐 목표점으로)
function smPull(e, tx, ty){ X.sm.pulls.push({ e, x0:e.x, y0:e.y, tx, ty, t:0, T:0.25 }); }
// 일직선 돌진 (누에·부지정저)
function smDash(wide, dmg, pull, col){
  const pool = smAlive().filter(e => Math.hypot(e.x - P.x, e.y - P.y) < 460);
  if (!pool.length) return false;
  const tg = pool[Math.floor(Math.random()*pool.length)], a = Math.atan2(tg.y - P.y, tg.x - P.x), d = Math.hypot(tg.x - P.x, tg.y - P.y);
  const x0 = P.x + Math.cos(a)*40, y0 = P.y + Math.sin(a)*40, x1 = P.x + Math.cos(a)*(d + 260), y1 = P.y + Math.sin(a)*(d + 260);
  for (const e of smAlive()) {
    if (segDist(e.x, e.y, x0, y0, x1, y1) > wide + TYPES[e.type].r*0.5) continue;
    hurt(e, dmg, col);
    if (pull && !TYPES[e.type].boss) smPull(e, P.x + Math.cos(a)*85 + (Math.random() - 0.5)*40, P.y + Math.sin(a)*85 + (Math.random() - 0.5)*40);
  }
  X.sm.fx.push({ k:pull ? 'fuchi' : 'nue', x0, y0, x1, y1, a, t:0.5, T:0.5 });
  return true;
}

/* ---------- 매 프레임 ---------- */
function newSm(){ return { t:{ nue:1.5, dattou:2, gama:2, orochi:2.5, manzou:4, fuchi:1.5, rescue:0 }, fx:[], pulls:[], rabbits:[], drops:[] }; }
const _startShiki = start;
start = function(...a){ const r = _startShiki(...a); if (X) X.sm = newSm(); return r; };

const _updShiki = update;
update = function(dt){
  if (curChar !== 'megumi' || state !== 'play' || !X) return _updShiki(dt);
  if (!X.sm) X.sm = newSm();
  const S = X.sm;
  if (X.tm) X.tm.nue = 99;                                   // 예전 鵺(무작위 벼락)는 끈다 → 새 돌진으로 대체
  // 탈토: 토끼 떼 근처 주령은 플레이어 대신 토끼를 쫓는다 (이동 방향만 바꿈)
  const lure = S.rabbits.length ? smAlive().filter(e => !TYPES[e.type].boss && S.rabbits.some(c => Math.hypot(e.x - c.x, e.y - c.y) < c.r)).map(e => [e, e.x, e.y]) : null;
  const beforeP = new Set(projs);
  _updShiki(dt);
  if (state !== 'play' || !X || !X.sm) return;
  if (lure) for (const [e, x0, y0] of lure) {
    if (e.dead) continue;
    const m = Math.hypot(e.x - x0, e.y - y0); let c = S.rabbits[0], cd = 1e9;
    for (const r of S.rabbits) { const d = Math.hypot(r.x - x0, r.y - y0); if (d < cd) { cd = d; c = r; } }
    if (cd < 18) { e.x = x0; e.y = y0; continue; }
    e.x = x0 + (c.x - x0)/cd*m; e.y = y0 + (c.y - y0)/cd*m; e.dir = c.x > x0 ? 1 : -1;
  }
  shikiTick(dt, beforeP);
};

function shikiTick(dt, beforeP){
  const S = X.sm, T = S.t, ev = smEV();
  for (const k in T) T[k] -= dt;

  // 옥견 5레벨 → 옥견·혼: 한 번에 크고 강한 개 1마리
  if (lv.shiki >= 5) {
    const fresh = projs.filter(p => isShikiDog(p) && !beforeP.has(p));
    if (fresh.length) {                                       // 옥견·혼은 늘 1마리만: 이미 달리고 있으면 새로 안 나온다
      const alive = projs.some(p => p.big && beforeP.has(p)), keepOne = alive ? null : fresh[0];
      if (keepOne) { keepOne.big = true; keepOne.dmg *= 3.5; keepOne.pierce = 8; keepOne.rad = 14; keepOne.life += 1.2; }
      const drop = new Set(fresh.filter(p => p !== keepOne)); projs = projs.filter(p => !drop.has(p));
    }
  }
  const fuchi = lv.fuchisei > 0;
  // 누에: 일직선 벼락 돌진
  if (lv.nue && !fuchi && T.nue <= 0) {
    T.nue = 0.4;
    let n = 1 + Math.floor(lv.nue/2), any = false;
    for (let i = 0; i < n; i++) any = smDash(34, (30 + lv.nue*14)*ev, false, '#e8f4ff') || any;
    if (any) { T.nue = 3.2*smCd(); sfx('bolt'); SHAKE = Math.max(SHAKE, 3); }
  }
  // 부지정저: 날면서 끌어와 벤다
  if (fuchi && T.fuchi <= 0) {
    T.fuchi = 0.4;
    let n = 1 + Math.floor(lv.fuchisei/2), any = false;
    for (let i = 0; i < n; i++) any = smDash(52, (45 + lv.fuchisei*20)*ev, true, '#c8a0ff') || any;
    if (any) { T.fuchi = (3.6 - lv.fuchisei*0.25)*smCd(); sfx('bolt'); SHAKE = Math.max(SHAKE, 4); }
  }
  // 두꺼비: 멀리 있는 적을 혀로 끌어옴 + 위기 시 메구미 구출
  if (lv.gama) {
    if (!fuchi && T.gama <= 0) {
      T.gama = 0.5;
      const range = 300 + lv.gama*50;
      const far = smAlive().filter(e => !TYPES[e.type].boss).map(e => [e, Math.hypot(e.x - P.x, e.y - P.y)]).filter(([, d]) => d > 140 && d < range).sort((a, b) => b[1] - a[1]).slice(0, 1 + Math.floor(lv.gama/2));
      if (far.length) {
        // 두꺼비는 메구미 뒤에 앉아 첫 목표 쪽을 보고 혀를 뻗는다
        const flip = far[0][0].x < P.x, gx = P.x + (flip ? 44 : -44), gy = P.y + 18, mx = gx + (flip ? -54 : 54), my = gy - 24;   // 혀 줄은 그림 속 혀 끝에서 이어진다
        for (const [e] of far) {
          const a = Math.atan2(e.y - P.y, e.x - P.x);
          S.fx.push({ k:'tongue', x0:mx, y0:my, e, t:0.3, T:0.3 });
          smPull(e, P.x + Math.cos(a)*70, P.y + Math.sin(a)*70); hurt(e, (14 + lv.gama*8)*ev, '#9fe870'); e.stun = Math.max(e.stun || 0, 0.4);
        }
        T.gama = (6 - lv.gama*0.6)*smCd(); S.fx.push({ k:'gama', x:gx, y:gy, flip, t:0.6, T:0.6 }); sfx('shoot');
      }
    }
    if (T.rescue <= 0 && P.hp < P.maxhp*0.35) {
      const n = nearest(P.x, P.y, 70);
      if (n) {
        const a = Math.atan2(P.y - n.y, P.x - n.x), ox = P.x, oy = P.y;
        P.x += Math.cos(a)*150; P.y += Math.sin(a)*150; P.inv = Math.max(P.inv, 0.3);
        const flip = Math.cos(a) > 0, gx = P.x + Math.cos(a)*46, gy = P.y + Math.sin(a)*46 + 18;    // 두꺼비가 앞에서 혀로 메구미를 낚아챈다
        S.fx.push({ k:'gama', x:gx, y:gy, flip, t:0.8, T:0.8 }, { k:'tongue', x0:gx + (flip ? -54 : 54), y0:gy - 24, x1:ox, y1:oy, t:0.3, T:0.3 });
        T.rescue = 15; say('두꺼비가 메구미를 빼냈다!', '#9fe870');
      }
    }
  }
  // 대사: 땅에서 솟아 물고 묶는다
  if (lv.orochi && T.orochi <= 0) {
    T.orochi = 0.5;
    const r = 70 + lv.orochi*12, c = smCluster(380, r);
    if (c) {
      for (const e of smAlive()) if (Math.hypot(e.x - c.x, e.y - c.y) < r + TYPES[e.type].r*0.5) { hurt(e, (40 + lv.orochi*18)*ev, '#c06aff'); e.stun = Math.max(e.stun || 0, TYPES[e.type].boss ? 0.3 : 0.8 + lv.orochi*0.25); }
      S.fx.push({ k:'orochi', x:c.x, y:c.y, r, t:0.8, T:0.8 }); ringFx(c.x, c.y, 10, r, '#8a5ad0', 0.4, 5);
      T.orochi = (7 - lv.orochi*0.5)*smCd(); sfx('kok'); SHAKE = Math.max(SHAKE, 4);
    }
  }
  // 만상: 하늘에서 떨어져 내리찍기 + 물보라
  if (lv.manzou && T.manzou <= 0) {
    T.manzou = 0.5;
    const r = 110 + lv.manzou*16, c = smCluster(420, r);
    if (c) { S.drops.push({ x:c.x, y:c.y, r, dmg:(90 + lv.manzou*40)*ev, t:0.6, T:0.6 }); T.manzou = (16 - lv.manzou)*smCd(); }
  }
  for (let i = S.drops.length - 1; i >= 0; i--) {
    const d = S.drops[i]; d.t -= dt;
    if (d.t > 0) continue;
    for (const e of smAlive()) {
      const dd = Math.hypot(e.x - d.x, e.y - d.y);
      if (dd > d.r + TYPES[e.type].r*0.5) continue;
      hurt(e, d.dmg, '#8fd8ff');
      if (!TYPES[e.type].boss && dd > 1) { e.x += (e.x - d.x)/dd*60; e.y += (e.y - d.y)/dd*60; }
      e.stun = Math.max(e.stun || 0, 0.3);
    }
    S.fx.push({ k:'splash', x:d.x, y:d.y, r:d.r, t:0.7, T:0.7 }); ringFx(d.x, d.y, 20, d.r*1.2, '#8fd8ff', 0.5, 7);
    SHAKE = Math.max(SHAKE, 8); sfx('purple'); S.drops.splice(i, 1);
  }
  // 탈토: 토끼 떼
  if (lv.dattou && T.dattou <= 0) {
    const a = Math.random()*6.28;
    S.rabbits.push({ x:P.x + Math.cos(a)*90, y:P.y + Math.sin(a)*90, vx:Math.cos(a)*45, vy:Math.sin(a)*45, n:6 + lv.dattou*3, r:300, t:3 + lv.dattou*0.8, T:3 + lv.dattou*0.8, seed:Math.random()*100 });
    T.dattou = (11 - lv.dattou)*smCd(); sfx('shoot');
  }
  for (let i = S.rabbits.length - 1; i >= 0; i--) { const c = S.rabbits[i]; c.t -= dt; c.x += c.vx*dt; c.y += c.vy*dt; if (c.t <= 0) S.rabbits.splice(i, 1); }
  // 끌어당기기 진행
  for (let i = S.pulls.length - 1; i >= 0; i--) {
    const p = S.pulls[i]; p.t += dt; const k = Math.min(1, p.t/p.T);
    if (!p.e.dead) { p.e.x = p.x0 + (p.tx - p.x0)*k; p.e.y = p.y0 + (p.ty - p.y0)*k; }
    if (k >= 1 || p.e.dead) S.pulls.splice(i, 1);
  }
  for (let i = S.fx.length - 1; i >= 0; i--) { S.fx[i].t -= dt; if (S.fx[i].t <= 0) S.fx.splice(i, 1); }
}

/* ---------- 그리기 ---------- */
// 시트가 있으면 그 프레임을, 없으면 null
function smFrame(name, i){ const S = SHEETS[name]; return S && S.ok ? S.fr[i] : null; }
function smImg(name, i, x, y, flip, sc, al, mid){   // mid: 가운데 기준(나는 새), 아니면 발 기준
  const f = smFrame(name, i); if (!f) return false;
  ctx.save(); ctx.globalAlpha = al == null ? 1 : al; ctx.translate(Math.round(x), Math.round(y)); ctx.scale((flip ? -1 : 1)*(sc || 1), sc || 1);
  ctx.drawImage(f.n, -f.w/2, mid ? -f.h/2 : -f.h); ctx.restore(); return true;
}
const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

// 임시 도트들 (발 기준점 x,y)
function dotBird(x, y, flip, big, t){
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale((flip ? -1 : 1)*(big ? 1.5 : 1), big ? 1.5 : 1);
  const w = Math.sin(t*30) > 0 ? -1 : 1;                                     // 날갯짓
  ctx.fillStyle = '#0b0b14'; ctx.beginPath(); ctx.moveTo(-30, -26 + 10*w); ctx.lineTo(-6, -18); ctx.lineTo(6, -18); ctx.lineTo(30, -26 + 10*w); ctx.lineTo(8, -10); ctx.lineTo(-8, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2a48'; ctx.beginPath(); ctx.moveTo(-26, -24 + 8*w); ctx.lineTo(-6, -17); ctx.lineTo(-8, -12); ctx.closePath(); ctx.fill();
  px(-6, -22, 12, 12, '#1a1a2e'); px(4, -22, 8, 6, '#1a1a2e'); px(10, -20, 5, 2, '#ffd24a'); px(6, -21, 2, 2, '#fff');
  if (big) { px(-10, -30, 4, 6, '#3a8a3a'); px(-4, -12, 8, 6, '#3a8a3a'); }    // 부지정저: 두꺼비 다리
  ctx.restore();
}
function dotRabbit(x, y, hop){
  const h = Math.round(-Math.abs(Math.sin(hop))*7);
  px(x - 5, y - 8 + h, 10, 7, '#0b0b14'); px(x - 4, y - 7 + h, 8, 5, '#ffffff'); px(x - 3, y - 13 + h, 2, 6, '#ffffff'); px(x + 1, y - 13 + h, 2, 6, '#ffffff');
  px(x - 3, y - 12 + h, 1, 4, '#ffb0c0'); px(x + 2, y - 5 + h, 1, 1, '#d03a32');
}
function dotToad(x, y, open){
  px(x - 16, y - 18, 32, 18, '#0b0b14'); px(x - 15, y - 17, 30, 16, '#4a8a3a'); px(x - 15, y - 6, 30, 5, '#8ac860');
  px(x - 12, y - 22, 8, 7, '#0b0b14'); px(x + 4, y - 22, 8, 7, '#0b0b14'); px(x - 11, y - 21, 6, 5, '#ffd24a'); px(x + 5, y - 21, 6, 5, '#ffd24a'); px(x - 9, y - 20, 2, 3, '#000'); px(x + 7, y - 20, 2, 3, '#000');
  if (open) px(x - 8, y - 9, 16, 3, '#d04a5a');
}
function dotSnake(x, y, k){
  const H = 70*k;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#0b0b14'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 20, y - H*0.5, x + 4, y - H); ctx.stroke();
  ctx.strokeStyle = '#5a3a8a'; ctx.lineWidth = 13; ctx.stroke();
  ctx.strokeStyle = '#8a6ac0'; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
  px(x - 8, y - H - 12, 22, 14, '#0b0b14'); px(x - 7, y - H - 11, 20, 12, '#5a3a8a'); px(x + 6, y - H - 9, 3, 3, '#ffd24a'); px(x + 4, y - H - 1, 10, 2, '#fff');
}
function dotElephant(x, y, sc){
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(sc, sc);
  px(-34, -44, 68, 40, '#0b0b14'); px(-32, -42, 64, 36, '#8a8aa0'); px(-32, -14, 64, 8, '#6a6a80');
  px(-28, -6, 12, 8, '#0b0b14'); px(16, -6, 12, 8, '#0b0b14'); px(-26, -6, 8, 6, '#6a6a80'); px(18, -6, 8, 6, '#6a6a80');
  px(22, -38, 18, 22, '#0b0b14'); px(23, -37, 16, 20, '#9a9ab0'); px(34, -18, 8, 18, '#0b0b14'); px(35, -17, 6, 16, '#9a9ab0');
  px(-40, -40, 16, 22, '#0b0b14'); px(-39, -39, 14, 20, '#a0a0b8'); px(28, -32, 3, 3, '#000'); px(-6, -52, 30, 10, '#0b0b14'); px(-5, -51, 28, 8, '#d8c890');
  ctx.restore();
}

function drawShikigami(){
  if (curChar !== 'megumi' || !X || !X.sm) return;
  const S = X.sm, now = performance.now()/1000;
  // 탈토
  for (const c of S.rabbits) {
    const al = Math.min(1, c.t*2, (c.T - c.t)*4);
    ctx.save(); ctx.globalAlpha = al*0.12; circle(c.x, c.y, 60, '#ffffff'); ctx.restore();
    for (let i = 0; i < c.n; i++) {
      const a = i*2.4 + c.seed, rr = 14 + (i*37 % 50), x = c.x + Math.cos(a + now*0.8)*rr, y = c.y + Math.sin(a + now*0.8)*rr*0.6;
      ctx.globalAlpha = al;
      if (!smImg('dattou', 2 + (Math.floor(now*8 + i) % 2), x, y, Math.cos(a + now*0.8) < 0, 1, al)) dotRabbit(x, y, now*12 + i);
      ctx.globalAlpha = 1;
    }
  }
  // 대사
  for (const f of S.fx) if (f.k === 'orochi') {
    const p = 1 - f.t/f.T, k = p < 0.25 ? p/0.25 : p > 0.75 ? (1 - p)/0.25 : 1;
    const hole = smFrame('fx_hole', p < 0.25 ? Math.floor(p/0.25*3) : p < 0.75 ? 3 : p < 0.88 ? 4 : 5);
    if (hole) { const sc = f.r*1.5/hole.w; ctx.drawImage(hole.n, f.x - hole.w*sc/2, f.y - hole.h*sc*0.6, hole.w*sc, hole.h*sc); }
    else { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#1a0a2a'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r*0.6, f.r*0.22, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (!smImg('orochi', p < 0.3 ? 3 : 4, f.x, f.y, false, 0.9*k + 0.1, 1)) dotSnake(f.x, f.y, k);
  }
  // 만상: 떨어지는 그림자 → 착지
  for (const d of S.drops) {
    const p = 1 - d.t/d.T;
    ctx.save(); ctx.globalAlpha = 0.25 + 0.35*p; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r*(0.4 + 0.6*p), d.r*0.3*(0.4 + 0.6*p), 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r*0.3, 0, 0, 7); ctx.stroke(); ctx.restore();
    const y = d.y - (1 - p)*(1 - p)*420;
    if (!smImg('manzou', 5, d.x, y, false, 1, 1)) dotElephant(d.x, y, 1.3);
  }
  for (const f of S.fx) {
    const al = f.t/f.T, p = 1 - al;
    if (f.k === 'splash') {
      if (p < 0.5 && !smImg('manzou', 4, f.x, f.y, false, 1, 1 - p*2)) { ctx.save(); ctx.globalAlpha = 1 - p*2; dotElephant(f.x, f.y, 1.3); ctx.restore(); }
      const sp = smFrame('fx_splash', Math.min(5, Math.floor(p*6)));
      if (sp) { const sc = f.r*2.2/sp.w; ctx.drawImage(sp.n, f.x - sp.w*sc/2, f.y + f.r*0.25 - sp.h*sc, sp.w*sc, sp.h*sc); }
      else {
        ctx.save(); ctx.globalAlpha = al*0.5; ctx.fillStyle = '#8fd8ff'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r*0.35, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = al; for (let i = 0; i < 14; i++) { const a = i*0.449, r = f.r*(0.3 + 0.8*p); px(f.x + Math.cos(a)*r, f.y + Math.sin(a)*r*0.4 - Math.sin(p*3.14)*30, 4, 4, '#dff4ff'); }
        ctx.restore();
      }
    } else if (f.k === 'nue' || f.k === 'fuchi') {
      const big = f.k === 'fuchi', col = big ? '#c8a0ff' : '#ffe86b', bolt = smFrame('fx_bolt', Math.min(5, Math.floor(p*6)));
      if (bolt) {                                                          // 번개 그림을 돌진 줄을 따라 이어 붙인다
        const L = Math.hypot(f.x1 - f.x0, f.y1 - f.y0), hh = big ? 1.6 : 1.2, tw = bolt.w*hh, n = Math.max(1, Math.round(L/tw));
        ctx.save(); ctx.translate(f.x0, f.y0); ctx.rotate(f.a);
        if (big) { ctx.globalAlpha = 0.5*al; ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.globalAlpha = 1; }
        for (let i = 0; i < n; i++) ctx.drawImage(bolt.n, i*L/n, -bolt.h*hh/2, L/n, bolt.h*hh);
        ctx.restore();
      } else {
      ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = (big ? 10 : 6)*al + 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0);
      const n = 9; for (let i = 1; i <= n; i++) { const k = i/n, j = i < n ? (Math.random() - 0.5)*18 : 0; ctx.lineTo(f.x0 + (f.x1 - f.x0)*k - Math.sin(f.a)*j, f.y0 + (f.y1 - f.y0)*k + Math.cos(f.a)*j); }
      ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
      const q = Math.min(1, p/0.55), bx = f.x0 + (f.x1 - f.x0)*q, by = f.y0 + (f.y1 - f.y0)*q;
      const fl = Math.cos(f.a) < 0, wf = 2 + (Math.floor(now*10) % 2), ff = (Math.floor(now*10) % 2) ? 4 : 2;
      if (q < 1 && !smImg(big ? 'fuchisei' : 'nue', big ? ff : wf, bx, by, fl, 1, 1, true) && !(big && smImg('nue', wf, bx, by, fl, 1.4, 1, true))) dotBird(bx, by + 20, fl, big, now);
    } else if (f.k === 'tongue') {
      const x1 = f.e ? f.e.x : f.x1, y1 = f.e ? f.e.y : f.y1;
      ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#d04a5a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = '#ff8a9a'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    } else if (f.k === 'gama') {
      ctx.save(); ctx.globalAlpha = Math.min(1, al*3);
      if (!smImg('gama', p < 0.5 ? 4 : 0, f.x, f.y, f.flip, 1, Math.min(1, al*3))) dotToad(f.x, f.y, p < 0.5);
      ctx.restore();
    }
  }
}
const _dEWShiki = drawExtrasWorld;
drawExtrasWorld = function(){ _dEWShiki(); drawShikigami(); };

for (const k of ['nue', 'dattou', 'gama', 'orochi', 'manzou', 'fuchisei', 'fx_bolt', 'fx_splash', 'fx_hole']) loadSheet(k);
