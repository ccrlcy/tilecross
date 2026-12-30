/*!
 * FaithPip Play — cookie-free daily play counter (client).
 * Sends one tiny anonymous event to POST /api/event — navigator.sendBeacon first,
 * fetch(keepalive) fallback; any failure is ignored silently. Reads and stores nothing
 * (no cookie, no localStorage, no identifier).
 * Whitelist: hub_visit | game_open | rank_submit | share_click  ×  the 14 games + hub.
 *   Hub (/)          : hub_visit on load, game_open when a game link is clicked.
 *   Game (/<slug>/)  : game_open on entry (unless the click from the hub already sent it),
 *                      rank_submit is sent by fp-rank.js / TileCross / SumTen, and
 *                      share_click when a share control is pressed.
 */
(function () {
  'use strict';
  if (window.FPTrack) return;

  var ENDPOINT = '/api/event';
  var EVENTS = { hub_visit: 1, game_open: 1, rank_submit: 1, share_click: 1 };
  var GAMES = [
    'tilecross', 'sumten', 'omok', 'sudoku', 'sword', 'hueit', 'bombcut',
    'subak-pop', 'sandpop', 'blockpop', '2048', 'wordpop', 'nonogram', 'stacktower'
  ];
  // Share / copy controls across game pages, plus the shared ranking widget's brag & card buttons.
  var SHARE_SELECTORS = '#btnShare, #btnShare2, #shareBtn, #topShareBtn, #dlCardBtn, #shareText, .fpr-brag, .fpr-card';

  function isGame(slug) {
    return GAMES.indexOf(slug) !== -1;
  }

  function send(event, game) {
    try {
      if (!EVENTS[event]) return false;
      if (event === 'hub_visit' ? game !== 'hub' : !isGame(game)) return false;
      var body = JSON.stringify({ event: event, game: game });
      if (navigator.sendBeacon) {
        var blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return true;
      }
      if (typeof fetch === 'function') {
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true,
          credentials: 'omit'
        }).catch(function () {});
        return true;
      }
    } catch (e) {}
    return false;
  }

  function isHubPage() {
    var p = location.pathname || '/';
    return p === '/' || p === '/index.html';
  }

  function currentGameSlug() {
    var p = (location.pathname || '/').replace(/\/index\.html$/i, '/');
    var m = /^\/([a-z0-9-]+)\/$/i.exec(p);
    return m && isGame(m[1]) ? m[1] : '';
  }

  function arrivedFromHub() {
    try {
      if (!document.referrer) return false;
      var u = new URL(document.referrer);
      if (u.origin !== location.origin) return false;
      return u.pathname === '/' || u.pathname === '/index.html';
    } catch (e) {
      return false;
    }
  }

  function gameFromLink(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return '';
    var href = a.getAttribute('href') || '';
    var m = /^\/([a-z0-9-]+)\/(?:[?#].*)?$/i.exec(href);
    return m && isGame(m[1]) ? m[1] : '';
  }

  var lastShareAt = 0;
  function trackShare(slug) {
    var now = Date.now();
    if (now - lastShareAt < 1200) return;
    lastShareAt = now;
    send('share_click', slug);
  }

  function init() {
    if (isHubPage()) {
      send('hub_visit', 'hub');
      document.addEventListener('click', function (ev) {
        var slug = gameFromLink(ev);
        if (slug) send('game_open', slug);
      }, true);
      return;
    }

    var slug = currentGameSlug();
    if (!slug) return;
    // A click from the hub already sent game_open for this visit (same visit, no referrer header needed).
    if (!arrivedFromHub()) send('game_open', slug);

    document.addEventListener('click', function (ev) {
      var node = ev.target;
      if (!node || !node.closest) return;
      if (node.closest(SHARE_SELECTORS)) trackShare(slug);
    }, true);
  }

  window.FPTrack = { track: send };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
