'use strict';
/* Bloom Planner 1.12: the quiet corner. A big many-coloured tree whose leaves rattle in the wind,
   and a boy with glasses and headphones reading against its trunk; his hair, scarf and sleeves move in the same breeze. */

const NOOK_LEAF = 'M0 0 C-4.5 -4 -4.5 -10 0 -15 C4.5 -10 4.5 -4 0 0Z';
const NOOK_COLS = [['#5f9e4f', 22], ['#7fb35a', 16], ['#a9c95a', 10], ['#e9c94f', 12], ['#f4a53c', 12], ['#e8743b', 10], ['#d4504a', 9], ['#c0466e', 5], ['#e8879e', 4]];
function nookPick(r) { const tot = NOOK_COLS.reduce((a, c) => a + c[1], 0); let u = r() * tot; for (const [c, w] of NOOK_COLS) { if ((u -= w) < 0) return c; } return NOOK_COLS[0][0]; }

function nookTree(N) {
  const r = rng(91);
  const blobs = [[560, 96, 88], [640, 52, 96], [742, 40, 104], [842, 86, 92], [700, 112, 84], [598, 142, 58], [806, 142, 60], [470, 132, 48], [924, 130, 48], [690, 0, 80], [520, 60, 70], [880, 50, 70], [760, 120, 74], [640, 118, 74], [600, 20, 60], [800, 10, 64]];
  const back = blobs.map(([x, y, rr], i) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${N ? ['#21382a', '#3a2a24', '#2a3a26'][i % 3] : ['#4a7a3a', '#5f8a3a', '#6f6a30', '#8a5a2e', '#557f36'][i % 5]}"/>`).join('');
  // leaves: lots of them, each fluttering around its own stem at its own speed
  let leaves = '';
  for (let i = 0; i < 440; i++) {
    const [bx, by, br] = blobs[Math.floor(r() * blobs.length)], a = r() * Math.PI * 2, d = Math.sqrt(r()) * br * 1.02;
    const x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * .9;
    let c = nookPick(r); const depth = clamp((y - 10) / 160, 0, 1); c = shade(c, -Math.round(depth * 14));
    if (N) c = mix(c, '#1b2340', .55);
    const rot = Math.round((r() - .5) * 120 + (x - 700) / 6), s = (1 + r() * .9).toFixed(2), dur = (.38 + r() * .55).toFixed(2), del = (-r() * 2).toFixed(2);
    leaves += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${s})"><path${i % 2 ? "" : ` class="nk-lf" style="animation-duration:${dur}s;animation-delay:${del}s"`} d="${NOOK_LEAF}" fill="${c}"/></g>`;
  }
  const bark = N ? '#3a2c26' : '#6b4a36', barkL = N ? '#4a3a30' : '#87634a', barkD = N ? '#2a1e1a' : '#4e3426';
  const trunk = `<path d="M628 262 Q662 254 672 232 Q684 196 680 150 Q676 118 650 86 L664 78 Q690 108 698 132 Q706 100 702 58 L720 58 Q724 104 716 138 Q740 108 782 92 L788 104 Q748 124 734 158 Q728 200 742 236 Q754 254 794 262 Z" fill="${bark}"/>
    <path d="M672 232 Q684 196 680 150 Q676 118 650 86 L657 82 Q684 116 690 150 Q694 196 684 236z" fill="${barkL}" opacity=".7"/>
    ${[[700, 240, 696, 160], [712, 236, 716, 170], [724, 228, 728, 176], [694, 200, 690, 150]].map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} Q${x1 + 4} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${barkD}" stroke-width="1.6" fill="none" opacity=".6"/>`).join('')}
    <path d="M628 262 Q650 258 664 246 M794 262 Q770 258 752 246" stroke="${barkD}" stroke-width="3" fill="none" opacity=".5"/>
    <ellipse cx="712" cy="196" rx="5" ry="7" fill="${barkD}" opacity=".7"/>`;
  const branches = `<path d="M660 82 Q620 60 590 70 M704 60 Q700 30 720 10 M786 98 Q830 84 860 92 M716 138 Q760 150 800 140" stroke="${bark}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const front = blobs.slice(0, 6).map(([x, y, rr], i) => `<circle cx="${x + (i % 2 ? 18 : -14)}" cy="${y + rr * .55}" r="${rr * .45}" fill="${N ? '#1f2f28' : '#3f6a34'}" opacity=".25"/>`).join('');
  return `<g class="nk-sway">${back}${branches}${front}${leaves}</g>${trunk}`;
}

function nookBoy(N) {
  const skin = '#c68a5e', skinD = '#a8704a', hair = '#2a201c', hood = N ? '#35577e' : '#4a86c8', hoodD = N ? '#28456a' : '#3a6ca8';
  const pant = N ? '#2c2b33' : '#44434f', pantD = N ? '#232229' : '#383742', scarf = N ? '#7a3a4a' : '#c8456f';
  const anim = (attr, vals, dur) => `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${vals.join(';')}" calcMode="spline" keySplines="${vals.slice(1).map(() => '.45 0 .55 1').join(';')}"/>`;
  return `<g transform="translate(652 254) scale(1.35)">
    <ellipse cx="-22" cy="2" rx="52" ry="5" fill="#1d3a26" opacity="${N ? .35 : .22}"/>
    <!-- far leg -->
    <path d="M-4 -6 L-42 -44 L-58 -2" stroke="${pantD}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="-62" cy="-2" rx="9" ry="4.5" fill="#d9d4ca"/>
    <!-- body: hoodie leaning back on the trunk -->
    <path d="M-16 -2 C-21 -26 -17 -52 -3 -62 C8 -67 17 -61 19 -52 C23 -34 21 -14 15 -2 Z" fill="${hood}"/>
    <path d="M6 -62 C16 -62 21 -54 20 -44 C14 -50 10 -56 6 -62z" fill="${hoodD}"/>
    <path d="M-15 -4 C-12 -1 10 -1 15 -3" stroke="${hoodD}" stroke-width="3" fill="none"/>
    <!-- near leg -->
    <path d="M0 -4 L-36 -46 L-50 -1" stroke="${pant}" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-62 -1 q0 -7 9 -8 q8 0 9 6 q0 3 -2 3 h-15z" fill="#f3f0ea"/><path d="M-62 0 h17" stroke="#c9bfae" stroke-width="2"/>
    <!-- the open book on his knees; one page lifts in the breeze -->
    <g transform="translate(-34 -61) rotate(-52) scale(1.35)">
      <rect x="-15" y="-2" width="30" height="5" rx="1.5" fill="#8a3a3a"/>
      <path d="M0 0 Q-8 -5 -15 -2 L-15 1 Q-8 -2 0 2z" fill="#fbf6ec"/>
      <path d="M0 0 Q8 -5 15 -2 L15 1 Q8 -2 0 2z" fill="#f3ecdc"/>
      <path fill="#fffaf0" opacity=".95">${anim('d', ['M0 0 Q7 -5 14 -2 L14 -1 Q7 -3 0 1z', 'M0 0 Q6 -9 12 -9 L12 -8 Q6 -7 0 1z', 'M0 0 Q7 -5 14 -2 L14 -1 Q7 -3 0 1z'], 3.2)}</path>
    </g>
    <!-- near arm holding the book, the sleeve cuff flaps a little -->
    <path d="M4 -54 L-10 -36 L-29 -56" stroke="${hood}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path fill="${hoodD}">${anim('d', ['M-24 -52 l-3 -3 l-3 5 l4 2z', 'M-24 -52 l-2 -5 l-4 6 l4 2z', 'M-24 -52 l-3 -3 l-3 5 l4 2z'], 1.1)}</path>
    <circle cx="-31" cy="-57" r="4.5" fill="${skin}"/>
    <!-- scarf: wrapped at the neck, its tail streams back in the wind -->
    <path d="M-10 -60 C-6 -56 6 -56 10 -60 L9 -66 C4 -62 -5 -62 -9 -66z" fill="${scarf}"/>
    <path fill="${scarf}">${anim('d', ['M8 -62 C18 -62 28 -58 40 -62 C44 -63 46 -60 44 -58 C32 -52 20 -55 6 -56z', 'M8 -62 C18 -66 30 -66 42 -72 C46 -73 48 -70 45 -67 C33 -60 20 -58 6 -56z', 'M8 -62 C18 -60 28 -54 40 -56 C44 -56 45 -53 43 -51 C31 -48 20 -52 6 -56z', 'M8 -62 C18 -62 28 -58 40 -62 C44 -63 46 -60 44 -58 C32 -52 20 -55 6 -56z'], 1.6)}</path>
    <!-- head, tilted down toward the book, nodding a little to the music -->
    <g class="nk-head">
      <rect x="-5" y="-68" width="7" height="8" fill="${skinD}"/>
      <circle cx="-6" cy="-77" r="13" fill="${skin}"/>
      <path d="M-18.5 -78 l-3.4 4.6 l3.2 .9z" fill="${skinD}"/><path d="M-19.5 -81.5 q3.5 -2 7.5 -.8" stroke="${hair}" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="-15" cy="-74.6" r="1.3" fill="#2a1a14"/>
      <path d="M-17 -70 q2 1 4 0" stroke="#6a3a2a" stroke-width="1" fill="none"/>
      <!-- hair, with strands that blow back -->
      <path d="M-19 -79 C-20 -95 4 -97 8 -83 C9 -75 6 -69 2 -67 C4 -75 -2 -85 -12 -83 C-15 -82 -17 -80 -19 -79Z" fill="${hair}"/>
      <path fill="${hair}">${anim('d', ['M-18 -84 C-14 -94 2 -96 10 -88 C13 -87 16 -87 18 -88 C16 -84 13 -82 8 -82z', 'M-18 -84 C-14 -95 2 -97 10 -89 C13 -89 17 -90 20 -92 C18 -87 14 -83 8 -82z', 'M-18 -84 C-14 -94 2 -96 10 -88 C13 -87 16 -87 18 -88 C16 -84 13 -82 8 -82z'], .9)}</path>
      <path fill="${hair}">${anim('d', ['M2 -90 C7 -91 11 -91 14 -93 C13 -89 10 -87 6 -86z', 'M2 -90 C7 -92 12 -93 16 -96 C14 -91 10 -88 6 -86z', 'M2 -90 C7 -91 11 -91 14 -93 C13 -89 10 -87 6 -86z'], .7)}</path>
      <path d="M-19 -80 q-1 5 2 7" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <!-- glasses -->
      <circle cx="-14" cy="-75" r="4.6" fill="#fff" fill-opacity=".25" stroke="#262326" stroke-width="1.5"/>
      <path d="M-9.4 -76 L-1 -77.5" stroke="#262326" stroke-width="1.3"/>
      <!-- headphones -->
      <path d="M1 -83 C0 -97 -15 -98 -17 -86" stroke="#2f2e3a" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="1" cy="-77" rx="5" ry="7" fill="#2f2e3a"/><ellipse cx="1.6" cy="-77" rx="2.6" ry="4.4" fill="${N ? '#a04a6a' : '#e86b94'}"/>
    </g>
    <g class="nk-notes" fill="${N ? '#c9b8e8' : '#8f86d6'}">
      <text x="8" y="-86" font-size="9" style="animation-delay:0s">♪</text><text x="12" y="-82" font-size="8" style="animation-delay:-1.3s">♫</text><text x="6" y="-84" font-size="7" style="animation-delay:-2.6s">♪</text>
    </g>
  </g>`;
}

function nookScene() {
  const sun = sunNow(), N = sun.altDeg < -4; const [top, mid, low] = skyColors(sun.altDeg);
  const r = rng(13);
  const stars = N ? Array.from({ length: 40 }, () => `<circle class="twinkle" style="animation-delay:${(r() * 3).toFixed(1)}s" cx="${(r() * 1200).toFixed(0)}" cy="${(r() * 150).toFixed(0)}" r="${(r() * 1.2 + .4).toFixed(1)}" fill="#fff"/>`).join('') : '';
  const hills = `<path d="M0 214 Q200 186 420 204 T820 196 T1200 206 V300 H0z" fill="${N ? '#2a3f3a' : mix('#a8cf86', low, .35)}"/>
    <path d="M0 240 Q240 220 520 236 T1200 232 V300 H0z" fill="${N ? '#22382c' : '#8cc27c'}"/>`;
  const ground = `<path d="M0 256 Q300 246 640 252 T1200 254 V300 H0z" fill="${N ? '#1d3326' : '#79b45e'}"/>`;
  // grass in front, bending with the wind
  let grass = '';
  for (let i = 0; i < 70; i++) { const x = r() * 1200, y = 262 + r() * 34, h = 8 + r() * 12; grass += `<path class="nk-grass" style="animation-delay:${(-r() * 2).toFixed(2)}s" d="M${f1(x)} ${f1(y)} q2 ${f1(-h * .6)} ${f1(5 + r() * 3)} ${f1(-h)}" stroke="${N ? '#2f553b' : (r() > .5 ? '#5f9a52' : '#8cc27c')}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; }
  // a few leaves blown off the tree
  const falling = Array.from({ length: 9 }, (_, i) => { const x = 520 + r() * 380, y = 80 + r() * 90; return `<g transform="translate(${f1(x)} ${f1(y)})"><path class="nk-fall" d="${NOOK_LEAF}" fill="${N ? mix(nookPick(r), '#1b2340', .5) : nookPick(r)}" style="animation-duration:${(6 + r() * 5).toFixed(1)}s;animation-delay:${(-r() * 10).toFixed(1)}s"/></g>`; }).join('');
  const wind = [0, 1, 2, 3].map(i => `<path class="nk-wind" style="animation-delay:${-i * 1.7}s" d="M${120 + i * 260} ${60 + i * 34} q60 -14 120 0 t120 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="${N ? .12 : .4}"/>`).join('');
  const lantern = N ? `<g transform="translate(500 254)"><circle r="40" cy="-10" fill="#ffd77a" opacity=".16" class="lampglow"/><rect x="-6" y="-18" width="12" height="16" rx="3" fill="#ffe39a" stroke="#4a3a30" stroke-width="1.5"/><path d="M-4 -18 q4 -7 8 0" stroke="#4a3a30" stroke-width="1.5" fill="none"/><rect x="-7" y="-3" width="14" height="3" fill="#4a3a30"/></g>` : '';
  return `<svg class="nook-svg" viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs><linearGradient id="nkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".7" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
    <rect width="1200" height="300" fill="url(#nkSky)"/>${stars}${wind}${hills}${ground}
    <g transform="translate(220 0)">${nookTree(N)}${lantern}${nookBoy(N)}${falling}</g>${nookCats(N)}${grass}
  </svg>`;
}

function nookCard() {
  const b = state.books.find(x => x.status === 'reading');
  const sub = b ? `Reading <b>${esc(b.title)}</b>${b.pages ? ` · page ${b.page || 0} of ${b.pages}` : ''}` : 'Find a book for a quiet hour';
  return `<section class="card span-12 nook" id="nookCard"><div class="nook-text"><h2>Quiet corner</h2><div class="card-sub">${sub}</div></div>${nookScene()}</section>`;
}

// pause the breeze when the card is off screen, to keep things light
let nookObs = null;
function watchNook() {
  const el = $('#nookCard'); if (!el || !('IntersectionObserver' in window)) return;
  nookObs?.disconnect(); nookObs = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('still', !e.isIntersecting); const s = e.target.querySelector('svg'); if (s && s.pauseAnimations) e.isIntersecting ? s.unpauseAnimations() : s.pauseAnimations(); }));
  nookObs.observe(el);
}

/* 1.15: two cats beside the boy. They wander over to each other and bat a ball of yarn about,
   then a butterfly drifts past and they chase it, then they amble back. One 40-second loop. */
function kittySvg(N, fur, furD, furL, eye) {
  const leg = (x, cls) => `<g transform="translate(${x} -9)"><path class="${cls}" d="M0 0 L0 8.6" stroke="${fur}" stroke-width="3.4" stroke-linecap="round"/></g>`;
  return `<g class="nk-catb"><ellipse cx="0" cy="1" rx="17" ry="2.6" fill="#1d3a26" opacity="${N ? .3 : .18}"/>
    ${leg(7, 'nk-l2')}${leg(-9, 'nk-l1')}
    <path stroke="${fur}" stroke-width="3.8" fill="none" stroke-linecap="round"><animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="M13 -14 C22 -15 25 -26 21 -33;M13 -14 C23 -17 28 -26 27 -33;M13 -14 C22 -15 25 -26 21 -33" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></path>
    <ellipse cx="0" cy="-13" rx="15" ry="7.5" fill="${fur}"/><ellipse cx="-1" cy="-9.5" rx="10" ry="3.6" fill="${furL}" opacity=".85"/>
    ${furD ? `<path d="M-4 -20 q2 4 0 7 M2 -20.5 q2 4 0 7 M8 -19.5 q2 3.6 0 6.5" stroke="${furD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : ''}
    ${leg(10, 'nk-l1')}${leg(-6, 'nk-bat')}
    <g class="nk-cath">
      <path d="M-21 -23 L-20 -31 L-15 -25z M-14 -25 L-11 -31 L-9.5 -23z" fill="${fur}"/><path d="M-19.6 -24.5 L-19.4 -28.5 L-17 -25.3z" fill="#f2a0a8"/>
      <circle cx="-16" cy="-19.5" r="7" fill="${fur}"/>
      ${furD ? `<path d="M-17 -26 q1 2 0 3.5 M-14 -26 q1 2 0 3.5" stroke="${furD}" stroke-width="1.2" fill="none"/>` : ''}
      <ellipse cx="-20.5" cy="-16.5" rx="3.4" ry="2.6" fill="${furL}"/><circle cx="-23.2" cy="-17.6" r="1" fill="#e07a8a"/>
      <ellipse cx="-19" cy="-20.5" rx="1.1" ry="1.5" fill="${eye}"/><circle cx="-19.3" cy="-21" r=".35" fill="#fff"/>
      <path d="M-22 -16.5 l-6 -1 M-22 -15.8 l-5.6 1" stroke="${furD ? '#fff' : '#b9b2aa'}" stroke-width=".5" opacity=".8"/>
    </g></g>`;
}
function tinyFly(c1, c2) {
  const w = `<path d="M0 0 C-3 -6 -9 -6 -8 -1 C-8 2 -3 2 0 0z" fill="${c1}"/><path d="M0 0 C-3 3 -6 6 -3 6 C-1 6 0 3 0 0z" fill="${c2}"/>`;
  return `<g class="nk-flap">${w}</g><g class="nk-flap" style="animation-direction:alternate-reverse"><g transform="scale(-1 1)">${w}</g></g><ellipse rx=".8" ry="3" fill="#3a2e36"/>`;
}
function nookCats(N) {
  const orange = kittySvg(N, N ? '#b8682e' : '#f0913a', N ? '#8a4a1e' : '#cf6a22', N ? '#d8a070' : '#ffd2a0', '#2a3a20');
  const white = kittySvg(N, N ? '#c9c6cf' : '#fbfaf7', '', N ? '#e8e4ea' : '#ffffff', '#3a6a9a');
  const yarn = `<g transform="translate(571 255)"><g class="nk-yarn"><circle r="8" fill="${N ? '#a04a6a' : '#e8607e'}"/><path d="M-5 -3 q5 -4 10 0 M-6 1 q6 -4 12 1 M-4 4 q4 -3 8 0 M-2 -6 q-3 6 0 12" stroke="${N ? '#c87a9a' : '#ffb0c2'}" stroke-width="1" fill="none"/><path d="M5 4 q8 4 14 1" stroke="${N ? '#a04a6a' : '#e8607e'}" stroke-width="1" fill="none"/></g></g>`;
  return `<g pointer-events="none">
    <g transform="translate(740 259)"><g class="nk-catO"><g transform="scale(1.25)">${orange}</g></g></g>
    <g transform="translate(380 260)"><g class="nk-catW"><g transform="scale(1.05)">${white}</g></g></g>
    ${yarn}<g transform="translate(620 212)"><g class="nk-fly1"><g transform="scale(2.4)">${tinyFly(N ? '#c9a24a' : '#f6c34f', N ? '#a8853a' : '#f2a65a')}</g></g></g>
    <g transform="translate(140 150)"><g class="nk-fly2"><g transform="scale(2.2)">${tinyFly(N ? '#8a84b8' : '#a99be8', N ? '#6f6aa0' : '#8f86d6')}</g></g></g></g>`;
}
