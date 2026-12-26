/* Coming back to a trip (operator 2026-12-24: bring readers back). Everything here stays in the reader's browser; nothing is sent.
   1. After a reader opens a partner's page and returns to this tab, a small card offers to put the jobs that are left into their
      calendar, each on its best day with a link back to our guide. The same offer sits under a dates form once dates are given.
   2. A reader who comes back later sees the guide they were reading, and the hotel or ticket they had opened (localStorage gy_last).
   3. Event guides whose 2027 dates are not out yet: a calendar reminder to look again ([data-datewatch], ops/add_datewatch.py).
   Loaded by gy-reveal.js on guides. Texts are in English, so translated pages leave it out. Styles: section 28 of style-v2.css. */
(function () {
  'use strict';
  if (window.gyJa || window.gyKeep) return;
  var SITE = 'https://gentlyyonder.com/', DAY = 864e5;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function day(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function show(d) { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  function get(k, v) { try { return JSON.parse(localStorage.getItem(k) || 'null') || v; } catch (e) { return v; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ga(n, x) { if (window.gtag) gtag('event', n, Object.assign({ page: location.pathname }, x || {})); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var today = new Date(); today.setHours(0, 0, 0, 0);

  /* ---- the calendar file */
  function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); }
  function fold(line) {                         /* RFC 5545: 75 octets a line; count bytes, a name may hold accents */
    var out = '', w = 0, enc = new TextEncoder();
    Array.from(line).forEach(function (c) { var b = enc.encode(c).length; if (w + b > 73) { out += '\r\n '; w = 1; } out += c; w += b; });
    return out;
  }
  function link(path, what) {
    return SITE + path + (path.indexOf('?') < 0 ? '?' : '&') + 'utm_source=calendar&utm_medium=reminder&utm_campaign=keep&utm_content=' + what;
  }
  function ics(items, name) {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gently Yonder//Keep//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc(name)];
    items.forEach(function (i) {
      var d = iso(i.d).replace(/-/g, '');
      out.push('BEGIN:VEVENT', 'UID:' + d + '-' + i.k + '-' + Math.random().toString(36).slice(2) + '@gentlyyonder.com', 'DTSTAMP:' + stamp);
      if (i.all) out.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + iso(add(i.d, 1)).replace(/-/g, ''));
      else out.push('DTSTART:' + d + 'T190000', 'DTEND:' + d + 'T191500');
      out.push('SUMMARY:' + esc(i.t), 'DESCRIPTION:' + esc(i.n + '\n' + i.u), 'URL:' + i.u);
      if (!i.all) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(i.t), 'TRIGGER:PT0M', 'END:VALARM');
      out.push('END:VEVENT');
    });
    out.push('END:VCALENDAR');
    return out.map(fold).join('\r\n') + '\r\n';
  }
  function google(items, title) {               /* Google Calendar takes one event by link: the first day, with every job in its notes */
    var f = items[0], d = iso(f.d).replace(/-/g, '');
    var u = new URL('https://calendar.google.com/calendar/render');
    u.searchParams.set('action', 'TEMPLATE'); u.searchParams.set('text', title);
    u.searchParams.set('dates', f.all ? d + '/' + iso(add(f.d, 1)).replace(/-/g, '') : d + 'T190000/' + d + 'T191500');
    u.searchParams.set('details', items.map(function (i) { return show(i.d) + ': ' + i.t + '\n' + i.u; }).join('\n\n'));
    return u.toString();
  }
  var UA = navigator.userAgent;
  var IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var SAFARI = IOS && /Version\/[\d.]+.*Safari/.test(UA) && !/CriOS|FxiOS|EdgiOS|GSA|DuckDuckGo/.test(UA);
  /* Safari on iPhone opens its own "add to calendar" sheet; other phone browsers are surest with Google's page; computers take the file */
  var WAY = SAFARI ? 'ios' : (IOS || /Android/.test(UA)) ? 'google' : 'file';
  function keep(items, title, way) {
    if (way === 'google') { window.open(google(items, title), '_blank', 'noopener'); return; }
    var text = ics(items, title);
    if (way === 'ios') { location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text); return; }
    var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
    a.download = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---- this page: its place, and what the jobs link to */
  var path = location.pathname.replace(/^\//, '');
  if (path && !/\.html$/.test(path) && !/\/$/.test(path)) path += '.html';
  var crumbs = document.querySelectorAll('nav[aria-label="Breadcrumb"] a[href*="places/"]'), key = '', city = '';
  if (crumbs.length >= 2) {
    var m = (crumbs[crumbs.length - 1].getAttribute('href') || '').match(/places\/([a-z0-9-]+)\.html$/);
    if (m) { key = m[1]; city = crumbs[crumbs.length - 1].textContent.trim(); }
  }
  var trip = document.querySelector('.gy-trip'), h1 = document.querySelector('h1');
  if (!city && trip) city = trip.getAttribute('data-city') || '';
  var FOR = city ? ' for ' + city : '', IN = city ? ' in ' + city : '', TRIP = city ? city + ' trip' : 'trip', ID = city || path;   /* a tour over many places names no city */
  function at(name, other) { var v = trip && trip.getAttribute('data-' + name); return 'articles/' + (v || other); }
  var ev = document.querySelector('[data-stay-in]'), evName = '';
  var evDay = ev ? ev.getAttribute('data-stay-in') : '', evPic = document.querySelector('[data-event-start]');
  if (evPic) evDay = evPic.getAttribute('data-event-start');
  if (evDay && h1 && /^articles\/where-to-stay-for-/.test(path)) evName = h1.textContent.trim().replace(/^where to stay for (the )?/i, '').split(/ ?[:(?]/)[0].trim();
  function jobs(start) {
    var out = [], late = [], left = Math.round((start - today) / DAY);
    if (left < 2) return out;
    [[30, 'Book day trips and timed tickets' + IN, key ? 'places/' + key + '.html' : path, 'tickets', 'day trips and tickets'],
     [21, 'Sort travel insurance' + FOR, at('ins', 'best-travel-insurance-2026.html'), 'insurance', 'insurance'],
     [7, 'Set up your eSIM' + FOR, at('esim', 'best-travel-esim-2026.html'), 'esim', 'eSIM'],
     [3, 'Pack' + (FOR || ' for your trip'), at('pack', 'pre-flight-checklist-48-hours.html'), 'packing', 'packing'],
     [1, 'The last checks before ' + (city || 'you go'), 'articles/pre-flight-checklist-48-hours.html', 'lastchecks', 'last checks']].forEach(function (j) {
      var d = add(start, -j[0]), i = { d: d, t: j[1], u: link(j[2], j[3]), k: j[3], s: j[4], n: j[0] + (j[0] === 1 ? ' day' : ' days') + ' before your trip.' };
      if (d > today) out.push(i); else late.push(i);
    });
    if (late.length) {                          /* moments already gone: one evening for all of them, tomorrow */
      var a = late[0], b = { d: add(today, 1), k: a.k, u: a.u, s: late.map(function (x) { return x.s; }).join(', '), n: late.map(function (x) { return x.t + ': ' + x.u; }).join('\n') };
      b.t = late.length > 1 ? 'Trip jobs' + FOR + ': ' + b.s : a.t;
      out.unshift(b);
    }
    out.push({ d: start, all: true, k: 'trip', t: (evName && evDay === iso(start)) ? evName : 'Your trip' + (city ? ' to ' + city : ''), u: link(path, 'trip'), s: 'your guide', n: 'The guide you were reading:' });
    return out;
  }

  /* ---- the offer, as a card at the foot of the screen or under a dates form */
  function offer(how, given) {
    var card = el('aside', 'gy-keep gy-keep--' + how), start = given || '';
    card.setAttribute('aria-label', 'Keep this trip');
    var x = el('button', 'gy-keep-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
    var h = el('p', 'gy-keep-h', 'Keep your ' + TRIP + ' together');
    var p = el('p', 'gy-keep-p');
    var lab = el('label', 'gy-keep-d', 'Your trip starts'), inp = el('input');
    inp.type = 'date'; inp.min = iso(add(today, 2)); inp.value = start; lab.appendChild(inp);
    var acts = el('p', 'gy-keep-acts'), go = el('button', 'gy-keep-go', 'Add to my calendar'); go.type = 'button';
    var alt = el('button', 'gy-keep-alt', WAY === 'google' ? 'Download the file' : 'Use Google Calendar'); alt.type = 'button';
    var app = el('a', 'gy-keep-alt', 'Email me before I go'); app.target = '_blank'; app.rel = 'noopener';
    acts.appendChild(go); acts.appendChild(alt); if (key) acts.appendChild(app);
    [x, h, p, lab, acts].forEach(function (n) { card.appendChild(n); });
    function list() {
      var it = inp.value ? jobs(day(inp.value)) : [];
      if (!it.length) p.textContent = inp.value ? 'That is very soon: the jobs left are all for today.' : 'Give the first day, and the jobs that are left go into your calendar, each with a link back to its guide.';
      else p.textContent = it.length + ' reminders, each with a link back to its guide. First, ' + show(it[0].d) + ': ' + it[0].s + '.';
      app.href = 'https://app.gentlyyonder.com/#/new?place=' + encodeURIComponent(key) + (inp.value ? '&in=' + inp.value : '') + '&mail=1';   /* the sign-up box for trip mails comes ticked: they asked for it here */
      return it;
    }
    inp.addEventListener('change', list); list();
    function done(way) {
      var it = list(); if (!it.length) { inp.focus(); return; }
      keep(it, city ? TRIP : 'Trip', way);
      if (trip && window.gySaveTrip) gySaveTrip(trip, inp.value);
      var k = get('gy_keep', {}); k.done = ID + ' ' + inp.value; put('gy_keep', k);
      ga('keep_add', { how: how, way: way, jobs: it.length, lead_days: Math.round((day(inp.value) - today) / DAY) });
      h.textContent = 'Your ' + (city ? city + ' ' : '') + 'reminders are ready';
      p.textContent = way === 'file' ? 'Open the downloaded file to put them in your calendar.' : 'Confirm them on the screen that opened.';
      lab.hidden = true; go.textContent = 'Add again';
    }
    go.addEventListener('click', function () { done(WAY); });
    alt.addEventListener('click', function () { done(WAY === 'google' ? 'file' : 'google'); });
    app.addEventListener('click', function () { ga('keep_app', { how: how }); });
    x.addEventListener('click', function () {
      card.remove(); document.body.classList.remove('gy-keep-open');
      var k = get('gy_keep', {}); k.off = iso(today); put('gy_keep', k); ga('keep_close', { how: how });
    });
    ga('keep_shown', { how: how });
    return card;
  }
  function wanted(date) {
    var k = get('gy_keep', {});
    if (k.off && day(k.off) > add(today, -14)) return false;
    return !(k.done && k.done === ID + ' ' + (date || ''));
  }
  function dates() {                           /* the reader's own dates, else the event's first day */
    var s = window.gyStayDates && gyStayDates(); if (s) return s.in;
    var e = document.querySelector('[data-event-start]'); return e ? e.getAttribute('data-event-start') : '';
  }

  var KEEP = { ics: ics, jobs: jobs, google: google }; window.gyKeep = KEEP;
  if (/^articles\//.test(path)) {
    var out = 0, shown = false;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[rel~="sponsored"]');
      if (!a || /amazon\.|amzn\./.test(a.href)) return;
      out = Date.now(); opened(a);
    }, true);
    var back = function () {
      if (shown || !out || Date.now() - out < 4000 || document.visibilityState !== 'visible') return;
      var d = dates(); if (d && day(d) < add(today, 2)) d = '';
      if (!wanted(d) || document.querySelector('.gy-keep')) return;
      shown = true; document.body.classList.add('gy-keep-open'); document.body.appendChild(offer('return', d));
    };
    document.addEventListener('visibilitychange', back); window.addEventListener('pageshow', back);
    document.addEventListener('submit', function (e) {
      var f = e.target; if (!f.elements || !f.elements['in'] || !f.elements.n || f.closest('.gy-plan')) return;
      setTimeout(function () {
        var d = f.elements['in'].value; if (!d || day(d) < add(today, 2) || !wanted(d)) return;
        var old = document.querySelector('.gy-keep--dates'); if (old) old.remove();
        if (document.querySelector('.gy-keep')) return;
        f.parentNode.insertBefore(offer('dates', d), f.nextSibling);
      }, 50);
    });
  }

  /* ---- where they left off */
  var LAST = 'gy_last', img = document.querySelector('meta[property="og:image"]');
  function title() { return h1 ? h1.textContent.trim().split(/ ?[:(?] ?/)[0].slice(0, 90) : ''; }
  function note(extra) {
    if (!/^articles\/[a-z0-9-]+\.html$/.test(path) || !title()) return;
    var l = get(LAST, []); if (!Array.isArray(l)) l = [];
    var old = l.filter(function (i) { return i && i.p === path; })[0] || {};
    var now = { p: path, t: title(), i: img ? img.content : '', c: key, s: Date.now(), o: extra || old.o || '' };
    put(LAST, [now].concat(l.filter(function (i) { return i && i.p !== path; })).slice(0, 5));
  }
  function opened(a) {                          /* the hotel or ticket whose partner page they opened, by its name on this page */
    var n = a.classList.contains('gy-hotel-name') ? a.textContent : '';
    if (!n) { var q = a.closest('.gy-hold'); q = q && q.querySelector('.gy-hold-pick strong'); n = q ? q.textContent : ''; }
    note(n.trim().slice(0, 80));
  }
  function again() {
    var l = get(LAST, []); if (!Array.isArray(l) || document.querySelector('.gy-mytrip')) return;
    var v = document.querySelector('.article .gy-verdict'); if (!v) return;
    var old = l.filter(function (i) { return i && /^articles\/[a-z0-9-]+\.html$/.test(i.p || '') && i.t && Date.now() - i.s > 18e5 && Date.now() - i.s < 60 * DAY; });
    var here = old.filter(function (i) { return i.p === path && i.o; })[0], same = null;
    if (here) Array.prototype.some.call(document.querySelectorAll('a.gy-hotel-name'), function (a) { if (a.textContent.trim() === here.o) { same = a; return true; } return false; });
    var other = old.filter(function (i) { return i.p !== path; });
    other = other.filter(function (i) { return key && i.c === key; })[0] || other[0];
    if (!same && !other) return;
    var box = el('aside', 'gy-again'), t = el('p', 'gy-again-p'), a = el('a');
    box.setAttribute('aria-label', 'Where you left off');
    if (same) {
      t.appendChild(document.createTextNode('Welcome back. Last time you opened '));
      a.href = same.href; a.target = '_blank'; a.rel = 'nofollow sponsored noopener'; a.setAttribute('data-pl', 'again'); a.textContent = here.o;
    } else {
      if (/^https:\/\/images\.pexels\.com\//.test(other.i || '')) {
        var im = el('img'); im.src = other.i.split('?')[0] + '?auto=compress&cs=tinysrgb&w=144&h=108&fit=crop'; im.alt = ''; im.width = 72; im.height = 54; box.appendChild(im);
      }
      t.appendChild(document.createTextNode('Pick up where you left off: '));
      a.href = '/' + other.p; a.textContent = other.t;
    }
    t.appendChild(a);
    if (!same && other.o) t.appendChild(document.createTextNode('. You had opened ' + other.o));
    t.appendChild(document.createTextNode('.'));
    box.appendChild(t); v.parentNode.insertBefore(box, v.nextSibling);
    var what = same ? 'item' : 'guide'; ga('again_view', { what: what });
    a.addEventListener('click', function () { ga('again_click', { what: what }); });
  }
  again();
  setTimeout(function () { if (document.visibilityState === 'visible') note(''); }, 12000);

  /* ---- dates that are not out yet */
  Array.prototype.forEach.call(document.querySelectorAll('[data-datewatch]'), function (box) {
    var name = box.getAttribute('data-name'), start = box.getAttribute('data-start');
    var d = add(day(start), -120), soon = add(today, 21); if (d < soon) d = soon;
    if (d >= day(start)) return;
    var b = el('button', 'gy-keep-alt', 'Remind me in my calendar to look again on ' + show(d)); b.type = 'button';
    b.addEventListener('click', function () {
      keep([{ d: d, k: 'dates', t: 'Are the dates out? ' + name.replace(/^the /, ''), u: link(path, 'dates'), n: 'We keep the dates on this guide up to date:' }], name + ' dates', WAY);
      ga('datewatch_calendar', { event: box.getAttribute('data-datewatch') });
    });
    box.appendChild(b); box.hidden = false;
  });
})();
