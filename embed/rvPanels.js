/* rvPanels.js — registers every panel on the RUDVENTUR hub (index.html) with
   embed/panel-toggle.js, so they all hide and show the same way and remember
   it on this device (localStorage 'rv_panels').

     header    the RUDVENTUR title            hidden → tab under the top edge
     zones     the "→ The Map …" jump strip   hidden → tab under the top edge
     map, bank, user, social, os, tools, chem, repos, advert
               the tiles                       the tile's toggle button cycles
                                               its size: extended → small →
                                               icon only → extended (an
                                               icon-only tile cycles when the
                                               icon itself is clicked)
     taskbar   rvDesk's bottom taskbar         hidden → 🎃 tab at the bottom

   Load after panel-toggle.js (no defer needed: it waits for the page and for
   rvDesk to build the taskbar). Nothing in rvDesk.js itself changes.
*/
(function () {
  'use strict';
  var P = window.sfPanels;
  if (!P) return;

  // a panel that is hidden by a body class (sf-hidden-<id>) rather than folded
  function bodyPanel(id, el, label, side) {
    P.register({
      id: id, el: el, label: label, side: side,
      read: function () { return !document.body.classList.contains('sf-hidden-' + id); },
      apply: function (open) { document.body.classList.toggle('sf-hidden-' + id, !open); }
    });
    P.set(id, P.saved(id, true), { noSave: true });
  }

  // ── tiles: three sizes cycled by the tile's own toggle button ──
  // Saved in the same localStorage entry ('rv_panels'): true = extended,
  // 'small' = small tile, 'icon' = icon only. An old saved false (hidden,
  // folded to the header) becomes 'icon'.
  var SIZES = ['extended', 'small', 'icon'];
  var SIZE_INFO = {
    extended: { icon: '▣', label: 'big',   next: 'small',     words: 'Big tile',        nextWords: 'a small tile' },
    small:    { icon: '▭', label: 'small', next: 'icon',      words: 'Small tile',      nextWords: 'the icon only' },
    icon:     { icon: '◻', label: 'icon',  next: 'extended',  words: 'Icon only',       nextWords: 'the big tile' }
  };
  var tileSize = {};   // id → current size

  function loadAll() {
    try { var v = JSON.parse(localStorage.getItem(P.STORE_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; }
    catch (e) { return {}; }
  }
  function savedSize(id) {
    var v = loadAll()[id];
    if (v === false || v === 'icon' || v === 'hidden') return 'icon';
    if (v === 'small') return 'small';
    return 'extended';
  }
  function saveSize(id, size) {
    var all = loadAll();
    all[id] = size === 'extended' ? true : size;
    try { localStorage.setItem(P.STORE_KEY, JSON.stringify(all)); } catch (e) {}
  }

  function tileEl(id) { return document.querySelector('.panel--' + id); }

  function paintTile(id) {
    var el = tileEl(id);
    if (!el) return;
    var size = tileSize[id] || 'extended';
    var info = SIZE_INFO[size];
    el.classList.remove('sf-panel-collapsed');
    el.dataset.tileSize = size;
    var tip = info.words + '. Click for ' + info.nextWords + '. Remembered on this device.';
    el.querySelectorAll('.panel__head [data-panel-toggle="' + id + '"]').forEach(function (b) {
      var icon = b.querySelector('.sf-pt-icon');
      var label = b.querySelector('.sf-pt-label');
      if (icon) icon.textContent = info.icon;
      if (label) label.textContent = info.label;
      b.title = tip;
      b.setAttribute('data-explain', TILES[id] + ' is showing as: ' + info.words.toLowerCase() + '. Click to change it to ' + info.nextWords + '. Each click goes big → small → icon only → big. Your choice is remembered on this device.');
      b.setAttribute('aria-label', TILES[id] + ': ' + info.words.toLowerCase() + '. Change to ' + info.nextWords + '.');
      b.removeAttribute('aria-expanded');
    });
    // icon only: the whole square is the button that brings the big tile back
    if (size === 'icon') {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('title', TILES[id] + ' — icon only. Click for the big tile.');
      el.setAttribute('aria-label', TILES[id] + ' — icon only. Click for the big tile.');
    } else {
      el.removeAttribute('role');
      el.removeAttribute('tabindex');
      el.removeAttribute('title');
      el.removeAttribute('aria-label');
    }
  }

  // keep the line break after the icon-only tiles (see index.html)
  function syncIconBreak() {
    var grid = document.querySelector('.universe-grid');
    if (!grid) return;
    var br = grid.querySelector(':scope > .tile-icon-break');
    if (!br) {
      br = document.createElement('div');
      br.className = 'tile-icon-break';
      br.setAttribute('aria-hidden', 'true');
      grid.insertBefore(br, grid.firstChild);
    }
    grid.classList.toggle('tiles-have-icons', !!grid.querySelector(':scope > .panel[data-tile-size="icon"]'));
  }

  function setTileSize(id, size, noSave) {
    if (SIZES.indexOf(size) < 0 || !tileEl(id)) return;
    tileSize[id] = size;
    if (!noSave) saveSize(id, size);
    paintTile(id);
    syncIconBreak();
  }
  function cycleTile(id) {
    var size = tileSize[id] || 'extended';
    setTileSize(id, SIZE_INFO[size].next);
  }

  function isTile(id) { return Object.prototype.hasOwnProperty.call(TILES, id) && !!tileEl(id); }

  // Take the tile toggle buttons over from embed/panel-toggle.js (capture phase,
  // before its own listener), so they cycle instead of hiding.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-panel-toggle]');
    if (b && isTile(b.dataset.panelToggle)) {
      e.preventDefault();
      e.stopPropagation();
      cycleTile(b.dataset.panelToggle);
      return;
    }
    var icon = e.target.closest && e.target.closest('.panel[data-tile-size="icon"]:not(.fullscreen)');
    if (icon) {
      var id = (/panel--(\w+)/.exec(icon.className) || [])[1];
      if (id && isTile(id)) {
        e.preventDefault();
        e.stopPropagation();
        cycleTile(id);
      }
    }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var b = e.target.closest && e.target.closest('[data-panel-toggle]');
    if (b && isTile(b.dataset.panelToggle)) {
      if (b.tagName === 'BUTTON') return;   // the button's own click follows
      e.preventDefault(); e.stopPropagation();
      cycleTile(b.dataset.panelToggle);
      return;
    }
    var t = e.target;
    if (t && t.matches && t.matches('.panel[data-tile-size="icon"]:not(.fullscreen)')) {
      var id = (/panel--(\w+)/.exec(t.className) || [])[1];
      if (id && isTile(id)) { e.preventDefault(); cycleTile(id); }
    }
  }, true);

  var TILES = {
    map: 'The Map', bank: 'The Bank', user: 'The User', social: 'The Social',
    os: 'The OS', tools: 'The Tools', chem: 'ChemVentur', repos: 'The Repos',
    advert: 'Advert'
  };

  // ── the taskbar comes from embed/rvDesk.js; give it the same toggle ──
  var DESK_CSS = [
    '#rvd-taskbar .sf-ptoggle{margin-left:4px;height:28px;--sf-panel-accent:var(--rvd-neon,#00ff41);',
    '--sf-panel-text:var(--rvd-neon,#00ff41);--sf-panel-ink:#000;text-transform:uppercase;letter-spacing:1px}',
    'body.sf-hidden-taskbar #rvd-taskbar{display:none}',
    'body.sf-hidden-taskbar{padding-bottom:0}',
    'body.sf-hidden-taskbar .rvd-corner{bottom:16px}',
    '#rvd-taskbar-tab{display:none;position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:2000001;',
    'padding:3px 14px;border-radius:6px 6px 0 0;--sf-panel-accent:var(--rvd-neon,#00ff41);--sf-panel-ink:#000;',
    'text-transform:uppercase;letter-spacing:1px;box-shadow:0 -2px 12px rgba(0,255,65,.25)}',
    'body.sf-hidden-taskbar #rvd-taskbar-tab{display:flex}',
    'html.rvp-open #rvd-taskbar-tab{display:none}'
  ].join('');

  function deskTaskbar(tries) {
    var bar = document.getElementById('rvd-taskbar');
    if (!bar) {   // rvDesk not on this page (or not built yet)
      if (tries < 20) setTimeout(function () { deskTaskbar(tries + 1); }, 150);
      return;
    }
    if (bar.querySelector('[data-panel-toggle]')) return;
    var st = document.createElement('style');
    st.id = 'rvPanelsDesk';
    st.textContent = DESK_CSS;
    document.head.appendChild(st);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sf-ptoggle';
    btn.dataset.panelToggle = 'taskbar';
    btn.innerHTML = '<span class="sf-pt-icon"></span><span class="sf-pt-label"></span>';
    bar.appendChild(btn);

    var tab = document.createElement('button');
    tab.type = 'button';
    tab.id = 'rvd-taskbar-tab';
    tab.className = 'sf-ptab';
    tab.dataset.panelToggle = 'taskbar';
    tab.innerHTML = '<span class="sf-pt-icon"></span><span class="sf-pt-label" data-closed="🎃 taskbar"></span>';
    document.body.appendChild(tab);

    bodyPanel('taskbar', bar, 'the taskbar', 'bottom');
  }

  function start() {
    if (document.getElementById('siteHeader')) bodyPanel('header', '#siteHeader', 'the RUDVENTUR title', 'top');
    if (document.getElementById('zoneNav')) bodyPanel('zones', '#zoneNav', 'the jump strip', 'top');
    Object.keys(TILES).forEach(function (id) {
      var el = document.querySelector('.panel--' + id);
      if (!el) return;
      // registered so the page's openTile() (full screen, jump strip) can bring a
      // small or icon-only tile back to the big tile
      P.register({
        id: id, el: el, label: TILES[id], side: 'top', remember: false,
        read: function () { return (tileSize[id] || 'extended') === 'extended'; },
        apply: function (open) {
          if (open) setTileSize(id, 'extended'); else setTileSize(id, 'icon');
          // panel-toggle.js repaints the button (▲ hide / ▼ show) right after apply;
          // put our size label back afterwards
          setTimeout(function () { paintTile(id); }, 0);
        }
      });
      setTileSize(id, savedSize(id), true);
    });
    deskTaskbar(0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
