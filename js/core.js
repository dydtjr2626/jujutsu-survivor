const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const UI_FONT = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif';
const TITLE_FONT = '"Batang", "AppleMyungjo", "Noto Serif CJK KR", serif';
const TIMER_FONT = 'Consolas, "SF Mono", monospace';
function resize(){ cv.width = innerWidth; cv.height = innerHeight; ctx.imageSmoothingEnabled = false; }
addEventListener('resize', resize); resize();

/* =========================================================
   저장 데이터 (골드 / 해금 스테이지 / 상점 레벨)
   ========================================================= */
const SAVE_KEY = 'jjk_survivor_save_v2';
function loadSave(){
  const d = { gold:0, unlocked:1, shop:{} };
  let s = null;
  try { if (String(location.search).indexOf('reset') >= 0) localStorage.removeItem(SAVE_KEY); s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch(e){}
  if (!s || typeof s !== 'object' || Array.isArray(s)) return d;
  const o = Object.assign(d, s);
  if (typeof o.gold !== 'number' || !isFinite(o.gold)) o.gold = 0;
  if (typeof o.unlocked !== 'number' || !isFinite(o.unlocked) || o.unlocked < 1) o.unlocked = 1;
  if (!o.shop || typeof o.shop !== 'object' || Array.isArray(o.shop)) o.shop = {};
  return o;
}
let save = loadSave();
function persist(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch(e){} }
const shopLv = id => save.shop[id] || 0;

const SHOP = [
  { id:'hp',     name:'강인한 육체',   desc:'최대 체력 +12',        max:10, base:100,  g:1.40 },
  { id:'atk',    name:'주력 증폭',     desc:'모든 피해 +6%',      max:10, base:150,  g:1.40 },
  { id:'spd',    name:'순보',          desc:'이동 속도 +3%',        max:5,  base:120,  g:1.45 },
  { id:'mag',    name:'주력 흡인',     desc:'경험치 흡수 범위 +12%', max:5,  base:100,  g:1.45 },
  { id:'xp',     name:'술식 이해',     desc:'경험치 획득 +6%',      max:5,  base:200,  g:1.50 },
  { id:'cd',     name:'육안의 가호',   desc:'술식 재사용 대기시간 -3%',      max:5,  base:250,  g:1.50 },
  { id:'armor',  name:'주력 방어',     desc:'받는 피해 -1',         max:5,  base:300,  g:1.55 },
  { id:'gold',   name:'주술사 보수',   desc:'골드 획득 +10%',       max:5,  base:200,  g:1.50 },
  { id:'regen',  name:'반전술식',      desc:'초당 체력 재생 +0.2',  max:5,  base:200,  g:1.50 },
  { id:'revive', name:'최강의 오기',   desc:'사망 시 부활 +1회',    max:2,  base:1500, g:2.20 },
];
const shopCost = it => Math.round(it.base * Math.pow(it.g, shopLv(it.id)) / 10) * 10;

/* =========================================================
   픽셀 스프라이트
   ========================================================= */
function makeSprite(rows, pal, scale, white){
  const c = document.createElement('canvas');
  c.width = rows[0].length * scale; c.height = rows.length * scale;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.' || !pal[ch]) return;
    g.fillStyle = white ? '#fff' : pal[ch];
    g.fillRect(x*scale, y*scale, scale, scale);
  }));
  return c;
}
function spriteSet(rows, pal, scale){
  return { n: makeSprite(rows, pal, scale), f: makeSprite(rows, pal, scale, true), w: rows[0].length*scale, h: rows.length*scale };
}

let curChar = 'gojo';   // 선택한 캐릭터 (스프라이트는 chibi.js)
const PLS = () => CHAR_SETS[curChar] || CHAR_SETS.gojo;

/* --- 잡몹 주령 --- */
const SPR = {};
SPR.grunt = spriteSet([ // 저급 주령 (외눈 덩어리)
  "..gggggg..",
  ".gggggggg.",
  "gggwwwwggg",
  "gggwkkwggg",
  "gggwkkwggg",
  "gggwwwwggg",
  "gggggggggg",
  "gdwdwdwdgg",
  ".gggggggg.",
  "g.gg..gg.g",
], { g:'#5b3a8c', w:'#fff', k:'#000', d:'#1b0f2e' }, 3);
SPR.fly = spriteSet([ // 파리머리 주령
  "w..hhhh..w",
  "ww.hhhh.ww",
  ".wrhhhhrw.",
  "..rrhhrr..",
  "..rrrrrr..",
  "...bbbb...",
  "..bbbbbb..",
  "..bbbbbb..",
  "...b..b...",
  "..bb..bb..",
], { w:'#bcd8e8', h:'#4a6a3a', r:'#d12a2a', b:'#2a3a2a' }, 3);
SPR.doll = spriteSet([ // 저주받은 인형 (원거리)
  "..cccccc..",
  ".cccccccc.",
  "cckkcckkcc",
  "cckwcckwcc",
  "cccccccccc",
  "cckckckccc",
  ".cccccccc.",
  "..rrrrrr..",
  ".rrrrrrrr.",
  "rr.rrrr.rr",
  "...rr.rr..",
  "...kk.kk..",
], { c:'#c9a97a', k:'#111', w:'#fff', r:'#7a1f5a' }, 3);
SPR.brute = spriteSet([ // 거대 주령
  "h..........h",
  "hh........hh",
  ".hhbbbbbbhh.",
  "..bbbbbbbb..",
  ".bbwbbbbwbb.",
  ".bbrbbbbrbb.",
  ".bbbbbbbbbb.",
  ".bwdwdwdwdb.",
  ".bbddddddbb.",
  "bbbbbbbbbbbb",
  "bb.bb..bb.bb",
  "kk.kk..kk.kk",
], { h:'#e8e0c0', b:'#7a2e2e', w:'#ffe14d', r:'#000', d:'#220a0a', k:'#111' }, 4);

/* --- 보스 (16x16) --- */
SPR.jogo = spriteSet([ // 조고: 화산(도자기) 두상 + 외눈 + 털 칼라 + 점무늬 망토 + 통바지
  "........z...z.......",
  ".......obbbbbo......",
  "......bobbbbbob.....",
  ".....bbbbbbbbbbb....",
  "....bbbBBBBBBBbbb...",
  "...ffBBBBBBBBBBBff..",
  ".fffbsssssssssbfff..",
  ".fffbswwwwwwwsbfff..",
  ".fffbwwwkrkwwwbfff..",
  ".fffbswwwwwwwsbfff..",
  ".fffFsssssssssSfff..",
  "..fffskkkkkkkkksffff",
  "..fffkwkwkwkwkwkfff.",
  "...fffffssSssfffff..",
  ".ccccdccfkkfccccdccc",
  "ccdcccccdkkcccdcccdc",
  "ccccdcccckkccdcccccc",
  "sccdccccnnnnccccdccs",
  "s.nnnnnnnnnnnnnnnn.s",
  ".nnnnnnnn....nnnnnnn",
  ".nnnnnnn......nnnnnn",
  "..ttttt........ttttt",
  "..RRRRR........RRRRR",
], { z:'#e8e8ee', o:'#ff8a1c', b:'#7a4326', B:'#4a2414', s:'#cfe0ea', S:'#9ab4c6', k:'#1a1420', r:'#d4203a',
     w:'#fdfdfd', f:'#f4efe4', F:'#cfc6b4', c:'#c9c85a', d:'#1c1c26', n:'#2c3046', t:'#5a3420', R:'#c22' }, 5);
SPR.mahito = spriteSet([ // 마히토: 회청색 장발 + 봉합선 + 격자 오버사이즈 상의 + 검은 바지
  "......hhhhhhhh......",
  "....hhhhhhhhhhhh....",
  "...hhhhhhhhhhhhhh...",
  "..hhhhsssssssshhhh..",
  "..hhhsssssssssshhh..",
  "..hhssksssssksshh...",
  "..hhsmsmsmsmsmsmsmhh",
  "..hhssssssssssssshh.",
  "..hhskkkkkkkkkkshh..",
  "..hhskwkwkwkwkwshh..",
  "...hhhssssssssshhh..",
  "....hhhssmmssshhh...",
  "hh.tttttttttttttt.ss",
  "hh.tTttTttTttTttT.ss",
  "Hh.tttttttttttttt.ms",
  "ss.tTttTttTttTttT.ss",
  "ms.tttttttttttttt.sm",
  "ss..tttttttttttt..ss",
  "ss...pppppppppp...ss",
  "....pppppppppppp....",
  "....pppppppppppp....",
  "....pppp....pppp....",
  "....pppp....pppp....",
  "...xxxxx....xxxxx...",
  "...xxxxx....xxxxx...",
], { h:'#8fb0bc', s:'#d3dce2', m:'#6a4a58', k:'#1a1a2a', w:'#fff', y:'#ffe14d', t:'#2a2d48', T:'#4e5784', p:'#16161f', x:'#d8d8e2', H:'#6a8a98' }, 5);
SPR.mahito2 = spriteSet([ // 2페이즈: 눈이 노랗게 빛남
  "......hhhhhhhh......",
  "....hhhhhhhhhhhh....",
  "...hhhhhhhhhhhhhh...",
  "..hhhhsssssssshhhh..",
  "..hhhsssssssssshhh..",
  "..hhssyyssssyysshh..",
  "..hhsmsmsmsmsmsmsmhh",
  "..hhssssssssssssshh.",
  "..hhskkkkkkkkkkshh..",
  "..hhskwkwkwkwkwshh..",
  "...hhhssssssssshhh..",
  "....hhhssmmssshhh...",
  "hh.tttttttttttttt.ss",
  "hh.tTttTttTttTttT.ss",
  "Hh.tttttttttttttt.ms",
  "ss.tTttTttTttTttT.ss",
  "ms.tttttttttttttt.sm",
  "ss..tttttttttttt..ss",
  "ss...pppppppppp...ss",
  "....pppppppppppp....",
  "....pppppppppppp....",
  "....pppp....pppp....",
  "....pppp....pppp....",
  "...xxxxx....xxxxx...",
  "...xxxxx....xxxxx...",
], { h:'#8fb0bc', s:'#d3dce2', m:'#6a4a58', k:'#1a1a2a', w:'#fff', y:'#ffe14d', t:'#2a2d48', T:'#4e5784', p:'#16161f', x:'#d8d8e2', H:'#6a8a98' }, 5);

/* =========================================================
   데이터: 적 / 보스
   ========================================================= */
const TYPES = {
  grunt: { name:'저급 주령',   hp:10, spd:52,  dmg:7,  xp:1, gold:1, r:12 },
  fly:   { name:'파리머리 주령', hp:6,  spd:100, dmg:5,  xp:1, gold:1, r:9 },
  doll:  { name:'저주 인형',   hp:14, spd:60,  dmg:6,  xp:2, gold:2, r:11, ranged:true },
  brute: { name:'거대 주령',   hp:55, spd:36,  dmg:13, xp:4, gold:4, r:22 },
  // phases: 체력 비율이 이 값 아래로 내려가면 다음 페이즈 돌입 / keep: 유지하려는 거리(원거리형)
  jogo:   { name:'특급 주령 · 조고',   hp:3500,  spd:46, dmg:18, xp:60,  gold:150, r:46, boss:true, col:'#ff7a1c', keep:280, phases:[0.5],
            sub:'화염을 다루는 화산 두상의 특급 주령 — 거리를 두고 운석과 화염을 쏟아낸다',
            msgs:['', '조고가 분노한다! 운석이 늘어나고 불길이 거세진다'] },
  mahito: { name:'특급 주령 · 마히토', hp:9000,  spd:54, dmg:22, xp:100, gold:300, r:38, boss:true, col:'#7ec8ff', phases:[0.5],
            sub:'영혼을 일그러뜨리는 특급 주령 — 돌진과 개조인간 소환에 주의',
            msgs:['', '마히토가 영혼을 변형한다! 연속 돌진 + 강화된 개조인간'] },
  sukuna: { name:'저주의 왕 · 료멘 스쿠나', hp:22000, spd:56, dmg:28, xp:200, gold:600, r:42, boss:true, final:true, col:'#ff4d6d', phases:[0.66, 0.33],
            sub:'저주의 왕 — 참격과 화염, 그리고 영역전개 「伏魔御廚子」를 조심하라',
            msgs:['', '스쿠나: "조금은 즐겁군." — 영역전개를 준비한다', '스쿠나: "여기부터가 진짜다." — 영역이 더욱 거세진다'] },
};
const BOSS_ORDER = ['jogo', 'mahito', 'sukuna'];
const BOSS_EVERY = 300;     // 5분

/* =========================================================
   배경 테마 (주술회전 분위기)
   ========================================================= */
const THEMES = [
  { name:'교토 주술고전', a:'#2a4733', b:'#2f503a', dot:'#55a85a', glow:'255,200,120', mote:'200,255,170', prop:'temple', vig:'rgba(2,22,10,0.62)' },
  { name:'시부야 사변', a:'#13141d', b:'#171826', dot:'#25263a', glow:'80,170,255', mote:'110,190,255', prop:'shibuya', vig:'rgba(8,0,18,0.7)' },
  { name:'사멸회유 · 센다이 콜로니', a:'#211b18', b:'#271f1b', dot:'#3a2f29', glow:'255,140,60', mote:'255,170,90', prop:'colony', vig:'rgba(28,10,0,0.66)' },
  { name:'신주쿠 결전', a:'#150d11', b:'#1a1015', dot:'#2e1a20', glow:'255,70,50', mote:'255,110,70', prop:'shinjuku', vig:'rgba(34,0,6,0.74)' },
  { name:'복마어주자', a:'#071f27', b:'#0a2832', dot:'#1d6d78', glow:'255,60,60', mote:'255,70,70', prop:'shrine', vig:'rgba(22,0,8,0.75)' },
];
function hash(x, y){ let h = x*374761393 + y*668265263; h = (h^(h>>13))*1274126177; return ((h^(h>>16))>>>0) / 4294967295; }

function drawLantern(x, y){
  ctx.fillStyle = '#3a4252'; ctx.fillRect(x+4, y+30, 16, 6);
  ctx.fillStyle = '#4a5466'; ctx.fillRect(x+9, y+14, 6, 16);
  ctx.fillStyle = '#566178'; ctx.fillRect(x+2, y+4, 20, 10);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(x+6, y+6, 12, 6);
  ctx.fillStyle = '#3a4252'; ctx.fillRect(x, y, 24, 5);
}

const motes = Array.from({ length: 45 }, (_, i) => ({ x:hash(i,11), y:hash(i,12), v:8+hash(i,13)*22, s:2+Math.floor(hash(i,14)*3) }));

/* ---------- 주술고전(교토 사찰) 배경 소품: 모두 아래-중앙 기준 ---------- */
const mod = (n, m) => ((n % m) + m) % m;
function pTree(x, y, h){
  const big = h > 0.5 ? 1 : 0.85;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x-26*big, y-6, 52*big, 8);
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(x-4, y-16, 8, 16);
  ctx.fillStyle = '#1f6b2c'; ctx.fillRect(x-30*big, y-40*big, 60*big, 26*big);
  ctx.fillStyle = '#2e8b3a'; ctx.fillRect(x-26*big, y-58*big, 52*big, 30*big); ctx.fillRect(x-18*big, y-72*big, 36*big, 18*big);
  ctx.fillStyle = '#3fb34a'; ctx.fillRect(x-22*big, y-64*big, 26*big, 14*big); ctx.fillRect(x-26*big, y-46*big, 20*big, 10*big);
  ctx.fillStyle = '#7bdc6a'; ctx.fillRect(x-14*big, y-68*big, 10*big, 6*big); ctx.fillRect(x-20*big, y-50*big, 8*big, 5*big); ctx.fillRect(x+6*big, y-58*big, 8*big, 5*big);
}
function pPagoda(x, y){ // 삼층탑
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x-46, y-6, 92, 10);
  ctx.fillStyle = '#6b6f70'; ctx.fillRect(x-40, y-10, 80, 10);
  let yy = y - 10;
  for (let i=0;i<3;i++){
    const w = 78 - i*16;
    ctx.fillStyle = '#a07850'; ctx.fillRect(x-w*0.3, yy-18, w*0.6, 18);
    ctx.fillStyle = '#4a3524'; ctx.fillRect(x-4, yy-14, 8, 10);
    ctx.fillStyle = '#2f3d49'; ctx.fillRect(x-w/2, yy-28, w, 10);
    ctx.fillStyle = '#5a7184'; ctx.fillRect(x-w/2, yy-28, w, 3);
    ctx.fillStyle = '#2f3d49'; ctx.fillRect(x-w/2-5, yy-23, 7, 4); ctx.fillRect(x+w/2-2, yy-23, 7, 4);
    yy -= 28;
  }
  ctx.fillStyle = '#c8b060'; ctx.fillRect(x-2, yy-28, 4, 28); ctx.fillRect(x-6, yy-16, 12, 3); ctx.fillRect(x-4, yy-22, 8, 3);
}
function pRoof(x, y){ // 기와지붕 건물
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x-48, y-4, 96, 8);
  ctx.fillStyle = '#d5c9b0'; ctx.fillRect(x-34, y-22, 68, 22);
  ctx.fillStyle = '#5a3d26'; ctx.fillRect(x-34, y-22, 5, 22); ctx.fillRect(x-2, y-22, 4, 22); ctx.fillRect(x+29, y-22, 5, 22);
  ctx.fillStyle = '#3b2a1c'; ctx.fillRect(x-24, y-16, 18, 16); ctx.fillRect(x+8, y-16, 18, 16);
  ctx.fillStyle = '#34444f'; ctx.fillRect(x-44, y-48, 88, 28);
  ctx.fillStyle = '#51677a'; for (let i=0;i<8;i++) ctx.fillRect(x-44+i*11, y-48, 3, 28);
  ctx.fillStyle = '#22303a'; ctx.fillRect(x-44, y-50, 88, 5); ctx.fillRect(x-48, y-24, 96, 4);
  ctx.fillStyle = '#51677a'; ctx.fillRect(x-52, y-28, 8, 4); ctx.fillRect(x+44, y-28, 8, 4);
}
function pWall(x, y){ // 돌담
  ctx.fillStyle = '#6a6f77'; ctx.fillRect(x-34, y-30, 68, 30);
  ctx.fillStyle = '#868b94'; for (let r=0;r<3;r++) for (let c=0;c<4;c++) ctx.fillRect(x-32+c*17+(r&1)*8, y-28+r*10, 14, 8);
  ctx.fillStyle = '#4a4f56'; ctx.fillRect(x-36, y-34, 72, 6);
}
function pFence(x, y){ // 나무 난간
  ctx.fillStyle = '#85603e'; ctx.fillRect(x-38, y-22, 76, 4); ctx.fillRect(x-38, y-11, 76, 4);
  ctx.fillStyle = '#6b4a30'; for (let i=0;i<4;i++) ctx.fillRect(x-38+i*24, y-30, 7, 30);
  ctx.fillStyle = '#9a7650'; for (let i=0;i<4;i++) ctx.fillRect(x-38+i*24, y-30, 7, 3);
}
function pLantern(x, y){ drawLantern(x-12, y-36); }

function drawTempleTile(theme, tx, ty, sx, sy, h, T){
  if (mod(tx, 8) === 0 || mod(ty, 8) === 0) { // 돌길
    ctx.fillStyle = '#7f8782'; ctx.fillRect(sx, sy, T, T);
    ctx.fillStyle = '#69716c'; ctx.fillRect(sx, sy, T, 2); ctx.fillRect(sx, sy, 2, T); ctx.fillRect(sx+T/2, sy, 2, T/2); ctx.fillRect(sx, sy+T/2, T/2, 2);
    ctx.fillStyle = '#939b96'; if (h < 0.5) ctx.fillRect(sx+6+(h*30|0), sy+6, 10, 6); else ctx.fillRect(sx+24, sy+28, 12, 6);
    return;
  }
  ctx.fillStyle = ((tx+ty)&1) ? theme.b : theme.a; ctx.fillRect(sx, sy, T, T);
  if (h < 0.25) { const gx = sx+(h*160|0)%36, gy = sy+(h*700|0)%32; ctx.fillStyle = theme.dot; ctx.fillRect(gx, gy, 3, 8); ctx.fillRect(gx+5, gy+3, 3, 6); ctx.fillRect(gx-4, gy+4, 3, 5); }
  else if (h > 0.9 && h < 0.93) { ctx.fillStyle = '#f2e6f4'; ctx.fillRect(sx+14, sy+20, 4, 4); ctx.fillStyle = '#ffd0e0'; ctx.fillRect(sx+30, sy+10, 4, 4); }
}

/* ---------- 복마어주자 배경: 붉은 핏줄 하늘 / 청록빛 물 바닥 / 푸른 기둥 / 붉은 사당 ---------- */
function pShrine(x, y, k){
  k = k || 1; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#03040a'; ctx.fillRect(-30, -44, 60, 44);
  ctx.fillStyle = '#bcd0e8'; for (let i=0;i<6;i++) ctx.fillRect(-26+i*10, -44, 4, 6);
  ctx.fillStyle = '#d03020'; ctx.fillRect(-34, -50, 7, 50); ctx.fillRect(27, -50, 7, 50);
  ctx.fillStyle = '#ff7a30'; ctx.fillRect(-34, -50, 2, 50); ctx.fillRect(27, -50, 2, 50);
  ctx.fillStyle = '#8a1c10'; ctx.fillRect(-52, -62, 104, 12);
  ctx.fillStyle = '#c8601c'; ctx.fillRect(-52, -62, 104, 3);
  ctx.fillStyle = '#e8a030'; ctx.fillRect(-52, -52, 104, 2);
  ctx.fillStyle = '#a02818'; ctx.fillRect(-38, -76, 76, 14);
  ctx.fillStyle = '#c8601c'; ctx.fillRect(-38, -76, 76, 3);
  ctx.fillStyle = '#6a1410'; ctx.fillRect(-18, -90, 36, 14);
  ctx.fillStyle = '#40e0d0'; ctx.fillRect(-4, -82, 8, 6);
  ctx.fillStyle = '#6a7ca8';
  for (const sd of [-1, 1]) { // 뿔(턱뼈) 장식
    ctx.beginPath(); ctx.moveTo(sd*30, -76); ctx.lineTo(sd*52, -110); ctx.lineTo(sd*40, -74); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sd*40, -80); ctx.lineTo(sd*70, -100); ctx.lineTo(sd*50, -70); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function pPillar(x, y){
  ctx.fillStyle = 'rgba(60,160,255,0.18)'; ctx.fillRect(x-18, y-120, 36, 120);
  ctx.fillStyle = '#1450b8'; ctx.fillRect(x-10, y-120, 20, 120);
  ctx.fillStyle = '#4aa8ff'; ctx.fillRect(x-4, y-120, 8, 120);
  ctx.fillStyle = '#bfe4ff'; ctx.fillRect(x-1, y-120, 2, 120);
  ctx.fillStyle = '#0a1a38'; ctx.fillRect(x-14, y-6, 28, 6);
}
function pSpikes(x, y){
  ctx.fillStyle = '#4a5e88';
  for (let i=0;i<4;i++) { const hh = 24 + ((i*37)%22); ctx.beginPath(); ctx.moveTo(x-30+i*18, y); ctx.lineTo(x-24+i*18, y-hh); ctx.lineTo(x-18+i*18, y); ctx.closePath(); ctx.fill(); }
}
function drawShrineProp(h, x, y){ if (h < 0.6) pPillar(x, y); else if (h < 0.8) pSpikes(x, y); else pShrine(x, y, 0.9); }
function drawShrineTile(theme, tx, ty, sx, sy, h, T){
  const now = performance.now()/1000;
  ctx.fillStyle = ((tx+ty)&1) ? theme.b : theme.a; ctx.fillRect(sx, sy, T, T);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx, sy, T, 1); ctx.fillRect(sx, sy, 1, T);
  if (h < 0.32) { ctx.globalAlpha = 0.18 + 0.14*Math.sin(now*1.6 + h*40); ctx.fillStyle = '#2fc6cf'; ctx.fillRect(sx+(h*130|0)%24, sy+(h*410|0)%24, 18, 12); ctx.globalAlpha = 1; }
  else if (h > 0.94) { ctx.fillStyle = '#7a0f20'; ctx.fillRect(sx+6, sy+22, 32, 2); ctx.fillRect(sx+20, sy+8, 2, 28); ctx.globalAlpha = 0.5 + 0.3*Math.sin(now*3 + h*30); ctx.fillStyle = '#ff3050'; ctx.fillRect(sx+20, sy+22, 2, 2); ctx.globalAlpha = 1; }
}
function drawVeins(alpha, depth){ // 화면 위쪽에 번지는 붉은 핏줄 하늘
  const W = cv.width, H = cv.height, now = performance.now()/1000;
  const g = ctx.createLinearGradient(0, 0, 0, H*depth*1.6);
  g.addColorStop(0, 'rgba(120,0,20,' + (alpha*0.8) + ')'); g.addColorStop(1, 'rgba(120,0,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H*depth*1.6);
  ctx.lineWidth = 2;
  for (let i=0;i<16;i++) {
    let x = hash(i,31)*W, y = 0;
    ctx.strokeStyle = 'rgba(200,20,50,' + (alpha*(0.5 + 0.4*Math.sin(now*2+i))) + ')';
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j=1;j<=7;j++) { x += (hash(i,j+40)-0.5)*90 + Math.sin(now+i+j)*6; y += H*depth/7; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}
function drawSukunaDomain(){ // 스쿠나 3페이즈: 영역전개 「伏魔御廚子」 — 하늘이 붉게 물들고 사당이 솟아남
  if (!(typeof X !== 'undefined' && X && X.sd)) return;
  const W = cv.width;
  ctx.fillStyle = 'rgba(40,0,10,0.28)'; ctx.fillRect(0, 0, W, cv.height);
  drawVeins(0.9, 0.45);
  ctx.globalAlpha = 0.9; pShrine(W/2, 200, 1.3); ctx.globalAlpha = 1;
}

function drawGround(theme){
  const W = cv.width, H = cv.height, T = 48;
  ctx.fillStyle = theme.a; ctx.fillRect(0, 0, W, H);
  const ox = cam.x - W/2, oy = cam.y - H/2, x0 = Math.floor(ox/T), y0 = Math.floor(oy/T);
  const cols = Math.ceil(W/T) + 1, rows = Math.ceil(H/T) + 1, temple = theme.prop === 'temple', shrine = theme.prop === 'shrine';
  for (let ty=y0; ty<=y0+rows; ty++) for (let tx=x0; tx<=x0+cols; tx++){
    const h = hash(tx, ty), sx = tx*T-ox, sy = ty*T-oy;
    if (temple) drawTempleTile(theme, tx, ty, sx, sy, h, T);
    else if (shrine) drawShrineTile(theme, tx, ty, sx, sy, h, T);
    else if (theme.prop === 'shibuya') drawShibuyaTile(theme, tx, ty, sx, sy, h, T);
    else if (theme.prop === 'colony') drawColonyTile(theme, tx, ty, sx, sy, h, T);
    else if (theme.prop === 'shinjuku') drawShinjukuTile(theme, tx, ty, sx, sy, h, T);
  }
  if (theme.prop === 'shibuya') drawShibuyaProps(x0, y0, cols, rows, ox, oy, T);
  if (theme.prop === 'colony') drawColonyProps(x0, y0, cols, rows, ox, oy, T);
  if (theme.prop === 'shinjuku') drawShinjukuProps(x0, y0, cols, rows, ox, oy, T);
  if (shrine) { // 소품 + 물에 비친 반영
    for (let ty=y0; ty<=y0+rows+5; ty++) for (let tx=x0-2; tx<=x0+cols+2; tx++){
      if (hash(tx, ty+977) > 0.04) continue;
      const hh = hash(tx*7+1, ty*13+3), ax = tx*T-ox+T/2, ay = ty*T-oy+T;
      ctx.save(); ctx.globalAlpha = 0.22; ctx.translate(0, ay*2); ctx.scale(1, -1); drawShrineProp(hh, ax, ay); ctx.restore();
      drawShrineProp(hh, ax, ay);
    }
  }
  if (temple) { // 소품 패스: 위로 높이 뻗는 건물/나무가 타일에 가려지지 않도록 따로 그림
    for (let ty=y0; ty<=y0+rows+4; ty++) for (let tx=x0-2; tx<=x0+cols+2; tx++){
      if (mod(tx, 8) === 0 || mod(ty, 8) === 0) continue;
      if (hash(tx, ty+977) > 0.115) continue;
      drawTempleProp(tx, ty, tx*T-ox+T/2, ty*T-oy+T);
    }
  }
}

/* =========================================================
   입력
   ========================================================= */
const keys = {};
const mouse = { x:0, y:0 };
let homeRects = [];
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if (state === 'home') {
    if (!e.repeat && (e.code === 'Enter' || e.code === 'Space')) start();
    if (e.code === 'ArrowLeft') selStage = Math.max(1, selStage-1);
    if (e.code === 'ArrowRight') selStage = Math.min(save.unlocked, selStage+1);
  } else if (state === 'dead' || state === 'win') {
    if (!e.repeat && resultReady() && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR')) toHome();
  } else if (state === 'levelup') {
    const i = ['Digit1','Digit2','Digit3'].indexOf(e.code);
    if (i >= 0 && choices[i]) pick(choices[i]);
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play';
  }
});
addEventListener('keyup', e => keys[e.code] = false);
// 다른 창으로 넘어가면 keyup 이 오지 않으므로 입력을 모두 푼다
// (창 포커스만 잃은 것으로는 멈추지 않는다 — 앱 안의 브라우저 창에서는 채팅 입력만 해도 포커스가 빠진다. 탭이 가려질 때만 일시정지)
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') state = 'pause'; });
addEventListener('mousedown', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (state === 'home') {
    const U = uiXform(), mx = (e.clientX-U.ox)/U.s, my = (e.clientY-U.oy)/U.s;
    for (let i = homeRects.length-1; i >= 0; i--) {
      const r = homeRects[i];
      if (mx >= r.x && mx <= r.x+r.w && my >= r.y && my <= r.y+r.h) { r.fn(); break; }
    }
  } else if (state === 'dead' || state === 'win') { if (resultReady()) toHome(); }
  else if (state === 'levelup') {
    cardRects.forEach((r, i) => {
      if (e.clientX >= r.x && e.clientX <= r.x+r.w && e.clientY >= r.y && e.clientY <= r.y+r.h) pick(choices[i]);
    });
  }
});

/* =========================================================
   게임 상태
   ========================================================= */
let state = 'home';
let SHAKE = 0, levelUpTitle = null;   // 화면 흔들림 / 레벨업 창 제목
let P, S, run, enemies, projs, ebs, haz = [], gems, items, blasts, texts, parts, lv, t, kills, level, xp, need, spawnT, bossN, cam = { x:0, y:0 };
let stage = 1, selStage = save.unlocked, choices = [], cardRects = [], banner = null, theme = THEMES[0], won = false;
let stg = { hp:1, cnt:1, dmg:1, gold:1 };

const UPGRADES = {
  red:    { name:'술식 반전 「赫」', max:6, desc:l=>l===0?'가까운 적에게 관통 탄환 발사':'발사 수 / 데미지 증가' },
  blue:   { name:'술식 순전 「蒼」', max:6, desc:l=>l===0?'주변을 도는 푸른 구체':'구체 +1 / 데미지 증가' },
  purple: { name:'허식 「茈」',       max:6, desc:l=>l===0?'주기적으로 큰 폭발 발생':'범위 / 데미지 증가' },
  domain: { name:'영역전개 「무량공처」', max:5, desc:l=>l===0?'주변 적을 모두 정지시키고 지속 피해':'지속시간 / 피해 증가, 쿨타임 감소' },
  inf:    { name:'무하한 (無下限)',  max:5, desc:l=>l===0?'가까이 온 적의 속도를 늦춤':'범위 확대 / 감속 강화' },
  eyes:   { name:'육안 (六眼)',      max:5, desc:()=>'모든 술식 쿨타임 -12%' },
  hp:     { name:'반전술식 회복',    max:5, desc:()=>'최대 체력 +25, 체력 회복' },
  spd:    { name:'순보',             max:5, desc:()=>'이동 속도 +10%' },
  mag:    { name:'주력 흡수',        max:5, desc:()=>'경험치 흡수 범위 확대' },
};

function toHome(){ state = 'home'; selStage = Math.min(save.unlocked, Math.max(1, stage + (won ? 1 : 0))); }

function start(){
  stage = selStage; won = false;
  theme = THEMES[(stage-1) % THEMES.length];
  stg = { hp: 1 + 0.7*(stage-1), cnt: 1 + 0.3*(stage-1), dmg: 1 + 0.2*(stage-1), gold: 1 + 0.3*(stage-1) };
  S = {
    maxhp: 100 + 12*shopLv('hp'), atk: 1 + 0.06*shopLv('atk'), spd: 1 + 0.03*shopLv('spd'),
    mag: 1 + 0.12*shopLv('mag'), xp: 1 + 0.06*shopLv('xp'), cd: 1 - 0.03*shopLv('cd'),
    armor: shopLv('armor'), gold: 1 + 0.10*shopLv('gold'), regen: 0.3 + 0.2*shopLv('regen'), revive: shopLv('revive'),
  };
  P = { x:0, y:0, hp:S.maxhp, maxhp:S.maxhp, inv:0, face:1, step:0, redT:0, purT:2, orbA:0, domT:0, dom:0, domMax:1, domTick:0, orbs:[],
        cast:0, endFlash:0, hitFlash:0, lowT:0, bubble:{ s:'최강이 왔다고~', t:2.4 } };
  run = { gold:0 };
  enemies = []; projs = []; ebs = []; haz = []; gems = []; items = []; blasts = []; texts = []; parts = [];
  lv = { red:1, blue:0, purple:0, domain:0, inf:0, eyes:0, hp:0, spd:0, mag:0 };
  t = 0; kills = 0; level = 1; xp = 0; need = 5; spawnT = 0; bossN = 0;
  cam = { x:0, y:0 }; banner = null;
  say(`STAGE ${stage} · ${theme.name}`, '#fff');
  state = 'play';
}
function bub(s, t){ if (P) P.bubble = { s, t: t || 1.8 }; }
function say(text, col, sub){ banner = { text, col: col||'#fff', t: sub ? 4.5 : 3, sub }; }

const cdMul = () => Math.max(0.3, (1 - 0.12*lv.eyes) * S.cd * (1 - 0.08*(lv.throat||0)));

function addParts(x, y, col, n){
  if (parts.length > 200) return;
  for (let i=0;i<n;i++){ const a=Math.random()*6.28, s=40+Math.random()*100;
    parts.push({ x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:0.4+Math.random()*0.3, col }); }
}
function addGem(x, y, v){
  if (gems.length > 300) gems[Math.floor(Math.random()*gems.length)].v += v;
  else gems.push({ x, y, v });
}

// 화면 밖에서 주령이 생기는 거리 (큰 화면일수록 멀다). 너무 멀리 떨어진 주령을 되돌리는 기준은 이 값에 맞춰 따라간다
const spawnDist = () => Math.hypot(cv.width, cv.height)/2 + 60;
function spawnEnemy(type, px, py){
  const a = Math.random()*Math.PI*2, d = spawnDist();
  const T = TYPES[type];
  const hp = T.boss ? T.hp*stg.hp : T.hp*(1 + t/200)*stg.hp;
  enemies.push({ type, x: px ?? P.x+Math.cos(a)*d, y: py ?? P.y+Math.sin(a)*d, hp, maxhp:hp, fl:0, bt:0, dir:1,
    dmg: T.dmg*stg.dmg*(1 + t/900), at: T.boss ? 2.5 : 1.5+Math.random()*2, n:0, dash:0, dx:0, dy:0, wait:0, chain:0, phase:1 });
}

/* ---------- 보스 경고 장판 (원 / 선) ---------- */
function hazCircle(x, y, r, delay, dmg, col){ haz.push({ k:'c', x, y, r, t:delay, max:delay, dmg, col, boom:0 }); }
function hazLine(x, y, a, len, w, delay, dmg, col){ haz.push({ k:'l', x, y, a, len, w, t:delay, max:delay, dmg, col, boom:0 }); }
function hazHit(h, px, py){
  if (h.k === 'c') return Math.hypot(px-h.x, py-h.y) < h.r + 8;
  const rx = px-h.x, ry = py-h.y, c = Math.cos(h.a), s = Math.sin(h.a);
  return Math.abs(rx*c + ry*s) < h.len/2 && Math.abs(-rx*s + ry*c) < h.w/2 + 8;
}
function lineFrom(e, a, len, w, delay, dmg, col){ hazLine(e.x + Math.cos(a)*len/2, e.y + Math.sin(a)*len/2, a, len, w, delay, dmg, col); }
function startDash(e, wait){
  const a = Math.atan2(P.y-e.y, P.x-e.x);
  e.dx = Math.cos(a); e.dy = Math.sin(a); e.wait = wait;
  lineFrom(e, a, 340, 56, wait, 0, '#7ec8ff');
}
function pickType(){
  const w = [['grunt', 1]];
  if (t > 20) w.push(['fly', 0.55]);
  if (t > 90) w.push(['brute', 0.22 + Math.min(0.3, t/2500)]);
  if (t > 150) w.push(['doll', 0.3]);
  let sum = 0; w.forEach(x => sum += x[1]);
  let r = Math.random()*sum;
  for (const [k, v] of w) { if ((r -= v) <= 0) return k; }
  return 'grunt';
}

function dmgMsg(d){ return Math.round(d); }
function hurt(e, d, col, quiet){
  d *= S.atk;
  if (e.shield > 0) { const ab = Math.min(e.shield, d); e.shield -= ab; d -= ab; if (d <= 0) { e.fl = 0.06; if (!quiet) addText(e.x, e.y - TYPES[e.type].r, '막!', '#7ec8ff'); return; } }
  e.hp -= d; e.fl = 0.08;
  if (!quiet) addText(e.x, e.y - TYPES[e.type].r, dmgMsg(d), col);
  if (e.hp <= 0 && !e.dead) killEnemy(e);
}
function killEnemy(e){
  const T = TYPES[e.type];
  e.dead = true; kills++;
  run.gold += T.gold * S.gold * stg.gold;
  addGem(e.x, e.y, T.xp);
  addParts(e.x, e.y, T.boss ? '#c070ff' : '#9a6bd6', T.boss ? 40 : 6);
  if (T.boss) {
    items.push({ x:e.x-20, y:e.y, type:'magnet' }, { x:e.x+20, y:e.y, type:'heal' });
    ebs = []; haz = [];
    if (T.final) won = true;
  } else {
    const r = Math.random();
    if (r < 0.03) items.push({ x:e.x, y:e.y, type:'magnet' });       // 3% 자석
    else if (r < 0.045) items.push({ x:e.x, y:e.y, type:'heal' });   // 1.5% 회복
  }
}

function nearest(x, y, maxD){
  let best=null, bd=maxD||1e9;
  for (const e of enemies){ if (e.dead) continue; const d=Math.hypot(e.x-x,e.y-y); if (d<bd){bd=d;best=e;} }
  return best;
}
function ebul(x, y, a, sp, dmg, col, r){ ebs.push({ x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, dmg, col, r:r||8, life:6 }); }

function hitPlayer(d){
  if (P.inv > 0) return;
  d = Math.max(1, Math.round(d - S.armor));
  P.hp -= d; P.inv = 0.55; P.hitFlash = 0.3; addParts(P.x, P.y, '#ff4040', 6); addText(P.x, P.y-34, '-'+d, '#ff5050');
  if (P.hp <= 0) {
    if (S.revive > 0) {
      S.revive--; P.hp = P.maxhp*0.5; P.inv = 2.5; say('최강은 쓰러지지 않는다 — 부활!', '#7ec8ff'); bub('최강은 쓰러지지 않아');
      for (const e of enemies) { const dx=e.x-P.x, dy=e.y-P.y, dd=Math.hypot(dx,dy)||1; if (dd<280 && !TYPES[e.type].boss) { e.x += dx/dd*220; e.y += dy/dd*220; } }
      ebs = []; haz = [];
    } else endRun(false);
  }
}

// 결과 화면이 뜬 직후의 입력(궁극기 Space 연타 등)은 무시한다
let resultAt = 0;
const resultReady = () => performance.now() - resultAt > 1000;
function endRun(win){
  if (state !== 'play') return;
  resultAt = performance.now();
  state = win ? 'win' : 'dead';
  if (win) { run.gold += 500*stage; if (stage >= save.unlocked) save.unlocked = stage+1; }
  run.gold = Math.round(run.gold);
  save.gold += run.gold; persist();
}

/* =========================================================
   업데이트
   ========================================================= */
function ring(e, n, sp, D, col, off, r){ for (let i=0;i<n;i++) ebul(e.x, e.y, i*Math.PI*2/n + (off||0), sp, D, col, r||8); }
function fan(e, a, n, spread, sp, D, col, r){ for (let i=0;i<n;i++) ebul(e.x, e.y, a + (i-(n-1)/2)*spread, sp, D, col, r||8); }
function randAround(x, y, R){ const a = Math.random()*6.28, d = Math.random()*R; return [x+Math.cos(a)*d, y+Math.sin(a)*d]; }

function bossAttack(e, dt, d){
  const T = TYPES[e.type], D = e.dmg*0.6;
  // 페이즈 전환
  const ratio = e.hp/e.maxhp;
  let ph = 1; T.phases.forEach(p => { if (ratio < p) ph++; });
  if (ph !== e.phase) {
    e.phase = ph; e.at = 1.2; e.fl = 0.3;
    say(T.msgs[ph-1], T.col);
    ring(e, 20, 200, D, T.col, 0, 9);
    hazCircle(e.x, e.y, 170, 0.7, D*1.5, T.col);
  }
  e.at -= dt;
  if (e.at > 0 || e.wait > 0 || e.dash > 0) return;
  e.n++;
  const a = Math.atan2(P.y-e.y, P.x-e.x), p2 = e.phase >= 2, k = e.n;

  if (e.type === 'jogo') {
    e.at = p2 ? 2.0 : 2.6;
    switch (k % 4) {
      case 1: { // 극번 「隕」: 운석 낙하 (경고 후 폭발)
        const cnt = p2 ? 6 : 4;
        hazCircle(P.x, P.y, 75, 1.0, D*1.7, '#ff5a10');
        for (let i=1;i<cnt;i++) { const [x, y] = randAround(P.x, P.y, 230); hazCircle(x, y, 70, 1.0 + i*0.12, D*1.7, '#ff5a10'); }
        break; }
      case 2: ring(e, p2 ? 18 : 12, 150, D, '#ff7a1c', k*0.3, 10); break;
      case 3: { // 화염 직선
        lineFrom(e, a, 760, 64, 0.95, D*1.5, '#ff4010');
        if (p2) { lineFrom(e, a+0.3, 760, 64, 0.95, D*1.5, '#ff4010'); lineFrom(e, a-0.3, 760, 64, 0.95, D*1.5, '#ff4010'); }
        break; }
      default: fan(e, a, p2 ? 5 : 3, 0.2, 250, D, '#ff3010', 9);
    }
  } else if (e.type === 'mahito') {
    e.at = p2 ? 1.5 : 2.1;
    switch (k % 4) {
      case 1: startDash(e, 0.7); e.chain = p2 ? 2 : 0; break; // 돌진 (2페이즈: 3연속)
      case 2: { // 개조인간 소환
        const n = p2 ? 5 : 3;
        for (let i=0;i<n && enemies.length < 420;i++) { const [x, y] = randAround(e.x, e.y, 90); spawnEnemy(p2 && i === 0 ? 'brute' : 'grunt', x, y); }
        addParts(e.x, e.y, '#7ec8ff', 14);
        break; }
      case 3: fan(e, a, p2 ? 9 : 7, 0.28, 190, D, '#7ec8ff', 8); break;
      default: // 무위전변: 중심 충격파 + 탄막
        hazCircle(e.x, e.y, 160, 0.8, D*1.6, '#7ec8ff');
        X.later.push({ t:0.8, fn(){ if (!e.dead) ring(e, p2 ? 16 : 10, 170, D, '#b0e0ff'); } });   // 게임 시간 기준 (일시정지·배속 반영)
    }
  } else {
    e.at = e.phase === 1 ? 1.9 : e.phase === 2 ? 1.5 : 1.2;
    const ph3 = e.phase >= 3;
    switch (k % 5) {
      case 1: { // 해(解): 플레이어 위치를 가로지르는 참격선
        const n = 2 + e.phase;
        for (let i=0;i<n;i++) { const [x, y] = randAround(P.x, P.y, i ? 160 : 20); hazLine(x, y, Math.random()*Math.PI, 1000, 40, 0.9 + i*0.1, D*1.6, '#ff4d6d'); }
        break; }
      case 2: // 개(開): 굵은 화살 (직선 + 이후 탄환)
        lineFrom(e, a, 1000, 76, 1.0, D*2.0, '#ff9020');
        break;
      case 3: fan(e, a, ph3 ? 7 : 3, 0.18, 260, D, '#ff4d6d', 8); break;
      case 4: ring(e, 16, 170, D, '#ffb0c0', 0, 8); if (p2) ring(e, 16, 120, D, '#ffb0c0', Math.PI/16, 8); break;
      default: { // 팔(捌): 사방에 베기 장판
        const n = 5 + e.phase*2;
        for (let i=0;i<n;i++) { const [x, y] = randAround(P.x, P.y, 240); hazCircle(x, y, 48, 0.8 + i*0.05, D*1.4, '#ff4d6d'); }
      }
    }
  }
}

function update(dt){
  if (state !== 'play') { if (banner) banner.t -= dt; return; }
  t += dt;
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }

  // 이동
  let dx = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
  let dy = (keys.KeyS||keys.ArrowDown?1:0) - (keys.KeyW||keys.ArrowUp?1:0);
  const l = Math.hypot(dx, dy) || 1;
  const sp = 160 * S.spd * (1 + 0.10*lv.spd) * (1 + 0.06*(lv.overtime||0));
  P.x += dx/l*sp*dt; P.y += dy/l*sp*dt;
  if (dx) P.face = dx > 0 ? 1 : -1;
  if (dx||dy) P.step += dt*8;
  P.inv = Math.max(0, P.inv - dt);
  P.hitFlash = Math.max(0, P.hitFlash - dt); P.endFlash = Math.max(0, P.endFlash - dt);
  if (P.bubble) { P.bubble.t -= dt; if (P.bubble.t <= 0) P.bubble = null; }
  P.lowT -= dt;
  if (P.hp < P.maxhp*0.25 && P.lowT <= 0) { P.lowT = 25; bub('…조금 위험한데?'); }
  if ((dx||dy) && parts.length < 150 && Math.random() < 0.5) parts.push({ x:P.x+(Math.random()-0.5)*12, y:P.y+24, vx:0, vy:-18, life:0.35, col:'#7ec8ff' });
  P.hp = Math.min(P.maxhp, P.hp + S.regen*dt);
  cam.x += (P.x - cam.x) * Math.min(1, dt*8);
  cam.y += (P.y - cam.y) * Math.min(1, dt*8);

  // 스폰 (목표 밀도 유지 방식)
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = 0.3;
    const target = Math.min(400, (10 + t*0.22) * stg.cnt);
    let n = Math.min(Math.ceil(target - enemies.length), 8);
    while (n-- > 0) spawnEnemy(pickType());
  }
  if (bossN < 3 && t >= BOSS_EVERY*(bossN+1)) {
    const key = BOSS_ORDER[bossN]; spawnEnemy(key); bossN++;
    say('경고! ' + TYPES[key].name + ' 출현', TYPES[key].col, TYPES[key].sub); bub('오, 좀 하는데?', 2.2);
  }

  // 무하한 (감속)
  const auraR = lv.inf ? 36 + lv.inf*10 : 0, auraSlow = 1 - 0.11*lv.inf;

  // 무량공처
  if (lv.domain) {
    if (P.dom > 0) {
      P.dom -= dt; P.domTick -= dt;
      if (P.dom <= 0) { P.dom = 0; P.endFlash = 0.4; bub('이걸로 끝이야', 1.5); }
      if (P.domTick <= 0) {
        P.domTick = 0.25;
        const dps = 30 + 16*lv.domain;
        for (const e of enemies) {
          if (e.dead || Math.hypot(e.x-P.x, e.y-P.y) > 950) continue;
          hurt(e, dps*0.25*(TYPES[e.type].boss ? 0.3 : 1), '#fff', true);
        }
      }
    } else {
      P.domT -= dt;
      if (P.domT <= 0) {
        P.dom = P.domMax = 2.6 + 0.4*lv.domain; P.domTick = 0;
        P.domT = (55 - 3*lv.domain) * cdMul();
        P.cast = 1.0; // 컷인 연출 (슬로모션)
        say('領域展開 — 無量空處', '#bfe0ff', '무한의 정보가 흘러들어, 모든 것이 멈춘다');
        bub('영역전개 — 무량공처', 2.0);
      }
    }
  }

  // 적 이동 / 공격
  for (const e of enemies){
    const T = TYPES[e.type];
    let ex = P.x - e.x, ey = P.y - e.y, d = Math.hypot(ex, ey) || 1;
    e.fl = Math.max(0, e.fl - dt); e.bt = Math.max(0, e.bt - dt);
    if (e.stun > 0) e.stun -= dt;
    const frozen = (P.dom > 0 && d < 950) || e.stun > 0;
    e.frozen = frozen;
    let s = T.spd * (e.spdMul || 1) * (e.slowMul || 1);
    if (T.boss) s *= 1 + 0.15*(e.phase-1);
    if (auraR && d < auraR + T.r) s *= auraSlow;
    if (frozen) s = T.boss ? s*0.15 : 0;
    if (T.ranged) { if (d < 190) s = -s*0.8; else if (d < 250) s = 0; }
    if (T.keep) { if (d < T.keep-60) s = -s*0.7; else if (d < T.keep+40) s = 0; }
    let ux = ex/d, uy = ey/d;
    if (e.wait > 0) { s = 0; if (!frozen) { e.wait -= dt; if (e.wait <= 0) e.dash = 0.5; } }
    if (e.dash > 0 && !frozen) {
      e.dash -= dt; ux = e.dx; uy = e.dy; s = 560;
      if (e.dash <= 0 && e.chain > 0) { e.chain--; startDash(e, 0.45); }
    }
    e.x += ux*s*dt; e.y += uy*s*dt;
    if (ex) e.dir = ex > 0 ? 1 : -1;
    if (!frozen) {
      if (d < T.r + 12) { hitPlayer(e.dmg); if (state !== 'play') return; }
      if (T.ranged) { e.at -= dt; if (e.at <= 0 && d < 520) { if (!e.warn) { e.warn = true; e.at = 0.5; } else { e.warn = false; e.at = 2.4 + Math.random(); ebul(e.x, e.y, Math.atan2(ey, ex), 150, e.dmg, '#d070ff', 6); } } }
      else if (T.boss) bossAttack(e, dt, d);
    }
    if (d > spawnDist() + 250 && !T.boss) { const a = Math.random()*6.28, dd = spawnDist(); e.x = P.x+Math.cos(a)*dd; e.y = P.y+Math.sin(a)*dd; }
  }

  // 적 탄환
  for (const b of ebs) {
    b.x += b.vx*dt; b.y += b.vy*dt; b.life -= dt;
    if (Math.hypot(b.x-P.x, b.y-P.y) < b.r + 11) { b.life = 0; hitPlayer(b.dmg); if (state !== 'play') return; }
  }
  ebs = ebs.filter(b => b.life > 0);

  // 보스 경고 장판
  for (const h of haz) {
    if (h.t > 0) {
      h.t -= dt;
      if (h.t <= 0) {
        h.boom = 0.25;
        if (h.dmg > 0 && hazHit(h, P.x, P.y)) { hitPlayer(h.dmg); if (state !== 'play') return; }
        if (h.k === 'c') addParts(h.x, h.y, h.col, 10);
      }
    } else h.boom -= dt;
  }
  haz = haz.filter(h => h.t > 0 || h.boom > 0);

  // 청(蒼)
  P.orbs = [];
  if (lv.blue) {
    P.orbA += dt * 3.2;
    const n = lv.blue, R = 62 + lv.blue*4;
    for (let i=0;i<n;i++){ const a = P.orbA + i*Math.PI*2/n; P.orbs.push({ x:P.x+Math.cos(a)*R, y:P.y+Math.sin(a)*R }); }
    for (const o of P.orbs) for (const e of enemies){
      if (e.dead) continue;
      const T = TYPES[e.type], dd = Math.hypot(e.x-o.x, e.y-o.y);
      // 蒼의 인력: 가까운 잡몹을 구체 쪽으로 끌어당김
      if (dd < 110 && dd > 1 && !T.boss) { e.x += (o.x-e.x)/dd*45*dt; e.y += (o.y-e.y)/dd*45*dt; }
      if (e.bt > 0) continue;
      if (dd < T.r + 14) { hurt(e, 9 + lv.blue*4, '#7ec8ff'); e.bt = 0.3; }
    }
  }

  // 적(赫)
  P.redT -= dt;
  if (P.redT <= 0 && lv.red) {
    const target = nearest(P.x, P.y, 600);
    if (target) {
      P.redT = 1.0 * cdMul();
      const n = 1 + Math.floor(lv.red/2);
      const base = Math.atan2(target.y-P.y, target.x-P.x);
      for (let i=0;i<n;i++){
        const a = base + (i-(n-1)/2)*0.25;
        projs.push({ x:P.x, y:P.y, vx:Math.cos(a)*420, vy:Math.sin(a)*420, life:1.6, pierce:3+Math.floor(lv.red/2), dmg:14+lv.red*6, hit:new Set() });
      }
    }
  }
  for (const p of projs){
    p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt;
    for (const e of enemies){
      if (e.dead || p.hit.has(e)) continue;
      if (Math.hypot(e.x-p.x, e.y-p.y) < TYPES[e.type].r + 9){
        p.hit.add(e); hurt(e, p.dmg, '#ff7070'); p.pierce--;
        if (p.pierce <= 0) { p.life = 0; break; }
      }
    }
  }
  projs = projs.filter(p => p.life > 0);

  // 자(茈)
  if (lv.purple) {
    P.purT -= dt;
    if (P.purT <= 0) {
      const tg = nearest(P.x, P.y, 500);
      if (tg) {
        P.purT = 5.5 * cdMul() * ((lv.evo && curChar === 'gojo') ? 0.7 : 1);
        const ev = (lv.evo && curChar === 'gojo') ? 1.5 : 1, r = (100 + lv.purple*18)*ev, dmg = (50 + lv.purple*30)*ev;
        blasts.push({ x:tg.x, y:tg.y, r, dmg, wait:0.5, life:0.5, max:0.5 }); // 赫와 蒼이 합쳐진 뒤 폭발
        bub('허식 「茈」', 1.3);
      } else P.purT = 0.3;
    }
  }
  for (const b of blasts) {
    if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0) for (const e of enemies) if (!e.dead && Math.hypot(e.x-b.x, e.y-b.y) < b.r + TYPES[e.type].r) hurt(e, b.dmg, '#d58bff');
    } else b.life -= dt;
  }
  blasts = blasts.filter(b => b.wait > 0 || b.life > 0);

  enemies = enemies.filter(e => !e.dead);
  if (won) { endRun(true); return; }

  // 아이템
  for (const it of items) {
    if (Math.hypot(it.x-P.x, it.y-P.y) < 26) {
      it.got = true;
      if (it.type === 'magnet') { gems.forEach(g => g.pull = true); say('경험치 전부 흡수!', '#5ef0ff'); }
      else if (it.type === 'chest') { if (typeof onChest === 'function') onChest(); }
      else { P.hp = Math.min(P.maxhp, P.hp + P.maxhp*0.3); addText(P.x, P.y-34, '회복!', '#6f6'); }
    }
  }
  items = items.filter(i => !i.got);

  // 경험치
  const magR = (70 + lv.mag*45) * S.mag;
  for (const g of gems){
    const d = Math.hypot(P.x-g.x, P.y-g.y) || 1;
    if (g.pull || d < magR) { const sp2 = g.pull ? 700 : 340; g.x += (P.x-g.x)/d*sp2*dt; g.y += (P.y-g.y)/d*sp2*dt; }
    if (d < 14) { g.got = true; xp += g.v * S.xp; }
  }
  gems = gems.filter(g => !g.got);
  if (xp >= need) { xp -= need; level++; need = Math.floor(4 + level*level*0.9); openLevelUp(); }

  texts.forEach(s => { s.y -= 30*dt; s.life -= dt; }); texts = texts.filter(s => s.life > 0);
  parts.forEach(p => { p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
}

function pick(k){
  lv[k]++;
  bub(['한계 따윈 없어', '이게 최강의 성장이지', '좋아, 슬슬 진심이다'][Math.floor(Math.random()*3)], 1.6);
  if (k === 'hp') { P.maxhp += 25; P.hp = Math.min(P.maxhp, P.hp + 40); }
  if (k === 'domain' && lv.domain === 1) P.domT = 8;
  state = 'play';
}

/* =========================================================
   그리기
   ========================================================= */
const fmt = s => String(Math.floor(s/60)).padStart(2,'0') + ':' + String(Math.floor(s%60)).padStart(2,'0');

function circle(x, y, r, col){ ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

function draw(){
  if (state === 'home') { drawHome(); return; }
  const W = cv.width, H = cv.height;
  drawGround(theme);
  if (theme.prop === 'shrine') drawVeins(0.55, 0.3);
  drawSukunaDomain();
  if (typeof drawAmbient === 'function') drawAmbient(theme);
  ctx.save();
  { const z = 1 + 0.16*Math.max(0, P.cast) + (P.dom > 0 ? 0.04 : 0), sh = (P.cast > 0 ? 6*P.cast : 0) + SHAKE;
    ctx.translate(W/2 + (Math.random()-0.5)*sh, H/2 + (Math.random()-0.5)*sh); ctx.scale(z, z); ctx.translate(-W/2, -H/2); }
  ctx.translate(Math.round(W/2 - cam.x), Math.round(H/2 - cam.y));

  for (const g of gems){
    const big = g.v >= 4;
    if (typeof fxDraw === 'function' && fxDraw('fx_proj', big ? 5 : 4, g.x, g.y, big ? 36 : 26)) continue;   // 보석 그림 (fx-sheets.js)
    ctx.fillStyle = big ? '#ff7ad9' : '#5ef0ff'; const s = big ? 12 : 8; ctx.fillRect(g.x-s/2, g.y-s/2, s, s);
    ctx.fillStyle = '#fff'; ctx.fillRect(g.x-s/2+2, g.y-s/2+2, 3, 3);
  }
  for (const it of items){
    const bob = Math.sin(performance.now()/200)*3;
    if (it.type === 'magnet') {
      ctx.fillStyle = '#e33'; ctx.fillRect(it.x-10, it.y-10+bob, 6, 16); ctx.fillStyle = '#35e'; ctx.fillRect(it.x+4, it.y-10+bob, 6, 16);
      ctx.fillStyle = '#bbb'; ctx.fillRect(it.x-10, it.y+6+bob, 20, 5); ctx.fillStyle = '#fff'; ctx.fillRect(it.x-10, it.y-10+bob, 6, 3); ctx.fillRect(it.x+4, it.y-10+bob, 6, 3);
    } else {
      if (it.type === 'chest') drawChest(it.x, it.y+bob);
      else { ctx.fillStyle = '#2c8'; ctx.fillRect(it.x-4, it.y-10+bob, 8, 20); ctx.fillRect(it.x-10, it.y-4+bob, 20, 8); }
    }
  }

  for (const b of blasts){
    if (b.wait > 0) { const kk = 1 - b.wait/0.5, off = 130*(1-kk); circle(b.x-off, b.y, 12+6*kk, '#ff2a3a'); circle(b.x+off, b.y, 12+6*kk, '#2f7bff'); ctx.globalAlpha = 0.5; circle(b.x, b.y, 8+22*kk, '#e8d0ff'); ctx.globalAlpha = 1; continue; }
    const k = 1 - b.life/b.max, r = b.r*(0.4+0.6*k);
    ctx.globalAlpha = b.life/b.max * (typeof SHEETS !== 'undefined' && SHEETS.fx_purple && SHEETS.fx_purple.ok ? 0.3 : 1);   // 폭발 그림이 있으면 바탕 원은 옅게
    circle(b.x, b.y, r, '#b05cff'); circle(b.x, b.y, r*0.55, '#f0d8ff');
    ctx.globalAlpha = 1;
  }

  for (const h of haz) {
    ctx.save(); ctx.translate(h.x, h.y);
    const shape = (k) => { if (h.k === 'c') { ctx.beginPath(); ctx.arc(0, 0, h.r*k, 0, 7); ctx.fill(); } else { ctx.rotate(h.a); ctx.fillRect(-h.len/2, -h.w*k/2, h.len, h.w*k); } };
    if (h.t > 0) {
      const prog = 1 - h.t/h.max;
      ctx.fillStyle = h.col; ctx.globalAlpha = 0.14 + 0.1*Math.sin(performance.now()/55); shape(1);
      ctx.globalAlpha = 0.4; shape(prog);
    } else { ctx.fillStyle = '#fff'; ctx.globalAlpha = Math.max(0, h.boom/0.25); shape(1); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  if (lv.inf){
    const r = 36 + lv.inf*10;
    ctx.strokeStyle = 'rgba(140,200,255,0.55)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(120,180,255,0.07)'; ctx.fill();
  }

  enemies.sort((a,b) => a.y-b.y);
  for (const e of enemies){
    let s = (e.phase >= 2 && SPR[e.type + '2']) ? SPR[e.type + '2'] : SPR[e.type], T = TYPES[e.type], img = e.fl > 0 ? s.f : s.n;
    if (typeof bossSheetFrame === 'function') { const cs = bossSheetFrame(e); if (cs) { s = cs; img = e.fl > 0 ? cs.f : cs.n; } }
    if (T.boss) { // 보스 오라 (페이즈가 오를수록 커짐)
      ctx.globalAlpha = 0.14 + 0.06*Math.sin(performance.now()/180);
      circle(e.x, e.y, T.r*(1.6 + 0.35*e.phase), T.col); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + s.h*0.42, s.w*0.36, Math.max(4, s.h*0.09), 0, 0, 7); ctx.fill();
    if (e.type === 'mahito') drawMahitoFx(e, s);
    const pz = T.boss && typeof attackPose === 'function' ? attackPose(e, s) : null;      // 특급 주령의 공격 모션 (boss-motion.js)
    ctx.save(); ctx.translate(Math.round(e.x + (pz ? pz.ox : 0)), Math.round(e.y + Math.sin(performance.now()/130+e.x)*2 + (pz ? pz.oy : 0)));
    if (pz) { const fy = s.h*0.42; ctx.translate(0, fy); ctx.rotate(pz.rot); ctx.scale(pz.sx, pz.sy); ctx.translate(0, -fy); }
    ctx.scale(e.dir, 1);
    ctx.drawImage(pz && typeof armlessImg === 'function' ? armlessImg(s, img) : img, -s.w/2, -s.h/2);
    if (pz && typeof drawBossArms === 'function') drawBossArms(e, s);                  // 공격 중에는 팔을 따로 휘두른다 (boss-motion.js)
    ctx.restore();
    if (e.type === 'jogo') drawJogoFx(e, s);
    if (e.frozen) { ctx.globalAlpha = 0.35; circle(e.x, e.y, T.r + 4, '#9fd2ff'); ctx.globalAlpha = 1; }
    if (e.type === 'brute'){
      ctx.fillStyle = '#300'; ctx.fillRect(e.x-s.w/2, e.y-s.h/2-8, s.w, 4);
      ctx.fillStyle = '#e33'; ctx.fillRect(e.x-s.w/2, e.y-s.h/2-8, s.w*Math.max(0, e.hp/e.maxhp), 4);
    }
  }

  for (const b of ebs){
    if (typeof EBUL_ART !== 'undefined' && EBUL_ART[b.col] !== undefined && fxDraw('fx_proj', EBUL_ART[b.col], b.x, b.y, b.r*6, Math.atan2(b.vy, b.vx))) continue;
    ctx.globalAlpha = 0.35; circle(b.x - b.vx*0.04, b.y - b.vy*0.04, b.r*0.8, b.col); circle(b.x - b.vx*0.08, b.y - b.vy*0.08, b.r*0.6, b.col);
    ctx.globalAlpha = 1; circle(b.x, b.y, b.r, b.col); circle(b.x, b.y, b.r*0.5, '#fff');
  }

  // 플레이어
  const moving = keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
  const domOn = P.dom > 0 || P.cast > 0, nowS = performance.now()/1000;
  const spr = pickPlayerSprite(domOn, moving);
  const bob = moving ? Math.round(Math.sin(P.step*Math.PI)*2) : Math.round(Math.sin(nowS*2.5));
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(P.x, P.y+32, 16, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(Math.round(P.x), Math.round(P.y+bob)); ctx.scale(P.face*PSQ.x, PSQ.y);
  const flick = P.inv > 0 && Math.floor(P.inv*20)%2 === 0;
  ctx.drawImage(flick ? spr.f : spr.n, -spr.w/2, -spr.h/2);
  if (!flick && typeof drawGearOverlay === 'function') drawGearOverlay(domOn, X && X.atkT > 0);
  if (domOn) for (const ex of [-6, 6]) { ctx.globalAlpha = 0.35 + 0.2*Math.sin(nowS*10); circle(ex, EYE.y, 6, '#7fe8ff'); ctx.globalAlpha = 1; circle(ex, EYE.y, 2, '#e8fcff'); }
  ctx.restore();
  if (domOn) { ctx.strokeStyle = 'rgba(127,232,255,' + (0.4 + 0.2*Math.sin(nowS*6)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, 44 + 4*Math.sin(nowS*5), 0, 7); ctx.stroke(); }
  if (P.bubble) { // 말풍선
    ctx.font = 'bold 13px ' + UI_FONT; const tw = ctx.measureText(P.bubble.s).width + 18, bx = P.x - tw/2, by = P.y - 78;
    ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, tw, 24); ctx.fillRect(P.x-5, by+24, 10, 6);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, tw, 24);
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.fillText(P.bubble.s, P.x, by+17);
  }

  for (const o of P.orbs){
    if (typeof fxDraw === 'function' && fxDraw('fx_proj', 1, o.x, o.y, 58, nowS*5)) continue;   // 蒼 구체 그림
    ctx.globalAlpha = 0.25; circle(o.x, o.y, 24 + 3*Math.sin(nowS*8), '#4a90ff'); ctx.globalAlpha = 1;
    circle(o.x, o.y, 14, '#2f7bff'); circle(o.x, o.y, 9, '#9fd2ff'); ctx.fillStyle = '#fff'; ctx.fillRect(o.x-4, o.y-6, 5, 5);
    for (let j=0;j<3;j++) { const a = nowS*6 + j*2.09; ctx.fillStyle = '#cfe6ff'; ctx.fillRect(o.x + Math.cos(a)*20 - 2, o.y + Math.sin(a)*20 - 2, 4, 4); }
  }
  for (const p of projs){ if (p.home && typeof drawShikiDog === 'function' && drawShikiDog(p)) continue; if (!p.col && typeof fxDraw === 'function' && fxDraw('fx_proj', 0, p.x, p.y, (p.rad || 9)*6, Math.atan2(p.vy, p.vx))) continue; const pc = p.col || '#ff2a3a', pr = p.rad || 9; ctx.globalAlpha = 0.3; circle(p.x - p.vx*0.03, p.y - p.vy*0.03, pr*0.9, pc); circle(p.x - p.vx*0.06, p.y - p.vy*0.06, pr*0.65, pc); ctx.globalAlpha = 1; circle(p.x, p.y, pr, pc); circle(p.x, p.y, pr*0.45, '#ffd0d0'); }
  for (const p of parts){ ctx.globalAlpha = Math.min(1, p.life*3); ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 4, 4); }
  ctx.globalAlpha = 1;
  drawTexts();
  if (typeof drawExtrasWorld === 'function') drawExtrasWorld();
  ctx.restore();

  // 저주력 입자 + 비네트
  const now = performance.now()/1000;
  for (const m of motes){
    const x = (m.x*W + Math.sin(now*0.6 + m.y*9)*20 + W) % W, y = ((m.y*H - now*m.v) % H + H) % H;
    ctx.fillStyle = `rgba(${theme.mote},${0.25 + 0.2*Math.sin(now*2+m.x*20)})`; ctx.fillRect(x, y, m.s, m.s);
  }
  const vg = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.35, W/2, H/2, Math.max(W,H)*0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, theme.vig || 'rgba(0,0,8,0.7)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (P.hitFlash > 0) { const g2 = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.3, W/2, H/2, Math.max(W,H)*0.7); g2.addColorStop(0, 'rgba(255,0,0,0)'); g2.addColorStop(1, 'rgba(255,0,0,' + Math.min(0.6, P.hitFlash*1.6) + ')'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); }
  if (P.endFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (P.endFlash/0.4*0.8) + ')'; ctx.fillRect(0, 0, W, H); }

  if (typeof drawTimeTint === 'function') drawTimeTint();
  if (P.dom > 0) drawDomain();
  drawHUD();
  if (state === 'levelup') drawLevelUp();
  if (state === 'pause') overlay('일시 정지', 'P 또는 Esc로 계속');
  if (state === 'dead') overlay('주력 고갈', `스테이지 ${stage} · 생존 ${fmt(t)} · 처치 ${kills} · 레벨 ${level}\n획득 골드 +${run.gold}\nEnter 또는 클릭으로 홈으로 돌아가기`, '#ff6060');
  if (state === 'win') overlay(`스테이지 ${stage} 클리어`, `처치 ${kills} · 클리어 보너스 포함\n획득 골드 +${run.gold}\n스테이지 ${stage+1} 해금\nEnter 또는 클릭으로 홈으로 돌아가기`, '#7ec8ff');
}

// 조고 연출: 머리 위 증기, 주변을 도는 불타는 용암 바위, 바닥의 불꽃
// 마히토 연출: 영혼 잔상, 돌진 잔상/예고, 떠다니는 영혼 조각, 2페이즈 칼날 팔
function drawMahitoFx(e, s){
  const now = performance.now()/1000;
  for (const k of [-1, 1]) { // 무위전변: 일렁이는 반투명 분신
    ctx.save(); ctx.globalAlpha = 0.22 + 0.08*Math.sin(now*5);
    ctx.translate(Math.round(e.x + k*(7 + 4*Math.sin(now*4+k))), Math.round(e.y + Math.sin(now*3+k)*3)); ctx.scale(e.dir, 1);
    ctx.drawImage(s.n, -s.w/2, -s.h/2); ctx.restore();
  }
  if (e.dash > 0) for (let i=1;i<=4;i++) { // 돌진 잔상
    ctx.save(); ctx.globalAlpha = 0.34 - i*0.07; ctx.translate(Math.round(e.x - e.dx*i*26), Math.round(e.y - e.dy*i*26)); ctx.scale(e.dir, 1);
    ctx.drawImage(s.n, -s.w/2, -s.h/2); ctx.restore();
  }
  if (e.wait > 0) { // 돌진 전 기를 모으는 수렴 고리
    ctx.strokeStyle = 'rgba(126,200,255,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.x, e.y, 20 + 90*Math.min(1, e.wait/0.7), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 0.75;
  for (let i=0;i<6;i++) { // 영혼 조각
    const a = now*1.4 + i*1.047, rr = 66 + 8*Math.sin(now*3+i);
    ctx.fillStyle = i%2 ? '#7ec8ff' : '#b9a6ff'; ctx.fillRect(e.x + Math.cos(a)*rr - 3, e.y + Math.sin(a)*rr*0.8 - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  if (e.phase >= 2) for (const side of [-1, 1]) { // 팔이 칼날로 변형
    const sw = Math.sin(now*6 + side)*0.15;
    ctx.save(); ctx.translate(e.x + side*s.w*0.46, e.y - 6); ctx.rotate(side*1.1 + sw);
    ctx.fillStyle = '#6a8a98'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(0, -80); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(0, -70); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawJogoFx(e, s){
  const now = performance.now()/1000, top = e.y - s.h/2;
  for (let i=0;i<5;i++) { // 증기
    const k = (now*0.8 + i*0.2) % 1;
    ctx.globalAlpha = (1-k)*0.5; ctx.fillStyle = '#f0f0f5';
    ctx.fillRect(e.x - 6 + Math.sin(now*3+i*2)*8, top - k*40, 8 - k*4, 8 - k*4);
  }
  ctx.globalAlpha = 1;
  const n = 4 + e.phase*2, R = 74 + 6*Math.sin(now*2);
  for (let i=0;i<n;i++) { // 용암 바위
    const a = now*(0.9 + 0.2*e.phase) + i*Math.PI*2/n, x = e.x + Math.cos(a)*R, y = e.y + 10 + Math.sin(a)*R*0.55;
    ctx.fillStyle = '#ff8a1c'; ctx.fillRect(x-9, y-11, 18, 22);
    ctx.fillStyle = '#4a1d14'; ctx.fillRect(x-6, y-8, 12, 16);
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(x-3, y-8, 4, 4);
    for (let j=0;j<3;j++) { // 불꽃
      const f = (now*3 + j*0.33 + i) % 1;
      ctx.globalAlpha = 1-f; ctx.fillStyle = j ? '#ff5a10' : '#ffd24a';
      ctx.fillRect(x - 4 + (j-1)*5, y - 12 - f*18, 6 - f*3, 8 - f*4);
    }
    ctx.globalAlpha = 1;
  }
  if (e.phase >= 2) { // 2페이즈: 몸에서 불길이 치솟음
    for (let i=0;i<8;i++) {
      const f = (now*2.2 + i*0.125) % 1;
      ctx.globalAlpha = (1-f)*0.8; ctx.fillStyle = i%2 ? '#ff4010' : '#ffb030';
      ctx.fillRect(e.x - s.w/2 + i*(s.w/8) + 4, e.y + s.h/2 - 6 - f*50, 8 - f*4, 14 - f*6);
    }
    ctx.globalAlpha = 1;
  }
}

function drawDomain(){
  const W = cv.width, H = cv.height, cx = W/2, cy = H/2, now = performance.now()/1000;
  const age = P.domMax - P.dom, fade = Math.max(0, Math.min(1, age*3, P.dom*4));
  const art = typeof domArt === 'function' && domArt('gojo');   // 배경 그림이 있으면 바닥 자리에 깔리므로 어두운 막·은하 점은 생략 (fx-sheets.js)
  if (!art) { ctx.fillStyle = 'rgba(2,0,20,' + (0.72*fade) + ')'; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = fade;
  if (!art) {
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W,H)*0.55);
  g.addColorStop(0, 'rgba(190,225,255,0.45)'); g.addColorStop(0.35, 'rgba(110,90,220,0.22)'); g.addColorStop(1, 'rgba(0,0,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i=0;i<260;i++){ // 은하 소용돌이
    const arm = i%3, tt = i/260, r = 24 + tt*Math.max(W,H)*0.62, a = arm*2.094 + tt*8 + now*0.22;
    const x = cx + Math.cos(a)*r, y = cy + Math.sin(a)*r*0.6, sz = 2 + (i%3)*2;
    ctx.fillStyle = i%7===0 ? '#bfe0ff' : i%5===0 ? '#b79cff' : '#eef6ff';
    ctx.fillRect(x, y, sz, sz);
  }
  }
  for (let i=0;i<16;i++){ // 흘러드는 정보의 줄기
    const hh = hash(i,9); ctx.fillStyle = 'rgba(159,210,255,' + (0.2+0.3*hh) + ')';
    const x = ((now*(260+hh*360) + hh*W) % (W+300)) - 150; ctx.fillRect(x, hh*H, 60+hh*140, 2);
  }
  ctx.strokeStyle = 'rgba(170,210,255,0.45)'; ctx.lineWidth = 2;
  for (let i=0;i<4;i++){ ctx.beginPath(); ctx.ellipse(cx, cy, 120+i*90+Math.sin(now*2+i)*8, (120+i*90)*0.45, now*0.3+i, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;

  if (P.cast > 0) { // 컷인 연출
    const c = 1 - P.cast, slide = Math.min(1, c*5), bandH = 250;
    ctx.fillStyle = 'rgba(0,0,10,0.88)'; ctx.fillRect(0, cy-bandH/2, W*slide, bandH);
    ctx.fillStyle = '#9fd2ff'; ctx.fillRect(0, cy-bandH/2-4, W*slide, 4); ctx.fillRect(0, cy+bandH/2, W*slide, 4);
    ctx.save(); ctx.beginPath(); ctx.rect(0, cy-bandH/2, W*slide, bandH); ctx.clip();
    ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.lineWidth = 2;
    for (let i=0;i<26;i++){ const y = cy - bandH/2 + hash(i,21)*bandH, x = ((now*900*(0.5+hash(i,22)) + hash(i,23)*W) % (W+400)) - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x+120+hash(i,24)*120, y); ctx.stroke(); }
    ctx.restore();
    // 눈가리개를 내리고 육안을 드러낸 고죠 (인을 맺은 손)
    const sp = CHAR_SETS.gojo.d[0], px = W*0.27 - (1-slide)*220;
    if (!(typeof drawCutinPortrait === 'function' && drawCutinPortrait('gojo', px, cy))) {
    ctx.save(); ctx.translate(px, cy+14); ctx.scale(5, 5);
    ctx.drawImage(sp.n, -sp.w/2, -sp.h/2);
    for (const ex of [-6, 6]) { ctx.globalAlpha = 0.35; circle(ex, EYE.y, 4, '#7fe8ff'); ctx.globalAlpha = 1; circle(ex, EYE.y, 2.4, '#e8fcff'); }
    ctx.restore();
    }
    const ta = Math.min(1, Math.max(0, (c-0.15)*5));
    ctx.globalAlpha = ta; ctx.textAlign = 'center'; ctx.shadowColor = '#7fd0ff'; ctx.shadowBlur = 20;
    ctx.font = 'bold 58px ' + UI_FONT; ctx.fillStyle = '#d8ecff'; ctx.fillText('領域展開', W*0.64, cy-14);
    ctx.font = 'bold 80px ' + UI_FONT; ctx.fillStyle = '#ffffff'; ctx.fillText('無量空處', W*0.64, cy+70);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    if (c < 0.12) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - c/0.12) + ')'; ctx.fillRect(0, 0, W, H); }
  } else {
    ctx.textAlign = 'center'; ctx.font = 'bold 22px ' + UI_FONT; ctx.fillStyle = 'rgba(220,240,255,0.85)'; ctx.fillText('無量空處', cx, 110);
  }
  ctx.fillStyle = '#9fd2ff'; ctx.fillRect(cx-100, H-40, 200*(P.dom/P.domMax), 6);
}

function drawHUD(){
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#000a'; ctx.fillRect(0, 0, W, 22);
  { const xg = ctx.createLinearGradient(0, 0, 0, 22); xg.addColorStop(0, '#6aa6ff'); xg.addColorStop(1, '#1c44b0'); ctx.fillStyle = xg; }
  ctx.fillRect(0, 0, W*Math.min(1, xp/need), 22);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, W*Math.min(1, xp/need), 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px ' + UI_FONT; ctx.textAlign = 'left';
  ctx.fillText('LV ' + level, 8, 16);
  ctx.textAlign = 'center'; ctx.font = 'bold 25px ' + TIMER_FONT;
  ctx.fillText(fmt(t), W/2, 46);
  ctx.font = '12px ' + UI_FONT; ctx.fillStyle = '#bcd';
  const nb = bossN < 3 ? `다음 보스 ${fmt(BOSS_EVERY*(bossN+1) - t)}` : '최종 보스를 쓰러뜨려라!';
  ctx.fillText(`스테이지 ${stage} · ${theme.name} · ${nb}`, W/2, 62);
  ctx.textAlign = 'right'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillStyle = '#fff';
  ctx.fillText('처치 ' + kills, W-10, 16);
  ctx.fillStyle = '#ffd86b'; ctx.fillText('골드 ' + Math.round(run.gold), W-10, 42);

  const px = Math.round(W/2 - cam.x + P.x), py = Math.round(H/2 - cam.y + P.y);
  ctx.fillStyle = '#300'; ctx.fillRect(px-22, py+36, 44, 5);
  ctx.fillStyle = '#4f4'; ctx.fillRect(px-22, py+36, 44*Math.max(0, P.hp/P.maxhp), 5);

  ctx.textAlign = 'left'; ctx.font = '12px ' + UI_FONT;
  let y = 66;
  for (const k in lv) if (lv[k]) { ctx.fillStyle = '#cfe'; ctx.fillText(UPGRADES[k].name + '  Lv' + lv[k], 10, y); y += 16; }
  if (lv.domain) {
    ctx.fillStyle = '#9fd2ff';
    ctx.fillText(P.dom > 0 ? '무량공처 발동 중!' : `무량공처 ${Math.max(0, Math.ceil(P.domT))}s`, 10, y+4);
  }

  const boss = enemies.find(e => TYPES[e.type].boss);
  if (boss) {
    const T = TYPES[boss.type], bw = Math.min(520, W-40), bx = W/2-bw/2;
    ctx.fillStyle = '#000b'; ctx.fillRect(bx-3, 74, bw+6, 22);
    ctx.fillStyle = '#400'; ctx.fillRect(bx, 77, bw, 10);
    ctx.fillStyle = T.col; ctx.fillRect(bx, 77, bw*Math.max(0, boss.hp/boss.maxhp), 10);
    ctx.fillStyle = '#000'; T.phases.forEach(p => ctx.fillRect(bx + bw*p - 1, 75, 3, 14));
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 12px ' + UI_FONT;
    ctx.fillText(`${T.name}  [PHASE ${boss.phase}/${T.phases.length+1}]`, W/2, 94);
  }
  if (banner) {
    ctx.globalAlpha = Math.min(1, banner.t); ctx.textAlign = 'center'; ctx.font = 'bold 30px ' + UI_FONT;
    ctx.fillStyle = '#000'; ctx.fillText(banner.text, W/2+2, H*0.26+2);
    ctx.fillStyle = banner.col; ctx.fillText(banner.text, W/2, H*0.26);
    if (banner.sub) { ctx.font = '15px ' + UI_FONT; ctx.fillStyle = '#000'; ctx.fillText(banner.sub, W/2+1, H*0.26+31); ctx.fillStyle = '#fff'; ctx.fillText(banner.sub, W/2, H*0.26+30); }
    ctx.globalAlpha = 1;
  }
}

function drawLevelUp(){
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#000b'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 32px ' + UI_FONT;
  ctx.fillText(levelUpTitle || '레벨 업 · 술식을 선택하세요', W/2, H/2 - 150);
  const cw = 220, ch = 200, gap = 24, total = choices.length*cw + (choices.length-1)*gap;
  cardRects = [];
  choices.forEach((k, i) => {
    const x = W/2 - total/2 + i*(cw+gap), y = H/2 - 110;
    cardRects.push({ x, y, w:cw, h:ch });
    uiPanel(x, y, cw, ch, UPGRADES[k].reward ? '#ffd86b' : (k === 'evo' ? '#ffd24a' : '#7ec8ff'), mouse.x >= x && mouse.x <= x+cw && mouse.y >= y && mouse.y <= y+ch);
    ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 15px ' + UI_FONT; ctx.fillText(`[${i+1}]`, x+cw/2, y+26);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px ' + UI_FONT; wrap(UPGRADES[k].name, x+cw/2, y+60, cw-20, 22);
    ctx.fillStyle = '#ffd86b'; ctx.font = '14px ' + UI_FONT;
    ctx.fillText(UPGRADES[k].tag || (lv[k] === 0 ? 'NEW!' : `Lv ${lv[k]} → ${lv[k]+1}`), x+cw/2, y+112);
    ctx.fillStyle = '#bcd'; ctx.font = '13px ' + UI_FONT; wrap(UPGRADES[k].desc(lv[k]), x+cw/2, y+140, cw-24, 18);
  });
}
function wrap(text, x, y, maxW, lh){
  let line = '', yy = y;
  for (const ch of text) {
    if (ctx.measureText(line+ch).width > maxW) { ctx.fillText(line, x, yy); line = ch; yy += lh; } else line += ch;
  }
  ctx.fillText(line, x, yy);
}
function overlay(title, sub, col){
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#000b'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = col || '#fff'; ctx.font = 'bold 48px ' + UI_FONT;
  ctx.fillText(title, W/2, H/2 - 40);
  ctx.fillStyle = '#ddd'; ctx.font = '18px ' + UI_FONT;
  sub.split('\n').forEach((l, i) => ctx.fillText(l, W/2, H/2 + 8 + i*28));
}

/* ---------- 홈 화면 (스테이지 선택 + 상점) ---------- */

/* ---------- 루프 ---------- */
let last = performance.now();
let loopErr = null;
function loop(now){
  try {
    const dt = Math.min(0.05, (now - last)/1000); last = now;
    let sc = 1;
    if (state === 'play' && P && P.cast > 0) { P.cast = Math.max(0, P.cast - dt); sc = 0.25; }
    const nSteps = (typeof GAME_SPEED === 'number') ? GAME_SPEED : 1;
    for (let i = 0; i < nSteps; i++) update(dt*sc);
    draw();
  } catch (e) {
    if (!loopErr) console.error(e);
    loopErr = e;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, cv.width, 90);
    ctx.fillStyle = '#ff8080'; ctx.font = '14px ' + UI_FONT; ctx.textAlign = 'left';
    ctx.fillText('오류: ' + (e && e.message), 12, 28);
    ctx.fillText(String(e && e.stack || '').split('\n').slice(1, 3).join('  '), 12, 52);
    ctx.fillText('F5 로 새로고침 / 개발자도구(F12) 콘솔을 확인하세요', 12, 76);
  }
  requestAnimationFrame(loop);
}
// 나머지 스크립트(js/*.js)가 모두 로드된 뒤에 시작
addEventListener('load', () => { last = performance.now(); requestAnimationFrame(loop); });
