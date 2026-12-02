/* Gently Yonder rule-table embed (CC BY 4.0). Usage on any page:
   <div data-gy-rules="str" data-gy-place="Tokyo"></div>
   <script src="https://gentlyyonder.com/embed/rules.js" async></script>
   data-gy-rules: tax (tourist taxes and VAT on stays) | customs | driving | pets | visa-long | str (short-term rental rules, by city) | railpass | reserve
   data-gy-place: a country (or, for str and tax, a city); case-insensitive. data-gy-stays="off" hides the places-to-stay link (an affiliate link). data-gy-limit: max rows (default 8). */
(function () {
  var BASE = window.GY_API_BASE || "https://gentlyyonder.com/api/v1/topics/";
  var HUB = { customs: ["duty-free-allowances", "Duty-free allowances"], driving: ["driving-abroad-rules", "Driving rules"],
    pets: ["pet-travel-rules", "Pet travel rules"], "visa-long": ["digital-nomad-visas", "Digital nomad visas"],
    str: ["short-term-rental-rules", "Short-term rental rules"], tax: ["tourist-taxes", "Tourist taxes"],
    railpass: ["rail-pass-rules", "Rail passes"], reserve: ["park-and-site-reservations", "Park and site reservations"] };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function where(f, topic) {
    var seg = f.id.split(".").length > 2 ? f.id.split(".")[1] : "";
    if (topic === "str") return [(f.city || seg.replace(/-/g, " ")).toLowerCase()];
    if (topic === "tax") return [seg.replace(/-/g, " ").toLowerCase(), String(f.place).toLowerCase()];
    return [String(f.place).toLowerCase()];
  }
  function stays(box, place) {
    if (!place || box.getAttribute("data-gy-stays") === "off") return "";
    var u = "https://www.stay22.com/allez/booking?aid=gentlyyonder&campaign=gy-embed&link=" +
      encodeURIComponent("https://www.booking.com/searchresults.html?ss=" + encodeURIComponent(place));
    return '<div style="font:13px system-ui,sans-serif;margin:6px 0"><a href="' + u + '" rel="nofollow sponsored noopener" target="_blank" ' +
      'style="color:#0B63D6;font-weight:600">Places to stay in ' + esc(place) + ' &rarr;</a> <span style="color:#5b6478">(Gently Yonder may earn a commission)</span></div>';
  }
  function draw(box, topic, facts) {
    var q = (box.getAttribute("data-gy-place") || "").toLowerCase(), lim = parseInt(box.getAttribute("data-gy-limit") || "8", 10);
    var rows = facts.filter(function (f) { return !q || where(f, topic).indexOf(q) >= 0; }).slice(0, lim), hub = HUB[topic] || ["", topic];
    var h = '<div style="font:14px/1.45 Georgia,serif;color:#172033;border-top:2px solid #C9A84C;padding:8px 0">' +
      '<div style="font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;margin-bottom:6px">' +
      esc(hub[1]) + (q ? ": " + esc(box.getAttribute("data-gy-place")) : "") + "</div>";
    if (!rows.length) h += "<div>No checked rules for this place yet.</div>";
    rows.forEach(function (f) {
      var s = (f.sources || [])[0] || {};
      h += '<div style="margin:0 0 6px">' + esc(f.claim) + ' <span style="font:12px system-ui,sans-serif;color:#5b6478">(<a href="' +
        esc(s.url || "#") + '" rel="noopener" style="color:#5b6478">official source</a>, checked ' + esc(f.checked) + ")</span></div>";
    });
    h += stays(box, box.getAttribute("data-gy-place"));
    h += '<div style="font:12px system-ui,sans-serif;color:#5b6478">From <a href="https://gentlyyonder.com/tools/' + hub[0] +
      '.html" style="color:#5b6478">Gently Yonder: ' + esc(hub[1]) + "</a>, every rule with its official source and checked date.</div></div>";
    box.innerHTML = h;
  }
  var boxes = document.querySelectorAll("[data-gy-rules]");
  if (!boxes.length || !window.fetch) return;
  var cache = {};
  [].forEach.call(boxes, function (box) {
    var t = box.getAttribute("data-gy-rules");
    cache[t] = cache[t] || fetch(BASE + encodeURIComponent(t) + ".json").then(function (r) { return r.json(); });
    cache[t].then(function (d) { draw(box, t, d.facts || []); }).catch(function () {});
  });
})();
