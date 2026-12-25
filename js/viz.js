// Bloom 1.16: a music visualizer on the Spotify card.
// A glow ring around the album art and a row of soft bars above the progress bar, in the cover's colours.
// Windows app: follows the real sound the laptop plays (Windows loopback audio, read as levels only, never recorded).
// Website and other systems: a gentle pulse while the song plays, since Spotify shares no audio or beat data.
const VZ = { an: null, ctx: null, stream: null, data: null, raf: 0, lv: [], bass: 0, cols: ['#1db954', '#f29bbd'], art: '', fails: 0, trying: false };
const VZ_N = 30;
function vzOn() { return state.settings.viz !== false; }
function vzCanLive() { return !!(window.bloomAPI && window.bloomAPI.audioLoopback) && state.settings.vizLive !== false; }
function vzPlaying() { return !!(SP.st && SP.st.is_playing && SP.st.item); }

async function vzStartLive() {
  if (VZ.an || VZ.trying || !vzCanLive() || VZ.fails >= 3) return;
  VZ.trying = true;
  try {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    s.getVideoTracks().forEach(t => t.stop()); // only the sound levels are used
    if (!s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw new Error('no audio'); }
    const ctx = new AudioContext(); const an = ctx.createAnalyser();
    an.fftSize = 2048; an.smoothingTimeConstant = 0.7; ctx.createMediaStreamSource(s).connect(an);
    Object.assign(VZ, { ctx, an, stream: s, data: new Uint8Array(an.frequencyBinCount) });
    s.getAudioTracks()[0].addEventListener('ended', vzStopLive);
  } catch (e) {
    VZ.fails++;
    // Some systems only allow it right after a click: try again on the next one.
    if (VZ.fails < 3) document.addEventListener('pointerdown', () => setTimeout(vzStartLive, 0), { once: true });
  }
  VZ.trying = false; vzTitle();
}
function vzStopLive() {
  if (VZ.stream) VZ.stream.getTracks().forEach(t => t.stop());
  if (VZ.ctx) VZ.ctx.close().catch(() => {});
  VZ.an = VZ.ctx = VZ.stream = VZ.data = null; vzTitle();
}

// live levels: bars spread on a log scale from 40 Hz to 11 kHz
function vzLiveTargets(out) {
  const an = VZ.an, d = VZ.data; an.getByteFrequencyData(d);
  const hz = VZ.ctx.sampleRate / an.fftSize, lo = Math.log(40), hi = Math.log(11000);
  for (let i = 0; i < VZ_N; i++) {
    const a = Math.max(1, Math.floor(Math.exp(lo + (hi - lo) * i / VZ_N) / hz)), b = Math.max(a + 1, Math.floor(Math.exp(lo + (hi - lo) * (i + 1) / VZ_N) / hz));
    let m = 0; for (let k = a; k < b && k < d.length; k++) m = Math.max(m, d[k]);
    out[i] = Math.pow(m / 255, 1.6) * (0.85 + 0.35 * i / VZ_N);
  }
  let s = 0; const b1 = Math.floor(40 / hz), b2 = Math.ceil(160 / hz);
  for (let k = b1; k <= b2; k++) s += d[k]; return Math.pow(s / ((b2 - b1 + 1) * 255), 1.5);
}
// gentle pulse: a beat from the song's position, with drifting waves on top
function vzSoftTargets(out, t) {
  const it = SP.st.item, id = String(it.id || it.name || '');
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bpm = 92 + h % 36, ph = ((spProgress() / 60000) * bpm) % 1, kick = Math.exp(-ph * 7);
  for (let i = 0; i < VZ_N; i++) {
    const x = i / VZ_N, low = 1 - x;
    const wave = 0.5 + 0.5 * Math.sin(t * (1.1 + (i % 7) * 0.23) + i * 1.7 + (h % 9)) * Math.sin(t * 0.37 + i * 0.6);
    out[i] = (0.22 + 0.5 * wave) * (0.5 + 0.5 * low) + kick * Math.pow(low, 1.5) * 0.55;
  }
  return 0.25 + 0.6 * kick;
}

function vzFrame(now) {
  VZ.raf = 0;
  const cv = document.getElementById('spViz'), ring = document.getElementById('spArtW');
  if (!cv || !vzOn() || document.hidden) return;
  const playing = vzPlaying(), t = now / 1000, tg = new Array(VZ_N).fill(0);
  let bass = 0;
  if (playing) bass = VZ.an ? vzLiveTargets(tg) : vzSoftTargets(tg, t);
  let moving = false;
  for (let i = 0; i < VZ_N; i++) {
    const c = VZ.lv[i] || 0, g = tg[i]; VZ.lv[i] = c + (g - c) * (g > c ? 0.55 : 0.12);
    if (VZ.lv[i] > 0.004) moving = true;
  }
  VZ.bass += (bass - VZ.bass) * (bass > VZ.bass ? 0.5 : 0.1);
  if (ring) ring.style.setProperty('--vb', VZ.bass.toFixed(3));
  cv.classList.toggle('off', !playing);
  vzDraw(cv);
  if (playing || moving || VZ.bass > 0.004) VZ.raf = requestAnimationFrame(vzFrame);
}
function vzDraw(cv) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, hgt = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, hgt);
  const gap = 3, bw = (w - gap * (VZ_N - 1)) / VZ_N, gr = x.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, VZ.cols[0]); gr.addColorStop(1, VZ.cols[1]); x.fillStyle = gr;
  for (let i = 0; i < VZ_N; i++) {
    const bh = Math.max(3, Math.min(1, VZ.lv[i] || 0) * (hgt - 1)), bx = i * (bw + gap), r = Math.min(bw / 2, 3);
    x.globalAlpha = 0.55 + 0.45 * Math.min(1, (VZ.lv[i] || 0) * 1.6);
    x.beginPath(); x.roundRect(bx, hgt - bh, bw, bh, [r, r, 1, 1]); x.fill();
  }
  x.globalAlpha = 1;
}
function vzKick() {
  if (!vzOn()) return;
  vzArtColors();
  if (vzPlaying() && vzCanLive() && !VZ.an) vzStartLive();
  if (!VZ.raf) VZ.raf = requestAnimationFrame(vzFrame);
  const ring = document.getElementById('spArtW'); if (ring) { ring.style.setProperty('--vz1', VZ.cols[0]); ring.style.setProperty('--vz2', VZ.cols[1]); ring.classList.toggle('on', vzPlaying()); }
  vzTitle();
}
function vzTitle() {
  const cv = document.getElementById('spViz'); if (!cv) return;
  cv.title = VZ.an ? 'Live: moving with the sound this laptop is playing' : vzCanLive() ? 'Waiting for the sound. Click anywhere if it stays still.' : 'A gentle pulse while the song plays (the Windows app can follow the real sound)';
}

// two colours from the album cover; Spotify's green and Bloom pink if the cover can't be read
function vzArtColors() {
  const imgs = SP.st && SP.st.item && ((SP.st.item.album && SP.st.item.album.images) || SP.st.item.images) || [];
  const url = (imgs[imgs.length - 1] || imgs[0] || {}).url || '';
  if (url === VZ.art) return; VZ.art = url;
  if (!url) { VZ.cols = ['#1db954', '#f29bbd']; return; }
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 20; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, 20, 20); const d = x.getImageData(0, 0, 20, 20).data, px = [];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
        const s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
        let hh = 0; if (mx !== mn) hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
        px.push({ h: (hh * 60 + 360) % 360, s, l, score: s * (1 - Math.abs(l - 0.55) * 1.6) });
      }
      px.sort((a, b) => b.score - a.score);
      const a = px[0], b = px.find(p => Math.min(Math.abs(p.h - a.h), 360 - Math.abs(p.h - a.h)) > 35 && p.score > a.score * 0.35);
      const col = p => `hsl(${p.h.toFixed(0)} ${Math.max(45, p.s * 100).toFixed(0)}% ${Math.min(68, Math.max(48, p.l * 100)).toFixed(0)}%)`;
      if (a && a.s > 0.12) VZ.cols = [col(a), b ? col(b) : `hsl(${((a.h + 40) % 360).toFixed(0)} 60% 64%)`];
      else VZ.cols = ['#1db954', '#f29bbd'];
    } catch { VZ.cols = ['#1db954', '#f29bbd']; }
    vzKick();
  };
  im.onerror = () => { VZ.cols = ['#1db954', '#f29bbd']; vzKick(); };
  im.src = url;
}

// add the ring and the bars to the now-playing view
const vzBaseNow = spNowHtml;
spNowHtml = function () {
  let h = vzBaseNow();
  if (!vzOn() || !h.includes('class="sp-now"')) return h;
  h = h.replace(/<div class="sp-art [^"]*"[^>]*><\/div>/, m => `<div class="sp-artw${vzPlaying() ? ' on' : ''}" id="spArtW" style="--vz1:${VZ.cols[0]};--vz2:${VZ.cols[1]};--vb:${VZ.bass.toFixed(3)}">${m}</div>`);
  setTimeout(vzKick, 0);
  return h.replace('<div class="sp-prog"', '<canvas class="sp-viz" id="spViz" aria-hidden="true"></canvas><div class="sp-prog"');
};
const vzBasePaint = spPaint;
spPaint = function () { vzBasePaint.apply(this, arguments); vzKick(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) vzKick(); });

BINDS.viz = el => { state.settings.viz = el.checked; save(); if (!el.checked) vzStopLive(); if (typeof spPaint === 'function') spPaint(); };
BINDS.vizLive = el => { state.settings.vizLive = el.checked; save(); if (el.checked) { VZ.fails = 0; vzKick(); } else vzStopLive(); };
