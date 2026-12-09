/* OMNISHARK combat helpers, shared by the control page and the TV.
   A unit is one card: a Lancer or an enemy.  Everything about it lives in state.combat.units. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};
  var R = OMS.ROSTER, C = OMS.CONTENT;

  function partyUnit(p) {
    return { uid: p.id, side: 'party', ref: p.id, label: p.callsign, acted: false,
      hp: p.hp, heat: 0, structure: p.structure, stress: p.stress, cond: [], mitosis: false };
  }

  function enemyUnit(e, n) {
    var d = R.enemies[e.ref];
    return { uid: 'e' + n + '-' + e.ref, side: 'enemy', ref: e.ref, label: e.label || d.cls, acted: false,
      destroyed: !!e.destroyed, hidden: false,
      hp: d.stats.hp, heat: 0, structure: d.stats.structure, stress: d.stats.stress,
      cond: (e.cond || []).slice(), mitosis: false,
      reveal: 0, live: !!OMS.CONFIG.combat.liveDefault, snap: null, intel: '', ov: {} };
  }

  var UNKNOWN = { cls: 'UNKNOWN', template: '', tier: '?', faction: 'pirate',
    stats: { hp: 0, armor: 0, structure: 0, stress: 0, evasion: 0, edef: 0, speed: 0, sensors: 0, save: 0, heatcap: 0 },
    skills: [0, 0, 0, 0], weapons: [], systems: [] };

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  OMS.combat = {
    defaultCombat: function () {
      return { encounterId: null, units: R.party.map(partyUnit), nextId: 1,
        showSys: false, panoOnLock: false, show: { locks: false, mines: false, clock1: false, clock2: false } };
    },

    // Swap in an encounter's enemies.  The Lancers keep their current numbers.
    loadEncounter: function (cb, id) {
      var enc = byId(R.encounters, id);
      if (!enc) return;
      cb.encounterId = id;
      cb.fromFoundry = false;
      cb.actSeq = 0;
      cb.units = cb.units.filter(function (u) { return u.side === 'party'; });
      cb.units.forEach(function (u) { u.acted = false; });
      enc.enemies.forEach(function (e) { cb.units.push(enemyUnit(e, cb.nextId++)); });
      Object.keys(cb.show).forEach(function (k) { cb.show[k] = enc.clocks.indexOf(k) !== -1; });
    },

    // Add a Lancer by hand: one from the roster (ref), or a blank one (ref '') the GM fills in
    // with the name, MECH, and MAX boxes.
    addParty: function (cb, ref) {
      var P = byId(R.party, ref), u;
      if (ref === '*deploy') {
        // A player deployable (turret, drone): HP and elevation, no heat, structure, or stress, never takes a turn.
        var T = OMS.CONFIG.combat.newDeployable, n = cb.units.filter(function (x) { return x.deploy; }).length + 1;
        u = { uid: 'd' + cb.nextId++, side: 'party', deploy: true, ref: '', label: T.label + ' ' + n, acted: false,
          hp: T.hp, heat: 0, structure: 0, stress: 0, cond: [], mitosis: false, nameSet: true, base: { hp: T.hp } };
      } else if (P) { u = partyUnit(P); u.uid = 'p' + cb.nextId++ + '-' + P.id; }
      else {
        var D = OMS.CONFIG.combat.newLancer;
        u = { uid: 'p' + cb.nextId++, side: 'party', ref: '', label: D.label, acted: false,
          hp: D.hp, heat: 0, structure: D.structure, stress: D.stress, cond: [], mitosis: false, nameSet: true,
          base: { hp: D.hp, heat: D.heatcap, structure: D.structure, stress: D.stress } };
      }
      cb.units.push(u);
      return u;
    },

    addEnemy: function (cb, ref, label) {
      cb.units.push(enemyUnit({ ref: ref, label: label }, cb.nextId++));
    },

    // DUPLICATE: a fresh copy of an enemy already on the board, placed right after it.  Keeps everything typed
    // by hand (name, stat block, max values, armor, tier, AI, field overrides) and starts at full HP, no heat,
    // no conditions, not acted, not scanned, and not linked to Foundry.  The name gets the next free number.
    duplicate: function (cb, u) {
      var c = JSON.parse(JSON.stringify(u)), used = {};
      cb.units.forEach(function (x) { used[x.label] = true; });
      var m = /^(.*?)(\s*)(\d+)$/.exec(u.label), base = m ? m[1] : u.label, sep = m ? m[2] : ' ', n = m ? Number(m[3]) + 1 : 2;
      while (used[base + sep + n]) n++;
      c.label = base + sep + n;
      c.uid = 'e' + cb.nextId++ + '-' + (u.ref || 'copy');
      ['fkey', 'fcond', 'snap', 'actOrder', 'overshield', 'intel'].forEach(function (k) { delete c[k]; });
      c.acted = c.active = c.destroyed = c.hidden = false;
      c.cond = [];
      c.mitosis = false;
      c.reveal = 0;
      c.live = !!OMS.CONFIG.combat.liveDefault;
      var mx = this.maxes(c);
      c.hp = mx.hp; c.heat = 0; c.structure = mx.structure; c.stress = mx.stress;
      // Goes after the last card of the same name family, so copies stay in number order.
      var at = cb.units.indexOf(u);
      cb.units.forEach(function (x, i) {
        var mm = /^(.*?)(\s*)(\d+)$/.exec(x.label);
        if (i > at && x.side === 'enemy' && (x.label === base || (mm && mm[1] === base))) at = i;
      });
      cb.units.splice(at + 1, 0, c);
      return c;
    },

    // Stat blocks.  The roster wins.  A card made from Foundry that the roster doesn't know uses what Foundry sent.
    // Tier shown for an enemy: Foundry's tier marker (or the GM's T# button) wins over the stat block.
    tier: function (u) { return u.ftier || this.enemyData(u).tier; },

    // The GM's own stat block edits (u.sb, typed on the control page) sit on top of the roster or Foundry block.
    enemyData: function (u) {
      var b = R.enemies[u.ref] || u.data || UNKNOWN, o = u.sb;
      if (!o) return b;
      return { cls: o.cls || b.cls, template: o.template || b.template, tier: b.tier, size: b.size, faction: b.faction,
        stats: Object.assign({}, b.stats, o.stats || {}), skills: o.skills || b.skills,
        weapons: o.weapons || b.weapons || [], systems: o.systems || b.systems || [] };
    },

    // Set (or clear, with null) one of the GM's stat block edits.  part: cls, template, skills, weapons, systems,
    // or a stat name (evasion, edef, speed, sensors, save).
    setStat: function (u, part, v) {
      var stat = ['cls', 'template', 'skills', 'weapons', 'systems'].indexOf(part) === -1;
      u.sb = u.sb || {};
      if (stat) {
        u.sb.stats = u.sb.stats || {};
        if (v === null) delete u.sb.stats[part]; else u.sb.stats[part] = v;
        if (!Object.keys(u.sb.stats).length) delete u.sb.stats;
      } else if (v === null) delete u.sb[part];
      else u.sb[part] = v;
      if (!Object.keys(u.sb).length) delete u.sb;
    },
    isStatSet: function (u, part) {
      var o = u.sb;
      if (!o) return false;
      return part in o || !!(o.stats && part in o.stats);
    },

    // Max values for a card.  The GM's own max (u.base, set on the control page) wins, then Foundry's numbers
    // when the unit is linked (js/foundry-feed.js), then the roster.
    maxes: function (u) {
      var m = u.max || {}, g = u.base || {}, b;
      if (u.side === 'party') { var P = this.partyData(u); b = { hp: P.hp, heat: P.heatcap, structure: P.structure, stress: P.stress }; }
      else { var D = this.enemyData(u); b = { hp: D.stats.hp, heat: D.stats.heatcap, structure: D.stats.structure, stress: D.stats.stress }; }
      ['hp', 'heat', 'structure', 'stress'].forEach(function (k) { if (m[k] > 0) b[k] = m[k]; if (g[k] > 0) b[k] = g[k]; });
      return b;
    },

    // Elevation: the GM's number, kept on the card (never sent to Foundry).  Shown as "EL: n" on the TV card.
    elev: function (u) { var E = OMS.CONFIG.combat; return Math.max(E.elevMin, Math.min(E.elevMax, u.elev || E.elevDefault)); },

    // The P (protocol) light: green, yellow, red, or off.  The GM's call per unit, never sent to Foundry.
    proto: function (u) { return u.proto || OMS.CONFIG.combat.protoDefault; },

    // Armor: the GM's own number (u.armor) wins, then the stat block (enemies) or 0 (Lancers).
    // Never sent to Foundry: Lancer works armor out from the frame and gear.
    armor: function (u) {
      if (typeof u.armor === 'number') return u.armor;
      return u.side === 'enemy' ? (Number(this.enemyData(u).stats.armor) || 0) : 0;
    },
    isArmorSet: function (u) { return typeof u.armor === 'number'; },

    // Repair cap: player Lancers only (never enemies or deployables).  Max = the GM's MAX (u.base.repair),
    // then Foundry's (u.max.repair), then the config default.  u.repair = current; unset means full.
    hasRepair: function (u) { return u.side === 'party' && !u.deploy; },
    repairMax: function (u) {
      var g = u.base || {}, m = u.max || {};
      return g.repair > 0 ? g.repair : m.repair > 0 ? m.repair : OMS.CONFIG.combat.repairDefault;
    },
    repair: function (u) {
      var mx = this.repairMax(u);
      return typeof u.repair === 'number' ? Math.max(0, Math.min(mx, u.repair)) : mx;
    },
    setRepairMax: function (u, n) {
      var old = this.repairMax(u), cur = this.repair(u);
      n = Math.floor(Number(n) || 0);
      if (n > 0) { u.base = u.base || {}; u.base.repair = n; }
      else if (u.base) { delete u.base.repair; if (!Object.keys(u.base).length) delete u.base; }
      var now = this.repairMax(u);
      u.repair = cur === old ? now : Math.min(cur, now);
    },

    // Is this max the GM's own number (not the roster's or Foundry's)?
    isBase: function (u, k) { return !!(u.base && u.base[k] > 0); },

    // Set or clear (n = 0 or blank) the GM's own max.  A value that sat at the old max moves to the new one,
    // and a value above the new max comes down to it.
    setBase: function (u, k, n) {
      var old = this.maxes(u)[k];
      n = Math.floor(Number(n) || 0);
      if (n > 0) { u.base = u.base || {}; u.base[k] = n; }
      else if (u.base) { delete u.base[k]; if (!Object.keys(u.base).length) delete u.base; }
      var now = this.maxes(u)[k];
      if (u[k] === old || u[k] > now) u[k] = now;
      // A frozen TV snapshot (LIVE off) gets the same fix, so the TV never shows the old max's numbers.
      if (u.snap && typeof u.snap[k] === 'number' && (u.snap[k] === old || u.snap[k] > now)) u.snap[k] = now;
    },

    // Conditions to draw: the GM's, plus any the Foundry feed reports.
    conditions: function (u) {
      var out = u.cond.slice();
      (u.fcond || []).forEach(function (c) { if (out.indexOf(c) === -1) out.push(c); });
      return out;
    },
    partyData: function (u) {
      var P = byId(R.party, u.ref), m = u.max || {};
      return P || { id: '', callsign: u.label, frame: u.frame || '', hp: m.hp || 0, heatcap: m.heat || 0, structure: m.structure || 0, stress: m.stress || 0 };
    },
    // The frame line for a party card: MECH NAME // FRAME.  The GM's own mech name (u.mech) replaces the first part.
    frameText: function (u) {
      var f = u.frame || this.partyData(u).frame || '';
      if (!u.mech) return f;
      var i = f.indexOf(' // ');
      return u.mech + (i === -1 ? (f ? ' // ' + f : '') : f.slice(i));
    },
    // The roster's callsign for a party card, or '' when the roster doesn't know it.
    rosterName: function (u) { var P = byId(R.party, u.ref); return P ? P.callsign : ''; },
    encounter: function (id) { return byId(R.encounters, id); },

    // ACTED, with the order units acted in this round (ACTED #1, #2...).
    markActed: function (cb, u, v) {
      if (v && !u.acted) { cb.actSeq = (cb.actSeq || 0) + 1; u.actOrder = cb.actSeq; }
      if (!v) delete u.actOrder;
      u.acted = !!v;
      if (!cb.units.some(function (x) { return x.acted; })) cb.actSeq = 0;
    },
    newRound: function (cb) {
      cb.units.forEach(function (u) { u.acted = false; delete u.actOrder; });
      cb.actSeq = 0;
    },

    // Take a snapshot of the numbers that change in play, stamped with the round.
    stamp: function (u, round) { u.snap = { hp: u.hp, overshield: u.overshield || 0, heat: u.heat, structure: u.structure, round: round }; },

    // TEMP HP (Lancer overshield) the TV shows: live, or from the snapshot when LIVE is off.
    temp: function (u) { var src = (u.side === 'enemy' && !u.live && u.snap) ? u.snap : u; return src.overshield || 0; },

    // The Lock On condition only.  Any pilot can do this.
    lockOn: function (u) {
      if (u.cond.indexOf('LOCK ON') === -1) u.cond.push('LOCK ON');
    },

    // Spotter rank 2 (Panopticon): at least LOCKED, with a fresh snapshot of the numbers.
    panopticon: function (u, round) {
      if (u.reveal < 1) u.reveal = 1;
      this.stamp(u, round);
    },

    // Lock On is consumed by an attack.  Clearing it drops only the condition: the reveal and snapshot stay.
    clearLock: function (u) {
      u.cond = u.cond.filter(function (c) { return c !== 'LOCK ON'; });
    },

    // Is this field on the TV for this enemy?  An override wins, then LIVE, then the reveal level.
    visible: function (u, f) {
      var o = u.ov && u.ov[f.k];
      if (o === 'show') return true;
      if (o === 'hide') return false;
      if (f.dyn && u.live) return true;
      return u.reveal >= f.lvl;
    },

    // What the TV shows for a field: { text, stamp } where stamp is the round of a snapshot, or null when live or fixed.
    value: function (u, f) {
      var d = this.enemyData(u);
      if (f.dyn) {
        var src = (!u.live && u.snap) ? u.snap : u;
        var mx = this.maxes(u), max = mx[f.k];
        return { text: src[f.k] + '/' + max, stamp: (!u.live && u.snap) ? u.snap.round : null };
      }
      if (f.k === 'skills') return { text: d.skills.map(function (n) { return (n > 0 ? '+' : '') + n; }).join(' '), stamp: null };
      if (f.k === 'weapons' || f.k === 'systems') return { text: (d[f.k] || []).join('  //  ') || '-', stamp: null };
      if (f.k === 'armor') return { text: String(this.armor(u)), stamp: null };
      return { text: String(d.stats[f.k]), stamp: null };
    },

    fields: function () { return C.enemyFields; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
