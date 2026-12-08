/* =========================================================
   audio.js — WebAudio 합성 효과음 + 절차적 BGM (외부 파일 없음)
   브라우저 정책상 첫 클릭/키 입력 뒤에 소리가 시작된다. M 키: 음소거
   ========================================================= */
const AU = { ctx:null, master:null, sfxG:null, bgmG:null, muted:false, mode:'~', next:0, step:0, last:{} };
try { AU.muted = localStorage.getItem('jjk_mute') === '1'; } catch (e) {}

function audioInit(){
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = (typeof AudioContext !== 'undefined' && AudioContext) || (typeof webkitAudioContext !== 'undefined' && webkitAudioContext);
  if (!C) return;
  AU.ctx = new C();
  AU.master = AU.ctx.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.5; AU.master.connect(AU.ctx.destination);
  AU.sfxG = AU.ctx.createGain(); AU.sfxG.gain.value = 0.8; AU.sfxG.connect(AU.master);
  AU.bgmG = AU.ctx.createGain(); AU.bgmG.gain.value = 0.28; AU.bgmG.connect(AU.master);
}
['mousedown', 'keydown'].forEach(ev => addEventListener(ev, audioInit));
function setMuted(m){
  AU.muted = m;
  try { localStorage.setItem('jjk_mute', m ? '1' : '0'); } catch (e) {}
  if (AU.master) AU.master.gain.value = m ? 0 : 0.5;
}

function tone(t, f, dur, type, vol, f2, dest){
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AU.sfxG); o.start(t); o.stop(t + dur + 0.02);
}
let _noiseBuf = null;
function noise(t, dur, vol, freq, dest){
  const c = AU.ctx;
  if (!_noiseBuf) { _noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = _noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; }
  const s = c.createBufferSource(); s.buffer = _noiseBuf; s.loop = true;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1500;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfxG); s.start(t); s.stop(t + dur + 0.02);
}

const SFX = {
  hit:    t => tone(t, 300, 0.05, 'square', 0.05, 150),
  kill:   t => tone(t, 520, 0.08, 'triangle', 0.07, 200),
  pain:   t => { tone(t, 180, 0.18, 'sawtooth', 0.16, 70); noise(t, 0.12, 0.15, 600); },
  shoot:  t => tone(t, 700, 0.09, 'square', 0.04, 300),
  charge: t => tone(t, 200, 0.5, 'sine', 0.12, 900),
  purple: t => { noise(t, 0.5, 0.35, 300); tone(t, 120, 0.5, 'sawtooth', 0.25, 40); tone(t, 500, 0.3, 'triangle', 0.15, 60); },
  domain: t => { tone(t, 60, 2.0, 'sine', 0.35, 40); tone(t, 880, 1.4, 'triangle', 0.12, 1760); noise(t, 0.8, 0.2, 2500); tone(t + 0.3, 1320, 1.0, 'sine', 0.08); },
  level:  t => { [523, 659, 784, 1047].forEach((f, i) => tone(t + i*0.07, f, 0.18, 'triangle', 0.12)); },
  evo:    t => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i*0.08, f, 0.25, 'triangle', 0.13)); },
  pickup: t => { tone(t, 880, 0.08, 'square', 0.06); tone(t + 0.07, 1320, 0.12, 'square', 0.06); },
  boss:   t => { tone(t, 80, 1.2, 'sawtooth', 0.3, 50); tone(t + 0.1, 120, 1.0, 'sawtooth', 0.2, 70); noise(t, 0.4, 0.2, 200); },
  kok:    t => { tone(t, 90, 0.2, 'square', 0.25, 40); noise(t, 0.15, 0.3, 900); },
  bolt:   t => { noise(t, 0.25, 0.3, 3000); tone(t, 1500, 0.2, 'sawtooth', 0.1, 200); },
  slash:  t => noise(t, 0.12, 0.2, 4000),
  speech: t => { tone(t, 330, 0.25, 'square', 0.12, 260); tone(t + 0.05, 220, 0.3, 'square', 0.1, 180); },
  boom:   t => { noise(t, 0.18, 0.2, 700); tone(t, 140, 0.15, 'square', 0.1, 50); },
  buy:    t => { tone(t, 660, 0.06, 'square', 0.07); tone(t + 0.06, 990, 0.1, 'square', 0.07); },
  win:    t => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i*0.12, f, 0.3, 'triangle', 0.14)); },
  lose:   t => { [330, 262, 208, 165].forEach((f, i) => tone(t + i*0.2, f, 0.4, 'sawtooth', 0.12)); },
};
const SFX_GAP = { hit:0.06, kill:0.05, shoot:0.08, slash:0.1, boom:0.08 };
function sfx(n){
  if (!AU.ctx || AU.muted || !SFX[n]) return;
  const t = AU.ctx.currentTime;
  if (AU.last[n] && t - AU.last[n] < (SFX_GAP[n] || 0.03)) return;
  AU.last[n] = t;
  try { SFX[n](t); } catch (e) {}
}

/* ---------- BGM: 미야코부시 음계(A B C E F) 기반 절차 생성 ---------- */
const MIDI = n => 440 * Math.pow(2, (n - 69) / 12);
const DEG = [0, 2, 3, 7, 8];
const degNote = (base, d) => base + DEG[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
const BGM = {
  home: { bpm:70,  base:57, vol:0.7, perc:false, bass:[0,0,3,2],
          mel:[0,null,null,null,2,null,null,null,3,null,null,null,2,null,0,null, 0,null,null,null,4,null,null,null,3,null,2,null,0,null,null,null] },
  play: { bpm:108, base:57, vol:1.0, perc:true, bass:[0,3,2,4],
          mel:[0,null,2,null,3,null,2,null,4,null,3,2,0,null,null,null, 0,null,2,null,3,null,5,null,4,3,2,null,0,null,null,null] },
  boss: { bpm:150, base:52, vol:1.1, perc:true, kick:true, bass:[0,0,1,0],
          mel:[0,0,null,3,0,null,2,3,0,0,null,3,5,null,4,3, 0,0,null,3,0,null,2,3,5,4,3,2,0,null,2,null] },
};

function bgmMode(){
  if (state === 'home' || state === 'dex' || state === 'hub' || state === 'dev' || state === 'save') return 'home';
  if (state === 'dead' || state === 'win') return '';
  if (typeof P !== 'undefined' && P && P.dom > 0) return 'domain';
  if (typeof enemies !== 'undefined' && enemies && enemies.some(e => TYPES[e.type].boss)) return 'boss';
  return 'play';
}

function bgmUpdate(){
  const c = AU.ctx;
  if (!c || AU.muted) return;
  const mode = bgmMode();
  if (mode !== AU.mode || AU.next < c.currentTime - 0.5) { AU.mode = mode; AU.step = 0; AU.next = c.currentTime + 0.05; }
  if (!mode) return;
  if (mode === 'domain') { // 무량공처: 정적 + 낮은 울림
    if (c.currentTime >= AU.next) { tone(AU.next, 55, 2.4, 'sine', 0.5, null, AU.bgmG); tone(AU.next + 1.2, 1760, 1.6, 'sine', 0.05, null, AU.bgmG); AU.next += 2.2; }
    return;
  }
  const B = BGM[mode], sd = 60 / B.bpm / 2;
  while (AU.next < c.currentTime + 0.3) {
    const s = AU.step % 32, t = AU.next, m = B.mel[s];
    if (m != null) tone(t, MIDI(degNote(B.base + 24, m)), sd*1.6, 'triangle', 0.16*B.vol, null, AU.bgmG);
    if (s % 8 === 0) tone(t, MIDI(degNote(B.base - 12, B.bass[Math.floor(s/8) % 4])), sd*7, 'sine', 0.3*B.vol, null, AU.bgmG);
    if (B.perc && s % 2 === 1) noise(t, 0.04, 0.05, 7000, AU.bgmG);
    if (B.kick && s % 4 === 0) tone(t, 120, 0.12, 'sine', 0.35, 45, AU.bgmG);
    AU.next += sd; AU.step++;
  }
}
