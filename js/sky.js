'use strict';
/* Bloom Planner: real sun and moon positions, moon phase, weather in the sky, fonts, and light/dark/auto theme.
   Sun and moon maths follow the well-known SunCalc formulas (Vladimir Agafonkin, BSD licence). */

const RAD = Math.PI / 180, J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
const toDays = d => d / 864e5 - 0.5 + J1970 - J2000;
const rightAsc = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const decl = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
const azim = (H, phi, dec) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
const altit = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const sidereal = (d, lw) => RAD * (280.16 + 360.9856235 * d) - lw;
function sunCoords(d) {
  const M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  return { dec: decl(L, 0), ra: rightAsc(L, 0) };
}
function moonCoords(d) {
  const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.229350 * d);
  const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F);
  return { ra: rightAsc(l, b), dec: decl(l, b), dist: 385001 - 20905 * Math.cos(M) };
}
function bodyPos(date, lat, lng, coords) { const lw = RAD * -lng, phi = RAD * lat, d = toDays(date), c = coords(d), H = sidereal(d, lw) - c.ra; return { az: azim(H, phi, c.dec), alt: altit(H, phi, c.dec) }; }
function moonPhase(date) {
  const d = toDays(date), s = sunCoords(d), m = moonCoords(d), sd = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi));
  const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
}
const PHASE_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
const phaseName = p => PHASE_NAMES[Math.round(p * 8) % 8];

/* where are we? the weather city if set, otherwise a guess from the computer's time zone */
function here() {
  if (state.wx && state.wx.lat != null) return { lat: state.wx.lat, lon: state.wx.lon, known: true };
  return { lat: 40, lon: clamp(-new Date().getTimezoneOffset() / 60 * 15, -180, 180), known: false };
}
function sunNow(date = new Date()) { const h = here(); const p = bodyPos(date, h.lat, h.lon, sunCoords); return { ...p, altDeg: p.alt / RAD }; }
function moonNow(date = new Date()) { const h = here(); const p = bodyPos(date, h.lat, h.lon, moonCoords); return { ...p, altDeg: p.alt / RAD, ...moonPhase(date) }; }
/* time zone of the weather city (IANA name from Open-Meteo); empty means this computer's own */
function placeTz() { const w = state.wx || {}; return w.tz || (w.data && w.data.timezone && w.data.timezone !== 'GMT' ? w.data.timezone : '') || ''; }
function validTz(tz) { try { if (tz) new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch { return ''; } }
/* minutes the zone is ahead of UTC at a moment */
function tzOffset(tz, date = new Date()) {
  if (!validTz(tz)) return -date.getTimezoneOffset();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - date.getTime()) / 6e4);
}
/* wall-clock parts of a moment in the place's zone */
function placeParts(date = new Date(), tz = placeTz()) { const d = new Date(date.getTime() + tzOffset(tz, date) * 6e4); return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), dow: d.getUTCDay(), ms: date.getMilliseconds() }; }
/* sunrise and sunset for the place's current day, in its own time zone */
function sunTimes(day = new Date()) {
  const h = here(); const tz = placeTz(); const p = placeParts(day, tz);
  const mid = Date.UTC(p.y, p.mo, p.d) - tzOffset(tz, day) * 6e4; // that day's midnight at the place
  const alt = m => bodyPos(new Date(mid + m * 6e4), h.lat, h.lon, sunCoords).alt / RAD + 0.833;
  let rise = null, set = null, prev = alt(0);
  for (let m = 5; m <= 1440; m += 5) {
    const cur = alt(m);
    if (prev < 0 && cur >= 0 && !rise) rise = new Date(mid + (m - 5 + 5 * (-prev / (cur - prev))) * 6e4);
    if (prev >= 0 && cur < 0 && !set) set = new Date(mid + (m - 5 + 5 * (prev / (prev - cur))) * 6e4);
    prev = cur;
  }
  return { rise, set, polar: !rise && !set ? (prev >= 0 ? 'day' : 'night') : '' };
}
/* a time shown in the weather city's zone */
const clock = d => { if (!d) return '–'; const tz = validTz(placeTz()); return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) }).toLowerCase().replace(/\s/g, ' '); };
/* sky x/y for an azimuth (radians from south, west positive) and altitude */
function skyXY(az, altDeg) { const flipS = here().lat < 0 ? -1 : 1; const a = clamp(az * flipS / RAD, -115, 115); return { x: 600 + a / 115 * 540, y: altDeg > 0 ? 150 - 285 * Math.sqrt(Math.min(altDeg, 70) / 70) : 150 - Math.max(altDeg, -10) * 3 }; }

/* sky colours blend with the sun's height */
const SKY_KEYS = [
  [-18, ['#121636', '#1c2350', '#2d3268']], [-9, ['#232a5e', '#3b3a78', '#5a4a86']], [-3, ['#565a9e', '#b07fa6', '#f1a98a']],
  [2, ['#9ab0dc', '#f2c3b4', '#fbd59e']], [10, ['#9cc4ea', '#cfe2f2', '#f5efe4']], [25, ['#8fc0ec', '#c4e0f4', '#eaf4f4']],
];
function mix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function skyColors(altDeg) {
  if (altDeg <= SKY_KEYS[0][0]) return SKY_KEYS[0][1];
  for (let i = 1; i < SKY_KEYS.length; i++) if (altDeg <= SKY_KEYS[i][0]) { const [a0, c0] = SKY_KEYS[i - 1], [a1, c1] = SKY_KEYS[i]; const t = (altDeg - a0) / (a1 - a0); return c0.map((c, j) => mix(c, c1[j], t)); }
  return SKY_KEYS[SKY_KEYS.length - 1][1];
}

/* current weather, if fresh enough (3 hours) */
function wxNow() { const w = state.wx; if (!w || !w.data || Date.now() - w.at > 3 * 3600e3) return null; const c = w.data.current.weather_code; return { code: c, kind: c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : c === 3 ? 'overcast' : c === 2 ? 'cloudy' : 'clear' }; }

function moonSvg(cx, cy, r, phase) {
  const k = Math.cos(2 * Math.PI * phase); const right = phase < 0.5; const crescent = k > 0; const rx = Math.abs(k) * r;
  const outer = right ? 1 : 0; const ret = right ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
  const lit = `M${cx} ${cy - r} A${r} ${r} 0 0 ${outer} ${cx} ${cy + r} A${rx.toFixed(2)} ${r} 0 0 ${ret} ${cx} ${cy - r}z`;
  return `<circle cx="${cx}" cy="${cy}" r="${r * 2.2}" fill="#fff9e0" opacity=".08"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fdf6dc" opacity=".16"/><path d="${lit}" fill="#fdf6dc"/>
    <circle cx="${cx - r * .3}" cy="${cy - r * .2}" r="${r * .16}" fill="#e9dfbf" opacity=".6"/><circle cx="${cx + r * .25}" cy="${cy + r * .3}" r="${r * .11}" fill="#e9dfbf" opacity=".6"/>`;
}

/* ---------- theme: light, dark, auto (dark from sunset to sunrise) ---------- */
function isDarkNow() { const m = state.settings.theme || 'light'; if (m === 'dark') return true; if (m === 'light') return false; return sunNow().altDeg < -0.833; }
function applyTheme() { document.documentElement.dataset.theme = isDarkNow() ? 'dark' : 'light'; document.documentElement.dataset.font = state.settings.font || 'soft'; }
setInterval(() => { const before = document.documentElement.dataset.theme; applyTheme(); if (before !== document.documentElement.dataset.theme && route !== 'today') render(); }, 60 * 1000);
ACT.theme = el => { state.settings.theme = el.dataset.v; save(); applyTheme(); render(); };
const FONTS = [
  ['soft', 'Soft & warm', 'Fraunces with Plus Jakarta Sans'],
  ['editorial', 'Editorial', 'Playfair Display with DM Sans'],
  ['bookish', 'Bookish', 'Lora with Nunito'],
  ['modern', 'Modern', 'Outfit everywhere'],
  ['original', 'Original', 'Instrument Serif with Inter'],
];
ACT.font = el => { state.settings.font = el.dataset.v; save(); applyTheme(); render(); };
function themeSwitch(compact) {
  const m = state.settings.theme || 'light';
  return `<div class="seg${compact ? ' compact' : ''}">${[['light', '☀️', 'Light'], ['dark', '🌙', 'Dark'], ['auto', '🌗', 'Auto']].map(([v, e, l]) => `<button class="${m === v ? 'on' : ''}" data-act="theme" data-v="${v}" title="${l} mode">${e} ${l}</button>`).join('')}</div>`;
}

/* ---------- birds fly around the sky ---------- */
let flightRaf = null, birdsPaused = false;
function startFlight() {
  cancelAnimationFrame(flightRaf);
  const step = () => {
    const els = $$('.hero .fitem.flybird'); if (!els.length) { flightRaf = null; return; }
    if (!birdsPaused && !placing) {
      const t = performance.now() / 1000; const night = sunNow().altDeg < -2;
      for (const el of els) {
        const h = Number(el.dataset.h), hx = Number(el.dataset.x), hy = Number(el.dataset.y);
        if (night && el.classList.contains('bfly')) { el.classList.add('resting'); el.setAttribute('transform', `translate(${hx.toFixed(1)} ${266 + h % 18}) scale(.8)`); continue; }
        el.classList.remove('resting');
        const bf = el.classList.contains('bfly');
        // butterflies wander slower loops low over the flowers, with little zig-zags; birds sweep wide figure-eights
        const A = bf ? 50 + h % 90 : 140 + h % 220, B = bf ? 16 + h % 18 : 14 + h % 26, w = 2 * Math.PI / (bf ? 16 + h % 14 : 26 + h % 24), ph = (h % 628) / 100;
        const cx = clamp(hx, 120 + A * .4, 1080 - A * .4);
        const a = w * t + ph; const x = clamp(cx + A * Math.sin(a) + (bf ? 6 * Math.sin(7 * a) : 0), 60, 1140);
        const y = bf ? clamp(hy + B * Math.sin(2 * a) + 7 * Math.sin(11 * a), 80, 212) : clamp(hy + B * Math.sin(2 * a) + 6 * Math.sin(5 * a), 24, 172);
        const dir = Math.cos(a) >= 0 ? 1 : -1;
        el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir} 1)`);
      }
    }
    flightRaf = requestAnimationFrame(step);
  };
  flightRaf = requestAnimationFrame(step);
}
document.addEventListener('mouseover', e => { birdsPaused = !!(e.target.closest && e.target.closest('.flybird')); });
