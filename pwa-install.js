/* RUDVENTUR: offline support and install control. Self-contained; leaves existing menus alone. */
(function () {
  'use strict';
  if (window.__rudventurPwa) return;
  window.__rudventurPwa = true;

  var script = document.currentScript;
  var root = new URL('./', script && script.src ? script.src : location.href);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(new URL('sw.js', root).href, {
        scope: root.pathname,
        updateViaCache: 'none'
      }).then(function () {
        return navigator.serviceWorker.ready;
      }).then(function (registration) {
        if (!registration.active || !window.performance || !performance.getEntriesByType) return;
        var urls = performance.getEntriesByType('resource').map(function (entry) {
          return entry.name;
        }).filter(function (url) {
          return url.indexOf(root.href) === 0 && /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|webmanifest|json)(?:\?|$)/i.test(url);
        });
        if (urls.length) registration.active.postMessage({ type: 'rudventur-cache-loaded', urls: urls.slice(0, 100) });
      }).catch(function (error) {
        console.warn('RUDVENTUR offline support could not start.', error);
      });
    });
  }

  // Embedded pages register the worker too, but the install control belongs to the top page.
  if (window.top !== window.self) return;

  var DISMISS_KEY = 'rudventur-ios-install-dismissed';
  var deferred = null;
  var installed = false;
  var dismissed = false;
  var host = null, button = null, hint = null;
  try { dismissed = localStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { /* storage blocked */ }

  var modes = ['(display-mode: standalone)', '(display-mode: fullscreen)', '(display-mode: minimal-ui)']
    .map(function (query) { return window.matchMedia ? window.matchMedia(query) : null; })
    .filter(Boolean);

  function runningAsApp() {
    if (navigator.standalone === true) return true;
    return modes.some(function (mode) { return mode.matches; });
  }

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isIOSSafari = isIOS && /Safari/.test(ua) && /Version\//.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\/|YaBrowser|FBAN|FBAV|Instagram|Line\//.test(ua);

  function build() {
    if (host || !document.body) return;
    host = document.createElement('div');
    host.id = 'rudventur-pwa';
    host.style.cssText = 'all:initial;position:fixed;left:50%;bottom:calc(62px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:1500;width:max-content;max-width:calc(100% - 24px);';
    var shadow = host.attachShadow({ mode: 'open' });

    var style = document.createElement('style');
    style.textContent =
      ':host{display:none}' +
      '*{box-sizing:border-box}' +
      '[hidden]{display:none!important}' +
      'button{font:500 12px/1.3 "DM Mono",ui-monospace,monospace;cursor:pointer;}' +
      '.install{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:7px 14px;border:1px solid #00ff41;border-radius:999px;background:rgba(0,0,0,.92);color:#00ff41;letter-spacing:.4px;white-space:nowrap;box-shadow:0 4px 18px rgba(0,0,0,.65);-webkit-tap-highlight-color:transparent}' +
      '.install:hover{background:#0b1f10;box-shadow:0 0 16px rgba(0,255,65,.2)}' +
      'button:focus-visible{outline:2px solid #fff;outline-offset:3px}' +
      '.hint{display:flex;align-items:center;gap:12px;padding:8px 8px 8px 14px;border:1px solid #00ff41;border-radius:12px;background:rgba(0,0,0,.95);color:#eee;font:500 12px/1.45 "DM Mono",ui-monospace,monospace;box-shadow:0 4px 18px rgba(0,0,0,.65)}' +
      '.close{flex:none;width:32px;height:32px;padding:0;border:1px solid #333;border-radius:8px;background:#000;color:#ccc;font-size:18px}' +
      '.close:hover{color:#00ff41;border-color:#00ff41}' +
      '@media(max-width:420px){.hint{max-width:calc(100vw - 24px)}.install{min-height:40px}}' +
      '@media print{:host{display:none!important}}' +
      '@media(display-mode:standalone),(display-mode:fullscreen),(display-mode:minimal-ui){:host{display:none!important}}';

    button = document.createElement('button');
    button.type = 'button';
    button.className = 'install';
    button.hidden = true;
    button.setAttribute('aria-label', 'Install RUDVENTUR app');
    var arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↓';
    button.appendChild(arrow);
    button.appendChild(document.createTextNode('Install app'));

    hint = document.createElement('div');
    hint.className = 'hint';
    hint.hidden = true;
    hint.setAttribute('role', 'note');
    var text = document.createElement('span');
    text.textContent = 'Tap Share, then Add to Home Screen';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'close';
    close.setAttribute('aria-label', 'Dismiss install hint');
    close.textContent = '×';
    hint.appendChild(text);
    hint.appendChild(close);

    button.addEventListener('click', function () {
      if (!deferred) return;
      var event = deferred;
      deferred = null;
      render();
      try {
        var result = event.prompt();
        if (result && typeof result.catch === 'function') result.catch(function () {});
        if (event.userChoice && typeof event.userChoice.then === 'function') {
          event.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              installed = true;
              render();
            }
          }).catch(function () {});
        }
      } catch (e) {
        render();
      }
    });

    close.addEventListener('click', function () {
      dismissed = true;
      try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) { /* dismiss for this visit only */ }
      render();
    });

    // Keep clicks and taps on this control from triggering the page's fullscreen behaviour.
    ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(function (type) {
      host.addEventListener(type, function (event) { event.stopPropagation(); });
    });

    shadow.appendChild(style);
    shadow.appendChild(button);
    shadow.appendChild(hint);
    document.body.appendChild(host);
  }

  function position() {
    if (!host) return;
    var taskbar = document.getElementById('rvd-taskbar');
    var bottom = 16;
    if (taskbar) {
      var rect = taskbar.getBoundingClientRect();
      var style = getComputedStyle(taskbar);
      if (rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
        bottom = Math.max(bottom, window.innerHeight - rect.top + 12);
      }
    }
    if (window.innerWidth <= 600) {
      Array.prototype.forEach.call(document.querySelectorAll('.rvd-corner'), function (corner) {
        var rect = corner.getBoundingClientRect();
        if (rect.height > 0 && rect.width > 0) {
          bottom = Math.max(bottom, window.innerHeight - rect.top + 10);
        }
      });
    }
    host.style.setProperty('bottom', 'calc(' + Math.round(bottom) + 'px + env(safe-area-inset-bottom, 0px))', 'important');
  }

  function render() {
    var hidden = installed || runningAsApp();
    var showButton = !hidden && !!deferred;
    var showHint = !hidden && !deferred && isIOSSafari && !dismissed;
    if (showButton || showHint) build();
    if (!host) return;
    button.hidden = !showButton;
    hint.hidden = !showHint;
    position();
    host.style.setProperty('display', showButton || showHint ? 'block' : 'none', 'important');
  }

  function notifyConsumed() {
    window.dispatchEvent(new CustomEvent('rudventur:install-prompt-used'));
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    if (installed) {
      deferred = null;
      render();
      return;
    }
    deferred = event;

    // The native prompt can only be opened once. Keep the existing install shortcuts in sync.
    if (typeof event.prompt === 'function') {
      try {
        var original = event.prompt;
        Object.defineProperty(event, 'prompt', {
          configurable: true,
          value: function () {
            var result = original.apply(event, arguments);
            if (deferred === event) deferred = null;
            render();
            notifyConsumed();
            return result;
          }
        });
      } catch (e) { /* The native prompt still works without the wrapper. */ }
    }
    render();
  });

  window.addEventListener('appinstalled', function () {
    installed = true;
    deferred = null;
    render();
  });

  modes.forEach(function (mode) {
    var changed = function () { render(); };
    if (mode.addEventListener) mode.addEventListener('change', changed);
    else if (mode.addListener) mode.addListener(changed);
  });
  document.addEventListener('fullscreenchange', render);
  window.addEventListener('pageshow', render);
  window.addEventListener('resize', position);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
  window.addEventListener('load', render);
})();
