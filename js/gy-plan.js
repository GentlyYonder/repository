/* Trip planner (plan.html, operator 2026-12-20: "pick a place and dates, get a page for that trip").
   Everything shown comes from data/places/<key>.json, which ops/dest_hubs.py builds from our own guides and the
   facts ledger: the planner only sorts it by the reader's dates. The plan lives in the address (so it can be
   bookmarked or shared) and in this browser (localStorage gy_plan, sessionStorage gy_trip so every hotel button
   on the site opens these dates this visit). Nothing the reader types is sent anywhere; GA4 counts the place,
   the nights and how far ahead, as the hotel-map dates already do. */
(function () {
  var root = document.getElementById('gy-plan');
  if (!root) return;
  var form = document.getElementById('gy-plan-form');
  var out = document.getElementById('gy-plan-out');
  var idx = {}, names = {};
  var pad = function (n) { return ('0' + n).slice(-2); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parse = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var add = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  var days = function (a, b) { return Math.round((parse(b) - parse(a)) / 864e5); };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var nice = function (s, y) { var d = parse(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + (y ? ' ' + d.getFullYear() : ''); };
  var md = function (s) { var p = s.split('-'); return +p[1] + ' ' + MON[+p[0] - 1]; };  /* MM-DD */
  var today = iso(new Date());
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TIER = { 4: 'Splurge', 3: 'Comfortable', 2: 'Good value', 1: 'Budget' };
  var REL = 'nofollow sponsored noopener';

  function ev(name, p) { if (window.gtag) gtag('event', name, p || {}); }

  /* the place box: type a name, pick from the list of places we cover */
  var input = form.elements.place, list = document.getElementById('gy-plan-places');
  function keyOf(v) {
    v = (v || '').trim().toLowerCase();
    if (idx[v]) return v;
    return names[v] || names['the ' + v] || null;
  }

  function stayDates(p) {
    try { sessionStorage.setItem('gy_trip', JSON.stringify({ in: p.in, n: String(p.n), a: String(p.a) })); } catch (e) {}
    try { localStorage.setItem('gy_plan', JSON.stringify(p)); } catch (e) {}
    /* the homepage's "your place first" list (gy-reveal.js) */
    try {
      var L = JSON.parse(localStorage.getItem('gy_places') || '[]').filter(function (k) { return k !== p.p; });
      L.unshift(p.p); localStorage.setItem('gy_places', JSON.stringify(L.slice(0, 5)));
    } catch (e) {}
  }

  function card(r, root_) {
    return '<a class="gy-plan-card" href="' + esc(root_ + r[0]) + '">' + (r[2] ? '<img src="' + esc(r[2]) + '" alt="" loading="lazy" width="240" height="160">' : '') +
      '<span>' + esc(r[1]) + '</span></a>';
  }

  function hotel(h, label) {
    if (!h[2]) return '<li><strong>' + esc(h[0]) + '</strong> <span class="gy-plan-tier">' + (TIER[h[1]] || '') + '</span>' + (h[3] ? '<br><span class="gy-plan-why">' + esc(h[3]) + '</span>' : '') + '</li>';
    return '<li><strong>' + esc(h[0]) + '</strong> <span class="gy-plan-tier">' + (TIER[h[1]] || '') + '</span>' +
      (h[3] ? '<br><span class="gy-plan-why">' + esc(h[3]) + '</span>' : '') +
      '<br><a class="gy-plan-btn gy-plan-btn--out" href="' + esc(h[2]) + '" rel="' + REL + '" target="_blank" data-partner="booking" data-pl="plan_area">' + esc(label) + '</a></li>';
  }

  function render(d, p) {
    var pl = d.plan || {}, out_ = p.out, n = p.n;
    var range = nice(p.in) + ' to ' + nice(out_, true);
    var label = 'Rates for ' + nice(p.in).replace(/^\w+ /, '') + ' to ' + nice(out_).replace(/^\w+ /, '');
    var lead = days(today, p.in);
    var h = [];
    h.push('<section class="gy-plan-head"><p class="gy-plan-kicker">Your trip</p><h2>' + esc(d.n) + (d.c ? ', ' + esc(d.c) : '') + '</h2>' +
      '<p class="gy-plan-when">' + esc(range) + ' · ' + n + (n === 1 ? ' night' : ' nights') + ' · ' + p.a + (p.a === 1 ? ' adult' : ' adults') +
      (lead > 0 ? ' · ' + lead + (lead === 1 ? ' day' : ' days') + ' away' : '') + '</p>' +
      '<p class="gy-plan-tools"><button type="button" class="gy-plan-copy">Copy the link to this plan</button> <a href="#gy-plan-form">Change place or dates</a></p></section>');

    /* 1. a room first: the guide's #1 pick, then two hotels in each area the guide compares */
    var s = [];
    if (d.pick && d.pick.h) {
      s.push('<div class="gy-plan-pick"><p class="gy-plan-pick-label">Our #1 pick in ' + esc(d.n) + '</p><p class="gy-plan-pick-name">' + esc(d.pick.n) + '</p>' +
        '<a class="gy-plan-btn" href="' + esc(d.pick.h) + '" rel="' + REL + '" target="_blank" data-partner="booking" data-pl="plan_pick">' + esc(label) + '</a>' +
        '<p class="gy-plan-hold">Rates change daily. Free cancellation? Lock today’s rate and cancel before the deadline.</p></div>');
    }
    if (pl.areas && pl.areas.length) {
      s.push('<div class="gy-plan-areas">' + pl.areas.map(function (a) {
        return '<div class="gy-plan-area"><h4>' + esc(a.n) + '</h4>' + (a.w ? '<p class="gy-plan-for">For readers who ' + esc(a.w) + '.</p>' : '') +
          '<ul>' + a.h.map(function (x) { return hotel(x, label); }).join('') + '</ul>' +
          '<p class="gy-plan-more"><a href="' + esc(a.a) + '">The area in our guide</a></p></div>';
      }).join('') + '</div>');
    }
    if (pl.roam) s.push('<p class="gy-plan-roam"><a class="gy-plan-btn gy-plan-btn--out" href="' + esc(pl.roam) + '" rel="' + REL + '" target="_blank" data-partner="booking" data-pl="plan_roam">Every place to stay near the centre, for your dates</a></p>');
    if (d.stay && d.stay.length) s.push('<div class="gy-plan-cards">' + d.stay.slice(0, 4).map(function (r) { return card(r, ''); }).join('') + '</div>');
    if (s.length) h.push('<section><h3>1. Hold a room for these dates</h3>' + s.join('') + '</section>');

    /* 2. dated events that fall on, or near, the reader's nights */
    var on = [], near = [];
    (pl.ev || []).forEach(function (e) {
      var st = e[2] || e[3], en = e[3] || e[2];
      if (!st) return;
      if (st <= out_ && en >= p.in) on.push(e);
      else if (Math.min(Math.abs(days(p.in, en)), Math.abs(days(out_, st))) <= 21) near.push(e);
    });
    var evl = function (e) {
      return '<li><a href="articles/' + esc(e[0]) + '.html">' + esc(e[1]) + '</a>' + (e[4] ? ': ' + esc(e[4]) : '') + (e[5] ? ' (usual dates)' : '') + '</li>';
    };
    var eh = '';
    if (on.length) eh += '<p>On during your stay:</p><ul class="gy-plan-ev">' + on.map(evl).join('') + '</ul>';
    if (near.length) eh += '<p>Within three weeks of your dates:</p><ul class="gy-plan-ev">' + near.map(evl).join('') + '</ul>';
    if (!eh) eh = '<p>None of the dated events we cover in ' + esc(d.n) + ' falls on or near your dates. <a href="stay/events.html">All dated events we cover</a>.</p>';

    /* cherry blossom: JMA's dates for the city's station, set against the reader's dates (plain arithmetic) */
    var sk = pl.sakura;
    if (sk && sk.fb) {
      var y = p.in.slice(0, 4), fb = y + '-' + sk.fb, gap = days(fb, p.in), gapEnd = days(fb, out_);
      var rel = gap <= 0 && gapEnd >= 0 ? 'Your stay includes the average full-bloom date.'
        : gap > 0 ? 'You arrive ' + gap + (gap === 1 ? ' day' : ' days') + ' after the average full-bloom date.'
        : 'You leave ' + (-gapEnd) + (gapEnd === -1 ? ' day' : ' days') + ' before the average full-bloom date.';
      eh += '<div class="gy-plan-sakura"><p><strong>Cherry blossom in ' + esc(d.n) + '.</strong> The Japan Meteorological Agency’s average (1991–2020) ' +
        (sk.sp ? 'for its ' + esc(sk.sp) + ' sample tree ' : '') + 'is first flowers on ' + md(sk.ff) + ' and full bloom on ' + md(sk.fb) + '. ' +
        (sk.fb26 ? 'In 2026 full bloom came on ' + md(sk.fb26) + '. ' : '') + esc(rel) +
        ' <a href="' + esc(sk.src) + '" rel="noopener nofollow" target="_blank">JMA</a>, read ' + esc(sk.read) + '.</p></div>';
    }
    h.push('<section><h3>2. What is on</h3>' + eh + '</section>');

    /* 3. tickets and tours sold by date */
    if (d.do && d.do.length) h.push('<section><h3>3. Book ahead: tickets and tours</h3><p>Timed tickets sell by date. Our comparisons set the sellers side by side, with the price we read and the date we read it.</p><div class="gy-plan-cards">' + d.do.map(function (r) { return card(r, ''); }).join('') + '</div></section>');

    /* 4. getting there and around */
    if (pl.go && pl.go.length) h.push('<section><h3>4. Getting there and around</h3><ul class="gy-plan-list">' + pl.go.map(function (r) { return '<li><a href="' + esc(r[0]) + '">' + esc(r[1]) + '</a></li>'; }).join('') + '</ul></section>');

    /* 5. the checked facts */
    if (pl.facts && pl.facts.length) h.push('<section><h3>5. Check before you go</h3><ul class="gy-plan-facts">' + pl.facts.map(function (f) {
      return '<li>' + esc(f[0]) + ' <span class="gy-plan-meta">Checked ' + esc(f[3]) + '.' + (f[1] ? ' <a href="' + esc(f[1]) + '" rel="noopener nofollow" target="_blank">' + esc(f[2]) + '</a>' : '') + '</span></li>';
    }).join('') + '</ul><p class="gy-plan-meta">From our <a href="methodology.html">facts ledger</a>. Rules change: check the source before you travel.</p></section>');

    /* 6. a timeline from today to the trip */
    var t = [];
    t.push(['Today', 'Hold a room with free cancellation, so the rate is yours while you plan.']);
    if (d.do && d.do.length) t.push([lead > 35 ? 'This month' : 'Now', 'Buy timed tickets as soon as your date is on sale.']);
    var sim = (pl.go || []).filter(function (r) { return r[2] === 'Connectivity'; })[0];
    if (sim) t.push([lead > 14 ? nice(add(p.in, -14)) : 'Before you fly', 'Set up an eSIM: <a href="' + esc(sim[0]) + '">' + esc(sim[1]) + '</a>.']);
    if (pl.facts && pl.facts.length) t.push([lead > 7 ? nice(add(p.in, -7)) : 'Before you fly', 'Re-read the entry and tax rules above on their sources.']);
    t.push([nice(p.in), 'Arrive in ' + esc(d.n) + '.']);
    h.push('<section><h3>6. Your timeline</h3><ol class="gy-plan-time">' + t.map(function (x) { return '<li><strong>' + x[0] + '</strong> ' + x[1] + '</li>'; }).join('') + '</ol></section>');

    /* 7. near this place: the same dates there */
    if (d.near && d.near.length) h.push('<section><h3>Nearby: the same dates</h3><div class="gy-plan-near">' + d.near.map(function (x) {
      return '<a href="plan.html?p=' + esc(x[0]) + '&in=' + p.in + '&n=' + n + '&a=' + p.a + '">' + esc(x[1]) + ' <span>' + x[3] + ' km</span></a>';
    }).join('') + '</div></section>');
    if (d.more && d.more.length) h.push('<section><h3>More on ' + esc(d.n) + '</h3><div class="gy-plan-cards">' + d.more.slice(0, 4).map(function (r) { return card(r, ''); }).join('') + '</div><p><a href="' + esc(d.hub) + '">Every guide we have on ' + esc(d.n) + '</a></p></section>');

    out.innerHTML = h.join('');
    out.hidden = false;
    root.classList.add('is-planned'); document.body.classList.add('gy-planned');  /* the plan first, the form under it */
    var cp = out.querySelector('.gy-plan-copy');
    if (cp) cp.addEventListener('click', function () {
      var u = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { cp.textContent = 'Link copied'; }, function () { prompt('Copy this link', u); });
      ev('plan_share', { place: p.p });
    });
    document.title = d.n + ', ' + nice(p.in) + ' to ' + nice(out_) + ': your trip plan | Gently Yonder';
  }

  function go(p, push) {
    var d0 = p.in, k = p.p;
    p.n = Math.max(1, Math.min(30, +p.n || 4)); p.a = Math.max(1, Math.min(8, +p.a || 2));
    p.out = add(d0, p.n);
    if (push) history.replaceState(null, '', 'plan.html?p=' + k + '&in=' + d0 + '&n=' + p.n + '&a=' + p.a);
    fetch('data/places/' + k + '.json').then(function (r) { return r.json(); }).then(function (d) {
      stayDates({ p: k, in: d0, n: p.n, a: p.a });
      render(d, p);
      ev('plan_made', { place: k, nights: p.n, lead_days: days(today, d0) });
      if (push) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function () { out.hidden = false; out.innerHTML = '<p>We could not load that place. Try again, or pick it from <a href="places/index.html">every destination</a>.</p>'; });
  }

  form.elements['in'].min = today;
  fetch('data/places/index.json').then(function (r) { return r.json(); }).then(function (j) {
    idx = j;
    list.innerHTML = Object.keys(j).sort(function (a, b) { return j[a].localeCompare(j[b]); }).map(function (k) {
      names[j[k].toLowerCase()] = k; return '<option value="' + esc(j[k]) + '">';
    }).join('');
    var q = new URLSearchParams(location.search), p = null;
    if (!q.get('p') && q.get('q')) {                /* from an article's planner box: a place typed by name */
      var kq = keyOf(q.get('q'));
      if (kq) q.set('p', kq); else { input.value = q.get('q'); document.getElementById('gy-plan-msg').textContent = 'Pick a place from the list: these are the places we have guides for.'; }
    }
    if (q.get('p') && idx[q.get('p')] && /^\d{4}-\d\d-\d\d$/.test(q.get('in') || '')) {
      p = { p: q.get('p'), in: q.get('in'), n: q.get('n'), a: q.get('a') };
    } else {
      try { p = JSON.parse(localStorage.getItem('gy_plan') || 'null'); } catch (e) {}
      if (q.get('p') && idx[q.get('p')]) { input.value = idx[q.get('p')]; p = null; }
    }
    if (p && p.in >= today && idx[p.p]) {
      input.value = idx[p.p]; form.elements['in'].value = p.in; form.elements.n.value = String(p.n); form.elements.a.value = String(p.a);
      go(p, !!q.get('q') || !q.get('a'));
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var k = keyOf(input.value), msg = document.getElementById('gy-plan-msg');
    msg.textContent = '';
    if (!k) { msg.textContent = 'Pick a place from the list: these are the places we have guides for.'; input.focus(); return; }
    var d0 = form.elements['in'].value;
    if (!d0 || d0 < today) { msg.textContent = 'Choose the day you arrive.'; form.elements['in'].focus(); return; }
    go({ p: k, in: d0, n: form.elements.n.value, a: form.elements.a.value }, true);
  });
})();
