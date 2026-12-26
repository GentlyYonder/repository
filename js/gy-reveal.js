/* Our CJ Booking.com North America deep link (advertiser 7864295, evergreen link 17293132; operator, 2026-12-14).
   Hotel links to one Booking.com property are sent through it at click time. Set to '' to switch it off. */
var GY_CJ_BOOKING = 'https://www.jdoqocy.com/click-101769790-17293132';
/* Booking.com United Kingdom on CJ (advertiser 4297311, joined 2026-12-15, 4% of a completed stay): readers whose
   browser is set to a UK time zone go through the UK programme instead. Only the time zone is read. */
var GY_CJ_BOOKING_UK = 'https://www.jdoqocy.com/click-101769790-12657360';
window.gyUK = function () {
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  return /^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/.test(tz);
};
/* Booking.com APAC on CJ (advertiser 7854081, evergreen link 17293139, 4%; operator 2026-12-20): readers whose browser is set
   to an Asia-Pacific time zone go through the APAC programme. Only the time zone is read, as for the UK. */
var GY_CJ_BOOKING_APAC = 'https://www.jdoqocy.com/click-101769790-17293139';
window.gyAPAC = function () {
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  return /^(Australia\/|Asia\/(Tokyo|Seoul|Pyongyang|Shanghai|Chongqing|Harbin|Urumqi|Hong_Kong|Macau|Taipei|Singapore|Kuala_Lumpur|Kuching|Bangkok|Ho_Chi_Minh|Saigon|Hanoi|Phnom_Penh|Vientiane|Yangon|Rangoon|Manila|Jakarta|Makassar|Jayapura|Pontianak|Brunei|Dili|Kolkata|Calcutta|Colombo|Kathmandu|Katmandu|Dhaka|Thimphu|Karachi|Ulaanbaatar)$|Pacific\/(Auckland|Chatham|Fiji|Guam|Saipan|Port_Moresby|Noumea|Tahiti|Efate|Apia|Tongatapu|Palau|Majuro|Honiara)$|Indian\/Maldives$)/.test(tz);
};
/* Translated editions (ops/i18n.py): on a page whose <html lang> is ja, the strings this script writes are Japanese. */
window.gyJa = document.documentElement.lang === 'ja';
window.gyT = function (en, ja) { return window.gyJa && ja ? ja : en; };
/* The reader's currency (operator 2026-12-14: "I am in Japan and everything is in dollars"). Read from the browser's
   time zone only; nothing is sent but the currency code a widget gets. Only codes tested in each widget are used
   (Vio, Viator and Klook showed yen; 12Go stays in dollars and Omio's European trains in euros). */
window.gyCur = window.gyCur || function () {
  if (window.gyCur.v) return window.gyCur.v;
  window.gyCur.v = (function () {
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (tz === 'Asia/Tokyo') return 'JPY';
  if (/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/.test(tz)) return 'GBP';
  if (/^Australia\//.test(tz)) return 'AUD';
  if (/^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Swift_Current|Dawson_Creek|Fort_Nelson)$/.test(tz)) return 'CAD';
  if (/^Europe\/(Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Dublin|Helsinki|Athens|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta|Monaco|Andorra|San_Marino|Vatican|Busingen)$|^Atlantic\/(Canary|Madeira|Azores)$/.test(tz)) return 'EUR';
  return 'USD';
  })();
  return window.gyCur.v;
};
/* Prices in the lines under the title (.gy-px, ops/add_gist.py) and on ticket and tour guides, shown in the reader's currency (operator 2026-12-26:
   dollars and euros stood side by side). European Central Bank rates from /data/fx.json (ops/fx_rates.py); older than 45 days, nothing changes. */
document.addEventListener('DOMContentLoaded', function () {
  var px = document.querySelectorAll('.gy-gist .gy-px'), cur = window.gyCur(), sell = /\/where-to-b(uy|ook)-/.test(location.pathname);
  var other = [].some.call(px, function (e) { return e.getAttribute('data-c') !== cur; });
  if (!window.fetch || (!other && !sell)) return;
  fetch('/data/fx.json').then(function (r) { return r.json(); }).then(function (fx) {
    var R = fx.rates || {}, SIGN = { JPY: '¥', GBP: '£', EUR: '€', AUD: 'A$', CAD: 'C$', USD: 'US$' };
    if (!R[cur] || Date.now() - Date.parse(fx.date) > 45 * 864e5) return;
    function show(v, c) {
      if (!R[c] || c === cur || !(v > 0)) return '';
      var x = v / R[c] * R[cur];
      x = cur === 'JPY' ? Math.round(x / (x < 1000 ? 1 : 10)) * (x < 1000 ? 1 : 10) : x < 20 ? Math.round(x * 10) / 10 : Math.round(x);
      return SIGN[cur] + x.toLocaleString('en-US');
    }
    [].forEach.call(px, function (e) {
      var t = show(parseFloat(e.getAttribute('data-v')), e.getAttribute('data-c'));
      if (t) { e.title = e.textContent.trim(); e.textContent = gyT('about ', '約') + t; }
    });
    if (!sell) return;
    /* the short answer and the price table keep the seller's own price, with ours beside it in small type */
    var CODE = { '$': 'USD', 'US$': 'USD', 'CA$': 'CAD', 'C$': 'CAD', 'A$': 'AUD', 'AU$': 'AUD', 'NZ$': 'NZD', 'HK$': 'HKD', 'S$': 'SGD', '€': 'EUR', '£': 'GBP', '฿': 'THB', '₩': 'KRW', '₹': 'INR' };
    var tabs = [].slice.call(document.querySelectorAll('.article table')).filter(function (t) { return !t.closest('.gy-verdict') && /[$€£฿₩₹]\s?\d/.test(t.textContent); }).slice(0, 3), n = 0;
    tabs.forEach(function (t) {
      [].forEach.call(t.querySelectorAll('td'), function (td) {
        var w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT), k, m;
        while ((k = w.nextNode())) {
          m = /(?:^|[^A-Za-z$€£฿₩₹])((?:US|CA|C|AU|A|NZ|HK|S)?\$|[€£฿₩₹]) ?(\d[\d,]*(?:\.\d\d)?)/.exec(k.data);
          if (!m) continue;
          var a = show(parseFloat(m[2].replace(/,/g, '')), CODE[m[1]]);
          if (!a) return;
          var i = m.index + m[0].length, e = document.createElement('span');
          e.className = 'gy-fx'; e.textContent = ' ≈ ' + a;
          k.parentNode.insertBefore(e, k.splitText(i)); n++;
          return;   /* the first price of a cell is the one the row is about */
        }
      });
    });
    /* the verdict's own price */
    var vt = document.querySelector('.gy-verdict-text'), vw = vt && document.createTreeWalker(vt, NodeFilter.SHOW_TEXT), vk, vm;
    while (vw && (vk = vw.nextNode())) {
      vm = /(?:^|[^A-Za-z$€£฿₩₹])((?:US|CA|C|AU|A|NZ|HK|S)?\$|[€£฿₩₹]) ?(\d[\d,]*(?:\.\d\d)?)/.exec(vk.data);
      var va = vm && show(parseFloat(vm[2].replace(/,/g, '')), CODE[vm[1]]);
      if (!va) continue;
      var ve = document.createElement('span'); ve.className = 'gy-fx'; ve.textContent = ' ≈ ' + va;
      vk.parentNode.insertBefore(ve, vk.splitText(vm.index + vm[0].length)); break;
    }
    if (n && tabs[0]) {
      var p = document.createElement('p'), d = new Date(fx.date + 'T12:00:00');
      p.className = 'gy-fx-note';
      p.textContent = gyT('≈ is our conversion at the European Central Bank rate of ' + d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'long' }) + '. You pay the price the seller shows.', '≈は欧州中央銀行のレートで換算した目安です。支払額は販売元の表示どおりです。');
      (tabs[0].closest('.table-scroll') || tabs[0]).insertAdjacentElement('afterend', p);
    }
  }).catch(function () {});
});
/* widgets that take the reader's currency: their query keeps its own case (Viator wants lower case) */
window.gyCurQuery = function (w, q) {
  if (!/^(vio|viator|klook|discovercars)$/.test(w || '')) return q;
  return q.replace(/(^|&)currency=([A-Za-z]{3})/, function (m, pre, c) {
    var cur = gyCur();
    return pre + 'currency=' + (c === c.toLowerCase() ? cur.toLowerCase() : cur);
  });
};

/* The reader's trip, kept in this browser only (privacy.html, section 6): the destination,
   the departure date and the jobs marked done, so the next visit can show the next job. */
window.gySaveTrip = function (box, dep) {
  var keys = ['city', 'page', 'stay', 'ins', 'esim', 'pack'], t = { dep: dep, done: [] };
  keys.forEach(function (k) { t[k] = box.getAttribute('data-' + k); });
  try {
    var old = JSON.parse(localStorage.getItem('gy_my_trip') || 'null');
    if (old && old.city === t.city && old.dep === t.dep) t.done = old.done || [];
    localStorage.setItem('gy_my_trip', JSON.stringify(t));
  } catch (e) {}
};

/* Gently Yonder — scroll reveal (dependency-free, fail-safe).
   Fades content blocks in as they enter the viewport. Design rules:
   - Elements already in the first viewport are never hidden.
   - A sentinel verifies IntersectionObserver actually fires in this
     environment; if it doesn't within 1.5s, everything is revealed.
   - prefers-reduced-motion disables the effect entirely (CSS also guards). */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  var candidates = document.querySelectorAll(
    "main h2, .article-figure, .tip-box, .product-card, .faq details, .related-articles, .prep-table"
  );
  if (!candidates.length) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("gy-in");
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px", threshold: 0 });

  var hidden = [];
  candidates.forEach(function (el) {
    // Skip the homepage's own data-reveal system.
    if (el.closest("[data-reveal]")) return;
    // Never hide anything the visitor can already see.
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    el.classList.add("gy-reveal");
    hidden.push(el);
    io.observe(el);
  });
  if (!hidden.length) return;

  // Sentinel: the root element always intersects, so a working observer
  // fires immediately. If it hasn't fired in 1.5s, fail open.
  var ioAlive = false;
  var sentinel = new IntersectionObserver(function () {
    ioAlive = true;
    sentinel.disconnect();
  });
  sentinel.observe(document.documentElement);
  setTimeout(function () {
    if (!ioAlive) {
      hidden.forEach(function (el) { el.classList.add("gy-in"); });
      io.disconnect();
      sentinel.disconnect();
    }
  }, 1500);
})();

/* World map — hover/focus tooltip and the close-up toggle (progressive enhancement) */
(function () {
  var wrap = document.querySelector('.apac-map-wrap');
  if (!wrap) return;
  var tip = wrap.querySelector('.apac-tooltip');
  if (!tip) return;
  var nameEl = tip.querySelector('.apac-tt-name');
  var metaEl = tip.querySelector('.apac-tt-meta');
  function show(node) {
    var r = node.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    nameEl.textContent = node.getAttribute('data-country');
    metaEl.textContent = node.getAttribute('data-meta') ||
      (node.getAttribute('data-guides') + ' guides · ' + node.getAttribute('data-cities'));
    tip.style.left = (r.left - w.left + r.width / 2) + 'px';
    tip.style.top  = (r.top - w.top) + 'px';
    tip.hidden = false;
  }
  function hide() { tip.hidden = true; }
  /* World / close-up: the same drawing, re-framed (no animation) */
  var svg = wrap.querySelector('svg');
  wrap.querySelectorAll('.wmap-view').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var view = btn.getAttribute('data-view');
      var narrow = view === 'apac' && window.matchMedia('(max-width: 640px)').matches &&
                   wrap.hasAttribute('data-apac-narrow');
      svg.setAttribute('viewBox', wrap.getAttribute(view !== 'apac' ? 'data-world'
                                                     : narrow ? 'data-apac-narrow' : 'data-apac'));
      wrap.classList.toggle('is-apac', view === 'apac');
      wrap.classList.toggle('is-narrow', narrow);
      wrap.querySelectorAll('.wmap-view').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      hide();
      if (window.gtag) gtag('event', 'map_view', { view: view });
    });
  });
  wrap.querySelectorAll('.apac-node, .wmap-c').forEach(function (node) {
    node.addEventListener('mouseenter', function () { show(node); });
    node.addEventListener('mouseleave', hide);
    node.addEventListener('focus', function () { show(node); });
    node.addEventListener('blur', hide);
    node.addEventListener('click', function () {
      if (window.gtag) gtag('event', 'map_country_click', { country: node.getAttribute('data-country') || '' });
    });
  });
  document.querySelectorAll('.apac-legend .apac-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var n = chip.querySelector('.apac-chip-name');
      if (window.gtag) gtag('event', 'map_country_click', { country: n ? n.textContent : '', via: 'legend' });
    });
  });
})();

/* Hotel route test h1 (operator 2026-12-22, 8 days: until 30 Dec 2026 15:00 JST). CJ's Booking.com programmes gave 1
   booking from 89 hotel clicks in 14-22 Dec, against about 7 in 100 through Stay22 before, so the same hotel links are
   split between the two routes for the same days and pages. Both open the same Booking.com page on the reader's dates.
   Each browser is put on one route once, at random, and keeps it (localStorage gy_ab, key h1: c = CJ, s = Stay22), so a
   reader who comes back books through the route their first click used. Only links CJ would take are split
   (gyHotelArm.s22 marks a Stay22-arm click for the campaign suffix _abs22 and the GA4 partner stay22-ab); after the
   end date every reader goes through CJ again. Readout: GA4 affiliate_click booking-cj* vs stay22-ab*, CJ sales without
   app_trips sids vs Stay22 bookings whose campaign ends in _abs22. */
var GY_HOTEL_AB_END = Date.UTC(2026, 11, 30, 6);
function gyHotelArm() {
  gyHotelArm.s22 = false;
  if (Date.now() >= GY_HOTEL_AB_END) return 'c';
  var arm = gyHotelArm.pick();
  gyHotelArm.s22 = arm === 's';
  return arm;
}
gyHotelArm.pick = function () {
  var st = {};
  try { st = JSON.parse(localStorage.getItem('gy_ab') || '{}') || {}; } catch (e) {}
  if (st.h1 !== 'c' && st.h1 !== 's') {
    st.h1 = Math.random() < 0.5 ? 'c' : 's';
    try { localStorage.setItem('gy_ab', JSON.stringify(st)); } catch (e) { return 'c'; }  /* no storage: no test */
  }
  return st.h1;
};
/* Event organisers (event-organisers.html, 2026-12-26): a visitor who follows an organiser's link (?ref=code) carries that code for this visit
   only (sessionStorage), and it stands in front of the sub-id of every partner link, so the organiser's share can be read in the
   partners' own reports. Nothing about the reader is kept or sent. */
(function () {
  var m = location.search.match(/[?&]ref=([a-z0-9-]{2,20})(?:&|$)/);
  if (!m) return;
  try { sessionStorage.setItem('gy_ref', m[1]); } catch (e) {}
  if (window.gtag) gtag('event', 'ref_visit', { page: location.pathname, target: m[1] });
})();
window.gyRefPre = function () {
  var r = '';
  try { r = sessionStorage.getItem('gy_ref') || ''; } catch (e) {}
  return /^[a-z0-9-]{2,20}$/.test(r) ? 'r_' + r + '__' : '';
};
/* Revenue-funnel instrumentation: affiliate + newsletter clicks (aggregate only) */
(function () {
  function placementOf(a) {
    return a.getAttribute('data-pl') ? a.getAttribute('data-pl')
      : a.closest('.gy-verdict') ? 'verdict'
      : a.classList.contains('gy-hotel-name') ? 'hotelname'
      : a.closest('.gy-sbtn') ? 'photobtn'
      : a.closest('.gy-esim-plans') ? 'plans'
      : a.closest('table') ? 'table'
      : a.closest('.gy-section-link') ? 'section'
      : a.closest('.gy-pick') ? 'pick'
      : a.closest('.gy-rates') ? 'hotel'
      : a.closest('.gy-city-rates') ? 'city'
      : a.closest('.gy-quick-picks') ? 'quickpick'
      : a.closest('.gy-globe') ? 'globe'
      : a.closest('.gy-promo') ? 'promo'
      : a.closest('.gy-aff-bar') ? 'stickybar'
      : a.closest('.gy-finder') ? 'finder'
      : a.closest('.gy-widget, .gy-cta') ? 'widget'
      : 'prose';
  }
  function onClick(e) {
    if (!e.target.closest) return;
    if (e.type === 'auxclick' && e.button !== 1) return;   /* middle click opens a tab too */
    /* by rel, or by partner host: a partner link whose rel was forgotten must still be tagged and counted */
    var a = e.target.closest('a[rel~="sponsored"], a[href*="tpx.lu/"], a[href*="stay22.com/allez/"], a[href*=".sjv.io/"], a[href*=".pxf.io/"], a[href*="go.ubigi.com/"]');
    if (a) {
      var partner = a.getAttribute('data-partner') || '';
      if (!partner) try { partner = new URL(a.href).hostname.replace(/^www\./, ''); } catch (err) {}
      /* Which placement earned the click: the verdict box, a table, the link
       * under a partner heading, a widget, or ordinary prose. Tells us whether
       * the answer-first layout (add_aeo.py) converts better than the old
       * end-of-article links. */
      var placement = placementOf(a);
      /* Travelpayouts short links take ?sub_id= (letters, digits, _), and its
       * dashboard then splits clicks and bookings by it: which page and which
       * placement. It is added only on a real click, so a link a crawler
       * follows arrives without one, and untagged clicks are the bots. */
      gyHotelArm.s22 = false;
      try {
        var u = new URL(a.href);
        var page = gyRefPre() + (location.pathname.replace(/^\/(articles\/)?/, '').replace(/(\/index)?\.html$|\/$/, '') || 'home');
        if (/(^|\.)(tpx\.lu|tp\.st|tp\.media)$/.test(u.hostname) && !u.searchParams.has('sub_id')) {
          u.searchParams.set('sub_id', (page + '__' + placement).replace(/[^A-Za-z0-9]+/g, '_'));
          a.href = u.toString();
        } else if (/(^|\.)sjv\.io$|^go\.ubigi\.com$/.test(u.hostname) && !u.searchParams.has('subId1')) {
          /* Impact (Holafly, Ubigi) reports subId1-3; it wants letters and digits only */
          u.searchParams.set('subId1', page.replace(/[^A-Za-z0-9]+/g, ''));
          u.searchParams.set('subId2', placement);
          a.href = u.toString();
        } else if (/(^|\.)(jdoqocy\.com|anrdoezrs\.net|dpbolvw\.net|tkqlhce\.com|kqzyfj\.com)$/.test(u.hostname)) {
          /* CJ (Agoda UK, Undercover Tourist) reports clicks and sales by sid */
          u.searchParams.set('sid', (page + '__' + placement).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 64));
          var ag = a.getAttribute('data-partner') === 'agoda' && a.getAttribute('data-agoda');
          var sd = ag && window.gyStayDates && gyStayDates();
          if (sd) {
            var d = new URL(ag), n = Math.round((new Date(sd.out) - new Date(sd.in)) / 864e5);
            if (n > 0) {
              d.searchParams.set('checkIn', sd.in); d.searchParams.set('los', n);
              d.searchParams.set('adults', sd.a || 2); d.searchParams.set('rooms', 1);
              u.searchParams.set('url', d.toString());
            }
          }
          a.href = u.toString();
        } else if (GY_CJ_BOOKING && /(^|\.)stay22\.com$/.test(u.hostname)
                   /* Stay22's LetMeAllez script takes over the links it stamped when the page loaded (sid22 / lmaID in the
                      address): on the click it opens its own copy of the Stay22 link, and once the address is a CJ one it
                      rebuilds it from the CJ link with our sid glued into the Booking.com address, which Booking.com answers
                      with a 404 (a second tap on the same button, found 2026-12-20). Those links stay on Stay22, as they did
                      before 2026-12-14; CJ takes the links the script does not manage (hold cards built after load, and
                      browsers that block the script). */
                   && (a.getAttribute('data-pl') === 'hold_card' || !(u.searchParams.has('sid22') || u.searchParams.has('lmaID')))
                   && ((u.pathname === '/allez/booking' && /^https:\/\/www\.booking\.com\/hotel\//.test(u.searchParams.get('link') || ''))
                       || (u.pathname === '/allez/roam' && u.searchParams.get('lat') && u.searchParams.get('lng')))
                   && gyHotelArm() !== 's') {
          /* Booking.com through CJ (operator, 2026-12-14): a link to one hotel's Booking.com page goes through our
             own CJ Booking.com programme (4% of a completed stay, credited within the click's session), so every
             stay counts toward the volume Booking.com sets for its Demand API. The programme takes readers from
             any country. The embedded hotel maps stay on Stay22. The reader's dates (or the event's nights) travel
             with the link, as they do through Stay22. */
          /* an area link ("stay around Piazza Maggiore", "hotels around the Convention Center") opens Booking.com's
             list of places to stay nearest that point, closest first; a hotel link opens that hotel's page */
          var bu = u.pathname === '/allez/roam'
            ? new URL('https://www.booking.com/searchresults.html?dest_type=latlong&order=distance_from_search&latitude='
                      + encodeURIComponent(u.searchParams.get('lat')) + '&longitude=' + encodeURIComponent(u.searchParams.get('lng')))
            : new URL(u.searchParams.get('link'));
          var sb = window.gyStayDates && gyStayDates();
          var ci = sb && (sb.own || !u.searchParams.has('checkin')) ? sb.in : u.searchParams.get('checkin');
          var co = sb && (sb.own || !u.searchParams.has('checkin')) ? sb.out : u.searchParams.get('checkout');
          if (ci && co) {
            bu.searchParams.set('checkin', ci);
            bu.searchParams.set('checkout', co);
            bu.searchParams.set('group_adults', (sb && sb.a) || u.searchParams.get('adults') || 2);
            bu.searchParams.set('no_rooms', 1);
          }
          var cjUK = GY_CJ_BOOKING_UK && window.gyUK && gyUK();
          var cjAP = !cjUK && GY_CJ_BOOKING_APAC && window.gyAPAC && gyAPAC();
          var cj = new URL(cjUK ? GY_CJ_BOOKING_UK : cjAP ? GY_CJ_BOOKING_APAC : GY_CJ_BOOKING);
          cj.searchParams.set('url', bu.toString());
          cj.searchParams.set('sid', (page + '__' + placement).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 64));
          a.href = cj.toString();
          partner = (u.pathname === '/allez/roam' ? 'booking-cj-area' : 'booking-cj') + (cjUK ? '-uk' : cjAP ? '-apac' : '');
        } else if (/(^|\.)stay22\.com$/.test(u.hostname) && /^\/allez\//.test(u.pathname)
                   && (!u.searchParams.has('campaign') || /^gentlyyonder-/.test(u.searchParams.get('campaign')))) {
          /* Stay22 (hotels, GetYourGuide) splits its stats by campaign; it wants _ not -.
             Its LetMeAllez script stamps "gentlyyonder-<page>" on our links when the page
             loads, which hides the placement, so that stamp is replaced at click time. */
          u.searchParams.set('campaign', (page + '__' + placement).replace(/[^A-Za-z0-9]+/g, '_') + (gyHotelArm.s22 ? '_abs22' : ''));
          /* Open the booking site on real dates, so it shows live prices and what is still
             free: the reader's own (given on a hotel map this visit), else the event's nights
             (add_aeo.why_now). Stay22 passes checkin/checkout on to the booking site. A link
             built with the event's nights still opens the reader's own dates once they gave some. */
          var st = window.gyStayDates && gyStayDates();
          if (st && (st.own || !u.searchParams.has('checkin'))) {
            u.searchParams.set('checkin', st.in);
            u.searchParams.set('checkout', st.out);
            if (st.a) u.searchParams.set('adults', st.a);
          }
          a.href = u.toString();
          if (gyHotelArm.s22) partner = 'stay22-ab' + (u.pathname === '/allez/roam' ? '-area' : '');
        }
      } catch (err) {}
      if (window.gtag && counted !== a) gtag('event', 'affiliate_click', { partner: partner, page: location.pathname, placement: placement });
      counted = null;
    }
    var b = e.target.closest('.newsletter-btn, [data-tally-open]');
    if (b && window.gtag) gtag('event', 'newsletter_click', { page: location.pathname });
    /* a related guide sending its reader on to a stay guide (add_aeo.STAY_POINTERS):
       tells us which pages feed the hotel pages */
    var sp = e.target.closest('.gy-stay-pointer a');
    if (sp && window.gtag) gtag('event', 'stay_pointer_click', { page: location.pathname, target: sp.getAttribute('href') });
    /* a broad comparison sending its reader to the page for their own trip
       (add_aeo.PICKERS, ops/add_finder.py, and the city list's "our area guide" links) */
    var pk = e.target.closest('.gy-picker a, .gy-cityfind a, .gy-city-rates-list a[href$=".html"]');
    if (pk && window.gtag) gtag('event', 'picker_click', { page: location.pathname, target: pk.getAttribute('href') });
    /* an information page sending its reader to a booking guide (ops/add_bridge.py, 2026-12-16) */
    var br = e.target.closest('.gy-bridge a');
    if (br && window.gtag) gtag('event', 'bridge_click', { page: location.pathname, target: br.getAttribute('href') });
    /* since 2026-11-19 a hotel's name opens its checked Booking.com page (affiliate_click,
       placement 'hotelname'); "Hotel's own site", or a name with no Booking.com page, still
       opens the hotel's website: counts how much hotel intent leaves that way */
    var hn = e.target.closest('a.gy-own-site, a.gy-hotel-name:not([rel*="sponsored"])');
    if (hn && window.gtag) gtag('event', 'hotel_site_click', { page: location.pathname,
      placement: hn.closest('.gy-quick-picks') ? 'quickpick' : hn.closest('table') ? 'table' : 'prose' });
  }
  /* Stay22's LetMeAllez script swallows the click on a link it stamped when the page loaded (sid22 or lmaID in the address), so
     the handler above never ran and tours sold through GetYourGuide counted no clicks (found 2026-12-26: four bookings, no
     click). Those links are counted by a press and release on the same link without a drag, which that script leaves alone. */
  var counted = null, press = null;
  function stamped(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="stay22.com/allez/"]');
    return a && /[?&](sid22|lmaID)=/.test(a.href) && a.getAttribute('data-pl') !== 'hold_card' ? a : null;
  }
  addEventListener('pointerdown', function (e) { var a = stamped(e); counted = null; press = a && e.button < 2 ? { a: a, x: e.clientX, y: e.clientY } : null; }, true);
  addEventListener('pointerup', function (e) {
    var a = stamped(e), p = press;
    press = null;
    if (!a || !p || p.a !== a || Math.abs(e.clientX - p.x) > 10 || Math.abs(e.clientY - p.y) > 10) return;
    counted = a;
    if (window.gtag) gtag('event', 'affiliate_click', { partner: 's22-' + (a.href.split('/allez/')[1] || '').split(/[?\/]/)[0], page: location.pathname, placement: placementOf(a) });
  }, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
})();

/* Exposure and map use, the denominators the click counts lack.
   aff_view: a commercial block was at least half on screen (or filled half the
   screen), once per block type per page view, so affiliate_click by placement can be
   read per reader who saw the block rather than per page view.
   map_interact: the reader tapped or clicked into a hotel map. Clicks inside the
   Stay22 iframe are cross-origin and invisible here; the iframe taking focus is the
   one signal the page gets. Once per page view. Nothing about the reader is sent. */
(function () {
  var BLOCKS = [['.gy-verdict', 'verdict'], ['.gy-quick-picks', 'quickpick'], ['.gy-stay-map', 'map'],
                ['.gy-city-rates', 'city'], ['.gy-esim-plans', 'plans'], ['.gy-flightmap', 'flightmap'], ['.gy-trip', 'trip'], ['.gy-rates', 'hotel'], ['.gy-cta', 'widget'], ['.gy-days', 'days'], ['.gy-allin-box', 'allinone'], ['.gy-findrooms', 'findrooms']];
  var seen = {};
  function send(name, p) { if (window.gtag) gtag('event', name, p); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var kind = e.target.getAttribute('data-gy-view');
        if (seen[kind] || !e.isIntersecting) return;
        if (e.intersectionRatio < 0.5 && e.intersectionRect.height < innerHeight * 0.5) return;
        seen[kind] = true;
        send('aff_view', { page: location.pathname, placement: kind });
        Array.prototype.forEach.call(document.querySelectorAll('[data-gy-view="' + kind + '"]'), function (el) { io.unobserve(el); });
      });
    }, { threshold: [0, 0.25, 0.5] });
    BLOCKS.forEach(function (b) {
      Array.prototype.forEach.call(document.querySelectorAll(b[0]), function (el) {
        if (el.hasAttribute('data-gy-view')) return;   /* a block matching two selectors counts once */
        el.setAttribute('data-gy-view', b[1]);
        io.observe(el);
      });
    });
  }
  if (!document.querySelector('.gy-stay-map iframe')) return;
  var used = false;
  addEventListener('blur', function () {
    setTimeout(function () {
      var f = document.activeElement;
      if (used || !f || f.tagName !== 'IFRAME' || !f.closest('.gy-stay-map')) return;
      used = true;
      send('map_interact', { page: location.pathname });
    }, 0);
  });
})();

/* "In this guide" (add_aeo.py): open beside the text on wide screens, where it
   sits in the empty margin; one line on phones. Marks the section being read,
   and on phones folds itself away after a jump so it doesn't cover the text. */
(function () {
  var toc = document.querySelector('.gy-toc');
  if (!toc) return;
  var wide = window.matchMedia ? window.matchMedia('(min-width: 1240px)') : null;
  function isWide() { return !!(wide && wide.matches); }
  function sync() { toc.open = isWide(); }
  sync();
  if (wide) {
    if (wide.addEventListener) wide.addEventListener('change', sync);
    else if (wide.addListener) wide.addListener(sync);
  }

  var links = Array.prototype.slice.call(toc.querySelectorAll('a.gy-toc-link'));
  var heads = links.map(function (a) {
    return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
  });

  toc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.gy-toc-link') : null;
    if (!a) return;
    var target = heads[links.indexOf(a)];
    if (window.gtag) gtag('event', 'toc_click', { page: location.pathname, section: a.getAttribute('href') });
    if (!target || isWide()) return;               /* wide: an ordinary anchor jump */
    e.preventDefault();                            /* phone: fold first, then jump, */
    toc.open = false;                              /* so the landing spot is right  */
    target.scrollIntoView();
    if (history.pushState) history.pushState(null, '', a.getAttribute('href'));
  });

  var current = -1, queued = false;
  function mark() {
    queued = false;
    if (!isWide()) return;
    var idx = -1;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i] && heads[i].getBoundingClientRect().top < 140) idx = i; else if (heads[i]) break;
    }
    if (idx === current) return;
    if (current >= 0) { links[current].classList.remove('is-current'); links[current].removeAttribute('aria-current'); }
    if (idx >= 0) { links[idx].classList.add('is-current'); links[idx].setAttribute('aria-current', 'location'); }
    current = idx;
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(mark); }
  }, { passive: true });
  mark();
})();

/* Time-limited offers (promotions.py). The deadline is the fixed data-ends in
   the markup, never computed in the browser, so a reload cannot reset it. An
   offer past its deadline is replaced by a plain "ended" line; one not yet
   started says when it starts. Impressions are counted once per offer per
   page view, when half of the box is on screen. */
(function () {
  var boxes = document.querySelectorAll('.gy-promo[data-ends]');
  if (!boxes.length) return;
  function ev(name, box, extra) {
    if (!window.gtag) return;
    var p = { promo_id: box.getAttribute('data-promo') || '', page: location.pathname };
    for (var k in extra) p[k] = extra[k];
    gtag('event', name, p);
  }
  function left(ms, precise) {
    var m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
    if (!precise) return d >= 2 ? d + ' days left' : (d * 24 + h) + 'h ' + (m % 60) + 'm left';
    var s = Math.floor(ms / 1000) % 60;
    return (d ? d + 'd ' : '') + h + 'h ' + (m % 60) + 'm ' + s + 's left';
  }
  function tick() {
    var now = Date.now(), live = false;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i], end = Date.parse(b.getAttribute('data-ends')),
          start = Date.parse(b.getAttribute('data-starts') || '');
      if (isNaN(end) || now >= end) {                 /* no valid deadline, or past it */
        if (!b.classList.contains('is-ended')) {
          b.classList.add('is-ended');
          var t = b.querySelector('.gy-promo-title strong');
          b.innerHTML = '<p class="gy-promo-label">Ended</p><p class="gy-promo-title">'
            + (t ? t.textContent : 'This offer') + ': this offer has ended.</p>';
        }
        continue;
      }
      var out = b.querySelector('.gy-promo-left');
      if (!isNaN(start) && now < start) {
        if (out) { out.hidden = false; out.textContent = ' Not started yet.'; }
        b.classList.add('is-upcoming');
        live = true; continue;
      }
      b.classList.remove('is-upcoming');
      b.classList.toggle('is-soon', end - now <= 7 * 864e5);   /* the last week: stronger rule */
      if (out && b.getAttribute('data-countdown') === '1') {
        out.hidden = false;
        out.textContent = ' ' + (b.getAttribute('data-left-prefix') || '')
          + left(end - now, b.getAttribute('data-precision') === 'time');
        live = true;
      } else if (now + 6e4 > end) live = true;
    }
    bar(now);
    return live;
  }
  /* Phones: in an offer's last 14 days, a bar at the foot of the screen keeps
     the real deadline in view while the box itself is scrolled away. */
  var barEl = null, barBox = null, boxInView = false, hidden = false;
  try { hidden = sessionStorage.getItem('gy_promo_bar') === '0'; } catch (e) {}
  function bar(now) {
    if (hidden || !window.matchMedia || !matchMedia('(max-width: 640px)').matches) return;
    if (!barBox) {
      for (var i = 0; i < boxes.length; i++) {
        var e = Date.parse(boxes[i].getAttribute('data-ends'));
        if (!boxes[i].classList.contains('is-ended') && !boxes[i].classList.contains('is-upcoming')
            && e - now <= 14 * 864e5) { barBox = boxes[i]; break; }
      }
      if (!barBox) return;
      if (!barBox.id) barBox.id = 'offer-' + barBox.getAttribute('data-promo');
      barEl = document.createElement('div');
      barEl.className = 'gy-promo-bar';
      barEl.setAttribute('role', 'region');
      barEl.setAttribute('aria-label', 'Time-limited offer');
      barEl.innerHTML = '<a href="#' + barBox.id + '"></a><button type="button" aria-label="Hide this bar">\u00d7</button>';
      barEl.querySelector('button').addEventListener('click', function () {
        hidden = true; barEl.hidden = true;
        try { sessionStorage.setItem('gy_promo_bar', '0'); } catch (e) {}
      });
      barEl.querySelector('a').addEventListener('click', function () { ev('promo_bar_click', barBox, {}); });
      document.body.appendChild(barEl);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { boxInView = es[0].isIntersecting; bar(Date.now()); }).observe(barBox);
      }
    }
    var end = Date.parse(barBox.getAttribute('data-ends')), t = barBox.querySelector('.gy-promo-title strong');
    if (barBox.classList.contains('is-ended') || now >= end) { barEl.hidden = true; return; }
    barEl.querySelector('a').textContent = (t ? t.textContent : 'Offer') + ': '
      + (barBox.getAttribute('data-left-prefix') || '') + left(end - now, false);
    barEl.hidden = boxInView;
  }
  if (tick()) var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 1000);
  else setInterval(tick, 60000);                    /* keep the phone bar's count current */
  for (var k = 0; k < boxes.length; k++) {         /* a tab left open past a deadline */
    var ms = Date.parse(boxes[k].getAttribute('data-ends')) - Date.now();
    if (ms > 0 && ms < 2147483000) setTimeout(tick, ms + 50);
  }
  var seen = {};
  function shown(b) {
    var id = b.getAttribute('data-promo');
    if (seen[id] || b.classList.contains('is-ended')) return;
    seen[id] = 1; ev('promo_impression', b, {});
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { shown(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.5 });
    for (var j = 0; j < boxes.length; j++) io.observe(boxes[j]);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var b = e.target.closest('.gy-promo');
    if (!b || b.classList.contains('is-ended')) return;
    var copy = e.target.closest('.gy-promo-copy');
    if (copy) {
      var code = copy.getAttribute('data-code') || '';
      try { navigator.clipboard.writeText(code); copy.textContent = 'Copied'; } catch (err) {}
      ev('coupon_copy', b, {});
      return;
    }
    if (e.target.closest('.gy-promo-cta')) ev('promo_click', b, {});
  }, true);
})();

/* eSIM pages: a bar at the foot of the screen with the partner link for the
   provider whose section is being read (Airalo until the Saily section, and so
   on). It appears once the verdict has scrolled away, hides over the footer and
   under a time-limited offer's bar, and can be closed for the visit. */
(function () {
  if (!/esim|pocket-wifi|staying-connected|sim-card|roaming/.test(location.pathname)) return;
  var BRANDS = { 'airalo.tpx.lu': 'Airalo', 'saily.tpx.lu': 'Saily', 'holafly.sjv.io': 'Holafly', 'simbyellc.sjv.io': 'Simbye', 'lotusflareinc.pxf.io': 'Nomad eSIM', 'go.ubigi.com': 'Ubigi' };
  try { if (sessionStorage.getItem('gy_aff_bar') === '0') return; } catch (e) {}
  var main = document.getElementById('main');
  if (!main) return;
  function brandOf(a) {
    try { return BRANDS[new URL(a.href).hostname] ? a : null; } catch (e) { return null; }
  }
  /* the page's partner links, and each h2 with the first one in its section; read
     afresh each time, because partner scripts rewrite links after load */
  function scan() {
    var links = Array.prototype.filter.call(main.querySelectorAll('a[rel~="sponsored"]'), brandOf);
    var hs = main.querySelectorAll('h2'), marks = [];
    links.forEach(function (a) {
      var h = null;
      for (var i = 0; i < hs.length && (hs[i].compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); i++) h = hs[i];
      if (h && (!marks.length || marks[marks.length - 1].h !== h)) marks.push({ h: h, a: a });
    });
    return { links: links, hs: hs, marks: marks };
  }
  if (!scan().links.length) return;
  var bar = document.createElement('div');
  bar.className = 'gy-aff-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Partner link');
  bar.hidden = true;
  bar.innerHTML = '<span class="gy-aff-bar-tag">' + gyT('Partner link', '提携リンク') + '</span><a rel="nofollow sponsored noopener" target="_blank"></a>'
    + '<button type="button" aria-label="Hide this bar">\u00d7</button>';
  bar.querySelector('button').addEventListener('click', function () {
    bar.hidden = true; off = true;
    document.body.classList.remove('gy-has-aff-bar');
    try { sessionStorage.setItem('gy_aff_bar', '0'); } catch (e) {}
  });
  document.body.appendChild(bar);
  var off = false, footer = document.querySelector('.gy-footer'), verdict = main.querySelector('.gy-verdict');
  function update() {
    if (off) return;
    /* the section being read; past the last provider's section, back to the top pick */
    var p = scan(), links = p.links, hs = p.hs, marks = p.marks;
    if (!links.length) { bar.hidden = true; return; }
    var y = innerHeight * 0.4, cur = links[0], h = null;
    for (var i = 0; i < hs.length && hs[i].getBoundingClientRect().top < y; i++) h = hs[i];
    for (var j = 0; j < marks.length && marks[j].h.getBoundingClientRect().top < y; j++) cur = marks[j].a;
    if (h && marks.length && j === marks.length && h !== marks[j - 1].h) cur = links[0];
    /* other scripts may rewrite or replace partner links, so look the link up each
       time and remember which source it was copied from */
    var link = bar.querySelector('a'), src = cur.getAttribute('href');
    if (link.getAttribute('data-src') !== src) {
      link.setAttribute('data-src', src);
      link.href = cur.href;
      link.textContent = 'See ' + BRANDS[new URL(cur.href).hostname] + ' plans';
    }
    var past = verdict ? verdict.getBoundingClientRect().bottom < 0 : scrollY > 600;
    var atFoot = footer && footer.getBoundingClientRect().top < innerHeight;
    var promo = document.querySelector('.gy-promo-bar:not([hidden])');
    bar.hidden = !past || atFoot || !!promo;
    document.body.classList.toggle('gy-has-aff-bar', !bar.hidden);
  }
  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }, { passive: true });
  addEventListener('resize', update);
  update();
})();

/* Why book now (add_aeo.why_now): count the days to the event in the reader's own
   calendar, and drop a dated line once its day has passed, between site builds. */
(function () {
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function plus(day, n) { var p = day.split('-'); return iso(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  var today = iso(new Date());
  /* the dates hotel links open on: the reader's own, else the event's nights */
  window.gyStayDates = function () {
    var t = null;
    try { t = JSON.parse(sessionStorage.getItem('gy_trip') || 'null'); } catch (e) {}
    if (t && t.in >= today) return { in: t.in, out: plus(t.in, +t.n), a: t.a, own: true };
    var v = document.querySelector('[data-stay-in]');
    if (v && v.getAttribute('data-stay-in') > today)
      return { in: v.getAttribute('data-stay-in'), out: v.getAttribute('data-stay-out') };
    return null;
  };
  Array.prototype.forEach.call(document.querySelectorAll('.gy-verdict-now [data-until]'), function (el) {
    var until = el.getAttribute('data-until');
    if (el.classList.contains('gy-now-count')) {
      var p = until.split('-'), n = Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - new Date(today.replace(/-/g, '/'))) / 864e5);
      el.textContent = n > 1 ? ', ' + n + ' days away' : n === 1 ? ', tomorrow' : '';
      if (n < 1) { var d = el.parentNode.querySelector('.gy-now-dates'); if (d) d.hidden = true; }
    } else if (until < today) {
      el.hidden = true;
    }
  });
  /* the reader gave their own dates: say so instead of the event's nights */
  var t = null;
  try { t = JSON.parse(sessionStorage.getItem('gy_trip') || 'null'); } catch (e) {}
  if (t && t.in >= today) Array.prototype.forEach.call(document.querySelectorAll('.gy-now-dates'), function (d) {
    d.textContent = gyT('Our hotel links open your dates, so the booking site shows what is still free. ', 'ホテルのリンクはあなたの日程で開くので、予約サイトで空室を確かめられます。');
  });
})();

/* Hotel maps: the reader's dates. Stay22's map shows live prices and availability
   once it has check-in and check-out; the dates are kept for the visit, so the
   next guide's map opens on them too. */
(function () {
  var forms = document.querySelectorAll('form.gy-map-dates');
  if (!forms.length) return;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function plus(day, n) { var p = day.split('-'); return iso(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  var today = iso(new Date()), saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('gy_trip') || 'null'); } catch (e) {}
  if (saved && !(saved.in >= today)) saved = null;
  var ev = document.querySelector('[data-stay-in]'), evIn = ev && ev.getAttribute('data-stay-in');
  if (!saved && evIn > today) {      /* an event guide: open the map on the event's nights */
    var nn = Math.round((new Date(ev.getAttribute('data-stay-out').replace(/-/g, '/')) - new Date(evIn.replace(/-/g, '/'))) / 864e5);
    saved = { in: evIn, n: String(nn), a: '2', preset: true };
  }
  function apply(form, t) {
    var frame = form.parentNode.querySelector('iframe');
    if (!frame) return;
    var u = new URL(frame.src);
    u.searchParams.set('checkin', t.in);
    u.searchParams.set('checkout', plus(t.in, +t.n));
    u.searchParams.set('adults', t.a);
    if (frame.src !== u.toString()) frame.src = u.toString();
  }
  Array.prototype.forEach.call(forms, function (form) {
    form.hidden = false;
    form.elements['in'].min = today;
    if (saved) {
      form.elements['in'].value = saved.in;
      form.elements['n'].value = saved.n;
      form.elements['a'].value = saved.a;
      apply(form, saved);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = { in: form.elements['in'].value, n: form.elements['n'].value, a: form.elements['a'].value };
      if (!t.in) { form.elements['in'].focus(); return; }
      try { sessionStorage.setItem('gy_trip', JSON.stringify(t)); } catch (err) {}
      apply(form, t);
      var tb = document.querySelector('.gy-trip');
      if (tb && window.gySaveTrip) gySaveTrip(tb, t.in);
      if (window.gtag) gtag('event', 'map_dates', { page: location.pathname, nights: +t.n, lead_days: Math.round((new Date(t.in) - new Date(today)) / 864e5) });
    });
  });
})();

/* Flight fares to the city (add_aeo.add_flight_map): Aviasales' fare map from a hub the
   reader picks. The first hub is guessed from the browser's time zone, never sent anywhere;
   a hub the reader picks is kept for the visit. The widget loads only when the box nears the
   screen. On touch screens the map does not pan, so a finger scrolling the guide never gets
   caught in it (the zoom buttons still work). Its links live in a shadow root, so a click is
   counted from the composed path, and only when the widget did not cancel it (pins that just
   open a price card). */
(function () {
  var boxes = document.querySelectorAll('.gy-flightmap');
  if (!boxes.length) return;
  var page = location.pathname;
  function guess() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (/^America\/(Toronto|Montreal|Halifax|Winnipeg)/.test(tz)) return 'YTO';
    if (/^America\/(Los_Angeles|Vancouver|Denver|Phoenix|Boise|Anchorage)|^Pacific\/Honolulu/.test(tz)) return 'LAX';
    if (/^America\//.test(tz)) return 'NYC';
    if (/^(Australia|Pacific\/Auckland)/.test(tz)) return 'SYD';
    if (/^Asia\/(Kolkata|Calcutta|Dhaka|Karachi|Kathmandu|Colombo)/.test(tz)) return 'DEL';
    if (/^Asia\/(Tokyo|Seoul|Shanghai|Taipei|Hong_Kong)/.test(tz)) return 'TYO';
    if (/^Asia\//.test(tz)) return 'SIN';
    return 'LON';
  }
  var saved = null;
  try { saved = sessionStorage.getItem('gy_from'); } catch (e) {}
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  Array.prototype.forEach.call(boxes, function (box) {
    var btns = Array.prototype.slice.call(box.querySelectorAll('[data-from]'));
    var frame = box.querySelector('.gy-flightmap-frame');
    if (!btns.length || !frame) return;
    box.hidden = false;
    var cur = null, loaded = false;
    function load() {
      loaded = true;
      frame.innerHTML = '';
      var w = Math.round(frame.clientWidth) || 600, h = w < 560 ? 360 : 440;
      var q = 'currency=' + (window.gyCur ? gyCur() : 'USD').toLowerCase() + '&trs=547982&shmarker=743846.' + box.getAttribute('data-sub')
        + '&lat=' + box.getAttribute('data-lat') + '&lng=' + box.getAttribute('data-lng')
        + '&powered_by=true&search_host=www.aviasales.com%2Fsearch&locale=en&origin=' + cur
        + '&value_min=0&value_max=1000000&round_trip=true&only_direct=false&radius=1'
        + '&draggable=' + (coarse ? 'false' : 'true') + '&disable_zoom=false&show_logo=false&scrollwheel=false'
        + '&primary=%230B63D6&secondary=%230B63D6&light=%23ffffff&width=' + w + '&height=' + h
        + '&zoom=3&promo_id=4054&campaign_id=100';
      var s = document.createElement('script');
      s.async = true; s.charset = 'utf-8';
      s.src = 'https://tpemb.com/content?' + q;
      frame.appendChild(s);
    }
    function pick(code) {
      cur = code;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-from') === code ? 'true' : 'false'); });
    }
    var first = saved || guess();
    pick(btns.some(function (b) { return b.getAttribute('data-from') === first; }) ? first : btns[0].getAttribute('data-from'));
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-from]') : null;
      if (!b || b.getAttribute('data-from') === cur) return;
      pick(b.getAttribute('data-from'));
      try { sessionStorage.setItem('gy_from', cur); } catch (err) {}
      if (window.gtag) gtag('event', 'flightmap_from', { page: page, from: cur });
      load();
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && !loaded) { io.disconnect(); load(); }
      }, { rootMargin: '400px 0px' });
      io.observe(box);
    } else {
      load();
    }
  });
  document.addEventListener('click', function (e) {
    var box = e.target.closest ? e.target.closest('.gy-flightmap') : null;
    if (!box || e.defaultPrevented || !e.composedPath) return;
    var a = e.composedPath().filter(function (n) { return n.tagName === 'A' && /^https:\/\/tp\.media\/r/.test(n.href || ''); })[0];
    if (a && window.gtag) gtag('event', 'affiliate_click', { partner: 'aviasales', page: page, placement: 'flightmap' });
  });
})();

/* eSIM plans with a destination picker (add_aeo.add_esim_multi): one table per destination,
   the picker shows one. Without JavaScript the first destination shows. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.gy-esim-multi'), function (box) {
    var pick = box.querySelector('.gy-esim-pick'), sel = pick && pick.querySelector('select');
    if (!sel) return;
    pick.hidden = false;
    sel.addEventListener('change', function () {
      Array.prototype.forEach.call(box.querySelectorAll('.gy-esim-dest'), function (p) {
        p.hidden = p.getAttribute('data-dest') !== sel.value;
      });
      if (window.gtag) gtag('event', 'plans_dest', { page: location.pathname, dest: sel.value });
    });
  });
})();

/* Trip-prep reminders (add_aeo.add_trip_reminders): from a departure date, a calendar file of
   timed reminders, one per job, each linking back to the page for it (utm_source=calendar).
   Built in the browser; nothing is sent anywhere. The date the reader gave a hotel map is
   offered first. */
(function () {
  var boxes = document.querySelectorAll('.gy-trip');
  if (!boxes.length) return;
  var BASE = 'https://gentlyyonder.com/articles/';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); }
  function fold(line) {                         /* RFC 5545: lines of at most 75 octets */
    var out = '';
    while (line.length > 73) { out += line.slice(0, 73) + '\r\n '; line = line.slice(73); }
    return out + line;
  }
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('gy_trip') || 'null'); } catch (e) {}
  Array.prototype.forEach.call(boxes, function (box) {
    var form = box.querySelector('form'), list = box.querySelector('.gy-trip-list');
    if (!form) return;
    box.hidden = false;
    var input = form.elements.d, t = new Date(today.getTime() + 864e5);
    input.min = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    if (saved && saved.in && saved.in >= input.min) input.value = saved.in;
    var city = box.getAttribute('data-city');
    var JOBS = [
      [60, 19, 'Book your room in ' + city, box.getAttribute('data-stay'), 'room'],
      [45, 19, 'Check flight fares to ' + city, box.getAttribute('data-page'), 'flights'],
      [21, 19, 'Sort travel insurance for ' + city, box.getAttribute('data-ins'), 'insurance'],
      [7, 19, 'Set up your eSIM for ' + city, box.getAttribute('data-esim'), 'esim'],
      [3, 19, 'Pack for ' + city, box.getAttribute('data-pack'), 'packing'],
      [1, 18, 'Tomorrow you fly: the last checks', 'pre-flight-checklist-48-hours.html', 'lastchecks']
    ];
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value) { input.focus(); return; }
      var p = input.value.split('-'), dep = new Date(+p[0], +p[1] - 1, +p[2]);
      var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
      var ev = [], items = [];
      JOBS.forEach(function (j, i) {
        var d = new Date(dep.getTime() - j[0] * 864e5);
        if (d <= today) return;                   /* that moment has passed: no reminder */
        var url = BASE + j[3] + '?utm_source=calendar&utm_medium=reminder&utm_campaign=trip_prep&utm_content=' + j[4];
        var day = ymd(d), hh = pad(j[1]);
        ev.push(['BEGIN:VEVENT', 'UID:' + day + '-' + j[4] + '-' + Math.random().toString(36).slice(2) + '@gentlyyonder.com',
          'DTSTAMP:' + stamp, 'DTSTART:' + day + 'T' + hh + '0000', 'DTEND:' + day + 'T' + hh + '1500',
          'SUMMARY:' + esc(j[2]), 'DESCRIPTION:' + esc(j[2] + ' (' + j[0] + ' days before you fly). Open: ' + url),
          'URL:' + url, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(j[2]), 'TRIGGER:PT0M', 'END:VALARM',
          'END:VEVENT'].map(fold).join('\r\n'));
        items.push('<li><strong>' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', '
          + hh + ':00</strong> <a href="' + url + '">' + j[2] + '</a></li>');
      });
      if (!ev.length) { list.hidden = false; list.innerHTML = '<li>That date is too close for reminders: the jobs are all due now.</li>'; return; }
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gently Yonder//Trip prep//EN', 'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH', 'X-WR-CALNAME:Trip to ' + esc(city)].join('\r\n') + '\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
      var name = 'trip-to-' + city.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.ics';
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);   /* iOS opens Calendar */
      } else {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
        a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      }
      list.innerHTML = items.join(''); list.hidden = false;
      if (window.gySaveTrip) gySaveTrip(box, input.value);
      try { sessionStorage.setItem('gy_trip', JSON.stringify({ in: input.value, n: (saved && saved.n) || '3', a: (saved && saved.a) || '2' })); } catch (err) {}
      if (window.gtag) gtag('event', 'trip_reminders', { page: location.pathname, count: ev.length,
        lead_days: Math.round((dep - today) / 864e5) });
    });
  });
})();

/* "Your trip" card: on a return visit, the trip's next job, with its link. Shown at the top of
   the page until the reader marks every job done, forgets the trip, or the departure passes. */
(function () {
  var trip = null;
  try { trip = JSON.parse(localStorage.getItem('gy_my_trip') || 'null'); } catch (e) { return; }
  if (!trip || !trip.dep || !trip.city) return;
  var p = trip.dep.split('-'), dep = new Date(+p[0], +p[1] - 1, +p[2]);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  if (dep < today) { try { localStorage.removeItem('gy_my_trip'); } catch (e) {} return; }
  var JOBS = [[60, 'Book your room in ' + trip.city, trip.stay, 'room'],
              [45, 'Check flight fares to ' + trip.city, trip.page, 'flights'],
              [21, 'Sort travel insurance for ' + trip.city, trip.ins, 'insurance'],
              [7, 'Set up your eSIM for ' + trip.city, trip.esim, 'esim'],
              [3, 'Pack for ' + trip.city, trip.pack, 'packing'],
              [1, 'The last checks before you fly', 'pre-flight-checklist-48-hours.html', 'lastchecks']];
  var done = trip.done || [];
  var next = JOBS.filter(function (j) { return done.indexOf(j[3]) < 0; })[0];
  if (!next) return;
  var days = Math.round((dep - today) / 864e5);
  var due = new Date(dep.getTime() - next[0] * 864e5);
  var when = due <= today ? 'now' : 'by ' + due.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  var inArticle = /\/articles\//.test(location.pathname);
  var href = (inArticle ? '' : 'articles/') + next[2];
  if (window.gyJa) return;   /* the trip jobs and the guides they open are in English; translated pages leave the card out */
  var card = document.createElement('aside');
  card.className = 'gy-mytrip';
  card.setAttribute('aria-label', 'Your trip');
  card.innerHTML = '<p class="gy-mytrip-h">Your trip: ' + trip.city + ', ' + dep.toLocaleDateString(undefined,
      { day: 'numeric', month: 'short' }) + ' (' + (days === 0 ? 'today' : days + (days === 1 ? ' day' : ' days')) + ')</p>'
    + '<p class="gy-mytrip-next">Next: <a href="' + href + '">' + next[1] + ' &rarr;</a> <span>' + when + '</span></p>'
    + '<p class="gy-mytrip-act"><button type="button" data-act="done">Mark as done</button>'
    + '<button type="button" data-act="forget">Forget this trip</button></p>';
  /* under the page's opening: an article's title block sits above <main>; the homepage's hero
     sits outside it and <main> starts far down, so the card goes straight after the hero there */
  var hero = document.querySelector('.gy-masthead, .hero'), vdt = document.querySelector('.article .gy-verdict');
  if (vdt) vdt.parentNode.insertBefore(card, vdt.nextSibling);   /* under the verdict (2026-12-20): its button stays on the first screen */
  else if (hero && !hero.closest('main')) hero.parentNode.insertBefore(card, hero.nextSibling);
  else { var host = document.querySelector('main') || document.body; host.insertBefore(card, host.firstChild); }
  function ev(name, extra) { if (window.gtag) gtag('event', name, Object.assign({ page: location.pathname, job: next[3] }, extra || {})); }
  ev('mytrip_view', { days: days });
  card.addEventListener('click', function (e) {
    var a = e.target.closest('a'), b = e.target.closest('button');
    if (a) ev('mytrip_click');
    if (!b) return;
    try {
      if (b.getAttribute('data-act') === 'forget') { localStorage.removeItem('gy_my_trip'); ev('mytrip_forget'); }
      else { done.push(next[3]); trip.done = done; localStorage.setItem('gy_my_trip', JSON.stringify(trip)); ev('mytrip_done'); }
    } catch (err) {}
    card.remove();
  });
})();

/* Trip.com search forms (add_aeo.add_flight_map, add_hotel_compare): Travelpayouts' widget
   script goes into the frame only when the box comes within 600px of the screen. The flights form opens with the
   guide's city as the destination and, as the origin, a hub guessed from the browser's time zone
   (never sent anywhere but the widget). Clicks inside the widget's shadow root are counted from
   the composed path. */
(function () {
  var frames = document.querySelectorAll('.gy-tripwidget');
  if (!frames.length) return;
  function origin() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (/^America\/(Toronto|Montreal|Halifax|Winnipeg)/.test(tz)) return 'Toronto';
    if (/^America\/(Los_Angeles|Vancouver|Denver|Phoenix|Boise|Anchorage)|^Pacific\/Honolulu/.test(tz)) return 'Los Angeles';
    if (/^America\//.test(tz)) return 'New York';
    if (/^(Australia|Pacific\/Auckland)/.test(tz)) return 'Sydney';
    if (/^Asia\/(Kolkata|Calcutta|Dhaka|Karachi|Kathmandu|Colombo)/.test(tz)) return 'Delhi';
    if (/^Asia\/(Tokyo|Seoul|Shanghai|Taipei|Hong_Kong)/.test(tz)) return 'Tokyo';
    if (/^Asia\//.test(tz)) return 'Singapore';
    return 'London';
  }
  function load(f) {
    var kind = f.getAttribute('data-kind'), sub = f.getAttribute('data-sub'), q;
    if (kind === 'flights') {
      var dest = f.getAttribute('data-dest'), from = origin();
      q = 'trs=547982&shmarker=743846.' + sub + '&locale=en&curr=' + (window.gyCur ? gyCur() : 'USD')
        + (from !== dest ? '&default_origin=' + encodeURIComponent(from) : '')
        + '&default_destination=' + encodeURIComponent(dest)
        + '&powered_by=true&border_radius=0&plain=true&color_button=%230B63D6&color_button_text=%23ffffff'
        + '&color_border=%230B63D6&promo_id=4132&campaign_id=121';
    } else {
      q = 'trs=547982&shmarker=743846.' + sub + '&lang=www&layout=S10391&powered_by=true&campaign_id=121&promo_id=4038';
    }
    var s = document.createElement('script');
    s.async = true; s.charset = 'utf-8';
    s.src = 'https://tpemb.com/content?' + q;
    f.appendChild(s);
  }
  var waiting = Array.prototype.slice.call(frames);
  function check() {                        // a plain scroll check: works where observers are paused
    waiting = waiting.filter(function (f) {
      var r = f.getBoundingClientRect();
      if (r.top < innerHeight + 600 && r.bottom > -600) { load(f); return false; }
      return true;
    });
    if (!waiting.length) removeEventListener('scroll', check);
  }
  addEventListener('scroll', check, { passive: true });
  check();
  document.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.gy-tripwidget') : null;
    if (!f || !window.gtag) return;
    gtag('event', 'affiliate_click', { partner: 'tripcom', page: location.pathname, placement: f.getAttribute('data-kind') + '_widget' });
  });
})();

/* Field journal (style-v2.css section 16): chapters stop at the reference matter, sections turn in
   like pages as they reach the screen, a compass rides a progress line, passed stops fill in. */
(function () {
  var art = document.querySelector('section.article');
  if (!art) return;
  var stop = /^(sources|references|related|keep reading|liked this guide|frequently asked)/i, past = false;
  Array.prototype.forEach.call(art.querySelectorAll(':scope > h2'), function (h) {
    if (stop.test(h.textContent.trim())) past = true;
    if (past) h.classList.add('gy-no-chapter');
  });
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    /* only blocks below the first screen, and only an animation on entry: nothing is ever hidden */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(art.querySelectorAll(':scope > h2, :scope > figure, :scope > .table-scroll, :scope > aside:not(.gy-verdict)'), function (b) {
      if (b.getBoundingClientRect().top > window.innerHeight) { b.classList.add('gy-reveal'); io.observe(b); }
    });
  }
  var bar = document.createElement('div'); bar.className = 'gy-route';
  var dot = document.createElement('div'); dot.className = 'gy-route-compass';
  document.body.appendChild(bar); document.body.appendChild(dot);
  var links = Array.prototype.slice.call(document.querySelectorAll('.gy-toc-link'));
  var targets = links.map(function (a) { return document.getElementById(decodeURIComponent((a.getAttribute('href') || '').slice(1))); });
  var ticking = false;
  function update() {
    ticking = false;
    var r = art.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    bar.style.transform = 'scaleX(' + p + ')';
    dot.style.left = (p * window.innerWidth) + 'px';
    var current = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < window.innerHeight * 0.35) current = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-passed', i < current); });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

/* Every guide whose verdict has a partner button (stay guides first, all decision pages
   since 2026-11-20): once the verdict has scrolled away, the same foot-of-screen bar as the
   eSIM pages carries the verdict's own link (placement 'stickybar'). It hides over the
   footer and under a time-limited offer's bar, and can be closed for the visit. */
(function () {
  var main = document.getElementById('main');
  if (!main || document.querySelector('.gy-aff-bar')) return;
  var src = main.querySelector('.gy-verdict a.gy-verdict-btn[rel~="sponsored"]');
  if (!src) return;
  try { if (sessionStorage.getItem('gy_aff_bar') === '0') return; } catch (e) {}
  var bar = document.createElement('div');
  bar.className = 'gy-aff-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Partner link');
  bar.hidden = true;
  bar.innerHTML = '<span class="gy-aff-bar-tag">' + gyT('Partner link', '提携リンク') + '</span><a rel="nofollow sponsored noopener" target="_blank"></a>'
    + '<button type="button" aria-label="Hide this bar">×</button>';
  var link = bar.querySelector('a');
  link.textContent = src.textContent.replace(/\s+/g, ' ').trim().replace(/^See hotels around /, 'Hotels near ');
  /* "Check the summit tour on Tiqets" (2026-12-24): the seller stands beside the button, so the button is never cut off */
  var on = link.textContent.match(/^(.*\S) on ([A-Z][\w.]*(?: [A-Z]?[\w.]+)?)$/);
  if (on && !window.gyJa) {
    link.textContent = on[1].length <= 24 ? on[1] : 'Check prices';
    var tg = bar.querySelector('.gy-aff-bar-tag'); tg.textContent = on[2];
    tg.appendChild(document.createElement('small')).textContent = 'partner link';
  }
  /* Stay guides (2026-12-11): name the guide's #1 pick and offer its rates, as the best-earning hotel sites do
     (a "check rates" button beside a named pick), instead of a general area link. 28 days to 10 Dec: the bar
     earned 9 clicks; this measures the change (aff_view placement 'stickybar' below). */
  /* the verdict's #1 pick when it has one (booking_hold.py chooses it), else the first linked quick pick */
  var vpb = main.querySelector('.gy-verdict a.gy-hold-btn'), vpn = main.querySelector('.gy-verdict .gy-hold-pick strong');
  var pick = vpb && vpn ? vpb : main.querySelector('.gy-quick-picks li a.gy-hotel-name[rel~="sponsored"]');
  if (pick) {
    src = pick;
    bar.querySelector('.gy-aff-bar-tag').textContent = gyT('#1 pick: ', 'イチオシ：') + (vpb && vpn ? vpn : pick).textContent.replace(/\s+/g, ' ').trim();
    link.textContent = gyT('Check rates', '料金を見る');
    bar.classList.add('gy-aff-bar-pick');
  }
  var seen = false;
  var off = false;
  bar.querySelector('button').addEventListener('click', function () {
    bar.hidden = true; off = true;
    document.body.classList.remove('gy-has-aff-bar');
    try { sessionStorage.setItem('gy_aff_bar', '0'); } catch (e) {}
  });
  document.body.appendChild(bar);
  var footer = document.querySelector('.gy-footer'), verdict = main.querySelector('.gy-verdict');
  function update() {
    if (off) return;
    link.href = src.href;   /* partner scripts may rewrite the verdict link after load */
    var past = verdict.getBoundingClientRect().bottom < 0;
    var atFoot = footer && footer.getBoundingClientRect().top < innerHeight;
    var promo = document.querySelector('.gy-promo-bar:not([hidden])');
    bar.hidden = !past || atFoot || !!promo;
    document.body.classList.toggle('gy-has-aff-bar', !bar.hidden);
    if (!bar.hidden && !seen && window.gtag) {
      seen = true;
      gtag('event', 'aff_view', { page: location.pathname, placement: 'stickybar' });
    }
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();

/* Travelpayouts partner widgets (add_aeo.add_tp_widgets): each frame gets its widget script
   when the box comes within 700px of the screen, tagged with a per-page sub id. A click inside
   a widget's iframe moves focus out of the page, which is how it is counted. */
(function () {
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.gy-tpw[data-q]'));
  if (!boxes.length) return;
  function load(b) {
    var f = b.querySelector('.gy-tpw-frame') || b;
    var s = document.createElement('script');
    s.async = true; s.charset = 'utf-8';
    s.src = 'https://tpemb.com/content?trs=547982&shmarker=743846.' + b.getAttribute('data-sub') + '&' + gyCurQuery(b.getAttribute('data-w'), b.getAttribute('data-q'));
    f.appendChild(s);
  }
  function check() {
    boxes = boxes.filter(function (b) {
      var r = b.getBoundingClientRect();
      if (r.top < innerHeight + 700 && r.bottom > -700) { load(b); return false; }
      return true;
    });
    if (!boxes.length) removeEventListener('scroll', check);
  }
  addEventListener('scroll', check, { passive: true });
  check();
  function hit(b, how) {
    if (window.gtag) gtag('event', 'affiliate_click', { partner: b.getAttribute('data-w'), page: location.pathname, placement: 'tpwidget', how: how });
  }
  addEventListener('blur', function () {
    setTimeout(function () {
      var el = document.activeElement;
      var b = el && el.tagName === 'IFRAME' && el.closest ? el.closest('.gy-tpw') : null;
      if (b) hit(b, 'iframe');
    }, 0);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.gy-tpw') : null;
    if (b) hit(b, 'page');
  });
})();
/* Offline reading (PWA, 2026-12-01): register the service worker once the page has loaded. */
/* Push reminders (2026-12-18, services/gy-notify): js/gy-push.js loads only on pages with a trip box or a
   rule-change box, and asks for notification permission only when the reader presses its button. */
if (document.querySelector('.gy-trip, [data-gy-push], [data-datewatch]')) {
  var gyPushJs = document.createElement('script'); gyPushJs.src = '/js/gy-push.js'; gyPushJs.defer = true; document.head.appendChild(gyPushJs);
}
/* Phones: the header's row of sections steps aside while reading down and returns on the way up (2026-12-24, section 29) */
(function () {
  var nav = document.querySelector('.gy-topnav'), last = window.scrollY, wait = false;
  if (!nav || !window.matchMedia || !matchMedia('(max-width: 680px)').matches) return;
  addEventListener('scroll', function () {
    if (wait) return; wait = true;
    requestAnimationFrame(function () {
      wait = false; var y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      nav.classList.toggle('gy-nav-tight', y > last && y > 160); last = y;
    });
  }, { passive: true });
  nav.addEventListener('focusin', function () { nav.classList.remove('gy-nav-tight'); });
})();
/* Coming back to a trip (2026-12-24): the calendar offer, "where you left off" and the not-yet-announced dates */
if (/\/articles\//.test(location.pathname) && !window.gyJa) {
  var gyKeepJs = document.createElement('script'); gyKeepJs.src = '/js/gy-keep.js'; gyKeepJs.defer = true; document.head.appendChild(gyKeepJs);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
}

/* SafetyWing's price calculator (add_aeo._sw_calc): its script loads only when the box comes within 600px of the
   screen; a tap on its Buy button (inside the widget's shadow root) is counted as a SafetyWing click. */
(function () {
  var boxes = document.querySelectorAll('.safetywing-price-widget');
  if (!boxes.length) return;
  var loaded = false;
  function check() {
    if (loaded) return;
    for (var i = 0; i < boxes.length; i++) {
      var r = boxes[i].getBoundingClientRect();
      if (r.top < innerHeight + 600 && r.bottom > -600) {
        loaded = true;
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://storage.googleapis.com/safetywing-static/widget/safetywing-price-widget-v2.js';
        document.body.appendChild(s);
        removeEventListener('scroll', check);
        return;
      }
    }
  }
  addEventListener('scroll', check, { passive: true });
  check();
  document.addEventListener('click', function (e) {
    var path = e.composedPath ? e.composedPath() : [];
    for (var i = 0; i < path.length; i++) {
      var a = path[i];
      if (a && a.tagName === 'A' && /safetywing\.com/.test(a.href || '')) {
        if (window.gtag) gtag('event', 'affiliate_click', { partner: 'safetywing', page: location.pathname, placement: 'calculator' });
        return;
      }
    }
  });
})();

/* "Open our hotel guide for that city" (add_aeo.add_stay_router): choosing a city opens its stay guide; without
   scripts the form falls back to the Stay Finder. */
(function () {
  var f = document.querySelector('form.gy-stay-router');
  if (!f) return;
  f.addEventListener('submit', function (e) {
    var v = f.querySelector('select').value;
    if (!v) return;
    e.preventDefault();
    if (window.gtag) gtag('event', 'stay_router', { page: location.pathname, city: v });
    location.href = '../articles/' + v + '.html';
  });
})();

/* Booking hold (ops/booking_hold.py): the dates box in a stay guide's verdict. The form is also a
   .gy-map-dates form, so the code above fills it (the reader's dates this visit, else the event's
   nights) and saves it. This part (operator, 2026-12-13: "nothing happens when I type my dates"):
   - one clear button ("Show hotels for these dates") applies the dates, nights and guests;
   - a plain line says which stay every hotel button now opens;
   - the guide's own picks appear as cards that open those dates;
   - Stay22's live list (viewmode=listview) shows the places that have a room on those dates, with prices.
   Nothing shows until the reader gives dates (this visit, here or on another guide), so the verdict stays short. */
(function () {
  var form = document.querySelector('form.gy-hold-dates');
  if (!form) return;
  var hold = form.closest('.gy-verdict') || form.parentNode;   /* the #1 pick sits above the text, the form below it */
  var when = hold.querySelector('.gy-hold-when');
  var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var W = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  function day(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function nice(d) { var p = d.split('-'); return gyJa ? (+p[1]) + '月' + (+p[2]) + '日' : (+p[2]) + ' ' + M[+p[1] - 1]; }
  function longDay(d) { var x = day(d); return gyJa ? (x.getMonth() + 1) + '月' + x.getDate() + '日（' + '日月火水木金土'.charAt(x.getDay()) + '）' : W[x.getDay()] + ' ' + x.getDate() + ' ' + M[x.getMonth()]; }
  function span(st) {
    var a = st.in.split('-'), b = st.out.split('-');
    if (gyJa) return a[1] === b[1] ? nice(st.in) + '〜' + (+b[2]) + '日' : nice(st.in) + '〜' + nice(st.out);
    return a[1] === b[1] ? (+a[2]) + '–' + nice(st.out) : nice(st.in) + ' – ' + nice(st.out);
  }
  function nights(st) { return Math.round((day(st.out) - day(st.in)) / 864e5); }
  function nightsWord(st) { var n = nights(st); return gyJa ? n + '泊' : n + (n === 1 ? ' night' : ' nights'); }
  function guests(st) { return st.a ? (gyJa ? '、大人' + st.a + '名' : ', ' + st.a + (st.a === '1' ? ' guest' : ' guests')) : ''; }

  /* the guide's picks: the verdict's #1, then the quick picks, each once */
  function picks() {
    var out = [], seen = {};
    function add(name, href, meta, why) {
      if (!name || !href || seen[name]) return;
      seen[name] = 1; out.push({ name: name, href: href, meta: meta || '', why: why || '' });
    }
    var p1 = hold.querySelector('.gy-hold-pick strong'), b1 = hold.querySelector('a.gy-hold-btn');
    var m1 = hold.querySelector('.gy-hold-meta');
    if (p1 && b1) add(p1.textContent.trim(), b1.href, m1 && m1.innerHTML.trim(), '');
    Array.prototype.forEach.call(document.querySelectorAll('.gy-quick-picks li'), function (li) {
      var n = li.querySelector('strong'), a = li.querySelector('a.gy-qp-rates') || li.querySelector('a.gy-hotel-name');
      var m = li.querySelector('.gy-qp-meta'), w = li.querySelector('.gy-qp-why');
      if (n && a) {
        var name = n.textContent.trim();
        if (seen[name]) { out.forEach(function (o) { if (o.name === name && !o.why && w) o.why = w.textContent.trim(); }); return; }
        add(name, a.href, m && m.innerHTML.trim(), w && w.textContent.trim());
      }
    });
    /* fewer than three: the next hotels the guide names, in page order, with their table row's tier, area and "best for" */
    Array.prototype.forEach.call(document.querySelectorAll('a.gy-hotel-name[href*="stay22.com/allez/"]'), function (a) {
      if (out.length >= 3) return;
      var name = a.textContent.trim(), cell = {};
      /* its row in a table that names hotels in the first column ("at a glance"), read by the table's headings */
      Array.prototype.some.call(document.querySelectorAll('.article table'), function (tb) {
        var heads = Array.prototype.map.call(tb.querySelectorAll('th'), function (th) { return th.textContent.trim().toLowerCase(); });
        return Array.prototype.some.call(tb.querySelectorAll('tr'), function (tr) {
          var c = tr.children;
          if (!c.length || c[0].tagName === 'TH' && !c[0].closest('tbody') || c[0].textContent.trim().indexOf(name) !== 0) return false;
          for (var i = 1; i < c.length && i < heads.length; i++) cell[heads[i]] = c[i].textContent.trim();
          return true;
        });
      });
      var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
      var tk = { 'budget': 'budget', 'good value': 'value', 'comfortable': 'comfortable', 'splurge': 'splurge' }[(cell.tier || '').toLowerCase().split(',')[0].trim()];
      var tier = cell.tier ? (tk ? '<span class="gy-tier-pill" data-tier="' + tk + '">' + esc(cell.tier) + '</span>' : esc(cell.tier)) : '';
      var meta = [tier, cell.area ? esc(cell.area) : ''].filter(Boolean).join(' · ');
      add(name, a.href, meta, cell['best for'] || '');
    });
    return out.slice(0, 3);
  }
  function dated(href, st) {
    try {
      var u = new URL(href);
      u.searchParams.set('checkin', st.in); u.searchParams.set('checkout', st.out);
      if (st.a) u.searchParams.set('adults', st.a);
      return u.toString();
    } catch (e) { return href; }
  }
  /* where the live list centres: the area button's coordinates, else the hotel map's address */
  function place() {
    var r = hold.querySelector('a.gy-verdict-btn2[href*="/allez/roam"]');
    if (r) { try { var u = new URL(r.href); if (u.searchParams.get('lat')) return { lat: u.searchParams.get('lat'), lng: u.searchParams.get('lng') }; } catch (e) {} }
    var f = document.querySelector('iframe[src*="stay22.com/embed"]');
    if (f) { try { var v = new URL(f.src); if (v.searchParams.get('address')) return { address: v.searchParams.get('address') }; if (v.searchParams.get('lat')) return { lat: v.searchParams.get('lat'), lng: v.searchParams.get('lng') }; } catch (e) {} }
    return null;
  }
  var page = gyRefPre() + (location.pathname.replace(/^\/(articles\/)?/, '').replace(/(\/index)?\.html$|\/$/, '') || 'home');
  var box = null, list = null, cards = null, head = null;
  function build() {
    box = document.createElement('div');
    box.className = 'gy-hold-res';
    head = document.createElement('p');
    head.className = 'gy-hold-res-h';
    cards = document.createElement('div');
    cards.className = 'gy-hold-cards';
    box.appendChild(head);
    box.appendChild(cards);
    var pl = place();
    if (pl) {
      var lh = document.createElement('p');
      lh.className = 'gy-hold-live-h';
      box.appendChild(lh);
      list = document.createElement('iframe');
      list.className = 'gy-hold-live';
      list.loading = 'lazy';
      list.setAttribute('data-place', JSON.stringify(pl));
      box.appendChild(list);
      var note = document.createElement('p');
      note.className = 'gy-hold-live-note';
      note.textContent = gyT('The list and its prices come live from the booking sites through our partner Stay22. Booking through it never costs you anything extra.', 'この一覧と料金は、提携先の Stay22 を通じて予約サイトから直接表示しています。ここから予約しても、追加の費用は一切かかりません。');
      box.appendChild(note);
    }
    (when && when.parentNode ? when.parentNode.insertBefore(box, when.nextSibling) : hold.appendChild(box));
  }
  function show(st) {
    if (!box) build();
    var n = nights(st), sp = span(st);
    head.textContent = gyT('Our picks for ' + sp, sp + 'のおすすめ');
    cards.innerHTML = '';
    picks().forEach(function (p) {
      var a = document.createElement('a');
      a.className = 'gy-hold-card';
      a.href = dated(p.href, st);
      a.target = '_blank';
      a.rel = 'nofollow sponsored noopener';
      a.setAttribute('data-pl', 'hold_card');
      var t = document.createElement('strong'); t.textContent = p.name; a.appendChild(t);
      /* meta comes from our own markup (the tier pill and the area), so its HTML is kept */
      if (p.meta) { var m = document.createElement('span'); m.className = 'gy-hold-card-meta'; m.innerHTML = p.meta; a.appendChild(m); }
      if (p.why) { var w = document.createElement('span'); w.className = 'gy-hold-card-why'; w.textContent = p.why; a.appendChild(w); }
      var go = document.createElement('span'); go.className = 'gy-hold-card-go';
      go.textContent = gyT('See prices for ' + sp, sp + 'の料金を見る'); a.appendChild(go);
      cards.appendChild(a);
    });
    head.hidden = cards.hidden = !cards.firstChild;
    if (list) {
      box.querySelector('.gy-hold-live-h').textContent = gyT('Every place with a room for ' + sp + ', ' + nightsWord(st) + guests(st), sp + '（' + nightsWord(st) + guests(st).replace(/^、/, '・') + '）に空室のある宿');
      var pl = JSON.parse(list.getAttribute('data-place')), u = new URL('https://www.stay22.com/embed/gm');
      u.searchParams.set('aid', 'gentlyyonder');
      if (pl.lat) { u.searchParams.set('lat', pl.lat); u.searchParams.set('lng', pl.lng); } else u.searchParams.set('address', pl.address);
      u.searchParams.set('checkin', st.in); u.searchParams.set('checkout', st.out);
      if (st.a) u.searchParams.set('adults', st.a);
      /* wide: the list beside a map with prices (two columns, no empty margins); phones: the list alone */
      if (box.clientWidth >= 640) { u.searchParams.set('viewmode', 'all'); u.searchParams.set('listviewexpand', 'true'); }
      else u.searchParams.set('viewmode', 'listview');
      u.searchParams.set('maincolor', '0B63D6');
      u.searchParams.set('ljs', gyJa ? 'ja' : 'en');
      u.searchParams.set('campaign', (page + '__hold_list').replace(/[^A-Za-z0-9]+/g, '_'));
      list.title = gyT('Places with a room for ' + sp + ', with live prices, from Stay22', sp + 'に空室のある宿と料金（Stay22）');
      /* Stay22 shows only a map in a frame narrower than 322px: on phones the list reaches the verdict's edges */
      var vd = hold.closest('.gy-verdict');
      if (vd && box.clientWidth < 330) {
        var cs = getComputedStyle(vd), pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
        list.style.marginLeft = -pl + 'px'; list.style.marginRight = -pr + 'px';
        list.style.width = 'calc(100% + ' + (pl + pr) + 'px)'; list.style.borderRadius = '0';
      }
      if (list.src !== u.toString()) list.src = u.toString();
    }
    box.hidden = false;
  }
  function say(fresh) {
    var st = window.gyStayDates && gyStayDates();
    if (!st || !when) return;
    if (st.own) {
      when.innerHTML = '';
      var b = document.createElement('strong');
      b.textContent = longDay(st.in) + gyT(' to ', '〜') + longDay(st.out);
      when.appendChild(b);
      when.appendChild(document.createTextNode(gyT(', ' + nightsWord(st) + guests(st) + '. Every hotel button on this page now opens this stay.', '、' + nightsWord(st) + guests(st) + '。このページのホテルのボタンは、すべてこの日程で開きます。')));
      when.className = 'gy-hold-when gy-hold-when-own';
      Array.prototype.forEach.call(document.querySelectorAll('.gy-now-dates'), function (d) {
        d.textContent = gyT('Our hotel links open your dates, so the booking site shows what is still free. ', 'ホテルのリンクはあなたの日程で開くので、予約サイトで空室を確かめられます。');
      });
      show(st);
    } else {
      return;   /* the event's nights already stand in the fields and in the green line (2026-12-26) */
    }
    when.hidden = false;
  }
  form.addEventListener('submit', function () {
    setTimeout(function () {
      var t = { in: form.elements['in'].value, n: form.elements['n'].value, a: form.elements['a'].value };
      if (!t.in) return;
      document.querySelectorAll('form.gy-map-dates').forEach(function (f) {
        if (f === form) return;
        f.elements['in'].value = t.in; f.elements['n'].value = t.n; f.elements['a'].value = t.a;
        var fr = f.parentNode.querySelector('iframe');
        if (fr && fr.src) {
          try {
            var u = new URL(fr.src), p = t.in.split('-'), o = new Date(+p[0], +p[1] - 1, +p[2] + (+t.n));
            u.searchParams.set('checkin', t.in);
            u.searchParams.set('checkout', o.getFullYear() + '-' + ('0' + (o.getMonth() + 1)).slice(-2) + '-' + ('0' + o.getDate()).slice(-2));
            u.searchParams.set('adults', t.a);
            if (fr.src !== u.toString()) fr.src = u.toString();
          } catch (e) {}
        }
      });
      say(true);
      if (window.gtag) gtag('event', 'hold_dates', { page: location.pathname });
    }, 0);
  });
  /* one button for the box (operator, 2026-12-26): the dates row has none of its own. What the reader changes is kept at once, so
     the button opens the pick on those dates; the line and the cards for the stay appear only after the button is pressed. */
  var main1 = hold.querySelector('a.gy-hold-btn'), touched = false;
  function keep() {
    var t = { in: form.elements['in'].value, n: form.elements['n'].value, a: form.elements['a'].value };
    if (!t.in || t.in < form.elements['in'].min) return;
    touched = true;
    try { sessionStorage.setItem('gy_trip', JSON.stringify(t)); } catch (e) {}
  }
  form.addEventListener('change', keep);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  if (main1) main1.addEventListener('click', function () { if (touched && form.requestSubmit) { touched = false; form.requestSubmit(); } });
  say(false);
})();

/* Country links (operator, 2026-12-12). CJ's Agoda UK programme pays on bookings made on Agoda's UK site, so readers
   whose browser is set to a UK time zone get Agoda for the hotels we have matched to their Agoda page by hand
   (data/agoda_hotels.json -> data-agoda); everyone else keeps the Booking.com link. Only the time zone is read: nothing
   is stored or sent. */
(function () {
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (!/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/.test(tz)) return;
  Array.prototype.forEach.call(document.querySelectorAll('a[data-agoda]'), function (a) {
    a.href = 'https://www.jdoqocy.com/click-101769790-15735402?url=' + encodeURIComponent(a.getAttribute('data-agoda'));
    a.setAttribute('data-partner', 'agoda');
    if (/Booking\.com/.test(a.textContent)) a.textContent = a.textContent.replace(/Booking\.com/g, 'Agoda');
    else if (/^Check rates at /.test(a.textContent.trim()) && !/ on Agoda$/.test(a.textContent)) a.textContent = a.textContent.trim() + ' on Agoda';
  });
})();
/* Booking.com hotel search box through CJ (operator, 2026-12-16; ops/booking_widget.py places the box on city hubs
   and one-city articles). Booking.com's script loads only when the box nears the screen, with the city filled in.
   North America link 17323532; readers in a UK time zone get the UK programme's link 17323125. A one-pixel image
   from CJ counts the box as shown. Clicks inside it reach GA4 as affiliate_click, placement "bkw". */
(function () {
  var box = document.querySelector('.gy-bkw[data-bkw]');
  if (!box) return;
  /* Booking.com reads the widget's id from the box's own id (bookingAffiliateWidget_<id>), one per CJ link. */
  var uk = window.gyUK && gyUK();
  var link = uk ? '17323125' : '17323532';
  var sel = 'bookingAffiliateWidget_' + (uk ? 'c848139d-9dab-4241-bf2e-93c7147e270d' : '18a018c8-4aa6-48fa-af33-b904bc49b3e6');
  var frame = box.querySelector('.gy-bkw-frame');
  if (!frame) return;
  frame.id = sel;
  var started = false;
  function start() {
    if (started) return;
    started = true;
    var s = document.createElement('script');
    s.src = 'https://www.booking.com/affiliate/prelanding_sdk';
    s.onload = function () {
      try {
        new Booking.AffiliateWidget({
          iframeSettings: { selector: sel, responsive: true },
          widgetSettings: {
            destinationurloverride: 'http://www.jdoqocy.com/click-101769790-' + link + '?sid=',
            ss: box.getAttribute('data-ss'),
            languagecode: 'en'
          }
        });
      } catch (e) {}
    };
    document.head.appendChild(s);
    var px = new Image(1, 1);
    px.src = 'https://www.tqlkg.com/image-101769790-' + link;
  }
  function check() {
    var r = box.getBoundingClientRect();
    if (r.top < innerHeight + 700 && r.bottom > -700) { start(); removeEventListener('scroll', check); }
  }
  addEventListener('scroll', check, { passive: true });
  check();
  addEventListener('blur', function () {
    setTimeout(function () {
      var el = document.activeElement;
      if (el && el.tagName === 'IFRAME' && el.closest && el.closest('.gy-bkw') && window.gtag) {
        gtag('event', 'affiliate_click', { partner: 'booking-cj-widget' + (link === '17323125' ? '-uk' : ''), page: location.pathname, placement: 'bkw', how: 'iframe' });
      }
    }, 0);
  });
})();

/* True reader counts under the verdict button (operator 2026-12-18: social proof that is true, in colour).
   How many readers went on to a partner from this guide in the last 30 days, counted by our own analytics
   (ops/reader_proof.py, daily, to the notify worker). Shown from 10 readers up. Never a live viewer count,
   a stock count or another site's booking numbers. */
(function () {
  var v = document.querySelector('.article .gy-verdict');
  if (!v || !window.fetch) return;
  var p = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
  if (!/^\/(ja\/)?articles\/[a-z0-9-]+$/.test(p)) return;
  fetch('https://gy-notify.gentlyyonder.workers.dev/v1/proof?p=' + encodeURIComponent(p))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !(d.n >= 10) || v.querySelector('.gy-proof-readers')) return;
      var ja = /^ja/.test(document.documentElement.lang || '');
      var n = Number(d.n).toLocaleString(ja ? 'ja-JP' : 'en-GB');
      var el = document.createElement('p');
      el.className = 'gy-proof gy-proof-readers';
      el.innerHTML = '<span class="gy-proof-dot" aria-hidden="true"></span><span>' + (ja
        ? '過去' + (d.days || 30) + '日間で<strong>' + n + '人</strong>の読者が、このガイドから料金を確認しました'
        : '<strong>' + n + ' readers</strong> checked prices from this guide in the last ' + (d.days || 30) + ' days') + '</span>';
      var cta = v.querySelector('.gy-verdict-cta');
      if (cta && cta.parentNode) cta.parentNode.insertBefore(el, cta.nextSibling); else v.appendChild(el);
      if (window.gtag) gtag('event', 'proof_shown', { page: location.pathname, n: d.n });
    })
    .catch(function () {});
})();

/* Your place first (operator 2026-12-20, after Trip.com: "enter Tokyo once and the homepage fills with Tokyo").
   The destinations a reader reads about or searches for are kept in this browser only (localStorage gy_places,
   the last five; nothing is sent anywhere). The homepage then opens with the latest one: where to stay there with
   our first pick, its tours and tickets, its other guides, and the places near it (ops/dest_hubs.py writes
   data/places/<key>.json). "Clear" forgets them. */
(function () {
  var KEY = 'gy_places';
  function load() { try { var l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function save(l) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 5))); } catch (e) {} }
  function remember(k, n) {
    if (!k || !/^[a-z0-9-]{2,60}$/.test(k)) return;
    var l = load().filter(function (x) { return x && x.k !== k; });
    l.unshift({ k: k, n: String(n || k).slice(0, 60) });
    save(l);
  }
  window.gyRememberPlace = remember;
  if (window.gyJa) return;   /* the place pages and their lists are in English */
  var path = location.pathname;
  /* a guide filed under a destination: its breadcrumb is Gently Yonder > Country > Destination > guide */
  var cr = document.querySelectorAll('nav[aria-label="Breadcrumb"] a[href*="places/"]');
  if (cr.length >= 2) {
    var last = cr[cr.length - 1], m = (last.getAttribute('href') || '').match(/places\/([a-z0-9-]+)\.html$/);
    if (m) remember(m[1], last.textContent.trim());
  }
  /* a destination hub itself (its own breadcrumb names the country) */
  var hm = path.match(/\/places\/([a-z0-9-]+)\.html$/), lab = document.querySelector('.gy-arch-head .label');
  if (hm && lab && /destination/i.test(lab.textContent) && cr.length >= 1) {
    var h1 = document.querySelector('.gy-arch-head h1');
    remember(hm[1], h1 ? h1.textContent.trim() : hm[1]);
  }

  /* the homepage */
  var hero = document.querySelector('header.gy-h4-hero');
  if (!hero || !window.fetch) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var sec = null;
  function card(href, title, img, kicker, extra) {
    return '<article class="gy-h4-card"><a class="gy-h4-card-link" href="' + esc(href) + '">'
      + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" width="400" height="267">' : '<span class="gy-mine-noimg" aria-hidden="true"></span>')
      + '<span class="gy-h4-kicker">' + esc(kicker) + '</span><span class="gy-h4-title">' + esc(title) + '</span></a>' + (extra || '') + '</article>';
  }
  function row(title, cards) {
    return cards.length ? '<h3 class="gy-mine-h3">' + esc(title) + '</h3><div class="gy-h4-row gy-mine-row">' + cards.join('') + '</div>' : '';
  }
  function render(d, list) {
    var n = d.n;
    var chips = list.map(function (x, i) {
      return '<button type="button" class="gy-mine-chip' + (x.k === d.k ? ' is-on' : '') + '" data-k="' + esc(x.k) + '">'
        + esc(x.n) + (i === 0 ? ' <span>Recently viewed</span>' : '') + '</button>';
    });
    (d.near || []).forEach(function (x) {
      if (!list.some(function (y) { return y.k === x[0]; }))
        chips.push('<button type="button" class="gy-mine-chip" data-k="' + esc(x[0]) + '">' + esc(x[1]) + ' <span>' + esc(x[3]) + ' km</span></button>');
    });
    /* the trip planner (plan.html): the reader's saved plan for this place, or a way to make one */
    function planLine(d) {
      var pl = null;
      try { pl = JSON.parse(localStorage.getItem('gy_plan') || 'null'); } catch (e) {}
      var t = new Date(), td = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
      if (pl && pl.p === d.k && pl.in >= td)
        return '<p class="gy-mine-plan"><a class="gy-mine-plan-a" href="plan.html?p=' + esc(d.k) + '&in=' + esc(pl.in) + '&n=' + esc(pl.n) + '&a=' + esc(pl.a) + '">Open your ' + esc(d.n) + ' trip plan</a></p>';
      return '<p class="gy-mine-plan"><a class="gy-mine-plan-a" href="plan.html?p=' + esc(d.k) + '">Plan your dates in ' + esc(d.n) + '</a>: the hotels to hold, what is on and what to book ahead.</p>';
    }
    var stay = (d.stay || []).map(function (r, i) {
      var extra = '';
      if (i === 0 && d.pick && d.pick.h) {
        extra = '<p class="gy-h4-pick">Our first pick: <strong>' + esc(d.pick.n) + '</strong></p>'
          + '<a class="gy-h4-rate" data-pl="home_mine" href="' + esc(d.pick.h) + '" rel="nofollow sponsored noopener" target="_blank">Check rates</a>';
      }
      return card(r[0], r[1], r[2], 'Where to stay', extra);
    });
    var tours = (d.do || []).map(function (r) { return card(r[0], r[1], r[2], 'Tours and tickets'); });
    var more = (d.more || []).map(function (r) { return card(r[0], r[1], r[2], r[3] || 'Guide'); });
    var near = (d.near || []).map(function (x) { return card('places/' + x[0] + '.html', x[1], x[2], 'About ' + x[3] + ' km from ' + n); });
    var html = '<div class="gy-section-head"><h2 id="gy-mine-h">' + esc(n) + ', picked up where you left off</h2>'
      + '<button type="button" class="gy-mine-clear">Clear</button></div>'
      + '<div class="gy-mine-chips" role="group" aria-label="Your places">' + chips.join('') + '</div>'
      + planLine(d)
      + row('Where to stay in ' + n, stay) + row('Tours and tickets in ' + n, tours) + row('More for ' + n, more)
      + row('Near ' + n, near)
      + '<p class="gy-mine-note">Kept in this browser only, from the guides you opened. <a href="' + esc(d.hub) + '">Everything on ' + esc(n) + '</a></p>';
    if (!sec) {
      sec = document.createElement('section');
      sec.className = 'gy-h4-sec gy-mine';
      sec.setAttribute('aria-labelledby', 'gy-mine-h');
      hero.parentNode.insertBefore(sec, hero.nextSibling);
      sec.addEventListener('click', function (e) {
        var c = e.target.closest('.gy-mine-chip'), x = e.target.closest('.gy-mine-clear'), a = e.target.closest('a');
        if (c) { show(c.getAttribute('data-k'), false); if (window.gtag) gtag('event', 'home_click', { block: 'mine_chip', target: c.getAttribute('data-k') }); }
        else if (x) { try { localStorage.removeItem(KEY); } catch (er) {} sec.remove(); sec = null; if (window.gtag) gtag('event', 'home_click', { block: 'mine_clear' }); }
        else if (a && window.gtag && !a.matches('[rel~="sponsored"]')) gtag('event', 'home_click', { block: 'mine', target: a.getAttribute('href') });
      });
    }
    sec.innerHTML = html;
  }
  function show(k, first) {
    fetch('data/places/' + encodeURIComponent(k) + '.json', { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.n) return;
        var list = load();
        if (!first) { remember(d.k, d.n); list = load(); }
        render(d, list);
        if (first && window.gtag) gtag('event', 'home_mine_view', { place: d.k });
      }).catch(function () {});
  }
  var l0 = load();
  if (l0.length) show(l0[0].k, true);
  /* the homepage search: a destination the reader picks or types is remembered too */
  var form = hero.querySelector('form'), input = form && form.querySelector('input');
  if (form && input) {
    var idx = null;
    var match = function (q) {
      q = q.trim().toLowerCase();
      if (!idx || q.length < 3) return null;
      for (var k in idx) if (idx[k].toLowerCase() === q || k === q.replace(/\s+/g, '-')) return [k, idx[k]];
      return null;
    };
    input.addEventListener('focus', function () {
      if (idx) return;
      fetch('data/places/index.json', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { idx = d || {}; }).catch(function () {});
    });
    form.addEventListener('submit', function () { var m = match(input.value); if (m) remember(m[0], m[1]); });
    form.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="places/"]');
      var m2 = a && (a.getAttribute('href') || '').match(/places\/([a-z0-9-]+)\.html$/);
      if (m2 && idx && idx[m2[1]]) remember(m2[1], idx[m2[1]]);
    });
  }
})();

/* ---------------------------------------------------------------------------------------------------------------
   Verdict A/B tests (operator 2026-12-20: "decide the verdict's words and colour by numbers").
   Each browser is put in arm a or b of the running test once, at random, and keeps it (localStorage gy_ab), so a
   reader sees one version on every page. GA4 gets two events per arm: ab_<test>_<arm>_view when the verdict's
   button has been on screen (half of it, once per page) and ab_<test>_<arm>_click when a partner link in the
   verdict is clicked. Event names, not parameters, carry the arm, so ops/ab_report.py can read them without a
   custom dimension. Arm a is always the page as published. Both arms say only true things.
   Test v1 (21 to 26 Dec 2026, the main button's words) ended without a winner: 14 of 493 against 19 of 567; the published words stay.
   Test v2 (from 2026-12-26): which pick a stay guide names first.
     a  "Our #1 pick" as published: the most luxurious of the three quick picks
     b  the guide's own good-value quick pick (else its comfortable one), named as that, with its own checked link
   Both are the guide's picks and each is called what it is. Guides whose first pick is not the luxurious one take no part.
   --------------------------------------------------------------------------------------------------------------- */
(function () {
  var TEST = 'v2';
  var v = document.querySelector('.article .gy-verdict');
  if (!v || window.gyJa) return;
  var btn = v.querySelector('a.gy-hold-btn[rel~="sponsored"]'), nameEl = v.querySelector('.gy-hold-pick strong'), meta = v.querySelector('.gy-hold-meta');
  if (!btn || !nameEl || !meta || !meta.querySelector('[data-tier="splurge"]')) return;
  var alt = null;
  ['value', 'comfortable'].some(function (tier) {
    return Array.prototype.some.call(document.querySelectorAll('.gy-quick-picks li'), function (li) {
      var pill = li.querySelector('[data-tier="' + tier + '"]'), a = li.querySelector('a.gy-qp-rates, a.gy-hotel-name[rel~="sponsored"]'), n = li.querySelector('strong');
      if (!pill || !a || !n) return false;
      alt = { a: a, name: n.textContent.trim(), meta: (li.querySelector('.gy-qp-meta') || pill).innerHTML, word: tier === 'value' ? 'Our good-value pick: ' : 'Our comfortable pick: ' };
      return true;
    });
  });
  if (!alt) return;
  var st = {};
  try { st = JSON.parse(localStorage.getItem('gy_ab') || '{}') || {}; } catch (e) {}
  if (st[TEST] !== 'a' && st[TEST] !== 'b') {
    st[TEST] = Math.random() < 0.5 ? 'a' : 'b';
    try { localStorage.setItem('gy_ab', JSON.stringify(st)); } catch (e) { return; }  /* no storage: no test */
  }
  var arm = st[TEST];
  if (arm === 'b') {
    nameEl.previousSibling.nodeValue = alt.word;
    nameEl.textContent = alt.name;
    meta.innerHTML = alt.meta;
    btn.href = alt.a.href;
    if (alt.a.getAttribute('data-agoda')) btn.setAttribute('data-agoda', alt.a.getAttribute('data-agoda')); else btn.removeAttribute('data-agoda');
    btn.textContent = 'Check rates at ' + alt.name;
    var tag = document.querySelector('.gy-aff-bar-pick .gy-aff-bar-tag');   /* the sticky bar names the same pick; its link follows the button */
    if (tag) tag.textContent = alt.word + alt.name;
  }
  var kind = 'stay';
  function send(what) {
    if (window.gtag) gtag('event', 'ab_' + TEST + '_' + arm + '_' + what, { ab_test: TEST, ab_arm: arm, ab_kind: kind, page: location.pathname });
  }
  var seen = false;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = true; send('view'); io.disconnect(); } });
    }, { threshold: 0.5 });
    io.observe(btn);
  }
  v.addEventListener('click', function (e) {
    var a = e.target.closest('a[rel~="sponsored"]');
    if (a) send('click');
  });
})();

/* The trip planner box on information pages (ops/add_bridge.py plan_box, 2026-12-20): the place list for "Where",
   no past arrival dates, and a GA4 count of plans started from an article. */
(function () {
  var fs = document.querySelectorAll('form.gy-planbox');
  if (!fs.length) return;
  var t = new Date(), td = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
  Array.prototype.forEach.call(fs, function (f) {
    if (f.elements['in']) f.elements['in'].min = td;
    var dl = f.querySelector('datalist');
    if (dl) {
      var fill = function () {
        if (dl.options.length) return;
        fetch(f.getAttribute('action').replace(/plan\.html$/, 'data/places/index.json')).then(function (r) { return r.json(); }).then(function (j) {
          dl.innerHTML = Object.keys(j).map(function (k) { return j[k]; }).sort().map(function (n) { return '<option value="' + n.replace(/"/g, '&quot;') + '">'; }).join('');
        }).catch(function () {});
      };
      f.addEventListener('focusin', fill);
    }
    /* Room search (operator, 2026-12-26): the form opens the partner's rooms for the place and the reader's dates. The dates are
       kept for the visit, like those given on a hotel map. Without this script the form still opens the trip planner. The link is
       built as a real link and clicked, so the click handler at the top tags and counts it like every other partner link. */
    if (f.classList.contains('gy-findrooms') && GY_CJ_BOOKING) {
      var kept = null;
      try { kept = JSON.parse(sessionStorage.getItem('gy_trip') || 'null'); } catch (e) {}
      if (kept && kept.in >= td) {
        f.elements['in'].value = kept.in;
        if (f.elements.n.querySelector('option[value="' + kept.n + '"]')) f.elements.n.value = kept.n;
        if (f.elements.a) f.elements.a.value = kept.a || '2';
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var p = f.elements.p, q = f.elements.q, land = f.getAttribute('data-land') || '';
        var name = q ? q.value.trim() : p.options ? p.options[p.selectedIndex].textContent.trim() : p.getAttribute('data-name');
        var day = f.elements['in'].value, n = f.elements.n.value, a = (f.elements.a && f.elements.a.value) || '2';
        if (!name || !day) return;
        try { sessionStorage.setItem('gy_trip', JSON.stringify({ in: day, n: n, a: a })); } catch (err) {}
        var d = day.split('-'), o = new Date(+d[0], +d[1] - 1, +d[2] + (+n));
        var bu = new URL('https://www.booking.com/searchresults.html');
        bu.searchParams.set('ss', name + (land && name !== land ? ', ' + land : ''));
        bu.searchParams.set('checkin', day);
        bu.searchParams.set('checkout', o.getFullYear() + '-' + ('0' + (o.getMonth() + 1)).slice(-2) + '-' + ('0' + o.getDate()).slice(-2));
        bu.searchParams.set('group_adults', a); bu.searchParams.set('no_rooms', 1);
        var uk = GY_CJ_BOOKING_UK && window.gyUK && gyUK(), ap = !uk && GY_CJ_BOOKING_APAC && window.gyAPAC && gyAPAC();
        var cj = new URL(uk ? GY_CJ_BOOKING_UK : ap ? GY_CJ_BOOKING_APAC : GY_CJ_BOOKING);
        cj.searchParams.set('url', bu.toString());
        var l = document.createElement('a');
        l.href = cj.toString(); l.target = '_blank'; l.rel = 'nofollow sponsored noopener'; l.hidden = true;
        l.setAttribute('data-pl', f.getAttribute('data-pl') || 'findrooms');
        l.setAttribute('data-partner', 'booking-cj-search' + (uk ? '-uk' : ap ? '-apac' : ''));
        f.appendChild(l); l.click(); f.removeChild(l);
      });
      return;
    }
    f.addEventListener('submit', function () {
      if (window.gtag) gtag('event', 'planbox', { page: location.pathname, place: (f.elements.p && f.elements.p.value) || 'typed' });
    });
  });
})();

/* Homepage rows as carousels (operator 2026-12-22: "move them along every 6 seconds or so"). Each row of photo cards
   (build_home.py, .gy-h4-row) shows four (two on mid screens) and moves on by one card every 6 seconds, back to the
   start after the last. It waits while the pointer, the keyboard or a finger is on the row, runs only while the row is
   on screen and the tab is open, and never moves by itself for readers who ask for reduced motion; the previous and
   next buttons and a sideways swipe always work. */
(function () {
  var rows = document.querySelectorAll('.gy-h4-row');
  if (!rows.length) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(rows, function (row) {
    if (row.children.length < 5) return;
    row.classList.add('is-reel');
    var held = false, seen = false, until = 0;
    function step() { var c = row.children[0]; return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || getComputedStyle(row).gap || 0) : 0; }
    function move(d) {
      var end = row.scrollWidth - row.clientWidth - 2;
      if (d > 0 && row.scrollLeft >= end) row.scrollTo({ left: 0, behavior: still ? 'auto' : 'smooth' });
      else if (d < 0 && row.scrollLeft <= 2) row.scrollTo({ left: row.scrollWidth, behavior: still ? 'auto' : 'smooth' });
      else row.scrollBy({ left: d * step(), behavior: still ? 'auto' : 'smooth' });
    }
    var head = row.parentNode.querySelector('.gy-section-head');
    if (head) {
      var b = document.createElement('span');
      b.className = 'gy-reel-btns';
      b.innerHTML = '<button type="button" aria-label="' + gyT('Previous', '前へ') + '">\u2039</button><button type="button" aria-label="' + gyT('Next', '次へ') + '">\u203a</button>';
      b.children[0].addEventListener('click', function () { until = Date.now() + 12000; move(-1); });
      b.children[1].addEventListener('click', function () { until = Date.now() + 12000; move(1); });
      head.insertBefore(b, head.querySelector('.gy-section-more'));
    }
    row.addEventListener('mouseenter', function () { held = true; });
    row.addEventListener('mouseleave', function () { held = false; });
    row.addEventListener('focusin', function () { held = true; });
    row.addEventListener('focusout', function () { held = false; });
    row.addEventListener('touchstart', function () { until = Date.now() + 12000; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(row);
    else seen = true;
    if (!still) setInterval(function () { if (seen && !held && !document.hidden && Date.now() > until) move(1); }, 6000);
  });
})();

/* TourRadar's price list (ops/add_tourradar_widget.py): its script loads only when the reader comes near the box, and a
   click inside it (shadow DOM) is counted like any other partner click. */
(function () {
  var box = document.querySelector('.gy-trw x-tr-tours');
  if (!box) return;
  function load() {
    var s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://assets.api.b2b.tourradar.com/widgets/loader.js';
    document.head.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '600px' });
    io.observe(box);
  } else load();
  box.addEventListener('click', function (e) {
    var a = (e.composedPath ? e.composedPath() : []).filter(function (n) { return n.tagName === 'A' && /tourradar\.com/.test(n.href || ''); })[0];
    if (a && window.gtag) gtag('event', 'affiliate_click', { partner: 'tourradar.com', page: location.pathname, placement: 'widget' });
  });
})();
