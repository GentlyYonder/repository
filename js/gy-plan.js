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
  var idx = {}, names = {}, JN = {};
  /* Japanese page (ja/plan.html): the same plan with Japanese words; guides open in Japanese where we have them */
  var JA = document.documentElement.lang === 'ja';
  var T = function (en, ja) { return JA ? ja : en; };
  var R = root.getAttribute('data-root') || '';
  var JAS = ' ' + (root.getAttribute('data-ja') || '') + ' ';
  var link = function (rel) {
    var m = /^articles\/([^/#]+)\.html(#.*)?$/.exec(rel);
    return R + (JA && m && JAS.indexOf(' ' + m[1] + ' ') >= 0 ? 'ja/' : '') + rel;
  };
  var nm = function (d) { return JA && JN[d.k] ? JN[d.k] : d.n; };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parse = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var add = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  var days = function (a, b) { return Math.round((parse(b) - parse(a)) / 864e5); };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var JDOW = ['日', '月', '火', '水', '木', '金', '土'];
  var nice = function (s, y) {
    var d = parse(s);
    if (JA) return (y ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日(' + JDOW[d.getDay()] + ')';
    return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + (y ? ' ' + d.getFullYear() : '');
  };
  var short = function (s) { var d = parse(s); return JA ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : d.getDate() + ' ' + MON[d.getMonth()]; };
  var md = function (s) { var p = s.split('-'); return JA ? (+p[0]) + '月' + (+p[1]) + '日' : +p[1] + ' ' + MON[+p[0] - 1]; };  /* MM-DD */
  var today = iso(new Date());
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TIER = JA ? { 4: '高級', 3: '快適', 2: 'お手頃', 1: '格安' } : { 4: 'Splurge', 3: 'Comfortable', 2: 'Good value', 1: 'Budget' };
  var REL = 'nofollow sponsored noopener';

  function ev(name, p) { if (window.gtag) gtag('event', name, p || {}); }

  /* the place box: type a name, pick from the list of places we cover */
  var input = form.elements.place, list = document.getElementById('gy-plan-places');
  function keyOf(v) {
    v = (v || '').trim().toLowerCase();
    if (idx[v]) return v;
    return names[v] || names['the ' + v] || names[v.replace(/\s*\(.*\)$/, '')] || null;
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
    return '<a class="gy-plan-card" href="' + esc(link(r[0])) + '">' + (r[2] ? '<img src="' + esc(r[2]) + '" alt="" loading="lazy" width="240" height="160">' : '') +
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
    var N = nm(d);
    var range = JA ? nice(p.in, true) + '〜' + nice(out_) : nice(p.in) + ' to ' + nice(out_, true);
    var label = T('Rates for ' + short(p.in) + ' to ' + short(out_), short(p.in) + '〜' + short(out_) + 'の料金を見る');
    var lead = days(today, p.in);
    var h = [];
    h.push('<section class="gy-plan-head"><p class="gy-plan-kicker">' + T('Your trip', 'あなたの旅') + '</p><h2>' + esc(N) + (d.c && !JA ? ', ' + esc(d.c) : '') + '</h2>' +
      '<p class="gy-plan-when">' + esc(range) + ' · ' + (JA ? n + '泊 · 大人' + p.a + '名' + (lead > 0 ? ' · あと' + lead + '日' : '')
        : n + (n === 1 ? ' night' : ' nights') + ' · ' + p.a + (p.a === 1 ? ' adult' : ' adults') + (lead > 0 ? ' · ' + lead + (lead === 1 ? ' day' : ' days') + ' away' : '')) + '</p>' +
      '<p class="gy-plan-tools"><a class="gy-plan-save" href="https://app.gentlyyonder.com/#/new?place=' + encodeURIComponent(p.p) + '&in=' + p.in + '&out=' + out_ + '">' + T('Save this trip in My trips', 'この旅をMy tripsに保存') + '</a> <button type="button" class="gy-plan-copy">' + T('Copy the link to this plan', 'このプランのリンクをコピー') + '</button> <a href="#gy-plan-form">' + T('Change place or dates', '行き先・日程を変える') + '</a></p></section>');

    /* 1. a room first: the guide's #1 pick, then two hotels in each area the guide compares */
    var s = [];
    if (d.pick && d.pick.h) {
      s.push('<div class="gy-plan-pick"><p class="gy-plan-pick-label">' + T('Our #1 pick in ' + esc(N), esc(N) + 'での一押し') + '</p><p class="gy-plan-pick-name">' + esc(d.pick.n) + '</p>' +
        '<a class="gy-plan-btn" href="' + esc(d.pick.h) + '" rel="' + REL + '" target="_blank" data-partner="booking" data-pl="plan_pick">' + esc(label) + '</a>' +
        '<p class="gy-plan-hold">' + T('Rates change daily. Free cancellation? Lock today’s rate and cancel before the deadline.', '料金は毎日変わります。無料キャンセルの宿なら、今日の料金で押さえて期限までに取り消せます。') + '</p></div>');
    }
    if (pl.areas && pl.areas.length) {
      s.push('<div class="gy-plan-areas">' + pl.areas.map(function (a) {
        return '<div class="gy-plan-area"><h4>' + esc(a.n) + '</h4>' + (a.w && !JA ? '<p class="gy-plan-for">For readers who ' + esc(a.w) + '.</p>' : '') +
          '<ul>' + a.h.map(function (x) { return hotel(x, label); }).join('') + '</ul>' +
          '<p class="gy-plan-more"><a href="' + esc(link(a.a)) + '">' + T('The area in our guide', 'ガイドでこのエリアを読む') + '</a></p></div>';
      }).join('') + '</div>');
    }
    if (pl.roam) s.push('<p class="gy-plan-roam"><a class="gy-plan-btn gy-plan-btn--out" href="' + esc(pl.roam) + '" rel="' + REL + '" target="_blank" data-partner="booking" data-pl="plan_roam">' + T('Every place to stay near the centre, for your dates', 'この日程で中心部の宿をすべて見る') + '</a></p>');
    if (d.stay && d.stay.length) s.push('<div class="gy-plan-cards">' + d.stay.slice(0, 4).map(function (r) { return card(r, ''); }).join('') + '</div>');
    if (s.length) h.push('<section><h3>' + T('1. Hold a room for these dates', '1. この日程で宿を押さえる') + '</h3>' + s.join('') + '</section>');

    /* 2. dated events that fall on, or near, the reader's nights */
    var on = [], near = [];
    (pl.ev || []).forEach(function (e) {
      var st = e[2] || e[3], en = e[3] || e[2];
      if (!st) return;
      if (st <= out_ && en >= p.in) on.push(e);
      else if (Math.min(Math.abs(days(p.in, en)), Math.abs(days(out_, st))) <= 21) near.push(e);
    });
    var evl = function (e) {
      return '<li><a href="' + esc(link('articles/' + e[0] + '.html')) + '">' + esc(e[1]) + '</a>' + (e[4] ? ': ' + esc(e[4]) : '') + (e[5] ? T(' (usual dates)', '（例年の日程）') : '') + '</li>';
    };
    var eh = '';
    if (on.length) eh += '<p>' + T('On during your stay:', '滞在中に開かれるもの：') + '</p><ul class="gy-plan-ev">' + on.map(evl).join('') + '</ul>';
    if (near.length) eh += '<p>' + T('Within three weeks of your dates:', '日程の前後3週間以内：') + '</p><ul class="gy-plan-ev">' + near.map(evl).join('') + '</ul>';
    if (!eh) eh = '<p>' + T('None of the dated events we cover in ' + esc(N) + ' falls on or near your dates.', 'この日程の前後に、' + esc(N) + 'で私たちが扱うイベントはありません。') + ' <a href="' + R + 'stay/events.html">' + T('All dated events we cover', 'イベントの一覧') + '</a></p>';

    /* cherry blossom: JMA's dates for the city's station, set against the reader's dates (plain arithmetic) */
    var sk = pl.sakura;
    if (sk && sk.fb) {
      var y = p.in.slice(0, 4), fb = y + '-' + sk.fb, gap = days(fb, p.in), gapEnd = days(fb, out_);
      var rel = gap <= 0 && gapEnd >= 0 ? T('Your stay includes the average full-bloom date.', '滞在中に平年の満開日が入っています。')
        : gap > 0 ? T('You arrive ' + gap + (gap === 1 ? ' day' : ' days') + ' after the average full-bloom date.', '到着は平年の満開日の' + gap + '日後です。')
        : T('You leave ' + (-gapEnd) + (gapEnd === -1 ? ' day' : ' days') + ' before the average full-bloom date.', '出発は平年の満開日の' + (-gapEnd) + '日前です。');
      eh += '<div class="gy-plan-sakura"><p>' + (JA
        ? '<strong>' + esc(N) + 'の桜。</strong>気象庁の平年値（1991〜2020年）' + (sk.sp ? '（' + esc(sk.sp) + '）' : '') + 'は、開花' + md(sk.ff) + '、満開' + md(sk.fb) + '。' + (sk.fb26 ? '2026年の満開は' + md(sk.fb26) + 'でした。' : '') + esc(rel)
        : '<strong>Cherry blossom in ' + esc(N) + '.</strong> The Japan Meteorological Agency’s average (1991–2020) ' + (sk.sp ? 'for its ' + esc(sk.sp) + ' sample tree ' : '') + 'is first flowers on ' + md(sk.ff) + ' and full bloom on ' + md(sk.fb) + '. ' + (sk.fb26 ? 'In 2026 full bloom came on ' + md(sk.fb26) + '. ' : '') + esc(rel)) +
        ' <a href="' + esc(sk.src) + '" rel="noopener nofollow" target="_blank">' + T('JMA', '気象庁') + '</a>' + T(', read ', '（確認日 ') + esc(sk.read) + T('.', '）') + '</p></div>';
    }
    h.push('<section><h3>' + T('2. What is on', '2. 開催されるもの') + '</h3>' + eh + '</section>');

    /* 3. tickets and tours sold by date */
    if (d.do && d.do.length) h.push('<section><h3>' + T('3. Book ahead: tickets and tours', '3. 先に買う：チケットとツアー') + '</h3><p>' + T('Timed tickets sell by date. Our comparisons set the sellers side by side, with the price we read and the date we read it.', '日時指定のチケットは日付ごとに売れていきます。比較ページでは、販売元ごとの料金と確認日を並べています。') + '</p><div class="gy-plan-cards">' + d.do.map(function (r) { return card(r, ''); }).join('') + '</div></section>');

    /* 4. getting there and around */
    if (pl.go && pl.go.length) h.push('<section><h3>' + T('4. Getting there and around', '4. 移動と通信') + '</h3><ul class="gy-plan-list">' + pl.go.map(function (r) { return '<li><a href="' + esc(link(r[0])) + '">' + esc(r[1]) + '</a></li>'; }).join('') + '</ul></section>');

    /* 5. the checked facts */
    if (pl.facts && pl.facts.length) h.push('<section><h3>' + T('5. Check before you go', '5. 出発前に確かめること') + '</h3><ul class="gy-plan-facts">' + pl.facts.map(function (f) {
      return '<li>' + esc(f[0]) + ' <span class="gy-plan-meta">' + T('Checked ', '確認日 ') + esc(f[3]) + T('.', '。') + (f[1] ? ' <a href="' + esc(f[1]) + '" rel="noopener nofollow" target="_blank">' + esc(f[2]) + '</a>' : '') + '</span></li>';
    }).join('') + '</ul><p class="gy-plan-meta">' + T('From our <a href="' + R + 'methodology.html">facts ledger</a>. Rules change: check the source before you travel.', '私たちの<a href="' + R + 'methodology.html">事実台帳</a>から（原文は英語）。規則は変わるので、出発前に出典を確かめてください。') + '</p></section>');

    /* 6. a timeline from today to the trip */
    var t = [];
    t.push([T('Today', '今日'), T('Hold a room with free cancellation, so the rate is yours while you plan.', '無料キャンセルの宿を押さえ、計画中も料金を確保する。')]);
    if (d.do && d.do.length) t.push([lead > 35 ? T('This month', '今月中') : T('Now', '今'), T('Buy timed tickets as soon as your date is on sale.', '日時指定のチケットは、日付が売り出されたらすぐ買う。')]);
    var sim = (pl.go || []).filter(function (r) { return r[2] === 'Connectivity'; })[0];
    if (sim) t.push([lead > 14 ? nice(add(p.in, -14)) : T('Before you fly', '出発前'), T('Set up an eSIM: ', 'eSIMを用意する：') + '<a href="' + esc(link(sim[0])) + '">' + esc(sim[1]) + '</a>']);
    if (pl.facts && pl.facts.length) t.push([lead > 7 ? nice(add(p.in, -7)) : T('Before you fly', '出発前'), T('Re-read the entry and tax rules above on their sources.', '上の入国・税のルールを出典で読み直す。')]);
    t.push([nice(p.in), T('Arrive in ' + esc(N) + '.', esc(N) + 'に到着。')]);
    h.push('<section><h3>' + T('6. Your timeline', '6. 出発までの流れ') + '</h3><ol class="gy-plan-time">' + t.map(function (x) { return '<li><strong>' + x[0] + '</strong> ' + x[1] + '</li>'; }).join('') + '</ol></section>');

    /* 7. near this place: the same dates there */
    if (d.near && d.near.length) h.push('<section><h3>' + T('Nearby: the same dates', '近くの街：同じ日程で') + '</h3><div class="gy-plan-near">' + d.near.map(function (x) {
      return '<a href="plan.html?p=' + esc(x[0]) + '&in=' + p.in + '&n=' + n + '&a=' + p.a + '">' + esc(JA && JN[x[0]] ? JN[x[0]] : x[1]) + ' <span>' + x[3] + ' km</span></a>';
    }).join('') + '</div></section>');
    if (d.more && d.more.length) h.push('<section><h3>' + T('More on ' + esc(N), esc(N) + 'のほかのガイド') + '</h3><div class="gy-plan-cards">' + d.more.slice(0, 4).map(function (r) { return card(r, ''); }).join('') + '</div><p><a href="' + esc(R + d.hub) + '">' + T('Every guide we have on ' + esc(N), esc(N) + 'のガイドをすべて見る') + '</a></p></section>');

    out.innerHTML = h.join('');
    out.hidden = false;
    root.classList.add('is-planned'); document.body.classList.add('gy-planned');  /* the plan first, the form under it */
    var cp = out.querySelector('.gy-plan-copy');
    if (cp) cp.addEventListener('click', function () {
      var u = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { cp.textContent = T('Link copied', 'コピーしました'); }, function () { prompt(T('Copy this link', 'このリンクをコピー'), u); });
      ev('plan_share', { place: p.p });
    });
    document.title = T(N + ', ' + nice(p.in) + ' to ' + nice(out_) + ': your trip plan', N + ' ' + nice(p.in) + '〜' + nice(out_) + 'の旅のプラン') + ' | Gently Yonder';
  }

  function go(p, push) {
    var d0 = p.in, k = p.p;
    p.n = Math.max(1, Math.min(30, +p.n || 4)); p.a = Math.max(1, Math.min(8, +p.a || 2));
    p.out = add(d0, p.n);
    if (push) history.replaceState(null, '', 'plan.html?p=' + k + '&in=' + d0 + '&n=' + p.n + '&a=' + p.a);
    fetch(R + 'data/places/' + k + '.json').then(function (r) { return r.json(); }).then(function (d) {
      stayDates({ p: k, in: d0, n: p.n, a: p.a });
      render(d, p);
      ev('plan_made', { place: k, nights: p.n, lead_days: days(today, d0) });
      if (push) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function () { out.hidden = false; out.innerHTML = '<p>' + T('We could not load that place. Try again, or pick it from <a href="' + R + 'places/index.html">every destination</a>.', '読み込めませんでした。もう一度試すか、<a href="' + R + 'places/index.html">行き先の一覧</a>から選んでください。') + '</p>'; });
  }

  form.elements['in'].min = today;
  Promise.all([fetch(R + 'data/places/index.json').then(function (r) { return r.json(); }),
               JA ? fetch(R + 'data/places/names-ja.json').then(function (r) { return r.json(); }).catch(function () { return {}; }) : Promise.resolve({})]).then(function (both) {
    var j = both[0]; JN = both[1];
    idx = j;
    var label_ = function (k) { return JA && JN[k] ? JN[k] + ' (' + j[k] + ')' : j[k]; };
    Object.keys(j).forEach(function (k) { names[j[k].toLowerCase()] = k; if (JN[k]) { names[JN[k]] = k; names[label_(k).toLowerCase()] = k; } });
    var ks = Object.keys(j).sort(function (a, b) { return (JA && !!JN[b]) - (JA && !!JN[a]) || j[a].localeCompare(j[b]); });
    list.innerHTML = ks.map(function (k) { return '<option value="' + esc(label_(k)) + '">'; }).join('');
    var q = new URLSearchParams(location.search), p = null;
    if (!q.get('p') && q.get('q')) {                /* from an article's planner box: a place typed by name */
      var kq = keyOf(q.get('q'));
      if (kq) q.set('p', kq); else { input.value = q.get('q'); document.getElementById('gy-plan-msg').textContent = T('Pick a place from the list: these are the places we have guides for.', '一覧から行き先を選んでください（ガイドのある場所です）。'); }
    }
    if (q.get('p') && idx[q.get('p')] && /^\d{4}-\d\d-\d\d$/.test(q.get('in') || '')) {
      p = { p: q.get('p'), in: q.get('in'), n: q.get('n'), a: q.get('a') };
    } else {
      try { p = JSON.parse(localStorage.getItem('gy_plan') || 'null'); } catch (e) {}
      if (q.get('p') && idx[q.get('p')]) { input.value = label_(q.get('p')); p = null; }
    }
    if (p && p.in >= today && idx[p.p]) {
      input.value = label_(p.p); form.elements['in'].value = p.in; form.elements.n.value = String(p.n); form.elements.a.value = String(p.a);
      go(p, !!q.get('q') || !q.get('a'));
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var k = keyOf(input.value), msg = document.getElementById('gy-plan-msg');
    msg.textContent = '';
    if (!k) { msg.textContent = T('Pick a place from the list: these are the places we have guides for.', '一覧から行き先を選んでください（ガイドのある場所です）。'); input.focus(); return; }
    var d0 = form.elements['in'].value;
    if (!d0 || d0 < today) { msg.textContent = T('Choose the day you arrive.', '到着日を選んでください。'); form.elements['in'].focus(); return; }
    go({ p: k, in: d0, n: form.elements.n.value, a: form.elements.a.value }, true);
  });
})();
