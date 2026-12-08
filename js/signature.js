/* =========================================================
   signature.js — 캐릭터별 고유 대기술 (고죠의 영역전개처럼 화면을 장악)
   메구미 「嵌合暗翳庭」 / 이타도리 「宿儺 · 解·捌」 / 노바라 「共鳴 · 藁人形」
   나나미 「十劃呪法 · 超過勤務」 / 이누마키 「呪言 · 平伏せ」
   ========================================================= */
const SIGDATA = {
  itadori: { name:'「宿儺 · 解·捌」',     t1:'宿儺',     t2:'解 · 捌',     col:'#ff4d6d', bub:'스쿠나, 빌리겠다!',    desc:'참격이 화면 전체를 가른다',
             tip:'화면 곳곳의 적을 연속 참격으로 베어 넘긴다' },
  megumi:  { name:'영역전개 「嵌合暗翳庭」', t1:'領域展開', t2:'嵌合暗翳庭', col:'#8a8ad0', bub:'영역전개 — 감합암예정', desc:'그림자가 바닥을 삼킨다',
             tip:'그림자 영역: 적을 느리게 하고 식신이 쏟아진다' },
  nobara:  { name:'「共鳴 · 藁人形」',     t1:'共鳴',     t2:'藁人形',     col:'#ffb040', bub:'공명!',               desc:'표식을 새긴 적이 차례로 터진다',
             tip:'화면의 적에게 표식을 남기고 연쇄 폭발시킨다' },
  nanami:  { name:'「十劃呪法 · 超過勤務」', t1:'十劃呪法', t2:'超過勤務',   col:'#ffe28a', bub:'초과근무 개시.',       desc:'약점을 꿰뚫는 치명 참격',
             tip:'이동속도·피해 증가, 약점 일제 치명타' },
  inumaki: { name:'「呪言 · 平伏せ」',     t1:'呪言',     t2:'平伏せ',     col:'#caa8ff', bub:'엎드려라.',           desc:'모든 적이 바닥에 짓눌린다',
             tip:'화면 전체 적을 정지시키고 지속 피해' },
};
['itadori', 'megumi', 'nobara', 'nanami', 'inumaki'].forEach(id => CHARS[id].techs.push('sig'));
UPGRADES.sig = {
  get name(){ return SIGDATA[curChar] ? SIGDATA[curChar].name : '고유 대기술'; },
  max:5, tag:null,
  desc: l => l === 0 ? (SIGDATA[curChar] ? SIGDATA[curChar].tip : '고유 대기술') + ' (자동 발동)' : '지속시간 · 피해 증가, 쿨타임 감소',
};

/* ---------- 발동 / 지속 효과 ---------- */
const near650 = e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 650;
function sigStart(){
  const id = curChar, L = lv.sig, d = SIGDATA[id];
  X.sig = { id, L, t:0, dur:4 + 0.4*L, tick:0, tick2:0 };
  P.cast = 1.0; X.castSeen = true;            // 슬로모션 + 줌 + 화면 흔들림 (영역전개 통계에는 집계하지 않음)
  sfx('domain'); P.inv = Math.max(P.inv, 1.6);
  say(d.name, d.col, d.desc); bub(d.bub, 2.2);
  P.sigT = (55 - 3*L) * cdMul();
  if (id === 'nanami') S.spd *= 1.3;
  if (id === 'nobara') for (const e of enemies.filter(near650).slice(0, 70)) { e.mark = true; ringFx(e.x, e.y, 4, 26, '#ffb040', 0.6, 3); }
  if (id === 'inumaki') {
    const dur = X.sig.dur*0.8;
    for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 800) { e.stun = Math.max(e.stun || 0, TYPES[e.type].boss ? dur*0.4 : dur); hurt(e, 100 + 40*L, '#caa8ff'); }
    SHAKE = 14;
  }
}
function sigEnd(){
  const s = X.sig;
  if (s.id === 'nanami') S.spd /= 1.3;
  for (const e of enemies) { e.slowMul = 1; e.mark = false; }
  X.sig = null; ringFx(P.x, P.y, 20, 360, SIGDATA[s.id].col, 0.5, 5);
}
function slashAt(x, y, a, len, w, dmg, col){
  const c = Math.cos(a), s = Math.sin(a);
  for (const e of enemies) {
    if (e.dead) continue;
    const rx = e.x - x, ry = e.y - y, al = rx*c + ry*s, pp = -rx*s + ry*c;
    if (Math.abs(al) < len/2 && Math.abs(pp) < w/2 + TYPES[e.type].r) hurt(e, dmg, col, true);
  }
  X.slashes.push({ x:x - c*len/2, y:y - s*len/2, a, len, w, t:0.25, max:0.25, col });
}
function sigUpdate(dt){
  const s = X.sig, L = s.L, id = s.id;
  s.t += dt;
  if (s.t >= s.dur) { sigEnd(); return; }
  if (id === 'megumi') {
    for (const e of enemies) e.slowMul = (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 650) ? 0.3 : 1;
    s.tick -= dt;
    if (s.tick <= 0) { s.tick = 0.25; const dps = 40 + 20*L; for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 650) hurt(e, dps*0.25*(TYPES[e.type].boss ? 0.5 : 1), '#8a8ad0', true); }
    s.tick2 -= dt;
    if (s.tick2 <= 0) { s.tick2 = 0.3; for (let i=0;i<2;i++) { const a = Math.random()*6.28; projs.push({ x:P.x + Math.cos(a)*40, y:P.y + Math.sin(a)*40, vx:Math.cos(a)*300, vy:Math.sin(a)*300, life:2, pierce:2, dmg:18 + 8*L, hit:new Set(), home:true, col:'#6a6aa8', rad:8 }); } }
  } else if (id === 'itadori') {
    s.tick -= dt;
    if (s.tick <= 0) {
      s.tick = 0.22;
      const pool = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 560);
      for (let i=0;i<3 && pool.length;i++) {
        const tg = pool.splice(Math.floor(Math.random()*pool.length), 1)[0], a = Math.random()*Math.PI;
        slashAt(tg.x, tg.y, a, 260, 36, 60 + 25*L, '#ff4d6d');                       // 捌 (식 베기)
        for (const e of enemies) if (!e.dead && Math.hypot(e.x - tg.x, e.y - tg.y) < 56 + TYPES[e.type].r) hurt(e, (60 + 25*L)*0.6, '#ffffff', true);   // 解
        ringFx(tg.x, tg.y, 4, 46, '#ffffff', 0.18, 2);
      }
      sfx('slash'); SHAKE = Math.max(SHAKE, 4);
    }
  } else if (id === 'nobara') {
    for (const e of enemies) if (!e.dead && !e.mark && near650(e)) e.mark = true;
    s.tick -= dt;
    if (s.tick <= 0) {
      s.tick = 0.35;
      const mk = enemies.filter(e => !e.dead && e.mark).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 6);
      let prev = { x:P.x, y:P.y };
      for (const tg of mk) {
        X.links.push({ x1:prev.x, y1:prev.y, x2:tg.x, y2:tg.y, t:0.25 }); prev = { x:tg.x, y:tg.y }; tg.mark = false;
        for (const e of enemies) if (!e.dead && Math.hypot(e.x - tg.x, e.y - tg.y) < 70 + TYPES[e.type].r) hurt(e, 70 + 30*L, '#ffb040', true);
        ringFx(tg.x, tg.y, 6, 70, '#ffb040', 0.3, 3);
      }
      if (mk.length) { sfx('boom'); SHAKE = Math.max(SHAKE, 5); }
    }
  } else if (id === 'nanami') {
    s.tick -= dt;
    if (s.tick <= 0) {
      s.tick = 0.5;
      const mk = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 520).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 4);
      for (const tg of mk) {
        X.marks.push({ x:tg.x, y:tg.y, t:0.4 });
        const a = Math.atan2(tg.y - P.y, tg.x - P.x);
        slashAt((P.x + tg.x)/2, (P.y + tg.y)/2, a, Math.hypot(tg.x - P.x, tg.y - P.y) + 80, 40, (45 + 20*L)*1.8, '#ffd24a');
      }
      if (mk.length) sfx('slash');
    }
  } else if (id === 'inumaki') {
    s.tick -= dt;
    if (s.tick <= 0) { s.tick = 0.5; for (const e of enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 800) hurt(e, (30 + 12*L)*(TYPES[e.type].boss ? 0.5 : 1), '#caa8ff', true); sfx('speech'); }
    s.tick2 -= dt;
    if (s.tick2 <= 0) { s.tick2 = 0.4; ringFx(P.x, P.y, 20, 650, '#caa8ff', 0.8, 5); }
  }
}

/* ---------- 화면 장악 연출 ---------- */
function drawSigField(){
  const s = X.sig, W = cv.width, H = cv.height, now = performance.now()/1000, d = SIGDATA[s.id];
  const fade = Math.max(0, Math.min(1, s.t*3, (s.dur - s.t)*3));
  ctx.save(); ctx.globalAlpha = fade;
  if (s.id === 'megumi') {
    ctx.fillStyle = 'rgba(0,0,12,0.55)'; ctx.fillRect(0, 0, W, H);
    for (let i=0;i<6;i++) { // 일렁이는 그림자 파도
      ctx.fillStyle = 'rgba(0,0,0,' + (0.35 + 0.05*i) + ')'; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x=0;x<=W;x+=20) ctx.lineTo(x, H*(0.5 + 0.08*i) + Math.sin(x*0.012 + now*2 + i)*18);
      ctx.lineTo(W, H); ctx.fill();
    }
    ctx.fillStyle = '#9a9aff'; for (let i=0;i<24;i++) { const hh = hash(i, 71); ctx.globalAlpha = fade*(0.2 + 0.3*Math.sin(now*3 + i)); ctx.fillRect(hh*W, H*0.55 + hash(i, 72)*H*0.4, 3, 3); }
  } else if (s.id === 'itadori') {
    ctx.fillStyle = 'rgba(70,0,12,0.42)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    for (let i=0;i<7;i++) { const k = Math.floor(now*14 + i*3.7), x0 = hash(k, i + 80)*W, y0 = hash(k, i + 81)*H, a = hash(k, i + 82)*Math.PI; ctx.globalAlpha = fade*hash(k, i + 83); ctx.beginPath(); ctx.moveTo(x0 - Math.cos(a)*220, y0 - Math.sin(a)*220); ctx.lineTo(x0 + Math.cos(a)*220, y0 + Math.sin(a)*220); ctx.stroke(); }
  } else if (s.id === 'nobara') {
    ctx.fillStyle = 'rgba(70,28,0,0.4)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb040'; for (let i=0;i<30;i++) { const hh = hash(i, 90); ctx.globalAlpha = fade*0.7; ctx.fillRect((hh*W + now*30*(1 + hash(i, 91))) % W, ((hash(i, 92)*H - now*50*(0.4 + hash(i, 93))) % H + H) % H, 3, 3); }
  } else if (s.id === 'nanami') {
    ctx.fillStyle = 'rgba(30,28,10,0.42)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,226,138,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W/2, H/2, 150, 0, 7); ctx.stroke();
    for (let i=0;i<12;i++) { const a = i*Math.PI/6; ctx.beginPath(); ctx.moveTo(W/2 + Math.cos(a)*140, H/2 + Math.sin(a)*140); ctx.lineTo(W/2 + Math.cos(a)*158, H/2 + Math.sin(a)*158); ctx.stroke(); }
    const a = now*3; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W/2, H/2); ctx.lineTo(W/2 + Math.cos(a)*120, H/2 + Math.sin(a)*120); ctx.stroke();
    ctx.globalAlpha = fade*0.35; ctx.fillStyle = '#ffe28a'; ctx.font = 'bold 40px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('7 : 3', W/2, H/2 + 230);
  } else if (s.id === 'inumaki') {
    ctx.fillStyle = 'rgba(30,10,60,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.font = 'bold 54px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#caa8ff';
    ['止', '潰', '伏', '爆', '動'].forEach((g, i) => { ctx.globalAlpha = fade*(0.12 + 0.12*Math.sin(now*2 + i)); ctx.fillText(g, W*(0.12 + i*0.19), H*(0.25 + 0.5*hash(i, 95))); });
  }
  ctx.restore();
}
function drawSigCutin(){
  const id = X.sig.id, d = SIGDATA[id], W = cv.width, H = cv.height, cx = W/2, cy = H/2, now = performance.now()/1000;
  const c = 1 - P.cast, slide = Math.min(1, c*5), bandH = 250;
  ctx.fillStyle = 'rgba(0,0,10,0.88)'; ctx.fillRect(0, cy - bandH/2, W*slide, bandH);
  ctx.fillStyle = d.col; ctx.fillRect(0, cy - bandH/2 - 4, W*slide, 4); ctx.fillRect(0, cy + bandH/2, W*slide, 4);
  ctx.save(); ctx.beginPath(); ctx.rect(0, cy - bandH/2, W*slide, bandH); ctx.clip();
  ctx.strokeStyle = d.col; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
  for (let i=0;i<26;i++) { const y = cy - bandH/2 + hash(i, 21)*bandH, x = ((now*900*(0.5 + hash(i, 22)) + hash(i, 23)*W) % (W + 400)) - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120 + hash(i, 24)*120, y); ctx.stroke(); }
  ctx.restore();
  const sp = CHAR_SETS[id].a[0], px = W*0.27 - (1 - slide)*220;
  if (!(typeof drawCutinPortrait === 'function' && drawCutinPortrait(id, px, cy))) { ctx.save(); ctx.translate(px, cy + 14); ctx.scale(5, 5); ctx.drawImage(sp.n, -sp.w/2, -sp.h/2); ctx.restore(); }
  const ta = Math.min(1, Math.max(0, (c - 0.15)*5));
  ctx.globalAlpha = ta; ctx.textAlign = 'center'; ctx.shadowColor = d.col; ctx.shadowBlur = 22;
  ctx.font = 'bold 58px ' + UI_FONT; ctx.fillStyle = '#ffffff'; ctx.fillText(d.t1, W*0.64, cy - 14);
  ctx.font = 'bold ' + (d.t2.length > 4 ? 66 : 80) + 'px ' + UI_FONT; ctx.fillStyle = d.col; ctx.fillText(d.t2, W*0.64, cy + 70);
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  if (c < 0.12) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - c/0.12) + ')'; ctx.fillRect(0, 0, W, H); }
}
function drawSigWorld(){
  if (!X) return;
  for (const l of X.links) { ctx.globalAlpha = Math.max(0, l.t/0.25); ctx.strokeStyle = '#ffd890'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); const n = 5; for (let i=1;i<n;i++) ctx.lineTo(l.x1 + (l.x2 - l.x1)*i/n + (Math.random() - 0.5)*16, l.y1 + (l.y2 - l.y1)*i/n + (Math.random() - 0.5)*16); ctx.lineTo(l.x2, l.y2); ctx.stroke(); }
  for (const m of X.marks) { ctx.globalAlpha = Math.max(0, m.t/0.4); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, 16 + (0.4 - m.t)*40, 0, 7); ctx.moveTo(m.x - 24, m.y); ctx.lineTo(m.x + 24, m.y); ctx.moveTo(m.x, m.y - 24); ctx.lineTo(m.x, m.y + 24); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (const e of enemies) if (e.mark && !e.dead) { const r = TYPES[e.type].r; ctx.fillStyle = '#ffb040'; ctx.fillRect(e.x - 3, e.y - r - 16, 6, 12); ctx.fillStyle = '#fff'; ctx.fillRect(e.x - 5, e.y - r - 18, 10, 3); }
}

/* ---------- 래핑 ---------- */
const _dtt6 = drawTimeTint;
drawTimeTint = function(){ _dtt6(); if (X && X.sig) drawSigField(); };
const _dEW6 = drawExtrasWorld;
drawExtrasWorld = function(){ _dEW6(); drawSigWorld(); };
const _start6 = start;
start = function(){ _start6(); X.sig = null; X.links = []; X.marks = []; P.sigT = 0; };
const _pick6 = pick;
pick = function(k){ _pick6(k); if (k === 'sig' && lv.sig === 1) P.sigT = 8; };
const _update6 = update;
update = function(dt){
  _update6(dt);
  if (state !== 'play' || !X) return;
  if (X.sig) sigUpdate(dt);
  else if (lv.sig) { P.sigT -= dt; if (P.sigT <= 0) sigStart(); }
  for (const l of X.links) l.t -= dt; X.links = X.links.filter(l => l.t > 0);
  for (const m of X.marks) m.t -= dt; X.marks = X.marks.filter(m => m.t > 0);
};
const _hurt6 = hurt;
hurt = function(e, d, col, quiet){
  if (X && X.sig && X.sig.id === 'nanami') d *= 1.4;      // 초과근무: 모든 피해 증가
  _hurt6(e, d, col, quiet);
};
const _draw6 = draw;
draw = function(){
  _draw6();
  if (!X || state === 'home' || state === 'dex' || state === 'hub') return;
  if (X.sig && P.cast > 0) drawSigCutin();
  if (lv.sig && (state === 'play' || state === 'pause')) {
    const H = cv.height; ctx.textAlign = 'left'; ctx.font = '12px ' + UI_FONT; ctx.fillStyle = X.sig ? SIGDATA[curChar].col : '#cfe';
    ctx.fillText(X.sig ? SIGDATA[curChar].name + ' 발동 중!' : SIGDATA[curChar].name + '  ' + Math.max(0, Math.ceil(P.sigT)) + 's', 14, H - 74);
  }
};
