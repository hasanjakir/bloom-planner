'use strict';
/* Bloom Planner: the forest at the top of Today.
   Finish at least 80% of your daily habits and you can plant a tree for that day.
   Keep that up on consecutive days and animals and birds join the forest. */

const TREES = {
  oak: { name: 'Oak', colors: [{ label: 'Green', c: '#6fae6a' }, { label: 'Autumn', c: '#e08a4a' }, { label: 'Golden', c: '#e3b83f' }] },
  pine: { name: 'Pine', colors: [{ label: 'Forest', c: '#4f8a5f' }, { label: 'Blue spruce', c: '#5f8f9a' }, { label: 'Snowy', c: '#4f8a5f', f: 'snow' }] },
  blossom: { name: 'Blossom', colors: [{ label: 'Pink', c: '#f2a7bd' }, { label: 'White', c: '#f6eef0' }, { label: 'Lilac', c: '#c9a7e6' }] },
  birch: { name: 'Birch', colors: [{ label: 'Spring', c: '#9ccc6a' }, { label: 'Lemon', c: '#f0d36a' }, { label: 'Copper', c: '#d0744a' }] },
};
const SPECIALS = {
  bush: { name: 'Flower bush', colors: [{ label: 'Pink', c: '#ef8fb0' }, { label: 'Sunny', c: '#f3c64b' }, { label: 'Violet', c: '#a688e0' }] },
  golden: { name: 'Golden tree', colors: [{ label: 'Gold', c: '#e9c04a' }, { label: 'Rose gold', c: '#e8a58f' }] },
  rainbow: { name: 'Rainbow tree', colors: [{ label: 'Rainbow', c: '#e87c8f' }] },
};
const ANIMALS = {
  rabbit: { name: 'Rabbit', colors: [{ label: 'Brown', c: '#b08463' }, { label: 'Snow white', c: '#f4efe9' }, { label: 'Grey', c: '#9d9ca6' }] },
  deer: { name: 'Deer', colors: [{ label: 'Brown', c: '#b07a4f' }, { label: 'Red', c: '#a2553a' }, { label: 'Spotted fawn', c: '#c99566', f: 'spots' }] },
  fox: { name: 'Fox', colors: [{ label: 'Red fox', c: '#e0793a' }, { label: 'Arctic', c: '#f1eee9' }, { label: 'Silver', c: '#6f6f7a' }] },
  cow: { name: 'Cow', colors: [{ label: 'Black & white', c: '#f7f4f0', f: 'bw' }, { label: 'Brown', c: '#8a5a3c' }, { label: 'Highland', c: '#c4733a', f: 'shaggy' }] },
  zebra: { name: 'Zebra', colors: [{ label: 'Classic', c: '#fbfaf7' }, { label: 'Golden', c: '#f3dca8' }] },
  giraffe: { name: 'Giraffe', colors: [{ label: 'Classic', c: '#e8b45a' }, { label: 'Dark', c: '#c98a3a' }, { label: 'Pale', c: '#f2d9a0' }] },
  elephant: { name: 'Elephant', colors: [{ label: 'Grey', c: '#9aa0a8' }, { label: 'Blush', c: '#e2aab6' }, { label: 'Blue', c: '#94a9c4' }] },
  tiger: { name: 'Tiger', colors: [{ label: 'Bengal', c: '#e8873a' }, { label: 'White', c: '#f2efe8' }, { label: 'Golden', c: '#ecc46a' }] },
  lion: { name: 'Lion', colors: [{ label: 'Golden', c: '#d9a54a' }, { label: 'White', c: '#efe6d6' }, { label: 'Dark mane', c: '#d9a54a', f: 'dark' }] },
};
const BIRDS = {
  types: { songbird: 'Songbird', swallow: 'Swallow', parrot: 'Parrot', owl: 'Owl' },
  colors: [{ label: 'Blue', c: '#5b8fd9' }, { label: 'Red', c: '#e0574f' }, { label: 'Yellow', c: '#f1c84b' }, { label: 'Pink', c: '#ef8fb0' }, { label: 'Green', c: '#5fb07a' }],
};
const BUTTERFLIES = {
  types: { monarch: 'Monarch', swallowtail: 'Swallowtail', blue: 'Little blue' },
  colors: [{ label: 'Orange', c: '#f08a3a' }, { label: 'Sky blue', c: '#5b9be0' }, { label: 'Pink', c: '#ef8fb0' }, { label: 'Lemon', c: '#f1d04b' }, { label: 'Lilac', c: '#b597e6' }],
};
const FLYERS = { bird: BIRDS, butterfly: BUTTERFLIES };
const isFlyer = it => it.kind === 'bird' || it.kind === 'butterfly';
const HOMES = {
  cottage: { name: 'Cottage', colors: [{ label: 'Red roof', c: '#d0605a' }, { label: 'Blue roof', c: '#5f7fb5' }, { label: 'Green roof', c: '#5f9a6a' }] },
  hut: { name: 'Round hut', colors: [{ label: 'Straw', c: '#d9b26a' }, { label: 'Rose', c: '#e3a0a8' }, { label: 'Moss', c: '#8fae6a' }] },
  cabin: { name: 'Log cabin', colors: [{ label: 'Pine', c: '#a8744a' }, { label: 'Dark wood', c: '#7a5038' }, { label: 'Painted red', c: '#b5524a' }] },
};
const EMOJI = { butterfly: '🦋', house: '🏡',  tree: '🌳', bird: '🐦', rabbit: '🐇', deer: '🦌', fox: '🦊', cow: '🐄', zebra: '🦓', giraffe: '🦒', elephant: '🐘', tiger: '🐅', lion: '🦁', bush: '🌺', golden: '✨', rainbow: '🌈' };

/* what each streak day earns */
const B = n => Array.from({ length: n }, () => ({ kind: 'bird' }));
const F = n => Array.from({ length: n }, () => ({ kind: 'butterfly' }));
const HOME = { kind: 'house' };
const A = t => ({ kind: 'animal', type: t });
const S = t => ({ kind: 'special', type: t });
/* butterflies first, then birds, then the animals; a home is the big reward (day 10, then every 21 days) */
const STREAK_TABLE = {
  2: F(1), 3: B(1), 4: [...F(1), ...B(1)], 5: [A('rabbit')], 6: [A('deer')], 7: [...F(2), ...B(1)], 8: [A('fox'), S('bush')], 9: [A('cow')],
  10: [HOME], 11: [A('zebra')], 12: [A('giraffe'), S('bush')], 13: [...F(2), ...B(1)], 14: [A('elephant')], 15: [A('tiger')], 16: [A('lion'), S('golden')],
};
const CYCLE = [F(2), B(2), [A('rabbit')], [A('deer')], [A('fox')], [S('bush')], F(3), [A('cow')], B(3), [A('zebra')], [A('giraffe')], [A('elephant')], [A('tiger')], [A('lion')]];
function rewardsFor(n) {
  if (n < 2) return [];
  const extra = [...(n % 21 === 0 ? [HOME] : []), ...(n % 30 === 0 ? [S('rainbow')] : [])];
  return (STREAK_TABLE[n] || CYCLE[(n - 17) % CYCLE.length]).concat(extra);
}
const rewardName = r => { if (r.kind === 'bird') return 'a bird'; if (r.kind === 'butterfly') return 'a butterfly'; if (r.kind === 'house') return 'a little house'; const n = (r.kind === 'special' ? SPECIALS : ANIMALS)[r.type].name.toLowerCase(); return (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n; };
function describeRewards(n) {
  const rs = rewardsFor(n); if (!rs.length) return '';
  const birds = rs.filter(r => r.kind === 'bird').length, flies = rs.filter(r => r.kind === 'butterfly').length;
  const parts = []; if (flies) parts.push(flies === 1 ? 'a butterfly' : `${flies} butterflies`); if (birds) parts.push(birds === 1 ? 'a bird' : `${birds} birds`);
  rs.filter(r => !isFlyer(r)).forEach(r => parts.push(rewardName(r)));
  return parts.join(' and ');
}

/* ---------- streak maths ---------- */
const forestGoal = () => (state.settings.forestGoal || 80) / 100;
const qualifies = k => state.habits.length > 0 && dayScore(k) >= forestGoal() - 1e-9;
function streakAt(k) { let n = 0, d = parseDk(k); while (qualifies(dk(d)) && n < 5000) { n++; d = addDays(d, -1); } return n; }
function forestStreak() { const t = todayKey(); return qualifies(t) ? streakAt(t) : streakAt(dk(addDays(new Date(), -1))); }
function migrateClaims() {
  // 1.3 changed the streak table: days already claimed under the old table stay fully claimed
  if (state.forest.tableV >= 2) return; state.forest.tableV = 2;
  for (const [k, c] of Object.entries(state.forest.claims || {})) if (c.r && Object.keys(c.r).length) rewardsFor(streakAt(k)).forEach((_, j) => c.r[j] = true);
  save();
}
function pendingRewards() {
  migrateClaims();
  const out = []; const cl = state.forest.claims;
  for (let i = 13; i >= 0; i--) {
    const k = dk(addDays(new Date(), -i)); if (!qualifies(k)) continue;
    const c = cl[k] || {};
    if (!c.tree) out.push({ day: k, kind: 'tree', idx: 'tree' });
    const n = streakAt(k); rewardsFor(n).forEach((r, j) => { if (!(c.r || {})[j]) out.push({ day: k, n, idx: j, ...r }); });
  }
  return out;
}
function markClaimed(p) { const c = state.forest.claims[p.day] || (state.forest.claims[p.day] = { r: {} }); c.r = c.r || {}; if (p.idx === 'tree') c.tree = true; else c.r[p.idx] = true; }

/* ---------- drawing ---------- */
function treeSvg(it, x, y, s) {
  const c = it.color, dark = shade(c, -14), light = shade(c, 14); const g = (inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const trunk = (h = 26, w = 7, col = '#8a6248') => `<path d="M${-w / 2} 0 L${-w / 2 + 1} ${-h} L${w / 2 - 1} ${-h} L${w / 2} 0z" fill="${col}"/>`;
  const shadow = '<ellipse cx="0" cy="1" rx="20" ry="4" fill="#2f5a2f" opacity=".18"/>';
  if (it.type === 'pine') {
    const snow = it.flag === 'snow' ? `<path d="M0 -78 L9 -62 L-9 -62z M-13 -48 L13 -48 L8 -42 L-8 -42z M-17 -30 L17 -30 L12 -25 L-12 -25z" fill="#fff" opacity=".95"/>` : '';
    return g(`${shadow}${trunk(14, 6)}<path d="M0 -80 L14 -56 L8 -56 L20 -36 L12 -36 L24 -14 L-24 -14 L-12 -36 L-20 -36 L-8 -56 L-14 -56z" fill="${c}"/><path d="M0 -80 L14 -56 L8 -56 L20 -36 L12 -36 L24 -14 L0 -14z" fill="${dark}" opacity=".5"/>${snow}`);
  }
  if (it.type === 'blossom') {
    const dots = [[-12, -50], [8, -58], [14, -44], [-4, -40], [-16, -38], [2, -64], [18, -54]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.2" fill="${shade(c, -30)}" opacity=".7"/>`).join('');
    return g(`${shadow}${trunk(30, 6, '#7a5040')}<path d="M0 -24 l-10 -12 M0 -28 l9 -12" stroke="#7a5040" stroke-width="3"/><circle cx="-12" cy="-44" r="14" fill="${c}"/><circle cx="10" cy="-48" r="16" fill="${c}"/><circle cx="-2" cy="-58" r="15" fill="${light}"/><circle cx="14" cy="-36" r="10" fill="${c}"/>${dots}`);
  }
  if (it.type === 'birch') {
    return g(`${shadow}<rect x="-3" y="-44" width="6" height="44" fill="#f4f1ea"/><path d="M-3 -10 h3 M0 -22 h3 M-3 -32 h2" stroke="#3a3a3a" stroke-width="1.6"/><ellipse cx="0" cy="-58" rx="15" ry="24" fill="${c}"/><ellipse cx="5" cy="-62" rx="8" ry="16" fill="${light}" opacity=".7"/>`);
  }
  if (it.type === 'bush') {
    const fl = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI; return `<circle cx="${Math.cos(a) * 18}" cy="${-8 - Math.sin(a) * 14}" r="3.4" fill="${c}"/><circle cx="${Math.cos(a) * 18}" cy="${-8 - Math.sin(a) * 14}" r="1.2" fill="#fff5c9"/>`; }).join('');
    return g(`${shadow}<ellipse cx="0" cy="-10" rx="24" ry="16" fill="#6aa864"/><ellipse cx="-6" cy="-14" rx="12" ry="9" fill="#7cb874"/>${fl}`);
  }
  if (it.type === 'golden') {
    const sp = [[-22, -60], [22, -70], [0, -92], [26, -40]].map(([a, b]) => `<path class="twinkle" d="M${a} ${b - 5} l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z" fill="#fff6c8"/>`).join('');
    return g(`${shadow}${trunk(30, 8, '#9a6a3a')}<circle cx="0" cy="-56" r="26" fill="${c}"/><circle cx="-14" cy="-46" r="16" fill="${dark}"/><circle cx="12" cy="-64" r="14" fill="${light}"/>${sp}`);
  }
  if (it.type === 'rainbow') {
    const cols = ['#e87c8f', '#f2a65a', '#e9c94f', '#7fb07a', '#6f93c4', '#9b7fd0'];
    return g(`${shadow}${trunk(28, 8)}${cols.map((k, i) => `<circle cx="0" cy="-54" r="${30 - i * 4.5}" fill="${k}"/>`).join('')}`);
  }
  // oak (default)
  return g(`${shadow}${trunk(28, 8)}<circle cx="-12" cy="-40" r="15" fill="${dark}"/><circle cx="12" cy="-42" r="16" fill="${c}"/><circle cx="0" cy="-56" r="18" fill="${c}"/><circle cx="-4" cy="-60" r="9" fill="${light}" opacity=".8"/>`);
}

/* animals face right; origin at their feet */
function animalSvg(it) {
  const c = it.color, d = shade(c, -22), l = shade(c, 18), id = 'c' + it.id; const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#2a2230"/>`;
  const legs = (xs, top, h, w, col) => xs.map(x => `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${h}" rx="${w / 2}" fill="${col}"/>`).join('');
  const shadow = (rx = 18) => `<ellipse cx="0" cy="1" rx="${rx}" ry="3" fill="#2f5a2f" opacity=".18"/>`;
  switch (it.type) {
    case 'rabbit': return `${shadow(11)}<ellipse cx="-1" cy="-8" rx="10" ry="8" fill="${c}"/><circle cx="-10" cy="-9" r="3.4" fill="#fff"/><ellipse cx="6" cy="-2" rx="5" ry="2.4" fill="${d}"/>
      <ellipse cx="4" cy="-26" rx="2.4" ry="8" fill="${c}" transform="rotate(-12 4 -26)"/><ellipse cx="9" cy="-25" rx="2.4" ry="8" fill="${l}" transform="rotate(10 9 -25)"/><ellipse cx="9" cy="-25" rx="1" ry="5.5" fill="#f2b6c3" transform="rotate(10 9 -25)"/>
      <circle cx="7" cy="-16" r="6" fill="${c}"/>${eye(9, -17)}<circle cx="12.6" cy="-15" r="1" fill="#e48a9c"/>`;
    case 'deer': {
      const spots = it.flag === 'spots' ? [[-8, -27], [-3, -30], [2, -27], [-11, -31], [6, -30]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1.6" fill="#fff" opacity=".85"/>`).join('') : '';
      return `${shadow()}${legs([-11, -6, 7, 11], -24, 24, 3, d)}<ellipse cx="0" cy="-27" rx="15" ry="7.5" fill="${c}"/><path d="M8 -30 L14 -44 L19 -42 L15 -27z" fill="${c}"/>
        <ellipse cx="19" cy="-45" rx="6.5" ry="4.5" fill="${c}"/><ellipse cx="24" cy="-43.5" rx="2.8" ry="2.2" fill="${l}"/><circle cx="26.4" cy="-43.8" r="1" fill="#2a2230"/>${eye(19, -46)}
        <ellipse cx="13" cy="-50" rx="3.4" ry="1.8" fill="${d}" transform="rotate(-30 13 -50)"/><path d="M17 -49 l-2 -9 m1 4 l-4 -3 M21 -49 l2 -9 m-1 4 l4 -3" stroke="#7a5a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="-15" cy="-30" rx="3" ry="2" fill="#fff"/><ellipse cx="0" cy="-23" rx="10" ry="2.6" fill="${l}" opacity=".7"/>${spots}`;
    }
    case 'fox': return `${shadow(16)}<path d="M-12 -12 C-26 -16 -32 -4 -24 -2 C-20 -1 -16 -6 -12 -8z" fill="${c}"/><path d="M-26 -9 C-30 -4 -26 -1 -22 -3z" fill="#fff"/>
      ${legs([-8, -4, 6, 10], -10, 10, 3, '#3a2a2a')}<ellipse cx="0" cy="-12" rx="13" ry="6" fill="${c}"/><ellipse cx="4" cy="-9" rx="7" ry="3" fill="#fff" opacity=".85"/>
      <path d="M9 -16 L22 -14 L26 -10 L12 -8z" fill="${c}"/><path d="M22 -12.5 L26 -10 L20 -9z" fill="#fff"/><circle cx="26" cy="-10" r="1.2" fill="#2a2230"/><path d="M11 -16 L12 -24 L16 -17z M15 -16 L17 -23 L20 -15z" fill="${d}"/>${eye(17, -14)}`;
    case 'cow': {
      const spots = it.flag === 'bw' ? '<path d="M-12 -30 q6 -4 9 2 q-2 7 -9 4z M2 -24 q7 -3 8 4 q-5 4 -9 0z M-16 -20 q4 0 4 4 q-4 2 -5 -1z" fill="#2f2a2e"/>' : it.flag === 'shaggy' ? Array.from({ length: 9 }, (_, i) => `<path d="M${-18 + i * 4} -20 l1 5 l2 -5" stroke="${d}" stroke-width="1.4" fill="none"/>`).join('') : `<ellipse cx="-6" cy="-28" rx="5" ry="3" fill="${l}" opacity=".6"/>`;
      return `${shadow(22)}${legs([-14, -9, 9, 14], -16, 16, 4.4, it.flag === 'bw' ? '#efe9e2' : d)}<rect x="-20" y="-34" width="38" height="20" rx="9" fill="${c}"/>${spots}
        <ellipse cx="2" cy="-14" rx="4" ry="2.6" fill="#f2b6c3"/><path d="M-20 -28 q-6 4 -4 12" stroke="${d}" stroke-width="1.6" fill="none"/>
        <rect x="14" y="-40" width="14" height="14" rx="6" fill="${it.flag === 'bw' ? '#2f2a2e' : c}"/><ellipse cx="27" cy="-29" rx="5" ry="4" fill="#f2c2ca"/><path d="M15 -40 q-3 -5 -6 -4 M27 -40 q3 -5 6 -4" stroke="#efe2c8" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="21" cy="-35" r="1.4" fill="${it.flag === 'bw' ? '#fff' : '#2a2230'}"/>${it.flag === 'shaggy' ? `<path d="M14 -38 q6 -6 14 0" stroke="${d}" stroke-width="3" fill="none"/>` : ''}`;
    }
    case 'zebra': {
      const stripe = it.color === '#f3dca8' ? '#6b4a2a' : '#2a2a2e';
      const st = Array.from({ length: 7 }, (_, i) => `<path d="M${-14 + i * 4.5} -36 q2 7 0 14" stroke="${stripe}" stroke-width="2.2" fill="none"/>`).join('');
      return `${shadow(19)}<defs><clipPath id="${id}"><ellipse cx="0" cy="-28" rx="17" ry="9"/></clipPath></defs>${legs([-12, -7, 8, 12], -22, 22, 3.4, c)}
        ${[-12, -7, 8, 12].map(x => `<path d="M${x - 1.7} -12 h3.4 M${x - 1.7} -7 h3.4" stroke="${stripe}" stroke-width="1.6"/>`).join('')}
        <ellipse cx="0" cy="-28" rx="17" ry="9" fill="${c}"/><g clip-path="url(#${id})">${st}</g><path d="M10 -32 L18 -48 L24 -45 L17 -28z" fill="${c}"/><path d="M12 -38 l5 -10 m-3 13 l6 -11" stroke="${stripe}" stroke-width="2"/>
        <path d="M16 -50 q5 -4 10 2" stroke="${stripe}" stroke-width="3" fill="none"/><ellipse cx="26" cy="-44" rx="8" ry="4.5" fill="${c}" transform="rotate(25 26 -44)"/><ellipse cx="31" cy="-41" rx="3" ry="2.6" fill="${stripe}"/>${eye(24, -46)}
        <path d="M-17 -30 q-5 4 -3 12" stroke="${stripe}" stroke-width="1.6" fill="none"/>`;
    }
    case 'giraffe': {
      const sp = d; const spots = [[-9, -38], [-2, -41], [5, -37], [-6, -33], [10, -46], [14, -56], [17, -66]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.6" fill="${sp}"/>`).join('');
      return `${shadow(16)}${legs([-10, -6, 6, 10], -34, 34, 3.2, c)}<ellipse cx="0" cy="-38" rx="15" ry="8" fill="${c}"/><path d="M8 -42 L18 -76 L24 -74 L15 -38z" fill="${c}"/>${spots}
        <path d="M18 -76 l-1 -6 m6 5 l1 -6" stroke="${d}" stroke-width="2" stroke-linecap="round"/><ellipse cx="25" cy="-76" rx="8" ry="4.6" fill="${c}"/><ellipse cx="31" cy="-75" rx="3" ry="2.6" fill="${l}"/>${eye(24, -78)}
        <path d="M14 -60 l-3 0 M12 -50 l-3 0" stroke="${d}" stroke-width="2"/><path d="M-15 -40 q-3 6 -1 10" stroke="${d}" stroke-width="1.4" fill="none"/>`;
    }
    case 'elephant': return `${shadow(26)}${legs([-17, -9, 9, 16], -16, 16, 8, d)}<ellipse cx="0" cy="-27" rx="24" ry="16" fill="${c}"/><circle cx="21" cy="-34" r="12" fill="${c}"/>
      <ellipse cx="15" cy="-33" rx="8" ry="11" fill="${d}"/><path d="M30 -30 q6 8 4 22 q-1 3 -4 1 q1 -12 -5 -18z" fill="${c}"/><path d="M27 -26 q4 2 7 0" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round"/>${eye(25, -38)}
      <path d="M-24 -28 q-5 4 -4 10" stroke="${d}" stroke-width="1.6" fill="none"/>`;
    case 'tiger': case 'lion': {
      const isT = it.type === 'tiger'; const mane = it.flag === 'dark' ? '#6a3a22' : shade(c, -28);
      const st = isT ? `<defs><clipPath id="${id}"><ellipse cx="0" cy="-17" rx="17" ry="8"/></clipPath></defs><g clip-path="url(#${id})">${Array.from({ length: 6 }, (_, i) => `<path d="M${-13 + i * 5} -26 q2 5 0 9" stroke="#2a2226" stroke-width="2" fill="none"/>`).join('')}</g>` : '';
      return `${shadow(19)}<path d="M-16 -18 q-10 -2 -10 -14" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>${isT ? '' : `<circle cx="-26" cy="-33" r="2.6" fill="${mane}"/>`}
        ${legs([-11, -6, 7, 12], -13, 13, 4, c)}<ellipse cx="0" cy="-17" rx="17" ry="8" fill="${c}"/>${st}
        ${isT ? '' : `<circle cx="17" cy="-25" r="11" fill="${mane}"/>`}<circle cx="18" cy="-25" r="7.5" fill="${c}"/><circle cx="13" cy="-31" r="2.6" fill="${c}"/><circle cx="21" cy="-31.5" r="2.6" fill="${c}"/>
        <ellipse cx="22" cy="-22" rx="3.4" ry="2.4" fill="${shade(c, 30)}"/><circle cx="23.6" cy="-23" r="1" fill="#3a2a2a"/>${eye(17, -26)}${eye(21, -26)}
        ${isT ? '<path d="M14 -30 l2 3 M19 -32 l0 3" stroke="#2a2226" stroke-width="1.4"/>' : ''}`;
    }
  }
  return '';
}
function birdSvg(it) {
  const c = it.color, d = shade(c, -22);
  const wing = `<path class="flap" d="M-2 -2 q-6 -14 -16 -12 q8 6 10 14z" fill="${d}"/>`;
  if (it.type === 'owl') return `<ellipse cx="0" cy="0" rx="8" ry="10" fill="${c}"/><circle cx="-3" cy="-4" r="3.2" fill="#fff"/><circle cx="3" cy="-4" r="3.2" fill="#fff"/><circle cx="-3" cy="-4" r="1.4" fill="#2a2230"/><circle cx="3" cy="-4" r="1.4" fill="#2a2230"/><path d="M-1 -1 l1 2 l1 -2z" fill="#e9a23a"/><path d="M-7 -10 l2 4 M7 -10 l-2 4" stroke="${d}" stroke-width="2"/>${wing}`;
  const tail = it.type === 'swallow' ? `<path d="M-8 0 L-20 -4 L-14 1 L-20 6z" fill="${d}"/>` : it.type === 'parrot' ? `<path d="M-7 1 L-24 8 L-22 4 L-8 -2z" fill="${d}"/><path d="M-7 2 L-22 11 L-8 4z" fill="#5b8fd9" opacity=".7"/>` : `<path d="M-7 -1 L-14 -4 L-13 3z" fill="${d}"/>`;
  return `${tail}<ellipse cx="0" cy="0" rx="9" ry="6" fill="${c}"/><circle cx="7" cy="-4" r="4.6" fill="${c}"/><path d="M11 -5 L16 -3.6 L11 -2z" fill="${it.type === 'parrot' ? '#3a3a3a' : '#f0a63a'}"/><circle cx="8" cy="-5" r="1.1" fill="#2a2230"/><ellipse cx="1" cy="2" rx="5" ry="2.6" fill="#fff" opacity=".35"/>${wing}`;
}
function butterflySvg(it) {
  const c = it.color, d = shade(c, -30), l = shade(c, 22);
  let up = 'M0 -1 C5 -13 17 -14 16 -5 C15 1 7 2 0 1z', lo = 'M0 1 C7 1 12 7 9 11 C6 14 2 9 0 2z', marks = '';
  if (it.type === 'swallowtail') { lo = 'M0 1 C7 1 12 6 10 10 L12 17 L8 12 C5 13 2 9 0 2z'; marks = `<path d="M3 -3 L13 -8" stroke="${d}" stroke-width="1.3"/>`; }
  if (it.type === 'blue') { up = 'M0 -1 C3 -10 13 -11 12 -4 C11 0 6 1 0 1z'; lo = 'M0 1 C6 1 9 5 7 8 C5 10 2 7 0 2z'; }
  if (it.type === 'monarch') marks = `<path d="M1 -2 C6 -11 14 -12 15 -6" stroke="${d}" stroke-width="1.2" fill="none"/><circle cx="14" cy="-7" r="1" fill="#fff"/><circle cx="11.5" cy="-10" r=".9" fill="#fff"/>`;
  const wing = `<path d="${up}" fill="${c}" stroke="${d}" stroke-width=".9"/><path d="${lo}" fill="${l}" stroke="${d}" stroke-width=".9"/>${marks}`;
  return `<g class="flutter" style="animation-duration:${.22 + (hash(it.id || 'x') % 10) / 60}s">${wing}<g transform="scale(-1 1)">${wing}</g></g>
    <ellipse cx="0" cy="1" rx="1.4" ry="6" fill="#3a2e36"/><path d="M-.5 -4 q-2 -5 -4 -6 M.5 -4 q2 -5 4 -6" stroke="#3a2e36" stroke-width=".8" fill="none"/>`;
}
function flyerSvg(it) { return it.kind === 'butterfly' ? butterflySvg(it) : birdSvg(it); }
/* homes: origin at the middle of the doorstep */
function houseSvg(it, x, y, s) {
  const c = it.color, d = shade(c, -22), lit = typeof sunNow === 'function' && sunNow().altDeg < 2;
  const win = (wx, wy, w = 10, h = 10) => `<rect x="${wx}" y="${wy}" width="${w}" height="${h}" rx="2" fill="${lit ? '#ffd77a' : '#bfe0f0'}" stroke="#fff" stroke-width="1.4"/>${lit ? `<rect x="${wx - 3}" y="${wy - 3}" width="${w + 6}" height="${h + 6}" rx="4" fill="#ffd77a" opacity=".25"/>` : ''}`;
  const shadow = '<ellipse cx="0" cy="1" rx="40" ry="5" fill="#2f5a2f" opacity=".2"/>';
  const path = '<path d="M-5 1 q2 10 -2 18" stroke="#e8dcc0" stroke-width="7" fill="none" opacity=".7" stroke-linecap="round"/>';
  let inner;
  if (it.type === 'hut') inner = `${shadow}<ellipse cx="0" cy="-16" rx="26" ry="17" fill="#e6d2b0"/><rect x="-26" y="-18" width="52" height="18" fill="#e6d2b0"/><path d="M-34 -18 Q0 -70 34 -18 Q0 -10 -34 -18z" fill="${c}"/>
      ${[-24, -12, 0, 12, 24].map(a => `<path d="M${a * .9} -20 Q${a * .4} -44 0 -56" stroke="${d}" stroke-width="1.2" fill="none" opacity=".6"/>`).join('')}<path d="M-7 0 v-12 a7 7 0 0 1 14 0 v12z" fill="#7a5238"/>${win(12, -14, 8, 8)}`;
  else if (it.type === 'cabin') inner = `${shadow}<rect x="-32" y="-30" width="64" height="30" fill="${c}"/>${[-25, -19, -13, -7, -1].map(a => `<path d="M-32 ${a} H32" stroke="${d}" stroke-width="1.4"/>`).join('')}
      <path d="M-38 -28 L0 -56 L38 -28z" fill="#6a4a3a"/><path d="M-38 -28 L0 -56 L0 -52 L-33 -28z" fill="#fff" opacity=".85"/><rect x="18" y="-58" width="7" height="16" fill="#8a6a5a"/>
      <rect x="-7" y="-20" width="14" height="20" rx="1.5" fill="#5a3a2a"/>${win(-26, -22, 12, 10)}${win(14, -22, 12, 10)}`;
  else inner = `${shadow}<rect x="-30" y="-34" width="60" height="34" rx="2" fill="#f7efe4"/><path d="M-36 -32 L0 -62 L36 -32z" fill="${c}"/><path d="M-36 -32 L0 -62 L0 -56 L-29 -32z" fill="${d}" opacity=".4"/>
      <rect x="16" y="-60" width="8" height="16" fill="#b5786a"/><rect x="-7" y="-20" width="14" height="20" rx="7" fill="${d}"/><circle cx="4" cy="-9" r="1.1" fill="#f6d77a"/>${win(-24, -26)}${win(14, -26)}
      <circle cx="-34" cy="-4" r="5" fill="#7cb874"/><circle cx="34" cy="-4" r="5" fill="#7cb874"/><circle cx="-33" cy="-6" r="1.4" fill="#ef8fb0"/><circle cx="35" cy="-5" r="1.4" fill="#f3c64b"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${path}${inner}${lit ? '<path class="smoke" d="M20 -64 q-4 -6 0 -12 q4 -6 0 -12" stroke="#fff" stroke-width="2" fill="none" opacity=".4"/>' : '<path class="smoke" d="M20 -64 q-4 -6 0 -12 q4 -6 0 -12" stroke="#fff" stroke-width="2.4" fill="none" opacity=".55"/>'}</g>`;
}
function forestItemSvg(it) {
  const tip = esc(itemLabel(it));
  if (isFlyer(it)) return `<g class="fitem flybird${it.kind === 'butterfly' ? ' bfly' : ''}" data-tip="${tip}" data-act="forestItem" data-id="${it.id}" data-h="${hash(it.id)}" data-x="${it.x}" data-y="${it.y}" transform="translate(${it.x} ${it.y}) scale(${it.flip ? -1 : 1} 1)"><g class="bob" style="animation-delay:${(hash(it.id) % 50) / -10}s;animation-duration:${4 + hash(it.id) % 3}s">${flyerSvg(it)}</g></g>`;
  if (it.kind === 'house') return `<g class="fitem" data-tip="${tip}" data-act="forestItem" data-id="${it.id}">${houseSvg(it, it.x, it.y, 0.9 + clamp((it.y - 205) / 90, 0, 1) * 0.5)}</g>`;
  const s = 0.55 + clamp((it.y - 205) / 90, 0, 1) * 0.6;
  if (it.kind === 'tree' || it.kind === 'special') return `<g class="fitem" data-tip="${tip}" data-act="forestItem" data-id="${it.id}">${treeSvg(it, it.x, it.y, s)}</g>`;
  return `<g class="fitem" data-tip="${tip}" data-act="forestItem" data-id="${it.id}" transform="translate(${it.x} ${it.y}) scale(${s * (it.flip ? -1 : 1)} ${s})"><g class="graze" style="animation-delay:${(hash(it.id) % 40) / -10}s">${animalSvg(it)}</g></g>`;
}
function itemTypeName(it) { if (it.kind === 'butterfly') return `${it.colorLabel || ''} ${BUTTERFLIES.types[it.type] || 'butterfly'}${it.type === 'blue' ? ' butterfly' : ''}`.trim(); if (it.kind === 'house') return `${HOMES[it.type]?.name || 'House'}${it.colorLabel ? ' (' + it.colorLabel.toLowerCase() + ')' : ''}`; return it.kind === 'tree' ? `${it.colorLabel || ''} ${TREES[it.type]?.name || 'tree'}`.trim() : it.kind === 'special' ? SPECIALS[it.type]?.name : it.kind === 'bird' ? `${it.colorLabel || ''} ${BIRDS.types[it.type] || 'bird'}`.trim() : `${it.colorLabel && !/^(Classic|Golden|Grey|Brown)$/.test(it.colorLabel) ? it.colorLabel + ' ' : ''}${ANIMALS[it.type]?.name}`; }
function itemLabel(it) { const d = parseDk(it.date); const when = `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; return it.kind === 'tree' ? `${itemTypeName(it)} · planted ${when}` : `${itemTypeName(it)} · ${it.n}-day streak · ${when}`; }
function forestLayer() {
  const items = state.forest.items.slice().sort((a, b) => isFlyer(a) - isFlyer(b) || a.y - b.y);
  return items.map(forestItemSvg).join('');
}

/* ---------- claiming and placing ---------- */
let placing = null; // { item, queue }
function autoSpot(kind) {
  const r = Math.random; const ground = state.forest.items.filter(i => !isFlyer(i));
  let best = null, bestD = -1;
  for (let t = 0; t < 40; t++) {
    const p = kind === 'bird' ? { x: 680 + r() * 400, y: 36 + r() * 110 } : kind === 'butterfly' ? { x: 160 + r() * 880, y: 130 + r() * 60 } : kind === 'house' ? { x: 160 + r() * 880, y: 222 + r() * 40 } : { x: 110 + r() * 980, y: 212 + r() * 76 };
    const others = kind === 'bird' || kind === 'butterfly' ? state.forest.items.filter(i => i.kind === kind) : ground;
    const dmin = others.reduce((m, o) => Math.min(m, Math.hypot(o.x - p.x, (o.y - p.y) * 2)), 1e9);
    if (dmin > bestD) { bestD = dmin; best = p; }
  }
  return best;
}
function openRewards() {
  const q = pendingRewards();
  if (!q.length) { toast('Nothing to plant yet', `Finish ${Math.round(forestGoal() * 100)}% of today's habits to plant a tree.`, '🌱'); return; }
  chooseReward(q[0], q.length);
}
function chooseReward(p, total) {
  const isTree = p.kind === 'tree', isBird = isFlyer(p), FL = FLYERS[p.kind];
  const cat = isTree ? TREES : p.kind === 'house' ? HOMES : p.kind === 'special' ? { [p.type]: SPECIALS[p.type] } : isBird ? null : { [p.type]: ANIMALS[p.type] };
  const d = parseDk(p.day); const dayTxt = p.day === todayKey() ? 'today' : `${DOW_LONG[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
  const title = isTree ? 'Plant a tree' : p.kind === 'house' ? '🏡 Big reward: a home for your forest' : isBird ? `A ${p.kind} joins your forest` : `${p.kind === 'special' ? 'A special plant' : 'A new friend'}: ${cat[p.type].name}`;
  const sub = isTree ? `You finished ${Math.round(dayScore(p.day) * 100)}% of your habits ${dayTxt}.` : `For your ${p.n}-day streak (${dayTxt}).`;
  let sel = isBird ? { type: Object.keys(FL.types)[0], ci: hash(p.day + p.idx) % FL.colors.length } : { type: Object.keys(cat)[0], ci: 0 };
  const preview = () => {
    const opt = isBird ? FL.colors[sel.ci] : cat[sel.type].colors[sel.ci];
    const it = { id: 'pv', kind: isTree ? 'tree' : p.kind, type: sel.type, color: opt.c, flag: opt.f, x: 60, y: 92 };
    const inner = isBird ? `<g transform="translate(60 54) scale(${p.kind === 'butterfly' ? 2.8 : 2.4})">${flyerSvg(it)}</g>` : p.kind === 'house' ? houseSvg(it, 60, 100, 1.2) : (isTree || p.kind === 'special') ? treeSvg(it, 60, 104, 1) : `<g transform="translate(60 100) scale(${['giraffe', 'elephant'].includes(sel.type) ? 1.1 : 1.6})">${animalSvg(it)}</g>`;
    return `<svg viewBox="0 0 120 110" style="width:150px;height:140px"><ellipse cx="60" cy="104" rx="50" ry="8" fill="#cfe3bf"/>${inner}</svg>`;
  };
  modal(`<div class="small faint">${total > 1 ? `Reward 1 of ${total}` : ''}</div><h2>${title}</h2><p class="muted small" style="margin-top:-8px">${sub}</p>
    <div class="row" style="gap:18px;align-items:flex-start"><div id="rwPrev" style="background:linear-gradient(#eaf4fb,#f4f9ee);border-radius:18px">${preview()}</div>
    <div class="stack" style="flex:1">${isBird ? `<div class="field">Kind<div class="row wrap" id="rwTypes">${Object.entries(FL.types).map(([k, n]) => `<button class="chip ${k === sel.type ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div></div>`
      : Object.keys(cat).length > 1 ? `<div class="field">Kind<div class="row wrap" id="rwTypes">${Object.entries(cat).map(([k, v]) => `<button class="chip ${k === sel.type ? 'on' : ''}" data-t="${k}">${v.name}</button>`).join('')}</div></div>` : ''}
      <div class="field">Colour<div class="row wrap" id="rwCols"></div></div></div></div>
    <div class="foot"><button class="btn" data-act="close">Later</button><button class="btn" id="rwAuto">Place it for me</button><button class="btn primary" id="rwPlace">Choose a spot</button></div>`, m => {
    const cols = () => { const list = isBird ? FL.colors : cat[sel.type].colors; $('#rwCols', m).innerHTML = list.map((o, i) => `<button class="chip ${i === sel.ci ? 'on' : ''}" data-ci="${i}"><i class="dot" style="background:${o.c};box-shadow:0 0 0 1px rgba(0,0,0,.1)"></i>${o.label}</button>`).join('');
      $$('#rwCols button', m).forEach(b => b.onclick = () => { sel.ci = Number(b.dataset.ci); cols(); $('#rwPrev', m).innerHTML = preview(); }); };
    cols();
    $$('#rwTypes button', m).forEach(b => b.onclick = () => { sel.type = b.dataset.t; sel.ci = Math.min(sel.ci, (isBird ? FL.colors : cat[sel.type].colors).length - 1); $$('#rwTypes button', m).forEach(x => x.classList.toggle('on', x === b)); cols(); $('#rwPrev', m).innerHTML = preview(); });
    const build = () => { const opt = isBird ? FL.colors[sel.ci] : cat[sel.type].colors[sel.ci]; return { id: uid(), kind: isTree ? 'tree' : p.kind, type: sel.type, color: opt.c, colorLabel: opt.label, flag: opt.f, date: p.day, n: p.n || 0, flip: Math.random() < .4 }; };
    $('#rwAuto', m).onclick = () => { const it = build(); Object.assign(it, autoSpot(it.kind)); finishPlace(it, p); };
    $('#rwPlace', m).onclick = () => { closeModal(); startPlacing(build(), p); };
  });
}
function startPlacing(item, p) {
  placing = { item, p }; if (route !== 'today') go('today'); else render();
  $('#main').scrollTop = 0; toast(isFlyer(item) ? 'Click in the sky' : 'Click on the meadow', `to place your ${itemTypeName(item).toLowerCase()}`, '👆');
}
function finishPlace(item, p) {
  closeModal();
  const existing = state.forest.items.find(i => i.id === item.id);
  if (!existing) state.forest.items.push(item); else Object.assign(existing, item);
  if (p) { markClaimed(p); }
  placing = null; save(); checkTrophies(); render();
  if (p) { const sparkle = item.kind === 'tree' ? '🌳' : EMOJI[item.kind] || EMOJI[item.type] || '🐦'; toast(`${itemTypeName(item)} added`, 'Hover it in the forest to see the date.', sparkle); }
  const next = pendingRewards(); if (p && next.length) setTimeout(() => chooseReward(next[0], next.length), 500);
}
function heroClick(e) {
  if (!placing || e.target.closest('.chips, .place-banner, .hello')) return false;
  const svg = $('.hero svg.scene'); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
  const it = placing.item;
  it.x = clamp(loc.x, 60, 1140); it.y = it.kind === 'bird' ? clamp(loc.y, 30, 175) : it.kind === 'butterfly' ? clamp(loc.y, 90, 205) : clamp(loc.y, it.kind === 'house' ? 215 : 208, 294);
  finishPlace(it, placing.p); return true;
}
ACT.forestItem = el => {
  if (placing) return;
  const it = state.forest.items.find(i => i.id === el.dataset.id); if (!it) return;
  modal(`<h2>${esc(itemTypeName(it))}</h2><p class="muted">${it.kind === 'tree' ? 'Planted' : `Joined for your ${it.n}-day streak on`} ${longDate(parseDk(it.date))} ${parseDk(it.date).getFullYear()}.</p>
    <div class="foot"><button class="btn danger" id="rm" style="margin-right:auto">Remove</button><button class="btn" data-act="close">Close</button><button class="btn primary" id="mv">Move it</button></div>`, m => {
    $('#mv', m).onclick = () => { closeModal(); startPlacing(it, null); };
    $('#rm', m).onclick = () => confirmBox(`Remove this ${itemTypeName(it).toLowerCase()} from your forest?`, () => { state.forest.items = state.forest.items.filter(x => x !== it); save(); render(); });
  });
};
ACT.rewards = () => openRewards();
ACT.cancelPlace = () => { placing = null; render(); };

/* ---------- Forest card on Today ---------- */
function forestCard() {
  const t = todayKey(); const pct = dayScore(t); const goal = forestGoal(); const st = forestStreak(); const q = pendingRewards();
  const nextN = qualifies(t) ? st + 1 : st + 1; const nextTxt = describeRewards(nextN);
  const counts = {}; state.forest.items.forEach(i => { const k = ['tree', 'bird', 'butterfly', 'house'].includes(i.kind) ? i.kind : i.type; counts[k] = (counts[k] || 0) + 1; });
  return `<section class="card forest span-4" id="forestCard">
    <div class="card-head" style="margin-bottom:8px"><div><h2>Forest</h2><div class="card-sub">${state.forest.items.filter(i => i.kind === 'tree').length} trees · ${state.forest.items.filter(i => !['tree', 'special', 'house'].includes(i.kind)).length} animals${state.forest.items.some(i => i.kind === 'house') ? ` · ${state.forest.items.filter(i => i.kind === 'house').length} home` : ''}</div></div><div class="right"><button class="icon-btn" data-act="forestLog" title="Forest log">${icon('note')}</button></div></div>
    <div class="small muted" style="margin-bottom:6px">Today ${Math.round(pct * 100)}% done · ${qualifies(t) ? 'tree earned 🌱' : `plant a tree at ${Math.round(goal * 100)}%`}</div>
    <div class="bar" style="height:10px;position:relative;overflow:visible"><i style="width:${pct * 100}%;background:${qualifies(t) ? '#6fae6a' : '#e3a8ba'}"></i><b style="position:absolute;left:${goal * 100}%;top:-4px;width:2px;height:18px;background:#3a2a30;border-radius:2px"></b></div>
    <div class="small" style="margin:12px 0 4px">🔥 <b style="font-weight:500">${st}-day streak</b>${nextTxt ? ` · day ${nextN} brings ${nextTxt}` : ''}</div>
    <div class="row wrap" style="gap:6px;margin:8px 0 12px">${Object.entries(counts).map(([k, n]) => `<span class="chip" title="${k}">${EMOJI[k] || '🌿'} ${n}</span>`).join('') || '<span class="small faint">Your forest is waiting for its first tree.</span>'}</div>
    ${q.length ? `<button class="btn primary" data-act="rewards" style="width:100%;justify-content:center">🌱 ${q.length === 1 ? (q[0].kind === 'tree' ? 'Plant your tree' : 'Claim your reward') : `Claim ${q.length} rewards`}</button>` : `<div class="small faint">Rewards: 2 days a butterfly, 3 a bird, 4 a butterfly and a bird, 5 a rabbit, 6 a deer, then more butterflies, birds, a fox, cow and more. Day 10 brings a little house.</div>`}
    ${(() => { const recent = state.forest.items.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4); return recent.length ? `<div class="forest-recent"><div class="small faint" style="margin-bottom:4px">Latest in your forest</div>${recent.map(i => { const d = parseDk(i.date); return `<div class="fr-row"><span>${i.kind === 'tree' ? '🌳' : EMOJI[i.kind] || EMOJI[i.type] || '🌿'}</span><span>${esc(itemTypeName(i))}</span><span class="small faint">${d.getDate()} ${MON[d.getMonth()]}</span></div>`; }).join('')}</div>` : ''; })()}
  </section>`;
}
ACT.forestLog = () => {
  const items = state.forest.items.slice().sort((a, b) => b.date.localeCompare(a.date));
  modal(`<h2>Forest log</h2><div style="max-height:55vh;overflow:auto">${items.map(i => `<div class="exp"><span>${i.kind === 'tree' ? '🌳' : EMOJI[i.kind] || EMOJI[i.type] || '🌿'}</span><div>${esc(itemTypeName(i))}<div class="small faint">${i.kind === 'tree' ? 'Planted' : `${i.n}-day streak`} · ${i.date}</div></div></div>`).join('') || '<div class="empty">Nothing planted yet.</div>'}</div><div class="foot"><button class="btn" data-act="close">Close</button></div>`);
};

/* ---------- hover tooltip ---------- */
document.addEventListener('mouseover', e => {
  const el = e.target.closest && e.target.closest('[data-tip]'); const tip = $('#tip');
  if (!el) { tip.classList.add('hidden'); return; }
  tip.textContent = el.dataset.tip; tip.classList.remove('hidden');
});
document.addEventListener('mousemove', e => { const tip = $('#tip'); if (tip && !tip.classList.contains('hidden')) { tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; } });

/* sample forest: fill in rewards for past days, leave today's to claim */
function sampleForest() {
  const items = []; const claims = {}; const r = rng(99);
  for (let i = 75; i >= 1; i--) {
    const k = dk(addDays(new Date(), -i)); if (!qualifies(k)) continue;
    const tk = Object.keys(TREES)[Math.floor(r() * 4)]; const tc = TREES[tk].colors[Math.floor(r() * TREES[tk].colors.length)];
    const add = (it) => { state.forest.items = items; Object.assign(it, autoSpot(it.kind)); items.push(it); };
    add({ id: uid(), kind: 'tree', type: tk, color: tc.c, colorLabel: tc.label, flag: tc.f, date: k, n: 0, flip: r() < .4 });
    const n = streakAt(k); claims[k] = { tree: true, r: {} };
    rewardsFor(n).forEach((rw, j) => {
      claims[k].r[j] = true;
      if (isFlyer(rw)) { const FL = FLYERS[rw.kind]; const c = FL.colors[Math.floor(r() * 5)]; add({ id: uid(), kind: rw.kind, type: Object.keys(FL.types)[Math.floor(r() * 3)], color: c.c, colorLabel: c.label, date: k, n, flip: r() < .5 }); }
      else if (rw.kind === 'house') { const t = Object.keys(HOMES)[Math.floor(r() * 3)], c = HOMES[t].colors[0]; add({ id: uid(), kind: 'house', type: t, color: c.c, colorLabel: c.label, date: k, n }); }
      else { const cat = rw.kind === 'special' ? SPECIALS : ANIMALS; const c = cat[rw.type].colors[0]; add({ id: uid(), kind: rw.kind, type: rw.type, color: c.c, colorLabel: c.label, flag: c.f, date: k, n, flip: r() < .4 }); }
    });
  }
  // keep the sample tidy: at most 24 trees, 8 birds and every animal once
  const trees = items.filter(i => i.kind === 'tree').slice(-22), birds = items.filter(i => i.kind === 'bird').slice(-6), flies = items.filter(i => i.kind === 'butterfly').slice(-6), homes = items.filter(i => i.kind === 'house').slice(-1);
  const seen = new Set(); const animals = items.filter(i => !['tree', 'house'].includes(i.kind) && !isFlyer(i)).reverse().filter(i => !seen.has(i.type) && seen.add(i.type));
  state.forest.items = []; for (const it of [...homes, ...trees, ...animals, ...birds, ...flies]) { Object.assign(it, autoSpot(it.kind)); state.forest.items.push(it); }
  if (!homes.length) { const c = HOMES.cottage.colors[0]; const day = trees.length ? trees[Math.floor(trees.length / 2)].date : todayKey(); state.forest.items.unshift({ id: uid(), kind: 'house', type: 'cottage', color: c.c, colorLabel: c.label, date: day, n: 10, x: 1010, y: 236 }); }
  state.forest.claims = claims; state.forest.tableV = 2;
}
