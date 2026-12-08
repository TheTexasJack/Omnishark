/* OMNISHARK GM control window.  Owns the state and publishes every change to the TV window. */
(function () {
  'use strict';
  var OMS = window.OMS, C = OMS.CONTENT, S = OMS.CONFIG.session;
  var $ = function (id) { return document.getElementById(id); };
  var state = OMS.sync.load();

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function commit() {
    OMS.sync.publish(state);
    draw();
  }

  // ---------- Build controls ----------
  C.screens.forEach(function (sc) {
    if (sc.button === false) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'screen-btn';
    b.textContent = sc.label;
    b.setAttribute('data-screen', sc.id);
    b.addEventListener('click', function () { state.screen = sc.id; commit(); });
    $('screens').appendChild(b);
  });

  // Planetary scan: pick a world, then press the button.  Pressing it again replays the scan.
  (OMS.WORLDS || []).forEach(function (w) {
    var o = document.createElement('option');
    o.value = w.fields.slug;
    o.textContent = w.name.toUpperCase() + '  (' + ((w.deep && w.deep.cls) || '?') + ')';
    $('scanWorld').appendChild(o);
  });
  if (state.scan && state.scan.slug) $('scanWorld').value = state.scan.slug;   // start on the last world scanned
  $('scanGo').textContent = C.scan.button;
  $('scanGo').addEventListener('click', function () {
    state.scan = { slug: $('scanWorld').value, id: ((state.scan && state.scan.id) || 0) + 1 };
    state.screen = 'scan';
    commit();
  });

  // ---------- Mission briefs: buttons to show one, and the editor ----------
  var BRIEF_FIELDS = ['title', 'tag', 'location', 'objective', 'details', 'success', 'failure'];
  var briefSig = '', editId = null;
  function briefs() {
    if (!state.briefs || !state.briefs.length) state.briefs = JSON.parse(JSON.stringify(C.briefs));
    return state.briefs;
  }
  function briefById(id) { var L = briefs(); for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function drawBriefs() {
    var L = briefs();
    if (!briefById(editId)) editId = briefById(state.briefId) ? state.briefId : L[0].id;
    var sig = L.map(function (B) { return B.id + ':' + B.title; }).join('|');
    if (sig !== briefSig) {
      briefSig = sig;
      $('briefs').textContent = '';
      $('beWhich').textContent = '';
      L.forEach(function (B) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'brief-btn';
        b.textContent = B.title || '(NO TITLE)';
        b.setAttribute('data-brief', B.id);
        b.addEventListener('click', function () { state.briefId = B.id; state.screen = 'brief'; commit(); });
        $('briefs').appendChild(b);
        var o = document.createElement('option');
        o.value = B.id;
        o.textContent = B.title || '(NO TITLE)';
        $('beWhich').appendChild(o);
      });
    }
    $('beWhich').value = editId;
    var B = briefById(editId);
    BRIEF_FIELDS.forEach(function (f) {
      var inp = $('be-' + f);
      if (document.activeElement !== inp) inp.value = B[f] || '';
    });
  }
  BRIEF_FIELDS.forEach(function (f) {
    $('be-' + f).addEventListener('change', function () {
      var B = briefById(editId);
      if (!B) return;
      B[f] = this.value.trim();
      commit();
    });
  });
  $('beWhich').addEventListener('change', function () { editId = this.value; draw(); });
  $('beNew').addEventListener('click', function () {
    var B = { id: 'b' + Date.now().toString(36) };
    BRIEF_FIELDS.forEach(function (f) { B[f] = ''; });
    B.title = 'NEW BRIEF';
    briefs().push(B);
    editId = B.id;
    $('briefEdit').open = true;
    commit();
    $('be-title').focus();
    $('be-title').select();
  });
  $('beDel').addEventListener('click', function () {
    var B = briefById(editId);
    if (!B || !window.confirm('Delete the brief ' + (B.title || '(NO TITLE)') + '?')) return;
    state.briefs = briefs().filter(function (x) { return x.id !== B.id; });
    if (!state.briefs.length) state.briefs = JSON.parse(JSON.stringify(C.briefs));
    if (!briefById(state.briefId)) state.briefId = state.briefs[0].id;
    editId = state.briefs[0].id;
    commit();
  });

  C.locations.forEach(function (L) {
    var o = document.createElement('option');
    o.value = L.id;
    o.textContent = L.label;
    $('location').appendChild(o);
  });
  $('location').addEventListener('change', function () { state.locationId = this.value; commit(); });
  if (C.locations.length < 2) $('locationPick').hidden = true;   // one location: type it in EDIT IDLE TEXT instead

  // ---------- EDIT IDLE TEXT: one box per Idle word ----------
  var idleInputs = {};
  C.idleEdit.forEach(function (f) {
    if (!Array.isArray(f)) { var h = document.createElement('h3'); h.textContent = f.head; $('idleFields').appendChild(h); return; }
    var lab = document.createElement('label'), inp = document.createElement('input');
    lab.className = 'field';
    lab.textContent = f[1] + ' ';
    inp.type = 'text';
    inp.id = 'ie-' + f[0];
    inp.addEventListener('change', function () {
      if (!state.idle) state.idle = {};
      var v = inp.value.trim();
      if (v) state.idle[f[0]] = v; else delete state.idle[f[0]];
      commit();
    });
    lab.appendChild(inp);
    $('idleFields').appendChild(lab);
    idleInputs[f[0]] = inp;
  });
  function drawIdleEdit() {
    var d = OMS.sync.idleDefaults(state), typed = state.idle || {};
    Object.keys(idleInputs).forEach(function (k) {
      var inp = idleInputs[k];
      inp.placeholder = d[k] || '';
      if (document.activeElement !== inp) inp.value = typed[k] || '';
    });
    $('counterLabel').textContent = OMS.sync.idleText(state, 'cell5k');
  }

  var steppers = {
    locksDone: function (by) { state.locksDone = clamp(state.locksDone + by, 0, S.locksTotal); },
    workOrders: function (by) {
      var c = S.counters.workOrders;
      state.counters.workOrders = clamp(state.counters.workOrders + by, c.min, c.max);
    }
  };
  document.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      steppers[b.getAttribute('data-step')](Number(b.getAttribute('data-by')));
      commit();
    });
  });

  $('reset').addEventListener('click', function () {
    if (!window.confirm('Reset the whole session on the TV?')) return;
    var seq = state.seq;
    var kept = state.briefs, keptIdle = state.idle;   // briefs and Idle words are prep work: they survive a reset
    state = OMS.sync.defaultState();
    state.seq = seq;
    if (keptIdle) state.idle = keptIdle;
    if (kept && kept.length) { state.briefs = kept; state.briefId = kept[0].id; }
    commit();
    scheduleAmbient();
  });

  // ---------- Setup file: the whole GM control, saved to and loaded from one file ----------
  $('setupSave').addEventListener('click', function () {
    var file = { omnishark: 'setup', version: OMS.VERSION, saved: new Date().toISOString(), state: state };
    var blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'omnishark-setup-' + new Date().toISOString().slice(0, 16).replace(':', '') + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    $('setupStatus').textContent = 'Saved ' + a.download + ' to your downloads.';
    $('setupStatus').hidden = false;
  });
  $('setupLoad').addEventListener('click', function () { $('setupFile').value = ''; $('setupFile').click(); });
  $('setupFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var got;
      try { got = JSON.parse(rd.result); } catch (e) { window.alert('That file is not an OMNISHARK setup file.'); return; }
      if (!got || got.omnishark !== 'setup' || !got.state || typeof got.state !== 'object' || !got.state.combat) {
        window.alert('That file is not an OMNISHARK setup file.');
        return;
      }
      if (!window.confirm('Load ' + f.name + '?  Everything on this GM control is replaced by the file.')) return;
      var seq = state.seq;
      state = OMS.sync.fill(got.state);
      state.seq = seq;
      commit();
      scheduleAmbient();
      $('setupStatus').textContent = 'Loaded ' + f.name + ' (saved ' + String(got.saved || '').slice(0, 16).replace('T', ' ') + ').';
      $('setupStatus').hidden = false;
    };
    rd.readAsText(f);
  });

  $('openTv').addEventListener('click', function () {
    window.open('display.html', 'omnishark-tv', 'popup,width=960,height=540');
  });


  // ---------- NPC chatter ----------
  var CH = OMS.CONFIG.chatter;
  function pushLine(who, text, ambient, as) {
    var c = state.chatter, line = { id: c.nextId++, who: who, text: text, t: Date.now() };
    if (ambient) line.amb = true;   // ship-log trickle: hidden on the Combat HUD
    if (as) line.as = as;           // auto chatter: the unit's own name tag, like P2 or TESSA
    c.lines.push(line);
    while (c.lines.length > CH.maxLines) c.lines.shift();
    commit();
  }

  Object.keys(C.speakers).forEach(function (k) {
    var o = document.createElement('option');
    o.value = k;
    o.textContent = k === 'STATIC' ? 'STATIC (' + C.speakers[k].tag + ')' : C.speakers[k].tag;
    $('sayWho').appendChild(o);
  });
  // ISOLATE: the TV column shows only the picked speaker until pressed again.  Nothing is deleted.
  $('isolate').addEventListener('click', function () {
    state.chatter.isolate = state.chatter.isolate ? null : $('sayWho').value;
    commit();
  });
  $('sayWho').addEventListener('change', function () {
    if (state.chatter.isolate) { state.chatter.isolate = this.value; commit(); }
  });
  // L33T: turns the typed line into leet speak.  A field tag like "P1:" stays as typed.
  function leet(text) {
    var m = text.match(/^(\s*[A-Za-z]{1,3}\d{0,2}:\s*)([\s\S]*)$/);
    var head = m ? m[1] : '', body = m ? m[2] : text;
    return head + body.replace(/[aeiost]/gi, function (ch) { return C.leet[ch.toLowerCase()]; });
  }
  $('say').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = $('sayText').value.trim();
    if (!text && $('sayWho').value !== 'STATIC') return;
    if (text && $('leet').checked) text = leet(text);
    pushLine($('sayWho').value, text || '...');
    $('sayText').value = '';
  });

  C.banks.forEach(function (bank, bi) {
    var d = document.createElement('details');
    if (bi === 0) d.open = true;
    var sum = document.createElement('summary');
    sum.textContent = bank.label + ' (' + bank.lines.length + ')';
    d.appendChild(sum);
    var box = document.createElement('div');
    box.className = 'lines';
    bank.lines.forEach(function (pair) {
      var sp = C.speakers[pair[0]];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'line-btn ' + sp.cls;
      var tag = document.createElement('b');
      tag.textContent = pair[0] === 'STATIC' ? 'STATIC' : sp.tag;
      b.appendChild(tag);
      b.appendChild(document.createTextNode(' ' + pair[1]));
      b.addEventListener('click', function () { pushLine(pair[0], pair[1]); b.classList.add('used'); });
      box.appendChild(b);
    });
    d.appendChild(box);
    $('banks').appendChild(d);
  });
  (function () {
    var d = document.createElement('details');
    var sum = document.createElement('summary');
    sum.textContent = C.spareLabel + ' (' + CH.spareSlots + ')';
    d.appendChild(sum);
    var box = document.createElement('div');
    box.className = 'lines';
    for (var i = 0; i < CH.spareSlots; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'line-btn';
      b.disabled = true;
      b.textContent = C.spareLine;
      box.appendChild(b);
    }
    d.appendChild(box);
    $('banks').appendChild(d);
  })();

  $('ambient').addEventListener('click', function () { state.chatter.ambient = !state.chatter.ambient; commit(); scheduleAmbient(); });
  $('clearLog').addEventListener('click', function () { state.chatter.lines = []; commit(); });

  // Quiet ship-log trickle.  Runs here, on the control page, so it stops when this page closes.
  var ambientTimer = null, lastAmbient = -1;
  function scheduleAmbient() {
    clearTimeout(ambientTimer);
    if (!state.chatter.ambient) return;
    var secs = CH.ambientMinSeconds + Math.random() * (CH.ambientMaxSeconds - CH.ambientMinSeconds);
    ambientTimer = setTimeout(function () {
      var i;
      do { i = Math.floor(Math.random() * C.ambient.length); } while (C.ambient.length > 1 && i === lastAmbient);
      lastAmbient = i;
      if (!state.chatter.isolate) pushLine(C.ambient[i][0], C.ambient[i][1], true);   // ship log holds while a channel is isolated
      scheduleAmbient();
    }, secs * 1000);
  }

  // ---------- TV link light ----------
  OMS.sync.onHello(function (info) {
    OMS.sync.publish(state);
    var tvVersion = info && info.version;
    var link = $('link');
    if (tvVersion !== OMS.VERSION) {
      // Old TV window.  Ask it to reload itself.  A TV from before v0.2.2 can't, so say so.
      link.textContent = 'TV: VERSION MISMATCH (TV ' + (tvVersion || 'old') + ', here ' + OMS.VERSION + ').  Reloading TV...  If this stays, press Ctrl+Shift+R on the TV.';
      link.className = 'link bad';
      OMS.sync.send('reload', OMS.VERSION);
      return;
    }
    var d = new Date();
    link.textContent = 'TV: LINKED v' + tvVersion + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    link.className = 'link ok';
  });

  // ---------- Newer version on the site ----------
  // The TV follows this page, so this page has to notice when it is the stale one.
  // Reloading is safe mid-session: the state lives in localStorage.
  var newer = null;
  function checkUpdate() {
    if (!window.fetch) return;
    fetch('control.html?check=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (html) {
      var m = html.match(/<meta name="omnishark-version" content="([^"]*)"/);
      if (!m || m[1] === OMS.VERSION) return;
      newer = m[1];
      var b = $('update');
      b.textContent = 'UPDATE READY: v' + newer + ' (RELOAD)';
      b.hidden = false;
    }).catch(function () {});
  }
  $('update').addEventListener('click', function () { if (newer) location.replace('control.html?v=' + newer); });
  checkUpdate();
  setInterval(checkUpdate, OMS.CONFIG.update.checkMinutes * 60000);

  // ---------- Draw ----------
  function draw() {
    document.querySelectorAll('.screen-btn').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-screen') === state.screen);
    });
    drawBriefs();
    document.querySelectorAll('.brief-btn').forEach(function (b) {
      b.classList.toggle('on', state.screen === 'brief' && b.getAttribute('data-brief') === state.briefId);
    });
    $('location').value = state.locationId;
    drawIdleEdit();
    $('locksDone').textContent = state.locksDone + ' / ' + S.locksTotal;
    $('workOrders').textContent = state.counters.workOrders;
    $('ambient').textContent = 'SHIP LOG: ' + (state.chatter.ambient ? 'ON' : 'PAUSED');
    $('ambient').classList.toggle('on', state.chatter.ambient);
    var iso = state.chatter.isolate;
    $('isolate').textContent = iso ? 'ISOLATED: ' + (iso === 'STATIC' ? 'STATIC' : C.speakers[iso].tag) : 'ISOLATE';
    $('isolate').classList.toggle('on', !!iso);
    if (iso) $('sayWho').value = iso;
    OMS.combatControl.draw();
    OMS.takeoverControl.draw();
    OMS.autoChatter.draw();
    OMS.missionMapControl.draw();
  }

  // ---------- TV preview ----------
  document.documentElement.style.setProperty('--preview-w', OMS.CONFIG.preview.width + 'px');
  var pv = $('previewBox');
  try { if (localStorage.getItem(OMS.CONFIG.preview.storageKey) === 'closed') pv.open = false; } catch (e) { /* fine */ }
  function loadPreview() { if (pv.open && !$('preview').src) $('preview').src = 'display.html?preview=1&v=' + encodeURIComponent(OMS.VERSION); }   // the version in the address skips a cached old page
  pv.addEventListener('toggle', function () {
    try { localStorage.setItem(OMS.CONFIG.preview.storageKey, pv.open ? 'open' : 'closed'); } catch (e) { /* fine */ }
    loadPreview();
  });
  loadPreview();

  OMS.combatControl.init({ state: function () { return state; }, commit: commit });
  OMS.takeoverControl.init({ state: function () { return state; }, commit: commit, pushLine: pushLine });
  OMS.missionMapControl.init({ state: function () { return state; }, commit: commit });

  // ---------- Foundry feed ----------
  // The bridge (foundry/bridge.js) runs in the GM's Foundry tab and answers on the same channel.
  OMS.autoChatter.init({ state: function () { return state; }, commit: commit, pushLine: pushLine });
  OMS.sync.on('foundry', function (snap) {
    if (!snap || !(snap.v >= 1) || !snap.combatants) return;
    OMS.combatControl.feed(snap);
    OMS.autoChatter.feed(snap);   // after the feed, so lines use the board's names
  });
  setInterval(function () { OMS.sync.send('foundry?'); }, OMS.CONFIG.foundry.pingMs);
  OMS.sync.send('foundry?');

  $('ver').textContent = OMS.VERSION;
  draw();
  OMS.sync.publish(state);
  scheduleAmbient();
  OMS.sync.send('ping');
})();
