'use strict';
/* Bloom Planner: the Music card as a remote for the Spotify app (desktop app only, Spotify Premium).
   Full songs play in Spotify itself; this card shows what's playing and controls it.
   Without a connection the card keeps the old Spotify preview player. */

const SP = { ok: false, checked: false, st: null, lists: null, err: '', at: 0, busy: false, dragVol: false, timer: null, tick: null };
const spBridge = () => (window.bloomAPI && window.bloomAPI.spotify) || spWeb();
/* On the web (iPhone, iPad, any browser) the page signs in itself with the same PKCE flow:
   it goes to Spotify, Spotify sends you back here with a code, and the tokens stay in this browser only. */
const SPW_KEY = 'bloom.spotify.web', SPW_CID = 'bloom.spotify.cid', SPW_PEND = 'bloom.spotify.pending';
const SPW_SCOPES = 'user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-read-collaborative';
const SPW_ALLOWED = [
  ['GET', /^\/v1\/me$/], ['GET', /^\/v1\/me\/player(\/devices|\/currently-playing|\/queue)?(\?[\w=&%.-]*)?$/],
  ['PUT', /^\/v1\/me\/player(\/(play|pause|seek|volume|shuffle|repeat))?(\?[\w=&%.:,-]*)?$/], ['POST', /^\/v1\/me\/player\/(next|previous)(\?[\w=&%.-]*)?$/],
  ['GET', /^\/v1\/me\/playlists(\?[\w=&%.-]*)?$/],
];
const spwRedirect = () => location.origin + location.pathname.replace(/index\.html$/, '');
const spwB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const spwRand = n => spwB64(crypto.getRandomValues(new Uint8Array(n)));
const spwLoad = () => { try { return JSON.parse(localStorage.getItem(SPW_KEY)); } catch { return null; } };
const spwSave = a => { if (a) localStorage.setItem(SPW_KEY, JSON.stringify(a)); else localStorage.removeItem(SPW_KEY); };
async function spwToken(params) {
  const res = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error_description || json.error || `Spotify sign-in failed (${res.status})`);
  return json;
}
async function spwAccess() {
  const a = spwLoad(); if (!a) throw new Error('NOT_CONNECTED');
  if (Date.now() < a.expires) return a.access;
  const t = await spwToken({ grant_type: 'refresh_token', refresh_token: a.refresh, client_id: a.clientId });
  const n = { ...a, access: t.access_token, refresh: t.refresh_token || a.refresh, expires: Date.now() + (t.expires_in - 60) * 1000 }; spwSave(n); return n.access;
}
// coming back from Spotify with ?code=…: swap it for tokens, then tidy the address bar
async function spwFinishLogin() {
  const q = new URLSearchParams(location.search); if (!q.has('code') && !q.has('error')) return null;
  let pend = null; try { pend = JSON.parse(sessionStorage.getItem(SPW_PEND) || localStorage.getItem(SPW_PEND)); } catch { }
  sessionStorage.removeItem(SPW_PEND); localStorage.removeItem(SPW_PEND);
  history.replaceState(null, '', spwRedirect() + location.hash);
  if (!pend || q.get('state') !== pend.state) return { ok: false, msg: 'This sign-in link is out of date. Try Connect again.' };
  if (q.get('error')) return { ok: false, msg: 'Sign-in was cancelled.' };
  try {
    const t = await spwToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: pend.redirect, client_id: pend.clientId, code_verifier: pend.verifier });
    spwSave({ clientId: pend.clientId, access: t.access_token, refresh: t.refresh_token, expires: Date.now() + (t.expires_in - 60) * 1000 });
    return { ok: true };
  } catch (e) { return { ok: false, msg: e.message }; }
}
let SPW = null;
function spWeb() {
  if (!/^https?:$/.test(location.protocol)) return null; // the single-file copy opened from disk can't be sent back to
  return SPW || (SPW = {
    web: true,
    status: async () => ({ connected: !!spwLoad(), clientId: (spwLoad() || {}).clientId || localStorage.getItem(SPW_CID) || '', redirect: spwRedirect() }),
    login: async clientId => {
      clientId = String(clientId || '').trim();
      if (!/^[0-9a-f]{32}$/i.test(clientId)) throw new Error('That does not look like a Client ID. It is 32 letters and numbers.');
      localStorage.setItem(SPW_CID, clientId);
      const verifier = spwRand(48), stateTag = spwRand(16), redirect = spwRedirect();
      const challenge = spwB64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
      const pend = JSON.stringify({ verifier, state: stateTag, clientId, redirect });
      sessionStorage.setItem(SPW_PEND, pend); localStorage.setItem(SPW_PEND, pend); // a Home Screen app may come back in a fresh session
      const q = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: redirect, code_challenge_method: 'S256', code_challenge: challenge, scope: SPW_SCOPES, state: stateTag });
      location.href = 'https://accounts.spotify.com/authorize?' + q;
      return new Promise(() => { }); // the page is leaving for Spotify
    },
    logout: async () => { spwSave(null); return true; },
    api: async (method, p, body) => {
      if (!SPW_ALLOWED.some(([m, re]) => m === method && re.test(p))) throw new Error('That Spotify request is not allowed');
      const call = async tok => fetch('https://api.spotify.com' + p, { method, headers: { Authorization: 'Bearer ' + tok, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      let res = await call(await spwAccess());
      if (res.status === 401) { const a = spwLoad(); if (a) { a.expires = 0; spwSave(a); } res = await call(await spwAccess()); }
      const text = await res.text(); let json = null; try { json = text ? JSON.parse(text) : null; } catch { }
      return { status: res.status, json };
    },
    openApp: () => { window.open('https://open.spotify.com', '_blank', 'noopener'); },
  });
}
const embedSpotifyCard = spotifyCard;
const SP_ICON = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  next: '<path d="M6 5.5v13l9-6.5z" fill="currentColor" stroke="none"/><rect x="16" y="5.5" width="2.4" height="13" rx="1" fill="currentColor" stroke="none"/>',
  prev: '<path d="M18 5.5v13l-9-6.5z" fill="currentColor" stroke="none"/><rect x="5.6" y="5.5" width="2.4" height="13" rx="1" fill="currentColor" stroke="none"/>',
  shuffle: '<path d="M3 7h3.5c4 0 6 10 10 10H21M3 17h3.5c1.6 0 2.8-1.6 3.9-3.6M13.6 9.6C14.7 8 15.6 7 17 7h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  device: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20h8"/>',
};
const spIco = (n, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SP_ICON[n]}</svg>`;
const mmss = ms => { const s = Math.max(0, Math.floor((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

async function spInit() {
  const b = spBridge(); if (!b) { SP.checked = true; return; }
  if (b.web) { const r = await spwFinishLogin(); if (r) { if (r.ok) { state.spotify.mode = 'remote'; save(); toast('Spotify connected', 'Your Music card is now a remote for Spotify.', '🎉'); } else toast('Spotify did not connect', r.msg, '⚠️'); } }
  try { const s = await b.status(); SP.ok = s.connected; SP.redirect = s.redirect; SP.cid = s.clientId; } catch { SP.ok = false; }
  SP.checked = true; if (SP.ok) { spStartPolling(); spLoadLists(); }
  const c = $('#spotifyCard'); if (c) c.outerHTML = spotifyCard();
}
async function spCall(method, path, body) {
  const r = await spBridge().api(method, path, body);
  if (r.status === 401) throw new Error('Spotify needs you to connect again');
  if (r.status === 403) { const reason = r.json && r.json.error && (r.json.error.reason || r.json.error.message); throw new Error(/PREMIUM/i.test(reason || '') ? 'Controlling playback needs Spotify Premium' : reason || 'Spotify refused that'); }
  if (r.status === 404) { const e = new Error('NO_DEVICE'); e.noDevice = true; throw e; }
  if (r.status === 429) throw new Error('Spotify asked to slow down. Try again in a moment.');
  if (r.status >= 400) throw new Error((r.json && r.json.error && r.json.error.message) || `Spotify error ${r.status}`);
  return r.json;
}
async function spPoll() {
  if (!SP.ok || !$('#spotifyCard') || document.hidden || SP.busy) return;
  try { const st = await spCall('GET', '/v1/me/player?additional_types=episode'); SP.st = st; SP.at = Date.now(); SP.err = ''; }
  catch (e) { if (/NOT_CONNECTED|connect again/.test(e.message)) { SP.ok = false; } SP.err = e.noDevice ? '' : e.message; if (e.noDevice) SP.st = null; }
  spPaint();
}
async function spLoadLists() {
  try { const r = await spCall('GET', '/v1/me/playlists?limit=20'); SP.lists = (r && r.items || []).filter(Boolean); } catch (e) { SP.lists = SP.lists || []; }
  spPaint();
}
function spStartPolling() {
  clearInterval(SP.timer); clearInterval(SP.tick);
  SP.timer = setInterval(spPoll, 4000); SP.tick = setInterval(spTickProgress, 1000); spPoll();
}
function spProgress() { const st = SP.st; if (!st || !st.item) return 0; return Math.min(st.item.duration_ms, (st.progress_ms || 0) + (st.is_playing ? Date.now() - SP.at : 0)); }
function spTickProgress() {
  const st = SP.st; if (!st || !st.item) return; const p = spProgress();
  const bar = $('#spBar'); if (bar) bar.style.width = (p / st.item.duration_ms * 100).toFixed(2) + '%';
  const t = $('#spCur'); if (t) t.textContent = mmss(p);
  if (st.is_playing && p >= st.item.duration_ms - 300) setTimeout(spPoll, 900);
}

function spNowHtml() {
  const st = SP.st, it = st && st.item;
  if (!st || !st.device) return `<div class="sp-empty"><div style="font-size:30px">🎧</div><div>Nothing is playing right now.</div><div class="small muted">Open Spotify on this computer (or your phone), then pick a playlist below or press play there.</div><button class="btn small" data-act="spOpenApp">Open Spotify</button></div>`;
  if (!it) return `<div class="sp-empty"><div class="small muted">Spotify is open on ${esc(st.device.name)}. Pick a playlist below to start.</div></div>`;
  const img = ((it.album && it.album.images) || it.images || []).slice().sort((a, b) => (a.width || 0) - (b.width || 0)).find(i => (i.width || 300) >= 160) || (it.album && it.album.images || [])[0];
  const who = it.artists ? it.artists.map(a => a.name).join(', ') : it.show ? it.show.name : '';
  const p = spProgress();
  return `<div class="sp-now">
      <div class="sp-art ${st.is_playing ? 'spin' : ''}" style="${img ? `background-image:url('${esc(img.url)}')` : ''}"></div>
      <div class="sp-meta"><div class="sp-title" title="${esc(it.name)}">${esc(it.name)}</div><div class="sp-artist">${esc(who)}</div><div class="small faint sp-album">${esc(it.album ? it.album.name : '')}</div>
        <div class="sp-dev small faint">${spIco('device', 13)} ${esc(st.device.name)}</div></div>
    </div>
    <div class="sp-prog" data-act="spSeek" title="Click to jump"><i id="spBar" style="width:${(p / it.duration_ms * 100).toFixed(2)}%"></i></div>
    <div class="sp-times small faint"><span id="spCur">${mmss(p)}</span><span>${mmss(it.duration_ms)}</span></div>
    <div class="sp-ctrls">
      <button class="sp-b ${st.shuffle_state ? 'on' : ''}" data-act="spShuffle" title="Shuffle">${spIco('shuffle', 18)}</button>
      <button class="sp-b" data-act="spPrev" title="Previous">${spIco('prev', 22)}</button>
      <button class="sp-play" data-act="spToggle" title="${st.is_playing ? 'Pause' : 'Play'}">${spIco(st.is_playing ? 'pause' : 'play', 26)}</button>
      <button class="sp-b" data-act="spNext" title="Next">${spIco('next', 22)}</button>
      <button class="sp-b ${st.repeat_state !== 'off' ? 'on' : ''}" data-act="spRepeat" title="Repeat: ${st.repeat_state}">${spIco('repeat', 18)}${st.repeat_state === 'track' ? '<b class="sp-one">1</b>' : ''}</button>
    </div>
    ${st.device.supports_volume !== false ? `<div class="sp-vol">${spIco('vol', 16)}<input type="range" min="0" max="100" value="${st.device.volume_percent ?? 50}" id="spVol" aria-label="Volume"></div>` : ''}`;
}
function spListsHtml() {
  const ls = SP.lists; if (!ls) return '<div class="small faint">Loading your playlists…</div>';
  if (!ls.length) return '';
  const cur = SP.st && SP.st.context && SP.st.context.uri;
  return `<div class="small faint" style="margin:12px 0 6px">Your playlists</div><div class="sp-lists">${ls.map(l => { const img = (l.images || []).slice(-1)[0] || (l.images || [])[0]; return `<button class="sp-pl ${l.uri === cur ? 'on' : ''}" data-act="spPlayList" data-uri="${esc(l.uri)}" title="Play ${esc(l.name)}"><span class="sp-pl-art" style="${img ? `background-image:url('${esc(img.url)}')` : ''}">${img ? '' : '🎵'}</span><span class="sp-pl-n">${esc(l.name)}</span></button>`; }).join('')}</div>`;
}
function spPaint() {
  const body = $('#spBody'); if (!body) return;
  if (!SP.ok) { const c = $('#spotifyCard'); if (c) c.outerHTML = spotifyCard(); return; }
  const v = $('#spVol'); if (v && (SP.dragVol || document.activeElement === v)) { spTickProgress(); return; }
  body.innerHTML = spNowHtml() + (SP.err ? `<div class="small" style="color:var(--bad);margin-top:6px">${esc(SP.err)}</div>` : '') + spListsHtml();
  const vol = $('#spVol'); if (vol) {
    vol.onpointerdown = () => { SP.dragVol = true; };
    vol.onchange = async () => { SP.dragVol = false; try { await spCall('PUT', '/v1/me/player/volume?volume_percent=' + Number(vol.value)); if (SP.st && SP.st.device) SP.st.device.volume_percent = Number(vol.value); } catch (e) { toast('Could not change volume', e.message, '🎵'); } };
  }
  const sub = $('#spSub'); if (sub) sub.textContent = SP.st && SP.st.device ? `Spotify · ${SP.st.is_playing ? 'playing' : 'paused'} on ${SP.st.device.name}` : 'Spotify remote';
}

spotifyCard = function () {
  if (!spBridge() || !SP.ok || state.spotify.mode === 'embed') {
    const card = embedSpotifyCard();
    const extra = spBridge() ? (SP.ok ? `<button class="chip" data-act="spMode" data-v="remote" style="margin-top:8px">🎛️ Back to Spotify remote</button>` : `<div class="sp-connect"><div class="small muted">Want full songs? Control the Spotify app from here.</div><button class="btn small" data-act="spConnect">Connect Spotify</button></div>`) : '';
    return card.replace(/<\/section>$/, extra + '</section>');
  }
  return `<section class="card span-4 spotify sp-remote" id="spotifyCard">
    <div class="card-head" style="margin-bottom:10px"><div><h2>Music</h2><div class="card-sub" id="spSub">Spotify remote</div></div>
      <div class="right"><button class="icon-btn" data-act="spSettings" title="Spotify settings">${icon('gear')}</button></div></div>
    <div id="spBody">${spNowHtml()}${spListsHtml()}</div>
  </section>`;
};

async function spAct(fn, after = 350) {
  if (SP.busy) return; SP.busy = true;
  try { await fn(); } catch (e) { if (e.noDevice) { if (!(await spWakeDevice(fn))) toast('Spotify is not open', 'Open the Spotify app on this computer, then try again.', '🎧'); } else toast('Spotify', e.message, '🎵'); }
  SP.busy = false; setTimeout(spPoll, after);
}
// no active device: start playback on the first available one (Spotify must be open somewhere)
async function spWakeDevice(fn) {
  try {
    const d = await spCall('GET', '/v1/me/player/devices'); const dev = (d && d.devices || []).find(x => !x.is_restricted);
    if (!dev) return false;
    await spCall('PUT', '/v1/me/player', { device_ids: [dev.id], play: false }); await new Promise(r => setTimeout(r, 500)); await fn(); return true;
  } catch { return false; }
}
ACT.spToggle = () => spAct(async () => { const playing = SP.st && SP.st.is_playing; await spCall('PUT', `/v1/me/player/${playing ? 'pause' : 'play'}`); if (SP.st) { SP.st.progress_ms = spProgress(); SP.at = Date.now(); SP.st.is_playing = !playing; spPaint(); } });
ACT.spNext = () => spAct(() => spCall('POST', '/v1/me/player/next'), 600);
ACT.spPrev = () => spAct(() => spCall('POST', '/v1/me/player/previous'), 600);
ACT.spShuffle = () => spAct(() => spCall('PUT', '/v1/me/player/shuffle?state=' + !(SP.st && SP.st.shuffle_state)));
ACT.spRepeat = () => spAct(() => { const order = ['off', 'context', 'track']; const cur = SP.st ? SP.st.repeat_state : 'off'; return spCall('PUT', '/v1/me/player/repeat?state=' + order[(order.indexOf(cur) + 1) % 3]); });
ACT.spPlayList = el => spAct(() => spCall('PUT', '/v1/me/player/play', { context_uri: el.dataset.uri }), 800);
ACT.spSeek = (el, e) => {
  const it = SP.st && SP.st.item; if (!it) return; const ev = e || window.event; const r = el.getBoundingClientRect();
  const ms = Math.round(clamp(((ev ? ev.clientX : r.left) - r.left) / r.width, 0, 1) * it.duration_ms);
  spAct(async () => { await spCall('PUT', '/v1/me/player/seek?position_ms=' + ms); SP.st.progress_ms = ms; SP.at = Date.now(); spTickProgress(); });
};
ACT.spOpenApp = () => { const b = spBridge(); if (b) b.openApp(); setTimeout(spPoll, 4000); };
ACT.spMode = el => { state.spotify.mode = el.dataset.v; save(); const c = $('#spotifyCard'); if (c) c.outerHTML = spotifyCard(); if (el.dataset.v === 'remote') spPoll(); };
ACT.spSettings = () => modal(`<h2>Spotify</h2><p class="muted small" style="margin-top:-6px">The Music card controls your Spotify app. Songs play in Spotify, on this computer or any device where it's open.</p>
  <div class="stack"><button class="btn" data-act="spMode" data-v="embed">Show the preview player instead</button><button class="btn" id="spRe">Reload playlists</button><button class="btn danger" id="spOut">Disconnect Spotify</button></div>
  <div class="foot"><button class="btn" data-act="close">Close</button></div>`, m => {
  $('#spRe', m).onclick = () => { closeModal(); SP.lists = null; spPaint(); spLoadLists(); };
  $('#spOut', m).onclick = async () => { await spBridge().logout(); SP.ok = false; SP.st = null; SP.lists = null; clearInterval(SP.timer); clearInterval(SP.tick); closeModal(); render(); toast('Spotify disconnected', 'You can connect again any time.', '🎵'); };
});
ACT.spConnect = () => {
  const web = !!(spBridge() && spBridge().web);
  const redirect = SP.redirect || 'http://127.0.0.1:43821/callback';
  modal(`<h2>Connect Spotify</h2><p class="muted small" style="margin-top:-6px">One-time setup, about 2 minutes. Needs Spotify Premium. Spotify asks every app that controls playback to have its own free "developer app", so you'll make one just for Bloom.</p>
    ${web ? '<div class="sp-web-note small">Already connected the desktop app? Open that same developer app, click <b>Edit</b>, add the address from step 3 as another Redirect URI, save, then paste the same Client ID in step 5.</div>' : ''}
    <ol class="sp-steps">
      <li>Open the <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">Spotify Developer Dashboard</a> and log in with your Spotify account. Accept the terms if it asks.</li>
      <li>Click <b>Create app</b>. Name: <i>Bloom Planner</i>. Description: anything, e.g. <i>My planner</i>.</li>
      <li>Under <b>Redirect URIs</b>, paste this and click Add:<div class="row" style="margin-top:6px"><input class="input" id="spRedir" value="${esc(redirect)}" readonly><button class="btn small" id="spCopy">Copy</button></div></li>
      <li>Tick <b>Web API</b>, agree to the terms and click <b>Save</b>.</li>
      <li>On the app's page, copy the <b>Client ID</b> and paste it here:<input class="input" id="spCid" placeholder="32 letters and numbers" value="${esc(SP.cid || '')}" style="margin-top:6px"></li>
    </ol>
    <div class="small faint">${web ? 'Clicking Connect takes you to Spotify to approve, then brings you straight back. The sign-in stays in this browser only (each phone, tablet or browser connects once) and is only used to show and control what\'s playing.' : 'Clicking Connect opens Spotify in your browser to approve. Bloom keeps the sign-in encrypted on this computer and only uses it to show and control what\'s playing.'}</div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Connect</button></div>`, m => {
    $('#spCopy', m).onclick = () => { navigator.clipboard.writeText(redirect).then(() => toast('Copied', redirect, '📋')); };
    $('#ok', m).onclick = async () => {
      const id = val(m, '#spCid'); const btn = $('#ok', m); btn.disabled = true; btn.textContent = web ? 'Going to Spotify…' : 'Waiting for Spotify…';
      try { await spBridge().login(id); SP.ok = true; state.spotify.mode = 'remote'; save(); closeModal(); render(); spStartPolling(); spLoadLists(); toast('Spotify connected', 'Your Music card is now a remote for Spotify.', '🎉'); }
      catch (e) { btn.disabled = false; btn.textContent = 'Connect'; toast('Spotify did not connect', String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), '⚠️'); }
    };
  });
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && SP.ok) spPoll(); });
