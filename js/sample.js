'use strict';
/* Bloom Planner: example data so the app can be tried before real use. */

function loadSample(name) {
  const s = blankState(); s.name = name || ''; s.onboarded = true;
  const r = rng(20261216); const today = new Date(); const tk = todayKey();
  // 75 days of habit history, a little better each week
  for (let i = 75; i >= 1; i--) {
    const k = dk(addDays(today, -i)); const L = {}; const great = r() < .45 + (75 - i) / 75 * .35 || i <= 6; const good = great ? .97 : .55;
    for (const h of s.habits) {
      if (r() < good) L[h.id] = h.target; else L[h.id] = h.kind === 'check' ? 0 : Math.round(h.target * r() * .7);
    }
    L.sleep = L.sleep >= 8 ? 8 : Math.round((6 + r() * 1.5) * 2) / 2;
    s.log[k] = L;
    if (r() < .55) s.mood[k] = { mood: clamp(Math.round(2 + r() * 2.4 - (i % 9 === 0 ? 2 : 0)), 0, 4), energy: Math.round(40 + r() * 50), good: ['Sunny walk', '', ''], mind: '' };
  }
  s.log[tk] = { water: 8, gym: 45, meditate: 10, read: 20, skinam: 1, deep: 120, family: 1, lang: 15, sleep: 8, nospend: 1, clean: 1, plants: 1, walk: 2400 };
  s.mood[tk] = { mood: 4, energy: 72, good: ['Coffee outside in the sun', '', ''], mind: '' };
  const ent = (k, mind) => { if (s.mood[k]) s.mood[k].mind = mind; };
  ent(dk(addDays(today, -1)), 'Long day but the evening walk helped. Want to protect mornings more.');
  ent(dk(addDays(today, -3)), 'Felt focused. Finished the deck early and called Mum.');
  // tasks
  s.tasks = [
    { id: uid(), text: 'Book flights to Lisbon', date: tk, time: '', done: true }, { id: uid(), text: 'Prep slides for Thursday', date: tk, time: '', done: true },
    { id: uid(), text: 'Send invoice to Studio', date: tk, time: '16:00', done: false }, { id: uid(), text: 'Gym: legs', date: tk, time: '18:00', done: false },
    { id: uid(), text: 'Pick up dry cleaning', date: tk, time: '', done: false },
  ];
  // events (repeating ones start a few weeks back)
  const mon = mondayOf(today); const wd = i => dk(addDays(mon, i - 21));
  const E = (title, date, start, end, color, repeat = 'none') => ({ id: uid(), title, date, start, end, color, repeat });
  s.events = [
    E('Morning yoga', wd(0), '07:00', '07:45', '#a35a4a', 'weekly'), E('Morning yoga', wd(2), '07:00', '07:45', '#a35a4a', 'weekly'), E('Morning yoga', wd(4), '07:00', '07:45', '#a35a4a', 'weekly'),
    E('Team stand-up', wd(0), '09:45', '10:00', '#5f7aa6', 'weekdays'),
    E('Deep work block', wd(1), '10:00', '12:00', '#5f7aa6', 'weekly'), E('Deep work block', wd(3), '10:00', '12:00', '#5f7aa6', 'weekly'),
    E('Lunch with Sofia', dk(addDays(mon, 3)), '13:00', '14:00', '#a35a4a'), E('Design review', dk(addDays(mon, 3)), '15:00', '16:00', '#5f7aa6'),
    E('Dentist', dk(addDays(mon, 4)), '16:30', '17:15', '#b5786a'), E('Farmers market', dk(addDays(mon, 5)), '10:00', '11:30', '#7d8f5a'),
    E('Sofia\'s birthday dinner', dk(addDays(mon, 5)), '19:30', '22:00', '#c4577a'), E('Coffee with Sam', tk, '08:30', '09:15', '#c08a3e'),
  ];
  // goals
  const due = m => dk(new Date(today.getFullYear() + 1, m, 1));
  s.goals = [
    { id: uid(), title: 'Run a half marathon', area: 'Body', due: due(4), why: 'Feel strong and proud of myself', steps: [{ text: 'Run 5k without stopping', done: true }, { text: 'Sign up for a race', done: true }, { text: 'Run 10k', done: false }, { text: 'Run 16k', done: false }, { text: 'Race day', done: false }] },
    { id: uid(), title: 'Read 24 books', area: 'Growth', due: due(11), why: 'Less scrolling, more reading', steps: [] , progress: 45 },
    { id: uid(), title: 'Save for Lisbon', area: 'Money', due: due(5), why: 'A trip with no money stress', steps: [{ text: 'Open a savings pot', done: true }, { text: 'Save the first half', done: true }, { text: 'Save the second half', done: false }] },
    { id: uid(), title: 'Learn Portuguese basics', area: 'Growth', due: due(5), why: 'Order coffee like a local', steps: [{ text: 'Finish unit 1', done: true }, { text: 'Finish unit 2', done: false }, { text: '10 minute chat with a tutor', done: false }] },
    { id: uid(), title: 'Call family every Sunday', area: 'Relationships', due: '', why: '', steps: [{ text: 'Set a reminder', done: true }, { text: 'Four Sundays in a row', done: false }] },
  ];
  // books
  const y = today.getFullYear(); const B = (title, author, color, status, pages, page, m) => ({ id: uid(), title, author, color, status, pages, page, finished: status === 'done' ? `${y}-${pad(m)}-1${m % 9}` : undefined });
  s.books = [
    B('Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', '#3f5f8f', 'reading', 416, 268), B('Four Thousand Weeks', 'Oliver Burkeman', '#e3c25a', 'reading', 288, 74),
    B('The Creative Act', 'Rick Rubin', '#e7dcc6', 'want', 400, 0), B('Pachinko', 'Min Jin Lee', '#9a3b45', 'want', 496, 0), B('Wintering', 'Katherine May', '#3f6f8f', 'want', 256, 0), B('The Song of Achilles', 'Madeline Miller', '#2f5f5f', 'want', 416, 0),
    ...[['Piranesi', 'Susanna Clarke', '#9a3b45'], ['The Midnight Library', 'Matt Haig', '#2f4f6f'], ['Atomic Habits', 'James Clear', '#e7dcc6'], ['Klara and the Sun', 'Kazuo Ishiguro', '#c46a4a'], ['Braiding Sweetgrass', 'Robin Wall Kimmerer', '#5f7a3f'],
    ['Circe', 'Madeline Miller', '#c8a24a'], ['Deep Work', 'Cal Newport', '#2a2a3a'], ['Normal People', 'Sally Rooney', '#9fc3c0'], ['The Overstory', 'Richard Powers', '#3f7a5a'], ['Educated', 'Tara Westover', '#c46a5a'], ['Quiet', 'Susan Cain', '#7a6aa6']]
      .map(([t, a, c], i) => B(t, a, c, 'done', 300, 300, i + 1)),
  ];
  s.settings.bookGoal = 24;
  // money: this month and five before
  const cats = [['rent', 950, 1, 950], ['utility', 160, 3, 50], ['grocery', 320, 8, 38], ['transport', 110, 8, 12], ['academic', 60, 1, 60], ['subs', 42, 3, 14], ['food', 150, 6, 24], ['snacks', 45, 6, 7], ['shop', 120, 2, 55], ['fun', 90, 3, 30], ['misc', 30, 2, 15]];
  s.settings.cats2 = true; s.budgets = defaultCats(); [['rent', 950], ['utility', 180], ['grocery', 350], ['transport', 120], ['food', 180], ['snacks', 50], ['shop', 150], ['fun', 120]].forEach(([id, l]) => { s.budgets.find(b => b.id === id).limit = l; });
  const notes = { rent: ['Rent'], utility: ['Electricity', 'Internet', 'Phone'], grocery: ['Groceries', 'Farmers market', 'Weekly shop'], transport: ['Subway', 'Bus pass', 'Uber'], academic: ['Course book'], subs: ['Spotify', 'Netflix', 'iCloud'], food: ['Lunch out', 'Coffee', 'Takeaway'], snacks: ['Chips and soda', 'Bakery', 'Ice cream'], shop: ['New shoes', 'Home bits'], fun: ['Cinema', 'Concert', 'Bowling'], misc: ['Laundry', 'Post office'] };
  for (let mback = 5; mback >= 0; mback--) {
    const m0 = new Date(today.getFullYear(), today.getMonth() - mback, 1); const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
    const last = mback === 0 ? today.getDate() : dim; const scale = mback === 0 ? last / dim : .9 + r() * .25;
    for (const [cat, total, n, typical] of cats) {
      const count = Math.max(1, Math.round(n * (mback === 0 ? last / dim : 1)));
      for (let j = 0; j < count; j++) {
        let day = 1 + Math.floor(r() * last); if (mback === 0 && !['rent', 'utility', 'subs'].includes(cat) && r() < .35) continue;
        if (['rent', 'utility', 'subs'].includes(cat)) day = Math.min(last, 1 + j);
        const amt = ['rent', 'utility', 'subs'].includes(cat) ? total * scale / n : typical * (.5 + r());
        s.expenses.push({ id: uid(), amount: Math.round(amt * 100) / 100, cat, acct: ['rent', 'utility'].includes(cat) ? 'debit' : r() < .7 ? 'credit' : r() < .6 ? 'debit' : 'cash', note: notes[cat][j % notes[cat].length], date: dk(new Date(m0.getFullYear(), m0.getMonth(), day)) });
      }
    }
  }
  s.notes = [
    { id: uid(), title: 'Lisbon trip ideas', tag: 'Social & Relationships', body: '- Pastéis de Belém early, before the queue\n- Tram 28 at sunset\n- LX Factory on Sunday\n- Day trip to Sintra', pinned: true, updated: Date.now() - 60e3 },
    { id: uid(), title: 'Morning routine v3', tag: 'Health & Body', body: 'Water -> stretch 10 min -> skincare -> coffee outside\n\n**No phone** until 9.', pinned: true, updated: Date.now() - 120e3 },
    { id: uid(), title: 'Books to read next', tag: 'Growth', body: '- The Creative Act\n- Four Thousand Weeks\n- Pachinko', pinned: false, updated: Date.now() - 300e3 },
    { id: uid(), title: 'Newsletter topics', tag: 'Work & Study', body: '1. How I plan a calm week\n2. Notion vs paper\n3. Designing for slow mornings', pinned: false, updated: Date.now() - 900e3 },
  ];
  s.dashNote = s.notes[1].id;
  s.vision = [
    { id: uid(), type: 'text', text: '2027 is the year I stop winging it.', bg: '#fbe9ee' }, { id: uid(), type: 'text', text: 'Slow mornings. Strong body. Full bookshelf.', bg: '#eef2fb', area: 'Body' },
    { id: uid(), type: 'text', text: 'Lisbon in May ☀️', bg: '#fbf1e4', area: 'Fun' }, { id: uid(), type: 'text', text: 'Say yes to the things that scare me a little.', bg: '#f1f6ea', area: 'Growth' },
  ];
  s.areaScores = { Body: 7, Mind: 6, Work: 7, Relationships: 8, Money: 5, Growth: 6, Home: 6, Fun: 5 };
  const by = today.getFullYear();
  s.times = [
    { id: uid(), title: 'New Year ' + (by + 1), date: `${by + 1}-01-01`, emoji: '🎆', note: '2027 is the year', yearly: false },
    { id: uid(), title: 'Lisbon trip', date: due(4), emoji: '✈️', note: '', yearly: false },
    { id: uid(), title: 'Half marathon', date: dk(new Date(by + 1, 4, 17)), emoji: '🏃', note: '', yearly: false },
    { id: uid(), title: 'My birthday', date: `${by - 30}-03-14`, emoji: '🎂', note: 'Days I have been alive', yearly: true },
    { id: uid(), title: 'Moved into our home', date: `${by - 2}-08-01`, emoji: '🏡', note: '', yearly: true },
    { id: uid(), title: 'Started my new job', date: `${by}-02-03`, emoji: '💼', note: '', yearly: true },
    { id: uid(), title: 'Quit sugar in coffee', date: dk(addDays(today, -41)), emoji: '☕', note: '', yearly: false },
  ];
  const BK = (title, location, date, emoji, done, doneDate, notes) => ({ id: uid(), title, location, date, emoji, bg: BK_BG[Math.floor(r() * BK_BG.length)], thumb: '', done, doneDate, notes: notes || '', photos: [] });
  s.bucket = [
    BK('See the northern lights', 'Tromsø, Norway', `${by + 1}-02-10`, '🌌', false), BK('Learn to surf', 'Ericeira, Portugal', `${by + 1}-05-04`, '🏄', false),
    BK('Run a half marathon', 'Brooklyn, NY', `${by + 1}-05-17`, '🏃', false), BK('Hot air balloon ride', 'Cappadocia, Turkey', `${by + 1}-09-01`, '🎈', false),
    BK('Read 100 books', 'Anywhere', '', '📚', false), BK('Take Mum to Japan', 'Kyoto, Japan', `${by + 2}-04-01`, '🌸', false),
    BK('Watch the sunrise from a mountain', 'Catskills, NY', `${by}-07-12`, '🌄', true, `${by}-07-12`, 'Left at 4am. Freezing at the top, worth every step.'),
    BK('Cook a three course dinner for friends', 'Home', `${by}-10-05`, '🍝', true, `${by}-10-05`, 'Risotto was a hit, dessert was a disaster. Laughed all night.'),
    BK('Swim in the ocean in winter', 'Rockaway Beach', '', '🌊', false),
  ];
  s.intent[tk] = 'Slow morning, one deep work block, call Mum';
  state = s; sampleForest(); checkTrophies(true); saveNow();
}
