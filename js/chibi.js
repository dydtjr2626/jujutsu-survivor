/* =========================================================
   chibi.js — 도트 치비 캐릭터 (참고 이미지 스타일: 큰 머리 + 검은 외곽선)
   도형으로 그린 뒤 자동으로 1px 외곽선을 둘러 스프라이트를 만든다.
   ========================================================= */
const EYE = { x:6, y:-3 };      // 눈 위치 (스프라이트 중심 기준 px) — 육안 이펙트용

const CHAR_ORDER = ['gojo', 'itadori', 'megumi', 'nobara', 'nanami', 'inumaki'];
const CHARS = {
  gojo: { id:'gojo', name:'고죠 사토루', cost:0, line:'최강이 왔다고~',
    desc:'최강의 주술사. 赫·蒼·茈·무하한·무량공처를 모두 다룬다.',
    hair:'#f7f9ff', hairS:'#b8a6ee', skin:'#f7d9c4', eye:'#4fc3ff', jacket:'#4a2a8a', jacketS:'#341f68', collar:'#5f3cb0', pants:'#33206a',
    style:'gojo_crown', blind:true, bangShade:true, nobtn:true, hp:1.0, spd:1.0, atk:1.0, mag:1.0, xp:1.0,
    startLv:{ red:1 }, techs:['red','blue','purple','domain','inf','eyes'], evoReq:{ red:4, blue:4 },
    evo:{ name:'허식 「茈」 · 극', desc:'茈의 범위·피해 x1.5, 쿨타임 -30%' } },
  itadori: { id:'itadori', name:'이타도리 유지', cost:600, line:'간다!',
    desc:'체력과 이동속도가 높은 근접 파이터. 흑섬으로 주변을 박살낸다.',
    hair:'#e89aa8', hairS:'#c97a8c', skin:'#f7d9c4', eye:'#c08a2a', jacket:'#233a8c', jacketS:'#182a6c', collar:'#2c46a8', pants:'#1c2c70', hood:true,
    style:'spiky_short', hp:1.3, spd:1.08, atk:1.0, mag:1.0, xp:1.0,
    startLv:{ kokusen:1 }, techs:['kokusen','sukuna'], evoReq:{ kokusen:5, sukuna:3 },
    evo:{ name:'흑섬 · 연타', desc:'흑섬 피해 x1.6, 쿨타임 -25%' } },
  megumi: { id:'megumi', name:'후시구로 메구미', cost:600, line:'식신, 소환.',
    desc:'식신을 부리는 기술형. 추적하는 옥견과 벼락 식신 鵺, 경험치 보너스.',
    hair:'#1c2a5c', hairS:'#0f1838', skin:'#f7d9c4', eye:'#2a4a9c', jacket:'#233a8c', jacketS:'#182a6c', collar:'#2c46a8', pants:'#1c2c70',
    style:'spiky_big', hp:1.0, spd:1.0, atk:1.0, mag:1.2, xp:1.1,
    startLv:{ shiki:1 }, techs:['shiki','nue'], evoReq:{ shiki:5, nue:3 },
    evo:{ name:'식신 · 만상', desc:'식신 피해 x1.6, 쿨타임 -25%' } },
  nobara: { id:'nobara', name:'쿠기사키 노바라', cost:900, line:'가볼까!',
    desc:'망치와 못의 폭발 공격. 범위 피해에 강하다.',
    hair:'#b5764a', hairS:'#8a5532', skin:'#f7d9c4', eye:'#9a3a2a', jacket:'#233a8c', jacketS:'#182a6c', collar:'#2c46a8', pants:'#1c2c70',
    style:'bob', hp:0.95, spd:1.0, atk:1.08, mag:1.0, xp:1.0,
    startLv:{ nail:1 }, techs:['nail','resonance'], evoReq:{ nail:5, resonance:3 },
    evo:{ name:'공명 · 폭발', desc:'못 피해 x1.6, 쿨타임 -25%' } },
  nanami: { id:'nanami', name:'나나미 켄토', cost:1200, line:'잔업은 하기 싫은데.',
    desc:'치명타 중심의 정밀 전사. 칠할삼분 직선 참격, 잔업으로 가속.',
    hair:'#d8c070', hairS:'#b09840', skin:'#f7d9c4', eye:'#6a8a3a', jacket:'#e6d9bd', jacketS:'#c9b894', collar:'#ffffff', pants:'#d4c6a6', outfit:'suit', glasses:true,
    style:'swept', hp:1.1, spd:1.0, atk:1.0, mag:1.0, xp:1.0,
    startLv:{ ratio:1 }, techs:['ratio','overtime'], evoReq:{ ratio:5, overtime:3 },
    evo:{ name:'십수할 — 초과근무', desc:'참격 피해 x1.6, 쿨타임 -25%' } },
  inumaki: { id:'inumaki', name:'이누마키 토게', cost:1500, line:'명태자.',
    desc:'주언으로 적을 멈춘다. 쿨타임이 짧아지는 제어형.',
    hair:'#d8d8dc', hairS:'#a8a8b4', skin:'#f7d9c4', eye:'#8a60c0', jacket:'#233a8c', jacketS:'#182a6c', collar:'#2c46a8', collarS:'#1f3590', pants:'#1c2c70', collarUp:true,
    style:'spiky_short', hp:0.9, spd:1.0, atk:1.0, mag:1.1, xp:1.0,
    startLv:{ speech:1 }, techs:['speech','throat'], evoReq:{ speech:5, throat:3 },
    evo:{ name:'주언 · 폭발해라', desc:'주언 피해 x1.6, 쿨타임 -25%' } },
};

const STYLES = {
  spiky_tall:  [[5,4],[8,5],[11,5],[14,5],[17,4]],
  gojo_crown:  [[8,3],[11,3],[14,3]],   // 위로 뻗지 않는 낮은 톱니 머리
  spiky_short: [[6,2],[9,3],[12,3],[15,2]],
  spiky_big:   [[4,3],[7,5],[10,5],[13,5],[16,4],[18,3]],
  bob:         [[8,1],[11,2],[14,1]],
  swept:       [[7,2],[10,3],[13,3],[16,2]],
};

function chibiRows(c, expr, frame, pose){
  const W = 22, H = 34, DY = 2;
  const g = Array.from({ length:H }, () => Array(W).fill('.'));
  const put = (x, y, ch) => { y += DY; if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = ch; };
  const rect = (x0, y0, x1, y1, ch) => { for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) put(x, y, ch); };
  const ell = (cx, cy, rx, ry, ch) => { for (let y=-DY;y<H-DY;y++) for (let x=0;x<W;x++){ const dx=(x+0.5-cx)/rx, dy=(y+0.5-cy)/ry; if (dx*dx+dy*dy <= 1) put(x, y, ch); } };
  const B = frame === 1;

  // 다리 / 신발
  if (!B) { rect(7,26,9,29,'p'); rect(12,26,14,29,'p'); rect(6,30,9,31,'x'); rect(12,30,15,31,'x'); }
  else    { rect(6,26,8,29,'p'); rect(13,26,15,29,'p'); rect(5,30,8,31,'x'); rect(13,30,16,31,'x'); }
  // 단발(뒷머리)
  if (c.style === 'bob') { rect(3,9,6,19,'h'); rect(15,9,18,19,'h'); }
  // 몸통 / 팔
  rect(6,18,15,25,'u'); rect(6,24,15,25,'U');
  const sw = B ? 1 : 0;
  if (pose === 'cheer') { rect(2,18,5,20,'u'); rect(0,16,2,19,'s'); rect(16,18,19,20,'u'); rect(19,16,21,19,'s'); }
  else {
    rect(4,19+sw,5,24+sw,'u'); rect(4,25+sw,5,26+sw,'s');
    if (pose === 'atk') { rect(16,17,19,19,'u'); rect(20,16,21,19,'s'); }
    else { rect(16,19-sw,17,24-sw,'u'); rect(16,25-sw,17,26-sw,'s'); }
  }
  if (c.outfit === 'suit') { rect(8,18,13,19,'c'); rect(10,19,11,24,'t'); }
  else { rect(8,18,13,19,'c'); if (!c.nobtn) { put(10,21,'g'); put(10,23,'g'); } }
  if (c.hood) { rect(5,18,16,19,'r'); rect(8,19,13,20,'R'); }
  // 머리카락
  ell(11,10,8,7,'h');
  for (const [sx, sh] of (STYLES[c.style] || [])) for (let k=0;k<sh;k++){ const hw = Math.max(0, Math.floor((sh-k)/3)); rect(sx-hw, 2-k, sx+hw, 2-k, 'h'); }
  // 얼굴 + 앞머리
  ell(11,13,6.4,4.6,'s');
  const bd = [2,3,1,3,2,3,1,3,2,3,1,2];
  if (!c.noBangs) for (let i=0;i<12;i++) rect(5+i, 8, 5+i, 8+bd[i]-1, 'h');
  // 눈 / 눈가리개
  if (c.blind && expr !== 'domain') { rect(4,11,17,13,'k'); rect(5,11,16,11,'K'); }
  else {
    const col = expr === 'domain' ? 'E' : 'e';
    for (const ex of [7, 13]) {
      if (expr === 'blink') { rect(ex-1,13,ex+2,13,'k'); continue; }
      rect(ex-1,11,ex+2,11,'k'); rect(ex,12,ex+1,14,col); put(ex,12,'w');
      if (expr === 'domain') put(ex+1,13,'w'); else put(ex+1,13,'k');
    }
    if (c.glasses) {
      for (const ex of [6, 12]) { rect(ex,11,ex+3,11,'k'); rect(ex,15,ex+3,15,'k'); rect(ex,12,ex,14,'k'); rect(ex+3,12,ex+3,14,'k'); }
      rect(10,12,11,12,'k');
    }
  }
  rect(5,15,6,15,'S'); rect(16,15,17,15,'S');
  if (expr === 'hurt') rect(9,16,12,16,'k');
  else if (expr === 'domain') { put(9,16,'m'); put(12,16,'m'); rect(10,17,11,17,'m'); }
  else rect(10,16,11,16,'m');
  if (c.collarUp) { rect(5,16,17,19,'c'); rect(5,16,17,16,c.collarS || 'c'); }
  if (expr === 'domain' && c.blind) { rect(7,18,14,19,'k'); rect(9,21,12,22,'s'); } // 눈가리개를 목으로 내리고 인을 맺음

  if (c.post) c.post(put, rect, ell, expr, frame);
  // 머리카락 명암
  for (let y=0;y<g.length;y++) for (let x=0;x<W;x++) if (g[y][x] === 'h' && ((x*3 + y*5) % 11 === 0)) g[y][x] = 'H';
  if (c.bangShade) for (let y=0;y<g.length;y++) for (let x=0;x<W;x++) if (g[y][x] === 'h') { const dy = y - DY; if (dy >= 9 || (dy === 8 && x % 2 === 0) || (dy === 7 && x % 4 === 0)) g[y][x] = 'H'; }
  // 자동 외곽선
  const o = g.map(r => r.slice());
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (g[y][x] === '.') {
    if ((y>0 && g[y-1][x] !== '.') || (y<H-1 && g[y+1][x] !== '.') || (x>0 && g[y][x-1] !== '.') || (x<W-1 && g[y][x+1] !== '.')) o[y][x] = 'o';
  }
  return o.map(r => r.join(''));
}

function chPal(c){
  return { o:'#0b0b14', k:'#15151f', K:'#33334a', w:'#ffffff', m:'#c0605a', s:c.skin, S:'#f0a0a0', h:c.hair, H:c.hairS, e:c.eye, E:'#7fe8ff',
           u:c.jacket, U:c.jacketS, c:c.collar, g:'#e8c24a', r:'#d03a32', R:'#a02a24', p:c.pants, x:'#23232e', t:'#2a50b8' };
}

const CHAR_SETS = {};
for (const id of CHAR_ORDER) {
  const c = CHARS[id], pal = chPal(c);
  const mk = expr => [0, 1].map(f => spriteSet(chibiRows(c, expr, f), pal, 2));
  CHAR_SETS[id] = { n: mk('normal'), h: mk('hurt'), d: id === 'gojo' ? mk('domain') : mk('normal') };
}
