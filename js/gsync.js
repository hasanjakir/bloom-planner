'use strict';
/* Bloom Planner 1.14: Google Calendar through "Sign in with Google" (desktop app), for calendars whose
   secret iCal address is switched off, as on many school and work accounts. Read only: Bloom can list
   calendars and read events, nothing else. Google expands repeating events itself, so times match exactly. */

const gApi = () => window.bloomAPI && window.bloomAPI.google;
const gErr = e => String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

// Google's events -> Bloom's day entries (times are already on the calendar's own clock)
function gEventsToBloom(items) {
  const out = [], add = o => out.push({ id: 'g' + out.length, ...o });
  const keyAdd = (k, n) => { const d = parseDk(k); d.setDate(d.getDate() + n); return dk(d); };
  const daysBetween = (a, b) => Math.round((parseDk(b) - parseDk(a)) / 864e5);
  for (const ev of items || []) {
    if (ev.status === 'cancelled' || !ev.start) continue;
    const base = { title: ev.summary || 'Busy', loc: ev.location || '' };
    if (ev.start.date) { // all day; the end date is the day after
      const n = Math.max(1, daysBetween(ev.start.date, ev.end?.date || keyAdd(ev.start.date, 1)));
      for (let i = 0; i < Math.min(n, 62); i++) add({ ...base, date: keyAdd(ev.start.date, i), start: '', end: '', span: n > 1 ? `${i + 1}/${n}` : '' });
      continue;
    }
    const s = (ev.start.dateTime || '').slice(0, 16), e = (ev.end?.dateTime || ev.start.dateTime || '').slice(0, 16);
    const ka = s.slice(0, 10), kb = e.slice(0, 10), ta = s.slice(11, 16), tb = e.slice(11, 16);
    if (ka === kb) { add({ ...base, date: ka, start: ta, end: tb }); continue; }
    const n = daysBetween(ka, kb) + 1;
    if (n === 2 && tb === '00:00') { add({ ...base, date: ka, start: ta, end: '23:59' }); continue; }
    for (let i = 0; i < Math.min(n, 62); i++) {
      const k = keyAdd(ka, i);
      if (i === 0) add({ ...base, date: k, start: ta, end: '23:59', span: `1/${n}` });
      else if (i === n - 1) { if (tb !== '00:00') add({ ...base, date: k, start: '00:00', end: tb, span: `${n}/${n}` }); }
      else add({ ...base, date: k, start: '', end: '', span: `${i + 1}/${n}` });
    }
  }
  return out;
}

async function gFetchEvents(c) {
  const from = addDays(new Date(), -45), to = addDays(new Date(), 180); from.setHours(0, 0, 0, 0);
  let items = [], token = '';
  for (let page = 0; page < 10; page++) {
    const q = `singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${encodeURIComponent(from.toISOString())}&timeMax=${encodeURIComponent(to.toISOString())}${c.tz ? '&timeZone=' + encodeURIComponent(c.tz) : ''}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`;
    const r = await gApi().api(`/calendars/${encodeURIComponent(c.gid)}/events?${q}`);
    items = items.concat(r.items || []); token = r.nextPageToken || ''; if (!token) break;
  }
  return gEventsToBloom(items);
}

async function syncGcal(quiet) {
  const cals = state.gcal.cals || []; if (!cals.length) return;
  if (!window.bloomAPI) { if (!quiet) toast('Calendar updates come from your laptop', 'The desktop app refreshes Google Calendar and syncs the events here.', '📅'); return; }
  for (const c of cals) {
    try {
      if (c.api) {
        if (!gApi()) throw new Error('Update the desktop app to use Google sign-in');
        c.events = (await gFetchEvents(c)).map(e => ({ ...e, id: 'g' + c.id + e.id }));
      } else {
        const text = await window.bloomAPI.fetchCalendar(c.url);
        if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('That link did not return a calendar');
        c.events = parseICS(text).map(e => ({ ...e, id: 'g' + c.id + e.id }));
      }
      c.at = Date.now(); c.err = '';
    } catch (err) { c.err = gErr(err) === 'NOT_CONNECTED' ? 'Not signed in to Google. Connect again in Google Calendar settings.' : gErr(err); }
  }
  const bad = cals.filter(c => c.err);
  if (!quiet) toast(bad.length ? 'Some calendars did not sync' : 'Google Calendar synced', bad.length ? bad[0].err : `${cals.reduce((a, c) => a + (c.events || []).length, 0)} events`, bad.length ? '⚠️' : '📅');
  save(); if (!$('#overlay')) render();
}

// pick which of your Google calendars show in Bloom
async function gChooseCalendars() {
  let list;
  try { list = (await gApi().api('/users/me/calendarList?maxResults=250')).items || []; } catch (e) { return toast('Could not list your calendars', gErr(e), '⚠️'); }
  const cals = state.gcal.cals || [];
  const on = new Set(cals.filter(c => c.api).map(c => c.gid));
  modal(`<h2>Choose calendars</h2><div class="small muted" style="margin-top:-6px">Bloom shows events from the ones you tick, with full details.</div>
    <div class="stack" style="margin:12px 0;max-height:46vh;overflow:auto">${list.map((g, i) => `<label class="row small" style="gap:10px"><input type="checkbox" data-g="${i}" ${on.has(g.id) || (!on.size && g.primary) ? 'checked' : ''}><i class="dot" style="background:${esc(g.backgroundColor || '#4f8a8a')}"></i><span style="flex:1">${esc(g.summaryOverride || g.summary || g.id)}${g.primary ? ' <span class="faint">(main)</span>' : ''}</span></label>`).join('') || '<div class="empty">No calendars found.</div>'}</div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = async () => {
      const picked = $$('[data-g]', m).filter(x => x.checked).map(x => list[+x.dataset.g]);
      const keep = cals.filter(c => !c.api || picked.some(g => g.id === c.gid));
      picked.forEach((g, i) => { if (!keep.some(c => c.api && c.gid === g.id)) keep.push({ id: uid().slice(0, 6), name: g.summaryOverride || g.summary || 'Google', api: true, gid: g.id, tz: g.timeZone || '', color: g.backgroundColor || GCAL_COLORS[(keep.length + i) % GCAL_COLORS.length], url: '', events: [], at: 0, err: '' }); });
      state.gcal.cals = keep; save(); closeModal(); await syncGcal(); ACT.gcal();
    };
  });
}

const _gcalModal = ACT.gcal;
ACT.gcal = () => {
  _gcalModal();
  const m = $('#overlay .modal'); if (!m) return;
  const box = document.createElement('div'); box.className = 'gsign';
  const foot = m.querySelector('.foot'); m.insertBefore(box, foot);
  if (!gApi()) { box.innerHTML = `<b>No secret address?</b><div class="small muted">School and work accounts often switch it off. The Windows app can sign in to Google instead and read full event details.</div>`; return; }
  const paint = async () => {
    const st = await gApi().status().catch(() => ({ connected: false }));
    box.innerHTML = st.connected
      ? `<div class="row" style="gap:8px"><b style="flex:1">Signed in with Google</b><button class="btn small" id="gpick">Choose calendars</button><button class="btn small" id="gout">Sign out</button></div><div class="small muted">Read only. Bloom can see your events but can't change anything.</div>`
      : `<b>No secret address? Sign in with Google instead</b><div class="small muted">For school and work accounts where the secret iCal link is switched off. You need your own free Google Cloud Client ID and secret. The setup steps are in the note Claude sent you.</div>
         <div class="stack" style="margin-top:8px"><input class="input" id="gcid" placeholder="Client ID (ends in .apps.googleusercontent.com)" autocomplete="off"><input class="input" id="gsec" placeholder="Client secret (starts with GOCSPX-)" autocomplete="off" type="password"></div>
         <button class="btn primary" id="gin" style="margin-top:8px">Connect with Google</button>`;
    $('#gpick', box) && ($('#gpick', box).onclick = () => gChooseCalendars());
    $('#gout', box) && ($('#gout', box).onclick = async () => { await gApi().logout(); state.gcal.cals = (state.gcal.cals || []).filter(c => !c.api); save(); toast('Signed out of Google', 'Calendars from Google sign-in were removed.', '📅'); closeModal(); render(); ACT.gcal(); });
    $('#gin', box) && ($('#gin', box).onclick = async () => {
      const b = $('#gin', box); b.disabled = true; b.textContent = 'Finish signing in in your browser…';
      try { await gApi().login(val(box, '#gcid'), val(box, '#gsec')); toast('Google Calendar connected', 'Now choose which calendars to show.', '📅'); gChooseCalendars(); }
      catch (e) { toast('Google sign-in did not finish', gErr(e), '⚠️'); b.disabled = false; b.textContent = 'Connect with Google'; }
    });
  };
  paint();
};
ACT.gcalConnect = ACT.gcal; ACT.gcalOff = ACT.gcal;
