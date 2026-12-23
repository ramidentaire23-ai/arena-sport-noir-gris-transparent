(function () {
  'use strict';
  // Immutable preview URLs and localhost must never feed the production Meta dataset.
  const productionHosts = [
    'arena-dz.vercel.app',
    'arena-sport-noir-gris-transparent.vercel.app',
    'arena-sport-3-coloris.vercel.app',
    'landing-arena-sport.vercel.app'
  ];
  if (!productionHosts.includes(location.hostname)) return;
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', '1422859033068055');
})();
