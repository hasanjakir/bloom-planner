'use strict';
/* Bloom Planner: monthly habit tracker, weather, Google Calendar, Spotify, family photo frame,
   book search with real covers, countdowns, daily intention. */

/* ================= Habit tracker (month view) ================= */
let trackMonth = null;
PAGES.tracker = () => {
  const now = new Date(); const m0 = trackMonth || new Date(now.getFullYear(), now.getMonth(), 1);
  const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate(); const tk = todayKey();
  const keys = Array.from({ length: dim }, (_, i) => dk(new Date(m0.getFullYear(), m0.getMonth(), i + 1)));
  const past = keys.filter(k => k <= tk);
  const rows = state.habits.map(h => {
    let daysDone = 0, total = 0, best = 0, run = 0;
    for (const k of past) { const v = (state.log[k] || {})[h.id] || 0; total += v; if (v >= (h.target || 1)) { daysDone++; run++; best = Math.max(best, run); } else run = 0; }
    return { h, daysDone, total, best, pct: past.length ? daysDone / past.length : 0 };
  });
  const amount = r => r.h.kind === 'check' ? `${r.daysDone} ${r.daysDone === 1 ? 'time' : 'times'}` : r.h.kind === 'timer' ? `${Math.round(r.total)} min` : r.h.kind === 'water' ? `${Math.round(r.total)} glasses` : r.h.kind === 'sleep' ? `${Math.round(r.total)} h` : `${Math.round(r.total).toLocaleString()} ${esc(r.h.unit || '')}`;
  const good = past.filter(qualifies).length, perfect = past.filter(k => dayScore(k) === 1).length;
  const avg = past.length ? past.reduce((a, k) => a + dayScore(k), 0) / past.length : 0;
  const top = rows.slice().sort((a, b) => b.pct - a.pct)[0];
  const planted = state.forest.items.filter(i => i.date.startsWith(keys[0].slice(0, 7))).length;
  const tile = (n, l) => `<div style="flex:1;min-width:120px"><div class="serif" style="font-size:32px">${n}</div><div class="small faint">${l}</div></div>`;
  return head('Habit tracker', `${MON_LONG[m0.getMonth()]} ${m0.getFullYear()}`, 'Every habit, every day. Darker squares mean more done.', `<button class="icon-btn" data-act="trkNav" data-d="-1">${icon('chevL')}</button><button class="btn" data-act="trkNav" data-d="0">This month</button><button class="icon-btn" data-act="trkNav" data-d="1">${icon('chevR')}</button>`)
    + `<section class="card" style="margin-bottom:16px"><div class="row wrap" style="gap:18px">${tile(Math.round(avg * 100) + '%', 'average day')}${tile(good, `days at ${Math.round(forestGoal() * 100)}% or more`)}${tile(perfect, 'perfect days')}${tile(planted, 'trees and animals added')}${tile(top ? esc(top.h.name) : '–', 'most consistent habit')}</div></section>
    <section class="card trk" style="overflow-x:auto"><table class="trk-table"><thead><tr><th class="hn">Habit</th>${keys.map((k, i) => { const d = parseDk(k); return `<th class="${k === tk ? 'today' : ''} ${d.getDay() === 0 || d.getDay() === 6 ? 'we' : ''}">${DOW[d.getDay()][0]}<br>${i + 1}</th>`; }).join('')}<th>Days</th><th>Amount</th><th>%</th><th>Best run</th></tr></thead>
    <tbody>${rows.map(r => { const [, fg] = HABIT_COLORS[r.h.color] || HABIT_COLORS.blue; const solid = shade(fg, -18);
      return `<tr><td class="hn"><span class="dot" style="background:${solid}"></span> ${esc(r.h.name)}</td>${keys.map(k => { if (k > tk) return '<td><i class="fut"></i></td>'; const p = hpct(r.h, k); const v = Math.round(((state.log[k] || {})[r.h.id] || 0) * 10) / 10;
        return `<td><i data-tip="${esc(r.h.name)} · ${k.slice(5)}: ${r.h.kind === 'check' ? (p >= 1 ? 'done' : 'not done') : v + ' / ' + r.h.target}" style="background:${p >= 1 ? solid : p > 0 ? fg : 'rgba(120,70,80,.06)'}"></i></td>`; }).join('')}
        <td class="num">${r.daysDone}/${past.length}</td><td class="num">${amount(r)}</td><td class="num">${Math.round(r.pct * 100)}%</td><td class="num">${r.best}d</td></tr>`; }).join('')}
      <tr class="sum"><td class="hn faint">Day score</td>${keys.map(k => k > tk ? '<td></td>' : `<td><i data-tip="${k.slice(5)}: ${Math.round(dayScore(k) * 100)}%" style="background:${qualifies(k) ? '#6fae6a' : dayScore(k) > 0 ? '#e3a8ba' : 'rgba(120,70,80,.06)'};opacity:${.35 + dayScore(k) * .65}">${qualifies(k) ? '' : ''}</i></td>`).join('')}<td colspan="4"></td></tr></tbody></table></section>`;
};
ACT.trkNav = el => { const d = Number(el.dataset.d); const n = new Date(); const b = trackMonth || new Date(n.getFullYear(), n.getMonth(), 1); trackMonth = d === 0 ? null : new Date(b.getFullYear(), b.getMonth() + d, 1); render(); };

/* ================= Weather (Open-Meteo, no account) ================= */
const WMO = { 0: ['Clear', '☀️'], 1: ['Mostly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'], 56: ['Freezing drizzle', '🌧️'], 57: ['Freezing drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'], 80: ['Showers', '🌦️'], 81: ['Showers', '🌧️'], 82: ['Heavy showers', '⛈️'], 85: ['Snow showers', '🌨️'], 86: ['Snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm', '⛈️'], 99: ['Thunderstorm', '⛈️'] };
const wmo = c => WMO[c] || ['–', '·'];
async function setCity(city) {
  city = (city || '').trim(); if (!city) return;
  try {
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=' + encodeURIComponent(city.split(',')[0]));
    const g = (await r.json()).results?.[0]; if (!g) return toast('City not found', 'Try just the city name.', '🌍');
    state.wx = { ...state.wx, city, lat: g.latitude, lon: g.longitude, place: [g.name, g.admin1, g.country_code].filter(Boolean).join(', '), tz: g.timezone || '', data: null, at: 0 };
    save(); await loadWeather(true);
  } catch { toast('Weather needs the internet', 'Check your connection and try again.', '📡'); }
}
async function loadWeather(force) {
  const w = state.wx; if (w.lat == null) return;
  if (!force && w.data && w.data.hourly && Date.now() - w.at < 30 * 60e3) return;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=4&temperature_unit=${w.units || 'celsius'}&wind_speed_unit=${w.units === 'fahrenheit' ? 'mph' : 'kmh'}`;
    const r = await fetch(u); if (!r.ok) throw 0; w.data = await r.json(); w.at = Date.now(); w.err = false; if (w.data.timezone && w.data.timezone !== 'GMT') w.tz = w.data.timezone; save();
  } catch { w.err = true; }
  if (route === 'today' && !$('#overlay')) { const c = $('#wxCard'); if (c) c.outerHTML = weatherCard(c.classList.contains('wide')); const ck = $('#clockCard'); if (ck) ck.outerHTML = clockCard(); const ch = $('#wxChip'); if (ch) ch.outerHTML = weatherChip(); }
}
function nowIcon(code) { let [desc, ic] = wmo(code); if (code <= 2 && typeof sunNow === 'function' && sunNow().altDeg < -0.833) ic = code === 0 ? '🌙' : '☁️'; return [desc, ic]; }
function weatherChip() { const d = state.wx.data; if (!d) return '<span id="wxChip"></span>'; const [desc, ic] = nowIcon(d.current.weather_code); return `<span class="chip" id="wxChip" title="${esc(desc)} in ${esc(state.wx.place)}">${ic} ${Math.round(d.current.temperature_2m)}°</span>`; }
function weatherCard(wide) {
  const w = state.wx; const W = wide ? ' wide' : ''; const d = w.data; const u = w.units === 'fahrenheit' ? '°F' : '°C';
  if (w.lat == null) return `<section class="card${W}" id="wxCard"><div class="card-head"><div><h2>Weather</h2><div class="card-sub">Free forecast from Open-Meteo, no account needed</div></div></div>
    <form class="row" data-form="city"><input class="input" name="c" placeholder="Your city, e.g. New York"><button class="btn primary">Set</button></form></section>`;
  if (!d) return `<section class="card${W}" id="wxCard"><div class="card-head"><div><h2>Weather</h2><div class="card-sub">${esc(w.place)}</div></div></div><div class="empty">${w.err ? 'Could not reach the weather service. It retries every 30 minutes.' : 'Loading…'}</div></section>`;
  const c = d.current; const [desc, ic] = nowIcon(c.weather_code);
  const days = d.daily.time.slice(1, 4).map((t, i) => { const j = i + 1; const dd = parseDk(t); return `<div style="text-align:center;flex:1"><div class="small faint">${DOW[dd.getDay()]}</div><div style="font-size:22px">${wmo(d.daily.weather_code[j])[1]}</div><div class="small">${Math.round(d.daily.temperature_2m_max[j])}° <span class="faint">${Math.round(d.daily.temperature_2m_min[j])}°</span></div></div>`; }).join('');
  const head = `<div class="card-head"><div><h2>Weather</h2><div class="card-sub">${esc(w.place)}</div></div><div class="right"><button class="icon-btn" data-act="nav" data-to="settings" title="Change city">${icon('edit')}</button></div></div>`;
  const now = `<div class="wx-top"><div style="font-size:38px;line-height:1">${ic}</div><div><div class="serif" style="font-size:46px;line-height:1">${Math.round(c.temperature_2m)}<span style="font-size:22px" class="faint">${u}</span></div><div class="small">${desc}</div></div>
    <span class="wx-div"></span><div class="small muted wx-more">feels ${Math.round(c.apparent_temperature)}°<br>H ${Math.round(d.daily.temperature_2m_max[0])}° · L ${Math.round(d.daily.temperature_2m_min[0])}°<br>💧 ${d.daily.precipitation_probability_max[0] ?? 0}%</div></div>`;
  if (wide) return `<section class="card wx wide" id="wxCard">${head}
    <div class="wx-wide"><div class="wx-a">${now}${sunRow()}</div><div class="wx-b">${hourlyBars(d, 12)}</div><div class="wx-c">${days}</div></div></section>`;
  return `<section class="card wx" id="wxCard">${head}${now}
    ${hourlyBars(d)}
    ${sunRow()}
    <div class="row" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">${days}</div></section>`;
}
/* next hours: a solid bar for the temperature, a faded wider bar behind it for "feels like"; both on one scale */
function hourlyBars(d, N = 8) {
  const h = d.hourly; if (!h || !h.time) return '';
  const nowKey = (d.current.time || '').slice(0, 13); let i0 = h.time.findIndex(t => t.slice(0, 13) === nowKey); if (i0 < 0) i0 = 0;
  const idx = Array.from({ length: N }, (_, k) => i0 + k).filter(i => i < h.time.length); if (idx.length < 2) return '';
  const T = idx.map(i => h.temperature_2m[i]), F = idx.map(i => h.apparent_temperature[i]);
  const lo = Math.min(...T, ...F), hi = Math.max(...T, ...F); const pad = Math.max(2, (hi - lo) * .25); const base = Math.floor(lo - pad), top = hi;
  const W = N > 8 ? 380 : 240, H = N > 8 ? 128 : 88, TOP = 16, BOT = 18, cw = W / idx.length;
  const y = v => TOP + (1 - (v - base) / Math.max(1, top - base)) * (H - TOP - BOT);
  const hour = t => { const hh = Number(t.slice(11, 13)); return hh === 0 ? '12a' : hh < 12 ? hh + 'a' : hh === 12 ? '12p' : (hh - 12) + 'p'; };
  const cols = idx.map((i, k) => {
    const cx = (k + .5) * cw, yt = y(T[k]), yf = y(F[k]), yb = H - BOT;
    return `<g data-tip="${k === 0 ? 'Now' : hour(h.time[i]).replace('a', ' am').replace('p', ' pm')}: ${Math.round(T[k])}°, feels ${Math.round(F[k])}° · ${wmo(h.weather_code[i])[0]}${h.precipitation_probability ? ` · 💧 ${h.precipitation_probability[i] ?? 0}%` : ''}">
      <rect x="${cx - cw * .36}" y="${yf}" width="${cw * .72}" height="${Math.max(2, yb - yf)}" rx="5" class="hb-feel"/>
      <rect x="${cx - cw * .17}" y="${yt}" width="${cw * .34}" height="${Math.max(2, yb - yt)}" rx="4" class="hb-temp"/>
      <text x="${cx}" y="${Math.min(yt, yf) - 5}" text-anchor="middle" class="hb-val">${Math.round(T[k])}°</text>
      <text x="${cx}" y="${H - 5}" text-anchor="middle" class="hb-hr ${k === 0 ? 'now' : ''}">${k === 0 ? 'Now' : hour(h.time[i])}</text>
      <rect x="${k * cw}" y="0" width="${cw}" height="${H}" fill="transparent"/></g>`;
  }).join('');
  return `<div class="wx-hourly"><div class="wx-hl"><span class="small faint">Next hours</span><span class="legend small"><span><i class="lg-temp"></i>Temp</span><span><i class="lg-feel"></i>Feels like</span></span></div>
    <svg viewBox="0 0 ${W} ${H}" class="chart hourly"><line x1="0" x2="${W}" y1="${H - BOT}" y2="${H - BOT}" class="axis-line"/>${cols}</svg></div>`;
}
function sunRow() {
  const t = sunTimes(); if (t.polar) return `<div class="sun-row small">${t.polar === 'day' ? '☀️ The sun does not set today' : '🌙 The sun does not rise today'}</div>`;
  const len = t.rise && t.set ? Math.round((t.set - t.rise) / 6e4) : 0;
  return `<div class="sun-row"><div><span class="sr-ic">🌅</span><div><div class="small faint">Sunrise</div><b>${clock(t.rise)}</b></div></div><div><span class="sr-ic">🌇</span><div><div class="small faint">Sunset</div><b>${clock(t.set)}</b></div></div>${len ? `<div class="small faint sr-len">${Math.floor(len / 60)}h ${len % 60}m of daylight</div>` : ''}</div>`;
}
FORMS.city = f => setCity(f.c.value);

/* ================= Google Calendar (secret iCal link, read only) ================= */
function icsDate(val, params) {
  const m = val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m;
  if (h === undefined || /VALUE=DATE(?!-)/.test(params)) return { allDay: true, date: new Date(+y, mo - 1, +d) };
  if (z) return { date: new Date(Date.UTC(+y, mo - 1, +d, +h, +mi)) };
  const tz = (params.match(/TZID=([^;:]+)/) || [])[1];
  if (tz) { try {
    const guess = Date.UTC(+y, mo - 1, +d, +h, +mi);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map(p => [p.type, p.value]));
    const asTz = Date.UTC(+parts.year, parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
    return { date: new Date(guess - (asTz - guess)) };
  } catch { } }
  return { date: new Date(+y, mo - 1, +d, +h, +mi) };
}
function parseICS(text) {
  const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const evs = []; let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = { exdates: [] }; continue; }
    if (line === 'END:VEVENT') { if (cur) evs.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const headp = line.slice(0, i), v = line.slice(i + 1), [name, ...ps] = headp.split(';'), params = ps.join(';');
    if (name === 'DTSTART') cur.start = icsDate(v, params);
    else if (name === 'DTEND') cur.end = icsDate(v, params);
    else if (name === 'SUMMARY') cur.title = v.replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ').replace(/\\\\/g, '\\');
    else if (name === 'RRULE') cur.rrule = Object.fromEntries(v.split(';').map(x => x.split('=')));
    else if (name === 'EXDATE') v.split(',').forEach(x => { const dd = icsDate(x, params); if (dd) cur.exdates.push(dk(dd.date)); });
    else if (name === 'RECURRENCE-ID') cur.recurId = icsDate(v, params);
    else if (name === 'UID') cur.uid = v;
    else if (name === 'STATUS') cur.status = v;
  }
  const from = addDays(new Date(), -45), to = addDays(new Date(), 120); from.setHours(0, 0, 0, 0);
  const overrides = {}; evs.filter(e => e.recurId).forEach(e => (overrides[e.uid] ??= new Set()).add(dk(e.recurId.date)));
  const out = [];
  const push = (e, d) => {
    const hm = e.start.allDay ? '' : `${pad(e.start.date.getHours())}:${pad(e.start.date.getMinutes())}`; let endTime = '';
    if (e.end && !e.start.allDay) { const dur = e.end.date - e.start.date; const en = new Date(d.getFullYear(), d.getMonth(), d.getDate(), e.start.date.getHours(), e.start.date.getMinutes()); const ee = new Date(+en + dur); endTime = `${pad(ee.getHours())}:${pad(ee.getMinutes())}`; }
    out.push({ id: 'g' + out.length, date: dk(d), start: hm, end: endTime, title: e.title || '(no title)' });
  };
  const BYD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  for (const e of evs) {
    if (!e.start || e.status === 'CANCELLED') continue;
    const s0 = new Date(e.start.date.getFullYear(), e.start.date.getMonth(), e.start.date.getDate());
    if (!e.rrule) { if (s0 >= from && s0 <= to) push(e, s0); continue; }
    const r = e.rrule, iv = +(r.INTERVAL || 1), count = r.COUNT ? +r.COUNT : Infinity;
    const until = r.UNTIL ? icsDate(r.UNTIL, '')?.date : null;
    const byday = r.BYDAY ? r.BYDAY.split(',').map(x => ({ n: parseInt(x) || 0, wd: BYD[x.slice(-2)] })) : null;
    const bymd = r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : null;
    const wk0 = addDays(s0, -((s0.getDay() + 6) % 7)); let n = 0;
    for (let d = new Date(s0), guard = 0; d <= to && n < count && guard < 20000; d = addDays(d, 1), guard++) {
      if (until && d > until) break;
      const days = Math.round((d - s0) / 864e5), months = (d.getFullYear() - s0.getFullYear()) * 12 + d.getMonth() - s0.getMonth();
      let ok = false;
      if (r.FREQ === 'DAILY') ok = days % iv === 0 && (!byday || byday.some(b => b.wd === d.getDay()));
      else if (r.FREQ === 'WEEKLY') { const w = Math.floor(Math.round((d - wk0) / 864e5) / 7); ok = w % iv === 0 && (byday ? byday.some(b => b.wd === d.getDay()) : d.getDay() === s0.getDay()); }
      else if (r.FREQ === 'MONTHLY') { if (months % iv === 0) {
        if (bymd) ok = bymd.includes(d.getDate());
        else if (byday) ok = byday.some(b => { if (b.wd !== d.getDay()) return false; if (!b.n) return true; const nth = Math.ceil(d.getDate() / 7); const last = addDays(d, 7).getMonth() !== d.getMonth(); return b.n > 0 ? nth === b.n : (b.n === -1 && last); });
        else ok = d.getDate() === s0.getDate(); } }
      else if (r.FREQ === 'YEARLY') ok = (d.getFullYear() - s0.getFullYear()) % iv === 0 && d.getMonth() === s0.getMonth() && d.getDate() === s0.getDate();
      if (!ok) continue; n++;
      const k = dk(d); if (d >= from && !e.exdates.includes(k) && !(overrides[e.uid]?.has(k))) push(e, d);
    }
  }
  return out;
}
async function syncGcal(quiet) {
  const g = state.gcal; if (!g.url) return;
  try {
    if (!window.bloomAPI) throw new Error('Google Calendar sync works in the desktop app');
    const text = await window.bloomAPI.fetchCalendar(g.url);
    if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('That link did not return a calendar');
    g.events = parseICS(text); g.at = Date.now(); g.err = '';
    if (!quiet) toast('Google Calendar synced', `${g.events.length} events`, '📅');
  } catch (err) { g.err = String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); if (!quiet) toast('Calendar sync failed', g.err, '⚠️'); }
  save(); if (!$('#overlay')) render();
}
ACT.gcalConnect = () => { const u = ($('#gcalUrl')?.value || '').trim(); if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\/.+\.ics$/.test(u)) return toast('That is not the right link', 'Paste the "Secret address in iCal format" from Google Calendar settings.', '⚠️'); state.gcal.url = u; save(); syncGcal(); };
ACT.gcalSync = () => syncGcal();
ACT.gcalOff = () => { state.gcal = { url: '', events: [], at: 0, err: '' }; save(); render(); toast('Google Calendar disconnected', '', '📅'); };

/* ================= Spotify ================= */
function spotifyEmbed(url) {
  const m = String(url || '').match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?(?:embed\/)?|spotify:)(playlist|album|track|artist|episode|show)[/:]([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator` : null;
}
function spotifyCard() {
  const sp = state.spotify; const cur = sp.links[sp.cur] || sp.links[0];
  return `<section class="card span-4 spotify" id="spotifyCard"><div class="card-head" style="margin-bottom:10px"><div><h2>Music</h2><div class="card-sub">${cur ? esc(cur.label) : 'Your Spotify playlists'}</div></div><div class="right"><button class="icon-btn" data-act="spAdd" title="Add a Spotify link">${icon('plus')}</button></div></div>
    ${cur ? `<iframe title="Spotify" src="${spotifyEmbed(cur.url)}" width="100%" height="${/\/embed\/(track|episode)\//.test(spotifyEmbed(cur.url)) ? 152 : 352}" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" style="border-radius:14px;display:block"></iframe>
      <div class="row wrap" style="gap:6px;margin-top:10px">${sp.links.map((l, i) => `<button class="chip ${l === cur ? 'on' : ''}" data-act="spPick" data-i="${i}">${esc(l.label)}</button>`).join('')}<button class="chip" data-act="spOpen" title="Open in the Spotify app">Open in Spotify ↗</button></div>`
    : `<div class="small muted" style="margin-bottom:10px">In Spotify, click ⋯ on a playlist, album or song, then Share, then Copy link, and paste it here.</div><form class="stack" data-form="spotify"><input class="input" name="u" placeholder="https://open.spotify.com/playlist/…"><input class="input" name="l" placeholder="Name (e.g. Focus, Morning)"><button class="btn primary">Add music</button></form>`}</section>`;
}
FORMS.spotify = f => { const u = f.u.value.trim(); if (!spotifyEmbed(u)) return toast('That is not a Spotify link', 'Use Share, then Copy link in Spotify.', '🎵'); state.spotify.links.push({ url: u, label: f.l.value.trim() || 'My music' }); state.spotify.cur = state.spotify.links.length - 1; save(); render(); };
ACT.spPick = el => { state.spotify.cur = Number(el.dataset.i); save(); const c = $('#spotifyCard'); if (c) c.outerHTML = spotifyCard(); };
ACT.spOpen = () => { const cur = state.spotify.links[state.spotify.cur] || state.spotify.links[0]; if (!cur) return; const m = spotifyEmbed(cur.url).match(/embed\/(\w+)\/(\w+)/); window.open(`https://open.spotify.com/${m[1]}/${m[2]}`, '_blank'); };
ACT.spAdd = () => modal(`<h2>Your music</h2><div class="stack">${state.spotify.links.map((l, i) => `<div class="row"><span style="flex:1">${esc(l.label)}</span><button class="btn small danger" data-rm="${i}">Remove</button></div>`).join('')}
  <div class="small muted">In Spotify: ⋯ on a playlist, album, song or podcast, then Share, then Copy link.</div><input class="input" id="su" placeholder="https://open.spotify.com/playlist/…"><input class="input" id="sl" placeholder="Name"></div>
  <div class="foot"><button class="btn" data-act="close">Close</button><button class="btn primary" id="ok">Add</button></div>`, m => {
  $$('[data-rm]', m).forEach(b => b.onclick = () => { state.spotify.links.splice(Number(b.dataset.rm), 1); state.spotify.cur = 0; save(); closeModal(); render(); });
  $('#ok', m).onclick = () => { const u = val(m, '#su'); if (!spotifyEmbed(u)) return toast('That is not a Spotify link', '', '🎵'); state.spotify.links.push({ url: u, label: val(m, '#sl') || 'My music' }); state.spotify.cur = state.spotify.links.length - 1; save(); closeModal(); render(); };
});

/* ================= Photo frames: the family photo, and a second photo album ================= */
const ALBUMS = {
  fam: { list: 'photos', idx: 'photoIdx', id: 'photoCard', frame: 'photoFrame', empty: 'Add a family photo', hint: 'Square frame · drag to position', icon: '🖼️' },
  alb: { list: 'album', idx: 'albumIdx', id: 'albumCard', frame: 'albumFrame', empty: 'Start a photo album', hint: 'Trips, friends, little moments', icon: '📷' },
};
const albList = k => state[ALBUMS[k].list] || (state[ALBUMS[k].list] = []);
const albIdx = k => clamp(state[ALBUMS[k].idx] || 0, 0, Math.max(0, albList(k).length - 1));
const photoTimers = {};
/* how often each frame changes, in seconds, and whether it shuffles */
const ALB_EVERY = [[5, '5 seconds'], [10, '10 seconds'], [30, '30 seconds'], [60, '1 minute'], [300, '5 minutes'], [900, '15 minutes'], [3600, '1 hour'], [86400, 'Once a day']];
const albEvery = k => k === 'fam' ? (state.settings.famEvery || 15) : (state.settings.albumEvery || 10);
const albShuffle = k => k === 'fam' ? !!state.settings.famShuffle : state.settings.albumShuffle !== false;
function nextPhoto(k) {
  const n = albList(k).length, i = albIdx(k); if (n < 2) return 0;
  if (!albShuffle(k)) return (i + 1) % n;
  let j = i; while (j === i) j = Math.floor(Math.random() * n); return j;
}
ACT.albumPlay = el => {
  const k = el.dataset.alb || 'alb'; const cur = albEvery(k);
  modal(`<h2>${k === 'fam' ? 'Family photo' : 'Photo album'}</h2><div class="stack">
    <label class="field">Change the photo every<select class="input" id="ae">${ALB_EVERY.map(([v, n]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${n}</option>`).join('')}${ALB_EVERY.some(x => x[0] === cur) ? '' : `<option value="${cur}" selected>${cur} seconds</option>`}<option value="custom">Custom…</option></select></label>
    <label class="field" id="aeCustomWrap" style="display:none">Seconds<input class="input" type="number" min="3" max="86400" id="aeCustom" value="${cur}"></label>
    <label class="row small"><input type="checkbox" id="ash" ${albShuffle(k) ? 'checked' : ''}> Shuffle: show the photos in a random order</label>
    <label class="row small"><input type="checkbox" id="amo" ${albMotion(k) ? 'checked' : ''}> Gentle motion: a slow pan and zoom on each photo</label>
    <div class="small faint">The photo holds still while your mouse is over it.</div></div>
    <div class="foot"><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ae', m).onchange = () => { $('#aeCustomWrap', m).style.display = $('#ae', m).value === 'custom' ? '' : 'none'; };
    $('#ok', m).onclick = () => {
      const v = $('#ae', m).value === 'custom' ? clamp(Math.round(Number($('#aeCustom', m).value) || 10), 3, 86400) : Number($('#ae', m).value);
      if (k === 'fam') { state.settings.famEvery = v; state.settings.famShuffle = $('#ash', m).checked; } else { state.settings.albumEvery = v; state.settings.albumShuffle = $('#ash', m).checked; }
      state.settings[k === 'fam' ? 'famMotion' : 'albumMotion'] = $('#amo', m).checked;
      save(); closeModal(); redrawAlbum(k);
    };
  });
};
const everyLabel = s => s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 86400 ? `${Math.round(s / 3600)} h` : 'daily';
// gentle pan and zoom on album photos (on unless turned off for that album)
const albMotion = k => state.settings[k === 'fam' ? 'famMotion' : 'albumMotion'] !== false;
function frameHtml(k) {
  const A = ALBUMS[k], ps = albList(k), i = albIdx(k), p = ps[i];
  const kb = p && albMotion(k) ? ` kb kb-${i % 4}` : '';
  return `<div class="photo-frame${kb}" id="${A.frame}" data-alb="${k}">${p ? `<img src="${p.src}" alt="" draggable="false" style="object-position:${p.pos || '50% 50%'};transform:scale(${p.zoom || 1});transform-origin:${p.pos || '50% 50%'}">` : `<label class="photo-empty"><input type="file" accept="image/*" multiple hidden data-photo-input="${k}"><div style="font-size:34px">${A.icon}</div><div class="serif" style="font-size:22px">${A.empty}</div><div class="small faint">${A.hint}</div></label>`}
      ${p && p.caption ? `<div class="photo-cap">${esc(p.caption)}</div>` : ''}
      ${p ? `<div class="photo-tools"><label class="icon-btn" title="Add photos">${icon('plus')}<input type="file" accept="image/*" multiple hidden data-photo-input="${k}"></label><button class="icon-btn" data-act="photoEdit" data-alb="${k}" title="Caption and zoom">${icon('edit')}</button>${k === 'fam' && ps.length > 1 ? `<button class="icon-btn" data-act="albumPlay" data-alb="fam" title="Shuffle and timing">${icon('refresh')}</button>` : ''}</div>` : ''}
      ${ps.length > 1 ? `<button class="icon-btn photo-prev" data-act="photoNav" data-alb="${k}" data-d="-1">${icon('chevL')}</button><button class="icon-btn photo-next" data-act="photoNav" data-alb="${k}" data-d="1">${icon('chevR')}</button><div class="photo-dots">${ps.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    </div>`;
}
function photoCard() { return `<section class="card photo-card" id="photoCard">${frameHtml('fam')}</section>`; }
function albumCard() {
  const ps = albList('alb');
  return `<section class="card album-card span-4" id="albumCard"><div class="card-head"><div><h2>Photo album</h2><div class="card-sub">${ps.length ? `${albIdx('alb') + 1} of ${ps.length}${ps.length > 1 ? ` · ${albShuffle('alb') ? 'shuffles' : 'changes'} every ${everyLabel(albEvery('alb'))}` : ''}` : 'Your favourite moments'}</div></div>
    <div class="right"><button class="icon-btn" data-act="albumPlay" data-alb="alb" title="Shuffle and timing">${icon('refresh')}</button><label class="icon-btn" title="Add photos">${icon('plus')}<input type="file" accept="image/*" multiple hidden data-photo-input="alb"></label></div></div>${frameHtml('alb')}</section>`;
}
function redrawAlbum(k) { const c = $('#' + ALBUMS[k].id); if (!c) return; c.outerHTML = k === 'fam' ? photoCard() : albumCard(); mountPhoto(k); }
function mountPhoto(only) {
  for (const k of only ? [only] : Object.keys(ALBUMS)) {
    const A = ALBUMS[k];
    $$(`[data-photo-input="${k}"]`).forEach(inp => inp.onchange = async () => {
      for (const f of inp.files) { try { albList(k).push({ id: uid(), src: await readImage(f, 1100), pos: '50% 50%', zoom: 1, caption: '' }); } catch { toast('Could not read that photo', f.name, '⚠️'); } }
      state[A.idx] = albList(k).length - 1; save(); render();
    });
    const fr = $('#' + A.frame); const img = fr && fr.querySelector('img');
    clearInterval(photoTimers[k]);
    if (albList(k).length > 1) photoTimers[k] = setInterval(() => { if (route !== 'today' || $('#overlay') || !$('#' + A.id)) return; if ($('#' + A.frame)?.matches(':hover')) return; state[A.idx] = nextPhoto(k); redrawAlbum(k); }, albEvery(k) * 1000);
    if (!img) continue;
    let drag = null; const p = albList(k)[albIdx(k)];
    fr.addEventListener('pointerdown', e => { if (e.target.closest('button, label')) return; const [x, y] = (p.pos || '50% 50%').split(' ').map(parseFloat); drag = { sx: e.clientX, sy: e.clientY, x, y }; fr.setPointerCapture(e.pointerId); fr.classList.add('dragging'); });
    fr.addEventListener('pointermove', e => { if (!drag) return; const r = fr.getBoundingClientRect(); const nx = clamp(drag.x - (e.clientX - drag.sx) / r.width * 100, 0, 100), ny = clamp(drag.y - (e.clientY - drag.sy) / r.height * 100, 0, 100); drag.pos = `${nx.toFixed(1)}% ${ny.toFixed(1)}%`; img.style.objectPosition = drag.pos; img.style.transformOrigin = drag.pos; });
    const end = () => { if (!drag) return; if (drag.pos) { p.pos = drag.pos; save(); } drag = null; fr.classList.remove('dragging'); };
    fr.addEventListener('pointerup', end); fr.addEventListener('pointercancel', end);
    fr.addEventListener('wheel', e => { e.preventDefault(); p.zoom = clamp((p.zoom || 1) - e.deltaY * .001, 1, 3); img.style.transform = `scale(${p.zoom})`; save(); }, { passive: false });
  }
}
ACT.photoNav = el => { const k = el.dataset.alb || 'fam'; const n = albList(k).length; state[ALBUMS[k].idx] = (albIdx(k) + Number(el.dataset.d) + n) % n; save(); redrawAlbum(k); };
ACT.photoEdit = el => {
  const k = el.dataset.alb || 'fam'; const p = albList(k)[albIdx(k)]; if (!p) return;
  modal(`<h2>Photo</h2><div class="stack"><img src="${p.src}" style="width:100%;max-height:260px;object-fit:contain;border-radius:14px;background:#f6eef0"><label class="field">Caption<input class="input" id="pc" value="${esc(p.caption || '')}" placeholder="${k === 'fam' ? 'e.g. Eid with the family, 2026' : 'e.g. Beach trip, summer 2026'}"></label>
    <label class="field">Zoom<input type="range" id="pz" min="1" max="3" step=".05" value="${p.zoom || 1}" style="--p:${((p.zoom || 1) - 1) / 2 * 100}%"></label><div class="small faint">Tip: drag the photo in its frame to choose which part shows. Photos change every ${everyLabel(albEvery(k))}; change that with the ⟳ button.</div></div>
    <div class="foot"><button class="btn danger" id="rm" style="margin-right:auto">Remove photo</button><button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#pz', m).oninput = e => e.target.style.setProperty('--p', (e.target.value - 1) / 2 * 100 + '%');
    $('#ok', m).onclick = () => { p.caption = val(m, '#pc'); p.zoom = Number($('#pz', m).value); save(); closeModal(); render(); };
    $('#rm', m).onclick = () => confirmBox('Remove this photo?', () => { state[ALBUMS[k].list] = albList(k).filter(x => x !== p); state[ALBUMS[k].idx] = 0; save(); render(); });
  });
};

/* ================= Book search with real covers ================= */
async function searchBooks(q) {
  const res = [];
  const ol = fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10&fields=title,author_name,number_of_pages_median,cover_i,first_publish_year`).then(r => r.json()).then(j => (j.docs || []).forEach(d => res.push({ title: d.title, author: (d.author_name || [])[0] || '', pages: d.number_of_pages_median || 0, year: d.first_publish_year, cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '', thumb: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '' }))).catch(() => { });
  const gb = fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=10&printType=books`).then(r => r.json()).then(j => (j.items || []).forEach(it => { const v = it.volumeInfo || {}; const t = (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:'); res.push({ title: v.title + (v.subtitle && v.subtitle.length < 30 ? '' : ''), author: (v.authors || [])[0] || '', pages: v.pageCount || 0, year: (v.publishedDate || '').slice(0, 4), cover: t ? t.replace('zoom=1', 'zoom=2').replace('&edge=curl', '') : '', thumb: t }); })).catch(() => { });
  await Promise.all([ol, gb]);
  const seen = new Set();
  return res.filter(b => b.title && b.cover).filter(b => { const k = (b.title + '|' + b.author).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 12);
}
async function coverToData(url) {
  try {
    if (window.bloomAPI?.fetchImage) return await shrinkData(await window.bloomAPI.fetchImage(url));
    const blob = await (await fetch(url)).blob(); return await shrinkData(await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }));
  } catch { return url; }
}
function shrinkData(dataUrl, maxH = 420) {
  return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, maxH / img.height); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); try { res(c.toDataURL('image/jpeg', .85)); } catch { res(dataUrl); } }; img.onerror = () => res(dataUrl); img.src = dataUrl; });
}
function avgColor(src) {
  return new Promise(res => { const img = new Image(); img.onload = () => { try { const c = document.createElement('canvas'); c.width = 12; c.height = 18; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 18); const d = x.getImageData(0, 0, 12, 18).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } const h = v => Math.round(v / n * .85).toString(16).padStart(2, '0'); res('#' + h(r) + h(g) + h(b)); } catch { res(null); } }; img.onerror = () => res(null); img.src = src; });
}

/* ================= Countdowns ================= */
function countdownCard() {
  const t = parseDk(todayKey()); const list = state.countdowns.map(c => ({ ...c, days: Math.round((parseDk(c.date) - t) / 864e5) })).filter(c => c.days >= 0).sort((a, b) => a.days - b.days);
  const y = new Date().getFullYear(); const start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1); const yp = (Date.now() - start) / (end - start);
  return `<section class="card span-4" id="cdCard"><div class="card-head"><div><h2>Countdowns</h2><div class="card-sub">${y} is ${Math.round(yp * 100)}% done</div></div><div class="right"><button class="icon-btn" data-act="cdAdd" title="Add a countdown">${icon('plus')}</button></div></div>
    <div class="bar" style="margin-bottom:12px"><i style="width:${yp * 100}%;background:linear-gradient(90deg,#f2a65a,#d0567f)"></i></div>
    ${list.slice(0, 5).map(c => `<div class="exp" data-act="cdEdit" data-id="${c.id}" style="cursor:pointer"><span style="font-size:18px">${esc(c.emoji || '⏳')}</span><div>${esc(c.title)}<div class="small faint">${longDate(parseDk(c.date))}</div></div><span class="amt"><b class="serif" style="font-size:24px;font-weight:400">${c.days}</b> <span class="small faint">${c.days === 1 ? 'day' : 'days'}</span></span></div>`).join('') || '<div class="empty">Add something to look forward to.</div>'}</section>`;
}
function cdModal(c) {
  const isNew = !c; c = c || { id: uid(), title: '', date: dk(addDays(new Date(), 30)), emoji: '✈️' };
  modal(`<h2>${isNew ? 'New countdown' : 'Edit countdown'}</h2><div class="stack"><div class="row"><input class="input" id="ce" value="${esc(c.emoji)}" style="width:64px;text-align:center"><input class="input" id="ct" placeholder="e.g. Lisbon trip" value="${esc(c.title)}"></div><input class="input" id="cd" type="date" value="${c.date}"></div>
    <div class="foot">${isNew ? '' : '<button class="btn danger" id="rm" style="margin-right:auto">Delete</button>'}<button class="btn" data-act="close">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, m => {
    $('#ok', m).onclick = () => { const t = val(m, '#ct'); if (!t) return; Object.assign(c, { title: t, date: val(m, '#cd'), emoji: val(m, '#ce') }); if (isNew) state.countdowns.push(c); save(); closeModal(); render(); };
    if ($('#rm', m)) $('#rm', m).onclick = () => { state.countdowns = state.countdowns.filter(x => x !== c); save(); closeModal(); render(); };
  });
}
ACT.cdAdd = () => cdModal(null);
ACT.cdEdit = el => cdModal(state.countdowns.find(c => c.id === el.dataset.id));

/* ================= Daily intention ================= */
BINDS.intent = el => { state.intent[todayKey()] = el.value; save(); };

/* ================= snow in winter ================= */
function snowLayer(force) {
  const m = new Date().getMonth(); if (!force && (state.settings.seasons === false || !(m === 11 || m <= 1))) return '';
  const r = rng(5); return `<g class="snowfall">${Array.from({ length: 60 }, () => `<circle cx="${(r() * 1200).toFixed(0)}" cy="${(-10 - r() * 450).toFixed(0)}" r="${(1 + r() * 2.2).toFixed(1)}" fill="#fff" opacity="${(.6 + r() * .4).toFixed(2)}" style="animation-duration:${(8 + r() * 10).toFixed(1)}s;animation-delay:${(-r() * 18).toFixed(1)}s"/>`).join('')}</g>`;
}
