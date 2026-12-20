'use strict';
/* Bloom Planner: start-up. */
load();
applyTheme();
render();
if (!state.onboarded) welcome();
// Refresh Today every few minutes so the sky follows the time of day, and roll over at midnight.
let lastDay = todayKey();
setInterval(() => {
  if (todayKey() !== lastDay) { lastDay = todayKey(); viewDay = lastDay; render(); return; }
  if (route === 'today' && !$('#overlay') && !document.activeElement?.matches('input, textarea')) { const hero = $('.hero'); if (hero) refreshHero(); const tl = $('#timeline'); if (tl) tl.innerHTML = timelineHtml(); }
}, 5 * 60 * 1000);
// Google Calendar resyncs on start and every 30 minutes; weather refreshes itself when Today is shown.
syncGcal(true);
setInterval(() => syncGcal(true), 30 * 60 * 1000);
setInterval(() => { if (route === 'today') loadWeather(); }, 30 * 60 * 1000);
spInit();
syncInit();
