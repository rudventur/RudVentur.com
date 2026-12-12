/* rvPanels.js — registers every panel on the RUDVENTUR hub (index.html) with
   embed/panel-toggle.js, so they all hide and show the same way and remember
   it on this device (localStorage 'rv_panels').

   EVERY panel has the same three sizes, cycled by its toggle button:
        icon + title + full extension  →  icon + title  →  icon only  →  full again
     (2026-12-12; the order is the CYCLE list below, flip it there if you prefer the other way round)

     header    the RUDVENTUR title            full | title only | icon tab under the top edge
     zones     the "→ The Map …" jump strip   full | icon + name | icons only
     map, bank, user, social, os, tools, chem, repos, advert
               the tiles                       full | header (icon + title) | icon square
                                               (an icon-only tile cycles when the icon itself is clicked)
     taskbar   rvDesk's bottom taskbar         full (clock, camera) | windows icon + title | icons only

   Load after panel-toggle.js (no defer needed: it waits for the page and for
   rvDesk to build the taskbar). Nothing in rvDesk.js itself changes.
*/
(function () {
  'use strict';
  var P = window.sfPanels;
  if (!P) return;

  // ── one size system for everything: 'extended' (full) | 'title' (icon + title) | 'icon' ──
  // Saved in localStorage 'rv_panels': true = full, 'title', 'icon'. Older saves:
  // false (hidden) becomes 'icon', 'small' becomes 'title'.
  var CYCLE = { extended: 'title', title: 'icon', icon: 'extended' };   // flip here to change the click order
  var SIZE_INFO = {
    extended: { icon: '▣', label: 'full',  words: 'Full size',      next: CYCLE.extended, nextWords: 'icon and title' },
    title:    { icon: '▭', label: 'title', words: 'Icon and title', next: CYCLE.title,    nextWords: 'the icon only' },
    icon:     { icon: '◻', label: 'icon',  words: 'Icon only',      next: CYCLE.icon,     nextWords: 'full size' }
  };
  var SIZES = ['extended', 'title', 'icon'];
  var tileSize = {};   // id → current size (tiles and body panels alike)

  function loadAll() {
    try { var v = JSON.parse(localStorage.getItem(P.STORE_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; }
    catch (e) { return {}; }
  }
  function savedSize(id) {
    var v = loadAll()[id];
    if (v === false || v === 'icon' || v === 'hidden') return 'icon';
    if (v === 'title' || v === 'small') return 'title';
    return 'extended';
  }
  function saveSize(id, size) {
    var all = loadAll();
    all[id] = size === 'extended' ? true : size;
    try { localStorage.setItem(P.STORE_KEY, JSON.stringify(all)); } catch (e) {}
  }

  // ── header, jump strip, taskbar: the same three sizes through body classes ──
  //   body.sf-size-<id>-title     icon + title
  //   body.sf-hidden-<id>         icon only (the tab at the edge carries the icon)
  var BODY = {
    header:  { label: 'the RUDVENTUR title', tabIcon: '🏠' },
    zones:   { label: 'the jump strip',      tabIcon: '🧭', stays: true },   // icon size = a row of icons, not hidden
    taskbar: { label: 'the taskbar',         tabIcon: '🎃' }
  };
  function isBody(id) { return Object.prototype.hasOwnProperty.call(BODY, id); }
  function paintBody(id) {
    var size = tileSize[id] || 'extended', info = SIZE_INFO[size], name = BODY[id].label;
    document.body.classList.toggle('sf-size-' + id + '-title', size === 'title');
    document.body.classList.toggle('sf-hidden-' + id, size === 'icon' && !BODY[id].stays);
    document.body.classList.toggle('sf-size-' + id + '-icon', size === 'icon' && !!BODY[id].stays);
    document.querySelectorAll('[data-panel-toggle="' + id + '"]').forEach(function (b) {
      var icon = b.querySelector('.sf-pt-icon'), label = b.querySelector('.sf-pt-label');
      if (b.classList.contains('sf-ptab')) {   // the tab is only on screen at icon size: icon, nothing else
        if (icon) icon.textContent = BODY[id].tabIcon;
        if (label) label.textContent = '';
      } else {
        if (icon) icon.textContent = info.icon;
        if (label) label.textContent = info.label;
      }
      b.title = info.words + ' (' + name + '). Click for ' + info.nextWords + '. Remembered on this device.';
      b.setAttribute('data-explain', name.charAt(0).toUpperCase() + name.slice(1) + ' is showing as: ' + info.words.toLowerCase() + '. Click to change it to ' + info.nextWords + '. Each click goes full → icon and title → icon only → full. Your choice is remembered on this device.');
      b.setAttribute('aria-label', name + ': ' + info.words.toLowerCase() + '. Change to ' + info.nextWords + '.');
      b.removeAttribute('aria-expanded');
    });
  }
  function setBodySize(id, size, noSave) {
    if (SIZES.indexOf(size) < 0) return;
    tileSize[id] = size;
    if (!noSave) saveSize(id, size);
    paintBody(id);
  }

  // the jump strip's links get an icon + a name so they can show as icon only / icon and title
  function dressZones() {
    document.querySelectorAll('#zoneNav a[data-zone]').forEach(function (a) {
      if (a.querySelector('.zn-t')) return;
      var tile = document.querySelector('.panel--' + a.dataset.zone);
      var ic = tile && tile.querySelector('.panel__icon');
      var name = a.textContent.replace(/^\s*→\s*/, '').trim();
      a.textContent = '';
      var i = document.createElement('span'); i.className = 'zn-i'; i.textContent = ic ? ic.textContent.trim() : '•';
      var ar = document.createElement('span'); ar.className = 'zn-a'; ar.textContent = ' →';
      var t = document.createElement('span'); t.className = 'zn-t'; t.textContent = ' ' + name;
      a.appendChild(i); a.appendChild(ar); a.appendChild(t);
      a.title = name;
    });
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
    var ti = el.querySelector('.panel__head .panel__icon'); if (ti && !ti.getAttribute('aria-hidden')) ti.setAttribute('aria-hidden', 'true');
    el.querySelectorAll('.panel__head [data-panel-toggle="' + id + '"]').forEach(function (b) {
      var icon = b.querySelector('.sf-pt-icon');
      var label = b.querySelector('.sf-pt-label');
      if (icon) icon.textContent = info.icon;
      if (label) label.textContent = info.label;
      b.title = tip;
      b.setAttribute('data-explain', TILES[id] + ' is showing as: ' + info.words.toLowerCase() + '. Click to change it to ' + info.nextWords + '. Each click goes full → icon and title → icon only → full. Your choice is remembered on this device.');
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
    if (isBody(id)) setBodySize(id, SIZE_INFO[size].next); else setTileSize(id, SIZE_INFO[size].next);
  }

  function isTile(id) { return (Object.prototype.hasOwnProperty.call(TILES, id) && !!tileEl(id)) || isBody(id); }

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
    /* icon + title size: window buttons only; the clock and camera go */
    'body.sf-size-taskbar-title #rvd-clock,body.sf-size-taskbar-title #rvd-shot{display:none}',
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

    setBodySize('taskbar', savedSize('taskbar'), true);
  }

  function start() {
    if (document.getElementById('siteHeader')) setBodySize('header', savedSize('header'), true);
    if (document.getElementById('zoneNav')) { dressZones(); setBodySize('zones', savedSize('zones'), true); }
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
