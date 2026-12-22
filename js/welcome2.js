'use strict';
/* Bloom Planner 1.15: a friendlier first visit. The welcome asks for your name and where you are, suggesting places
   as you type; the greeting follows the time where you are; new planners start on Auto theme and °C. */

// suggestions from Open-Meteo's place search (no account needed)
async function placeSearch(q) {
  q = q.split(',')[0].trim(); if (q.length < 2) return [];
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=7&language=en&format=json&name=' + encodeURIComponent(q));
  return ((await r.json()).results || []).map(g => ({ lat: g.latitude, lon: g.longitude, tz: g.timezone || '', name: g.name, label: [g.name, g.admin1, g.country].filter(Boolean).join(', '), short: [g.name, g.admin1, g.country_code].filter(Boolean).join(', ') }));
}
// turn a text input into a place picker; onPick(place) runs when one is chosen
function placePicker(input, onPick) {
  if (!input || input.dataset.picker) return; input.dataset.picker = '1'; input.setAttribute('autocomplete', 'off');
  const wrap = document.createElement('div'); wrap.className = 'place-wrap'; input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
  const list = document.createElement('div'); list.className = 'place-list'; list.hidden = true; wrap.appendChild(list);
  let timer = 0, seq = 0, items = [], hi = -1;
  const show = () => { list.innerHTML = items.map((p, i) => `<button type="button" class="place-opt ${i === hi ? 'on' : ''}" data-i="${i}"><b>${esc(p.name)}</b><small>${esc(p.label.slice(p.name.length).replace(/^, /, ''))}</small></button>`).join(''); list.hidden = !items.length; };
  const pick = i => { const p = items[i]; if (!p) return; input.value = p.short; input._place = p; items = []; show(); onPick && onPick(p); };
  input.addEventListener('input', () => {
    input._place = null; clearTimeout(timer); const q = input.value; const my = ++seq;
    if (q.trim().length < 2) { items = []; show(); return; }
    timer = setTimeout(async () => { try { const res = await placeSearch(q); if (my !== seq) return; items = res; hi = -1; show(); } catch { items = []; show(); } }, 220);
  });
  input.addEventListener('keydown', e => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { hi = Math.min(items.length - 1, hi + 1); show(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); show(); e.preventDefault(); }
    else if (e.key === 'Enter' && items.length) { pick(hi < 0 ? 0 : hi); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'Escape') { items = []; show(); }
  });
  list.addEventListener('mousedown', e => { const b = e.target.closest('.place-opt'); if (b) { e.preventDefault(); pick(+b.dataset.i); } });
  input.addEventListener('blur', () => setTimeout(() => { items = []; show(); }, 150));
}
async function usePlace(p) {
  state.wx = { ...state.wx, city: p.short, lat: p.lat, lon: p.lon, place: p.short, tz: p.tz, data: null, at: 0 };
  save(); applyTheme(); render(); await loadWeather(true);
}

// the hour where you are (the weather city), falling back to this device's clock
function localHour() {
  const tz = typeof placeTz === 'function' ? validTz(placeTz()) : '';
  if (tz) { try { return +new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date()) % 24; } catch { } }
  return new Date().getHours();
}
function greeting() { const h = localHour(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'; }

function welcome() {
  modal(`<div style="text-align:center"><div style="font-size:40px">🌷</div><h2 style="font-size:34px">Welcome to Bloom</h2><p class="muted">A calm planner where your day grows into a meadow. Each habit you finish makes a flower bloom.</p></div>
    <div class="stack"><label class="field">What should we call you?<input class="input" id="wn" placeholder="Your name" value="${esc(state.name)}"></label>
    <label class="field">Where are you?<input class="input" id="wc" placeholder="Start typing your city" value="${esc(state.wx.city || '')}"></label>
    <div class="small faint" style="margin-top:-6px">Used for your weather, the sky over your meadow and the right greeting.</div></div>
    <div class="foot" style="justify-content:center"><button class="btn" id="sample">Try it with sample data</button><button class="btn primary" id="fresh">Start fresh</button></div>
    <p class="small" style="text-align:center;margin:10px 0 0"><a href="#" id="hasAcct">Already use Bloom on another device? Sign in to sync</a></p>`, m => {
    const city = $('#wc', m); placePicker(city);
    $('#hasAcct', m).onclick = e => { e.preventDefault(); state.onboarded = true; saveNow(); closeModal(); go('settings'); setTimeout(() => $('#syncCard input[name=email]')?.focus(), 60); };
    const finish = async sample => {
      let p = city._place;
      if (!p && city.value.trim()) { try { p = (await placeSearch(city.value))[0]; } catch { } }
      state.name = val(m, '#wn'); state.onboarded = true; if (sample) loadSample(state.name);
      state.settings.theme ||= 'auto'; state.wx.units ||= 'celsius';
      saveNow(); closeModal(); applyTheme(); render();
      if (p) usePlace(p);
    };
    $('#fresh', m).onclick = () => finish(false); $('#sample', m).onclick = () => finish(true);
  });
}

// the city boxes in Settings and on the weather card get suggestions too
FORMS.city = f => { const p = f.c._place; if (p) return usePlace(p); return setCity(f.c.value); };
document.addEventListener('focusin', e => { const i = e.target; if (i.matches && i.matches('form[data-form="city"] input[name="c"]')) placePicker(i, p => usePlace(p)); });
// minutes since midnight where you are, for the "now" line on the day timeline
function localMinutes() {
  const tz = typeof placeTz === 'function' ? validTz(placeTz()) : '';
  if (tz) { try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return (+p.hour % 24) * 60 + +p.minute; } catch { } }
  const n = new Date(); return n.getHours() * 60 + n.getMinutes();
}
