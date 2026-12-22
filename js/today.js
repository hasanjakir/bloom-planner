'use strict';
/* Bloom Planner: the Today dashboard and shared editors (habits, tasks, books, quick add). */

/* give a card's section a different width without touching the card itself */
const spanTo = (html, n) => html.replace(/\bspan-\d+\b/, 'span-' + n);
function greeting() { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'; }

PAGES.today = () => {
  const isToday = viewDay === todayKey(); const d = parseDk(viewDay);
  const hs = state.habits; const done = hs.filter(h => hdone(h)).length;
  const alt = sunNow().altDeg, night = alt < -6, dusk = alt < 3;
  const q = pendingRewards();
  return `<div class="today-grid">
    <section class="card hero span-12 ${night ? 'night' : ''} ${dusk ? 'dusk' : ''} ${placing ? 'placing' : ''}">${heroScene()}
      <div class="hello"><h1>${greeting()}${state.name ? ', ' + esc(state.name) : ''}</h1>
      <div class="sub">${longDate(new Date())}. ${hs.filter(h => hdone(h, todayKey())).length} of ${hs.length} in bloom.</div>
      <input class="intent" data-bind="intent" placeholder="✎ Today's intention…" value="${esc(state.intent[todayKey()] || '')}" maxlength="80"></div>
      <div class="chips">${weatherChip()}<span class="chip" title="Days in a row at ${Math.round(forestGoal() * 100)}% or more">🔥 ${forestStreak()} ${forestStreak() === 1 ? 'day' : 'days'}</span>
      ${q.length ? `<button class="chip plant" data-act="rewards">🌱 ${q[0].kind === 'tree' && q.length === 1 ? 'Plant a tree' : `${q.length} rewards`}</button>` : ''}
      <button class="chip" data-act="quickadd">${icon('spark', 'style="width:13px;height:13px"')} Add</button></div>
      ${placing ? `<div class="place-banner">${isFlyer(placing.item) ? 'Click in the sky' : 'Click on the meadow'} to place your ${esc(itemTypeName(placing.item).toLowerCase())} <button class="chip" data-act="cancelPlace">Cancel</button></div>` : ''}
    </section>

    <div class="span-9 main-col"><section class="card" id="habitsCard">
      <div class="card-head"><div><h2>Habits</h2><div class="card-sub">${done} of ${hs.length} done${isToday ? '' : ' on ' + DOW_LONG[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]} · ${Math.round(dayScore(viewDay) * 100)}%${qualifies(viewDay) ? ' 🌱' : ''}</div></div>
        <div class="day-dots">${[6, 5, 4, 3, 2, 1, 0].map(i => { const k = dk(addDays(new Date(), -i)); const s = dayScore(k); const dd = addDays(new Date(), -i); return `<button data-act="viewDay" data-day="${k}" class="${k === viewDay ? 'sel' : ''} ${qualifies(k) ? 'full' : s > 0 ? 'part' : ''}" title="${DOW[dd.getDay()]} ${dd.getDate()}: ${Math.round(s * 100)}%"><i></i></button>`; }).join('')}</div>
        <button class="icon-btn" data-act="nav" data-to="tracker" title="Monthly tracker">${icon('grid')}</button><button class="icon-btn" data-act="newHabit" title="Add a habit">${icon('plus')}</button></div>
      <div class="habits" id="habitGrid">${hs.map(habitTile).join('')}<button class="habit add" data-act="newHabit">+ New habit</button></div>
    </section>${weatherCard(true)}</div>

    <div class="span-3 side-col three">${photoCard()}${clockCard()}${pomoCard()}</div>

    <!-- 1. my day -->
    <section class="card timeline span-12" id="timeline">${timelineHtml()}</section>

    <!-- 2. water, mood, sleep -->
    <section class="card water span-4" id="waterCard">
      <div class="card-head"><div><h2>Drink water</h2><div class="card-sub" id="waterSub">${waterCount()} of ${state.settings.waterGoal} glasses</div></div></div>
      <div id="glassBox">${glassSvg(waterCount(), state.settings.waterGoal)}</div>
      <div class="row" style="margin-top:4px"><button class="icon-btn" data-act="water" data-d="-1" title="Remove a glass">${icon('minus')}</button>
      <button class="btn primary" style="flex:1;justify-content:center;background:#5f8fcf" data-act="water" data-d="1">+ Pour a glass</button></div>
    </section>
    <section class="card span-4" style="display:flex;flex-direction:column;gap:14px">
      <div class="card-head" style="margin:0"><div><h2>How do you feel?</h2><div class="card-sub" id="moodSub">${moodSubText()}</div></div><button class="icon-btn" data-act="nav" data-to="journal" style="margin-left:auto" title="Open journal">${icon('arrow')}</button></div>
      <div class="moods">${MOODS.map((m, i) => `<button class="mood ${moodNowSel() === i ? 'sel' : ''}" data-act="mood" data-m="${i}">${faceSvg(i)}${m}</button>`).join('')}</div>
      <div id="moodCurve">${moodCurve()}</div>
      <div><div class="small muted" style="margin-bottom:8px">⚡ How's your energy?</div>
      <input type="range" min="0" max="100" value="${moodOf(todayKey()).energy ?? 50}" data-bind="energy" style="--p:${moodOf(todayKey()).energy ?? 50}%"></div>
      ${moodExtras()}
    </section>
    <section class="card sleep span-4" id="sleepCard">
      <div class="card-head" style="margin-bottom:0"><div><h2>Sleep</h2></div><div class="right small" style="color:rgba(239,234,255,.7)" id="sleepNote">${sleepNote()}</div></div>
      <div id="arcBox">${sleepArc(sleepHours())}</div>
      ${sleepTimesHtml()}${sleepQualityHtml()}
      <div class="week">${[6, 5, 4, 3, 2, 1, 0].map(i => { const dd = addDays(new Date(), -i); const v = (state.log[dk(dd)] || {}).sleep || 0; return `<div class="${i === 0 ? 'today' : ''}"><i style="height:${Math.max(4, v * 6)}px" title="${v}h"></i>${DOW[dd.getDay()][0]}</div>`; }).join('')}</div>${sleepStatsHtml()}
    </section>

    <!-- 3. must-dos and music -->
    <section class="card span-6 must-card">
      <div class="card-head"><div><h2>Must-dos</h2><div class="card-sub">${todayTasks().filter(t => t.done).length} of ${todayTasks().length} done</div></div></div>
      <div class="tasks">${todayTasks().map(taskRow).join('') || '<div class="empty">Nothing yet. What has to happen today?</div>'}</div>
      <form class="row" style="margin-top:10px" data-form="addTask"><input class="input" name="t" placeholder="Add a must-do" autocomplete="off"><input class="input" name="time" type="time" style="width:104px" title="Optional time"></form>
    </section>
    ${spotifyCard()}

    <!-- 4. library -->
    <section class="card shelf-card span-12">
      <div class="card-head"><div><h2>Library</h2><div class="card-sub">${booksDoneThisYear()} finished this year</div></div>
        <div class="right"><button class="icon-btn" data-act="newBook" title="Add a book">${icon('plus')}</button><button class="icon-btn" data-act="nav" data-to="library" title="Open library">${icon('arrow')}</button></div></div>
      ${shelfHtml(true)}
    </section>

    <!-- 5. album, breathing, days to live for -->
    ${albumCard()}
    ${spanTo(breatheCard(), 4)}
    ${spanTo(timesCard(), 4)}

    <!-- 6. mood this month and life balance -->
    ${spanTo(moodMonthCard(), 6).replace('class="card span-6"', 'class="card span-6 mm-fill"')}
    <section class="card span-3 balance-narrow">
      <div class="card-head"><div><h2>Life balance</h2><div class="card-sub">Today's habits by area</div></div></div>
      ${balanceCard()}
    </section>
    ${timePassingCard()}

    ${typeof nookCard === "function" ? nookCard() : ""}

    <!-- 7. forest -->
    ${spanTo(forestCard(), 12)}

    <!-- 8. pinned note -->
    ${pinnedNoteCard()}
  </div>`;
};
PAGES.today_mount = () => {
  clockTick();
  mountSleepDrag(); mountPhoto(); loadWeather(); startFlight(); if (typeof watchNook === "function") watchNook();
  const hero = $('.hero'); if (hero) hero.addEventListener('click', e => { if (heroClick(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
};

/* ----- habits ----- */
function habitTile(h) {
  let [bg, fg] = HABIT_COLORS[h.color] || HABIT_COLORS.blue;
  if (document.documentElement.dataset.theme === 'dark') { bg = mix(bg, '#211a20', .78); fg = mix(fg, '#211a20', .5); }
  const v = hval(h), p = hpct(h), done = hdone(h); const st = streak(h);
  const running = timer && timer.id === h.id && viewDay === todayKey();
  const btn = h.kind === 'check' ? (done ? ICONS.check.replace('<path', '<path stroke="#6a4c58" stroke-width="3" fill="none"') : '<circle cx="12" cy="12" r="5"/>')
    : h.kind === 'timer' ? (running ? ICONS.pause : ICONS.play) : h.kind === 'sleep' ? ICONS.moon : '<path d="M12 6v12M6 12h12" stroke="#6a4c58" stroke-width="3"/>';
  const vtxt = h.kind === 'check' ? (done ? 'Done' : 'Not yet') : h.kind === 'timer' ? `${Math.round(v)}m / ${h.target}m` : `${Math.round(v * 10) / 10} / ${h.target} ${esc(h.unit || '')}`;
  return `<div class="habit ${done ? 'done' : ''} ${running ? 'running' : ''}" style="--hb:${bg};--hf:${fg}" data-act="habit" data-id="${h.id}" title="${esc(h.name)}">
    <div class="fill" style="height:${p * 100}%"></div>
    <div class="top">${ring(p, h.icon)}<span class="streak">🔥${st}</span>
      <button class="edit" data-act="editHabit" data-id="${h.id}" title="Edit">${ICONS.edit.replace('<path', '<svg viewBox="0 0 24 24"><path') + '</svg>'}</button>
      <button class="act" data-act="habitAct" data-id="${h.id}" title="${h.kind === 'timer' ? (running ? 'Stop timer' : 'Start timer') : 'Log'}"><svg viewBox="0 0 24 24">${btn}</svg></button></div>
    <div class="name">${esc(h.name)}</div><div class="val">${vtxt}</div>${sprout(p)}</div>`;
}
function updateHabitTiles() { const g = $('#habitGrid'); if (g) g.innerHTML = state.habits.map(habitTile).join('') + '<button class="habit add" data-act="newHabit">+ New habit</button>'; }
function stepFor(h) { return h.kind === 'count' ? (h.target >= 1000 ? Math.round(h.target / 6 / 100) * 100 || 500 : h.target >= 10 ? 5 : 1) : h.kind === 'timer' ? 5 : 1; }
function logHabit(h) {
  if (h.kind === 'water') return pourWater(1);
  if (h.kind === 'sleep') { $('#sleepCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (h.kind === 'check') setH(h, hdone(h) ? 0 : 1);
  else if (h.kind === 'timer' && viewDay === todayKey()) { if (timer && timer.id === h.id) stopTimer(); else startTimer(h); }
  else { const v = hval(h); setH(h, v >= h.target ? 0 : Math.min(h.target, v + stepFor(h))); }
  rerenderToday();
}
function rerenderToday() { if (route === 'today') render(); else renderSidebar(); }
ACT.habit = el => { const h = state.habits.find(x => x.id === el.dataset.id); if (!h) return; if (h.kind === 'timer') return habitValueModal(h); logHabit(h); };
ACT.habitAct = el => { const h = state.habits.find(x => x.id === el.dataset.id); if (h) logHabit(h); };
ACT.flower = el => { const h = state.habits.find(x => x.id === el.dataset.id); if (!h) return; viewDay = todayKey(); if (h.kind === 'check') logHabit(h); else habitValueModal(h); };
ACT.viewDay = el => { viewDay = el.dataset.day; render(); };
ACT.editHabit = el => habitModal(state.habits.find(x => x.id === el.dataset.id));
ACT.newHabit = () => habitModal(null);

function habitValueModal(h) {
  if (h.kind === 'water') return pourWater(1);
  if (h.kind === 'sleep') return logHabit(h);
  const v = Math.round(hval(h) * 10) / 10;
  modal(`<h2>${esc(h.name)}</h2><div class="stack">
    <label class="field">${h.kind === 'timer' ? 'Minutes' : esc(h.unit || 'Amount')} on ${viewDay === todayKey() ? 'today' : viewDay} (goal ${h.target})<input class="input" id="hv" type="number" min="0" step="any" value="${v}"></label>
    ${h.kind === 'timer' && viewDay === todayKey() ? `<button class="btn" id="tm">${timer && timer.id === h.id ? '⏸ Stop the timer' : '▶ Start a timer'}</button>` : ''}
    <div class="row"><button class="btn" id="half">Half</button><button class="btn" id="full">Goal reached</button><button class="btn" id="zero">Reset</button></div></div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    const inp = $('#hv', m);
    $('#half', m).onclick = () => inp.value = h.target / 2; $('#full', m).onclick = () => inp.value = h.target; $('#zero', m).onclick = () => inp.value = 0;
    if ($('#tm', m)) $('#tm', m).onclick = () => { closeModal(); logHabit(h); };
    $('#ok', m).onclick = () => { if (timer && timer.id === h.id) { timer = null; clearInterval(tickHandle); } setH(h, Number(inp.value) || 0); closeModal(); rerenderToday(); };
    inp.onkeydown = e => { if (e.key === 'Enter') $('#ok', m).click(); };
  });
}

function habitModal(h) {
  const isNew = !h; h = h || { id: uid(), name: '', icon: 'star', color: 'pink', area: 'Body', kind: 'check', target: 1, unit: '' };
  const fixed = h.kind === 'water' || h.kind === 'sleep';
  modal(`<h2>${isNew ? 'New habit' : 'Edit habit'}</h2><div class="stack">
    <label class="field">Name<input class="input" id="hn" value="${esc(h.name)}" placeholder="e.g. Stretch"></label>
    ${fixed ? `<div class="small muted">This habit is filled in from the ${h.kind === 'water' ? 'Drink water' : 'Sleep'} card. You can change its name, look and goal.</div>` : `
    <label class="field">Type<select class="input" id="hk">
      <option value="check" ${h.kind === 'check' ? 'selected' : ''}>Yes or no (tap to tick)</option>
      <option value="count" ${h.kind === 'count' ? 'selected' : ''}>Count something (pages, steps…)</option>
      <option value="timer" ${h.kind === 'timer' ? 'selected' : ''}>Timed (minutes, with a timer)</option></select></label>`}
    <div class="row"><label class="field" style="flex:1">Daily goal<input class="input" id="ht" type="number" min="1" value="${h.target}"></label>
    <label class="field" style="flex:1">Unit<input class="input" id="hu" value="${esc(h.unit || '')}" placeholder="pages"></label></div>
    <label class="field">Life area<select class="input" id="ha">${AREAS.map(a => `<option ${a.id === h.area ? 'selected' : ''}>${a.id}</option>`).join('')}</select></label>
    <div class="field">Colour<div class="swatches" id="hc">${Object.entries(HABIT_COLORS).map(([k, [b, f]]) => `<button data-c="${k}" class="${k === h.color ? 'sel' : ''}" style="background:linear-gradient(${b} 50%, ${f} 50%)"></button>`).join('')}</div></div>
    <div class="field">Icon<div class="swatches" id="hi">${HABIT_ICONS.map(k => `<button data-i="${k}" class="${k === h.icon ? 'sel' : ''}" style="background:#f6eef0;display:grid;place-items:center">${icon(k, 'style="width:15px;height:15px"')}</button>`).join('')}</div></div>
  </div><div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    let color = h.color, ic = h.icon;
    $$('#hc button', m).forEach(b => b.onclick = () => { color = b.dataset.c; $$('#hc button', m).forEach(x => x.classList.toggle('sel', x === b)); });
    $$('#hi button', m).forEach(b => b.onclick = () => { ic = b.dataset.i; $$('#hi button', m).forEach(x => x.classList.toggle('sel', x === b)); });
    const kind = $('#hk', m); if (kind) kind.onchange = () => { if (kind.value === 'check') { $('#ht', m).value = 1; $('#hu', m).value = ''; } if (kind.value === 'timer') { $('#ht', m).value = 15; $('#hu', m).value = 'min'; } };
    $('#ok', m).onclick = () => {
      const name = val(m, '#hn'); if (!name) return $('#hn', m).focus();
      Object.assign(h, { name, color, icon: ic, area: val(m, '#ha'), target: Math.max(1, Number(val(m, '#ht')) || 1), unit: val(m, '#hu') });
      if (kind) h.kind = kind.value; if (h.kind === 'water') state.settings.waterGoal = h.target; if (h.kind === 'sleep') state.settings.sleepGoal = h.target;
      if (isNew) state.habits.push(h); save(); closeModal(); render();
    };
    if ($('#del', m)) $('#del', m).onclick = () => confirmBox(`Delete "${h.name}" and its history?`, () => { state.habits = state.habits.filter(x => x !== h); save(); render(); });
  });
}

/* ----- water ----- */
const waterHabit = () => state.habits.find(h => h.kind === 'water');
function waterCount() { return Math.round((state.log[todayKey()] || {}).water || 0); }
/* pouring: a carafe slides in, tips, a stream falls into the glass, the water rises with splashes, then the carafe leaves */
let pourAnim = null;
function pourWater(d) {
  const k = todayKey(); const before = waterCount(); const n = clamp(before + d, 0, 30);
  if (n === before) return;
  const wh = waterHabit(); dayLog(k).water = n;
  if (wh && before < wh.target && n >= wh.target) gainFx(wh);
  save(); checkTrophies();
  if (route !== 'today') return renderSidebar();
  const box = $('#glassBox'); if (!box) return;
  const done = () => { if (!document.body.contains(box)) return; box.innerHTML = glassSvg(n, state.settings.waterGoal); $('#waterSub').textContent = `${n} of ${state.settings.waterGoal} glasses`; updateHabitTiles(); refreshHero(); };
  if (pourAnim) { pourAnim.stop(); pourAnim = null; }
  box.innerHTML = glassSvg(before, state.settings.waterGoal);
  const goal = state.settings.waterGoal, y0 = glassY(before, goal), y1 = glassY(n, goal);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
  const $b = sel => $(sel, box); const body = $b('#wbody'), surf = $b('#wsurf'), rip = $b('#wripple'), bub = $b('#wbub');
  const setLevel = y => { body.setAttribute('y', y); body.setAttribute('height', GLASS.bot - y + 10); surf.setAttribute('transform', `translate(0 ${y})`); rip.setAttribute('cy', y); };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  let raf, t0 = performance.now(), drops = [], lastDrop = 0;
  const stop = () => { cancelAnimationFrame(raf); pourAnim = null; };
  pourAnim = { stop: () => { stop(); done(); } };
  if (d < 0) { // drink: the level simply drops
    const tick = now => { const t = seg(now - t0, 0, 700); setLevel(lerp(y0, y1, ease(t))); if (t < 1) raf = requestAnimationFrame(tick); else { stop(); done(); } };
    raf = requestAnimationFrame(tick); return;
  }
  if (bub) bub.style.display = '';
  const pit = $b('#pitcher'), pw = $b('#pwater'), stream = $b('#stream'), dropsG = $b('#drops');
  const SX = 147, SY = 8, IMPACT = 143; // spout lip and where the stream lands
  const T = 1900;
  const tick = now => {
    if (!document.body.contains(box)) return stop();
    const ms = now - t0;
    // carafe: slide in (0-380), tip (380-620), pour (620-1450), tip back (1450-1650), leave (1650-1900)
    const inT = ease(seg(ms, 0, 380)), tip = ease(seg(ms, 380, 620)) - ease(seg(ms, 1450, 1650)), out = ease(seg(ms, 1650, T));
    const px = lerp(SX + 70, SX, inT) + out * 70, py = lerp(SY - 46, SY, inT) - out * 40;
    pit.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(-8 - 46 * tip).toFixed(1)}) scale(.78)`);
    pit.setAttribute('opacity', (inT * (1 - out)).toFixed(2));
    const pourT = seg(ms, 620, 1450);
    pw.setAttribute('y', lerp(22, 52, pourT).toFixed(1));
    // water level rises while the stream runs
    const lvl = lerp(y0, y1, ease(seg(ms, 700, 1500))); setLevel(lvl);
    // stream: head falls from the spout, tail follows when pouring stops
    const head = SY + (lvl - SY) * ease(seg(ms, 560, 720)), tail = SY + (lvl - SY) * ease(seg(ms, 1420, 1600));
    if (ms > 560 && tail < lvl - 1) {
      const w = 5 + 1.4 * Math.sin(ms / 40); const mid = (head + tail) / 2; const sx = t => lerp(SX - 1, IMPACT, (t - SY) / Math.max(1, lvl - SY));
      stream.setAttribute('d', `M${sx(tail).toFixed(1)} ${tail.toFixed(1)} Q${(sx(mid) + 1.5 * Math.sin(ms / 60)).toFixed(1)} ${mid.toFixed(1)} ${sx(head).toFixed(1)} ${head.toFixed(1)}`);
      stream.setAttribute('stroke-width', w.toFixed(1)); stream.setAttribute('opacity', '.9');
    } else stream.setAttribute('opacity', '0');
    // splash droplets and a ripple where the stream hits the surface
    const hitting = head >= lvl - 2 && tail < lvl - 4;
    if (hitting && ms - lastDrop > 45) { lastDrop = ms; for (let i = 0; i < 2; i++) drops.push({ x: IMPACT, y: lvl, vx: (Math.random() - .5) * 1.8, vy: -1.6 - Math.random() * 1.6, r: 1.2 + Math.random() * 1.6, life: 1 }); }
    drops = drops.filter(p => p.life > 0 && p.y <= lvl + 2); drops.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .16; p.life -= .03; });
    dropsG.innerHTML = drops.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}" fill="#a9cff3" opacity="${Math.max(0, p.life).toFixed(2)}"/>`).join('');
    const rt = ms > 700 ? ((ms - 700) % 500) / 500 : 0; const ripOn = ms > 700 && ms < 1700;
    rip.setAttribute('rx', (6 + rt * 34).toFixed(1)); rip.setAttribute('ry', (1.5 + rt * 3).toFixed(1)); rip.setAttribute('opacity', ripOn ? (0.7 * (1 - rt)).toFixed(2) : 0); rip.setAttribute('cx', IMPACT);
    if (ms < T + 150) raf = requestAnimationFrame(tick); else { stop(); done(); }
  };
  raf = requestAnimationFrame(tick);
  if (n === state.settings.waterGoal) setTimeout(() => toast('Water goal reached', `${n} glasses today. Nice.`, '💧'), 1500);
}
ACT.water = el => pourWater(Number(el.dataset.d));
function refreshHero() { const hero = $('.hero'); if (!hero) return; const svg = hero.querySelector('svg.scene'); svg.outerHTML = heroScene(); const s = hero.querySelector('.sub'); if (s) s.textContent = `${longDate(new Date())}. ${state.habits.filter(h => hdone(h, todayKey())).length} of ${state.habits.length} in bloom.`; }

/* ----- tasks ----- */
function todayTasks() { const k = todayKey(); return state.tasks.filter(t => t.date === k || (!t.done && t.date < k)).sort((a, b) => (a.done - b.done) || ((a.time || '99') > (b.time || '99') ? 1 : -1)); }
function taskRow(t) { return `<div class="task ${t.done ? 'done' : ''}"><button class="chk" data-act="task" data-id="${t.id}"></button><span class="t">${esc(t.text)}</span>${t.time ? `<span class="when">${fmtTime(t.time)}</span>` : ''}${t.date < todayKey() && !t.done ? '<span class="when">from ' + t.date.slice(5) + '</span>' : ''}<button class="del" data-act="delTask" data-id="${t.id}" title="Delete">${icon('x', 'style="width:14px;height:14px"')}</button></div>`; }
ACT.task = el => { const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return; t.done = !t.done; if (t.done) t.date = todayKey(); save(); checkTrophies(); render(); };
ACT.delTask = el => { state.tasks = state.tasks.filter(x => x.id !== el.dataset.id); save(); render(); };
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const fn = FORMS[f.dataset.form]; fn && fn(f, e);
});
const FORMS = {};
FORMS.addTask = f => { const t = f.t.value.trim(); if (!t) return; state.tasks.push({ id: uid(), text: t, time: f.time.value || '', date: todayKey(), done: false }); save(); render(); setTimeout(() => $('[data-form=addTask] input')?.focus(), 20); };

/* ----- mood ----- */
function moodOf(k) { return state.mood[k] || (state.mood[k] = { mood: null, energy: 50, good: ['', '', ''], mind: '' }); }
ACT.mood = el => {
  const k = route === 'journal' ? journalDay : todayKey(), m = moodOf(k), v = Number(el.dataset.m);
  if (k !== todayKey()) { m.mood = m.mood === v ? null : v; save(); checkTrophies(); render(); return; }
  // today: each tap is a check-in for this hour (tap the same face again in the same hour to undo)
  const h = String(new Date().getHours()); m.hours = m.hours || {};
  if (m.hours[h] === v) delete m.hours[h]; else m.hours[h] = v;
  moodSettle(m); save(); checkTrophies(); render();
};
// the day's mood is the average of its hourly check-ins
function moodSettle(m) {
  const vals = Object.values(m.hours || {}); if (!vals.length) { if (m.hours) { m.mood = null; m.avg = null; } return; }
  m.avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100; m.mood = Math.round(m.avg);
}
function moodNowSel() { const m = moodOf(todayKey()); return m.hours && m.hours[new Date().getHours()] != null ? m.hours[new Date().getHours()] : (m.hours && Object.keys(m.hours).length ? null : m.mood); }
function moodSubText() { const m = moodOf(todayKey()), n = Object.keys(m.hours || {}).length; return n ? `Today so far: ${MOODS[m.mood]} · ${n} check-in${n > 1 ? 's' : ''}` : 'Tap a face any time; each hour counts'; }
function moodCurve() {
  const m = moodOf(todayKey()), pts = Object.entries(m.hours || {}).map(([h, v]) => [Number(h), v]).sort((a, b) => a[0] - b[0]);
  const W = 300, H = 74, L = 22, R = 20, T = 8, B = 16;
  const h0 = Math.min(6, ...pts.map(p => p[0])), h1 = Math.max(23, ...pts.map(p => p[0])), nowH = new Date().getHours() + new Date().getMinutes() / 60;
  const X = h => L + (h - h0) / (h1 - h0) * (W - L - R), Y = v => T + (4 - v) / 4 * (H - T - B);
  let grid = '';
  [0, 2, 4].forEach(v => { grid += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="mc-grid"/>${faceSvg(v).replace('<svg viewBox="0 0 40 40">', `<svg x="0" y="${Y(v) - 6}" width="12" height="12" viewBox="0 0 40 40">`)}`; });
  [6, 9, 12, 15, 18, 21].filter(h => h >= h0 && h <= h1).forEach(h => { grid += `<text x="${X(h)}" y="${H - 3}" class="mc-ax">${h === 12 ? '12p' : h > 12 ? (h - 12) + 'p' : h + 'a'}</text>`; });
  const now = `<line x1="${X(nowH).toFixed(1)}" x2="${X(nowH).toFixed(1)}" y1="${T - 4}" y2="${H - B}" class="mc-now"/>`;
  if (!pts.length) return `<svg viewBox="0 0 ${W} ${H}" class="mood-curve">${grid}${now}<text x="${(L + W) / 2}" y="${H / 2}" class="mc-empty">Your first check-in starts today's curve</text></svg>`;
  // smooth curve through the check-ins (Catmull-Rom turned into Bezier, clamped to the chart)
  const P = pts.map(([h, v]) => [X(h), Y(v)]);
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, clamp(p1[1] + (p2[1] - p0[1]) / 6, T, H - B)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, clamp(p2[1] - (p3[1] - p1[1]) / 6, T, H - B)];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
  const area = P.length > 1 ? `<path d="${d} L${P[P.length - 1][0].toFixed(1)} ${H - B} L${P[0][0].toFixed(1)} ${H - B}z" class="mc-area"/>` : '';
  const avg = m.avg != null ? `<line x1="${L}" x2="${W - R}" y1="${Y(m.avg).toFixed(1)}" y2="${Y(m.avg).toFixed(1)}" class="mc-avg"/><text x="${W - R + 3}" y="${(Y(m.avg) + 3).toFixed(1)}" class="mc-avgt">avg</text>` : '';
  const dots = pts.map(([h, v], i) => `<g class="mc-pt"><circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="9" fill="transparent"/><circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="4" class="mc-dot"/><title>${h > 12 ? h - 12 : h || 12}${h >= 12 ? 'pm' : 'am'}: ${MOODS[v]}</title></g>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="mood-curve">${grid}${avg}${now}${area}${P.length > 1 ? `<path d="${d}" class="mc-line"/>` : ''}${dots}</svg>`;
}
document.addEventListener('input', e => {
  const el = e.target; const b = el.dataset.bind; if (!b) return;
  if (el.type === 'range') el.style.setProperty('--p', el.value + '%');
  const fn = BINDS[b]; fn && fn(el);
});
const BINDS = {};
BINDS.energy = el => { moodOf(route === 'journal' ? journalDay : todayKey()).energy = Number(el.value); save(); };

/* ----- day timeline ----- */
function timelineHtml() {
  let START = 6 * 60; const END = 24 * 60; const pos = m => clamp((m - START) / (END - START) * 100, 0, 100);
  const now = new Date(); const nm = typeof localMinutes === 'function' ? localMinutes() : now.getHours() * 60 + now.getMinutes();
  const allDay = eventsOn(todayKey()).filter(e => e.allDay);
  const items = [...eventsOn(todayKey()).filter(e => !e.allDay).map(e => ({ t: e.start, title: e.title, sub: `${fmtTime(e.start)}${e.end ? ' – ' + fmtTime(e.end) : ''}`, color: e.color, id: e.id })),
  ...state.tasks.filter(t => t.date === todayKey() && t.time).map(t => ({ t: t.time, title: t.text, sub: fmtTime(t.time), task: t }))].sort((a, b) => t2m(a.t) - t2m(b.t));
  const early = items.map(it => t2m(it.t)).filter(m => m < START); if (early.length) START = Math.floor(Math.min(...early) / 60) * 60; // start the line early enough for early events
  const rows = [0, 0, 0]; const tops = [44, 78, 112];
  // lay events out on three rows; when all three are busy, the event joins the nearest card as "+N more" instead of hiding under it
  const placed = [];
  items.forEach(it => {
    const left = pos(t2m(it.t)); const r = rows.findIndex(x => x <= left);
    if (r >= 0) { rows[r] = left + 15; placed.push({ it, left, r, more: [] }); return; }
    const host = placed.filter(p => p.left <= left).sort((x, y) => y.left - x.left)[0] || placed[placed.length - 1]; host.more.push(it);
  });
  const evs = placed.map(({ it, left, r, more }) => `<div class="ev" style="left:min(${left}%, calc(100% - 175px));top:${tops[r] - 12}px" ${it.id ? `data-act="editEvent" data-id="${it.id}" data-day="${todayKey()}"` : ''} ${more.length ? `data-tip="${esc(more.map(m => `${m.sub}: ${m.title}`).join(' · '))}"` : ''}>${it.task ? `<span class="dot" style="background:${it.task.done ? '#9fc39b' : '#e3a8ba'}"></span>` : `<span class="dot" style="background:${it.color || '#c8456f'}"></span>`}<div>${esc(it.title)}<small>${it.sub}${more.length ? ` · <b>+${more.length} more</b>` : ''}</small></div></div>`).join('');
  const ticks = [...[3, 6].filter(h => h * 60 > START), 9, 12, 15, 18, 21].map(h => `<div class="tick" style="left:${pos(h * 60)}%">${h === 12 ? 'Noon' : fmtTime(h + ':00')}</div>`).join('');
  return `<div class="sky" style="background:linear-gradient(90deg,#f5cdb0 0%,#bcd6ee 18%,#a8cbec 50%,#f1b89d 70%,#9578b0 84%,#2c2a5c 100%)"></div>
    <svg viewBox="0 0 1200 60" preserveAspectRatio="none" style="position:absolute;left:0;right:0;bottom:0;height:46px;width:100%"><path d="M0 30 Q 150 10 330 26 T 700 22 T 1200 24 V60 H0z" fill="#9ccb8f" opacity=".85"/><path d="M0 42 Q 250 28 520 40 T 1200 36 V60 H0z" fill="#7fb571"/></svg>
    <div class="head"><h2>Your day</h2>${allDay.length ? `<div class="allday-row">${allDay.slice(0, 4).map(e => `<span class="allday-chip" style="--c:${e.color || '#c8456f'}" title="${esc(e.title)}${e.cal ? ' · ' + esc(e.cal) : ''}">${esc(e.title)}${e.span ? ` <small>${e.span.replace('/', ' of ')}</small>` : ''}</span>`).join('')}${allDay.length > 4 ? `<span class="allday-chip">+${allDay.length - 4}</span>` : ''}</div>` : ''}<button class="chip" style="margin-left:auto" data-act="nav" data-to="calendar">Open day ${icon('plus', 'style="width:12px;height:12px"')}</button></div>
    ${nm >= START ? `<div class="now" style="left:${pos(nm)}%"></div>` : ''}${evs || '<div class="ev" style="left:30%;top:56px;opacity:.85">Nothing scheduled. Add events in Calendar or a time to a must-do.</div>'}<div class="ticks">${ticks}</div>`;
}

/* ----- sleep ----- */
function sleepHours() { return (state.log[todayKey()] || {}).sleep || 0; }
function sleepNote() { const v = sleepHours(), g = state.settings.sleepGoal; if (!v) return 'How long did you sleep?'; return v >= g ? `${g}h goal reached` : `${Math.round((g - v) * 10) / 10}h short of ${g}h`; }
function mountSleepDrag() {
  const box = $('#arcBox'); if (!box) return;
  let dragging = false;
  const setFrom = e => {
    const svg = $('#sleepArc'); const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 300 - 150, y = 165 - (e.clientY - r.top) / r.height * 190;
    let a = Math.atan2(Math.max(y, 0), x); const t = 1 - a / Math.PI; const hrs = Math.round((3 + t * 9) * 2) / 2;
    const sh = state.habits.find(h => h.kind === 'sleep'); const before = sh && hdone(sh, todayKey());
    const L = dayLog(todayKey()); L.sleep = hrs; if (L.bed) { L.wake = minToTime(timeToMin(L.bed) + hrs * 60); const w = $('#slWake'); if (w) w.value = L.wake; } if (sh && !before && hdone(sh, todayKey())) gainFx(sh);
    box.innerHTML = sleepArc(hrs); $('#sleepNote').textContent = sleepNote(); save();
  };
  box.addEventListener('pointerdown', e => { dragging = true; box.setPointerCapture(e.pointerId); setFrom(e); });
  box.addEventListener('pointermove', e => { if (dragging) setFrom(e); });
  box.addEventListener('pointerup', () => { if (!dragging) return; dragging = false; checkTrophies(); updateHabitTiles(); refreshHero(); });
}

/* ----- breathe: a flower that opens as you breathe in and closes as you breathe out ----- */
const BREATHS = {
  box: { name: 'Box', sub: 'Box breathing · 4 in, 4 hold, 4 out, 4 hold', rounds: 4, ph: [['Breathe in', 4, 'in'], ['Hold', 4, 'top'], ['Breathe out', 4, 'out'], ['Hold', 4, 'low']] },
  relax: { name: '4-7-8', sub: 'Relaxing breath · 4 in, 7 hold, 8 out', rounds: 4, ph: [['Breathe in', 4, 'in'], ['Hold', 7, 'top'], ['Breathe out', 8, 'out']] },
  calm: { name: 'Calm', sub: 'Slow breathing · 4 in, 6 out', rounds: 6, ph: [['Breathe in', 4, 'in'], ['Breathe out', 6, 'out']] },
};
const BR_COL = { in: '#7fb6e8', top: '#b59be6', out: '#ef9fb8', low: '#9fd0c0' };
let br = null; // { start, last, raf }
const brPat = () => BREATHS[state.settings.breath] || BREATHS.box;
function brArcs(pat) {
  const L = pat.ph.reduce((a, p) => a + p[1], 0); let acc = 0; const R = 86, gap = 4;
  const pt = a => { const r = (a - 90) * Math.PI / 180; return `${(100 + R * Math.cos(r)).toFixed(2)} ${(100 + R * Math.sin(r)).toFixed(2)}`; };
  return pat.ph.map(([, d, k]) => {
    const a0 = (acc / L) * 360 + gap / 2, a1 = ((acc + d) / L) * 360 - gap / 2; acc += d;
    return `<path d="M${pt(a0)} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1)}" stroke="${BR_COL[k]}" class="br-arc" data-k="${k}"/>`;
  }).join('');
}
function breatheCard() {
  const pat = brPat(); const key = state.settings.breath || 'box';
  const petals = Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="-30" rx="15" ry="31" transform="rotate(${i * 45})" class="br-petal" style="opacity:${.45 + (i % 2) * .2}"/>`).join('');
  const inner = Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="-20" rx="9" ry="20" transform="rotate(${i * 45 + 22.5})" class="br-petal2"/>`).join('');
  return `<section class="card breathe span-4" id="breatheCard">
    <div class="card-head" style="margin-bottom:0"><div><h2>Breathe</h2><div class="card-sub" id="breatheSub">${pat.sub}</div></div>
      <div class="right"><div class="seg compact">${Object.entries(BREATHS).map(([k, b]) => `<button class="${k === key ? 'on' : ''}" data-act="brPat" data-v="${k}">${b.name}</button>`).join('')}</div></div></div>
    <div class="br-stage" data-act="breathe" title="Tap to start or stop">
      <svg viewBox="0 0 200 200" class="br-svg" id="brSvg">
        <circle cx="100" cy="100" r="86" class="br-track"/>${brArcs(pat)}
        <g id="brRipples"></g>
        <circle cx="100" cy="100" r="57" class="br-halo" id="brHalo"/>
        <g id="brFlower" transform="translate(100 100) scale(.42)" style="--pc:${BR_COL.in}">${petals}${inner}<circle r="11" class="br-core"/></g>
        <circle id="brDot" cx="100" cy="14" r="6.5" class="br-dot"/>
        <text x="100" y="109" text-anchor="middle" class="br-count" id="brCount"></text>
      </svg>
      <div class="br-label" id="brLabel">Tap the flower to begin</div>
      <div class="br-rounds" id="brRounds">${Array.from({ length: pat.rounds }, () => '<i><b></b></i>').join('')}</div>
    </div>
  </section>`;
}
ACT.brPat = el => { if (br) brStop(); state.settings.breath = el.dataset.v; save(); render(); };
function brStop(done) {
  if (!br) return; cancelAnimationFrame(br.raf); br = null;
  const f = $('#brFlower'); if (f) f.setAttribute('transform', 'translate(100 100) scale(.42)');
  const c = $('#brCount'); if (c) c.textContent = '';
  const d = $('#brDot'); if (d) { d.setAttribute('cx', 100); d.setAttribute('cy', 14); }
  const h = $('#brHalo'); if (h) h.setAttribute('r', 57);
  $$('.br-arc').forEach(a => a.classList.remove('on')); $$('#brRounds i').forEach(x => { x.className = done ? 'done' : ''; x.firstChild.style.width = done ? '100%' : '0'; });
  const card = $('#breatheCard'); if (card) card.classList.remove('running');
  const l = $('#brLabel'); if (l) l.textContent = done ? 'Well done 🌸' : 'Tap the flower to begin';
  const s = $('#breatheSub'); if (s) s.textContent = done ? 'Nice. That counts toward meditation.' : brPat().sub;
}
ACT.breathe = () => {
  if (br) return brStop();
  const pat = brPat(); const L = pat.ph.reduce((a, p) => a + p[1], 0);
  br = { start: performance.now(), last: '' };
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  const tick = now => {
    if (!br) return; const f = $('#brFlower'); if (!f) { br = null; return; }
    $('#breatheCard').classList.add('running');
    const el = (now - br.start) / 1000, round = Math.floor(el / L);
    if (round >= pat.rounds) {
      brStop(true);
      const med = state.habits.find(h => h.id === 'meditate' || /meditat/i.test(h.name));
      if (med) { setH(med, hval(med, todayKey()) + 1, todayKey()); updateHabitTiles(); }
      return;
    }
    let tc = el % L, i = 0; while (i < pat.ph.length - 1 && tc >= pat.ph[i][1]) { tc -= pat.ph[i][1]; i++; }
    const [name, dur, k] = pat.ph[i]; const t = Math.min(1, tc / dur);
    const sc = k === 'in' ? .42 + .58 * ease(t) : k === 'out' ? 1 - .58 * ease(t) : k === 'top' ? 1 + .025 * Math.sin(t * Math.PI * 4) : .42 + .015 * Math.sin(t * Math.PI * 4);
    f.setAttribute('transform', `translate(100 100) rotate(${((sc - .42) * 40).toFixed(2)}) scale(${sc.toFixed(3)})`); f.style.setProperty('--pc', BR_COL[k]);
    const h = $('#brHalo'); h.setAttribute('r', (36 + 40 * sc).toFixed(1)); h.style.fill = BR_COL[k];
    const ang = ((el % L) / L) * 2 * Math.PI - Math.PI / 2; const d = $('#brDot');
    d.setAttribute('cx', (100 + 86 * Math.cos(ang)).toFixed(2)); d.setAttribute('cy', (100 + 86 * Math.sin(ang)).toFixed(2)); d.style.fill = BR_COL[k];
    $('#brCount').textContent = Math.max(1, Math.ceil(dur - tc));
    const cur = $$('#brRounds i')[round]; if (cur) cur.firstChild.style.width = ((el % L) / L * 100).toFixed(1) + '%';
    const tag = round + ':' + i;
    if (tag !== br.last) {
      br.last = tag; $('#brLabel').textContent = name; $('#breatheSub').textContent = `Round ${round + 1} of ${pat.rounds}`;
      $$('.br-arc').forEach(a => a.classList.toggle('on', a.dataset.k === k));
      $$('#brRounds i').forEach((x, j) => { x.className = j < round ? 'done' : j === round ? 'now' : ''; });
      if (k === 'out' || k === 'in') {
        const g = $('#brRipples');
        g.insertAdjacentHTML('beforeend', `<circle cx="100" cy="100" r="40" class="br-ripple ${k}" style="stroke:${BR_COL[k]}"/>`);
        const c = g.lastElementChild; setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 3200);
      }
    }
    br.raf = requestAnimationFrame(tick);
  };
  br.raf = requestAnimationFrame(tick);
};

/* ----- life balance ----- */
function balanceCard() {
  const by = {}; for (const h of state.habits) { (by[h.area] = by[h.area] || []).push(h); }
  const items = Object.entries(by).map(([a, hs]) => ({ a, color: AREA_COLOR[a] || '#c8456f', p: hs.filter(h => hdone(h)).length / hs.length, n: hs.length, d: hs.filter(h => hdone(h)).length })).sort((x, y) => y.n - x.n);
  const total = state.habits.length ? state.habits.filter(h => hdone(h)).length / state.habits.length : 0;
  return `<div class="row" style="gap:16px">${balanceRings(items, total)}<div style="flex:1;display:flex;flex-direction:column;gap:6px">${items.slice(0, 5).map(it => `<div class="row small"><i class="dot" style="background:${it.color}"></i>${it.a}<span class="faint" style="margin-left:auto">${it.d}/${it.n}</span></div>`).join('')}</div></div>`;
}

/* ----- pinned note on Today ----- */
function pinnedNoteCard() {
  const n = state.notes.find(x => x.id === state.dashNote); if (!n) return '';
  return `<section class="card pinned-note span-12" data-act="editNote" data-id="${n.id}" style="cursor:pointer"><div class="card-head"><div><div class="small faint">📌 Pinned note</div><h2>${esc(n.title || 'Untitled')}</h2></div></div><div class="md">${md(n.body)}</div></section>`;
}

/* ----- library shelf (also used on Library page) ----- */
function booksDoneThisYear() { const y = new Date().getFullYear(); return state.books.filter(b => b.status === 'done' && b.finished && b.finished.startsWith(String(y))).length; }
function shelfHtml(compact) {
  const reading = state.books.filter(b => b.status === 'reading');
  const done = state.books.filter(b => b.status === 'done');
  const want = state.books.filter(b => b.status === 'want');
  const y = new Date().getFullYear();
  const frame = `<div style="width:60px;height:74px;border-radius:4px;background:#f3e4cf;border:4px solid #c9a36a;display:grid;place-items:center;text-align:center;color:#6a3f2a;flex:none;cursor:pointer" data-act="nav" data-to="library" title="Reading goal"><div><div class="serif" style="font-size:24px;line-height:1">${booksDoneThisYear()}</div><div style="font-size:8px">of ${state.settings.bookGoal} in ${y}</div></div></div>`;
  const row1 = `<div class="shelf">${(compact ? reading.slice(-6) : reading).map(b => `<div class="reading">${coverHtml(b)}<div class="meta">${esc(b.title)}<small>Page ${b.page || 0} of ${b.pages || '?'}</small></div></div>`).join('') || '<div class="small" style="opacity:.7;padding:20px 0">Add a book you are reading and it sits here.</div>'}
    <div style="flex:1"></div>${(compact ? want.slice(-10) : want).map(b => tiltBook(b)).join('')}${plantSvg}</div><div class="plank"></div>`;
  const row2 = `<div class="shelf" style="min-height:${done.length ? 140 : 60}px">${(compact ? done.slice(-18) : done).map(b => tiltBook(b)).join('') || '<div class="small" style="opacity:.7;padding:16px 0">Finished books line up here.</div>'}<div style="flex:1"></div>${frame}${candleSvg}${catSvg}</div><div class="plank" style="margin-bottom:0"></div>`;
  return row1 + row2;
}
ACT.book = el => bookModal(state.books.find(b => b.id === el.dataset.id));
ACT.newBook = () => bookModal(null);
const BOOK_COLORS = ['#3f5f8f', '#c8a24a', '#9a3b45', '#3f7a6a', '#6b4f8f', '#c46a4a', '#2f4f5f', '#a5586f', '#e7dcc6', '#5f7a3f', '#c98fa0', '#4a4a6a'];
function bookModal(b) {
  const isNew = !b; b = b || { id: uid(), title: '', author: '', pages: 300, page: 0, status: 'reading', color: BOOK_COLORS[state.books.length % BOOK_COLORS.length] };
  modal(`<h2>${isNew ? 'Add a book' : esc(b.title)}</h2><div class="stack">
    <div class="field">Find the book (real cover and title)<form class="row" id="bsForm"><input class="input" id="bq" placeholder="Title, author or ISBN" value="${isNew ? '' : esc(b.title + ' ' + (b.author || ''))}"><button class="btn">Search</button></form><div id="bsRes" class="bs-res"></div></div>
    <div class="row" style="align-items:flex-start;gap:14px"><div id="bCov" style="flex:none">${b.cover ? `<img src="${esc(b.cover)}" class="bcov">` : '<div class="bcov empty-cov">No cover</div>'}</div>
    <div class="stack" style="flex:1"><label class="btn small" style="align-self:flex-start;cursor:pointer">${icon('upload', 'style="width:13px;height:13px"')} Use my own cover photo<input type="file" accept="image/*" hidden id="bUp"></label>${b.cover ? '<button class="btn small ghost" id="bNoCov" style="align-self:flex-start">Remove cover</button>' : ''}</div></div>
    <label class="field">Title<input class="input" id="bt" value="${esc(b.title)}"></label>
    <label class="field">Author<input class="input" id="ba" value="${esc(b.author || '')}"></label>
    <div class="row"><label class="field" style="flex:1">Status<select class="input" id="bs"><option value="reading">Reading</option><option value="want">Want to read</option><option value="done">Finished</option></select></label>
    <label class="field" style="flex:1">Pages<input class="input" id="bp" type="number" min="1" value="${b.pages || ''}"></label>
    <label class="field" style="flex:1">I'm on page<input class="input" id="bc" type="number" min="0" value="${b.page || 0}"></label></div>
    <div class="field">Spine colour<div class="swatches" id="bcol">${BOOK_COLORS.map(c => `<button data-c="${c}" class="${c === b.color ? 'sel' : ''}" style="background:${c}"></button>`).join('')}</div></div>
    <label class="field">Notes<textarea class="textarea" id="bn" placeholder="Quotes, thoughts…">${esc(b.notes || '')}</textarea></label>
  </div><div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Remove</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#bs', m).value = b.status; let color = b.color; let cover = b.cover || '';
    const showCov = () => { $('#bCov', m).innerHTML = cover ? `<img src="${esc(cover)}" class="bcov">` : '<div class="bcov empty-cov">No cover</div>'; };
    const setColor = c => { if (!c) return; color = c; $$('#bcol button', m).forEach(y => y.classList.remove('sel')); };
    $('#bsForm', m).onsubmit = async e => { e.preventDefault(); e.stopPropagation(); const q = val(m, '#bq'); if (!q) return; const box = $('#bsRes', m); box.innerHTML = '<div class="small faint">Searching…</div>';
      const res = await searchBooks(q); if (!document.body.contains(box)) return;
      box.innerHTML = res.length ? res.map((r, i) => `<button type="button" class="bs-item" data-i="${i}" title="${esc(r.title)}"><img src="${esc(r.thumb)}" alt=""><span>${esc(r.title)}</span><small>${esc(r.author)}${r.year ? ' · ' + r.year : ''}</small></button>`).join('') : `<div class="small faint">${typeof bookSearchNote === 'string' && bookSearchNote ? bookSearchNote : 'Nothing found. Try fewer words, the ISBN, or add it by hand below with your own cover photo.'}</div>`;
      $$('.bs-item', box).forEach(btn => btn.onclick = async () => { const r = res[Number(btn.dataset.i)]; $('#bt', m).value = r.title; $('#ba', m).value = r.author; if (r.pages) $('#bp', m).value = r.pages;
        $$('.bs-item', box).forEach(x => x.classList.toggle('on', x === btn)); cover = r.thumb; showCov(); cover = await coverToData(r.cover || r.thumb); showCov(); setColor(await avgColor(cover)); }); };
    $('#bUp', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; cover = await readImage(f, 420); showCov(); setColor(await avgColor(cover)); };
    if ($('#bNoCov', m)) $('#bNoCov', m).onclick = () => { cover = ''; showCov(); };
    $$('#bcol button', m).forEach(x => x.onclick = () => { color = x.dataset.c; $$('#bcol button', m).forEach(y => y.classList.toggle('sel', y === x)); });
    $('#ok', m).onclick = () => {
      const title = val(m, '#bt'); if (!title) return $('#bt', m).focus();
      const was = b.status; Object.assign(b, { title, author: val(m, '#ba'), status: val(m, '#bs'), pages: Number(val(m, '#bp')) || 0, page: Number(val(m, '#bc')) || 0, color, cover, notes: val(m, '#bn') });
      if (b.pages && b.page >= b.pages && b.status === 'reading') b.status = 'done';
      if (b.status === 'done' && was !== 'done') { b.finished = todayKey(); b.page = b.pages || b.page; toast('Book finished', b.title, '📚'); confetti(); }
      if (isNew) state.books.push(b); save(); checkTrophies(); closeModal(); render();
    };
    if ($('#del', m)) $('#del', m).onclick = () => confirmBox(`Remove "${b.title}"?`, () => { state.books = state.books.filter(x => x !== b); save(); render(); });
  });
}

/* ----- quick add (Ctrl+K) ----- */
ACT.quickadd = () => openQuickAdd();
function openQuickAdd(kind = 'task') {
  const kinds = [['task', 'Must-do'], ['event', 'Event'], ['expense', 'Expense'], ['note', 'Note'], ['book', 'Book'], ['habit', 'Habit'], ['goal', 'Goal']];
  const body = {
    task: `<input class="input" id="qa1" placeholder="What needs doing?"><div class="row"><input class="input" id="qa2" type="date" value="${todayKey()}"><input class="input" id="qa3" type="time"></div>`,
    event: `<input class="input" id="qa1" placeholder="Event title"><div class="row"><input class="input" id="qa2" type="date" value="${todayKey()}"><input class="input" id="qa3" type="time" value="09:00"><input class="input" id="qa4" type="time" value="10:00"></div>`,
    expense: `<div class="row"><input class="input" id="qa1" type="number" step="0.01" min="0" placeholder="Amount" style="width:140px"><input class="input" id="qa2" placeholder="What for?"></div><div class="row"><select class="input" id="qa3">${state.budgets.map(b => `<option value="${b.id}">${b.icon} ${esc(b.name)}</option>`).join('')}</select><select class="input" id="qa4">${state.accounts.map(a => `<option value="${a.id}" ${a.id === state.settings.lastAcct ? 'selected' : ''}>${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}</option>`).join('')}</select></div>`,
    note: `<input class="input" id="qa1" placeholder="Title"><textarea class="textarea" id="qa2" placeholder="Write it down… (- for bullets)"></textarea>`,
    book: '', habit: '', goal: '',
  };
  modal(`<h2>Quick add</h2><div class="qa-tabs">${kinds.map(([k, l]) => `<button class="chip ${k === kind ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="stack">${body[kind] || '<div class="muted small">Opens the full form.</div>'}</div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Add</button></div>`, m => {
    $$('.qa-tabs button', m).forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'book') return bookModal(null); if (k === 'habit') return habitModal(null); if (k === 'goal') return goalModal(null); openQuickAdd(k); });
    const ok = () => {
      const a = val(m, '#qa1'); if (!a) return $('#qa1', m).focus();
      if (kind === 'task') state.tasks.push({ id: uid(), text: a, date: val(m, '#qa2') || todayKey(), time: val(m, '#qa3'), done: false });
      if (kind === 'event') state.events.push({ id: uid(), title: a, date: val(m, '#qa2') || todayKey(), start: val(m, '#qa3') || '09:00', end: val(m, '#qa4') || '10:00', color: EVENT_COLORS[state.events.length % EVENT_COLORS.length], repeat: 'none' });
      if (kind === 'expense') { state.settings.lastAcct = val(m, '#qa4'); state.expenses.push({ id: uid(), amount: Number(a) || 0, note: val(m, '#qa2'), cat: val(m, '#qa3'), acct: val(m, '#qa4'), date: todayKey() }); }
      if (kind === 'note') state.notes.unshift({ id: uid(), title: a, body: val(m, '#qa2'), tag: (noteTags().find(t => t.id === 'ideas') || noteTags()[0] || {}).id || '', pinned: false, updated: Date.now() });
      save(); closeModal(); render(); toast('Added', a, '✓');
    };
    $('#ok', m).onclick = ok;
    m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); ok(); } });
  });
}

/* finished books: on hover the book turns on the shelf so its front cover shows (a real 3D turn) */
function tiltBook(b) {
  const hh = 120 + (hash(b.title) % 40), w = 24 + (hash(b.title + 'w') % 10), cw = Math.round(hh * .66), c = b.color || '#8a5a3a';
  const face = b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy" onerror="this.remove()">` : `<div class="tb-gen" style="background:linear-gradient(160deg, ${c}, ${shade(c, -18)});${lum(c) > .62 ? 'color:rgba(40,30,30,.8)' : ''}"><b>${esc(b.title)}</b><small>${esc(b.author || '')}</small></div>`;
  return `<div class="tb" data-act="book" data-id="${b.id}" title="${esc(b.title)}${b.author ? ' by ' + esc(b.author) : ''}${b.finished ? ' · finished ' + esc(b.finished) : ''}" style="--w:${w}px;--h:${hh}px;--cw:${cw}px"><div class="tb-in">
    <div class="spine" style="height:${hh}px;width:${w}px;background:${c}">${esc(b.title)}</div>
    <div class="tb-cover" style="background:${c}">${face}</div></div></div>`;
}

/* 1.9: the rest of the mood card: what's affecting today, a one-line note, and the last 7 days */
const MOOD_WHY = [['sleep', '😴', 'Sleep'], ['work', '💼', 'Work'], ['study', '📚', 'Study'], ['people', '👥', 'People'], ['family', '🏡', 'Family'], ['health', '🩺', 'Health'], ['move', '🏃', 'Exercise'], ['food', '🍽️', 'Food'], ['money', '💸', 'Money'], ['weather', '🌦️', 'Weather']];
function moodExtras() {
  const m = moodOf(todayKey()), why = m.why || [];
  const chips = MOOD_WHY.map(([id, ic, name]) => `<button class="why-chip ${why.includes(id) ? 'on' : ''}" data-act="moodWhy" data-w="${id}" title="${name}"><span>${ic}</span>${name}</button>`).join('');
  const week = [6, 5, 4, 3, 2, 1, 0].map(i => { const d = addDays(new Date(), -i), k = dk(d), mm = state.mood[k]; const v = mm && mm.mood != null ? mm.mood : null;
    const tip = `${DOW[d.getDay()]}${v != null ? ': ' + MOODS[v] : ''}${mm && mm.line ? ' · ' + mm.line : ''}${mm && mm.why && mm.why.length ? ' · ' + mm.why.map(w => (MOOD_WHY.find(x => x[0] === w) || [])[2]).filter(Boolean).join(', ') : ''}`;
    return `<div class="mw-day ${i === 0 ? 'today' : ''}" title="${esc(tip)}">${v != null ? faceSvg(v) : '<i class="mw-none"></i>'}<span>${DOW[d.getDay()][0]}</span></div>`; }).join('');
  return `<div><div class="small muted" style="margin-bottom:7px">What's shaping today?</div><div class="why-chips">${chips}</div></div>
    <input class="mood-line" maxlength="120" placeholder="One line about today…" value="${esc(m.line || '')}" data-bind="moodLine">
    <div class="mood-week">${week}</div>`;
}
ACT.moodWhy = el => { const m = moodOf(todayKey()); const w = el.dataset.w; m.why = (m.why || []).includes(w) ? m.why.filter(x => x !== w) : [...(m.why || []), w]; save(); el.classList.toggle('on', m.why.includes(w)); };
BINDS.moodLine = el => { moodOf(todayKey()).line = el.value.trim(); save(); };

function lum(hex) { if (!/^#[0-9a-f]{6}$/i.test(hex)) return .4; const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; }

/* 1.9.1: the rest of the sleep card: bed and wake times, a wind-down countdown, last night's quality, and the week */
const timeToMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const minToTime = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const fmtClock = t => { const m = timeToMin(t), h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
// usual bedtime: the middle of the last 14 logged bedtimes (counted from noon so 11pm and 1am sit together)
function usualBed() {
  const xs = []; for (let i = 0; i < 14; i++) { const b = (state.log[dk(addDays(new Date(), -i))] || {}).bed; if (b) xs.push((timeToMin(b) + 720) % 1440); }
  if (!xs.length) return state.settings.bedtime || '23:00';
  xs.sort((a, b) => a - b); return minToTime(xs[Math.floor(xs.length / 2)] - 720);
}
function windText() {
  const bed = usualBed(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
  let until = (timeToMin(bed) - nm + 1440) % 1440; if (until > 18 * 60) until -= 1440; // up to 6h past counts as "past bedtime"
  if (until < 0) return `🌙 Past your usual bedtime (${fmtClock(bed)})`;
  if (until <= 60) return `🌙 Wind down now: bed in ${until} min`;
  if (until <= 180) { const w = until - 60; return `🌙 Wind down in ${[Math.floor(w / 60) ? Math.floor(w / 60) + 'h' : '', w % 60 ? (w % 60) + 'm' : ''].filter(Boolean).join(' ') || 'a moment'} · usual bedtime ${fmtClock(bed)}`; }
  return `🌙 Usual bedtime ${fmtClock(bed)}`;
}
function sleepTimesHtml() {
  const L = state.log[todayKey()] || {};
  return `<div class="sl-times"><label>Bed<input type="time" id="slBed" value="${esc(L.bed || '')}" data-sl="bed"></label><span class="sl-arrow">→</span><label>Up<input type="time" id="slWake" value="${esc(L.wake || '')}" data-sl="wake"></label></div>
    <div class="sl-wind" id="slWind">${windText()}</div>`;
}
const SLEEP_TAGS = [['caffeine', '☕', 'Caffeine'], ['screens', '📱', 'Screens'], ['stress', '😣', 'Stress'], ['exercise', '🏃', 'Exercise'], ['latemeal', '🍔', 'Late meal'], ['alcohol', '🍷', 'Alcohol'], ['nap', '💤', 'Nap'], ['noise', '🔊', 'Noise']];
function sleepQualityHtml() {
  const L = state.log[todayKey()] || {}, q = L.sq || 0, tags = L.stags || [];
  return `<div class="sl-q"><span>How was last night?</span><div class="sl-stars">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= q ? 'on' : ''}" data-act="sleepQ" data-q="${n}" title="${['Awful', 'Poor', 'Okay', 'Good', 'Great'][n - 1]}">★</button>`).join('')}</div></div>
    <div class="sl-tags">${SLEEP_TAGS.map(([id, ic, name]) => `<button class="${tags.includes(id) ? 'on' : ''}" data-act="sleepTag" data-t="${id}">${ic} ${name}</button>`).join('')}</div>`;
}
function sleepStatsHtml() {
  const g = state.settings.sleepGoal; const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(new Date(), -i), L = state.log[dk(d)] || {}; return { d, v: L.sleep || 0, bed: L.bed }; }).filter(x => x.v);
  if (!days.length) return '<div class="sl-stats empty">Log a few nights to see your week</div>';
  const avg = days.reduce((a, x) => a + x.v, 0) / days.length, debt = days.reduce((a, x) => a + Math.max(0, g - x.v), 0), best = days.reduce((a, x) => x.v > a.v ? x : a);
  const beds = days.filter(x => x.bed).map(x => (timeToMin(x.bed) + 720) % 1440);
  let steady = '–'; if (beds.length >= 3) { const m = beds.reduce((a, b) => a + b, 0) / beds.length, sd = Math.sqrt(beds.reduce((a, b) => a + (b - m) ** 2, 0) / beds.length); steady = Math.round(clamp(100 - sd * 1.1, 0, 100)) + '%'; }
  const r1 = v => Math.round(v * 10) / 10;
  return `<div class="sl-stats"><div><b>${r1(avg)}h</b><span>Average</span></div><div title="Hours short of your ${g}h goal this week"><b>${debt ? r1(debt) + 'h' : '0'}</b><span>Sleep debt</span></div><div><b>${r1(best.v)}h</b><span>Best · ${DOW[best.d.getDay()]}</span></div><div title="How regular your bedtimes were this week"><b>${steady}</b><span>Steady</span></div></div>`;
}
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset || !el.dataset.sl) return;
  const L = dayLog(todayKey()); L[el.dataset.sl] = el.value;
  if (L.bed && L.wake) { let mins = timeToMin(L.wake) - timeToMin(L.bed); if (mins <= 0) mins += 1440; const hrs = Math.round(mins / 15) / 4;
    const sh = state.habits.find(h => h.kind === 'sleep'); const before = sh && hdone(sh, todayKey()); L.sleep = hrs; if (sh && !before && hdone(sh, todayKey())) gainFx(sh); }
  save(); checkTrophies(); render();
});
ACT.sleepQ = el => { const L = dayLog(todayKey()), q = Number(el.dataset.q); L.sq = L.sq === q ? 0 : q; save(); $$('.sl-stars button').forEach((b, i) => b.classList.toggle('on', i < L.sq)); };
ACT.sleepTag = el => { const L = dayLog(todayKey()), t = el.dataset.t; L.stags = (L.stags || []).includes(t) ? L.stags.filter(x => x !== t) : [...(L.stags || []), t]; save(); el.classList.toggle('on', L.stags.includes(t)); };
setInterval(() => { const w = $('#slWind'); if (w) w.textContent = windText(); }, 60e3);

/* 1.10: time passing: how far through the day, week, month, year and life you are */
function lifeBirth() {
  if (state.settings.birthday) return state.settings.birthday;
  const t = (state.times || []).find(x => /\b(my )?birthday\b/i.test(x.title || '') && /my|i was born/i.test((x.title || '') + ' ' + (x.note || '')));
  return t ? t.date : '';
}
function timeSpans(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth();
  const day0 = new Date(y, m, now.getDate()), day1 = addDays(day0, 1);
  const wk0 = mondayOf(now), wk1 = addDays(wk0, 7);
  const mo0 = new Date(y, m, 1), mo1 = new Date(y, m + 1, 1);
  const yr0 = new Date(y, 0, 1), yr1 = new Date(y + 1, 0, 1);
  const rows = [
    { id: 'day', label: 'Day', icon: '☀️', a: day0, b: day1 },
    { id: 'week', label: 'Week', icon: '🗓️', a: wk0, b: wk1 },
    { id: 'month', label: MON_LONG[m], icon: '🌙', a: mo0, b: mo1 },
    { id: 'year', label: String(y), icon: '🌍', a: yr0, b: yr1 },
  ];
  const bd = lifeBirth();
  if (bd) { const a = parseDk(bd), yrs = state.settings.lifeYears || 80; const b = new Date(a); b.setFullYear(a.getFullYear() + yrs); rows.push({ id: 'life', label: 'Life', icon: '🌱', a, b, yrs }); }
  return rows.map(r => ({ ...r, p: clamp((now - r.a) / (r.b - r.a), 0, 1), left: Math.max(0, r.b - now) }));
}
function leftText(r) {
  const ms = r.left, h = ms / 36e5, d = ms / 864e5;
  if (r.id === 'day') return `${Math.floor(h)}h ${Math.floor((ms % 36e5) / 6e4)}m left`;
  if (r.id === 'life') { const yl = d / 365.25; return yl >= 1 ? `~${Math.floor(yl)} years to fill` : `${Math.ceil(d)} days to fill`; }
  const dd = Math.floor(d); return dd < 1 ? `${Math.ceil(h)}h left` : dd === 1 ? '1 day left' : `${dd} days left`;
}
function timeBarsInner() {
  const rows = timeSpans();
  return rows.map(r => `<div class="tp-row tp-${r.id}" data-tip="${esc(r.label)}: ${(r.p * 100).toFixed(4)}% · ${leftText(r)}">
      <div class="tp-top"><span class="tp-lab"><i>${r.icon}</i>${esc(r.label)}</span><b class="tp-pct">${(r.p * 100).toFixed(2)}%</b></div>
      <div class="tp-track"><div class="tp-fill" style="width:${(r.p * 100).toFixed(3)}%"></div></div>
      <div class="tp-left">${leftText(r)}</div></div>`).join('')
    + (lifeBirth() ? '' : `<button class="tp-set" data-act="lifeSet">🌱 Add your birthday to see your life bar</button>`);
}
function timePassingCard() {
  return `<section class="card span-3 time-passing" id="timePassing">
    <div class="card-head"><div><h2>Time passing</h2><div class="card-sub">Make the rest count</div></div><button class="icon-btn" data-act="lifeSet" title="Birthday and life span">${icon('gear')}</button></div>
    <div class="tp-rows" id="tpRows">${timeBarsInner()}</div></section>`;
}
ACT.lifeSet = () => modal(`<h2>Your life bar</h2><p class="muted small" style="margin-top:-6px">Used only for the Life bar on Today. Stays in your planner.</p>
  <div class="stack"><label class="small">Birthday<input class="input" type="date" id="lb" value="${esc(lifeBirth())}"></label>
  <label class="small">Final age<input class="input" type="number" id="ly" min="30" max="120" value="${state.settings.lifeYears || 80}"></label></div>
  <div class="foot">${state.settings.birthday ? '<button class="btn ghost" id="lclr">Remove</button>' : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
  $('#ok', m).onclick = () => { const b = val(m, '#lb'), y = Number(val(m, '#ly')) || 80; state.settings.birthday = b || ''; state.settings.lifeYears = clamp(Math.round(y), 30, 120); save(); closeModal(); render(); };
  const c = $('#lclr', m); if (c) c.onclick = () => { state.settings.birthday = ''; save(); closeModal(); render(); };
});
setInterval(() => { const el = $('#tpRows'); if (el && !document.hidden) el.innerHTML = timeBarsInner(); }, 30e3);
