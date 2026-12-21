'use strict';
/* Bloom Planner 1.9: the valley. Mountains at the back, then three hills you can plant on:
   a far hill running down to the lake, a middle hill rising out of the water, and the front meadow.
   Trees, houses and animals sit on whichever hill you click; the further away, the smaller and hazier. */

const LAKE_TOP = 190, LAKE_BOT = 232;
// hill crests (the top edge of each hill) as gentle waves across the 1200-wide scene
const crest1 = x => 172 - 16 * Math.exp(-(((x - 230) / 190) ** 2)) - 10 * Math.exp(-(((x - 760) / 150) ** 2)) + 4 * Math.sin(x / 53 + 1);
const crest2 = x => 214 + 9 * Math.sin(x / 170 + 2) + 4 * Math.sin(x / 61);
const crest3 = x => 248 + 6 * Math.sin(x / 210 + 4) + 3 * Math.sin(x / 47);
const BAND_BOT = { 1: LAKE_TOP - 3, 2: null, 3: 296 }; // hill 2 runs down until the front meadow covers it
const bandBottom = (b, x) => b === 2 ? crest3(x) + 2 : BAND_BOT[b];
const bandTop = (b, x) => (b === 1 ? crest1(x) : b === 2 ? crest2(x) : crest3(x)) + 4;

// which hill a ground point is on (front hills cover the ones behind)
function bandOf(x, y) { if (y >= crest3(x)) return 3; if (y >= crest2(x)) return 2; return 1; }
// put a clicked point onto the nearest hill surface (never in the lake or the sky)
function snapGround(x, y) {
  if (y >= crest3(x)) return { x, y: clamp(y, bandTop(3, x), bandBottom(3, x)) };
  if (y >= crest2(x)) return { x, y: clamp(y, bandTop(2, x), bandBottom(2, x)) };
  if (y >= LAKE_TOP - 3) { // in the water: go to whichever shore is closer
    return y - (LAKE_TOP - 3) < crest2(x) - y ? { x, y: bandBottom(1, x) } : { x, y: bandTop(2, x) };
  }
  return { x, y: clamp(y, bandTop(1, x), bandBottom(1, x)) };
}
// size by distance: far hill small, middle medium, front large
function itemScale(x, y) {
  const b = bandOf(x, y), t = (lo, hi) => clamp((y - lo) / Math.max(1, hi - lo), 0, 1);
  if (b === 1) return .28 + t(bandTop(1, x), bandBottom(1, x)) * .1;
  if (b === 2) return .48 + t(bandTop(2, x), bandBottom(2, x)) * .2;
  return .78 + t(bandTop(3, x), bandBottom(3, x)) * .42;
}
// a random free spot: some on each hill, houses mostly on the far and middle hills
function terrainSpot(kind, r = Math.random) {
  const w = kind === 'house' ? [.35, .5, .15] : [.25, .35, .4];
  const u = r(), b = u < w[0] ? 1 : u < w[0] + w[1] ? 2 : 3;
  const x = 90 + r() * 1020, top = bandTop(b, x), bot = bandBottom(b, x);
  return { x, y: top + r() * Math.max(2, bot - top - (b === 3 ? 6 : 1)) };
}
// older forests were laid out on one strip (y 205 to 295): spread them over the three hills, keeping their order
function migrateTerrain() {
  if (state.forest.terrainV >= 1) return false;
  state.forest.items.forEach(it => {
    if (isFlyer(it)) return;
    const t = clamp((it.y - 205) / 90, 0, 1), b = t < .22 ? 1 : t < .55 ? 2 : 3;
    const lo = b === 1 ? 0 : b === 2 ? .22 : .55, hi = b === 1 ? .22 : b === 2 ? .55 : 1, k = (t - lo) / (hi - lo);
    const top = bandTop(b, it.x), bot = bandBottom(b, it.x);
    it.y = Math.round((top + k * (bot - top - 1)) * 10) / 10;
  });
  state.forest.terrainV = 1; return true;
}

/* ---------- drawing ---------- */
const smoothPath = pts => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ` Q${pts[i][0]} ${pts[i][1]} ${f1(mx)} ${f1(my)}`; } const l = pts[pts.length - 1]; return d + ` L${l[0]} ${l[1]}`; };
const crestPath = (fn, bottom, step = 20) => { let d = `M0 ${f1(fn(0))}`; for (let x = step; x <= 1200; x += step) d += ` L${x} ${f1(fn(x))}`; return d + ` V${bottom} H0z`; };

function mountainsSvg(N, tint, litLeft, grey) {
  // a high fell on the right, a lower ridge on the left (kept low so the greeting stays on open sky)
  const P = [[0, 148], [90, 132], [190, 120], [260, 126], [340, 140], [430, 150], [520, 142], [600, 128], [680, 120], [760, 104], [850, 84], [930, 66], [990, 58], [1040, 66], [1110, 90], [1170, 104], [1200, 112]];
  const sil = smoothPath(P) + ` V${LAKE_TOP + 2} H0z`;
  const lit = N ? '#3d5c58' : tint('#b5dc7c', .18);
  // each spur has a lit side and a shaded side; ridgelines run down from the peaks
  const s = litLeft ? 1 : -1; // shaded side is away from the light
  const shadeFaces = [[190, 120, 90], [680, 120, 110], [990, 58, 170], [850, 84, 70]].map(([px, py, w], i) => {
    const x2 = px + s * w * 1.3, id = `shf${i}`;
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${px}" y1="0" x2="${f1(x2)}" y2="0"><stop offset="0" stop-color="${N ? '#0d1626' : '#2f4a3a'}" stop-opacity="${N ? .28 : grey ? .14 : .24}"/><stop offset="1" stop-color="${N ? '#0d1626' : '#2f4a3a'}" stop-opacity="0"/></linearGradient>
     <path d="M${px} ${py} C${px + s * w * .15} ${py + 30} ${px + s * w * .35} ${py + 70} ${px + s * w * .2} ${LAKE_TOP} L${f1(x2)} ${LAKE_TOP} L${f1(x2)} 0 L${px} 0z" fill="url(#${id})"/>
     <path d="M${px} ${py} C${px + s * w * .15} ${py + 30} ${px + s * w * .35} ${py + 70} ${px + s * w * .2} ${LAKE_TOP}" stroke="${lit}" stroke-width="1.4" fill="none" opacity="${N ? .2 : .4}"/>`; }).join('');
  const gr = rng(17); let gullies = '';
  for (let i = 0; i < 16; i++) { const x = 40 + gr() * 1120, y0 = 70 + gr() * 80, len = 25 + gr() * 40; gullies += `<path d="M${f1(x)} ${f1(y0)} q${f1((gr() - .5) * 10)} ${f1(len * .5)} ${f1((gr() - .5) * 16)} ${f1(len)}" stroke="${N ? '#1c2a3a' : tint('#4e6e4a', .3)}" stroke-width="${f1(1 + gr() * 1.5)}" fill="none" stroke-linecap="round" opacity=".25"/>`; }
  return `<g><clipPath id="mtnClip"><path d="${sil}"/></clipPath><path d="${sil}" fill="url(#mtnG)"/><g clip-path="url(#mtnClip)"><rect x="0" y="40" width="1200" height="${LAKE_TOP - 40}" fill="url(#mtnLit)"/>${shadeFaces}${gullies}</g></g>`;
}
function mountainDefs(N, tint, litLeft) {
  const rock = N ? '#3a4466' : tint('#8b9a8e', .32), slope = N ? '#2f4a48' : tint('#6fae58', .12);
  return `<linearGradient id="mtnLit" x1="${litLeft ? 0 : 1}" y1="0" x2="${litLeft ? 1 : 0}" y2="0"><stop offset="0" stop-color="#fff6d8" stop-opacity="${N ? .04 : .28}"/><stop offset=".6" stop-color="#fff6d8" stop-opacity="0"/></linearGradient><linearGradient id="mtnG" gradientUnits="userSpaceOnUse" x1="0" y1="55" x2="0" y2="${LAKE_TOP}"><stop offset="0" stop-color="${rock}"/><stop offset=".45" stop-color="${mix(rock, slope, .6)}"/><stop offset="1" stop-color="${slope}"/></linearGradient>`;
}
// the line of small trees along the far shore, and a few pines up the slopes
function shoreTrees(N, tint) {
  const r = rng(23); let t = '';
  for (let i = 0; i < 34; i++) { const x = 10 + i * 35 + r() * 20, y = LAKE_TOP - 1 - r() * 2, s = .22 + r() * .14;
    const c = tint(N ? '#2e4a3c' : ['#5d9659', '#6fa463', '#4f8a55'][i % 3], .25);
    t += r() < .35 ? pine(x, y, s, c) : `<g><rect x="${f1(x - .8)}" y="${f1(y - 6 * s * 3)}" width="1.6" height="${f1(6 * s * 3)}" fill="#6a5242"/><circle cx="${f1(x)}" cy="${f1(y - 9 * s * 3)}" r="${f1(5 * s * 3)}" fill="${c}"/><circle cx="${f1(x + (r() - .5) * 4)}" cy="${f1(y - 11 * s * 3)}" r="${f1(3.4 * s * 3)}" fill="${shade(c, 10)}"/></g>`; }
  for (let i = 0; i < 12; i++) { const x = 680 + r() * 500, y = 150 + r() * 30; t += pine(x, y, .2 + r() * .08, tint(N ? '#253d35' : '#4f8a55', .4)); }
  return t;
}
function cottonGrass(N) {
  const r = rng(41); let g = '';
  for (let i = 0; i < 46; i++) { const x = r() * 1200, y = 262 + r() * 36, h = 8 + (y - 262) * .35 + r() * 6, bend = (r() - .5) * 5;
    g += `<g class="sway" style="animation-delay:${f1(-r() * 4)}s"><path d="M${f1(x)} ${f1(y)} q${f1(bend)} ${f1(-h * .5)} ${f1(bend * 1.4)} ${f1(-h)}" stroke="${N ? '#46694f' : '#6f9e5d'}" stroke-width=".9" fill="none"/><circle cx="${f1(x + bend * 1.4)}" cy="${f1(y - h - 1.5)}" r="${f1(2 + (y - 262) * .03)}" fill="#fff" opacity="${N ? .5 : .92}"/><circle cx="${f1(x + bend * 1.4 + 1.2)}" cy="${f1(y - h - 2.4)}" r="${f1(1.4 + (y - 262) * .02)}" fill="#fff" opacity="${N ? .45 : .85}"/></g>`; }
  return g;
}
