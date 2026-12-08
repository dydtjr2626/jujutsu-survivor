/* =========================================================
   gear-options.js — 장비 옵션/세트 효과 · 펫 진화 · 적 변이
   ========================================================= */
save.petEvo = save.petEvo || {};

/* =========================================================
   장비: 보조 옵션 + 세트 효과
   ========================================================= */
const AFFIXES = [
  { k:'atk',  label:'피해',        base:0.03 }, { k:'hp',   label:'최대 체력',   base:0.05 }, { k:'spd',  label:'이동속도',   base:0.025 },
  { k:'xp',   label:'경험치',      base:0.04 }, { k:'cd',   label:'쿨타임 감소', base:0.02 }, { k:'gold', label:'골드 획득',  base:0.05 },
  { k:'mag',  label:'흡수 범위',   base:0.06 }, { k:'regen',label:'체력 재생',   base:0.10, abs:true }, { k:'ult', label:'궁극기 충전', base:0.05 },
];
const AFX = {}; AFFIXES.forEach(a => AFX[a.k] = a);
const SETS = {
  koryu:   { name:'주술고전',   names:{ weapon:'주술고전 목검', armor:'주술고전 교복', charm:'결계 부적' },       b2:{ cd:0.06 },  b3:{ hp:0.10 },  t2:'쿨타임 -6%',      t3:'최대 체력 +10%' },
  shibuya: { name:'시부야',     names:{ weapon:'시부야의 흑철도', armor:'특급 방호복', charm:'육안의 파편' },     b2:{ spd:0.06 }, b3:{ xp:0.12 },  t2:'이동속도 +6%',    t3:'경험치 +12%' },
  malev:   { name:'복마어주자', names:{ weapon:'천역모의 모조품', armor:'흑섬의 외투', charm:'주온 구슬' },       b2:{ atk:0.08 }, b3:{ ult:0.12 }, t2:'피해 +8%',        t3:'궁극기 충전 +12%' },
};
const SET_IDS = Object.keys(SETS);

/* 되돌릴 수 없는 버튼: 3초 안에 한 번 더 눌러야 실행 (더블클릭은 무시) */
let armed = { key:null, at:0 };
const isArmed = key => armed.key === key && performance.now() - armed.at < 3000;
function confirmTwice(key, fn){
  if (!isArmed(key)) armed = { key, at:performance.now() };
  else if (performance.now() - armed.at > 300) { armed.key = null; fn(); }
}
function newGear(grade, slot){
  slot = slot || ['weapon', 'armor', 'charm'][Math.floor(Math.random()*3)];
  const g = { id: save.gearSeq++, slot, grade, lv:0 };
  if (Math.random() < 0.6) { g.set = SET_IDS[Math.floor(Math.random()*SET_IDS.length)]; g.name = SETS[g.set].names[slot]; }
  else { const names = GEAR_NAMES[slot]; g.name = names[Math.floor(Math.random()*names.length)]; }
  if (slot === 'charm') g.ct = Math.floor(Math.random()*CHARM_TYPES.length);
  g.fx = [];
  const n = grade >= 3 ? 2 : grade === 2 ? 1 : 0, pool = AFFIXES.slice().sort(() => Math.random() - 0.5);
  for (let i=0;i<n;i++) g.fx.push({ k:pool[i].k, v: pool[i].base * (0.8 + 0.5*Math.random()) * (grade >= 3 ? 1.3 : 1) });
  return g;
}
const affixVal = (g, f) => f.v * (1 + 0.05*g.lv);
const affixText = g => (g.fx || []).map(f => { const a = AFX[f.k], v = affixVal(g, f); return '◆ ' + a.label + ' +' + (a.abs ? v.toFixed(2) + '/초' : (v*100).toFixed(1) + '%'); });
function setCounts(){
  const c = {};
  for (const sl of ['weapon', 'armor', 'charm']) { const g = save.gear.find(q => q.id === save.equipped[sl]); if (g && g.set) c[g.set] = (c[g.set] || 0) + 1; }
  return c;
}
function setBonusList(){
  const c = setCounts(), out = [];
  for (const id in c) { const S0 = SETS[id]; if (c[id] >= 2) out.push({ id, n:c[id], text:S0.t2, b:S0.b2 }); if (c[id] >= 3) out.push({ id, n:c[id], text:S0.t3, b:S0.b3 }); }
  return out;
}
const _start4 = start;
start = function(){
  _start4();
  const add = (k, v) => {
    if (k === 'atk') S.atk *= 1 + v; else if (k === 'hp') S.maxhp = Math.round(S.maxhp * (1 + v)); else if (k === 'spd') S.spd *= 1 + v;
    else if (k === 'xp') S.xp *= 1 + v; else if (k === 'cd') S.cd = Math.max(0.5, S.cd * (1 - v)); else if (k === 'gold') S.gold *= 1 + v;
    else if (k === 'mag') S.mag *= 1 + v; else if (k === 'regen') S.regen += v; else if (k === 'ult') X.ultRate = (X.ultRate || 1) * (1 + v);
  };
  for (const sl of ['weapon', 'armor', 'charm']) { const g = save.gear.find(q => q.id === save.equipped[sl]); if (g) (g.fx || []).forEach(f => add(f.k, affixVal(g, f))); }
  const sb = setBonusList(); sb.forEach(b => { for (const k in b.b) add(k, b.b[k]); });
  P.maxhp = S.maxhp; P.hp = P.maxhp; X.mutNotice = false;
  if (sb.length) X.toasts.push({ text:'세트 효과: ' + sb.map(b => SETS[b.id].name + '(' + b.n + ') ' + b.text).join(' · '), t:5 });
};

function gearCard(x, y, w, h, g, sel){
  const gr = GRADES[g.grade], eq = save.equipped[g.slot] === g.id;
  if (typeof UI_SLOT !== 'undefined' && UI_SLOT.ok) drawSlotFrame(x, y, w, h, sel ? 1 : 0);   // 칸 틀 그림 (등급 색은 왼쪽 띠)
  else { ctx.fillStyle = sel ? '#243064' : '#10152e'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = gr.col; ctx.lineWidth = sel ? 4 : 2; ctx.strokeRect(x, y, w, h); }
  ctx.fillStyle = gr.col; ctx.fillRect(x, y, 5, h);
  const ix = typeof drawGearIcon === 'function' && drawGearIcon(g, x + 10, y + 5, h - 10) ? h - 2 : 0;   // 장비 아이콘 (fx-sheets.js)
  ctx.fillStyle = gr.col; ctx.textAlign = 'left'; ctx.font = 'bold 13px ' + UI_FONT; ctx.fillText('[' + gr.n + '] ' + g.name + (g.lv ? ' +' + g.lv : ''), x + 12 + ix, y + 20);
  ctx.fillStyle = '#cfe'; ctx.font = '12px ' + UI_FONT; ctx.fillText(SLOT_NAME[g.slot] + ' · ' + gearText(g), x + 12 + ix, y + 40);
  ctx.textAlign = 'right';
  if (eq) { ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 11px ' + UI_FONT; ctx.fillText('장착중', x + w - 8, y + 16); }
  ctx.fillStyle = '#ffd24a'; ctx.font = '11px ' + UI_FONT; ctx.fillText('◆'.repeat((g.fx || []).length), x + w - 8, y + 32);
  if (g.set) { ctx.fillStyle = '#9fd0ff'; ctx.font = '10px ' + UI_FONT; ctx.fillText(SETS[g.set].name + ' 세트', x + w - 8, y + 44); }
  homeRects.push({ x, y, w, h, fn: () => { gearSel = g.id; sfx('buy'); } });
}

function hubGear(button){
  ['weapon', 'armor', 'charm'].forEach((sl, i) => {
    const x = 20 + i*226, y = 92, w = 214, h = 66, g = save.gear.find(q => q.id === save.equipped[sl]);
    if (typeof UI_SLOT !== 'undefined' && UI_SLOT.ok) { drawSlotFrame(x, y, w, h, 0); if (g) { ctx.fillStyle = GRADES[g.grade].col; ctx.fillRect(x + 4, y + 8, 4, h - 16); } }
    else { ctx.fillStyle = '#0d1126'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = g ? GRADES[g.grade].col : '#445'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#9ab'; ctx.font = '11px ' + UI_FONT; ctx.fillText('장착: ' + SLOT_NAME[sl], x + 16, y + 16);
    if (g) { const ix = typeof drawGearIcon === 'function' && drawGearIcon(g, x + 14, y + 22, 38) ? 44 : 0;
      ctx.textAlign = 'left'; ctx.fillStyle = GRADES[g.grade].col; ctx.font = 'bold 13px ' + UI_FONT; ctx.fillText(g.name + (g.lv ? ' +' + g.lv : ''), x + 16 + ix, y + 36); ctx.fillStyle = '#cfe'; ctx.font = '12px ' + UI_FONT; ctx.fillText(gearText(g), x + 16 + ix, y + 54); homeRects.push({ x, y, w, h, fn: () => { gearSel = g.id; } }); }
    else { ctx.fillStyle = '#667'; ctx.font = '13px ' + UI_FONT; ctx.fillText('(비어 있음)', x + 16, y + 42); }
  });
  const sb = setBonusList();
  ctx.textAlign = 'center'; ctx.font = '12px ' + UI_FONT; ctx.fillStyle = sb.length ? '#ffd86b' : '#778';
  ctx.fillText(sb.length ? '세트 효과: ' + sb.map(b => SETS[b.id].name + '(' + b.n + ') ' + b.text).join(' · ') : '같은 세트 장비를 2~3개 장착하면 세트 효과가 발동합니다', 350, 172);
  const list = save.gear.slice().sort((a, b) => b.grade - a.grade || b.lv - a.lv || a.id - b.id), per = 10, pages = Math.max(1, Math.ceil(list.length / per));
  gearPage = Math.min(gearPage, pages - 1);
  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 13px ' + UI_FONT; ctx.fillText('— 보유 장비 (' + list.length + '/' + GEAR_CAP + ') —', 20, 186);
  list.slice(gearPage*per, gearPage*per + per).forEach((g, i) => gearCard(20 + (i%2)*340, 192 + Math.floor(i/2)*55, 320, 50, g, gearSel === g.id));
  button(230, 474, 50, 30, '◀', () => { gearPage = Math.max(0, gearPage - 1); }, null, gearPage > 0, 14);
  button(420, 474, 50, 30, '▶', () => { gearPage = Math.min(pages - 1, gearPage + 1); }, null, gearPage < pages - 1, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText((gearPage + 1) + ' / ' + pages, 350, 494);

  if (typeof UI_PANEL !== 'undefined' && UI_PANEL.ok) drawPanelFrame(20, 512, 660, 142, 0.34);   // 장비 상세 창: 패널 틀 그림
  else { ctx.fillStyle = '#0d1126'; ctx.fillRect(20, 512, 660, 142); ctx.strokeStyle = '#334'; ctx.lineWidth = 2; ctx.strokeRect(20, 512, 660, 142); }
  const g = save.gear.find(q => q.id === gearSel);
  if (!g) { ctx.fillStyle = '#667'; ctx.textAlign = 'center'; ctx.font = '14px ' + UI_FONT; ctx.fillText('장비를 선택하면 장착 / 강화 / 분해할 수 있습니다.', 350, 590); }
  else {
    const gr = GRADES[g.grade], eq = save.equipped[g.slot] === g.id;
    const tx = typeof drawGearIcon === 'function' && drawGearIcon(g, 48, 524, 56) ? 116 : 58;   // 장비 아이콘 (fx-sheets.js), 있으면 글자를 오른쪽으로
    ctx.textAlign = 'left'; ctx.fillStyle = gr.col; ctx.font = 'bold 16px ' + UI_FONT;
    ctx.fillText('[' + gr.n + '] ' + g.name + '  (' + SLOT_NAME[g.slot] + (g.set ? ' · ' + SETS[g.set].name + ' 세트' : '') + ')  강화 ' + g.lv + '/' + ENH_MAX, tx, 538);
    ctx.fillStyle = '#cfe'; ctx.font = '13px ' + UI_FONT; ctx.fillText('현재: ' + gearText(g), tx, 560);
    if (g.lv < ENH_MAX) { ctx.fillStyle = '#ffd86b'; ctx.fillText('강화 후: ' + gearText(Object.assign({}, g, { lv:g.lv + 1 })), tx, 578); }
    ctx.fillStyle = '#ffd24a'; ctx.font = '12px ' + UI_FONT;
    const af = affixText(g); if (!af.length) { ctx.fillStyle = '#667'; af.push('보조 옵션 없음 (희귀 이상에서 생김)'); }
    af.forEach((t, i) => ctx.fillText(t, 380, 560 + i*18));
    button(30, 596, 150, 48, eq ? '장착 해제' : '장착', () => toggleEquip(g), '#6fe08a', true, 15);
    const c = enhCost(g);
    button(195, 596, 230, 48, g.lv >= ENH_MAX ? '최대 강화' : '강화 (' + c + ' G)', () => { if (g.lv < ENH_MAX && save.gold >= c) { save.gold -= c; g.lv++; persist(); sfx('evo'); } }, '#ffd86b', g.lv < ENH_MAX && save.gold >= c, 15);
    const sv = sellVal(g);
    const sellKey = 'sell' + g.id;
    button(440, 596, 230, 48, isArmed(sellKey) ? '한 번 더 눌러 분해' : '분해 (+' + sv + ' G)', () => confirmTwice(sellKey, () => { if (eq) delete save.equipped[g.slot]; save.gear.splice(save.gear.indexOf(g), 1); save.gold += sv; gearSel = null; persist(); sfx('buy'); }), '#ff8a8a', true, 15);
  }
  button(20, 664, 240, 44, '장비 뽑기 (' + GACHA_COST + ' G)', () => { if (save.gold >= GACHA_COST) { save.gold -= GACHA_COST; const n = newGear(pickGrade(GACHA_W)); addGear(n); gearSel = n.id; persist(); sfx('level'); } }, '#ffd86b', save.gold >= GACHA_COST, 14);
  button(280, 664, 240, 44, isArmed('sellCommon') ? '한 번 더 눌러 분해' : '일반 등급 일괄 분해', () => confirmTwice('sellCommon', () => {
    const eq = Object.values(save.equipped); let gain = 0;
    save.gear = save.gear.filter(q => { if (q.grade === 0 && !eq.includes(q.id)) { gain += sellVal(q); return false; } return true; });
    save.gold += gain; if (!save.gear.find(q => q.id === gearSel)) gearSel = null; persist(); sfx('buy');
  }), '#7ec8ff', true, 14);
}

/* =========================================================
   펫 진화 (Lv5 + 골드)
   ========================================================= */
const PET_EVO = {
  panda: { name:'대왕 판다',   cost:3000, pal:{ k:'#2a1450', w:'#fff3c8' } },
  shiro: { name:'신수 시로',   cost:3500, pal:{ k:'#3a6aff', w:'#eaf6ff' } },
  candy: { name:'특급 캔디',   cost:4000, pal:{ p:'#c070ff', w:'#ffffff', k:'#2a1450' } },
  ban:   { name:'대천사 반전', cost:5000, pal:{ g:'#ffe14d', y:'#fff6a0', w:'#ffffff' } },
};
const PET_SPR_EVO = {}, PET_BIG_EVO = {};
for (const id of PET_ORDER) {
  const pal = Object.assign({}, PET_PAL, PET_EVO[id].pal);
  PET_SPR_EVO[id] = spriteSet(PET_ROWS[id], pal, 4); PET_BIG_EVO[id] = spriteSet(PET_ROWS[id], pal, 5);
  for (const s of [PET_SPR_EVO[id], PET_BIG_EVO[id]]) { s.n = outlined(s.n, 2, '#0b0b14'); s.w += 4; s.h += 4; }
}
const petName = id => save.petEvo[id] ? PET_EVO[id].name : PETS[id].name;
const petFx = (id, L) => { const E = save.petEvo[id] ? 1 : 0; return ({
  panda: '돌진 피해 ' + Math.round((20 + 10*L)*(E ? 1.8 : 1)) + ' / 범위 ' + (64 + 4*L + (E ? 30 : 0)) + ' / 쿨 ' + (2.6 - 0.2*L - (E ? 0.4 : 0)).toFixed(1) + '초',
  shiro: '탄 피해 ' + Math.round((8 + 4*L)*(E ? 1.5 : 1)) + (E ? ' x2' : '') + ' / 쿨 ' + (1.4 - 0.1*L).toFixed(1) + '초',
  candy: '탄 피해 ' + Math.round((6 + 3*L)*(E ? 1.4 : 1)) + ' x' + (E ? 5 : 3) + ' / 쿨 ' + (1.7 - 0.1*L).toFixed(1) + '초',
  ban:   '회복 ' + Math.round((4 + 2*L)*(E ? 1.8 : 1)) + ' / 범위 ' + (E ? 140 : 90) + ' / 쿨 ' + (6 - 0.4*L).toFixed(1) + '초',
})[id]; };

function updatePet(dt){
  const pt = X.pet; if (!pt) return;
  const L = save.pets[pt.id] || 1, E = !!save.petEvo[pt.id], hx = P.x + (P.face > 0 ? -38 : 38), hy = P.y + 14 + Math.sin(performance.now()/300)*3;
  pt.cd -= dt;
  if (pt.id === 'panda') {
    if (pt.state === 'follow') {
      pt.x += (hx - pt.x)*Math.min(1, dt*5); pt.y += (hy - pt.y)*Math.min(1, dt*5);
      if (pt.cd <= 0) { const tg = nearest(P.x, P.y, 380); if (tg) { pt.state = 'dash'; pt.tg = tg; } else pt.cd = 0.4; }
    } else if (pt.state === 'dash') {
      const tg = pt.tg;
      if (!tg || tg.dead) pt.state = 'back';
      else {
        const dx = tg.x - pt.x, dy = tg.y - pt.y, d = Math.hypot(dx, dy) || 1, st = Math.min(560*dt, d);
        pt.x += dx/d*st; pt.y += dy/d*st;
        if (d < TYPES[tg.type].r + 16) {
          const R = 64 + 4*L + (E ? 30 : 0), dmg = (20 + 10*L)*(E ? 1.8 : 1);
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - pt.x, e.y - pt.y) < R + TYPES[e.type].r) hurt(e, dmg, '#ffffff');
          ringFx(pt.x, pt.y, 6, R, E ? '#ffd24a' : '#ffffff', 0.3, 4); if (E) ringFx(pt.x, pt.y, 6, R*0.6, '#c070ff', 0.4, 3);
          sfx('boom'); pt.state = 'back'; pt.cd = 2.6 - 0.2*L - (E ? 0.4 : 0);
        }
      }
    } else {
      const dx = hx - pt.x, dy = hy - pt.y, d = Math.hypot(dx, dy) || 1, st = Math.min(420*dt, d);
      pt.x += dx/d*st; pt.y += dy/d*st; if (d < 30) pt.state = 'follow';
    }
    return;
  }
  pt.x += (hx - pt.x)*Math.min(1, dt*5); pt.y += (hy - pt.y)*Math.min(1, dt*5);
  if (pt.cd > 0) return;
  if (pt.id === 'shiro') {
    const tg = nearest(pt.x, pt.y, 520);
    if (tg) {
      pt.cd = 1.4 - 0.1*L; const b = Math.atan2(tg.y - pt.y, tg.x - pt.x), n = E ? 2 : 1, dmg = (8 + 4*L)*(E ? 1.5 : 1);
      for (let i=0;i<n;i++) { const a = b + (i - (n-1)/2)*0.4; projs.push({ x:pt.x, y:pt.y, vx:Math.cos(a)*360, vy:Math.sin(a)*360, life:1.8, pierce:E ? 2 : 1, dmg, hit:new Set(), home:true, col:E ? '#8fb8ff' : '#f0f0ff', rad:E ? 8 : 6 }); }
    } else pt.cd = 0.3;
  } else if (pt.id === 'candy') {
    const tg = nearest(pt.x, pt.y, 520);
    if (tg) {
      pt.cd = 1.7 - 0.1*L; const b = Math.atan2(tg.y - pt.y, tg.x - pt.x), n = E ? 5 : 3, dmg = (6 + 3*L)*(E ? 1.4 : 1);
      for (let i=0;i<n;i++) { const a = b + (i - (n-1)/2)*0.26; projs.push({ x:pt.x, y:pt.y, vx:Math.cos(a)*380, vy:Math.sin(a)*380, life:1.4, pierce:1, dmg, hit:new Set(), col:E ? '#c070ff' : '#ff7ad9', rad:6 }); }
    } else pt.cd = 0.3;
  } else if (pt.id === 'ban') {
    pt.cd = 6 - 0.4*L; const heal = Math.round((4 + 2*L)*(E ? 1.8 : 1)), R = E ? 140 : 90, dmg = (10 + 4*L)*(E ? 1.6 : 1);
    P.hp = Math.min(P.maxhp, P.hp + heal); addText(P.x, P.y - 40, '+' + heal, '#6f6'); ringFx(pt.x, pt.y, 6, R, E ? '#ffe14d' : '#8fe8a8', 0.5, 4);
    for (const e of enemies) if (!e.dead && Math.hypot(e.x - pt.x, e.y - pt.y) < R) hurt(e, dmg, '#8fe8a8');
  }
}
function drawPet(){
  if (!X || !X.pet) return;
  const pt = X.pet, E = !!save.petEvo[pt.id], s = E ? PET_SPR_EVO[pt.id] : PET_SPR[pt.id], bob = Math.round(Math.sin(performance.now()/180)*2);
  if (E) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(glowSprite('#ffd24a'), pt.x - 34, pt.y - 34, 68, 68); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(pt.x, pt.y + (E ? 18 : 14), E ? 14 : 11, 4, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(Math.round(pt.x), Math.round(pt.y + bob)); if (P.face < 0) ctx.scale(-1, 1);
  ctx.drawImage(s.n, -s.w/2, -s.h/2); ctx.restore();
}
function hubPets(button){
  PET_ORDER.forEach((id, i) => {
    const x = 20 + (i%2)*340, y = 96 + Math.floor(i/2)*190, w = 320, h = 178, P0 = PETS[id], L = save.pets[id] || 0, own = L > 0, act = save.pet === id, E = !!save.petEvo[id];
    uiPanel(x, y, w, h, act ? '#ffd86b' : own ? '#7ec8ff' : '#445', false);
    const sp = E ? PET_BIG_EVO[id] : PET_BIG[id]; ctx.globalAlpha = own ? 1 : 0.45; ctx.drawImage(sp.n, x + 14, y + 16); ctx.globalAlpha = 1;
    ctx.textAlign = 'left'; ctx.fillStyle = E ? '#ffd24a' : '#fff'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText((E ? '★ ' : '') + petName(id), x + 90, y + 34);
    ctx.fillStyle = '#ffd86b'; ctx.font = 'bold 12px ' + UI_FONT; ctx.fillText(own ? 'Lv ' + L + ' / 5' + (E ? '  (진화)' : '') : '미보유', x + 90, y + 54);
    ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText(P0.desc, x + 20, y + 92);
    ctx.fillStyle = '#cfe'; ctx.fillText(petFx(id, Math.max(1, L)), x + 20, y + 110);
    if (!own) button(x + 14, y + 122, 140, 44, '구매 (' + P0.cost + ' G)', () => { if (save.gold >= P0.cost) { save.gold -= P0.cost; save.pets[id] = 1; persist(); sfx('level'); } }, '#ffd86b', save.gold >= P0.cost, 13);
    else {
      const uc = 250*L, ec = PET_EVO[id].cost;
      if (L < 5) button(x + 14, y + 122, 140, 44, '강화 (' + uc + ' G)', () => { if (save.gold >= uc) { save.gold -= uc; save.pets[id]++; persist(); sfx('evo'); } }, '#ffd86b', save.gold >= uc, 13);
      else if (!E) button(x + 14, y + 122, 140, 44, '진화 (' + ec + ' G)', () => { if (save.gold >= ec) { save.gold -= ec; save.petEvo[id] = true; persist(); sfx('evo'); } }, '#ff9a50', save.gold >= ec, 13);
      else button(x + 14, y + 122, 140, 44, '진화 완료', () => {}, '#ffd24a', false, 13);
      button(x + 166, y + 122, 140, 44, act ? '장착 해제' : '장착', () => { save.pet = act ? '' : id; persist(); sfx('buy'); }, '#6fe08a', true, 13);
    }
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT; ctx.fillText('Lv5가 되면 골드로 진화할 수 있습니다. 진화하면 외형과 능력이 크게 강해집니다.', 350, 490);
}

/* =========================================================
   적 변이 (분열 / 자폭 / 방어막 / 질주) — 150초 이후부터 점점 늘어남
   ========================================================= */
const MUTS = {
  split:  { label:'분', col:'#6fe08a', name:'분열' },
  bomb:   { label:'폭', col:'#ff8a50', name:'자폭' },
  shield: { label:'막', col:'#7ec8ff', name:'방어막' },
  swift:  { label:'속', col:'#ffe14d', name:'질주' },
};
let NOMUT = false;
const _spawnEnemy4 = spawnEnemy;
spawnEnemy = function(type, px, py){
  _spawnEnemy4(type, px, py);
  const e = enemies[enemies.length - 1];
  if (!e || NOMUT || TYPES[type].boss || t < 150) return;
  if (Math.random() >= Math.min(0.35, (t - 150)/1800)) return;
  const ks = Object.keys(MUTS); e.mut = ks[Math.floor(Math.random()*ks.length)];
  if (e.mut === 'shield') e.shield = e.maxhp*0.6;
  else if (e.mut === 'swift') { e.spdMul = 1.5; e.hp *= 0.7; e.maxhp = e.hp; }
  else if (e.mut === 'bomb') e.spdMul = 1.25;
};

const _update4 = update;
update = function(dt){
  _update4(dt);
  if (state !== 'play' || !X) return;
  if (!X.mutNotice && t >= 180) { X.mutNotice = true; say('변이 주령 출현', '#ff9a50', '분열 · 자폭 · 방어막 · 질주 — 머리 위 표식을 확인하세요'); sfx('boss'); }
  for (const e of enemies) {
    if (e.dead || e.mut !== 'bomb') continue;
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (!e.fuse && d < 100) { e.fuse = 0.6; e.spdMul = 0.15; hazCircle(e.x, e.y, 82, 0.6, e.dmg*1.6, '#ff6030'); sfx('boom'); }
    else if (e.fuse > 0) { e.fuse -= dt; if (e.fuse <= 0) { e.fuse = -1; e.spdMul = 1; ringFx(e.x, e.y, 10, 82, '#ff6030', 0.3, 6); hurt(e, 1e12, '#ffffff', true); } }
  }
};

const _killEnemy4 = killEnemy;
killEnemy = function(e){
  _killEnemy4(e);
  if (!X || !e.mut) return;
  run.gold += TYPES[e.type].gold*0.5*S.gold*stg.gold;       // 변이 처치 보너스
  if (e.mut === 'split') {
    NOMUT = true;
    for (let i=0;i<2;i++) { spawnEnemy('fly', e.x + (i ? 18 : -18), e.y + 8); const c = enemies[enemies.length - 1]; c.hp = c.maxhp = Math.max(4, e.maxhp*0.3); c.dmg = e.dmg*0.7; }
    NOMUT = false;
  }
};

const _dEW4 = drawExtrasWorld;
drawExtrasWorld = function(){
  _dEW4();
  for (const e of enemies) {
    if (e.dead || !e.mut) continue;
    const M = MUTS[e.mut], r = TYPES[e.type].r;
    if (e.shield > 0) { ctx.globalAlpha = 0.55 + 0.2*Math.sin(performance.now()/150); ctx.strokeStyle = '#7ec8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, r + 6, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (e.mut === 'bomb' && e.fuse > 0) { ctx.globalAlpha = 0.5 + 0.4*Math.sin(performance.now()/60); ctx.fillStyle = '#ff6030'; ctx.beginPath(); ctx.arc(e.x, e.y, r + 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.font = 'bold 11px ' + UI_FONT; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(M.label, e.x, e.y - r - 6); ctx.fillStyle = M.col; ctx.fillText(M.label, e.x, e.y - r - 6);
  }
};
