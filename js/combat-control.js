/* OMNISHARK Combat HUD, control side.  control.js calls OMS.combatControl.init(api) once, then draw() after every change.
   api = { state(): current state, commit(): publish and redraw }. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT, R = OMS.ROSTER, K = OMS.combat, L = C.combat;
  var $ = function (id) { return document.getElementById(id); };
  var api, rows = {}, rowSig = '';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(text, cls, fn) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function S() { return api.state(); }
  function unit(uid) { var us = S().combat.units; for (var i = 0; i < us.length; i++) if (us[i].uid === uid) return us[i]; return null; }

  function maxes(u) { return K.maxes(u); }

  // Foundry feed: the newest snapshot from the bridge, and when it came.  Never part of the published state.
  var feed = null, feedAt = 0, feedSig = '';

  // Link picker: AUTO, NONE, or one Foundry combatant.
  function linkBox(uid) {
    var w = el('span', 'mini flink');
    w.appendChild(el('span', 'mini-k', 'FOUNDRY'));
    var sel = el('select');
    sel.addEventListener('change', function () {
      var u = unit(uid), v = sel.value;
      if (v === '*auto') delete u.fkey;
      else u.fkey = v === '*none' ? '' : v;
      if (!u.fkey) { u.fcond = []; u.active = false; delete u.max; }
      if (feed) OMS.foundry.apply(S(), feed);
      api.commit();
    });
    w.appendChild(sel);
    var sig = null;
    return { node: w, update: function (u) {
      var list = (feed && feed.combatants) || [];
      var cur = !('fkey' in u) ? '*auto' : u.fkey === '' ? '*none' : u.fkey;
      var s = feedSig + '|' + cur;
      if (s !== sig) {
        sig = s;
        sel.textContent = '';
        var o = el('option', null, 'AUTO'); o.value = '*auto'; sel.appendChild(o);
        o = el('option', null, 'NONE (by hand)'); o.value = '*none'; sel.appendChild(o);
        var found = false;
        list.forEach(function (c) {
          var x = el('option', null, OMS.foundry.label(c)); x.value = c.key; sel.appendChild(x);
          if (c.key === cur) found = true;
        });
        if (cur.charAt(0) !== '*' && !found) { o = el('option', null, 'LINKED, NOT IN THE TRACKER NOW'); o.value = cur; sel.appendChild(o); }
        sel.value = cur;
      }
      w.classList.toggle('on', !!u.fkey);
    } };
  }

  // ---------- Unit grid: one row per unit, party on top, enemies below ----------
  // Click a row to select it, then the one action panel under the grid works on that unit.
  var sel = null;   // selected uid.  Control page only, never published.

  function selected() { return sel ? unit(sel) : null; }
  function ordered() {
    var us = S().combat.units;
    return us.filter(function (u) { return u.side === 'party'; }).concat(us.filter(function (u) { return u.side === 'enemy'; }));
  }
  function typeText(u) {
    if (u.deploy) return 'DEPLOYABLE';
    if (u.side === 'party') return K.frameText(u);
    var D = K.enemyData(u);
    return D.cls + ' // ' + D.template + ' // T' + K.tier(u);
  }
  function statusText(u) {
    var c = K.conditions(u).slice();
    if (u.mitosis) c.unshift(L.mitosis);
    if (u.side === 'enemy' && u.hidden) c.unshift('OFF TV');
    return c.join(', ') || '-';
  }
  function turnText(u) {
    if (u.deploy) return '-';
    if (u.side === 'enemy' && u.destroyed) return L.destroyed;
    if (u.active) return L.active;
    if (u.acted) return L.acted + (u.actOrder ? ' #' + u.actOrder : '');
    return L.ready;
  }
  function revealText(u) {
    if (u.side !== 'enemy') return '';
    return C.combat.levels[u.reveal] + (u.live ? ' + LIVE' : u.snap ? ' (R' + u.snap.round + ')' : '');
  }

  var COLS = ['NAME', 'TYPE', 'HP', 'TEMP', 'HEAT', 'STRUCT', 'REPAIR', 'STRESS', 'ARMOR', 'EL', 'P', 'STATUS', 'TURN', 'REVEAL', 'FOUNDRY'];
  function buildGridRow(u) {
    var uid = u.uid, tr = el('tr', 'g-' + u.side), cells = {};
    ['name', 'type', 'hp', 'temp', 'heat', 'structure', 'repair', 'stress', 'armor', 'elev', 'proto', 'status', 'turn', 'reveal'].forEach(function (k) {
      cells[k] = el('td', 'c-' + k);
      tr.appendChild(cells[k]);
    });
    var lk = linkBox(uid), ftd = el('td', 'c-foundry');
    ftd.appendChild(lk.node);
    ftd.addEventListener('click', function (ev) { ev.stopPropagation(); });
    tr.appendChild(ftd);
    tr.addEventListener('click', function () { sel = uid; OMS.combatControl.draw(); });
    return { node: tr, update: function (x) {
      var m = maxes(x);
      cells.name.textContent = x.label;
      cells.type.textContent = typeText(x);
      ['hp', 'heat', 'structure', 'stress'].forEach(function (k) {
        cells[k].textContent = x.deploy && k !== 'hp' ? '-' : x[k] + '/' + m[k] + (K.isBase(x, k) && !x.deploy ? '*' : '');
        cells[k].classList.toggle('is-base', K.isBase(x, k));
      });
      cells.repair.textContent = K.hasRepair(x) ? K.repair(x) + '/' + K.repairMax(x) + (K.isBase(x, 'repair') ? '*' : '') : '-';
      cells.repair.classList.toggle('is-base', K.isBase(x, 'repair'));
      cells.elev.textContent = K.elev(x);
      cells.armor.textContent = K.armor(x) + (K.isArmorSet(x) ? '*' : '');
      cells.armor.classList.toggle('is-base', K.isArmorSet(x));
      var px = K.proto(x);
      cells.proto.textContent = px === 'off' ? '-' : 'P';
      cells.proto.className = 'c-proto ' + px;
      cells.temp.textContent = x.overshield || 0;
      cells.status.textContent = statusText(x);
      cells.turn.textContent = turnText(x);
      cells.reveal.textContent = revealText(x);
      lk.update(x);
      tr.classList.toggle('sel', x.uid === sel);
      tr.classList.toggle('is-acted', !!x.acted && !x.active);
      tr.classList.toggle('is-active', !!x.active);
      tr.classList.toggle('is-dead', x.side === 'enemy' && !!x.destroyed);
      tr.classList.toggle('is-off', x.side === 'enemy' && !!x.hidden);
    } };
  }

  // ---------- The one action panel ----------
  var P = {};   // panel parts, built once in buildPanel

  // ---------- Write-back: changes on a linked unit go to Foundry ----------
  // The change shows here at once, the bridge applies it in Foundry, and Foundry's next snapshot agrees.
  // For a moment after a change, snapshots don't overwrite that field (an older snapshot may be in flight).
  var pend = {};
  function writes(u) { var f = S().foundry; return !!(u && u.fkey && f.on && f.write !== false); }
  function hold(u, field) { pend[u.uid + ':' + field] = Date.now() + CFG.foundry.writeHoldMs; }
  function held(u, field) { return (pend[u.uid + ':' + field] || 0) > Date.now(); }
  function write(u, field, data) {
    data.key = u.fkey;
    hold(u, field);
    OMS.sync.send('foundry-write', data);
  }
  // Lancer's status id for a condition chip, from content.foundryConditions.
  function statusId(name) {
    var map = C.foundryConditions || {};
    for (var id in map) if (map[id] === name) return id;
    return null;
  }
  // Turn a condition on or off.  On a linked unit it goes to Foundry; otherwise it's the GM's own chip.
  function setCond(u, c, on) {
    var id = statusId(c);
    if (writes(u) && c === 'BURN') {
      // Burn is a number on the sheet.  The bridge sets it, and the Burning icon follows.
      u.fcond = (u.fcond || []).filter(function (x) { return x !== c; });
      if (on) u.fcond.push(c);
      u.cond = u.cond.filter(function (x) { return x !== c; });
      write(u, 'cond', { burnOn: on });
      return;
    }
    if (writes(u) && id) {
      u.fcond = (u.fcond || []).filter(function (x) { return x !== c; });
      if (on) u.fcond.push(c);
      u.cond = u.cond.filter(function (x) { return x !== c; });
      write(u, 'cond', { status: id, active: on });
      return;
    }
    var i = u.cond.indexOf(c);
    if (on && i === -1) u.cond.push(c);
    if (!on && i !== -1) u.cond.splice(i, 1);
  }
  function setTier(u, t) {
    if (writes(u)) {
      Object.keys(C.foundryTiers).forEach(function (id) {
        var n = C.foundryTiers[id], on = n === t;
        if (on || u.ftier === n) OMS.sync.send('foundry-write', { key: u.fkey, status: id, active: on });
      });
      hold(u, 'tier');
    }
    if (t) u.ftier = t; else delete u.ftier;
  }
  function hasCond(u, c) { return K.conditions(u).indexOf(c) !== -1; }

  // TEMP HP (Lancer overshield), next to HP.  On a linked unit it goes to Foundry's overshield.
  function tempStepper() {
    var w = el('span', 'mini temp'), out = el('output');
    w.appendChild(el('span', 'mini-k', 'TEMP'));
    function step(u, by) {
      u.overshield = clamp((u.overshield || 0) + by, 0, CFG.combat.tempMax);
      if (writes(u)) write(u, 'overshield', { stat: 'overshield', value: u.overshield });
    }
    w.appendChild(btn('-', 'sm', act(function (u) { step(u, -1); })));
    w.appendChild(out);
    w.appendChild(btn('+', 'sm', act(function (u) { step(u, 1); })));
    P.temp = out;
    return w;
  }

  function act(fn) { return function () { var u = selected(); if (!u) return; fn(u); api.commit(); }; }

  // STAT BLOCK: everything on the enemy's TV card that MAX and ARMOR don't cover, typed by hand.
  // Kept on the card (OMNISHARK only, never sent to Foundry).  A cleared box goes back to the roster or Foundry.
  function buildStatBlock(parent) {
    var E = CFG.combat, d = el('details', 'conds-pick stat-block');
    d.open = true;
    d.appendChild(el('summary', null, 'STAT BLOCK'));
    P.sb = {};
    function textBox(part, label, wide, ph) {
      var w = el('span', 'mini' + (wide ? ' sb-wide' : '')), inp = el('input', 'sb-in sb-text');
      w.appendChild(el('span', 'mini-k', label));
      inp.type = 'text';
      inp.placeholder = ph || '';
      inp.addEventListener('change', act(function (u) {
        var v = inp.value.trim();
        if (part === 'weapons' || part === 'systems') {
          var list = v.split(/\s*(?:,|\/\/)\s*/).filter(function (x) { return x; });
          K.setStat(u, part, list.length ? list : null);
        } else K.setStat(u, part, v ? v.toUpperCase() : null);
      }));
      w.appendChild(inp);
      P.sb[part] = inp;
      return w;
    }
    function numBox(part, label, lo, hi) {
      var w = el('span', 'mini'), inp = el('input', 'base-in sb-in');
      w.appendChild(el('span', 'mini-k', label));
      inp.type = 'number';
      inp.min = String(lo);
      inp.max = String(hi);
      inp.addEventListener('change', act(function (u) {
        if (inp.value.trim() === '') { K.setStat(u, part, null); return; }
        K.setStat(u, part, clamp(Math.round(Number(inp.value) || 0), lo, hi));
      }));
      w.appendChild(inp);
      P.sb[part] = inp;
      return w;
    }
    var r1 = el('div', 'row wrap');
    r1.appendChild(textBox('cls', 'CLASS', false, 'ASSAULT'));
    r1.appendChild(textBox('template', 'TEMPLATE', false, 'VETERAN'));
    d.appendChild(r1);
    var r2 = el('div', 'row wrap');
    [['evasion', 'EVA'], ['edef', 'E-DEF'], ['speed', 'SPEED'], ['sensors', 'SENSOR'], ['save', 'SAVE']].forEach(function (x) {
      r2.appendChild(numBox(x[0], x[1], 0, E.statMax));
    });
    d.appendChild(r2);
    var r3 = el('div', 'row wrap');
    P.sbSkills = [];
    ['HULL', 'AGI', 'SYS', 'ENG'].forEach(function (label, i) {
      var w = el('span', 'mini'), inp = el('input', 'base-in sb-in');
      w.appendChild(el('span', 'mini-k', label));
      inp.type = 'number';
      inp.min = String(E.skillMin);
      inp.max = String(E.skillMax);
      inp.addEventListener('change', act(function (u) {
        var cur = K.enemyData(u).skills.slice();
        cur[i] = clamp(Math.round(Number(inp.value) || 0), E.skillMin, E.skillMax);
        K.setStat(u, 'skills', cur);
      }));
      w.appendChild(inp);
      P.sbSkills.push(inp);
      r3.appendChild(w);
    });
    d.appendChild(r3);
    var r4 = el('div', 'row wrap');
    r4.appendChild(textBox('weapons', 'WEAPONS', true, 'Heavy Rifle, Combat Knife'));
    d.appendChild(r4);
    var r5 = el('div', 'row wrap');
    r5.appendChild(textBox('systems', 'SYSTEMS', true, 'Hunker Down, Deadly'));
    d.appendChild(r5);
    var r6 = el('div', 'row wrap');
    r6.appendChild(btn('RESET STAT BLOCK', 'sm', act(function (u) { delete u.sb; })));
    r6.appendChild(el('span', 'hint', 'Type and press Enter.  A lit box is your own value.  Commas split weapons and systems.  Never sent to Foundry.'));
    d.appendChild(r6);
    parent.appendChild(d);
  }

  function drawStatBlock(u) {
    var D = K.enemyData(u);
    Object.keys(P.sb).forEach(function (part) {
      var inp = P.sb[part], v;
      if (part === 'cls' || part === 'template') v = D[part] || '';
      else if (part === 'weapons' || part === 'systems') v = (D[part] || []).join(', ');
      else v = D.stats[part];
      if (document.activeElement !== inp) inp.value = v === undefined || v === null ? '' : v;
      inp.classList.toggle('on', K.isStatSet(u, part));
    });
    P.sbSkills.forEach(function (inp, i) {
      if (document.activeElement !== inp) inp.value = D.skills[i] === undefined ? 0 : D.skills[i];
      inp.classList.toggle('on', K.isStatSet(u, 'skills'));
    });
  }

  function buildPanel() {
    var box = $('cbPanel');
    var head = el('div', 'row wrap ap-head');
    P.who = el('b', 'ap-who');
    head.appendChild(P.who);
    P.name = el('input', 'uname');
    P.name.type = 'text';
    P.name.title = 'Name on the TV';
    P.name.addEventListener('change', act(function (u) {
      var v = P.name.value.trim();
      if (!v) return;
      if (u.side === 'party') v = v.toUpperCase();
      u.label = v;
      if (u.side === 'party') u.nameSet = v !== K.rosterName(u);
    }));
    head.appendChild(P.name);
    // Party only: the mech's name, the first part of the frame line.  Names stay on the control page:
    // they never go to Foundry and never change which Foundry unit a card follows.
    P.mechW = el('span', 'mini ap-mech');
    P.mechW.appendChild(el('span', 'mini-k', 'MECH'));
    P.mech = el('input', 'uname');
    P.mech.type = 'text';
    P.mech.title = 'Mech name on the TV.  Clear it to use the roster or Foundry name.';
    P.mech.addEventListener('change', act(function (u) {
      var v = P.mech.value.trim().toUpperCase();
      if (v) u.mech = v; else delete u.mech;
      if (u.mech && K.frameText(Object.assign({}, u, { mech: '' })).split(' // ')[0] === v) delete u.mech;
    }));
    P.mechW.appendChild(P.mech);
    head.appendChild(P.mechW);
    P.nameReset = btn('RESET NAMES', 'sm', act(function (u) {
      delete u.mech;
      if (u.nameSet && K.rosterName(u)) u.label = K.rosterName(u);
      delete u.nameSet;
    }));
    head.appendChild(P.nameReset);
    P.linked = el('span', 'hint ap-linked');
    head.appendChild(P.linked);
    box.appendChild(head);

    var r1 = el('div', 'row wrap');
    P.acted = btn(L.acted, 'sm', act(function (u) {
      var v = !u.acted;
      K.markActed(S().combat, u, v);
      if (writes(u)) write(u, 'acted', { acted: v });
    }));
    P.mito = btn(L.mitosis, 'sm', act(function (u) { u.mitosis = !u.mitosis; }));
    r1.appendChild(P.acted);
    r1.appendChild(P.mito);
    // REMOVE works on Lancers and enemies.  ADD LANCER or ADD ENEMY brings a card back.
    r1.appendChild(btn('REMOVE', 'sm danger', function () {
      var u = selected();
      if (!u || !window.confirm('Remove ' + u.label + ' from the board?')) return;
      var cb = S().combat;
      cb.units = cb.units.filter(function (x) { return x.uid !== u.uid; });
      sel = null;
      api.commit();
    }));
    P.steps = {};
    // REPAIR: player Lancers only.  On a linked unit it goes to Foundry's repairs.
    function repairStepper() {
      var w = el('span', 'mini'), out = el('output');
      w.appendChild(el('span', 'mini-k', 'REPAIR'));
      function step(u, by) {
        if (!K.hasRepair(u)) return;
        u.repair = clamp(K.repair(u) + by, 0, K.repairMax(u));
        if (writes(u)) write(u, 'repair', { stat: 'repairs', value: u.repair });
      }
      w.appendChild(btn('-', 'sm', act(function (u) { step(u, -1); })));
      w.appendChild(out);
      w.appendChild(btn('+', 'sm', act(function (u) { step(u, 1); })));
      P.repair = out;
      P.repairW = w;
      return w;
    }
    [['hp', 'HP'], ['heat', 'HEAT'], ['structure', 'STR'], ['stress', 'STRESS']].forEach(function (d) {
      var k = d[0], w = el('span', 'mini'), out = el('output');
      w.appendChild(el('span', 'mini-k', d[1]));
      function step(u, by) {
        u[k] = clamp(u[k] + by, 0, maxes(u)[k]);
        if (writes(u)) write(u, k, { stat: k, value: u[k] });
      }
      w.appendChild(btn('-', 'sm', act(function (u) { step(u, -1); })));
      w.appendChild(out);
      w.appendChild(btn('+', 'sm', act(function (u) { step(u, 1); })));
      P.steps[k] = out;
      (P.stepW = P.stepW || {})[k] = w;
      r1.appendChild(w);
      if (k === 'hp') r1.appendChild(tempStepper());
      if (k === 'structure') r1.appendChild(repairStepper());
    });
    // Armor: the GM's own number, never sent to Foundry.  RESET MAX puts the stat block's armor back.
    var wa = el('span', 'mini'), ao = el('output');
    wa.appendChild(el('span', 'mini-k', 'ARMOR'));
    function arStep(u, by) { u.armor = clamp(K.armor(u) + by, 0, CFG.combat.armorMax); }
    wa.appendChild(btn('-', 'sm', act(function (u) { arStep(u, -1); })));
    wa.appendChild(ao);
    wa.appendChild(btn('+', 'sm', act(function (u) { arStep(u, 1); })));
    P.armor = ao;
    r1.appendChild(wa);

    // Elevation: OMNISHARK only, never sent to Foundry.
    var we = el('span', 'mini'), eo = el('output');
    we.appendChild(el('span', 'mini-k', 'EL'));
    function elStep(u, by) { var E = CFG.combat; u.elev = clamp(K.elev(u) + by, E.elevMin, E.elevMax); }
    we.appendChild(btn('-', 'sm', act(function (u) { elStep(u, -1); })));
    we.appendChild(eo);
    we.appendChild(btn('+', 'sm', act(function (u) { elStep(u, 1); })));
    P.elev = eo;
    r1.appendChild(we);
    // P: the protocol light on the TV card.  Local only.
    var wp = el('span', 'mini proto-pick');
    wp.appendChild(el('span', 'mini-k', 'P'));
    P.proto = {};
    [['green', 'G'], ['yellow', 'Y'], ['red', 'R'], ['off', 'OFF']].forEach(function (d) {
      P.proto[d[0]] = btn(d[1], 'sm p-' + d[0], act(function (u) { u.proto = d[0]; }));
      wp.appendChild(P.proto[d[0]]);
    });
    r1.appendChild(wp);
    box.appendChild(r1);

    // MAX: the GM's own max for each number.  Blank (or 0) goes back to Foundry's or the roster's max.
    // It stays on the control page: Lancer works out max HP and the rest from the frame and talents,
    // so a max written into Foundry would not stick.
    var rMax = el('div', 'row wrap ap-max');
    rMax.appendChild(el('span', 'ap-k', 'MAX'));
    P.base = {};
    [['hp', 'HP'], ['heat', 'HEAT'], ['structure', 'STR'], ['stress', 'STRESS']].forEach(function (d) {
      var k = d[0], w = el('span', 'mini'), inp = el('input', 'base-in');
      w.appendChild(el('span', 'mini-k', d[1]));
      inp.type = 'number';
      inp.min = '0';
      inp.max = String(CFG.combat.baseMax);
      inp.title = 'Max ' + d[1] + '.  Clear it to go back to the roster or Foundry number.';
      inp.addEventListener('change', act(function (u) {
        var v = inp.value.trim() === '' ? 0 : clamp(Math.floor(Number(inp.value) || 0), 0, CFG.combat.baseMax);
        K.setBase(u, k, v);
      }));
      w.appendChild(inp);
      P.base[k] = inp;
      (P.baseW = P.baseW || {})[k] = w;
      rMax.appendChild(w);
    });
    var wr = el('span', 'mini'), ri = el('input', 'base-in');
    wr.appendChild(el('span', 'mini-k', 'REPAIR'));
    ri.type = 'number';
    ri.min = '0';
    ri.max = String(CFG.combat.baseMax);
    ri.title = 'Max REPAIR.  Clear it to go back to Foundry or the default (' + CFG.combat.repairDefault + ').';
    ri.addEventListener('change', act(function (u) {
      if (!K.hasRepair(u)) return;
      K.setRepairMax(u, ri.value.trim() === '' ? 0 : clamp(Math.floor(Number(ri.value) || 0), 0, CFG.combat.baseMax));
    }));
    wr.appendChild(ri);
    P.repairBase = ri;
    P.repairBaseW = wr;
    rMax.appendChild(wr);
    rMax.appendChild(btn('RESET MAX', 'sm', act(function (u) {
      ['hp', 'heat', 'structure', 'stress'].forEach(function (k) { if (K.isBase(u, k)) K.setBase(u, k, 0); });
      if (K.hasRepair(u) && K.isBase(u, 'repair')) K.setRepairMax(u, 0);
      delete u.armor;
    })));
    P.baseHint = el('span', 'hint');
    rMax.appendChild(P.baseHint);
    box.appendChild(rMax);

    P.conds = {};
    C.conditionGroups.forEach(function (g) {
      var r2 = el('div', 'row wrap ap-conds');
      r2.appendChild(el('span', 'ap-k', g.label));
      g.items.forEach(function (c) {
        P.conds[c] = btn(c, 'sm cond', act(function (u) { setCond(u, c, !hasCond(u, c)); }));
        r2.appendChild(P.conds[c]);
      });
      box.appendChild(r2);
    });

    // AI: for auto chatter.  AUTO trusts Foundry (any item with the AI tag) and the roster's name.
    var rAi = el('div', 'row wrap ap-ai');
    rAi.appendChild(el('span', 'mini-k', 'AI'));
    P.aiMode = el('select');
    [['auto', 'AUTO'], ['on', 'HAS AI'], ['off', 'NO AI']].forEach(function (d) { var o = el('option', null, d[1]); o.value = d[0]; P.aiMode.appendChild(o); });
    P.aiName = el('input', 'ai-name');
    P.aiName.type = 'text';
    P.aiName.placeholder = 'AI name, like TESSA';
    // The setting is kept on the card, so it can be set before the card is linked to Foundry.
    function aiSet(u) {
      var v = { mode: P.aiMode.value, name: P.aiName.value.trim().toUpperCase() };
      if (v.mode === 'auto' && !v.name) delete u.ai; else u.ai = v;
      if (u.fkey && S().ai) delete S().ai[u.fkey];
    }
    P.aiMode.addEventListener('change', act(aiSet));
    P.aiName.addEventListener('change', act(aiSet));
    rAi.appendChild(P.aiMode);
    rAi.appendChild(P.aiName);
    P.aiReset = btn('RESET AI', 'sm', act(function (u) { delete u.ai; if (u.fkey && S().ai) delete S().ai[u.fkey]; }));
    rAi.appendChild(P.aiReset);
    P.aiSeen = el('span', 'hint ap-ai-seen');
    rAi.appendChild(P.aiSeen);
    box.appendChild(rAi);

    // Enemy only
    P.enemy = el('div', 'ap-enemy');
    var r3 = el('div', 'row wrap');
    P.lock = btn('LOCK ON', 'sm primary', act(function (u) {
      if (hasCond(u, 'LOCK ON')) setCond(u, 'LOCK ON', false);
      else { setCond(u, 'LOCK ON', true); if (S().combat.panoOnLock) K.panopticon(u, S().round); }
    }));
    r3.appendChild(P.lock);
    r3.appendChild(btn('PANOPTICON', 'sm', act(function (u) { K.panopticon(u, S().round); })));
    // Tier marker: shows as T# in the type line.  Pressing the lit one clears it back to the stat block's tier.
    P.tiers = [1, 2, 3].map(function (t) {
      var b = btn('T' + t, 'sm', act(function (u) { setTier(u, u.ftier === t ? 0 : t); }));
      r3.appendChild(b);
      return b;
    });
    P.levels = C.combat.levels.map(function (name, i) {
      var b = btn(name, 'sm', act(function (u) {
        if (i > u.reveal) K.stamp(u, S().round);   // a fresh scan stamps the numbers
        u.reveal = i;
      }));
      r3.appendChild(b);
      return b;
    });
    P.live = btn(L.live, 'sm', act(function (u) { u.live = !u.live; if (!u.live) K.stamp(u, S().round); }));
    r3.appendChild(P.live);
    r3.appendChild(btn('RE-STAMP', 'sm', act(function (u) { K.stamp(u, S().round); })));
    // DESTROYED on a linked enemy sets Down and Out in Foundry, Lancer's defeated marker.
    P.dead = btn(L.destroyed, 'sm danger', act(function (u) {
      u.destroyed = !u.destroyed;
      if (writes(u)) write(u, 'destroyed', { status: 'downandout', active: u.destroyed });
    }));
    r3.appendChild(P.dead);
    P.hide = btn('HIDE FROM TV', 'sm', act(function (u) { u.hidden = !u.hidden; }));
    r3.appendChild(P.hide);
    r3.appendChild(btn('DUPLICATE', 'sm', function () {
      var u = selected();
      if (!u || u.side !== 'enemy') return;
      sel = K.duplicate(S().combat, u).uid;
      api.commit();
    }));
    P.enemy.appendChild(r3);
    buildStatBlock(P.enemy);
    P.intel = el('input', 'intel');
    P.intel.type = 'text';
    P.intel.placeholder = 'INTEL: one revealed secret (pilot, mission, cargo).  Enter to send.';
    P.intel.addEventListener('change', act(function (u) { u.intel = P.intel.value.trim(); }));
    P.enemy.appendChild(P.intel);
    var ov = el('details', 'conds-pick');
    ov.appendChild(el('summary', null, 'FIELD OVERRIDES'));
    var ovRow = el('div', 'row wrap');
    P.ov = {};
    K.fields().forEach(function (f) {
      P.ov[f.k] = btn(f.label, 'sm ov', act(function (u) {
        var cur = u.ov[f.k];
        u.ov[f.k] = cur === 'show' ? 'hide' : cur === 'hide' ? undefined : 'show';
        if (!u.ov[f.k]) delete u.ov[f.k];
      }));
      ovRow.appendChild(P.ov[f.k]);
    });
    ov.appendChild(ovRow);
    ov.appendChild(el('p', 'hint', 'Tap to cycle: AUTO (by level), SHOW, HIDE.'));
    P.enemy.appendChild(ov);
    box.appendChild(P.enemy);
  }

  // The ADD LANCER picker: roster Lancers missing from the board first, then a blank one.
  var partySig = '';
  function drawPartyPick() {
    var box = $('cbAddPartyRef');
    if (!box) return;
    var on = {};
    S().combat.units.forEach(function (u) { if (u.side === 'party' && u.ref) on[u.ref] = true; });
    var missing = R.party.filter(function (P) { return !on[P.id]; });
    var sig = missing.map(function (P) { return P.id; }).join(',');
    if (sig === partySig && box.options.length) return;
    partySig = sig;
    box.textContent = '';
    missing.forEach(function (P) { var o = el('option', null, P.callsign + ' // ' + P.frame); o.value = P.id; box.appendChild(o); });
    var o = el('option', null, 'NEW LANCER (BLANK)'); o.value = ''; box.appendChild(o);
    o = el('option', null, 'DEPLOYABLE (TURRET, DRONE)'); o.value = '*deploy'; box.appendChild(o);
  }

  function drawPanel() {
    drawPartyPick();
    var u = selected();
    $('cbPanel').classList.toggle('none', !u);
    if (!u) { P.who.textContent = 'Click a row in the grid to pick a unit.'; return; }
    var isE = u.side === 'enemy';
    P.who.textContent = (isE ? 'ENEMY: ' : u.deploy ? 'DEPLOYABLE: ' : 'LANCER: ') + u.label;
    P.who.className = 'ap-who ' + u.side;
    P.name.title = isE ? 'Name on the TV' : 'Pilot callsign on the TV';
    if (document.activeElement !== P.name) P.name.value = u.label;
    P.mechW.hidden = P.nameReset.hidden = isE;
    if (!isE && document.activeElement !== P.mech) P.mech.value = K.frameText(u).split(' // ')[0];
    P.mech.classList.toggle('on', !!u.mech);
    P.name.classList.toggle('on', !isE && !!u.nameSet);
    P.linked.hidden = !(u.fkey && S().foundry.on);
    P.linked.textContent = writes(u) ? 'FOLLOWS FOUNDRY: changes here are sent to Foundry.'
      : 'FOLLOWS FOUNDRY: WRITE is OFF, so number changes here are replaced by Foundry within a few seconds.';
    P.acted.classList.toggle('on', !!u.acted);
    P.mito.classList.toggle('on', !!u.mitosis);
    var m = maxes(u);
    Object.keys(P.steps).forEach(function (k) { P.steps[k].textContent = u[k] + '/' + m[k]; });
    P.elev.textContent = K.elev(u);
    P.armor.textContent = K.armor(u) + (K.isArmorSet(u) ? '*' : '');
    Object.keys(P.proto).forEach(function (k) { P.proto[k].classList.toggle('on', K.proto(u) === k); });
    P.temp.textContent = u.overshield || 0;
    var rp = K.hasRepair(u);
    P.repairW.hidden = P.repairBaseW.hidden = !rp;
    if (rp) {
      P.repair.textContent = K.repair(u) + '/' + K.repairMax(u);
      if (document.activeElement !== P.repairBase) P.repairBase.value = K.repairMax(u);
      P.repairBase.classList.toggle('on', K.isBase(u, 'repair'));
    }
    // Deployables: HP and elevation only.
    var dep = !!u.deploy;
    ['heat', 'structure', 'stress'].forEach(function (k) { P.stepW[k].hidden = dep; P.baseW[k].hidden = dep; });
    P.acted.hidden = P.mito.hidden = dep;
    if (dep) P.mechW.hidden = true;
    Object.keys(P.base).forEach(function (k) {
      if (document.activeElement !== P.base[k]) P.base[k].value = m[k];
      P.base[k].classList.toggle('on', K.isBase(u, k));
    });
    P.baseHint.textContent = ['hp', 'heat', 'structure', 'stress', 'repair'].some(function (k) { return K.isBase(u, k); }) || K.isArmorSet(u)
      ? '* = your own number (max or armor).  It wins over the roster and Foundry until you RESET MAX.'
      : 'Type a new max and press Enter.';
    var fc = u.fcond || [];
    C.conditions.forEach(function (c) {
      P.conds[c].classList.toggle('on', hasCond(u, c));
      P.conds[c].classList.toggle('from-foundry', fc.indexOf(c) !== -1);
    });
    drawAi(u);
    P.enemy.hidden = !isE;
    if (!isE) return;
    P.tiers.forEach(function (b, i) { b.classList.toggle('on', u.ftier === i + 1); });
    var locked = hasCond(u, 'LOCK ON');
    P.lock.textContent = locked ? 'CONSUME LOCK ON' : 'LOCK ON';
    P.lock.classList.toggle('on', locked);
    P.levels.forEach(function (b, i) { b.classList.toggle('on', u.reveal === i); });
    P.live.classList.toggle('on', !!u.live);
    P.live.textContent = L.live + (u.live ? ': ON' : ': OFF' + (u.snap ? ' (' + L.asOf + u.snap.round + ')' : ''));
    P.dead.classList.toggle('on', !!u.destroyed);
    P.hide.classList.toggle('on', !!u.hidden);
    if (document.activeElement !== P.intel) P.intel.value = u.intel || '';
    drawStatBlock(u);
    K.fields().forEach(function (f) {
      var o = u.ov[f.k];
      P.ov[f.k].textContent = f.label + (o === 'show' ? ': SHOW' : o === 'hide' ? ': HIDE' : '');
      P.ov[f.k].classList.toggle('on', o === 'show');
      P.ov[f.k].classList.toggle('off', o === 'hide');
    });
  }

  // The AI row: the GM's setting for this Foundry unit, and what Foundry found on the sheet.
  function drawAi(u) {
    var on = !!u.fkey, set = u.ai || (on && (S().ai || {})[u.fkey]) || {};
    P.aiMode.value = set.mode || 'auto';
    var rp = null;
    if (u.side === 'party') R.party.forEach(function (x) { if (x.id === u.ref) rp = x; });
    if (document.activeElement !== P.aiName) P.aiName.value = set.name || '';
    P.aiName.classList.toggle('on', !!set.name);
    P.aiName.placeholder = rp && rp.ai ? rp.ai + ' (from the roster)' : 'AI name, like TESSA';
    var c = null;
    ((feed && feed.combatants) || []).forEach(function (x) { if (x.key === u.fkey) c = x; });
    var found = !on ? '' : !c || !('ai' in c) ? '  Foundry: not heard yet.' : c.ai ? '  Foundry found: ' + c.ai + '.' : '  Foundry found no AI.';
    P.aiSeen.textContent = (P.aiMode.value === 'off' ? 'No AI lines for this unit.'
      : set.name ? 'Speaks as ' + set.name + '.'
      : rp && rp.ai ? 'Speaks as ' + rp.ai + ' (roster).'
      : 'AUTO: uses the AI Foundry finds on the sheet.') + found + (on ? '' : '  Auto chatter runs once the card follows Foundry.');
  }

  // Up and down arrows move the selection when you're not typing.
  function onKey(ev) {
    if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
    var t = document.activeElement && document.activeElement.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
    var list = ordered(), i = -1;
    list.forEach(function (u, n) { if (u.uid === sel) i = n; });
    if (!list.length) return;
    i = ev.key === 'ArrowDown' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1);
    sel = list[i].uid;
    ev.preventDefault();
    OMS.combatControl.draw();
  }

  // The pages can only hear Foundry when Foundry serves them (same address as the GM's Foundry tab).
  var onFoundry = /\/modules\/omnishark\//.test(location.pathname);
  var foundryUrl = 'http://localhost:30000/modules/omnishark/control.html';

  function feedState() {
    if (!onFoundry) return 'away';
    if (!feed) return 'none';
    if ((Date.now() - feedAt) / 1000 > CFG.foundry.staleSeconds) return 'lost';
    return 'ok';
  }

  function say(st, cls, text, link) {
    st.textContent = text;
    st.className = 'hint ' + cls;
    if (link) {
      st.appendChild(document.createTextNode('  '));
      var a = el('a', null, link);
      a.href = link;
      st.appendChild(a);
    }
  }

  function drawFeed() {
    var s = S(), on = s.foundry.on, st = $('cbFoundryStatus'), fs = feedState();
    $('cbFoundry').textContent = 'FOUNDRY FEED: ' + (on ? 'ON' : 'OFF (all by hand)');
    $('cbFoundry').classList.toggle('on', on);
    $('cbConnect').disabled = fs !== 'ok';
    var wr = s.foundry.write !== false;
    $('cbWrite').textContent = 'WRITE TO FOUNDRY: ' + (wr ? 'ON' : 'OFF');
    $('cbWrite').classList.toggle('on', wr && on);
    $('cbWrite').hidden = fs === 'away';
    if (fs === 'away') say(st, 'bad', 'FOUNDRY: OFF.  This copy of the page can\'t reach Foundry.  For Foundry, open this one in the same browser as your Foundry GM tab:', foundryUrl);
    else if (fs === 'none') say(st, 'bad', 'FOUNDRY: NOT HEARD.  Check: Foundry is open in this same browser, you are logged in as Gamemaster there, and OMNISHARK Bridge is ticked in Manage Modules.  Foundry pops up "OMNISHARK bridge is on" when it loads.');
    else if (fs === 'lost') say(st, 'bad', 'FOUNDRY: LOST (last heard ' + Math.round((Date.now() - feedAt) / 1000) + 's ago).  Is the Foundry GM tab still open?');
    else {
      var linked = s.combat.units.filter(function (u) { return u.fkey; }).length;
      say(st, on ? 'ok' : '', 'FOUNDRY: CONNECTED.  ' + feed.combatants.length + ' mechs and NPCs on the scene' +
        (feed.inCombat ? ', round ' + feed.round : ', no combat started') + '.  ' + linked + ' of ' + s.combat.units.length + ' cards follow Foundry' +
        (on ? '.' : ', but the feed is OFF.') + (feed.combatants.length && !linked ? '  Press CONNECT TO FOUNDRY.' : ''));
    }
    // One chip per card: green for the party, red for enemies.  Solid = following Foundry right now.
    var box = $('cbFoundryLinks'), byKey = {};
    ((feed && feed.combatants) || []).forEach(function (c) { byKey[c.key] = c; });
    box.textContent = '';
    if (fs === 'away') return;
    s.combat.units.forEach(function (u) {
      var c = u.fkey && byKey[u.fkey], ok = !!(c && on && fs === 'ok');
      var t = u.label + (!u.fkey ? ': BY HAND' : c ? ' = ' + c.name : ': NOT ON THE SCENE');
      box.appendChild(el('span', 'fd-link ' + u.side + (ok ? ' ok' : '') + (u.fkey && !c ? ' miss' : ''), t));
    });
  }

  function connect() {
    var fs = feedState();
    if (fs === 'away') { window.alert('This copy of the control page can\'t reach Foundry.  Open ' + foundryUrl + ' in the same browser as your Foundry GM tab.'); return; }
    if (fs !== 'ok') { window.alert('Foundry isn\'t talking to this page yet.  See the red line under the button.'); return; }
    if (!feed.combatants.length) { window.alert('Foundry is connected, but the scene you have open in Foundry has no visible mechs or NPCs.'); return; }
    if (!window.confirm('This will reset all players and enemies to match Foundry (' + feed.combatants.length + ' on the scene).  Continue?')) return;
    var s = S();
    s.foundry.on = true;
    var n = OMS.foundry.connect(s, feed);
    api.commit();
    OMS.sync.send('foundry-linked', { cards: n });
  }

  OMS.combatControl = {
    // A snapshot from the Foundry bridge.  Merge it, and publish only if the TV would change.
    feed: function (snap) {
      feed = snap;
      feedAt = Date.now();
      feedSig = snap.combatants.map(function (c) { return c.key + '=' + c.name; }).join(',');
      if (OMS.foundry.apply(S(), snap, held)) api.commit(); else { this.draw(); }
    },

    init: function (a) {
      api = a;
      // v0.34.0: LIVE on became the default.  Turn it on once for enemies already on a saved board.
      var cb0 = S().combat;
      if (CFG.combat.liveDefault && !cb0.liveDefaulted) {
        cb0.units.forEach(function (u) { if (u.side === 'enemy') u.live = true; });
        cb0.liveDefaulted = true;
      }
      R.encounters.forEach(function (enc) {
        $('cbEncs').appendChild(btn('LOAD ' + enc.name, 'enc-btn', function () {
          var cb = S().combat;
          if (cb.units.some(function (u) { return u.side === 'enemy'; }) && !window.confirm('Replace the enemies on the board with ' + enc.name + '?')) return;
          K.loadEncounter(cb, enc.id);
          S().round = CFG.session.startRound;
          S().screen = 'combat';
          api.commit();
        }));
      });
      $('cbNewRound').addEventListener('click', function () {
        var s = S();
        s.round += 1;
        K.newRound(s.combat);
        api.commit();
      });
      $('cbRoundDown').addEventListener('click', function () { var s = S(); s.round = Math.max(1, s.round - 1); api.commit(); });
      var hr = $('cbGridHead');
      COLS.forEach(function (c) { hr.appendChild(el('th', null, c)); });
      buildPanel();
      document.addEventListener('keydown', onKey);
      $('cbConnect').addEventListener('click', connect);
      $('cbWrite').addEventListener('click', function () { var f = S().foundry; f.write = f.write === false; api.commit(); });
      $('cbFoundry').addEventListener('click', function () {
        var s = S();
        s.foundry.on = !s.foundry.on;
        if (!s.foundry.on) s.combat.units.forEach(function (u) { u.active = false; u.fcond = []; });
        else if (feed) OMS.foundry.apply(s, feed);
        api.commit();
      });
      setInterval(drawFeed, 1000);
      $('cbSys').addEventListener('click', function () { var cb = S().combat; cb.showSys = !cb.showSys; api.commit(); });
      $('cbPano').addEventListener('change', function () { S().combat.panoOnLock = $('cbPano').checked; api.commit(); });

      Object.keys(R.enemies).forEach(function (k) {
        var o = el('option', null, R.enemies[k].cls + ' // ' + R.enemies[k].template);
        o.value = k;
        $('cbAddRef').appendChild(o);
      });
      $('cbAdd').addEventListener('click', function () {
        var cb = S().combat, n = cb.units.filter(function (u) { return u.side === 'enemy'; }).length + 1;
        var ref = $('cbAddRef').value;
        K.addEnemy(cb, ref, 'P' + n);
        api.commit();
      });

      // ADD LANCER: roster Lancers not on the board, or a blank one.
      $('cbAddParty').addEventListener('click', function () {
        var u = K.addParty(S().combat, $('cbAddPartyRef').value);
        sel = u.uid;
        api.commit();
      });

      // Clocks: show toggles and steppers
      C.clocks.forEach(function (def) {
        var w = el('div', 'ck-ctl');
        var show = btn(def.label, 'sm', function () { var cb = S().combat; cb.show[def.id] = !cb.show[def.id]; api.commit(); });
        show.setAttribute('data-clock', def.id);
        w.appendChild(show);
        var out = el('output');
        out.setAttribute('data-clock-out', def.id);
        function step(by) {
          var s = S();
          if (def.kind === 'locks') s.locksDone = clamp(s.locksDone + by, 0, CFG.session.locksTotal);
          else if (def.kind === 'counter') { var c = CFG.session.counters[def.counter]; s.counters[def.counter] = clamp(s.counters[def.counter] + by, c.min, c.max); }
          else s.clocks[def.id] = clamp((s.clocks[def.id] || 0) + by, 0, CFG.session.clocks[def.id].segments);
          api.commit();
        }
        w.appendChild(btn('-', 'sm', function () { step(-1); }));
        w.appendChild(out);
        w.appendChild(btn('+', 'sm', function () { step(1); }));
        $('cbClockCtl').appendChild(w);
      });
    },

    draw: function () {
      var s = S(), cb = s.combat;
      drawFeed();
      $('cbRoundOut').textContent = s.round;
      $('cbSys').textContent = 'SYS + SHIP LOG ON HUD: ' + (cb.showSys ? 'SHOWN' : 'HIDDEN');
      $('cbSys').classList.toggle('on', cb.showSys);
      $('cbPano').checked = !!cb.panoOnLock;
      C.clocks.forEach(function (def) {
        document.querySelector('[data-clock="' + def.id + '"]').classList.toggle('on', !!cb.show[def.id]);
        var o = document.querySelector('[data-clock-out="' + def.id + '"]');
        o.textContent = def.kind === 'locks' ? s.locksDone + '/' + CFG.session.locksTotal
          : def.kind === 'counter' ? String(s.counters[def.counter])
          : (s.clocks[def.id] || 0) + '/' + CFG.session.clocks[def.id].segments;
      });
      // Rebuild the grid rows only when the set of units changes, so an open FOUNDRY picker isn't interrupted.
      var list = ordered();
      if (!selected() && list.length) sel = list[0].uid;
      var sig = list.map(function (u) { return u.uid; }).join(',');
      if (sig !== rowSig) {
        rowSig = sig;
        rows = {};
        var body = $('cbGrid');
        body.textContent = '';
        list.forEach(function (u) { rows[u.uid] = buildGridRow(u); body.appendChild(rows[u.uid].node); });
      }
      list.forEach(function (u) { rows[u.uid].update(u); });
      drawPanel();
    }
  };
})();
