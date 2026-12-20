'use strict';
/* Bloom Planner: state, helpers, router, modals. Everything is saved in this computer's localStorage. */

const STORE_KEY = 'bloom.planner.v1';
const AREAS = [
  { id: 'Body', color: '#e07a8f' }, { id: 'Mind', color: '#8f86d6' }, { id: 'Work', color: '#6f93c4' },
  { id: 'Relationships', color: '#f0a06b' }, { id: 'Money', color: '#7fb07a' }, { id: 'Growth', color: '#d9a43c' },
  { id: 'Home', color: '#b98a6a' }, { id: 'Fun', color: '#d77fb6' },
];
const AREA_COLOR = Object.fromEntries(AREAS.map(a => [a.id, a.color]));
const HABIT_COLORS = {
  blue: ['#dfe9f6', '#c4d8f0'], peach: ['#f9e0d6', '#f3cab9'], lavender: ['#e6dff6', '#d0c4ef'], sage: ['#e0ebdf', '#c8ddc5'],
  sand: ['#f3e7d7', '#e8d2b6'], pink: ['#f8dee7', '#f0c5d4'], mint: ['#dbefe9', '#c1e2d8'], butter: ['#f7eecf', '#efdea6'],
};
const EVENT_COLORS = ['#a35a4a', '#5f7aa6', '#b5786a', '#7d8f5a', '#8a6aa6', '#c08a3e', '#4f8a8a', '#c4577a'];
const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
const MOOD_TINT = ['#5b7fbf', '#9db4dc', '#cfc9c5', '#f0ad86', '#e0784a']; // diverging: rough (blue) → okay (grey) → great (orange)

/* ---------- small helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad = n => String(n).padStart(2, '0');
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDk = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => dk(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = d => `${DOW_LONG[d.getDay()]} ${d.getDate()} ${MON_LONG[d.getMonth()]}`;
const t2m = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const fmtTime = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return m ? `${h}:${pad(m)} ${ap}` : `${h} ${ap}`; };
const money = (v, dec = 2) => (state.settings.currency || '$') + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const rng = seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const ago = ts => { const s = (Date.now() - ts) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; return `${Math.floor(s / 86400)} d ago`; };

/* ---------- state ---------- */
function defaultHabits() {
  const H = (id, name, icon, color, area, kind, target, unit) => ({ id, name, icon, color, area, kind, target, unit });
  return [
    H('water', 'Drink water', 'drop', 'blue', 'Body', 'water', 8, 'glasses'),
    H('gym', 'Gym / workout', 'dumbbell', 'peach', 'Body', 'timer', 45, 'min'),
    H('sleep', 'Sleep', 'moon', 'lavender', 'Body', 'sleep', 8, 'hours'),
    H('meditate', 'Meditation', 'leaf', 'sage', 'Mind', 'timer', 10, 'min'),
    H('read', 'Read', 'book', 'sand', 'Mind', 'count', 20, 'pages'),
    H('deep', 'Deep work', 'target', 'blue', 'Work', 'timer', 120, 'min'),
    H('skinam', 'Skincare AM', 'sun', 'peach', 'Body', 'check', 1, ''),
    H('skinpm', 'Skincare PM', 'moon', 'lavender', 'Body', 'check', 1, ''),
    H('nospend', 'No-spend day', 'coin', 'sage', 'Money', 'check', 1, ''),
    H('family', 'Call family', 'phone', 'pink', 'Relationships', 'check', 1, ''),
    H('walk', 'Walk outside', 'shoe', 'mint', 'Body', 'count', 6000, 'steps'),
    H('lang', 'Learn a language', 'chat', 'butter', 'Growth', 'timer', 15, 'min'),
    H('clean', 'Clean 10 minutes', 'spark', 'mint', 'Home', 'check', 1, ''),
    H('plants', 'Water plants', 'sprout', 'sage', 'Home', 'check', 1, ''),
  ];
}
function blankState() {
  return {
    version: 1, created: Date.now(), name: '', onboarded: false,
    settings: { currency: '$', waterGoal: 8, sleepGoal: 8, bookGoal: 24, collapsed: false, forestGoal: 80, seasons: true, theme: 'auto', font: 'soft' },
    habits: defaultHabits(), log: {}, mood: {}, tasks: [], events: [], goals: [], books: [],
    expenses: [], budgets: defaultCats(),
    vision: [], notes: [], dashNote: null, resets: {}, areaScores: Object.fromEntries(AREAS.map(a => [a.id, 6])),
    forest: { items: [], claims: {} }, wx: { units: 'fahrenheit' }, gcal: { cals: [] }, spotify: { links: [], cur: 0 },
    photos: [], photoIdx: 0, album: [], albumIdx: 0, moneyIn: [], countdowns: [], intent: {}, times: [], bucket: [],
    accounts: [{ id: 'credit', name: 'Credit card', type: 'card', last4: '' }, { id: 'debit', name: 'Debit card', type: 'card', last4: '' }, { id: 'cash', name: 'Cash', type: 'cash', last4: '' }],
    trophies: {}, resetItems: ['Clear inboxes and desktop', 'Review last week\'s calendar', 'Plan the week ahead', 'Check money and budgets', 'Meal plan and groceries', 'Tidy your space', 'Laundry and fresh sheets', 'Pick 3 priorities'],
  };
}
let state;
function load() {
  try { state = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { state = null; }
  const base = blankState();
  if (!state) state = base;
  for (const k of Object.keys(base)) if (state[k] === undefined) state[k] = base[k];
  state.settings = { ...base.settings, ...state.settings };
  for (const k of ['forest', 'wx', 'gcal', 'spotify']) state[k] = { ...base[k], ...state[k] };
  migrate();
}
/* Jakir's categories, most essential first: fixed costs, then needs, then wants */
function defaultCats() {
  return [['rent', 'Rent', '🏠'], ['utility', 'Utility', '💡'], ['grocery', 'Grocery', '🛒'], ['transport', 'Transport', '🚌'], ['academic', 'Academic', '🎓'],
    ['family', 'Family', '👨‍👩‍👧'], ['savings', 'Savings', '🏦'], ['subs', 'Subscriptions', '📺'], ['food', 'Food/Beverage', '🍜'], ['snacks', 'Snacks', '🍿'],
    ['shop', 'Shopping', '🛍️'], ['gadgets', 'Gadgets', '💻'], ['fun', 'Fun', '🎬'], ['misc', 'MISC', '📦']].map(([id, name, icon]) => ({ id, name, icon, limit: 0 }));
}
function migrate() {
  // 1.3: the six starter categories become Jakir's list; expenses move to the closest new one, budgets carry over
  if (!state.settings.cats2) {
    state.settings.cats2 = true;
    const OLD = { bills: 'utility', food: 'food', shop: 'shop', fun: 'fun', transport: 'transport', health: 'misc' };
    const old = state.budgets || []; const fresh = defaultCats();
    for (const b of old) { const to = OLD[b.id]; const nb = to && fresh.find(f => f.id === to); if (nb && b.limit) nb.limit = (nb.limit || 0) + Number(b.limit); }
    const custom = old.filter(b => !OLD[b.id] && !fresh.some(f => f.id === b.id));
    (state.expenses || []).forEach(e => { if (OLD[e.cat]) e.cat = OLD[e.cat]; });
    state.budgets = fresh.concat(custom);
  }
  // 1.1 → 1.2: one Google Calendar link becomes a list; countdowns move to Times
  if (state.gcal.url) { state.gcal.cals = [{ id: 'g1', name: 'Google', url: state.gcal.url, color: '#4f8a8a', events: (state.gcal.events || []).map(e => ({ ...e, id: 'gg1' + e.id })), at: state.gcal.at || 0, err: '' }]; delete state.gcal.url; delete state.gcal.events; }
  if (!state.gcal.cals) state.gcal.cals = [];
  if (state.countdowns && state.countdowns.length) { state.times = [...(state.times || []), ...state.countdowns.map(c => ({ id: c.id, title: c.title, date: c.date, emoji: c.emoji, note: '', yearly: false }))]; state.countdowns = []; }
}
let saveTimer;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
function saveNow() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { toast('Could not save', 'Storage is full. Remove some vision board photos.', '⚠️'); }
}
window.addEventListener('beforeunload', saveNow);

/* ---------- habit values ---------- */
function dayLog(key) { return state.log[key] || (state.log[key] = {}); }
function hval(h, key = viewDay) {
  let v = (state.log[key] || {})[h.id] || 0;
  if (timer && timer.id === h.id && key === todayKey()) v += (Date.now() - timer.start) / 60000;
  return v;
}
function hdone(h, key = viewDay) { return hval(h, key) >= (h.target || 1); }
function hpct(h, key = viewDay) { return clamp(hval(h, key) / (h.target || 1), 0, 1); }
function dayScore(key) { const hs = state.habits; if (!hs.length) return 0; return hs.filter(h => hdone(h, key)).length / hs.length; }
function streak(h) {
  let d = new Date(); let n = 0;
  if (!hdone(h, dk(d))) d = addDays(d, -1);
  while (hdone(h, dk(d)) && n < 2000) { n++; d = addDays(d, -1); }
  return n;
}
function overallStreak() {
  let d = new Date(); let n = 0;
  if (dayScore(dk(d)) < .5) d = addDays(d, -1);
  while (dayScore(dk(d)) >= .5 && n < 5000) { n++; d = addDays(d, -1); }
  return n;
}
function setH(h, v, key = viewDay) {
  const before = hdone(h, key);
  dayLog(key)[h.id] = Math.max(0, Math.round(v * 100) / 100);
  if (!before && hdone(h, key)) { gainFx(h); }
  save(); checkTrophies();
}

/* ---------- events (with simple repeats) ---------- */
function eventsOn(key) {
  const d = parseDk(key); const wd = d.getDay();
  const g = gcalEvents(key);
  return state.events.filter(e => {
    if (e.date === key) return true;
    if (!e.repeat || e.repeat === 'none' || e.date > key) return false;
    if ((e.skip || []).includes(key)) return false;
    if (e.repeat === 'daily') return true;
    if (e.repeat === 'weekdays') return wd >= 1 && wd <= 5;
    if (e.repeat === 'weekly') return parseDk(e.date).getDay() === wd;
    return false;
  }).concat(g).sort((a, b) => t2m(a.start) - t2m(b.start));
}

/* ---------- XP, levels, trophies ---------- */
function xp() {
  let x = 0;
  for (const [, l] of Object.entries(state.log)) for (const h of state.habits) { const v = l[h.id] || 0; if (v >= (h.target || 1)) x += 10; }
  x += Object.values(state.mood).filter(m => m && (m.mood != null || m.mind)).length * 15;
  x += state.books.filter(b => b.status === 'done').length * 50;
  x += state.tasks.filter(t => t.done).length * 5;
  x += state.goals.reduce((a, g) => a + (g.steps || []).filter(s => s.done).length * 20, 0);
  return x;
}
const levelOf = x => 1 + Math.floor(Math.sqrt(x / 60));
const xpForLevel = l => 60 * (l - 1) * (l - 1);
const TROPHIES = [
  ['first', 'First bloom', 'Finish your first habit', () => Object.values(state.log).some(l => state.habits.some(h => (l[h.id] || 0) >= (h.target || 1)))],
  ['full', 'Full meadow', 'Finish every habit in one day', () => Object.keys(state.log).some(k => dayScore(k) === 1)],
  ['hydrated', 'Hydrated', 'Drink all your water in a day', () => Object.values(state.log).some(l => (l.water || 0) >= state.settings.waterGoal)],
  ['streak7', 'One good week', 'Keep a 7 day streak', () => overallStreak() >= 7],
  ['book', 'Bookworm', 'Finish a book', () => state.books.some(b => b.status === 'done')],
  ['journal7', 'Dear diary', 'Write 7 journal entries', () => Object.values(state.mood).filter(m => m && m.mood != null).length >= 7],
  ['lvl5', 'Sapling', 'Reach level 5', () => levelOf(xp()) >= 5],
  ['lvl10', 'A whole forest', 'Reach level 10', () => levelOf(xp()) >= 10],
  ['tree', 'First tree', 'Plant your first tree', () => state.forest.items.some(i => i.kind === 'tree')],
  ['zoo', 'Wild side', 'Welcome an elephant, tiger or lion', () => state.forest.items.some(i => ['elephant', 'tiger', 'lion'].includes(i.type))],
  ['bucket', 'Dream big', 'Cross off a bucket list dream', () => state.bucket.some(b => b.done)],
  ['reset', 'Fresh start', 'Do a Sunday reset', () => Object.values(state.resets).some(r => Object.values(r.checks || {}).filter(Boolean).length >= 5)],
];
function checkTrophies(silent) {
  for (const [id, name, desc, test] of TROPHIES) {
    if (!state.trophies[id] && test()) {
      state.trophies[id] = Date.now();
      if (!silent) { toast(`Trophy unlocked: ${name}`, desc, '🏆'); confetti(); }
      save();
    }
  }
}

/* ---------- toasts and confetti ---------- */
function toast(title, sub = '', icon = '✨') {
  const box = $('#toasts');
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<div style="font-size:20px">${icon}</div><div><b>${esc(title)}</b><small>${esc(sub)}</small></div>`;
  box.appendChild(t); setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, 3600);
}
function confetti(x = innerWidth / 2, y = innerHeight / 3) {
  const cols = ['#e87c8f', '#8f86d6', '#f2a65a', '#e9c94f', '#7fb07a', '#6f93c4'];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cols[i % cols.length];
    const a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160;
    c.style.setProperty('--dx', Math.cos(a) * r + 'px'); c.style.setProperty('--dy', Math.sin(a) * r + 120 + 'px');
    document.body.appendChild(c); setTimeout(() => c.remove(), 1300);
  }
}
function gainFx(h) {
  if (viewDay === todayKey() && state.habits.every(x => hdone(x))) { toast('Everything is in bloom', 'Every habit done today. Lovely.', '🌸'); confetti(); }
}

/* ---------- modal ---------- */
function modal(html, onMount) {
  closeModal();
  const o = document.createElement('div'); o.className = 'overlay'; o.id = 'overlay';
  o.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  o.addEventListener('mousedown', e => { if (e.target === o) closeModal(); });
  document.body.appendChild(o);
  const first = o.querySelector('input:not([type=hidden]):not([type=file]), textarea'); if (first) setTimeout(() => first.focus(), 30);
  onMount && onMount(o.firstElementChild);
  return o.firstElementChild;
}
function closeModal() { const o = $('#overlay'); if (o) o.remove(); }
function confirmBox(text, yes) {
  modal(`<h2>Are you sure?</h2><p class="muted">${esc(text)}</p><div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="yes">Yes, do it</button></div>`,
    m => { $('#yes', m).onclick = () => { closeModal(); yes(); }; });
}
const val = (m, sel) => { const el = $(sel, m); return el ? el.value.trim() : ''; };

/* ---------- router ---------- */
let route = 'today';
let viewDay = todayKey();
const PAGES = {};
const NAV = [
  ['today', 'Today', 'home'], ['tracker', 'Habit tracker', 'grid'], ['calendar', 'Calendar', 'calendar'], ['goals', 'Goals', 'target'], ['journal', 'Journal', 'pen'],
  ['library', 'Library', 'book'], ['money', 'Money', 'wallet'], ['vision', 'Vision board', 'image'], ['notes', 'Notes', 'note'],
  ['bucket', 'Bucket list', 'flag'], ['times', 'Times', 'hourglass'], ['reset', 'Sunday reset', 'refresh'], ['review', 'Year in review', 'chart'], ['areas', 'Life areas', 'areas'],
];
function go(r, opts = {}) { route = r; if (r !== 'today') viewDay = todayKey(); render(); if (!opts.keepScroll) $('#main').scrollTop = 0; if (opts.anchor) setTimeout(() => { const el = document.getElementById(opts.anchor); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); }
function render() {
  renderSidebar();
  const fn = PAGES[route] || PAGES.today;
  const main = $('#main'); const st = main.scrollTop;
  main.innerHTML = `<div class="page" data-page="${route}">${fn()}</div>`;
  if (lastRoute === route) { main.firstElementChild.style.animation = 'none'; main.scrollTop = st; }
  lastRoute = route;
  (PAGES[route + '_mount'] || (() => { }))();
}
let lastRoute = null;
/* phone: a tab bar at the bottom; everything else lives in the slide-out menu */
const TABS = [['today', 'Today', 'home'], ['tracker', 'Habits', 'grid'], ['money', 'Money', 'wallet'], ['journal', 'Journal', 'pen']];
function renderTabbar() {
  let tb = $('#tabbar'); if (!tb) { tb = document.createElement('nav'); tb.id = 'tabbar'; tb.className = 'tabbar'; document.body.appendChild(tb); }
  const inTabs = TABS.some(t => t[0] === route);
  tb.innerHTML = TABS.map(([id, label, ic]) => `<button class="${route === id ? 'on' : ''}" data-act="nav" data-to="${id}">${icon(ICONS[ic] ? ic : 'star')}<span>${label}</span></button>`).join('')
    + `<button class="${inTabs ? '' : 'on'}" data-act="drawer">${icon('menu')}<span>More</span></button>`;
}
document.addEventListener('click', e => { if (document.body.classList.contains('drawer-open') && (e.target.closest('.sidebar [data-act=nav]') || e.target.classList.contains('drawer-scrim'))) document.body.classList.remove('drawer-open'); }, true);
function renderSidebar() {
  renderTabbar();
  const sb = $('#sidebar'); sb.classList.toggle('collapsed', !!state.settings.collapsed);
  const open = state.settings.areasOpen;
  sb.innerHTML = `
    <button class="collapse" data-act="collapse" title="Collapse">${icon('chevL2')}</button>
    <button class="quick" data-act="quickadd" title="Quick add (Ctrl+K)"><span class="plus">+</span><span class="label">Quick add</span><span class="kbd">Ctrl K</span></button>
    ${NAV.map(([id, label, ic]) => `
      <button class="nav-btn ${route === id ? 'active' : ''}" data-act="nav" data-to="${id}" title="${label}">
        <span class="ico">${icon(ic)}</span><span class="label">${label}</span>
        ${id === 'areas' ? `<span class="chev label" style="margin-left:auto;color:var(--ink3)" data-act="areasToggle">${icon(open ? 'chevU' : 'chevD')}</span>` : ''}
      </button>`).join('')}
    ${open ? `<div class="areas-sub">${AREAS.map(a => `<button data-act="area" data-area="${a.id}"><i class="dot" style="background:${a.color}"></i>${a.id}</button>`).join('')}</div>` : ''}
    <div class="spacer"></div>
    <button class="nav-btn ${route === 'settings' ? 'active' : ''}" data-act="nav" data-to="settings" title="Settings"><span class="ico">${icon('gear')}</span><span class="label">Settings</span></button>
    <div class="side-theme label">${typeof themeSwitch === 'function' ? themeSwitch(true) : ''}</div>
    ${typeof syncPill === 'function' ? `<div class="label" style="padding:2px 8px">${syncPill()}</div>` : ''}
    <div class="label small faint" style="padding:6px 12px">Level ${levelOf(xp())} · ${Object.keys(state.trophies).length} trophies</div>`;
}

/* ---------- event delegation ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); e.stopPropagation(); fn(el, e);
});
ACT.close = () => closeModal();
ACT.nav = el => go(el.dataset.to);
ACT.collapse = () => { state.settings.collapsed = !state.settings.collapsed; save(); renderSidebar(); };
ACT.areasToggle = () => { state.settings.areasOpen = !state.settings.areasOpen; save(); renderSidebar(); };
ACT.area = el => go('areas', { anchor: 'area-' + el.dataset.area });
ACT.drawer = () => document.body.classList.toggle('drawer-open');
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openQuickAdd(); }
  if (e.key === 'Escape') closeModal();
});

/* ---------- icons (line icons, 24px grid) ---------- */
const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
  pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M4 21h16" opacity=".5"/>',
  book: '<path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 0 2 1h12"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  refresh: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  areas: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="12" cy="16" r="3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  chevL: '<path d="M15 6l-6 6 6 6"/>', chevR: '<path d="M9 6l6 6-6 6"/>', chevD: '<path d="M6 9l6 6 6-6"/>', chevU: '<path d="M6 15l6-6 6 6"/>',
  chevL2: '<path d="M12 6l-6 6 6 6M19 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrow: '<path d="M7 17L17 7M9 7h8v8"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', pin: '<path d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', spark: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19l8-8"/>', dumbbell: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.6-1 1.4-2.5 1.6-2.5.7-2.5 1.7 1 1.6 2.5 1.6 2.5-.5 2.5-1.5"/>',
  phone: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  shoe: '<path d="M3 16v-6l5 1 3 3 9 1a1 1 0 0 1 1 1v2H3z"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  sprout: '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 12c0-3 2-5 6-5 0 3-2 5-6 5z"/>', heart: '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', check: '<path d="M5 12l5 5 9-10"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 20h8"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 18v2h16v-2"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 18v2h16v-2"/>',
};
const HABIT_ICONS = ['drop', 'dumbbell', 'moon', 'leaf', 'book', 'target', 'sun', 'coin', 'phone', 'shoe', 'chat', 'spark', 'sprout', 'heart', 'music', 'pen', 'star'];
function icon(name, extra = '') { return `<svg viewBox="0 0 24 24" ${extra} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.star}</svg>`; }

/* ---------- light markdown for notes ---------- */
function md(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\W)\*(.+?)\*(?=\W|$)/g, '$1<i>$2</i>').replace(/-&gt;/g, '→').replace(/`(.+?)`/g, '<code>$1</code>');
  const out = []; let list = null;
  for (const raw of String(src || '').split('\n')) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^\s*[-*]\s+(\[( |x)\]\s+)?(.*)$/))) {
      if (list !== 'ul') { if (list) out.push(`</${list}>`); out.push('<ul>'); list = 'ul'; }
      out.push(`<li>${m[1] ? (m[2] === 'x' ? '☑ ' : '☐ ') : ''}${inline(m[3])}</li>`); continue;
    }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
      if (list !== 'ol') { if (list) out.push(`</${list}>`); out.push('<ol>'); list = 'ol'; }
      out.push(`<li>${inline(m[1])}</li>`); continue;
    }
    if (list) { out.push(`</${list}>`); list = null; }
    if ((m = line.match(/^#{1,3}\s+(.*)$/))) out.push(`<h3>${inline(m[1])}</h3>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push(`</${list}>`);
  return out.join('');
}

/* ---------- image resize for vision board ---------- */
function readImage(file, max = 900) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', .82));
      };
      img.onerror = rej; img.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

/* ---------- habit timer ---------- */
let timer = null; // { id, start }
let tickHandle = null;
function startTimer(h) {
  if (timer) stopTimer();
  timer = { id: h.id, start: Date.now() };
  tickHandle = setInterval(() => { if (route === 'today') updateHabitTiles(); }, 15000);
  toast(`${h.name} timer started`, 'Press pause when you finish.', '⏱️');
}
function stopTimer() {
  if (!timer) return;
  const h = state.habits.find(x => x.id === timer.id);
  const mins = (Date.now() - timer.start) / 60000;
  const t = timer; timer = null; clearInterval(tickHandle);
  if (h) { const before = hdone(h, todayKey()); dayLog(todayKey())[h.id] = Math.round(((state.log[todayKey()][h.id] || 0) + mins) * 100) / 100; if (!before && hdone(h, todayKey())) gainFx(h); save(); checkTrophies(); }
  return t;
}
