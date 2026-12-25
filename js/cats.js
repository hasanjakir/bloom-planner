/* Bloom 1.16: the Quiet corner cats live their own little life.
   Instead of one fixed loop, they pick a new scene each time they're both free: wander about, play with the yarn,
   chase a butterfly, or go and sit beside the boy. Turns are a short curving arc, sitting down and standing up ease in and out,
   and the yarn stays where they last left it. Drawn from a small script so no two minutes look the same. */

// the cat drawing, now in parts so it can sit: torso (with tail), head, front legs, hind legs, haunch
kittySvg = function (N, fur, furD, furL, eye) {
  const leg = (x, cls) => `<g transform="translate(${x} -9)"><path class="${cls}" d="M0 0 L0 8.6" stroke="${fur}" stroke-width="3.4" stroke-linecap="round"/></g>`;
  return `<g class="nk-catb"><ellipse cx="0" cy="1" rx="17" ry="2.6" fill="#1d3a26" opacity="${N ? .3 : .18}"/>
    <g class="nk-hind">${leg(7, 'nk-l2')}</g><g class="nk-fl">${leg(-9, 'nk-l1')}</g>
    <g class="nk-torso">
      <path stroke="${fur}" stroke-width="3.8" fill="none" stroke-linecap="round"><animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="M13 -14 C22 -15 25 -26 21 -33;M13 -14 C23 -17 28 -26 27 -33;M13 -14 C22 -15 25 -26 21 -33" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></path>
      <ellipse cx="0" cy="-13" rx="15" ry="7.5" fill="${fur}"/><ellipse cx="-1" cy="-9.5" rx="10" ry="3.6" fill="${furL}" opacity=".85"/>
      ${furD ? `<path d="M-4 -20 q2 4 0 7 M2 -20.5 q2 4 0 7 M8 -19.5 q2 3.6 0 6.5" stroke="${furD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : ''}
    </g>
    <ellipse class="nk-haunch" cx="8" cy="-6.5" rx="10" ry="6.8" fill="${fur}"/>
    ${furD ? `<path class="nk-haunch" d="M4 -11 q3 3 2 7 M9 -12 q3 3 2 7" stroke="${furD}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` : ''}
    <g class="nk-hind">${leg(10, 'nk-l1')}</g><g class="nk-fl">${leg(-6, 'nk-bat')}</g>
    <g class="nk-headw"><g class="nk-headl"><g class="nk-cath">
      <path d="M-21 -23 L-20 -31 L-15 -25z M-14 -25 L-11 -31 L-9.5 -23z" fill="${fur}"/><path d="M-19.6 -24.5 L-19.4 -28.5 L-17 -25.3z" fill="#f2a0a8"/>
      <circle cx="-16" cy="-19.5" r="7" fill="${fur}"/>
      ${furD ? `<path d="M-17 -26 q1 2 0 3.5 M-14 -26 q1 2 0 3.5" stroke="${furD}" stroke-width="1.2" fill="none"/>` : ''}
      <ellipse cx="-20.5" cy="-16.5" rx="3.4" ry="2.6" fill="${furL}"/><circle cx="-23.2" cy="-17.6" r="1" fill="#e07a8a"/>
      <g class="nk-eye"><ellipse cx="-19" cy="-20.5" rx="1.1" ry="1.5" fill="${eye}"/><circle cx="-19.3" cy="-21" r=".35" fill="#fff"/></g>
      <path class="nk-shut" d="M-20.4 -20.4 q1.4 1 2.8 0" stroke="${furD || '#9a948c'}" stroke-width=".8" fill="none" stroke-linecap="round"/>
      <path d="M-22 -16.5 l-6 -1 M-22 -15.8 l-5.6 1" stroke="${furD ? '#fff' : '#b9b2aa'}" stroke-width=".5" opacity=".8"/>
    </g></g></g></g>`;
};

const NKC = {
  t: 0, last: 0, raf: 0, manual: false, scene: '', hist: [], bar: {},
  cats: {
    O: { x: 735, y: 259, s: 1.25, dir: -1, q: [], a: null, walk: 0, bat: 0, sx: 1, lift: 0, sit: false, look: false, doze: false, gait: .45 },
    W: { x: 430, y: 260, s: 1.05, dir: 1, q: [], a: null, walk: 0, bat: 0, sx: -1, lift: 0, sit: false, look: false, doze: false, gait: .45 },
  },
  yarn: { x: 560, rot: 0, ph: 0, play: 0 },
  fly: { on: false, x: 0, y: 0, op: 0, k: 0 },
};
const NK_MIN = 270, NK_MAX = 738, NK_SIT = { O: 736, W: 700 };
const nkRand = (a, b) => a + Math.random() * (b - a);
const nkEase = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

// ---- scenes: each fills both cats' to-do lists ----
const NK_SCENES = {
  wander() {
    for (const id of ['O', 'W']) {
      const c = NKC.cats[id];
      c.q.push({ k: 'wait', t: nkRand(.3, 2.5) }, { k: 'walk', x: nkRand(NK_MIN + 20, NK_MAX - 40) }, { k: 'wait', t: nkRand(2, 5), look: Math.random() < .4 });
      if (Math.random() < .5) c.q.push({ k: 'walk', x: nkRand(NK_MIN + 20, NK_MAX - 40) }, { k: 'wait', t: nkRand(1.5, 3.5) });
    }
  },
  yarn() {
    const y = NKC.yarn, m = Math.max(NK_MIN + 60, Math.min(NK_MAX - 90, y.x)); y.x = m;
    const O = NKC.cats.O, W = NKC.cats.W;
    // whoever is on the right takes the right side of the yarn
    const [R, L] = O.x >= W.x ? [O, W] : [W, O];
    R.q.push({ k: 'walk', x: m + 34 }, { k: 'face', dir: -1 }, { k: 'sync', tag: 'y' });
    L.q.push({ k: 'walk', x: m - 34 }, { k: 'face', dir: 1 }, { k: 'sync', tag: 'y' });
    const play = nkRand(7, 11);
    for (const c of [R, L]) c.q.push({ k: 'yarn', t: play }, { k: 'wait', t: nkRand(1, 2.5) });
  },
  fly() {
    const O = NKC.cats.O, W = NKC.cats.W;
    // the butterfly comes in from the left, so make room if both are far over by the boy
    if (Math.min(O.x, W.x) > 560) { O.q.push({ k: 'walk', x: nkRand(420, 500) }); W.q.push({ k: 'walk', x: nkRand(340, 410) }); }
    for (const c of [O, W]) c.q.push({ k: 'sync', tag: 'f' });
    O.q.push({ k: 'follow', off: -34 }); W.q.push({ k: 'follow', off: -78 });
    O.q.push({ k: 'wait', t: nkRand(2.5, 4), look: true }); W.q.push({ k: 'wait', t: nkRand(2, 3.5), look: true });
  },
  sit() {
    const O = NKC.cats.O, W = NKC.cats.W, tO = nkRand(12, 20);
    O.q.push({ k: 'walk', x: NK_SIT.O }, { k: 'face', dir: -1 }, { k: 'sit', t: tO, doze: Math.random() < .5 });
    W.q.push({ k: 'wait', t: nkRand(0, 2) }, { k: 'walk', x: NK_SIT.W }, { k: 'face', dir: Math.random() < .3 ? 1 : -1 }, { k: 'sit', t: tO + nkRand(-3, 3), doze: Math.random() < .3 });
    for (const c of [O, W]) c.q.push({ k: 'wait', t: nkRand(.6, 1.6) });
  },
};
function nkNextScene() {
  const w = { wander: 3, yarn: 2.5, fly: 2.5, sit: 2.2 };
  const last = NKC.hist[NKC.hist.length - 1]; if (last) w[last] = 0;
  if (last === 'wander' && NKC.hist[NKC.hist.length - 2] !== 'wander') w.wander = 1.2; // a calm stretch now and then
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0), pick = 'wander';
  for (const [k, v] of Object.entries(w)) { if ((r -= v) <= 0) { pick = k; break; } }
  NKC.scene = pick; NKC.hist.push(pick); if (NKC.hist.length > 6) NKC.hist.shift();
  NK_SCENES[pick]();
}

// ---- one cat, one step ----
function nkCatStep(id, dt) {
  const c = NKC.cats[id];
  if (!c.a) {
    const nx = c.q.shift(); if (!nx) { c.walk += (0 - c.walk) * Math.min(1, dt * 6); return true; }
    // walking the other way starts with a curving turn
    if ((nx.k === 'walk' && Math.abs(nx.x - c.x) > 3 && Math.sign(nx.x - c.x) !== c.dir) || (nx.k === 'face' && nx.dir !== c.dir)) { c.q.unshift(nx.k === 'face' ? { k: 'noop' } : nx); c.a = { k: 'turn', u: 0, from: c.dir, x0: c.x, d: nx.k === 'walk' && Math.abs(nx.x - c.x) > 120 ? .75 : .9 }; }
    else c.a = { ...nx, u: 0 };
  }
  const a = c.a; a.u += dt;
  switch (a.k) {
    case 'noop': c.a = null; break;
    case 'face': c.a = null; break;
    case 'wait': c.walk += (0 - c.walk) * Math.min(1, dt * 6); c.look = !!a.look && a.u > .4 && a.u < a.t - .3; if (a.u >= a.t) { c.a = null; c.look = false; } break;
    case 'turn': {
      const u = Math.min(1, a.u / a.d), e = nkEase(u);
      c.sx = -a.from * Math.cos(Math.PI * e); c.lift = -3.2 * Math.sin(Math.PI * u);
      c.x = a.x0 + a.from * 9 * Math.sin(Math.PI * u) * c.s; c.walk = .55;
      if (u >= 1) { c.dir = -a.from; c.sx = -c.dir; c.lift = 0; c.x = a.x0; c.a = null; }
      break;
    }
    case 'walk': {
      const dx = a.x - c.x, run = !!a.run, v = (run ? 88 : 40) * c.s / 1.15;
      const near = Math.min(1, Math.abs(dx) / 18); // slow into the stop
      c.walk += ((.35 + .65 * near) - c.walk) * Math.min(1, dt * 5); c.gait = run ? .24 : .45;
      const step = Math.sign(dx) * Math.min(Math.abs(dx), v * dt * (.35 + .65 * near));
      c.x += step; if (Math.abs(a.x - c.x) < .6) { c.x = a.x; c.a = null; }
      break;
    }
    case 'sync': { // wait here until the other cat reaches the same point in the scene
      const b = NKC.bar[a.tag] || (NKC.bar[a.tag] = { O: 0, W: 0 }); c.walk += (0 - c.walk) * Math.min(1, dt * 6);
      if (!a.in) { a.in = 1; b[id] = 1; }
      if (b.O && b.W) { b.go = (b.go || 0) + 1; }
      if (b.go) { c.a = null; if (b.go >= 2 || b.left) delete NKC.bar[a.tag]; else b.left = 1; if (a.tag === 'f' && !NKC.fly.on) nkFlyStart(); }
      break; }
    case 'yarn': c.walk += (0 - c.walk) * Math.min(1, dt * 6); c.bat = a.u < a.t - .6 ? 1 : 0; NKC.yarn.play = 1; if (a.u >= a.t) { c.bat = 0; NKC.yarn.play = 0; c.a = null; } break;
    case 'sit': c.walk = 0; c.sit = a.u < a.t; c.doze = !!a.doze && a.u > 3 && a.u < a.t - 1.5; c.look = !a.doze && ((a.u % 7) > 5.2);
      if (a.u >= a.t + .8) { c.sit = c.doze = c.look = false; c.a = null; } break;
    case 'follow': {
      const f = NKC.fly; if (!f.on) { c.a = null; break; }
      const tx = Math.max(NK_MIN, Math.min(NK_MAX - (id === 'O' ? 0 : 36), f.x + a.off)), dx = tx - c.x;
      if (Math.sign(dx) !== c.dir && Math.abs(dx) > 14) { c.q.unshift({ ...a }); c.a = { k: 'turn', u: 0, from: c.dir, x0: c.x, d: .6 }; break; }
      const run = Math.abs(dx) > 26, v = (run ? 92 : 40) * c.s / 1.15;
      c.walk += ((Math.abs(dx) > 3 ? 1 : 0) - c.walk) * Math.min(1, dt * 5); c.gait = run ? .24 : .4;
      c.x += Math.sign(dx) * Math.min(Math.abs(dx), v * dt); c.look = f.y < 200;
      break;
    }
  }
  return false;
}

// the yellow butterfly: drifts in from the left, dances above the grass toward the boy, then flutters up and away
function nkFlyStart() { const f = NKC.fly, mx = Math.min(NKC.cats.O.x, NKC.cats.W.x); Object.assign(f, { on: true, x: Math.max(120, mx - 150), y: 205, op: 0, k: 0, seed: Math.random() * 10 }); }
function nkFlyStep(dt) {
  const f = NKC.fly; if (!f.on) { f.op = Math.max(0, f.op - dt * 2); return; }
  f.k += dt;
  const away = f.x > 690;
  f.x += (away ? 46 : 52 + 18 * Math.sin(f.k * 1.3 + f.seed)) * dt;
  f.y = away ? f.y - 34 * dt : 214 + 14 * Math.sin(f.k * 2.6 + f.seed) + 6 * Math.sin(f.k * 5.1);
  f.op = away ? Math.max(0, Math.min(1, (f.y - 70) / 60)) : Math.min(1, f.op + dt * 1.5);
  if (away && f.y < 75) f.on = false;
}
function nkYarnStep(dt) {
  const y = NKC.yarn;
  if (y.play) { y.ph += dt * (2.2 + 1.4 * Math.sin(NKC.t * .7)); const nx = y.base + 13 * Math.sin(y.ph) + 4 * Math.sin(y.ph * 2.3); y.rot += (nx - y.x) / 8 * 57.3; y.x = nx; }
  else y.base = y.x;
}

function nkTick(dt) {
  NKC.t += dt;
  const idleO = nkCatStep('O', dt), idleW = nkCatStep('W', dt);
  if (idleO && idleW) nkNextScene();
  if (NKC.yarn.base == null) NKC.yarn.base = NKC.yarn.x;
  nkYarnStep(dt); nkFlyStep(dt); nkDraw();
}
function nkDraw() {
  for (const id of ['O', 'W']) {
    const c = NKC.cats[id], el = document.getElementById('nkc' + id); if (!el) continue;
    el.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y})`);
    const ks = c.s * (c.ks || 1); el.firstElementChild.setAttribute('transform', `translate(0 ${c.lift.toFixed(2)}) rotate(${(c.rot || 0).toFixed(1)}) scale(${(c.sx * ks * (1 - .06 * Math.abs(c.lift) / 3.2)).toFixed(3)} ${ks.toFixed(3)})`);
    el.style.setProperty('--walk', c.walk.toFixed(2)); el.style.setProperty('--bat', c.bat); el.style.setProperty('--gait', c.gait + 's');
    el.classList.toggle('sit', c.sit); el.classList.toggle('look', c.look); el.classList.toggle('doze', c.doze); el.classList.toggle('curl', !!c.curl);
  }
  const y = document.getElementById('nkYarn'); if (y) { y.setAttribute('transform', `translate(${NKC.yarn.x.toFixed(1)} 255)`); y.firstElementChild.setAttribute('transform', `rotate(${(NKC.yarn.rot % 360).toFixed(1)})`); }
  const f = document.getElementById('nkFly'); if (f) { f.setAttribute('transform', `translate(${NKC.fly.x.toFixed(1)} ${NKC.fly.y.toFixed(1)})`); f.setAttribute('opacity', NKC.fly.op.toFixed(2)); }
}
function nkLoop(now) {
  NKC.raf = 0;
  const card = document.getElementById('nookCard'); if (!card || NKC.manual) return;
  const dt = Math.min(.1, (now - (NKC.last || now)) / 1000); NKC.last = now;
  if (!document.hidden && !card.classList.contains('still')) nkTick(dt);
  NKC.raf = requestAnimationFrame(nkLoop);
}
function nkStart() { if (!NKC.raf && !NKC.manual) { NKC.last = 0; NKC.raf = requestAnimationFrame(nkLoop); } }

nookCats = function (N) {
  const orange = kittySvg(N, N ? '#b8682e' : '#f0913a', N ? '#8a4a1e' : '#cf6a22', N ? '#d8a070' : '#ffd2a0', '#2a3a20');
  const white = kittySvg(N, N ? '#c9c6cf' : '#fbfaf7', '', N ? '#e8e4ea' : '#ffffff', '#3a6a9a');
  const yc = N ? '#a04a6a' : '#e8607e';
  const yarn = `<g id="nkYarn" transform="translate(${NKC.yarn.x.toFixed(1)} 255)"><g><circle r="8" fill="${yc}"/><path d="M-5 -3 q5 -4 10 0 M-6 1 q6 -4 12 1 M-4 4 q4 -3 8 0 M-2 -6 q-3 6 0 12" stroke="${N ? '#c87a9a' : '#ffb0c2'}" stroke-width="1" fill="none"/></g><path d="M6 5 q8 4 15 1" stroke="${yc}" stroke-width="1" fill="none"/></g>`;
  const cat = (id, svg) => { const c = NKC.cats[id]; return `<g id="nkc${id}" class="nkc" transform="translate(${c.x.toFixed(1)} ${c.y})"><g transform="scale(${(c.sx * c.s).toFixed(3)} ${c.s})">${svg}</g></g>`; };
  setTimeout(nkStart, 0);
  return `<g pointer-events="none">${yarn}${cat('W', white)}${cat('O', orange)}
    <g id="nkFly" opacity="0" transform="translate(-50 200)"><g transform="scale(2.4)">${tinyFly(N ? '#c9a24a' : '#f6c34f', N ? '#a8853a' : '#f2a65a')}</g></g>
    <g transform="translate(140 150)"><g class="nk-fly2"><g transform="scale(2.2)">${tinyFly(N ? '#8a84b8' : '#a99be8', N ? '#6f6aa0' : '#8f86d6')}</g></g></g></g>`;
};
