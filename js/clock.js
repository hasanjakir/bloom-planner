'use strict';
/* Bloom Planner: a clock for the weather city's time, as digital, analog or flip. */

const CLOCK_MODES = [['digital', 'Digital'], ['analog', 'Analog'], ['flip', 'Flip']];
function clockMode() { return state.settings.clockMode || 'flip'; }
function placeName() { return (state.wx && state.wx.place) ? state.wx.place.split(',')[0] : 'This device'; }
function clockParts() {
  const p = placeParts(new Date()); const h24 = !!state.settings.clock24;
  const hh = h24 ? p.h : (p.h % 12 || 12);
  return { ...p, hh, ap: h24 ? '' : (p.h < 12 ? 'AM' : 'PM'), h24 };
}
function clockSub() {
  const tz = validTz(placeTz()); const diff = tz ? tzOffset(tz) - -new Date().getTimezoneOffset() : 0;
  const p = clockParts(); const date = `${DOW[p.dow]} ${p.d} ${MON[p.mo]}`;
  if (!diff) return `${esc(placeName())} · ${date}`;
  const a = Math.abs(diff), txt = `${diff > 0 ? '+' : '−'}${Math.floor(a / 60)}h${a % 60 ? ' ' + (a % 60) + 'm' : ''}`;
  return `${esc(placeName())} · ${date} · <span title="${Math.floor(a / 60)}h${a % 60 ? ' ' + (a % 60) + 'm' : ''} ${diff > 0 ? 'ahead of' : 'behind'} this device">${txt}</span>`;
}
const two = n => String(n).padStart(2, '0');
function clockFace() {
  const m = clockMode(), p = clockParts();
  if (m === 'analog') {
    const ticks = Array.from({ length: 60 }, (_, i) => { const big = i % 5 === 0; const a = i * 6 * Math.PI / 180; const r1 = big ? 78 : 83, r2 = 89;
      return `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + r2 * Math.sin(a)}" y2="${100 - r2 * Math.cos(a)}" class="${big ? 'tk big' : 'tk'}"/>`; }).join('');
    const nums = [12, 3, 6, 9].map((n, i) => { const a = i * Math.PI / 2; return `<text x="${100 + 64 * Math.sin(a)}" y="${100 - 64 * Math.cos(a) + 7}" text-anchor="middle" class="num">${n}</text>`; }).join('');
    return `<svg viewBox="0 0 200 200" class="analog"><circle cx="100" cy="100" r="96" class="face"/>${ticks}${nums}
      <line id="hH" x1="100" y1="108" x2="100" y2="52" class="hand h"/><line id="hM" x1="100" y1="112" x2="100" y2="28" class="hand m"/>
      <line id="hS" x1="100" y1="118" x2="100" y2="20" class="hand s"/><circle cx="100" cy="100" r="5" class="pin"/></svg>`;
  }
  if (m === 'flip') {
    const cell = (id, v) => `<div class="fl" id="${id}" data-v="${v}"><span class="t"><b>${v}</b></span><span class="b"><b>${v}</b></span></div>`;
    const H = two(p.hh), M = two(p.m), S = two(p.s);
    return `<div class="flip"><div class="fl-grp">${cell('f0', H[0])}${cell('f1', H[1])}</div><span class="fl-colon">:</span><div class="fl-grp">${cell('f2', M[0])}${cell('f3', M[1])}</div>
      <div class="fl-side"><div class="fl-grp sm">${cell('f4', S[0])}${cell('f5', S[1])}</div>${p.ap ? `<span class="fl-ap" id="fAp">${p.ap}</span>` : ''}</div></div>`;
  }
  return `<div class="digital"><span class="dg-t" id="dgT">${p.h24 ? two(p.hh) : p.hh}:${two(p.m)}</span><span class="dg-s"><b id="dgS">${two(p.s)}</b><span id="dgAp">${p.ap}</span></span></div>`;
}
function clockCard() {
  return `<section class="card clock-card" id="clockCard"><div class="card-head"><div><h2>Clock</h2><div class="card-sub" id="clockSub">${clockSub()}</div></div>
    <div class="right"><button class="chip small" data-act="clock24" title="Switch between 12 and 24 hours">${state.settings.clock24 ? '24h' : '12h'}</button></div></div>
    <div id="clockFace" class="clock-face cf-${clockMode()}">${clockFace()}</div>
    <div class="seg clock-seg">${CLOCK_MODES.map(([k, n]) => `<button class="${clockMode() === k ? 'on' : ''}" data-act="clockMode" data-v="${k}">${n}</button>`).join('')}</div></section>`;
}
ACT.clockMode = el => { state.settings.clockMode = el.dataset.v; save(); const c = $('#clockCard'); if (c) c.outerHTML = clockCard(); clockTick(); };
ACT.clock24 = () => { state.settings.clock24 = !state.settings.clock24; save(); const c = $('#clockCard'); if (c) c.outerHTML = clockCard(); clockTick(); };

function flipTo(id, v) {
  const el = document.getElementById(id); if (!el || el.dataset.v === v) return;
  const old = el.dataset.v; el.dataset.v = v;
  el.innerHTML = `<span class="t"><b>${v}</b></span><span class="b"><b>${old}</b></span><span class="ft"><b>${old}</b></span><span class="fb"><b>${v}</b></span>`;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  setTimeout(() => { if (el.dataset.v === v) el.innerHTML = `<span class="t"><b>${v}</b></span><span class="b"><b>${v}</b></span>`; }, 620);
}
let lastSubMin = -1;
function clockTick() {
  const face = $('#clockFace'); if (!face) return;
  const p = clockParts(), m = clockMode();
  if (m === 'analog') {
    const sA = p.s * 6, mA = p.m * 6 + p.s * .1, hA = (p.h % 12) * 30 + p.m * .5;
    const set = (id, a) => { const e = document.getElementById(id); if (e) e.setAttribute('transform', `rotate(${a} 100 100)`); };
    set('hS', sA); set('hM', mA); set('hH', hA);
  } else if (m === 'flip') {
    const H = two(p.hh), M = two(p.m), S = two(p.s);
    [H[0], H[1], M[0], M[1], S[0], S[1]].forEach((v, i) => flipTo('f' + i, v));
    const ap = $('#fAp'); if (ap) ap.textContent = p.ap;
  } else {
    const t = $('#dgT'); if (t) t.textContent = `${p.h24 ? two(p.hh) : p.hh}:${two(p.m)}`;
    const s = $('#dgS'); if (s) s.textContent = two(p.s); const a = $('#dgAp'); if (a) a.textContent = p.ap;
  }
  if (p.m !== lastSubMin) { lastSubMin = p.m; const sub = $('#clockSub'); if (sub) sub.innerHTML = clockSub(); }
}
setInterval(() => { if (route === 'today' && document.visibilityState === 'visible') clockTick(); }, 1000);

/* ================= Focus timer (pomodoro) ================= */
ICONS.skip = '<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>';
const POMO_KEY = 'bloom.pomo.v1';
const POMO_MODES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
function pomoCfg() { return { focus: 25, short: 5, long: 15, every: 4, habit: 'deep', sound: true, auto: false, ...(state.settings.pomo || {}) }; }
let pomo = (() => { try { return JSON.parse(localStorage.getItem(POMO_KEY)) || null; } catch { return null; } })() || { mode: 'focus', running: false, endAt: 0, left: 0, round: 0, day: '', done: 0, mins: 0 };
function pomoSave() { localStorage.setItem(POMO_KEY, JSON.stringify(pomo)); }
const pomoLen = m => pomoCfg()[m] * 60000;
function pomoLeft() { return pomo.running ? Math.max(0, pomo.endAt - Date.now()) : (pomo.left || pomoLen(pomo.mode)); }
function pomoToday() { if (pomo.day !== todayKey()) { pomo.day = todayKey(); pomo.done = 0; pomo.mins = 0; } }
const pomoFmt = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${two(s % 60)}`; };

function pomoCard() {
  pomoToday(); const c = pomoCfg(); const left = pomoLeft(), total = pomoLen(pomo.mode), frac = clamp(1 - left / total, 0, 1);
  const R = 46, C = 2 * Math.PI * R; const h = state.habits.find(x => x.id === c.habit);
  return `<section class="card pomo-card ${pomo.mode} ${pomo.running ? 'running' : ''}" id="pomoCard">
    <div class="card-head"><div><h2>Focus</h2><div class="card-sub">${pomo.done ? `${pomo.done} session${pomo.done > 1 ? 's' : ''} · ${pomo.mins} min today` : h ? `Logs to ${esc(h.name)}` : 'Pomodoro timer'}</div></div>
      <div class="right"><button class="icon-btn" data-act="pomoSettings" title="Timer settings">${icon('gear')}</button></div></div>
    <div class="pomo-body">
      <div class="pomo-ring"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" class="pr-bg"/><circle cx="55" cy="55" r="${R}" class="pr-fg" id="pomoArc" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}" transform="rotate(-90 55 55)"/></svg>
        <div class="pr-mid"><b id="pomoTime">${pomoFmt(left)}</b><span>${POMO_MODES[pomo.mode]}</span></div></div>
      <div class="pomo-side">
        <div class="pomo-ctrl"><button class="pomo-go" data-act="pomoGo" title="${pomo.running ? 'Pause' : 'Start'}">${icon(pomo.running ? 'pause' : 'play')}</button>
          <span class="pomo-sm"><button class="icon-btn" data-act="pomoReset" title="Reset">${icon('refresh')}</button><button class="icon-btn" data-act="pomoSkip" title="Skip to next">${icon('skip')}</button></span></div>
        <div class="pomo-dots" title="Long break after ${c.every} focus sessions${h ? '. Focus time is added to ' + esc(h.name) : ''}">${Array.from({ length: c.every }, (_, i) => `<i class="${i < pomo.round ? 'on' : ''}"></i>`).join('')}</div>
      </div></div>
    <div class="seg pomo-seg">${Object.entries({ focus: 'Focus', short: 'Short break', long: 'Long break' }).map(([k, n]) => `<button class="${pomo.mode === k ? 'on' : ''}" data-act="pomoMode" data-v="${k}">${n}</button>`).join('')}</div></div></section>`;
}
function pomoRedraw() { const c = $('#pomoCard'); if (c) c.outerHTML = pomoCard(); pomoTitle(); }
let pomoTimer = null;
function pomoArm() { clearTimeout(pomoTimer); if (pomo.running) pomoTimer = setTimeout(pomoFinish, Math.max(0, pomo.endAt - Date.now()) + 50); }
ACT.pomoGo = () => {
  if (pomo.running) { pomo.left = Math.max(0, pomo.endAt - Date.now()); pomo.running = false; }
  else { pomo.endAt = Date.now() + (pomo.left || pomoLen(pomo.mode)); pomo.running = true; pomo.left = 0; pomoAskNotify(); pomoAudio(); }
  pomoSave(); pomoArm(); pomoRedraw();
};
ACT.pomoReset = () => { pomo.running = false; pomo.left = 0; pomoSave(); pomoArm(); pomoRedraw(); };
ACT.pomoMode = el => { pomo.mode = el.dataset.v; pomo.running = false; pomo.left = 0; pomoSave(); pomoArm(); pomoRedraw(); };
ACT.pomoSkip = () => pomoNext(false);
function pomoNext(finished) {
  const c = pomoCfg();
  if (pomo.mode === 'focus') {
    if (finished) {
      pomoToday(); pomo.done++; pomo.mins += c.focus; pomo.round++;
      const h = state.habits.find(x => x.id === c.habit);
      if (h) { setH(h, (dayLog(todayKey())[h.id] || 0) + (h.kind === 'timer' ? c.focus : h.kind === 'check' ? 1 : 0), todayKey()); if (typeof updateHabitTiles === 'function' && route === 'today') updateHabitTiles(); }
    }
    pomo.mode = pomo.round >= c.every ? 'long' : 'short'; if (pomo.mode === 'long') pomo.round = 0;
  } else pomo.mode = 'focus';
  pomo.left = 0; pomo.running = false;
  if (finished && c.auto) { pomo.running = true; pomo.endAt = Date.now() + pomoLen(pomo.mode); }
  pomoSave(); pomoArm(); pomoRedraw();
}
function pomoFinish() {
  if (!pomo.running || pomo.endAt - Date.now() > 500) return pomoArm();
  const was = pomo.mode; pomoChime();
  const c = pomoCfg(), next = pomo.round + 1 >= c.every ? 'long' : 'short';
  const msg = was === 'focus' ? ['Focus session done 🌷', `Time for a ${c[next]}-minute break.`] : ['Break is over', 'Ready for the next focus session?'];
  toast(msg[0], msg[1], '⏱️');
  try { if (window.Notification && Notification.permission === 'granted' && document.visibilityState !== 'visible') new Notification(msg[0], { body: msg[1], icon: 'icons/icon-192.png' }); } catch { }
  pomoNext(true);
}
function pomoAskNotify() { try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch { } }
let actx = null;
function pomoAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { } }
function pomoChime() {
  if (!pomoCfg().sound) return; pomoAudio(); if (!actx) return;
  [[659.25, 0], [783.99, .18], [1046.5, .36]].forEach(([f, t]) => {
    const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, actx.currentTime + t); g.gain.linearRampToValueAtTime(.18, actx.currentTime + t + .03); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + t + 1.1);
    o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 1.2);
  });
}
const baseTitle = document.title;
function pomoTitle() { document.title = pomo.running ? `${pomoFmt(pomoLeft())} · ${POMO_MODES[pomo.mode]} · Bloom` : baseTitle; }
function pomoTick() {
  if (pomo.running && pomo.endAt <= Date.now()) return pomoFinish();
  pomoTitle(); const t = $('#pomoTime'); if (!t) return;
  const left = pomoLeft(), C = 2 * Math.PI * 46; t.textContent = pomoFmt(left);
  const a = $('#pomoArc'); if (a) a.setAttribute('stroke-dashoffset', C * clamp(left / pomoLen(pomo.mode), 0, 1));
}
setInterval(pomoTick, 1000);
document.addEventListener('visibilitychange', pomoTick);
pomoArm();
ACT.pomoSettings = () => {
  const c = pomoCfg(); const timers = state.habits.filter(h => h.kind === 'timer' || h.kind === 'check');
  modal(`<h2>Focus timer</h2><div class="stack">
    <div class="row"><label class="field" style="flex:1">Focus (min)<input class="input" type="number" min="1" max="180" id="pf" value="${c.focus}"></label>
    <label class="field" style="flex:1">Short break<input class="input" type="number" min="1" max="60" id="ps" value="${c.short}"></label>
    <label class="field" style="flex:1">Long break<input class="input" type="number" min="1" max="90" id="pl" value="${c.long}"></label></div>
    <label class="field">Long break after this many focus sessions<input class="input" type="number" min="2" max="8" id="pe" value="${c.every}"></label>
    <label class="field">When a focus session ends, add it to this habit<select class="input" id="ph"><option value="">Don't log it</option>${timers.map(h => `<option value="${h.id}" ${c.habit === h.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></label>
    <label class="row small"><input type="checkbox" id="pso" ${c.sound ? 'checked' : ''}> Play a soft chime when time is up</label>
    <label class="row small"><input type="checkbox" id="pau" ${c.auto ? 'checked' : ''}> Start the next session or break on its own</label></div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = () => {
      const n = (id, lo, hi, d) => clamp(Number($(id, m).value) || d, lo, hi);
      state.settings.pomo = { focus: n('#pf', 1, 180, 25), short: n('#ps', 1, 60, 5), long: n('#pl', 1, 90, 15), every: n('#pe', 2, 8, 4), habit: $('#ph', m).value, sound: $('#pso', m).checked, auto: $('#pau', m).checked };
      if (!pomo.running) pomo.left = 0; pomoSave(); save(); closeModal(); pomoRedraw();
    };
  });
};
