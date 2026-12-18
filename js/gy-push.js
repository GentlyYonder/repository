/* Push reminders (services/gy-notify). Opt-in only: nothing is asked until the reader clicks.
   Trip boxes (.gy-trip) get "Remind me on this device"; elements with data-gy-push="rules" subscribe to rule changes.
   Stored on our side: the browser's push address, the departure date, the destination slug and the page path.
   No name, no email. Turning it off: the same button, or the browser's site settings. */
(function () {
  var API = 'https://gy-notify.gentlyyonder.workers.dev';
  var KEY = 'BLv-FNQNeJuSR60Vd6ZI2SuSV5VjozS8MkKJ4pF084ysjBQ_pjKRzt6muC_KLm4dGTbyZESJneJfMUElZCUwkVY';
  var ua = navigator.userAgent;
  var iosBrowser = /iP(hone|ad|od)/.test(ua) && !window.navigator.standalone;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || iosBrowser) return;
  var ja = (document.documentElement.lang || '').indexOf('ja') === 0;
  var T = ja ? {
    trip: 'この端末に出発日のリマインダーを送る（90日・30日・7日前など）', rules: 'ルールが変わったら通知する',
    on: '通知を受け取る設定にしました。', off: '通知を止めました。', stop: '通知を止める',
    denied: 'ブラウザで通知がブロックされています。', err: '設定できませんでした。時間をおいて試してください。', date: '先に出発日を入れてください。'
  } : {
    trip: 'Remind me on this device (90, 30 and 7 days before, and the day before)', rules: 'Tell me when a rule changes',
    on: 'Done: reminders will come to this device.', off: 'Reminders stopped.', stop: 'Stop reminders',
    denied: 'Notifications are blocked for this site in your browser settings.', err: 'That did not work. Please try again later.', date: 'Add your departure date first.'
  };
  function u8(b64) {
    var p = '='.repeat((4 - b64.length % 4) % 4), s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'));
    var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a;
  }
  function ev(name) { try { if (window.gtag) gtag('event', name); } catch (e) {} }
  async function getSub(create) {
    var reg = (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'));
    if (create && !reg.active) reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(KEY) });
    return sub;
  }
  async function on(payload) {
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denied';
    var sub = await getSub(true);
    payload.sub = sub.toJSON(); payload.lang = ja ? 'ja' : 'en';
    var r = await fetch(API + '/v1/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return r.ok ? 'ok' : 'error';
  }
  async function off() {
    var sub = await getSub(false);
    if (!sub) return 'ok';
    await fetch(API + '/v1/push/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
    await sub.unsubscribe();
    return 'ok';
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function button(label) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gy-push-btn'; b.textContent = label; return b;
  }
  function note(box, text) {
    var n = box.querySelector('.gy-push-note');
    if (!n) { n = document.createElement('p'); n.className = 'gy-push-note'; n.setAttribute('role', 'status'); box.appendChild(n); }
    n.textContent = text;
  }
  function wire(box, label, build) {
    var b = button(label); box.appendChild(b);
    var active = false;
    getSub(false).then(function (existing) {
      active = !!existing && localStorage.getItem('gy_push') === '1';
      if (active) b.textContent = T.stop;
    }).catch(function () {});
    b.addEventListener('click', async function () {
      b.disabled = true;
      try {
        if (active) { await off(); localStorage.removeItem('gy_push'); active = false; b.textContent = label; note(box, T.off); ev('push_off'); }
        else {
          var payload = build(); if (!payload) { note(box, T.date); b.disabled = false; return; }
          var r = await on(payload);
          if (r === 'ok') { localStorage.setItem('gy_push', '1'); active = true; b.textContent = T.stop; note(box, T.on); ev('push_on'); }
          else note(box, r === 'denied' ? T.denied : T.err);
        }
      } catch (e) { note(box, T.err); }
      b.disabled = false;
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.gy-trip'), function (box) {
    var form = box.querySelector('form'); if (!form) return;
    wire(box, T.trip, function () {
      var d = form.elements.d && form.elements.d.value; if (!d) return null;
      var place = slug(box.getAttribute('data-city'));
      return { topics: place ? ['place:' + place] : [], trip: { date: d, place: place || undefined, path: location.pathname } };
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-gy-push="rules"]'), function (box) {
    wire(box, T.rules, function () {
      var place = slug(box.getAttribute('data-place'));
      return { topics: place ? ['place:' + place] : ['rules'] };
    });
  });
})();
