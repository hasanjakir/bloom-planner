'use strict';
/* Bloom Planner 1.12: finishing a habit should feel like something. The tile pops and flashes, petals burst out of it,
   a check stamps in, a little line floats up, a soft chime plays, and the day's milestones get a toast. */

function petalBurst(x, y, cols, n = 26) {
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'petal';
    const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 110;
    c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', f1(Math.cos(a) * r) + 'px'); c.style.setProperty('--dy', f1(Math.sin(a) * r * .8 + 40) + 'px');
    c.style.setProperty('--rot', Math.round((Math.random() - .5) * 720) + 'deg'); c.style.animationDelay = (Math.random() * .08).toFixed(2) + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 1500);
  }
}

let chimeCtx = null;
function chime(step = 0) {
  if (state.settings.habitSound === false) return;
  try {
    chimeCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const ctx = chimeCtx, now = ctx.currentTime, scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    [0, 2].forEach((k, j) => {
      const f = scale[Math.min(scale.length - 1, (step + k) % scale.length)], o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, now + j * .09); g.gain.linearRampToValueAtTime(.07, now + j * .09 + .015); g.gain.exponentialRampToValueAtTime(.0001, now + j * .09 + .7);
      o.connect(g).connect(ctx.destination); o.start(now + j * .09); o.stop(now + j * .09 + .75);
    });
  } catch { }
}

const DONE_LINES = ['Nice one!', 'In bloom!', 'Done and dusted', 'Look at you go', 'Another petal', 'That counts', 'Lovely work'];
function celebrateHabit(h) {
  const tile = document.querySelector(`.habit[data-id="${h.id}"]`); if (!tile) return;
  tile.classList.remove('celebrate'); void tile.offsetWidth; tile.classList.add('celebrate');
  setTimeout(() => tile.classList.remove('celebrate'), 1400);
  const b = tile.getBoundingClientRect(), cs = getComputedStyle(tile);
  const cols = [cs.getPropertyValue('--hf').trim() || '#e87c8f', '#fff', '#f6cf58', FLOWER_COLS[hash(h.id) % FLOWER_COLS.length], '#ffd1dc'];
  petalBurst(b.left + b.width / 2, b.top + b.height / 2, cols);
  const st = streak(h);
  const lab = document.createElement('div'); lab.className = 'done-float';
  lab.innerHTML = `${esc(DONE_LINES[Math.floor(Math.random() * DONE_LINES.length)])}${st > 1 ? `<small>🔥 ${st} days in a row</small>` : ''}`;
  lab.style.left = (b.left + b.width / 2) + 'px'; lab.style.top = (b.top + 8) + 'px';
  document.body.appendChild(lab); setTimeout(() => lab.remove(), 1700);
  const done = state.habits.filter(x => hdone(x)).length; chime(done);
}

function gainFx(h) {
  if (viewDay !== todayKey()) return;
  const done = state.habits.filter(x => hdone(x)).length, n = state.habits.length, frac = n ? done / n : 0, prev = n ? (done - 1) / n : 0;
  setTimeout(() => celebrateHabit(h), 0);
  if (done === n) { setTimeout(() => { toast('Everything is in bloom', 'Every habit done today. Lovely.', '🌸'); confetti(); setTimeout(() => confetti(innerWidth * .25, innerHeight * .35), 250); setTimeout(() => confetti(innerWidth * .75, innerHeight * .35), 450); }, 350); return; }
  const goal = forestGoal();
  if (frac >= goal && prev < goal) setTimeout(() => toast('Today earns a tree', `${Math.round(goal * 100)}% done. A new tree is waiting for your forest.`, '🌳'), 350);
  else if (done === 1) setTimeout(() => toast('First bloom of the day', `${n - 1} more to go.`, '🌱'), 350);
  else if (frac >= .5 && prev < .5) setTimeout(() => toast('Halfway there', `${done} of ${n} done.`, '🌼'), 350);
}
BINDS.habitSound = el => { state.settings.habitSound = el.checked; save(); if (el.checked) chime(2); };
