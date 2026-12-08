/* OMNISHARK takeovers and HOLD, control side.  Builds the Takeover card and the HOLD button. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT, T = CFG.takeover, X = CFG.wipe;
  var $ = function (id) { return document.getElementById(id); };
  var api = null;
  function S() { return api.state(); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function opt(sel, value, text) { var o = el('option', null, text); o.value = value; sel.appendChild(o); }
  function screenLabel(id) { var sc = byId(C.screens, id); return sc ? sc.label : String(id).toUpperCase(); }
  // How long the wipe takes, so auto-return counts from when the takeover is actually up.
  var WIPE_MS = X.fadeInMs + X.enterMs + X.pauseMs + X.dashMs + X.blankMs + X.fadeOutMs;

  var type = C.takeoverTypes[0].id;
  function autoDefault(t) { return t === 'stamp' ? T.stampAutoSeconds : t === 'intrusion' ? T.intrusionAutoSeconds : 0; }

  function pickType(t) {
    type = t;
    var def = byId(C.takeoverTypes, t);
    $('tkCut').checked = !!def.cut;
    $('tkAuto').value = String(autoDefault(t));
    var sel = $('tkPreset');
    sel.textContent = '';
    opt(sel, '', 'PRESET...');
    C.takeoverPresets.forEach(function (p, i) { if (p.type === t) opt(sel, String(i), p.label); });
    document.querySelectorAll('[data-tkfield]').forEach(function (f) {
      f.hidden = def.fields.indexOf(f.getAttribute('data-tkfield')) === -1;
    });
    document.querySelectorAll('.tk-type').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-type') === t); });
  }

  function applyPreset(p) {
    if (p.head != null) $('tkHead').value = p.head;
    if (p.sub != null) $('tkSub').value = p.sub;
    if (p.tone) $('tkTone').value = p.tone;
    if (p.backdrop) $('tkBackdrop').value = p.backdrop;
    if (p.who) $('tkWho').value = p.who;
    if (p.line != null) $('tkLine').value = p.line;
    if (p.drift != null) $('tkDrift').checked = p.drift;
  }

  // Start the auto-return clock.  While the TV is held, it waits for RELEASE.
  function armAuto(tk, s) {
    tk.until = 0;
    if (!tk.auto || s.hold) return;
    tk.until = Date.now() + tk.auto * 1000 + (tk.cut ? 0 : WIPE_MS);
  }

  function fire() {
    var s = S(), old = s.takeover || {};
    var auto = Math.max(0, Math.min(T.autoMaxSeconds, Number($('tkAuto').value) || 0));
    var tk = {
      id: (old.id || 0) + 1,
      type: type,
      head: $('tkHead').value.trim(),
      sub: $('tkSub').value.trim(),
      tone: $('tkTone').value,
      backdrop: $('tkBackdrop').value,
      who: $('tkWho').value,
      line: $('tkLine').value.trim(),
      drift: $('tkDrift').checked,
      cut: $('tkCut').checked,
      auto: auto,
      returnTo: s.screen === 'takeover' ? (old.returnTo || 'idle') : s.screen
    };
    armAuto(tk, s);
    s.takeover = tk;
    s.screen = 'takeover';
    // A transmission also goes in the chatter log, so it's on record after the takeover ends.
    if (type === 'transmission' && tk.line) api.pushLine(tk.who, tk.line);
    else api.commit();
  }

  function goBack() {
    var s = S();
    if (s.screen !== 'takeover') return;
    s.screen = (s.takeover && s.takeover.returnTo) || 'idle';
    s.takeover.until = 0;
    api.commit();
  }

  function toggleHold() {
    var s = S();
    s.hold = !s.hold;
    if (!s.hold && s.screen === 'takeover' && s.takeover && s.takeover.auto && !s.takeover.until) {
      s.takeover.until = Date.now() + s.takeover.auto * 1000 + (s.takeover.cut ? 0 : WIPE_MS);
    }
    api.commit();
  }

  OMS.takeoverControl = {
    init: function (a) {
      api = a;
      C.takeoverTypes.forEach(function (t) {
        var b = el('button', 'tk-type', t.label);
        b.type = 'button';
        b.setAttribute('data-type', t.id);
        b.addEventListener('click', function () { pickType(t.id); });
        $('tkTypes').appendChild(b);
      });
      C.takeoverTones.forEach(function (t) { opt($('tkTone'), t.id, t.label); });
      C.takeoverBackdrops.forEach(function (b) { opt($('tkBackdrop'), b.id, b.label); });
      Object.keys(C.speakers).forEach(function (k) { if (k !== 'STATIC') opt($('tkWho'), k, C.speakers[k].tag); });
      $('tkPreset').addEventListener('change', function () {
        if (this.value !== '') applyPreset(C.takeoverPresets[Number(this.value)]);
      });
      $('tkFire').addEventListener('click', fire);
      $('tkReturn').addEventListener('click', goBack);
      $('hold').addEventListener('click', toggleHold);
      pickType(type);
      // Auto-return.  Checked often, so it still works after the control page reloads.
      setInterval(function () {
        var s = S(), tk = s.takeover;
        if (s.screen === 'takeover' && tk && tk.until && Date.now() >= tk.until) goBack();
        else if (s.screen === 'takeover' && tk && tk.until) OMS.takeoverControl.draw();
      }, 250);
    },

    draw: function () {
      var s = S(), tk = s.takeover, on = s.screen === 'takeover' && tk;
      var h = $('hold');
      h.textContent = s.hold ? 'RELEASE (TV ON HOLD)' : 'HOLD';
      h.classList.toggle('on', !!s.hold);
      document.body.classList.toggle('held', !!s.hold);
      var r = $('tkReturn');
      r.disabled = !on;
      r.textContent = on ? 'RETURN TO ' + screenLabel(tk.returnTo || 'idle') : 'RETURN';
      var st = $('tkStatus');
      if (!on) { st.textContent = 'No takeover on the TV.'; return; }
      var def = byId(C.takeoverTypes, tk.type) || { label: tk.type };
      var what = tk.head || tk.line || '';
      var left = tk.until ? Math.max(0, Math.ceil((tk.until - Date.now()) / 1000)) : 0;
      st.textContent = 'ON THE TV: ' + def.label + (what ? ' // ' + what.slice(0, 60) : '') +
        (tk.until ? '.  Returns in ' + left + 's.' : tk.auto && s.hold ? '.  Auto-return starts on RELEASE.' : '.');
    }
  };
})();
