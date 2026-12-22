'use strict';
/* Bloom Planner 1.12: a taller valley. Rocky mountains with real faces, snow in winter and a weathered texture,
   a bigger home with warm lights after dark, a lamp post beside it and a road that comes in from the right. */

const HOUSE_K = 1.7;   // homes are drawn this much larger than a tree on the same hill
let MAIN_HOME = '';    // the home that gets the road and the lamp (set by heroScene)

/* ---------- mountains ---------- */
// midpoint displacement between key points: a jagged, natural ridge line
function ridgeLine(keys, seed, rough, levels = 4) {
  const r = rng(seed); let pts = keys.map(p => p.slice());
  for (let l = 0; l < levels; l++) {
    const next = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0);
      next.push([(x0 + x1) / 2, (y0 + y1) / 2 + (r() - .5) * len * rough], pts[i]);
    }
    pts = next; rough *= .62;
  }
  return pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}
const polyD = pts => 'M' + pts.map(p => `${p[0]} ${p[1]}`).join(' L');
const yAt = (pts, x) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * ((x - x0) / Math.max(.01, x1 - x0)); } return pts[pts.length - 1][1]; };

// one mountain range: base colour, lit and shaded faces, snow, rock texture, gullies
function rangeSvg(id, keys, opt) {
  const { seed, rough, base, shadeCol, shadeOp, litCol, litOp, snow, snowLine, tex, texOp, bottom, litLeft, N } = opt;
  const pts = ridgeLine(keys, seed, rough);
  const sil = polyD(pts) + ` L1200 ${bottom} L0 ${bottom}z`;
  const r = rng(seed + 7);
  // faces: from every peak a spur fans out downhill; between it and the gully below the next saddle the slope faces away from the light
  let faces = '';
  const dir = litLeft ? 1 : -1;
  const line = (a, b, n, jit, bend) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [f1(a[0] + (b[0] - a[0]) * Math.pow(t, bend) + (i && i < n ? (r() - .5) * jit : 0)), f1(a[1] + (b[1] - a[1]) * t)]; });
  for (let k = 1; k < keys.length - 1; k++) {
    const [px, py] = keys[k]; if (!(py < keys[k - 1][1] && py < keys[k + 1][1])) continue; // peaks only
    const [vx, vy] = keys[k + dir], span = Math.abs(vx - px);
    const ridge = pts.filter(p => dir > 0 ? p[0] >= px && p[0] <= vx : p[0] <= px && p[0] >= vx); if (dir < 0) ridge.reverse();
    const spur = line([px, py], [px + dir * span * .5, bottom], 9, 8, .6);
    const gully = line([vx, f1(yAt(pts, vx))], [vx - dir * span * .12, bottom], 6, 5, 1);
    const gid = `${id}f${k}`; faces += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${px}" y1="0" x2="${f1(vx - dir * span * .1)}" y2="0"><stop offset="0" stop-color="${shadeCol}" stop-opacity="${shadeOp}"/><stop offset=".55" stop-color="${shadeCol}" stop-opacity="${f1(shadeOp * .7)}"/><stop offset="1" stop-color="${shadeCol}" stop-opacity="0"/></linearGradient><path d="${polyD([...ridge, ...gully, ...spur.slice().reverse()])}z" fill="url(#${gid})"/>`;
    faces += `<path d="${polyD(spur)}" stroke="${litCol}" stroke-width="1" fill="none" opacity="${f1(litOp * 1.3)}"/>`;
  }
  // small ribs on every little bump of the ridge: these give the rock its craggy look
  for (let i = 2; i < pts.length - 2; i++) {
    const [x, y] = pts[i]; if (!(y < pts[i - 1][1] && y < pts[i + 1][1] && y < pts[i - 2][1] && y < pts[i + 2][1])) continue;
    const L = (bottom - y) * (.2 + r() * .3), w = 6 + r() * 12;
    faces += `<path d="M${x} ${y} L${f1(x + dir * (2 + r() * 4))} ${f1(y + L)} L${f1(x + dir * w)} ${f1(y + L * .45)}z" fill="${shadeCol}" opacity="${f1(shadeOp * .55)}"/>`;
  }
  // snow: down from the ridge to a ragged line, with fingers reaching into the gullies
  let snowP = '';
  if (snow) {
    let run = [];
    const flush = () => { if (run.length > 2) { const bot = run.map(([x, y]) => [x, f1(Math.min(snowLine + 10, y + (snowLine - y) * .85 + 4 + 5 * Math.sin(x / 6.3) + 3 * Math.sin(x / 2.7) + (Math.sin(x / 17) > .6 ? 9 : 0)))]); snowP += `<path d="${polyD([...run, ...bot.reverse()])}z" fill="#f7f9fc" opacity="${N ? .55 : .95}"/>`; } run = []; };
    pts.forEach(p => { if (p[1] < snowLine) run.push(p); else flush(); }); flush();
  }
  // gullies: thin streaks running down the slopes
  let gul = '';
  for (let i = 0; i < 14; i++) { const x = r() * 1200, top = yAt(pts, x) + 6 + r() * 14, len = 8 + r() * (bottom - top) * .22; gul += `<path d="M${f1(x)} ${f1(top)} q${f1((r() - .5) * 6)} ${f1(len * .5)} ${f1((r() - .5) * 10)} ${f1(len)}" stroke="${shadeCol}" stroke-width="${f1(.6 + r() * 1.1)}" fill="none" stroke-linecap="round" opacity="${f1(shadeOp * .45)}"/>`; }
  const ridgeGlow = `<path d="${polyD(pts)}" stroke="${litCol}" stroke-width="1.4" fill="none" opacity="${litOp}"/>`;
  return `<clipPath id="${id}C"><path d="${sil}"/></clipPath><path d="${sil}" fill="${base}"/>
    <g clip-path="url(#${id}C)"><rect x="0" y="-150" width="1200" height="${bottom + 150}" fill="url(#${id}V)"/><rect x="0" y="-150" width="1200" height="${bottom + 150}" fill="url(#mtnLit)"/>${snowP}${faces}
    <rect x="0" y="-150" width="1200" height="${bottom + 150}" filter="url(#${tex})" opacity="${texOp}"/>${gul}</g>${ridgeGlow}`;
}

function mountainsSvg(N, tint, litLeft, grey) {
  const m = new Date().getMonth(), winter = m >= 10 || m <= 2;
  const far = [[0, 74], [90, 58], [170, 44], [250, 56], [330, 76], [420, 84], [500, 68], [580, 48], [650, 30], [720, 42], [800, 8], [870, -22], [930, -44], [985, -30], [1040, -6], [1100, 22], [1160, 38], [1200, 48]];
  const near = [[0, 122], [100, 104], [200, 92], [290, 108], [380, 126], [470, 114], [560, 98], [640, 86], [720, 96], [800, 112], [880, 100], [960, 86], [1040, 96], [1120, 112], [1200, 120]];
  const farBase = N ? '#2b3558' : tint('#8794aa', .3), nearBase = N ? '#2a3f48' : tint('#7d9a78', .2);
  const a = rangeSvg('mF', far, { seed: 11, rough: .22, base: farBase, shadeCol: N ? '#0b1228' : '#3c4a66', shadeOp: N ? .45 : grey ? .24 : .42, litCol: N ? '#8fa0d0' : '#fff7e0', litOp: N ? .12 : .45, snow: winter, snowLine: -8, tex: 'rockTex', texOp: N ? .2 : .28, bottom: LAKE_TOP + 2, litLeft, N });
  const b = rangeSvg('mN', near, { seed: 29, rough: .16, base: nearBase, shadeCol: N ? '#0c1a1c' : '#2f4636', shadeOp: N ? .42 : grey ? .2 : .32, litCol: N ? '#7f9a9a' : '#f6f2cf', litOp: N ? .1 : .4, snow: false, tex: 'grassTex', texOp: N ? .2 : .3, bottom: LAKE_TOP + 2, litLeft, N });
  // a soft band of haze sits between the two ranges
  return `<g>${a}<rect x="0" y="40" width="1200" height="120" fill="url(#mtnHaze)"/>${b}</g>`;
}
function mountainDefs(N, tint, litLeft) {
  const hz = N ? '#2a3058' : tint('#dfe9f2', .6);
  const v = (id, top, bot) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="-50" x2="0" y2="${LAKE_TOP}"><stop offset="0" stop-color="${top}" stop-opacity=".0"/><stop offset=".55" stop-color="${bot}" stop-opacity=".35"/><stop offset="1" stop-color="${bot}" stop-opacity=".75"/></linearGradient>`;
  // rock texture: stretched noise gives streaks and ledges; grass texture is finer and rounder
  const tex = (id, fx, fy, oct, rgb, a) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${oct}" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 ${-a} ${a * .62}"/></filter>`;
  return `<linearGradient id="mtnLit" x1="${litLeft ? 0 : 1}" y1="0" x2="${litLeft ? 1 : 0}" y2="0"><stop offset="0" stop-color="#fff6d8" stop-opacity="${N ? .03 : .22}"/><stop offset=".6" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>
    ${v('mFV', N ? '#2b3558' : '#9fb0c8', N ? '#22304a' : tint('#7f9a8a', .45))}${v('mNV', N ? '#2a3f48' : '#8fae86', N ? '#1f3a30' : tint('#5f9a58', .15))}
    <linearGradient id="mtnHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hz}" stop-opacity="0"/><stop offset=".7" stop-color="${hz}" stop-opacity="${N ? .25 : .45}"/><stop offset="1" stop-color="${hz}" stop-opacity="0"/></linearGradient>
    ${tex('rockTex', .018, .03, 4, [.12, .13, .16], 2.4)}${tex('grassTex', .03, .05, 3, [.1, .2, .1], 2)}`;
}

/* ---------- homes ---------- */
function houseSvg(it, x, y, s) {
  const c = it.color, d = shade(c, -22), lit = typeof sunNow === 'function' && sunNow().altDeg < 2;
  const warm = '#ffcf6a', warm2 = '#ffe9a8';
  // a lit window: warm glass, a soft halo, crossbars and a curtain edge; by day it reflects the sky
  const win = (wx, wy, w = 10, h = 10) => lit
    ? `<rect x="${wx - 6}" y="${wy - 6}" width="${w + 12}" height="${h + 12}" rx="7" fill="${warm}" opacity=".18"/><rect x="${wx - 2.5}" y="${wy - 2.5}" width="${w + 5}" height="${h + 5}" rx="4" fill="${warm}" opacity=".28"/>
       <rect x="${wx}" y="${wy}" width="${w}" height="${h}" rx="1.5" fill="${warm}"/><rect x="${wx + 1}" y="${wy + 1}" width="${w - 2}" height="${h * .55}" fill="${warm2}" opacity=".9"/>
       <path d="M${wx + w / 2} ${wy} v${h} M${wx} ${wy + h / 2} h${w}" stroke="#8a5a3a" stroke-width="1.1"/><path d="M${wx} ${wy} q2 ${h * .5} 0 ${h}" stroke="#e98a6a" stroke-width="2" fill="none" opacity=".7"/>
       <rect x="${wx}" y="${wy}" width="${w}" height="${h}" rx="1.5" fill="none" stroke="#fff" stroke-width="1.4"/>`
    : `<rect x="${wx}" y="${wy}" width="${w}" height="${h}" rx="1.5" fill="#bfe0f0" stroke="#fff" stroke-width="1.4"/><path d="M${wx + 1.5} ${wy + h - 2} l${w * .55} ${-h * .7}" stroke="#fff" stroke-width="1.5" opacity=".7"/><path d="M${wx + w / 2} ${wy} v${h} M${wx} ${wy + h / 2} h${w}" stroke="#fff" stroke-width="1"/>`;
  const spill = (wx, w) => lit ? `<path d="M${wx - 2} 1 L${wx + w + 2} 1 L${wx + w + 9} 10 L${wx - 9} 10z" fill="${warm}" opacity=".16"/>` : '';
  const shadow = '<ellipse cx="0" cy="1" rx="40" ry="5" fill="#2f5a2f" opacity=".2"/>';
  const doorGlow = lit ? `<rect x="-4" y="-17" width="8" height="15" rx="3" fill="${warm}" opacity=".55"/>` : '';
  let inner;
  if (it.type === 'hut') inner = `${shadow}${spill(12, 8)}<ellipse cx="0" cy="-16" rx="26" ry="17" fill="#e6d2b0"/><rect x="-26" y="-18" width="52" height="18" fill="#e6d2b0"/><path d="M-34 -18 Q0 -70 34 -18 Q0 -10 -34 -18z" fill="${c}"/>
      ${[-24, -12, 0, 12, 24].map(a => `<path d="M${a * .9} -20 Q${a * .4} -44 0 -56" stroke="${d}" stroke-width="1.2" fill="none" opacity=".6"/>`).join('')}<path d="M-7 0 v-12 a7 7 0 0 1 14 0 v12z" fill="#7a5238"/>${lit ? `<path d="M-2 0 v-12 a4 4 0 0 1 5 -3 v15z" fill="${warm}" opacity=".7"/>` : ''}${win(12, -14, 8, 8)}`;
  else if (it.type === 'cabin') inner = `${shadow}${spill(-26, 12)}${spill(14, 12)}<rect x="-32" y="-30" width="64" height="30" fill="${c}"/>${[-25, -19, -13, -7, -1].map(a => `<path d="M-32 ${a} H32" stroke="${d}" stroke-width="1.4"/>`).join('')}
      <path d="M-38 -28 L0 -56 L38 -28z" fill="#6a4a3a"/><path d="M-38 -28 L0 -56 L0 -52 L-33 -28z" fill="#fff" opacity=".85"/><rect x="18" y="-58" width="7" height="16" fill="#8a6a5a"/>
      <rect x="-7" y="-20" width="14" height="20" rx="1.5" fill="#5a3a2a"/>${doorGlow}${win(-26, -22, 12, 10)}${win(14, -22, 12, 10)}`;
  else inner = `${shadow}${spill(-24, 10)}${spill(14, 10)}<rect x="-30" y="-34" width="60" height="34" rx="2" fill="#f7efe4"/><rect x="${SHADOW.dx > 0 ? 8 : -30}" y="-34" width="22" height="34" fill="#000" opacity=".06"/><path d="M-36 -32 L0 -62 L36 -32z" fill="${c}"/><path d="M-36 -32 L0 -62 L0 -56 L-29 -32z" fill="${d}" opacity=".4"/>
      <rect x="16" y="-60" width="8" height="16" fill="#b5786a"/><rect x="-7" y="-20" width="14" height="20" rx="7" fill="${d}"/>${doorGlow}<circle cx="4" cy="-9" r="1.1" fill="#f6d77a"/>${win(-24, -26)}${win(14, -26)}
      <rect x="-9" y="-1" width="18" height="2" rx="1" fill="#cdbba0"/>
      <circle cx="-34" cy="-4" r="5" fill="#7cb874"/><circle cx="34" cy="-4" r="5" fill="#7cb874"/><circle cx="-33" cy="-6" r="1.4" fill="#ef8fb0"/><circle cx="35" cy="-5" r="1.4" fill="#f3c64b"/>`;
  const smoke = `<path class="smoke" d="M20 -64 q-4 -6 0 -12 q4 -6 0 -12" stroke="#fff" stroke-width="${lit ? 2 : 2.4}" fill="none" opacity="${lit ? .4 : .55}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${inner}${smoke}</g>`;
}

// a street lamp beside the main home; it glows once the sun is down
function lampSvg(it) {
  const s = itemScale(it.x, it.y) * HOUSE_K, lit = sunNow().altDeg < 2;
  const x = f1(it.x + 46 * s), y = f1(it.y + 3 * s), h = 52 * s;
  const glow = lit ? `<ellipse cx="${x}" cy="${f1(+y + 1)}" rx="${f1(20 * s)}" ry="${f1(4 * s)}" fill="#ffd77a" opacity=".3"/><circle class="lampglow" cx="${x}" cy="${f1(y - h + 3 * s)}" r="${f1(20 * s)}" fill="#ffd77a" opacity=".22"/><circle cx="${x}" cy="${f1(y - h + 3 * s)}" r="${f1(9 * s)}" fill="#ffe7a0" opacity=".45"/>` : '';
  return `<g class="lamp" pointer-events="none"><ellipse cx="${f1(+x + SHADOW.dx * 8 * s)}" cy="${y}" rx="${f1(6 * s * SHADOW.len)}" ry="${f1(1.6 * s)}" fill="#1d3a26" opacity="${SHADOW.op}"/>
    <rect x="${f1(x - 2.2 * s)}" y="${f1(y - 3 * s)}" width="${f1(4.4 * s)}" height="${f1(3 * s)}" rx="${f1(1 * s)}" fill="#3b3a44"/>
    <rect x="${f1(x - 1 * s)}" y="${f1(y - h)}" width="${f1(2 * s)}" height="${f1(h)}" fill="#3b3a44"/>
    <path d="M${f1(x - 4.5 * s)} ${f1(y - h)} h${f1(9 * s)} l${f1(-1.5 * s)} ${f1(7 * s)} h${f1(-6 * s)}z" fill="${lit ? '#ffe39a' : '#dfe8ee'}" stroke="#3b3a44" stroke-width="${f1(1 * s)}"/>
    <path d="M${f1(x - 5.5 * s)} ${f1(y - h)} h${f1(11 * s)} l${f1(-5.5 * s)} ${f1(-4 * s)}z" fill="#3b3a44"/>${glow}</g>`;
}

// a gravel road from the right edge of the valley up to the main home's door
function roadSvg(it, N) {
  const s = itemScale(it.x, it.y) * HOUSE_K, b = bandOf(it.x, it.y);
  const lo = x => bandTop(b, x) + 2, hi = x => bandBottom(b, x) - 3;
  const P = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, x = it.x + (1230 - it.x) * t; const y = it.y + 2 + Math.sin(t * Math.PI) * 9 * s + t * 8 * s; P.push([f1(x), f1(clamp(y, lo(Math.min(x, 1199)), hi(Math.min(x, 1199))))]); }
  const d = smoothPath(P), w0 = 9 * s, w1 = 22 * s;
  // widening as it comes towards the edge: draw it as a few strokes of growing width
  const seg = (a, z, w, col, op) => `<path d="${smoothPath(P.slice(a, z + 1))}" stroke="${col}" stroke-width="${f1(w)}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
  let out = '';
  for (let k = 0; k < 4; k++) { const a = k * 6, z = Math.min(24, a + 7), w = w0 + (w1 - w0) * (k / 3); out += seg(a, z, w + 3, N ? '#3d4a3e' : '#b9a57c', .9) + seg(a, z, w, N ? '#56604f' : '#e6d6ae', 1); }
  return `<g pointer-events="none">${out}<path d="${d}" stroke="${N ? '#6b725f' : '#cdb98d'}" stroke-width="${f1(1.2 * s)}" stroke-dasharray="${f1(6 * s)} ${f1(9 * s)}" fill="none" opacity=".8"/></g>`;
}

/* ---------- 1.13: the moon sits lower and sets behind the right shoulder of the big mountain ---------- */
function moonXY(az, altDeg) {
  const b = skyXY(az, altDeg), flipS = here().lat < 0 ? -1 : 1, west = az * flipS > 0;
  const y = altDeg > 0 ? 150 - 240 * Math.sqrt(Math.min(altDeg, 70) / 70) : 150 - Math.max(altDeg, -10) * 3;
  const x = west && altDeg < 40 ? b.x + (1045 - b.x) * clamp((40 - altDeg) / 40, 0, 1) : b.x;
  return { x, y };
}

/* ---------- 1.13: two wooden boats crossing the lake ---------- */
function sailboatSvg(N) {
  const wood = N ? '#5a3e2c' : '#9a6440', woodD = N ? '#3e2a1e' : '#6e4228', rail = N ? '#8a6a4e' : '#d8aa74';
  const sail = N ? '#cfd2dc' : '#fffaf0', sailS = N ? '#a9aec0' : '#ebe0cc';
  return `<defs><linearGradient id="bHull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(wood, 12)}"/><stop offset="1" stop-color="${woodD}"/></linearGradient>
    <linearGradient id="bSail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${sailS}"/><stop offset=".55" stop-color="${sail}"/><stop offset="1" stop-color="${sailS}"/></linearGradient></defs>
    <path d="M-34 -1 Q0 3 34 -1" stroke="#fff" stroke-width="1.4" fill="none" opacity="${N ? .2 : .55}"/>
    <path d="M-30 0 L27 0 Q34 -2 37 -10 L-33 -10 Q-34 -4 -30 0Z" fill="url(#bHull)"/>
    <path d="M-32 -6.5 H35.5 M-31 -3.4 H32" stroke="${woodD}" stroke-width=".8" opacity=".8"/>
    ${[-22, -10, 2, 14, 26].map(x => `<path d="M${x} -10 v${x > 20 ? 8 : 10}" stroke="${woodD}" stroke-width=".5" opacity=".5"/>`).join('')}
    <rect x="-33.5" y="-11.6" width="71" height="2.2" rx="1" fill="${rail}"/>
    <path d="M-30 0 L27 0" stroke="#fff" stroke-width="1" opacity=".35"/>
    <rect x="-1.2" y="-66" width="2.4" height="56" fill="${woodD}"/>
    <path d="M2 -63 Q20 -40 27 -13 L2 -13Z" fill="url(#bSail)"/><path d="M2 -63 Q20 -40 27 -13" stroke="${sailS}" stroke-width=".8" fill="none"/>
    ${[-50, -38, -26].map(y => `<path d="M2 ${y} L${f1(2 + (y + 63) * .52)} ${y + 2}" stroke="${sailS}" stroke-width=".6"/>`).join('')}
    <path d="M2 -20 L${f1(2 + 43 * .55)} -18 L26 -13 L2 -13Z" fill="#c8456f" opacity=".85"/>
    <path d="M-3 -58 L-25 -13 L-3 -13Z" fill="${sail}"/><path d="M-3 -58 L-25 -13" stroke="${sailS}" stroke-width=".8"/>
    <rect x="-12" y="-15" width="20" height="4" fill="${shade(wood, 20)}"/>
    <path class="bflag" d="M1 -66 l9 2.5 l-9 2.5z" fill="#f2a65a"/>
    ${N ? '<circle cx="0" cy="-30" r="7" fill="#ffd77a" opacity=".25"/><circle cx="0" cy="-30" r="2" fill="#ffe7a0"/>' : ''}`;
}
function rowboatSvg(N) {
  const paint = N ? '#2c4a5c' : '#3f7f9a', paintD = N ? '#1e3442' : '#2c5f78', rim = N ? '#8a6a4e' : '#d9b07a', wood = N ? '#5a4030' : '#a0704a';
  return `<path d="M-30 -1 Q0 3 30 -1" stroke="#fff" stroke-width="1.4" fill="none" opacity="${N ? .2 : .55}"/>
    <path d="M6 -12 L22 4" stroke="${wood}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M-27 0 L22 0 Q29 -1 31 -9 L-30 -9 Q-31 -3 -27 0Z" fill="${paint}"/>
    <path d="M-29 -5.6 H30.5 M-28 -2.6 H26" stroke="${paintD}" stroke-width=".8"/>
    <path d="M-27 0 L22 0" stroke="#fff" stroke-width="1.2" opacity=".4"/>
    <rect x="-30.5" y="-10.6" width="62" height="2.2" rx="1" fill="${rim}"/>
    <rect x="-6" y="-13" width="14" height="3" fill="${shade(rim, -15)}"/>
    <g class="rower"><path d="M-2 -12 Q-1 -24 3 -26 Q8 -24 8 -12Z" fill="${N ? '#7a3a4a' : '#e2574c'}"/>
      <circle cx="3" cy="-30" r="4.6" fill="#c68a5e"/><path d="M-2 -31 Q3 -38 8 -31z" fill="#f4d36a"/><path d="M-3.4 -31 h12.8" stroke="#d9b04a" stroke-width="1.2"/>
      <path d="M5 -21 L-8 -16" stroke="#c68a5e" stroke-width="2.2" stroke-linecap="round"/></g>
    <path class="oar" d="M-8 -16 L-20 4" stroke="${wood}" stroke-width="1.8" stroke-linecap="round"/><path class="oar" d="M-20 4 l-3 2 l2 -4z" fill="${wood}"/>`;
}
function boatsSvg(N) {
  const t = Date.now() / 1000, d1 = 150, d2 = 190;
  // the delay keeps each boat where it was when the scene redraws
  return `<g pointer-events="none">
    <g transform="translate(0 ${LAKE_TOP + 6})"><g class="boat-r" style="animation-duration:${d1}s;animation-delay:${-(t % d1).toFixed(1)}s"><g class="bob2" transform="scale(.62)">${sailboatSvg(N)}</g></g></g>
    <g transform="translate(0 ${LAKE_TOP + 9})"><g class="boat-l" style="animation-duration:${d2}s;animation-delay:${-((t + 60) % d2).toFixed(1)}s"><g class="bob2" transform="scale(-.64 .64)">${rowboatSvg(N)}</g></g></g></g>`;
}
