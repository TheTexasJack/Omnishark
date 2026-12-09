/* OMNISHARK TV window.  Listens for state from the control window and draws it.  Never changes state. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage');
  var BUILT = { idle: true, brief: true, combat: true, scan: true, map: true, takeover: true };   // screens that exist so far
  // ?preview=1 is the small copy on the control page: silent, no hello, no full screen.
  var PREVIEW = /[?&]preview=1/.test(location.search);
  if (PREVIEW) document.documentElement.classList.add('preview');
  var state = null;

  // ---------- Stage scaling ----------
  function fit() {
    var w = CFG.stage.width, h = CFG.stage.height;
    var s = Math.min(window.innerWidth / w, window.innerHeight / h);
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    stage.style.transform = 'translate(' + (window.innerWidth - w * s) / 2 + 'px,' + (window.innerHeight - h * s) / 2 + 'px) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  fit();

  // Tunables from config into CSS
  var rs = document.documentElement.style;
  rs.setProperty('--rock-size', CFG.idle.rockSize + 'px');
  rs.setProperty('--bob-px', CFG.idle.rockBobPx + 'px');
  rs.setProperty('--bob-s', CFG.idle.rockBobSeconds + 's');

  // ---------- Helpers ----------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  // ---------- Idle: static text ----------
  $('idleTitle').textContent = C.title;
  // Shared top bar on the other screens
  function fillAll(sel, text) { var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) l[i].textContent = text; }
  fillAll('.js-title', C.title);
  $('scanTag').textContent = C.scan.tag;

  function tickClock() {
    var d = new Date();
    var t = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    $('idleClock').textContent = t;
    fillAll('.js-clock', t);
  }
  tickClock();
  setInterval(tickClock, CFG.idle.clockTickMs);

  // Idle words: typed in EDIT IDLE TEXT on the control page, or the js/content.js words.
  function drawIdleText(s) {
    var T = function (k) { return OMS.sync.idleText(s, k); };
    $('idleCampaign').textContent = T('campaign');
    fillAll('.js-campaign', T('campaign'));
    $('idleShip').textContent = T('ship');
    $('rockName').textContent = T('logoName');
    $('rockStatus').textContent = T('logoSub');
    $('rockLine').textContent = T('logoLine');
    $('locksTitle').textContent = T('locksTitle');
  }

  // ---------- Idle: state-driven parts ----------
  function drawLocks(s) {
    var ol = $('locks');
    ol.textContent = '';
    var T = function (k) { return OMS.sync.idleText(s, k); };
    C.locks.forEach(function (L, i) {
      var done = i < s.locksDone, n = 'lock' + (i + 1);
      var li = el('li', 'lock' + (done ? ' done' : ''));
      li.appendChild(el('div', 'lamp'));
      var txt = el('div', 'lock-txt');
      txt.appendChild(el('div', 'lock-stage', T(n + 'stage')));
      txt.appendChild(el('div', 'lock-name', T(n + 'name')));
      txt.appendChild(el('div', 'lock-where', T(n + 'where')));
      txt.appendChild(el('div', 'lock-state', done ? T('lockDone') : T('lockPending')));
      li.appendChild(txt);
      ol.appendChild(li);
    });
  }

  function cell(k, v, vcls) {
    var c = el('div', 'cell');
    c.appendChild(el('div', 'cell-k', k));
    c.appendChild(el('div', 'cell-v' + (vcls ? ' ' + vcls : ''), v));
    return c;
  }

  function drawStrip(s) {
    var strip = $('strip'), T = function (k) { return OMS.sync.idleText(s, k); };
    strip.textContent = '';
    strip.appendChild(cell(T('cell1k'), T('cell1v')));
    strip.appendChild(cell(T('cell2k'), T('cell2v'), s.locksDone ? 'ok' : 'warn'));
    strip.appendChild(cell(T('cell3k'), T('cell3v'), 'flicker'));
    strip.appendChild(cell(T('cell4k'), T('cell4v'), 'flicker'));
    strip.appendChild(cell(T('cell5k'), String(s.counters.workOrders), 'big'));
  }


  // ---------- NPC chatter column ----------
  var CH = CFG.chatter;
  rs.setProperty('--rail-w', CH.width + 'px');
  $('railTitle').textContent = C.chatterTitle;
  var shownIds = {};          // line ids already drawn, so only a brand-new line types out
  var typing = null;          // the timer for the line typing now
  var GLYPHS = '░▒▓█ ';

  function staticText(n) {
    var out = '';
    for (var i = 0; i < n; i++) out += GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
    return out;
  }
  // <GLITCH> static scrambles on its own timer.
  setInterval(function () {
    var list = document.querySelectorAll('.cl.static .cl-text');
    for (var i = 0; i < list.length; i++) list[i].textContent = staticText(list[i].getAttribute('data-n') | 0);
  }, CH.staticGlyphMs);

  function hhmm(t) { var d = new Date(t); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  function lineEl(L) {
    var sp = C.speakers[L.who] || C.speakers.SYS;
    var li = el('li', 'cl ' + sp.cls + (sp.static ? ' static' : ''));
    if (sp.icon) { var img = el('img', 'cl-ico'); img.src = sp.icon; img.alt = ''; li.appendChild(img); }
    else li.appendChild(el('div', 'cl-ico none', sp.mark || (sp.static ? '▒' : '>')));
    var body = el('div', 'cl-body');
    var head = el('div', 'cl-head');
    head.appendChild(el('b', null, L.as || sp.tag));
    head.appendChild(document.createTextNode(hhmm(L.t)));
    body.appendChild(head);
    var txt = el('div', 'cl-text');
    if (sp.static) txt.setAttribute('data-n', String(Math.max(12, Math.min(40, L.text.length))));
    body.appendChild(txt);
    li.appendChild(body);
    return { li: li, txt: txt, isStatic: !!sp.static };
  }

  // Hide the oldest lines that no longer fit, so nothing is cut in half at the top.
  function fitRail() {
    var log = $('railLog'), kids = log.children, i;
    for (i = 0; i < kids.length; i++) kids[i].style.display = '';
    var top = log.getBoundingClientRect().top;
    for (i = 0; i < kids.length - 1 && kids[i].getBoundingClientRect().top < top; i++) kids[i].style.display = 'none';
  }

  function typeInto(txt, text) {
    if (typing) { clearInterval(typing.timer); typing.txt.textContent = typing.text; }
    var i = 0, caret = el('span', 'caret');
    txt.textContent = '';
    typing = { txt: txt, text: text, timer: setInterval(function () {
      i++;
      txt.textContent = text.slice(0, i);
      if (i < text.length) txt.appendChild(caret);
      else { clearInterval(typing.timer); typing = null; }
      fitRail();
    }, 1000 / CH.typeCharsPerSecond) };
  }

  function drawRail(s) {
    var lines = (s.chatter && s.chatter.lines) || [];
    var iso = s.chatter && s.chatter.isolate;
    if (iso) lines = lines.filter(function (L) { return L.who === iso; });
    else lines = lines.filter(function (L) { return !OMS.hudHides(s, L); });
    var isoSp = iso && C.speakers[iso];
    $('railTitle').textContent = isoSp ? C.chatterIsolated + isoSp.tag : C.chatterTitle;
    $('rail').classList.toggle('isolated', !!isoSp);
    var log = $('railLog'), keep = {};
    lines.forEach(function (L) { keep[L.id] = true; });
    // Drop lines that left the state (trimmed or cleared).
    Array.prototype.slice.call(log.children).forEach(function (li) { if (!keep[li.getAttribute('data-id')]) log.removeChild(li); });
    var freshShown = {};
    lines.forEach(function (L, idx) {
      var li = log.querySelector('[data-id="' + L.id + '"]');
      if (!li) {
        var made = lineEl(L);
        li = made.li;
        li.setAttribute('data-id', L.id);
        log.appendChild(li);
        var isNewest = idx === lines.length - 1 && !shownIds[L.id] && Date.now() - L.t < 10000;
        if (made.isStatic) made.txt.textContent = staticText(made.txt.getAttribute('data-n') | 0);
        else if (isNewest) typeInto(made.txt, L.text);
        else made.txt.textContent = L.text;
      }
      freshShown[L.id] = true;
      // Older lines fade toward the top.
      var age = lines.length - 1 - idx, span = Math.max(1, CH.maxLines - 1);
      li.style.opacity = String(Math.max(CH.fadeFloor, 1 - age * (1 - CH.fadeFloor) / span));
    });
    shownIds = freshShown;
    fitRail();
  }

  // ---------- Mission brief ----------
  $('briefKicker').textContent = C.briefKicker;
  $('lblObjective').textContent = C.briefLabels.objective;
  $('lblDetails').textContent = C.briefLabels.details;
  $('lblSuccess').textContent = C.briefLabels.success;
  $('lblFailure').textContent = C.briefLabels.failure;
  rs.setProperty('--step', CFG.brief.revealStepMs + 'ms');
  var reveals = document.querySelectorAll('#brief .r');
  for (var ri = 0; ri < reveals.length; ri++) reveals[ri].style.setProperty('--i', String(ri));
  var shownBrief = null;   // "screen:briefId" last revealed, so the reveal only replays on a real change

  function drawBrief(s) {
    var list = (s.briefs && s.briefs.length) ? s.briefs : C.briefs;
    var B = byId(list, s.briefId) || list[0];
    $('briefTag').textContent = B.tag;
    $('briefTitle').textContent = B.title;
    $('briefLoc').textContent = B.location;
    $('briefObjective').textContent = B.objective;
    $('briefDetails').textContent = B.details;
    $('briefSuccess').textContent = B.success;
    $('briefFailure').textContent = B.failure;
    var key = s.screen + ':' + B.id;
    if (s.screen === 'brief' && key !== shownBrief) {
      var box = $('brief');
      box.classList.remove('go');
      void box.offsetWidth;   // restart the animation
      box.classList.add('go');
    }
    shownBrief = s.screen === 'brief' ? key : null;
  }

  // ---------- Screen switching ----------
  function show(name) {
    var target = BUILT[name] ? name : 'pending';
    if (target === 'pending') $('pendingTitle').textContent = String(name).toUpperCase();
    var all = stage.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].getAttribute('data-screen') === target);
    stage.classList.toggle('has-rail', C.chatterScreens.indexOf(name) !== -1);
  }

  // The screen the TV shows.  An overlay takeover (intrusion, stamp) sits on top of the screen it interrupted.
  function baseScreen(s) {
    if (s.screen === 'takeover' && OMS.takeoverIsOverlay(s.takeover)) return s.takeover.returnTo || 'idle';
    return s.screen;
  }

  function render(s) {
    state = s;
    drawIdleText(s);
    drawLocks(s);
    drawStrip(s);
    drawRail(s);
    drawBrief(s);
    OMS.drawCombat(s);
    show(baseScreen(s));
    OMS.drawScan(s);
    OMS.drawMissionMap(s, baseScreen(s) === 'map');
    OMS.drawTakeover(s);
  }

  // ---------- Transitions and HOLD ----------
  // States queue up while a transition runs, and only the newest one is drawn when it ends.
  var shown = null, pending = null, busy = false;
  function viewKey(s) { return s.screen + (s.screen === 'takeover' && s.takeover ? ':' + s.takeover.id : ''); }
  function transitionFor(prev, s, released) {
    var tk = s.takeover;
    if (s.screen === 'takeover' && tk && tk.cut) return 'none';     // urgent: hard cut
    if (released) return 'wipe';
    if (!prev || viewKey(prev) === viewKey(s)) return 'none';
    if (s.screen === 'takeover') return 'wipe';
    if (prev.screen === 'takeover' && OMS.takeoverIsOverlay(prev.takeover)) return 'none';   // snap back clean
    return 'fade';
  }
  function step() {
    if (busy || !pending) return;
    var s = pending;
    pending = null;
    if (s.hold) {            // the GM is setting up: keep the logo on screen and draw nothing new
      OMS.fx.hold(true);
      state = s;
        return;
    }
    var released = OMS.fx.held();
    var kind = transitionFor(shown, s, released);
    shown = s;
    var finish = function () { busy = false; step(); };
    if (kind === 'none') { render(s); OMS.fx.hold(false); return; }
    busy = true;
    if (kind === 'wipe') {
      OMS.fx.wipe(function () { render(s); OMS.fx.hold(false); }, finish);
      return;
    }
    OMS.fx.veil(true);
    setTimeout(function () {
      render(s);
      OMS.fx.veil(false);
      setTimeout(finish, CFG.fade.screenMs);
    }, CFG.fade.screenMs);
  }
  function onState(s) {
    if (PREVIEW) {           // the preview shows the staged state at once, marked STAGED while the TV is held
      render(s);
      var st = $('staged');
      st.textContent = C.holdStaged;
      st.classList.toggle('on', !!s.hold);
      return;
    }
    pending = s;
    step();
  }

  OMS.sync.listen(onState, PREVIEW);

  // ---------- Version handshake ----------
  // The control page asks which version the TV runs.  If it's out of date, the TV reloads itself
  // at a fresh address so the browser can't hand it the old cached page.  It tries once per version.
  if (!PREVIEW) {
    OMS.sync.on('ping', function () { OMS.sync.send('hello', { version: OMS.VERSION }); });
    OMS.sync.on('reload', function (want) {
      if (!want || want === OMS.VERSION) return;
      var key = 'omnishark.reloadTried';
      try { if (sessionStorage.getItem(key) === want) return; sessionStorage.setItem(key, want); } catch (e) { /* fine */ }
      location.replace('display.html?v=' + encodeURIComponent(want));
    });
  }

  // Double-click or F toggles full screen on the TV window.
  function fullscreen() {
    if (PREVIEW) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }
  document.addEventListener('dblclick', fullscreen);
  document.addEventListener('keydown', function (e) { if (e.key === 'f' || e.key === 'F') fullscreen(); });
})();
