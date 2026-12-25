/* Bloom 1.16: the landscape follows the real weather where you are.
   Fog drifts through the valley, rain falls fine, steady or heavy, snow comes light or thick, clouds pile up when it's cloudy,
   and wind bends the trees and grass, speeds the clouds and blows leaves about. In rain or snow the boy in the Quiet corner
   opens an umbrella and the cats climb into his lap. Settings has a "Preview weather" picker to see each one. */

let WXP = ''; // weather preview picked in Settings (this visit only)
const WX_PRESETS = {
  clear: ['Clear', 0, 8], partly: ['Partly cloudy', 2, 10], overcast: ['Overcast', 3, 12], fog: ['Fog', 45, 3],
  drizzle: ['Drizzle', 53, 8], rain: ['Rain', 63, 14], heavy: ['Heavy rain', 65, 24], storm: ['Thunderstorm', 95, 40],
  snowL: ['Light snow', 71, 6], snowH: ['Heavy snow', 75, 20], windy: ['Windy', 2, 52],
};
const WX_LVL = { 51: 1, 53: 2, 55: 3, 56: 1, 57: 2, 61: 1, 63: 2, 65: 3, 66: 2, 67: 3, 80: 1, 81: 2, 82: 3, 71: 1, 73: 2, 75: 3, 77: 1, 85: 1, 86: 3, 95: 3, 96: 3, 99: 3 };
function wxKindOf(c) { return c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : c === 3 ? 'overcast' : c === 2 ? 'cloudy' : 'clear'; }
function wxInfo() {
  let code, wind;
  if (WXP && WX_PRESETS[WXP]) [, code, wind] = WX_PRESETS[WXP];
  else {
    const w = state.wx; if (!w || !w.data || !w.data.current || Date.now() - w.at > 3 * 3600e3) return null;
    code = w.data.current.weather_code; wind = +w.data.current.wind_speed_10m || 0; if (w.units === 'fahrenheit') wind *= 1.609;
  }
  const kind = wxKindOf(code), lvl = WX_LVL[code] || 0;
  return { code, kind, lvl, drizzle: code >= 51 && code <= 57, wind, windy: wind >= 30, gale: wind >= 50, wet: kind === 'rain' || kind === 'storm' || kind === 'snow', snow: kind === 'snow' };
}
wxNow = function () { const i = wxInfo(); return i && { code: i.code, kind: i.kind }; };
function wxCloudCount(kind) { const i = wxInfo(); return { clear: i && i.code === 1 ? 4 : 2, cloudy: 9, overcast: 14, rain: 12, storm: 14, snow: 11, fog: 5 }[kind] || 2; }
function wxCloudSpeed() { const i = wxInfo(); return 1 + (i ? i.wind : 0) / 18; }
function wxWindClass() { const i = wxInfo(); setTimeout(() => { document.body.classList.toggle('wx-windy', !!(i && i.windy)); document.body.classList.toggle('wx-gale', !!(i && i.gale)); }, 0); }

// how far a drop or flake drifts sideways per unit it falls (wind blows right to left)
function wxSlant(i, snow) { return -((snow ? .12 : .08) + Math.min(70, i.wind) * (snow ? .016 : .011)); }

/* All the falling, drifting weather for one scene.
   where: 'hero' (the big landscape) or 'nook' (the Quiet corner). top/bottom: the scene's y range. */
function wxFxSvg(where, night, top, bottom, opt = {}) {
  const i = wxInfo(); wxWindClass();
  if (!i) return where === 'hero' ? snowLayer(false) : '';
  const r = rng(where === 'hero' ? 77 : 78), W = 1200, fall = bottom - top + 40;
  let out = '';
  if (i.kind === 'fog') {
    const fc = night ? '#8d93a6' : '#eef0f4';
    out += `<defs><radialGradient id="wxFog-${where}"><stop offset="0" stop-color="${fc}" stop-opacity=".9"/><stop offset=".6" stop-color="${fc}" stop-opacity=".45"/><stop offset="1" stop-color="${fc}" stop-opacity="0"/></radialGradient>
      <linearGradient id="wxHaze-${where}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fc}" stop-opacity="0"/><stop offset=".55" stop-color="${fc}" stop-opacity=".5"/><stop offset="1" stop-color="${fc}" stop-opacity=".3"/></linearGradient></defs>
      <rect y="${top + (bottom - top) * .3}" width="${W}" height="${(bottom - top) * .7}" fill="url(#wxHaze-${where})"/>`;
    const banks = where === 'hero' ? 9 : 6;
    for (let k = 0; k < banks; k++) {
      const y = top + (bottom - top) * (.42 + .55 * k / banks) + r() * 14, rx = 260 + r() * 260, ry = 22 + r() * 26;
      out += `<g class="wx-fog" style="animation-duration:${(34 + r() * 40).toFixed(0)}s;animation-delay:${(-r() * 60).toFixed(0)}s;--fx:${(80 + r() * 140).toFixed(0)}px"><ellipse cx="${(r() * W).toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="url(#wxFog-${where})" opacity="${(.55 + r() * .35).toFixed(2)}"/></g>`;
    }
  }
  if (i.kind === 'rain' || i.kind === 'storm') {
    const lv = i.kind === 'storm' ? 3 : i.lvl || 2;
    const P = i.drizzle ? { n: 180, len: 6, w: .9, op: .5, d: [1.05, 1.5] }
      : lv === 1 ? { n: 100, len: 12, w: 1.1, op: .45, d: [.75, 1] } : lv === 2 ? { n: 150, len: 17, w: 1.4, op: .5, d: [.6, .82] } : { n: 230, len: 26, w: 1.9, op: .55, d: [.42, .58] };
    const s = wxSlant(i, false), dx = s * fall, col = night ? '#a2b0cc' : '#7a8fb2';
    out += `<g class="wx-rain" style="--dx:${dx.toFixed(0)}px;--dy:${fall}px"${opt.mask ? ` mask="url(#${opt.mask})"` : ''}>`;
    for (let k = 0; k < P.n; k++) {
      const x = r() * (W - dx), len = P.len * (.75 + r() * .5);
      out += `<path d="M${x.toFixed(0)} ${(top - 30).toFixed(0)} l${(s * len).toFixed(1)} ${len.toFixed(1)}" stroke="${col}" stroke-width="${P.w}" stroke-linecap="round" opacity="${(P.op * (.7 + r() * .3)).toFixed(2)}" style="animation-duration:${(P.d[0] + r() * (P.d[1] - P.d[0])).toFixed(2)}s;animation-delay:${(-r() * 2).toFixed(2)}s"/>`;
    }
    out += '</g>';
    if (!i.drizzle && lv >= 2) { // splashes on the grass
      out += `<g class="wx-splash">${Array.from({ length: lv === 3 ? 46 : 24 }, () => `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(bottom - 4 - r() * (where === 'hero' ? 46 : 40)).toFixed(0)}" rx="${(3 + r() * 2).toFixed(1)}" ry="1.2" fill="none" stroke="${col}" stroke-width=".9" style="animation-delay:${(-r() * 1.2).toFixed(2)}s;animation-duration:${(.7 + r() * .5).toFixed(2)}s"/>`).join('')}</g>`;
    }
    if (where === 'hero' && !i.drizzle) { // rings on the lake
      out += `<g class="wx-ripple">${Array.from({ length: lv === 3 ? 26 : 14 }, () => `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(LAKE_TOP + 4 + r() * (LAKE_BOT - LAKE_TOP - 8)).toFixed(0)}" rx="5" ry="1.4" fill="none" stroke="#fff" stroke-width=".8" style="animation-delay:${(-r() * 2).toFixed(2)}s;animation-duration:${(1.4 + r() * .8).toFixed(2)}s"/>`).join('')}</g>`;
    }
    if (i.kind === 'storm') out += `<rect class="flash" y="${top}" width="${W}" height="${bottom - top}" fill="#fff"/>`;
  }
  if (i.kind === 'snow') {
    const lv = i.lvl || 2, P = [null, { n: 70, r: [1, 2.2], d: [9, 14] }, { n: 130, r: [1.2, 2.8], d: [7, 11] }, { n: 230, r: [1.5, 3.4], d: [5, 8.5] }][lv];
    const s = wxSlant(i, true), dx = s * fall;
    out += `<g class="wx-snow" style="--dx:${dx.toFixed(0)}px;--dy:${fall}px"${opt.mask ? ` mask="url(#${opt.mask})"` : ''}>`;
    for (let k = 0; k < P.n; k++) {
      out += `<g style="animation-duration:${(P.d[0] + r() * (P.d[1] - P.d[0])).toFixed(1)}s;animation-delay:${(-r() * 14).toFixed(1)}s"><circle cx="${(r() * (W - dx)).toFixed(0)}" cy="${top - 10}" r="${(P.r[0] + r() * (P.r[1] - P.r[0])).toFixed(1)}" fill="#fff" opacity="${(.65 + r() * .35).toFixed(2)}" style="animation-duration:${(1.8 + r() * 2).toFixed(1)}s;animation-delay:${(-r() * 3).toFixed(1)}s"/></g>`;
    }
    out += '</g>';
  }
  if (i.windy && !i.wet) { // leaves and gusts blowing through
    const lc = ['#d9a441', '#c8643a', '#8fb04a', '#e0b85a', '#b5552f'];
    out += `<g class="wx-leaves">${Array.from({ length: i.gale ? 14 : 8 }, () => `<g transform="translate(${(1150 + r() * 120).toFixed(0)} ${(top + (bottom - top) * (.25 + r() * .6)).toFixed(0)})"><g class="wx-leaf" style="animation-duration:${(5 + r() * 4).toFixed(1)}s;animation-delay:${(-r() * 9).toFixed(1)}s"><path d="M0 0 q5 -5 10 0 q-5 5 -10 0z" fill="${lc[Math.floor(r() * lc.length)]}"/></g></g>`).join('')}</g>`;
    if (where === 'hero') out += Array.from({ length: 5 }, (_, k) => `<path class="nk-wind wx-gust" style="animation-delay:${(-k * 1.3).toFixed(1)}s;animation-duration:3s" d="M${100 + k * 230} ${(top + 60 + k * 38).toFixed(0)} q60 -14 120 0 t120 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="${night ? .14 : .45}"/>`).join('');
  }
  return out;
}

/* ---- the Quiet corner: umbrella, sheltered rain, and the cats in his lap ---- */
const NK_UMB = { cx: -14, rim: -118, half: 64 }; // in the boy's own units
function nkUmbrella(N, i) {
  const c = N ? '#c9a24a' : '#f2c14e', cD = N ? '#a8853a' : '#d9a23a', { cx, rim, half } = NK_UMB, topY = rim - 40;
  return `<g class="nk-umb${i.windy ? ' gusty' : ''}">
      <path d="M12 -38 L${cx} ${topY}" stroke="#4a3a30" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M${cx + half} ${rim} ${Array.from({ length: 6 }, (_, k) => { const x1 = cx + half - (k + 1) * half / 3; return `Q${(x1 + half / 6).toFixed(1)} ${rim - 8} ${x1.toFixed(1)} ${rim}`; }).join(' ')} L${cx - half} ${rim - 1} C${cx - half} ${topY + 6} ${cx - 20} ${topY} ${cx} ${topY} C${cx + 20} ${topY} ${cx + half} ${topY + 6} ${cx + half} ${rim}Z" fill="${c}"/>
      ${[-2, -1, 0, 1, 2].map(k => `<path d="M${cx} ${topY} Q${(cx + k * half / 3.2).toFixed(1)} ${topY + 10} ${(cx + k * half / 3 * 1.02).toFixed(1)} ${rim - 3}" stroke="${cD}" stroke-width="1.2" fill="none" opacity=".8"/>`).join('')}
      <path d="M${cx - half + 6} ${rim - 6} C${cx - half + 10} ${topY + 12} ${cx - 24} ${topY + 5} ${cx - 8} ${topY + 3}" stroke="#fff" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${topY - 2}" r="2.4" fill="#4a3a30"/>
      <path d="M12 -38 q1 7 -5 7" stroke="#4a3a30" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M12 -60 L13 -40" stroke="${N ? '#35577e' : '#4a86c8'}" stroke-width="10" stroke-linecap="round"/><circle cx="12" cy="-39" r="4.3" fill="#c68a5e"/>`;
}
const nkBoyBase = nookBoy;
nookBoy = function (N) {
  const h = nkBoyBase(N), i = wxInfo();
  if (!i || !i.wet) return h;
  return h.replace('<g class="nk-head">', nkUmbrella(N, i) + '<g class="nk-head">');
};
// the boy stands at translate(220) + translate(652 254) scale(1.35) inside the nook picture
const NK_BOY = { x: 872, y: 254, s: 1.35 };
function nkShelterMask(i) {
  const { cx, rim, half } = NK_UMB, s = wxSlant(i, i.snow);
  const L = NK_BOY.x + (cx - half + 4) * NK_BOY.s, R = NK_BOY.x + (cx + half - 4) * NK_BOY.s, Y = NK_BOY.y + rim * NK_BOY.s, d = (300 - Y) * s;
  return `<mask id="nkShelter" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="300"><rect width="1200" height="300" fill="#fff"/><path d="M${L.toFixed(0)} ${(Y - 6).toFixed(0)} Q${((L + R) / 2).toFixed(0)} ${(Y - 60).toFixed(0)} ${R.toFixed(0)} ${(Y - 6).toFixed(0)} L${(R + d).toFixed(0)} 300 L${(L + d).toFixed(0)} 300Z" fill="#000"/></mask>`;
}
const nookSceneBase = nookScene;
nookScene = function () {
  let h = nookSceneBase(); const i = wxInfo(); const N = sunNow().altDeg < -4;
  if (!i) return h;
  const fx = wxFxSvg('nook', N, 0, 300, { mask: i.wet ? 'nkShelter' : '' });
  if (i.kind === 'overcast' || i.wet || i.kind === 'fog') h = h.replace('<rect width="1200" height="300" fill="url(#nkSky)"/>', `<rect width="1200" height="300" fill="url(#nkSky)"/><rect width="1200" height="300" fill="${N ? '#20232e' : '#9aa2b2'}" opacity="${i.kind === 'storm' ? .5 : i.wet ? .38 : .26}"/>`);
  if (i.wet) h = h.replace('<svg class="nook-svg"', '<svg class="nook-svg wx-wetnook"');
  return h.replace(/<\/svg>\s*$/, `${i.wet ? `<defs>${nkShelterMask(i)}</defs>` : ''}${fx}</svg>`);
};

// cats: in rain or snow they head for the boy and curl up in his lap under the umbrella
const NK_LAP = { O: { x: 858, y: 244, rot: 14 }, W: { x: 834, y: 224, rot: 34 } };
const nkSceneBase = nkNextScene;
nkNextScene = function () {
  const i = wxInfo();
  if (i && i.wet) { NKC.scene = 'lap'; NKC.hist.push('lap'); if (NKC.hist.length > 6) NKC.hist.shift();
    for (const id of ['O', 'W']) { const c = NKC.cats[id];
      if (c.lap) { c.q.push({ k: 'stay' }); continue; }
      c.q.push({ k: 'wait', t: id === 'W' ? nkRand(.6, 1.6) : 0 }, { k: 'walk', x: 790 - (id === 'W' ? 24 : 0), run: true }, { k: 'face', dir: 1 }, { k: 'hop', x: NK_LAP[id].x, y: NK_LAP[id].y, rot: NK_LAP[id].rot, ks: .88, lap: true }, { k: 'face', dir: -1 }, { k: 'stay' }); }
    return; }
  for (const id of ['O', 'W']) { const c = NKC.cats[id]; if (c.lap) c.q.push({ k: 'face', dir: -1 }, { k: 'hop', x: 790 - (id === 'W' ? 30 : 0), y: id === 'W' ? 260 : 259, rot: 0, ks: 1, lap: false }, { k: 'wait', t: 1 }); }
  if (NKC.cats.O.lap || NKC.cats.W.lap) return;
  nkSceneBase();
};
const nkCatStepBase = nkCatStep;
nkCatStep = function (id, dt) {
  const c = NKC.cats[id], a = c.a;
  if (a && a.k === 'hop') {
    a.u += dt; if (a.x0 == null) { a.x0 = c.x; a.y0 = c.y; a.r0 = c.rot || 0; a.k0 = c.ks || 1; c.curl = false; }
    const u = Math.min(1, a.u / .75), e = nkEase(u);
    c.x = a.x0 + (a.x - a.x0) * e; c.y = a.y0 + (a.y - a.y0) * e - 26 * Math.sin(Math.PI * u); c.walk = u < .15 || u > .85 ? 0 : .3; c.sit = false; c.rot = a.r0 + (a.rot - a.r0) * e; c.ks = a.k0 + (a.ks - a.k0) * e;
    if (u >= 1) { c.x = a.x; c.y = a.y; c.lap = a.lap; c.a = null; }
    return false;
  }
  if (a && a.k === 'stay') { // curled up while it rains; leaves when the weather clears
    a.u += dt; c.walk = 0; c.sit = false; c.curl = a.u > .5; c.doze = a.u > 2.5 && (a.u % 16) < 12.5;
    const i = wxInfo(); if (!i || !i.wet) { c.curl = c.doze = c.look = false; c.a = null; }
    return false;
  }
  return nkCatStepBase(id, dt);
};

// ---- Settings: preview each kind of weather ----
function wxPreviewField() {
  return `<label class="field">Preview weather on the landscape<select class="input" data-bind="wxPreview"><option value="">Live weather${state.wx && state.wx.place ? ` (${esc(state.wx.place.split(',')[0])})` : ''}</option>${Object.entries(WX_PRESETS).map(([k, v]) => `<option value="${k}" ${WXP === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><span class="small faint">Only for this visit. It goes back to live weather when you reopen Bloom.</span></label>`;
}
BINDS.wxPreview = el => { WXP = el.value; NKC.bar = {}; for (const id of ['O', 'W']) { const c = NKC.cats[id]; c.q = []; if (c.a && (c.a.k === 'stay' || c.a.k === 'sync' || c.a.k === 'follow')) c.a = null; } toast('Weather preview', WXP ? WX_PRESETS[WXP][0] + ' — open Today to see it' : 'Back to the live weather', '🌦️'); };
