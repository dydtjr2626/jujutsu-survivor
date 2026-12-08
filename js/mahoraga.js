/* =========================================================
   mahoraga.js — 메구미 궁극기 「八握剣異戒神将魔虚羅」
   10초간 마허라가 퇴마의 검으로 싸우고, 2초마다 법륜이 돌며(적응) 강해진다.
   (대신 메구미는 궁극기 충전이 느리다 → ultimate.js 의 ULT_CHARGE)
   ========================================================= */
const MAHO = { dur:16, atkEvery:0.4, turnEvery:2.5, maxTurn:5, perTurn:0.3, radius:210, bossMul:0.8 };

/* ---------- 도트 스프라이트 (애니 설정화 기준) ----------
   긴 팔다리의 역삼각형 근육질 / 눈 자리의 두 쌍 깃날개 / 이를 드러낸 입 / 머리 뒤의 마디진 꼬리
   검은 구슬 목걸이 / 오른팔 붕대 + 퇴마의 검 / 짙은 하카마 + 늘어진 회색 허리띠 / 맨발과 발목 고리 */
function mahoragaRows(layer = 'all'){
  const W = 84, H = 104;
  const g = Array.from({ length:H }, () => Array(W).fill('.'));
  let part = 'body';                              // 'body' = 몸 / 'armL' = 검 든 팔(어깨에서 따로 돌아간다)
  const put = (x, y, ch) => { if (layer !== 'all' && layer !== part) return; if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = ch; };
  const line = (x0, y0, x1, y1, ch) => { const n = Math.ceil(Math.max(Math.abs(x1-x0), Math.abs(y1-y0))) || 1; for (let i=0;i<=n;i++) put(Math.round(x0 + (x1-x0)*i/n), Math.round(y0 + (y1-y0)*i/n), ch); };
  const path = (pts, ch) => { for (let i=1;i<pts.length;i++) line(...pts[i-1], ...pts[i], ch); };
  // 다각형 채우기. edge 를 주면 테두리를 둘러 부위가 구분되게 한다
  const poly = (pts, ch, edge = 'o') => {
    for (let y=0;y<H;y++) {
      const xs = [];
      for (let i=0;i<pts.length;i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i+1) % pts.length]; if ((ay <= y) !== (by <= y)) xs.push(ax + (y-ay)*(bx-ax)/(by-ay)); }
      xs.sort((a, b) => a - b);
      for (let i=0;i+1<xs.length;i+=2) for (let x=Math.ceil(xs[i]);x<=Math.floor(xs[i+1]);x++) put(x, y, ch);
    }
    if (edge) path(pts.concat([pts[0]]), edge);
  };
  const C = 40;                                   // 몸의 중심선
  const mir = pts => pts.map(([x, y]) => [2*C - x, y]);
  const both = (pts, ch, edge) => { poly(pts, ch, edge); poly(mir(pts), ch, edge); };

  // 1) 머리 뒤에서 솟아 휘어지는 마디진 꼬리
  const disc = (cx, cy, r, ch) => { for (let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++) for (let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++) if ((x-cx)**2 + (y-cy)**2 <= r*r) put(x, y, ch); };
  const bez = t => { const u = 1-t; return [u*u*u*45 + 3*u*u*t*68 + 3*u*t*t*86 + t*t*t*72, u*u*u*20 + 3*u*u*t*23 + 3*u*t*t*32 + t*t*t*52]; };
  for (let i=0;i<=80;i++) { const t = i/80, [x, y] = bez(t); disc(x, y, 3.2 - 2.4*t, 's'); }
  for (let i=4;i<=72;i+=6) {                       // 마디
    const t = i/80, [x, y] = bez(t), [x2, y2] = bez(t + 0.01), L = Math.hypot(x2-x, y2-y) || 1, nx = -(y2-y)/L, ny = (x2-x)/L, r = 3.2 - 2.4*t;
    line(x - nx*r, y - ny*r, x + nx*r, y + ny*r, 'S');
  }

  // 2) 다리: 종아리 + 발목 고리 + 맨발
  both([[27,76],[36,76],[35,86],[33,93],[34,96],[28,96],[28,93],[26,85]], 's');
  both([[27,80],[29,82],[29,92],[28,93],[26,85]], 'S', null);
  both([[27,95],[35,95],[37,99],[37,102],[23,102],[22,100],[25,98]], 's');
  for (const x of [26, 29, 32]) { line(x, 100, x, 102, 'o'); line(2*C-x, 100, 2*C-x, 102, 'o'); }
  both([[26,93],[35,93],[35,95],[26,95]], 'k');

  // 3) 하카마 (허리에서 정강이까지, 주름과 해진 밑단)
  poly([[30,52],[50,52],[55,64],[58,81],[52,79],[49,83],[44,78],[42,66],[40,64],[38,66],[36,78],[31,83],[28,79],[22,81],[25,64]], 'p');
  for (const [a, b, c, d] of [[31,57,26,79],[34,60,31,80],[37,58,36,75]]) { line(a, b, c, d, 'P'); line(2*C-a, b, 2*C-c, d, 'P'); line(a-1, b+2, c-1, d, 'q'); line(2*C-a+1, b+2, 2*C-c+1, d, 'q'); }

  // 4) 몸통: 넓은 어깨에서 좁은 허리로
  poly([[33,21],[47,21],[54,23],[57,28],[53,35],[50,43],[48,52],[32,52],[30,43],[27,35],[23,28],[26,23]], 's');
  both([[28,35],[31,38],[32,46],[34,52],[32,52],[30,43]], 'S', null);        // 옆구리 그늘
  path([[29,32],[32,35],[36,36],[39,34]], 'S'); path(mir([[29,32],[32,35],[36,36],[39,34]]), 'S');   // 가슴 근육 아래선
  path([[31,36],[35,37],[38,36]], 'S'); path(mir([[31,36],[35,37],[38,36]]), 'S');
  line(C, 25, C, 50, 'S');
  for (const y of [39, 43, 47]) { path([[35,y],[37,y+1],[39,y]], 'S'); path([[41,y],[43,y+1],[45,y]], 'S'); }
  path([[33,38],[34,44],[35,50]], 'S'); path([[47,38],[46,44],[45,50]], 'S');
  both([[33,21],[36,18],[38,24],[31,24]], 'S', null);                         // 승모근

  // 5) 팔: 어깨 + 화면 오른쪽 팔은 몸에 붙이고, 검 든 왼쪽 팔은 별도 레이어(어깨를 축으로 휘두른다)
  both([[26,22],[22,23],[18,27],[17,33],[20,35],[24,33],[28,28],[29,23]], 's');
  const UP = [[18,32],[24,32],[23,38],[19,45],[14,44],[15,37]], HL = [[19,34],[21,37],[19,42],[16,41]], FORE = [[14,43],[20,44],[18,52],[15,60],[10,59],[11,51]];
  poly(mir(UP), 's'); poly(mir(HL), 'l', null); poly(mir(FORE), 's');
  path(mir([[24,33],[22,38],[19,44]]), 'S');
  poly(mir([[10,58],[16,59],[15,62],[9,61]]), 'k'); poly(mir([[9,62],[15,62],[16,67],[13,70],[9,69],[8,65]]), 's');
  for (const y of [65, 67]) line(2*C-13, y, 2*C-10, y, 'S');
  part = 'armL';
  poly(UP, 's'); poly(HL, 'l', null); poly(FORE, 's');
  path([[24,33],[22,38],[19,44]], 'S');
  poly([[14,44],[20,45],[18,53],[15,60],[10,59],[11,51]], 'b');                                   // 붕대
  for (const [a, b, c, d] of [[13,47,19,50],[12,51,18,54],[11,55,16,57],[14,45,19,47]]) line(a, b, c, d, 'B');
  poly([[10,58],[16,59],[15,62],[9,61]], 'k'); poly([[9,62],[15,62],[16,67],[13,70],[9,69],[8,65]], 's');   // 손목 고리 + 주먹
  for (const y of [65, 67]) line(10, y, 13, y, 'S');
  poly([[9,69],[13,68],[6,90],[1,101],[3,89]], 'm');                                              // 퇴마의 검
  line(10, 70, 3, 95, 'w');
  poly([[7,67],[16,65],[16,68],[8,70]], 'k');
  part = 'body';

  // 6) 허리띠 + 늘어진 천
  poly([[31,50],[49,50],[50,56],[30,56]], 'c');
  line(32, 53, 48, 53, 'C');
  poly([[37,50],[43,50],[44,55],[36,55]], 'p');
  poly([[37,55],[44,55],[46,68],[45,78],[42,73],[39,76],[38,66]], 'c');
  line(41, 58, 43, 72, 'C'); line(39, 59, 40, 70, 'C');

  // 7) 검은 구슬 목걸이
  path([[31,24],[33,27],[36,29],[40,30],[44,29],[47,27],[49,24]], 'k');
  for (const [x, y, n] of [[32,27,2],[36,30,3],[40,31,4],[44,30,3],[48,27,2]]) for (let i=0;i<n;i++) put(x, y+i, 'k');
  for (const [x, y] of [[33,27],[36,29],[40,30],[44,29],[47,27]]) { put(x, y-1, 'k'); put(x, y, 'P'); }

  // 8) 목 + 머리: 눈 없이 매끈하게 솟은 긴 두건 모양 머리 + 작고 가지런한 이빨 (참고 그림 기준)
  poly([[35,18],[45,18],[46,25],[40,28],[34,25]], 'S');
  poly([[40,2],[44,3],[46,7],[46,12],[45,17],[44,22],[42,26],[38,26],[36,22],[35,17],[34,12],[34,7],[36,3]], 's');
  for (const x of [38, 40, 42]) path([[x,3],[x,9]], 'S');                                     // 이마의 세로 주름
  both([[35,13],[36,16],[37,20],[36,19]], 'S', null);                                        // 볼 패임
  path([[37,24],[40,25],[43,24]], 'S');                                                       // 턱선
  // 눈 자리: 감긴 눈두덩 (깃날개가 여기서 뻗는다)
  disc(36, 11, 2.2, 'S'); disc(44, 11, 2.2, 'S'); put(36, 11, 'k'); put(44, 11, 'k');
  put(40, 14, 'S'); put(40, 15, 'S');                                                         // 콧구멍
  // 이를 드러낸 작은 입
  poly([[36,18],[44,18],[44,23],[36,23]], 'k', null);
  for (let x=37;x<=43;x++) { put(x, 19, 'w'); put(x, 20, 'w'); put(x, 22, 'w'); }
  for (const x of [38, 40, 42]) { put(x, 19, 'S'); put(x, 20, 'S'); put(x, 22, 'S'); }
  // 눈 자리에서 뻗는 두 쌍의 긴 깃날개: 끝 쪽에 톱니 깃
  const feather = (rx, ry, tx, ty, w) => {
    const dx = tx-rx, dy = ty-ry, L = Math.hypot(dx, dy), ux = dx/L, uy = dy/L, px = -uy, py = ux;
    for (const f of [1, -1]) {
      const X = x => f > 0 ? x : 2*C - x;
      const mx = rx + dx*0.4, my = ry + dy*0.4;
      poly([[X(rx), ry], [X(mx + px*w), my + py*w], [X(tx), ty], [X(mx - px*w), my - py*w]], 'w', 'G');
      line(X(rx + dx*0.1), ry + dy*0.1, X(tx - dx*0.15), ty - dy*0.15, 'G');
      for (let k=0, t=0.55; t<0.92; t+=0.12, k++) { const sg = k % 2 ? 1 : -1, x = rx + dx*t, y = ry + dy*t, e = w*(1 - (t-0.4)*1.2); put(Math.round(X(x + px*(e+1)*sg)), Math.round(y + py*(e+1)*sg), 'G'); }
    }
  };
  feather(35, 10, 13, 3, 2.4);  feather(35, 12, 1, 10, 2.6);                                    // 위쪽·아래쪽 한 쌍씩

  // 자동 외곽선
  const o = g.map(r => r.slice());
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (g[y][x] === '.') {
    if ((y>0 && g[y-1][x] !== '.') || (y<H-1 && g[y+1][x] !== '.') || (x>0 && g[y][x-1] !== '.') || (x<W-1 && g[y][x+1] !== '.')) o[y][x] = 'o';
  }
  return o.map(r => r.join(''));
}
const MAHO_PAL = { o:'#23232f', l:'#eceef2', s:'#d3d6de', S:'#9a9fb0', w:'#fbfcff', G:'#adb3c4', k:'#14141c', p:'#25303a', P:'#3d4d59', q:'#161d24',
                   c:'#b4b5be', C:'#7c7e8b', b:'#8d8b92', B:'#5b5962', m:'#6d7383' };
const mahoLayer = layer => { const sp = spriteSet(mahoragaRows(layer), MAHO_PAL, 2); sp.n = outlined(sp.n, 2, '#0b0b14'); sp.w += 4; sp.h += 4; return sp; };
const MAHO_SPR = mahoLayer('all');                 // 컷인용 (통짜)
const MAHO_BODY = mahoLayer('body'), MAHO_ARM = mahoLayer('armL');
const MAHO_PIV = { x:22*2 + 2, y:31*2 + 2 };      // 검 든 팔의 어깨 관절 (그림 안 좌표)
const MAHO_LEAN = 0;         // 몸을 기울이는 각도 (0 = 안 기울임)
const MAHO_HEAD_X = -4;     // 몸 중심선이 그림 중앙보다 왼쪽 (꼬리 때문)

/* 머리 위 팔각 법륜 */
function drawWheel(x, y, r, rot){
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.45);
  const spoke = (col, lw) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(0, 0, r*0.74, 0, 7); ctx.stroke();
    for (let i=0;i<8;i++) { const a = rot + i*Math.PI/4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); ctx.stroke(); }
  };
  spoke('#1c1408', 10); spoke('#9a7420', 7);
  ctx.translate(0, -4); spoke('#d8ac38', 3); ctx.translate(0, 4);
  for (let i=0;i<8;i++) {
    const a = rot + i*Math.PI/4, kx = Math.cos(a)*r, ky = Math.sin(a)*r;
    ctx.save(); ctx.translate(kx, ky); ctx.scale(1, 1/0.45);          // 구슬은 둥글게
    circle(0, 0, 5, '#1c1408'); circle(0, 0, 3.8, '#b8902c'); circle(-1, -1.2, 1.6, '#ffe48a');
    ctx.restore();
  }
  circle(0, 0, 8, '#1c1408'); circle(0, 0, 6, '#d8ac38');
  ctx.restore();
}

/* ---------- 소환 / 전투 ---------- */
function summonMahoraga(L){
  X.maho = { x:P.x - 110*P.face, y:P.y - 55, dir:P.face, L, t:0, atk:0.4, turn:0, rot:0, swing:0, a:0, th:0.05, wind:0, pending:false };
  P.cast = 1.0; X.castSeen = true;            // 컷인 슬로모션 (영역전개 통계에는 집계하지 않음)
  bub('후루베 유라유라', 2.0); sfx('domain'); SHAKE = 16;
  ringFx(X.maho.x, X.maho.y, 20, 220, '#ffffff', 0.8, 8);
}

function mahoragaUpdate(dt){
  const m = X.maho;
  m.t += dt; m.swing = Math.max(0, m.swing - dt);
  if (m.t >= MAHO.dur) { ringFx(m.x, m.y, 10, 160, '#8a8ad0', 0.5, 6); X.maho = null; return; }

  // 적응: 법륜이 한 칸 돌 때마다 피해 증가
  if (m.turn < MAHO.maxTurn && m.t >= MAHO.turnEvery*(m.turn + 1)) {
    m.turn++; sfx('level'); SHAKE = Math.max(SHAKE, 8);
    ringFx(m.x, m.y - 110, 10, 90, '#ffd24a', 0.5, 5);
    addText(m.x, m.y - 140, '적응 ' + m.turn + '단계', '#ffd24a');
  }
  m.rot += (m.turn*Math.PI/4 - m.rot) * Math.min(1, dt*10);

  // 이동: 플레이어 주변의 적에게 돌진, 없으면 곁을 지킨다
  const tg = nearest(P.x, P.y, 420);
  const gx = tg ? tg.x : P.x - 110*P.face, gy = tg ? tg.y : P.y - 55;
  const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) || 1, keep = tg ? 70 : 4;
  if (d > keep) { const st = Math.min(380*dt, d - keep); m.x += dx/d*st; m.y += dy/d*st; }
  if (Math.abs(dx) > 4) m.dir = dx > 0 ? 1 : -1;

  // 퇴마의 검: 예비(팔을 치켜든다 0.2초) → 휘두름(0.3초, 중간에 피해가 들어간다) → 잠깐 쉼
  const easeOut = x => 1 - (1 - x)*(1 - x);
  if (m.swing > 0) {
    const p = 1 - m.swing/MAHO_SW;
    m.th = 2.7 + (-0.8 - 2.7)*Math.min(1, Math.pow(p/0.8, 1.7));
    if (m.pending && p >= 0.4) {
      m.pending = false;
      const dmg = (140 + 11*m.L) * (1 + MAHO.perTurn*m.turn);
      for (const e of enemies) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < MAHO.radius + TYPES[e.type].r) hurt(e, dmg*(TYPES[e.type].boss ? MAHO.bossMul : 1), '#e8f4ff');
      sfx('slash'); SHAKE = Math.max(SHAKE, 5);
    }
    return;
  }
  m.atk -= dt;
  const near = nearest(m.x, m.y, MAHO.radius);
  if (!near) { m.wind = 0; m.th += (0.05 - m.th)*Math.min(1, dt*8); if (m.atk < 0.1) m.atk = 0.1; return; }
  if (m.atk > 0) {
    m.wind = Math.max(0, 1 - m.atk/0.2);
    m.th = m.wind > 0 ? 2.7*easeOut(m.wind) : m.th + (0.05 - m.th)*Math.min(1, dt*8);
    return;
  }
  m.atk = MAHO.atkEvery; m.swing = MAHO_SW; m.pending = true; m.wind = 0; m.a = Math.atan2(near.y - m.y, near.x - m.x);
  if (Math.abs(near.x - m.x) > 4) m.dir = near.x > m.x ? 1 : -1;
}
const MAHO_SW = 0.3;

/* ---------- 그리기 ---------- */
/* ---------- 도트 시트 (assets/mahoraga.png) ----------
   6장: 0 기본 / 1 기본(검 내림) / 2 팔 치켜듦(예비) / 3 검을 가슴 앞으로(내려치기 시작) / 4 검을 뻗음(타격) / 5 휘두른 뒤
   시트가 없거나 못 읽으면 위의 코드로 그린 도트(MAHO_BODY/ARM)로 대신한다 */
const MAHO_IMG = typeof Image === 'function' ? new Image() : null;
if (MAHO_IMG) MAHO_IMG.src = 'assets/mahoraga.png';
const mahoReady = () => !!MAHO_IMG && MAHO_IMG.complete && MAHO_IMG.naturalWidth > 0;
const MAHO_FR = { w:207, h:230, ax:82, ay:229,                                  // 한 칸 크기 / 발 중심(기준점)
  head:[[180,43],[182,56],[179,67],[178,60],[190,70],[176,60]].map(([x, y]) => [x*0.46, y*0.46]) };   // 칸마다 머리 꼭대기 (고리 위치)
const MAHO_FEET = 108;                                                           // 몸 중심(m.y)에서 발까지
function mahoFrame(m){
  if (m.swing > 0) { const p = 1 - m.swing/MAHO_SW; return p < 0.3 ? 3 : p < 0.65 ? 4 : 5; }
  if (m.wind > 0.05) return 2;
  return Math.floor(performance.now()/450) % 2;
}
function drawMahoFrame(fi, x, y, dir, alpha){
  const f = MAHO_FR; ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir, 1);
  ctx.drawImage(MAHO_IMG, fi*f.w, 0, f.w, f.h, -f.ax, -f.ay, f.w, f.h); ctx.restore();
}
function drawMahoSheet(m, fade, bob){
  const fi = mahoFrame(m), f = MAHO_FR, fy = m.y + MAHO_FEET + bob;
  if (m.swing > 0 && fi >= 4) drawMahoFrame(fi - 1, m.x, fy, m.dir, fade*0.3);          // 휘두르는 순간의 잔상
  drawMahoFrame(fi, m.x, fy, m.dir, fade);
  const [hx, hy] = f.head[fi];
  drawWheel(m.x + m.dir*(hx - f.ax), fy + (hy - f.ay) - 26, 46, m.rot);
}

function drawMahoraga(){
  const m = X && X.maho;
  if (!m) return;
  const s = MAHO_SPR, now = performance.now()/1000, bob = Math.round(Math.sin(now*4)*2);
  const rise = Math.min(1, m.t*6), fade = Math.min(1, (MAHO.dur - m.t)*2);
  ctx.save(); ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(10,8,30,0.55)'; ctx.beginPath(); ctx.ellipse(m.x, m.y + (mahoReady() ? MAHO_FEET - 4 : s.h*0.47), 58*rise, 14*rise, 0, 0, 7); ctx.fill();
  if (mahoReady()) drawMahoSheet(m, fade, bob); else {
  // 몸(검 든 팔 제외) + 검 든 팔을 어깨 관절에서 돌려 그린다. 휘두르기 전엔 몸을 젖히고, 휘두를 땐 목표 쪽으로 뻗는다
  const tf = Math.cos(m.a) >= 0 ? 1 : -1;
  const wind = m.swing > 0 ? 0 : (m.wind || 0), hitP = m.swing > 0 ? 1 - m.swing/MAHO_SW : 0, hk = Math.sin(Math.min(1, hitP/0.8)*Math.PI), ww = wind*wind;
  const fy = s.h*0.45, ang = MAHO_LEAN*m.dir + (-0.08*ww + 0.14*hk)*tf, px = Math.round(m.x + (-5*ww + 14*hk)*tf), py = Math.round(m.y + bob + fy);
  const sqx = 1 + 0.04*ww - 0.05*hk, sqy = 1 - 0.05*ww + 0.06*hk;
  const pivX = MAHO_PIV.x - s.w/2, pivY = MAHO_PIV.y - s.h/2 - fy;
  const armAt = (th, al) => { ctx.save(); if (al) ctx.globalAlpha = al; ctx.translate(pivX, pivY); ctx.rotate(th); ctx.drawImage(MAHO_ARM.n, -MAHO_PIV.x, -MAHO_PIV.y); ctx.restore(); };
  if (m.swing > 0) for (let i=1;i<=3;i++) {                                  // 휘두르는 팔의 잔상 (이전 각도)
    const pp = Math.max(0, hitP - i*0.07), th = pp <= 0 ? 2.7 : 2.7 + (-0.8 - 2.7)*Math.min(1, Math.pow(pp/0.8, 1.7));
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.scale(m.dir*sqx, sqy); armAt(th, fade*0.22/i); ctx.restore();
  }
  ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.scale(m.dir*sqx, sqy);
  ctx.drawImage(MAHO_BODY.n, -s.w/2, -fy - s.h/2); armAt(m.th, 0);
  ctx.restore();
  const hx = MAHO_HEAD_X*m.dir, hy = -fy - s.h/2 - 20;
  drawWheel(px + hx*Math.cos(ang) - hy*Math.sin(ang), py + hx*Math.sin(ang) + hy*Math.cos(ang), 50, m.rot);
  }
  if (m.swing > 0 && m.swing < MAHO_SW*0.65) { // 검격 궤적 (내려치는 순간)
    const k = 1 - m.swing/(MAHO_SW*0.65), a0 = m.a - 1.5 + 2*k;
    ctx.globalAlpha = fade*(1 - k*0.7);
    ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(m.x, m.y, MAHO.radius*0.8, a0 - 0.9, a0 + 0.9); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(m.x, m.y, MAHO.radius*0.86, a0 - 0.7, a0 + 0.9); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawMahoragaCutin(){
  const W = cv.width, H = cv.height, cy = H/2, c = 1 - P.cast, slide = Math.min(1, c*5), bandH = 250;
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,16,0.92)'; ctx.fillRect(0, cy - bandH/2, W*slide, bandH);
  ctx.fillStyle = '#8a8ad0'; ctx.fillRect(0, cy - bandH/2 - 4, W*slide, 4); ctx.fillRect(0, cy + bandH/2, W*slide, 4);
  const s = MAHO_SPR, sc = 0.98, px = W*0.27 - (1 - slide)*220;
  if (mahoReady()) {                                   // 시트: 팔을 치켜든 칸을 쓴다
    const fr = MAHO_FR, fi = 2, fyc = cy + 112;
    drawMahoFrame(fi, px, fyc, 1, 1);
    drawWheel(px + (fr.head[fi][0] - fr.ax), fyc + (fr.head[fi][1] - fr.ay) - 26, 46, c*Math.PI/2);
  } else {
  const fy = s.h*sc*0.45, bx = px, by = cy + 12 + fy, a = MAHO_LEAN, hx = MAHO_HEAD_X*sc, hy = -fy - s.h*sc/2 - 8;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(a); ctx.drawImage(s.n, -s.w*sc/2, -fy - s.h*sc/2, s.w*sc, s.h*sc); ctx.restore();
  drawWheel(bx + hx*Math.cos(a) - hy*Math.sin(a), by + hx*Math.sin(a) + hy*Math.cos(a), 50, c*Math.PI/2);
  }
  ctx.globalAlpha = Math.min(1, Math.max(0, (c - 0.15)*5)); ctx.textAlign = 'center'; ctx.shadowColor = '#8a8ad0'; ctx.shadowBlur = 22;
  ctx.font = 'bold 34px ' + UI_FONT; ctx.fillStyle = '#ffffff'; ctx.fillText('布瑠部由良由良', W*0.64, cy - 30);
  ctx.font = 'bold 80px ' + UI_FONT; ctx.fillStyle = '#ffe890'; ctx.fillText('魔虚羅', W*0.64, cy + 60);
  ctx.restore();
  if (c < 0.12) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - c/0.12) + ')'; ctx.fillRect(0, 0, W, H); }
}

/* ---------- 래핑 ---------- */
const _startMaho = start;
start = function(){ _startMaho(); X.maho = null; };
const _useUltMaho = useUlt;
useUlt = function(){ if (X && X.maho) return; _useUltMaho(); };      // 마허라가 있는 동안에는 다시 부를 수 없다
const _updateMaho = update;
update = function(dt){
  _updateMaho(dt);
  if (state === 'play' && X && X.maho) mahoragaUpdate(dt);
};
const _dEWMaho = drawExtrasWorld;
drawExtrasWorld = function(){ _dEWMaho(); drawMahoraga(); };
const _drawMaho = draw;
draw = function(){
  _drawMaho();
  if (X && X.maho && X.maho.t < 0.3 && P.cast > 0 && (state === 'play' || state === 'pause')) drawMahoragaCutin();
};

/* ---------- 진단 표시 (F2) : 시간 / 주령 수 / 프레임 / 화면 크기 ---------- */
let diagOn = false, diagFps = 0, diagN = 0, diagT = performance.now();
addEventListener('keydown', e => { if (e.code === 'F2' && !e.repeat) { diagOn = !diagOn; e.preventDefault(); } });
const _drawDiag = draw;
draw = function(){
  _drawDiag();
  diagN++; const now = performance.now(); if (now - diagT >= 1000) { diagFps = Math.round(diagN*1000/(now - diagT)); diagN = 0; diagT = now; }
  if (!diagOn) return;
  const live = typeof enemies !== 'undefined' ? enemies.filter(e => !e.dead).length : -1, near = typeof enemies !== 'undefined' && P ? enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 450).length : -1;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(4, 40, 330, 20);
  ctx.fillStyle = '#7fff7f'; ctx.font = '12px ' + UI_FONT; ctx.textAlign = 'left';
  ctx.fillText('state=' + state + ' t=' + (typeof t === 'number' ? t.toFixed(1) : '?') + ' 주령=' + live + ' (근처 ' + near + ') fps=' + diagFps + ' ' + cv.width + 'x' + cv.height, 8, 54);
  ctx.restore();
};
