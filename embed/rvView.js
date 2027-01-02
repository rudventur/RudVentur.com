/* rvView.js — the ONE shared RUDVENTUR view mode script (Full Screen Horizontal /
   Panoramic / Vertical / Normal) for every page in every RUDVENTUR repository.
   Map Merger, Snout First and the Translator used to carry their own copies of
   this code; this file does everything those copies did, so they can drop them.

   Drop-in (one line, any repository):
     <script src="https://rudventur.github.io/RudVentur.com/embed/rvView.js"></script>

   What it does:
   1. Remembers the chosen mode in localStorage['rvViewMode'] (the key the
      translator, Snout First and Map Merger already use). Every repository is
      served from rudventur.github.io, so they all share it.
      Modes: horizontal | panoramic | vertical | normal. Old names still work:
      panoramic-locked = horizontal, panoramic-default = panoramic.
   2. Adopts ?view=<mode> from the address (the only thing that crosses from
      other sites, for example rudventur.com), removes it from the address bar,
      and goes full screen on the first tap / click / key — browsers never allow
      full screen without a real tap.
      <html data-rv-phone-fullscreen> also goes full screen on the first tap on
      a phone when no mode was chosen yet (what Snout First's copy did).
   3. Redirect: rvView.redirect(url) opens a sibling app in a new tab carrying
      the current mode (?view=<mode>), keeping any ?query and #hash the address
      already has. New-tab links to a RUDVENTUR site get ?view= as they're clicked.
   4. Logo menu: clicking the page's logo opens the same view menu as the hub.
      The logo is the element marked data-rv-logo, else the first <h1>, else .logo.
      Pages that still have their own menu (window.setView) are left alone; add
      data-rv-nologo to <html> to opt a page out. A small green R tab on the
      left edge opens the same menu on every page, even when the logo is hidden.
   5. Full-screen layer: while a full-screen mode is on (or when RUDVENTUR runs as
      an installed app), links to RUDVENTUR pages that would open a new tab —
      <a target="_blank"> and plain window.open(url) — open in a full-screen layer
      on top of the current page instead, so they stay full screen with no extra
      tap (browsers never let a brand-new tab start full screen). ✕ or the
      phone's back button closes it, ↗ opens it in a real tab. data-rv-nolayer on
      a link opts it out. Pages loaded inside the layer hand their own new-tab
      links and view changes up to the top page.
   6. Install: "📲 Download the RUDVENTUR app" in the logo menu (each repo ships a
      manifest.webmanifest with display: fullscreen), so the installed app
      opens fullscreen straight away. Any element marked data-rv-install shows
      until the app is installed; when the browser has no install prompt ready
      it explains the steps for that phone / browser instead.

   API (window.rvView) — everything older pages call still works the same:
     rvView.set(mode)        save + apply ('horizontal'|'panoramic'|'vertical'|'normal')
     rvView.apply(mode)      apply without saving
     rvView.current()        the saved mode ('' when none)
     rvView.withView(url)    url with ?view=<current mode> (RUDVENTUR sites only)
     rvView.open(url)        open url in a new tab (or the layer) carrying the mode
     rvView.redirect(url)    the Redirect helper: same as open(); { sameTab: true }
                             goes there in this tab instead
     rvView.openLayer(url), rvView.closeLayer(), rvView.install(),
     rvView.canInstall(), rvView.installed()
     rvView.layerAllowed(url)   true when url may open in the layer
     rvView.permissionsFor(url) what a page opened in the layer may use
     rvView.KEY ('rvViewMode'), rvView.MODES, rvView.version
     rvView.addMenuItem({ id, label, onClick })   (added 2026-10-09) puts an extra
                             choice in this page's logo menu, right under Normal —
                             the Popcorn Hub adds its full screen choices this way.
                             Same id again replaces it. rvView.removeMenuItem(id).
                             Pages without extras get exactly the menu they had.
*/
(function () {
  if (window.rvView) return;
  var KEY = 'rvViewMode';
  var ALIASES = { 'panoramic-locked': 'horizontal', 'panoramic-default': 'panoramic' };
  var MODES = { horizontal: 1, panoramic: 1, vertical: 1, normal: 1 };
  var VERSION = '2026-12-12';

  // Only these addresses may open inside the full-screen layer. Everything else
  // opens as a normal new tab, so outside sites never run inside RUDVENTUR.
  var LAYER_HOSTS = { 'rudventur.github.io': 1, 'rudventur.com': 1, 'www.rudventur.com': 1 };

  // What a RUDVENTUR page inside the layer may use. The layer never grants
  // more than this, and only to the addresses above.
  // Every page: full screen, sound, copy to clipboard, the share sheet, and
  // location (the useRbox profile box on every page has a GPS button, and the
  // maps, Snout First and rudTrip20 use it).
  var BASE_PERMISSIONS = ['fullscreen', 'autoplay', 'clipboard-write', 'web-share', 'geolocation'];
  // Extra, only for the pages that really use them (matched on the address path):
  var EXTRA_PERMISSIONS = [
    // Voice of God speech input, ChemVentur sound gun + microphone mode
    { path: /\/voice-of-god\.html$|\/(ChemVentur[^\/]*|chem\.ventur\.112|another-ChemVentur-77)\//i, allow: ['microphone'] },
    // punk-script Wi-Fi mapper with camera
    { path: /\/wifi-mapper-v2-cam\.html$/i, allow: ['camera'] },
    // Popcorn Hub pix describer (live camera + picture challenges)
    { path: /\/bottom-right-popcorn-complete\.html$/i, allow: ['camera', 'microphone'] },
    // punk-script room mapper reads the phone's tilt
    { path: /\/wifi-room-mapper\.html$/i, allow: ['accelerometer', 'gyroscope'] }
  ];
  // A link may ask for one of these with data-rv-allow="camera microphone";
  // it is still only granted to RUDVENTUR addresses.
  var OPTIONAL_PERMISSIONS = { camera: 1, microphone: 1, accelerometer: 1, gyroscope: 1 };

  // inside a RUDVENTUR fullscreen layer, the top page owns fullscreen + layers
  var IN_FRAME = window.top !== window;
  var topRv = null;
  if (IN_FRAME) { try { topRv = window.top.rvView || null; } catch (e) {} }

  function norm(mode) {
    mode = String(mode == null ? '' : mode).trim().toLowerCase();
    mode = ALIASES[mode] || mode;
    return MODES[mode] ? mode : '';
  }
  function store(mode) { try { localStorage.setItem(KEY, mode); } catch (e) {} }
  function current() {
    try { return norm(localStorage.getItem(KEY) || ''); } catch (e) { return ''; }
  }
  function isFS() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  function requestFS() {
    if (isFS()) return Promise.resolve();
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    try { return Promise.resolve(fn ? fn.call(el) : null).catch(function () {}); }
    catch (e) { return Promise.resolve(); }
  }
  function exitFS() {
    if (!isFS()) return Promise.resolve();
    var fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    try { return Promise.resolve(fn ? fn.call(document) : null).catch(function () {}); }
    catch (e) { return Promise.resolve(); }
  }
  function lock(type) {
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(type).catch(function () {}); } catch (e) {}
  }
  function unlock() {
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  }

  function apply(mode) {
    if (topRv) return topRv.apply(mode);
    switch (norm(mode)) {
      case 'horizontal': return requestFS().then(function () { lock('landscape'); });
      case 'panoramic':  return requestFS().then(unlock);
      case 'vertical':   return requestFS().then(function () { lock('portrait'); });
      case 'normal':     unlock(); return exitFS();
    }
    return Promise.resolve();
  }
  function set(mode) {
    mode = norm(mode);
    if (!mode) return Promise.resolve();
    store(mode);
    if (topRv) return topRv.set(mode);
    return apply(mode);
  }

  // only our own sites understand ?view= — leave Ko-fi, Tinkercad etc. alone
  function isOurs(host) {
    return host === location.hostname || host === 'rudventur.github.io' ||
      /(^|\.)rudventur\.com$/.test(host);
  }
  function withView(url) {
    var mode = current();
    if (!mode || mode === 'normal') return url;
    try {
      var u = new URL(url, location.href);
      if (!/^https?:$/.test(u.protocol) || !isOurs(u.hostname)) return url;
      u.searchParams.set('view', mode);
      return u.href;
    } catch (e) { return url; }
  }
  function open(url) { window.open(withView(url), '_blank', 'noopener'); }

  // Redirect helper — what the big Redirect menus in Map Merger, Snout First and
  // the Translator do: go to a sibling app in the current view mode. Unlike the
  // old copies (url + '?view=…'), this keeps any ?query or #hash the address has.
  function redirect(url, opts) {
    if (!url) return null;
    var target = withView(String(url));
    if (!current() || current() === 'normal') {
      // don't pass on a stale ?view= when the mode is now normal
      try {
        var u = new URL(target, location.href);
        if (isOurs(u.hostname) && u.searchParams.has('view')) { u.searchParams.delete('view'); target = u.href; }
      } catch (e) {}
    }
    if (opts && opts.sameTab) { location.assign(target); return null; }
    return window.open(target, '_blank', 'noopener');
  }

  // --- the full-screen layer allow-list ---
  function toURL(url) { try { return new URL(String(url), location.href); } catch (e) { return null; } }
  function layerAllowed(url) {
    var u = toURL(url);
    if (!u || !/^https?:$/.test(u.protocol)) return false;
    if (u.origin === location.origin) return true;            // this page's own site
    return u.protocol === 'https:' && !!LAYER_HOSTS[u.hostname.toLowerCase()];
  }
  function permissionsFor(url, extra) {
    if (!layerAllowed(url)) return [];
    var u = toURL(url), list = BASE_PERMISSIONS.slice();
    function add(p) { if (list.indexOf(p) < 0) list.push(p); }
    EXTRA_PERMISSIONS.forEach(function (r) { if (r.path.test(u.pathname)) r.allow.forEach(add); });
    String(extra || '').split(/[\s,;]+/).forEach(function (p) {
      p = p.toLowerCase();
      if (OPTIONAL_PERMISSIONS[p]) add(p);
    });
    return list;
  }

  // 1. adopt ?view= (highest priority), else the last mode used
  var pending = '';
  try {
    var params = new URLSearchParams(location.search);
    var urlMode = norm(params.get('view') || '');
    if (params.has('view')) {
      params.delete('view');
      var qs = params.toString();
      history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
    if (urlMode) store(urlMode);
    pending = urlMode || current();
  } catch (e) {}

  // 2. go fullscreen on the first gesture. On phones a touch only counts as a
  //    gesture on release, so listen to click/pointerup/keydown (not pointerdown),
  //    and keep trying until fullscreen actually sticks once.
  var phoneFS = false;
  try {
    phoneFS = !pending && document.documentElement.hasAttribute('data-rv-phone-fullscreen') &&
      window.innerWidth < 800;
  } catch (e) {}
  if (phoneFS) pending = 'panoramic';   // full screen, any rotation — not saved
  if (pending && pending !== 'normal' && !IN_FRAME) {
    var EVENTS = ['click', 'pointerup', 'keydown'];
    var done = false;
    var fire = function (e) {
      if (done || (e.type === 'keydown' && e.key === 'Escape')) return;
      if (isFS()) { stop(); return; }
      // The installed app's own menu controls fullscreen and orientation itself.
      if (e.target && e.target.closest && e.target.closest('#rv-app-notch .rv-app-controls')) return;
      apply(pending).then(function () { if (isFS()) stop(); });
    };
    var stop = function () {
      done = true;
      EVENTS.forEach(function (t) { document.removeEventListener(t, fire, true); });
    };
    EVENTS.forEach(function (t) { document.addEventListener(t, fire, true); });
  }

  // 3. new-tab links carry the mode (rewritten at click time so it's always current)
  function decorate(e) {
    var a = e.target && e.target.closest && e.target.closest('a[target="_blank"][href]');
    if (!a || a.hasAttribute('data-rv-noview')) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || !isOurs(a.hostname)) return;
    a.href = withView(raw.replace(/([?&])view=[^&#]*&?/, '$1').replace(/[?&](#|$)/, '$1'));
  }
  document.addEventListener('click', decorate, true);
  document.addEventListener('auxclick', decorate, true);

  // 5. fullscreen layer — new-tab links open on top of this (already fullscreen)
  //    page, because a new tab can never start fullscreen by itself
  function installed() {
    try {
      return matchMedia('(display-mode: fullscreen)').matches ||
        matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    } catch (e) { return false; }
  }
  function useLayer() {
    if (topRv) return true;
    var m = current();
    return installed() || (!!m && m !== 'normal');
  }
  var nativeOpen = window.open;
  var layers = [], layerCss = false;

  // ── back stack (added 2026-12-12) ──────────────────────────────────────
  // ONE place that turns the phone's / browser's Back button into "close the
  // top thing" for every overlay on the page (layers, full-screen tiles, the
  // Popcorn window, the useRbox, desktop windows).
  //   var id = rvView.backPush(function () { …close it… });   when it opens
  //   rvView.backDrop(id);                                    when it closes by itself
  // Back closes the newest entry first. Closing an entry yourself (✕, Escape)
  // calls backDrop, which removes its history step too, so Back never needs a
  // "dead" extra press, and a stray step can never leave Back stuck.
  var backStack = [], backSeq = 0, quiet = 0, quietT = 0;
  function quietly(fn) {            // run history.back() without our own popstate reacting
    quiet++;
    clearTimeout(quietT);
    quietT = setTimeout(function () { quiet = 0; }, 700);   // never stay muted if no popstate comes
    try { fn(); } catch (e) { quiet = Math.max(0, quiet - 1); }
  }
  function backPush(closer) {
    var id = ++backSeq;
    backStack.push({ id: id, close: closer });
    try { history.pushState({ rvBack: id }, ''); } catch (e) {}
    return id;
  }
  function backDrop(id) {
    var i = -1, k;
    for (k = 0; k < backStack.length; k++) if (backStack[k].id === id) { i = k; break; }
    if (i < 0) return;
    var wasTop = i === backStack.length - 1;
    backStack.splice(i, 1);
    // only the newest entry's history step can be undone safely; an older one
    // is skipped automatically the moment Back lands on it (see popstate)
    if (wasTop && history.state && history.state.rvBack === id) quietly(function () { history.back(); });
  }
  window.addEventListener('popstate', function (e) {
    if (quiet) { quiet--; if (!quiet) clearTimeout(quietT); return; }
    var st = e.state, top = backStack[backStack.length - 1];
    if (top && !(st && st.rvBack >= top.id)) {   // Back moved below the newest overlay: close it
      backStack.pop();
      try { top.close(true); } catch (err) {}
      return;
    }
    // landed on a step whose overlay is already gone (or Forward onto one): hop over it
    if (st && st.rvBack && !backStack.some(function (b) { return b.id === st.rvBack; })) {
      quietly(function () { history.back(); });
    }
  });

  var edgeControllers = [];
  function edgeTab(target, visual, source) {
    source = source || target;
    var timer = 0, hovered = false, touching = false;
    function held() {
      if (visual.classList.contains('rv-fab-install')) return false;
      return !!(menu && menu.classList.contains('open') && menuEdge === visual);
    }
    function reveal() {
      clearTimeout(timer);
      visual.classList.add('rv-edge-out');
    }
    function conceal() {
      clearTimeout(timer);
      if (!held()) visual.classList.remove('rv-edge-out');
    }
    function later(delay) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!hovered && !touching) conceal();
      }, delay);
    }
    source.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') { hovered = true; reveal(); }
    });
    source.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { hovered = false; later(120); }
    });
    source.addEventListener('pointerdown', function () {
      touching = true;
      reveal();
    }, { passive: true });
    source.addEventListener('touchstart', reveal, { passive: true });
    source.addEventListener('focusin', function () {
      reveal();
      later(1500);
    });
    source.addEventListener('focusout', function () { later(150); });
    source.addEventListener('click', function () {
      setTimeout(function () {
        if (held()) reveal(); else later(hovered ? 120 : 900);
      }, 0);
    });
    function release() {
      if (!touching) return;
      touching = false;
      if (held()) reveal(); else later(900);
    }
    var controller = {
      visual: visual,
      release: release,
      opened: function () { reveal(); },
      closed: function () {
        touching = false;
        if (hovered) later(120); else conceal();
      },
      held: held
    };
    edgeControllers.push(controller);
    return controller;
  }
  var menuEdge = null;
  ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (type) {
    window.addEventListener(type, function () {
      edgeControllers = edgeControllers.filter(function (c) {
        c.release();
        return c.visual.isConnected || !c.visual.classList.contains('rv-layer-bar');
      });
    }, { passive: true });
  });

  // Keep the touch target stationary while the visible tab slides.
  // Moving the element under a finger can otherwise retarget the resulting click.
  function wrapEdge(visual) {
    var hit = document.createElement('div');
    var layer = visual.classList.contains('rv-layer-bar');
    hit.className = 'rv-edge-hit' + (layer ? ' rv-edge-hit-layer' : '') +
      (visual.classList.contains('rv-fab-install') ? ' rv-edge-hit-install' : '') +
      (visual.classList.contains('rv-fab-solo') ? ' rv-edge-hit-solo' : '');
    visual.parentNode.insertBefore(hit, visual);
    hit.appendChild(visual);
    edgeTab(hit, visual, hit);

    hit.addEventListener('click', function (e) {
      if (e.target !== hit) return;
      e.stopPropagation();
      if (!layer) { visual.click(); return; }
      var buttons = Array.prototype.slice.call(visual.querySelectorAll('button'));
      var best = buttons[0], distance = Infinity;
      buttons.forEach(function (b) {
        var r = b.getBoundingClientRect();
        var d = Math.abs(e.clientY - (r.top + r.height / 2));
        if (d < distance) { distance = d; best = b; }
      });
      if (best) best.click();
    });
    if (visual.classList.contains('rv-fab-install')) {
      var syncHit = function () {
        hit.style.display = visual.style.display === 'none' ? 'none' : '';
      };
      new MutationObserver(syncHit).observe(visual, { attributes: true, attributeFilter: ['style'] });
      syncHit();
    }
    return hit;
  }

  var LAYER_CSS =
    '.rv-layer{position:fixed;inset:0;z-index:2147483645;background:#000}' +
    '.rv-layer iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}' +
    '.rv-layer-bar{position:absolute;left:0;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;' +
    'gap:2px;z-index:1;padding:4px 2px;background:#000;border:1px solid #00ff41;border-left:0;' +
    'border-radius:0 10px 10px 0;box-shadow:0 0 10px rgba(0,255,65,.35);opacity:.85;transition:opacity .2s}' +
    '.rv-layer-bar:hover,.rv-layer-bar:focus-within{opacity:1}' +
    '.rv-layer-bar button{width:28px;height:30px;border:0;background:none;color:#00ff41;' +
    'font:15px/1 ui-monospace,monospace;cursor:pointer;padding:0}' +
    '.rv-edge-hit.rv-edge-hit-layer{position:absolute;z-index:1;height:auto;top:50%}' +
    '.rv-edge-hit-layer .rv-layer-bar{position:relative;left:0;top:0;box-sizing:border-box;width:40px;' +
    '-webkit-tap-highlight-color:transparent;transform:translateX(-32px);box-shadow:none;' +
    'transition:transform .25s cubic-bezier(.22,.8,.3,1),box-shadow .25s ease,opacity .25s ease}' +
    '.rv-edge-hit-layer .rv-layer-bar.rv-edge-out{transform:translateX(0);opacity:1;' +
    'box-shadow:4px 3px 12px rgba(0,0,0,.8),0 0 10px rgba(0,255,65,.4)}' +
    '.rv-layer-bar button{width:100%;height:36px}' +
    '@media (prefers-reduced-motion:reduce){.rv-edge-hit-layer .rv-layer-bar{transition:opacity .18s ease}' +
    '.rv-edge-hit-layer .rv-layer-bar.rv-edge-out{animation:rv-layer-edge-fade .18s ease}}' +
    '@keyframes rv-layer-edge-fade{from{opacity:.3}to{opacity:1}}' +
    '.rv-layer-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);max-width:90%;' +
    'background:rgba(0,0,0,.85);border:1px solid #333;color:#ccc;font:12px ui-monospace,monospace;' +
    'padding:8px 12px;border-radius:6px;pointer-events:none;transition:opacity .6s}';
  function openLayer(url, extraAllow) {
    if (topRv) return topRv.openLayer(url, extraAllow);
    var abs;
    try { abs = new URL(url, location.href).href; } catch (e) { return null; }
    if (!layerAllowed(abs)) {
      // not a RUDVENTUR address: never frame it, open a normal tab instead
      if (/^https?:/i.test(abs)) nativeOpen.call(window, abs, '_blank', 'noopener');
      return null;
    }
    if (!layerCss) {
      var st = document.createElement('style');
      st.textContent = LAYER_CSS;
      document.head.appendChild(st);
      layerCss = true;
    }
    var wrap = document.createElement('div');
    wrap.className = 'rv-layer';
    var fr = document.createElement('iframe');
    fr.allow = permissionsFor(abs, extraAllow).join('; ');
    fr.setAttribute('allowfullscreen', '');
    fr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    fr.src = abs;
    var bar = document.createElement('div');
    bar.className = 'rv-layer-bar';
    var out = document.createElement('button');
    out.type = 'button'; out.title = 'Open in a new tab'; out.textContent = '\u2197';
    out.setAttribute('data-explain', 'Opens this page in a real browser tab and closes the layer.');
    out.addEventListener('click', function () {
      var href = abs;
      try { href = fr.contentWindow.location.href; } catch (e) {}
      nativeOpen.call(window, href, '_blank', 'noopener');
      closeLayer();
    });
    var x = document.createElement('button');
    x.type = 'button'; x.title = 'Close'; x.textContent = '\u2715';
    x.setAttribute('data-explain', 'Closes this layer and goes back to the page underneath.');
    x.addEventListener('click', function () { closeLayer(); });
    var rb = document.createElement('button');
    rb.type = 'button'; rb.title = 'View options'; rb.textContent = 'R';
    rb.setAttribute('data-explain', 'Opens the view menu for the page in this layer.');
    rb.style.fontWeight = '900';
    rb.addEventListener('click', toggleMenu);
    bar.appendChild(rb); bar.appendChild(out); bar.appendChild(x);
    wrap.appendChild(fr); wrap.appendChild(bar);
    wrapEdge(bar);
    var host = new URL(abs).hostname;
    if (host !== location.hostname && host !== 'rudventur.github.io') {
      // rudventur.com is a Wix site and may refuse to be shown inside another page
      var hint = document.createElement('div');
      hint.className = 'rv-layer-hint';
      hint.textContent = 'Blank? This page blocks being opened inside RUDVENTUR \u2014 tap \u2197';
      wrap.appendChild(hint);
      setTimeout(function () { hint.style.opacity = '0'; }, 6000);
    }
    document.body.appendChild(wrap);
    layers.push(wrap);
    wrap._rvBack = backPush(function () { closeLayer(true); });
    document.documentElement.style.overflow = 'hidden';
    return fr;
  }
  function closeLayer(fromPop) {
    if (topRv) return topRv.closeLayer();
    var w = layers.pop();
    if (!w) return;
    w.parentNode.removeChild(w);
    if (!layers.length) document.documentElement.style.overflow = '';
    if (!fromPop && w._rvBack) backDrop(w._rvBack);
  }
  // pages with their own view menu (translator, snout-first, the map) only save
  // the mode themselves; inside a layer, pass it to the top page in the same tap
  if (topRv) {
    try {
      var ls = window.localStorage, lsSet = ls.setItem;
      ls.setItem = function (k, v) {
        lsSet.call(ls, k, v);
        if (k === KEY) topRv.apply(v);
      };
    } catch (e) {}
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && layers.length && !isFS()) closeLayer();
  });
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest && e.target.closest('a[target="_blank"][href]');
    if (!a || a.hasAttribute('data-rv-nolayer') || a.hasAttribute('download')) return;
    if (!/^https?:$/.test(a.protocol) || !useLayer() || !layerAllowed(a.href)) return;
    e.preventDefault();
    openLayer(a.href, a.getAttribute('data-rv-allow'));
  });
  // plain window.open(url) / window.open(url, '_blank', 'noopener') -> layer;
  // sized popups (width=… etc.) and named targets keep the browser behaviour
  window.open = function (url, target, features) {
    var f = String(features || '').toLowerCase().replace(/noopener|noreferrer|[\s,]/g, '');
    var t = target == null ? '_blank' : String(target);
    if (url && !f && (t === '_blank' || t === '') && useLayer()) {
      try {
        var u = new URL(String(url), location.href);
        if (/^https?:$/.test(u.protocol) && layerAllowed(u.href)) { openLayer(withView(u.href)); return null; }
      } catch (e) {}
    }
    return nativeOpen.apply(window, arguments);
  };

  // 6. install as an app (manifest.webmanifest with display: fullscreen)
  var installEvt = null;
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '');
  // the button always shows until installed: without a ready prompt, install() explains the steps
  function canInstall() { return !installed() && !IN_FRAME; }
  function syncInstall() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-rv-install]'), function (el) {
      el.style.display = canInstall() ? '' : 'none';
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) { installEvt = e; syncInstall(); });
  window.addEventListener('appinstalled', function () { installEvt = null; syncInstall(); });
  window.addEventListener('rudventur:install-prompt-used', function () { installEvt = null; syncInstall(); });
  function install() {
    if (installEvt) {
      var ev = installEvt;
      installEvt = null;
      ev.prompt();
      syncInstall();
      return;
    }
    helpWindow(installHelp());
  }
  // a real window (an alert can be blocked inside an installed app or a frame, and is tiny on a phone)
  function helpWindow(text) {
    var old = document.getElementById('rv-install-help'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'rv-install-help';
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:16px';
    var b = document.createElement('div');
    b.style.cssText = 'max-width:420px;width:100%;background:#07090a;border:1px solid #00ff41;border-radius:14px;padding:18px;color:#cfe;font:15px/1.5 ui-monospace,monospace;box-shadow:0 0 30px rgba(0,255,65,.35)';
    var h = document.createElement('div'); h.textContent = '\uD83D\uDCF2 Get the RUDVENTUR app'; h.style.cssText = 'color:#ffe600;font-weight:900;margin-bottom:8px;font-size:17px';
    var t = document.createElement('div'); t.textContent = text; t.style.whiteSpace = 'pre-line';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'OK';
    x.style.cssText = 'margin-top:14px;width:100%;min-height:46px;border:1px solid #00ff41;border-radius:10px;background:#000;color:#00ff41;font:900 15px ui-monospace,monospace;cursor:pointer';
    x.addEventListener('click', function () { o.remove(); });
    o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
    b.appendChild(h); b.appendChild(t); b.appendChild(x); o.appendChild(b); document.body.appendChild(o);
  }
  function installHelp() {
    var ua = navigator.userAgent || '';
    var tail = '\n\nIt then opens from your home screen like any other app, without the browser bars.';
    if (IOS) return 'To get the RUDVENTUR app on iPhone / iPad: open this page in Safari, tap the Share button ' +
      '(the square with the arrow), then "Add to Home Screen".' + tail;
    if (/SamsungBrowser/.test(ua)) return 'To get the RUDVENTUR app: tap the menu (☰), then "Add page to" → "Home screen".' + tail;
    if (/Android/.test(ua)) return 'To get the RUDVENTUR app: tap the browser menu (⋮ top-right), then ' +
      '"Install app" or "Add to Home screen".' + tail;
    if (/Firefox\//.test(ua)) return 'Firefox on computers can\'t install web apps. Open rudventur.com in Chrome or Edge ' +
      'and use this button there, or use it on your phone.';
    if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'To get the RUDVENTUR app on a Mac: in Safari choose ' +
      'File → "Add to Dock".' + tail;
    return 'To get the RUDVENTUR app: click the install icon at the right end of the address bar ' +
      '(a screen with a down arrow), or open the browser menu (⋮) → "Cast, save and share" → "Install page as app".' + tail;
  }

  // 7. screen choices (added 2026-12-24): title bars, zoom and fit to width.
  //    Remembered per device in localStorage:
  //      rvScreenBars  'hide' | 'show' | 'small'   (missing = automatic)
  //      rvScreenZoom  a number, 1 = normal
  //      rvScreenFit   'width'                     (missing = normal)
  //    Automatic: a page opened inside another RUDVENTUR page (a desktop window,
  //    the popcorn window, a full-screen layer) hides its own big title, because
  //    the window around it already shows the name in its top bar.
  var BARS_KEY = 'rvScreenBars', ZOOM_KEY = 'rvScreenZoom', FIT_KEY = 'rvScreenFit';
  var ZOOM_MIN = 0.5, ZOOM_MAX = 2, ZOOM_STEP = 0.1;
  function framedByOurs() {
    if (!IN_FRAME) return false;
    try {
      var fo = window.frameElement;          // same site: we can see our own frame
      if (fo) return true;
      var ref = document.referrer;
      if (!ref) return false;
      var h = new URL(ref).hostname;
      return h === location.hostname || LAYER_HOSTS[h] === 1 || h === 'localhost' || h === '127.0.0.1';
    } catch (e) { return false; }           // framed by another site: leave it alone
  }
  var IN_OURS = framedByOurs();
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { if (v === '' || v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function barsChoice() { var v = lsGet(BARS_KEY); return (v === 'hide' || v === 'show' || v === 'small') ? v : 'auto'; }
  function zoomChoice() { var z = parseFloat(lsGet(ZOOM_KEY)); return (z >= ZOOM_MIN && z <= ZOOM_MAX) ? Math.round(z * 100) / 100 : 1; }
  function fitChoice() { return lsGet(FIT_KEY) === 'width' ? 'width' : 'normal'; }

  var SCREEN_CSS =
    // big titles hidden (the controls in the same bar stay)
    'html.rv-bars-hide header h1,html.rv-bars-hide header .title-row,html.rv-bars-hide header .tagline,' +
    'html.rv-bars-hide header .version,html.rv-bars-hide #header>h1,html.rv-bars-hide .pp-header .pp-title,' +
    'html.rv-bars-hide body>h1,html.rv-bars-hide body>.title,html.rv-bars-hide .sfu-header h1,' +
    'html.rv-bars-hide [data-rv-title]{display:none!important}' +
    'html.rv-bars-hide header,html.rv-bars-hide #header,html.rv-bars-hide .pp-header{padding-top:4px!important;padding-bottom:4px!important}' +
    // smaller title bars
    'html.rv-bars-small header h1,html.rv-bars-small #header>h1,html.rv-bars-small .pp-header .pp-title,' +
    'html.rv-bars-small body>h1,html.rv-bars-small [data-rv-title]{font-size:1rem!important;letter-spacing:1px!important;margin:0!important}' +
    'html.rv-bars-small header .tagline,html.rv-bars-small header .version{font-size:.6rem!important;margin:0!important}' +
    'html.rv-bars-small header,html.rv-bars-small #header,html.rv-bars-small .pp-header{padding-top:3px!important;padding-bottom:3px!important}' +
    'html.rv-bars-small .rvd-bar{height:26px!important}html.rv-bars-small .rvd-bar button{height:22px!important}' +
    'html.rv-bars-hide .rvd-title{display:none}' +
    // fit to width
    'html.rv-fit-width body{max-width:100vw!important;overflow-x:hidden}' +
    'html.rv-fit-width img,html.rv-fit-width video,html.rv-fit-width canvas,html.rv-fit-width iframe,html.rv-fit-width table{max-width:100%!important}' +
    // screen choices group in the menus
    '.rv-menu .rv-screen-head,.rv-screen-group .rv-screen-head{font-size:10px;letter-spacing:2px;color:#00ff41;opacity:.7;padding:6px 11px 2px;text-transform:uppercase}' +
    '.rv-menu button.rv-on{color:#00ff41;font-weight:900}' +
    '.rv-screen-group button.rv-on{color:#00ff41;font-weight:900}';
  var screenCssOn = false;
  function screenCss() {
    if (screenCssOn) return;
    var st = document.createElement('style');
    st.id = 'rv-screen-css';
    st.textContent = SCREEN_CSS;
    (document.head || document.documentElement).appendChild(st);
    screenCssOn = true;
  }
  function applyBars() {
    var root = document.documentElement, c = barsChoice();
    var hide = c === 'hide' || (c === 'auto' && IN_OURS);
    root.classList.toggle('rv-bars-hide', hide);
    root.classList.toggle('rv-bars-small', c === 'small');
  }
  var fitZoom = 1;
  function applyZoom() {
    var z = zoomChoice() * fitZoom;
    var root = document.documentElement;
    if (Math.abs(z - 1) < 0.001) root.style.removeProperty('zoom');
    else root.style.zoom = String(Math.round(z * 1000) / 1000);
    // the R tab list and the page's own full screen lists keep their own size,
    // so the choices stay easy to read and tap when the page is bigger or smaller
    var inv = Math.abs(z - 1) < 0.001 ? '' : String(Math.round(1000 / z) / 1000);
    [menu, document.getElementById('logo-menu'), document.getElementById('viewMenu')].forEach(function (m) {
      if (!m) return;
      if (inv) m.style.zoom = inv; else m.style.removeProperty('zoom');
    });
  }
  function measureFit() {
    document.documentElement.classList.toggle('rv-fit-width', fitChoice() === 'width');
    if (fitChoice() !== 'width') { if (fitZoom !== 1) { fitZoom = 1; applyZoom(); } return; }
    fitZoom = 1; applyZoom();
    var root = document.documentElement;
    // let layout settle, then shrink just enough that nothing sticks out sideways
    setTimeout(function () {
      var wide = Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0);
      var view = root.clientWidth;
      if (wide > view + 2) { fitZoom = Math.max(ZOOM_MIN, Math.floor(view / wide * 100) / 100); applyZoom(); }
    }, 60);
  }
  function applyScreen() { screenCss(); applyBars(); applyZoom(); measureFit(); markScreen(); }
  function screen(what) {
    var z = zoomChoice();
    if (what === 'bars-hide') lsSet(BARS_KEY, 'hide');
    else if (what === 'bars-show') lsSet(BARS_KEY, IN_OURS ? 'show' : '');
    else if (what === 'bars-small') lsSet(BARS_KEY, 'small');
    else if (what === 'bars-auto') lsSet(BARS_KEY, '');
    else if (what === 'bigger') { lsSet(ZOOM_KEY, String(Math.min(ZOOM_MAX, Math.round((z + ZOOM_STEP) * 100) / 100))); }
    else if (what === 'smaller') { lsSet(ZOOM_KEY, String(Math.max(ZOOM_MIN, Math.round((z - ZOOM_STEP) * 100) / 100))); }
    else if (what === 'fit-width') lsSet(FIT_KEY, fitChoice() === 'width' ? '' : 'width');
    else if (what === 'true-fullscreen') {
      if (isFS()) exitFS(); else requestFS();
    }
    else if (what === 'normal') { lsSet(ZOOM_KEY, ''); lsSet(FIT_KEY, ''); fitZoom = 1; }
    else if (what === 'reset') { lsSet(ZOOM_KEY, ''); lsSet(FIT_KEY, ''); lsSet(BARS_KEY, ''); fitZoom = 1; }
    applyScreen();
    if ((!IN_FRAME || IN_OURS) && /^bars-/.test(what)) tellFrames(what);
    applyScreen();
    try { window.dispatchEvent(new CustomEvent('rv-screen', { detail: screenState() })); } catch (e) {}
  }
  function screenState() {
    return { bars: barsChoice(), zoom: zoomChoice(), fit: fitChoice(), inside: IN_OURS, compact: document.documentElement.classList.contains('rv-bars-hide') };
  }
  var SCREEN_ITEMS = [
    ['true-fullscreen', '\u26F6 True full screen (hide browser bars)'],
    ['bars-hide', '\u25A4 Hide big title bars'],
    ['bars-small', '\u25A5 Smaller title bars'],
    ['bars-show', '\u25A3 Show title bars'],
    ['fit-width', '\u2194 Fit to width'],
    ['bigger', '\uFF0B Bigger'],
    ['smaller', '\uFF0D Smaller'],
    ['normal', '\u25A2 Normal size']
  ];
  function markScreen() {
    var st = screenState();
    Array.prototype.forEach.call(document.querySelectorAll('[data-rv-screen]'), function (b) {
      var w = b.getAttribute('data-rv-screen'), on = false;
      if (w === 'bars-hide') on = st.compact;
      else if (w === 'bars-small') on = st.bars === 'small';
      else if (w === 'bars-show') on = !st.compact && st.bars !== 'small';
      else if (w === 'fit-width') on = st.fit === 'width';
      else if (w === 'normal') on = st.zoom === 1 && st.fit === 'normal';
      b.classList.toggle('rv-on', on);
      if (w === 'bigger' || w === 'smaller') {
        var base = w === 'bigger' ? '\uFF0B Bigger' : '\uFF0D Smaller';
        b.textContent = base + ' (' + Math.round(st.zoom * 100) + '%)';
      }
    });
  }
  // builds the screen choices inside a menu element (the R tab menu, or a page's own menu)
  function fillScreenGroup(box) {
    box.textContent = '';
    box.classList.add('rv-screen-group');
    box.appendChild(Object.assign(document.createElement('div'), { className: 'rv-sep' }));
    var head = document.createElement('div');
    head.className = 'rv-screen-head';
    head.textContent = 'Screen size and title bars';
    box.appendChild(head);
    SCREEN_ITEMS.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = it[1];
      b.setAttribute('role', 'menuitem');
      b.setAttribute('data-rv-screen', it[0]);
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        screen(it[0]);
        // bigger / smaller / fit can be tapped again, so keep the list open for them
        if (it[0] !== 'bigger' && it[0] !== 'smaller' && it[0] !== 'fit-width') {
          closeMenu();
          var lm = b.closest('.logo-menu, .view-menu');
          if (lm) lm.classList.remove('show', 'open');
        }
      });
      box.appendChild(b);
    });
    markScreen();
  }
  function addScreenToOwnMenus() {
    // pages with their own full screen list (the hub logo menu, Snout First, the translator)
    var menus = document.querySelectorAll('#logo-menu, .logo-menu, #viewMenu, .view-menu');
    Array.prototype.forEach.call(menus, function (m) {
      if (m.classList.contains('rv-menu') || m.querySelector('.rv-screen-group')) return;
      var box = document.createElement('div');
      m.appendChild(box);
      fillScreenGroup(box);
    });
  }
  // a page opened inside a RUDVENTUR window: on a phone the window fills the
  // screen, so the R tab of the page around it sits on top of this page's own R
  // tab. The page around passes its screen choices down here.
  var SCREEN_MSG = 'rudventur-screen-choice';
  function fromOurs(e) {
    if (e.source !== window.parent) return false;
    try { var h = new URL(e.origin).hostname; return h === location.hostname || LAYER_HOSTS[h] === 1 || h === 'localhost' || h === '127.0.0.1'; }
    catch (err) { return false; }
  }
  if (IN_FRAME) {
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.type !== SCREEN_MSG || typeof d.what !== 'string' || !IN_OURS || !fromOurs(e)) return;
      if (!/^(bars-(hide|show|small|auto)|bigger|smaller|fit-width|normal|reset)$/.test(d.what)) return;
      screen(d.what);
    });
  }
  function tellFrames(what) {
    Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) {
      try {
        var u = new URL(f.src || f.getAttribute('src') || '', location.href);
        if (!(u.hostname === location.hostname || LAYER_HOSTS[u.hostname] === 1)) return;
        f.contentWindow.postMessage({ type: SCREEN_MSG, what: what }, u.origin);
      } catch (e) {}
    });
  }
  window.addEventListener('resize', function () { if (fitChoice() === 'width') measureFit(); });
  window.addEventListener('storage', function (e) {
    if (e.key === BARS_KEY || e.key === ZOOM_KEY || e.key === FIT_KEY) applyScreen();
  });

  // 4. logo menu — same options as the hub's RUDVENTUR logo
  var CSS =
    '.rv-menu{position:fixed;z-index:2147483646;min-width:250px;background:#0e0e10;border:1px solid #333;' +
    'border-radius:8px;padding:.4rem;box-shadow:0 12px 40px rgba(0,0,0,.7);display:none;' +
    "font-family:'DM Mono',ui-monospace,monospace;text-align:left}" +
    '.rv-menu.open{display:block}' +
    // short screens (panoramic, phones on their side): the menu scrolls instead of running off
    '.rv-menu{max-height:calc(100vh - 16px);overflow-y:auto;overscroll-behavior:contain}' +
    '@media (max-height:500px){.rv-menu button{padding:7px 10px}}' +
    '.rv-menu button{display:block;width:100%;text-align:left;background:none;border:none;color:#ccc;' +
    'font-family:inherit;font-size:12px;letter-spacing:1px;text-transform:uppercase;padding:10px 11px;' +
    'cursor:pointer;border-radius:4px;margin:0}' +
    '.rv-menu button:hover{background:rgba(255,255,255,.06);color:#fff}' +
    '.rv-menu .rv-sep{border-top:1px solid #222;margin:5px 3px}' +
    '.rv-menu .rv-set{display:flex;justify-content:space-between}' +
    ".rv-menu .rv-set::after{content:'\\25B8';font-size:10px;color:#666;transition:transform .2s}" +
    '.rv-menu .rv-set.open::after{transform:rotate(90deg)}' +
    '.rv-sub{display:none;padding-left:10px;margin:0 3px;border-left:1px solid #222}' +
    '.rv-sub.open{display:block}.rv-sub button{font-size:11px;color:#999}' +
    '[data-rv-logo-on]{cursor:pointer}' +
    '.rv-fab{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147483644;width:30px;height:38px;' +
    'padding:0;border:1px solid #00ff41;border-left:0;border-radius:0 10px 10px 0;background:#000;color:#00ff41;' +
    "font:900 16px/1 ui-monospace,monospace;cursor:pointer;box-shadow:0 0 10px rgba(0,255,65,.35);opacity:.8}" +
    '.rv-fab:hover{opacity:1}' +
    // install notch: sits right under the R tab on the left edge, hides itself once the app is installed
    '.rv-fab-install{top:calc(50% + 24px);transform:none;font-size:16px;border-color:#ffe600;color:#ffe600;' +
    'box-shadow:0 0 10px rgba(255,230,0,.35)}' +
    '.rv-fab-install.rv-fab-solo{top:50%;transform:translateY(-50%)}' +
    // fingers: bigger tap targets on touch screens
    '@media (pointer:coarse){.rv-fab{width:40px;height:48px}.rv-fab-install{top:calc(50% + 28px)}' +
    '.rv-menu button{min-height:44px}}' +
    /* Slim edge tabs slide out inside stationary, larger touch targets. */
    '.rv-edge-hit{--rv-edge-w:32px;--rv-edge-y:-50%;position:fixed;left:env(safe-area-inset-left,0px);top:50%;' +
      'transform:translateY(var(--rv-edge-y));width:40px;height:40px;z-index:2147483644;' +
      'clip-path:inset(-30px -30px -30px 0);touch-action:manipulation;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.rv-edge-hit-install{--rv-edge-y:0;top:calc(50% + 24px)}' +
    '.rv-edge-hit-install.rv-edge-hit-solo{--rv-edge-y:-50%;top:50%}' +
    '.rv-edge-hit .rv-fab,.rv-edge-hit .rv-fab.rv-fab-install{position:absolute;left:0;top:0;z-index:1;' +
      'box-sizing:border-box;width:100%;height:100%;pointer-events:auto;' +
      'transform:translateX(calc(8px - 40px));box-shadow:none;opacity:.8;touch-action:manipulation;-webkit-tap-highlight-color:transparent;' +
      'transition:transform .25s cubic-bezier(.22,.8,.3,1),box-shadow .25s ease,opacity .25s ease}' +
    '.rv-edge-hit .rv-fab.rv-edge-out{transform:translateX(0);opacity:1;' +
      'box-shadow:4px 3px 12px rgba(0,0,0,.8),0 0 10px rgba(0,255,65,.4)}' +
    '.rv-edge-hit .rv-fab.rv-fab-install.rv-edge-out{box-shadow:4px 3px 12px rgba(0,0,0,.8),0 0 10px rgba(255,230,0,.4)}' +
    '@media (pointer:coarse){.rv-edge-hit{height:48px}.rv-edge-hit-install{top:calc(50% + 28px)}' +
      '.rv-edge-hit-install.rv-edge-hit-solo{top:50%}}' +
    '@media (prefers-reduced-motion:reduce){.rv-edge-hit .rv-fab,.rv-edge-hit .rv-fab.rv-edge-out{transition:opacity .18s ease;animation:none}' +
      '.rv-edge-hit .rv-fab.rv-edge-out{animation:rv-edge-fade .18s ease}}' +
    '@keyframes rv-edge-fade{from{opacity:.3}to{opacity:1}}' +
    '';
  // Labels say what the phone does. Mode names stay horizontal / panoramic /
  // vertical / normal (saved choices and ?view= links keep working).
  var LABELS = {
    horizontal: '\u26F6 Full screen \u2014 Landscape (locked wide)',
    vertical:   '\u26F6 Full screen \u2014 Portrait (locked tall)',
    panoramic:  '\u26F6 Full screen \u2014 Auto-rotate (follows phone)',
    normal:     'Normal browser view'
  };
  var ITEMS = [['horizontal', LABELS.horizontal], ['vertical', LABELS.vertical],
    ['panoramic', LABELS.panoramic], ['normal', LABELS.normal]];
  var menu, goBtn, goHref = '';
  // extra choices a page adds (rvView.addMenuItem), shown under Normal
  var EXTRAS = [], extrasBox = null;
  function renderExtras() {
    if (!extrasBox) return;
    extrasBox.textContent = '';
    extrasBox.style.display = EXTRAS.length ? '' : 'none';
    if (!EXTRAS.length) return;
    extrasBox.appendChild(Object.assign(document.createElement('div'), { className: 'rv-sep' }));
    EXTRAS.forEach(function (it) {
      var b = btn(extrasBox, it.label, function (e) {
        e.stopPropagation(); closeMenu();
        try { it.onClick(e); } catch (err) {}
      });
      if (it.title) b.title = it.title;
    });
  }
  function addMenuItem(item) {
    if (!item || !item.label || typeof item.onClick !== 'function') return;
    var entry = { id: item.id ? String(item.id) : '', label: String(item.label), title: item.title || '', onClick: item.onClick };
    for (var i = 0; i < EXTRAS.length; i++) {
      if (entry.id && EXTRAS[i].id === entry.id) { EXTRAS[i] = entry; renderExtras(); return; }
    }
    EXTRAS.push(entry);
    renderExtras();
  }
  function removeMenuItem(id) {
    EXTRAS = EXTRAS.filter(function (it) { return it.id !== String(id); });
    renderExtras();
  }

  function btn(parent, label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('role', 'menuitem');
    b.addEventListener('click', onClick);
    parent.appendChild(b);
    return b;
  }
  function closeMenu() {
    if (!menu) return;
    var wasOpen = menu.classList.contains('open');
    menu.classList.remove('open');
    menuEdge = null;
    if (wasOpen) edgeControllers.forEach(function (c) {
      if (!c.visual.isConnected && c.visual.classList.contains('rv-layer-bar')) return;
      if (c.visual.classList.contains('rv-edge-out') && !c.visual.classList.contains('rv-fab-install')) c.closed();
    });
  }
  function pick(mode) { return function (e) { e.stopPropagation(); closeMenu(); set(mode); }; }
  function buildMenu() {
    if (menu) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    menu = document.createElement('div');
    menu.className = 'rv-menu';
    menu.setAttribute('role', 'menu');
    // a logo that is also a link keeps its link as the first menu item
    goBtn = btn(menu, '', function (e) { e.stopPropagation(); closeMenu(); location.href = goHref; });
    goBtn.setAttribute('data-explain', 'Follows the page logo link, the same as clicking the logo normally.');
    ITEMS.forEach(function (it) { var b = btn(menu, it[1], pick(it[0])); b.setAttribute('data-rv-mode', it[0]); b.setAttribute('data-explain', 'Switches the page view to ' + it[1].replace(/^\W+\s*/, '') + '. The choice is remembered on this device.'); });
    extrasBox = document.createElement('div');
    extrasBox.className = 'rv-extras';
    menu.appendChild(extrasBox);
    renderExtras();
    var screenBox = document.createElement('div');
    screenBox.className = 'rv-screen-box';
    menu.appendChild(screenBox);
    fillScreenGroup(screenBox);
    menu.appendChild(Object.assign(document.createElement('div'), { className: 'rv-sep' }));
    var isep = Object.assign(document.createElement('div'), { className: 'rv-sep' });
    isep.setAttribute('data-rv-install', '');
    menu.appendChild(isep);
    var ib = btn(menu, '\uD83D\uDCF2 Download the RUDVENTUR app', function (e) { e.stopPropagation(); closeMenu(); install(); });
    ib.setAttribute('data-rv-install', '');
    ib.setAttribute('data-explain', 'Installs RUDVENTUR on your home screen as an app, or shows how to do it on your phone.');
    document.body.appendChild(menu);
    syncInstall();
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }
  function toggleMenu(e) {
    e.preventDefault(); e.stopPropagation();
    buildMenu();
    if (menu.classList.contains('open')) { closeMenu(); return; }
    var link = e.currentTarget.closest('a[href]');
    goHref = link ? link.href : '';
    goBtn.style.display = goHref ? '' : 'none';
    goBtn.textContent = '\u21A9 ' + (link ? (link.textContent || '').trim().slice(0, 30) || 'Open' : '');
    var r = e.currentTarget.getBoundingClientRect();
    syncInstall();
    Array.prototype.forEach.call(menu.querySelectorAll('[data-rv-mode]'), function (b) {
      var on = b.getAttribute('data-rv-mode') === (current() || 'normal');
      b.style.color = on ? '#00ff41' : ''; b.style.fontWeight = on ? '900' : '';
    });
    menu.classList.add('open');
    menuEdge = e.currentTarget.closest('.rv-fab, .rv-layer-bar');
    edgeControllers.forEach(function (c) { if (c.visual === menuEdge) c.opened(); });
    var w = menu.offsetWidth, h = menu.offsetHeight;
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    menu.style.top = top + 'px';
    menu.style.left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8) + 'px';
  }
  function initLogo() {
    if (document.documentElement.hasAttribute('data-rv-nologo')) return;
    var ownMenu = typeof window.setView === 'function';
    var logos = Array.prototype.filter.call(document.querySelectorAll('[data-rv-logo]'),
      function (el) { return !el.hasAttribute('onclick'); });
    if (!logos.length && !ownMenu) {
      var el = document.querySelector('h1') || document.querySelector('.logo');
      if (el && !el.hasAttribute('onclick') && !el.closest('a')) logos = [el];
    }
    logos.forEach(function (el) {
      el.setAttribute('data-rv-logo-on', '');
      if (!el.title) el.title = 'click for view options';
      el.addEventListener('click', toggleMenu);
    });
    // the R button is always there, even when the page's logo is hidden or
    // scrolled away (inside a layer, the layer's own tab carries it instead)
    if ((!IN_FRAME || IN_OURS) && !document.documentElement.hasAttribute('data-rv-nofab')) {
      buildMenu();
      var fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'rv-fab';
      fab.title = 'RUDVENTUR view options';
      fab.setAttribute('data-explain', 'Opens the RUDVENTUR view menu: full screen layouts and installing the app. It stays at the left edge on every page.');
      fab.textContent = 'R';
      fab.setAttribute('aria-label', 'RUDVENTUR view options');
      fab.addEventListener('click', toggleMenu);
      document.body.appendChild(fab);
      wrapEdge(fab);
    }
    // 📲 install notch on the left edge, under the R tab (or alone in the middle on pages with their own menu);
    // shows until the app is installed, hides itself afterwards
    if (!IN_FRAME && !document.documentElement.hasAttribute('data-rv-noinstall')) {
      var ifab = document.createElement('button');
      ifab.type = 'button';
      ifab.className = 'rv-fab rv-fab-install' + (document.documentElement.hasAttribute('data-rv-nofab') ? ' rv-fab-solo' : '');
      ifab.title = 'Install the RUDVENTUR app';
      ifab.setAttribute('aria-label', 'Install the RUDVENTUR app');
      ifab.setAttribute('data-rv-install', '');
      ifab.setAttribute('data-explain', 'Installs RUDVENTUR on your home screen as an app, or shows how to do it on your phone.');
      ifab.textContent = '\uD83D\uDCF2';
      ifab.addEventListener('click', function (e) { e.stopPropagation(); install(); });
      document.body.appendChild(ifab);
      wrapEdge(ifab);
    }
  }
  document.addEventListener('load', function (e) {
    var f = e.target;
    if (!f || f.tagName !== 'IFRAME') return;
    var b = barsChoice();
    if (b === 'auto') return;
    try {
      var u = new URL(f.src || '', location.href);
      if (!(u.hostname === location.hostname || LAYER_HOSTS[u.hostname] === 1)) return;
      setTimeout(function () { try { f.contentWindow.postMessage({ type: SCREEN_MSG, what: 'bars-' + b }, u.origin); } catch (err) {} }, 400);
    } catch (err) {}
  }, true);

  function init() { initLogo(); syncInstall(); applyScreen(); addScreenToOwnMenus(); }
  applyScreen();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.rvView = {
    set: set, apply: apply, open: open, withView: withView, current: current,
    openLayer: openLayer, closeLayer: closeLayer, install: install, canInstall: canInstall,
    installed: installed, KEY: KEY,
    // added 2026-09-27
    redirect: redirect, layerAllowed: layerAllowed, permissionsFor: permissionsFor,
    MODES: ['horizontal', 'panoramic', 'vertical', 'normal'], version: VERSION,
    // added 2026-10-09
    addMenuItem: addMenuItem, removeMenuItem: removeMenuItem,
    // added 2026-12-12
    backPush: backPush, backDrop: backDrop, LABELS: LABELS,
    // added 2026-12-24
    screen: screen, screenState: screenState
  };
})();
