'use strict';
/* Bloom Planner 1.9: more lifelike flowers and trees. Same names and arguments as before
   (flowerSvg, treeSvg, pine), so everything that draws them picks these up. Pure SVG, no images. */

const f1 = v => Math.round(v * 10) / 10;
const seeded = (a, b) => rng(Math.abs(Math.round(a * 131 + b * 977)) % 233279 + 7);

/* ---------- leaves and stems ---------- */
function leafPath(x, y, len, ang, wid, col) {
  // a lance-shaped leaf with a midrib, pointing at angle ang (degrees, 0 = right)
  const L = len, W = wid;
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)})"><path d="M0 0 C${f1(L * .3)} ${f1(-W)} ${f1(L * .75)} ${f1(-W * .9)} ${f1(L)} 0 C${f1(L * .75)} ${f1(W * .55)} ${f1(L * .3)} ${f1(W * .6)} 0 0z" fill="${col}"/>
    <path d="M0 0 C${f1(L * .35)} ${f1(-W * .2)} ${f1(L * .7)} ${f1(-W * .2)} ${f1(L * .95)} 0" stroke="${shade(col, -22)}" stroke-width=".7" fill="none" opacity=".8"/>
    <path d="M${f1(L * .15)} ${f1(-W * .35)} C${f1(L * .4)} ${f1(-W * .75)} ${f1(L * .65)} ${f1(-W * .7)} ${f1(L * .85)} ${f1(-W * .25)}" stroke="${shade(col, 25)}" stroke-width=".8" fill="none" opacity=".45"/></g>`;
}
function stemPath(x, y, top, bend) {
  const d = `M${f1(x)} ${f1(y)} C${f1(x - bend)} ${f1(y - (y - top) * .45)} ${f1(x + bend * .8)} ${f1(y - (y - top) * .75)} ${f1(x)} ${f1(top)}`;
  return `<path d="${d}" stroke="#4f8a4a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#86bf74" stroke-width=".9" fill="none" opacity=".7" transform="translate(-.6 0)"/>`;
}

/* ---------- flower heads ---------- */
function daisyHead(x, top, r, col) {
  // cosmos/daisy: a back ring of darker petals, a front ring offset by half a petal, each petal notched with a vein
  const back = shade(col, -14), front = col, vein = shade(col, -26), tip = shade(col, 18);
  // long, rounded petals with a faint central vein and a soft lighter edge
  const petal = (a, c, len, w) => `<g transform="translate(${f1(x)} ${f1(top)}) rotate(${f1(a)})"><path d="M0 0 C${f1(w * .9)} ${f1(-len * .2)} ${f1(w * 1.1)} ${f1(-len * .75)} ${f1(w * .55)} ${f1(-len * .97)} Q0 ${f1(-len * 1.06)} ${f1(-w * .55)} ${f1(-len * .97)} C${f1(-w * 1.1)} ${f1(-len * .75)} ${f1(-w * .9)} ${f1(-len * .2)} 0 0z" fill="${c}" stroke="${tip}" stroke-width=".5" stroke-opacity=".5"/><path d="M0 ${f1(-len * .3)} L0 ${f1(-len * .85)}" stroke="${vein}" stroke-width=".55" opacity=".45"/></g>`;
  let p = ''; const n = 9;
  for (let i = 0; i < n; i++) p += petal(i * 360 / n + 20, back, r * 1.08, r * .3);
  for (let i = 0; i < n; i++) p += petal(i * 360 / n + (i % 2 ? 4 : -4), front, r * (.95 + (i % 3) * .04), r * .28);
  // the disc: a dome of tiny florets, darker at the rim
  let dots = ''; const R = r * .34;
  for (let i = 0; i < 22; i++) { const a = i * 2.399, d = Math.sqrt(i / 22) * R * .85; dots += `<circle cx="${f1(x + Math.cos(a) * d)}" cy="${f1(top + Math.sin(a) * d)}" r="${f1(R * .13)}" fill="${i > 14 ? '#c9861f' : '#f4c443'}"/>`; }
  return p + `<circle cx="${f1(x)}" cy="${f1(top)}" r="${f1(R)}" fill="#e0a228"/><circle cx="${f1(x)}" cy="${f1(top)}" r="${f1(R * .98)}" fill="none" stroke="#a8691a" stroke-width=".8" opacity=".6"/>${dots}<circle cx="${f1(x - R * .3)}" cy="${f1(top - R * .35)}" r="${f1(R * .28)}" fill="#fff3b0" opacity=".45"/>`;
}
function tulipHead(x, top, r, col) {
  // three outer petals forming a cup, the back one darker; the front petal catches the light
  const dark = shade(col, -22), mid = shade(col, -8), light = shade(col, 22);
  const base = top + r * 1.05, lip = top - r * .55;
  return `<path d="M${f1(x - r * .2)} ${f1(base)} C${f1(x - r * 1.15)} ${f1(top + r * .4)} ${f1(x - r * .95)} ${f1(lip)} ${f1(x - r * .3)} ${f1(lip - r * .15)} C${f1(x - r * .1)} ${f1(top - r * .1)} ${f1(x + r * .1)} ${f1(top - r * .1)} ${f1(x + r * .3)} ${f1(lip - r * .15)} C${f1(x + r * .95)} ${f1(lip)} ${f1(x + r * 1.15)} ${f1(top + r * .4)} ${f1(x + r * .2)} ${f1(base)}z" fill="${dark}"/>
    <path d="M${f1(x)} ${f1(base)} C${f1(x - r * 1.1)} ${f1(top + r * .6)} ${f1(x - r * 1.05)} ${f1(top - r * .2)} ${f1(x - r * .55)} ${f1(lip)} C${f1(x - r * .25)} ${f1(top - r * .1)} ${f1(x - r * .1)} ${f1(top + r * .3)} ${f1(x)} ${f1(base)}z" fill="${mid}"/>
    <path d="M${f1(x)} ${f1(base)} C${f1(x + r * 1.1)} ${f1(top + r * .6)} ${f1(x + r * 1.05)} ${f1(top - r * .2)} ${f1(x + r * .55)} ${f1(lip)} C${f1(x + r * .25)} ${f1(top - r * .1)} ${f1(x + r * .1)} ${f1(top + r * .3)} ${f1(x)} ${f1(base)}z" fill="${mid}"/>
    <path d="M${f1(x)} ${f1(base)} C${f1(x - r * .75)} ${f1(top + r * .55)} ${f1(x - r * .55)} ${f1(top - r * .35)} ${f1(x)} ${f1(lip + r * .05)} C${f1(x + r * .55)} ${f1(top - r * .35)} ${f1(x + r * .75)} ${f1(top + r * .55)} ${f1(x)} ${f1(base)}z" fill="${col}"/>
    <path d="M${f1(x - r * .18)} ${f1(base - r * .25)} C${f1(x - r * .42)} ${f1(top + r * .3)} ${f1(x - r * .32)} ${f1(top - r * .1)} ${f1(x - r * .08)} ${f1(lip + r * .3)}" stroke="${light}" stroke-width="${f1(r * .14)}" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M${f1(x)} ${f1(base - r * .1)} L${f1(x)} ${f1(top - r * .1)}" stroke="${dark}" stroke-width=".7" opacity=".5"/>`;
}
function roseHead(x, top, r, col) {
  // a peony/rose: rings of cupped petals, darker outside, lighter and tighter toward the heart
  let p = '';
  const rings = [[1, 7, -16], [.78, 6, -6], [.56, 5, 6], [.36, 4, 16]];
  rings.forEach(([k, n, sh], ri) => {
    const c = shade(col, sh), R = r * k;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ri * .5; const cx = x + Math.cos(a) * R * .45, cy = top + Math.sin(a) * R * .38;
      const deg = a * 180 / Math.PI + 90;
      p += `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${f1(deg)})"><path d="M${f1(-R * .5)} 0 C${f1(-R * .55)} ${f1(-R * .6)} ${f1(R * .55)} ${f1(-R * .6)} ${f1(R * .5)} 0 C${f1(R * .3)} ${f1(R * .18)} ${f1(-R * .3)} ${f1(R * .18)} ${f1(-R * .5)} 0z" fill="${c}"/><path d="M${f1(-R * .38)} ${f1(-R * .2)} C${f1(-R * .2)} ${f1(-R * .42)} ${f1(R * .2)} ${f1(-R * .42)} ${f1(R * .38)} ${f1(-R * .2)}" stroke="${shade(c, 18)}" stroke-width=".8" fill="none" opacity=".6"/></g>`;
    }
  });
  return p + `<path d="M${f1(x - r * .18)} ${f1(top)} C${f1(x - r * .1)} ${f1(top - r * .22)} ${f1(x + r * .16)} ${f1(top - r * .2)} ${f1(x + r * .14)} ${f1(top + r * .02)} C${f1(x + r * .05)} ${f1(top - r * .08)} ${f1(x - r * .06)} ${f1(top - r * .05)} ${f1(x - r * .02)} ${f1(top + r * .08)}" stroke="${shade(col, -35)}" stroke-width="1" fill="none"/>`;
}
function spikeHead(x, top, r, col, sway) {
  // foxglove / lupin: bells hanging down a curved spike, big at the bottom, buds at the tip
  let p = ''; const n = 8;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = top + r * 3.2 - t * r * 4.4, xx = x + Math.sin(t * 2.2) * sway * .6;
    if (t > .78) { p += `<ellipse cx="${f1(xx + (i % 2 ? 1.5 : -1.5))}" cy="${f1(y)}" rx="${f1(r * .32)}" ry="${f1(r * .45)}" fill="${shade(col, i === n - 1 ? -5 : 8)}" opacity=".9"/><path d="M${f1(xx)} ${f1(y + r * .4)} l0 ${f1(r * .3)}" stroke="#6fa45f" stroke-width=".8"/>`; continue; }
    const s = 1 - t * .5, side = i % 2 ? 1 : -1, bx = xx + side * r * .42 * s;
    p += `<g transform="translate(${f1(bx)} ${f1(y)}) rotate(${side * 28})"><path d="M${f1(-r * .42 * s)} ${f1(-r * .3 * s)} C${f1(-r * .5 * s)} ${f1(r * .4 * s)} ${f1(-r * .55 * s)} ${f1(r * .75 * s)} ${f1(-r * .62 * s)} ${f1(r * .9 * s)} L${f1(r * .62 * s)} ${f1(r * .9 * s)} C${f1(r * .55 * s)} ${f1(r * .75 * s)} ${f1(r * .5 * s)} ${f1(r * .4 * s)} ${f1(r * .42 * s)} ${f1(-r * .3 * s)}z" fill="${shade(col, -10 + i * 3)}"/>
      <ellipse cx="0" cy="${f1(r * .88 * s)}" rx="${f1(r * .55 * s)}" ry="${f1(r * .18 * s)}" fill="${shade(col, -32)}"/><circle cx="${f1(-r * .12 * s)}" cy="${f1(r * .78 * s)}" r="${f1(r * .07 * s)}" fill="#fff" opacity=".75"/><circle cx="${f1(r * .14 * s)}" cy="${f1(r * .82 * s)}" r="${f1(r * .06 * s)}" fill="#fff" opacity=".6"/>
      <path d="M${f1(-r * .2 * s)} ${f1(-r * .1 * s)} C${f1(-r * .25 * s)} ${f1(r * .3 * s)} ${f1(-r * .3 * s)} ${f1(r * .55 * s)} ${f1(-r * .36 * s)} ${f1(r * .75 * s)}" stroke="${shade(col, 25)}" stroke-width=".8" fill="none" opacity=".55"/></g>`;
  }
  return p;
}
function budHead(x, top, col) {
  return `<path d="M${x} ${top + 6} C${x - 7} ${top} ${x - 5} ${top - 12} ${x} ${top - 16} C${x + 5} ${top - 12} ${x + 7} ${top} ${x} ${top + 6}z" fill="${shade(col, -6)}" opacity=".85"/>
    <path d="M${x} ${top + 7} C${x - 9} ${top + 2} ${x - 8} ${top - 8} ${x - 3} ${top - 12} C${x - 3} ${top - 4} ${x - 1} ${top + 1} ${x} ${top + 7}z M${x} ${top + 7} C${x + 9} ${top + 2} ${x + 8} ${top - 8} ${x + 3} ${top - 12} C${x + 3} ${top - 4} ${x + 1} ${top + 1} ${x} ${top + 7}z" fill="#6fa45f"/>
    <path d="M${x - 1} ${top - 10} C${x - 2} ${top - 4} ${x - 2} ${top} ${x - 1} ${top + 3}" stroke="${shade(col, 25)}" stroke-width="1" opacity=".6" fill="none"/>`;
}

function flowerSvg(x, y, hgt, kind, col, bloom, title, hid) {
  const top = y - hgt; const s = 1.25 * (0.35 + 0.65 * bloom); const r0 = seeded(x, y);
  const bend = (r0() - .5) * 8;
  let head;
  if (bloom <= 0) head = budHead(x, top, col);
  else if (kind === 0) head = daisyHead(x, top, 13 * s, col);
  else if (kind === 1) head = tulipHead(x, top, 10.5 * s, col);
  else if (kind === 2) head = roseHead(x, top, 13 * s, col);
  else head = spikeHead(x, top - 6 * s, 5.2 * s, col, bend);
  // leaves: tulips get long blades from the base, the others pairs along the stem
  const lc = '#6faa5f', lc2 = '#82bb70';
  const leaves = kind === 1 && bloom > 0
    ? leafPath(x, y - 2, hgt * .62, -100 - r0() * 14, 5.5, lc) + leafPath(x, y - 2, hgt * .5, -70 + r0() * 10, 5, lc2)
    : leafPath(x, y - hgt * .3, 17, -160 + r0() * 14, 5, lc) + leafPath(x, y - hgt * .5, 15, -25 - r0() * 12, 4.5, lc2) + (hgt > 60 ? leafPath(x, y - hgt * .7, 11, -150, 3.5, lc2) : '');
  return `<g class="flower sway" ${hid ? `data-act="flower" data-id="${hid}"` : ''} style="animation-delay:${(x % 7) * -.6}s"><title>${esc(title || '')}</title>
    <ellipse cx="${x}" cy="${y + 1}" rx="9" ry="2" fill="#2f5a2f" opacity=".16"/>${stemPath(x, y, top + (kind === 3 ? 10 : 0), bend)}${leaves}${head}</g>`;
}

/* ---------- trees ---------- */
function canopy(rand, cx, cy, rx, ry, n, base, opts = {}) {
  // a crown made of many leaf clumps: shadow side bottom-left, light from the top-right, dabs of single leaves on top
  const dark = shade(base, -22), mid = base, light = shade(base, 16), hi = shade(base, 32);
  let back = '', midL = '', front = '', dabs = '';
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand());
    const x = cx + Math.cos(a) * rx * d * .78, y = cy + Math.sin(a) * ry * d * .78; const r = (rx + ry) * (.16 + rand() * .12);
    back += `<circle cx="${f1(x - r * .25)}" cy="${f1(y + r * .3)}" r="${f1(r * 1.08)}" fill="${dark}"/>`;
    midL += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${mid}"/>`;
    if (y < cy + ry * .15 && x > cx - rx * .3) front += `<circle cx="${f1(x + r * .22)}" cy="${f1(y - r * .25)}" r="${f1(r * .62)}" fill="${light}"/>`;
  }
  for (let i = 0; i < (opts.dabs || 14); i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()); const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    dabs += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(1.4 + rand())}" ry="${f1(2.4 + rand())}" transform="rotate(${Math.round(rand() * 180)} ${f1(x)} ${f1(y)})" fill="${y < cy ? hi : shade(base, -30)}" opacity=".7"/>`;
  }
  return back + midL + front + dabs;
}
function trunkSvg(rand, h, w, col, branches = 2) {
  const dark = shade(col, -25), light = shade(col, 18);
  let t = `<path d="M${-w * .62} 0 C${-w * .45} ${-h * .3} ${-w * .5} ${-h * .7} ${-w * .3} ${-h} L${w * .3} ${-h} C${w * .5} ${-h * .7} ${w * .45} ${-h * .3} ${w * .62} 0 C${w * .3} 2 ${-w * .3} 2 ${-w * .62} 0z" fill="${col}"/>`;
  t += `<path d="M${w * .15} ${-h * .05} C${w * .35} ${-h * .35} ${w * .3} ${-h * .7} ${w * .2} ${-h * .98}" stroke="${dark}" stroke-width="${f1(w * .3)}" fill="none" opacity=".45"/>`;
  t += `<path d="M${-w * .28} ${-h * .1} C${-w * .2} ${-h * .4} ${-w * .25} ${-h * .65} ${-w * .12} ${-h * .9}" stroke="${light}" stroke-width="${f1(w * .14)}" fill="none" opacity=".5"/>`;
  for (let i = 0; i < 4; i++) { const y = -h * (.2 + rand() * .65); t += `<path d="M${f1(-w * .3)} ${f1(y)} q${f1(w * .2)} -2 ${f1(w * .45)} 0" stroke="${dark}" stroke-width=".7" fill="none" opacity=".5"/>`; }
  for (let i = 0; i < branches; i++) { const side = i % 2 ? 1 : -1, y = -h * (.55 + i * .15); t += `<path d="M0 ${f1(y)} C${side * w * .8} ${f1(y - h * .15)} ${side * w * 1.6} ${f1(y - h * .25)} ${side * w * 2.1} ${f1(y - h * .42)}" stroke="${col}" stroke-width="${f1(w * .32)}" fill="none" stroke-linecap="round"/>`; }
  // roots
  t += `<path d="M${-w * .62} 0 q${-w * .4} 1 ${-w * .8} 2 M${w * .62} 0 q${w * .4} 1 ${w * .8} 2" stroke="${col}" stroke-width="${f1(w * .25)}" fill="none" stroke-linecap="round"/>`;
  return t;
}
function treeSvg(it, x, y, s) {
  const c = it.color; const rand = seeded(x, y + (it.type || '').length);
  const g = inner => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">${inner}</g>`;
  // a soft contact shadow under the trunk plus a longer cast shadow that falls away from the sun
  const shadow = rx => { const S = typeof SHADOW === 'object' ? SHADOW : { dx: .3, len: 1.2, op: .2 }; const L = rx * S.len;
    return `<ellipse cx="${f1(S.dx * L * .75)}" cy="1.5" rx="${f1(L)}" ry="${f1(3.2 + rx * .05)}" fill="#1d3a24" opacity="${S.op}"/><ellipse cx="0" cy="1" rx="${f1(rx * .35)}" ry="2.2" fill="#1d3a24" opacity="${f1(S.op * 1.3)}"/>`; };
  if (it.type === 'pine') {
    // tiers with ragged, drooping edges; the left side lit, the right in shade
    const dark = shade(c, -24), light = shade(c, 14);
    let tiers = '';
    const T = [[-14, 25, 22], [-30, 21, 20], [-45, 17, 18], [-58, 13, 15], [-70, 9, 12]];
    T.forEach(([ty, w, h]) => {
      let edge = ''; const n = 7; for (let i = 0; i <= n; i++) { const px = -w + (2 * w * i / n), dy = (i % 2 ? 3.5 : 0) + rand() * 2; edge += ` L${f1(px)} ${f1(ty + dy)}`; }
      tiers += `<path d="M0 ${ty - h}${edge.replace(' L', ' L')} Z" fill="${c}"/><path d="M0 ${ty - h} L${w} ${ty + 2} L${w * .15} ${ty + 1}z" fill="${dark}" opacity=".55"/><path d="M0 ${ty - h} L${-w * .6} ${ty - 2} L${-w * .2} ${ty - 3}z" fill="${light}" opacity=".5"/>`;
    });
    const snow = it.flag === 'snow' ? T.map(([ty, w, h]) => `<path d="M${-w * .55} ${ty - h * .2} Q0 ${ty - h * .55} ${w * .5} ${ty - h * .25} Q${w * .1} ${ty - h * .35} ${-w * .55} ${ty - h * .2}z" fill="#fff" opacity=".9"/>`).join('') : '';
    return g(`${shadow(22)}${trunkSvg(rand, 16, 5, '#6e4f3a', 0)}${tiers}${snow}`);
  }
  if (it.type === 'blossom') {
    // a cherry tree: dark spreading branches, clouds of blossom, a few petals falling
    const trunk = trunkSvg(rand, 34, 7, '#5e3d33', 3);
    const crown = canopy(rand, 0, -58, 30, 20, 16, c, { dabs: 0 });
    let fl = ''; for (let i = 0; i < 26; i++) { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()); const px = Math.cos(a) * 30 * d, py = -58 + Math.sin(a) * 20 * d; fl += `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.6" fill="${rand() > .5 ? '#fff' : shade(c, 25)}" opacity=".9"/><circle cx="${f1(px)}" cy="${f1(py)}" r=".6" fill="${shade(c, -40)}"/>`; }
    let fall = ''; for (let i = 0; i < 5; i++) fall += `<ellipse cx="${f1(-26 + rand() * 52)}" cy="${f1(-30 + rand() * 26)}" rx="1.6" ry="1" fill="${shade(c, 10)}" transform="rotate(${Math.round(rand() * 90)})" opacity=".8"/>`;
    return g(`${shadow(26)}${trunk}${crown}${fl}${fall}`);
  }
  if (it.type === 'birch') {
    // a silver birch: tall, slim and slightly leaning, papery white bark with dark lenticels,
    // thin upswept branches whose twigs weep down, hung with small airy clusters of leaves
    const H = 96, lean = (rand() - .5) * 6;
    const tx = t => lean * t * t, tw = t => 3.6 - t * 2.6; // trunk centre offset and half width at height fraction t
    let L = '', R = '';
    for (let i = 0; i <= 10; i++) { const t = i / 10; L += `${i ? ' L' : 'M'}${f1(tx(t) - tw(t))} ${f1(-H * t)}`; R = ` L${f1(tx(t) + tw(t))} ${f1(-H * t)}` + R; }
    let bark = `<path d="${L}${R}z" fill="#f4f1ea"/>`;
    bark += `<path d="M${f1(tw(0) * .45)} -1 ${Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10; return `L${f1(tx(t) + tw(t) * .45)} ${f1(-H * t)}`; }).join(' ')}" stroke="#cbc3b4" stroke-width="1.6" fill="none" opacity=".8"/>`;
    // black lenticels and knots, thicker near the base, plus a dark rough foot
    for (let i = 0; i < 13; i++) { const t = .06 + rand() * .82, w = tw(t), y = -H * t, x0 = tx(t) - w * (.2 + rand() * .8);
      bark += `<path d="M${f1(x0)} ${f1(y)} l${f1(w * (.6 + rand() * .9))} ${f1(rand() - .5)}" stroke="#2c2828" stroke-width="${f1(t < .3 ? 1.3 : .8)}" stroke-linecap="round" opacity="${t < .3 ? .9 : .75}"/>`; }
    for (let i = 0; i < 4; i++) { const y = -1 - i * 2.4 - rand() * 1.5, w = tw(y / -H); bark += `<path d="M${f1(-w + rand() * .4)} ${f1(y)} q${f1(w * .7)} ${f1(-1 - rand())} ${f1(w * (1.2 + rand() * .6))} ${f1(.3)}" stroke="#3f3636" stroke-width="${f1(1.6 - i * .3)}" fill="none" stroke-linecap="round" opacity=".7"/>`; }
    // branches with weeping twigs
    let br = '', back = '', front = '';
    const leafCl = (cx, cy, n, sp) => { // a little cluster of pointed oval leaves
      for (let k = 0; k < n; k++) { const lx = cx + (rand() - .5) * sp, ly = cy + (rand() - .5) * sp * 1.3, sz = 1.5 + rand() * 1.1, ang = 140 + rand() * 80;
        const tone = rand(); const col = ly < cy - sp * .2 && lx > cx ? shade(c, 18) : tone < .35 ? shade(c, -20) : tone < .7 ? c : shade(c, 8);
        { const leaf = `<path d="M${f1(lx)} ${f1(ly)} q${f1(sz)} ${f1(sz * 1.2)} 0 ${f1(sz * 2.8)} q${f1(-sz)} ${f1(-sz * 1.6)} 0 ${f1(-sz * 2.8)}z" transform="rotate(${Math.round(ang)} ${f1(lx)} ${f1(ly)})" fill="${col}"/>`; if (tone < .35) back += leaf; else front += leaf; } } };
    const nB = 9;
    for (let i = 0; i < nB; i++) {
      const t = .38 + i / nB * .58, side = i % 2 ? 1 : -1, bx = tx(t), by = -H * t;
      const len = (24 - i * 1.6) * (.85 + rand() * .3), up = 18 + rand() * 12;
      const ex = bx + side * len, ey = by - up * (1 - t * .4);
      br += `<path d="M${f1(bx)} ${f1(by)} Q${f1(bx + side * len * .5)} ${f1(by - up * .9)} ${f1(ex)} ${f1(ey)}" stroke="#6b5a52" stroke-width="${f1(1.5 - i * .1)}" fill="none" stroke-linecap="round"/>`;
      // twigs hang from the branch like a curtain
      for (let k = 0; k < 4; k++) {
        const u = .35 + k * .2, px = bx + (ex - bx) * u, py = by + (ey - by) * u - Math.sin(u * Math.PI) * up * .3, drop = 10 + rand() * 12;
        const qx = px + side * (2 + rand() * 3), qy = py + drop;
        br += `<path d="M${f1(px)} ${f1(py)} Q${f1(px + side * 4)} ${f1(py + 2)} ${f1(qx)} ${f1(qy)}" stroke="#7a6a60" stroke-width=".55" fill="none" opacity=".85"/>`;
        for (let m = 0; m < 3; m++) leafCl(px + (qx - px) * (m / 2) + side * 1.5, py + (qy - py) * (m / 2) + 1, 4, 5);
      }
      leafCl(ex, ey, 6, 7);
    }
    leafCl(tx(1), -H - 2, 7, 6);
    return g(`${shadow(14)}<g opacity=".9">${back}</g>${br}${bark}${front}`);
  }
  if (it.type === 'bush') {
    const leaves = canopy(rand, 0, -11, 24, 12, 12, '#6aa864', { dabs: 10 });
    let fl = ''; for (let i = 0; i < 9; i++) { const a = Math.PI * (.08 + .84 * i / 8), px = Math.cos(a) * 19 + (rand() - .5) * 4, py = -9 - Math.sin(a) * 12 + (rand() - .5) * 3;
      for (let k = 0; k < 5; k++) { const pa = k * 72 * Math.PI / 180; fl += `<ellipse cx="${f1(px + Math.cos(pa) * 2)}" cy="${f1(py + Math.sin(pa) * 2)}" rx="1.9" ry="1.4" transform="rotate(${k * 72} ${f1(px + Math.cos(pa) * 2)} ${f1(py + Math.sin(pa) * 2)})" fill="${k % 2 ? c : shade(c, 12)}"/>`; }
      fl += `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.1" fill="#ffe9a0"/>`; }
    return g(`${shadow(24)}${leaves}${fl}`);
  }
  if (it.type === 'golden') {
    const sp = [[-22, -66], [22, -74], [0, -96], [28, -46]].map(([a, b]) => `<path class="twinkle" d="M${a} ${b - 5} l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z" fill="#fff6c8"/>`).join('');
    return g(`${shadow(26)}${trunkSvg(rand, 32, 8, '#8a5e33', 2)}${canopy(rand, 0, -60, 28, 24, 15, c, { dabs: 18 })}${sp}`);
  }
  if (it.type === 'rainbow') {
    const cols = ['#e87c8f', '#f2a65a', '#e9c94f', '#7fb07a', '#6f93c4', '#9b7fd0'];
    let crown = ''; cols.forEach((k, i) => { const a = -Math.PI / 2 + (i - 2.5) * .55; crown += canopy(rand, Math.cos(a) * 14, -58 + Math.sin(a) * 10 + 8, 12, 11, 4, k, { dabs: 3 }); });
    return g(`${shadow(26)}${trunkSvg(rand, 30, 8, '#7a5640', 2)}${crown}`);
  }
  // oak: a broad, lumpy crown on a stout branching trunk
  return g(`${shadow(28)}${trunkSvg(rand, 32, 9, '#7a5640', 2)}${canopy(rand, 0, -58, 30, 24, 16, c, { dabs: 18 })}`);
}
/* the small pines on the far hills */
function pine(x, y, s, c) {
  const dark = shade(c, -18);
  return `<g><rect x="${f1(x - 1.2 * s)}" y="${f1(y - 4 * s)}" width="${f1(2.4 * s)}" height="${f1(6 * s)}" fill="#6a5242"/>
    <path d="M${f1(x)} ${f1(y - 32 * s)} L${f1(x + 6 * s)} ${f1(y - 21 * s)} L${f1(x + 3.5 * s)} ${f1(y - 21.5 * s)} L${f1(x + 9 * s)} ${f1(y - 11 * s)} L${f1(x + 5.5 * s)} ${f1(y - 11.5 * s)} L${f1(x + 11 * s)} ${f1(y - 2.5 * s)} L${f1(x - 11 * s)} ${f1(y - 2.5 * s)} L${f1(x - 5.5 * s)} ${f1(y - 11.5 * s)} L${f1(x - 9 * s)} ${f1(y - 11 * s)} L${f1(x - 3.5 * s)} ${f1(y - 21.5 * s)} L${f1(x - 6 * s)} ${f1(y - 21 * s)}z" fill="${c}"/>
    <path d="M${f1(x)} ${f1(y - 32 * s)} L${f1(x + 6 * s)} ${f1(y - 21 * s)} L${f1(x + 3.5 * s)} ${f1(y - 21.5 * s)} L${f1(x + 9 * s)} ${f1(y - 11 * s)} L${f1(x + 5.5 * s)} ${f1(y - 11.5 * s)} L${f1(x + 11 * s)} ${f1(y - 2.5 * s)} L${f1(x)} ${f1(y - 2.5 * s)}z" fill="${dark}" opacity=".55"/></g>`;
}
