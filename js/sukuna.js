/* =========================================================
   sukuna.js — 료멘 스쿠나 개편 (이타도리 몸의 스쿠나 도트 + 화염 연출 + 영역전개 「伏魔御廚子」)
   ========================================================= */

/* ---------- 스프라이트: 분홍 뾰족 머리 / 이마·볼 문양 / 큰 웃음 / 붉은 후드 / 금단추 교복 / 찢어진 소매 ---------- */
const SUKUNA_C = {
  hair:'#ff9ab0', hairS:'#d8608a', skin:'#f4cfae', eye:'#e03030', jacket:'#1f2150', jacketS:'#14163a', collar:'#3a3f86', pants:'#1c1c3c',
  style:'spiky_big', noBangs:true,
  post(put, rect, ell, expr, frame){
    put(10,9,'k'); put(11,9,'k'); rect(9,10,12,10,'k');                         // 이마의 마름모 문양
    put(6,15,'k'); put(7,16,'k'); put(16,15,'k'); put(15,16,'k');              // 볼 문양
    rect(5,15,6,15,'s');                                                      // 볼터치 제거
    rect(8,16,13,16,'k'); rect(9,17,12,17,'w');                               // 이빨을 드러낸 큰 웃음
    put(10,18,'k'); put(11,18,'k');                                           // 턱수염
    rect(4,16,6,20,'r'); rect(15,16,17,20,'r'); rect(5,18,16,20,'r'); rect(8,19,13,20,'R');   // 붉은 후드 칼라
    put(9,22,'g'); put(12,22,'g'); put(9,24,'g'); put(12,24,'g');             // 금단추 (2열)
    rect(4,22,5,26,'s'); rect(4,24,5,24,'k');                                 // 찢어진 소매 + 팔의 검은 띠
    if (frame === 1) { rect(5,26,8,29,'p'); rect(13,26,16,29,'p'); } else { rect(6,26,9,29,'p'); rect(12,26,15,29,'p'); }   // 통 넓은 바지
    if (expr === 'p2') { rect(7,15,8,15,'r'); rect(13,15,14,15,'r'); }       // 2페이즈: 두 번째 눈이 열린다
  },
};
const SUKUNA_PAL = chPal(SUKUNA_C); SUKUNA_PAL.x = '#8a2a2a';
SPR.sukuna  = spriteSet(chibiRows(SUKUNA_C, 'normal', 0), SUKUNA_PAL, 4);
SPR.sukuna2 = spriteSet(chibiRows(SUKUNA_C, 'p2', 0), SUKUNA_PAL, 4);

/* ---------- 화염 연출: 몸을 도는 불길 + 공격 직전 손에 모이는 화염구 + 취약 표시 ---------- */
function drawSukunaFx(){
  const now = performance.now()/1000;
  for (const e of enemies) {
    if (e.type !== 'sukuna' || e.dead) continue;
    const ph = e.phase, n = 6 + ph*3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i=0;i<n;i++) {
      const a = now*(1.1 + 0.2*ph) + i*Math.PI*2/n, rx = 62 + 8*Math.sin(now*3 + i), x = e.x + Math.cos(a)*rx, y = e.y + 10 + Math.sin(a)*rx*0.5, f = 0.6 + 0.4*Math.sin(now*9 + i*2), h = 14 + 10*f + ph*3;
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#ff4d10'; ctx.fillRect(x - 5, y - h, 10, h);
      ctx.fillStyle = '#ff9a20'; ctx.fillRect(x - 3, y - h*0.8, 6, h*0.8); ctx.fillStyle = '#ffe070'; ctx.fillRect(x - 1, y - h*0.5, 2, h*0.5);
    }
    if (e.at > 0 && e.at < 0.6 && !X.sd) { const k = 1 - e.at/0.6, r = 14 + 36*k, hx = e.x + e.dir*40, hy = e.y - 4; ctx.globalAlpha = 0.6 + 0.3*k; ctx.drawImage(glowSprite('#ff7a20'), hx - r, hy - r, r*2, r*2); }
    ctx.restore();
    if (e.exhaust > 0) { ctx.fillStyle = '#ffd24a'; ctx.font = 'bold 14px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('▼ 취약 (피해 +25%)', e.x, e.y - TYPES.sukuna.r - 34); }
  }
}
const _dEW8 = drawExtrasWorld;
drawExtrasWorld = function(){ _dEW8(); drawSukunaFx(); };

/* ---------- 영역전개 「伏魔御廚子」 ----------
   - 2페이즈부터 사용 (첫 시전은 페이즈 진입 4초 뒤, 이후 약 40초 / 3페이즈 32초 간격)
   - 컷인 → 약 6초(3페이즈 8초) 동안 필중 참격이 쏟아짐: 모든 참격에 0.75초 예고선이 있어 계속 움직이면 피할 수 있음
   - 끝나면 스쿠나가 3초간 지침: 공격 불가 + 받는 피해 +25%
   - 영역 쟁탈: 시전 중 무량공처(고죠)나 「嵌合暗翳庭」(메구미)를 펼치면 영역이 깨지고 스쿠나가 4초 취약 + 큰 피해
*/
const _bossAttack8 = bossAttack;
bossAttack = function(e, dt, d){
  if (e.type === 'sukuna' && (X.sd || e.exhaust > 0)) return;
  _bossAttack8(e, dt, d);
};
const _hurt8 = hurt;
hurt = function(e, d, col, quiet){ if (e.exhaust > 0) d *= 1.25; _hurt8(e, d, col, quiet); };

function sdStart(b){
  const p3 = b.phase >= 3;
  X.sd = { t:0, dur:p3 ? 8 : 6, tick:0 };
  b.stun = 1.2; b.slowMul = 0.35; P.cast = 1.0; X.castSeen = true; sfx('domain'); SHAKE = Math.max(SHAKE, 10);
  say('領域展開 — 伏魔御廚子', '#ff4d6d', '필중의 참격이 쏟아진다 — 예고선을 보고 계속 움직여라!');
}
function sdEnd(b, clash){
  X.sd = null; b.slowMul = 1; b.exhaust = clash ? 4 : 3; b.domT = b.phase >= 3 ? 32 : 40;
  ringFx(b.x, b.y, 20, 320, '#ff4d6d', 0.6, 6);
  if (!clash) say('영역 소멸 — 스쿠나가 지쳤다!', '#ffd24a', '지금이 기회다: 공격 불가 + 받는 피해 +25%');
}
function sdClash(b){
  X.sd = null; haz = []; b.stun = 3; hurt(b, b.maxhp*0.04, '#bfe0ff'); SHAKE = 16; sfx('purple'); sdEnd(b, true);
  say('영역 쟁탈 — 승리!', '#bfe0ff', '스쿠나의 영역이 깨졌다!');
}
function sdUpdate(b, dt){
  const sd = X.sd; sd.t += dt;
  if ((P.dom > 0 || (X.sig && curChar === 'megumi')) && sd.t > 0.5) return sdClash(b);
  if (sd.t >= sd.dur) return sdEnd(b, false);
  if (sd.t < 0.9) return;                                   // 시전 직후 유예
  const p3 = b.phase >= 3, D = b.dmg*0.6;
  sd.tick -= dt;
  if (sd.tick <= 0) {
    sd.tick = p3 ? 0.6 : 0.8;
    for (let i=0;i<(p3 ? 4 : 3);i++) { const [x, y] = randAround(P.x, P.y, 300); hazLine(x, y, Math.random()*Math.PI, 1000, 40, 0.75, D, '#ff4d6d'); }
    if (p3 && Math.random() < 0.7) { const [x, y] = randAround(P.x, P.y, 240); hazCircle(x, y, 55, 0.7, D, '#ff9020'); }
  }
}
const _update8 = update;
update = function(dt){
  _update8(dt);
  if (state !== 'play' || !X) return;
  const b = enemies.find(e => e.type === 'sukuna' && !e.dead);
  if (!b) { X.sd = null; return; }
  if (b.exhaust > 0) b.exhaust -= dt;
  if (X.sd) sdUpdate(b, dt);
  else if (b.phase >= 2 && !(b.exhaust > 0) && !(P.dom > 0)) { if (b.domT === undefined) b.domT = 4; b.domT -= dt; if (b.domT <= 0) sdStart(b); }
};

/* ---------- 영역 연출: 컷인 + 붉은 결계 ---------- */
function drawSdField(){
  const sd = X.sd, W = cv.width, H = cv.height, now = performance.now()/1000, fade = Math.max(0, Math.min(1, sd.t*2.5, (sd.dur - sd.t)*2.5));
  ctx.save(); ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(50,0,12,0.38)'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W/2, H/2, Math.min(W, H)*0.3, W/2, H/2, Math.max(W, H)*0.75); g.addColorStop(0, 'rgba(120,0,20,0)'); g.addColorStop(1, 'rgba(140,0,30,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,77,109,' + (0.35 + 0.15*Math.sin(now*6)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.ellipse(W/2, H/2, Math.min(W, H)*0.46, Math.min(W, H)*0.4, now*0.1, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
function drawSdCutin(){
  const W = cv.width, H = cv.height, cx = W/2, cy = H/2, now = performance.now()/1000, c = 1 - P.cast, slide = Math.min(1, c*5), bandH = 250;
  ctx.fillStyle = 'rgba(20,0,6,0.9)'; ctx.fillRect(0, cy - bandH/2, W*slide, bandH);
  ctx.fillStyle = '#ff4d6d'; ctx.fillRect(0, cy - bandH/2 - 4, W*slide, 4); ctx.fillRect(0, cy + bandH/2, W*slide, 4);
  ctx.save(); ctx.beginPath(); ctx.rect(0, cy - bandH/2, W*slide, bandH); ctx.clip(); ctx.strokeStyle = '#ff4d6d'; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
  for (let i=0;i<26;i++) { const y = cy - bandH/2 + hash(i, 31)*bandH, x = ((now*900*(0.5 + hash(i, 32)) + hash(i, 33)*W) % (W + 400)) - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120 + hash(i, 34)*120, y); ctx.stroke(); }
  ctx.restore();
  const s = SPR.sukuna2, sc = 1.6, px = W*0.26 - (1 - slide)*220;
  if (!(typeof drawCutinPortrait === 'function' && drawCutinPortrait('sukuna', px, cy))) {   // 초상화 그림이 없으면 2페이즈 모습 그대로
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glowSprite('#ff4d10'), px - s.w*sc*0.9, cy - s.h*sc*0.8, s.w*sc*1.8, s.h*sc*1.6); ctx.restore();
  ctx.drawImage(s.n, px - s.w*sc/2, cy + 40 - s.h*sc/2, s.w*sc, s.h*sc);
  }
  const ta = Math.min(1, Math.max(0, (c - 0.15)*5));
  ctx.globalAlpha = ta; ctx.textAlign = 'center'; ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 22;
  ctx.font = 'bold 58px ' + UI_FONT; ctx.fillStyle = '#ffffff'; ctx.fillText('領域展開', W*0.64, cy - 14);
  ctx.font = 'bold 74px ' + UI_FONT; ctx.fillStyle = '#ff4d6d'; ctx.fillText('伏魔御廚子', W*0.64, cy + 70);
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  if (c < 0.12) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - c/0.12) + ')'; ctx.fillRect(0, 0, W, H); }
}
const _dtt8 = drawTimeTint;
drawTimeTint = function(){ _dtt8(); if (X && X.sd) drawSdField(); };
const _draw8 = draw;
draw = function(){
  _draw8();
  if (!X || state === 'home' || state === 'dex' || state === 'hub' || state === 'dev') return;
  if (X.sd && P.cast > 0) drawSdCutin();
};
const _start8 = start;
start = function(){ _start8(); X.sd = null; };
