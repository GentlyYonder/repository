/* The 404 page (operator, 2026-12-14). Readers, and AI assistants that write our addresses from memory, reach
   addresses we never had: /guides/versailles-tour-guide.html, /stay/anime-expo-2027-where-to-stay.html.
   Find the guide they meant from the words in the address. Rare words (a place, an event) decide; common
   words (where, stay, best, 2027) barely count. When the address names one guide clearly, open it; when it
   only probably does, offer it. Never send a reader somewhere the address does not name.
   Tested on the 404 addresses GA4 recorded: node site/js/gy-404.js --test */
(function () {
  var STOP = ' to in of the and for vs on at is how what do you your html htm index 404 www com guides guide articles article page pages ';

  function words(path) {
    var p = String(path).split(/[?#&]/)[0];
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.toLowerCase().replace(/\.html?$/, '');
    var seen = {}, out = [];
    p.split(/[^a-z0-9]+/).forEach(function (w) {
      if (w.length > 1 && STOP.indexOf(' ' + w + ' ') === -1 && !seen[w]) { seen[w] = 1; out.push(w); }
    });
    return out;
  }

  function prep(docs) {
    var df = {};
    var list = docs.map(function (d) {
      var url = {}, keys = {};
      d.u.replace(/\.html$/, '').split(/[^a-z0-9]+/).forEach(function (w) { if (w) url[w] = 1; });
      String(d.k || '').split(' ').forEach(function (w) { if (w) keys[w] = 1; });
      var all = {};
      Object.keys(url).forEach(function (w) { all[w] = 1; });
      Object.keys(keys).forEach(function (w) { all[w] = 1; });
      Object.keys(all).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
      return { d: d, url: url, keys: keys, base: d.u.split('/').pop().replace(/\.html$/, ''), n: Object.keys(url).length };
    });
    return { list: list, df: df, N: docs.length };
  }

  /* returns null, or { doc, sure } */
  function guess(path, idx) {
    var ws = words(path);
    var known = ws.filter(function (w) { return idx.df[w]; });
    if (!known.length) return null;
    var idf = {}, max = 0, rarest = known[0];
    known.forEach(function (w) {
      idf[w] = Math.log((idx.N + 1) / (idx.df[w] + 1));
      max += 2 * idf[w];
      if (idf[w] > idf[rarest]) rarest = w;
    });
    var segs = String(path).split(/[?#&]/)[0].replace(/\.html?$/i, '').split('/').filter(Boolean);
    var last = (segs.pop() || '').toLowerCase();
    var ranked = idx.list.map(function (e) {
      var s = 0, inUrl = 0;
      known.forEach(function (w) {
        if (e.url[w]) { s += 2 * idf[w]; inUrl += 2 * idf[w]; }
        else if (e.keys[w]) s += idf[w];
      });
      /* the same last word as one of our addresses breaks ties; fewer extra words in the address wins next */
      var exact = e.base === last;
      return { e: e, s: s + (exact ? 0.1 : 0) - 0.001 * e.n, inUrl: inUrl, exact: exact };
    }).sort(function (a, b) { return b.s - a.s; });
    var best = ranked[0], second = ranked[1] || { s: 0 };
    if (!best || best.s <= 0) return null;
    /* the guide must carry the rarest word, or most of the address's weight: an address about Genoa never
       leads to a page about Berlin */
    var total = 0, carried = 0;
    known.forEach(function (w) { total += idf[w]; if (best.e.url[w] || best.e.keys[w]) carried += idf[w]; });
    if (!best.e.url[rarest] && !best.e.keys[rarest] && carried < 0.5 * total) return null;
    /* open directly only when the guide's own address carries every word that says what the page is
       (stay, tickets, insurance, a place): "where to stay in Genoa" never opens the Genoa tax page */
    var whole = known.every(function (w) { return best.e.url[w] || idf[w] < 0.9 || /^\d{4}$/.test(w); });
    var sure = whole && ((best.exact && best.inUrl >= 0.6 * max) ||
                         (best.inUrl >= 0.8 * max && best.s >= 1.25 * second.s));
    if (!sure && (best.s < 0.3 * max || best.inUrl < 0.3 * max)) return null;
    return { doc: best.e.d, sure: sure };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { words: words, prep: prep, guess: guess };
    if (require.main === module && process.argv[2] === '--test') {
      var fs = require('fs');
      var idx = prep(JSON.parse(fs.readFileSync(process.argv[3] || 'docs/data/search-index.json', 'utf8')).docs);
      var paths = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
      paths.forEach(function (p) {
        var g = guess(p, idx);
        console.log((g ? (g.sure ? 'OPEN  ' : 'OFFER ') + g.doc.u : 'none  -') + '   <=  ' + p);
      });
    }
    return;
  }

  var path = location.pathname;
  var input = document.querySelector('.gy-404 .gy-searchpage-input');
  var ws = words(path);
  if (input && ws.length) input.value = ws.join(' ');
  if (!ws.length || !window.fetch) return;
  fetch('/data/search-index.json').then(function (r) { return r.json(); }).then(function (data) {
    var g = guess(path, prep(data.docs));
    if (window.gtag) gtag('event', 'not_found', { missed_path: path.slice(0, 100), guess: g ? g.doc.u : '', opened: g && g.sure ? 1 : 0 });
    if (!g || '/' + g.doc.u === path) return;
    if (g.sure) { setTimeout(function () { location.replace('/' + g.doc.u + location.search + location.hash); }, 150); return; }
    var p = document.querySelector('.gy-404-guess');
    var a = p.querySelector('a');
    a.href = '/' + g.doc.u;
    a.textContent = g.doc.t;
    p.hidden = false;
  }).catch(function () {});
})();
