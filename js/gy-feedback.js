/* Reader feedback at the end of a guide (2026-11-30). One tap, anonymous: a GA4 event with the answer and the
   page, nothing else stored. "Not quite" opens a prefilled email for a correction; "Yes" points to the trip report. */
(function () {
  var box = document.querySelector('.gy-fb');
  if (!box) return;
  var mail = box.getAttribute('data-mail');
  var title = (document.querySelector('h1') || {}).textContent || document.title;
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fb]');
    if (!b) return;
    var v = b.getAttribute('data-fb');
    if (window.gtag) gtag('event', 'guide_feedback', { value_label: v, page_path: location.pathname });
    var out = box.querySelector('.gy-fb-out');
    var subj = encodeURIComponent('Correction: ' + title.trim().slice(0, 80));
    var body = encodeURIComponent('Page: ' + location.href + '\n\nWhat is wrong or missing:\n\nYour source (if you have one):\n\nMay we credit you as "a reader" on the corrections page? (yes/no)\n');
    out.innerHTML = v === 'yes'
      ? 'Thank you. Back from the trip? <a href="' + box.getAttribute('data-root') + 'contribute.html">Tell other readers what you wish you had known</a> (about 90 seconds, anonymous).'
      : 'Thank you. What was wrong or missing? <a href="mailto:' + mail + '?subject=' + subj + '&body=' + body + '">Email us a note</a> (or write to ' + mail + '). We check every report against the source and log each fix on our <a href="' + box.getAttribute('data-root') + 'corrections.html">corrections page</a>.';
    box.querySelectorAll('[data-fb]').forEach(function (x) { x.disabled = true; });
  });
})();
