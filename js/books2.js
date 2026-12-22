'use strict';
/* Bloom Planner 1.14.1: book search that keeps working. Google Books without a key now runs out of its shared
   daily limit, so covers come from three places at once: Open Library, Apple Books, and Google Books
   (with your own free API key if you add one in Settings). In the desktop app the searches go through the app itself. */

async function bookJson(url) {
  if (window.bloomAPI?.fetchJson) return window.bloomAPI.fetchJson(url);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
let bookSearchNote = '';
async function searchBooks(q) {
  const enc = encodeURIComponent(q), key = (state.settings.booksKey || '').trim(); const isbn = q.replace(/[-\s]/g, '');
  const isIsbn = /^(97[89])?\d{9}[\dX]$/i.test(isbn);
  const fails = [];
  const ol = bookJson(`https://openlibrary.org/search.json?${isIsbn ? 'isbn=' + isbn : 'q=' + enc}&limit=20&fields=title,author_name,number_of_pages_median,cover_i,first_publish_year`)
    .then(j => (j.docs || []).map(d => ({ src: 'ol', title: d.title, author: (d.author_name || [])[0] || '', pages: d.number_of_pages_median || 0, year: d.first_publish_year, cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : '', thumb: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '' })))
    .catch(() => { fails.push('Open Library'); return []; });
  const ap = bookJson(`https://itunes.apple.com/search?term=${enc}&media=ebook&entity=ebook&limit=15`)
    .then(j => (j.results || []).map(r => { const a = (r.artworkUrl100 || r.artworkUrl60 || '').replace(/^http:/, 'https:'); return { src: 'ap', title: (r.trackName || '').replace(/\s*\([^)]*\)$/, ''), author: r.artistName || '', pages: 0, year: (r.releaseDate || '').slice(0, 4), cover: a.replace(/\/\d+x\d+(bb)?\.(jpg|png)$/, '/600x900bb.jpg'), thumb: a.replace(/\/\d+x\d+(bb)?\.(jpg|png)$/, '/200x300bb.jpg') }; }))
    .catch(() => { fails.push('Apple Books'); return []; });
  const gb = bookJson(`https://www.googleapis.com/books/v1/volumes?q=${isIsbn ? 'isbn:' + isbn : enc}&maxResults=12&printType=books${key ? '&key=' + encodeURIComponent(key) : ''}`)
    .then(j => (j.items || []).map(it => { const v = it.volumeInfo || {}; const t = (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:'); return { src: 'gb', title: v.title || '', author: (v.authors || [])[0] || '', pages: v.pageCount || 0, year: (v.publishedDate || '').slice(0, 4), cover: t ? t.replace('zoom=1', 'zoom=2').replace('&edge=curl', '') : '', thumb: t }; }))
    .catch(() => { fails.push('Google Books'); return []; });
  const [a, b, c] = await Promise.all([ol, ap, gb]);
  // interleave so every source gets a say, then drop duplicates and books without a cover
  const res = []; for (let i = 0; i < 20; i++) [a, c, b].forEach(list => list[i] && res.push(list[i]));
  const pages = {}; res.forEach(r => { const k = (r.title + '|' + r.author).toLowerCase(); if (r.pages) pages[k] ||= r.pages; });
  const seen = new Set();
  const out = res.filter(r => r.title && r.cover).filter(r => { const k = (r.title + '|' + r.author).toLowerCase(); if (seen.has(k)) return false; seen.add(k); r.pages ||= pages[k] || 0; return true; }).slice(0, 15);
  bookSearchNote = fails.length === 3 ? 'No book service answered. Check the internet connection and try again.' : '';
  return out;
}
BINDS.booksKey = el => { state.settings.booksKey = el.value.trim(); save(); };
