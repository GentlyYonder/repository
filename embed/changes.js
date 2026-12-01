/* Gently Yonder travel-changes embed (CC BY 4.0). Usage on any page:
   <div data-gy-changes="Tokyo"></div>
   <script src="https://gentlyyonder.com/embed/changes.js" async></script>
   data-gy-changes: a place or country name (case-insensitive; a country shows all its cities), or "all"; data-gy-stays="off" hides the places-to-stay link (an affiliate link). data-gy-limit: max rows (default 6). */
(function () {
  var API = (window.GY_API || "https://gentlyyonder.com/api/v1/changes.json");
  var LABEL = { "in-force": "In force", scheduled: "Adopted", planned: "Planned", proposed: "Proposed" };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function stays(box, place) {
    if (!place || box.getAttribute("data-gy-stays") === "off") return "";
    var u = "https://www.stay22.com/allez/booking?aid=gentlyyonder&campaign=gy-embed&link=" +
      encodeURIComponent("https://www.booking.com/searchresults.html?ss=" + encodeURIComponent(place));
    return '<div style="font:13px system-ui,sans-serif;margin:6px 0"><a href="' + u + '" rel="nofollow sponsored noopener" target="_blank" ' +
      'style="color:#0B63D6;font-weight:600">Places to stay in ' + esc(place) + ' &rarr;</a> <span style="color:#5b6478">(Gently Yonder may earn a commission)</span></div>';
  }
  function draw(box, list) {
    var q = (box.getAttribute("data-gy-changes") || "all").toLowerCase();
    var lim = parseInt(box.getAttribute("data-gy-limit") || "6", 10);
    var today = new Date().toISOString().slice(0, 10);
    var mine = list.filter(function (c) { return q === "all" || c.place.toLowerCase().indexOf(q) >= 0 || (c.country || "").toLowerCase() === q; });
    var rows = mine.filter(function (c) { return c.date > today; }).slice(0, lim), past = !rows.length && mine.length;
    if (past) rows = mine.filter(function (c) { return c.date <= today; }).slice(-lim).reverse();
    var h = '<div style="font:14px/1.45 Georgia,serif;color:#172033;border-top:2px solid #C9A84C;padding:8px 0">' +
      '<div style="font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;margin-bottom:6px">Travel rules changing' +
      (q === "all" ? "" : ": " + esc(box.getAttribute("data-gy-changes"))) + "</div>";
    if (past) h += '<div style="font:12px system-ui,sans-serif;color:#5b6478;margin-bottom:4px">Nothing upcoming on our tracker; the latest changes in force:</div>';
    if (!rows.length) h += "<div>No dated changes on our tracker for this place yet.</div>";
    rows.forEach(function (c) {
      h += '<div style="margin:0 0 6px"><b>' + esc(c.when) + "</b> · " + esc(c.place) + ": " +
        '<a href="' + esc(c.link) + '" style="color:#172033">' + esc(c.change) + "</a> (" + esc(LABEL[c.status] || c.status) + ")</div>";
    });
    h += stays(box, (q === "all" ? "" : box.getAttribute("data-gy-changes")));
    h += '<div style="font:12px system-ui,sans-serif;color:#5b6478">Source: <a href="https://gentlyyonder.com/travel-changes.html" style="color:#5b6478">Gently Yonder travel changes tracker</a>, with official sources and checked dates.</div></div>';
    box.innerHTML = h;
  }
  var boxes = document.querySelectorAll("[data-gy-changes]");
  if (!boxes.length || !window.fetch) return;
  fetch(API).then(function (r) { return r.json(); }).then(function (d) {
    for (var i = 0; i < boxes.length; i++) draw(boxes[i], d.changes || []);
  }).catch(function () {});
})();
