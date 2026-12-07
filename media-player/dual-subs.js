/* dual-subs.js — double-language subtitles, links, YouTube and streams for the RudVentur Player.
   Added on top of the player (media-player/index.html); the player's own engine is untouched except for
   three small hooks (pp-yt, pp-leave-yt, pp-src) and the PopcornPlayer API.

   What it does
   - 💬 button: two subtitle languages at once (file or link, .srt or .vtt), shown together on the picture.
     Each language has its own shift (±0.1 s / ±1 s) so both match the picture exactly.
   - Download the two languages as ONE subtitle file (.vtt or .srt) for any other player or website.
   - 🔗 Link button: a direct video/audio link, a YouTube link, or a stream (.m3u8), plus optional subtitle links.
   - Share link: ?url=…&a=…&b=…&la=EN&lb=PL&sa=0&sb=0  (also read when the page opens, so a link can play at once)
   Polish/Central European subtitle files saved in the old Windows encoding are read correctly.
*/
(function () {
  'use strict';
  var P = window.PopcornPlayer; if (!P) return;
  var $ = function (id) { return document.getElementById(id); };
  var v = P.video;
  var say = P.say;

  /* ───────── state ───────── */
  var L = [
    { name: 'EN', cues: [], shift: 0, show: true, src: '' },
    { name: 'PL', cues: [], shift: 0, show: true, src: '' }
  ];
  var size = +(localStorage.getItem('rvDsSize') || 100);
  var yt = null, ytReady = false, ytItem = null, inYt = false;

  /* ───────── parse ───────── */
  function toSec(t) {
    var m = /(?:(\d+):)?(\d+):(\d+)[.,](\d+)/.exec(t.trim());
    if (!m) return NaN;
    return (+m[1] || 0) * 3600 + (+m[2]) * 60 + (+m[3]) + (+('0.' + m[4]));
  }
  function clean(t) {
    return t.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();
  }
  function parse(text) {
    text = text.replace(/^﻿/, '').replace(/\r/g, '');
    var out = [], blocks = text.split(/\n{2,}/);
    blocks.forEach(function (b) {
      var lines = b.split('\n').filter(function (x) { return x !== ''; });
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].indexOf('-->') > -1) {
          var parts = lines[i].split('-->');
          var s = toSec(parts[0]), e = toSec(parts[1].trim().split(/\s+/)[0]);
          var tx = clean(lines.slice(i + 1).join('\n'));
          if (isFinite(s) && isFinite(e) && tx) out.push({ s: s, e: e, t: tx });
          return;
        }
      }
    });
    out.sort(function (a, b) { return a.s - b.s; });
    return out;
  }
  function decode(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { try { return new TextDecoder('windows-1250').decode(buf); } catch (e2) { return new TextDecoder().decode(buf); } }
  }

  /* ───────── loading a language ───────── */
  function setLang(i, cues, name, src) {
    L[i].cues = cues; if (name) L[i].name = name; L[i].src = src || '';
    refresh();
    say(L[i].name + ': ' + cues.length + ' lines loaded' + (cues.length ? '' : ' (nothing readable in that file)'));
  }
  function loadFile(i, file) {
    var r = new FileReader();
    r.onload = function () {
      var nm = file.name.replace(/\.[^.]+$/, '');
      var guess = (/[._ -]([a-z]{2,3})$/i.exec(nm) || [])[1];
      setLang(i, parse(decode(r.result)), guess ? guess.toUpperCase() : null, '');
    };
    r.readAsArrayBuffer(file);
  }
  function loadUrl(i, url, name) {
    if (!url) return Promise.resolve();
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (buf) { setLang(i, parse(decode(buf)), name, url); })
      .catch(function () { say('Could not read that subtitle link (the site may not allow other pages to read it). Download it and use Open file.'); });
  }

  /* ───────── showing ───────── */
  var over = document.createElement('div');
  over.id = 'dsub';
  over.innerHTML = '<div class="l0"></div><div class="l1"></div>';
  var stage = $('stage');
  stage.appendChild(over);

  function now() {
    if (inYt && yt && ytReady && yt.getCurrentTime) { try { return yt.getCurrentTime(); } catch (e) {} }
    return v.currentTime;
  }
  function active(i, t) {
    var x = t - L[i].shift, hit = [];
    var c = L[i].cues;
    for (var k = 0; k < c.length; k++) { if (c[k].s > x) break; if (c[k].e > x) hit.push(c[k].t); }
    return hit.join('\n');
  }
  var last = ['', ''];
  function tick() {
    var t = now();
    for (var i = 0; i < 2; i++) {
      var txt = L[i].show ? active(i, t) : '';
      if (txt !== last[i]) { over.children[i].textContent = txt; last[i] = txt; }
    }
  }
  setInterval(tick, 80);

  /* ───────── export ───────── */
  function merged() {
    var pts = {}; var any = false;
    L.forEach(function (l, i) { l.cues.forEach(function (c) { pts[(c.s + l.shift).toFixed(3)] = 1; pts[(c.e + l.shift).toFixed(3)] = 1; any = true; }); });
    if (!any) return [];
    var ts = Object.keys(pts).map(Number).sort(function (a, b) { return a - b; }), out = [];
    for (var k = 0; k < ts.length - 1; k++) {
      var a = ts[k], b = ts[k + 1]; if (b - a < 0.04) continue;
      var mid = (a + b) / 2, parts = [];
      for (var i = 0; i < 2; i++) { var tx = active(i, mid); if (tx) parts.push(tx); }
      if (!parts.length) continue;
      var txt = parts.join('\n');
      var prev = out[out.length - 1];
      if (prev && prev.t === txt && Math.abs(prev.e - a) < 0.05) prev.e = b; else out.push({ s: Math.max(0, a), e: b, t: txt });
    }
    return out;
  }
  function stamp(t, comma) {
    var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = Math.floor(t % 60), ms = Math.round((t % 1) * 1000);
    if (ms === 1000) { ms = 0; s++; }
    var p = function (n, w) { return String(n).padStart(w, '0'); };
    return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + (comma ? ',' : '.') + p(ms, 3);
  }
  function exportFile(kind) {
    var m = merged();
    if (!m.length) { say('Load at least one subtitle language first'); return; }
    var txt = kind === 'vtt' ? 'WEBVTT\n\n' : '';
    m.forEach(function (c, i) {
      txt += (kind === 'srt' ? (i + 1) + '\n' : '') + stamp(c.s, kind === 'srt') + ' --> ' + stamp(c.e, kind === 'srt') + '\n' + c.t + '\n\n';
    });
    var title = (P.cur() >= 0 && P.list()[P.cur()] ? P.list()[P.cur()].name : 'subtitles').replace(/[^\w\- ]+/g, '').trim() || 'subtitles';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: kind === 'vtt' ? 'text/vtt' : 'application/x-subrip' }));
    a.download = title + '.' + L[0].name + '+' + L[1].name + '.' + kind;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    say('Saved ' + m.length + ' double-language lines');
  }

  /* ───────── share link ───────── */
  function shareLink() {
    var it = P.cur() >= 0 ? P.list()[P.cur()] : null;
    if (!it || it.local) { say('Share links need a web link, not a file from your device'); return; }
    var q = new URLSearchParams();
    q.set('url', it.url);
    if (L[0].src) q.set('a', L[0].src); if (L[1].src) q.set('b', L[1].src);
    q.set('la', L[0].name); q.set('lb', L[1].name);
    if (L[0].shift) q.set('sa', L[0].shift); if (L[1].shift) q.set('sb', L[1].shift);
    var link = location.origin + location.pathname + '?' + q.toString();
    var done = function () { say('Share link copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { prompt('Copy this link:', link); });
    else prompt('Copy this link:', link);
  }

  /* ───────── panel ───────── */
  var css = document.createElement('style');
  css.textContent =
    '#dsub{position:absolute;left:0;right:0;bottom:6%;z-index:4;text-align:center;pointer-events:none;padding:0 4%;' +
    'font-size:clamp(12px,calc(var(--dsz,100) * .046vmin),64px);line-height:1.25;font-weight:700;text-shadow:0 0 4px #000,0 0 3px #000,1px 1px 2px #000;white-space:pre-line}' +
    '#dsub .l0{color:#fff}#dsub .l1{color:#ffe600;margin-top:.15em}' +
    '#dsub:empty{display:none}' +
    '#dsp{position:absolute;left:0;right:0;bottom:0;z-index:9;background:#0b1017f2;border-top:1px solid var(--line);padding:10px 10px calc(10px + env(safe-area-inset-bottom));display:none;max-height:78%;overflow:auto}' +
    '#dsp.open{display:block}#dsp h3{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;align-items:center}' +
    '.dsrow{border:1px solid var(--line);border-radius:12px;padding:8px;margin-bottom:8px;background:#0e151e}' +
    '.dsrow .top{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.dsrow input[type=text]{background:#000;border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-width:0}' +
    '.dsrow .nm{width:64px;text-align:center;font-weight:700}.dsrow .st{color:var(--mut);font-size:12px;margin-top:5px}' +
    '.dsrow .sh{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin-top:6px}.dsrow .sh output{min-width:62px;text-align:center;font-variant-numeric:tabular-nums}' +
    '#dsp button{min-height:40px}#dsp .row2{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}' +
    '#dsp .c0{border-left:4px solid #fff}#dsp .c1{border-left:4px solid #ffe600}' +
    '#dlk{position:absolute;inset:0;z-index:10;background:#000c;display:none;align-items:center;justify-content:center;padding:12px}' +
    '#dlk.open{display:flex}#dlk .box{background:#0e151e;border:1px solid var(--line);border-radius:14px;padding:12px;width:min(560px,100%);display:flex;flex-direction:column;gap:7px}' +
    '#dlk input[type=text]{background:#000;border:1px solid var(--line);border-radius:8px;padding:10px;width:100%}#dlk label{font-size:12px;color:var(--mut)}' +
    '#ytbox{position:absolute;inset:0;z-index:1;display:none;background:#000}#ytbox iframe{width:100%;height:100%;border:0}' +
    'body.yt #seekRow,body.yt #ctl>button:not(#bSubs):not(#bLink2):not(#bFs){display:none}body.yt #vol{display:none}';
  document.head.appendChild(css);
  over.style.setProperty('--dsz', size);

  var panel = document.createElement('div'); panel.id = 'dsp';
  function rowHtml(i) {
    return '<div class="dsrow c' + i + '"><div class="top"><b>' + (i ? '2' : '1') + '</b>' +
      '<input type="text" class="nm" id="ds-n' + i + '" maxlength="4" value="' + L[i].name + '" title="Language name (short)" aria-label="Language ' + (i + 1) + ' name">' +
      '<button type="button" id="ds-f' + i + '">📂 Open file</button><button type="button" id="ds-u' + i + '">🔗 Link</button>' +
      '<button type="button" id="ds-v' + i + '" title="Show or hide this language">👁</button><button type="button" id="ds-x' + i + '" title="Remove this language">✕</button></div>' +
      '<div class="sh"><button type="button" id="ds-m' + i + '" title="Earlier by 1 second">−1s</button><button type="button" id="ds-s' + i + '" title="Earlier by 0.1 second">−0.1</button>' +
      '<output id="ds-o' + i + '">0.0 s</output><button type="button" id="ds-p' + i + '" title="Later by 0.1 second">+0.1</button><button type="button" id="ds-q' + i + '" title="Later by 1 second">+1s</button><button type="button" id="ds-z' + i + '" title="Back to zero">0</button></div>' +
      '<div class="st" id="ds-t' + i + '"></div></div>';
  }
  panel.innerHTML = '<h3><span>💬 Double-language subtitles</span><button type="button" id="ds-close">✕</button></h3>' + rowHtml(0) + rowHtml(1) +
    '<div class="row2"><button type="button" id="ds-swap">⇅ Swap</button><label style="display:flex;gap:6px;align-items:center">Size <input type="range" id="ds-size" min="60" max="220" value="' + size + '" style="width:120px"></label></div>' +
    '<div class="row2"><button type="button" id="ds-vtt">⬇ Download both (.vtt)</button><button type="button" id="ds-srt">⬇ Download both (.srt)</button><button type="button" id="ds-share">🔗 Copy share link</button></div>' +
    '<div class="st" style="color:var(--mut);font-size:12px;margin-top:6px">Pick a file or paste a link for each language. Shift a language if it is early or late. The download is one file with both languages, ready for other players and websites.</div>';
  stage.appendChild(panel);
  var fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = '.srt,.vtt,.txt,text/vtt'; fileIn.hidden = true; document.body.appendChild(fileIn);
  var pickFor = 0;
  fileIn.onchange = function () { if (fileIn.files[0]) loadFile(pickFor, fileIn.files[0]); fileIn.value = ''; };

  function refresh() {
    for (var i = 0; i < 2; i++) {
      $('ds-n' + i).value = L[i].name;
      $('ds-o' + i).textContent = (L[i].shift >= 0 ? '+' : '') + L[i].shift.toFixed(1) + ' s';
      $('ds-t' + i).textContent = L[i].cues.length ? (L[i].cues.length + ' lines, ' + (L[i].src ? 'from a link' : 'from a file')) : 'nothing loaded yet';
      $('ds-v' + i).style.opacity = L[i].show ? 1 : .4;
    }
    $('bSubs').classList.toggle('on', L[0].cues.length + L[1].cues.length > 0);
    last = ['\u0000', '\u0000']; tick();
  }
  function bindRow(i) {
    $('ds-n' + i).oninput = function () { L[i].name = this.value.toUpperCase().slice(0, 4) || (i ? 'B' : 'A'); };
    $('ds-f' + i).onclick = function () { pickFor = i; fileIn.click(); };
    $('ds-u' + i).onclick = function () { var u = prompt('Web address of the subtitle file (.srt or .vtt):'); if (u) loadUrl(i, u.trim()); };
    $('ds-v' + i).onclick = function () { L[i].show = !L[i].show; refresh(); };
    $('ds-x' + i).onclick = function () { L[i].cues = []; L[i].src = ''; refresh(); };
    [['m', -1], ['s', -.1], ['p', .1], ['q', 1]].forEach(function (b) {
      $('ds-' + b[0] + i).onclick = function () { L[i].shift = Math.round((L[i].shift + b[1]) * 10) / 10; refresh(); };
    });
    $('ds-z' + i).onclick = function () { L[i].shift = 0; refresh(); };
  }
  bindRow(0); bindRow(1);
  $('ds-close').onclick = function () { panel.classList.remove('open'); };
  $('ds-swap').onclick = function () { L.reverse(); refresh(); };
  $('ds-size').oninput = function () { size = +this.value; over.style.setProperty('--dsz', size); try { localStorage.setItem('rvDsSize', size); } catch (e) {} };
  $('ds-vtt').onclick = function () { exportFile('vtt'); };
  $('ds-srt').onclick = function () { exportFile('srt'); };
  $('ds-share').onclick = shareLink;

  // buttons in the control row
  var subsBtn = document.createElement('button'); subsBtn.id = 'bSubs'; subsBtn.type = 'button'; subsBtn.title = 'Double-language subtitles'; subsBtn.textContent = '💬';
  subsBtn.onclick = function () { panel.classList.toggle('open'); };
  var linkBtn = document.createElement('button'); linkBtn.id = 'bLink2'; linkBtn.type = 'button'; linkBtn.title = 'Play from a web link'; linkBtn.textContent = '🔗';
  linkBtn.onclick = function () { openLink(); };
  var ctl = $('ctl'); ctl.insertBefore(linkBtn, $('bViz')); ctl.insertBefore(subsBtn, $('bViz'));
  $('bSub').onclick = function () { panel.classList.add('open'); };       // the playlist's old 💬 button opens the same panel
  $('bUrl').onclick = function () { openLink(); };                         // …and its 🔗 button the link window

  /* ───────── link window ───────── */
  var dlk = document.createElement('div'); dlk.id = 'dlk';
  dlk.innerHTML = '<div class="box"><b>🔗 Play from a link</b>' +
    '<label for="dl-m">Video, music, YouTube or stream link</label><input type="text" id="dl-m" placeholder="https://…" inputmode="url" autocapitalize="off" autocomplete="off">' +
    '<label for="dl-a">Subtitles, language 1 (optional link to .srt or .vtt)</label><input type="text" id="dl-a" placeholder="https://…" inputmode="url" autocapitalize="off">' +
    '<label for="dl-b">Subtitles, language 2 (optional)</label><input type="text" id="dl-b" placeholder="https://…" inputmode="url" autocapitalize="off">' +
    '<div style="display:flex;gap:6px;justify-content:flex-end"><button type="button" id="dl-x">Cancel</button><button type="button" id="dl-go" class="play" style="background:var(--acc);color:#1b1300;font-weight:700;min-width:90px">▶ Play</button></div>' +
    '<div class="st" style="color:var(--mut);font-size:12px">Direct links (.mp4, .webm, .mp3, .m3u8) must allow other sites to play them. YouTube links work with your own subtitle files over the top.</div></div>';
  stage.appendChild(dlk);
  function openLink() { dlk.classList.add('open'); setTimeout(function () { $('dl-m').focus(); }, 50); }
  $('dl-x').onclick = function () { dlk.classList.remove('open'); };
  $('dl-go').onclick = function () {
    var m = $('dl-m').value.trim(), a = $('dl-a').value.trim(), b = $('dl-b').value.trim();
    if (!m) { say('Paste a link first'); return; }
    dlk.classList.remove('open');
    addLink(m);
    if (a) loadUrl(0, a); if (b) loadUrl(1, b);
  };

  var AUDIO = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)(\?|#|$)/i;
  function ytId(u) {
    var m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtube-nocookie\.com\/embed\/)([\w-]{11})/.exec(u);
    return m ? m[1] : '';
  }
  function addLink(u) {
    var id = ytId(u), list = P.list();
    if (id) {
      list.push({ name: 'YouTube ' + id, url: u, kind: 'youtube', ytid: id, local: false });
    } else {
      P.add(u);
      var it = list[list.length - 1];
      if (it && !AUDIO.test(u)) it.kind = 'video';               // unknown address: treat as video (audio still plays)
    }
    P.save(); P.render();
    P.play(list.length - 1);
  }

  /* ───────── YouTube ───────── */
  function loadYtApi(cb) {
    if (window.YT && YT.Player) return cb();
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); cb(); };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { say('YouTube could not be loaded here'); };
      document.head.appendChild(s);
    }
  }
  var ytBox = document.createElement('div'); ytBox.id = 'ytbox'; ytBox.innerHTML = '<div id="ytp"></div>';
  stage.insertBefore(ytBox, over);
  document.addEventListener('pp-yt', function (e) {
    ytItem = e.detail; inYt = true; document.body.classList.add('yt');
    $('cover').style.display = 'none'; v.style.display = 'none'; ytBox.style.display = 'block';
    loadYtApi(function () {
      if (yt && ytReady) { yt.loadVideoById(ytItem.ytid); return; }
      yt = new YT.Player('ytp', {
        videoId: ytItem.ytid, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, iv_load_policy: 3, origin: location.origin },
        events: { onReady: function () { ytReady = true; yt.playVideo(); }, onError: function () { say('YouTube refuses to play this video here'); } }
      });
    });
  });
  document.addEventListener('pp-leave-yt', function () {
    if (!inYt) return;
    inYt = false; document.body.classList.remove('yt'); ytBox.style.display = 'none';
    try { if (yt && yt.pauseVideo) yt.pauseVideo(); } catch (e) {}
  });

  /* ───────── streams (.m3u8) in browsers that cannot play them natively ───────── */
  var hls = null;
  document.addEventListener('pp-src', function (e) {
    var it = e.detail;
    if (hls) { try { hls.destroy(); } catch (x) {} hls = null; }
    if (!/\.m3u8(\?|#|$)/i.test(it.url) || v.canPlayType('application/vnd.apple.mpegurl')) return;
    var go = function () {
      if (!window.Hls || !Hls.isSupported()) { say('This browser cannot play streams'); return; }
      hls = new Hls(); hls.loadSource(it.url); hls.attachMedia(v);
      hls.on(Hls.Events.MANIFEST_PARSED, function () { v.play().catch(function () {}); });
    };
    if (window.Hls) return go();
    var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js'; s.onload = go;
    s.onerror = function () { say('Could not load the stream helper'); };
    document.head.appendChild(s);
  });

  /* ───────── open from a link: ?url=…&a=…&b=…&la=EN&lb=PL&sa=0&sb=0 ───────── */
  (function fromQuery() {
    var q = new URLSearchParams(location.search), u = q.get('url');
    if (q.get('la')) L[0].name = q.get('la').toUpperCase().slice(0, 4);
    if (q.get('lb')) L[1].name = q.get('lb').toUpperCase().slice(0, 4);
    if (q.get('sa')) L[0].shift = +q.get('sa') || 0;
    if (q.get('sb')) L[1].shift = +q.get('sb') || 0;
    refresh();
    if (!u) return;
    addLink(u);
    if (q.get('a')) loadUrl(0, q.get('a'), L[0].name);
    if (q.get('b')) loadUrl(1, q.get('b'), L[1].name);
  })();

  // keyboard: C opens the subtitle window
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) panel.classList.toggle('open');
  });

  P.dual = { lang: L, merged: merged, parse: parse, exportFile: exportFile };
  refresh();
})();
