/* Gently Yonder: the My trips dock (operator 2026-12-22: "show the app on screen all the time, instead of the
 * pre-flight checklist"). The file keeps its old name because add_email_popup.py and several page builders load it.
 *
 * Three shapes, chosen by the room the page leaves (styles: section 27 of style-v2.css):
 *  - card: wide screens whose right margin holds it, from the first screen: a screenshot of the app and two links;
 *  - tab:  a small "My trips" button in the corner, on narrower screens, or once the reader makes the card smaller;
 *  - bar:  phones, a slim bar at the foot of the screen.
 * The tab and the bar wait until the reader has scrolled past the first screen, so the verdict and its partner button
 * keep the first screen to themselves, and the bar steps aside while another bar sits at the foot (the eSIM partner
 * bar, an offer's last days). Only one thing is stored: whether the reader made it smaller (local storage).
 */
(function () {
  "use strict";
  var ME = document.currentScript;
  var ROOT = (ME && ME.getAttribute("data-root")) || "";
  if (/\/trips-app\.html$/.test(location.pathname)) return;
  var APP = "https://app.gentlyyonder.com/", HOW = ROOT + "trips-app.html", KEY = "gy_dock_small";
  var ja = document.documentElement.lang === "ja";
  var T = ja
    ? { h: "My trips", free: "無料・英語", p: "旅の予約・日付・費用をひとつの画面に。", go: "開く", how: "使い方", tab: "My trips", small: "小さくする", bar: "旅の予約・日付・費用をひとつに" }
    : { h: "My trips", free: "free", p: "Every booking, date and cost of your trip on one screen, and what is still to book.", go: "Open My trips", how: "How it works", tab: "My trips", small: "Make this smaller", bar: "Your bookings, dates and costs in one place" };
  var small = false;
  try { small = localStorage.getItem(KEY) === "1"; } catch (e) {}

  function track(action, shape) {
    if (typeof window.gtag === "function") window.gtag("event", "app_dock", { action: action, shape: shape });
  }

  var el = document.createElement("aside");
  el.className = "gy-dock";
  el.setAttribute("aria-label", "My trips");
  el.hidden = true;
  el.innerHTML =
    '<div class="gy-dock-card">'
    + '<a class="gy-dock-shot" href="' + HOW + '" data-a="shot"><img src="' + ROOT + 'images/app/trip-thumb.webp" width="224" height="92" alt="My trips showing a sample trip to Rome" loading="lazy" decoding="async"></a>'
    + '<p class="gy-dock-h"><strong>' + T.h + '</strong> <span>' + T.free + '</span></p>'
    + '<p class="gy-dock-p">' + T.p + '</p>'
    + '<p class="gy-dock-acts"><a class="gy-dock-go" href="' + APP + '" data-a="open">' + T.go + '</a><a class="gy-dock-how" href="' + HOW + '" data-a="how">' + T.how + '</a></p>'
    + '<button type="button" class="gy-dock-x" aria-label="' + T.small + '">\u2212</button>'
    + '</div>'
    + '<a class="gy-dock-tab" href="' + APP + '" data-a="open">' + T.tab + '</a>'
    + '<div class="gy-dock-bar"><a class="gy-dock-bar-t" href="' + HOW + '" data-a="how"><strong>' + T.h + '</strong> <span>' + T.bar + '</span></a>'
    + '<a class="gy-dock-go" href="' + APP + '" data-a="open">' + (ja ? T.go : "Open") + '</a>'
    + '<button type="button" class="gy-dock-x" aria-label="' + T.small + '">\u2212</button></div>';

  /* On a guide filed under one place (its breadcrumb ends in places/<key>.html), "Open My trips" becomes "Save this
     trip": the app opens a new trip with that place and, at the moment of the click, the dates the reader gave on a
     hotel map or the event's nights (gyStayDates in gy-reveal.js). */
  var where = "", crumbs = document.querySelectorAll('nav[aria-label="Breadcrumb"] a[href*="places/"]');
  if (crumbs.length >= 2) {
    var pm = (crumbs[crumbs.length - 1].getAttribute("href") || "").match(/places\/([a-z0-9-]+)\.html$/);
    if (pm) where = pm[1];
  }
  if (!where) { var hm = location.pathname.match(/\/places\/([a-z0-9-]+)\.html$/); if (hm && crumbs.length >= 1) where = hm[1]; }
  if (where && !ja) {
    Array.prototype.forEach.call(el.querySelectorAll(".gy-dock-card .gy-dock-go"), function (a) { a.textContent = "Save this trip in My trips"; });
    el.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[data-a="open"]');
      if (!a) return;
      var d = window.gyStayDates && window.gyStayDates();
      a.href = APP + "#/new?place=" + encodeURIComponent(where) + (d ? "&in=" + d.in + "&out=" + d.out : "");
    }, true);
  }

  var shape = "";
  // the right edge of what the reader reads, so the card never covers it
  function contentRight() {
    var r = 0, list = document.querySelectorAll("main p, main h1, main h2, main table, main figure, article p, .gy-verdict");
    for (var i = 0; i < list.length && i < 400; i++) {
      var b = list[i].getBoundingClientRect();
      if (b.width && b.right > r) r = b.right;
    }
    return r || window.innerWidth;
  }
  function otherBar() {
    var list = document.querySelectorAll(".gy-aff-bar, .gy-promo-bar, .sticky-cta");
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.hidden || n === el) continue;
      var s = getComputedStyle(n), b = n.getBoundingClientRect();
      if (s.display !== "none" && s.visibility !== "hidden" && b.height > 0 && b.top < window.innerHeight) return Math.ceil(window.innerHeight - b.top);
    }
    return 0;
  }
  var wideRoom = false;
  function measure() { wideRoom = window.innerWidth >= 1100 && window.innerWidth - contentRight() >= 240; }
  function place() {
    var phone = window.innerWidth < 768, past = window.scrollY > window.innerHeight * 0.9;
    var next = wideRoom && !small ? "card" : phone && !small ? "bar" : "tab";
    var under = otherBar();             // a partner bar at the foot: phones give way to it, wider screens sit above it
    var show = next === "card" || (past && !(next === "bar" && under));
    el.style.bottom = under && next !== "bar" ? under + 12 + "px" : "";
    if (next !== shape) { el.className = "gy-dock gy-dock--" + next; shape = next; }
    el.hidden = !show;
    document.documentElement.classList.toggle("gy-dock-pad", show && next === "bar");
  }
  var queued = false;
  function soon() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; place(); }); } }

  el.addEventListener("click", function (e) {
    var x = e.target.closest ? e.target.closest(".gy-dock-x") : null;
    if (x) {
      small = true;
      try { localStorage.setItem(KEY, "1"); } catch (err) {}
      track("small", shape); place();
      return;
    }
    var a = e.target.closest ? e.target.closest("a[data-a]") : null;
    if (a) track(a.getAttribute("data-a"), shape);
  });

  function start() {
    document.body.appendChild(el);
    measure(); place();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", function () { measure(); soon(); });
    // partner scripts and late images move things after load
    setTimeout(function () { measure(); place(); }, 1500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
