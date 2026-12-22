'use strict';
/* Bloom Planner: illustrated SVG pieces (meadow, flowers, glass, faces, sleep arc, bookshelf, forest). */

const FLOWER_COLS = ['#e87c8f', '#8f86d6', '#f2a65a', '#e9c94f', '#d77fb6', '#7aa6dc', '#ef8d6f', '#b08ad8'];

function skyFor(hour) {
  if (hour < 5 || hour >= 21) return { top: '#1d2352', mid: '#2f3470', low: '#4b4a86', night: true, hill: .55 };
  if (hour < 8) return { top: '#b8c6ea', mid: '#efd0c6', low: '#fbd7b0', hill: .9 };
  if (hour < 17) return { top: '#93c3ec', mid: '#c4e0f4', low: '#eaf4f4', hill: 1 };
  if (hour < 19) return { top: '#9ab0dc', mid: '#f2c3b4', low: '#fbd59e', hill: .92 };
  return { top: '#4e4f92', mid: '#b07fa6', low: '#f1a98a', hill: .75 };
}

/* one flower: x, ground y, stem height, style index, colour, bloom 0..1 */
function flowerSvg(x, y, hgt, kind, col, bloom, title, hid) {
  const top = y - hgt;
  let head = '';
  const s = 1.25 * (0.35 + 0.65 * bloom);
  if (bloom <= 0) {
    head = `<ellipse cx="${x}" cy="${top - 4}" rx="6" ry="10" fill="${col}" opacity=".55"/><path d="M${x - 7} ${top - 2} q7 12 14 0 q-2 8 -7 9 q-5 -1 -7 -9z" fill="#7fb26e"/>`;
  } else if (kind === 0) { // daisy
    const r = 13 * s; let p = '';
    for (let i = 0; i < 10; i++) { const a = i * 36; p += `<ellipse cx="${x}" cy="${top - r * .62}" rx="${r * .32}" ry="${r * .62}" fill="${col}" transform="rotate(${a} ${x} ${top})"/>`; }
    head = p + `<circle cx="${x}" cy="${top}" r="${r * .38}" fill="#f6cf58"/>`;
  } else if (kind === 1) { // tulip
    const r = 11 * s;
    head = `<path d="M${x - r} ${top - r * .2} q0 ${r * 1.3} ${r} ${r * 1.3} q${r} 0 ${r}-${r * 1.3} l-${r * .45} ${r * .5} l-${r * .55}-${r * .95} l-${r * .55} ${r * .95}z" fill="${col}"/>`;
  } else if (kind === 2) { // round bloom
    const r = 10 * s; let p = '';
    for (let i = 0; i < 6; i++) { const a = i * 60 * Math.PI / 180; p += `<circle cx="${x + Math.cos(a) * r * .7}" cy="${top + Math.sin(a) * r * .7}" r="${r * .62}" fill="${col}"/>`; }
    head = p + `<circle cx="${x}" cy="${top}" r="${r * .45}" fill="#fff3c9" opacity=".9"/><circle cx="${x}" cy="${top}" r="${r * .2}" fill="#5b4f8f"/>`;
  } else { // lupin spike
    const r = 6 * s; let p = '';
    for (let i = 0; i < 7; i++) p += `<ellipse cx="${x + (i % 2 ? 3 : -3)}" cy="${top + 10 - i * 6 * s}" rx="${r}" ry="${r * .8}" fill="${col}" opacity="${1 - i * .06}"/>`;
    head = p;
  }
  const leaf = `<path d="M${x} ${y - hgt * .35} q-14 -4 -16 -14 q12 0 16 10" fill="#78b36c"/><path d="M${x} ${y - hgt * .55} q13 -3 15 -13 q-11 0 -15 9" fill="#8cc27c"/>`;
  return `<g class="flower sway" ${hid ? `data-act="flower" data-id="${hid}"` : ''} style="animation-delay:${(x % 7) * -.6}s"><title>${esc(title || '')}</title>
    <path d="M${x} ${y} C${x - 3} ${y - hgt * .5} ${x + 3} ${y - hgt * .7} ${x} ${top}" stroke="#5f9a58" stroke-width="2.4" fill="none"/>${leaf}${head}</g>`;
}

function pine(x, y, s, c) { return `<g><rect x="${x - 1.5 * s}" y="${y - 4 * s}" width="${3 * s}" height="${6 * s}" fill="#7a6250"/><path d="M${x} ${y - 30 * s} L${x + 9 * s} ${y - 14 * s} L${x + 5 * s} ${y - 14 * s} L${x + 11 * s} ${y - 3 * s} L${x - 11 * s} ${y - 3 * s} L${x - 5 * s} ${y - 14 * s} L${x - 9 * s} ${y - 14 * s}z" fill="${c}"/></g>`; }
function cloud(x, y, s, o = .9) { return `<g opacity="${o}"><ellipse cx="${x}" cy="${y}" rx="${34 * s}" ry="${12 * s}" fill="#fff"/><circle cx="${x - 10 * s}" cy="${y - 8 * s}" r="${13 * s}" fill="#fff"/><circle cx="${x + 10 * s}" cy="${y - 12 * s}" r="${16 * s}" fill="#fff"/></g>`; }

const SKY_UP = 150; // extra sky above the old top edge, so the sun and moon stay in view for longer
let SHADOW = { dx: .3, len: 1.2, op: .2 }; // set by heroScene from the sun's position
function heroScene() {
  const now = new Date(); const W = 1200, H = 300; const r = rng(7); const habits = state.habits;
  const sun = sunNow(now), moon = moonNow(now), wx = wxNow(); const kind = wx ? wx.kind : 'clear';
  let [top, mid, low] = skyColors(sun.altDeg);
  const grey = ['overcast', 'rain', 'storm', 'snow', 'fog'].includes(kind); const night = sun.altDeg < -6;
  if (grey) { const g = night ? '#2a2d3a' : '#a3aab8'; const t = kind === 'storm' ? .65 : kind === 'rain' ? .55 : .45; top = mix(top, g, t); mid = mix(mid, g, t * .9); low = mix(low, night ? '#3a3d4a' : '#c9cdd4', t * .8); }
  const sky = { top, mid, low, night };
  let orb = '';
  // stars fade in after sunset
  if (sun.altDeg < -3 && !grey) { const op = clamp((-sun.altDeg - 3) / 9, 0, 1); orb += Array.from({ length: 70 }, () => `<circle class="twinkle" style="animation-delay:${(r() * 3).toFixed(2)}s" cx="${(r() * W).toFixed(0)}" cy="${(-SKY_UP + r() * (175 + SKY_UP)).toFixed(0)}" r="${(r() * 1.4 + .4).toFixed(1)}" fill="#fff" opacity="${op.toFixed(2)}"/>`).join(''); }
  // the sun, where it really is in the sky right now
  if (sun.altDeg > -5) {
    const { x: sx, y: sy } = skyXY(sun.az, sun.altDeg); const low2 = sun.altDeg < 7; const col = low2 ? '#ffd39a' : '#fff4cf';
    const rays = !grey && sun.altDeg > 2 ? Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<path d="M${sx} ${sy} L${sx + Math.cos(a) * 200} ${sy + Math.sin(a) * 200} L${sx + Math.cos(a + .08) * 200} ${sy + Math.sin(a + .08) * 200}z" fill="#fff6d8" opacity=".09"/>`; }).join('') : '';
    orb += `<g opacity="${grey ? .45 : 1}" data-tip="Sun · ${Math.round(sun.altDeg)}° above the horizon${here().known ? '' : ' (set your city for exact position)'}">${rays}<circle cx="${sx}" cy="${sy}" r="${low2 ? 80 : 60}" fill="url(#sunGlow)"/><circle cx="${sx}" cy="${sy}" r="${low2 ? 28 : 24}" fill="${col}"/></g>`;
  }
  // the moon with its real phase and position
  if (moon.altDeg > -3) { const { x: mx, y: my } = skyXY(moon.az, moon.altDeg); orb += `<g opacity="${sun.altDeg > 0 ? .55 : grey ? .5 : 1}" data-tip="${phaseName(moon.phase)} · ${Math.round(moon.fraction * 100)}% lit">${moonSvg(mx, my, 18, moon.phase)}</g>`; }
  const ccol = night ? (grey ? '#4b4f63' : '#5a5f80') : kind === 'rain' || kind === 'storm' ? '#c3c8d2' : kind === 'overcast' || kind === 'snow' ? '#e4e7ec' : '#fff';
  const nClouds = { clear: 2, cloudy: 5, overcast: 9, rain: 9, storm: 9, snow: 8, fog: 4 }[kind] || 2; const cr = rng(31);
  const clouds = Array.from({ length: nClouds }, (_, i) => `<g class="drift" style="animation-duration:${(90 + cr() * 90).toFixed(0)}s;animation-delay:${(-cr() * 120).toFixed(0)}s">${cloud(cr() * 1100, -110 + cr() * 190, .6 + cr() * (grey ? .9 : .5), night ? .5 : .85).replace(/#fff/g, ccol)}</g>`).join('');
  const balloon = (night || grey || sun.altDeg < 3) ? '' : `<g transform="translate(860 -40)"><g class="bob"><path d="M0 46 C-30 20 -26 -4 0 -4 C26 -4 30 20 0 46z" fill="#f19a7d"/><path d="M0 46 C-12 20 -10 -4 0 -4 C10 -4 12 20 0 46z" fill="#f8d36a"/><path d="M-22 14 h44" stroke="#fff" stroke-width="2" opacity=".5"/><rect x="-6" y="52" width="12" height="9" rx="2" fill="#9a6a48"/><path d="M-9 40 L-5 52 M9 40 L5 52" stroke="#9a6a48" stroke-width="1"/></g></g>`;
  const birds = '';
  const rainFx = kind === 'rain' || kind === 'storm' ? `<g class="rainfall">${Array.from({ length: 90 }, () => `<path d="M${(r() * 1260).toFixed(0)} ${(-SKY_UP - r() * 300).toFixed(0)} l-6 16" stroke="${night ? '#9aa8c8' : '#7f93b5'}" stroke-width="1.3" opacity=".55" style="animation-duration:${(.7 + r() * .5).toFixed(2)}s;animation-delay:${(-r() * 2).toFixed(2)}s"/>`).join('')}</g>${kind === 'storm' ? `<rect class="flash" y="${-SKY_UP}" width="1200" height="${300 + SKY_UP}" fill="#fff"/>` : ''}` : '';
  const fogFx = kind === 'fog' ? '<rect y="120" width="1200" height="180" fill="#eef0f3" opacity=".45"/><rect y="170" width="1200" height="130" fill="#f4f5f7" opacity=".35"/>' : '';
  const weatherFx = rainFx + fogFx + snowLayer(kind === 'snow');
  const hour = now.getHours();
  // ---- the valley: mountains, far hill, lake, middle hill, front meadow (see terrain.js) ----
  if (migrateTerrain()) save();
  const N = sky.night, hz = low; // haze = the sky colour near the horizon (aerial perspective)
  const tint = (c, t) => mix(c, hz, N ? t * .5 : t);
  const lightSrc = sun.altDeg > -4 ? sun : moon.altDeg > 0 ? moon : null;
  const lx = lightSrc ? skyXY(lightSrc.az, Math.max(lightSrc.altDeg, 0)).x : 600;
  const lalt = lightSrc ? Math.max(lightSrc.altDeg, 1) : 30;
  SHADOW = { dx: clamp((600 - lx) / 600, -1, 1), len: clamp(2.3 - lalt / 25, .9, 2.3), op: lightSrc === sun ? (grey ? .12 : .24) : .1 };
  const litLeft = lx < 600;
  // hill colours: each hill nearer is greener and darker at its foot
  const hc = N ? ['#34524c', '#2c4a3c', '#22402c'] : [tint('#a6d27c', .3), tint('#9dcd6c', .08), '#79b45e'];
  const windowLit = sun.altDeg < 2;
  const hx = 1040, hy = crest2(hx) + 12, hs = .78;
  const home0 = { id: 'home0', kind: 'house', type: 'cottage', color: '#d4544c', x: hx, y: f1(hy) };
  const mainHome = state.forest.items.find(i => i.kind === 'house') || home0; MAIN_HOME = mainHome.id;
  const road = { [bandOf(mainHome.x, mainHome.y)]: roadSvg(mainHome, N) };
  const house = mainHome === home0 ? houseSvg(home0, hx, hy, itemScale(hx, hy) * HOUSE_K) + lampSvg(home0) : '';
  const _oldHouse = `<g transform="translate(${hx} ${f1(hy)}) scale(${hs})"><ellipse cx="${17 + SHADOW.dx * 14}" cy="24" rx="${24 * SHADOW.len}" ry="3" fill="#1d3a26" opacity="${SHADOW.op}"/><rect x="0" y="0" width="34" height="24" fill="#fbf1e6"/><rect x="${litLeft ? 22 : 0}" y="0" width="12" height="24" fill="#000" opacity=".08"/><path d="M-5 2 L17 -16 L39 2z" fill="#d4544c"/><path d="M17 -16 L${litLeft ? 39 : -5} 2 L17 2z" fill="#000" opacity=".12"/><rect x="13" y="10" width="8" height="14" fill="#9a6a48"/><rect x="4" y="6" width="6" height="6" fill="${windowLit ? '#ffd36e' : '#a9c6de'}"/><rect x="25" y="-14" width="5" height="10" fill="#b5463f"/>${windowLit ? '<circle cx="7" cy="9" r="14" fill="#ffd36e" opacity=".15"/>' : ''}</g>`;
  // flowers: one per habit; bloomed when done
  let flowers = '';
  const n = habits.length; const fr = rng(3);
  habits.forEach((h, i) => {
    const x = 70 + (i + .5) * ((W - 140) / Math.max(n, 1)) + (fr() - .5) * 30;
    const y = 298 - fr() * 6; const hgt = 26 + fr() * 22;
    const p = hpct(h);
    flowers += flowerSvg(x, y, hgt * (.55 + .45 * Math.max(p, .25)), i % 4, FLOWER_COLS[i % FLOWER_COLS.length], hdone(h) ? 1 : 0, `${h.name}: ${hdone(h) ? 'in bloom' : 'click to finish'}`, h.id);
  });
  const fireflies = N ? Array.from({ length: 14 }, () => `<circle class="twinkle" style="animation-delay:${(r() * 3).toFixed(1)}s" cx="${(r() * W).toFixed(0)}" cy="${(240 + r() * 55).toFixed(0)}" r="2" fill="#ffe98a"/>`).join('') : '';
  // grass: fine on the middle hill, tall tufts on the front meadow
  const tuft = (x, y, k, c) => `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(-2 * k).toFixed(1)} ${(-8 * k).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} l${(1.5 * k).toFixed(1)} ${(-10 * k).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} l${(5 * k).toFixed(1)} ${(-6 * k).toFixed(1)}" stroke="${c}" stroke-width="${(.6 + k * .5).toFixed(1)}" stroke-linecap="round"/>`;
  let grass2 = '', grass3 = '';
  for (let i = 0; i < 40; i++) { const x = r() * W, y = crest2(x) + 6 + r() * 16; grass2 += tuft(x, y, .4, N ? '#365a45' : shade(hc[1], -12)); }
  for (let i = 0; i < 90; i++) { const t = r(), x = r() * W, y = crest3(x) + 6 + t * t * (296 - crest3(x) - 6); grass3 += tuft(x, y, .5 + t * 1.05, N ? (t > .5 ? '#2f553b' : '#406b4c') : (t > .5 ? '#5f9a52' : '#7cb46a')); }
  // forest items, grouped by the hill they stand on so nearer hills overlap them properly
  const fl = state.forest.items.slice().sort((a, b) => a.y - b.y);
  const ground = fl.filter(i => !isFlyer(i));
  const on = b => ground.filter(i => bandOf(i.x, i.y) === b).map(forestItemSvg).join('');
  const items1 = on(1), items2 = on(2), items3 = on(3);
  const forestBirds = fl.filter(i => isFlyer(i)).map(forestItemSvg).join('');
  const lake = N ? '#33476e' : mix(sky.mid, '#bfe0ea', .45);
  const farland = `<g id="farland">${mountainsSvg(N, tint, litLeft, grey)}<rect x="0" y="118" width="${W}" height="${LAKE_TOP - 118}" fill="url(#haze)"/>
    <path d="${crestPath(crest1, LAKE_TOP + 1)}" fill="url(#hill1)"/>${road[1] || ''}<path d="${crestPath(x => crest1(x), LAKE_TOP + 1).replace(/V\d+ H0z$/, '')}" stroke="#fff" stroke-opacity="${N ? .05 : .22}" stroke-width="1.5" fill="none"/>${shoreTrees(N, tint)}${items1}</g>`;
  return `<svg class="scene" viewBox="0 ${-SKY_UP} ${W} ${H + SKY_UP}" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset=".6" stop-color="${sky.mid}"/><stop offset="1" stop-color="${sky.low}"/></linearGradient>
      <radialGradient id="sunGlow"><stop offset="0" stop-color="#fff2c2" stop-opacity=".9"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></radialGradient>
      ${mountainDefs(N, tint, litLeft)}
      <linearGradient id="hill1" gradientUnits="userSpaceOnUse" x1="0" y1="160" x2="0" y2="${LAKE_TOP}"><stop offset="0" stop-color="${shade(hc[0], 8)}"/><stop offset="1" stop-color="${shade(hc[0], -6)}"/></linearGradient>
      <linearGradient id="hill2" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="262"><stop offset="0" stop-color="${shade(hc[1], 9)}"/><stop offset=".4" stop-color="${hc[1]}"/><stop offset="1" stop-color="${shade(hc[1], -12)}"/></linearGradient>
      <linearGradient id="front" gradientUnits="userSpaceOnUse" x1="0" y1="238" x2="0" y2="300"><stop offset="0" stop-color="${shade(hc[2], 8)}"/><stop offset=".3" stop-color="${hc[2]}"/><stop offset="1" stop-color="${N ? '#1b3526' : '#5f9a52'}"/></linearGradient>
      <linearGradient id="lakeG" gradientUnits="userSpaceOnUse" x1="0" y1="${LAKE_TOP}" x2="0" y2="${LAKE_BOT}"><stop offset="0" stop-color="${mix(lake, sky.top, .25)}"/><stop offset="1" stop-color="${shade(lake, -6)}"/></linearGradient>
      <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hz}" stop-opacity="0"/><stop offset=".7" stop-color="${hz}" stop-opacity="${N ? .16 : .38}"/><stop offset="1" stop-color="${hz}" stop-opacity=".1"/></linearGradient>
      <linearGradient id="rimL" x1="${litLeft ? 0 : 1}" y1="0" x2="${litLeft ? 1 : 0}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="${N ? .05 : .2}"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14301c" stop-opacity="${N ? .3 : .18}"/><stop offset="1" stop-color="#14301c" stop-opacity="0"/></linearGradient>
      <radialGradient id="vign" cx=".5" cy=".35" r=".85"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${N ? .3 : .14}"/></radialGradient>
      <clipPath id="lakeClip"><rect x="0" y="${LAKE_TOP}" width="${W}" height="${LAKE_BOT - LAKE_TOP}"/></clipPath>
    </defs>
    <rect y="${-SKY_UP}" width="${W}" height="${H + SKY_UP}" fill="url(#sky)"/>${orb}${clouds}${balloon}${birds}
    ${farland}
    <rect x="0" y="${LAKE_TOP}" width="${W}" height="${LAKE_BOT - LAKE_TOP}" fill="url(#lakeG)"/>
    <g clip-path="url(#lakeClip)"><use href="#farland" transform="matrix(1 0 0 -1 0 ${LAKE_TOP * 2})" opacity="${N ? .35 : .5}"/></g>
    <rect x="0" y="${LAKE_TOP}" width="${W}" height="${LAKE_BOT - LAKE_TOP}" fill="${lake}" opacity=".35"/>
    <g opacity="${N ? .25 : .55}" stroke="#fff" stroke-linecap="round">${Array.from({ length: 22 }, () => { const x = r() * W, y = LAKE_TOP + 3 + r() * 22; return `<path d="M${x.toFixed(0)} ${y.toFixed(1)} h${(8 + r() * 30).toFixed(0)}" stroke-width=".8"/>`; }).join('')}</g>
    ${sun.altDeg > 0 && !grey ? `<ellipse cx="${skyXY(sun.az, sun.altDeg).x.toFixed(0)}" cy="${LAKE_TOP + 8}" rx="34" ry="4" fill="#fff6d8" opacity=".5"/>` : ''}
    <path d="M300 ${LAKE_TOP + 6} h14 l-3 5 h-8z M310 ${LAKE_TOP + 6} v-10 l6 8z" fill="#fff" opacity="${N ? .3 : .9}"/>
    <path d="${crestPath(crest2, H)}" fill="url(#hill2)"/><path d="${crestPath(crest2, H).replace(/V\d+ H0z$/, '')}" stroke="#fff" stroke-opacity="${N ? .05 : .28}" stroke-width="2" fill="none"/>
    ${road[2] || ''}${grass2}${state.forest.items.some(i => i.kind === 'house') ? '' : house}${items2}
    <path d="${crestPath(crest3, H)}" fill="url(#ao)" transform="translate(0 -7)" opacity=".9"/>
    <path d="${crestPath(crest3, H)}" fill="url(#front)"/>${road[3] || ''}<path d="${crestPath(crest3, H).replace(/V\d+ H0z$/, '')}" stroke="#fff" stroke-opacity="${N ? .05 : .3}" stroke-width="2.2" fill="none"/>
    ${grass3}${items3}${flowers}${cottonGrass(N)}${forestBirds}${fireflies}${weatherFx}
    <rect y="${-SKY_UP}" width="${W}" height="${H + SKY_UP}" fill="url(#vign)" pointer-events="none"/>
  </svg>`;
}

/* small round progress ring used on habit tiles */
function ring(p, ic, col = '#6a4c58') {
  const C = 2 * Math.PI * 12;
  return `<svg class="ring" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="rgba(255,255,255,.6)" stroke="rgba(106,76,88,.15)" stroke-width="2"/>
    <circle class="p" cx="14" cy="14" r="12" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 14 14)"/>
    <g transform="translate(8 8) scale(.5)" stroke="${col}" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${p >= 1 ? ICONS.check : ICONS[ic] || ICONS.star}</g></svg>`;
}
function sprout(p) {
  const s = .35 + p * .65;
  return `<svg class="sprout" viewBox="0 0 18 26" style="transform:scale(${s})"><path d="M9 26 V10" stroke="#5f9a58" stroke-width="1.6"/><path d="M9 14 q-7 -1 -8 -8 q7 1 8 8z" fill="#7bb46c"/><path d="M9 11 q6 -2 7 -9 q-6 1 -7 9z" fill="#8cc27c"/>${p >= 1 ? '<circle cx="9" cy="6" r="3.2" fill="#f08aa0"/><circle cx="9" cy="6" r="1.2" fill="#f8d36a"/>' : ''}</svg>`;
}

/* water glass, level 0..1 */
const GLASS = { top: 40, bot: 222 };
const glassY = (count, goal) => GLASS.bot - clamp(count / goal, 0, 1) * (GLASS.bot - GLASS.top - 14);
function glassSvg(count, goal) {
  const { top, bot } = GLASS; const H = bot - top; const wy = glassY(count, goal);
  const ice = count > 0 ? [0, 1, 2, 3].slice(0, Math.min(4, Math.ceil(count / 2))).map(i => `<rect class="ice" x="${118 + i * 17 + (i % 2) * 4}" y="${2 + (i % 2) * 8}" width="18" height="16" rx="4" fill="#fff" opacity=".55" transform="rotate(${i * 13 - 10} ${127 + i * 17} 10)" style="animation-delay:${i * -.7}s"/>`).join('') : '';
  const ticks = Array.from({ length: goal }, (_, i) => { const y = bot - (i + 1) / goal * (H - 14); return `<path d="M206 ${y} h-${i % 2 ? 6 : 10}" stroke="#9bb7d6" stroke-width="1.2"/>`; }).join('');
  const bubbles = Array.from({ length: 10 }, (_, i) => `<circle class="bub" cx="${110 + (i * 37) % 90}" cy="${bot - 6}" r="${1 + (i % 3)}" fill="#fff" style="animation-delay:${(i * 0.53) % 4}s;animation-duration:${3 + i % 3}s"/>`).join('');
  return `<svg class="glass" viewBox="0 0 300 240" overflow="visible">
    <defs><clipPath id="gclip"><path d="M88 ${top} L212 ${top} L200 ${bot} Q200 ${bot + 6} 194 ${bot + 6} L106 ${bot + 6} Q100 ${bot + 6} 100 ${bot}z"/></clipPath>
    <clipPath id="pclip"><path d="M4 2 L56 2 L52 64 Q51 70 45 70 L16 70 Q10 70 9 64 Z"/></clipPath>
    <linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cbcea"/><stop offset="1" stop-color="#5d95d6"/></linearGradient></defs>
    <g clip-path="url(#gclip)">
      <rect x="80" y="${top}" width="140" height="${H + 10}" fill="#f3f8fd" class="glass-bg"/>
      <rect id="wbody" x="80" y="${wy}" width="140" height="${bot - wy + 10}" fill="url(#wat)"/>
      <g id="wbub" style="${count ? '' : 'display:none'}">${bubbles}</g>
      <g id="wsurf" transform="translate(0 ${wy})"><g class="wave"><path d="M60 0 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 v8 h-180z" fill="#a9cff3"/></g><g class="ices">${ice}</g></g>
      <ellipse id="wripple" cx="142" cy="${wy}" rx="0" ry="0" fill="none" stroke="#fff" stroke-width="1.6" opacity="0"/>
    </g>
    <path d="M88 ${top} L212 ${top} L200 ${bot} Q200 ${bot + 6} 194 ${bot + 6} L106 ${bot + 6} Q100 ${bot + 6} 100 ${bot}z" fill="none" stroke="#b9d0e8" stroke-width="3"/>
    <path d="M100 ${top + 10} L108 ${bot - 10}" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"/>${ticks}
    <path id="stream" d="" stroke="#7fb3e6" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>
    <g id="drops"></g>
    <g id="pitcher" transform="translate(212 -30)" opacity="0">
      <path d="M4 2 L56 2 L52 64 Q51 70 45 70 L16 70 Q10 70 9 64 Z" fill="#fff" fill-opacity=".75" class="carafe"/>
      <g clip-path="url(#pclip)"><rect id="pwater" x="0" y="22" width="60" height="60" fill="#8cbcea" opacity=".75"/></g>
      <path d="M4 2 L56 2 L52 64 Q51 70 45 70 L16 70 Q10 70 9 64 Z M4 2 L-5 -3" fill="none" stroke="#b9d0e8" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M56 12 q17 4 6 32 l-7 -3" fill="none" stroke="#b9d0e8" stroke-width="4" stroke-linecap="round"/>
      <path d="M16 12 v40" stroke="#fff" stroke-width="3" opacity=".8" stroke-linecap="round"/>
    </g>
  </svg>`;
}

/* mood faces 0..4 */
function faceSvg(i) {
  const mouths = ['M13 27 q7 -6 14 0', 'M13 26 q7 -3 14 0', 'M13 25 h14', 'M13 24 q7 5 14 0', 'M11 22 q9 11 18 0z'];
  const brows = i === 0 ? '<path d="M11 13 l5 2 M29 13 l-5 2" stroke="#7a5a2a" stroke-width="1.6" stroke-linecap="round"/>' : '';
  const eyes = i === 4 ? '<path d="M12 17 q3 -4 6 0 M22 17 q3 -4 6 0" stroke="#5a3d1d" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<circle cx="15" cy="17" r="2" fill="#5a3d1d"/><circle cx="25" cy="17" r="2" fill="#5a3d1d"/>';
  return `<svg viewBox="0 0 40 40"><defs><radialGradient id="fg${i}" cx=".4" cy=".35"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#f4c34f"/></radialGradient></defs>
    <circle cx="20" cy="20" r="17" fill="url(#fg${i})"/>${brows}${eyes}<path d="${mouths[i]}" stroke="#5a3d1d" stroke-width="2" fill="${i === 4 ? '#8a3b2a' : 'none'}" stroke-linecap="round"/>${i >= 3 ? '<circle cx="11" cy="23" r="3" fill="#f59a7a" opacity=".45"/><circle cx="29" cy="23" r="3" fill="#f59a7a" opacity=".45"/>' : ''}</svg>`;
}

/* sleep arc: drag the moon. hours 3..12 */
function sleepArc(hours) {
  const t = clamp((hours - 3) / 9, 0, 1); const a = Math.PI - t * Math.PI;
  const cx = 150, cy = 165, R = 118; const mx = cx + Math.cos(a) * R, my = cy - Math.sin(a) * R;
  const stars = Array.from({ length: 26 }, (_, i) => { const r2 = rng(i + 5); return `<circle class="twinkle" style="animation-delay:${(r2() * 3).toFixed(1)}s" cx="${(r2() * 300).toFixed(0)}" cy="${(r2() * 180).toFixed(0)}" r="${(r2() * 1.2 + .4).toFixed(1)}" fill="#fff" opacity=".8"/>`; }).join('');
  const large = 0;
  return `<svg class="arc" id="sleepArc" viewBox="0 0 300 190">
    <defs><linearGradient id="arcg" x1="0" x2="1"><stop offset="0" stop-color="#9d8cf0"/><stop offset="1" stop-color="#f3e9ff"/></linearGradient></defs>${stars}
    <path d="M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy}" stroke="rgba(255,255,255,.14)" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M${cx - R} ${cy} A${R} ${R} 0 ${large} 1 ${mx.toFixed(1)} ${my.toFixed(1)}" stroke="url(#arcg)" stroke-width="12" fill="none" stroke-linecap="round"/>
    <text x="${cx}" y="${cy - 18}" text-anchor="middle" font-family="Instrument Serif, Georgia, serif" font-size="58" fill="#fff">${Math.round(hours * 2) / 2}<tspan font-size="26">h</tspan></text>
    <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="12" fill="rgba(239,234,255,.65)">Drag the moon</text>
    <g id="moon" style="cursor:grab"><circle cx="${mx}" cy="${my}" r="24" fill="#fff" opacity=".12"/><circle cx="${mx}" cy="${my}" r="16" fill="#f8f4ff"/><circle cx="${mx - 5}" cy="${my - 3}" r="3" fill="#ddd6f3"/><circle cx="${mx + 5}" cy="${my + 5}" r="2" fill="#ddd6f3"/></g>
  </svg>`;
}

/* life balance concentric rings */
function balanceRings(items, total) {
  const cx = 70, cy = 70; let out = '';
  items.slice(0, 4).forEach((it, i) => { const r = 61 - i * 10.5; const C = 2 * Math.PI * r; out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${it.color}" stroke-opacity=".15" stroke-width="7"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${it.color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C * it.p} ${C}" transform="rotate(-90 ${cx} ${cy})" style="transition:stroke-dasharray .6s"/>`; });
  return `<svg viewBox="0 0 140 140" style="width:140px;height:140px">${out}<text x="70" y="76" text-anchor="middle" font-size="18" fill="#3a2a30" style="fill:var(--ink);font-family:var(--serif)">${Math.round(total * 100)}%</text></svg>`;
}

/* book cover art */
function coverHtml(b) {
  if (b.cover) return `<div class="cover real" data-act="book" data-id="${b.id}" title="${esc(b.title)}"><img src="${esc(b.cover)}" alt="${esc(b.title)}" loading="lazy" onerror="this.parentNode.classList.add('broken')"></div>`;
  const hsh = hash(b.title); const kind = hsh % 3; const c = b.color || '#c9a36a';
  const art = kind === 0
    ? `<svg class="art" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 20 q25 -15 50 0 t50 0 V60 H0z" fill="rgba(255,255,255,.35)"/><path d="M0 35 q25 -15 50 0 t50 0 V60 H0z" fill="rgba(0,0,0,.15)"/></svg>`
    : kind === 1 ? `<svg class="art" viewBox="0 0 100 60" preserveAspectRatio="none"><circle cx="50" cy="40" r="22" fill="rgba(255,255,255,.4)"/><rect y="40" width="100" height="20" fill="rgba(0,0,0,.12)"/></svg>`
      : `<svg class="art" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 60 L30 20 L50 45 L70 10 L100 60z" fill="rgba(0,0,0,.16)"/></svg>`;
  return `<div class="cover" data-act="book" data-id="${b.id}" style="background:linear-gradient(160deg, ${c}, ${shade(c, -18)})">${esc(b.title)}<div style="font-family:var(--sans);font-size:9px;margin-top:4px;opacity:.7">${esc(b.author || '')}</div>${art}</div>`;
}
function shade(hex, pct) {
  if (/^#[0-9a-f]{3}$/i.test(hex)) hex = '#' + [...hex.slice(1)].map(ch => ch + ch).join('');
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => clamp(Math.round(v + (pct / 100) * 255), 0, 255);
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function spineHtml(b, h) {
  const hh = h || 120 + (hash(b.title) % 40); const w = 24 + (hash(b.title + 'w') % 10);
  return `<div class="spine" data-act="book" data-id="${b.id}" title="${esc(b.title)}${b.author ? ' by ' + esc(b.author) : ''}" style="height:${hh}px;width:${w}px;background:${b.color || '#8a5a3a'}">${esc(b.title)}</div>`;
}
const plantSvg = `<svg viewBox="0 0 70 80" style="width:64px;height:74px;flex:none"><path d="M18 52 h34 l-4 26 h-26z" fill="#f2ebe2"/><path d="M35 52 q-20 -10 -26 -34 q18 8 26 34z" fill="#6fae6a"/><path d="M35 52 q22 -12 26 -38 q-18 10 -26 38z" fill="#86c07c"/><path d="M35 52 q-2 -26 6 -46 q8 22 -6 46z" fill="#5d9d5c"/><path d="M35 52 q-12 -18 -30 -14 q12 10 30 14z" fill="#7cb874"/></svg>`;
const candleSvg = `<svg viewBox="0 0 24 50" style="width:18px;height:40px;flex:none"><ellipse cx="12" cy="10" rx="4" ry="8" fill="#ffd27a" class="twinkle"/><rect x="5" y="18" width="14" height="30" rx="2" fill="#f6e7d4"/></svg>`;
const catSvg = `<svg viewBox="0 0 60 60" style="width:46px;height:46px;flex:none"><path d="M10 60 q0 -34 20 -34 q20 0 20 34z" fill="#3b3550"/><path d="M14 30 l4 -14 l8 10z M46 30 l-4 -14 l-8 10z" fill="#3b3550"/><circle cx="24" cy="36" r="3" fill="#f6d36a"/><circle cx="36" cy="36" r="3" fill="#f6d36a"/></svg>`;

/* little forest: one tree per good day in the last 60 */
function forestSvg(count) {
  const W = 300, H = 120; const r = rng(42); let t = '';
  const pos = Array.from({ length: Math.min(count, 48) }, (_, i) => ({ x: 14 + r() * (W - 28), y: 70 + r() * 42, i })).sort((a, b) => a.y - b.y);
  for (const p of pos) {
    const s = .45 + (p.y - 70) / 42 * .5; const kind = p.i % 3;
    if (kind === 0) t += pine(p.x, p.y, s, '#5f9a6b');
    else if (kind === 1) t += `<g><rect x="${p.x - 1.5 * s}" y="${p.y - 10 * s}" width="${3 * s}" height="${10 * s}" fill="#8a6a50"/><circle cx="${p.x}" cy="${p.y - 18 * s}" r="${11 * s}" fill="#7fb36f"/></g>`;
    else t += `<g><rect x="${p.x - 1.5 * s}" y="${p.y - 10 * s}" width="${3 * s}" height="${10 * s}" fill="#8a6a50"/><circle cx="${p.x}" cy="${p.y - 18 * s}" r="${12 * s}" fill="#f1b8c8"/><circle cx="${p.x - 4 * s}" cy="${p.y - 21 * s}" r="${2 * s}" fill="#fff" opacity=".7"/></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:130px"><ellipse cx="150" cy="104" rx="150" ry="26" fill="#cfe3bf"/><ellipse cx="150" cy="104" rx="120" ry="16" fill="#bcd9a8"/>${t}${count === 0 ? '<text x="150" y="70" text-anchor="middle" font-size="11" fill="#8a9a80">Your first tree grows on a good day</text>' : ''}</svg>`;
}

/* life wheel (radar-ish petals) */
function wheelSvg(scores) {
  const cx = 160, cy = 160, R = 130; const n = AREAS.length; let petals = '', labels = '', rings = '';
  for (let k = 2; k <= 10; k += 2) rings += `<circle cx="${cx}" cy="${cy}" r="${R * k / 10}" fill="none" stroke="rgba(120,70,80,.08)"/>`;
  AREAS.forEach((a, i) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2; const r = R * (scores[a.id] || 0) / 10;
    petals += `<path d="M${cx} ${cy} L${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r}z" fill="${a.color}" opacity=".78" stroke="#fff" stroke-width="2"/>`;
    const am = (a0 + a1) / 2; labels += `<text x="${cx + Math.cos(am) * (R + 16)}" y="${cy + Math.sin(am) * (R + 16) + 4}" text-anchor="middle" font-size="11" fill="#7a6870">${a.id}</text>`;
  });
  return `<svg viewBox="-20 -10 360 340" style="width:100%;max-width:380px;margin:auto">${rings}${petals}${labels}</svg>`;
}
