'use strict';
/* Bloom Planner 1.2: money accounts and charts, Google Calendars, Bucket list, Times, Year in review. */

/* ================= chart helpers ================= */
// Categorical slots (validated palette: fixed order, light and dark steps). Colour follows the budget's position, never its rank.
const SLOT = i => i < 8 ? `var(--s${i + 1})` : 'var(--s-other)';
/* one colour per category across every money chart: the 7 biggest over the last 6 months get a colour, the rest share grey */
let CAT_SLOT = {};
function rankCats(mm) {
  const months = Array.from({ length: 6 }, (_, i) => monthKey(new Date(mm.getFullYear(), mm.getMonth() - 5 + i, 1)));
  const top = state.budgets.map(b => ({ b, t: months.reduce((a, k) => a + spentIn(k, b.id), 0) })).filter(x => x.t > 0).sort((a, b) => b.t - a.t).slice(0, 7);
  CAT_SLOT = Object.fromEntries(top.map((x, i) => [x.b.id, i])); return top.map(x => x.b);
}
const catIndex = id => CAT_SLOT[id] ?? 8;
const ACCOUNT_ICONS = { card: '💳', bank: '🏦', cash: '💵', wallet: '📱' };
const acctOf = id => state.accounts.find(a => a.id === id) || null;
const niceMax = v => { if (v <= 0) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
const shortMoney = v => (state.settings.currency || '$') + (v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : Math.round(v));

function paceChart(mm, perDay, budget, upto) {
  const dim = perDay.length, W = 620, H = 210, L = 44, R = 92, T = 14, B = 26;
  const cum = []; perDay.reduce((a, v, i) => (cum[i] = a + v, a + v), 0);
  const ymax = niceMax(Math.max(budget, cum[Math.max(0, upto - 1)] || 0) * 1.05);
  const x = d => L + (d - 1) / Math.max(1, dim - 1) * (W - L - R), y = v => T + (1 - v / ymax) * (H - T - B);
  const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(ymax * f)}" y2="${y(ymax * f)}" class="grid"/><text x="${L - 8}" y="${y(ymax * f) + 4}" text-anchor="end" class="axis">${shortMoney(ymax * f)}</text>`).join('');
  const xt = [1, 8, 15, 22, dim].map(d => `<text x="${x(d)}" y="${H - 6}" text-anchor="middle" class="axis">${d} ${MON[mm.getMonth()]}</text>`).join('');
  const pts = cum.slice(0, upto).map((v, i) => `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = upto ? { x: x(upto), y: y(cum[upto - 1]) } : null;
  const hits = perDay.map((v, i) => `<rect x="${x(i + 1) - (W - L - R) / dim / 2}" y="${T}" width="${(W - L - R) / dim}" height="${H - T - B}" class="hit" data-tip="${i + 1} ${MON[mm.getMonth()]}: ${i < upto ? `spent ${money(v)}, ${money(cum[i])} so far` : 'not yet'}${budget ? ` · pace ${money(budget * (i + 1) / dim, 0)}` : ''}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${grid}${xt}
    ${budget ? `<line x1="${x(1)}" y1="${y(budget / dim)}" x2="${x(dim)}" y2="${y(budget)}" class="pace"/><text x="${x(dim) + 6}" y="${y(budget) + 4}" class="lbl">Budget pace</text>` : ''}
    ${upto ? `<polyline points="${pts}" class="line" style="stroke:var(--s1)"/><circle cx="${last.x}" cy="${last.y}" r="4.5" style="fill:var(--s1)" class="ring2"/><text x="${last.x + 9}" y="${last.y + 4}" class="lbl strong">${money(cum[upto - 1], 0)}</text>` : ''}
    ${hits}</svg>`;
}
function hbars(rows, total, colorFn) {
  if (!rows.length) return '<div class="empty">No spending yet.</div>';
  const max = Math.max(...rows.map(r => r.v), 1);
  return `<div class="hbars">${rows.map(r => `<div class="hb" data-tip="${esc(r.name)}: ${money(r.v)} · ${Math.round(r.v / Math.max(total, 1) * 100)}%"><div class="hb-l">${r.icon ? r.icon + ' ' : `<i class="dot" style="background:${colorFn(r)}"></i>`}${esc(r.name)}</div><div class="hb-v">${money(r.v, 0)} <span class="faint">${Math.round(r.v / Math.max(total, 1) * 100)}%</span></div><div class="hb-bar"><i style="width:${r.v / max * 100}%;background:${colorFn(r)}"></i></div></div>`).join('')}</div>`;
}
function stackedMonths(mm) {
  const months = Array.from({ length: 6 }, (_, i) => new Date(mm.getFullYear(), mm.getMonth() - 5 + i, 1));
  const cats = rankCats(mm);
  const data = months.map(d => { const mk = monthKey(d); const seg = cats.map(c => spentIn(mk, c.id)); const other = spentIn(mk) - seg.reduce((a, b) => a + b, 0); return { d, seg, other, total: spentIn(mk) }; });
  const W = 620, H = 220, L = 44, T = 14, B = 26, R = 10; const ymax = niceMax(Math.max(...data.map(x => x.total), 1));
  const bw = (W - L - R) / 6 * .56; const y = v => T + (1 - v / ymax) * (H - T - B);
  const grid = [0, .5, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(ymax * f)}" y2="${y(ymax * f)}" class="grid"/><text x="${L - 8}" y="${y(ymax * f) + 4}" text-anchor="end" class="axis">${shortMoney(ymax * f)}</text>`).join('');
  const cols = data.map((m, i) => {
    const cx = L + (i + .5) * (W - L - R) / 6; let acc = 0; let segs = '';
    const parts = m.seg.map((v, j) => ({ v, name: cats[j].name, col: SLOT(j) })).concat(m.other > 0.5 ? [{ v: m.other, name: 'Other', col: SLOT(8) }] : []);
    parts.forEach(p => { if (p.v <= 0) return; const y0 = y(acc), y1 = y(acc + p.v); acc += p.v; segs += `<rect x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${Math.max(0, y0 - y1 - 2)}" rx="2" style="fill:${p.col}" data-tip="${MON[m.d.getMonth()]}: ${esc(p.name)} ${money(p.v)}"/>`; });
    return `${segs}<text x="${cx}" y="${H - 6}" text-anchor="middle" class="axis ${i === 5 ? 'strong' : ''}">${MON[m.d.getMonth()]}</text>${m.total ? `<text x="${cx}" y="${y(m.total) - 6}" text-anchor="middle" class="lbl">${shortMoney(m.total)}</text>` : ''}`;
  }).join('');
  const legend = `<div class="legend">${cats.map((c, j) => `<span><i class="dot" style="background:${SLOT(j)}"></i>${esc(c.name)}</span>`).join('')}${data.some(m => m.other > 0.5) ? `<span><i class="dot" style="background:${SLOT(8)}"></i>Other</span>` : ''}</div>`;
  return legend + `<svg viewBox="0 0 ${W} ${H}" class="chart">${grid}${cols}</svg>`;
}
function weekdayChart(exps) {
  const sums = Array(7).fill(0), days = Array(7).fill(0);
  const ks = [...new Set(exps.map(e => e.date))]; const first = ks.sort()[0];
  if (first) for (let d = parseDk(first); dk(d) <= todayKey(); d = addDays(d, 1)) days[(d.getDay() + 6) % 7]++;
  exps.forEach(e => sums[(parseDk(e.date).getDay() + 6) % 7] += Number(e.amount));
  const avg = sums.map((s, i) => days[i] ? s / days[i] : 0); const max = niceMax(Math.max(...avg, 1));
  const W = 420, H = 250, T = 18, B = 24, L = 10; const bw = (W - 2 * L) / 7 * .55;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${avg.map((v, i) => { const cx = L + (i + .5) * (W - 2 * L) / 7; const h = v / max * (H - T - B); return `<rect x="${cx - bw / 2}" y="${H - B - h}" width="${bw}" height="${Math.max(h, 1)}" rx="4" style="fill:var(--s1)" data-tip="${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}: ${money(v)} a day on average"/><text x="${cx}" y="${H - 6}" text-anchor="middle" class="axis">${['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</text>${v ? `<text x="${cx}" y="${H - B - h - 5}" text-anchor="middle" class="lbl">${shortMoney(v)}</text>` : ''}`; }).join('')}</svg>`;
}

/* ================= Money page (with accounts and charts) ================= */
PAGES.money = () => {
  const now = new Date(); const mm = moneyMonth || new Date(now.getFullYear(), now.getMonth(), 1); const mk = monthKey(mm); const isCur = mk === monthKey(now); rankCats(mm);
  const dim = new Date(mm.getFullYear(), mm.getMonth() + 1, 0).getDate(); const upto = isCur ? now.getDate() : mk > monthKey(now) ? 0 : dim;
  const spent = spentIn(mk); const budget = state.budgets.reduce((a, b) => a + Number(b.limit || 0), 0); const left = budget - spent; const daysLeft = isCur ? dim - now.getDate() + 1 : 0;
  const perDay = Array.from({ length: dim }, (_, i) => spentIn(`${mk}-${pad(i + 1)}`)); const maxDay = Math.max(1, ...perDay);
  const ns = perDay.slice(0, upto).filter(v => v === 0).length; let streakNs = 0; for (let i = upto - 1; i >= 0 && perDay[i] === 0; i--) streakNs++;
  const first = new Date(mm.getFullYear(), mm.getMonth(), 1); const lead = (first.getDay() + 6) % 7;
  const exps = state.expenses.filter(e => e.date.startsWith(mk)).sort((a, b) => b.date.localeCompare(a.date));
  const catRows = state.budgets.map(b => ({ id: b.id, name: b.name, v: spentIn(mk, b.id) })).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
  const acctRows = state.accounts.map(a => ({ name: a.name + (a.last4 ? ' ··' + a.last4 : ''), icon: ACCOUNT_ICONS[a.type] || '💳', v: exps.filter(e => e.acct === a.id).reduce((s, e) => s + Number(e.amount), 0) })).concat([{ name: 'Not set', icon: '❔', v: exps.filter(e => !acctOf(e.acct)).reduce((s, e) => s + Number(e.amount), 0) }]).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
  const catOf = id => state.budgets.find(b => b.id === id) || { name: 'Other', icon: '•' };
  const acctSel = sel => `<select class="input" name="acct" style="width:190px">${state.accounts.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}${a.last4 ? ' ··' + esc(a.last4) : ''}</option>`).join('')}</select>`;
  const prev = spentIn(monthKey(new Date(mm.getFullYear(), mm.getMonth() - 1, 1))); const change = prev ? Math.round((spent - prev) / prev * 100) : null;
  return head('Money', `${MON_LONG[mm.getMonth()]} ${mm.getFullYear()}`, `✨ ${ns} no-spend ${ns === 1 ? 'day' : 'days'} this month${change != null ? ` · ${change <= 0 ? 'down' : 'up'} ${Math.abs(change)}% on last month` : ''}`, `<button class="icon-btn" data-act="monNav" data-d="-1">${icon('chevL')}</button><button class="icon-btn" data-act="monNav" data-d="1">${icon('chevR')}</button><button class="btn" data-act="accounts">💳 Accounts</button><button class="btn primary" data-act="newExpense">+ Expense</button>`)
    + `<div class="today-grid">
    ${balancesCard()}
    <section class="card span-8"><div class="small faint">Spent in ${MON_LONG[mm.getMonth()]}</div>
      <div class="row" style="align-items:baseline;gap:14px;margin:6px 0 14px;flex-wrap:wrap"><span class="big-num">${money(spent)}</span>${!budget ? `<span class="small muted">No monthly budget yet. Click a category below to give it one.</span>` : ''}<span class="small muted" style="${budget ? '' : 'display:none'}">of ${money(budget, 0)} budget · <b style="color:${left < 0 ? 'var(--bad)' : 'var(--ink)'};font-weight:500">${money(Math.abs(left))} ${left < 0 ? 'over' : 'left'}</b>${isCur && left > 0 ? ` · about ${money(left / daysLeft)}/day for ${daysLeft} days` : ''}</span></div>
      <div class="bar" style="height:8px;margin-bottom:18px"><i style="width:${clamp(spent / Math.max(budget, 1), 0, 1) * 100}%"></i></div>
      <div class="bars">${perDay.map((v, i) => `<i class="${i >= upto ? 'future' : ''}" style="height:${i >= upto ? 4 : Math.max(2, v / maxDay * 100)}%" data-tip="${i + 1} ${MON[mm.getMonth()]}: ${money(v)}"></i>`).join('')}</div></section>
    <section class="card span-4"><div class="card-head"><div><div class="small faint">No-spend days</div><div class="row" style="align-items:baseline"><span class="big-num" style="font-size:44px">${ns}</span><span class="small muted">${streakNs}-day streak ${streakNs ? '🌱' : ''}</span></div></div></div>
      <div class="ns-cal">${Array.from({ length: lead }, () => '<div class="h"></div>').join('')}${perDay.map((v, i) => `<div class="${i >= upto ? '' : v === 0 ? 'ns' : 'sp'}">${i + 1}</div>`).join('')}</div></section>
    <section class="card span-8"><div class="card-head"><div><h2>Spending pace</h2><div class="card-sub">Running total against an even pace to your budget</div></div></div>${paceChart(mm, perDay, budget, upto)}</section>
    <section class="card span-4"><div class="card-head"><div><h2>Where it went</h2><div class="card-sub">By category</div></div></div>${hbars(catRows, spent, r => SLOT(catIndex(r.id)))}</section>
    <section class="card span-8"><div class="card-head"><div><h2>Last 6 months</h2><div class="card-sub">Each bar split by category</div></div></div>${stackedMonths(mm)}</section>
    <section class="card span-4"><div class="card-head"><div><h2>Paid with</h2><div class="card-sub">By account or card</div></div><div class="right"><button class="btn ghost small" data-act="accounts">Manage</button></div></div>${hbars(acctRows, spent, () => 'var(--s1)')}</section>
    <section class="card span-8"><div class="card-head"><div><h2>Categories &amp; budgets</h2><div class="card-sub">Click one to edit its icon or budget</div></div><div class="right"><button class="btn ghost small" data-act="newBudget">+ Category</button></div></div>
      ${state.budgets.map((b, j) => { const s = spentIn(mk, b.id); return `<div class="budget-row" data-act="editBudget" data-id="${b.id}" style="cursor:pointer"><div class="ic" style="background:color-mix(in srgb, ${SLOT(catIndex(b.id))} 16%, transparent)">${b.icon}</div><div>${esc(b.name)}</div>${b.limit ? `<div class="small ${s > b.limit ? '' : 'muted'}" style="${s > b.limit ? 'color:var(--bad)' : ''}">${money(s)} / ${money(b.limit, 0)}${s > b.limit ? ' · over' : ''}</div><div class="bar"><i style="width:${clamp(s / Math.max(b.limit, 1), 0, 1) * 100}%;background:${SLOT(catIndex(b.id))}"></i></div>` : `<div class="small muted">${money(s)} · no limit</div><div class="bar" style="opacity:.4"><i style="width:0"></i></div>`}</div>`; }).join('')}</section>
    <section class="card span-4"><div class="card-head"><div><h2>By weekday</h2><div class="card-sub">Average spent per day, all time</div></div></div>${weekdayChart(state.expenses)}</section>
    <section class="card span-12"><div class="card-head"><h2>Spending</h2><div class="right small faint">${exps.length} this month</div></div>
      <form class="row wrap" data-form="addExpense" style="margin-bottom:8px"><input class="input" name="a" type="number" step="0.01" min="0" placeholder="Amount" style="width:120px" required><input class="input" name="n" placeholder="What for?" style="flex:1;min-width:160px"><select class="input" name="c" style="width:180px">${state.budgets.map(b => `<option value="${b.id}">${b.icon} ${esc(b.name)}</option>`).join('')}${NEWCAT_OPT}</select>${acctSel(state.settings.lastAcct)}<input class="input" name="d" type="date" value="${isCur ? todayKey() : mk + '-01'}" style="width:150px"><button class="btn primary">Add</button></form>
      ${exps.map(e => { const c = catOf(e.cat); const a = acctOf(e.acct); return `<div class="exp"><span>${c.icon}</span><div>${esc(e.note || c.name)}<div class="small faint">${e.date} · ${esc(c.name)}${a ? ` · ${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}${a.last4 ? ' ··' + esc(a.last4) : ''}` : ''}</div></div><span class="amt">${money(e.amount)}</span><button class="icon-btn" data-act="editExpense" data-id="${e.id}" title="Edit">${icon('edit')}</button><button class="icon-btn" data-act="delExpense" data-id="${e.id}" title="Delete">${icon('x')}</button></div>`; }).join('') || '<div class="empty">No spending logged this month.</div>'}</section>
  </div>`;
};
FORMS.addExpense = f => { const a = Number(f.a.value); if (!a) return; state.settings.lastAcct = f.acct.value; state.expenses.push({ id: uid(), amount: a, note: f.n.value.trim(), cat: f.c.value, acct: f.acct.value, date: f.d.value || todayKey() }); save(); render(); };
ACT.editExpense = el => { const e = state.expenses.find(x => x.id === el.dataset.id); if (!e) return;
  modal(`<h2>Edit expense</h2><div class="stack"><div class="row"><input class="input" id="ea" type="number" step="0.01" value="${e.amount}" style="width:130px"><input class="input" id="en" value="${esc(e.note || '')}" placeholder="What for?"></div>
    <div class="row"><select class="input" id="ec">${state.budgets.map(b => `<option value="${b.id}" ${b.id === e.cat ? 'selected' : ''}>${b.icon} ${esc(b.name)}</option>`).join('')}</select><select class="input" id="eacct">${state.accounts.map(a => `<option value="${a.id}" ${a.id === e.acct ? 'selected' : ''}>${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}</option>`).join('')}</select></div><input class="input" id="ed" type="date" value="${e.date}"></div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = () => { Object.assign(e, { amount: Number(val(m, '#ea')) || 0, note: val(m, '#en'), cat: val(m, '#ec'), acct: val(m, '#eacct'), date: val(m, '#ed') || e.date }); save(); closeModal(); render(); };
  }); };
ACT.accounts = () => {
  const row = a => `<div class="exp"><span>${ACCOUNT_ICONS[a.type] || '💳'}</span><div style="flex:1">${esc(a.name)}${a.last4 ? ` <span class="faint">··${esc(a.last4)}</span>` : ''}<div class="small faint">${a.type === 'card' ? (a.credit ? 'Credit card' : 'Card') : ({ bank: 'Bank account', cash: 'Cash', wallet: 'Phone wallet' }[a.type] || 'Card')}${acctBalance(a) != null ? ` · ${a.credit ? 'owed ' : ''}${money(acctBalance(a))}` : ''}</div></div><button class="btn small" data-bal="${a.id}">${acctBalance(a) != null ? 'Balance' : 'Set balance'}</button><button class="btn small danger" data-rm="${a.id}">Remove</button></div>`;
  modal(`<h2>Accounts and cards</h2><div class="small muted" style="margin-top:-6px;margin-bottom:8px">Pick one when you log an expense to see what each card is paying for. Don't store full card numbers here; the last 4 digits are enough.</div>
    <div>${state.accounts.map(row).join('')}</div>
    <div class="row" style="margin-top:12px"><select class="input" id="at" style="width:150px"><option value="card">💳 Card</option><option value="bank">🏦 Bank</option><option value="cash">💵 Cash</option><option value="wallet">📱 Wallet</option></select><input class="input" id="an" placeholder="Name, e.g. Chase Sapphire"><input class="input" id="al" placeholder="Last 4" maxlength="4" style="width:84px"></div>
    <div class="foot"><button class="btn" data-act="close">Done</button><button class="btn primary" id="ok">Add</button></div>`, m => {
    $$('[data-rm]', m).forEach(b => b.onclick = () => { state.accounts = state.accounts.filter(a => a.id !== b.dataset.rm); save(); closeModal(); ACT.accounts(); render(); });
    $$('[data-bal]', m).forEach(b => b.onclick = () => ACT.setBalance({ dataset: { id: b.dataset.bal } }));
    $('#ok', m).onclick = () => { const n = val(m, '#an'); if (!n) return $('#an', m).focus(); state.accounts.push({ id: uid(), name: n, type: val(m, '#at'), last4: val(m, '#al').replace(/\D/g, '').slice(0, 4) }); save(); closeModal(); ACT.accounts(); render(); };
  });
};


/* ================= Account balances ================= */
/* each account can start from a balance on a date; spending from it after that date comes off,
   money added (pay, top-ups, transfers in) goes on. Credit cards track what you owe instead. */
const isCredit = a => a.type === 'card' && a.credit;
function acctFlows(a) {
  const from = a.balDate || '0000-00-00';
  const spent = state.expenses.filter(e => e.acct === a.id && e.date >= from).reduce((s, e) => s + Number(e.amount || 0), 0);
  const ins = (state.moneyIn || []).filter(x => x.date >= from);
  const added = ins.filter(x => x.acct === a.id).reduce((s, x) => s + Number(x.amount || 0), 0);
  const out = ins.filter(x => x.from === a.id).reduce((s, x) => s + Number(x.amount || 0), 0);
  return { spent, added, out };
}
function acctBalance(a) {
  if (a.bal == null) return null;
  const f = acctFlows(a);
  return isCredit(a) ? Number(a.bal) + f.spent - f.added + f.out  // owed on the card: spending adds, payments reduce
    : Number(a.bal) - f.spent + f.added - f.out;
}
function balancesCard() {
  const rows = state.accounts.map(a => ({ a, b: acctBalance(a), f: acctFlows(a) }));
  const tracked = rows.filter(r => r.b != null);
  const net = tracked.reduce((s, r) => s + (isCredit(r.a) ? -r.b : r.b), 0);
  return `<section class="card span-12 balances"><div class="card-head"><div><h2>Balances</h2><div class="card-sub">${tracked.length ? `Right now, across ${tracked.length} ${tracked.length === 1 ? 'account' : 'accounts'}: <b style="color:${net < 0 ? 'var(--bad)' : 'var(--ink)'}">${money(net)}</b>` : 'Add a starting balance to see what each account holds'}</div></div>
    <div class="right"><button class="btn small" data-act="moneyIn">+ Add money</button><button class="btn small" data-act="moneyMove">⇄ Move money</button><button class="btn ghost small" data-act="accounts">Manage</button></div></div>
    <div class="bal-grid">${rows.map(({ a, b, f }) => `<button class="bal" data-act="setBalance" data-id="${a.id}">
      <div class="bal-top"><span class="bal-ic">${ACCOUNT_ICONS[a.type] || '💳'}</span><span class="bal-name">${esc(a.name)}${a.last4 ? ` <span class="faint">··${esc(a.last4)}</span>` : ''}</span></div>
      ${b == null ? `<div class="bal-num faint">Set balance</div><div class="small faint">Tap to add a starting balance</div>`
        : `<div class="bal-num" style="${!isCredit(a) && b < 0 ? 'color:var(--bad)' : ''}">${money(b)}</div>
           <div class="small faint">${isCredit(a) ? `owed${a.limit ? ` · ${money(Math.max(0, a.limit - b), 0)} available` : ''}` : 'available'} · since ${fmtShort(a.balDate)}</div>
           ${isCredit(a) && a.limit ? `<div class="bar" style="height:5px;margin-top:6px"><i style="width:${clamp(b / a.limit, 0, 1) * 100}%;background:${b / a.limit > .8 ? 'var(--bad)' : 'var(--s1)'}"></i></div>` : ''}
           <div class="small bal-flow">${f.spent ? `−${money(f.spent, 0)} spent` : ''}${f.added ? ` ${f.spent ? '· ' : ''}+${money(f.added, 0)} in` : ''}${f.out ? ` · −${money(f.out, 0)} moved out` : ''}</div>`}
    </button>`).join('')}</div>
    ${(state.moneyIn || []).length ? `<details class="bal-log"><summary class="small muted">Money added and moved (${state.moneyIn.length})</summary>${[...state.moneyIn].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 30).map(x => { const to = acctOf(x.acct), fr = acctOf(x.from); return `<div class="exp"><span>${x.from ? '⇄' : '➕'}</span><div>${esc(x.note || (x.from ? 'Transfer' : 'Money in'))}<div class="small faint">${x.date} · ${fr ? esc(fr.name) + ' → ' : ''}${to ? esc(to.name) : '?'}</div></div><span class="amt">${money(x.amount)}</span><button class="icon-btn" data-act="rmMoneyIn" data-id="${x.id}" title="Remove">${icon('x')}</button></div>`; }).join('')}</details>` : ''}
  </section>`;
}
const fmtShort = k => { if (!k) return 'the start'; const d = parseDk(k); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const acctOptions = (sel, skip) => state.accounts.filter(a => a.id !== skip).map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}${a.last4 ? ' ··' + esc(a.last4) : ''}</option>`).join('');
ACT.setBalance = el => {
  const a = acctOf(el.dataset.id); if (!a) return; const cur = acctBalance(a);
  modal(`<h2>${ACCOUNT_ICONS[a.type] || '💳'} ${esc(a.name)}</h2><div class="stack">
    ${a.type === 'card' ? `<div class="seg" id="ct"><button type="button" class="${a.credit ? '' : 'on'}" data-v="0">Debit card</button><button type="button" class="${a.credit ? 'on' : ''}" data-v="1">Credit card</button></div>` : ''}
    <label class="field"><span id="bl">${a.credit ? 'Amount you owe on it right now' : 'Balance right now'}</span><input class="input" id="bv" type="number" step="0.01" value="${cur != null ? Math.round(cur * 100) / 100 : ''}" placeholder="0.00"></label>
    <label class="field" id="limWrap" style="${a.credit ? '' : 'display:none'}">Credit limit (optional)<input class="input" id="blim" type="number" step="1" min="0" value="${a.limit || ''}"></label>
    <label class="field">Counting from<input class="input" id="bd" type="date" value="${todayKey()}"></label>
    <div class="small faint">From that day on, expenses paid with this ${a.type === 'cash' ? 'cash' : 'account'} come off the balance and money you add goes on. Saving a new balance starts the count again.</div></div>
    <div class="foot">${a.bal != null ? '<button class="btn" id="clr" style="margin-right:auto">Stop tracking</button>' : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    let credit = !!a.credit;
    $$('#ct button', m).forEach(b => b.onclick = () => { credit = b.dataset.v === '1'; $$('#ct button', m).forEach(x => x.classList.toggle('on', x === b)); $('#bl', m).textContent = credit ? 'Amount you owe on it right now' : 'Balance right now'; $('#limWrap', m).style.display = credit ? '' : 'none'; });
    $('#ok', m).onclick = () => {
      const v = $('#bv', m).value; if (v === '') return $('#bv', m).focus();
      // the balance entered is "as of the end of that day"; spending already logged on that day is part of it
      const d = val(m, '#bd') || todayKey(); const sameDay = state.expenses.filter(e => e.acct === a.id && e.date === d).reduce((s, e) => s + Number(e.amount || 0), 0);
      const inDay = (state.moneyIn || []).filter(x => x.date === d); const addDay = inDay.filter(x => x.acct === a.id).reduce((s, x) => s + Number(x.amount), 0), outDay = inDay.filter(x => x.from === a.id).reduce((s, x) => s + Number(x.amount), 0);
      a.credit = credit; a.limit = credit ? Number($('#blim', m).value) || 0 : 0; a.balDate = d;
      a.bal = credit ? Number(v) - sameDay + addDay - outDay : Number(v) + sameDay - addDay + outDay;
      save(); closeModal(); render(); toast('Balance saved', `${a.name}: ${money(Number(v))}`, '💰');
    };
    if ($('#clr', m)) $('#clr', m).onclick = () => { delete a.bal; delete a.balDate; save(); closeModal(); render(); };
  });
};
function moneyInModal(transfer) {
  if (!state.accounts.length) return toast('Add an account first', 'Use Manage on the Balances card.', '💳');
  modal(`<h2>${transfer ? 'Move money' : 'Add money'}</h2><div class="stack">
    <div class="row"><input class="input" id="ma" type="number" step="0.01" min="0" placeholder="Amount" style="width:140px"><input class="input" id="mn" placeholder="${transfer ? 'e.g. Pay off credit card' : 'e.g. Salary, refund, gift'}"></div>
    ${transfer ? `<label class="field">From<select class="input" id="mf">${acctOptions(state.accounts.find(a => a.type === 'bank')?.id)}</select></label>` : ''}
    <label class="field">${transfer ? 'To' : 'Into'}<select class="input" id="mt">${acctOptions(transfer ? state.accounts.find(a => a.credit)?.id : state.accounts.find(a => a.type === 'bank')?.id)}</select></label>
    <label class="field">Date<input class="input" id="md" type="date" value="${todayKey()}"></label>
    ${transfer ? '<div class="small faint">Paying a credit card from your bank? Move money from the bank to the card; it lowers what you owe.</div>' : ''}</div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">${transfer ? 'Move' : 'Add'}</button></div>`, m => {
    $('#ok', m).onclick = () => {
      const amt = Number($('#ma', m).value); if (!amt) return $('#ma', m).focus();
      const from = transfer ? val(m, '#mf') : '', to = val(m, '#mt'); if (transfer && from === to) return toast('Pick two different accounts', '', '⇄');
      (state.moneyIn = state.moneyIn || []).push({ id: uid(), amount: amt, acct: to, from, note: val(m, '#mn'), date: val(m, '#md') || todayKey() });
      save(); closeModal(); render();
    };
  });
}
ACT.moneyIn = () => moneyInModal(false);
ACT.moneyMove = () => moneyInModal(true);
ACT.rmMoneyIn = el => confirmBox('Remove this entry? Balances will be recalculated.', () => { state.moneyIn = (state.moneyIn || []).filter(x => x.id !== el.dataset.id); save(); render(); });

/* ================= Google Calendars (several, read only) ================= */
const GCAL_COLORS = ['#4f8a8a', '#7a6aa6', '#c08a3e', '#5f7aa6', '#b5786a'];
async function syncGcal(quiet) {
  const cals = state.gcal.cals || []; if (!cals.length) return;
  if (!window.bloomAPI) { if (!quiet) toast('Calendar updates come from your laptop', 'The desktop app refreshes Google Calendar and syncs the events here.', '📅'); return; }
  for (const c of cals) {
    try {
      if (!window.bloomAPI) throw new Error('Google Calendar sync works in the desktop app');
      const text = await window.bloomAPI.fetchCalendar(c.url);
      if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('That link did not return a calendar');
      c.events = parseICS(text).map(e => ({ ...e, id: 'g' + c.id + e.id })); c.at = Date.now(); c.err = '';
    } catch (err) { c.err = String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
  }
  const bad = cals.filter(c => c.err); if (!quiet) toast(bad.length ? 'Some calendars did not sync' : 'Google Calendar synced', bad.length ? bad[0].err : `${cals.reduce((a, c) => a + (c.events || []).length, 0)} events`, bad.length ? '⚠️' : '📅');
  save(); if (!$('#overlay')) render();
}
function gcalEvents(key) { return (state.gcal.cals || []).flatMap(c => (c.events || []).filter(e => e.date === key).map(e => ({ ...e, start: e.start || '00:00', end: e.end || '', allDay: !e.start, color: c.color, google: true, cal: c.name }))); }
ACT.gcal = () => {
  const cals = state.gcal.cals || [];
  modal(`<h2>Google Calendar</h2><div class="small muted" style="margin-top:-6px">Shows your Google events here, read only. In Google Calendar on the web: ⚙️ Settings, click the calendar under <b>Settings for my calendars</b>, then <b>Integrate calendar</b>, and copy <b>Secret address in iCal format</b>. Keep that link private.</div>
    <div style="margin:12px 0">${cals.map(c => `<div class="exp"><i class="dot" style="background:${c.color}"></i><div style="flex:1">${esc(c.name)}<div class="small faint">${c.err ? 'Last sync failed: ' + esc(c.err) : c.at ? `${(c.events || []).length} events · synced ${new Date(c.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Not synced yet'}</div></div><button class="btn small danger" data-rm="${c.id}">Remove</button></div>`).join('') || '<div class="empty">No calendars connected yet.</div>'}</div>
    <div class="stack"><input class="input" id="gn" placeholder="Name, e.g. Personal or Work"><input class="input" id="gu" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"></div>
    <div class="foot">${cals.length ? '<button class="btn" id="sy" style="margin-right:auto">Sync now</button>' : ''}<button class="btn" data-act="close">Close</button><button class="btn primary" id="ok">Connect</button></div>`, m => {
    $$('[data-rm]', m).forEach(b => b.onclick = () => { state.gcal.cals = cals.filter(c => c.id !== b.dataset.rm); save(); closeModal(); render(); ACT.gcal(); });
    if ($('#sy', m)) $('#sy', m).onclick = async () => { closeModal(); await syncGcal(); };
    $('#ok', m).onclick = async () => { const u = val(m, '#gu'); if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\/.+\.ics$/.test(u)) return toast('That is not the right link', 'Paste the "Secret address in iCal format".', '⚠️');
      state.gcal.cals = [...cals, { id: uid().slice(0, 6), name: val(m, '#gn') || 'Google', url: u, color: GCAL_COLORS[cals.length % GCAL_COLORS.length], events: [], at: 0, err: '' }]; save(); closeModal(); await syncGcal(); };
  });
};
ACT.gcalConnect = ACT.gcal; ACT.gcalSync = () => syncGcal(); ACT.gcalOff = ACT.gcal;

/* ================= Bucket list ================= */
let bucketFilter = 'all';
PAGES.bucket = () => {
  const all = state.bucket; const done = all.filter(b => b.done).length;
  const list = all.map((b, i) => ({ b, n: i + 1 })).filter(x => bucketFilter === 'all' || (bucketFilter === 'done' ? x.b.done : !x.b.done));
  const when = b => b.date ? (() => { const d = parseDk(b.date); return `${MON[d.getMonth()]} ${d.getFullYear()}`; })() : 'Someday';
  return head('Bucket list', 'Things to do in this life', `${done} of ${all.length} crossed off. Cross one off to save photos and notes from it.`, '<button class="btn primary" data-act="newBucket">+ Add a dream</button>')
    + `<div class="row wrap" style="margin-bottom:16px">${[['all', 'All'], ['todo', 'Still to do'], ['done', 'Crossed off']].map(([k, l]) => `<button class="chip ${bucketFilter === k ? 'on' : ''}" data-act="bucketFilter" data-k="${k}">${l}</button>`).join('')}
      <div class="bar" style="flex:1;max-width:300px;margin-left:auto"><i style="width:${all.length ? done / all.length * 100 : 0}%;background:var(--s3)"></i></div><span class="small muted">${all.length ? Math.round(done / all.length * 100) : 0}%</span></div>
    <div class="bucket-grid">${list.map(({ b, n }) => `<div class="bk ${b.done ? 'done' : ''}" data-act="${b.done ? 'bucketMemory' : 'editBucket'}" data-id="${b.id}">
      <div class="bk-thumb" style="${b.thumb ? `background-image:url(${b.thumb})` : `background:linear-gradient(135deg, ${b.bg || '#f6d6dd'}, ${shade(b.bg || '#f6d6dd', -14)})`}">${b.thumb ? '' : `<span>${esc(b.emoji || '✨')}</span>`}
        <b class="bk-num">${String(n).padStart(2, '0')}</b>${b.done ? `<div class="bk-stamp">Done ${b.doneDate ? '· ' + MON[parseDk(b.doneDate).getMonth()] + ' ' + parseDk(b.doneDate).getFullYear() : ''}</div>` : ''}
        <button class="bk-check" data-act="bucketToggle" data-id="${b.id}" title="${b.done ? 'Mark as not done' : 'Cross it off'}">${b.done ? '✓' : ''}</button></div>
      <div class="bk-body"><div class="bk-title">${esc(b.title)}</div><div class="small faint">📍 ${esc(b.location || 'Anywhere')} · 📅 ${when(b)}</div>
      ${b.done && (b.photos || []).length ? `<div class="bk-mini">${b.photos.slice(0, 4).map(p => `<img src="${p}">`).join('')}</div>` : ''}</div></div>`).join('') || '<div class="empty">Nothing here yet. What do you want to do before you die?</div>'}</div>`;
};
ACT.bucketFilter = el => { bucketFilter = el.dataset.k; render(); };
ACT.newBucket = () => bucketModal(null);
ACT.editBucket = el => bucketModal(state.bucket.find(b => b.id === el.dataset.id));
ACT.bucketToggle = el => { const b = state.bucket.find(x => x.id === el.dataset.id); if (!b) return; if (b.done) { b.done = false; save(); render(); return; } b.done = true; b.doneDate = todayKey(); save(); confetti(); render(); memoryModal(b, true); };
ACT.bucketMemory = el => memoryModal(state.bucket.find(b => b.id === el.dataset.id));
const BK_BG = ['#f6d6dd', '#dbe7f5', '#e0ebdf', '#f3e7d7', '#e6dff6', '#f7eecf'];
function bucketModal(b) {
  const isNew = !b; b = b || { id: uid(), title: '', location: '', date: '', emoji: '✨', bg: BK_BG[state.bucket.length % BK_BG.length], thumb: '', done: false, photos: [], notes: '' };
  modal(`<h2>${isNew ? 'Add to your bucket list' : 'Edit'}</h2><div class="stack">
    <div class="row"><input class="input" id="be" value="${esc(b.emoji || '✨')}" style="width:64px;text-align:center"><input class="input" id="bt" placeholder="e.g. See the northern lights" value="${esc(b.title)}"></div>
    <div class="row"><label class="field" style="flex:1.4">Location<input class="input" id="bl" placeholder="e.g. Tromsø, Norway" value="${esc(b.location || '')}"></label><label class="field" style="flex:1">Tentative date<input class="input" id="bd" type="date" value="${b.date || ''}"></label></div>
    <div class="row" style="align-items:center"><div id="bth" class="bk-prev" style="${b.thumb ? `background-image:url(${b.thumb})` : `background:${b.bg}`}">${b.thumb ? '' : esc(b.emoji || '✨')}</div><label class="btn small" style="cursor:pointer">${icon('upload', 'style="width:13px;height:13px"')} Thumbnail photo<input type="file" accept="image/*" hidden id="bf"></label>${b.thumb ? '<button class="btn small ghost" id="bnt">Remove photo</button>' : ''}</div>
  </div><div class="foot">${isNew ? '' : '<button class="btn danger" id="del" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    let thumb = b.thumb;
    $('#bf', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; thumb = await readImage(f, 700); const p = $('#bth', m); p.style.background = ''; p.style.backgroundImage = `url(${thumb})`; p.textContent = ''; };
    if ($('#bnt', m)) $('#bnt', m).onclick = () => { thumb = ''; const p = $('#bth', m); p.style.backgroundImage = ''; p.style.background = b.bg; };
    $('#ok', m).onclick = () => { const t = val(m, '#bt'); if (!t) return $('#bt', m).focus(); Object.assign(b, { title: t, emoji: val(m, '#be'), location: val(m, '#bl'), date: val(m, '#bd'), thumb }); if (isNew) state.bucket.push(b); save(); closeModal(); render(); };
    if ($('#del', m)) $('#del', m).onclick = () => confirmBox(`Delete "${b.title}"?`, () => { state.bucket = state.bucket.filter(x => x !== b); save(); render(); });
  });
}
function memoryModal(b, fresh) {
  if (!b) return;
  modal(`<div class="small faint">${fresh ? '🎉 Crossed off! Save the memory.' : 'Crossed off'}</div><h2 style="text-decoration:line-through;text-decoration-color:var(--rose);text-decoration-thickness:2px">${esc(b.title)}</h2>
    <div class="stack"><div class="row"><label class="field" style="flex:1">Done on<input class="input" id="md" type="date" value="${b.doneDate || todayKey()}"></label><label class="field" style="flex:1.4">Where<input class="input" id="ml" value="${esc(b.location || '')}"></label></div>
    <div class="field">Photos<div class="mem-photos" id="mp">${(b.photos || []).map((p, i) => `<div class="mem-ph"><img src="${p}"><button class="icon-btn" data-i="${i}" title="Remove">${icon('x')}</button></div>`).join('')}<label class="mem-add">＋<input type="file" accept="image/*" multiple hidden id="mf"></label></div></div>
    <label class="field">Notes<textarea class="textarea" id="mn" style="min-height:120px" placeholder="What was it like? Who was there? What do you want to remember?">${esc(b.notes || '')}</textarea></label></div>
    <div class="foot"><button class="btn" id="ed" style="margin-right:auto">Edit details</button><button class="btn" data-act="close">Close</button><button class="btn primary" id="ok">Save memory</button></div>`, m => {
    const photos = [...(b.photos || [])];
    const draw = () => { $('#mp', m).querySelectorAll('.mem-ph').forEach(x => x.remove()); const add = $('.mem-add', m); photos.forEach((p, i) => { const d = document.createElement('div'); d.className = 'mem-ph'; d.innerHTML = `<img src="${p}"><button class="icon-btn" title="Remove">${icon('x')}</button>`; d.querySelector('button').onclick = () => { photos.splice(i, 1); draw(); }; add.before(d); }); };
    draw();
    $('#mf', m).onchange = async e => { for (const f of e.target.files) { try { photos.push(await readImage(f, 1000)); } catch { } } draw(); };
    $('#ok', m).onclick = () => { Object.assign(b, { photos, notes: $('#mn', m).value, doneDate: val(m, '#md') || todayKey(), location: val(m, '#ml') }); if (!b.thumb && photos[0]) b.thumb = photos[0]; save(); closeModal(); render(); };
    $('#ed', m).onclick = () => { b.photos = photos; b.notes = $('#mn', m).value; bucketModal(b); };
  });
}

/* ================= Times: days lived and days to live for ================= */
function timeBreakdown(a, b) { // calendar years, months, days between two dates (a <= b)
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
  return [y && `${y} ${y === 1 ? 'year' : 'years'}`, m && `${m} ${m === 1 ? 'month' : 'months'}`, (d || (!y && !m)) && `${d} ${d === 1 ? 'day' : 'days'}`].filter(Boolean).join(', ');
}
function nextAnniversary(d0) { const t = parseDk(todayKey()); let n = new Date(t.getFullYear(), d0.getMonth(), d0.getDate()); if (n < t) n = new Date(t.getFullYear() + 1, d0.getMonth(), d0.getDate()); return { days: Math.round((n - t) / 864e5), years: n.getFullYear() - d0.getFullYear() }; }
PAGES.times = () => {
  const t = parseDk(todayKey());
  const items = state.times.map(x => ({ ...x, d: parseDk(x.date), days: Math.round((parseDk(x.date) - t) / 864e5) }));
  const future = items.filter(x => x.days > 0).sort((a, b) => a.days - b.days), past = items.filter(x => x.days <= 0).sort((a, b) => b.days - a.days);
  const card = (x, fut) => { const n = Math.abs(x.days); const an = !fut && x.yearly ? nextAnniversary(x.d) : null;
    return `<div class="tm ${fut ? 'fut' : 'past'}" data-act="editTime" data-id="${x.id}"><div class="tm-top"><span class="tm-emoji">${esc(x.emoji || (fut ? '⏳' : '🌱'))}</span><span class="small faint">${longDate(x.d)} ${x.d.getFullYear()}</span></div>
      <div class="tm-num">${n.toLocaleString()}</div><div class="small muted">${n === 0 ? 'today' : fut ? (n === 1 ? 'day to go' : 'days to go') : (n === 1 ? 'day lived' : 'days lived')}</div>
      <div class="tm-title">${esc(x.title)}</div><div class="small faint">${n === 0 ? 'Today' : fut ? timeBreakdown(t, x.d) + ' left' : timeBreakdown(x.d, t)}${an ? ` · ${an.days === 0 ? `${an.years} years today 🎉` : `${an.years} years in ${an.days} days`}` : ''}</div>${x.note ? `<div class="small" style="margin-top:6px">${esc(x.note)}</div>` : ''}</div>`; };
  return head('Times', 'Every day counts', 'Add dates that matter. Past dates count the days since, future dates count down.', '<button class="btn primary" data-act="newTime">+ Add a date</button>')
    + `<h2 class="sec-title">Days to live for <span class="faint small">${future.length}</span></h2><div class="tm-grid">${future.map(x => card(x, true)).join('') || '<div class="empty">Add something you are looking forward to.</div>'}</div>
    <h2 class="sec-title">Days that are lived <span class="faint small">${past.length}</span></h2><div class="tm-grid">${past.map(x => card(x, false)).join('') || '<div class="empty">Add a date that changed your life, like a birthday, a wedding or a first day.</div>'}</div>`;
};
ACT.newTime = () => timeModal(null);
ACT.editTime = el => timeModal(state.times.find(x => x.id === el.dataset.id));
function timeModal(x) {
  const isNew = !x; x = x || { id: uid(), title: '', date: todayKey(), emoji: '', note: '', yearly: false };
  modal(`<h2>${isNew ? 'Add a date' : 'Edit date'}</h2><div class="stack"><div class="row"><input class="input" id="te" value="${esc(x.emoji || '')}" placeholder="🙂" style="width:64px;text-align:center"><input class="input" id="tt" placeholder="e.g. My birthday, Our wedding, Lisbon trip" value="${esc(x.title)}"></div>
    <input class="input" id="td" type="date" value="${x.date}"><input class="input" id="tn" placeholder="A note (optional)" value="${esc(x.note || '')}">
    <label class="row small"><input type="checkbox" id="ty" ${x.yearly ? 'checked' : ''}> It comes back every year (show the next anniversary)</label></div>
    <div class="foot">${isNew ? '' : '<button class="btn danger" id="rm" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = () => { const t = val(m, '#tt'); if (!t) return $('#tt', m).focus(); Object.assign(x, { title: t, date: val(m, '#td') || todayKey(), emoji: val(m, '#te'), note: val(m, '#tn'), yearly: $('#ty', m).checked }); if (isNew) state.times.push(x); save(); closeModal(); render(); };
    if ($('#rm', m)) $('#rm', m).onclick = () => { state.times = state.times.filter(y => y !== x); save(); closeModal(); render(); };
  });
}
function timesCard() {
  const t = parseDk(todayKey()); const y = t.getFullYear(); const yp = (Date.now() - new Date(y, 0, 1)) / (new Date(y + 1, 0, 1) - new Date(y, 0, 1));
  const fut = state.times.map(x => ({ ...x, days: Math.round((parseDk(x.date) - t) / 864e5) })).filter(x => x.days > 0).sort((a, b) => a.days - b.days).slice(0, 4);
  return `<section class="card span-4" id="cdCard"><div class="card-head"><div><h2>Days to live for</h2><div class="card-sub">${y} is ${Math.round(yp * 100)}% done</div></div><div class="right"><button class="icon-btn" data-act="newTime" title="Add a date">${icon('plus')}</button><button class="icon-btn" data-act="nav" data-to="times" title="Open Times">${icon('arrow')}</button></div></div>
    <div class="bar" style="margin-bottom:12px"><i style="width:${yp * 100}%;background:linear-gradient(90deg,#f2a65a,#d0567f)"></i></div>
    ${fut.map(c => `<div class="exp" data-act="editTime" data-id="${c.id}" style="cursor:pointer"><span style="font-size:18px">${esc(c.emoji || '⏳')}</span><div>${esc(c.title)}<div class="small faint">${longDate(parseDk(c.date))}</div></div><span class="amt"><b class="serif" style="font-size:24px;font-weight:400">${c.days}</b> <span class="small faint">${c.days === 1 ? 'day' : 'days'}</span></span></div>`).join('') || '<div class="empty">Add something to look forward to.</div>'}</section>`;
}

/* ================= Mood and energy: month charts and the year in review ================= */
function moodSeries(y, m) { const dim = new Date(y, m + 1, 0).getDate(); return Array.from({ length: dim }, (_, i) => { const k = dk(new Date(y, m, i + 1)); const v = state.mood[k]; return { k, day: i + 1, mood: v && v.mood != null ? v.mood : null, energy: v && v.mood != null || (v && v.mind) ? v.energy : null }; }); }
function moodChart(series, H = 150) {
  const W = 620, L = 64, R = 10, T = 10, B = 22, n = series.length; const x = i => L + i / Math.max(1, n - 1) * (W - L - R), y = v => T + (1 - v / 4) * (H - T - B);
  const grid = MOODS.map((mo, i) => `<line x1="${L}" x2="${W - R}" y1="${y(i)}" y2="${y(i)}" class="grid"/><text x="${L - 8}" y="${y(i) + 4}" text-anchor="end" class="axis">${mo}</text>`).join('');
  let path = '', pen = false; series.forEach((s, i) => { if (s.mood == null) { pen = false; return; } path += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s.mood).toFixed(1)} `; pen = true; });
  const dots = series.map((s, i) => s.mood == null ? '' : `<circle cx="${x(i)}" cy="${y(s.mood)}" r="5" style="fill:${MOOD_TINT[s.mood]}" class="ring2" data-tip="${s.day}: ${MOODS[s.mood]}${s.energy != null ? ` · energy ${s.energy}%` : ''}"/>`).join('');
  const xt = [0, 7, 14, 21, n - 1].map(i => `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" class="axis">${i + 1}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${grid}${xt}<path d="${path}" class="line" style="stroke:var(--ink3);stroke-width:1.5"/>${dots}</svg>`;
}
function energyChart(series, H = 130) {
  const W = 620, L = 64, R = 10, T = 10, B = 22, n = series.length; const x = i => L + i / Math.max(1, n - 1) * (W - L - R), y = v => T + (1 - v / 100) * (H - T - B);
  const grid = [0, 50, 100].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}%</text>`).join('');
  const bw = (W - L - R) / n * .6;
  const bars = series.map((s, i) => s.energy == null ? '' : `<rect x="${x(i) - bw / 2}" y="${y(s.energy)}" width="${bw}" height="${Math.max(1, y(0) - y(s.energy))}" rx="3" style="fill:var(--s7)" data-tip="${s.day}: energy ${s.energy}%"/>`).join('');
  const xt = [0, 7, 14, 21, n - 1].map(i => `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" class="axis">${i + 1}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${grid}${xt}${bars}</svg>`;
}
function moodMonthCard() {
  const n = new Date(); const s = moodSeries(n.getFullYear(), n.getMonth()).filter(x => x.day <= n.getDate());
  const ms = s.filter(x => x.mood != null); const avg = ms.length ? ms.reduce((a, b) => a + b.mood, 0) / ms.length : null;
  return `<section class="card span-4"><div class="card-head"><div><h2>Mood this month</h2><div class="card-sub">${ms.length} check-ins${avg != null ? ` · mostly ${MOODS[Math.round(avg)].toLowerCase()}` : ''}</div></div><div class="right"><button class="icon-btn" data-act="nav" data-to="review" title="Year in review">${icon('arrow')}</button></div></div>
    <div class="mood-strip">${s.map(x => `<i data-tip="${x.day} ${MON[n.getMonth()]}: ${x.mood != null ? MOODS[x.mood] + (x.energy != null ? ` · energy ${x.energy}%` : '') : 'no check-in'}" style="background:${x.mood != null ? MOOD_TINT[x.mood] : 'var(--empty)'};height:${((x.energy != null ? 20 + x.energy * .5 : 14) / 70 * 100).toFixed(1)}%"></i>`).join('')}</div>
    <div class="row small faint" style="gap:4px;margin-top:10px">${MOOD_TINT.map((c, i) => `<i class="dot" style="background:${c}" title="${MOODS[i]}"></i>`).join('')} rough → great · taller = more energy</div></section>`;
}
let reviewYear = null, reviewMonth = null;
PAGES.review = () => {
  const now = new Date(); const Y = reviewYear || now.getFullYear(); const M = reviewMonth ?? (Y === now.getFullYear() ? now.getMonth() : 11);
  const ys = String(Y); const moodKeys = Object.keys(state.mood).filter(k => k.startsWith(ys) && state.mood[k] && state.mood[k].mood != null);
  const months = Array.from({ length: 12 }, (_, m) => { const s = moodSeries(Y, m).filter(x => x.mood != null); const e = s.filter(x => x.energy != null); return { m, n: s.length, mood: s.length ? s.reduce((a, b) => a + b.mood, 0) / s.length : null, energy: e.length ? e.reduce((a, b) => a + b.energy, 0) / e.length : null }; });
  const best = months.filter(x => x.n >= 3).sort((a, b) => b.mood - a.mood)[0];
  const pixels = Array.from({ length: 12 }, (_, m) => { const dim = new Date(Y, m + 1, 0).getDate(); return `<div class="px-row"><span class="px-m">${MON[m][0]}</span>${Array.from({ length: 31 }, (_, d) => { if (d >= dim) return '<i class="px-none"></i>'; const k = dk(new Date(Y, m, d + 1)); const v = state.mood[k]; const mo = v && v.mood != null ? v.mood : null; return `<i data-tip="${d + 1} ${MON[m]}: ${mo != null ? MOODS[mo] + (v.energy != null ? ` · energy ${v.energy}%` : '') : k > todayKey() ? '' : 'no check-in'}" style="background:${mo != null ? MOOD_TINT[mo] : 'var(--empty)'}"></i>`; }).join('')}</div>`; }).join('');
  const habitDays = Object.entries(state.log).filter(([k]) => k.startsWith(ys)).reduce((a, [, l]) => a + state.habits.filter(h => (l[h.id] || 0) >= (h.target || 1)).length, 0);
  const tile = (n, l) => `<div style="flex:1;min-width:120px"><div class="serif" style="font-size:30px">${n}</div><div class="small faint">${l}</div></div>`;
  const ser = moodSeries(Y, M);
  const goods = moodKeys.flatMap(k => (state.mood[k].good || []).filter(Boolean).map(g => ({ k, g }))).slice(-12).reverse();
  return head('Year in review', `${Y}, in moods and moments`, 'Every check-in is saved here, so the year tells its own story.', `<button class="icon-btn" data-act="revY" data-d="-1">${icon('chevL')}</button><button class="btn" data-act="revY" data-d="0">${now.getFullYear()}</button><button class="icon-btn" data-act="revY" data-d="1">${icon('chevR')}</button>`)
    + `<div class="today-grid">
    <section class="card span-12"><div class="row wrap" style="gap:18px">${tile(moodKeys.length, 'mood check-ins')}${tile(best ? MON_LONG[best.m] : '–', 'happiest month')}${tile(habitDays.toLocaleString(), 'habits completed')}${tile(state.forest.items.filter(i => i.date.startsWith(ys)).length, 'trees and animals')}${tile(state.books.filter(b => b.status === 'done' && (b.finished || '').startsWith(ys)).length, 'books finished')}${tile(state.bucket.filter(b => b.done && (b.doneDate || '').startsWith(ys)).length, 'bucket list dreams done')}${tile(money(state.expenses.filter(e => e.date.startsWith(ys)).reduce((a, e) => a + Number(e.amount), 0), 0), 'spent')}</div></section>
    <section class="card span-8"><div class="card-head"><div><h2>Year in pixels</h2><div class="card-sub">One square per day, coloured by mood</div></div></div><div class="pixels">${pixels}</div>
      <div class="row small faint" style="gap:6px;margin-top:12px">${MOOD_TINT.map((c, i) => `<span class="row" style="gap:4px"><i class="dot" style="background:${c}"></i>${MOODS[i]}</span>`).join('')}</div></section>
    <section class="card span-4"><div class="card-head"><div><h2>Month by month</h2><div class="card-sub">Average mood and energy</div></div></div>
      <table class="mm-table"><thead><tr><th></th><th>Mood</th><th>Energy</th><th>Days</th></tr></thead><tbody>${months.map(x => `<tr data-act="revM" data-m="${x.m}" class="${x.m === M ? 'on' : ''}"><td>${MON[x.m]}</td><td>${x.mood != null ? `<span class="row" style="gap:6px"><i class="dot" style="background:${MOOD_TINT[Math.round(x.mood)]}"></i>${MOODS[Math.round(x.mood)]}</span>` : '<span class="faint">–</span>'}</td><td>${x.energy != null ? `<span class="mini-bar"><i style="width:${x.energy}%"></i></span> ${Math.round(x.energy)}%` : '<span class="faint">–</span>'}</td><td class="faint">${x.n || ''}</td></tr>`).join('')}</tbody></table></section>
    <section class="card span-6"><div class="card-head"><div><h2>Mood in ${MON_LONG[M]}</h2><div class="card-sub">Each dot is a day</div></div><div class="right"><button class="icon-btn" data-act="revMd" data-d="-1">${icon('chevL')}</button><button class="icon-btn" data-act="revMd" data-d="1">${icon('chevR')}</button></div></div>${moodChart(ser)}</section>
    <section class="card span-6"><div class="card-head"><div><h2>Energy in ${MON_LONG[M]}</h2><div class="card-sub">How charged you felt, 0 to 100%</div></div></div>${energyChart(ser)}</section>
    <section class="card span-12"><div class="card-head"><div><h2>Good things you wrote down</h2><div class="card-sub">From your journal</div></div></div>${goods.length ? `<div class="goods">${goods.map(x => `<div class="good"><span class="small faint">${parseDk(x.k).getDate()} ${MON[parseDk(x.k).getMonth()]}</span>${esc(x.g)}</div>`).join('')}</div>` : '<div class="empty">Write three good things in the journal and they collect here.</div>'}</section>
  </div>`;
};
ACT.revY = el => { const d = Number(el.dataset.d); const n = new Date().getFullYear(); reviewYear = d === 0 ? null : (reviewYear || n) + d; reviewMonth = null; render(); };
ACT.revM = el => { reviewMonth = Number(el.dataset.m); render(); };
ACT.revMd = el => { const now = new Date(); const Y = reviewYear || now.getFullYear(); const cur = reviewMonth ?? (Y === now.getFullYear() ? now.getMonth() : 11); reviewMonth = clamp(cur + Number(el.dataset.d), 0, 11); render(); };
