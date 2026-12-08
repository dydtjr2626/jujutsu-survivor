/* =========================================================
   stages.js — 원작 장소 기반 배경 5종 + 장비 착용 모습(무기·방어구·부적·세트 오라)
   스테이지: 1 교토 주술고전 / 2 시부야 사변 / 3 사멸회유·센다이 콜로니 / 4 신주쿠 결전 / 5 복마어주자 (이후 반복)
   ========================================================= */

const _endRun10 = endRun;
endRun = function(win){ const st = stage; _endRun10(win); if (state === 'win') { if (st >= 4) unlock('clear4'); if (st >= 5) unlock('clear5'); } };

/* ---------- 공통: 갈라진 균열 ---------- */
function crack(sx, sy, seed, col, w){
  ctx.fillStyle = col; let x = sx + 8 + ((seed*977) % 18), y = sy + 3;
  for (let i=0;i<6;i++) { ctx.fillRect(x, y, w || 2, 9); x += (hash(i, (seed*1000)|0) > 0.5 ? 3 : -3); y += 7; }
}

/* =========================================================
   1. 교토 주술고전 — 도리이 / 기와집 / 석등 / 오층탑 + 햇살과 낙엽
   ========================================================= */
function pTorii(x, y){
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 36, y - 4, 72, 8);
  ctx.fillStyle = '#b82a1e'; ctx.fillRect(x - 30, y - 64, 8, 64); ctx.fillRect(x + 22, y - 64, 8, 64);
  ctx.fillStyle = '#e04a30'; ctx.fillRect(x - 30, y - 64, 3, 64); ctx.fillRect(x + 22, y - 64, 3, 64);
  ctx.fillStyle = '#151515'; ctx.fillRect(x - 42, y - 78, 84, 8); ctx.fillRect(x - 36, y - 86, 72, 6);
  ctx.fillStyle = '#b82a1e'; ctx.fillRect(x - 34, y - 56, 68, 6); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 5, y - 56, 10, 14);
  ctx.fillStyle = '#6a6a6a'; ctx.fillRect(x - 34, y - 4, 12, 4); ctx.fillRect(x + 22, y - 4, 12, 4);
}
function drawTempleProp(tx, ty, ax, ay){
  const h = hash(tx*7 + 1, ty*13 + 3), g = hash(tx, ty);
  if (h < 0.40) pTree(ax, ay, g);
  else if (h < 0.50) pLantern(ax, ay);
  else if (h < 0.60) pFence(ax, ay);
  else if (h < 0.68) pWall(ax, ay);
  else if (h < 0.79) pRoof(ax, ay);
  else if (h < 0.88) pTorii(ax, ay);
  else pPagoda(ax, ay);
}

/* =========================================================
   2. 시부야 사변 — 스크램블 교차로 / 대형 광고판 / 네온 / 帳(결계) 장막
   ========================================================= */
function drawShibuyaTile(theme, tx, ty, sx, sy, h, T){
  const now = performance.now()/1000, rx = mod(tx, 10), ry = mod(ty, 10);
  ctx.fillStyle = ((tx+ty)&1) ? theme.b : theme.a; ctx.fillRect(sx, sy, T, T);
  const zebra = 'rgba(224,224,236,0.5)';
  if (ry <= 1) { ctx.fillStyle = zebra; for (let i=0;i<4;i++) ctx.fillRect(sx + 4 + i*12, sy + (ry ? 0 : 4), 8, ry ? T - 12 : T - 4); }       // 가로 횡단보도
  if (rx <= 1) { ctx.fillStyle = zebra; for (let i=0;i<4;i++) ctx.fillRect(sx + (rx ? 0 : 4), sy + 4 + i*12, rx ? T - 12 : T - 4, 8); }       // 세로 횡단보도 → 스크램블 교차로
  if (ry > 1 && rx > 1 && ry === 5 && (tx & 1)) { ctx.fillStyle = '#9a8820'; ctx.fillRect(sx + 6, sy + 22, 34, 4); }
  else if (ry > 1 && rx > 1 && rx === 5 && (ty & 1)) { ctx.fillStyle = '#9a8820'; ctx.fillRect(sx + 22, sy + 6, 4, 34); }
  if (h < 0.04) { ctx.fillStyle = '#2a2a38'; ctx.fillRect(sx + 12, sy + 12, 24, 24); ctx.fillStyle = '#3a3a4a'; ctx.fillRect(sx + 16, sy + 16, 16, 16); }
  else if (h > 0.93 && h < 0.97) { ctx.globalAlpha = 0.3 + 0.1*Math.sin(now*2 + h*30); ctx.fillStyle = '#4a78ff'; ctx.fillRect(sx + 6, sy + 14, 30, 16); ctx.globalAlpha = 1; }
  else if (h > 0.5 && h < 0.52) { ctx.globalAlpha = 0.25; ctx.fillStyle = hash(tx, ty + 9) < 0.5 ? '#ff3ea0' : '#2fe0ff'; ctx.fillRect(sx + 8, sy + 10, 4, 28); ctx.globalAlpha = 1; }
}
function pBillboard(x, y){ // 대형 광고판
  const now = performance.now()/1000;
  ctx.fillStyle = '#2a2c3a'; ctx.fillRect(x - 32, y - 76, 5, 76); ctx.fillRect(x + 27, y - 76, 5, 76);
  ctx.fillStyle = '#3a4060'; ctx.fillRect(x - 40, y - 104, 80, 50); ctx.fillStyle = '#080a14'; ctx.fillRect(x - 37, y - 101, 74, 44);
  for (let i=0;i<6;i++) { const hh = 6 + 22*Math.abs(Math.sin(now*2 + i*1.3 + x)); ctx.fillStyle = ['#ff3ea0', '#2fe0ff', '#ffd86b'][(i + Math.floor(now*2)) % 3]; ctx.fillRect(x - 33 + i*12, y - 60 - hh, 8, hh); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.fillStyle = '#7ec8ff'; ctx.fillRect(x - 46, y - 110, 92, 62); ctx.restore();
}
function drawShibuyaProps(x0, y0, cols, rows, ox, oy, T){
  for (let ty=y0; ty<=y0+rows+6; ty++) for (let tx=x0-2; tx<=x0+cols+2; tx++) {
    const ry = mod(ty, 10), rx = mod(tx, 10);
    if (ry <= 1 || rx <= 1 || ry === 5 || rx === 5) continue;
    if (hash(tx, ty + 977) > 0.05) continue;
    const hh = hash(tx*7 + 1, ty*13 + 3), ax = tx*T - ox + T/2, ay = ty*T - oy + T;
    if (hh < 0.30) pBuilding(ax, ay, tx, ty); else if (hh < 0.45) pBillboard(ax, ay); else if (hh < 0.60) pNeon(ax, ay, hh);
    else if (hh < 0.74) pLamp(ax, ay); else if (hh < 0.88) pCar(ax, ay); else pSubway(ax, ay);
  }
}

/* =========================================================
   3. 사멸회유 · 센다이 콜로니 — 갈라진 도로 / 무너진 고가 / 버스 잔해 / 결계 표지
   ========================================================= */
function drawColonyTile(theme, tx, ty, sx, sy, h, T){
  const now = performance.now()/1000, ry = mod(ty, 9);
  ctx.fillStyle = ((tx+ty)&1) ? theme.b : theme.a; ctx.fillRect(sx, sy, T, T);
  if (ry === 4 && (tx & 1)) { ctx.fillStyle = '#6a5a28'; ctx.fillRect(sx + 6, sy + 22, 30, 3); }
  if (h < 0.16) crack(sx, sy, h, '#090605', 3);
  else if (h > 0.9 && h < 0.95) { ctx.fillStyle = '#4a3f38'; ctx.fillRect(sx + 10, sy + 18, 12, 8); ctx.fillRect(sx + 20, sy + 12, 10, 10); }
  else if (h > 0.6 && h < 0.63) { ctx.globalAlpha = 0.3 + 0.08*Math.sin(now*2 + h*30); ctx.fillStyle = '#ff7a30'; ctx.fillRect(sx + 8, sy + 16, 26, 10); ctx.globalAlpha = 1; }
}
function pOverpass(x, y){ // 무너진 고가도로
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 70, y - 4, 140, 8);
  ctx.fillStyle = '#5a5650'; ctx.fillRect(x - 48, y - 74, 14, 74); ctx.fillRect(x + 34, y - 74, 14, 74);
  ctx.fillStyle = '#76726a'; ctx.fillRect(x - 48, y - 74, 5, 74); ctx.fillRect(x + 34, y - 74, 5, 74);
  ctx.fillStyle = '#6a665e'; ctx.beginPath(); ctx.moveTo(x - 64, y - 74); ctx.lineTo(x + 18, y - 84); ctx.lineTo(x + 64, y - 66); ctx.lineTo(x + 64, y - 54); ctx.lineTo(x - 64, y - 54); ctx.fill();
  ctx.fillStyle = '#4a463e'; ctx.beginPath(); ctx.moveTo(x + 18, y - 84); ctx.lineTo(x + 64, y - 66); ctx.lineTo(x + 74, y - 28); ctx.lineTo(x + 40, y - 40); ctx.fill();
  ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); for (let i=0;i<5;i++) { ctx.moveTo(x + 40 + i*5, y - 40); ctx.lineTo(x + 38 + i*6, y - 22 + i*2); } ctx.stroke();
}
function pBus(x, y){ // 버스 잔해
  const now = performance.now()/1000;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 48, y - 3, 96, 7);
  ctx.fillStyle = '#b0a04a'; ctx.fillRect(x - 44, y - 32, 88, 30); ctx.fillStyle = '#8a7c34'; ctx.fillRect(x - 44, y - 12, 88, 4);
  ctx.fillStyle = '#10141c'; for (let i=0;i<6;i++) ctx.fillRect(x - 40 + i*14, y - 28, 10, 10);
  ctx.fillStyle = '#111'; ctx.fillRect(x - 32, y - 6, 12, 8); ctx.fillRect(x + 20, y - 6, 12, 8);
  ctx.globalAlpha = 0.45; ctx.fillStyle = '#000'; ctx.fillRect(x + 8, y - 32, 36, 30); ctx.globalAlpha = 1;
  const f = 0.5 + 0.5*Math.sin(now*9 + x); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ff7a30'; ctx.fillRect(x + 26, y - 40 - f*5, 6, 10 + f*5); ctx.globalAlpha = 1;
}
function pCones(x, y){ for (let i=-1;i<=1;i++) { ctx.fillStyle = '#e8601a'; ctx.beginPath(); ctx.moveTo(x + i*16 - 7, y); ctx.lineTo(x + i*16 + 7, y); ctx.lineTo(x + i*16, y - 22); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + i*16 - 4, y - 12, 8, 3); } }
function pRebar(x, y){
  ctx.fillStyle = '#6a665e'; ctx.fillRect(x - 16, y - 14, 32, 14); ctx.fillStyle = '#4a463e'; ctx.fillRect(x - 16, y - 4, 32, 4);
  for (let i=0;i<8;i++) { const hh = 14 + ((i*53 + x) % 26)|0; ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 14 + i*4, y - 14 - hh, 2, hh); }
}
function pColonySign(x, y){ // 결계 표지
  ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x - 2, y - 56, 4, 56); ctx.fillStyle = '#a01818'; ctx.fillRect(x - 22, y - 70, 44, 24); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x - 20, y - 68, 40, 20);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px ' + UI_FONT; ctx.textAlign = 'center'; ctx.fillText('結界', x, y - 52);
  ctx.fillStyle = '#c02020'; ctx.fillRect(x - 40, y - 28, 80, 4); ctx.fillStyle = '#fff'; for (let i=0;i<8;i++) ctx.fillRect(x - 40 + i*10, y - 28, 5, 4);
}
function pRubble(x, y){ ctx.fillStyle = '#4a4640'; ctx.fillRect(x - 24, y - 12, 22, 12); ctx.fillRect(x - 6, y - 20, 24, 20); ctx.fillStyle = '#6a665e'; ctx.fillRect(x - 24, y - 12, 22, 3); ctx.fillRect(x - 6, y - 20, 24, 3); ctx.fillStyle = '#3a3630'; ctx.fillRect(x + 14, y - 8, 14, 8); }
function drawColonyProps(x0, y0, cols, rows, ox, oy, T){
  for (let ty=y0; ty<=y0+rows+6; ty++) for (let tx=x0-2; tx<=x0+cols+2; tx++) {
    if (hash(tx, ty + 977) > 0.036) continue;
    const hh = hash(tx*7 + 1, ty*13 + 3), ax = tx*T - ox + T/2, ay = ty*T - oy + T;
    if (hh < 0.14) pOverpass(ax, ay); else if (hh < 0.36) pBus(ax, ay); else if (hh < 0.5) pCones(ax, ay); else if (hh < 0.66) pRebar(ax, ay); else if (hh < 0.82) pColonySign(ax, ay); else pRubble(ax, ay);
  }
}

/* =========================================================
   4. 신주쿠 결전 — 붉게 갈라진 땅 / 무너진 고층빌딩 / 불길 / 붉은 달
   ========================================================= */
function drawShinjukuTile(theme, tx, ty, sx, sy, h, T){
  const now = performance.now()/1000;
  ctx.fillStyle = ((tx+ty)&1) ? theme.b : theme.a; ctx.fillRect(sx, sy, T, T);
  if (h < 0.2) { crack(sx, sy, h, '#050203', 4); ctx.globalAlpha = 0.5 + 0.3*Math.sin(now*2 + h*40); crack(sx + 1, sy, h, '#ff5a2a', 2); ctx.globalAlpha = 1; }
  else if (h > 0.5 && h < 0.58) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#6a6a70'; ctx.fillRect(sx + 8, sy + 10, 26, 16); ctx.globalAlpha = 1; }
  else if (h > 0.9 && h < 0.94) { ctx.fillStyle = '#2a1e22'; ctx.fillRect(sx + 10, sy + 18, 14, 9); ctx.fillRect(sx + 22, sy + 12, 10, 12); }
}
function pRuinTower(x, y, tx, ty){ // 무너진 고층빌딩
  const hg = 150 + Math.floor(hash(tx, ty + 5)*90), w = 64, now = performance.now()/1000;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - w/2 - 6, y - 4, w + 12, 8);
  ctx.fillStyle = '#1a1216'; ctx.fillRect(x - w/2, y - hg + 18, w, hg - 18); ctx.fillStyle = '#120b0e'; ctx.fillRect(x + w/2 - 10, y - hg + 18, 10, hg - 18);
  for (let i=0;i<8;i++) { const cut = (i*37 + tx*5) % 18; ctx.fillStyle = '#1a1216'; ctx.fillRect(x - w/2 + i*8, y - hg + cut, 8, 20); }      // 부서진 윗면
  ctx.strokeStyle = '#6a3a22'; ctx.lineWidth = 2; ctx.beginPath(); for (let i=0;i<4;i++) { ctx.moveTo(x - 24 + i*16, y - hg + 6); ctx.lineTo(x - 24 + i*16 + 3, y - hg - 12 - (i*7)%10); } ctx.stroke();
  for (let r=0;r<Math.floor(hg/20)-1;r++) for (let c=0;c<5;c++) { const hv = hash(tx*3 + c, ty*5 + r); ctx.fillStyle = hv < 0.28 ? '#ff8a30' : '#0c0709'; ctx.fillRect(x - w/2 + 6 + c*11, y - hg + 30 + r*20, 7, 11); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15*Math.sin(now*5 + x); ctx.drawImage(glowSprite('#ff6a20'), x - 40, y - hg - 16, 80, 60); ctx.restore();
}
function pFire(x, y){
  const now = performance.now()/1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(glowSprite('#ff6a20'), x - 46, y - 56, 92, 80); ctx.restore();
  for (let j=0;j<3;j++) { const f = 0.6 + 0.4*Math.sin(now*8 + j*2 + x), hh = 26 + 14*f + j*2, bx = x + (j - 1)*10;
    ctx.fillStyle = '#ff3a10'; ctx.fillRect(bx - 6, y - hh, 12, hh); ctx.fillStyle = '#ff9a20'; ctx.fillRect(bx - 4, y - hh*0.8, 8, hh*0.8); ctx.fillStyle = '#ffe070'; ctx.fillRect(bx - 2, y - hh*0.5, 4, hh*0.5); }
  ctx.fillStyle = '#2a1e22'; ctx.fillRect(x - 18, y - 6, 36, 6);
}
function pBurntCar(x, y){
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 30, y - 3, 60, 7);
  ctx.fillStyle = '#1a1416'; ctx.fillRect(x - 28, y - 20, 56, 18); ctx.fillRect(x - 16, y - 32, 32, 14); ctx.fillStyle = '#080506'; ctx.fillRect(x - 13, y - 29, 11, 9); ctx.fillRect(x + 2, y - 29, 11, 9);
  ctx.fillStyle = '#111'; ctx.fillRect(x - 22, y - 6, 10, 8); ctx.fillRect(x + 12, y - 6, 10, 8);
  const f = 0.5 + 0.5*Math.sin(performance.now()/110 + x); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ff7a30'; ctx.fillRect(x - 6, y - 38 - f*4, 8, 8 + f*4); ctx.globalAlpha = 1;
}
function pAntenna(x, y){
  ctx.fillStyle = '#2a2224'; ctx.fillRect(x - 2, y - 120, 4, 120); ctx.fillRect(x - 10, y - 90, 20, 3); ctx.fillRect(x - 7, y - 60, 14, 3);
  ctx.fillStyle = (Math.floor(performance.now()/500) % 2) ? '#ff2a2a' : '#5a1010'; ctx.fillRect(x - 3, y - 126, 6, 6);
}
function drawShinjukuProps(x0, y0, cols, rows, ox, oy, T){
  for (let ty=y0; ty<=y0+rows+6; ty++) for (let tx=x0-2; tx<=x0+cols+2; tx++) {
    if (hash(tx, ty + 977) > 0.032) continue;
    const hh = hash(tx*7 + 1, ty*13 + 3), ax = tx*T - ox + T/2, ay = ty*T - oy + T;
    if (hh < 0.26) pRuinTower(ax, ay, tx, ty); else if (hh < 0.54) pFire(ax, ay); else if (hh < 0.70) pBurntCar(ax, ay); else if (hh < 0.86) pRubble(ax, ay); else pAntenna(ax, ay);
  }
}

/* =========================================================
   스테이지별 분위기 효과 (화면 전체)
   ========================================================= */
function drawAmbient(theme){
  const W = cv.width, H = cv.height, now = performance.now()/1000, wrapX = v => ((v % W) + W) % W, wrapY = v => ((v % H) + H) % H;
  if (theme.prop === 'temple') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,170,0.045)';
    for (let i=0;i<3;i++) { const x0 = W*(0.1 + 0.3*i) + Math.sin(now*0.3 + i)*30; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 90, 0); ctx.lineTo(x0 + 260, H); ctx.lineTo(x0 + 120, H); ctx.fill(); }
    ctx.restore();
    for (let i=0;i<26;i++) { const sp = 20 + hash(i, 71)*28; ctx.fillStyle = ['#6fcf5a', '#b8d84a', '#e8c04a'][i%3]; ctx.fillRect(wrapX(hash(i, 72)*W + now*sp*0.6 + Math.sin(now*1.3 + i)*14), wrapY(hash(i, 73)*H + now*sp*1.1), 4, 3); }
  } else if (theme.prop === 'shibuya') {
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,60,160,0.08)'); g.addColorStop(1, 'rgba(40,220,255,0.08)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6,6,28,0.2)'; ctx.fillRect(0, 0, W, H);                                  // 帳이 내려앉아 어두워진 하늘
    const tg = ctx.createLinearGradient(0, 0, 0, H*0.28); tg.addColorStop(0, 'rgba(0,0,10,0.6)'); tg.addColorStop(1, 'rgba(0,0,10,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, H*0.28);
    ctx.strokeStyle = 'rgba(120,140,255,0.08)'; ctx.lineWidth = 1; ctx.beginPath();                // 장막의 결
    for (let i=0;i<40;i++) { const x = wrapX(hash(i, 61)*W + now*8*(hash(i, 62) - 0.5)); ctx.moveTo(x, 0); ctx.lineTo(x + 10*Math.sin(now + i), H); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(170,200,255,0.28)'; ctx.beginPath();
    for (let i=0;i<90;i++) { const x = wrapX(hash(i, 51)*W + now*60), y = wrapY(hash(i, 52)*H + now*(700 + hash(i, 53)*300)); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
    ctx.stroke();
  } else if (theme.prop === 'colony') {
    ctx.fillStyle = 'rgba(255,140,60,0.05)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H*0.5, 0, H); g.addColorStop(0, 'rgba(255,110,40,0)'); g.addColorStop(1, 'rgba(255,110,40,0.13)'); ctx.fillStyle = g; ctx.fillRect(0, H*0.5, W, H*0.5);
    ctx.fillStyle = 'rgba(210,170,120,0.35)';
    for (let i=0;i<40;i++) ctx.fillRect(wrapX(hash(i, 81)*W + now*(15 + hash(i, 82)*20)), wrapY(hash(i, 83)*H + Math.sin(now + i)*12 - now*4), 2, 2);
  } else if (theme.prop === 'shinjuku') {
    ctx.fillStyle = 'rgba(60,0,10,0.14)'; ctx.fillRect(0, 0, W, H);
    const mx0 = W*0.82, my0 = H*0.16;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glowSprite('#ff2a2a'), mx0 - 110, my0 - 110, 220, 220); ctx.restore();
    ctx.fillStyle = 'rgba(200,20,20,0.6)'; ctx.beginPath(); ctx.arc(mx0, my0, 34, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(30,0,4,0.7)'; ctx.beginPath(); ctx.arc(mx0 + 11, my0 - 5, 30, 0, 7); ctx.fill();   // 초승달 모양의 붉은 달
    ctx.fillStyle = 'rgba(150,150,160,0.5)';
    for (let i=0;i<45;i++) { const sp = 25 + hash(i, 91)*30; ctx.fillRect(wrapX(hash(i, 92)*W + now*sp*0.3), wrapY(hash(i, 93)*H + now*sp), 3, 3); }   // 떨어지는 재
    for (let i=0;i<22;i++) { ctx.fillStyle = 'rgba(255,' + (110 + (i%3)*40) + ',40,0.8)'; ctx.fillRect(wrapX(hash(i, 94)*W + Math.sin(now*1.5 + i)*16), wrapY(hash(i, 95)*H - now*(30 + hash(i, 96)*30)), 2, 3); }   // 솟는 불씨
  }
}

/* =========================================================
   장비 착용 모습: 무기(손) / 방어구(어깨·가슴·허리) / 부적(떠다님) / 세트 오라(발밑)
   ========================================================= */
const CHARM_COL = { spd:'#6fe8ff', xp:'#7ec8ff', cd:'#40e0d0', gold:'#ffd86b', mag:'#c070ff', regen:'#6fe08a' };
const SET_COL = { koryu:'#ffb347', shibuya:'#ff3ea0', malev:'#ff4d6d' };
function gearVisInit(){
  const gv = {};
  for (const sl of ['weapon', 'armor', 'charm']) { const it = save.gear.find(q => q.id === (save.equipped || {})[sl]); if (it) gv[sl] = it; }
  X.gv = gv; const sc = setCounts(); let best = null;
  for (const id in sc) if (sc[id] >= 2 && (!best || sc[id] > best.n)) best = { id, n:sc[id] };
  X.gvSet = best;
}
function drawWeapon(it, atk){
  if (typeof drawWeaponArt === 'function' && drawWeaponArt(it, atk)) return;   // 무기 그림 (fx-sheets.js)
  const gr = GRADES[it.grade], nm = it.name || '';
  const type = /창/.test(nm) ? 'spear' : /모/.test(nm) ? 'halberd' : /단검/.test(nm) ? 'dagger' : 'blade';
  const wood = /목검/.test(nm), steel = wood ? '#b0814e' : (type === 'halberd' ? '#ecdca4' : '#d4dcec');
  const L = type === 'spear' ? 36 : type === 'halberd' ? 32 : type === 'dagger' ? 11 : 24;
  const hx = atk ? 21 : 12, hy = atk ? 5 : 23, ang = atk ? Math.PI/2 - 0.15 : 0.55;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  if (it.grade >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + 0.15*Math.sin(performance.now()/160); ctx.drawImage(glowSprite(gr.col), -16, -L - 16, 32, L + 32); ctx.restore(); }
  ctx.fillStyle = '#0b0b14'; ctx.fillRect(-4, -L - 9, 8, L + 15);
  ctx.fillStyle = '#3a2418'; ctx.fillRect(-2, -4, 4, 9);
  if (type === 'spear' || type === 'halberd') {
    ctx.fillStyle = type === 'halberd' ? '#8a6a30' : '#5a4030'; ctx.fillRect(-1, -L, 2, L);
    ctx.fillStyle = steel; ctx.fillRect(-3, -L - 8, 6, 9); if (type === 'halberd') { ctx.fillStyle = '#0b0b14'; ctx.fillRect(2, -L - 7, 8, 10); ctx.fillStyle = steel; ctx.fillRect(3, -L - 6, 6, 8); }
  } else {
    ctx.fillStyle = gr.col; ctx.fillRect(-5, -6, 10, 3); ctx.fillStyle = steel; ctx.fillRect(-2, -L - 6, 4, L); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -L - 6, 1, L - 2);
  }
  ctx.restore();
}
function drawGearOverlay(domOn, atk){
  if (!X || !X.gv) return;
  const gv = X.gv, now = performance.now()/1000;
  if (gv.armor && !(typeof sheetReady === 'function' && sheetReady(curChar))) {   // 그림 시트 캐릭터는 옷이 이미 그려져 있어 어깨·허리 덧칠을 안 한다 (방어구는 세트 기운으로 표시)
    const gr = GRADES[gv.armor.grade];
    ctx.save(); ctx.globalAlpha = 0.32; ctx.fillStyle = gr.col; ctx.fillRect(-10, 6, 20, 16); ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0b14'; ctx.fillRect(-15, 3, 9, 7); ctx.fillRect(6, 3, 9, 7);
    ctx.fillStyle = gr.col; ctx.fillRect(-14, 4, 7, 5); ctx.fillRect(7, 4, 7, 5);
    ctx.fillStyle = '#23232e'; ctx.fillRect(-10, 18, 20, 2); ctx.fillStyle = '#e8c24a'; ctx.fillRect(-2, 17, 4, 4);
    if (gv.armor.grade >= 3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15*Math.sin(now*4); ctx.fillStyle = gr.col; ctx.fillRect(-10, 6, 20, 2); ctx.fillRect(-10, 12, 20, 1); }
    ctx.restore();
  }
  if (gv.weapon && !domOn) drawWeapon(gv.weapon, atk);
  if (gv.charm) {
    const gr = GRADES[gv.charm.grade], col = CHARM_COL[CHARM_TYPES[gv.charm.ct || 0].k] || gr.col, bob = Math.sin(now*3)*3;
    ctx.save(); ctx.translate(-30, -30 + bob);   // 왼쪽 어깨 위에 떠 있음 (펫에 가리지 않게)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(glowSprite(col), -14, -14, 28, 28); ctx.restore();
    if (!(typeof drawCharmArt === 'function' && drawCharmArt(gv.charm))) { ctx.fillStyle = '#0b0b14'; ctx.fillRect(-4, -10, 8, 14); ctx.fillStyle = '#f4ecd0'; ctx.fillRect(-3, -9, 6, 12); ctx.fillStyle = col; ctx.fillRect(-2, -7, 4, 3); ctx.fillRect(-2, -2, 4, 2); }
    ctx.restore();
  }
}
function drawGearAura(){
  if (!X || !X.gvSet) return;
  const col = SET_COL[X.gvSet.id] || '#ffffff', now = performance.now()/1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + 0.1*Math.sin(now*3); ctx.drawImage(glowSprite(col), P.x - 48, P.y + 6, 96, 48);
  if (X.gvSet.n >= 3) { ctx.globalAlpha = 0.8; ctx.fillStyle = col; for (let i=0;i<3;i++) { const a = now*2.2 + i*2.094; ctx.fillRect(P.x + Math.cos(a)*34 - 2, P.y + 8 + Math.sin(a)*12 - 2 - ((now*14 + i*5) % 10), 4, 4); } }
  ctx.restore();
}
const _dEW10 = drawExtrasWorld;
drawExtrasWorld = function(){ drawGearAura(); _dEW10(); };
const _start10 = start;
start = function(){ _start10(); gearVisInit(); };
