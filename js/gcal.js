'use strict';
/* Bloom Planner 1.12: a sturdier Google Calendar reader. Times are shown in the calendar's own time zone (as Google shows them),
   repeating events follow the full rules (BYSETPOS, BYMONTH, last weekday and so on), moved or cancelled repeats are respected,
   and events that run over several days appear on every day they cover. */

const tzFmt = {};
function tzParts(ms, tz) {
  const f = tzFmt[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
}
// wall-clock time in a zone -> an instant
function zonedMs(y, mo, d, h, mi, tz) {
  if (!tz) return new Date(y, mo - 1, d, h, mi).getTime();
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) { const p = tzParts(guess, tz); const asUtc = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi); guess += Date.UTC(y, mo - 1, d, h, mi) - asUtc; }
  return guess;
}
const okTz = tz => { if (!tz) return null; try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return null; } };
const WIN_TZ = { 'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver', 'Pacific Standard Time': 'America/Los_Angeles', 'GMT Standard Time': 'Europe/London', 'Bangladesh Standard Time': 'Asia/Dhaka', 'India Standard Time': 'Asia/Kolkata', 'W. Europe Standard Time': 'Europe/Berlin', 'Romance Standard Time': 'Europe/Paris', 'Arab Standard Time': 'Asia/Riyadh', 'Arabian Standard Time': 'Asia/Dubai', 'Singapore Standard Time': 'Asia/Singapore', 'Tokyo Standard Time': 'Asia/Tokyo', 'AUS Eastern Standard Time': 'Australia/Sydney', 'UTC': 'UTC' };
const fixTz = tz => tz ? okTz(tz.replace(/^"|"$/g, '').replace(/^\/[^/]+\/[^/]+\//, '')) || okTz(WIN_TZ[tz]) : null;

// one date value -> { allDay, y, mo, d, h, mi, tz } (tz '' means floating / UTC handled by z)
function icsVal(v, params) {
  const m = String(v).trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m;
  if (h === undefined || /VALUE=DATE(?!-)/.test(params || '')) return { allDay: true, y: +y, mo: +mo, d: +d };
  return { allDay: false, y: +y, mo: +mo, d: +d, h: +h, mi: +mi, tz: z ? 'UTC' : fixTz(((params || '').match(/TZID=([^;:]+)/) || [])[1]) };
}
const unesc = s => s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();
const dayUtc = (y, mo, d) => Date.UTC(y, mo - 1, d);
const ymd = ms => { const x = new Date(ms); return { y: x.getUTCFullYear(), mo: x.getUTCMonth() + 1, d: x.getUTCDate(), wd: x.getUTCDay() }; };
const keyOf = (y, mo, d) => `${y}-${pad(mo)}-${pad(d)}`;
function durationMs(v) { const m = String(v).match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/); if (!m) return 0; return (+(m[2] || 0) * 7 * 864e5 + +(m[3] || 0) * 864e5 + +(m[4] || 0) * 36e5 + +(m[5] || 0) * 6e4 + +(m[6] || 0) * 1e3) * (m[1] === '-' ? -1 : 1); }

// the dates (as UTC midnights) one RRULE produces from a start date, up to `endDay`
function rruleDays(rule, s, endDay, fromDay = -Infinity) {
  const F = rule.FREQ, iv = Math.max(1, +(rule.INTERVAL || 1)), count = rule.COUNT ? +rule.COUNT : Infinity;
  const until = rule.UNTIL ? (() => { const u = icsVal(rule.UNTIL, ''); return u ? (u.allDay ? dayUtc(u.y, u.mo, u.d) : (u.tz === 'UTC' ? Date.UTC(u.y, u.mo - 1, u.d, u.h, u.mi) : dayUtc(u.y, u.mo, u.d) + (u.h * 60 + u.mi) * 6e4)) : null; })() : null;
  const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  const byday = rule.BYDAY ? rule.BYDAY.split(',').map(x => ({ n: parseInt(x, 10) || 0, wd: WD[x.slice(-2)] })) : null;
  const bymd = rule.BYMONTHDAY ? rule.BYMONTHDAY.split(',').map(Number) : null;
  const bymo = rule.BYMONTH ? rule.BYMONTH.split(',').map(Number) : null;
  const bysp = rule.BYSETPOS ? rule.BYSETPOS.split(',').map(Number) : null;
  const wkst = WD[rule.WKST || 'MO'];
  const s0 = ymd(s.day); const out = []; let n = 0;
  const monthDays = (y, mo) => { const len = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return Array.from({ length: len }, (_, i) => dayUtc(y, mo, i + 1)); };
  const nthOk = (list, ms, b) => { if (!b.n) return true; const same = list.filter(x => ymd(x).wd === b.wd); const i = same.indexOf(ms); return b.n > 0 ? i === b.n - 1 : i === same.length + b.n; };
  const filt = (list, scopeMonth) => {
    let c = list;
    if (bymo) c = c.filter(ms => bymo.includes(ymd(ms).mo));
    if (bymd) c = c.filter(ms => { const t = ymd(ms), len = new Date(Date.UTC(t.y, t.mo, 0)).getUTCDate(); return bymd.some(v => v > 0 ? t.d === v : t.d === len + v + 1); });
    if (byday) c = c.filter(ms => byday.some(b => { if (ymd(ms).wd !== b.wd) return false; if (!b.n) return true; const t = ymd(ms); const scope = scopeMonth ? monthDays(t.y, t.mo) : Array.from({ length: 366 }, (_, i) => dayUtc(t.y, 1, 1 + i)).filter(x => ymd(x).y === t.y); return nthOk(scope, ms, b); }));
    if (bysp) { const sorted = c.slice().sort((a, b) => a - b); c = bysp.map(p => p > 0 ? sorted[p - 1] : sorted[sorted.length + p]).filter(x => x !== undefined); }
    return c;
  };
  for (let period = 0, guard = 0; guard < 60000; period += iv, guard++) {
    let cand;
    if (F === 'DAILY') { const ms = s.day + period * 864e5, t = ymd(ms); cand = (!byday || byday.some(b => b.wd === t.wd)) && (!bymo || bymo.includes(t.mo)) && (!bymd || bymd.includes(t.d)) ? [ms] : []; }
    else if (F === 'WEEKLY') { const ws = s.day - (((s0.wd - wkst) + 7) % 7) * 864e5 + period * 7 * 864e5; const week = Array.from({ length: 7 }, (_, i) => ws + i * 864e5); cand = byday ? week.filter(ms => byday.some(b => b.wd === ymd(ms).wd)) : week.filter(ms => ymd(ms).wd === s0.wd); if (bymo) cand = cand.filter(ms => bymo.includes(ymd(ms).mo)); if (bysp) cand = filt(cand, true); }
    else if (F === 'MONTHLY') { const mIdx = s0.mo - 1 + period, y = s0.y + Math.floor(mIdx / 12), mo = (mIdx % 12) + 1; const all = monthDays(y, mo); cand = (bymd || byday) ? filt(all, true) : all.filter(ms => ymd(ms).d === s0.d); }
    else if (F === 'YEARLY') { const y = s0.y + period; const months = bymo || [s0.mo]; const all = months.flatMap(mo => monthDays(y, mo));
      cand = (bymd || byday) ? filt(all, !!bymo) : all.filter(ms => ymd(ms).d === s0.d); }
    else return [s.day];
    cand = [...new Set(cand)].sort((a, b) => a - b);
    for (const ms of cand) {
      if (ms < s.day) continue;
      const at = ms + s.mins * 6e4; if (until !== null && at > until + 6e4) return out;
      if (n >= count) return out;
      n++; if (ms >= fromDay) out.push(ms);
    }
    const periodStart = F === 'DAILY' ? s.day + period * 864e5 : F === 'WEEKLY' ? s.day + period * 7 * 864e5 : F === 'MONTHLY' ? dayUtc(s0.y + Math.floor((s0.mo - 1 + period) / 12), ((s0.mo - 1 + period) % 12) + 1, 1) : dayUtc(s0.y + period, 1, 1);
    if (periodStart > endDay) return out;
  }
  return out;
}

function parseICS(text) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const calTz = fixTz(((text.match(/^X-WR-TIMEZONE:(.+)$/m) || [])[1] || '').trim());
  const showTz = calTz || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const evs = []; let cur = null, depth = 0;
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line === 'BEGIN:VEVENT') { cur = { ex: [], rdates: [] }; depth = 0; continue; }
    if (!cur) continue;
    if (line.startsWith('BEGIN:')) { depth++; continue; } // VALARM and friends
    if (line.startsWith('END:') && line !== 'END:VEVENT') { depth--; continue; }
    if (line === 'END:VEVENT') { evs.push(cur); cur = null; continue; }
    if (depth > 0) continue;
    const i = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/); if (i < 0) continue;
    const head = line.slice(0, i), v = line.slice(i + 1), [name, ...ps] = head.split(';'), params = ps.join(';');
    if (name === 'DTSTART') cur.start = icsVal(v, params);
    else if (name === 'DTEND') cur.end = icsVal(v, params);
    else if (name === 'DURATION') cur.dur = durationMs(v);
    else if (name === 'SUMMARY') cur.title = unesc(v);
    else if (name === 'LOCATION') cur.loc = unesc(v);
    else if (name === 'RRULE') cur.rrule = Object.fromEntries(v.split(';').map(x => x.split('=')));
    else if (name === 'EXDATE') v.split(',').forEach(x => { const d = icsVal(x, params); if (d) cur.ex.push(d); });
    else if (name === 'RDATE') v.split(',').forEach(x => { const d = icsVal(x, params); if (d) cur.rdates.push(d); });
    else if (name === 'RECURRENCE-ID') cur.recur = icsVal(v, params);
    else if (name === 'UID') cur.uid = v;
    else if (name === 'STATUS') cur.status = v.trim().toUpperCase();
  }
  const now = new Date(), from = dk(addDays(now, -45)), to = dk(addDays(now, 180));
  const toInst = d => d.allDay ? null : zonedMs(d.y, d.mo, d.d, d.h, d.mi, d.tz === 'UTC' ? 'UTC' : d.tz || showTz);
  const instKey = d => d.allDay ? 'D' + keyOf(d.y, d.mo, d.d) : 'T' + Math.round(toInst(d) / 6e4);
  // modified or cancelled single repeats, keyed by series and original start
  const moved = new Set(evs.filter(e => e.recur && e.uid).map(e => e.uid + '|' + instKey(e.recur)));
  const out = [];
  const add = (e, startMs, startDay, endMs, endDay) => {
    if (e.status === 'CANCELLED') return;
    const title = e.title || '(no title)', base = { title, loc: e.loc || '' };
    if (startDay !== null) { // all day: on every day it covers (DTEND is the day after)
      const days = Math.max(1, Math.round((endDay - startDay) / 864e5));
      for (let i = 0; i < Math.min(days, 62); i++) { const t = ymd(startDay + i * 864e5), k = keyOf(t.y, t.mo, t.d); if (k >= from && k <= to) out.push({ ...base, id: 'g' + out.length, date: k, start: '', end: '', span: days > 1 ? `${i + 1}/${days}` : '' }); }
      return;
    }
    const a = tzParts(startMs, showTz), b = tzParts(Math.max(endMs, startMs), showTz);
    const ka = keyOf(a.y, a.mo, a.d), kb = keyOf(b.y, b.mo, b.d), hm = p => `${pad(p.h)}:${pad(p.mi)}`;
    if (ka === kb || (endMs - startMs <= 864e5 && b.h === 0 && b.mi === 0 && dayUtc(b.y, b.mo, b.d) - dayUtc(a.y, a.mo, a.d) === 864e5)) {
      if (ka >= from && ka <= to) out.push({ ...base, id: 'g' + out.length, date: ka, start: hm(a), end: ka === kb ? hm(b) : '23:59' });
      return;
    }
    // runs past midnight: the first day from its start, whole days in between, the last day until it ends
    const d0 = dayUtc(a.y, a.mo, a.d), d1 = dayUtc(b.y, b.mo, b.d), days = Math.round((d1 - d0) / 864e5) + 1;
    for (let i = 0; i < Math.min(days, 62); i++) {
      const t = ymd(d0 + i * 864e5), k = keyOf(t.y, t.mo, t.d); if (k < from || k > to) continue;
      if (i === 0) out.push({ ...base, id: 'g' + out.length, date: k, start: hm(a), end: '23:59', span: `1/${days}` });
      else if (i === days - 1) { if (b.h || b.mi) out.push({ ...base, id: 'g' + out.length, date: k, start: '00:00', end: hm(b), span: `${days}/${days}` }); }
      else out.push({ ...base, id: 'g' + out.length, date: k, start: '', end: '', span: `${i + 1}/${days}` });
    }
  };
  const endDayLimit = dayUtc(+to.slice(0, 4), +to.slice(5, 7), +to.slice(8, 10)), fromDayLimit = dayUtc(+from.slice(0, 4), +from.slice(5, 7), +from.slice(8, 10));
  for (const e of evs) {
    if (!e.start) continue;
    const s = e.start;
    if (s.allDay) {
      const sd = dayUtc(s.y, s.mo, s.d), ed = e.end && e.end.allDay ? dayUtc(e.end.y, e.end.mo, e.end.d) : e.dur ? sd + Math.max(864e5, e.dur) : sd + 864e5, len = ed - sd;
      const ex = new Set(e.ex.map(x => keyOf(x.y, x.mo, x.d)));
      const days = e.rrule && !e.recur ? rruleDays(e.rrule, { day: sd, mins: 0 }, endDayLimit, fromDayLimit - 62 * 864e5) : [sd];
      e.rdates.forEach(x => days.push(dayUtc(x.y, x.mo, x.d)));
      for (const d of days) { const t = ymd(d), k = keyOf(t.y, t.mo, t.d); if (ex.has(k) || (e.rrule && !e.recur && moved.has(e.uid + '|D' + k))) continue; add(e, null, d, null, d + len); }
      continue;
    }
    // timed: repeat on the wall clock of the event's own zone, so a 9:00 meeting stays at 9:00 through daylight saving changes
    const zone = s.tz === 'UTC' ? 'UTC' : s.tz || showTz;
    const startMs = toInst(s), endMs = e.end ? (e.end.allDay ? dayUtc(e.end.y, e.end.mo, e.end.d) : toInst(e.end)) : startMs + (e.dur || 0), len = Math.max(0, endMs - startMs);
    const w = tzParts(startMs, zone);
    const ex = new Set(e.ex.map(x => x.allDay ? 'D' + keyOf(x.y, x.mo, x.d) : 'T' + Math.round(toInst(x) / 6e4)));
    let starts = [startMs];
    if (e.rrule && !e.recur) starts = rruleDays(e.rrule, { day: dayUtc(w.y, w.mo, w.d), mins: w.h * 60 + w.mi }, endDayLimit, fromDayLimit - 62 * 864e5).map(d => { const t = ymd(d); return zonedMs(t.y, t.mo, t.d, w.h, w.mi, zone); });
    e.rdates.forEach(x => starts.push(x.allDay ? zonedMs(x.y, x.mo, x.d, w.h, w.mi, zone) : toInst(x)));
    for (const st of starts) {
      const k = 'T' + Math.round(st / 6e4), p = tzParts(st, zone), dkey = 'D' + keyOf(p.y, p.mo, p.d);
      if (ex.has(k) || ex.has(dkey)) continue;
      if (e.rrule && !e.recur && moved.has(e.uid + '|' + k)) continue;
      add(e, st, null, st + len, null);
    }
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start || '') < (b.start || '') ? -1 : 1).map((e, i) => ({ ...e, id: 'g' + i }));
}
