/* OMNISHARK Foundry feed, control side.  Merges a snapshot from the Foundry bridge (foundry/bridge.js)
   into state.combat.  The control page still owns the state: the TV never hears from Foundry directly.

   Each unit can be linked to one Foundry combatant by u.fkey:
     missing   = AUTO: link to the first good match by name the next time a snapshot arrives
     ''        = NONE: hand-driven, Foundry never touches it
     'a:...'   = a linked actor (player mechs), stays linked across scenes
     't:...'   = one token (enemies)
   A linked unit takes HP, heat, structure, stress, max values (unless the GM set their own MAX), ACTED, the active turn, and conditions
   from Foundry.  Reveal levels, snapshots, LIVE, intel, and overrides stay with the GM. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};
  var C = OMS.CONTENT;

  function norm(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function words(s) { return ' ' + norm(s) + ' '; }

  // Does Foundry word sequence h appear in the combatant's token name or actor name?
  function has(c, h) {
    h = ' ' + norm(h) + ' ';
    return h.length > 2 && (words(c.name).indexOf(h) !== -1 || words(c.actor).indexOf(h) !== -1);
  }

  // A player's mech: owned by a player, or (older bridge) a friendly mech.
  function isParty(c) { return c.side === 'party' || (c.side === 'friendly' && c.type === 'mech'); }

  // How well does Foundry combatant c match OMNISHARK unit u?  0 = not at all.
  function score(u, c) {
    var i, hints;
    if (u.side === 'party') {
      if (!isParty(c)) return 0;
      var P = OMS.combat.partyData(u);
      hints = (P && P.foundry) || [];
      for (i = 0; i < hints.length; i++) if (has(c, hints[i])) return c.type === 'mech' ? 3 : 2;   // a mech beats its pilot
      return 0;
    }
    if (isParty(c)) return 0;
    if (norm(c.name) === norm(u.label)) return 4;
    var D = OMS.ROSTER.enemies[u.ref];
    hints = (D && D.foundry) || [];
    for (i = 0; i < hints.length; i++) if (has(c, hints[i])) return 2;
    return D && has(c, D.cls) ? 1 : 0;
  }

  function conditions(statuses) {
    var map = C.foundryConditions || {}, out = [];
    (statuses || []).forEach(function (id) { var n = map[id]; if (n && out.indexOf(n) === -1) out.push(n); });
    return out;
  }

  // Foundry's stat block for an enemy card the roster doesn't know.  The color follows the disposition.
  function enemyBlock(c) {
    var d = c.data, b = {};
    for (var k in d) b[k] = d[k];
    b.cls = norm(d.cls);
    b.template = norm(d.template);
    b.faction = c.side === 'hostile' ? 'pirate' : 'merc';
    return b;
  }

  OMS.foundry = {
    isParty: isParty,

    // Link every AUTO unit to an unclaimed match.  The best matches go first, so the exact name
    // "Seeder T2" wins over a card that only shares the class SEEDER.  Units that find nothing stay AUTO.
    autoLink: function (units, combatants) {
      var claimed = {}, taken = {}, pairs = [];
      units.forEach(function (u) { if (u.fkey) claimed[u.fkey] = true; });
      units.forEach(function (u, ui) {
        if ('fkey' in u) return;
        combatants.forEach(function (c, ci) {
          var sc = claimed[c.key] ? 0 : score(u, c);
          if (sc > 0) pairs.push({ u: u, c: c, s: sc, o: ui * 1000 + ci });
        });
      });
      pairs.sort(function (x, y) { return (y.s - x.s) || (x.o - y.o); });
      pairs.forEach(function (p) {
        if (taken[p.u.uid] || claimed[p.c.key]) return;
        p.u.fkey = p.c.key;
        taken[p.u.uid] = true;
        claimed[p.c.key] = true;
      });
    },

    // Merge one snapshot.  Returns true when anything the TV draws changed.
    // held(u, field), optional: true while the control page is waiting for Foundry to take a change it sent.
    apply: function (state, snap, held) {
      var keep = held || function () { return false; };
      if (!state.foundry || !state.foundry.on || !snap || !snap.combatants) return false;
      var cb = state.combat, before = JSON.stringify([cb.units, state.round]);
      var byKey = {};
      snap.combatants.forEach(function (c) { byKey[c.key] = c; });
      this.autoLink(cb.units, snap.combatants);
      cb.units.forEach(function (u) {
        if (!u.fkey) { if (u.active) u.active = false; return; }
        var c = byKey[u.fkey];
        if (!c) {
          // Gone from the tracker, or hidden by the GM: a linked enemy leaves the TV until it is back.
          u.active = false;
          if (u.side === 'enemy' && snap.inCombat) u.hidden = true;
          return;
        }
        var m = u.max || {};
        ['hp', 'heat', 'structure', 'stress'].forEach(function (k) {
          if (!c[k]) return;
          m[k] = c[k].max;
          if (!keep(u, k)) u[k] = c[k].value;
        });
        // Repairs: Lancers only.  An older bridge doesn't send them, and then the GM's numbers stay.
        if (c.repairs && c.repairs.max > 0 && u.side === 'party' && !u.deploy) {
          m.repair = c.repairs.max;
          if (!keep(u, 'repair')) u.repair = c.repairs.value;
        }
        u.max = m;
        // Overshield = TEMP HP.  An older bridge doesn't send it, and then the GM's number stays.
        if (c.overshield && !keep(u, 'overshield')) u.overshield = c.overshield.value;
        var tracked = c.inTracker !== false && snap.inCombat;
        u.active = !!c.active && tracked;
        if (c.act && tracked && !keep(u, 'acted')) OMS.combat.markActed(cb, u, c.act.value <= 0 && !u.active);
        if (!keep(u, 'cond')) u.fcond = conditions(c.statuses);
        if (u.side === 'enemy' && !keep(u, 'tier')) {
          var tier = 0;
          (c.statuses || []).forEach(function (id) { if (C.foundryTiers && C.foundryTiers[id]) tier = C.foundryTiers[id]; });
          if (tier) u.ftier = tier; else delete u.ftier;
        }
        if (u.side === 'party' && c.frame) u.frame = norm(c.actor) + ' // ' + norm(c.frame);
        if (u.side === 'enemy') {
          if (!keep(u, 'destroyed')) u.destroyed = !!c.defeated;
          u.hidden = false;
          if (c.data && !OMS.ROSTER.enemies[u.ref]) u.data = enemyBlock(c);
        }
      });
      if (snap.inCombat && snap.round > 0) state.round = snap.round;
      return JSON.stringify([cb.units, state.round]) !== before;
    },

    // CONNECT TO FOUNDRY: throw away the cards on the board and make one for every mech and NPC
    // Foundry sent, each linked from the start.  Party cards keep their roster callsign when the name matches.
    connect: function (state, snap) {
      var R = OMS.ROSTER, cb = state.combat, units = [], used = {}, bases = {};
      // The GM's own max values and names on party cards survive the rebuild.
      cb.units.forEach(function (u) {
        if (u.side !== 'party' || !u.ref) return;
        bases[u.ref] = { base: u.base, mech: u.mech, ai: u.ai, elev: u.elev, proto: u.proto, armor: u.armor, label: u.nameSet ? u.label : null };
      });
      function uniq(label) {
        var l = label, i = 2;
        while (used[l]) l = label + ' ' + i++;
        used[l] = true;
        return l;
      }
      snap.combatants.forEach(function (c) {
        var party = isParty(c), best = null, bestScore = 0, u;
        if (party) {
          R.party.forEach(function (P) {
            var s = score({ side: 'party', ref: P.id }, c);
            if (s > bestScore && !used['#' + P.id]) { best = P; bestScore = s; }
          });
          if (best) used['#' + best.id] = true;
          u = { uid: 'f' + cb.nextId++, side: 'party', ref: best ? best.id : '', label: uniq(best ? best.callsign : norm(c.name)),
            acted: false, hp: 0, heat: 0, structure: 0, stress: 0, cond: [], mitosis: false };
        } else {
          Object.keys(R.enemies).forEach(function (k) {
            var s = score({ side: 'enemy', ref: k, label: '' }, c);
            if (s > bestScore) { best = k; bestScore = s; }
          });
          u = { uid: 'f' + cb.nextId++, side: 'enemy', ref: best || '', label: uniq(norm(c.name)),
            acted: false, destroyed: false, hidden: false, hp: 0, heat: 0, structure: 0, stress: 0,
            cond: [], mitosis: false, reveal: 0, live: !!OMS.CONFIG.combat.liveDefault, snap: null, intel: '', ov: {} };
          if (!best) u.data = enemyBlock(c);
        }
        u.fkey = c.key;
        var keep = party && best && bases[best.id];
        if (keep) {
          if (keep.base) u.base = keep.base;
          if (keep.mech) u.mech = keep.mech;
          if (keep.ai) u.ai = keep.ai;
          if (keep.elev) u.elev = keep.elev;
          if (keep.proto) u.proto = keep.proto;
          if (typeof keep.armor === 'number') u.armor = keep.armor;
          if (keep.label) { u.label = uniq(keep.label); u.nameSet = true; }
        }
        units.push(u);
      });
      // Deployables added by hand aren't in Foundry's feed: they stay on the board.
      cb.units.forEach(function (u) { if (u.deploy) units.push(u); });
      // Party first, then the rest, in Foundry's order.
      cb.units = units.filter(function (u) { return u.side === 'party'; }).concat(units.filter(function (u) { return u.side === 'enemy'; }));
      cb.encounterId = null;
      cb.fromFoundry = true;
      cb.actSeq = 0;
      state.foundry.on = true;
      state.round = snap.inCombat && snap.round > 0 ? snap.round : OMS.CONFIG.session.startRound;
      this.apply(state, snap);
      return cb.units.length;
    },

    // Text for the link picker on the control page.
    label: function (c) {
      return c.name + (c.actor && norm(c.actor) !== norm(c.name) ? ' (' + c.actor + ')' : '') + ' [' + c.side.toUpperCase() + ']';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
