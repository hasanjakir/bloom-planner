'use strict';
/* Bloom Planner: Calendar, Goals, Journal, Library, Money, Vision board, Notes, Sunday reset, Life areas, Settings. */

const head = (eyebrow, title, sub, actions = '') => `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="actions">${actions}</div></div>`;

/* ================= Calendar ================= */
let calWeek = null;
PAGES.calendar = () => {
  const mon = calWeek || mondayOf(new Date()); const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i)); const sun = days[6];
  const H0 = 6, H1 = 23, PX = 52; const tk = todayKey();
  const title = mon.getMonth() === sun.getMonth() ? `${mon.getDate()} – ${sun.getDate()} ${MON[sun.getMonth()]}` : `${mon.getDate()} ${MON[mon.getMonth()]} – ${sun.getDate()} ${MON[sun.getMonth()]}`;
  const cols = days.map(d => {
    const k = dk(d);
    const evs = eventsOn(k).filter(e => !e.allDay).map(e => { const s = t2m(e.start), en = Math.max(t2m(e.end || e.start) || s + 60, s + 20); const top = (s / 60 - H0) * PX; const ht = (en - s) / 60 * PX - 2; return `<div class="cal-ev" data-act="editEvent" data-id="${e.id}" data-day="${k}" style="top:${top}px;height:${ht}px;background:${e.color}">${esc(e.title)}<small>${fmtTime(e.start)}${e.end ? ' – ' + fmtTime(e.end) : ''}${e.repeat && e.repeat !== 'none' ? ' · ↻' : ''}</small></div>`; }).join('');
    const tasks = state.tasks.filter(t => t.date === k && t.time).map(t => { const top = (t2m(t.time) / 60 - H0) * PX; return `<div class="cal-ev cal-task" style="top:${top}px;height:22px" data-act="task" data-id="${t.id}">${t.done ? '✓ ' : '○ '}${esc(t.text)}</div>`; }).join('');
    const now = new Date(); const nowLine = k === tk ? `<div class="cal-now" style="top:${(now.getHours() + now.getMinutes() / 60 - H0) * PX}px"></div>` : '';
    return `<div class="cal-col">${Array.from({ length: H1 - H0 }, (_, i) => `<div class="cal-slot" data-act="slot" data-day="${k}" data-h="${H0 + i}"></div>`).join('')}${evs}${tasks}${nowLine}</div>`;
  }).join('');
  return head('Calendar', title, 'Click an empty slot to add an event. Events can repeat daily, on weekdays or weekly.', `<button class="btn" data-act="gcal">📅 ${(state.gcal.cals || []).length ? 'Google Calendars' : 'Connect Google Calendar'}</button><button class="icon-btn" data-act="calNav" data-d="-7">${icon('chevL')}</button><button class="btn" data-act="calNav" data-d="0">Today</button><button class="icon-btn" data-act="calNav" data-d="7">${icon('chevR')}</button><button class="btn primary" data-act="slot" data-day="${tk}" data-h="9">+ Event</button>`)
    + `${(state.gcal.cals || []).length ? `<div class="row wrap small" style="margin:-8px 4px 12px;gap:12px">${state.gcal.cals.map(c => `<span class="row" style="gap:6px"><i class="dot" style="background:${c.color}"></i>${esc(c.name)}${c.err ? ' ⚠️' : ''}</span>`).join('')}<span class="row" style="gap:6px"><i class="dot" style="background:var(--rose)"></i>Bloom</span></div>` : ''}<section class="card cal"><div class="cal-head"><div></div>${days.map(d => { const k = dk(d); const s = dayScore(k); const n = Math.round(s * 5); return `<div class="${k === tk ? 'is-today' : ''}">${DOW[d.getDay()].toUpperCase()}<b>${d.getDate()}</b><div class="hd">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>${eventsOn(k).filter(e => e.allDay).map(e => `<div class="allday" title="${esc(e.title)}">${esc(e.title)}</div>`).join('')}</div>`; }).join('')}</div>
    <div class="cal-body" id="calBody"><div>${Array.from({ length: H1 - H0 }, (_, i) => `<div class="cal-hour">${fmtTime(H0 + i + ':00')}</div>`).join('')}</div>${cols}</div></section>`;
};
PAGES.calendar_mount = () => { const b = $('#calBody'); if (b && !b.dataset.s) { b.scrollTop = 52 * 1; b.dataset.s = 1; } };
ACT.calNav = el => { const d = Number(el.dataset.d); calWeek = d === 0 ? null : addDays(calWeek || mondayOf(new Date()), d); render(); };
ACT.slot = el => eventModal(null, el.dataset.day, Number(el.dataset.h));
ACT.editEvent = el => { if (el.dataset.id.startsWith('g')) return toast('From Google Calendar', 'Change it in Google Calendar. It syncs here every 30 minutes.', '📅'); eventModal(state.events.find(e => e.id === el.dataset.id), el.dataset.day); };
function eventModal(e, day, hour) {
  const isNew = !e; e = e || { id: uid(), title: '', date: day, start: `${pad(hour)}:00`, end: `${pad(Math.min(23, hour + 1))}:00`, color: EVENT_COLORS[state.events.length % EVENT_COLORS.length], repeat: 'none' };
  modal(`<h2>${isNew ? 'New event' : 'Edit event'}</h2><div class="stack">
    <input class="input" id="et" placeholder="Title" value="${esc(e.title)}">
    <div class="row"><label class="field" style="flex:1.4">Date<input class="input" id="ed" type="date" value="${e.date}"></label><label class="field" style="flex:1">Starts<input class="input" id="es" type="time" value="${e.start}"></label><label class="field" style="flex:1">Ends<input class="input" id="ee" type="time" value="${e.end || ''}"></label></div>
    <label class="field">Repeats<select class="input" id="er"><option value="none">Does not repeat</option><option value="daily">Every day</option><option value="weekdays">Every weekday (Mon–Fri)</option><option value="weekly">Every week</option></select></label>
    <div class="field">Colour<div class="swatches" id="ec">${EVENT_COLORS.map(c => `<button data-c="${c}" class="${c === e.color ? 'sel' : ''}" style="background:${c}"></button>`).join('')}</div></div>
  </div><div class="foot">${isNew ? '' : `<button class="btn danger" id="del" style="margin-right:auto">Delete${e.repeat !== 'none' ? ' all' : ''}</button>${e.repeat !== 'none' ? '<button class="btn" id="skip">Skip this day</button>' : ''}`}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#er', m).value = e.repeat || 'none'; let color = e.color;
    $$('#ec button', m).forEach(b => b.onclick = () => { color = b.dataset.c; $$('#ec button', m).forEach(x => x.classList.toggle('sel', x === b)); });
    $('#ok', m).onclick = () => { const t = val(m, '#et'); if (!t) return $('#et', m).focus(); Object.assign(e, { title: t, date: val(m, '#ed'), start: val(m, '#es'), end: val(m, '#ee'), repeat: val(m, '#er'), color }); if (isNew) state.events.push(e); save(); closeModal(); render(); };
    if ($('#del', m)) $('#del', m).onclick = () => { state.events = state.events.filter(x => x !== e); save(); closeModal(); render(); };
    if ($('#skip', m)) $('#skip', m).onclick = () => { e.skip = [...(e.skip || []), day]; save(); closeModal(); render(); };
    m.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#ok', m).click(); });
  });
}

/* ================= Goals ================= */
const goalPct = g => (g.steps && g.steps.length) ? g.steps.filter(s => s.done).length / g.steps.length : (g.progress || 0) / 100;
PAGES.goals = () => {
  const active = state.goals.filter(g => goalPct(g) < 1), done = state.goals.filter(g => goalPct(g) >= 1);
  const card = g => { const p = goalPct(g); const c = AREA_COLOR[g.area] || '#c8456f'; return `<section class="card goal">
    <div class="card-head"><div><div class="small" style="color:${c}">● ${esc(g.area)}${g.due ? ` · by ${parseDk(g.due).getDate()} ${MON[parseDk(g.due).getMonth()]} ${parseDk(g.due).getFullYear()}` : ''}</div><h2 style="margin-top:4px">${esc(g.title)}</h2></div>
    <div class="right"><span class="serif" style="font-size:26px">${Math.round(p * 100)}%</span><button class="icon-btn" data-act="editGoal" data-id="${g.id}">${icon('edit')}</button></div></div>
    <div class="bar"><i style="width:${p * 100}%;background:${c}"></i></div>
    ${g.why ? `<div class="small muted" style="margin-top:10px">Why: ${esc(g.why)}</div>` : ''}
    <div class="steps">${(g.steps || []).map((s, i) => `<div class="step ${s.done ? 'done' : ''}"><button class="check ${s.done ? 'on' : ''}" data-act="goalStep" data-id="${g.id}" data-i="${i}"></button><span>${esc(s.text)}</span></div>`).join('')}</div>
    <form class="row" style="margin-top:8px" data-form="goalStep" data-id="${g.id}"><input class="line-input small" name="s" placeholder="+ Add a step"></form></section>`; };
  return head('Goals', 'Where you\'re headed', `${active.length} in progress · ${done.length} reached. Break each one into small steps.`, '<button class="btn primary" data-act="newGoal">+ Goal</button>')
    + `<div class="goals">${active.map(card).join('') || '<section class="card"><div class="empty">No goals yet. What would make this year feel good?</div></section>'}</div>`
    + (done.length ? `<h2 style="margin:28px 4px 14px;font-size:28px">Reached 🎉</h2><div class="goals">${done.map(card).join('')}</div>` : '');
};
ACT.newGoal = () => goalModal(null);
ACT.editGoal = el => goalModal(state.goals.find(g => g.id === el.dataset.id));
ACT.goalStep = el => { const g = state.goals.find(x => x.id === el.dataset.id); const s = g.steps[Number(el.dataset.i)]; s.done = !s.done; const was = goalPct(g); save(); checkTrophies(); if (goalPct(g) >= 1 && s.done) { toast('Goal reached', g.title, '🎯'); confetti(); } render(); };
FORMS.goalStep = f => { const g = state.goals.find(x => x.id === f.dataset.id); const t = f.s.value.trim(); if (!t) return; (g.steps = g.steps || []).push({ text: t, done: false }); save(); render(); setTimeout(() => $(`[data-form=goalStep][data-id="${g.id}"] input`)?.focus(), 20); };
function goalModal(g) {
  const isNew = !g; g = g || { id: uid(), title: '', area: 'Growth', due: '', why: '', steps: [] };
  modal(`<h2>${isNew ? 'New goal' : 'Edit goal'}</h2><div class="stack">
    <input class="input" id="gt" placeholder="e.g. Run a half marathon" value="${esc(g.title)}">
    <div class="row"><label class="field" style="flex:1">Life area<select class="input" id="ga">${AREAS.map(a => `<option ${a.id === g.area ? 'selected' : ''}>${a.id}</option>`).join('')}</select></label><label class="field" style="flex:1">By when<input class="input" id="gd" type="date" value="${g.due || ''}"></label></div>
    <label class="field">Why it matters<input class="input" id="gw" value="${esc(g.why || '')}"></label>
    ${isNew ? '<label class="field">Steps (one per line)<textarea class="textarea" id="gs"></textarea></label>' : ''}
  </div><div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = () => { const t = val(m, '#gt'); if (!t) return $('#gt', m).focus(); Object.assign(g, { title: t, area: val(m, '#ga'), due: val(m, '#gd'), why: val(m, '#gw') }); if (isNew) { g.steps = val(m, '#gs').split('\n').map(s => s.trim()).filter(Boolean).map(text => ({ text, done: false })); state.goals.push(g); } save(); closeModal(); render(); };
    if ($('#del', m)) $('#del', m).onclick = () => confirmBox(`Delete "${g.title}"?`, () => { state.goals = state.goals.filter(x => x !== g); save(); render(); });
  });
}

/* ================= Journal ================= */
let journalDay = todayKey();
let journalMonth = null;
PAGES.journal = () => {
  const m = moodOf(journalDay); const d = parseDk(journalDay);
  const entries = Object.entries(state.mood).filter(([, v]) => v && (v.mood != null || v.mind || (v.good || []).some(Boolean)));
  const jm = journalMonth || new Date(d.getFullYear(), d.getMonth(), 1);
  const first = new Date(jm.getFullYear(), jm.getMonth(), 1); const lead = (first.getDay() + 6) % 7; const dim = new Date(jm.getFullYear(), jm.getMonth() + 1, 0).getDate();
  const monthEntries = entries.filter(([k]) => k.startsWith(`${jm.getFullYear()}-${pad(jm.getMonth() + 1)}`));
  const moods = monthEntries.map(([, v]) => v.mood).filter(v => v != null); const avg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null;
  const en = monthEntries.map(([, v]) => v.energy).filter(v => v != null); const avgE = en.length ? Math.round(en.reduce((a, b) => a + b, 0) / en.length) : null;
  const cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<div class="wd">${x}</div>`).join('') + Array.from({ length: lead }, () => '<div class="h">.</div>').join('')
    + Array.from({ length: dim }, (_, i) => { const k = dk(new Date(jm.getFullYear(), jm.getMonth(), i + 1)); const v = state.mood[k]; const mm = v && v.mood != null ? v.mood : null; return `<div data-act="jday" data-day="${k}" class="${k === journalDay ? 'sel' : ''}" style="${mm != null ? `background:${MOOD_TINT[mm]};color:#fff` : ''}" title="${k}${mm != null ? ': ' + MOODS[mm] : ''}">${mm != null ? `<span style="width:60%">${faceSvg(mm)}</span>` : i + 1}</div>`; }).join('');
  const recent = entries.sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6);
  return head('Journal', 'How are you, really?', `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} so far. Two minutes a day is plenty.`, '<button class="btn" data-act="nav" data-to="review">📈 Mood and energy over time</button>')
    + `<div class="today-grid">
    <section class="card span-8" style="display:flex;flex-direction:column;gap:18px">
      <div class="row"><div><div class="small faint">${journalDay === todayKey() ? 'Today' : ''}</div><h2 style="font-size:30px">${longDate(d)}</h2></div>
      <div style="margin-left:auto" class="row"><button class="icon-btn" data-act="jnav" data-d="-1">${icon('chevL')}</button><button class="icon-btn" data-act="jnav" data-d="1" ${journalDay >= todayKey() ? 'disabled style="opacity:.4"' : ''}>${icon('chevR')}</button></div></div>
      <div><div class="small muted" style="margin-bottom:8px">How are you feeling?</div><div class="moods">${MOODS.map((x, i) => `<button class="mood ${m.mood === i ? 'sel' : ''}" data-act="mood" data-m="${i}">${faceSvg(i)}${x}</button>`).join('')}</div></div>
      <div><div class="small muted" style="margin-bottom:8px">⚡ Energy</div><input type="range" min="0" max="100" value="${m.energy ?? 50}" data-bind="energy" style="--p:${m.energy ?? 50}%"></div>
      <div class="good-list"><div class="small muted" style="margin-bottom:4px">♡ Three good things</div>
        ${['Something small that made you smile…', 'Someone you appreciate…', 'Something you did well…'].map((ph, i) => `<div class="gi"><span>${i + 1}</span><input class="line-input" data-bind="good" data-i="${i}" placeholder="${ph}" value="${esc((m.good || [])[i] || '')}"></div>`).join('')}</div>
      <div><div class="small muted" style="margin-bottom:6px">✎ On your mind</div><textarea class="textarea" data-bind="mind" style="min-height:140px" placeholder="Write freely. Nobody else will read this.">${esc(m.mind || '')}</textarea></div>
    </section>
    <div class="span-4" style="display:flex;flex-direction:column;gap:16px">
      <section class="card"><div class="card-head"><div><div class="small faint">Mood calendar</div><h2>${MON_LONG[jm.getMonth()]} ${jm.getFullYear()}</h2></div><div class="right"><button class="icon-btn" data-act="jmon" data-d="-1">${icon('chevL')}</button><button class="icon-btn" data-act="jmon" data-d="1">${icon('chevR')}</button></div></div>
        <div class="mood-cal">${cells}</div>
        <div class="row" style="justify-content:space-around;margin-top:16px;text-align:center"><div><div class="serif" style="font-size:26px">${monthEntries.length}</div><div class="small faint">Entries</div></div><div><div style="width:26px;margin:auto">${avg != null ? faceSvg(Math.round(avg)) : '–'}</div><div class="small faint">Avg mood${avg != null ? ', ' + MOODS[Math.round(avg)] : ''}</div></div><div><div class="serif" style="font-size:26px">${avgE != null ? avgE + '%' : '–'}</div><div class="small faint">Avg energy</div></div></div>
        <div class="row small faint" style="justify-content:center;margin-top:10px;gap:4px">${MOOD_TINT.map(c => `<i class="dot" style="background:${c}"></i>`).join('')} rough → great</div></section>
      <section class="card"><div class="small faint" style="margin-bottom:6px">Recent entries</div>${recent.map(([k, v]) => `<div class="entry" data-act="jday" data-day="${k}"><div style="width:26px;flex:none">${v.mood != null ? faceSvg(v.mood) : ''}</div><div style="min-width:0"><div class="small"><b style="font-weight:500">${DOW[parseDk(k).getDay()]} ${parseDk(k).getDate()} ${MON[parseDk(k).getMonth()]}</b></div><div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.mind || (v.good || []).filter(Boolean).join(' · ') || (v.mood != null ? MOODS[v.mood] : ''))}</div></div></div>`).join('') || '<div class="empty">Your entries show up here.</div>'}</section>
    </div></div>`;
};
ACT.jnav = el => { journalDay = dk(addDays(parseDk(journalDay), Number(el.dataset.d))); if (journalDay > todayKey()) journalDay = todayKey(); journalMonth = null; render(); };
ACT.jmon = el => { const b = journalMonth || new Date(parseDk(journalDay).getFullYear(), parseDk(journalDay).getMonth(), 1); journalMonth = new Date(b.getFullYear(), b.getMonth() + Number(el.dataset.d), 1); render(); };
ACT.jday = el => { if (el.dataset.day > todayKey()) return; journalDay = el.dataset.day; journalMonth = null; render(); };
BINDS.good = el => { const m = moodOf(journalDay); m.good = m.good || ['', '', '']; m.good[Number(el.dataset.i)] = el.value; save(); };
BINDS.mind = el => { moodOf(journalDay).mind = el.value; save(); };
const _go = go; go = (r, o) => { if (r === 'journal') { journalDay = todayKey(); journalMonth = null; } _go(r, o); };

/* ================= Library ================= */
PAGES.library = () => {
  const reading = state.books.filter(b => b.status === 'reading'), want = state.books.filter(b => b.status === 'want'), done = state.books.filter(b => b.status === 'done');
  const n = booksDoneThisYear(), goal = state.settings.bookGoal;
  const list = (arr, empty) => arr.length ? arr.map(b => `<div class="exp" data-act="book" data-id="${b.id}" style="cursor:pointer"><i style="width:10px;height:26px;border-radius:2px;background:${b.color};flex:none"></i><div><div>${esc(b.title)}</div><div class="small faint">${esc(b.author || '')}</div></div><div class="amt small muted">${b.status === 'reading' ? `p. ${b.page || 0}/${b.pages || '?'}` : b.status === 'done' && b.finished ? b.finished : ''}</div></div>`).join('') : `<div class="empty">${empty}</div>`;
  return head('Library', 'Your bookshelf', `${n} of ${goal} books finished in ${new Date().getFullYear()}.`, '<button class="btn primary" data-act="newBook">+ Book</button>')
    + `<section class="card shelf-card" style="margin-bottom:16px"><div class="card-head"><div><h2>On the shelf</h2><div class="card-sub">Click any book to update it</div></div><div class="right" style="width:220px"><div class="bar" style="flex:1;background:rgba(255,255,255,.15)"><i style="width:${clamp(n / goal, 0, 1) * 100}%;background:#f3c66a"></i></div><span class="small">${Math.round(n / goal * 100)}%</span></div></div>${shelfHtml(false)}</section>
    <section class="card" style="margin-bottom:16px"><div class="card-head"><div><h2>Cover wall</h2><div class="card-sub">Every book you've added, with its cover</div></div></div><div class="cover-wall">${state.books.map(b => `<div class="cw">${coverHtml(b)}<div class="small" style="margin-top:6px;line-height:1.2">${esc(b.title)}</div><div class="small faint">${b.status === 'done' ? 'Finished' : b.status === 'reading' ? 'Reading' : 'Want to read'}</div></div>`).join('') || '<div class="empty">Add a book to start your wall.</div>'}</div></section>
    <div class="today-grid"><section class="card span-4"><h2>Reading</h2>${list(reading, 'Nothing on the go.')}</section><section class="card span-4"><h2>Want to read</h2>${list(want, 'Add books you want to read next.')}</section><section class="card span-4"><h2>Finished</h2>${list(done.slice().reverse(), 'Finished books show here.')}</section></div>`;
};

/* ================= Money ================= */
let moneyMonth = null;
const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const spentIn = (mk, cat) => state.expenses.filter(e => e.date.startsWith(mk) && (!cat || e.cat === cat)).reduce((a, e) => a + Number(e.amount || 0), 0);
PAGES.money = () => {
  const now = new Date(); const mm = moneyMonth || new Date(now.getFullYear(), now.getMonth(), 1); const mk = monthKey(mm); const isCur = mk === monthKey(now);
  const dim = new Date(mm.getFullYear(), mm.getMonth() + 1, 0).getDate(); const upto = isCur ? now.getDate() : dim;
  const spent = spentIn(mk); const budget = state.budgets.reduce((a, b) => a + Number(b.limit || 0), 0); const left = budget - spent; const daysLeft = isCur ? dim - now.getDate() + 1 : 0;
  const perDay = Array.from({ length: dim }, (_, i) => spentIn(`${mk}-${pad(i + 1)}`)); const maxDay = Math.max(1, ...perDay);
  const ns = perDay.slice(0, upto).filter(v => v === 0).length;
  let streakNs = 0; for (let i = upto - 1; i >= 0 && perDay[i] === 0; i--) streakNs++;
  const first = new Date(mm.getFullYear(), mm.getMonth(), 1); const lead = (first.getDay() + 6) % 7;
  const six = Array.from({ length: 6 }, (_, i) => { const d = new Date(mm.getFullYear(), mm.getMonth() - 5 + i, 1); return { d, v: spentIn(monthKey(d)) }; }); const maxM = Math.max(1, ...six.map(x => x.v));
  const prev = six[4].v; const change = prev ? Math.round((spent - prev) / prev * 100) : null;
  const exps = state.expenses.filter(e => e.date.startsWith(mk)).sort((a, b) => b.date.localeCompare(a.date));
  const catOf = id => state.budgets.find(b => b.id === id) || { name: 'Other', icon: '•', color: '#aaa' };
  return head('Money', `${MON_LONG[mm.getMonth()]} ${mm.getFullYear()}`, `✨ ${ns} no-spend ${ns === 1 ? 'day' : 'days'} this month`, `<button class="icon-btn" data-act="monNav" data-d="-1">${icon('chevL')}</button><button class="icon-btn" data-act="monNav" data-d="1">${icon('chevR')}</button><button class="btn primary" data-act="newExpense">+ Expense</button>`)
    + `<div class="today-grid">
    <section class="card span-8"><div class="small faint">Spent in ${MON_LONG[mm.getMonth()]}</div>
      <div class="row" style="align-items:baseline;gap:14px;margin:6px 0 14px;flex-wrap:wrap"><span class="big-num">${money(spent)}</span><span class="small muted">of ${money(budget, 0)} budget · <b style="color:${left < 0 ? '#b3261e' : 'var(--ink)'};font-weight:500">${money(Math.abs(left))} ${left < 0 ? 'over' : 'left'}</b>${isCur && left > 0 ? ` · about ${money(left / daysLeft)}/day for ${daysLeft} days` : ''}</span></div>
      <div class="bar" style="height:8px;margin-bottom:18px"><i style="width:${clamp(spent / Math.max(budget, 1), 0, 1) * 100}%"></i></div>
      <div class="bars">${perDay.map((v, i) => `<i class="${i >= upto ? 'future' : ''}" style="height:${i >= upto ? 4 : Math.max(2, v / maxDay * 100)}%" data-t="${i + 1} ${MON[mm.getMonth()]}: ${money(v)}"></i>`).join('')}</div></section>
    <section class="card span-4"><div class="card-head"><div><div class="small faint">No-spend days</div><div class="row" style="align-items:baseline"><span class="big-num" style="font-size:44px">${ns}</span><span class="small muted">${streakNs}-day streak ${streakNs ? '🌱' : ''}</span></div></div></div>
      <div class="ns-cal">${Array.from({ length: lead }, () => '<div class="h"></div>').join('')}${perDay.map((v, i) => `<div class="${i >= upto ? '' : v === 0 ? 'ns' : 'sp'}">${i + 1}</div>`).join('')}</div></section>
    <section class="card span-8"><div class="card-head"><h2>Budgets</h2><div class="right"><button class="btn ghost small" data-act="newBudget">+ Budget</button></div></div>
      ${state.budgets.map(b => { const s = spentIn(mk, b.id); return `<div class="budget-row" data-act="editBudget" data-id="${b.id}" style="cursor:pointer"><div class="ic" style="background:${b.color}22">${b.icon}</div><div>${esc(b.name)}</div><div class="small ${s > b.limit ? '' : 'muted'}" style="${s > b.limit ? 'color:#b3261e' : ''}">${money(s)} / ${money(b.limit, 0)}</div><div class="bar"><i style="width:${clamp(s / Math.max(b.limit, 1), 0, 1) * 100}%;background:${b.color}"></i></div></div>`; }).join('')}</section>
    <section class="card span-4"><div class="small faint">Last 6 months</div><div class="small muted" style="margin-bottom:14px">${change == null ? 'Not enough history yet' : `${change <= 0 ? 'Down' : 'Up'} ${Math.abs(change)}% vs last month`}</div>
      <div class="months">${six.map((x, i) => `<div class="${i === 5 ? 'cur' : ''}"><span>${x.v ? money(x.v, 0) : ''}</span><i style="height:${Math.max(3, x.v / maxM * 100)}%"></i>${MON[x.d.getMonth()]}</div>`).join('')}</div></section>
    <section class="card span-12"><div class="card-head"><h2>Spending</h2><div class="right small faint">${exps.length} this month</div></div>
      <form class="row" data-form="addExpense" style="margin-bottom:8px"><input class="input" name="a" type="number" step="0.01" min="0" placeholder="Amount" style="width:130px" required><input class="input" name="n" placeholder="What for?"><select class="input" name="c" style="width:200px">${state.budgets.map(b => `<option value="${b.id}">${b.icon} ${esc(b.name)}</option>`).join('')}</select><input class="input" name="d" type="date" value="${isCur ? todayKey() : mk + '-01'}" style="width:160px"><button class="btn primary">Add</button></form>
      ${exps.map(e => { const c = catOf(e.cat); return `<div class="exp"><span>${c.icon}</span><div>${esc(e.note || c.name)}<div class="small faint">${e.date} · ${esc(c.name)}</div></div><span class="amt">${money(e.amount)}</span><button class="icon-btn" data-act="delExpense" data-id="${e.id}" title="Delete">${icon('x')}</button></div>`; }).join('') || '<div class="empty">No spending logged this month.</div>'}</section>
  </div>`;
};
ACT.monNav = el => { const n = new Date(); const b = moneyMonth || new Date(n.getFullYear(), n.getMonth(), 1); moneyMonth = new Date(b.getFullYear(), b.getMonth() + Number(el.dataset.d), 1); render(); };
ACT.newExpense = () => openQuickAdd('expense');
ACT.delExpense = el => { state.expenses = state.expenses.filter(e => e.id !== el.dataset.id); save(); render(); };
FORMS.addExpense = f => { const a = Number(f.a.value); if (!a) return; state.expenses.push({ id: uid(), amount: a, note: f.n.value.trim(), cat: f.c.value, date: f.d.value || todayKey() }); save(); render(); };
ACT.newBudget = () => budgetModal(null);
ACT.editBudget = el => budgetModal(state.budgets.find(b => b.id === el.dataset.id));
const CAT_ICONS = ['🛒', '🍜', '☕', '🍕', '🍷', '🧾', '🏠', '💡', '📱', '🌐', '🚌', '🚗', '⛽', '🚕', '✈️', '🏨', '🛍️', '👕', '👟', '💄', '💊', '🩺', '🏋️', '🧘',
  '🎬', '🎮', '🎵', '📚', '🎓', '🎁', '💐', '🐶', '🐱', '👶', '🧸', '🧹', '🔧', '🪴', '💻', '📦', '🏦', '💳', '💸', '🤝', '🙏', '❤️', '⭐', '✨'];
function budgetModal(b, onSave) {
  const isNew = !b; b = b || { id: uid(), name: '', limit: 0, color: EVENT_COLORS[state.budgets.length % EVENT_COLORS.length], icon: '🛒' };
  modal(`<h2>${isNew ? 'New category' : 'Edit category'}</h2><div class="stack">
    <div class="row"><div class="cat-prev" id="bp">${esc(b.icon)}</div><input class="input" id="bn" placeholder="Name, e.g. Coffee, Pets, Gifts" value="${esc(b.name)}"></div>
    <div class="field">Icon<div class="icon-grid" id="bg">${CAT_ICONS.map(i => `<button type="button" class="${i === b.icon ? 'sel' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
      <div class="row small muted" style="margin-top:6px">Or type any emoji <input class="input" id="bi" value="${esc(b.icon)}" style="width:64px;text-align:center"></div></div>
    <label class="field">Monthly budget (${esc(state.settings.currency)}), optional<input class="input" id="bl" type="number" min="0" placeholder="Leave empty for no limit" value="${b.limit || ''}"></label></div>
    <div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">${isNew ? 'Add category' : 'Save'}</button></div>`, m => {
    const setIcon = i => { $('#bi', m).value = i; $('#bp', m).textContent = i; $$('#bg button', m).forEach(x => x.classList.toggle('sel', x.dataset.i === i)); };
    $$('#bg button', m).forEach(x => x.onclick = () => setIcon(x.dataset.i));
    $('#bi', m).oninput = () => { const v = val(m, '#bi'); $('#bp', m).textContent = v || '•'; $$('#bg button', m).forEach(x => x.classList.toggle('sel', x.dataset.i === v)); };
    $('#ok', m).onclick = () => { const n = val(m, '#bn'); if (!n) return $('#bn', m).focus(); Object.assign(b, { name: n, icon: val(m, '#bi') || '•', limit: Number(val(m, '#bl')) || 0 }); if (isNew) state.budgets.push(b); save(); closeModal(); if (onSave) onSave(b); else render(); };
    if ($('#del', m)) $('#del', m).onclick = () => {
      const used = state.expenses.filter(e => e.cat === b.id).length;
      confirmBox(used ? `Delete ${b.name}? Its ${used} expense${used > 1 ? 's' : ''} will move to Other.` : `Delete ${b.name}?`, () => { state.budgets = state.budgets.filter(x => x !== b); state.expenses.forEach(e => { if (e.cat === b.id) e.cat = 'other'; }); save(); render(); });
    };
    setTimeout(() => $('#bn', m).focus(), 50);
  });
}
/* "+ New category" inside any category dropdown: keep what was typed, add the category, select it */
document.addEventListener('change', e => {
  const sel = e.target; if (!(sel instanceof HTMLSelectElement) || sel.value !== '__newcat') return;
  const form = sel.closest('form'); const keep = form ? Object.fromEntries([...form.elements].filter(x => x.name).map(x => [x.name, x.value])) : null; const fname = form && form.dataset.form;
  sel.value = state.budgets[0] ? state.budgets[0].id : '';
  budgetModal(null, nb => {
    render();
    const f = fname && $(`[data-form="${fname}"]`); if (!f || !keep) return;
    for (const [k, v] of Object.entries(keep)) if (f.elements[k]) f.elements[k].value = v;
    const c = [...f.elements].find(x => x.tagName === 'SELECT' && [...x.options].some(o => o.value === '__newcat')); if (c) c.value = nb.id;
  });
});
const NEWCAT_OPT = '<option value="__newcat">➕ New category…</option>';

/* ================= Vision board ================= */
PAGES.vision = () => head('Vision board', 'The life you\'re building', 'Photos and words that pull you forward. Hover a tile to remove it.', '<button class="btn" data-act="addQuote">+ Words</button><label class="btn primary" style="cursor:pointer">+ Photos<input type="file" accept="image/*" multiple hidden id="visionFile"></label>')
  + (state.vision.length ? `<div class="vision">${state.vision.map(v => `<div class="vtile">${v.type === 'img' ? `<img src="${v.src}" alt="">` : `<div class="quote" style="background:${v.bg || '#fbe9ee'}">${esc(v.text)}</div>`}
    ${v.area ? `<span class="chip cap">${esc(v.area)}</span>` : ''}<button class="icon-btn x" data-act="delVision" data-id="${v.id}">${icon('x')}</button></div>`).join('')}</div>`
    : `<section class="card" style="text-align:center;padding:60px"><h2>Start with one picture</h2><p class="muted">A place you want to go, a feeling you want more of, a person you want to become.</p></section>`);
PAGES.vision_mount = () => {
  const f = $('#visionFile'); if (!f) return;
  f.onchange = async () => { for (const file of f.files) { try { state.vision.push({ id: uid(), type: 'img', src: await readImage(file) }); } catch { toast('Could not read that image', file.name, '⚠️'); } } save(); render(); };
};
ACT.delVision = el => { state.vision = state.vision.filter(v => v.id !== el.dataset.id); save(); render(); };
ACT.addQuote = () => modal(`<h2>Add words</h2><div class="stack"><textarea class="textarea" id="vq" placeholder="A quote, an intention, a word for the year"></textarea><label class="field">Life area (optional)<select class="input" id="va"><option value="">None</option>${AREAS.map(a => `<option>${a.id}</option>`).join('')}</select></label></div>
  <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Add</button></div>`, m => {
  $('#ok', m).onclick = () => { const t = val(m, '#vq'); if (!t) return; const bgs = ['#fbe9ee', '#eef2fb', '#f1f6ea', '#fbf1e4', '#efe9fb']; state.vision.push({ id: uid(), type: 'text', text: t, area: val(m, '#va'), bg: bgs[state.vision.length % bgs.length] }); save(); closeModal(); render(); };
});

/* ================= Notes ================= */
/* tags are yours to rename, recolour, give an icon, add or remove; notes keep the tag's id */
const TAG_ICONS = ['💡', '💪', '💼', '💬', '🌱', '📚', '🎓', '🧠', '❤️', '🏠', '💰', '✈️', '🍳', '🎨', '🎵', '🎬', '🛒', '🧘', '🏃', '🩺', '👨‍👩‍👧', '🤝', '📝', '📌', '⭐', '✨', '🔥', '🌙', '☀️', '🌸', '🐾', '🎁', '🧩', '🛠️', '📷', '🙏'];
const TAG_COLORS = ['#e07a8f', '#6f93c4', '#f0a06b', '#7fb07a', '#9b7fd0', '#d9a43c', '#4f9a94', '#c4577a', '#8a8f9c'];
function defaultNoteTags() {
  return [['health', 'Health & Body', '💪', '#e07a8f'], ['work', 'Work & Study', '💼', '#6f93c4'], ['social', 'Social & Relationships', '💬', '#f0a06b'], ['growth', 'Growth', '🌱', '#7fb07a'], ['ideas', 'Ideas', '💡', '#9b7fd0']]
    .map(([id, name, icon, color]) => ({ id, name, icon, color }));
}
function noteTags() {
  if (!Array.isArray(state.noteTags) || !state.noteTags.length) {
    state.noteTags = defaultNoteTags();
    // notes used to keep the tag's name; move them to ids
    const byName = Object.fromEntries(state.noteTags.map(t => [t.name, t.id]));
    for (const n of state.notes) if (n.tag && !state.noteTags.some(t => t.id === n.tag)) { if (!byName[n.tag]) { const id = uid(); state.noteTags.push({ id, name: n.tag, icon: '🏷️', color: '#8a8f9c' }); byName[n.tag] = id; } n.tag = byName[n.tag]; }
  }
  return state.noteTags;
}
const tagOf = id => noteTags().find(t => t.id === id) || { id: '', name: 'No tag', icon: '·', color: '#c9c2c5' };
const tagChip = (t, extra = '') => `<span class="tag-ic">${t.icon}</span>${esc(t.name)}`;
let noteFilter = 'All', noteSearch = '';
PAGES.notes = () => {
  const q = noteSearch.toLowerCase(); const tags = noteTags();
  if (noteFilter !== 'All' && noteFilter !== 'Pinned' && !tags.some(t => t.id === noteFilter)) noteFilter = 'All';
  const list = state.notes.filter(n => (noteFilter === 'All' || (noteFilter === 'Pinned' ? n.pinned : n.tag === noteFilter)) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || b.updated - a.updated);
  const count = id => state.notes.filter(n => n.tag === id).length;
  return head('Notes', 'Things worth keeping', `${state.notes.length} ${state.notes.length === 1 ? 'note' : 'notes'}. Markdown works, and you can pin one to your dashboard.`, '<button class="btn" data-act="noteTags">🏷️ Edit tags</button><button class="btn primary" data-act="newNote">+ Note</button>')
    + `<div class="row wrap" style="margin-bottom:18px"><div style="position:relative;width:240px"><input class="input" id="noteSearch" placeholder="Search notes" value="${esc(noteSearch)}" style="padding-left:34px"><span style="position:absolute;left:11px;top:10px;width:15px;color:var(--ink3)">${icon('search')}</span></div>
    <button class="chip ${noteFilter === 'All' ? 'on' : ''}" data-act="noteFilter" data-t="All">All</button><button class="chip ${noteFilter === 'Pinned' ? 'on' : ''}" data-act="noteFilter" data-t="Pinned">📌 Pinned</button>
    ${tags.map(t => `<button class="chip tag-chip ${noteFilter === t.id ? 'on' : ''}" data-act="noteFilter" data-t="${t.id}" style="--tc:${t.color}">${tagChip(t)}<span class="faint">${count(t.id) || ''}</span></button>`).join('')}
    <button class="chip add-chip" data-act="noteTagNew" title="New tag">+ Tag</button></div>
    <div class="notes-grid">${list.map(n => { const t = tagOf(n.tag); return `<div class="card note" data-act="editNote" data-id="${n.id}" style="--tc:${t.color}"><div class="meta"><span class="tag-pill">${t.icon} ${esc(t.name)}</span> · ${ago(n.updated)}${state.dashNote === n.id ? ' · on Today' : ''}</div>
      <button class="pin ${n.pinned ? 'on' : ''}" data-act="pinNote" data-id="${n.id}" title="Pin">${icon('pin', 'style="width:16px;height:16px"')}</button><h3>${esc(n.title || 'Untitled')}</h3><div class="md">${md(n.body)}</div></div>`; }).join('') || '<div class="empty">No notes here yet.</div>'}</div>`;
};
PAGES.notes_mount = () => { const s = $('#noteSearch'); if (s) s.oninput = () => { noteSearch = s.value; const pos = s.selectionStart; render(); const n = $('#noteSearch'); n.focus(); n.setSelectionRange(pos, pos); }; };
ACT.noteFilter = el => { noteFilter = el.dataset.t; render(); };
ACT.pinNote = el => { const n = state.notes.find(x => x.id === el.dataset.id); n.pinned = !n.pinned; save(); render(); };
ACT.newNote = () => noteModal(null);
ACT.editNote = el => noteModal(state.notes.find(x => x.id === el.dataset.id));
function noteModal(n, keep) {
  const tags = noteTags(); const isNew = !n;
  n = n || { id: uid(), title: '', body: '', tag: tags.some(t => t.id === noteFilter) ? noteFilter : (tags.find(t => t.id === 'ideas') || tags[0] || {}).id || '', pinned: false, updated: Date.now() };
  const draft = keep || { title: n.title, body: n.body, tag: n.tag, dash: state.dashNote === n.id };
  modal(`<div class="stack"><input class="input serif" id="nt" placeholder="Title" value="${esc(draft.title)}" style="font-size:24px;border:0;background:transparent;padding:0">
    <div class="row wrap">${tags.map(t => `<button class="chip tag-chip ${t.id === draft.tag ? 'on' : ''}" data-tag="${t.id}" style="--tc:${t.color}">${tagChip(t)}</button>`).join('')}<button class="chip add-chip" id="newTag" title="New tag">+ Tag</button></div>
    <textarea class="textarea" id="nb" style="min-height:240px" placeholder="- bullet\n1. numbered\n**bold**  ->  arrows">${esc(draft.body)}</textarea>
    <label class="row small"><input type="checkbox" id="nd" ${draft.dash ? 'checked' : ''}> Show this note on Today</label></div>
    <div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    let tag = draft.tag; $$('[data-tag]', m).forEach(b => b.onclick = () => { tag = b.dataset.tag; $$('[data-tag]', m).forEach(x => x.classList.toggle('on', x === b)); });
    const snap = () => ({ title: val(m, '#nt'), body: $('#nb', m).value, tag, dash: $('#nd', m).checked });
    $('#newTag', m).onclick = () => { const d = snap(); tagModal(null, t => { d.tag = t.id; noteModal(isNew ? null : n, d); }, () => noteModal(isNew ? null : n, d)); };
    $('#ok', m).onclick = () => { const t = val(m, '#nt'), b = $('#nb', m).value; if (!t && !b.trim()) return closeModal(); Object.assign(n, { title: t, body: b, tag, updated: Date.now() }); if (isNew && !state.notes.includes(n)) state.notes.unshift(n); if ($('#nd', m).checked) state.dashNote = n.id; else if (state.dashNote === n.id) state.dashNote = null; save(); closeModal(); render(); };
    if ($('#del', m)) $('#del', m).onclick = () => confirmBox('Delete this note?', () => { state.notes = state.notes.filter(x => x !== n); if (state.dashNote === n.id) state.dashNote = null; save(); render(); });
  });
}
/* one tag: name, icon and colour */
function tagModal(t, onSave, onCancel) {
  const isNew = !t; const d = t ? { ...t } : { id: uid(), name: '', icon: '📌', color: TAG_COLORS[noteTags().length % TAG_COLORS.length] };
  modal(`<h2>${isNew ? 'New tag' : 'Edit tag'}</h2><div class="stack">
    <div class="row"><span class="tag-preview" id="tp" style="--tc:${d.color}">${d.icon}</span><input class="input" id="tn" placeholder="Tag name, e.g. Recipes" value="${esc(d.name)}" maxlength="32"></div>
    <div class="field">Icon<div class="icon-grid" id="ti">${TAG_ICONS.map(i => `<button type="button" class="${i === d.icon ? 'sel' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
      <div class="row small" style="margin-top:6px"><span class="faint">Or type any emoji:</span><input class="input" id="tiOwn" maxlength="4" style="width:70px;text-align:center" placeholder="🙂"></div></div>
    <div class="field">Colour<div class="row wrap" id="tc">${TAG_COLORS.map(c => `<button type="button" class="swatch ${c === d.color ? 'sel' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div></div>
    <div class="foot">${isNew ? '' : '<button class="btn danger" id="rm" style="margin-right:auto">Delete tag</button>'}<button class="btn" id="cancel">Cancel</button><button class="btn primary" id="ok">${isNew ? 'Add tag' : 'Save'}</button></div>`, m => {
    const prev = () => { const p = $('#tp', m); p.textContent = d.icon; p.style.setProperty('--tc', d.color); };
    $$('#ti button', m).forEach(b => b.onclick = () => { d.icon = b.dataset.i; $$('#ti button', m).forEach(x => x.classList.toggle('sel', x === b)); prev(); });
    $('#tiOwn', m).oninput = e => { const v = e.target.value.trim(); if (v) { d.icon = v; $$('#ti button', m).forEach(x => x.classList.remove('sel')); prev(); } };
    $$('#tc button', m).forEach(b => b.onclick = () => { d.color = b.dataset.c; $$('#tc button', m).forEach(x => x.classList.toggle('sel', x === b)); prev(); });
    $('#cancel', m).onclick = () => { closeModal(); if (onCancel) onCancel(); };
    $('#ok', m).onclick = () => {
      d.name = val(m, '#tn'); if (!d.name) return $('#tn', m).focus();
      if (noteTags().some(x => x.id !== d.id && x.name.toLowerCase() === d.name.toLowerCase())) return toast('You already have that tag', '', '🏷️');
      if (isNew) state.noteTags.push(d); else Object.assign(t, d);
      save(); closeModal(); if (onSave) onSave(isNew ? d : t); else render();
    };
    if ($('#rm', m)) $('#rm', m).onclick = () => {
      const n = state.notes.filter(x => x.tag === t.id).length;
      confirmBox(`Delete the tag "${t.name}"?${n ? ` Its ${n} ${n === 1 ? 'note keeps' : 'notes keep'} their text and become untagged.` : ''}`, () => {
        state.noteTags = state.noteTags.filter(x => x !== t); state.notes.forEach(x => { if (x.tag === t.id) x.tag = ''; }); if (noteFilter === t.id) noteFilter = 'All'; save(); render(); if (onSave) ACT.noteTags();
      });
    };
  });
}
ACT.noteTagNew = () => tagModal(null);
/* all tags at once: reorder, edit, add */
ACT.noteTags = () => {
  const tags = noteTags();
  modal(`<h2>Note tags</h2><div class="small muted" style="margin:-6px 0 10px">Rename a tag, change its icon or colour, or add your own.</div>
    <div class="tag-list">${tags.map((t, i) => `<div class="exp" style="--tc:${t.color}"><span class="tag-preview sm">${t.icon}</span><div style="flex:1">${esc(t.name)}<div class="small faint">${state.notes.filter(n => n.tag === t.id).length} notes</div></div>
      <button class="icon-btn" data-mv="${i}" data-d="-1" title="Move up">${icon('chevU')}</button><button class="icon-btn" data-mv="${i}" data-d="1" title="Move down">${icon('chevD')}</button><button class="icon-btn" data-ed="${t.id}" title="Edit">${icon('edit')}</button></div>`).join('')}</div>
    <div class="foot"><button class="btn" id="add" style="margin-right:auto">+ New tag</button><button class="btn primary" data-act="close">Done</button></div>`, m => {
    $$('[data-ed]', m).forEach(b => b.onclick = () => tagModal(state.noteTags.find(t => t.id === b.dataset.ed), () => { render(); ACT.noteTags(); }, () => ACT.noteTags()));
    $$('[data-mv]', m).forEach(b => b.onclick = () => { const i = Number(b.dataset.mv), j = i + Number(b.dataset.d), a = state.noteTags; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); render(); ACT.noteTags(); });
    $('#add', m).onclick = () => tagModal(null, () => { render(); ACT.noteTags(); }, () => ACT.noteTags());
  });
};
/* ================= Sunday reset ================= */
PAGES.reset = () => {
  const mon = mondayOf(new Date()); const wk = dk(mon); const r = state.resets[wk] || (state.resets[wk] = { checks: {}, wins: '', drained: '', next: ['', '', ''] });
  const lastMon = addDays(mon, -7); const days = Array.from({ length: 7 }, (_, i) => dk(addDays(lastMon, i)));
  const thisDays = Array.from({ length: 7 }, (_, i) => dk(addDays(mon, i))).filter(k => k <= todayKey());
  const stat = ks => {
    const hp = ks.reduce((a, k) => a + dayScore(k), 0) / ks.length; const sl = ks.map(k => (state.log[k] || {}).sleep).filter(Boolean); const wt = ks.map(k => (state.log[k] || {}).water || 0);
    const mo = ks.map(k => (state.mood[k] || {}).mood).filter(v => v != null); const sp = state.expenses.filter(e => ks.includes(e.date)).reduce((a, e) => a + Number(e.amount), 0);
    return { hp, sl: sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null, wt: wt.reduce((a, b) => a + b, 0) / ks.length, mo: mo.length ? Math.round(mo.reduce((a, b) => a + b, 0) / mo.length) : null, sp, tasks: state.tasks.filter(t => t.done && ks.includes(t.date)).length };
  };
  const s = stat(thisDays.length >= 3 ? thisDays : days);
  const doneN = state.resetItems.filter((_, i) => r.checks[i]).length;
  const tile = (n, l) => `<div style="flex:1;min-width:110px"><div class="serif" style="font-size:30px">${n}</div><div class="small faint">${l}</div></div>`;
  return head('Sunday reset', 'Close the week, open the next', `Week of ${mon.getDate()} ${MON[mon.getMonth()]}. ${doneN} of ${state.resetItems.length} done.`)
    + `<div class="today-grid">
    <section class="card span-12"><div class="small faint" style="margin-bottom:10px">${thisDays.length >= 3 ? 'This week so far' : 'Last week'}</div><div class="row wrap" style="gap:18px">
      ${tile(Math.round(s.hp * 100) + '%', 'habits done')}${tile(s.sl ? (Math.round(s.sl * 10) / 10) + 'h' : '–', 'average sleep')}${tile(Math.round(s.wt * 10) / 10, 'glasses a day')}${tile(s.mo != null ? MOODS[s.mo] : '–', 'usual mood')}${tile(money(s.sp, 0), 'spent')}${tile(s.tasks, 'must-dos done')}</div></section>
    <section class="card span-6"><div class="card-head"><h2>Reset checklist</h2><div class="right"><button class="btn ghost small" data-act="editResetItems">Edit list</button></div></div>
      <div class="bar" style="margin-bottom:12px"><i style="width:${doneN / Math.max(1, state.resetItems.length) * 100}%"></i></div>
      ${state.resetItems.map((it, i) => `<div class="goal"><div class="step ${r.checks[i] ? 'done' : ''}" style="padding:7px 0"><button class="check ${r.checks[i] ? 'on' : ''}" data-act="resetCheck" data-i="${i}"></button><span>${esc(it)}</span></div></div>`).join('')}</section>
    <section class="card span-6" style="display:flex;flex-direction:column;gap:14px"><h2>Reflect</h2>
      <label class="field">What went well this week?<textarea class="textarea" data-bind="reset" data-k="wins">${esc(r.wins)}</textarea></label>
      <label class="field">What drained you?<textarea class="textarea" data-bind="reset" data-k="drained">${esc(r.drained)}</textarea></label>
      <div class="field">Three priorities for next week${[0, 1, 2].map(i => `<input class="line-input" data-bind="resetNext" data-i="${i}" value="${esc(r.next[i] || '')}" placeholder="${i + 1}.">`).join('')}</div>
      <button class="btn" data-act="prioritiesToGoals" style="align-self:flex-start">Add priorities as must-dos for Monday</button></section>
  </div>`;
};
const curReset = () => state.resets[dk(mondayOf(new Date()))];
ACT.resetCheck = el => { const r = curReset(); r.checks[el.dataset.i] = !r.checks[el.dataset.i]; save(); checkTrophies(); render(); };
BINDS.reset = el => { curReset()[el.dataset.k] = el.value; save(); };
BINDS.resetNext = el => { curReset().next[Number(el.dataset.i)] = el.value; save(); };
ACT.prioritiesToGoals = () => { const r = curReset(); const nm = dk(addDays(mondayOf(new Date()), 7)); const items = r.next.filter(Boolean); items.forEach(t => state.tasks.push({ id: uid(), text: t, date: nm, time: '', done: false })); save(); toast(items.length ? 'Added to Monday' : 'Write a priority first', items.join(' · '), '📌'); };
ACT.editResetItems = () => modal(`<h2>Reset checklist</h2><textarea class="textarea" id="ri" style="min-height:220px">${esc(state.resetItems.join('\n'))}</textarea><div class="small faint" style="margin-top:6px">One item per line.</div><div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`,
  m => { $('#ok', m).onclick = () => { state.resetItems = $('#ri', m).value.split('\n').map(s => s.trim()).filter(Boolean); save(); closeModal(); render(); }; });

/* ================= Life areas ================= */
PAGES.areas = () => head('Life areas', 'Your life, in balance', 'Score each area from 1 to 10. Goals and habits are grouped under the area they belong to.')
  + `<div class="today-grid"><section class="card span-5">${wheelSvg(state.areaScores)}<div class="small faint" style="text-align:center">Average ${(Object.values(state.areaScores).reduce((a, b) => a + b, 0) / AREAS.length).toFixed(1)} / 10</div></section>
  <section class="card span-7"><h2 style="margin-bottom:8px">How is each area going?</h2>${AREAS.map(a => `<div class="area-row"><div class="row"><i class="dot" style="background:${a.color}"></i>${a.id}</div><input type="range" min="1" max="10" value="${state.areaScores[a.id]}" data-bind="areaScore" data-a="${a.id}" style="--p:${(state.areaScores[a.id] - 1) / 9 * 100}%;background:linear-gradient(90deg, ${a.color} var(--p), rgba(120,70,80,.1) var(--p))"><b class="serif" style="font-size:20px;font-weight:400" id="as-${a.id}">${state.areaScores[a.id]}</b></div>`).join('')}</section>
  ${AREAS.map(a => { const gs = state.goals.filter(g => g.area === a.id), hs = state.habits.filter(h => h.area === a.id); return `<section class="card span-6" id="area-${a.id}"><div class="card-head"><div><h2><i class="dot" style="background:${a.color};width:12px;height:12px"></i> ${a.id}</h2><div class="card-sub">${hs.length} habits · ${gs.length} goals</div></div></div>
    ${hs.length ? `<div class="row wrap" style="gap:6px;margin-bottom:10px">${hs.map(h => `<span class="chip">${hdone(h, todayKey()) ? '✓' : '○'} ${esc(h.name)} <span class="faint">🔥${streak(h)}</span></span>`).join('')}</div>` : ''}
    ${gs.map(g => `<div style="margin:8px 0"><div class="row small"><span>${esc(g.title)}</span><span class="faint" style="margin-left:auto">${Math.round(goalPct(g) * 100)}%</span></div><div class="bar" style="margin-top:4px"><i style="width:${goalPct(g) * 100}%;background:${a.color}"></i></div></div>`).join('') || (hs.length ? '' : '<div class="empty">Nothing here yet.</div>')}</section>`; }).join('')}</div>`;
BINDS.areaScore = el => { state.areaScores[el.dataset.a] = Number(el.value); el.style.setProperty('--p', (el.value - 1) / 9 * 100 + '%'); $('#as-' + el.dataset.a).textContent = el.value; save(); const w = $('[data-page=areas] section svg'); if (w) w.outerHTML = wheelSvg(state.areaScores); };

/* ================= Settings ================= */
PAGES.settings = () => head('Settings', 'Make it yours', syncOn() ? 'Saved on this device and synced to your account.' : 'Everything is saved on this device.')
  + `<div class="today-grid">${syncCard()}<section class="card span-6" style="display:flex;flex-direction:column;gap:12px"><h2>You</h2>
    <label class="field">Your name<input class="input" data-bind="set" data-k="name" value="${esc(state.name)}"></label>
    <div class="row"><label class="field" style="flex:1">Currency symbol<input class="input" data-bind="set" data-k="currency" value="${esc(state.settings.currency)}"></label>
    <label class="field" style="flex:1">Books to read this year<input class="input" type="number" min="1" data-bind="set" data-k="bookGoal" value="${state.settings.bookGoal}"></label></div>
    <label class="field">Google Books API key (optional, for more book covers)<input class="input" data-bind="booksKey" placeholder="Paste a key from Google Cloud, or leave empty" value="${esc(state.settings.booksKey || '')}" autocomplete="off"></label>
    <div class="row"><label class="field" style="flex:1">Glasses of water a day<input class="input" type="number" min="1" max="20" data-bind="set" data-k="waterGoal" value="${state.settings.waterGoal}"></label>
    <label class="field" style="flex:1">Hours of sleep goal<input class="input" type="number" min="4" max="12" step=".5" data-bind="set" data-k="sleepGoal" value="${state.settings.sleepGoal}"></label></div>
    <div class="row"><label class="field" style="flex:1">Birthday (for the Life bar)<input class="input" type="date" data-bind="set" data-k="birthday" value="${esc(state.settings.birthday || lifeBirth())}"></label>
    <label class="field" style="flex:1">Final age for the Life bar<input class="input" type="number" min="30" max="120" data-bind="set" data-k="lifeYears" value="${state.settings.lifeYears || 80}"></label></div></section>
  <section class="card span-6"><div class="card-head"><h2>Habits</h2><div class="right"><button class="btn small" data-act="newHabit">+ Habit</button></div></div>
    ${state.habits.map((h, i) => `<div class="exp"><span style="width:22px;height:22px;border-radius:7px;background:${HABIT_COLORS[h.color]?.[1]};display:grid;place-items:center">${icon(h.icon, 'style="width:13px;height:13px"')}</span><div>${esc(h.name)}<div class="small faint">${h.area} · goal ${h.target} ${esc(h.unit || '')}</div></div><span class="amt row" style="gap:4px"><button class="icon-btn" data-act="moveHabit" data-i="${i}" data-d="-1" title="Move up">${icon('chevU')}</button><button class="icon-btn" data-act="moveHabit" data-i="${i}" data-d="1" title="Move down">${icon('chevD')}</button><button class="icon-btn" data-act="editHabit" data-id="${h.id}">${icon('edit')}</button></span></div>`).join('')}</section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:12px"><h2>Forest</h2>
    <label class="field">Plant a tree when I finish at least this % of my daily habits<div class="row"><input type="range" min="50" max="100" step="5" value="${state.settings.forestGoal}" data-bind="forestGoal" style="--p:${(state.settings.forestGoal - 50) * 2}%"><b class="serif" style="font-size:22px;font-weight:400;width:56px" id="fgv">${state.settings.forestGoal}%</b></div></label>
    <label class="row small"><input type="checkbox" data-bind="seasons" ${state.settings.seasons !== false ? 'checked' : ''}> Seasons: snow falls on the meadow in winter</label>
    ${typeof wxPreviewField === 'function' ? wxPreviewField() : ''}
    <label class="row small"><input type="checkbox" data-bind="habitSound" ${state.settings.habitSound !== false ? 'checked' : ''}> A soft chime when you finish a habit</label>
    <label class="row small"><input type="checkbox" data-bind="viz" ${state.settings.viz !== false ? 'checked' : ''}> Music visualizer on the Spotify card</label>
    ${window.bloomAPI && window.bloomAPI.audioLoopback ? `<label class="row small"><input type="checkbox" data-bind="vizLive" ${state.settings.vizLive !== false ? 'checked' : ''}> Let the visualizer follow the sound this laptop plays (levels only, nothing is recorded)</label>` : ''}
    <div class="small faint">Streak rewards: 2 days a bird, 3 two birds, 4 a rabbit, 5 a deer, 6 three birds, 7 a fox and a flower bush, 8 a cow, 9 a zebra, 10 a giraffe, 11 two birds, 12 an elephant, 13 a tiger, 14 a lion and a golden tree, then it keeps going. Every 30 days: a rainbow tree.</div></section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:12px"><h2>Weather</h2>
    <form class="row" data-form="city"><input class="input" name="c" placeholder="Your city" value="${esc(state.wx.city || '')}"><button class="btn">Save</button></form>
    <div class="row small">${state.wx.place ? `Showing ${esc(state.wx.place)}` : 'Not set'} <select class="input" style="width:auto;margin-left:auto" data-bind="units"><option value="celsius" ${state.wx.units !== 'fahrenheit' ? 'selected' : ''}>°C</option><option value="fahrenheit" ${state.wx.units === 'fahrenheit' ? 'selected' : ''}>°F</option></select></div></section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:12px"><h2>Appearance</h2>
    <div class="field">Theme ${themeSwitch()}<span class="small faint">Auto turns dark at sunset and light at sunrise${here().known ? '' : ' (set your city under Weather for exact times)'}.</span></div>
    <div class="field">Fonts<div class="font-pick">${FONTS.map(([k, n, d]) => `<button class="fp ${ (state.settings.font || 'soft') === k ? 'on' : ''}" data-act="font" data-v="${k}" data-font-preview="${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div></div></section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:10px"><h2>Google Calendar</h2>
    <div class="small muted">${(state.gcal.cals || []).length ? `${state.gcal.cals.length} connected: ${state.gcal.cals.map(c => esc(c.name)).join(', ')}` : 'Show your Google events in Calendar and on Today, read only.'}</div>
    <div class="row"><button class="btn primary" data-act="gcal">Manage Google Calendars</button></div></section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:10px"><h2>Backup</h2><p class="small muted" style="margin:0">Save a copy of everything to a file, or bring it back on another computer.</p>
    <div class="row wrap"><button class="btn" data-act="export">${icon('download', 'style="width:14px;height:14px"')} Export backup</button><label class="btn" style="cursor:pointer">${icon('upload', 'style="width:14px;height:14px"')} Import backup<input type="file" accept=".json,application/json" hidden id="importFile"></label></div></section>
  <section class="card span-6" style="display:flex;flex-direction:column;gap:10px"><h2>Start over</h2><p class="small muted" style="margin:0">Try the app with example data, or wipe everything.</p>
    <div class="row wrap"><button class="btn" data-act="sample">Load sample data</button><button class="btn danger" data-act="wipe">Erase everything</button></div></section>
  <section class="card span-12"><h2 style="margin-bottom:10px">Trophies</h2><div class="row wrap" style="gap:10px">${TROPHIES.map(([id, n, d]) => `<div class="chip" style="${state.trophies[id] ? '' : 'opacity:.45'}" title="${esc(d)}">🏆 ${n}</div>`).join('')}</div></section></div>`;
PAGES.settings_mount = () => {
  const f = $('#importFile'); if (f) f.onchange = async () => {
    try { const data = JSON.parse(await f.files[0].text()); if (!data || !data.habits) throw new Error('not a Bloom backup'); confirmBox('Replace everything here with this backup?', () => { state = data; load2(); saveNow(); render(); toast('Backup restored', '', '✓'); }); }
    catch (e) { toast('Could not import', String(e.message || e), '⚠️'); }
  };
};
function load2() { const base = blankState(); for (const k of Object.keys(base)) if (state[k] === undefined) state[k] = base[k]; state.settings = { ...base.settings, ...state.settings }; for (const k of ['forest', 'wx', 'gcal', 'spotify']) state[k] = { ...base[k], ...state[k] }; migrate(); applyTheme(); }
BINDS.set = el => {
  const k = el.dataset.k; if (k === 'name') state.name = el.value.trim(); else if (k === 'currency') state.settings.currency = el.value; else if (k === 'birthday') state.settings.birthday = el.value; else if (k === 'lifeYears') { const v = Number(el.value); if (v < 30 || v > 120) return; state.settings.lifeYears = Math.round(v); } else { const v = Number(el.value); if (!v) return; state.settings[k] = v;
    if (k === 'waterGoal') { const h = state.habits.find(x => x.kind === 'water'); if (h) h.target = v; } if (k === 'sleepGoal') { const h = state.habits.find(x => x.kind === 'sleep'); if (h) h.target = v; } }
  save();
};
BINDS.forestGoal = el => { state.settings.forestGoal = Number(el.value); el.style.setProperty('--p', (el.value - 50) * 2 + '%'); $('#fgv').textContent = el.value + '%'; save(); };
BINDS.seasons = el => { state.settings.seasons = el.checked; save(); };
BINDS.units = el => { state.wx.units = el.value; save(); loadWeather(true); };
ACT.moveHabit = el => { const i = Number(el.dataset.i), j = i + Number(el.dataset.d); if (j < 0 || j >= state.habits.length) return; const a = state.habits;[a[i], a[j]] = [a[j], a[i]]; save(); render(); };
ACT.export = () => { saveNow(); const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bloom-backup-${todayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
ACT.sample = () => confirmBox('Replace your data with sample data? Export a backup first if you want to keep it.', () => { loadSample(state.name); render(); });
ACT.wipe = () => confirmBox('Erase every habit, note, book and entry? This cannot be undone.', () => { const n = state.name; state = blankState(); state.name = n; state.onboarded = true; saveNow(); render(); });

/* ================= Welcome ================= */
function welcome() {
  modal(`<div style="text-align:center"><div style="font-size:40px">🌷</div><h2 style="font-size:34px">Welcome to Bloom</h2><p class="muted">A calm planner where your day grows into a meadow. Each habit you finish makes a flower bloom.</p></div>
    <div class="stack"><label class="field">What should we call you?<input class="input" id="wn" placeholder="Your name" value="${esc(state.name)}"></label></div>
    <div class="foot" style="justify-content:center"><button class="btn" id="sample">Try it with sample data</button><button class="btn primary" id="fresh">Start fresh</button></div>
    <p class="small" style="text-align:center;margin:10px 0 0"><a href="#" id="hasAcct">Already use Bloom on another device? Sign in to sync</a></p>`, m => {
    $('#hasAcct', m).onclick = e => { e.preventDefault(); state.onboarded = true; saveNow(); closeModal(); go('settings'); setTimeout(() => $('#syncCard input[name=email]')?.focus(), 60); };
    const finish = sample => { state.name = val(m, '#wn'); state.onboarded = true; if (sample) loadSample(state.name); saveNow(); closeModal(); render(); };
    $('#fresh', m).onclick = () => finish(false); $('#sample', m).onclick = () => finish(true);
  });
}
