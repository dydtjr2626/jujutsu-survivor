/* =========================================================
   boss-motion.js — 특급 주령(조고·마히토·스쿠나)의 공격 모션
   그림은 그대로 두고 자세를 코드로 바꾼다:
     예비 동작(공격 직전 0.45초) : 몸을 뒤로 젖히며 움츠리고, 기가 모이는 고리가 좁혀든다
     타격 동작(공격 직후 0.45초) : 플레이어 쪽으로 몸을 뻗으며 내리찍고, 참격/충격 이펙트가 터진다
   마허라의 검 휘두르기 모션도 같은 방식으로 drawMahoraga 에서 쓴다 (mahoraga.js)
   ========================================================= */
const MOTION = { wind:0.45, hit:0.45 };

// 공격이 나가는 순간을 잡아 타격 모션을 시작한다
const _bossAttackMo = bossAttack;
bossAttack = function(e, dt, d){
  const n = e.n;
  _bossAttackMo(e, dt, d);
  if (e.n !== n) { e.am = { t:0, a:Math.atan2(P.y - e.y, P.x - e.x) }; SHAKE = Math.max(SHAKE, e.type === 'sukuna' ? 7 : 5); }
};
// 모션 시간은 게임 시간으로 흐른다 (일시정지·슬로모션 반영)
const _updateMo = update;
update = function(dt){
  _updateMo(dt);
  if (state === 'play') for (const e of enemies) if (e.am) { e.am.t += dt; if (e.am.t > MOTION.hit) e.am = null; }
};

const easeSin = p => Math.sin(Math.min(1, Math.max(0, p))*Math.PI);

// 지금 이 보스의 예비/타격 진행도 {wind:0~1, hit:0~1}
function motionPhase(e){
  if (!TYPES[e.type].boss || e.dead) return { wind:0, hit:0 };
  if (e.am) return { wind:0, hit:e.am.t/MOTION.hit };
  if (e.at > 0 && e.at < MOTION.wind && !(e.wait > 0) && !(e.dash > 0)) return { wind:1 - e.at/MOTION.wind, hit:0 };
  return { wind:0, hit:0 };
}

// 스프라이트에 적용할 자세 (core.js 의 적 그리기에서 사용)
function attackPose(e, s){
  if (typeof sheetReady === 'function' && sheetReady(e.type)) return null;   // 시트 프레임이 자세를 대신한다
  const { wind, hit } = motionPhase(e);
  if (!wind && !hit) return null;
  const pf = P.x >= e.x ? 1 : -1, k = hit ? easeSin(hit) : 0, w = wind*wind;
  const big = e.type === 'sukuna' ? 1.3 : 1;
  let ox = 0, oy = 0, rot = 0, sx = 1, sy = 1;
  rot = -0.11*w*pf*big + 0.15*k*pf*big;                      // 뒤로 젖혔다가 앞으로 기운다
  ox = -5*w*pf + 16*k*pf*big;                                // 물러났다가 뻗는다
  sy = 1 - 0.09*w + 0.1*k; sx = 1 + 0.06*w - 0.06*k;         // 움츠렸다가 늘어난다
  if (e.type === 'jogo') { oy = -14*w + 12*k; rot *= 0.5; sy += 0.05*w; }   // 솟구쳤다가 내리꽂는다
  if (e.type === 'mahito') { rot += Math.sin(wind*9)*0.05*wind; ox += Math.sin(wind*12)*3*wind; }   // 일렁이며 흔들린다
  return { ox, oy, rot, sx, sy };
}

// 이펙트: 예비 동작의 기모음 고리 / 타격 순간의 참격·충격
function drawBossMotionFx(){
  if (!enemies || !P) return;
  for (const e of enemies) {
    if (e.dead) continue;
    const T = TYPES[e.type]; if (!T.boss) continue;
    const { wind, hit } = motionPhase(e); if (!wind && !hit) continue;
    ctx.save();
    if (wind) {
      ctx.globalAlpha = 0.18*wind; circle(e.x, e.y, T.r*(1.4 + 0.5*wind), T.col);
      ctx.globalAlpha = 0.9*wind; ctx.strokeStyle = T.col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, (T.r + 90)*(1 - wind) + T.r*0.9, 0, 7); ctx.stroke();
      for (let i=0;i<6;i++) { const a = i*1.047 + wind*2, r = (T.r + 80)*(1 - wind) + T.r*0.9; ctx.fillStyle = '#fff'; ctx.fillRect(e.x + Math.cos(a)*r - 2, e.y + Math.sin(a)*r - 2, 4, 4); }
    }
    if (hit) {
      const a = e.am ? e.am.a : 0, al = 1 - hit;
      if (e.type === 'sukuna') {                                       // 료멘 스쿠나: 해(解)·개(開) — 교차 참격
        ctx.globalAlpha = al; ctx.lineCap = 'round';
        for (const sg of [-1, 1]) {
          const b = a + sg*0.65, L = 150 + 90*hit;
          ctx.strokeStyle = T.col; ctx.lineWidth = 14*al + 3; ctx.beginPath(); ctx.moveTo(e.x - Math.cos(b)*L*0.4, e.y - Math.sin(b)*L*0.4); ctx.lineTo(e.x + Math.cos(b)*L, e.y + Math.sin(b)*L); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4*al + 1; ctx.stroke();
        }
      } else if (e.type === 'jogo') {                                  // 조고: 내리찍는 충격파 (바닥 타원)
        ctx.globalAlpha = al*0.9; ctx.strokeStyle = T.col; ctx.lineWidth = 8*al + 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + T.r*0.8, 30 + 130*hit, 10 + 40*hit, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3*al + 1; ctx.beginPath(); ctx.ellipse(e.x, e.y + T.r*0.8, 20 + 90*hit, 7 + 28*hit, 0, 0, 7); ctx.stroke();
      } else {                                                         // 마히토: 영혼을 베는 초승달 궤적
        ctx.globalAlpha = al; ctx.strokeStyle = T.col; ctx.lineWidth = 16*al + 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(e.x, e.y, T.r + 36 + 30*hit, a - 1.0, a + 1.0); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4*al + 1; ctx.stroke();
      }
    }
    ctx.restore();
  }
}
const _dEWMo = drawExtrasWorld;
drawExtrasWorld = function(){ _dEWMo(); drawBossMotionFx(); };


/* ---------- 팔 휘두르기 ----------
   공격 중에는 원래 그림의 팔을 지우고(armless), 어깨 관절에서 두 마디(윗팔·아랫팔)를 직접 그려 휘두른다.
   각도는 "아래로 늘어뜨린 상태가 0, 바깥으로 올라갈수록 +" (라디안). 조고는 그림에 팔이 없어서 목깃 옆에서 팔이 뻗어 나온다. */
function armlessOf(img, cell, off, rects){
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  for (const [x0, y0, x1, y1] of rects) g.clearRect(off + x0*cell, off + y0*cell, (x1 - x0 + 1)*cell, (y1 - y0 + 1)*cell);
  return c;
}
{
  const cut = (spr, cell, cols, rects) => { const off = (spr.n.width - cols*cell)/2; spr.na = armlessOf(spr.n, cell, off, rects); spr.fa = armlessOf(spr.f, cell, off, rects); };
  for (const k of ['mahito', 'mahito2']) cut(SPR[k], 5, 20, [[0,15,1,18],[18,12,19,18]]);
  for (const k of ['sukuna', 'sukuna2']) cut(SPR[k], 4, 22, [[4,24,5,28],[16,24,17,28]]);
}
const armlessImg = (s, img) => (img === s.f ? s.fa : s.na) || img;

const easeOutA = x => 1 - (1 - x)*(1 - x), clamp01 = x => Math.min(1, Math.max(0, x));
// 보스별 팔 각도: 반환 {u,f} (윗팔, 아랫팔). side = +1(오른쪽) / -1(왼쪽)
function armAngles(type, side, w, h){
  let u, f;
  if (type === 'jogo') {                                              // 두 팔을 번쩍 들었다가 내리꽂는다
    if (h > 0) { const k = easeOutA(clamp01(h*2.2)); u = 2.7 - 2.5*k; f = u + 0.2 - 0.3*k; }
    else { u = 0.35 + 2.35*easeOutA(w); f = u + 0.5*w; }
  } else if (type === 'mahito') {                                     // 오른팔을 뒤로 젖혔다가 가로로 베어낸다 (왼팔은 방어 자세)
    if (side > 0) {
      if (h > 0) { u = 2.3 - 3.2*easeOutA(clamp01(h*2)); f = u - 0.4; }
      else { u = 0.3 + 2.0*easeOutA(w); f = u + 0.6*w; }
    } else {
      if (h > 0) { u = 1.1 - 0.9*clamp01(h*2); f = u + 0.4; }
      else { u = 0.2 + 0.9*w; f = u + 0.5*w; }
    }
  } else {                                                            // 스쿠나: 두 팔을 활짝 벌렸다가 가슴 앞에서 X자로 교차해 벤다
    if (h > 0) { u = 2.2 - 2.9*easeOutA(clamp01(h*2.2)); f = u - 0.3; }
    else { u = 0.3 + 1.9*easeOutA(w); f = u + 0.5*w; }
  }
  if (h > 0.6) { const r = (h - 0.6)/0.4; u = u*(1 - r) + 0.15*r; f = f*(1 - r) + 0.15*r; }     // 끝나면 팔을 내린다
  return { u, f };
}
const ARM_STYLE = {
  mahito: { sh:[[-43,-2],[43,-2]], lu:24, lf:26, w:11, cu:'#d3dce2', cf:'#d3dce2', ch:'#e6edf1', ol:'#16161f' },
  sukuna: { sh:[[-25,24],[23,24]], lu:22, lf:22, w:9, cu:'#2a2d6a', cf:'#f4cfae', ch:'#f4cfae', ol:'#1a1020' },
  jogo:   { sh:[[-40,12],[40,12]], lu:32, lf:34, w:15, cu:'#f4efe4', cf:'#cfe0ea', ch:'#ff8a1c', ol:'#2a1810' },
};
function strokeLimb(x0, y0, x1, y1, wd, col, ol){
  ctx.lineCap = 'round';
  ctx.strokeStyle = ol; ctx.lineWidth = wd + 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}
function drawArm(st, side, ang, alpha){
  const [sx, sy] = st.sh[side > 0 ? 1 : 0], q = v => Math.round(v/2)*2;
  const x1 = q(sx + side*Math.sin(ang.u)*st.lu), y1 = q(sy + Math.cos(ang.u)*st.lu);
  const x2 = q(x1 + side*Math.sin(ang.f)*st.lf), y2 = q(y1 + Math.cos(ang.f)*st.lf);
  ctx.save(); ctx.globalAlpha = alpha;
  strokeLimb(sx, sy, x1, y1, st.w, st.cu, st.ol);
  strokeLimb(x1, y1, x2, y2, st.w - 2, st.cf, st.ol);
  ctx.fillStyle = st.ol; ctx.beginPath(); ctx.arc(x2, y2, st.w*0.62 + 2, 0, 7); ctx.fill();            // 주먹
  ctx.fillStyle = st.ch; ctx.beginPath(); ctx.arc(x2, y2, st.w*0.62, 0, 7); ctx.fill();
  ctx.restore();
}
// core.js 의 적 그리기(이미 몸에 맞춰 변형된 좌표계) 안에서 호출된다
function drawBossArms(e, s){
  const st = ARM_STYLE[e.type]; if (!st) return;
  const { wind, hit } = motionPhase(e); if (!wind && !hit) return;
  const fade = e.type === 'jogo' ? clamp01(Math.min((wind + hit)*5, (1 - hit)*4)) : 1;       // 조고의 팔은 나타났다 사라진다
  if (hit) for (let i = 3; i >= 1; i--) {                                                      // 휘두르는 팔의 잔상
    const hh = hit - i*0.07; if (hh <= 0) continue;
    for (const side of [-1, 1]) drawArm(st, side, armAngles(e.type, side, 0, hh), 0.2*fade/i);
  }
  for (const side of [-1, 1]) drawArm(st, side, armAngles(e.type, side, wind, hit), fade);
}
