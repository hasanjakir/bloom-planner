'use strict';
/* Bloom Planner 1.10: charts under the habit tracker grid.
   1) daily completion % with a 7-day average and the forest goal line
   2) each habit's month as a bar, with last month's mark for comparison
   3) which weekdays slip (last 8 weeks)
   4) check-in pace per habit: your running count against "every day"
   The grid above stays the full table of numbers; hovering any mark shows its values. */

const _trackerPage = PAGES.tracker;
PAGES.tracker = () => _trackerPage() + trackerCharts();

const pctTxt = v => Math.round(v * 100) + '%';
const habitSolid = h => shade((HABIT_COLORS[h.color] || HABIT_COLORS.blue)[1], -18);
const shortDate = k => { const d = parseDk(k); return `${MON[d.getMonth()]} ${d.getDate()}`; };
// a bar with rounded top corners, anchored flat on the baseline
const colPath = (x, y, w, h, r = 4) => { if (h <= 0) return ''; r = Math.min(r, w / 2, h); return `M${f1(x)} ${f1(y + h)} V${f1(y + r)} Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)} H${f1(x + w - r)} Q${f1(x + w)} ${f1(y)} ${f1(x + w)} ${f1(y + r)} V${f1(y + h)}z`; };

function trackerCharts() {
  if (!state.habits.length) return '';
  const now = new Date(), m0 = trackMonth || new Date(now.getFullYear(), now.getMonth(), 1), tk = todayKey();
  const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
  const keys = Array.from({ length: dim }, (_, i) => dk(new Date(m0.getFullYear(), m0.getMonth(), i + 1)));
  const past = keys.filter(k => k <= tk);
  if (!past.length) return `<section class="card trk-charts-empty">Charts appear once this month has started.</section>`;
  return `<div class="trk-charts">
    ${trkDailyChart(keys, past, tk)}
    <div class="trk-row">${trkHabitBars(m0, past)}${trkWeekdayChart(past[past.length - 1])}</div>
    ${trkPace(keys, past)}
  </div>`;
}

/* 1) daily completion */
function trkDailyChart(keys, past, tk) {
  const W = 1000, H = 230, L = 40, R = 14, T = 16, B = 28, n = keys.length, slot = (W - L - R) / n, bw = Math.max(4, slot - 4);
  const Y = v => T + (1 - v) * (H - T - B), goal = forestGoal();
  const score = keys.map(k => k <= tk ? dayScore(k) : null);
  // 7-day average, using the end of last month for the first days
  const avg7 = keys.map((k, i) => { if (k > tk) return null; let s = 0; for (let j = 0; j < 7; j++) s += dayScore(dk(addDays(parseDk(k), -j))); return s / 7; });
  let grid = '';
  [0, .5, 1].forEach(v => { grid += `<line x1="${L}" x2="${W - R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" class="ch-grid"/><text x="${L - 8}" y="${f1(Y(v) + 3.5)}" class="ch-ax" text-anchor="end">${pctTxt(v)}</text>`; });
  let bars = '', hits = '', xl = '';
  keys.forEach((k, i) => {
    const x = L + i * slot + (slot - bw) / 2, v = score[i], d = parseDk(k);
    if (v != null) bars += `<path d="${colPath(x, Y(v), bw, Y(0) - Y(v))}" class="ch-col${k === tk ? ' today' : ''}"/>`;
    if (v != null) { const done = state.habits.filter(h => hdone(h, k)).length; hits += `<rect x="${f1(L + i * slot)}" y="${T}" width="${f1(slot)}" height="${H - T - B}" class="ch-hit" data-tip="${shortDate(k)} · ${pctTxt(v)} (${done} of ${state.habits.length}) · 7-day avg ${pctTxt(avg7[i])}"/>`; }
    if (i === 0 || (i + 1) % 5 === 0 || k === tk) xl += `<text x="${f1(L + i * slot + slot / 2)}" y="${H - 9}" class="ch-ax${k === tk ? ' today' : ''}" text-anchor="middle">${i + 1}</text>`;
    else if (d.getDay() === 1) xl += `<line x1="${f1(L + i * slot)}" x2="${f1(L + i * slot)}" y1="${H - B + 3}" y2="${H - B + 7}" class="ch-grid"/>`;
  });
  const pts = avg7.map((v, i) => v == null ? null : [L + i * slot + slot / 2, Y(v)]).filter(Boolean);
  const line = pts.length > 1 ? `<path d="M${pts.map(p => p.map(f1).join(' ')).join(' L')}" class="ch-line"/>` : '';
  const goalLine = `<line x1="${L}" x2="${W - R}" y1="${f1(Y(goal))}" y2="${f1(Y(goal))}" class="ch-goal"/><text x="${W - R}" y="${f1(Y(goal) - 5)}" class="ch-ax" text-anchor="end">${pctTxt(goal)} grows a tree</text>`;
  const hit = past.filter(k => dayScore(k) >= goal).length;
  return `<section class="card ch-card"><div class="card-head"><div><h2>Daily completion</h2><div class="card-sub">${hit} of ${past.length} days reached ${pctTxt(goal)}</div></div>
    <div class="ch-legend"><span><i class="sw col"></i>Each day</span><span><i class="sw line"></i>7-day average</span></div></div>
    <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="Daily completion percentage for each day of the month">${grid}${goalLine}${bars}${line}${xl}${hits}</svg></section>`;
}

/* 2) each habit: this month vs last month */
function trkHabitBars(m0, past) {
  const lm0 = new Date(m0.getFullYear(), m0.getMonth() - 1, 1), ldim = new Date(m0.getFullYear(), m0.getMonth(), 0).getDate();
  const lkeys = Array.from({ length: ldim }, (_, i) => dk(new Date(lm0.getFullYear(), lm0.getMonth(), i + 1)));
  const rows = state.habits.map(h => {
    const pct = past.filter(k => hdone(h, k)).length / past.length;
    const lastLogged = lkeys.some(k => state.log[k]); const last = lastLogged ? lkeys.filter(k => hdone(h, k)).length / ldim : null;
    return { h, pct, last };
  }).sort((a, b) => b.pct - a.pct);
  const lname = MON[lm0.getMonth()];
  return `<section class="card ch-card"><div class="card-head"><div><h2>Each habit this month</h2><div class="card-sub">Share of days done so far</div></div>
    <div class="ch-legend"><span><i class="sw bar"></i>This month</span><span><i class="sw tick"></i>${lname}</span></div></div>
    <div class="hb-rows">${rows.map(r => { const dl = r.last == null ? '' : Math.round((r.pct - r.last) * 100);
      return `<div class="hb-row" data-tip="${esc(r.h.name)} · ${pctTxt(r.pct)} this month${r.last == null ? '' : ` · ${pctTxt(r.last)} in ${lname}`}"><span class="hb-name">${esc(r.h.name)}</span>
        <span class="hb-track"><i class="hb-bar" style="width:${(r.pct * 100).toFixed(1)}%;background:${habitSolid(r.h)}"></i>${r.last == null ? '' : `<i class="hb-tick" style="left:${(r.last * 100).toFixed(1)}%"></i>`}</span>
        <span class="hb-val">${pctTxt(r.pct)}</span><span class="hb-dl ${dl > 0 ? 'up' : dl < 0 ? 'down' : ''}">${dl === '' ? '' : dl > 0 ? '▲ ' + dl : dl < 0 ? '▼ ' + -dl : '='}</span></div>`; }).join('')}</div></section>`;
}

/* 3) weekday pattern over the last 8 weeks */
function trkWeekdayChart(endKey) {
  const end = parseDk(endKey), sums = Array(7).fill(0), cnt = Array(7).fill(0);
  for (let i = 0; i < 56; i++) { const d = addDays(end, -i), k = dk(d); if (!state.log[k] && i > 0) continue; const wd = (d.getDay() + 6) % 7; sums[wd] += dayScore(k); cnt[wd]++; }
  const vals = sums.map((s, i) => cnt[i] ? s / cnt[i] : null), names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const W = 420, H = 300, L = 34, R = 8, T = 22, B = 26, slot = (W - L - R) / 7, bw = slot - 14, Y = v => T + (1 - v) * (H - T - B);
  const known = vals.filter(v => v != null); const hi = Math.max(...known), lo = Math.min(...known);
  let g = ''; [0, .5, 1].forEach(v => { g += `<line x1="${L}" x2="${W - R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" class="ch-grid"/><text x="${L - 6}" y="${f1(Y(v) + 3.5)}" class="ch-ax" text-anchor="end">${pctTxt(v)}</text>`; });
  vals.forEach((v, i) => {
    const x = L + i * slot + 7; g += `<text x="${f1(x + bw / 2)}" y="${H - 8}" class="ch-ax" text-anchor="middle">${names[i]}</text>`;
    if (v == null) return;
    g += `<path d="${colPath(x, Y(v), bw, Y(0) - Y(v))}" class="ch-col"/>`;
    if (known.length > 1 && (v === hi || v === lo)) g += `<text x="${f1(x + bw / 2)}" y="${f1(Y(v) - 6)}" class="ch-lab" text-anchor="middle">${v === hi ? 'best ' : 'lowest '}${pctTxt(v)}</text>`;
    g += `<rect x="${f1(L + i * slot)}" y="${T}" width="${f1(slot)}" height="${H - T - B}" class="ch-hit" data-tip="${names[i]} · ${pctTxt(v)} on average over ${cnt[i]} ${cnt[i] === 1 ? 'day' : 'days'}"/>`;
  });
  return `<section class="card ch-card"><div class="card-head"><div><h2>By weekday</h2><div class="card-sub">Average completion, last 8 weeks</div></div></div>
    <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="Average completion by weekday">${g}</svg></section>`;
}

/* 4) check-in pace: one small chart per habit, same scale for all */
function trkPace(keys, past) {
  const n = keys.length, W = 160, H = 70, P = 5, X = i => P + i / (n - 1) * (W - 2 * P), Y = c => H - P - c / n * (H - 2 * P);
  const cards = state.habits.map(h => {
    let c = 0; const pts = past.map((k, i) => { if (hdone(h, k)) c++; return [X(i), Y(c)]; });
    const ideal = `<line x1="${f1(X(0))}" y1="${f1(Y(1))}" x2="${f1(X(n - 1))}" y2="${f1(Y(n))}" class="pm-ideal"/>`;
    let d = `M${f1(X(0))} ${f1(Y(0))}`; pts.forEach(([x, y], i) => { d += ` H${f1(x)} V${f1(y)}`; });
    const last = pts[pts.length - 1], diff = c - past.length;
    const col = habitSolid(h);
    const area = `<path d="${d} V${f1(Y(0))} Z" class="pm-area" style="fill:${col}"/>`;
    return `<div class="pm" data-tip="${esc(h.name)} · ${c} of ${past.length} days${diff ? ` · ${-diff} missed` : ' · every day so far'}"><div class="pm-head"><span>${esc(h.name)}</span><b>${c}/${past.length}</b></div>
      <svg viewBox="0 0 ${W} ${H}" class="pm-svg">${area}${ideal}<path d="${d}" class="pm-line" style="stroke:${col}"/><circle cx="${f1(last[0])}" cy="${f1(last[1])}" r="4" class="pm-dot" style="fill:${col}"/></svg></div>`;
  }).join('');
  return `<section class="card ch-card"><div class="card-head"><div><h2>Check-in pace</h2><div class="card-sub">Days done as the month goes on</div></div>
    <div class="ch-legend"><span><i class="sw line hab"></i>Your check-ins</span><span><i class="sw dash"></i>Every single day</span></div></div>
    <div class="pm-grid">${cards}</div></section>`;
}
