'use strict';
/* Bloom Planner: sync between the laptop app, iPhone and iPad through the user's own Supabase project.
   One private row per account (table bloom_state). Each device keeps the last synced copy (the "base")
   and does a three-way merge, so edits made on two devices between syncs are both kept. */

const SYNC_KEY = 'bloom.sync.v1';
const SYNC_TABLE = 'bloom_state';
// Device-only things that never travel: sidebar state, the weather cache, Google Calendar errors.
const LOCAL_ONLY = [['settings', 'collapsed'], ['wx', 'data'], ['wx', 'at']];

const SYNC = { busy: false, again: false, timer: null, status: 'off', err: '', at: 0 };
let syncCfg = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { return {}; } })();
function syncSaveCfg() { localStorage.setItem(SYNC_KEY, JSON.stringify(syncCfg)); }
function cloudUrl() { return (syncCfg.url || (window.BLOOM_CLOUD && BLOOM_CLOUD.url) || '').replace(/\/+$/, ''); }
function cloudKey() { return syncCfg.key || (window.BLOOM_CLOUD && BLOOM_CLOUD.key) || ''; }
function syncOn() { return !!(cloudUrl() && cloudKey() && syncCfg.session); }

/* ---------- stable JSON + three-way merge ---------- */
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const same = (a, b) => a === b || stable(a) === stable(b);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const byId = a => Array.isArray(a) && a.length > 0 && a.every(x => isObj(x) && x.id != null);
function merge3(base, local, remote) {
  if (same(local, remote)) return local;
  if (local === undefined) return base === undefined || !same(base, remote) ? remote : undefined; // deleted here, unless the other side edited it
  if (remote === undefined) return base === undefined || !same(base, local) ? local : undefined;
  if (base !== undefined && same(base, local)) return remote;
  if (base !== undefined && same(base, remote)) return local;
  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {}; const out = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const v = merge3(b[k], local[k], remote[k]); if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote) && (byId(local) || !local.length) && (byId(remote) || !remote.length)) {
    const bm = new Map((Array.isArray(base) ? base : []).filter(isObj).map(x => [String(x.id), x]));
    const lm = new Map(local.map(x => [String(x.id), x])), rm = new Map(remote.map(x => [String(x.id), x]));
    const order = [...lm.keys()];
    remote.forEach((x, i) => { const id = String(x.id); if (lm.has(id)) return; const prev = i > 0 ? String(remote[i - 1].id) : null; const at = prev ? order.indexOf(prev) : -1; order.splice(at + 1, 0, id); });
    const out = []; for (const id of order) { const v = merge3(bm.get(id), lm.get(id), rm.get(id)); if (v !== undefined) out.push(v); }
    return out;
  }
  return local; // both changed the same plain value: the edit on this device wins
}

/* ---------- what travels ---------- */
function syncPayload(s) {
  const c = JSON.parse(JSON.stringify(s));
  for (const [a, b] of LOCAL_ONLY) if (c[a]) delete c[a][b];
  for (const cal of (c.gcal && c.gcal.cals) || []) delete cal.err;
  return c;
}
function applyRemote(data) {
  const keep = {}; for (const [a, b] of LOCAL_ONLY) if (state[a] && state[a][b] !== undefined) (keep[a] = keep[a] || {})[b] = state[a][b];
  const errs = Object.fromEntries(((state.gcal && state.gcal.cals) || []).map(c => [c.id, c.err]));
  state = JSON.parse(JSON.stringify(data)); load2();
  for (const a of Object.keys(keep)) state[a] = { ...state[a], ...keep[a] };
  for (const c of state.gcal.cals || []) if (errs[c.id]) c.err = errs[c.id];
  saveLocal();
}

/* ---------- the base copy lives in IndexedDB (it can be a few MB with photos) ---------- */
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('bloom-sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function baseGet() { try { const db = await idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('base'); q.onsuccess = () => res(q.result ? JSON.parse(q.result) : undefined); q.onerror = () => res(undefined); }); } catch { return undefined; } }
async function baseSet(v) { try { const db = await idb(); await new Promise(res => { const t = db.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete('base') : t.objectStore('kv').put(JSON.stringify(v), 'base'); t.oncomplete = res; t.onerror = res; }); } catch { } }

/* ---------- Supabase over plain fetch (auth + one table) ---------- */
async function sbFetch(path, opt = {}, auth = true) {
  const headers = { apikey: cloudKey(), 'Content-Type': 'application/json', ...(opt.headers || {}) };
  if (auth) { await sbRefresh(); headers.Authorization = 'Bearer ' + syncCfg.session.access; }
  const r = await fetch(cloudUrl() + path, { ...opt, headers });
  const text = await r.text(); let body = null; try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!r.ok) {
    const msg = (body && (body.msg || body.message || body.error_description || body.error)) || ('HTTP ' + r.status);
    const e = new Error(msg); e.status = r.status; throw e;
  }
  return body;
}
function sbTake(b) { syncCfg.session = { access: b.access_token, refresh: b.refresh_token, exp: Date.now() + (b.expires_in || 3600) * 1000, user: b.user.id, email: b.user.email }; syncSaveCfg(); }
async function sbRefresh(force) {
  const s = syncCfg.session; if (!s) throw new Error('Not signed in');
  if (!force && s.exp - Date.now() > 60000) return;
  try { sbTake(await sbFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) }, false)); }
  catch (e) { if (e.status === 400 || e.status === 401) { syncCfg.session = null; syncSaveCfg(); throw new Error('Signed out. Please sign in again.'); } throw e; }
}
async function sbSignIn(email, password, create) {
  if (create) {
    const b = await sbFetch('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
    if (b && b.access_token) return sbTake(b);
    if (b && !b.access_token) throw new Error('Check your email to confirm the account, then sign in. (Or turn off "Confirm email" in Supabase.)');
  }
  sbTake(await sbFetch('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }, false));
}
const rowPath = q => `/rest/v1/${SYNC_TABLE}?user_id=eq.${syncCfg.session.user}${q || ''}`;

/* ---------- one sync round ---------- */
function syncBlocked() { return !!$('#overlay') || !!document.activeElement?.matches('input, textarea, select, [contenteditable]') || document.body.classList.contains('dragging'); }
async function syncNow(opts = {}) {
  if (!syncOn() || !navigator.onLine && !opts.force) return;
  if (SYNC.busy) { SYNC.again = true; return; }
  SYNC.busy = true; setSyncStatus('syncing');
  try {
    for (let round = 0; round < 4; round++) {
      saveLocal();
      const local = syncPayload(state);
      const head = await sbFetch(rowPath('&select=rev'));
      if (!head.length) { // first device: upload
        const ins = await sbFetch(`/rest/v1/${SYNC_TABLE}`, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ user_id: syncCfg.session.user, data: local, rev: 1 }) });
        syncCfg.rev = ins[0].rev; syncSaveCfg(); await baseSet(local); break;
      }
      const remoteRev = head[0].rev; let base = await baseGet();
      if (remoteRev === syncCfg.rev && base !== undefined) {
        if (same(base, local)) break; // nothing new anywhere
        const up = await sbFetch(rowPath(`&rev=eq.${remoteRev}`), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: local, rev: remoteRev + 1, updated_at: new Date().toISOString() }) });
        if (!up.length) continue; // someone else wrote first: go round again and merge
        syncCfg.rev = remoteRev + 1; syncSaveCfg(); await baseSet(local); break;
      }
      // the cloud moved on: pull, merge, push back what this device added
      if (syncBlocked() && !opts.force) { SYNC.again = true; break; } // wait until no dialog or typing is open
      const row = (await sbFetch(rowPath('&select=rev,data')))[0];
      if (base === undefined && !opts.joinMode) { SYNC.busy = false; return syncJoin(row); }
      let merged;
      if (opts.joinMode === 'cloud') merged = row.data; // this device takes the cloud copy as it is
      else merged = merge3(opts.joinMode === 'merge' ? {} : base, local, row.data);
      opts.joinMode = null;
      const changedHere = !same(merged, local);
      if (changedHere) { applyRemote(merged); if (!syncBlocked()) { applyTheme(); render(); } }
      if (!same(merged, row.data)) {
        const up = await sbFetch(rowPath(`&rev=eq.${row.rev}`), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: merged, rev: row.rev + 1, updated_at: new Date().toISOString() }) });
        if (!up.length) { await baseSet(row.data); syncCfg.rev = row.rev; syncSaveCfg(); continue; }
        syncCfg.rev = row.rev + 1;
      } else syncCfg.rev = row.rev;
      syncSaveCfg(); await baseSet(merged); break;
    }
    SYNC.at = Date.now(); SYNC.err = ''; setSyncStatus('ok');
  } catch (e) {
    SYNC.err = String(e.message || e); setSyncStatus(syncCfg.session ? 'error' : 'off');
    if (opts.loud) toast('Sync problem', SYNC.err, '⚠️');
  } finally {
    SYNC.busy = false;
    if (SYNC.again) { SYNC.again = false; clearTimeout(SYNC.timer); SYNC.timer = setTimeout(syncNow, 4000); }
  }
}
function syncJoin(row) {
  const hasData = (state.habits || []).length && (Object.keys(state.log || {}).length > 2 || (state.expenses || []).length || (state.notes || []).length);
  if (!hasData || !state.onboarded) return syncNow({ joinMode: 'cloud', force: true });
  modal(`<h2>Your cloud data</h2><p class="muted">Your account already has Bloom data from another device, and this device has its own data too.</p>
    <div class="stack"><button class="btn primary" id="useCloud">Use the cloud data (recommended)</button><button class="btn" id="mergeBoth">Merge this device's data into it</button></div>
    <p class="small faint">Merging keeps habits, entries and notes from both. Where both have the same setting, this device's wins.</p>`, m => {
    $('#useCloud', m).onclick = () => { closeModal(); syncNow({ joinMode: 'cloud', force: true, loud: true }); };
    $('#mergeBoth', m).onclick = () => { closeModal(); syncNow({ joinMode: 'merge', force: true, loud: true }); };
  });
}

/* ---------- when to sync ---------- */
let syncDebounce;
function syncSoon() { if (!syncOn()) return; clearTimeout(syncDebounce); syncDebounce = setTimeout(syncNow, 2500); }
const saveLocal = saveNow;
saveNow = function () { saveLocal(); syncSoon(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); else if (syncOn()) syncNow(); });
window.addEventListener('focus', () => syncNow());
window.addEventListener('online', () => syncNow());
setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60 * 1000);
document.addEventListener('focusout', () => { if (SYNC.again) setTimeout(syncNow, 800); });

/* ---------- status + UI ---------- */
function setSyncStatus(s) { SYNC.status = s; const el = $('#syncPill'); if (el) el.outerHTML = syncPill(); }
function syncPill() {
  if (!syncOn()) return `<button class="sync-pill off" id="syncPill" data-act="nav" data-to="settings" data-anchor="syncCard">☁︎ Sync off</button>`;
  const t = SYNC.status === 'syncing' ? 'Syncing…' : SYNC.status === 'error' ? 'Sync problem' : SYNC.at ? 'Synced ' + ago(SYNC.at) : 'Synced';
  return `<button class="sync-pill ${SYNC.status}" id="syncPill" data-act="syncNow" title="${esc(SYNC.err || 'Sync now')}">☁︎ ${t}</button>`;
}
ACT.syncNow = () => syncNow({ loud: true, force: true });
function syncCard() {
  const s = syncCfg.session; const needKeys = !(window.BLOOM_CLOUD && BLOOM_CLOUD.url);
  if (s) return `<section class="card span-6" id="syncCard" style="display:flex;flex-direction:column;gap:10px"><h2>Sync</h2>
    <div class="small muted">Signed in as <b>${esc(s.email)}</b>. Your laptop, iPhone and iPad share the same data.</div>
    <div class="small ${SYNC.status === 'error' ? '' : 'faint'}">${SYNC.status === 'error' ? '⚠️ ' + esc(SYNC.err) : SYNC.at ? 'Last synced ' + ago(SYNC.at) : 'Not synced yet'}</div>
    <div class="row wrap"><button class="btn primary" data-act="syncNow">Sync now</button><button class="btn" data-act="syncOut">Sign out</button></div></section>`;
  return `<section class="card span-6" id="syncCard" style="display:flex;flex-direction:column;gap:10px"><h2>Sync</h2>
    <div class="small muted">Sign in to share your data between the laptop app, your iPhone and iPad.</div>
    <form class="stack" data-form="syncIn">
      ${needKeys ? `<input class="input" name="url" placeholder="Supabase project URL" value="${esc(syncCfg.url || '')}"><input class="input" name="key" placeholder="Publishable key" value="${esc(syncCfg.key || '')}">` : ''}
      <input class="input" name="email" type="email" autocomplete="username" placeholder="Email">
      <input class="input" name="pw" type="password" autocomplete="current-password" placeholder="Password (8+ characters)">
      <div class="row wrap"><button class="btn primary" name="go" value="in">Sign in</button><button class="btn" name="go" value="up">Create account</button></div>
    </form></section>`;
}
FORMS.syncIn = async (f, e) => {
  const fd = new FormData(f); const create = (e && e.submitter && e.submitter.value) === 'up';
  if (fd.get('url') !== null) { syncCfg.url = String(fd.get('url')).trim(); syncCfg.key = String(fd.get('key')).trim(); syncSaveCfg(); }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(cloudUrl()) && !/^http:\/\/127\.0\.0\.1:\d+$/.test(cloudUrl())) return toast('Check the project URL', 'It looks like https://abcd1234.supabase.co', '⚠️');
  const email = String(fd.get('email')).trim(), pw = String(fd.get('pw'));
  if (!email || pw.length < 8) return toast('Email and a password of 8+ characters', '', '⚠️');
  try {
    await sbSignIn(email, pw, create); syncCfg.rev = 0; syncSaveCfg(); await baseSet(undefined);
    toast('Signed in', 'Syncing your planner…', '☁︎'); render(); await syncNow({ loud: true, force: true }); render();
  } catch (err) { toast(create ? 'Could not create the account' : 'Could not sign in', String(err.message || err), '⚠️'); }
};
ACT.syncOut = () => confirmBox('Sign out of sync on this device? Your data stays here; it just stops syncing.', async () => {
  try { await sbFetch('/auth/v1/logout', { method: 'POST' }); } catch { }
  syncCfg.session = null; syncCfg.rev = 0; syncSaveCfg(); await baseSet(undefined); render();
});
function syncInit() { if (syncOn()) syncNow(); }
