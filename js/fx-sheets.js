/* =========================================================
   fx-sheets.js — 3차 그림 묶음
   · 술식 효과 6프레임 시트 (茈 폭발, 흑섬, 못 폭발, 칠할삼분, 주언, 스쿠나 X 참격)
   · 투사체·보석 시트 fx_proj: 0 赫 탄, 1 蒼 구체, 2 못, 3 저주탄, 4 작은 보석, 5 큰 보석 (투사체는 오른쪽을 봄)
   · 보스 2페이즈 시트 (jogo2, mahito2, sukuna2) → boss-sheets.js 의 bossSheetFrame 에서 사용
   · 장비 아이콘 ui_gear.png, 타이틀 엠블럼 ui_title.png
   그림이 없거나 아직 안 불러와졌으면 기존 코드 그림을 그대로 쓴다.
   ========================================================= */
for (const k of ['fx_proj', 'fx_purple', 'fx_kok', 'fx_nail', 'fx_ratio', 'fx_speech', 'fx_cleave', 'jogo2', 'mahito2', 'sukuna2']) loadSheet(k);

// 시트의 i번 프레임을 (x, y) 가운데에 가로 w 크기로, rot 만큼 돌려서 그린다. 그림이 없으면 false
function fxDraw(name, i, x, y, w, rot, al){
  const S = SHEETS[name]; if (!S || !S.ok) return false;
  const f = S.fr[i], sc = w/f.w;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (al != null) ctx.globalAlpha *= al;
  ctx.drawImage(f.n, -w/2, -f.h*sc/2, w, f.h*sc); ctx.restore(); return true;
}

// 한 번 재생되고 사라지는 효과 애니메이션
const FXA = [];
function fxPlay(name, x, y, w, dur, rot, f0){ if (SHEETS[name] && SHEETS[name].ok && FXA.length < 60) FXA.push({ name, x, y, w, dur, rot:rot || 0, f0:f0 || 0, t:0 }); return !!(SHEETS[name] && SHEETS[name].ok); }

// 원형 효과(ringFx)를 색으로 구분해 그림 효과로 바꾼다. 바꾸지 않는 색은 원래대로 원을 그린다
const FX_RING = {
  '#ff3a3a': { name:'fx_kok', k:2.3, dur:0.4 },        // 흑섬 충격파
  '#111':    { name:'fx_kok', k:2.6, dur:0.45 },       // 흑섬 (검은 번개)
  '#ffb040': { name:'fx_nail', k:2.4, dur:0.4 },       // 못 폭발 · 공명
  '#caa8ff': { name:'fx_speech', k:2.1, dur:0.6 },     // 주언 음파
  '#c070ff': { name:'fx_purple', k:2.6, dur:0.55, f0:2 },   // 茈 폭발 (0·1번 칸은 赫·蒼이 모이는 장면이라 건너뜀)
};
const _ringFxArt = ringFx;
ringFx = function(x, y, r0, r1, col, max, w){
  const m = FX_RING[col];
  if (m && fxPlay(m.name, x, y, r1*m.k, Math.max(m.dur, max || 0), 0, m.f0)) return;
  _ringFxArt(x, y, r0, r1, col, max, w);
};

const _updateFx = update;
update = function(dt){
  _updateFx(dt);
  if (state !== 'play') return;
  for (const a of FXA) a.t += dt;
  for (let i = FXA.length - 1; i >= 0; i--) if (FXA[i].t >= FXA[i].dur) FXA.splice(i, 1);
  // 스쿠나 영역의 참격 예고선이 터지는 순간 X 참격
  for (const h of haz) if (h.k === 'l' && h.col === '#ff4d6d' && h.boom > 0 && !h._fx) { h._fx = 1; fxPlay('fx_cleave', h.x, h.y, 300, 0.45, h.a - Math.PI/4); }
};

const _drawExtrasFx = drawExtrasWorld;
drawExtrasWorld = function(){
  if (!X) return _drawExtrasFx();
  const artSlash = SHEETS.fx_ratio && SHEETS.fx_ratio.ok, artNail = SHEETS.fx_proj && SHEETS.fx_proj.ok;
  const allSl = X.slashes, allNl = X.nails;
  if (artSlash) X.slashes = allSl.filter(s => s.col);   // 색 없는 참격 = 칠할삼분 (나나미)
  if (artNail) X.nails = [];
  try { _drawExtrasFx(); } finally { X.slashes = allSl; X.nails = allNl; }
  if (artSlash) for (const sl of allSl) if (!sl.col) {
    const k = 1 - sl.t/sl.max, c = Math.cos(sl.a), s = Math.sin(sl.a);
    fxDraw('fx_ratio', Math.min(5, Math.floor(k*6)), sl.x + c*sl.len/2, sl.y + s*sl.len/2, sl.len*1.05, sl.a);
  }
  if (artNail) for (const nl of allNl) fxDraw('fx_proj', 2, nl.x, nl.y, 44, Math.atan2(nl.vy, nl.vx));
  for (const a of FXA) {
    const p = a.t/a.dur, n = 6 - a.f0;
    fxDraw(a.name, a.f0 + Math.min(n - 1, Math.floor(p*n)), a.x, a.y, a.w, a.rot);
  }
};

// 적 탄환: 저주 인형의 보라 탄은 저주탄, 조고의 불덩이는 赫 탄 그림(붉은 불꽃)으로
const EBUL_ART = { '#d070ff':3, '#ff3010':0, '#ff7a1c':0 };

/* ---------- 장비 아이콘 (일반·고급·희귀는 은테, 전설은 금테) ---------- */
const UI_GEAR = { ok:false, img:null };
if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { UI_GEAR.ok = true; }; im.src = 'assets/ui_gear.png'; UI_GEAR.img = im; }
function drawGearIcon(g, x, y, s){
  if (!UI_GEAR.ok || !g) return false;
  const i = ({ weapon:0, armor:1, charm:2 }[g.slot] || 0) + (g.grade >= 3 ? 3 : 0);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(UI_GEAR.img, i*96, 0, 96, 96, x, y, s, s); ctx.restore(); return true;
}

/* ---------- 타이틀 엠블럼 (글자는 게임에서 가운데 띠 위에 쓴다) ---------- */
const UI_TITLE = { ok:false, img:null };
if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { UI_TITLE.ok = true; }; im.src = 'assets/ui_title.png'; UI_TITLE.img = im; }
function drawTitleEmblem(cx, top, w){
  if (!UI_TITLE.ok) return false;
  const im = UI_TITLE.img, h = w*im.height/im.width;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, cx - w/2, top, w, h); ctx.restore();
  ctx.textAlign = 'center'; ctx.font = 'bold ' + Math.round(h*0.25) + 'px ' + TITLE_FONT;
  ctx.fillStyle = '#000'; ctx.fillText('주술 서바이벌', cx + 2, top + h*0.72 + 2, w*0.8);
  ctx.fillStyle = '#ffe9a8'; ctx.fillText('주술 서바이벌', cx, top + h*0.72, w*0.8);
  return true;
}

/* =========================================================
   4차 그림 묶음: 영역 배경 · 컷인 초상화 · 손에 드는 무기 · 부적
   ========================================================= */
// 영역 배경: 영역이 펼쳐진 동안 바닥 대신 화면 전체에 깐다 (적·플레이어는 그 위에 그려져 잘 보인다)
const DOM_BG = {};
if (typeof Image !== 'undefined') for (const k of ['gojo', 'sukuna', 'itadori', 'inumaki', 'nobara', 'megumi', 'nanami']) {
  const im = new Image(); DOM_BG[k] = { ok:false, img:im }; im.onload = () => { DOM_BG[k].ok = true; }; im.src = 'assets/dom_' + k + '.jpg';
}
const DOM_ALPHA = { all:0.55 };   // 영역 배경의 투명도 조절: all 은 기본값, 영역별로 따로 쓰려면 { gojo:0.5 } 처럼 추가
const DOM_DIM = { itadori:0.5 };   // 이타도리 배경은 가운데가 새하얘서 절반쯤 어둡게
const domArt = id => !!(DOM_BG[id] && DOM_BG[id].ok);
function activeDomain(){
  if (!X || !P || state === 'home') return null;
  const cl = v => Math.max(0, Math.min(1, v));
  if (P.dom > 0) return { id:'gojo', fade:cl(Math.min((P.domMax - P.dom)*3, P.dom*4)) };
  if (X.sd) return { id:'sukuna', fade:cl(Math.min(X.sd.t*2.5, (X.sd.dur - X.sd.t)*2.5)) };
  if (X.sig) return { id:X.sig.id, fade:cl(Math.min(X.sig.t*3, (X.sig.dur - X.sig.t)*3)) };
  return null;
}
const _drawGroundDom = drawGround;
drawGround = function(theme){
  _drawGroundDom(theme);
  const d = activeDomain(); if (!d || !domArt(d.id) || d.fade <= 0) return;
  const im = DOM_BG[d.id].img, W = cv.width, H = cv.height, s = Math.max(W/im.width, H/im.height);
  ctx.save(); ctx.globalAlpha = d.fade*(DOM_ALPHA[d.id] != null ? DOM_ALPHA[d.id] : DOM_ALPHA.all); ctx.imageSmoothingEnabled = true;   // 배경 그림 진하기 (1 = 완전히 덮음, 낮을수록 아래 바닥과 적이 비친다)
  ctx.drawImage(im, (W - im.width*s)/2, (H - im.height*s)/2, im.width*s, im.height*s);
  if (DOM_DIM[d.id]) { ctx.fillStyle = '#000'; ctx.globalAlpha = d.fade*DOM_DIM[d.id]*(DOM_ALPHA[d.id] != null ? DOM_ALPHA[d.id] : DOM_ALPHA.all); ctx.fillRect(0, 0, W, H); }   // 너무 밝은 배경은 어둡게 덮어 캐릭터가 잘 보이게
  ctx.restore();
};
// 배경 그림이 있으면 화면 위에 덮던 예전 영역 색칠은 하지 않는다
const _drawSigFieldDom = drawSigField;
drawSigField = function(){ if (!(X && X.sig && domArt(X.sig.id))) _drawSigFieldDom(); };
const _drawSdFieldDom = drawSdField;
drawSdField = function(){ if (!domArt('sukuna')) _drawSdFieldDom(); };

// 컷인 초상화: 0 고죠, 1 이타도리, 2 메구미, 3 노바라, 4 나나미, 5 이누마키 (띠 아래쪽에 맞추고 머리는 띠 위로 살짝 나온다)
loadSheet('cutin');
const CUTIN_IX = { gojo:0, itadori:1, megumi:2, nobara:3, nanami:4, inumaki:5 };
const CUTIN_SUKUNA = { ok:false, img:null };   // 스쿠나 보스 컷인 초상화 (assets/cutin_sukuna.png 가 있을 때만)
if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { CUTIN_SUKUNA.ok = true; }; im.src = 'assets/cutin_sukuna.png'; CUTIN_SUKUNA.img = im; }
function drawCutinPortrait(id, px, cy){
  if (id === 'sukuna') {
    if (!CUTIN_SUKUNA.ok) return false;
    const im = CUTIN_SUKUNA.img, h = 300, w = im.width*h/im.height;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, px - w/2, cy + 125 - h, w, h); ctx.restore(); return true;
  }
  const S = SHEETS.cutin; if (!S || !S.ok || CUTIN_IX[id] === undefined) return false;
  const f = S.fr[CUTIN_IX[id]], h = 300, w = f.w*h/f.h;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(f.n, px - w/2, cy + 125 - h, w, h); ctx.restore(); return true;
}

// 손에 드는 무기: 0 흑철도, 1 천역모, 2 영체 단검, 3 목검, 4 창, 5 전설 흑철도 (손잡이가 아래)
// 부적: 0 주물 부적, 1 손가락 조각, 2 육안의 파편, 3 결계 부적, 4 주온 구슬, 5 예비(방울)
loadSheet('gear_weapon'); loadSheet('gear_charm');
const WEAPON_H = [42, 34, 32, 40, 54, 42];
function weaponIx(nm, grade){
  if (/천역모/.test(nm)) return 1; if (/단검/.test(nm)) return 2; if (/목검/.test(nm)) return 3; if (/창/.test(nm)) return 4;
  return grade >= 3 ? 5 : 0;
}
function drawWeaponArt(it, atk){
  const S = SHEETS.gear_weapon; if (!S || !S.ok) return false;
  const i = weaponIx(it.name || '', it.grade), f = S.fr[i], h = WEAPON_H[i], w = f.w*h/f.h;
  const hx = atk ? 21 : 12, hy = atk ? 5 : 23, ang = atk ? Math.PI/2 - 0.15 : 0.55;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  if (it.grade >= 2) { const gr = GRADES[it.grade]; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.15*Math.sin(performance.now()/160); ctx.drawImage(glowSprite(gr.col), -14, -h - 10, 28, h + 20); ctx.restore(); }
  ctx.drawImage(f.n, -w/2, -h*0.84, w, h);   // 손잡이 아래쪽(16% 지점)을 손에 쥔다
  ctx.restore(); return true;
}
function drawCharmArt(it){
  const S = SHEETS.gear_charm; if (!S || !S.ok) return false;
  const nm = it.name || '', i = /주물/.test(nm) ? 0 : /손가락/.test(nm) ? 1 : /육안/.test(nm) ? 2 : /결계/.test(nm) ? 3 : /주온/.test(nm) ? 4 : 5;
  const f = S.fr[i], h = 24, w = f.w*h/f.h;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(f.n, -w/2, -h/2, w, h); ctx.restore(); return true;
}
