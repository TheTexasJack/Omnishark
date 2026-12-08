/* OMNISHARK Combat HUD, TV side.  Draws state.combat.  Never changes state. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT, K = OMS.combat, L = C.combat;
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function bar(label, cur, max, cls) {
    var w = el('div', 'bar-row ' + (cls || ''));
    w.appendChild(el('span', 'bar-k', label));
    var track = el('div', 'bar-track');
    var fill = el('div', 'bar-fill');
    fill.style.width = (max > 0 ? Math.max(0, Math.min(1, cur / max)) * 100 : 0) + '%';
    track.appendChild(fill);
    w.appendChild(track);
    w.appendChild(el('span', 'bar-v', cur + '/' + max));
    return w;
  }
  // TEMP HP (overshield), white, right under the HP bar.
  function tempRow(u) {
    var w = el('div', 'bar-row temp');
    w.appendChild(el('span', 'bar-k', L.temp));
    w.appendChild(el('span'));
    w.appendChild(el('span', 'bar-v', String(K.temp(u))));
    return w;
  }
  function pips(label, cur, max, cls) {
    var w = el('div', 'pip-row ' + (cls || ''));
    w.appendChild(el('span', 'bar-k', label));
    var p = el('div', 'pips');
    for (var i = 0; i < max; i++) p.appendChild(el('i', i < cur ? 'on' : ''));
    w.appendChild(p);
    return w;
  }
  function conds(u) {
    var w = el('div', 'conds');
    if (u.mitosis) w.appendChild(el('span', 'chip mitosis', L.mitosis));
    K.conditions(u).forEach(function (c) { w.appendChild(el('span', 'chip' + (c === 'LOCK ON' ? ' lock' : c.indexOf('RES ') === 0 ? ' res' : ''), c)); });
    return w;
  }

  // Bottom row of a card: the P (protocol) light bottom left, conditions, elevation bottom right.
  function foot(u) {
    var f = el('div', 'card-foot'), n = K.elev(u), pr = K.proto(u);
    if (pr !== 'off') f.appendChild(el('span', 'proto ' + pr, 'P'));
    f.appendChild(conds(u));
    // Lancers show armor once the GM sets it (enemies show it in their stat grid).
    if (u.side === 'party' && K.isArmorSet(u)) f.appendChild(el('span', 'elev armor', 'ARMOR: ' + K.armor(u)));
    f.appendChild(el('span', 'elev' + (n !== OMS.CONFIG.combat.elevDefault ? ' up' : ''), 'EL: ' + n));
    return f;
  }

  // A player deployable: name, HP, conditions, elevation.  No turn badge, heat, or pips.
  function deployCard(u) {
    var c = el('div', 'pc deploy');
    var top = el('div', 'pc-top');
    top.appendChild(el('b', null, u.label));
    c.appendChild(top);
    c.appendChild(el('div', 'pc-frame', L.deployable || 'DEPLOYABLE'));
    c.appendChild(bar('HP', u.hp, K.maxes(u).hp, 'hp'));
    c.appendChild(tempRow(u));
    c.appendChild(foot(u));
    return c;
  }

  // A deployable as one slim line: P, name, HP, TEMP (when above 0), conditions, armor, EL.
  function deployChip(u) {
    var c = el('div', 'dchip'), pr = K.proto(u), t = K.temp(u);
    if (pr !== 'off') c.appendChild(el('span', 'proto ' + pr, 'P'));
    c.appendChild(el('b', null, u.label));
    c.appendChild(el('span', 'dchip-k', 'HP'));
    c.appendChild(el('span', 'dchip-v', u.hp + '/' + K.maxes(u).hp));
    if (t > 0) c.appendChild(el('span', 'dchip-t', L.temp + ' ' + t));
    K.conditions(u).forEach(function (x) { c.appendChild(el('span', 'chip', x)); });
    if (K.isArmorSet(u)) c.appendChild(el('span', 'dchip-k', 'ARMOR ' + K.armor(u)));
    c.appendChild(el('span', 'elev' + (K.elev(u) !== OMS.CONFIG.combat.elevDefault ? ' up' : ''), 'EL: ' + K.elev(u)));
    return c;
  }

  function partyCard(u) {
    if (u.deploy) return deployCard(u);
    var P = K.partyData(u);
    var M = K.maxes(u);
    var c = el('div', 'pc' + (u.acted ? ' acted' : '') + (u.active ? ' active' : ''));
    var top = el('div', 'pc-top');
    top.appendChild(el('b', null, u.label));
    top.appendChild(el('span', 'turn', u.active ? L.active : u.acted ? L.acted : L.ready));
    c.appendChild(top);
    c.appendChild(el('div', 'pc-frame', K.frameText(u)));
    c.appendChild(bar('HP', u.hp, M.hp, 'hp'));
    c.appendChild(tempRow(u));
    c.appendChild(bar('HEAT', u.heat, M.heat, 'heat'));
    var pr = el('div', 'pc-pips');
    if (K.hasRepair(u)) {
      var sr = el('div', 'pip-pair');
      sr.appendChild(pips('STRUCT', u.structure, M.structure, 'st'));
      sr.appendChild(pips('REPAIR', K.repair(u), K.repairMax(u), 'rp'));
      pr.appendChild(sr);
    } else pr.appendChild(pips('STRUCT', u.structure, M.structure, 'st'));
    pr.appendChild(pips('STRESS', u.stress, M.stress, 'ss'));
    c.appendChild(pr);
    c.appendChild(foot(u));
    return c;
  }

  function enemyCard(u) {
    var D = K.enemyData(u);
    var c = el('div', 'ec ' + D.faction + (u.acted ? ' acted' : '') + (u.destroyed ? ' destroyed' : '') + (u.active && !u.destroyed ? ' active' : ''));
    var top = el('div', 'ec-top');
    top.appendChild(el('b', null, u.label));
    top.appendChild(el('span', 'lvl lvl' + u.reveal, u.destroyed ? L.destroyed : C.combat.levels[u.reveal]));
    if (u.active && !u.destroyed) top.appendChild(el('span', 'turn', L.active));
    c.appendChild(top);
    c.appendChild(el('div', 'ec-cls', D.cls + ' // ' + D.template + ' // T' + K.tier(u)));
    if (!u.destroyed) {
      var grid = el('div', 'ec-grid'), lists = el('div', 'ec-lists'), stamp = null, any = false;
      K.fields().forEach(function (f) {
        if (!K.visible(u, f)) return;
        var v = K.value(u, f);
        if (v.stamp != null) stamp = v.stamp;
        any = true;
        if (f.k === 'weapons' || f.k === 'systems') {
          var row = el('div', 'ec-list');
          row.appendChild(el('span', 'ec-k', f.label));
          row.appendChild(el('span', 'ec-lv', v.text));
          lists.appendChild(row);
        } else {
          var cell = el('div', 'ec-cell' + (f.dyn ? ' dyn' : '') + (f.k === 'skills' ? ' skills' : ''));
          cell.appendChild(el('span', 'ec-k', f.label));
          cell.appendChild(el('span', 'ec-v', v.text));
          if (f.k === 'hp') cell.appendChild(el('span', 'ec-temp', L.temp + ' ' + K.temp(u)));
          grid.appendChild(cell);
        }
      });
      if (any) {
        if (grid.children.length) c.appendChild(grid);
        if (lists.children.length) c.appendChild(lists);
        var live = u.live ? L.live : (stamp != null ? L.asOf + stamp : null);
        if (live) c.appendChild(el('div', 'ec-stamp' + (u.live ? ' live' : ''), live));
      }
      if (u.intel) {
        var intel = el('div', 'ec-intel');
        intel.appendChild(el('span', 'ec-k', L.intel));
        intel.appendChild(document.createTextNode(' ' + u.intel));
        c.appendChild(intel);
      }
      c.appendChild(foot(u));
    }
    return c;
  }

  function clockBox(def, s) {
    var cb = s.combat, box = el('div', 'ck ck-' + def.kind);
    box.appendChild(el('div', 'ck-k', def.label));
    var body = el('div', 'ck-body');
    if (def.kind === 'locks') {
      for (var i = 0; i < CFG.session.locksTotal; i++) body.appendChild(el('i', 'lk' + (i < s.locksDone ? ' on' : '')));
      body.appendChild(el('span', 'ck-v', s.locksDone + '/' + CFG.session.locksTotal));
    } else if (def.kind === 'counter') {
      var n = s.counters[def.counter];
      body.appendChild(el('span', 'ck-big', String(n)));
      body.appendChild(el('span', 'ck-v', def.suffix));
    } else {
      var segs = CFG.session.clocks[def.id].segments, fill = s.clocks[def.id] || 0;
      for (var j = 0; j < segs; j++) body.appendChild(el('i', 'seg' + (j < fill ? ' on' : '')));
      body.appendChild(el('span', 'ck-v', fill + '/' + segs));
      if (fill >= segs) box.classList.add('full');
    }
    box.appendChild(body);
    return box;
  }

  // Every enemy has to fit on the TV: there is no scrolling.  Try the biggest text first, and for each size
  // try more columns before shrinking further.  Stops at the smallest size in config, even if it still spills.
  function fitEnemies(box, n) {
    var F = CFG.combat, first = n && n <= F.enemyColumnsMax ? n : F.enemyColumns, last = Math.max(first, Math.min(n, F.fitMaxColumns));
    function tryIt(cols, scale) {
      box.style.gridTemplateColumns = 'repeat(' + Math.max(1, cols) + ', minmax(0, 1fr))';
      box.style.setProperty('--ecs', scale);
      return box.scrollHeight <= box.clientHeight + 1;
    }
    if (!n || !box.clientHeight) { tryIt(first, 1); return; }
    for (var scale = 1; scale >= F.fitMinScale - 0.001; scale -= F.fitStep) {
      for (var cols = first; cols <= last; cols++) if (tryIt(cols, Math.round(scale * 100) / 100)) return;
    }
  }

  OMS.drawCombat = function (s) {
    var cb = s.combat;
    if (!cb) return;
    var enc = cb.encounterId && K.encounter(cb.encounterId);
    $('cbEncounter').textContent = enc ? enc.name : cb.fromFoundry ? L.foundryTitle : L.noEncounter;
    $('cbRoundLbl').textContent = L.round;
    $('cbRound').textContent = s.round;
    var party = cb.units.filter(function (u) { return u.side === 'party'; });
    var lancers = party.filter(function (u) { return !u.deploy; });   // deployables don't take turns
    var foes = cb.units.filter(function (u) { return u.side === 'enemy' && !u.hidden; });
    var liveFoes = foes.filter(function (u) { return !u.destroyed; });
    var tally = $('cbTally');
    tally.textContent = '';
    function t(label, units) {
      var acted = units.filter(function (u) { return u.acted; }).length;
      var x = el('span', 'tally');
      x.appendChild(el('span', 'ec-k', label));
      x.appendChild(el('b', null, acted + '/' + units.length));
      x.appendChild(el('span', 'ec-k', L.acted));
      tally.appendChild(x);
    }
    t(L.lancers, lancers);
    t(L.hostiles, liveFoes);

    var pBox = $('cbParty');
    pBox.textContent = '';
    lancers.forEach(function (u) { pBox.appendChild(partyCard(u)); });
    // Deployables: one slim strip under the Lancers, so they don't add a full row of cards.
    var deps = party.filter(function (u) { return u.deploy; });
    if (deps.length) {
      var strip = el('div', 'cb-deploys');
      deps.forEach(function (u) { strip.appendChild(deployChip(u)); });
      pBox.appendChild(strip);
    }

    var eBox = $('cbEnemies');
    eBox.textContent = '';
    foes.forEach(function (u) { eBox.appendChild(enemyCard(u)); });
    fitEnemies(eBox, foes.length);
    // The screen may only now be getting its final width (show() runs after this), so fit again next frame.
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { fitEnemies(eBox, foes.length); });

    var kBox = $('cbClocks');
    kBox.textContent = '';
    C.clocks.forEach(function (def) { if (cb.show[def.id]) kBox.appendChild(clockBox(def, s)); });
  };

  // On the HUD, SYS lines and the ship-log trickle are hidden unless the GM turns them back on.
  // Lines the GM sends by hand (barks, typed lines, static) always show.
  OMS.hudHides = function (s, line) {
    return s.screen === 'combat' && !(s.combat && s.combat.showSys) &&
      (!!line.amb || CFG.combat.hideOnHud.indexOf(line.who) !== -1);
  };
})();
