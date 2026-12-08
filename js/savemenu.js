/* =========================================================
   savemenu.js — 세이브 관리 (저장 슬롯 3개 / 파일 내보내기·불러오기 / 코드 복사·붙여넣기 / 초기화)
   ========================================================= */
let LAST_SAVE = 0;
const _persist9 = persist;
persist = function(){ _persist9(); if (!DEV.on) LAST_SAVE = Date.now(); };

const SLOT_COUNT = 3, SLOT_KEY = n => 'jjk_slot_' + n;
let saveMsg = { text:'', t:0, ok:true }, saveOpenedAt = 0, resetArm = -1e9;
const say9 = (text, ok = true) => { saveMsg = { text, t:4, ok }; };

/* 불러온 데이터를 안전한 형태로 교정 */
function fixSave(o){
  const s = Object.assign({ gold:0, unlocked:1, shop:{} }, (o && typeof o === 'object' && !Array.isArray(o)) ? o : {});
  if (typeof s.gold !== 'number' || !isFinite(s.gold)) s.gold = 0;
  if (typeof s.unlocked !== 'number' || !isFinite(s.unlocked) || s.unlocked < 1) s.unlocked = 1;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(s.shop)) s.shop = {};
  s.chars = obj(s.chars) ? s.chars : { gojo:1 }; s.chars.gojo = 1;
  s.char = CHARS[s.char] ? s.char : 'gojo';
  if (!(s.diff >= 0 && s.diff <= 3)) s.diff = 1;
  ['dex', 'ach', 'charLv', 'petEvo', 'equipped'].forEach(k => { if (!obj(s[k])) s[k] = {}; });
  if (!obj(s.pets)) s.pets = { panda:1 };
  if (!Array.isArray(s.gear)) s.gear = [];
  if (typeof s.gearSeq !== 'number') s.gearSeq = 1 + s.gear.reduce((m, g) => Math.max(m, (g && g.id) || 0), 0);
  if (s.pet === undefined) s.pet = 'panda';
  s.stats = Object.assign({ runs:0, wins:0, kills:0, domains:0, events:0 }, obj(s.stats) ? s.stats : {});
  return s;
}
function applyLoaded(o){
  if (DEV.on) { say9('개발자 모드 중에는 불러오기가 비활성화됩니다. 먼저 개발자 모드를 끄세요.', false); return false; }
  save = fixSave(o); persist(); gearSel = null; hubChar = null; selStage = save.unlocked; return true;
}
const summary = s => '골드 ' + Math.round(s.gold || 0) + ' · 스테이지 ' + (s.unlocked || 1) + ' · 캐릭터 ' + Object.keys(s.chars || { gojo:1 }).length + '/' + CHAR_ORDER.length + ' · 장비 ' + ((s.gear || []).length);
const fmtTime = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };
function readSlot(n){ try { const r = JSON.parse(localStorage.getItem(SLOT_KEY(n))); return r && r.data ? r : null; } catch (e) { return null; } }

/* ---------- 슬롯 ---------- */
function slotSave(n){
  if (DEV.on) return say9('개발자 모드 중에는 저장이 비활성화됩니다. 먼저 개발자 모드를 끄세요.', false);
  try { localStorage.setItem(SLOT_KEY(n), JSON.stringify({ t:Date.now(), data:save })); persist(); say9('슬롯 ' + n + '에 저장했습니다.  (' + fmtTime(Date.now()) + ')'); sfx('level'); }
  catch (e) { say9('저장에 실패했습니다: 브라우저가 저장소를 막고 있어요. 파일 내보내기를 이용하세요.', false); }
}
function slotLoad(n){
  const r = readSlot(n); if (!r) return say9('슬롯 ' + n + '은(는) 비어 있습니다.', false);
  if (applyLoaded(r.data)) { say9('슬롯 ' + n + '을(를) 불러왔습니다.'); sfx('evo'); }
}
function slotDelete(n){ try { localStorage.removeItem(SLOT_KEY(n)); say9('슬롯 ' + n + '을(를) 삭제했습니다.'); sfx('buy'); } catch (e) {} }

/* ---------- 파일 / 코드 ---------- */
function exportFile(){
  try {
    const blob = new Blob([JSON.stringify({ app:'jjk-survivor', v:1, t:Date.now(), data:save }, null, 1)], { type:'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'jujutsu-survivor-save.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    say9('저장 파일을 내려받았습니다. (jujutsu-survivor-save.json)'); sfx('level');
  } catch (e) { say9('파일 내보내기에 실패했습니다. 대신 코드 복사를 이용하세요.', false); }
}
function importFile(){
  if (DEV.on) return say9('개발자 모드 중에는 불러오기가 비활성화됩니다.', false);
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { try { const j = JSON.parse(rd.result); if (applyLoaded(j && j.data ? j.data : j)) { say9('파일에서 불러왔습니다.  (' + summary(save) + ')'); sfx('evo'); } } catch (e) { say9('올바른 저장 파일이 아닙니다.', false); } inp.remove(); };
    rd.readAsText(f);
  };
  document.body.appendChild(inp); inp.click();
}
const encodeSave = () => 'JJK1:' + btoa(unescape(encodeURIComponent(JSON.stringify(save))));
function decodeSave(txt){
  txt = String(txt || '').trim(); if (txt.indexOf('JJK1:') === 0) txt = txt.slice(5);
  return JSON.parse(decodeURIComponent(escape(atob(txt))));
}

/* 코드 입력/표시용 모달 (prompt 는 일부 환경에서 막히므로 직접 만든 창 사용) */
function codeModal(title, text, readonly, okLabel, onOk){
  const old = document.getElementById('jjk-modal'); if (old) old.remove();
  const wrap = document.createElement('div'); wrap.id = 'jjk-modal';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center';
  const box = document.createElement('div'); box.style.cssText = 'width:min(640px,92vw);background:#10153a;border:3px solid #7ec8ff;padding:16px;color:#fff;font:14px monospace';
  const h = document.createElement('div'); h.textContent = title; h.style.cssText = 'font-weight:bold;margin-bottom:8px;color:#ffd86b';
  const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = !!readonly; ta.rows = 8; ta.style.cssText = 'width:100%;box-sizing:border-box;background:#070a20;color:#cfe;border:2px solid #334;font:12px monospace;padding:6px';
  ['keydown', 'keyup', 'keypress'].forEach(ev => ta.addEventListener(ev, e => e.stopPropagation()));      // 입력한 글자가 게임 단축키로 가지 않게
  const row = document.createElement('div'); row.style.cssText = 'margin-top:10px;display:flex;gap:8px;justify-content:flex-end';
  const mkb = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'padding:6px 14px;font:14px monospace;cursor:pointer'; b.onclick = fn; return b; };
  const close = () => wrap.remove();
  if (onOk) row.appendChild(mkb(okLabel || '확인', () => { const v = ta.value; close(); onOk(v); }));
  row.appendChild(mkb(onOk ? '취소' : '닫기', close));
  box.appendChild(h); box.appendChild(ta); box.appendChild(row); wrap.appendChild(box); document.body.appendChild(wrap);
  ta.focus(); if (readonly) ta.select();
}
function copyCode(){
  const code = encodeSave();
  const fallback = () => codeModal('저장 코드 — 전체 선택 후 복사(Ctrl+C)하세요', code, true);
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(code).then(() => { say9('저장 코드를 클립보드에 복사했습니다.'); sfx('level'); }, fallback); return; } } catch (e) {}
  fallback();
}
function pasteCode(){
  if (DEV.on) return say9('개발자 모드 중에는 불러오기가 비활성화됩니다.', false);
  codeModal('저장 코드를 붙여넣고 [불러오기]를 누르세요', '', false, '불러오기', v => {
    try { if (applyLoaded(decodeSave(v))) { say9('코드에서 불러왔습니다.  (' + summary(save) + ')'); sfx('evo'); } } catch (e) { say9('올바른 저장 코드가 아닙니다.', false); }
  });
}
function resetAll(){
  if (DEV.on) return say9('개발자 모드 중에는 초기화가 비활성화됩니다.', false);
  if (performance.now() - resetArm > 3000) { resetArm = performance.now(); say9('정말 초기화할까요? 3초 안에 [전체 초기화]를 다시 누르면 진행 기록이 모두 지워집니다.', false); return; }
  resetArm = -1e9; applyLoaded({}); say9('진행 기록을 초기화했습니다.'); sfx('buy');
}

/* ---------- 판 도중에 닫으려 하면 경고 (골드·경험치는 판이 끝나야 저장됨) ---------- */
addEventListener('beforeunload', e => {
  if (DEV.on || !(state === 'play' || state === 'pause' || state === 'levelup')) return;
  e.preventDefault(); e.returnValue = '';
});

/* ---------- 화면 ---------- */
const _drawHome9 = drawHome;
drawHome = function(){
  _drawHome9();
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s, button = makeButton(mx, my);
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  button(530, 40, 156, 26, '저장 / 불러오기', () => { state = 'save'; saveOpenedAt = performance.now(); homeRects = []; sfx('buy'); }, '#6fe08a', true, 12);
  if (LAST_SAVE && !DEV.on) { ctx.textAlign = 'right'; ctx.fillStyle = '#6a9a7a'; ctx.font = '10px ' + UI_FONT; ctx.fillText('자동 저장됨 ' + fmtTime(LAST_SAVE), 686, 76); }
  ctx.restore();
};
addEventListener('keydown', e => { if (state === 'save' && e.code === 'Escape' && !document.getElementById('jjk-modal')) state = 'home'; });
addEventListener('mousedown', e => {
  if (state !== 'save' || performance.now() - saveOpenedAt < 80 || document.getElementById('jjk-modal')) return;
  const U = uiXform(), mx = (e.clientX - U.ox)/U.s, my = (e.clientY - U.oy)/U.s;
  for (let i = homeRects.length - 1; i >= 0; i--) { const r = homeRects[i]; if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { r.fn(); break; } }
});

function drawSaveScreen(){
  const now = performance.now(); homeBg(now);
  const U = uiXform(), mx = (mouse.x - U.ox)/U.s, my = (mouse.y - U.oy)/U.s;
  ctx.save(); ctx.translate(U.ox, U.oy); ctx.scale(U.s, U.s);
  homeRects = []; const button = makeButton(mx, my);
  ctx.textAlign = 'center'; ctx.fillStyle = '#6fe08a'; ctx.font = 'bold 28px ' + UI_FONT; ctx.fillText('저장 / 불러오기', 350, 40);
  ctx.fillStyle = '#9ab'; ctx.font = '12px ' + UI_FONT;
  wrap('진행 기록은 상점 구매·장비·판 종료 때 이 브라우저에 자동 저장됩니다. 브라우저를 바꾸거나 캐시를 지우면 사라질 수 있으니, 아래 슬롯·파일·코드로 따로 백업해 두세요.', 350, 64, 640, 18);

  if (DEV.on) { ctx.fillStyle = '#ff7070'; ctx.font = 'bold 13px ' + UI_FONT; ctx.fillText('개발자 모드 중에는 저장 / 불러오기가 비활성화됩니다 (개발자 모드를 끄면 사용 가능)', 350, 112); }
  else { ctx.fillStyle = '#cfe'; ctx.font = '13px ' + UI_FONT; ctx.fillText('현재 기록: ' + summary(save), 350, 112); }

  for (let n = 1; n <= SLOT_COUNT; n++) {
    const y = 128 + (n - 1)*92, r = readSlot(n);
    ctx.fillStyle = '#10152e'; ctx.fillRect(20, y, 660, 82); ctx.strokeStyle = r ? '#6fe08a' : '#445'; ctx.lineWidth = 2; ctx.strokeRect(20, y, 660, 82);
    ctx.textAlign = 'left'; ctx.fillStyle = r ? '#fff' : '#778'; ctx.font = 'bold 16px ' + UI_FONT; ctx.fillText('슬롯 ' + n, 34, y + 26);
    ctx.fillStyle = r ? '#9fd0ff' : '#667'; ctx.font = '12px ' + UI_FONT; ctx.fillText(r ? fmtTime(r.t) + ' 저장' : '비어 있음', 34, y + 46);
    ctx.fillStyle = r ? '#cfe' : '#556'; ctx.fillText(r ? summary(r.data) : '', 34, y + 66);
    button(380, y + 20, 92, 42, '저장', () => slotSave(n), '#6fe08a', !DEV.on, 14);
    button(480, y + 20, 100, 42, '불러오기', () => slotLoad(n), '#7ec8ff', !!r && !DEV.on, 13);
    button(588, y + 20, 80, 42, isArmed('slot' + n) ? '확인?' : '삭제', () => confirmTwice('slot' + n, () => slotDelete(n)), '#ff8a8a', !!r, 14);
  }

  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('— 백업 / 이전 —', 20, 424);
  button(20, 436, 322, 48, '파일로 내보내기 (.json)', exportFile, '#ffd86b', true, 14);
  button(358, 436, 322, 48, '파일에서 불러오기', importFile, '#7ec8ff', !DEV.on, 14);
  button(20, 494, 322, 48, '저장 코드 복사', copyCode, '#ffd86b', true, 14);
  button(358, 494, 322, 48, '저장 코드 붙여넣기', pasteCode, '#7ec8ff', !DEV.on, 14);

  ctx.textAlign = 'left'; ctx.fillStyle = '#cfe'; ctx.font = 'bold 14px ' + UI_FONT; ctx.fillText('— 위험 —', 20, 574);
  const armed = performance.now() - resetArm < 3000;
  button(20, 586, 322, 44, armed ? '정말 초기화? (다시 눌러 확인)' : '전체 초기화', resetAll, '#ff6060', !DEV.on, 14);

  if (saveMsg.t > 0) { saveMsg.t -= 1/60; ctx.textAlign = 'center'; ctx.globalAlpha = Math.min(1, saveMsg.t*2); ctx.fillStyle = saveMsg.ok ? '#6fe08a' : '#ff8a8a'; ctx.font = 'bold 13px ' + UI_FONT; wrap(saveMsg.text, 350, 660, 650, 18); ctx.globalAlpha = 1; }
  button(250, 722, 200, 44, '돌아가기', () => { state = 'home'; sfx('buy'); }, '#ffd86b', true, 16);
  ctx.restore();
}
const _draw9 = draw;
draw = function(){
  if (state === 'save') { drawSaveScreen(); bgmUpdate(); return; }
  _draw9();
};
