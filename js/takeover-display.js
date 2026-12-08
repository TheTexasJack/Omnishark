/* OMNISHARK takeovers, TV side.  Draws state.takeover.  Never changes state.
   Each takeover type registers a builder in OMS.takeovers.  To add a type later (a motion-comic
   Scene, say), add it to content.takeoverTypes and register a builder here.  The rest of the
   pipeline (FIRE, wipe, hard cut, auto-return, RETURN) already works for it. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT, T = CFG.takeover;
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  var GLYPHS = '░▒▓█<>/\\#%&';
  function glyphs(n) { var o = ''; for (var i = 0; i < n; i++) o += GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)); return o; }

  // Timers belong to the takeover on screen.  A new takeover, or leaving, clears them.
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function every(fn, ms) { timers.push(setInterval(fn, ms)); }
  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }

  // ---------- Builders.  Each returns the node to show.  ----------
  var B = OMS.takeovers = {};

  B.alert = function (tk) {
    var w = el('div', 'tk tk-alert tone-' + (tk.tone || 'amber'));
    var bd = byId(C.takeoverBackdrops, tk.backdrop);
    if (bd && bd.src) { var img = el('img', 'tk-backdrop'); img.src = bd.src; img.alt = ''; w.appendChild(img); }
    w.appendChild(el('div', 'tk-hazard top'));
    w.appendChild(el('div', 'tk-hazard bottom'));
    var box = el('div', 'tk-frame');
    box.appendChild(el('div', 'tk-lamp'));
    box.appendChild(el('div', 'tk-head', tk.head || ''));
    if (tk.sub) box.appendChild(el('div', 'tk-sub', tk.sub));
    w.appendChild(box);
    return w;
  };

  B.transmission = function (tk) {
    var sp = C.speakers[tk.who] || C.speakers.SYS;
    var w = el('div', 'tk tk-trans sp-' + sp.cls);
    var k = el('div', 'tk-kicker');
    k.appendChild(el('i', 'tk-dot'));
    k.appendChild(document.createTextNode(C.transmissionKicker));
    w.appendChild(k);
    var card = el('div', 'tk-card');
    if (sp.icon) { var img = el('img', 'tk-ico'); img.src = sp.icon; img.alt = ''; card.appendChild(img); }
    else card.appendChild(el('div', 'tk-ico none', sp.mark || (sp.static ? '▒' : '>')));
    var who = el('div', 'tk-who');
    who.appendChild(el('b', null, sp.tag));
    if (tk.head) who.appendChild(el('span', null, tk.head));
    var bars = el('div', 'tk-bars');
    for (var i = 0; i < 5; i++) bars.appendChild(el('i'));
    who.appendChild(bars);
    card.appendChild(who);
    w.appendChild(card);
    var line = el('div', 'tk-line');
    w.appendChild(line);
    var text = tk.line || '', n = 0, caret = el('span', 'caret');
    line.appendChild(caret);
    later(function () {
      every(function () {
        if (n >= text.length) return;
        n++;
        line.textContent = text.slice(0, n);
        line.appendChild(caret);
      }, 1000 / T.typeCharsPerSecond);
    }, CFG.wipe.fadeOutMs + 200);
    return w;
  };

  // Overlay: the screen underneath corrupts, then the work order slams in.  RETURN snaps it clean.
  B.intrusion = function (tk) {
    var w = el('div', 'tk-ov tk-intrude');
    var field = el('div', 'tk-glyphs');
    w.appendChild(field);
    var rows = 22, cols = 64;
    function scramble() {
      var out = [];
      for (var r = 0; r < rows; r++) out.push(glyphs(cols));
      field.textContent = out.join('\n');
    }
    scramble();
    every(scramble, CFG.chatter.staticGlyphMs);
    var card = el('div', 'tk-wo');
    card.appendChild(el('div', 'tk-kicker', C.intrusionKicker));
    card.appendChild(el('div', 'tk-wo-line', tk.line || ''));
    later(function () { w.appendChild(card); w.classList.add('slammed'); }, T.glitchMs);
    return w;
  };

  // Overlay: a stamp slams onto the screen underneath.
  B.stamp = function (tk) {
    var w = el('div', 'tk-ov tk-stamp tone-' + (tk.tone || 'white'));
    var s = el('div', 'tk-stamp-box');
    s.appendChild(el('div', 'tk-head', tk.head || ''));
    if (tk.sub) s.appendChild(el('div', 'tk-sub', tk.sub));
    w.appendChild(s);
    return w;
  };

  B.blackout = function (tk) {
    var w = el('div', 'tk tk-black');
    if (tk.drift) {
      var r = el('img', 'tk-drift');
      r.src = 'assets/shark-logo.png';
      r.alt = '';
      r.style.animationDuration = T.driftSeconds + 's';
      w.appendChild(r);
    }
    if (tk.head) w.appendChild(el('div', 'tk-lost', tk.head));
    return w;
  };

  // ---------- Drawing ----------
  OMS.takeoverIsOverlay = function (tk) {
    var t = tk && byId(C.takeoverTypes, tk.type);
    return !!(t && t.overlay);
  };

  var shown = null;   // takeover id on screen
  // Called on every render.  Builds the takeover only when a new one goes up.
  OMS.drawTakeover = function (s) {
    var tk = s.takeover, on = s.screen === 'takeover' && tk && B[tk.type];
    var key = on ? String(tk.id) : null;
    if (key === shown) return;
    shown = key;
    clearTimers();
    var full = $('tk'), over = $('tkOver');
    full.textContent = '';
    over.textContent = '';
    over.classList.remove('on');
    if (!on) return;
    var node = B[tk.type](tk);
    if (OMS.takeoverIsOverlay(tk)) { over.appendChild(node); over.classList.add('on'); }
    else full.appendChild(node);
  };
})();
