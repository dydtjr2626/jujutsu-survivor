/* =========================================================
   presentation.js — 보스 등장 연출 · 술식 이펙트 · 스테이지 연출 · 캐릭터 모션
   ========================================================= */
const ease = k => 1 - Math.pow(1 - k, 3);

/* ---------- 캐릭터 모션: 공격 / 환호 / 눈 깜빡임 / 피격 찌그러짐 ---------- */
let PSQ = { x:1, y:1 };
const ATK_SFX = { shoot:1, kok:1, slash:1, bolt:1, speech:1, charge:1, purple:1, evo:1 };
const _sfx5 = sfx;
sfx = function(n){ if (X && ATK_SFX[n]) X.atkT = 0.22; _sfx5(n); };

function pickPlayerSprite(domOn, moving){
  const S5 = PLS(), f = moving ? Math.floor(P.step) % 2 : 0, now = performance.now();
  const hitK = Math.max(0, Math.min(1, (P.inv - 0.35)/0.2));      // 피격 직후 0.2초간 납작하게
  PSQ.x = 1 + 0.12*hitK; PSQ.y = 1 - 0.12*hitK;
  if (X && X.atkT > 0) { PSQ.x *= 0.96; PSQ.y *= 1.05; }          // 공격 직후 살짝 늘어남
  if (domOn) return S5.d[f];
  if (P.inv > 0.3) return S5.h[f];
  if (state === 'levelup' && S5.c) return S5.c[0];
  if (X && X.atkT > 0 && S5.a) return S5.a[f];
  if (S5.b && !moving && (now % 3800) < 130) return S5.b[f];
  return S5.n[f];
}
for (const id of CHAR_ORDER) {
  const c = CHARS[id], pal = chPal(c);
  CHAR_SETS[id].a = [0, 1].map(f => spriteSet(chibiRows(c, 'normal', f, 'atk'), pal, 2));
  CHAR_SETS[id].c = [spriteSet(chibiRows(c, 'normal', 0, 'cheer'), pal, 2)];
  CHAR_SETS[id].b = c.blind ? null : [0, 1].map(f => spriteSet(chibiRows(c, 'blink', f), pal, 2));
}

/* ---------- 시간대 색감 (후반으로 갈수록 노을 → 밤) ---------- */
function drawTimeTint(){
  if (!X) return;
  const W = cv.width, H = cv.height, p = Math.min(1, t/900);
  const ST = [[0, 0, 0, 0, 0], [0.33, 255, 170, 90, 0.05], [0.66, 255, 110, 60, 0.10], [1, 50, 30, 120, 0.20]];
  let i = 0; while (i < ST.length - 2 && p > ST[i + 1][0]) i++;
  const A = ST[i], B = ST[i + 1], k = Math.min(1, Math.max(0, (p - A[0])/(B[0] - A[0]))), lerp = (a, b) => a + (b - a)*k;
  let al = lerp(A[4], B[4]); if (theme.prop === 'shrine') al *= 0.4;
  if (al < 0.005) return;
  ctx.fillStyle = 'rgba(' + Math.round(lerp(A[1], B[1])) + ',' + Math.round(lerp(A[2], B[2])) + ',' + Math.round(lerp(A[3], B[3])) + ',' + al.toFixed(3) + ')';
  ctx.fillRect(0, 0, W, H);
}

/* ---------- 스테이지 시작 카드 ---------- */
const THEME_SUB = {
  temple: '푸른 숲에 둘러싸인 교토 주술고전',
  shibuya: '帳이 내려앉은 시부야 — 봉쇄된 거리의 네온',
  colony: '결계로 갇힌 센다이 — 무너진 도시의 사멸회유',
  shinjuku: '불타는 신주쿠 — 저주의 왕과의 최후의 결전',
  shrine: '끝없는 붉은 하늘과 푸른 물 — 복마어주자',
};
function drawStageCard(){
  const c = X.card, el = (performance.now() - c.t0)/1000, dur = 3.4;
  if (el > dur) { X.card = null; return; }
  const W = cv.width, H = cv.height, a = Math.max(0, Math.min(1, el/0.5, (dur - el)/0.7)), wipe = ease(Math.min(1, el/0.6)), y = H*0.3, hw = W*0.4*wipe;
  ctx.save(); ctx.globalAlpha = a;
  if (typeof UI_PANEL !== 'undefined' && UI_PANEL.ok && hw > 60) { ctx.globalAlpha = a*0.92; drawPanelFrame(W/2 - hw, y - 66, hw*2, 158, 0.6); ctx.globalAlpha = a; }   // 패널 틀 그림
  else {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(W/2 - hw, y - 62, hw*2, 150);
    ctx.fillStyle = c.col; ctx.fillRect(W/2 - hw, y - 62, hw*2, 3); ctx.fillRect(W/2 - hw, y + 85, hw*2, 3);
  }
  ctx.textAlign = 'center'; ctx.shadowColor = c.col; ctx.shadowBlur = 18; ctx.fillStyle = '#fff'; ctx.font = 'bold 58px ' + UI_FONT; ctx.fillText('스테이지 ' + c.n, W/2, y + 12);
  ctx.shadowBlur = 0; ctx.fillStyle = c.col; ctx.font = 'bold 26px ' + UI_FONT; ctx.fillText(c.name + '  ·  ' + c.diff, W/2, y + 48);
  ctx.fillStyle = '#cfd8e8'; ctx.font = '15px ' + UI_FONT; ctx.fillText(c.sub, W/2, y + 76);
  ctx.restore();
}

/* ---------- 보스 등장 연출 ---------- */
function startBossIntro(b){ X.intro = { type:b.type, t0:performance.now() }; banner = null; sfx('boss'); }
function drawBossIntro(){
  const it = X.intro, T = TYPES[it.type], el = (performance.now() - it.t0)/1000, dur = 2.6;
  if (el > dur) { X.intro = null; return; }
  const W = cv.width, H = cv.height, k = ease(Math.min(1, el/0.45)), fade = el > dur - 0.4 ? Math.max(0, (dur - el)/0.4) : 1;
  ctx.save(); ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(0,0,0,' + (0.6*k) + ')'; ctx.fillRect(0, 0, W, H);
  const bh = Math.round(H*0.15*k);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  ctx.fillStyle = T.col; ctx.globalAlpha = fade*0.85;        // 경고 테이프
  for (let x = -60 + ((el*140) % 40); x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, bh - 10); ctx.lineTo(x + 20, bh - 10); ctx.lineTo(x + 8, bh); ctx.lineTo(x - 12, bh); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, H - bh); ctx.lineTo(x + 20, H - bh); ctx.lineTo(x + 8, H - bh + 10); ctx.lineTo(x - 12, H - bh + 10); ctx.fill();
  }
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center'; ctx.font = 'bold 22px ' + UI_FONT; ctx.fillStyle = 'rgba(255,255,255,' + (0.6 + 0.4*Math.sin(el*14)) + ')';
  ctx.fillText('W A R N I N G', W/2, bh*0.62);
  // 보스 초상: 왼쪽에서 미끄러져 들어옴 + 뒤쪽 발광
  const s = SPR[it.type], sc = Math.min(4.5, H*0.5/s.h), px = W*0.27 - (1 - k)*W*0.5 + Math.sin(el*30)*(el < 0.5 ? 3 : 0), py = H/2 + 6;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade*0.6; ctx.drawImage(glowSprite(T.col), px - s.w*sc*0.8, py - s.h*sc*0.8, s.w*sc*1.6, s.h*sc*1.6); ctx.restore();
  ctx.globalAlpha = fade; ctx.drawImage(s.n, px - s.w*sc/2, py - s.h*sc/2, s.w*sc, s.h*sc);
  // 이름 / 설명: 오른쪽에서 내리꽂힘
  const tx = W*0.47 + (1 - k)*W*0.35, avail = W*0.5;
  ctx.textAlign = 'left'; ctx.font = 'bold 54px ' + UI_FONT;
  const w0 = ctx.measureText(T.name).width, size = Math.max(24, Math.floor(54*Math.min(1, avail/Math.max(1, w0))));
  if (T.final) { ctx.fillStyle = '#ff6060'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText('최종 보스', tx, H/2 - size - 8); }
  ctx.font = 'bold ' + size + 'px ' + UI_FONT; ctx.shadowColor = T.col; ctx.shadowBlur = 22; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(T.name, tx, H/2 - 6);
  ctx.fillStyle = '#fff'; ctx.fillText(T.name, tx, H/2 - 6); ctx.shadowBlur = 0;
  ctx.fillStyle = T.col; ctx.fillRect(tx, H/2 + 4, Math.min(avail, w0*0.9)*ease(Math.min(1, Math.max(0, (el - 0.3)/0.5))), 4);
  ctx.fillStyle = '#d8e0f0'; ctx.font = '15px ' + UI_FONT; ctx.textAlign = 'left'; wrap(T.sub || '', tx + 2, H/2 + 34, avail, 20);
  ctx.restore();
}
addEventListener('keydown', () => { if (X && X.intro && performance.now() - X.intro.t0 > 900) X.intro = null; });
addEventListener('mousedown', () => { if (X && X.intro && performance.now() - X.intro.t0 > 900) X.intro = null; });

/* ---------- 술식 이펙트 보강 ---------- */
function skillFx(){
  if (!X || !P) return;
  const now = performance.now()/1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // 赫: 발사 직전 붉은 구체가 모인다
  if (curChar === 'gojo' && lv.red && P.redT > 0 && P.redT < 0.3 && nearest(P.x, P.y, 600)) {
    const k = 1 - P.redT/0.3, ox = P.x + P.face*24, oy = P.y - 12, r = 10 + 16*k;
    ctx.globalAlpha = 0.5 + 0.4*k; ctx.drawImage(glowSprite('#ff2a3a'), ox - r*1.6, oy - r*1.6, r*3.2, r*3.2);
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd0d0'; ctx.beginPath(); ctx.arc(ox, oy, 2 + 3*k, 0, 7); ctx.fill();
    for (let i=0;i<4;i++) { const a = now*9 + i*1.57, rr = 6 + 16*(1 - k); ctx.fillRect(ox + Math.cos(a)*rr - 1, oy + Math.sin(a)*rr - 1, 3, 3); }
  }
  // 蒼: 소용돌이 입자 + 끌려오는 적과 이어지는 인력선
  for (const o of (P.orbs || [])) {
    ctx.globalAlpha = 0.7;
    for (let j=0;j<8;j++) { const a = now*7 + j*0.785, rr = 14 + (j%4)*5 + 4*Math.sin(now*4 + j); ctx.fillStyle = j%2 ? '#9fd2ff' : '#4a90ff'; ctx.fillRect(o.x + Math.cos(a)*rr - 1.5, o.y + Math.sin(a)*rr - 1.5, 3, 3); }
    ctx.globalAlpha = 0.28; ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 1;
    for (const e of enemies) { if (e.dead || TYPES[e.type].boss) continue; if (Math.hypot(e.x - o.x, e.y - o.y) < 110) { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(o.x, o.y); ctx.stroke(); } }
  }
  // 茈: 폭발 뒤 퍼지는 소용돌이 살
  for (const b of blasts) {
    if (b.wait > 0) continue;
    const k = 1 - b.life/b.max; ctx.globalAlpha = Math.max(0, (1 - k)*0.8); ctx.strokeStyle = '#e8d0ff'; ctx.lineWidth = 2;
    for (let i=0;i<10;i++) { const a = i*Math.PI/5 + k*3; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a)*b.r*0.15, b.y + Math.sin(a)*b.r*0.15); ctx.lineTo(b.x + Math.cos(a)*b.r*(0.5 + 0.5*k), b.y + Math.sin(a)*b.r*(0.5 + 0.5*k)); ctx.stroke(); }
  }
  // 무하한: 회전하는 호
  if (lv.inf) { const R = 36 + lv.inf*10; ctx.globalAlpha = 0.5; ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 2; for (let i=0;i<3;i++) { const a = now*1.6 + i*2.09; ctx.beginPath(); ctx.arc(P.x, P.y, R*0.82, a, a + 0.7); ctx.stroke(); } }
  ctx.restore(); ctx.globalAlpha = 1;
}
const _dEW5 = drawExtrasWorld;
drawExtrasWorld = function(){ _dEW5(); skillFx(); };

/* ---------- 시작 / 업데이트 / 그리기 래핑 ---------- */
const THEME_COL = th => 'rgb(' + th.glow + ')';
const _start5 = start;
start = function(){
  _start5();
  banner = null;
  X.atkT = 0; X.p5 = 0; X.intro = null;
  X.card = { t0:performance.now(), n:stage, name:theme.name, diff:DIFFS[save.diff].name, sub:THEME_SUB[theme.prop] || '', col:THEME_COL(theme) };
};
const _update5 = update;
update = function(dt){
  if (X && X.intro) { if (performance.now() - X.intro.t0 > 2600) X.intro = null; else dt *= 0.1; }   // 등장 연출 중에는 슬로우
  _update5(dt);
  if (state !== 'play' || !X) return;
  X.atkT = Math.max(0, (X.atkT || 0) - dt);
  for (const e of enemies) if (TYPES[e.type].boss && !e.intro) { e.intro = true; startBossIntro(e); break; }
  if (projs.length > X.p5 && curChar === 'gojo') { const n = projs[projs.length - 1]; if (n && !n.col && !n.home) ringFx(P.x + P.face*14, P.y - 4, 4, 26, '#ff4050', 0.18, 3); }
  X.p5 = projs.length;
  if (parts.length < 170) for (const p of projs) if (!p.col && !p.home && Math.random() < 0.6) parts.push({ x:p.x, y:p.y, vx:(Math.random() - 0.5)*30, vy:(Math.random() - 0.5)*30, life:0.25, col:'#ff6070' });
};
const _draw5 = draw;
draw = function(){
  _draw5();
  if (!X || state === 'home' || state === 'dex' || state === 'hub') return;
  if (X.intro) drawBossIntro(); else if (X.card) drawStageCard();
};
