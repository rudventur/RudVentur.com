/* RudVentur.com home page: mixed-case branding and a compact menu for the installed app. */
(function () {
  'use strict';
  if (window.top !== window.self || document.getElementById('rv-app-notch')) return;

  var root = document.documentElement;
  var queries = ['(display-mode: fullscreen)', '(display-mode: standalone)'].map(function (q) {
    return window.matchMedia ? window.matchMedia(q) : null;
  });
  var app = false, host = null, notch = null, panel = null, scroll = null;
  var isOpen = false, borrowed = [], observer = null;
  var topEdge = null;
  var fsButton, orientationButtons = {}, status = null;
  var orientation = 'auto';
  var logoSlot, deskSlot, showView, showServices;

  function el(tag, id, text) {
    var e = document.createElement(tag);
    if (id) e.id = id;
    if (text != null) e.textContent = text;
    return e;
  }
  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function fsRequest() {
    var d = document.documentElement;
    return d.requestFullscreen || d.webkitRequestFullscreen || null;
  }
  function fsSupported() {
    if (!fsRequest()) return false;
    if (document.fullscreenEnabled === false || document.webkitFullscreenEnabled === false) return false;
    return true;
  }
  function orientationSupported() {
    return !!(window.screen && screen.orientation && typeof screen.orientation.lock === 'function');
  }
  function enterFS() {
    try {
      var fn = fsRequest();
      if (!fn) return Promise.reject(new Error('Fullscreen is not supported'));
      return Promise.resolve(fn.call(root));
    } catch (e) { return Promise.reject(e); }
  }
  function exitFS() {
    try {
      var fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (!fn) return Promise.reject(new Error('Fullscreen is not supported'));
      return Promise.resolve(fn.call(document));
    } catch (e) { return Promise.reject(e); }
  }

  var style = el('style', 'rv-app-notch-style');
  style.textContent =
    'html.rv-app #siteHeader,html.rv-app #rvd-notch,' +
    'html.rv-app .top-tabs .sf-ptab[data-panel-toggle="header"]{display:none!important}' +
    'html.rv-app body{padding-top:calc(36px + env(safe-area-inset-top,0px));' +
      'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}' +
    'html.rv-app #topRightUser{top:calc(3px + env(safe-area-inset-top,0px));right:calc(8px + env(safe-area-inset-right,0px))}' +
    'html.rv-app #Rcircle{width:32px;height:32px;border-width:2px;font-size:16px}' +
    '#rv-app-notch.open{z-index:2147483646}' +
    'html.rv-app #rvd-taskbar{padding-left:calc(8px + env(safe-area-inset-left,0px));padding-right:calc(8px + env(safe-area-inset-right,0px))}' +
    'html.rv-app #rvd-menu:not(#rv-app-notch #rvd-menu){margin-top:env(safe-area-inset-top,0px)}' +
    '#rv-app-notch{position:fixed;top:env(safe-area-inset-top,0px);left:0;right:0;height:0;' +
      'z-index:2147483640;display:flex;flex-direction:column;align-items:center;pointer-events:none;' +
      'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);' +
      'font-family:"DM Mono",ui-monospace,monospace;color:#ddd;box-sizing:border-box}' +
    '#rv-app-notch *{box-sizing:border-box}' +
    '#rv-app-notch button{font-family:"DM Mono",ui-monospace,monospace;cursor:pointer}' +
    '#rv-app-notch button:focus-visible,#rv-app-notch a:focus-visible{outline:2px solid #fff;outline-offset:-2px}' +
    '#rv-app-notch .rv-app-tab{pointer-events:auto;flex:none;display:flex;align-items:center;justify-content:center;gap:6px;' +
      'height:30px;max-width:calc(100vw - 150px);min-width:0;padding:0 12px;background:#000;color:#f5f5f5;' +
      'border:1px solid #00ff41;border-top:0;border-radius:0 0 12px 12px;font:600 12px/1 "DM Mono",ui-monospace,monospace;' +
      'letter-spacing:0;text-transform:none;white-space:nowrap;box-shadow:0 2px 12px rgba(0,0,0,.7);-webkit-tap-highlight-color:transparent}' +
    '#rv-app-notch .rv-app-tab .rv-app-arrow{color:#00ff41;font-size:10px;transition:transform .18s}' +
    '#rv-app-notch.open .rv-app-tab{border-radius:0;border-bottom-color:transparent;max-width:100%}' +
    '#rv-app-notch.open .rv-app-arrow{transform:rotate(180deg)}' +
    '#rv-app-notch #rv-app-panel{pointer-events:auto;flex:none;width:min(340px,calc(100vw - 16px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));' +
      'display:grid;grid-template-rows:1fr;background:#080909;border:1px solid #00ff41;border-radius:0 12px 12px 12px;' +
      'box-shadow:0 12px 36px rgba(0,0,0,.85);overflow:hidden;transform-origin:top center}' +
    '#rv-app-notch #rv-app-panel[hidden]{display:none}' +
    '#rv-app-notch #rv-app-scroll{min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;' +
      'max-height:calc(100vh - 42px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));' +
      'max-height:calc(100dvh - 42px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));padding:7px}' +
    '#rv-app-notch .rv-app-controls{display:grid;gap:6px;padding-bottom:7px;border-bottom:1px solid #263126}' +
    '#rv-app-notch .rv-app-controls button,#rv-app-notch .rv-app-tabs button{min-height:34px;padding:5px 7px;' +
      'border:1px solid #333;border-radius:6px;background:#111;color:#ddd;font-size:12px;line-height:1.2;text-transform:none;letter-spacing:0}' +
    '#rv-app-notch .rv-app-orientation{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}' +
    '#rv-app-notch .rv-app-controls button[aria-pressed="true"],#rv-app-notch .rv-app-tabs button[aria-selected="true"]{' +
      'border-color:#00ff41;color:#00ff41;background:#071a0c}' +
    '#rv-app-notch .rv-app-controls button:disabled{opacity:.45;cursor:default}' +
    '#rv-app-notch .rv-app-status{font-size:11px;line-height:1.4;color:#aaa;margin:0}' +
    '#rv-app-notch .rv-app-status:empty{display:none}' +
    '#rv-app-notch .rv-app-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:7px 0 4px}' +
    '#rv-app-notch [hidden]{display:none!important}' +
    '#rv-app-notch #logo-menu,#rv-app-notch #rvd-menu{position:static!important;display:block!important;' +
      'inset:auto!important;width:100%!important;min-width:0!important;max-width:100%!important;max-height:none!important;' +
      'margin:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;' +
      'overflow:visible!important;zoom:1!important;transform:none!important}' +
    '#rv-app-notch #logo-menu button{padding:7px 8px;font-size:11px;line-height:1.35;letter-spacing:0;text-transform:none}' +
    '#rv-app-notch #rvd-menu .rvd-mi{padding:7px 8px;min-height:32px;letter-spacing:0}' +
    '#rv-app-notch #rvd-menu .rvd-search input{min-height:34px;padding:6px 8px}' +
    '#rv-app-notch .rv-app-jump{border-top:1px solid #263126;margin-top:6px;padding-top:7px}' +
    '#rv-app-notch .rv-app-jump summary{font-size:12px;color:#bbb;cursor:pointer;padding:4px}' +
    '#rv-app-notch .rv-app-links{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:4px}' +
    '#rv-app-notch .rv-app-links a{padding:7px;color:#ccc;text-decoration:none;font-size:11px;border-radius:5px}' +
    '#rv-app-notch .rv-app-links a:hover{background:#122016;color:#00ff41}' +
    '#rv-app-notch .rv-app-tab-hit{position:relative;flex:none;display:flex;align-items:flex-start;justify-content:center;' +
      'min-height:30px;min-width:100px;pointer-events:auto;z-index:2;clip-path:inset(0 -40px -40px -40px);touch-action:manipulation}' +
    '#rv-app-notch .rv-app-tab-hit::after{content:"";position:absolute;top:0;left:50%;width:100%;min-width:80px;' +
      'height:40px;transform:translateX(-50%);z-index:1}' +
    '#rv-app-notch.open .rv-app-tab-hit::after{height:30px}' +
    '#rv-app-notch .rv-app-tab{position:relative;margin:0;' +
      'transform:translateY(calc(-100% + 12px));' +
      'box-shadow:none;transition:transform .25s cubic-bezier(.22,.8,.3,1),scale .25s cubic-bezier(.22,.8,.3,1),box-shadow .25s ease,opacity .18s ease;' +
      'transform-origin:top center;scale:.6 1}' +
    '#rv-app-notch .rv-app-tab > span{opacity:0;transition:opacity .18s ease}' +
    '#rv-app-notch .rv-app-tab.rv-edge-out,#rv-app-notch.open .rv-app-tab{' +
      'transform:translateY(0);scale:1 1;' +
      'box-shadow:0 5px 14px rgba(0,0,0,.85),0 0 10px rgba(0,255,65,.35)}' +
    '#rv-app-notch .rv-app-tab.rv-edge-out > span,#rv-app-notch.open .rv-app-tab > span{opacity:1}' +
    '@media(prefers-reduced-motion:reduce){' +
      '#rv-app-notch .rv-app-tab,#rv-app-notch .rv-app-tab.rv-edge-out,#rv-app-notch.open .rv-app-tab{' +
        'transition:opacity .18s ease;animation:none}' +
      '#rv-app-notch .rv-app-tab{opacity:.7}' +
      '#rv-app-notch .rv-app-tab.rv-edge-out,#rv-app-notch.open .rv-app-tab{opacity:1;animation:rv-app-edge-fade .18s ease}' +
      '#rv-app-notch .rv-app-tab .rv-app-arrow{transition:none}}' +
    '@keyframes rv-app-edge-fade{from{opacity:.3}to{opacity:1}}' +
    '@media(prefers-reduced-motion:no-preference){@keyframes rv-app-unroll{from{clip-path:inset(0 0 100% 0);opacity:.4}to{clip-path:inset(0);opacity:1}}' +
      '#rv-app-notch #rv-app-panel{animation:rv-app-unroll .18s ease-out}}' +
    '@media(max-height:500px){#rv-app-notch .rv-app-tab{height:26px}' +
      '#rv-app-notch .rv-app-controls{grid-template-columns:1fr 2fr}' +
      '#rv-app-notch .rv-app-status{grid-column:1/-1}' +
      '#rv-app-notch #rv-app-panel{width:min(460px,calc(100vw - 16px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)))}' +
      'html.rv-app body{padding-top:calc(30px + env(safe-area-inset-top,0px))}}';

  function detect() {
    if (app) return true;
    if (navigator.standalone === true) return true;
    if (queries[1] && queries[1].matches) return true;
    // Fullscreen entered from a normal browser tab must keep the normal header.
    return !!(queries[0] && queries[0].matches && !fsElement());
  }

  function setStatus(text) { if (status) status.textContent = text || ''; }

  function layout() {
    if (!host) return;
    var z = parseFloat(root.style.zoom) || 1;
    host.style.zoom = z !== 1 ? String(1 / z) : '';
  }

  function sync() {
    if (!host) return;
    var active = !!fsElement();
    var supported = fsSupported();
    fsButton.disabled = !supported && !active;
    fsButton.setAttribute('aria-pressed', active ? 'true' : 'false');
    fsButton.textContent = !supported && !active ? 'Fullscreen unavailable' :
      (active ? '⛶ Fullscreen — turn off' : '⛶ Fullscreen — turn on');
    Object.keys(orientationButtons).forEach(function (key) {
      var b = orientationButtons[key];
      b.disabled = !orientationSupported();
      b.setAttribute('aria-pressed', orientationSupported() && orientation === key ? 'true' : 'false');
    });
    layout();
  }

  function borrow(menu, slot) {
    if (!menu || !slot) return;
    var marker = document.createComment('rv-app-menu-position');
    menu.parentNode.insertBefore(marker, menu);
    borrowed.push({ menu: menu, marker: marker });
    menu.classList.add('open');
    slot.appendChild(menu);
    observer.observe(menu, { attributes: true, attributeFilter: ['class'] });
  }

  function closeMenu(returnFocus) {
    if (!isOpen) return;
    isOpen = false;
    if (observer) { observer.takeRecords(); observer.disconnect(); }
    borrowed.forEach(function (item) {
      item.menu.classList.remove('open');
      if (item.marker.parentNode) {
        item.marker.parentNode.insertBefore(item.menu, item.marker);
        item.marker.parentNode.removeChild(item.marker);
      }
    });
    borrowed = [];
    panel.hidden = true;
    host.classList.remove('open');
    notch.setAttribute('aria-expanded', 'false');
    if (returnFocus) notch.focus();
    if (topEdge) topEdge.close();
  }

  function openMenu() {
    if (!host || isOpen) return;
    isOpen = true;
    borrowed = [];
    if (typeof window.markViewMode === 'function') window.markViewMode();
    var shared = document.querySelector('.rv-menu.open');
    if (shared) shared.classList.remove('open');
    borrow(document.getElementById('logo-menu'), logoSlot);
    var desk = document.getElementById('rvd-menu');
    borrow(desk, deskSlot);
    showServices.disabled = !desk;
    if (!desk) selectTab('view');
    panel.hidden = false;
    host.classList.add('open');
    notch.setAttribute('aria-expanded', 'true');
    if (topEdge) topEdge.reveal();
    scroll.scrollTop = 0;
    sync();
  }

  var viewPane, servicesPane;
  function selectTab(which) {
    var services = which === 'services';
    viewPane.hidden = services;
    servicesPane.hidden = !services;
    showView.setAttribute('aria-selected', services ? 'false' : 'true');
    showServices.setAttribute('aria-selected', services ? 'true' : 'false');
  }

  async function setOrientation(value) {
    setStatus('');
    if (!orientationSupported()) return;
    if (value === 'auto') {
      try {
        screen.orientation.unlock();
        orientation = 'auto';
      } catch (e) { setStatus('Could not unlock the screen orientation.'); }
      sync();
      return;
    }
    try {
      await screen.orientation.lock(value);
      orientation = value;
    } catch (first) {
      var locked = false;
      if (!fsElement() && fsSupported()) {
        try {
          await enterFS();
          await screen.orientation.lock(value);
          locked = true;
        } catch (second) { /* show the message below */ }
      }
      if (locked) orientation = value;
      else setStatus('This browser or device could not lock the screen to ' + value + '.');
    }
    sync();
  }

  function build() {
    if (host || !document.body) return;
    host = el('div', 'rv-app-notch');
    notch = el('button');
    notch.type = 'button';
    notch.className = 'rv-app-tab';
    notch.appendChild(el('span', null, 'RudVentur.com'));
    var arrow = el('span', null, '▾');
    arrow.className = 'rv-app-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    notch.appendChild(arrow);
    notch.setAttribute('aria-label', 'RudVentur.com menu');
    notch.setAttribute('aria-expanded', 'false');
    notch.setAttribute('aria-controls', 'rv-app-panel');

    var notchHit = el('div');
    notchHit.className = 'rv-app-tab-hit';
    notchHit.appendChild(notch);
    var edgeTimer = 0, edgeHover = false, edgeTouch = false;
    function revealNotch() {
      clearTimeout(edgeTimer);
      notch.classList.add('rv-edge-out');
    }
    function concealNotch() {
      clearTimeout(edgeTimer);
      if (!isOpen) notch.classList.remove('rv-edge-out');
    }
    function concealLater(delay) {
      clearTimeout(edgeTimer);
      edgeTimer = setTimeout(function () {
        if (!edgeHover && !edgeTouch) concealNotch();
      }, delay);
    }
    notchHit.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') { edgeHover = true; revealNotch(); }
    });
    notchHit.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { edgeHover = false; concealLater(120); }
    });
    notchHit.addEventListener('pointerdown', function () {
      edgeTouch = true;
      revealNotch();
    }, { passive: true });
    notchHit.addEventListener('touchstart', revealNotch, { passive: true });
    function releaseNotch() {
      if (!edgeTouch) return;
      edgeTouch = false;
      concealLater(900);
    }
    window.addEventListener('pointerup', releaseNotch, { passive: true });
    window.addEventListener('pointercancel', releaseNotch, { passive: true });
    window.addEventListener('touchend', releaseNotch, { passive: true });
    window.addEventListener('touchcancel', releaseNotch, { passive: true });
    notch.addEventListener('focus', function () {
      revealNotch();
      concealLater(1500);
    });
    notch.addEventListener('blur', function () { concealLater(150); });

    topEdge = {
      reveal: revealNotch,
      close: function () {
        edgeTouch = false;
        concealNotch();
      }
    };

    panel = el('div', 'rv-app-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'RudVentur.com menu');
    scroll = el('div', 'rv-app-scroll');

    var controls = el('div');
    controls.className = 'rv-app-controls';
    fsButton = el('button', 'rv-app-fullscreen');
    fsButton.type = 'button';
    fsButton.addEventListener('click', function () {
      setStatus('');
      var action = fsElement() ? exitFS() : enterFS();
      action.then(sync, function () {
        setStatus('This browser could not change fullscreen mode.');
        sync();
      });
    });
    controls.appendChild(fsButton);

    var directions = el('div');
    directions.className = 'rv-app-orientation';
    directions.setAttribute('role', 'group');
    directions.setAttribute('aria-label', 'Screen orientation');
    [['portrait', 'Portrait'], ['landscape', 'Landscape'], ['auto', 'Auto']].forEach(function (item) {
      var b = el('button', null, item[1]);
      b.type = 'button';
      b.setAttribute('data-orientation', item[0]);
      b.addEventListener('click', function () { setOrientation(item[0]); });
      orientationButtons[item[0]] = b;
      directions.appendChild(b);
    });
    controls.appendChild(directions);

    if (!orientationSupported()) {
      var note = el('p', null, 'Screen rotation follows your device; this browser cannot lock orientation.');
      note.className = 'rv-app-status';
      controls.appendChild(note);
    }
    status = el('p');
    status.className = 'rv-app-status';
    status.setAttribute('role', 'status');
    controls.appendChild(status);
    scroll.appendChild(controls);

    var tabs = el('div');
    tabs.className = 'rv-app-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Menu sections');
    showServices = el('button', null, 'Services and links');
    showView = el('button', null, 'View options');
    servicesPane = el('div', 'rv-app-services');
    viewPane = el('div', 'rv-app-view');
    [[showServices, servicesPane, 'services'], [showView, viewPane, 'view']].forEach(function (t) {
      t[0].type = 'button';
      t[0].setAttribute('role', 'tab');
      t[0].setAttribute('aria-controls', t[1].id);
      t[1].setAttribute('role', 'tabpanel');
      t[0].addEventListener('click', function () { selectTab(t[2]); scroll.scrollTop = 0; });
      tabs.appendChild(t[0]);
    });
    logoSlot = viewPane;
    deskSlot = servicesPane;
    selectTab('view');
    scroll.appendChild(tabs);
    scroll.appendChild(servicesPane);
    scroll.appendChild(viewPane);

    var jump = el('details');
    jump.className = 'rv-app-jump';
    jump.appendChild(el('summary', null, 'Jump to a section and more links'));
    var links = el('div');
    links.className = 'rv-app-links';
    Array.prototype.forEach.call(document.querySelectorAll('#zoneNav a'), function (source) {
      var a = el('a', null, source.textContent.trim());
      a.href = '#';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        closeMenu(false);
        if (typeof window.focusPanel === 'function') window.focusPanel(source.getAttribute('data-zone'));
        else source.click();
      });
      links.appendChild(a);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.footer-bar a[href]'), function (source) {
      var a = source.cloneNode(true);
      a.addEventListener('click', function () { setTimeout(function () { closeMenu(false); }, 0); });
      links.appendChild(a);
    });
    jump.appendChild(links);
    scroll.appendChild(jump);

    panel.appendChild(scroll);
    host.appendChild(notchHit);
    host.appendChild(panel);
    document.body.appendChild(host);

    observer = new MutationObserver(function () {
      if (!isOpen) return;
      for (var i = 0; i < borrowed.length; i++) {
        if (!borrowed[i].menu.classList.contains('open')) { closeMenu(false); return; }
      }
    });

    notch.addEventListener('click', function () {
      if (isOpen) closeMenu(false); else openMenu();
    });
    notchHit.addEventListener('click', function (e) {
      if (e.target === notchHit) notch.click();
    });
    document.addEventListener('pointerdown', function (e) {
      if (isOpen && e.composedPath().indexOf(host) === -1) closeMenu(false);
    }, true);
    document.addEventListener('click', function (e) {
      if (isOpen && e.composedPath().indexOf(host) === -1) closeMenu(false);
    }, true);
    document.addEventListener('keydown', function (e) {
      if (isOpen && e.key === 'Escape') closeMenu(true);
    });
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    window.addEventListener('rv-screen', layout);
    window.addEventListener('resize', layout);
    window.addEventListener('load', sync);
    if (window.ResizeObserver) {
      // The existing view menu changes the root zoom without always firing an event.
      new MutationObserver(layout).observe(root, { attributes: true, attributeFilter: ['style'] });
    }
    sync();
  }

  function renameDesktopLabel() {
    var left = document.getElementById('rvd-notch');
    if (left) {
      left.textContent = 'RudVentur.com';
      left.style.letterSpacing = '0';
      left.style.whiteSpace = 'nowrap';
      left.title = 'RudVentur.com menu';
    }
  }

  function update() {
    if (!app && detect()) {
      app = true;
      root.classList.add('rv-app');
      var viewport = document.querySelector('meta[name="viewport"]');
      if (viewport && viewport.content.indexOf('viewport-fit') === -1) {
        viewport.setAttribute('content', viewport.content + ', viewport-fit=cover');
      }
      if (!style.parentNode) (document.head || root).appendChild(style);
    }
    if (document.readyState !== 'loading') {
      renameDesktopLabel();
      if (app) build();
    }
  }

  update();
  document.addEventListener('DOMContentLoaded', update);
  window.addEventListener('load', update);
  window.addEventListener('pageshow', update);
  queries.forEach(function (q) {
    if (!q) return;
    if (q.addEventListener) q.addEventListener('change', update);
    else if (q.addListener) q.addListener(update);
  });
})();
