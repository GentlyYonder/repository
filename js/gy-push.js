/* Push alerts (services/gy-notify). Opt-in only: nothing is asked until the reader clicks.
   - Trip boxes (.gy-trip): reminders before the departure date the reader typed.
   - Boxes with data-gy-push="rules": alerts when a rule, fee or tax changes; data-place="<slug>" narrows it to a place.
   Stored on our side: the browser's push address, the topics, and for a trip its date, destination slug and page path.
   No name, no email. Each box turns only its own alert on or off (localStorage gy_push_topics remembers which).
   The styles live here so a reader whose browser kept an older style-v2.css still sees them. */
(function () {
  var API = 'https://gy-notify.gentlyyonder.workers.dev';
  var KEY = 'BLv-FNQNeJuSR60Vd6ZI2SuSV5VjozS8MkKJ4pF084ysjBQ_pjKRzt6muC_KLm4dGTbyZESJneJfMUElZCUwkVY';
  var ua = navigator.userAgent;
  var iosBrowser = /iP(hone|ad|od)/.test(ua) && !window.navigator.standalone;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || iosBrowser) return;
  var ja = (document.documentElement.lang || '').indexOf('ja') === 0;
  var T = ja ? {
    tripOff: 'この端末に出発前リマインダーを送る', tripHint: '出発の約90日・30日・7日前と前日に、この端末へお知らせします。',
    rulesOff: 'ルール変更の通知をオンにする', on: '通知オン', tripOnText: 'この端末に出発前リマインダーが届きます。',
    rulesOnText: 'ルール・料金・税が変わったら、この端末にお知らせします。', stop: 'オフにする',
    offDone: '通知をオフにしました。', denied: 'このサイトの通知がブラウザでブロックされています。ブラウザの設定で許可してください。',
    err: '設定できませんでした。少し時間をおいて試してください。', date: '先に出発日を入れてください。', busy: '設定中…'
  } : {
    tripOff: 'Send trip reminders to this device', tripHint: 'About 90, 30 and 7 days before you go, and the day before.',
    rulesOff: 'Turn on change alerts', on: 'Alerts on', tripOnText: 'Trip reminders will come to this device.',
    rulesOnText: 'You will get an alert on this device when a rule, fee or tax changes.', stop: 'Turn off',
    offDone: 'Alerts turned off.', denied: 'Notifications are blocked for this site. Allow them in your browser settings.',
    err: 'That did not work. Please try again in a moment.', date: 'Add your departure date first.', busy: 'One moment…'
  };
  var BELL = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  var CHECK = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  if (!document.getElementById('gy-push-css')) {
    var css = document.createElement('style'); css.id = 'gy-push-css';
    css.textContent =
      '.gy-push-box{margin:18px 0 22px;padding:14px 16px;border-radius:var(--ts-r,12px);background:var(--ts-soft,#F5F6F8);border:1px solid var(--ts-line,#E5E7EB)}' +
      '.gy-push-box.is-on{background:var(--ts-bg,#fff);border:2px solid var(--navy,#172033)}' +
      '.gy-push-lead{margin:0 0 10px;font:600 .98rem/1.45 var(--sans,system-ui),sans-serif;color:var(--navy,#172033)}' +
      '.gy-push-hint{margin:6px 0 0;font:.85rem/1.4 var(--sans,system-ui),sans-serif;color:var(--ts-mute,#5B6576)}' +
      '.gy-push-btn{display:inline-flex;align-items:center;gap:8px;margin:2px 10px 0 0;padding:11px 18px;border:0;border-radius:999px;' +
      'background:var(--navy,#172033);color:#fff;font:700 .95rem/1.2 var(--sans,system-ui),sans-serif;cursor:pointer;box-shadow:0 2px 6px rgba(23,32,51,.18)}' +
      '.gy-push-btn:hover,.gy-push-btn:focus-visible{filter:brightness(1.25)}' +
      '.gy-push-btn[disabled]{opacity:.6;cursor:default}' +
      '.gy-push-state{display:none;align-items:center;gap:8px;flex-wrap:wrap;font:700 .95rem/1.3 var(--sans,system-ui),sans-serif;color:var(--navy,#172033)}' +
      '.gy-push-box.is-on .gy-push-state{display:flex}.gy-push-box.is-on .gy-push-btn,.gy-push-box.is-on .gy-push-hint{display:none}' +
      '.gy-push-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:var(--navy,#172033);color:#fff}' +
      '.gy-push-stop{margin-left:4px;padding:0;border:0;background:none;color:var(--navy,#172033);font:600 .9rem var(--sans,system-ui),sans-serif;text-decoration:underline;cursor:pointer}' +
      '.gy-push-note{margin:8px 0 0;font:.88rem/1.4 var(--sans,system-ui),sans-serif;color:var(--ts-mute,#5B6576)}';
    document.head.appendChild(css);
  }

  function u8(b64) {
    var p = '='.repeat((4 - b64.length % 4) % 4), s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'));
    var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a;
  }
  function ev(name, key) { try { if (window.gtag) gtag('event', name, { push_topic: key }); } catch (e) {} }
  function load() { try { return JSON.parse(localStorage.getItem('gy_push_topics') || '[]'); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem('gy_push_topics', JSON.stringify(a)); } catch (e) {} }
  async function reg() {
    return (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'));
  }
  async function getSub(create) {
    var r = await reg();
    if (create && !r.active) r = await navigator.serviceWorker.ready;
    var sub = await r.pushManager.getSubscription();
    if (!sub && create) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(KEY) });
    return sub;
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function render(box, key, offLabel, onText, hint, build) {
    box.classList.add('gy-push-box');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gy-push-btn';
    b.innerHTML = BELL + '<span></span>'; b.lastChild.textContent = offLabel;
    var h = document.createElement('p'); h.className = 'gy-push-hint'; h.textContent = hint || '';
    var st = document.createElement('div'); st.className = 'gy-push-state'; st.setAttribute('role', 'status');
    st.innerHTML = '<span class="gy-push-badge">' + CHECK + '<span></span></span><span class="gy-push-ontext"></span>';
    st.querySelector('.gy-push-badge span').textContent = T.on;
    st.querySelector('.gy-push-ontext').textContent = onText;
    var stop = document.createElement('button'); stop.type = 'button'; stop.className = 'gy-push-stop'; stop.textContent = T.stop;
    st.appendChild(stop);
    var note = document.createElement('p'); note.className = 'gy-push-note'; note.setAttribute('role', 'status');
    box.appendChild(b); if (hint) box.appendChild(h); box.appendChild(st); box.appendChild(note);
    function show(on) { box.classList.toggle('is-on', on); }
    var topics = load();
    show(topics.indexOf(key) >= 0 || (key.indexOf('place:') === 0 && topics.indexOf('rules') >= 0));
    getSub(false).then(function (s) { if (!s) { save([]); show(false); } }).catch(function () {});

    b.addEventListener('click', async function () {
      var payload = build(); if (!payload) { note.textContent = T.date; return; }
      b.disabled = true; note.textContent = T.busy;
      try {
        var perm = await Notification.requestPermission();
        if (perm !== 'granted') { note.textContent = T.denied; b.disabled = false; return; }
        var sub = await getSub(true);
        payload.sub = sub.toJSON(); payload.lang = ja ? 'ja' : 'en';
        var r = await post('/v1/push/subscribe', payload);
        if (!r.ok) throw new Error('subscribe');
        var t = load(); if (t.indexOf(key) < 0) t.push(key); save(t);
        show(true); note.textContent = ''; ev('push_on', key);
      } catch (e) { note.textContent = T.err; }
      b.disabled = false;
    });
    stop.addEventListener('click', async function () {
      stop.disabled = true;
      try {
        var sub = await getSub(false);
        var t = load().filter(function (x) { return x !== key; });
        if (sub) {
          var r = await post('/v1/push/remove', key === 'trip' ? { endpoint: sub.endpoint, trip: true } : { endpoint: sub.endpoint, topics: [key] });
          var left = r.ok ? (await r.json()).left : 1;
          if (!left) { await sub.unsubscribe(); t = []; }
        }
        save(t); show(false); note.textContent = T.offDone; ev('push_off', key);
      } catch (e) { note.textContent = T.err; }
      stop.disabled = false;
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.gy-trip'), function (box) {
    var form = box.querySelector('form'); if (!form) return;
    var holder = document.createElement('div'); box.appendChild(holder);
    render(holder, 'trip', T.tripOff, T.tripOnText, T.tripHint, function () {
      var d = form.elements.d && form.elements.d.value; if (!d) return null;
      var place = slug(box.getAttribute('data-city'));
      return { topics: [], trip: { date: d, place: place || undefined, path: location.pathname } };
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-gy-push="rules"]'), function (box) {
    var place = slug(box.getAttribute('data-place'));
    var key = place ? 'place:' + place : 'rules';
    render(box, key, T.rulesOff, T.rulesOnText, '', function () { return { topics: [key] }; });
  });
  /* dates not announced yet (ops/add_datewatch.py): one alert when they are, then the browser is taken off that list */
  Array.prototype.forEach.call(document.querySelectorAll('[data-datewatch]'), function (box) {
    var id = box.getAttribute('data-datewatch'); if (!/^[a-z0-9-]{2,70}$/.test(id)) return;
    var holder = document.createElement('div'); box.appendChild(holder); box.hidden = false;
    render(holder, 'event:' + id, 'Tell me when they are out', 'One alert on this device when the dates are out.', 'One alert on this device. No email, no sign-up.',
      function () { return { topics: ['event:' + id] }; });
  });
})();
