/* =========================================================
   boss-sheets.js — 스프라이트 시트(assets/*.png, 6프레임)로 조고·마히토·스쿠나·(플레이어) 고죠를 그린다
   프레임: 0 기본 / 1 기본2(손 든 자세) / 2 예비동작 / 3 타격 시작 / 4 타격 최대 / 5 되돌리기
   시트가 아직 안 불러와졌거나 없으면 기존 코드 그림을 그대로 쓴다.
   ========================================================= */
const SHEETS = {};
function loadSheet(name){
  const S = SHEETS[name] = { ok:false, fr:[] };
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    const w = img.width/6, h = img.height;
    { const t = document.createElement('canvas'); t.width = t.height = 1; const tg = t.getContext('2d'); tg.drawImage(img, -2, -2);
      let raw = false; try { raw = tg.getImageData(0, 0, 1, 1).data[3] > 0; } catch (err) {}   // file:// 로 열면 검사 불가 → 가공된 걸로 본다
      if (raw) return; }   // 배경이 남은 원본 시트(아직 tools/sheet_build.py 로 가공 전)는 쓰지 않는다
    for (let i = 0; i < 6; i++) {
      const n = document.createElement('canvas'); n.width = w; n.height = h;
      n.getContext('2d').drawImage(img, i*w, 0, w, h, 0, 0, w, h);
      const f = document.createElement('canvas'); f.width = w; f.height = h;
      const g = f.getContext('2d'); g.drawImage(n, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      S.fr.push({ n, f, w, h });
    }
    S.ok = true;
    if (name.startsWith('pet_')) applyPetSheet(name.slice(4));
    else if (PLAYER_SHEETS[name]) applyPlayerSheet(name);
    else for (const k of [name, name + '2']) if (SPR[k]) { SPR[k].n = S.fr[0].n; SPR[k].f = S.fr[0].f; SPR[k].w = w; SPR[k].h = h; delete SPR[k].na; delete SPR[k].fa; }
  };
  img.src = 'assets/' + name + '.png';
}
const sheetReady = type => !!(SHEETS[type] && SHEETS[type].ok);
// 메구미의 옥견 투사체인지 (펫 시로의 추적탄도 home 표시를 쓰므로 색으로 구분)
const isShikiDog = p => p.home && p.col === '#6a6aa8';

// 보스의 지금 상태에 맞는 프레임 (core.js 의 적 그리기에서 사용). 없으면 null
// 일반 주령 시트 프레임 (0부터): walk 이동 순환, atk 플레이어 곁 공격, fl 맞았을 때(없으면 하얗게 번쩍)
const ENEMY_SHEETS = {
  grunt: { walk:[1, 2], atk:[3, 4], fl:5 },
  brute: { walk:[1, 2], atk:[3, 4], fl:5 },          // 4 주먹 들기 → 5 내리찍기, 6 비틀
  fly:   { walk:[0, 1, 2, 1], wt:70, atk:[4, 5] },   // 날갯짓 순환, 곁에선 달려들기
  doll:  { walk:[0, 1, 2, 1], wt:200, charge:3, shot:4, fl:5 },
};
function bossSheetFrame(e){
  const S = (e.phase >= 2 && sheetReady(e.type + '2')) ? SHEETS[e.type + '2'] : SHEETS[e.type]; if (!S || !S.ok || e.dead) return null;   // 2페이즈 시트가 있으면 그걸로
  if (!TYPES[e.type].boss) {   // 일반 주령: 종류별 프레임 배정 (ENEMY_SHEETS)
    const M = ENEMY_SHEETS[e.type] || ENEMY_SHEETS.grunt, now = performance.now() + e.x*13 + e.y*7;
    if (e.fl > 0 && M.fl !== undefined) return S.flinch || (S.flinch = { n:S.fr[M.fl].n, f:S.fr[M.fl].n, w:S.fr[M.fl].w, h:S.fr[M.fl].h });   // 맞으면 움찔하는 그림
    if (e.frozen) return S.fr[0];
    if (M.shot !== undefined) {   // 원거리(저주 인형): 경고 중엔 기 모으기, 쏜 직후 0.3초 발사 자세
      if (e._pw && !e.warn) e._shotT = performance.now(); e._pw = e.warn;
      if (e.warn) return S.fr[M.charge];
      if (e._shotT && performance.now() - e._shotT < 300) return S.fr[M.shot];
    }
    if (M.atk && P && Math.hypot(P.x - e.x, P.y - e.y) < TYPES[e.type].r + 46) return S.fr[M.atk[Math.floor(now/220) % M.atk.length]];
    return S.fr[M.walk[Math.floor(now/(M.wt || 180)) % M.walk.length]];
  }
  const { wind, hit } = motionPhase(e);
  if (hit) return S.fr[hit < 0.3 ? 3 : hit < 0.7 ? 4 : 5];
  if (wind) return S.fr[2];
  return S.fr[(performance.now() + e.x*7) % 2200 < 420 ? 1 : 0];
}

// 플레이어 캐릭터 시트: 프레임 번호 배정 (n 기본, w 걷기 2장, a 공격 2장, d 영역, c 환호)
const PLAYER_SHEETS = {
  gojo:    { n:0, w:[1, 2], a:[3, 4], d:5, c:5 },   // 새 규격 시트 (6번: 무하한 소용돌이 — 영역전개·레벨업)
  itadori: { n:0, w:[1, 2], a:[4, 5], d:3, c:3 },
  // 새 규격 시트: 1 대기, 2 달리기A, 3 달리기B, 4 공격 준비, 5 공격, 6 궁극기 포즈
  megumi:  { n:0, w:[1, 2], a:[3, 4], d:5, c:5 },
  nobara:  { n:0, w:[1, 2], a:[3, 4], d:5, c:5 },
  nanami:  { n:0, w:[1, 2], a:[3, 4], d:5, c:5 },
  inumaki: { n:0, w:[1, 2], a:[3, 4], d:4, c:3, h:5 },   // 6번(목을 부여잡고 기침)은 맞았을 때
};
function applyPlayerSheet(id){
  const fr = SHEETS[id].fr, M = PLAYER_SHEETS[id], set = CHAR_SETS[id]; if (!set) return;
  const sp = i => ({ n:fr[i].n, f:fr[i].f, w:fr[i].w, h:fr[i].h }), fl = i => ({ n:fr[i].f, f:fr[i].f, w:fr[i].w, h:fr[i].h });
  set.n = [sp(M.n), sp(M.n)]; set.w = M.w.map(sp); set.a = M.a.map(sp); set.h = M.h !== undefined ? [sp(M.h), sp(M.h)] : [fl(M.n), fl(M.n)];
  set.d = [sp(M.d), sp(M.d)]; set.c = [sp(M.c)]; set.b = null;
}
// 걷는 중이면 걷기 프레임으로 (기본 그림이 골라졌을 때만)
const _ppsSheet = pickPlayerSprite;
pickPlayerSprite = function(domOn, moving){
  const r = _ppsSheet(domOn, moving), S5 = PLS();
  if (S5.w && moving && (r === S5.n[0] || r === S5.n[1])) return S5.w[Math.floor(P.step) % 2];
  if (S5.w && S5.a && (r === S5.a[0] || r === S5.a[1])) return S5.a[X && X.atkT > 0.15 ? 0 : 1];   // 공격: 준비 자세 → 공격 자세 순서로
  return r;
};
// 메구미의 식신 「옥견」: 추적 투사체를 달리는 개 그림으로 (시트: 1 대기, 2·3 달리기, 4 웅크림, 5 덮치기, 6 하울링)
function drawShikiDog(p){
  if (!isShikiDog(p)) return false;
  if (p.dog === undefined) p.dog = (X.dogN = (X.dogN || 0) + 1) % 2;      // 흰 개 / 검은 개 번갈아
  const W = SHEETS.gyokuken, B = SHEETS.gyokuken_black, ok = s => s && s.ok;
  const S = p.dog && ok(B) ? B : ok(W) ? W : ok(B) ? B : null; if (!S) return false;
  // 하울링(사라질 때) / 덮치기(방금 물었을 때) / 웅크림(막 소환됐을 때) / 달리기
  const fr = p.howl ? S.fr[5] : p.pt > 0 ? S.fr[4] : (p.age || 0) < 0.14 ? S.fr[3] : S.fr[1 + (Math.floor(performance.now()/110 + p.x*0.01) % 2)];
  ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); if (p.vx < 0) ctx.scale(-1, 1);
  if (p.big) { ctx.save(); ctx.globalAlpha = 0.25; circle(0, -8, 34, '#8a6ad0'); ctx.restore(); ctx.scale(1.7, 1.7); }   // 옥견·혼 (메구미 소환수 5레벨)
  ctx.globalAlpha = Math.min(1, p.life*4); ctx.drawImage(fr.n, -fr.w/2, -fr.h*0.6); ctx.restore();
  return true;
}
// 옥견: 소환 직후 잠깐 웅크렸다가 달려 나가고, 적에게 부딪히면 덮치기, 못 물고 시간이 다 되면 하울링하며 사라진다
const DOG_FX = [];
const _updDog = update;
update = function(dt){
  const before = state === 'play' ? projs.filter(isShikiDog).map(p => [p, p.hit.size]) : null;
  _updDog(dt);
  if (!before) return;
  for (const p of projs) if (isShikiDog(p)) { p.age = (p.age || 0) + dt; if (p.pt > 0) p.pt -= dt; }
  for (const [p, n] of before) {
    const bit = p.hit.size > n;
    if (p.dog === undefined) p.dog = (X.dogN = (X.dogN || 0) + 1) % 2;
    if (bit && p.life > 0) p.pt = 0.22;
    else if (bit) DOG_FX.push({ col:p.col, x:p.x, y:p.y, vx:p.vx, dog:p.dog, big:p.big, t:0.3, T:0.3, home:true, pt:1, life:1 });          // 물고 사라짐 → 덮치기
    else if (p.life <= 0) DOG_FX.push({ col:p.col, x:p.x, y:p.y, vx:p.vx*0.0001, dog:p.dog, big:p.big, t:0.6, T:0.6, home:true, howl:true, life:1 });   // 시간이 다 됨 → 하울링하며 사라짐
  }
  for (let i = DOG_FX.length - 1; i >= 0; i--) { const d = DOG_FX[i]; d.t -= dt; if (!d.howl) d.x += d.vx*dt*0.25; if (d.t <= 0) DOG_FX.splice(i, 1); }
};
const _startDog = start;
start = function(...a){ DOG_FX.length = 0; return _startDog(...a); };
const _dEWDog = drawExtrasWorld;
drawExtrasWorld = function(){ _dEWDog(); for (const d of DOG_FX) { d.life = d.t/d.T*0.25; drawShikiDog(d); } };
// 펫 시트 (assets/pet_<펫id>.png): 1 대기, 2·3 이동, 4 웅크림, 5 발사, 6 신남
function applyPetSheet(id){
  const f0 = SHEETS['pet_' + id].fr[0];
  for (const T of [PET_SPR, PET_BIG, PET_SPR_EVO, PET_BIG_EVO]) if (T[id]) { T[id].n = f0.n; T[id].w = f0.w; T[id].h = f0.h; }   // 상점·도감 아이콘
}
const _drawPetSheet = drawPet;
drawPet = function(){
  const pt = X && X.pet, S = pt && SHEETS['pet_' + pt.id];
  if (!S || !S.ok) return _drawPetSheet();
  const now = performance.now()/1000, E = !!save.petEvo[pt.id];
  if (pt._lcd != null && pt.cd > pt._lcd + 0.8) {   // 쿨타임이 크게 다시 차면 방금 쏜 것 → 쏜 쪽(가까운 적)을 바라본다
    pt._shot = now; const tg = typeof nearest === 'function' && nearest(pt.x, pt.y, 520); pt._sf = tg ? (tg.x < pt.x ? -1 : 1) : 0;
  }
  pt._lcd = pt.cd;
  const sp = pt._lx == null ? 0 : Math.hypot(pt.x - pt._lx, pt.y - pt._ly); pt._lx = pt.x; pt._ly = pt.y;
  pt._mv = (pt._mv || 0)*0.8 + sp*0.2;
  const fi = now - (pt._shot || -9) < 0.3 ? 4 : pt._mv > 1.2 ? 1 + (Math.floor(now*8) % 2) : 0;
  const f = S.fr[fi], sc = E ? 1.25 : 1, bob = fi ? 0 : Math.round(Math.sin(now*5.5)*2);
  if (E) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(glowSprite('#ffd24a'), pt.x - 40, pt.y - 44, 80, 80); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(pt.x, pt.y + f.h*0.25*sc, 16*sc, 4, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(Math.round(pt.x), Math.round(pt.y + bob)); ctx.scale((fi === 4 && pt._sf ? pt._sf : P.face < 0 ? -1 : 1)*sc, sc);
  ctx.drawImage(f.n, -f.w/2, -f.h*0.75); ctx.restore();
};
for (const k of ['jogo', 'mahito', 'sukuna', 'gojo', 'itadori', 'megumi', 'nobara', 'nanami', 'inumaki', 'gyokuken', 'gyokuken_black', 'grunt', 'fly', 'doll', 'brute', 'pet_candy', 'pet_panda', 'pet_ban', 'pet_shiro']) loadSheet(k);

/* ---------- UI 버튼 틀 (assets/ui_button.png: 세로로 3줄 — 기본 / 마우스 올림 / 비활성) ----------
   양 끝 장식은 글자 자리가 남는 만큼: 오각성+구름 → 오각성만 → 금테 모서리만. 가운데는 늘려 붙인다. */
const UI_BTN = { img:null, ok:false, sel:false, W:630, H:96, fancy:160, medium:88, plain:26, mid:[250, 130] };
if (typeof Image !== 'undefined') { UI_BTN.img = new Image(); UI_BTN.img.onload = () => { UI_BTN.ok = true; UI_BTN.W = UI_BTN.img.width; UI_BTN.H = UI_BTN.img.height/3; }; UI_BTN.img.src = 'assets/ui_button.png'; }
function drawUiButton(x, y, w, h, row, textW){
  const B = UI_BTN, s = h/B.H, sy = row*B.H, tw = (textW || 0) + 20, cap = w - 2*B.fancy*s >= tw ? B.fancy : w - 2*B.medium*s >= tw ? B.medium : B.plain, cw = Math.min(cap*s, w/2);   // 장식은 글자 자리가 남을 때만
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(B.img, 0, sy, cap, B.H, x, y, cw, h);
  ctx.drawImage(B.img, B.W - cap, sy, cap, B.H, x + w - cw, y, cw, h);
  if (w - 2*cw > 0) ctx.drawImage(B.img, B.mid[0], sy, B.mid[1], B.H, x + cw, y, w - 2*cw, h);
  ctx.restore();
}
const _makeButtonUi = makeButton;
makeButton = function(mx, my){
  const inner = _makeButtonUi(mx, my);
  return (x, y, w, h, label, fn, col, enabled = true, fs = 16) => {
    if (!UI_BTN.ok || !label || h > 60 || w < h*1.6) return inner(x, y, w, h, label, fn, col, enabled, fs);   // 글자를 따로 쓰는 카드·칸은 원래 모양 그대로
    const hov = enabled && mx >= x && mx <= x + w && my >= y && my <= y + h;
    ctx.font = 'bold ' + fs + 'px ' + UI_FONT;
    drawUiButton(x, y, w, h, !enabled ? 2 : (hov || UI_BTN.sel) ? 1 : 0, ctx.measureText(label).width);   // UI_BTN.sel: 고른 항목(난이도 등)은 빛나는 줄
    if (label) {
      ctx.textAlign = 'center'; ctx.font = 'bold ' + fs + 'px ' + UI_FONT;
      ctx.fillStyle = '#000'; ctx.fillText(label, x + w/2 + 1, y + h/2 + fs*0.35 + 1, w - 14);
      ctx.fillStyle = !enabled ? '#667' : (col && col !== '#7ec8ff' ? col : '#fff'); ctx.fillText(label, x + w/2, y + h/2 + fs*0.35, w - 14);   // 강조색(구매 등)은 글자색으로
    }
    if (enabled) homeRects.push({ x, y, w, h, fn });
  };
};

/* =========================================================
   스테이지 배경 그림: assets/bg_<prop>.png 를 바닥에 타일로 깐다 (없으면 예전 코드 배경)
   dim: 위에 덮는 어둡기 (적·효과가 잘 보이게)
   ========================================================= */
const BG_ART = { temple:{ dim:0.36 }, shibuya:{ dim:0.12 }, colony:{ dim:0.24 }, shinjuku:{ dim:0.4 }, shrine:{ dim:0.28 } };
for (const k in BG_ART) { const B = BG_ART[k]; B.img = new Image(); B.img.onload = () => { B.ok = true; }; B.img.src = 'assets/bg_' + k + '.png'; }
const _drawGroundArt = drawGround;
drawGround = function(th){
  const B = BG_ART[th.prop]; if (!B || !B.ok) return _drawGroundArt(th);
  const W = cv.width, H = cv.height, iw = B.img.width, ih = B.img.height;
  const ox = Math.round(cam.x - W/2), oy = Math.round(cam.y - H/2);
  const x0 = -(((ox % iw) + iw) % iw), y0 = -(((oy % ih) + ih) % ih);
  for (let y = y0; y < H; y += ih) for (let x = x0; x < W; x += iw) ctx.drawImage(B.img, x, y);
  if (B.dim) { ctx.fillStyle = 'rgba(0,0,0,' + B.dim + ')'; ctx.fillRect(0, 0, W, H); }
};

/* =========================================================
   카드 틀 (assets/ui_card.png: 일반 / 보라 / 금, 칸 240x459, 일반 카드는 아래 439px)
   레벨업 카드에 쓴다: 진화·보상 → 금, 새 술식 → 보라, 레벨업 → 일반. 글자는 가운데 종이 부분에.
   패널 틀 (assets/ui_panel.png, 953x260): 모서리만 장식 → 9조각으로 늘려 uiPanel·스테이지 카드에 쓴다.
   ========================================================= */
const UI_CARD = { img:new Image(), ok:false, CW:240, CH:459, top:20, paper:[52, 140, 188, 366] };
UI_CARD.img.onload = () => { UI_CARD.ok = true; }; UI_CARD.img.src = 'assets/ui_card.png';
const UI_PANEL = { img:new Image(), ok:false, W:953, H:260, cx:130, cy:95 };
UI_PANEL.img.onload = () => { UI_PANEL.ok = true; }; UI_PANEL.img.src = 'assets/ui_panel.png';

// 술식 아이콘 (assets/ui_icons.png: 6열, 칸 96px, 순서는 tools/icon_build.py 의 SHEETS)
const UI_ICONS = { img:new Image(), ok:false, N:96, cols:6, keys:['red', 'blue', 'purple', 'domain', 'inf', 'eyes', 'kokusen', 'sukuna', 'nail', 'resonance', 'ratio', 'overtime',
  'speech', 'throat', 'power', 'hp', 'spd', 'mag', 'shiki', 'nue', 'dattou', 'gama', 'orochi', 'manzou', 'fuchisei', 'evo', 'sig', 'rw_power', 'rw_hp', 'rw_lv', 'rw_gold', 'rw_xp', 'rw_cd', 'rw_gear'] };
UI_ICONS.img.onload = () => { UI_ICONS.ok = true; }; UI_ICONS.img.src = 'assets/ui_icons.png';
function lvCardLayout(){
  const W = cv.width, H = cv.height, n = choices.length;
  const s = Math.max(0.6, Math.min(0.96, (H - 260)/470, (W - 40)/(n*240 + (n-1)*24))), cw = Math.round(240*s), ch = Math.round(439*s), gap = Math.round(24*s);
  const top = Math.round(H/2 - ch/2 - 40), total = n*cw + (n-1)*gap;
  return { s, cw, ch, gap, top, x0: W/2 - total/2 };
}
function drawPanelFrame(x, y, w, h, sc){
  const B = UI_PANEL, s = Math.min(sc || 0.55, w/(B.cx*2.6), h/(B.cy*2.6)), cx = B.cx, cy = B.cy, dx = cx*s, dy = cy*s, im = B.img;
  const mw = B.W - 2*cx, mh = B.H - 2*cy;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, cx, cy, mw, mh, x + dx, y + dy, w - 2*dx, h - 2*dy);                       // 가운데
  ctx.drawImage(im, cx, 0, mw, cy, x + dx, y, w - 2*dx, dy);                                    // 위
  ctx.drawImage(im, cx, B.H - cy, mw, cy, x + dx, y + h - dy, w - 2*dx, dy);                    // 아래
  ctx.drawImage(im, 0, cy, cx, mh, x, y + dy, dx, h - 2*dy);                                    // 왼
  ctx.drawImage(im, B.W - cx, cy, cx, mh, x + w - dx, y + dy, dx, h - 2*dy);                    // 오른
  ctx.drawImage(im, 0, 0, cx, cy, x, y, dx, dy); ctx.drawImage(im, B.W - cx, 0, cx, cy, x + w - dx, y, dx, dy);
  ctx.drawImage(im, 0, B.H - cy, cx, cy, x, y + h - dy, dx, dy); ctx.drawImage(im, B.W - cx, B.H - cy, cx, cy, x + w - dx, y + h - dy, dx, dy);
  ctx.restore();
}
const _uiPanelArt = uiPanel;
uiPanel = function(x, y, w, h, col, hov){
  if (!UI_PANEL.ok || w < 80 || h < 50) return _uiPanelArt(x, y, w, h, col, hov);
  drawPanelFrame(x, y, w, h);
  if (hov) { ctx.fillStyle = 'rgba(160,140,255,0.08)'; ctx.fillRect(x + 4, y + 4, w - 8, h - 8); }
  if (col && col !== '#7ec8ff') { ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14); ctx.restore(); }
};

const _drawLevelUpArt = drawLevelUp;
drawLevelUp = function(){
  if (!UI_CARD.ok) return _drawLevelUpArt();
  const W = cv.width, H = cv.height, L = lvCardLayout(), C = UI_CARD, [px0, py0, px1, py1] = C.paper;
  ctx.fillStyle = '#000b'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 30px ' + UI_FONT;
  ctx.fillText(levelUpTitle || 'LEVEL UP!  술식을 선택하세요', W/2, L.top - 34);
  cardRects = [];
  choices.forEach((k, i) => {
    const x = Math.round(L.x0 + i*(L.cw + L.gap)), hov = mouse.x >= x && mouse.x <= x + L.cw && mouse.y >= L.top && mouse.y <= L.top + L.ch;
    const y = L.top - (hov ? 6 : 0), s = L.s, U = UPGRADES[k], kind = (U.reward || k === 'evo') ? 2 : lv[k] === 0 ? 1 : 0;
    cardRects.push({ x, y:L.top, w:L.cw, h:L.ch });
    ctx.save(); ctx.imageSmoothingEnabled = true;
    if (hov) { ctx.shadowColor = kind === 2 ? '#ffd24a' : '#b070ff'; ctx.shadowBlur = 22; }
    ctx.drawImage(C.img, kind*C.CW, 0, C.CW, C.CH, x, y - C.top*s, C.CW*s, C.CH*s);
    ctx.restore();
    const tx = x + (px0 + px1)/2*s, tw = (px1 - px0 - 30)*s, ty = y - C.top*s + py0*s;
    const ic = UI_ICONS.ok ? UI_ICONS.keys.indexOf(k) : -1, dy = ic >= 0 ? 40 : 0;   // 아이콘이 있으면 글자를 아래로 내린다
    if (ic >= 0) {   // 술식 아이콘 (종이 위쪽 가운데)
      const isz = 58*s, N = UI_ICONS.N;
      ctx.save(); ctx.imageSmoothingEnabled = true;
      ctx.drawImage(UI_ICONS.img, (ic % UI_ICONS.cols)*N, Math.floor(ic / UI_ICONS.cols)*N, N, N, tx - isz/2, ty + 8*s, isz, isz);
      ctx.restore();
    }
    ctx.textAlign = ic >= 0 ? 'right' : 'center';   // 아이콘이 있으면 번호는 아이콘 바로 왼쪽
    ctx.fillStyle = '#6a5a78'; ctx.font = 'bold ' + Math.round((ic >= 0 ? 11 : 13)*s) + 'px ' + UI_FONT; ctx.fillText(`[${i+1}]`, ic >= 0 ? tx - 33*s : tx, ic >= 0 ? ty + 22*s : ty + 20*s);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2a1636'; ctx.font = 'bold ' + Math.round(15*s) + 'px ' + UI_FONT; wrap(U.name, tx, ty + (46 + dy)*s, tw, 18*s);
    ctx.fillStyle = kind === 2 ? '#9a5a00' : kind === 1 ? '#7a2aa8' : '#8a3a10'; ctx.font = 'bold ' + Math.round(13*s) + 'px ' + UI_FONT;
    ctx.fillText(U.tag || (lv[k] === 0 ? 'NEW!' : `Lv ${lv[k]} → ${lv[k]+1}`), tx, ty + (96 + dy*0.8)*s);
    ctx.fillStyle = '#3a3044'; ctx.font = Math.round(11*s) + 'px ' + UI_FONT; wrap(U.desc(lv[k]), tx, ty + (120 + dy*0.75)*s, tw, 14*s);
  });
};
const _drawLevelUpExtrasArt = drawLevelUpExtras;
drawLevelUpExtras = function(){
  if (!UI_CARD.ok) return _drawLevelUpExtrasArt();
  // 원래 함수는 버튼을 H/2+150에 둔다 → 카드 아래로 옮기기 위해 잠시 높이를 속여 그린다
  const L = lvCardLayout(), want = L.top + L.ch + 58, H0 = cv.height, shift = want - (H0/2 + 150);
  ctx.save(); ctx.translate(0, shift);
  const cr = cardRects; cardRects = cr.map(r => ({ ...r, y: r.y - shift }));
  _drawLevelUpExtrasArt();
  cardRects = cr; ctx.restore();
  for (const b of lvBtns) b.y += shift;
};

/* =========================================================
   칸 틀 (assets/ui_slot.png: 기본 / 선택 / 잠김, 칸마다 테두리 상자 290x262가 여백 16 안쪽에)
   상점 캐릭터 칸(글자 없는 버튼), 장착 칸, 보유 장비 칸에 쓴다. 장식은 모서리만 → 9조각으로 늘린다.
   ========================================================= */
const UI_SLOT = { img:new Image(), ok:false, BW:290, BH:262, M:16, C:72 };
UI_SLOT.img.onload = () => { UI_SLOT.ok = true; }; UI_SLOT.img.src = 'assets/ui_slot.png';
function drawSlotFrame(x, y, w, h, st, hov, noLock){
  const S = UI_SLOT, im = S.img, M = S.M, C = S.C, BW = S.BW, BH = S.BH, ox = st*(BW + 2*M);
  const k = Math.min(0.6, w/(C*3.2), h/(C*3.2)), c = C*k, m = M*k;
  const sx = ox + M, sy = M;                                     // 원본에서 테두리 상자 왼쪽 위
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if (st === 1) { ctx.shadowColor = 'rgba(255,200,80,0.85)'; ctx.shadowBlur = 12; ctx.fillStyle = '#11162e'; ctx.fillRect(x, y, w, h); ctx.shadowBlur = 0; }
  const P = (ax, ay, aw, ah, bx, by, bw, bh) => ctx.drawImage(im, ax, ay, aw, ah, bx, by, bw, bh);
  P(sx + C, sy + C, BW - 2*C, BH - 2*C, x + c, y + c, w - 2*c, h - 2*c);                       // 가운데
  P(sx + C, sy - M, 24, C + M, x + c, y - m, w - 2*c, c + m);                                  // 위 (모서리 옆 가는 줄을 늘림)
  P(sx + C, sy + BH - C, 24, C + M, x + c, y + h - c, w - 2*c, c + m);                         // 아래
  P(sx - M, sy + C, C + M, 24, x - m, y + c, c + m, h - 2*c);                                  // 왼
  P(sx + BW - C, sy + C, C + M, 24, x + w - c, y + c, c + m, h - 2*c);                         // 오른
  P(sx - M, sy - M, C + M, C + M, x - m, y - m, c + m, c + m);                                 // 네 모서리
  P(sx + BW - C, sy - M, C + M, C + M, x + w - c, y - m, c + m, c + m);
  P(sx - M, sy + BH - C, C + M, C + M, x - m, y + h - c, c + m, c + m);
  P(sx + BW - C, sy + BH - C, C + M, C + M, x + w - c, y + h - c, c + m, c + m);
  if (st === 2 && !noLock) { const lw = 70, lh = 22 + M; P(sx + BW/2 - lw/2, sy + BH - 22, lw, lh, x + w/2 - lw*k/2, y + h - 22*k, lw*k, lh*k); }   // 자물쇠
  if (hov) { ctx.fillStyle = 'rgba(170,150,255,0.10)'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
  ctx.restore();
}
// 글자 없는 버튼(상점 캐릭터 칸): 색으로 상태를 읽는다 — 금 = 선택, '#445' = 잠김, 그 밖 = 기본
const _makeButtonSlot = makeButton;
makeButton = function(mx, my){
  const inner = _makeButtonSlot(mx, my);
  return (x, y, w, h, label, fn, col, enabled = true, fs = 16) => {
    if (label || !UI_SLOT.ok || w < 40 || h < 40) return inner(x, y, w, h, label, fn, col, enabled, fs);
    const hov = enabled && mx >= x && mx <= x + w && my >= y && my <= y + h;
    drawSlotFrame(x, y, w, h, col === '#ffd86b' ? 1 : col === '#445' ? 2 : 0, hov, w > h*2.5);   // 넓은 칸(상점 강화: 골드 부족)은 자물쇠 없이 어두운 틀만
    if (enabled) homeRects.push({ x, y, w, h, fn });
  };
};
